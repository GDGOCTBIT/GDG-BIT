import { useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import { toast } from 'sonner'
import { api } from '../utils/api'

const StoryImage = Image.extend({
  draggable: true,
  addAttributes () {
    return {
      ...this.parent?.(),
      caption: { default: '' },
      align: { default: 'center' },
      size: { default: 'large' }
    }
  },
  renderHTML ({ HTMLAttributes }) {
    const { caption, align, size, src, alt, title } = HTMLAttributes
    const safeAlign = ['left', 'center', 'right'].includes(align) ? align : 'center'
    const safeSize = ['small', 'medium', 'large'].includes(size) ? size : 'large'
    return ['figure', { class: `story-image story-image--${safeAlign} story-image--${safeSize}` },
      ['img', { src, alt: alt || '', ...(title ? { title } : {}) }],
      ...(caption ? [['figcaption', {}, caption]] : [])]
  }
})
const extensions = [StarterKit.configure({ link: { openOnClick: false } }), StoryImage, Placeholder.configure({ placeholder: 'Start writing your story…' })]

function parseContent (value) {
  try { return JSON.parse(value) } catch { return { type: 'doc', content: [{ type: 'paragraph' }] } }
}

export function StoryContent ({ content }) {
  const editor = useEditor({ extensions, content: parseContent(content), editable: false, immediatelyRender: false })
  return <div className='article-markdown story-content'><EditorContent editor={editor} /></div>
}

export default function StoryEditor ({ value, onChange, onUploadingChange }) {
  const input = useRef(null)
  const [uploading, setUploading] = useState(false)
  const editor = useEditor({
    extensions,
    content: parseContent(value),
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor: current }) => onChange(JSON.stringify(current.getJSON()))
  })
  if (!editor) return null
  const tool = (label, action, active = false) => <button type='button' aria-pressed={active} onMouseDown={e => e.preventDefault()} onClick={action} className={`story-tool ${active ? 'is-active' : ''}`}>{label}</button>
  const upload = async e => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    onUploadingChange(true)
    const body = new FormData()
    body.append('file', file)
    const result = await api('/admin/articles/image', { method: 'POST', body, auth: true })
    setUploading(false)
    onUploadingChange(false)
    if (!result.success) return toast.error(result.msg || 'Image upload failed')
    editor.chain().focus().setImage({ src: result.url, alt: '' }).run()
    toast.success('Image added. Select it to add a description or caption.')
  }
  const editImage = () => {
    const attrs = editor.getAttributes('image')
    const alt = window.prompt('Describe this image for screen readers:', attrs.alt || '')
    if (alt === null) return
    const caption = window.prompt('Caption (optional):', attrs.caption || '')
    if (caption === null) return
    editor.chain().focus().updateAttributes('image', { alt, caption }).run()
  }
  const addLink = () => {
    const url = window.prompt('Enter a link URL:', editor.getAttributes('link').href || 'https://')
    if (url === null) return
    if (!url.trim()) editor.chain().focus().extendMarkRange('link').unsetLink().run()
    else if (/^(https?:\/\/|mailto:)/i.test(url.trim())) editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run()
    else toast.error('Use an https://, http://, or mailto: link')
  }
  return <div className='story-editor'>
    <div className='story-toolbar' role='toolbar' aria-label='Story formatting'>
      {tool('Text', () => editor.chain().focus().setParagraph().run(), editor.isActive('paragraph'))}
      {tool('H2', () => editor.chain().focus().toggleHeading({ level: 2 }).run(), editor.isActive('heading', { level: 2 }))}
      {tool('H3', () => editor.chain().focus().toggleHeading({ level: 3 }).run(), editor.isActive('heading', { level: 3 }))}
      {tool('Bold', () => editor.chain().focus().toggleBold().run(), editor.isActive('bold'))}
      {tool('Italic', () => editor.chain().focus().toggleItalic().run(), editor.isActive('italic'))}
      {tool('List', () => editor.chain().focus().toggleBulletList().run(), editor.isActive('bulletList'))}
      {tool('1. List', () => editor.chain().focus().toggleOrderedList().run(), editor.isActive('orderedList'))}
      {tool('Quote', () => editor.chain().focus().toggleBlockquote().run(), editor.isActive('blockquote'))}
      {tool('Link', addLink, editor.isActive('link'))}
      {tool('Undo', () => editor.chain().focus().undo().run())}
      {tool('Redo', () => editor.chain().focus().redo().run())}
      <button type='button' className='story-tool' disabled={uploading} onClick={() => input.current?.click()}>{uploading ? 'Uploading…' : '+ Image'}</button>
      <input ref={input} hidden type='file' accept='image/jpeg,image/png,image/webp,image/gif,image/avif' onChange={upload} />
    </div>
    {editor.isActive('image') && <div className='story-toolbar' aria-label='Selected image options'>
      {tool('Caption / description', editImage)}
      {['left', 'center', 'right'].map(align => <button type='button' className='story-tool' key={align} onMouseDown={e => e.preventDefault()} onClick={() => editor.chain().focus().updateAttributes('image', { align }).run()}>{align}</button>)}
      {['small', 'medium', 'large'].map(size => <button type='button' className='story-tool' key={size} onMouseDown={e => e.preventDefault()} onClick={() => editor.chain().focus().updateAttributes('image', { size }).run()}>{size}</button>)}
    </div>}
    <div className='article-markdown story-canvas'><EditorContent editor={editor} /></div>
    <p className='text-xs text-[var(--muted)] p-3'>Place the cursor where you want an image, then choose + Image. Select an image to change its size, alignment, or caption.</p>
  </div>
}
