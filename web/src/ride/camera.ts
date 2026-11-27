// Rolling camera buffer. It keeps the last few seconds of small frames in
// memory, so when a bump happens we can pull out what the path looked like a
// second *before* it. Older frames are thrown away and never stored.

const FRAME_EVERY_MS = 250
const KEEP_MS = 4000
const FRAME_WIDTH = 640

interface Frame {
  t: number
  blob: Blob
}

export class FrameBuffer {
  private frames: Frame[] = []
  private timer: number | null = null
  private readonly canvas = document.createElement('canvas')
  private readonly video: HTMLVideoElement

  constructor(video: HTMLVideoElement) {
    this.video = video
  }

  start() {
    this.timer = window.setInterval(() => this.grab(), FRAME_EVERY_MS)
  }

  stop() {
    if (this.timer !== null) clearInterval(this.timer)
    this.timer = null
    this.frames = []
  }

  private grab() {
    const { video, canvas } = this
    if (!video.videoWidth) return
    const t = performance.now()
    canvas.width = FRAME_WIDTH
    canvas.height = Math.round((video.videoHeight / video.videoWidth) * FRAME_WIDTH)
    canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        this.frames.push({ t, blob })
        while (this.frames.length && this.frames[0].t < t - KEEP_MS) this.frames.shift()
      },
      'image/jpeg',
      0.75,
    )
  }

  /** The frame closest to `leadMs` before time `t` (same clock as performance.now()). */
  frameBefore(t: number, leadMs = 1000): { blob: Blob; leadMs: number } | null {
    const target = t - leadMs
    let best: Frame | null = null
    for (const frame of this.frames) {
      if (frame.t > t) break
      if (!best || Math.abs(frame.t - target) < Math.abs(best.t - target)) best = frame
    }
    return best ? { blob: best.blob, leadMs: Math.round(t - best.t) } : null
  }
}

/** Opens the rear camera. Video only; no sound is ever recorded. */
export function openRearCamera(): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
  })
}
