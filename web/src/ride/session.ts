// One ride: wires the motion sensor, GPS, camera buffer and screen wake lock
// together, and saves each bump or slope it finds to the phone.

import { FrameBuffer } from './camera'
import {
  calibrate,
  G,
  JoltDetector,
  length,
  metresBetween,
  slopes,
  smoothGravity,
  sub,
  SustainedDetector,
  type Calibration,
  type Vec3,
} from './motionMath'
import { CROSS_SLOPE_FLAG_PCT, PROFILES, SLOPE_FLAG_PCT, type ProfileId } from './profiles'
import { saveEvent, saveRide, type EventKind, type Ride, type RideEvent } from './store'

type MotionPermission = { requestPermission?: () => Promise<'granted' | 'denied'> }

/** iOS Safari asks for motion access and reports gravity with the opposite sign. */
const IS_IOS_MOTION = typeof (globalThis.DeviceMotionEvent as MotionPermission | undefined)?.requestPermission === 'function'

/**
 * Asks for motion access. On iOS this must run directly inside a tap handler,
 * before anything else is awaited.
 */
export async function requestMotionAccess(): Promise<boolean> {
  if (typeof DeviceMotionEvent === 'undefined') return false
  const ask = (DeviceMotionEvent as MotionPermission).requestPermission
  if (!ask) return true
  try {
    return (await ask.call(DeviceMotionEvent)) === 'granted'
  } catch {
    return false
  }
}

export interface LiveReading {
  slopePct: number | null
  crossSlopePct: number | null
  shakeG: number
  bumps: number
  slopeFlags: number
  distanceM: number
  gpsAccuracyM: number | null
  /** False until the motion sensor has delivered data. */
  sensorAlive: boolean
  position: { lat: number; lng: number } | null
  /** Direction of travel in degrees clockwise from north, from the GPS path. */
  bearing: number | null
}

/** What the ride screen needs from a ride, real or simulated. */
export interface RideSource {
  readonly ride: Ride
  readonly simulated: boolean
  readonly events: RideEvent[]
  onEvent: (event: RideEvent) => void
  listen(): void
  setLevel(): boolean
  begin(): Promise<void>
  end(): Promise<void>
  live(): LiveReading
}

/** Compass direction from one point to the next, in degrees. */
export function bearingBetween(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = Math.PI / 180
  const y = Math.sin((lng2 - lng1) * rad) * Math.cos(lat2 * rad)
  const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad) - Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lng2 - lng1) * rad)
  return (Math.atan2(y, x) / rad + 360) % 360
}

export class RideSession implements RideSource {
  readonly ride: Ride
  readonly simulated = false
  readonly events: RideEvent[] = []
  onEvent: (event: RideEvent) => void = () => {}

  private gravity: Vec3 | null = null
  private lastMotionT = 0
  private shakeG = 0
  private calibration: Calibration | null = null
  private running = false
  private bumps = 0
  private slopeFlags = 0
  private bearing: number | null = null

  private readonly jolts: JoltDetector
  private readonly slopeWatch = new SustainedDetector(SLOPE_FLAG_PCT)
  private readonly crossWatch = new SustainedDetector(CROSS_SLOPE_FLAG_PCT)

  private fix: GeolocationPosition | null = null
  private lastCounted: GeolocationPosition | null = null
  private geoWatch: number | null = null
  private wakeLock: WakeLockSentinel | null = null
  private readonly frames: FrameBuffer | null

  constructor(profile: ProfileId, video: HTMLVideoElement | null) {
    this.ride = { id: crypto.randomUUID(), profile, startedAt: Date.now(), endedAt: null, distanceM: 0, track: [] }
    this.jolts = new JoltDetector(PROFILES[profile].joltG)
    this.frames = video ? new FrameBuffer(video) : null
  }

  /** Starts listening. Readings flow straight away; saving starts at begin(). */
  listen() {
    window.addEventListener('devicemotion', this.onMotion)
    document.addEventListener('visibilitychange', this.onVisibility)
    if ('geolocation' in navigator) {
      this.geoWatch = navigator.geolocation.watchPosition(this.onPosition, () => {}, {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 20000,
      })
    }
    this.frames?.start()
    void this.keepAwake()
  }

  /** Call on flat ground while standing still. False if the phone's angle is unusable. */
  setLevel(): boolean {
    if (!this.gravity) return false
    this.calibration = calibrate(this.gravity)
    return this.calibration !== null
  }

  async begin() {
    this.running = true
    this.ride.startedAt = Date.now()
    await saveRide(this.ride)
  }

