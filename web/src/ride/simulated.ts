// A simulated ride, for looking at the ride screens without going outside
// (and for anyone judging the app from a desk). It is always labelled as
// simulated on screen, takes no photos, and is never saved or shared.
//
// The path runs along the north-east sidewalk of N Milwaukee Ave in Chicago
// (centre line from OpenStreetMap, moved 7 m to the side). The bumps and
// slopes are scripted, not measured.

import { metresBetween } from './motionMath'
import { bearingBetween, type LiveReading, type RideSource } from './session'
import type { ProfileId } from './profiles'
import type { EventKind, Ride, RideEvent } from './store'

/** [longitude, latitude], south-east to north-west. */
const PATH: [number, number][] = [
  [-87.682901, 41.913983],
  [-87.683176, 41.914165],
  [-87.684504, 41.915039],
  [-87.684802, 41.915231],
  [-87.684984, 41.915354],
  [-87.685967, 41.915991],
  [-87.686202, 41.916114],
  [-87.686915, 41.916582],
]
/** Distance from the start to each point of the path, in metres. */
const REACHED = PATH.reduce<number[]>((sums, point, i) => {
  sums.push(i === 0 ? 0 : sums[i - 1] + metresBetween(PATH[i - 1][1], PATH[i - 1][0], point[1], point[0]))
  return sums
}, [])
const LENGTH_M = REACHED[REACHED.length - 1]
/** Plays back faster than a real walk so the whole ride takes under a minute. */
const SPEED_MPS = 9

interface Scripted {
  at: number
  kind: EventKind
  peakG?: number
  slopePct?: number
  crossSlopePct?: number
}

const SCRIPT: Scripted[] = [
  { at: 0.11, kind: 'jolt', peakG: 0.52 },
  { at: 0.23, kind: 'jolt', peakG: 0.71 },
  { at: 0.34, kind: 'cross_slope', crossSlopePct: 4.6 },
  { at: 0.47, kind: 'jolt', peakG: 0.82 },
  { at: 0.6, kind: 'slope', slopePct: 9.1 },
  { at: 0.72, kind: 'jolt', peakG: 0.48 },
  { at: 0.87, kind: 'jolt', peakG: 1.05 },
]

/** A smooth bump in a reading around one point of the ride. */
const swell = (t: number, centre: number, width: number) => Math.exp(-(((t - centre) / width) ** 2))

export class SimulatedRide implements RideSource {
  readonly ride: Ride
  readonly simulated = true
  readonly events: RideEvent[] = []
  onEvent: (event: RideEvent) => void = () => {}

  private timer: number | null = null
  private startedAt = 0
  private progress = 0

  constructor(profile: ProfileId) {
    this.ride = { id: crypto.randomUUID(), profile, startedAt: Date.now(), endedAt: null, distanceM: 0, track: [] }
  }

  listen() {}

  setLevel() {
    return true
  }

  async begin() {
    this.startedAt = performance.now()
    this.ride.startedAt = Date.now()
    this.timer = window.setInterval(() => this.step(), 200)
  }

  async end() {
    if (this.timer !== null) clearInterval(this.timer)
    this.timer = null
    this.ride.endedAt = Date.now()
  }

  /** The point a fraction `t` of the way along the path, and the direction of travel there. */
  private at(t: number) {
    const metres = Math.min(1, Math.max(0, t)) * LENGTH_M
    let i = 1
    while (i < PATH.length - 1 && REACHED[i] < metres) i++
    const [fromLng, fromLat] = PATH[i - 1]
    const [toLng, toLat] = PATH[i]
    const k = (metres - REACHED[i - 1]) / (REACHED[i] - REACHED[i - 1])
    return {
      lat: fromLat + (toLat - fromLat) * k,
      lng: fromLng + (toLng - fromLng) * k,
      bearing: bearingBetween(fromLat, fromLng, toLat, toLng),
    }
  }

  private step() {
    const elapsed = (performance.now() - this.startedAt) / 1000
    const t = Math.min(1, (elapsed * SPEED_MPS) / LENGTH_M)
    const here = this.at(t)
    this.ride.track.push([here.lng, here.lat])
    this.ride.distanceM = LENGTH_M * t

    for (const s of SCRIPT) {
      if (s.at > this.progress && s.at <= t) {
        const spot = this.at(s.at)
        const live = this.readingsAt(s.at)
        const event: RideEvent = {
          id: crypto.randomUUID(),
          rideId: this.ride.id,
          n: this.events.length + 1,
          kind: s.kind,
          at: Date.now(),
          peakG: s.peakG ?? null,
          slopePct: s.slopePct ?? live.slopePct,
          crossSlopePct: s.crossSlopePct ?? live.crossSlopePct,
          lat: spot.lat,
          lng: spot.lng,
          accuracyM: 5,
          speedMps: 1.3,
          photo: null,
          photoLeadMs: null,
        }
        this.events.push(event)
        this.onEvent(event)
      }
    }
    this.progress = t
    if (t >= 1 && this.timer !== null) {
      clearInterval(this.timer)
      this.timer = null
    }
  }

  private readingsAt(t: number) {
    return {
      slopePct: 1.4 + 7.7 * swell(t, 0.6, 0.06) + Math.sin(t * 23) * 0.5,
      crossSlopePct: 0.9 + 3.7 * swell(t, 0.34, 0.05) + Math.cos(t * 31) * 0.3,
    }
  }

  live(): LiveReading {
    const t = this.progress
    const here = this.at(t)
    const readings = this.readingsAt(t)
    return {
      ...readings,
      shakeG: 0.05,
      bumps: this.events.filter((e) => e.kind === 'jolt').length,
      slopeFlags: this.events.filter((e) => e.kind !== 'jolt').length,
      distanceM: this.ride.distanceM,
      gpsAccuracyM: 5,
      sensorAlive: true,
      position: { lat: here.lat, lng: here.lng },
      bearing: here.bearing,
    }
  }

  /** True once the scripted path has been played to its end. */
  get finished() {
    return this.progress >= 1
  }
}
