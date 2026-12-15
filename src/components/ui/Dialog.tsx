import { useEffect, useRef, type ReactNode } from 'react'

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); return () => dialog?.close() }, [])
  return <dialog ref={ref} className="ui-dialog" aria-label={title} onClose={onClose}>
    <div className="ui-dialog-heading"><h2>{title}</h2><button type="button" className="ui-dialog-close" onClick={() => ref.current?.close()} aria-label="Fechar detalhes">×</button></div>
    {children}
  </dialog>
}
