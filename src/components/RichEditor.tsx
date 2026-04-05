import { Image } from '@tiptap/extension-image'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect, useRef } from 'react'
import { readRasterImageAsDataUrl } from '../lib/imageDataUrl'

interface RichEditorProps {
  label: string
  value: string
  onChange: (html: string) => void
  /** Show “Insert image” for local files (embedded in HTML, like PowerPoint). Default true. */
  showInsertImage?: boolean
}

export function RichEditor({
  label,
  value,
  onChange,
  showInsertImage = true,
}: RichEditorProps) {
  const fileRef = useRef<HTMLInputElement>(null)

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({
        inline: false,
        allowBase64: true,
        HTMLAttributes: {
          class: 'tiptap-img max-w-full rounded-lg',
        },
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          'tiptap min-h-[140px] px-3 py-2 text-slate-100 focus:outline-none',
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
  })

  useEffect(() => {
    if (!editor) return
    const cur = editor.getHTML()
    if (cur !== value) {
      editor.commands.setContent(value, { emitUpdate: false })
    }
  }, [value, editor])

  const onPickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !editor) return
    try {
      const src = await readRasterImageAsDataUrl(file)
      const alt = file.name.replace(/\.[^.]+$/u, '') || 'Image'
      editor.chain().focus().setImage({ src, alt }).run()
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not insert image')
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-slate-300">{label}</label>
      <div className="overflow-hidden rounded-lg border border-slate-600 bg-slate-900/60">
        {showInsertImage ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-600 bg-slate-800/60 px-2 py-1.5">
            <input
              ref={fileRef}
              type="file"
              className="sr-only"
              accept="image/png,image/jpeg,image/jpg,image/gif,image/webp"
              aria-label="Insert image from file"
              onChange={(ev) => void onPickImage(ev)}
            />
            <button
              type="button"
              className="rounded-md border border-slate-500 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
              onClick={() => fileRef.current?.click()}
            >
              Insert image
            </button>
            <span className="text-xs text-slate-500">
              PNG, JPEG, GIF, WebP · max 5 MB · stored in this lesson
            </span>
          </div>
        ) : null}
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
