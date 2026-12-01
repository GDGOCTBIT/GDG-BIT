import { LuSearch, LuX } from 'react-icons/lu'

export default function AdminSearch ({ value, onChange, placeholder = 'Search…', label = 'Search' }) {
  return <div className='admin-search'>
    <LuSearch aria-hidden='true' size={18} />
    <input type='search' value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label={label} />
    {value && <button type='button' onClick={() => onChange('')} aria-label={`Clear ${label.toLowerCase()}`}><LuX size={16} aria-hidden='true' /></button>}
  </div>
}
