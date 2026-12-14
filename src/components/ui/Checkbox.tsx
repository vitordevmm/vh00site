import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import { Check } from 'lucide-react'

export function Checkbox({ id, label, checked, onCheckedChange, disabled = false, description }: {
  id: string
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  description?: string
}) {
  return <div className="ui-checkbox-row">
    <CheckboxPrimitive.Root id={id} className="ui-checkbox" checked={checked} onCheckedChange={value => onCheckedChange(value === true)} disabled={disabled} aria-describedby={description ? `${id}-description` : undefined}>
      <CheckboxPrimitive.Indicator className="ui-checkbox-indicator"><Check size={13} strokeWidth={2.5} /></CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
    <div className="ui-checkbox-copy"><label htmlFor={id}>{label}</label>{description && <small id={`${id}-description`}>{description}</small>}</div>
  </div>
}
