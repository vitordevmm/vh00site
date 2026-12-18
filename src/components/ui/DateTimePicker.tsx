import * as Popover from '@radix-ui/react-popover'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'

const weekdays = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const pad = (value: number) => String(value).padStart(2, '0')

export function DateTimePicker({ id, label, value, onValueChange, disabled = false }: {
  id: string
  label: string
  value: string | null
  onValueChange: (value: string | null) => void
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(() => new Date())
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const selected = value ? new Date(value) : null
  const offset = (month.getDay() + 6) % 7
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()

  function toggle(next: boolean) {
    if (next) {
      const date = selected && !Number.isNaN(selected.getTime()) ? new Date(selected) : new Date()
      if (!selected) date.setHours(23, 59, 0, 0)
      setDraft(date)
      setMonth(new Date(date.getFullYear(), date.getMonth(), 1))
    }
    setOpen(next)
  }

  function setDay(day: number) {
    const next = new Date(draft)
    next.setFullYear(month.getFullYear(), month.getMonth(), day)
    setDraft(next)
  }

  function setTime(key: 'hours' | 'minutes', number: number) {
    const next = new Date(draft)
    if (key === 'hours') next.setHours(number)
    else next.setMinutes(number)
    setDraft(next)
  }

  return <div className="field ui-field">
    <label htmlFor={id}>{label}</label>
    <Popover.Root open={open} onOpenChange={toggle}>
      <Popover.Trigger id={id} className="ui-date-trigger" disabled={disabled} aria-label={`${label}: ${selected && !Number.isNaN(selected.getTime()) ? selected.toLocaleString('pt-BR') : 'Sem expiração'}`}>
        <CalendarDays size={18} />
        <span>{selected && !Number.isNaN(selected.getTime()) ? selected.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'Sem expiração'}</span>
        <span className="ui-date-trigger-hint">Escolher data</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="ui-date-popover" sideOffset={8} align="start" collisionPadding={12}>
          <div className="ui-date-month">
            <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Mês anterior"><ChevronLeft size={17} /></button>
            <strong>{month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</strong>
            <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Próximo mês"><ChevronRight size={17} /></button>
          </div>
          <div className="ui-date-grid" role="grid" aria-label="Calendário de expiração">
            {weekdays.map(day => <span className="ui-date-weekday" key={day}>{day}</span>)}
            {Array.from({ length: offset }, (_, index) => <span key={`empty-${index}`} />)}
            {Array.from({ length: days }, (_, index) => {
              const day = index + 1
              const chosen = draft.getFullYear() === month.getFullYear() && draft.getMonth() === month.getMonth() && draft.getDate() === day
              const today = new Date()
              const isToday = today.getFullYear() === month.getFullYear() && today.getMonth() === month.getMonth() && today.getDate() === day
              return <button type="button" key={day} className={chosen ? 'is-selected' : isToday ? 'is-today' : ''} aria-pressed={chosen} aria-label={`${day} de ${month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}`} onClick={() => setDay(day)}>{day}</button>
            })}
          </div>
          <div className="ui-date-time"><span>Horário</span><select aria-label="Hora" value={draft.getHours()} onChange={event => setTime('hours', Number(event.target.value))}>{Array.from({ length: 24 }, (_, hour) => <option key={hour} value={hour}>{pad(hour)}</option>)}</select><span>:</span><select aria-label="Minuto" value={draft.getMinutes()} onChange={event => setTime('minutes', Number(event.target.value))}>{Array.from({ length: 60 }, (_, minute) => <option key={minute} value={minute}>{pad(minute)}</option>)}</select></div>
          <div className="ui-date-actions"><button type="button" onClick={() => { onValueChange(null); setOpen(false) }}>Sem expiração</button><button type="button" onClick={() => { const now = new Date(); now.setHours(23, 59, 0, 0); setDraft(now); setMonth(new Date(now.getFullYear(), now.getMonth(), 1)) }}>Hoje</button><button type="button" className="ui-date-apply" onClick={() => { onValueChange(draft.toISOString()); setOpen(false) }}>Aplicar</button></div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  </div>
}
