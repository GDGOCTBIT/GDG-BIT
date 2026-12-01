import { useState } from 'react'
import MailSend from './MailSend'
import MailTemplates from './MailTemplates'

export default function Mail () {
  const [view, setView] = useState('send')
  return <div className='flex flex-col gap-6'>
    <div role='tablist' aria-label='Email tools' className='tabs self-start'>
      <button role='tab' aria-selected={view === 'send'} className='tab' onClick={() => setView('send')}>Send</button>
      <button role='tab' aria-selected={view === 'templates'} className='tab' onClick={() => setView('templates')}>Templates</button>
    </div>
    {view === 'send' ? <MailSend /> : <MailTemplates />}
  </div>
}
