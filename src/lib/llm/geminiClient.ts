import type { AiSettings } from '../../types'

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> }
  }>
  error?: { message?: string; code?: number }
}

/**
 * Calls Gemini generateContent (JSON response). Uses dev proxy when configured
 * so the API key can come from encrypted env (env-enc) instead of the browser.
 */
export async function geminiGenerateJson(
  ai: AiSettings,
  systemPrompt: string,
  userPrompt: string,
  options?: {
    /** When set, response is constrained to this schema (requires model support). */
    responseJsonSchema?: Record<string, unknown>
  },
): Promise<string> {
  const model = ai.model.trim() || 'gemini-2.0-flash'
  const path = `/v1beta/models/${encodeURIComponent(model)}:generateContent`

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
        'No Gemini API key. Add one under Profile → AI, or enable “Dev server proxy” and use GEMINI_API_KEY from env-enc / .env.local.',
      )
    }
    headers['x-goog-api-key'] = key
  }

  const body = {
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      temperature: 0.65,
      responseMimeType: 'application/json',
      ...(options?.responseJsonSchema
        ? { responseJsonSchema: options.responseJsonSchema }
        : {}),
    },
  }

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })

  const text = await res.text()
  let data: GeminiGenerateResponse
  try {
    data = JSON.parse(text) as GeminiGenerateResponse
  } catch {
    throw new Error(text.slice(0, 500) || `HTTP ${res.status}`)
  }

  if (!res.ok) {
    throw new Error(data.error?.message || text.slice(0, 500) || `HTTP ${res.status}`)
  }

  const out = data.candidates?.[0]?.content?.parts?.[0]?.text
  if (typeof out !== 'string' || !out.trim()) {
    throw new Error('Empty response from Gemini')
  }
  return out.trim()
}
