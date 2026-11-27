// Plain math for ride mode: slope from the gravity vector, and bump detection.
// No AI and no browser APIs here, so it can be tested with `npm test`.
//
// Convention: every vector is in the phone's own frame, and "gravity" means the
// direction that points UP when the phone is at rest (what Android Chrome
// reports). iOS Safari reports the opposite sign; sensors.ts flips it first.

export type Vec3 = [number, number, number]

/** Standard gravity, m/s². */
export const G = 9.80665

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k]
export const length = (a: Vec3) => Math.hypot(a[0], a[1], a[2])
export const normalize = (a: Vec3): Vec3 => scale(a, 1 / length(a))
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

/** The rear camera looks out of the back of the phone. */
const CAMERA_AXIS: Vec3 = [0, 0, -1]

/** How the phone sits on the vehicle, measured once on flat ground. */
export interface Calibration {
  up: Vec3
  forward: Vec3
  left: Vec3
}

/**
 * The phone can be clipped on at any angle. We only assume the rear camera
 * looks at the path ahead, so "forward" is the camera direction flattened onto
 * the ground. Returns null if the camera points straight down or up.
 */
export function calibrate(gravityOnFlatGround: Vec3): Calibration | null {
  const up = normalize(gravityOnFlatGround)
  const flatCamera = sub(CAMERA_AXIS, scale(up, dot(CAMERA_AXIS, up)))
  if (length(flatCamera) < 0.2) return null
  const forward = normalize(flatCamera)
  return { up, forward, left: cross(up, forward) }
}

export interface Slopes {
  /** Along the path, in percent. Positive is uphill. */
  slopePct: number
  /** Across the path, in percent. Positive means the right side is lower. */
  crossSlopePct: number
}

/** Slope in percent = rise over run × 100, the unit the ADA limits use. */
export function slopes(cal: Calibration, gravityNow: Vec3): Slopes | null {
  const up = normalize(gravityNow)
  const vertical = dot(up, cal.up)
  if (vertical < 0.5) return null // tipped over or being carried; not a ground reading
  return {
    slopePct: (-dot(up, cal.forward) / vertical) * 100,
    crossSlopePct: (dot(up, cal.left) / vertical) * 100,
  }
}

/**
 * Smooths the raw accelerometer into a steady gravity estimate, so bumps and
 * pushes do not read as slope. `seconds` is how slowly it follows.
 */
export function smoothGravity(previous: Vec3, sample: Vec3, dtSeconds: number, seconds = 1): Vec3 {
  const k = dtSeconds / (seconds + dtSeconds)
  return [
    previous[0] + (sample[0] - previous[0]) * k,
    previous[1] + (sample[1] - previous[1]) * k,
    previous[2] + (sample[2] - previous[2]) * k,
  ]
}

export interface Jolt {
  /** When the bump peaked, ms. */
  t: number
  /** Peak shake with gravity removed, in g. */
  peakG: number
}

/**
 * Finds bumps. A bump starts when the shake passes the threshold; we then watch
 * a short window for its peak, report it once, and ignore the after-rattle.
 */
export class JoltDetector {
  private windowEnd = 0
  private quietUntil = 0
  private peak: Jolt | null = null
  private readonly thresholdG: number
  private readonly windowMs: number
  private readonly quietMs: number

  constructor(thresholdG: number, windowMs = 300, quietMs = 1200) {
    this.thresholdG = thresholdG
    this.windowMs = windowMs
    this.quietMs = quietMs
  }

  feed(t: number, shakeG: number): Jolt | null {
    if (this.peak) {
      if (shakeG > this.peak.peakG) this.peak = { t, peakG: shakeG }
      if (t >= this.windowEnd) {
        const done = this.peak
        this.peak = null
        this.quietUntil = t + this.quietMs
        return done
      }
      return null
    }
    if (t >= this.quietUntil && shakeG >= this.thresholdG) {
      this.peak = { t, peakG: shakeG }
      this.windowEnd = t + this.windowMs
    }
    return null
  }
}

/**
 * Reports a slope only after it has stayed over the limit for a while, once per
 * stretch. A single tilted reading is noise; three seconds of it is a slope.
 */
export class SustainedDetector {
  private since: number | null = null
  private peak = 0
  private reported = false
  private readonly limit: number
  private readonly holdMs: number

  constructor(limit: number, holdMs = 3000) {
    this.limit = limit
    this.holdMs = holdMs
  }

  /** Returns the largest value of the stretch at the moment it qualifies. */
  feed(t: number, value: number): number | null {
    const size = Math.abs(value)
    if (size < this.limit) {
      this.since = null
      this.peak = 0
      this.reported = false
      return null
    }
    this.since ??= t
    if (size > Math.abs(this.peak)) this.peak = value
    if (!this.reported && t - this.since >= this.holdMs) {
      this.reported = true
      return this.peak
    }
    return null
  }
}

/** Distance between two GPS points in metres. */
export function metresBetween(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = Math.PI / 180
  const dLat = (lat2 - lat1) * rad
  const dLng = (lng2 - lng1) * rad
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(a))
}
