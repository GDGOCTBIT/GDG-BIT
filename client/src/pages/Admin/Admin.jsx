import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { LuLayoutDashboard, LuAward, LuMail, LuImages, LuFolderGit2, LuUsers, LuContact, LuShare2, LuLink, LuShieldCheck, LuClipboardList, LuNewspaper, LuArrowUpRight } from 'react-icons/lu'
import { useAuthStore } from '../../store/useAuthStore'
import { loadStats, savedStats } from '../../utils/adminPrefetch'
import ResourceManager from './ResourceManager'
import Certificates from './Certificates'
import Mail from './Mail'
import AdminGallery from './AdminGallery'
import AdminSettings from './AdminSettings'
import AdminAdmins from './AdminAdmins'
import AdminTeam from './AdminTeam'
import AdminMembers from './AdminMembers'
import AdminLinks from './AdminLinks'
import AdminLogs from './AdminLogs'
import AdminArticles from './AdminArticles'

const thumb = i =>
  <img src={i.image?.url || '/user.svg'} alt='' className='w-10 h-10 rounded-lg object-cover bg-[var(--sunken)]' />

const CONFIGS = {
  projects: {
    title: 'Projects', path: 'projects', image: true,
    fields: [
      { name: 'title', label: 'Title', required: true },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'tags', label: 'Tags', type: 'tags' },
      { name: 'repoLink', label: 'Repository URL', type: 'url' },
      { name: 'demoLink', label: 'Demo URL', type: 'url' }
    ],
    columns: [
      { label: '', render: thumb },
      { label: 'Title', render: i => i.title },
      { label: 'Tags', render: i => (i.tags || []).join(', ') }
    ]
  },
}
const STAT_LABELS = [
  ['users', 'Registered members', 'var(--blue-pa)', LuUsers],
  ['certificates', 'Certificates issued', 'var(--red-pa)', LuAward],
  ['templates', 'Certificate templates', 'var(--yellow-pa)', LuClipboardList],
  ['photos', 'Gallery photos', 'var(--green-pa)', LuImages],
  ['projects', 'Projects added', 'var(--blue-pa)', LuFolderGit2]
]

function Overview ({ onNavigate }) {
  const [stats, setStats] = useState(savedStats)
  useEffect(() => {
    loadStats().then(r => r.success && setStats(r.stats))
  }, [])
  return (
    <div className='admin-overview'>
      <div className='admin-stats'>
        {STAT_LABELS.map(([k, label, color, Icon]) => (
          <div key={k} className='admin-stat'>
            <span className='admin-stat-icon' style={{ background: color }}><Icon size={17} aria-hidden='true' /></span>
            <p className='admin-stat-label'>{label}</p>
            {stats ? <p className='admin-stat-value'>{stats[k]}</p> : <div className='skeleton rounded-lg h-10 w-16 mt-2' />}
          </div>
        ))}
      </div>
      <div className='admin-quick-header'><div><p className='admin-kicker'>QUICK ACCESS</p><h2 className='title-2'>Pick up where you left off</h2></div><p>Everything you need to run the community, in one place.</p></div>
      <div className='admin-quick-grid'>
        {[
          ['certs', LuAward, 'Issue certificates', 'Design, generate and manage certificates.', 'var(--yellow-pa)'],
          ['mail', LuMail, 'Send an email', 'Create templates and reach your members.', 'var(--blue-pa)'],
          ['members', LuUsers, 'Manage members', 'Review member profiles and team roles.', 'var(--green-pa)'],
          ['articles', LuNewspaper, 'Write a story', 'Create and manage Dev Daily articles.', 'var(--red-pa)']
        ].map(([key, Icon, title, description, color]) => <button className='admin-quick-card' key={key} onClick={() => onNavigate(key)}>
          <span className='admin-quick-icon' style={{ background: color }}><Icon size={21} aria-hidden='true' /></span>
          <LuArrowUpRight className='admin-quick-arrow' size={19} aria-hidden='true' />
          <strong>{title}</strong><span>{description}</span>
        </button>)}
      </div>
    </div>
  )
}

