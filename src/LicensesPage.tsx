import { useEffect, useState } from 'react'
import { Combobox, TextField } from './components/ui'
import './LicensesPage.css'

type Product = { id: string; name: string; slug: string; active: boolean }
type User = { discordId: string; displayName: string }
type License = { code: string; discordId: string; productName: string; durationDays: number; status: string; createdAt: string; activatedAt: string | null; expiresAt: string | null }

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { credentials: 'include', ...init })
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || `Falha na requisição (${response.status})`)
  return body as T
}

export function ProductsPage() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  useEffect(() => { api<Product[]>('/api/admin/products').then(setProducts).catch(e => setError(e.message)) }, [])
  async function create(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      await api('/api/admin/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, slug }) })
      setProducts(await api<Product[]>('/api/admin/products')); setName(''); setSlug(''); setMessage('Produto cadastrado.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Falha ao cadastrar') } finally { setBusy(false) }
  }
  return <div className="license-layout"><section className="panel license-card"><h2>Cadastrar produto</h2><p>O código aparece nas keys e não pode ser alterado depois.</p><form onSubmit={create}><TextField id="product-name" label="Nome do produto" value={name} onChange={e => setName(e.target.value)} maxLength={80} required /><TextField id="product-slug" label="Código do produto" hint="Letras minúsculas, números e hífens." value={slug} onChange={e => setSlug(e.target.value.toLowerCase())} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={48} required /><button className="primary-button" disabled={busy}>Cadastrar produto</button></form>{error && <div className="message error" role="alert">{error}</div>}{message && <div className="message success" role="status">{message}</div>}</section><section className="panel license-card"><h2>Produtos</h2>{products?.length === 0 && <p>Nenhum produto cadastrado.</p>}{products?.map(product => <div className="license-row" key={product.id}><strong>{product.name}</strong><code>{product.slug}</code></div>)}</section></div>
}

export function LicensesPage() {
  const [users, setUsers] = useState<User[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [licenses, setLicenses] = useState<License[] | null>(null)
  const [discordId, setDiscordId] = useState('')
  const [productId, setProductId] = useState('')
  const [durationDays, setDurationDays] = useState('30')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState('')
  useEffect(() => { Promise.all([api<User[]>('/api/admin/users'), api<Product[]>('/api/admin/products'), api<License[]>('/api/admin/licenses')]).then(([u, p, l]) => { setUsers(u); setProducts(p); setLicenses(l) }).catch(e => setError(e.message)) }, [])
  async function create(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setCreated('')
    try {
      const result = await api<{ code: string }>('/api/admin/licenses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ discordId, productId, durationDays: Number(durationDays) }) })
      setCreated(result.code); setLicenses(await api<License[]>('/api/admin/licenses'))
    } catch (e) { setError(e instanceof Error ? e.message : 'Falha ao gerar key') } finally { setBusy(false) }
  }
  async function revoke(code: string) {
    if (!window.confirm('Revogar esta key? O acesso será bloqueado imediatamente.')) return
    setBusy(true); setError('')
    try { await api(`/api/admin/licenses/${encodeURIComponent(code)}/revoke`, { method: 'POST' }); setLicenses(await api<License[]>('/api/admin/licenses')) }
    catch (e) { setError(e instanceof Error ? e.message : 'Falha ao revogar') } finally { setBusy(false) }
  }
  return <><div className="license-layout"><section className="panel license-card"><h2>Gerar key</h2><p>Vincule a key a uma conta já registrada na base.</p><form onSubmit={create}><Combobox id="license-user" label="Usuário" value={discordId} options={users.map(user => ({ value: user.discordId, label: `${user.displayName} · ${user.discordId}` }))} placeholder="Selecione um usuário" onValueChange={setDiscordId} /><Combobox id="license-product" label="Produto" value={productId} options={products.filter(product => product.active).map(product => ({ value: product.id, label: product.name }))} placeholder="Selecione um produto" onValueChange={setProductId} /><TextField id="license-days" label="Duração em dias" type="number" min={1} max={3650} value={durationDays} onChange={e => setDurationDays(e.target.value)} required /><button className="primary-button" disabled={busy || !discordId || !productId}>Gerar key</button></form>{created && <div className="message success" role="status">Key criada: <code>{created}</code></div>}{error && <div className="message error" role="alert">{error}</div>}</section><section className="panel license-card"><h2>Como funciona</h2><p>A key usa o formato <code>vh00-produto-código</code>. A duração e o Discord ID ficam registrados no banco. A ativação vincula o dispositivo conforme a regra da API.</p></section></div><section className="panel license-card license-list"><h2>Keys recentes</h2>{licenses?.length === 0 && <p>Nenhuma key gerada.</p>}<div className="license-table-wrap"><table className="users-table"><thead><tr><th>Key</th><th>Usuário</th><th>Produto</th><th>Duração</th><th>Estado</th><th>Expira</th><th></th></tr></thead><tbody>{licenses?.map(item => <tr key={item.code}><td><code>{item.code}</code></td><td>{users.find(user => user.discordId === item.discordId)?.displayName ?? item.discordId}</td><td>{item.productName}</td><td>{item.durationDays} dias</td><td>{item.status}</td><td>{item.expiresAt ? new Date(item.expiresAt).toLocaleDateString('pt-BR') : '—'}</td><td>{item.status !== 'revoked' && <button className="secondary-button" disabled={busy} onClick={() => revoke(item.code)}>Revogar</button>}</td></tr>)}</tbody></table></div></section></>
}
