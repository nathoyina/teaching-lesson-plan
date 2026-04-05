import DOMPurify from 'dompurify'
import type { Config } from 'dompurify'

/** Safe https images + raster data URLs from “Insert image” (embedded like PowerPoint). */
const CONFIG: Config = {
  USE_PROFILES: { html: true },
  ADD_TAGS: ['img'],
  ADD_ATTR: [
    'src',
    'alt',
    'width',
    'height',
    'loading',
    'decoding',
    'class',
    'referrerpolicy',
  ],
  ADD_DATA_URI_TAGS: ['img'],
}

let dataImageHookRegistered = false

function ensureDataImageHook(): void {
  if (dataImageHookRegistered || typeof window === 'undefined') return
  dataImageHookRegistered = true
  DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
    if (node.nodeName !== 'IMG' || data.attrName !== 'src') return
    const v = data.attrValue
    if (typeof v !== 'string' || !v.startsWith('data:image/')) return
    const ok =
      /^data:image\/(png|jpeg|jpg|gif|webp);base64,/i.test(v) &&
      v.length < 12_000_000
    if (ok) {
      data.forceKeepAttr = true
    }
  })
}

export function sanitizeHtml(dirty: string): string {
  ensureDataImageHook()
  return DOMPurify.sanitize(dirty, CONFIG)
}
