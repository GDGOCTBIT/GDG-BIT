import { useRef, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import { toast } from 'sonner'
import { api } from '../../utils/api'
import useApi from '../../utils/useApi'

function Editor ({ item, close, saved }) {
  const [name, setName] = useState(item?.name || '')
  const [subject, setSubject] = useState(item?.subject || '')
  const fileRef = useRef(null)
  const editor = useEditor({ extensions: [StarterKit, Image, Link.configure({ openOnClick: false })], content: item?.body || '<p>Hello {{name}},</p>' })
  const save = async () => {
    const res = await api(`/admin/mail-templates${item?._id ? `/${item._id}` : ''}`, { method: item?._id ? 'PUT' : 'POST', auth: true, body: { name, subject, body: editor?.getHTML() } })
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
    const data = new FormData(); data.append('file', file)
    const res = await api('/admin/mail-images', { method: 'POST', auth: true, body: data })
    if (!res.success) return toast.error(res.msg)
    editor.chain().focus().setImage({ src: res.url }).run()
  }
  return <div className='card p-5 flex flex-col gap-3'>
    <h2 className='title-2'>{item ? 'Edit email template' : 'New email template'}</h2>
    <label>Template name<input className='field' value={name} onChange={e => setName(e.target.value)} /></label>
    <label>Subject<input className='field' value={subject} onChange={e => setSubject(e.target.value)} /></label>
    <p className='text-sm'>Placeholders: {'{{name}}'}, {'{{email}}'}, {'{{verify_url}}'}.</p>
    <div className='flex flex-wrap gap-2'>
      <button className='btn btn-ghost btn-sm' onClick={() => editor?.chain().focus().toggleBold().run()}>Bold</button>
      <button className='btn btn-ghost btn-sm' onClick={() => editor?.chain().focus().toggleItalic().run()}>Italic</button>
      <button className='btn btn-ghost btn-sm' onClick={() => editor?.chain().focus().toggleBulletList().run()}>List</button>
      <button className='btn btn-ghost btn-sm' onClick={() => insertUrl('link')}>Link</button>
      <button className='btn btn-ghost btn-sm' onClick={() => insertUrl('image')}>Image URL</button>
      <button className='btn btn-ghost btn-sm' onClick={() => fileRef.current?.click()}>Upload image</button>
      <input ref={fileRef} type='file' accept='image/png,image/jpeg,image/webp,image/gif' hidden onChange={uploadImage} />
    </div>
    <div className='field min-h-40'><EditorContent editor={editor} /></div>
    <div className='flex gap-2'><button className='btn btn-ink' onClick={save}>Save template</button><button className='btn btn-ghost' onClick={close}>Cancel</button></div>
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
