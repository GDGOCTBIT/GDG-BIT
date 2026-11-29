import useApi from '../utils/useApi'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import { sized } from '../utils/images'
import TeamLanyardRail from '../components/ui/team-lanyard-rail'

const ORDER = ['Organizers', 'Leads', 'Core', 'Rookie']

export default function Team () {
  const { items, loading, error } = useApi('/team')
  const groups = items.reduce((acc, m) => {
    const g = m.team || 'Core'
    ;(acc[g] = acc[g] || []).push(m)
    return acc
  }, {})
  const names = Object.keys(groups).sort((a, b) => {
    const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b)
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.localeCompare(b)
  })

  return (
    <>
      <PageHeader tag='Team' title={<>The people behind <b>GDG on Campus BIT</b></>}
        text='Meet the team that plans the sessions, designs the posters and keeps the community running.' tone='yellow' dot='var(--yellow)' />
      <section className='wrap pt-10 flex flex-col gap-14'>
        {loading && (
          <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5'>
            {[0, 1, 2, 3].map(i => <div key={i} className='card h-72 skeleton' />)}
          </div>
        )}
        {error && <EmptyState title='Could not load the team' text={error} tone='red' />}
        {!loading && !error && !items.length && <EmptyState title='Team coming soon' />}
        {names.map((g) => (
          <div key={g}>
            <div className='flex items-center justify-center gap-3 mb-6'>
              <h2 className='title-2'>{g}</h2>
            </div>
            {Array.from({ length: Math.ceil(groups[g].length / 4) }, (_, row) => (
              <TeamLanyardRail key={row} heading={`${g}, row ${row + 1}`} items={groups[g].slice(row * 4, row * 4 + 4).map((m, i) => ({
                id: m._id, name: m.name, role: m.role, team: 'GDG on Campus BIT',
                image: sized(m.image?.url, 480) || m.image?.url || '/user.svg', tone: (i % 4) + 1,
                links: [['Community', m.profile], ['Website', m.website], ['LinkedIn', m.linkedin], ['GitHub', m.github], ['X', m.twitter], ['Instagram', m.instagram]].filter(([, href]) => href).map(([label, href]) => ({ label, href }))
              }))} />
            ))}
          </div>
        ))}
      </section>
    </>
  )
}
