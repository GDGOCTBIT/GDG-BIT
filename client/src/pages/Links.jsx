import { LuArrowUpRight } from 'react-icons/lu'
import SocialIcon from '../components/SocialIcon'
import LinkThumb from '../components/LinkThumb'
import { linkHost } from '../utils/links'
import useSettings from '../utils/useSettings'
import useTitle from '../utils/useTitle'

const safeHref = url => /^mailto:/i.test(url) || /^https?:\/\//i.test(url) ? url : `https://${url}`

export default function Links () {
  useTitle('All links')
  const { socials, links } = useSettings()

  return (
    <main className='wrap page-top pb-16'>
      <div className='max-w-2xl mx-auto'>
        <header className='text-center flex flex-col items-center pt-4 sm:pt-8'>
          <div className='w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] bg-white border-2 border-[var(--outline)] shadow-[4px_4px_0_var(--outline)] flex items-center justify-center p-4'>
            <img src='/brand/gdg-mark-256.png' alt='' className='w-full h-full object-contain' />
          </div>
          <p className='eyebrow mt-7'>Google Developer Groups</p>
          <h1 className='title-1 mt-2'>GDG on Campus <b>BIT</b></h1>
          <p className='text-[var(--muted)] mt-3 max-w-md'>Your shortcut to our community, events, resources, and everything we’re building together.</p>
        </header>

        {!!links.length && <section aria-labelledby='featured-title' className='mt-10'>
          <h2 id='featured-title' className='eyebrow text-center mb-4'>Explore our links</h2>
          <div className='flex flex-col gap-3'>
            {links.map(link => <a key={link._id || `${link.title}-${link.url}`} href={safeHref(link.url)} target='_blank' rel='noopener noreferrer' className='card lift group p-3 flex items-center gap-4 text-left'>
              <span className='w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-xl overflow-hidden border-2 border-[var(--outline)] bg-[var(--sunken)]'><LinkThumb link={link} /></span>
              <span className='min-w-0 flex-1'>
                <span className='block font-medium leading-snug break-words'>{link.title}</span>
                {(link.description || link.category || linkHost(link.url)) && <span className='block text-sm text-[var(--muted)] mt-1 line-clamp-2'>{link.description || link.category || linkHost(link.url)}</span>}
              </span>
              <LuArrowUpRight size={20} className='shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5' aria-hidden='true' />
            </a>)}
          </div>
        </section>}

        {!!socials.length && <section aria-labelledby='social-title' className='mt-10'>
          <h2 id='social-title' className='eyebrow text-center mb-4'>Find us around the web</h2>
          <div className='flex flex-col gap-3'>
            {socials.map(s => <a key={s.key} href={safeHref(s.url)} target='_blank' rel='noopener noreferrer' className='card lift group p-3 flex items-center gap-4'>
              <span className='w-12 h-12 rounded-full bg-white border-2 border-[var(--outline)] flex items-center justify-center shrink-0'><SocialIcon name={s.key} fallback={s.icon} className='w-6 h-6' /></span>
              <span className='font-medium min-w-0 flex-1 truncate'>{s.label}</span>
              <LuArrowUpRight size={20} className='shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5' aria-hidden='true' />
            </a>)}
          </div>
        </section>}
      </div>
    </main>
  )
}
