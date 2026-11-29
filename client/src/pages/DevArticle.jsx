import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { LuArrowLeft } from 'react-icons/lu'
import ArticleMarkdown from '../components/ArticleMarkdown'
import { StoryContent } from '../components/StoryEditor'
import EmptyState from '../components/EmptyState'
import { api, formatDate } from '../utils/api'
import useTitle from '../utils/useTitle'

function storyImage (item) {
  if (item?.image?.url) return { src: item.image.url, alt: item.imageAlt || '' }
  if (item?.contentFormat === 'rich') {
    try {
      const findImage = node => {
        if (node?.type === 'image' && /^https?:\/\//i.test(node.attrs?.src || '')) return { src: node.attrs.src, alt: node.attrs.alt || '' }
        for (const child of node?.content || []) { const found = findImage(child); if (found) return found }
        return null
      }
      return findImage(JSON.parse(item.content))
    } catch { return null }
  }
  return null
}

export default function DevArticle () {
  const { id } = useParams()
  const [state, setState] = useState({ loading: true })
  useTitle(state.item?.title || 'Dev Daily')
  useEffect(() => {
    let cancelled = false
    setState({ loading: true })
    api(`/dev-daily/${id}`).then(r => { if (!cancelled) setState(r.success ? { item: r.item } : { error: r.msg }) })
    return () => { cancelled = true }
  }, [id])
  const cover = storyImage(state.item)
  return <article className='wrap page-top pb-20'>
    <div className='max-w-4xl mx-auto mb-6'><Link to='/dev-daily' className='btn btn-ghost btn-sm'><LuArrowLeft /> All stories</Link></div>
    {state.loading ? <div className='card h-72 skeleton' /> : state.error ? <EmptyState title='Story unavailable' text={state.error} /> : <>
      <header className='max-w-4xl mx-auto dev-article-header'>
        <div className='dev-article-cover'>
          {cover ? <img src={cover.src} alt={cover.alt} /> : <div className='dev-article-cover-art' aria-hidden='true'><span /><span /><span /></div>}
          <div className='dev-article-cover-labels'><span>Dev Daily</span><span>{state.item.category || 'Community'}</span></div>
        </div>
        <div className='dev-article-intro'>
          <h1 className='title-1'>{state.item.title}</h1>
          <div className='dev-article-byline'>
            <img src={state.item.writer?.avatar || '/user.svg'} alt='' className='dev-article-avatar' onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = '/user.svg' }} />
            <div><p className='font-medium text-sm'>{state.item.writer?.name || state.item.author || 'GDG on Campus BIT'}</p><p className='mono text-xs text-[var(--muted)] mt-1'>{formatDate(state.item.publishedAt)}</p></div>
          </div>
        </div>
      </header>
      <div className='max-w-3xl mx-auto mt-10'>{state.item.contentFormat === 'rich' ? <StoryContent content={state.item.content} /> : <ArticleMarkdown>{state.item.content}</ArticleMarkdown>}</div>
    </>}
  </article>
}
