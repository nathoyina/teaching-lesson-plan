import type { AiSettings } from '../../types'

/** Matches docs: https://ai.google.dev/gemini-api/docs/imagen */
const IMAGEN_MODEL = 'imagen-4.0-fast-generate-001'

function buildPredictUrl(): string {
  const path = `/v1beta/models/${encodeURIComponent(IMAGEN_MODEL)}:predict`
  return path
}

const BASE64_KEYS = [
  'bytesBase64Encoded',
  'bytes_base64_encoded',
  'imageBytes',
  'image_bytes',
  'bytesBase64',
] as const

/** Fallback: find first long base64-looking string under known keys (API shape drift). */
function deepFindImageBase64(obj: unknown, depth = 0): string | null {
  if (depth > 10 || obj === null || obj === undefined) return null
  if (typeof obj === 'string') return null
  if (Array.isArray(obj)) {
    for (const el of obj) {
      const hit = deepFindImageBase64(el, depth + 1)
      if (hit) return hit
    }
    return null
  }
  if (typeof obj !== 'object') return null
  const r = obj as Record<string, unknown>
  for (const k of BASE64_KEYS) {
    const v = r[k]
    if (typeof v === 'string' && v.length > 200) return v
  }
  for (const v of Object.values(r)) {
    const hit = deepFindImageBase64(v, depth + 1)
    if (hit) return hit
  }
  return null
}

function extractBase64(data: unknown): { base64: string; mime: string } | null {
  if (!data || typeof data !== 'object') return null
  const root = data as Record<string, unknown>

  const tryPred = (p: Record<string, unknown>) => {
    const b =
      typeof p.bytesBase64Encoded === 'string'
        ? p.bytesBase64Encoded
        : typeof p.bytesBase64 === 'string'
          ? p.bytesBase64
          : null
    if (!b) return null
    const mime =
      typeof p.mimeType === 'string' && p.mimeType.startsWith('image/')
        ? p.mimeType
        : 'image/png'
    return { base64: b, mime }
  }

  if (Array.isArray(root.predictions) && root.predictions.length > 0) {
    const first = root.predictions[0]
    if (first && typeof first === 'object') {
      const hit = tryPred(first as Record<string, unknown>)
      if (hit) return hit
      const deep = deepFindImageBase64(first)
      if (deep) return { base64: deep, mime: 'image/png' }
    }
  }

  const generated =
    root.generatedImages ?? root.generated_images
  if (Array.isArray(generated) && generated.length > 0) {
    const g = generated[0]
    if (g && typeof g === 'object') {
      const o = g as Record<string, unknown>
      const img = o.image ?? o.Image
      if (img && typeof img === 'object') {
        const im = img as Record<string, unknown>
        const b64 =
          typeof im.imageBytes === 'string'
            ? im.imageBytes
            : typeof im.image_bytes === 'string'
              ? im.image_bytes
              : typeof im.bytesBase64Encoded === 'string'
                ? im.bytesBase64Encoded
                : typeof im.bytes_base64_encoded === 'string'
                  ? im.bytes_base64_encoded
                  : null
        if (b64) {
          return { base64: b64, mime: 'image/png' }
        }
      }
    }
  }

  const fallback = deepFindImageBase64(data)
  if (fallback) return { base64: fallback, mime: 'image/png' }

  return null
}

/**
 * One Imagen prediction → data URL suitable for <img src> (embedded in slides).
 */
export async function imagenGenerateDataUrl(
  ai: AiSettings,
  prompt: string,
): Promise<string> {
  const trimmed = prompt.trim().slice(0, 480)
  if (!trimmed) {
    throw new Error('Empty image prompt')
  }

  const path = buildPredictUrl()
  const useProxy = import.meta.env.DEV && ai.useDevProxy
  const url = useProxy
    ? `/gemini-api${path}`
    : `https://generativelanguage.googleapis.com${path}`

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (!useProxy) {
    const key = ai.geminiApiKey.trim()
    if (!key) {
      throw new Error(
        'No Gemini API key for Imagen. Add one under Profile → AI or use the dev proxy.',
      )
    }
    headers['x-goog-api-key'] = key
  }

  const body = {
    instances: [{ prompt: trimmed }],
    parameters: {
      sampleCount: 1,
      aspectRatio: '16:9',
    },
  }

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })

  const text = await res.text()
  let data: unknown
  try {
    data = JSON.parse(text) as unknown
  } catch {
    throw new Error(text.slice(0, 400) || `HTTP ${res.status}`)
  }

  if (!res.ok) {
    const err = data as { error?: { message?: string } }
    throw new Error(
      err.error?.message || text.slice(0, 400) || `HTTP ${res.status}`,
    )
  }

  const extracted = extractBase64(data)
  if (!extracted) {
    throw new Error(
      'Unexpected Imagen response shape — check API access (Imagen may require a paid tier).',
    )
  }

  return `data:${extracted.mime};base64,${extracted.base64}`
}
