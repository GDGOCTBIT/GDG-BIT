import { Link } from 'react-router-dom'
import { LuArrowUpRight } from 'react-icons/lu'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import useApi from '../utils/useApi'
import useTitle from '../utils/useTitle'
import { formatDate } from '../utils/api'

export default function DevDaily () {
  useTitle('Dev Daily')
  const { items, loading, error } = useApi('/dev-daily')
  return <>
    <PageHeader tag='Dev Daily' title={<>Ideas worth <b>sharing.</b></>} text='A community-curated read on technology, campus life, and the stories shaping what we build.' tone='yellow' dot='var(--yellow)' />
    <section className='wrap pt-10 pb-16'>
      <div className='flex items-end justify-between gap-4 border-b-2 border-[var(--outline)] pb-4 mb-7'>
        <div><p className='eyebrow mb-2'>From the community</p><h2 className='title-2'>The latest edition</h2></div>
        <span className='mono text-xs text-[var(--muted)] hidden sm:block'>CURATED BY GDG ON CAMPUS BIT</span>
      </div>
      {loading && <div className='card h-72 skeleton' />}
      {error && <EmptyState title='Could not load stories' text={error} tone='red' />}
      {!loading && !error && !items.length && <EmptyState title='The first edition is on its way' text='Check back soon for stories from our community.' />}
      {!!items.length && <div className='dev-news-grid'>
        {items.map((item, i) => <Link key={item._id} to={`/dev-daily/${item._id}`} className={`dev-news-card card lift group ${i === 0 ? 'dev-news-feature' : ''}`}>
          <div className='dev-news-image' style={{ background: ['var(--blue-pa)', 'var(--yellow-pa)', 'var(--green-pa)', 'var(--red-pa)'][i % 4] }}>
            {item.image?.url ? <img src={item.image.url} alt='' loading={i === 0 ? 'eager' : 'lazy'} /> : <span aria-hidden='true' className='dev-news-placeholder'>{String(i + 1).padStart(2, '0')}<b>✳</b></span>}
          </div>
          <div className='dev-news-copy'>
            <p className='mono text-xs uppercase tracking-wider text-[var(--muted)]'>{item.category || 'Community'} <span aria-hidden='true'> / </span> {formatDate(item.publishedAt)}</p>
            <h3 className='dev-news-title'>{item.title}</h3>
            <p className='text-[var(--muted)] leading-relaxed line-clamp-3'>{item.summary}</p>
            <span className='mt-auto pt-4 flex justify-between items-center font-medium text-sm'>Read story <LuArrowUpRight size={20} className='transition-transform group-hover:translate-x-1 group-hover:-translate-y-1' /></span>
          </div>
        </Link>)}
      </div>}
    </section>
  </>
}
