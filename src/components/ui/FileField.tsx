import type { ChangeEvent } from 'react'

export function FileField({ id, label, accept, onFile, disabled = false, hint }: { id: string; label: string; accept: string; onFile: (file: File | null) => void; disabled?: boolean; hint?: string }) {
  return <div className="field ui-field"><label htmlFor={id}>{label}</label><input id={id} className="ui-text-input" type="file" accept={accept} disabled={disabled} onChange={(event: ChangeEvent<HTMLInputElement>) => onFile(event.target.files?.[0] ?? null)} />{hint && <small>{hint}</small>}</div>
}
