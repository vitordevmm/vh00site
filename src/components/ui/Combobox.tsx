import * as Popover from '@radix-ui/react-popover'
import { Command } from 'cmdk'
import { Check, ChevronDown, Search } from 'lucide-react'
import { useRef, useState } from 'react'

export type ComboboxOption = {
  value: string
  label: string
  groupKey?: string
  groupLabel?: string
}

export function Combobox({ id, label, value, options, placeholder, searchPlaceholder, onValueChange, disabled = false }: {
  id: string
  label: string
  value: string
  options: readonly ComboboxOption[]
  placeholder: string
  searchPlaceholder?: string
  onValueChange: (value: string) => void
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const selected = options.find(option => option.value === value)
  const groups = new Map<string, { label: string; options: ComboboxOption[] }>()
  for (const option of options) {
    const key = option.groupKey ?? ''
    if (!groups.has(key)) groups.set(key, { label: option.groupLabel ?? '', options: [] })
    groups.get(key)!.options.push(option)
  }

  return <div className="field ui-field">
    <label htmlFor={id}>{label}</label>
    <Popover.Root open={open} onOpenChange={next => { setOpen(next); if (!next) setQuery('') }}>
      <Popover.Trigger id={id} className="ui-combobox-trigger" role="combobox" aria-expanded={open} disabled={disabled}>
        <span className={selected ? '' : 'ui-combobox-placeholder'}>{selected?.label ?? placeholder}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="ui-combobox-popover" sideOffset={5} align="start" collisionPadding={8} onOpenAutoFocus={event => { event.preventDefault(); inputRef.current?.focus() }}>
          <Command className="ui-combobox-command" shouldFilter>
            <div className="ui-combobox-search"><Search size={15} aria-hidden="true" /><Command.Input ref={inputRef} value={query} onValueChange={setQuery} placeholder={searchPlaceholder ?? `Buscar ${label.toLowerCase()}`} aria-label={`Buscar ${label.toLowerCase()}`} /></div>
            <Command.List className="ui-combobox-list">
              <Command.Empty className="ui-combobox-empty">Nenhum resultado encontrado.</Command.Empty>
              {[...groups].map(([key, group]) => <Command.Group key={key} heading={group.label || undefined}>
                {group.options.map(option => <Command.Item key={option.value} value={option.value} keywords={[option.label, option.groupLabel ?? '']} onSelect={() => { onValueChange(option.value); setOpen(false) }} className="ui-combobox-item">
                  <span>{option.label}</span>{option.value === value && <Check size={15} aria-hidden="true" />}
                </Command.Item>)}
              </Command.Group>)}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  </div>
}
