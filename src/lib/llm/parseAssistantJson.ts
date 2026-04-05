/** Strips optional ```json fences and parses JSON. */
export function parseAssistantJson(raw: string): unknown {
  let s = raw.trim()
  if (s.startsWith('```')) {
    s = s.replace(/^```(?:json)?\s*/i, '')
    const fence = s.lastIndexOf('```')
    if (fence !== -1) s = s.slice(0, fence)
    s = s.trim()
  }
  return JSON.parse(s) as unknown
}