  async end() {
    this.running = false
    window.removeEventListener('devicemotion', this.onMotion)
    document.removeEventListener('visibilitychange', this.onVisibility)
    if (this.geoWatch !== null) navigator.geolocation.clearWatch(this.geoWatch)
    this.frames?.stop()
    await this.wakeLock?.release().catch(() => {})
    this.ride.endedAt = Date.now()
    await saveRide(this.ride)
  }

  live(): LiveReading {
    const s = this.calibration && this.gravity ? slopes(this.calibration, this.gravity) : null
    return {
      slopePct: s?.slopePct ?? null,
      crossSlopePct: s?.crossSlopePct ?? null,
      shakeG: this.shakeG,
      bumps: this.bumps,
      slopeFlags: this.slopeFlags,
      distanceM: this.ride.distanceM,
      gpsAccuracyM: this.fix?.coords.accuracy ?? null,
      sensorAlive: this.gravity !== null,
      position: this.fix ? { lat: this.fix.coords.latitude, lng: this.fix.coords.longitude } : null,
      bearing: this.bearing,
    }
  }

  private onMotion = (e: DeviceMotionEvent) => {
    const g = e.accelerationIncludingGravity
    if (!g || g.x == null || g.y == null || g.z == null) return
    const sign = IS_IOS_MOTION ? -1 : 1
    const sample: Vec3 = [g.x * sign, g.y * sign, g.z * sign]
    const t = performance.now()

    if (!this.gravity) {
      this.gravity = sample
    } else {
      this.gravity = smoothGravity(this.gravity, sample, Math.min(0.1, (t - this.lastMotionT) / 1000))
    }
    this.lastMotionT = t

    // Shake = movement with gravity taken out. Use the phone's own figure when
    // it gives one, otherwise subtract our gravity estimate.
    const a = e.acceleration
    const shake = a && a.x != null && a.y != null && a.z != null ? length([a.x, a.y, a.z]) : length(sub(sample, this.gravity))
    this.shakeG = shake / G

    if (!this.running) return

    const jolt = this.jolts.feed(t, this.shakeG)
    if (jolt) {
      this.bumps++
      void this.record('jolt', jolt.t, jolt.peakG)
    }

    if (PROFILES[this.ride.profile].checkSlopes && this.calibration) {
      const s = slopes(this.calibration, this.gravity)
      if (s) {
        if (this.slopeWatch.feed(t, s.slopePct) !== null) {
          this.slopeFlags++
          void this.record('slope', t, null)
        }
        if (this.crossWatch.feed(t, s.crossSlopePct) !== null) {
          this.slopeFlags++
          void this.record('cross_slope', t, null)
        }
      }
    }
  }

  private async record(kind: EventKind, t: number, peakG: number | null) {
    const s = this.calibration && this.gravity ? slopes(this.calibration, this.gravity) : null
    const frame = this.frames?.frameBefore(t) ?? null
    const c = this.fix?.coords
    const event: RideEvent = {
      id: crypto.randomUUID(),
      rideId: this.ride.id,
      n: this.events.length + 1,
      kind,
      at: Date.now() - (performance.now() - t),
      peakG,
      slopePct: s?.slopePct ?? null,
      crossSlopePct: s?.crossSlopePct ?? null,
      lat: c?.latitude ?? null,
      lng: c?.longitude ?? null,
      accuracyM: c?.accuracy ?? null,
      speedMps: c?.speed ?? null,
      photo: frame?.blob ?? null,
      photoLeadMs: frame?.leadMs ?? null,
    }
    this.events.push(event)
    await saveEvent(event)
    this.onEvent(event)
  }

  private onPosition = (position: GeolocationPosition) => {
    this.fix = position
    if (!this.running || position.coords.accuracy > 30) return
    const last = this.lastCounted
    if (last) {
      const step = metresBetween(
        last.coords.latitude,
        last.coords.longitude,
        position.coords.latitude,
        position.coords.longitude,
      )
      // Skip GPS jitter while standing still.
      if (step < Math.max(3, position.coords.accuracy / 2)) return
      this.ride.distanceM += step
      this.bearing = bearingBetween(last.coords.latitude, last.coords.longitude, position.coords.latitude, position.coords.longitude)
    }
    this.lastCounted = position
    this.ride.track.push([position.coords.longitude, position.coords.latitude])
  }

  /** The screen lock is dropped whenever the page is hidden, so ask again on return. */
  private onVisibility = () => {
    if (document.visibilityState === 'visible') void this.keepAwake()
  }

  private async keepAwake() {
    try {
      this.wakeLock = (await navigator.wakeLock?.request('screen')) ?? null
    } catch {
      this.wakeLock = null
    }
  }
}
