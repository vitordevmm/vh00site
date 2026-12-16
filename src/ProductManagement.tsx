import { useEffect, useState } from 'react'
import { Checkbox, ColorPicker, Combobox, DiscordMarkdown, FileField, TextArea, TextField } from './components/ui'
import './LicensesPage.css'

type Offer = { id: string; label: string; durationDays: number; priceCents: number }
type Product = { id: string; slug: string; name: string; title: string; description: string; footer: string; imageUrl: string; color: string; channelId: string; cartCategoryId: string; clientRoleId: string; downloadChannelId: string; tutorialUrl: string; offers: Offer[]; active: boolean; file: { size: number; uploadedAt: string } | null; publication?: { messageId: string }; salesCount?: number; grossSalesCents?: number }
type Option = { id: string; name: string }
type GuildOptions = { channels: Option[]; categories: Option[]; roles: Option[]; mentionChannels: Option[]; mentionRoles: Option[] }

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { credentials: 'include', ...init })
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || `Falha na requisição (${response.status})`)
  return body as T
}

function money(cents: number) { return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) }
function slugOf(value: string) { return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) }

export function ProductsManagementPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [options, setOptions] = useState<GuildOptions | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [draft, setDraft] = useState<Product | null>(null)
  const [name, setName] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  useEffect(() => { Promise.all([request<Product[]>('/api/admin/products'), request<GuildOptions>('/api/admin/guild-options')]).then(([p, o]) => { setProducts(p); setOptions(o) }).catch(e => setError(e.message)) }, [])
  async function refresh(id?: string) { const next = await request<Product[]>('/api/admin/products'); setProducts(next); if (id) setDraft(next.find(item => item.id === id) ?? null) }
  function edit(product: Product) { setSelected(product.id); setDraft({ ...product, title: product.title ?? product.name, description: product.description ?? 'Selecione uma opção para comprar.', footer: product.footer ?? '', imageUrl: product.imageUrl ?? '', color: product.color ?? '#8fcf78', channelId: product.channelId ?? '', cartCategoryId: product.cartCategoryId ?? '', clientRoleId: product.clientRoleId ?? '', downloadChannelId: product.downloadChannelId ?? '', tutorialUrl: product.tutorialUrl ?? '', offers: product.offers ?? [] }); setMessage(''); setError('') }
  function change<K extends keyof Product>(key: K, value: Product[K]) { setDraft(current => current ? { ...current, [key]: value } : current); setMessage('') }
  async function upload(id: string, selectedFile: File) {
    if (!/\.exe$/i.test(selectedFile.name) || selectedFile.size < 1 || selectedFile.size > 250 * 1024 * 1024) throw new Error('Selecione um .exe de até 250 MB.')
    const ticket = await request<{ url: string; token: string }>(`/api/admin/products/${id}/upload-ticket`, { method: 'POST' })
    const response = await fetch(ticket.url, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-VH00-Upload-Token': ticket.token }, body: selectedFile })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'Falha ao enviar o .exe')
  }
  async function create(event: React.FormEvent) {
    event.preventDefault(); if (!file) { setError('Selecione o arquivo .exe.'); return }
    setBusy(true); setError(''); setMessage('')
    try { const product = await request<Product>('/api/admin/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, slug: slugOf(name) }) }); await upload(product.id, file); await refresh(product.id); setSelected(product.id); setName(''); setFile(null); setMessage('Produto e arquivo cadastrados. Configure o catálogo antes de publicar.') }
    catch (e) { setError(e instanceof Error ? e.message : 'Falha ao cadastrar') } finally { setBusy(false) }
  }
  async function save() {
    if (!draft) return; setBusy(true); setError(''); setMessage('')
    try { await request(`/api/admin/products/${draft.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: draft.name, title: draft.title, description: draft.description, footer: draft.footer, imageUrl: draft.imageUrl, color: draft.color, channelId: draft.channelId, cartCategoryId: draft.cartCategoryId, clientRoleId: draft.clientRoleId, downloadChannelId: draft.downloadChannelId, tutorialUrl: draft.tutorialUrl, offers: draft.offers.map(item => ({ ...item, durationDays: Number(item.durationDays), priceCents: Number(item.priceCents) })), active: draft.active }) }); await refresh(draft.id); setMessage('Produto salvo.') }
    catch (e) { setError(e instanceof Error ? e.message : 'Falha ao salvar') } finally { setBusy(false) }
  }
  async function publish() {
    if (!draft) return; setBusy(true); setError(''); setMessage('')
    try { const result = await request<{ updated: boolean }>(`/api/admin/products/${draft.id}/publish`, { method: 'POST' }); await refresh(draft.id); setMessage(result.updated ? 'Mensagem do produto atualizada.' : 'Mensagem do produto publicada.') }
    catch (e) { setError(e instanceof Error ? e.message : 'Falha ao publicar') } finally { setBusy(false) }
  }
  async function replaceFile(nextFile: File | null) {
    if (!nextFile || !draft) return; setBusy(true); setError(''); setMessage('')
    try { await upload(draft.id, nextFile); await refresh(draft.id); setMessage('Nova versão do .exe enviada.') }
    catch (e) { setError(e instanceof Error ? e.message : 'Falha no upload') } finally { setBusy(false) }
  }
  function addOffer() { if (draft && draft.offers.length < 25) change('offers', [...draft.offers, { id: `opcao-${Date.now().toString(36)}`, label: '', durationDays: 1, priceCents: 200 }]) }
  function offerChange(index: number, patch: Partial<Offer>) { if (draft) change('offers', draft.offers.map((item, i) => i === index ? { ...item, ...patch } : item)) }
  const channelOptions = (items: Option[]) => items.map(item => ({ value: item.id, label: item.name }))
  return <><div className="license-layout"><section className="panel license-card"><h2>Novo produto</h2><p>Envie o instalador para criar o produto. Você poderá subir novas versões nos detalhes.</p><form onSubmit={create}><TextField id="new-product-name" label="Nome" value={name} onChange={e => setName(e.target.value)} required maxLength={80} /><FileField id="new-product-file" label="Arquivo .exe" accept=".exe" onFile={setFile} hint="Até 250 MB. O arquivo fica no Firebase Storage." /><button className="primary-button" disabled={busy || !file || !name.trim()}>Criar produto</button></form></section><section className="panel license-card"><h2>Catálogo</h2>{products.length === 0 && <p>Nenhum produto cadastrado.</p>}{products.map(product => <div className="license-row" key={product.id}><div><strong>{product.name}</strong><small>{product.active ? 'Ativo' : 'Rascunho'} · {product.offers?.length ?? 0} opção(ões) · {product.salesCount ?? 0} venda(s)</small></div><button className="secondary-button" onClick={() => edit(product)}>Ver detalhes</button></div>)}</section></div>{error && <div className="message error" role="alert">{error}</div>}{message && <div className="message success" role="status">{message}</div>}{selected && draft && <div className="license-layout product-detail"><section className="panel license-card"><h2>Detalhes de {draft.name}</h2><p>{draft.salesCount ?? 0} venda(s) · Receita bruta {money(draft.grossSalesCents ?? 0)}</p><TextField id="product-detail-name" label="Nome" value={draft.name} onChange={e => change('name', e.target.value)} /><TextField id="product-title" label="Título do container" value={draft.title} onChange={e => change('title', e.target.value)} /><TextArea id="product-description" label="Descrição" value={draft.description} onChange={e => change('description', e.target.value)} /><TextField id="product-image" label="URL HTTPS da imagem" value={draft.imageUrl} onChange={e => change('imageUrl', e.target.value)} /><ColorPicker id="product-color" label="Cor do container" value={draft.color} onValueChange={value => change('color', value)} /><TextField id="product-footer" label="Rodapé" value={draft.footer} onChange={e => change('footer', e.target.value)} /><Combobox id="product-channel" label="Canal do produto" value={draft.channelId} options={channelOptions(options?.channels ?? [])} placeholder="Selecione" onValueChange={value => change('channelId', value)} /><Combobox id="product-category" label="Categoria dos carrinhos" value={draft.cartCategoryId} options={channelOptions(options?.categories ?? [])} placeholder="Selecione" onValueChange={value => change('cartCategoryId', value)} /><Combobox id="product-role" label="Cargo de cliente" value={draft.clientRoleId} options={channelOptions(options?.roles ?? [])} placeholder="Selecione" onValueChange={value => change('clientRoleId', value)} /><Combobox id="product-download" label="Canal de download" value={draft.downloadChannelId} options={channelOptions(options?.channels ?? [])} placeholder="Selecione" onValueChange={value => change('downloadChannelId', value)} /><TextField id="product-tutorial" label="URL HTTPS do tutorial" value={draft.tutorialUrl} onChange={e => change('tutorialUrl', e.target.value)} /><FileField id="product-replace-file" label="Nova versão do .exe" accept=".exe" disabled={busy} onFile={replaceFile} hint={draft.file ? `Arquivo atual: ${(draft.file.size / 1024 / 1024).toFixed(1)} MB` : 'Nenhum arquivo enviado'} /><Checkbox id="product-active" label="Produto ativo" checked={draft.active} onCheckedChange={value => change('active', value)} /><div className="product-offers-head"><h3>Opções do dropdown</h3><button className="secondary-button" onClick={addOffer} disabled={draft.offers.length >= 25}>Adicionar opção</button></div>{draft.offers.map((offer, index) => <div className="product-offer" key={offer.id}><TextField id={`offer-label-${index}`} label="Texto" value={offer.label} onChange={e => offerChange(index, { label: e.target.value })} /><TextField id={`offer-days-${index}`} label="Dias" type="number" min={1} max={3650} value={offer.durationDays} onChange={e => offerChange(index, { durationDays: Number(e.target.value) })} /><TextField id={`offer-price-${index}`} label="Preço em R$" type="number" min={2} max={2000} step="0.01" value={(offer.priceCents / 100).toFixed(2)} onChange={e => offerChange(index, { priceCents: Math.round(Number(e.target.value) * 100) })} /><button className="secondary-button" onClick={() => change('offers', draft.offers.filter((_, i) => i !== index))}>Excluir</button></div>)}<div className="form-actions"><button className="primary-button" onClick={save} disabled={busy}>Salvar</button><button className="secondary-button" onClick={publish} disabled={busy || !draft.active}>Publicar no canal</button></div></section><aside className="panel license-card product-preview"><h2>Prévia do container</h2><div className="discord-preview-container" style={{ borderLeftColor: draft.color }}><DiscordMarkdown content={`## ${draft.title}\n${draft.description}`} channels={options?.mentionChannels} roles={options?.mentionRoles} />{draft.imageUrl.startsWith('https://') && <img className="discord-preview-image" src={draft.imageUrl} alt="Prévia" />}{draft.footer && <div className="discord-preview-footer">{draft.footer}</div>}<div className="product-menu-preview">Escolha uma opção{draft.offers.map(offer => <span key={offer.id}>{offer.label || 'Nova opção'} · {money(offer.priceCents)}</span>)}</div></div></aside></div>}</>
}
