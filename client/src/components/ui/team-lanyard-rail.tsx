import * as React from 'react'
import IconLink from '../IconLink'

export interface LanyardLink { label: string; href: string }
export interface LanyardMember {
  id: string
  name: string
  role: string
  team?: string
  image: string
  bio?: string
  tags?: string[]
  links?: LanyardLink[]
  tone?: 1 | 2 | 3 | 4 | 5
  drop?: number
}

interface TeamLanyardRailProps {
  items: LanyardMember[]
  heading?: string
}

const colors = ['var(--blue)', 'var(--red)', 'var(--yellow)', 'var(--green)', 'var(--blue)']

/** A row of up to four interactive team badges. */
export default function TeamLanyardRail ({ items, heading }: TeamLanyardRailProps) {
  const [flipped, setFlipped] = React.useState<string | null>(null)
  const frontRefs = React.useRef<Record<string, HTMLButtonElement | null>>({})
  const backRefs = React.useRef<Record<string, HTMLButtonElement | null>>({})
  const flip = (id: string, open: boolean) => {
    setFlipped(open ? id : null)
    requestAnimationFrame(() => (open ? backRefs.current[id] : frontRefs.current[id])?.focus({ preventScroll: true }))
  }
  const drag = React.useRef<{ id: number; x: number; y: number; slot: HTMLElement; moved: boolean } | null>(null)
  const suppressClick = React.useRef(false)
  const startDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const slot = event.currentTarget.closest('.lanyard-slot') as HTMLElement | null
    if (!slot) return
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, slot, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const moveDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    const dx = event.clientX - current.x
    const dy = event.clientY - current.y
    if (Math.hypot(dx, dy) < 7 && !current.moved) return
    current.moved = true
    current.slot.classList.add('is-dragging')
    current.slot.style.setProperty('--swing', `${Math.max(-12, Math.min(12, dx / 9))}deg`)
    current.slot.style.setProperty('--pull', `${Math.max(0, Math.min(70, dy * 0.65))}px`)
  }
  const endDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    suppressClick.current = current.moved
    current.slot.classList.remove('is-dragging')
    current.slot.style.removeProperty('--swing')
    current.slot.style.removeProperty('--pull')
    if (current.moved) {
      current.slot.classList.remove('is-released')
      void current.slot.offsetWidth
      current.slot.classList.add('is-released')
    }
    drag.current = null
  }
  return (
    <div className='lanyard-rail' role='group' aria-label={heading || 'Team members'} onKeyDown={event => {
      if (event.key === 'Escape' && flipped) flip(flipped, false)
    }}>
      <div className='lanyard-bar' aria-hidden='true' />
      <div className='lanyard-row'>
        {items.map((member, i) => {
          const open = flipped === member.id
          return (
            <div className='lanyard-slot' key={member.id} style={{ '--lanyard-color': colors[((member.tone ?? i + 1) - 1) % colors.length], '--lanyard-drop': `${member.drop ?? [6, 20, 0, 13][i % 4]}px` } as React.CSSProperties}>
              <div className='lanyard-strap' aria-hidden='true'><span /></div>
              <div className='lanyard-cord' aria-hidden='true' />
              <div className='lanyard-clip' aria-hidden='true' />
              <div className={'lanyard-card' + (open ? ' is-flipped' : '')}>
                <button ref={node => { frontRefs.current[member.id] = node }} type='button' className='lanyard-face lanyard-front' aria-label={`${member.name}, ${member.role}. Flip badge`} aria-pressed={open} tabIndex={open ? -1 : 0} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onClick={() => { if (suppressClick.current) { suppressClick.current = false; return }; flip(member.id, !open) }}>
                  <span className='lanyard-band' /><span className='lanyard-hole' />
                  <img src={member.image || '/user.svg'} alt='' loading='lazy' onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = '/user.svg' }} />
                  <strong>{member.name}</strong><span className='lanyard-role'>{member.role}</span>
                  {member.team && <span className='lanyard-team'>{member.team}</span>}
                  <span className='lanyard-barcode' aria-hidden='true' />
                </button>
                <div className='lanyard-face lanyard-back' aria-hidden={!open}>
                  <span className='lanyard-band' /><span className='lanyard-hole' />
                  <button ref={node => { backRefs.current[member.id] = node }} type='button' className='lanyard-back-toggle' tabIndex={open ? 0 : -1} onClick={() => flip(member.id, false)} aria-label={`Turn ${member.name}'s badge back`} />
                  <strong>{member.name}</strong><span className='lanyard-role'>{member.role}</span>
                  {member.bio && <p>{member.bio}</p>}
                  {member.tags?.length ? <div className='lanyard-tags'>{member.tags.map(tag => <span key={tag}>{tag}</span>)}</div> : null}
                  <div className='lanyard-links' aria-label={`${member.name}'s links`}>{open && member.links?.map(link => <IconLink key={link.label} name={link.label.toLowerCase()} label={`${member.name} on ${link.label}`} href={link.href} />)}</div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
