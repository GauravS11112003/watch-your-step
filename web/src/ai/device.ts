// Is Chrome's built-in model here, and is it ready?
// Only used to show status and start the download. Inference itself always
// goes through Firebase AI Logic (see barrier.ts).

import { modelFor } from './barrier'

export type DeviceStatus = 'unsupported' | 'unavailable' | 'downloadable' | 'downloading' | 'available'

interface LanguageModelGlobal {
  availability(options: unknown): Promise<Exclude<DeviceStatus, 'unsupported'>>
}

export async function deviceStatus(): Promise<DeviceStatus> {
  const lm = (self as unknown as { LanguageModel?: LanguageModelGlobal }).LanguageModel
  if (!lm) return 'unsupported'
  try {
    return await lm.availability({
      expectedInputs: [{ type: 'text', languages: ['en'] }, { type: 'image' }],
      expectedOutputs: [{ type: 'text', languages: ['en'] }],
    })
  } catch {
    return 'unavailable'
  }
}

/** Must be called from a click. Reports progress from 0 to 1. */
export function downloadDeviceModel(onProgress: (fraction: number) => void): Promise<void> {
  return modelFor('device').initializeDeviceModel(onProgress)
}
