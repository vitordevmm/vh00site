import { useEffect, useState } from 'react'
import { TextField } from './components/ui'

type Status = { clientIdConfigured: boolean; clientSecretConfigured: boolean; webhookSecretConfigured: boolean; salesDiscordWebhookConfigured: boolean; paymentWebhookUrl: string }
async function request<T>(path: string, init?: RequestInit): Promise<T> { const response = await fetch(path, { credentials: 'include', ...init }); const body = await response.json(); if (!response.ok) throw new Error(body.error || `Falha na requisição (${response.status})`); return body as T }

export function ZpayPage() {
  const [status, setStatus] = useState<Status | null>(null)
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [webhookSecret, setWebhookSecret] = useState('')
  const [salesDiscordWebhookUrl, setSalesDiscordWebhookUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  useEffect(() => { request<Status>('/api/admin/zpay').then(setStatus).catch(e => setError(e.message)) }, [])
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    const changes: Record<string, string> = {}
    if (clientId.trim()) changes.clientId = clientId.trim()
    if (clientSecret.trim()) changes.clientSecret = clientSecret.trim()
    if (webhookSecret.trim()) changes.webhookSecret = webhookSecret.trim()
    if (salesDiscordWebhookUrl.trim()) changes.salesDiscordWebhookUrl = salesDiscordWebhookUrl.trim()
    if (!Object.keys(changes).length) { setError('Preencha ao menos um campo para atualizar.'); setBusy(false); return }
    try { setStatus(await request<Status>('/api/admin/zpay', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(changes) })); setClientId(''); setClientSecret(''); setWebhookSecret(''); setSalesDiscordWebhookUrl(''); setMessage('Configuração salva no backend.') }
    catch (e) { setError(e instanceof Error ? e.message : 'Falha ao salvar') } finally { setBusy(false) }
  }
  async function removeSalesHook() {
    setBusy(true); setError(''); setMessage('')
    try { setStatus(await request<Status>('/api/admin/zpay', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ salesDiscordWebhookUrl: '' }) })); setMessage('Webhook de avisos removido.') }
    catch (e) { setError(e instanceof Error ? e.message : 'Falha ao remover') } finally { setBusy(false) }
  }
  async function test() {
    setBusy(true); setError(''); setMessage('')
    try { await request('/api/admin/zpay/test', { method: 'POST' }); setMessage('A ZPay aceitou as chaves da API.') }
    catch (e) { setError(e instanceof Error ? e.message : 'Falha ao testar') } finally { setBusy(false) }
  }
  return <div className="license-layout"><section className="panel license-card"><h2>Integração ZPay</h2><p>Configure novas chaves após revogar as que foram compartilhadas. Os campos salvos não são exibidos novamente.</p>{error && <div className="message error" role="alert">{error}</div>}{message && <div className="message success" role="status">{message}</div>}<form onSubmit={save} autoComplete="off"><TextField id="zpay-client-id" label={`Client ID ${status?.clientIdConfigured ? '· configurado' : '· pendente'}`} type="password" value={clientId} onChange={e => setClientId(e.target.value)} placeholder="zpk_…" autoComplete="new-password" /><TextField id="zpay-client-secret" label={`Client Secret ${status?.clientSecretConfigured ? '· configurado' : '· pendente'}`} type="password" value={clientSecret} onChange={e => setClientSecret(e.target.value)} placeholder="zsk_…" autoComplete="new-password" /><TextField id="zpay-webhook-secret" label={`Segredo HMAC do webhook ${status?.webhookSecretConfigured ? '· configurado' : '· pendente'}`} type="password" value={webhookSecret} onChange={e => setWebhookSecret(e.target.value)} placeholder="zwhsec_…" autoComplete="new-password" /><TextField id="zpay-sales-discord" label={`Webhook do canal de logs de vendas ${status?.salesDiscordWebhookConfigured ? '· configurado' : '· opcional'}`} type="password" value={salesDiscordWebhookUrl} onChange={e => setSalesDiscordWebhookUrl(e.target.value)} placeholder="https://discord.com/api/webhooks/…" autoComplete="off" hint="Cole a URL de um webhook criado no canal do Discord. O bot enviará avisos de vendas confirmadas nesse canal." /><div className="form-actions"><button className="primary-button" disabled={busy}>Salvar configuração</button><button type="button" className="secondary-button" onClick={test} disabled={busy || !status?.clientIdConfigured || !status?.clientSecretConfigured}>Testar chaves</button>{status?.salesDiscordWebhookConfigured && <button type="button" className="secondary-button" onClick={removeSalesHook} disabled={busy}>Remover webhook de logs</button>}</div></form></section><aside className="panel license-card"><h2>Webhook de pagamentos</h2><p>Esta URL recebe os eventos da ZPay e libera os pedidos após confirmar o pagamento.</p><code>{status?.paymentWebhookUrl ?? 'Carregando…'}</code><div className="form-actions" style={{ marginTop: 18 }}><button className="secondary-button" type="button" disabled={!status} onClick={() => { if (status) void navigator.clipboard.writeText(status.paymentWebhookUrl).then(() => setMessage('URL copiada.')) }}>Copiar URL</button></div><p style={{ marginTop: 24 }}>Cadastre essa URL na área <strong>Webhooks</strong> da ZPay e salve o segredo HMAC gerado no campo ao lado. O campo “Vendas no Discord” da ZPay é separado; os avisos desta integração são enviados pelo bot ao webhook do canal que você informar aqui.</p></aside></div>
}
