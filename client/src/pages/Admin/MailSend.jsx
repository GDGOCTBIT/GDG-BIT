import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { api } from '../../utils/api'
import useApi from '../../utils/useApi'
import { parseCSV } from '../../utils/csv'
import AdminSearch from './AdminSearch'
import { matchesSearch } from '../../utils/adminSearch'
import { renderCertificate, canvasToPdfBlob } from '../../utils/certRender'

const toBase64 = blob => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(String(reader.result).split(',')[1])
  reader.onerror = reject
  reader.readAsDataURL(blob)
})

export default function MailSend () {
  const { items: templates } = useApi('/admin/mail-templates', { auth: true })
  const { items: certTemplates } = useApi('/admin/cert-templates', { auth: true })
  const { items: members } = useApi('/admin/members', { auth: true })
  const { items: batches, reload } = useApi('/admin/mail-batches', { auth: true })
  const [templateId, setTemplateId] = useState('')
  const [source, setSource] = useState('members')
  const [certTemplateId, setCertTemplateId] = useState('')
  const [certificates, setCertificates] = useState([])
  const [csv, setCsv] = useState([])
  const [selected, setSelected] = useState({})
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(null)
  const [busy, setBusy] = useState(false)
  const stop = useRef(false)
  useEffect(() => {
    if (!certTemplateId) { setCertificates([]); return }
    let live = true
    api(`/admin/mail-certificates?templateId=${encodeURIComponent(certTemplateId)}`, { auth: true }).then(res => {
      if (!live) return
      if (res.success) setCertificates(res.items); else toast.error(res.msg)
    })
    return () => { live = false }
  }, [certTemplateId])
  useEffect(() => () => { stop.current = true }, [])
  const options = source === 'members' ? members.filter(m => m.email).map(m => ({ id: m._id, name: m.name, email: m.email }))
    : source === 'certificates' ? certificates.map(c => ({ id: c._id, name: c.fullName, email: c.email, certificateId: c._id })) : csv
  const visible = options.filter(m => matchesSearch(query, m.name, m.email))
  const chosen = options.filter(m => selected[m.id])
  const changeSource = value => { setSource(value); setSelected({}); setQuery('') }
  const importCsv = async e => {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    const parsed = parseCSV(await file.text())
    const rows = parsed.rows.map((row, i) => {
      const r = Object.fromEntries(Object.entries(row).map(([k, v]) => [k.trim().toLowerCase(), String(v).trim()]))
      return { id: String(i), name: r.name || r.fullname || r['full name'] || '', email: r.email || '' }
    })
    setCsv(rows); setSelected({}); if (!rows.length) toast.error('CSV has no rows')
  }
  const create = async () => {
    if (!templateId || !chosen.length) return toast.error('Choose an email template and recipients.')
    if (!window.confirm(`Create a batch for ${chosen.length} recipients? You can review it before sending.`)) return
    const res = await api('/admin/mail-batches', { method: 'POST', auth: true, body: { templateId, recipients: chosen } })
    if (!res.success) return toast.error(res.msg)
    setActive(res.item); reload(); toast.success('Batch created. Review it, then press Start sending.')
  }
  const run = async batch => {
    if (!window.confirm('Send pending emails one by one? Keep this page open while sending.')) return
    setBusy(true); stop.current = false
    let current = batch
    while (!stop.current) {
      const recipient = current.recipients.find(r => r.status === 'pending')
      if (!recipient) break
      let pdf
      if (recipient.certificateId) {
        const result = await api(`/admin/mail-certificates/${encodeURIComponent(recipient.certificateId)}`, { auth: true })
        const cert = result.item
        const tpl = certTemplates.find(t => String(t._id) === cert?.templateId)
        if (!result.success || !tpl) { toast.error('Could not load the certificate or its template.'); break }
        try { pdf = await toBase64(await canvasToPdfBlob(await renderCertificate(tpl, { values: cert.values, id: cert._id, verifyUrl: cert.verifyURL }))) }
        catch { toast.error('Could not render the certificate PDF.'); break }
      }
      const result = await api(`/admin/mail-batches/${current._id}/recipients/${recipient._id}/send`, { method: 'POST', auth: true, body: { pdf } })
      if (!result.success) {
        toast.error(result.msg)
        const refreshed = await api(`/admin/mail-batches/${current._id}`, { auth: true })
        if (refreshed.success) setActive(refreshed.item)
        break
      }
      current = result.item; setActive(current)
      await new Promise(resolve => setTimeout(resolve, 1200))
    }
    setBusy(false); reload()
  }
  const resolve = async (recipient, status) => {
    if (!window.confirm(status === 'pending' ? 'Retry only after checking whether this email arrived. Retry may cause a duplicate. Continue?' : 'Mark this email as sent?')) return
    const res = await api(`/admin/mail-batches/${active._id}/recipients/${recipient._id}/resolve`, { method: 'POST', auth: true, body: { status } })
    if (!res.success) return toast.error(res.msg)
    setActive(res.item); reload()
  }
  return <div className='flex flex-col gap-5'>
    <div className='card p-5 flex flex-col gap-4'>
      <h2 className='title-2'>Send email</h2>
      <p className='text-sm'>Select a saved email template and recipients. Emails send individually while this page stays open.</p>
      <label>Email template<select className='field' value={templateId} onChange={e => setTemplateId(e.target.value)}><option value=''>Choose a template</option>{templates.map(t => <option key={t._id} value={t._id}>{t.name} — {t.subject}</option>)}</select></label>
      <label>Recipients<select className='field' value={source} onChange={e => changeSource(e.target.value)}><option value='members'>Members</option><option value='csv'>CSV upload</option><option value='certificates'>Issued certificates</option></select></label>
      {source === 'csv' && <label>CSV with name and email columns<input className='field' type='file' accept='.csv,text/csv' onChange={importCsv} /></label>}
      {source === 'certificates' && <label>Certificate design<select className='field' value={certTemplateId} onChange={e => { setCertTemplateId(e.target.value); setSelected({}) }}><option value=''>Choose a certificate design</option>{certTemplates.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}</select><span className='text-sm'>Each selected recipient receives their own PDF certificate.</span></label>}
      <div className='flex gap-2 flex-wrap'><AdminSearch value={query} onChange={setQuery} label='Search recipients' placeholder='Search name or email…' /><button className='btn btn-ghost btn-sm' onClick={() => setSelected(prev => ({ ...prev, ...Object.fromEntries(visible.map(m => [m.id, true])) }))}>Select visible</button><button className='btn btn-ghost btn-sm' onClick={() => setSelected({})}>Clear selection</button></div>
      <p className='text-sm'>{chosen.length} selected · {visible.length} shown {source === 'members' && '· up to 1,000 verified members'} {source === 'certificates' && '· up to 2,000 issued certificates'}</p>
      <div className='max-h-64 overflow-auto border rounded p-2'>{visible.map(m => <label key={m.id} className='flex gap-2 items-center p-2'><input type='checkbox' checked={!!selected[m.id]} onChange={e => setSelected(prev => ({ ...prev, [m.id]: e.target.checked }))} /><span>{m.name} <span className='text-xs'>({m.email || 'missing email'})</span></span></label>)}{!visible.length && <p className='p-2 text-sm'>No recipients found.</p>}</div>
      <button className='btn btn-ink self-start' onClick={create}>Review batch</button>
    </div>
    {active && <div className='card p-5 flex flex-col gap-3'><h2 className='title-2'>Batch: {active.subject}</h2><p className='text-sm'>Sent {active.recipients.filter(r => r.status === 'sent').length} / {active.recipients.length}. Check uncertain messages before retrying.</p><div className='flex gap-2'><button className='btn btn-ink btn-sm' disabled={busy || !active.recipients.some(r => r.status === 'pending')} onClick={() => run(active)}>Start sending</button>{busy && <button className='btn btn-ghost btn-sm' onClick={() => { stop.current = true }}>Pause after current email</button>}</div><div className='max-h-64 overflow-auto'>{active.recipients.map(r => <div key={r._id} className='flex flex-wrap items-center gap-2 py-2 border-b'><span className='flex-1'>{r.name} · {r.email} — {r.status}{r.error && ` (${r.error})`}</span>{['uncertain', 'failed', 'sending'].includes(r.status) && !busy && <><button className='btn btn-ghost btn-sm' onClick={() => resolve(r, 'pending')}>Retry</button><button className='btn btn-ghost btn-sm' onClick={() => resolve(r, 'sent')}>Mark sent</button></>}</div>)}</div></div>}
    <div className='card p-5'><h2 className='title-2 mb-3'>Recent batches</h2>{batches.map(b => <button key={b._id} className='block text-left py-2 underline' disabled={busy} onClick={() => setActive(b)}>{b.subject} · {b.recipients.filter(r => r.status === 'sent').length}/{b.recipients.length} sent · {new Date(b.createdAt).toLocaleString()}</button>)}{!batches.length && <p>No batches yet.</p>}</div>
  </div>
}
