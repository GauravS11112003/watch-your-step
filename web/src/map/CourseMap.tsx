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
import { COURSE_PURPLE, mapStyle } from './style'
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
      instance.addSource('course', { type: 'geojson', data: line([]) })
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
      }
      setReady(true)
    })
    const markerStore = markers.current
    return () => {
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
      const metresPerPixel = lengthM / (Math.max(clientWidth, clientHeight) * 0.62)
      const zoom = Math.log2((78_271.517 * Math.cos((centre.lat * Math.PI) / 180)) / metresPerPixel)
      map.current?.jumpTo({ center: centre, zoom: Math.min(zoom, 18.5), pitch: 48, bearing: tall ? along : along - 90 })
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
  }, [ready, track, drawn, mode])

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
      zoom: 18.3,
      offset: [0, height * 0.24],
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
      let best: { name: string; d: number } | null = null
      for (const feature of instance.querySourceFeatures('basemap', { sourceLayer: 'transportation_name' })) {
        const name = feature.properties?.['name:latin'] ?? feature.properties?.name
        // Prefer the street itself over a bike lane or trail that shares its name.
        if (typeof name !== 'string' || feature.properties?.class === 'path') continue
        const g = feature.geometry
        const lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []
        for (const points of lines) {
          for (const point of points) {
            const q = instance.project(point as LngLat)
            const d = Math.hypot(q.x - p.x, q.y - p.y)
            if (!best || d < best.d) best = { name, d }
          }
        }
      }
      // Only name a street the rider is actually beside.
      onStreet(best && best.d < 90 ? best.name : null)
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
      <div
        ref={holder}
        className="course-map-canvas"
        role="img"
        aria-label={`Map of your ride with ${controls.length} noted ${controls.length === 1 ? 'spot' : 'spots'}. The same spots are listed as text on this page.`}
      />
    </div>
  )
}
