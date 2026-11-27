import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  calibrate,
  G,
  JoltDetector,
  metresBetween,
  slopes,
  smoothGravity,
  SustainedDetector,
  type Vec3,
} from './motionMath.ts'

const near = (actual: number, expected: number, tolerance = 0.05) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`)

// A phone clipped upright, tilted back 30°, camera looking ahead and a bit down.
// World axes: x forward, y left, z up. Rows are the phone's axes in the world.
const tilt = (30 * Math.PI) / 180
const PHONE_AXES: Vec3[] = [
  [0, -1, 0], // phone x (right edge) points to the rider's right
  [Math.sin(tilt), 0, Math.cos(tilt)], // phone y (top edge) points up and forward
  [-Math.cos(tilt), 0, Math.sin(tilt)], // phone z (screen) faces back toward the rider
]
/** What the phone reads when the world's "up" is `worldUp`. */
const reading = (worldUp: Vec3): Vec3 =>
  PHONE_AXES.map((axis) => (axis[0] * worldUp[0] + axis[1] * worldUp[1] + axis[2] * worldUp[2]) * G) as Vec3

/** World "up" as seen from a vehicle pitched and rolled by these slopes. */
function upOnSlope(slopePct: number, crossPct: number): Vec3 {
  // Uphill by s: up leans back (-x). Right side lower by c: up leans left (+y).
  const v: Vec3 = [-slopePct / 100, crossPct / 100, 1]
  const n = Math.hypot(...v)
  return [v[0] / n, v[1] / n, v[2] / n]
}

test('flat ground reads zero slope', () => {
  const cal = calibrate(reading([0, 0, 1]))!
  const s = slopes(cal, reading([0, 0, 1]))!
  near(s.slopePct, 0)
  near(s.crossSlopePct, 0)
})

test('an 8.33% ramp uphill reads +8.33% slope and no cross slope', () => {
  const cal = calibrate(reading([0, 0, 1]))!
  const s = slopes(cal, reading(upOnSlope(8.33, 0)))!
  near(s.slopePct, 8.33)
  near(s.crossSlopePct, 0)
})

test('a 2.08% cross slope with the right side lower reads +2.08%', () => {
  const cal = calibrate(reading([0, 0, 1]))!
  const s = slopes(cal, reading(upOnSlope(0, 2.08)))!
  near(s.slopePct, 0)
  near(s.crossSlopePct, 2.08)
})

test('downhill and left-side-lower read negative', () => {
  const cal = calibrate(reading([0, 0, 1]))!
  const s = slopes(cal, reading(upOnSlope(-5, -3)))!
  near(s.slopePct, -5)
  near(s.crossSlopePct, -3)
})

test('calibration fails when the camera points straight down', () => {
  assert.equal(calibrate([0, 0, G]), null)
})

test('a tipped-over phone gives no reading', () => {
  const cal = calibrate(reading([0, 0, 1]))!
  assert.equal(slopes(cal, reading([1, 0, 0])), null)
})

test('gravity smoothing moves toward the sample without jumping', () => {
  const next = smoothGravity([0, 0, G], [0, G, 0], 1 / 60)
  assert.ok(next[1] > 0 && next[1] < 0.5)
})

test('one bump is reported once, at its peak', () => {
  const detector = new JoltDetector(0.5)
  const shakes = [0.1, 0.2, 0.7, 1.4, 0.9, 0.6, 0.3, 0.1]
  const found = []
  for (let i = 0; i < 60; i++) {
    const jolt = detector.feed(i * 50, shakes[i] ?? 0.05)
    if (jolt) found.push(jolt)
  }
  assert.equal(found.length, 1)
  assert.equal(found[0].peakG, 1.4)
  assert.equal(found[0].t, 150)
})

test('small shakes are not bumps, and two separate bumps both count', () => {
  const detector = new JoltDetector(0.5)
  let count = 0
  for (let t = 0; t <= 6000; t += 50) {
    const shake = t === 1000 || t === 4000 ? 0.9 : 0.3
    if (detector.feed(t, shake)) count++
  }
  assert.equal(count, 2)
})

test('a slope is reported once after it lasts three seconds', () => {
  const detector = new SustainedDetector(4)
  const reports = []
  for (let t = 0; t <= 8000; t += 100) {
    const value = t < 1000 ? 1 : t < 6000 ? -5.5 : 0.5
    const hit = detector.feed(t, value)
    if (hit !== null) reports.push({ t, hit })
  }
  assert.deepEqual(reports, [{ t: 4000, hit: -5.5 }])
})

test('a short tilt is ignored', () => {
  const detector = new SustainedDetector(4)
  for (let t = 0; t <= 5000; t += 100) {
    assert.equal(detector.feed(t, t >= 1000 && t < 2500 ? 6 : 0), null)
  }
})

test('distance between two points one block apart', () => {
  // 0.001° of latitude is about 111 m.
  near(metresBetween(41.88, -87.63, 41.881, -87.63), 111.2, 0.5)
})
