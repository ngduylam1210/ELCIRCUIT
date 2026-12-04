import { readDetection, type Detection } from './schema'

const errors: Record<string, string> = {
  'vision-unavailable': 'Image analysis is unavailable on this server. You can still analyze the circuit description.',
  'vision-failed': 'The image could not be transcribed. Try a clearer schematic or add a description.',
  busy: 'Image analysis is busy. Try again in a moment.',
  input: 'Use a PNG or JPG image up to 5 MB with a short circuit description.',
}

export function fileDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('The image file could not be read.'))
    reader.readAsDataURL(file)
  })
}

export async function analyzeImage(image: File, description: string, language: string, signal: AbortSignal): Promise<Detection> {
  const imageData = await fileDataUrl(image)
  signal.throwIfAborted()
  const response = await fetch('/api/circuit-analysis', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: imageData, description, language }), signal,
  }).catch(() => { throw new Error(errors['vision-unavailable']) })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new Error(errors[data?.error] ??
    'Image analysis is unavailable on this server. You can still analyze the circuit description.')
  return readDetection(data)
}
