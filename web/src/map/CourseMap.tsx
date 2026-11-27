// The course map: your ride as a purple line with a numbered circle at every
// spot the phone noted, over the basemap. Two modes:
//   follow   - mid-ride. Turned to your heading and tilted, it trails you. No gestures.
//   overview - after the ride. The whole course, drawn in once, free to explore.
// With no signal the tiles are missing but the course still draws on white paper.

import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { LngLatBounds, Map as MlMap, Marker, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { COURSE_PURPLE, GROUND_INK, mapStyle } from './style'
import './course-map.css'

// The map draws tiles on a background worker; tell it where our bundled copy lives.
setWorkerUrl(workerUrl)

export type LngLat = [number, number]

export interface CourseControl {
  n: number
  lng: number
  lat: number
  /** How far along the track this control sits, 0 to 1. Used when the course draws in. */
  along: number
  label: string
  /** The ink family of what was felt: the surface (a bump) or the slope. */
  ground: 'surface' | 'slope'
}

interface Props {
  mode: 'follow' | 'overview'
  track: LngLat[]
  controls: CourseControl[]
  rider?: { lng: number; lat: number; bearing: number } | null
  /** Overview only: the control to fly to. */
  focus?: number | null
  onStreet?: (name: string | null) => void
  onPick?: (n: number) => void
}

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Metres between two [lng, lat] points; fine at street scale. */
const metres = (a: LngLat, b: LngLat) =>
  111_320 * Math.hypot(b[1] - a[1], (b[0] - a[0]) * Math.cos((a[1] * Math.PI) / 180))

/** The stretch of track about `reach` metres either side of each control, tagged with its ink. */
function groundBands(track: LngLat[], controls: CourseControl[], upTo: number, reach = 13) {
  const features = []
  for (const control of controls) {
    const at = Math.round(control.along * (track.length - 1))
    if (at >= upTo) continue
    let from = at
    let to = at
    for (let d = 0; from > 0 && d < reach; from--) d += metres(track[from], track[from - 1])
    for (let d = 0; to < upTo - 1 && d < reach; to++) d += metres(track[to], track[to + 1])
    if (to > from) {
      features.push({
        type: 'Feature' as const,
        properties: { ground: control.ground },
        geometry: { type: 'LineString' as const, coordinates: track.slice(from, to + 1) },
      })
    }
  }
  return { type: 'FeatureCollection' as const, features }
}

const line = (coordinates: LngLat[]) => ({
  type: 'Feature' as const,
  properties: {},
  geometry: { type: 'LineString' as const, coordinates: coordinates.length > 1 ? coordinates : [] },
})

export default function CourseMap({ mode, track, controls, rider, focus, onStreet, onPick }: Props) {
  const holder = useRef<HTMLDivElement>(null)
  const map = useRef<MlMap | null>(null)
  const markers = useRef(new Map<number, Marker>())
  const riderMarker = useRef<Marker | null>(null)
  const [ready, setReady] = useState(false)
  /** Overview: how much of the course has been drawn, 0 to 1. */
  const [drawn, setDrawn] = useState(mode === 'overview' && !reduceMotion() ? 0 : 1)

  // Create the map once.
  useEffect(() => {
    const start = track[track.length - 1] ?? (rider ? [rider.lng, rider.lat] : null)
    const instance = new MlMap({
      container: holder.current!,
      style: mapStyle,
      center: (start as LngLat | null) ?? [-87.6298, 41.8781],
      zoom: start ? 18 : 11,
      pitch: mode === 'follow' ? 52 : 48,
      interactive: mode === 'overview',
      attributionControl: { compact: true },
      // Extruded buildings need depth; the drawn course must stay crisp over them.
      maxPitch: 70,
    })
    map.current = instance
    instance.on('load', () => {
      // Our data goes under the street names so labels stay readable.
      const firstSymbol = instance.getStyle().layers.find((layer: { type: string }) => layer.type === 'symbol')?.id
      instance.addSource('ground', { type: 'geojson', data: groundBands([], [], 0) })
      instance.addSource('course', { type: 'geojson', data: line([]) })
      // Ground colour says what was felt there: green for the surface, brown for slope.
      instance.addLayer(
        {
          id: 'ground-felt',
          type: 'line',
          source: 'ground',
          layout: { 'line-cap': 'butt', 'line-join': 'round' },
          paint: {
            'line-color': ['match', ['get', 'ground'], 'slope', GROUND_INK.slope, GROUND_INK.surface],
            // Always wider than a numbered circle, so the ground colour shows either side of it.
            'line-width': ['interpolate', ['linear'], ['zoom'], 15, 46, 17, 48, 19, 40],
            'line-opacity': 0.8,
          },
        },
        firstSymbol,
      )
      instance.addLayer(
        {
          id: 'course-halo',
          type: 'line',
          source: 'course',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#ffffff', 'line-width': 9, 'line-opacity': 0.9 },
        },
        firstSymbol,
      )
      instance.addLayer(
        {
          id: 'course-line',
          type: 'line',
          source: 'course',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': COURSE_PURPLE, 'line-width': 4.5 },
        },
        firstSymbol,
      )
      // Mid-ride nobody can tap the map, so the credit starts folded behind its (i) button.
      if (mode === 'follow') {
        const credit = holder.current?.querySelector('.maplibregl-ctrl-attrib')
        credit?.classList.remove('maplibregl-compact-show')
        credit?.removeAttribute('open')
        // Ride mode stays calm: buildings lie nearly flat and faint so the line is never hidden.
        instance.setPaintProperty('buildings', 'fill-extrusion-height', 3)
        instance.setPaintProperty('buildings', 'fill-extrusion-opacity', 0.35)
      }
      setReady(true)
    })
    const markerStore = markers.current
    const endStore = ends
    return () => {
      endStore.current = {}
      markerStore.clear()
      riderMarker.current = null
      map.current = null
      instance.remove()
    }
    // The map is created once; later changes arrive through the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Overview: frame the whole course, then draw it in from the start.
  useEffect(() => {
    if (!ready || mode !== 'overview' || track.length < 2) return
    const bounds = track.reduce((b, p) => b.extend(p), new LngLatBounds(track[0], track[0]))
    // Turn the sheet so the course runs along its longer side and the circles get room.
    const [fromLng, fromLat] = track[0]
    const [toLng, toLat] = track[track.length - 1]
    const along = (Math.atan2((toLng - fromLng) * Math.cos((fromLat * Math.PI) / 180), toLat - fromLat) * 180) / Math.PI
    // Size the view from the course's own length, so a diagonal street is not framed by its wasteful square box.
    const centre = bounds.getCenter()
    const lengthM = Math.max(
      40,
      111_320 * Math.hypot(toLat - fromLat, (toLng - fromLng) * Math.cos((fromLat * Math.PI) / 180)),
    )
    const frame = () => {
      const { clientWidth, clientHeight } = holder.current!
      const tall = clientHeight >= clientWidth
      const metresPerPixel = lengthM / (Math.max(clientWidth, clientHeight) * 0.82)
      const zoom = Math.log2((78_271.517 * Math.cos((centre.lat * Math.PI) / 180)) / metresPerPixel)
      // A small map is tilted less, so the far end of the course is not squeezed.
      const pitch = clientWidth < 640 ? 30 : 48
      map.current?.jumpTo({ center: centre, zoom: Math.min(zoom, 18.5), pitch, bearing: tall ? along : along - 90 })
    }
    frame()
    // Rotating the phone or resizing the window re-frames the course.
    const instance = map.current!
    instance.on('resize', frame)
    const stopFraming = () => instance.off('resize', frame)
    if (reduceMotion()) return stopFraming
    const state = { t: 0 }
    const tween = gsap.to(state, { t: 1, duration: 2.6, ease: 'power2.inOut', delay: 0.25, onUpdate: () => setDrawn(state.t) })
    return () => {
      tween.kill()
      stopFraming()
    }
    // Runs once when the finished ride is first shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, mode])

  // Keep the purple line in step with the track (or with how much is drawn in).
  useEffect(() => {
    if (!ready) return
    const upTo = mode === 'overview' ? Math.max(2, Math.ceil(track.length * drawn)) : track.length
    ;(map.current!.getSource('course') as GeoJSONSource).setData(line(track.slice(0, upTo)))
    // Seen from far off, the coloured stretch is longer so it outlasts the circle sitting on it.
    ;(map.current!.getSource('ground') as GeoJSONSource).setData(groundBands(track, controls, upTo, mode === 'overview' ? 26 : 13))
  }, [ready, track, controls, drawn, mode])

  // Overview: the start triangle and, once the line arrives, the finish double circle.
  const ends = useRef<{ start?: Marker; finish?: Marker }>({})
  useEffect(() => {
    if (!ready || mode !== 'overview' || track.length < 2) return
    const put = (which: 'start' | 'finish', at: LngLat, svg: string, label: string) => {
      if (ends.current[which]) return
      const el = document.createElement('div')
      el.className = `map-end map-${which}`
      el.setAttribute('role', 'img')
      el.setAttribute('aria-label', label)
      el.innerHTML = svg
      ends.current[which] = new Marker({ element: el }).setLngLat(at).addTo(map.current!)
    }
    put('start', track[0], '<svg viewBox="0 0 36 36" width="36" height="36"><path d="M18 5 L32 30 H4 Z" fill="#fff" stroke="#7b2cbf" stroke-width="3.5" stroke-linejoin="round"/></svg>', 'Start of the ride')
    if (drawn >= 1) {
      put('finish', track[track.length - 1], '<svg viewBox="0 0 36 36" width="36" height="36"><circle cx="18" cy="18" r="15" fill="#fff" stroke="#7b2cbf" stroke-width="3"/><circle cx="18" cy="18" r="8.5" fill="none" stroke="#7b2cbf" stroke-width="3"/></svg>', 'End of the ride')
    }
  }, [ready, mode, track, drawn])

  // One numbered circle per noted spot. A circle appears once the line has reached it.
  useEffect(() => {
    if (!ready) return
    for (const control of controls) {
      const visible = mode === 'follow' || control.along <= drawn + 0.001
      let marker = markers.current.get(control.n)
      if (visible && !marker) {
        const el = document.createElement(onPick ? 'button' : 'div')
        el.className = 'control map-control'
        el.textContent = String(control.n)
        el.setAttribute('aria-label', `Spot ${control.n}: ${control.label}`)
        if (onPick) el.addEventListener('click', () => onPick(control.n))
        const placed = new Marker({ element: el }).setLngLat([control.lng, control.lat]).addTo(map.current!)
        markers.current.set(control.n, placed)
        marker = placed
      }
      marker?.getElement().classList.toggle('is-focus', focus === control.n)
    }
  }, [ready, controls, drawn, mode, focus, onPick])

  // Follow: trail the rider, turned to their heading, with them in the lower third.
  useEffect(() => {
    if (!ready || mode !== 'follow' || !rider) return
    const instance = map.current!
    if (!riderMarker.current) {
      const el = document.createElement('div')
      el.className = 'map-rider'
      el.innerHTML =
        '<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><path d="M20 5 L34 33 H6 Z" fill="#fff" stroke="#7b2cbf" stroke-width="4" stroke-linejoin="round"/></svg>'
      riderMarker.current = new Marker({ element: el }).setLngLat([rider.lng, rider.lat]).addTo(instance)
    }
    riderMarker.current!.setLngLat([rider.lng, rider.lat])
    const height = holder.current!.clientHeight
    instance.easeTo({
      center: [rider.lng, rider.lat],
      bearing: rider.bearing,
      pitch: 52,
      // Far enough out, and with the rider near the middle, that the last few circles stay in view.
      zoom: 17.6,
      offset: [0, height * 0.06],
      duration: reduceMotion() ? 0 : 1000,
      easing: (t) => t,
    })
  }, [ready, mode, rider])

  // Follow: read the name of the nearest street off the map's own data.
  useEffect(() => {
    if (!ready || mode !== 'follow' || !onStreet) return
    const instance = map.current!
    const read = () => {
      const here = riderMarker.current?.getLngLat()
      if (!here) return
      const p = instance.project(here)
      // The map is turned to the rider's heading, so the street being travelled runs
      // up the screen. Prefer a street running that way over one that merely crosses.
      let best: { name: string; score: number } | null = null
      for (const feature of instance.querySourceFeatures('basemap', { sourceLayer: 'transportation_name' })) {
        const name = feature.properties?.['name:latin'] ?? feature.properties?.name
        // Prefer the street itself over a bike lane or trail that shares its name.
        if (typeof name !== 'string' || feature.properties?.class === 'path') continue
        const g = feature.geometry
        const lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []
        for (const points of lines) {
          for (let i = 1; i < points.length; i++) {
            const a = instance.project(points[i - 1] as LngLat)
            const b = instance.project(points[i] as LngLat)
            const lengthSq = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
            if (lengthSq === 0) continue
            const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / lengthSq))
            const distance = Math.hypot(a.x + (b.x - a.x) * t - p.x, a.y + (b.y - a.y) * t - p.y)
            if (distance > 90) continue
            const crossing = Math.abs(b.x - a.x) / Math.sqrt(lengthSq) // 0 = runs up the screen, 1 = runs across
            const score = distance + crossing * 200
            if (!best || score < best.score) best = { name, score }
          }
        }
      }
      onStreet(best ? best.name : null)
    }
    const timer = setInterval(read, 2500)
    return () => clearInterval(timer)
  }, [ready, mode, onStreet])

  // Overview: fly down to a chosen spot.
  useEffect(() => {
    if (!ready || mode !== 'overview' || focus == null) return
    const control = controls.find((c) => c.n === focus)
    if (!control) return
    map.current!.flyTo({
      center: [control.lng, control.lat],
      zoom: 18.8,
      pitch: 62,
      bearing: map.current!.getBearing() + 35,
      duration: reduceMotion() ? 0 : 1500,
      essential: true,
    })
  }, [ready, mode, focus, controls])

  return (
    <div className={`course-map ${mode}`}>
      {mode === 'follow' && rider && (
        <div className="north" role="img" aria-label="North">
          {/* A compass needle: the dark half points north. */}
          <svg viewBox="0 0 36 36" width="34" height="34" style={{ rotate: `${-rider.bearing}deg` }} aria-hidden="true">
            <path d="M18 3 L24.5 18 H11.5 Z" fill="#1b1a1f" />
            <path d="M18 33 L24.5 18 H11.5 Z" fill="#fff" stroke="#1b1a1f" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        </div>
      )}
      <div
        ref={holder}
        className="course-map-canvas"
        role="img"
        aria-label={`Map of your ride with ${controls.length} noted ${controls.length === 1 ? 'spot' : 'spots'}. The same spots are listed as text on this page.`}
      />
    </div>
  )
}
