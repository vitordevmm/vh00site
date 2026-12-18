import { useEffect, useState } from 'react'
import { Checkbox, DateTimePicker, Dialog, Select, TextField } from './components/ui'
import './LicensesPage.css'

type Coupon = { code: string; type: 'percent' | 'fixed'; value: number; maxUses: number; uses: number; expiresAt: string | null; active: boolean }
type Payment = { orderId: string; discordId: string; items: { productName: string; label: string }[]; totalCents: number; status: string; deliveryStatus: string | null; createdAt: string; paidAt: string | null }
async function request<T>(path: string, init?: RequestInit): Promise<T> { const response = await fetch(path, { credentials: 'include', ...init }); const body = await response.json(); if (!response.ok) throw new Error(body.error || `Falha na requisição (${response.status})`); return body as T }
const brl = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [draft, setDraft] = useState<Coupon>({ code: '', type: 'percent', value: 10, maxUses: 100, uses: 0, expiresAt: null, active: true })
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { request<Coupon[]>('/api/admin/coupons').then(setCoupons).catch(e => setError(e.message)) }, [])
  function change<K extends keyof Coupon>(key: K, value: Coupon[K]) { setDraft(current => ({ ...current, [key]: value })); setMessage('') }
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    try { const code = draft.code.trim().toUpperCase(); await request(`/api/admin/coupons/${encodeURIComponent(code)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...draft, code, value: Number(draft.value), maxUses: Number(draft.maxUses) }) }); setCoupons(await request<Coupon[]>('/api/admin/coupons')); setMessage('Cupom salvo.') }
    catch (e) { setError(e instanceof Error ? e.message : 'Falha ao salvar') } finally { setBusy(false) }
  }
  return <div className="license-layout"><section className="panel license-card"><h2>Configurar cupom</h2><p>O desconto é aplicado ao total do carrinho antes de gerar o Pix.</p>{error && <div className="message error" role="alert">{error}</div>}{message && <div className="message success" role="status">{message}</div>}<form onSubmit={save}><TextField id="coupon-code" label="Código" value={draft.code} onChange={e => change('code', e.target.value.toUpperCase())} maxLength={24} required /><Select id="coupon-type" label="Tipo de desconto" value={draft.type} options={[{ value: 'percent', label: 'Porcentagem' }, { value: 'fixed', label: 'Valor fixo' }]} onValueChange={value => change('type', value)} /><TextField id="coupon-value" label={draft.type === 'percent' ? 'Porcentagem' : 'Valor em centavos'} type="number" min={1} max={draft.type === 'percent' ? 100 : 100000} value={draft.value} onChange={e => change('value', Number(e.target.value))} required /><TextField id="coupon-uses" label="Limite de usos" type="number" min={1} value={draft.maxUses} onChange={e => change('maxUses', Number(e.target.value))} required /><DateTimePicker id="coupon-expiry" label="Expira em" value={draft.expiresAt} onValueChange={value => change('expiresAt', value)} /><Checkbox id="coupon-active" label="Cupom ativo" checked={draft.active} onCheckedChange={value => change('active', value)} /><button className="primary-button" disabled={busy}>Salvar cupom</button></form></section><section className="panel license-card"><h2>Cupons</h2>{coupons.length === 0 && <p>Nenhum cupom.</p>}{coupons.map(coupon => <div className="license-row" key={coupon.code}><div><strong>{coupon.code}</strong><small>{coupon.type === 'percent' ? `${coupon.value}%` : brl(coupon.value)} · {coupon.uses}/{coupon.maxUses} usos · {coupon.active ? 'Ativo' : 'Inativo'}</small></div><button className="secondary-button" onClick={() => { setDraft(coupon); setError(''); setMessage('') }}>Editar</button></div>)}</section></div>
}

export function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[] | null>(null)
  const [selected, setSelected] = useState<(Payment & { keys: { code: string }[] }) | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  useEffect(() => { request<Payment[]>('/api/admin/payments').then(setPayments).catch(e => setError(e.message)) }, [])
  async function inspect(id: string) { try { setSelected(await request<Payment & { keys: { code: string }[] }>(`/api/admin/payments/${id}`)) } catch (e) { setError(e instanceof Error ? e.message : 'Falha ao abrir pedido') } }
  async function retry() { if (!selected) return; setBusy(true); setError(''); try { await request(`/api/admin/payments/${selected.orderId}/deliver`, { method: 'POST' }); await inspect(selected.orderId); setPayments(await request<Payment[]>('/api/admin/payments')) } catch (e) { setError(e instanceof Error ? e.message : 'Falha na entrega') } finally { setBusy(false) } }
  async function reconcile() { if (!selected) return; setBusy(true); setError(''); try { await request(`/api/admin/payments/${selected.orderId}/reconcile`, { method: 'POST' }); await inspect(selected.orderId); setPayments(await request<Payment[]>('/api/admin/payments')) } catch (e) { setError(e instanceof Error ? e.message : 'Falha ao consultar a ZPay') } finally { setBusy(false) } }
  async function remove() {
    if (!selected) return
    setBusy(true); setError(''); setMessage('')
    try {
      const result = await request<{ channelDeleted: boolean }>(`/api/admin/payments/${selected.orderId}`, { method: 'DELETE' })
      setPayments(await request<Payment[]>('/api/admin/payments'))
      setSelected(null); setDeleteOpen(false)
      setMessage(result.channelDeleted ? 'Pedido removido do painel e canal excluído.' : 'Pedido removido do painel, mas o canal não pôde ser excluído. Verifique as permissões do bot.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Falha ao excluir pedido') }
    finally { setBusy(false) }
  }
  return <section className="panel license-card"><h2>Pagamentos recentes</h2>{error && <div className="message error" role="alert">{error}</div>}{message && <div className="message success" role="status">{message}</div>}{payments?.length === 0 && <p>Nenhum pagamento registrado.</p>}<div className="license-table-wrap"><table className="users-table"><thead><tr><th>Pedido</th><th>Comprador</th><th>Itens</th><th>Total</th><th>Estado</th><th>Entrega</th><th>Criado</th><th></th></tr></thead><tbody>{payments?.map(payment => <tr key={payment.orderId}><td><code>{payment.orderId}</code></td><td>{payment.discordId}</td><td>{payment.items?.map(item => `${item.productName} · ${item.label}`).join(', ')}</td><td>{brl(payment.totalCents)}</td><td>{payment.status}</td><td>{payment.deliveryStatus ?? '—'}</td><td>{new Date(payment.createdAt).toLocaleString('pt-BR')}</td><td><button className="secondary-button" onClick={() => inspect(payment.orderId)}>Detalhes</button></td></tr>)}</tbody></table></div>{selected && <div className="user-detail"><h3>Pedido {selected.orderId}</h3><p>Conta: {selected.discordId} · Total: {brl(selected.totalCents)} · {selected.status} · Entrega: {selected.deliveryStatus ?? 'pendente'}</p>{selected.keys?.map(key => <div className="license-row" key={key.code}><code>{key.code}</code></div>)}<div className="form-actions"><button className="secondary-button" disabled={busy} onClick={reconcile}>Consultar ZPay</button>{selected.status === 'paid' && selected.deliveryStatus !== 'complete' && <button className="secondary-button" disabled={busy} onClick={retry}>Tentar entregar novamente</button>}{selected.status !== 'paid' && <button className="secondary-button" disabled={busy} onClick={() => setDeleteOpen(true)}>Excluir pedido e carrinho</button>}</div></div>}{deleteOpen && selected && <Dialog title="Excluir pedido" onClose={() => setDeleteOpen(false)}><p>O canal do carrinho e a mensagem com o QR Code serão excluídos. O Pix gerado na ZPay pode continuar válido; se for pago depois, a compra será entregue e voltará a aparecer nos pagamentos.</p><div className="form-actions"><button type="button" className="secondary-button" onClick={() => setDeleteOpen(false)} disabled={busy}>Cancelar</button><button type="button" className="primary-button" onClick={remove} disabled={busy}>Confirmar exclusão</button></div></Dialog>}</section>
}
