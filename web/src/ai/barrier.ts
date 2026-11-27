// Naming a sidewalk barrier from one photo, through Firebase AI Logic.
//
// The same prompt and the same output shape are used on both sides:
//   - on-device: Gemini Nano inside Chrome (the photo never leaves the machine)
//   - cloud:     a Gemini model, used as fallback and as the accuracy yardstick
//
// The model only *names* what it sees. Plain code (not the model) later checks
// that name against the sensor numbers.

import { getGenerativeModel, InferenceMode, Schema, type GenerativeModel } from 'firebase/ai'
import { ai } from '../firebase'

/** The fixed list the model must choose from. */
export const BARRIERS = [
  'missing_curb_ramp',
  'broken_or_raised_slab',
  'steps',
  'blocked_path',
  'steep_slope',
  'rough_surface',
  'nothing_wrong',
] as const
export type Barrier = (typeof BARRIERS)[number]

export const BARRIER_NAMES: Record<Barrier, string> = {
  missing_curb_ramp: 'Missing curb ramp',
  broken_or_raised_slab: 'Broken or raised slab',
  steps: 'Steps',
  blocked_path: 'Blocked path',
  steep_slope: 'Steep slope',
  rough_surface: 'Rough surface',
  nothing_wrong: 'Nothing wrong',
}

export const SEVERITIES = ['low', 'medium', 'high'] as const
export type Severity = (typeof SEVERITIES)[number]

export interface BarrierReading {
  barrier: Barrier
  severity: Severity
  person_visible: boolean
}

/** Sensor numbers from the ride, when there are any. */
export interface SensorSnapshot {
  joltG?: number
  slopePct?: number
  crossSlopePct?: number
}

export type Side = 'device' | 'cloud'

/** Cloud model. No billing needed. Will move to Remote Config. */
export const CLOUD_MODEL = 'gemini-4-hydrogen'

/** Give up on a cloud call after this long, so the page never hangs on a slow model. */
const CLOUD_TIMEOUT_MS = 30_000

// The output shape, written twice because the two sides take different formats:
// Chrome's on-device model takes plain JSON Schema, the cloud takes the SDK's Schema.
const JSON_SCHEMA = {
  type: 'object',
  properties: {
    barrier: { type: 'string', enum: [...BARRIERS] },
    severity: { type: 'string', enum: [...SEVERITIES] },
    person_visible: { type: 'boolean' },
  },
  required: ['barrier', 'severity', 'person_visible'],
  additionalProperties: false,
}

const CLOUD_SCHEMA = Schema.object({
  properties: {
    barrier: Schema.enumString({ enum: [...BARRIERS] }),
    severity: Schema.enumString({ enum: [...SEVERITIES] }),
    person_visible: Schema.boolean(),
  },
})

const models: Partial<Record<Side, GenerativeModel>> = {}

/**
 * One model per side. The test page pins each side (ONLY_ON_DEVICE /
 * ONLY_IN_CLOUD) so the two can be compared; the product uses PREFER_ON_DEVICE.
 */
export function modelFor(side: Side): GenerativeModel {
  models[side] ??= getGenerativeModel(ai, {
    mode: side === 'device' ? InferenceMode.ONLY_ON_DEVICE : InferenceMode.ONLY_IN_CLOUD,
    onDeviceParams: {
      createOptions: {
        expectedInputs: [{ type: 'text', languages: ['en'] }, { type: 'image' }],
        expectedOutputs: [{ type: 'text', languages: ['en'] }],
      },
      promptOptions: { responseConstraint: JSON_SCHEMA },
    },
    inCloudParams: {
      model: CLOUD_MODEL,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: CLOUD_SCHEMA,
        temperature: 0,
      },
    },
  }, { timeout: CLOUD_TIMEOUT_MS })
  return models[side]
}

export function buildPrompt(sensors?: SensorSnapshot): string {
  const readings: string[] = []
  if (sensors?.joltG != null) readings.push(`jolt ${sensors.joltG.toFixed(2)} g`)
  if (sensors?.slopePct != null) readings.push(`slope along the path ${sensors.slopePct.toFixed(1)}%`)
  if (sensors?.crossSlopePct != null) readings.push(`sideways tilt ${sensors.crossSlopePct.toFixed(1)}%`)

  return `This photo was taken from a phone clipped to a wheelchair, stroller or cart rolling along a sidewalk.
Choose the one label that best describes what would stop or slow a person on wheels.

Labels:
- missing_curb_ramp: the sidewalk meets the street at a full-height curb with no ramp.
- broken_or_raised_slab: cracked, lifted, sunken or missing paving that leaves a lip or a hole.
- steps: one or more stairs in the path.
- blocked_path: something stands in the way (pole, bin, parked vehicle, scooter, construction, overgrown plants).
- steep_slope: the path or a ramp is clearly steep, or tilts strongly to one side.
- rough_surface: gravel, cobbles, dirt, grass or heavy patching, with no single lip.
- nothing_wrong: a normal passable sidewalk. Ordinary joints between slabs count as nothing_wrong.

severity: low = uncomfortable, medium = hard to pass on wheels, high = cannot pass on wheels. Use low for nothing_wrong.
person_visible: true if any person, or any part of a person, can be seen in the photo.

Sensor readings at this spot: ${readings.length ? readings.join(', ') : 'none'}.`
}

export interface ClassifyResult {
  reading: BarrierReading
  ms: number
  /** What the SDK says ran: "on_device" or "in_cloud". */
  source: string
}

/** Checks the model's JSON by hand; a small model can still return a bad shape. */
export function parseReading(text: string): BarrierReading {
  const raw = JSON.parse(text) as Partial<BarrierReading>
  if (!BARRIERS.includes(raw.barrier as Barrier)) throw new Error(`Unknown barrier: ${String(raw.barrier)}`)
  if (!SEVERITIES.includes(raw.severity as Severity)) throw new Error(`Unknown severity: ${String(raw.severity)}`)
  if (typeof raw.person_visible !== 'boolean') throw new Error('person_visible is not true/false')
  return { barrier: raw.barrier!, severity: raw.severity!, person_visible: raw.person_visible }
}

export async function classify(jpegBase64: string, side: Side, sensors?: SensorSnapshot): Promise<ClassifyResult> {
  const started = performance.now()
  const result = await modelFor(side).generateContent([
    buildPrompt(sensors),
    { type: 'inlineData', inlineData: { data: jpegBase64, mimeType: 'image/jpeg' } },
  ])
  const ms = Math.round(performance.now() - started)
  return {
    reading: parseReading(result.response.text()),
    ms,
    source: result.response.inferenceSource ?? (side === 'device' ? 'on_device' : 'in_cloud'),
  }
}
