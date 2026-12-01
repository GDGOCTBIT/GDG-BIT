import { useRef, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import { LuArrowLeft, LuBold, LuItalic, LuUnderline, LuList, LuListOrdered, LuHeading1, LuHeading2, LuQuote, LuLink, LuUnlink, LuImage, LuUndo2, LuRedo2, LuMinus, LuCode, LuEye, LuUpload } from 'react-icons/lu'
import { toast } from 'sonner'
import { api } from '../../utils/api'
import useApi from '../../utils/useApi'

const EmailImage = Image.extend({
  addAttributes () { return { ...this.parent?.(), width: { default: null, parseHTML: el => el.getAttribute('width'), renderHTML: attrs => attrs.width ? { width: attrs.width, style: `width:${attrs.width}px;max-width:100%;height:auto` } : {} } } }
})

function Editor ({ item, close, saved }) {
  const [name, setName] = useState(item?.name || '')
  const [subject, setSubject] = useState(item?.subject || '')
  const fileRef = useRef(null)
  const [preview, setPreview] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const editor = useEditor({ extensions: [StarterKit, EmailImage, Link.configure({ openOnClick: false })], content: item?.body || '<p>Hello {{name}},</p><p>Write your message here.</p>', shouldRerenderOnTransaction: true })
  const save = async () => {
    if (!name.trim() || !subject.trim() || !editor || editor.isEmpty) return toast.error('Add a template name, subject and message.')
    setSaving(true)
    const res = await api(`/admin/mail-templates${item?._id ? `/${item._id}` : ''}`, { method: item?._id ? 'PUT' : 'POST', auth: true, body: { name, subject, body: editor?.getHTML() } })
    setSaving(false)
    if (!res.success) return toast.error(res.msg)
    toast.success(res.msg); saved()
  }
  const insertUrl = type => {
    const url = window.prompt(`Enter a https URL for the ${type}:`)
    if (!url) return
    try { if (new URL(url).protocol !== 'https:') throw new Error() } catch { return toast.error('Enter a valid https URL') }
    if (type === 'image') editor.chain().focus().setImage({ src: url }).run()
    else editor.chain().focus().setLink({ href: url }).run()
  }
  const uploadImage = async e => {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    setUploading(true)
    const data = new FormData(); data.append('file', file)
    const res = await api('/admin/mail-images', { method: 'POST', auth: true, body: data })
    setUploading(false)
    if (!res.success) return toast.error(res.msg)
    editor.chain().focus().setImage({ src: res.url }).run()
  }
  const tools = [
    ['Undo', LuUndo2, () => editor.chain().focus().undo().run(), false], ['Redo', LuRedo2, () => editor.chain().focus().redo().run(), false],
    ['Heading 1', LuHeading1, () => editor.chain().focus().toggleHeading({ level: 1 }).run(), editor?.isActive('heading', { level: 1 })],
    ['Heading 2', LuHeading2, () => editor.chain().focus().toggleHeading({ level: 2 }).run(), editor?.isActive('heading', { level: 2 })],
    ['Bold', LuBold, () => editor.chain().focus().toggleBold().run(), editor?.isActive('bold')], ['Italic', LuItalic, () => editor.chain().focus().toggleItalic().run(), editor?.isActive('italic')], ['Underline', LuUnderline, () => editor.chain().focus().toggleUnderline().run(), editor?.isActive('underline')],
    ['Bullet list', LuList, () => editor.chain().focus().toggleBulletList().run(), editor?.isActive('bulletList')], ['Numbered list', LuListOrdered, () => editor.chain().focus().toggleOrderedList().run(), editor?.isActive('orderedList')],
    ['Quote', LuQuote, () => editor.chain().focus().toggleBlockquote().run(), editor?.isActive('blockquote')], ['Code', LuCode, () => editor.chain().focus().toggleCode().run(), editor?.isActive('code')],
    ['Divider', LuMinus, () => editor.chain().focus().setHorizontalRule().run(), false], ['Link', LuLink, () => insertUrl('link'), editor?.isActive('link')], ['Remove link', LuUnlink, () => editor.chain().focus().unsetLink().run(), false], ['Image URL', LuImage, () => insertUrl('image'), false]
  ]
  const previewHtml = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#f2f4f7;font-family:Arial,sans-serif;color:#202124;padding:24px}main{background:#fff;max-width:620px;margin:auto;padding:32px;line-height:1.6}img{max-width:100%;height:auto}a{color:#1a73e8}blockquote{border-left:3px solid #dadce0;margin-left:0;padding-left:16px;color:#5f6368}@media(max-width:500px){body{padding:10px}main{padding:20px}}</style></head><body><main>${editor?.getHTML() || ''}</main></body></html>`
  return <div className='mail-editor'>
    <div className='mail-editor-header'><div><button className='mail-back' onClick={close}><LuArrowLeft aria-hidden='true' /> Templates</button><h2 className='title-2'>{item ? 'Edit template' : 'Create a template'}</h2><p>Build a reusable message for your community.</p></div><div className='mail-editor-actions'><button className='btn btn-ghost btn-sm' onClick={() => setPreview(!preview)}><LuEye aria-hidden='true' /> {preview ? 'Edit' : 'Preview'}</button><button className='btn btn-ink btn-sm' onClick={save} disabled={saving || uploading}>{saving ? 'Saving…' : 'Save template'}</button></div></div>
    <div className='mail-editor-meta'><label>Template name<input className='field' placeholder='e.g. Event certificates' value={name} onChange={e => setName(e.target.value)} /></label><label>Subject line<input className='field' placeholder='e.g. Your certificate is here, {{name}}' value={subject} onChange={e => setSubject(e.target.value)} /></label></div>
    <div className='mail-personalize'><span>Personalize</span>{[['Name', '{{name}}'], ['Email', '{{email}}'], ['Verification link', '{{verify_url}}']].map(([label, token]) => <button key={token} disabled={preview || !editor} onClick={() => editor.chain().focus().insertContent(token).run()}>+ {label}</button>)}<small>Insert at the cursor</small></div>
    <div className='mail-compose'>
      <div className='mail-compose-heading'><div><strong>{preview ? 'Email preview' : 'Message'}</strong><span>{preview ? 'Preview is approximate; email clients may render differently.' : 'Format your message and add images or links.'}</span></div></div>
      {!preview && <div className='mail-toolbar' role='toolbar' aria-label='Email formatting'>
        {tools.map(([label, Icon, action, active]) => <button key={label} title={label} aria-label={label} aria-pressed={!!active} disabled={!editor} onMouseDown={e => e.preventDefault()} onClick={action}><Icon size={17} aria-hidden='true' /></button>)}
        <button className='mail-upload-button' disabled={uploading} onMouseDown={e => e.preventDefault()} onClick={() => fileRef.current?.click()}><LuUpload size={16} aria-hidden='true' /> {uploading ? 'Uploading…' : 'Upload image'}</button>
        <input ref={fileRef} type='file' accept='image/png,image/jpeg,image/webp,image/gif' hidden onChange={uploadImage} />
        {editor?.isActive('image') && <select aria-label='Image width' value={editor.getAttributes('image').width || ''} onChange={e => editor.chain().focus().updateAttributes('image', { width: e.target.value || null }).run()}><option value=''>Original size</option><option value='200'>Small</option><option value='400'>Medium</option><option value='600'>Large</option></select>}
      </div>}
      <div className={preview ? 'hidden' : 'mail-paper'}><EditorContent editor={editor} /></div>
      {preview && <iframe className='mail-preview' title='Email preview' sandbox='' srcDoc={previewHtml} />}
    </div>
  </div>
}

export default function MailTemplates () {
  const { items, loading, error, reload } = useApi('/admin/mail-templates', { auth: true })
  const [editing, setEditing] = useState(null)
  if (editing) return <Editor item={editing === 'new' ? null : editing} close={() => setEditing(null)} saved={() => { setEditing(null); reload() }} />
  const remove = async item => {
    if (!window.confirm(`Delete “${item.name}”?`)) return
    const res = await api(`/admin/mail-templates/${item._id}`, { method: 'DELETE', auth: true })
    if (res.success) { toast.success(res.msg); reload() } else toast.error(res.msg)
  }
  return <div className='flex flex-col gap-4'>
    <div className='flex justify-between items-center'><h2 className='title-2'>Email templates</h2><button className='btn btn-ink btn-sm' onClick={() => setEditing('new')}>+ New template</button></div>
    {loading && <p>Loading…</p>}{error && <p>{error}</p>}
    {!loading && !items.length && <p>No email templates yet.</p>}
    {items.map(item => <div className='card p-4 flex flex-wrap items-center gap-3' key={item._id}><div className='flex-1'><b>{item.name}</b><p className='text-sm'>{item.subject}</p></div><button className='btn btn-ghost btn-sm' onClick={() => setEditing(item)}>Edit</button><button className='btn btn-danger btn-sm' onClick={() => remove(item)}>Delete</button></div>)}
  </div>
}
