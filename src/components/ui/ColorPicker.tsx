import * as Popover from '@radix-ui/react-popover'
import { useState } from 'react'
import { HexColorPicker } from 'react-colorful'

export function ColorPicker({ id, label, value, onValueChange, disabled = false }: {
  id: string
  label: string
  value: string
  onValueChange: (value: string) => void
  disabled?: boolean
}) {
  const [draft, setDraft] = useState<string | null>(null)

  function typeHex(next: string) {
    if (!/^#[0-9a-fA-F]{0,6}$/.test(next)) return
    setDraft(next)
    if (/^#[0-9a-fA-F]{6}$/.test(next)) onValueChange(next.toLowerCase())
  }

  return <div className="field ui-field">
    <label htmlFor={id}>{label}</label>
    <Popover.Root>
      <Popover.Trigger id={id} className="ui-color-trigger" disabled={disabled} aria-label={`${label}: ${value}`}>
        <span className="ui-color-swatch" style={{ backgroundColor: value }} />
        <span>{value.toUpperCase()}</span>
        <span className="ui-color-trigger-hint">Escolher cor</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="ui-color-popover" sideOffset={8} align="start" collisionPadding={12}>
          <HexColorPicker color={value} onChange={next => { setDraft(null); onValueChange(next) }} />
          <label htmlFor={`${id}-hex`}>Código hexadecimal</label>
          <input id={`${id}-hex`} value={draft ?? value} maxLength={7} spellCheck={false} onChange={event => typeHex(event.target.value)} onBlur={() => setDraft(null)} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  </div>
}
