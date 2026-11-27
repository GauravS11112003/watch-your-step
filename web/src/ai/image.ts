// Turns any dropped photo into a small JPEG. The on-device model only takes
// JPEG or PNG, and a smaller image is faster and uses fewer tokens.

const MAX_EDGE = 768

export interface PreparedImage {
  /** For showing the photo on the page. */
  url: string
  /** JPEG bytes as base64, without the "data:" prefix. */
  base64: string
}

export async function prepareImage(file: Blob): Promise<PreparedImage> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
  return { url: dataUrl, base64: dataUrl.slice(dataUrl.indexOf(',') + 1) }
}
