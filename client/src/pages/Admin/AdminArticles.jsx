import { useState } from 'react'
import { toast } from 'sonner'
import ArticleMarkdown from '../../components/ArticleMarkdown'
import StoryEditor, { StoryContent } from '../../components/StoryEditor'
import useApi from '../../utils/useApi'
import { api, formatDate } from '../../utils/api'

const blank = { title: '', summary: '', content: '', contentFormat: 'rich', imageAlt: '', authorId: '', category: 'Community', published: false, publishedAt: '' }
const dateInput = value => {
  if (!value) return ''
  const date = new Date(value)
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 16)
}

export default function AdminArticles () {
  const { items, loading, error, reload } = useApi('/admin/articles', { auth: true })
  const { items: admins, loading: adminsLoading, error: adminsError } = useApi('/admin/admins', { auth: true })
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blank)
  const [file, setFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState(false)
  const [uploading, setUploading] = useState(false)
  const open = item => {
    setEditing(item || 'new')
    setForm(item ? { ...blank, ...item, publishedAt: dateInput(item.publishedAt) } : blank)
    setFile(null)
    setPreview(false)
    setUploading(false)
  }
  const update = (key, value) => setForm(f => ({ ...f, [key]: value }))
  const save = async event => {
    event.preventDefault()
    if (uploading) return toast.error('Wait for the image upload to finish.')
    if (!form.content.trim()) return toast.error('Add some content to your story.')
    setSaving(true)
    const body = new FormData()
    for (const key of ['title', 'summary', 'content', 'contentFormat', 'imageAlt', 'authorId', 'category', 'published']) body.append(key, form[key])
    if (form.publishedAt) body.append('publishedAt', new Date(form.publishedAt).toISOString())
    if (file) body.append('file', file)
    const result = await api(`/admin/articles${editing === 'new' ? '' : `/${editing._id}`}`, { method: editing === 'new' ? 'POST' : 'PUT', body, auth: true })
    setSaving(false)
    if (!result.success) return toast.error(result.msg)
    toast.success(result.msg)
    setEditing(null)
    reload()
  }
  const remove = async item => {
    if (!window.confirm(`Delete “${item.title}” permanently?`)) return
    const result = await api(`/admin/articles/${item._id}`, { method: 'DELETE', auth: true })
    if (!result.success) return toast.error(result.msg)
    toast.success(result.msg)
    reload()
  }
  if (editing) return <form onSubmit={save} className='flex flex-col gap-5'>
    <div className='flex flex-wrap justify-between items-center gap-3'><div><p className='eyebrow'>Dev Daily editor</p><h2 className='title-2'>{editing === 'new' ? 'New story' : 'Edit story'}</h2></div><button type='button' className='btn btn-ghost' onClick={() => setEditing(null)}>Back to stories</button></div>
    <div className='grid md:grid-cols-2 gap-4'>
      <label><span className='label'>Headline *</span><input className='field' required maxLength={160} value={form.title} onChange={e => update('title', e.target.value)} /></label>
      <label><span className='label'>Writer *</span><select className='field' required value={form.authorId || ''} onChange={e => update('authorId', e.target.value)}><option value=''>{adminsLoading ? 'Loading admins…' : 'Choose an admin'}</option>{admins.filter(admin => admin.registered && admin.id).map(admin => <option key={admin.id} value={admin.id}>{admin.name || admin.email}{admin.you ? ' (you)' : ''}</option>)}</select>{adminsError && <span className='text-xs text-[var(--red)]'>{adminsError}</span>}{editing !== 'new' && !form.authorId && <span className='block text-xs text-[var(--muted)]'>Previously credited to {editing.author}. Choose an admin to save.</span>}</label>
      <label><span className='label'>Category</span><input className='field' maxLength={60} value={form.category} onChange={e => update('category', e.target.value)} /></label>
      <label><span className='label'>Publication date</span><input className='field' type='datetime-local' value={form.publishedAt} onChange={e => update('publishedAt', e.target.value)} /><span className='text-xs text-[var(--muted)]'>Leave blank to use the creation date.</span></label>
    </div>
    <label><span className='label'>Summary *</span><textarea className='field' rows={3} required maxLength={400} value={form.summary} onChange={e => update('summary', e.target.value)} /></label>
    <label><span className='label'>Cover image</span><input type='file' accept='image/jpeg,image/png,image/webp' onChange={e => setFile(e.target.files[0] || null)} />{editing !== 'new' && editing.image?.url && <span className='block text-xs text-[var(--muted)] mt-1'>An existing cover will be kept unless you choose a new one.</span>}</label>
    <label><span className='label'>Cover image description</span><input className='field' maxLength={200} value={form.imageAlt} onChange={e => update('imageAlt', e.target.value)} /><span className='text-xs text-[var(--muted)]'>Describe the image for readers using screen readers.</span></label>
    <div><div className='flex items-center justify-between gap-2 mb-2'><span className='label !mb-0'>Story *</span><button type='button' className='btn btn-ghost btn-sm' onClick={() => setPreview(p => !p)}>{preview ? 'Hide preview' : 'Preview'}</button></div>
      {form.contentFormat === 'markdown' ? <><p className='text-xs text-[var(--muted)] mb-2'>This existing story uses Markdown.</p><textarea className='field font-mono' rows={20} required maxLength={100000} value={form.content} onChange={e => update('content', e.target.value)} /></> : <StoryEditor key={editing === 'new' ? 'new' : editing._id} value={form.content} onChange={value => update('content', value)} onUploadingChange={setUploading} />}
      {preview && <div className='card p-5 mt-4 min-h-48'>{form.contentFormat === 'markdown' ? <ArticleMarkdown>{form.content || 'Nothing to preview yet.'}</ArticleMarkdown> : <StoryContent key={form.content} content={form.content} />}</div>}
    </div>
    <label className='flex items-center gap-2'><input type='checkbox' checked={form.published} onChange={e => update('published', e.target.checked)} /> Publish this story</label>
    <p className='text-sm text-[var(--muted)]'>Drafts stay private. Published stories with a future date appear when that date arrives.</p>
    <div className='flex gap-3'><button className='btn btn-ink' disabled={saving || uploading}>{saving ? 'Saving…' : 'Save story'}</button><button type='button' className='btn btn-ghost' onClick={() => setEditing(null)}>Cancel</button></div>
  </form>
  return <section><div className='flex flex-wrap justify-between items-center gap-3 mb-5'><div><p className='eyebrow'>Editorial desk</p><h2 className='title-2'>Dev Daily</h2></div><button className='btn btn-ink btn-sm' onClick={() => open(null)}>+ New story</button></div>
    {loading ? <div className='card h-32 skeleton' /> : error ? <p role='alert'>{error}</p> : !items.length ? <div className='card-soft p-8 text-center'>No stories yet. Create your first edition.</div> : <div className='card table-wrap'><table className='table'><thead><tr><th>Story</th><th>Status</th><th>Date</th><th /></tr></thead><tbody>{items.map(item => <tr key={item._id}><td>{item.title}</td><td>{item.published ? (new Date(item.publishedAt) > new Date() ? 'Scheduled' : 'Published') : 'Draft'}</td><td>{formatDate(item.publishedAt)}</td><td className='whitespace-nowrap text-right'><button className='btn btn-ghost btn-sm' onClick={() => open(item)}>Edit</button> <button className='btn btn-danger btn-sm' onClick={() => remove(item)}>Delete</button></td></tr>)}</tbody></table></div>}
  </section>
}
