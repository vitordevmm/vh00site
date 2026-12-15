import { useState } from 'react'

export function SearchField({ id, label, value, suggestions, onChange }: { id: string; label: string; value: string; suggestions: readonly string[]; onChange: (value: string) => void }) {
  const [focused, setFocused] = useState(false)
  const matches = value.trim() ? suggestions.filter(item => item.toLocaleLowerCase('pt-BR').includes(value.toLocaleLowerCase('pt-BR'))).slice(0, 6) : []
  return <div className="ui-search-field" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
    <label htmlFor={id}>{label}</label>
    <input id={id} type="search" value={value} onChange={event => onChange(event.target.value)} onFocus={() => setFocused(true)} onKeyDown={event => { if (event.key === 'Escape') setFocused(false); if (event.key === 'Enter' && focused && matches[0]) { event.preventDefault(); onChange(matches[0]); setFocused(false) } }} autoComplete="off" placeholder="Nome ou ID do Discord" role="combobox" aria-expanded={focused && matches.length > 0} aria-autocomplete="list" aria-controls={`${id}-suggestions`} />
    {focused && matches.length > 0 && <div id={`${id}-suggestions`} className="ui-search-suggestions" role="listbox">{matches.map(item => <button key={item} type="button" role="option" aria-selected={false} onMouseDown={event => event.preventDefault()} onClick={() => { onChange(item); setFocused(false) }}>{item}</button>)}</div>}
  </div>
}
