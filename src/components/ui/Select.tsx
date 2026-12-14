import * as SelectPrimitive from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'

export type SelectOption<T extends string = string> = { value: T; label: string }

export function Select<T extends string>({ id, label, value, options, onValueChange, disabled = false }: {
  id: string
  label: string
  value: T
  options: readonly SelectOption<T>[]
  onValueChange: (value: T) => void
  disabled?: boolean
}) {
  const placeholder = options.find(option => option.value === '')?.label
  return <div className="field ui-field">
    <label htmlFor={id}>{label}</label>
    <SelectPrimitive.Root value={value} onValueChange={value => onValueChange(value as T)} disabled={disabled}>
      <SelectPrimitive.Trigger id={id} className="ui-select-trigger" aria-label={label}>
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon><ChevronDown size={16} /></SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content className="ui-select-content" position="popper" sideOffset={5} collisionPadding={8}>
          <SelectPrimitive.Viewport className="ui-select-viewport">
            {options.filter(option => option.value !== '').map(option => <SelectPrimitive.Item className="ui-select-item" key={option.value} value={option.value}>
              <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
              <SelectPrimitive.ItemIndicator className="ui-select-check"><Check size={15} /></SelectPrimitive.ItemIndicator>
            </SelectPrimitive.Item>)}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  </div>
}