const GROUPS = [
  { label: 'Workspace', items: [
    ['overview', 'Overview', LuLayoutDashboard, 'A snapshot of your community.'],
    ['certs', 'Certificates', LuAward, 'Design, issue and manage certificates.'],
    ['mail', 'Email', LuMail, 'Compose and send emails to your community.'],
    ['members', 'Members', LuUsers, 'Manage member profiles and roles.'],
    ['team', 'Team', LuContact, 'Manage your community team.']
  ] },
  { label: 'Content', items: [
    ['articles', 'Dev Daily', LuNewspaper, 'Create and manage articles.'],
    ['gallery', 'Gallery', LuImages, 'Manage photos from your community.'],
    ['projects', 'Projects', LuFolderGit2, 'Showcase projects from your community.'],
    ['links', 'Links', LuLink, 'Manage useful community links.'],
    ['settings', 'Social links', LuShare2, 'Update your social profiles.']
  ] },
  { label: 'Administration', items: [
    ['admins', 'Admins', LuShieldCheck, 'Manage dashboard access.'],
    ['logs', 'Activity log', LuClipboardList, 'Review recent admin activity.']
  ] }
]
const SECTIONS = GROUPS.flatMap(group => group.items)

export default function Admin () {
  const { user, verifyLoading } = useAuthStore()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = SECTIONS.some(([key]) => key === params.get('section')) ? params.get('section') : 'overview'
  const current = SECTIONS.find(([key]) => key === tab)
  const selectTab = key => {
    const next = new URLSearchParams(params)
    if (key === 'overview') next.delete('section'); else next.set('section', key)
    setParams(next)
  }

  useEffect(() => {
    if (!verifyLoading && !localStorage.getItem('login_token')) navigate('/auth')
    else if (!verifyLoading && user && !user.isAdmin) navigate('/')
  }, [verifyLoading, user, navigate])

  if (!user?.isAdmin) return <div className='wrap page-top'><div className='card h-40 skeleton' /></div>

  return (
    <div className='admin-shell wrap page-top'>
      <div className='admin-layout'>
        <aside className='admin-sidebar' aria-label='Admin navigation'>
          <div className='admin-sidebar-heading'><span className='admin-sidebar-mark'><LuLayoutDashboard size={19} aria-hidden='true' /></span><div><strong>Dashboard</strong><span>GDG on Campus BIT</span></div></div>
          <nav aria-label='Admin sections'>
            {GROUPS.map(group => <div className='admin-nav-group' key={group.label}>
              <p className='admin-nav-label'>{group.label}</p>
              {group.items.map(([key, label, Icon]) => <button key={key} className='admin-nav-item' aria-current={tab === key ? 'page' : undefined} onClick={() => selectTab(key)}><Icon size={18} aria-hidden='true' /><span>{label}</span></button>)}
            </div>)}
          </nav>
        </aside>
        <div className='admin-main'>
          <div className='admin-mobile-nav'><label htmlFor='admin-section'>Admin section</label><select id='admin-section' className='field' value={tab} onChange={e => selectTab(e.target.value)}>{GROUPS.map(group => <optgroup key={group.label} label={group.label}>{group.items.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</optgroup>)}</select></div>
          <header className='admin-page-heading'>
            <div><p className='admin-kicker'>ADMIN / {current[1].toUpperCase()}</p><h1>{tab === 'overview' ? `Welcome back${user.firstName ? `, ${user.firstName}` : ''}` : current[1]}</h1><p>{current[3]}</p></div>
            <span className='admin-heading-accent' aria-hidden='true'><i /><i /><i /><i /></span>
          </header>
          <div className='admin-content' key={tab}>
            {tab === 'overview' ? <Overview onNavigate={selectTab} /> : tab === 'certs' ? <Certificates /> : tab === 'mail' ? <Mail /> : tab === 'gallery' ? <AdminGallery /> : tab === 'settings' ? <AdminSettings /> : tab === 'links' ? <AdminLinks /> : tab === 'team' ? <AdminTeam /> : tab === 'members' ? <AdminMembers /> : tab === 'admins' ? <AdminAdmins /> : tab === 'logs' ? <AdminLogs /> : tab === 'articles' ? <AdminArticles /> : <ResourceManager key={tab} config={CONFIGS[tab]} />}
          </div>
        </div>
      </div>
    </div>
  )
}
