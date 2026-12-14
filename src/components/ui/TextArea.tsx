import type { TextareaHTMLAttributes } from 'react'

export function TextArea({ id, label, hint, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { id: string; label: string; hint?: string }) {
  return <div className="field ui-field">
    <label htmlFor={id}>{label}</label>
    <textarea id={id} className="ui-textarea" aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
    {hint && <small id={`${id}-hint`}>{hint}</small>}
  </div>
}
