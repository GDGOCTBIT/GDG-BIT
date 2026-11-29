import { useEffect, useState } from 'react'
import { api, formatDate, formatTime } from '../../utils/api'

export default function AdminLogs () {
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    api(`/admin/logs?page=${page}`, { auth: true }).then(data => {
      if (cancelled) return
      if (data.success) setResult(data)
      else setError(data.msg || 'Could not load activity logs.')
      setLoading(false)
    })
    return () => { cancelled = true }
  }, [page])

  return (
    <section aria-labelledby='activity-heading'>
      <h2 id='activity-heading' className='title-2'>Activity logs</h2>
      <p className='text-[var(--muted)] mt-2 mb-6'>Successful member and admin changes appear here from the time logging was enabled.</p>
      {loading ? <div className='card h-32 skeleton' /> : error ? <p role='alert' className='card p-5'>{error}</p> : !result?.items.length ? <p className='card p-5'>No activity recorded yet.</p> : (
        <div className='card overflow-hidden'>
          {result.items.map(item => (
            <article key={item._id} className='p-4 sm:p-5 border-b border-[var(--hairline)] last:border-b-0 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-6'>
              <div className='min-w-0'>
                <p className='font-medium break-words'>{item.action}{item.target ? ` · ${item.target}` : ''}</p>
                <p className='text-sm text-[var(--muted)] break-words'>By {item.actor}</p>
                {item.fields?.length > 0 && <p className='mono text-xs text-[var(--muted)] mt-1 break-words'>Fields: {item.fields.join(', ')}</p>}
              </div>
              <time dateTime={item.createdAt} className='mono text-xs text-[var(--muted)] whitespace-nowrap'>{formatDate(item.createdAt)} · {formatTime(item.createdAt)}</time>
            </article>
          ))}
        </div>
      )}
      {result && result.total > result.limit && <div className='flex items-center justify-center gap-4 mt-5'>
        <button className='btn' disabled={loading || page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
        <span className='mono text-sm'>Page {page} of {Math.ceil(result.total / result.limit)}</span>
        <button className='btn' disabled={loading || page * result.limit >= result.total} onClick={() => setPage(p => p + 1)}>Next</button>
      </div>}
    </section>
  )
}
