/** Rough length of visible text in HTML (for “overwrite?” checks). */
export function htmlPlainLength(html: string): number {
  if (typeof document === 'undefined') {
    return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().length
  }
  const el = document.createElement('div')
  el.innerHTML = html
  return (el.textContent || '').trim().length
}
