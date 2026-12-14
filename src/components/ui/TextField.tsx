import type { InputHTMLAttributes } from 'react'

export function TextField({ id, label, hint, ...inputProps }: InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; hint?: string }) {
  return <div className="field ui-field">
    <label htmlFor={id}>{label}</label>
    <input id={id} className="ui-text-input" aria-describedby={hint ? `${id}-hint` : undefined} {...inputProps} />
    {hint && <small id={`${id}-hint`}>{hint}</small>}
  </div>
}
