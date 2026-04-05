/** Keep lesson data under localStorage practical limits. */
export const MAX_IMAGE_FILE_BYTES = 5 * 1024 * 1024

const ALLOWED_MIME = /^image\/(png|jpeg|jpg|gif|webp)$/i

export function isAllowedRasterImageFile(file: File): boolean {
  return ALLOWED_MIME.test(file.type)
}

export function readRasterImageAsDataUrl(file: File): Promise<string> {
  if (!isAllowedRasterImageFile(file)) {
    return Promise.reject(
      new Error('Use PNG, JPEG, GIF, or WebP (not SVG for safety).'),
    )
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return Promise.reject(
      new Error(`Image too large (max ${MAX_IMAGE_FILE_BYTES / 1024 / 1024} MB).`),
    )
  }
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => {
      const s = r.result
      if (typeof s !== 'string') {
        reject(new Error('Could not read image'))
        return
      }
      resolve(s)
    }
    r.onerror = () => reject(new Error('Could not read file'))
    r.readAsDataURL(file)
  })
}
