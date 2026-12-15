import { useEffect, useState } from 'react'
import { Fingerprint, Settings2, Users } from 'lucide-react'
import { Checkbox, ColorPicker, Combobox, Dialog, DiscordMarkdown, SearchField, Select, Skeleton, TextArea, TextField, type ComboboxOption } from './components/ui'
import { hasUnsavedChanges } from './utils/settings'
import './ManagementPages.css'

type Option = { id: string; name: string }
type ChannelOption = Option & { categoryId: string | null; categoryName: string | null; categoryPosition: number; position: number }
type GuildOptions = { roles: Option[]; channels: ChannelOption[]; mentionChannels: Option[]; mentionRoles: Option[] }
type VerificationSettings = { channelId: string; verifiedRoleId: string; title: string; description: string; footer: string; imageUrl: string; color: string; buttonLabel: string }
type GuildSettings = { entryRoleEnabled: boolean; entryRoleId: string; welcomeEnabled: boolean; welcomeChannelId: string; welcomeTitle: string; welcomeDescription: string; welcomeFooter: string; welcomeImageUrl: string; welcomeColor: string }
type User = { discordId: string; displayName: string; avatarUrl: string | null; status: string; firstSeenAt: string | null; lastSeenAt: string | null; ipHashCount: number; hwidHashCount: number }
type UserDetail = { discordId: string; displayName: string; status: string; firstSeenAt: string | null; lastSeenAt: string | null; ipHashes: string[]; hwidHashes: string[]; linkedAccounts: string[] }

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { credentials: 'include', ...init })
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || `Falha na requisição (${response.status})`)
  return body as T
}

function save<T>(path: string, value: T) {
  return request<T>(path, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) })
}

function roleOptions(items: Option[]): ComboboxOption[] {
  return items.map(item => ({ value: item.id, label: item.name }))
}

function channelOptions(items: ChannelOption[]): ComboboxOption[] {
  return items.map(item => ({ value: item.id, label: `# ${item.name}`, groupKey: item.categoryId ?? 'uncategorized', groupLabel: item.categoryName ?? 'Sem categoria' }))
}

export function VerificationPage() {
  const [settings, setSettings] = useState<VerificationSettings | null>(null)
  const [savedSettings, setSavedSettings] = useState<VerificationSettings | null>(null)
  const [options, setOptions] = useState<GuildOptions | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([request<VerificationSettings>('/api/admin/settings/verification'), request<GuildOptions>('/api/admin/guild-options')])
      .then(([config, guild]) => { setSettings(config); setSavedSettings(config); setOptions(guild) })
      .catch(e => setError(e.message))
  }, [])

  function change<K extends keyof VerificationSettings>(key: K, value: VerificationSettings[K]) {
    setSettings(current => current ? { ...current, [key]: value } : current)
    setMessage('')
  }

  async function persist() {
    if (!settings || !hasUnsavedChanges(settings, savedSettings)) return
    setBusy(true); setError(''); setMessage('')
    try { const saved = await save('/api/admin/settings/verification', settings); setSettings(saved); setSavedSettings(saved); setMessage('Configuração salva.') }
    catch (e) { setError(e instanceof Error ? e.message : 'Falha ao salvar') }
    finally { setBusy(false) }
  }

  async function publish() {
    setBusy(true); setError(''); setMessage('')
    try { const result = await request<{ updated: boolean }>('/api/admin/verification/publish', { method: 'POST' }); setMessage(result.updated ? 'Mensagem atualizada no canal.' : 'Mensagem enviada ao canal configurado.') }
    catch (e) { setError(e instanceof Error ? e.message : 'Falha ao publicar') }
    finally { setBusy(false) }
  }

  return <div className="settings-layout verification-layout"><section className="panel settings-panel">
    <div className="section-heading"><div className="section-icon"><Fingerprint size={20} /></div><div><h2>Mensagem de verificação</h2><p>Configure o canal, o cargo e o conteúdo enviado pelo bot.</p></div></div>
    {error && <div className="message error" role="alert">{error}</div>}{message && <div className="message success" role="status">{message}</div>}
    {!settings && !error && <FormSkeleton />}
    {settings && <>
      <Combobox id="verification-channel" label="Canal da mensagem" value={settings.channelId} options={channelOptions(options?.channels ?? [])} placeholder="Selecione um canal" searchPlaceholder="Buscar canal ou categoria…" onValueChange={value => change('channelId', value)} disabled={!options} />
      <Combobox id="verified-role" label="Cargo após a verificação" value={settings.verifiedRoleId} options={roleOptions(options?.roles ?? [])} placeholder="Selecione um cargo" searchPlaceholder="Buscar cargo…" onValueChange={value => change('verifiedRoleId', value)} disabled={!options} />
      <ColorPicker id="verification-color" label="Cor do container" value={settings.color} onValueChange={value => change('color', value)} />
      <TextField id="verification-title" label="Título" maxLength={120} value={settings.title} onChange={e => change('title', e.target.value)} />
      <TextArea id="verification-description" label="Descrição" maxLength={1500} value={settings.description} onChange={e => change('description', e.target.value)} />
      <TextField id="verification-image" label="URL da imagem" type="url" maxLength={500} value={settings.imageUrl} onChange={e => change('imageUrl', e.target.value)} hint="Use um endereço HTTPS público. Deixe vazio para não mostrar imagem." />
      <TextField id="verification-footer" label="Rodapé" maxLength={200} value={settings.footer} onChange={e => change('footer', e.target.value)} />
      <TextField id="verification-button" label="Texto do botão" maxLength={80} value={settings.buttonLabel} onChange={e => change('buttonLabel', e.target.value)} hint="O ícone e o destino da verificação são fixos." />
      <div className="form-footer"><span>Salve antes de publicar. Se já houver mensagem no canal, ela será atualizada.</span><div className="form-actions"><button className="secondary-button" onClick={persist} disabled={busy || !hasUnsavedChanges(settings, savedSettings)}>Salvar</button><button className="primary-button" onClick={publish} disabled={busy || !settings.channelId || !settings.verifiedRoleId || hasUnsavedChanges(settings, savedSettings)}>Enviar mensagem</button></div></div>
    </>}
  </section><aside className="verification-aside"><div className="panel verification-preview-panel"><h3>Prévia da mensagem</h3><p>Aparência aproximada no Discord</p>{settings ? <div className="discord-preview"><div className="discord-preview-avatar">v</div><div className="discord-preview-body"><div className="discord-preview-author">vh00 <span>APP</span></div><div className="discord-preview-container" style={{ borderLeftColor: settings.color }}><DiscordMarkdown content={`## ${settings.title || 'Título'}\n${settings.description || 'Descrição'}`} channels={options?.mentionChannels} roles={options?.mentionRoles} />{/^https:\/\//.test(settings.imageUrl) && <img className="discord-preview-image" src={settings.imageUrl} alt="Prévia da imagem configurada" />}{settings.footer && <div className="discord-preview-footer"><DiscordMarkdown content={settings.footer} channels={options?.mentionChannels} roles={options?.mentionRoles} /></div>}<div className="discord-preview-button"><img src="https://cdn.discordapp.com/emojis/1581743920696524952.png?size=40" alt="" />{settings.buttonLabel || 'Verificar conta'}</div></div></div></div> : !error && <Skeleton height={250} radius={8} />}</div><div className="context-panel"><div className="context-mark"><Fingerprint size={18} /></div><h3>Fluxo público</h3><p>O botão abre a página de autenticação dos membros. O acesso ao painel continua exclusivo da sua conta.</p><div className="context-divider" /><p>O link precisa da API do bot online para autenticar membros.</p></div></aside></div>
}

function FormSkeleton() {
  return <div className="form-skeleton" aria-label="Carregando configurações"><Skeleton width="55%" height={18} />{Array.from({ length: 4 }, (_, index) => <div key={index}><Skeleton width="28%" height={12} /><Skeleton height={42} radius={8} /></div>)}</div>
}

export function GuildSettingsPage() {
  const [settings, setSettings] = useState<GuildSettings | null>(null)
  const [savedSettings, setSavedSettings] = useState<GuildSettings | null>(null)
  const [options, setOptions] = useState<GuildOptions | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    Promise.all([request<GuildSettings>('/api/admin/settings/guild'), request<GuildOptions>('/api/admin/guild-options')])
      .then(([config, guild]) => { setSettings(config); setSavedSettings(config); setOptions(guild) }).catch(e => setError(e.message))
  }, [])

  function changeGuild(next: GuildSettings) { setSettings(next); setMessage(''); setError('') }

  async function persist() {
    if (!settings || !hasUnsavedChanges(settings, savedSettings)) return
    setBusy(true); setError(''); setMessage('')
    try { const saved = await save('/api/admin/settings/guild', settings); setSettings(saved); setSavedSettings(saved); setMessage('Configuração do servidor salva.') }
    catch (e) { setError(e instanceof Error ? e.message : 'Falha ao salvar') }
    finally { setBusy(false) }
  }

  const preview = (value: string) => value.replaceAll('{USERMENTION}', '@novo-membro').replaceAll('{CUPOMWELCOME}', 'Cupom indisponível')
  return <div className="settings-layout verification-layout"><section className="panel settings-panel"><div className="section-heading"><div className="section-icon"><Settings2 size={20} /></div><div><h2>Entrada no servidor</h2><p>Configure o cargo e a mensagem de boas-vindas.</p></div></div>
    {error && <div className="message error" role="alert">{error}</div>}{message && <div className="message success" role="status">{message}</div>}
    {!settings && !error && <FormSkeleton />}
    {settings && <><div className="setting-toggle"><Checkbox id="entry-role-enabled" label="Dar cargo ao entrar" checked={settings.entryRoleEnabled} onCheckedChange={entryRoleEnabled => changeGuild({ ...settings, entryRoleEnabled })} description="Este cargo é separado do cargo concedido após a verificação." /></div>
      <Combobox id="entry-role" label="Cargo de entrada" value={settings.entryRoleId} options={roleOptions(options?.roles ?? [])} placeholder="Selecione um cargo" searchPlaceholder="Buscar cargo…" onValueChange={entryRoleId => changeGuild({ ...settings, entryRoleId })} disabled={!options || !settings.entryRoleEnabled} />
      <div className="section-heading"><div className="section-icon"><Settings2 size={20} /></div><div><h2>Boas-vindas</h2><p>Mensagem enviada quando alguém entra no servidor.</p></div></div>
      <div className="setting-toggle"><Checkbox id="welcome-enabled" label="Enviar mensagem de boas-vindas" checked={settings.welcomeEnabled} onCheckedChange={welcomeEnabled => changeGuild({ ...settings, welcomeEnabled })} /></div>
      <Combobox id="welcome-channel" label="Canal de boas-vindas" value={settings.welcomeChannelId} options={channelOptions(options?.channels ?? [])} placeholder="Selecione um canal" searchPlaceholder="Buscar canal ou categoria…" onValueChange={welcomeChannelId => changeGuild({ ...settings, welcomeChannelId })} disabled={!options || !settings.welcomeEnabled} />
      <ColorPicker id="welcome-color" label="Cor do container" value={settings.welcomeColor} onValueChange={welcomeColor => changeGuild({ ...settings, welcomeColor })} />
      <TextField id="welcome-title" label="Título" maxLength={120} value={settings.welcomeTitle} onChange={e => changeGuild({ ...settings, welcomeTitle: e.target.value })} />
      <TextArea id="welcome-description" label="Descrição" maxLength={1500} value={settings.welcomeDescription} onChange={e => changeGuild({ ...settings, welcomeDescription: e.target.value })} hint="Use {USERMENTION} para mencionar o novo membro. {CUPOMWELCOME} mostra o cupom ativo ou 'Cupom indisponível'." />
      <TextField id="welcome-image" label="URL da imagem" type="url" maxLength={500} value={settings.welcomeImageUrl} onChange={e => changeGuild({ ...settings, welcomeImageUrl: e.target.value })} hint="Use um endereço HTTPS público. Opcional." />
      <TextField id="welcome-footer" label="Rodapé" maxLength={200} value={settings.welcomeFooter} onChange={e => changeGuild({ ...settings, welcomeFooter: e.target.value })} />
      <div className="form-footer"><span>O cargo de verificado continua separado do cargo de entrada.</span><button className="primary-button" onClick={persist} disabled={busy || !hasUnsavedChanges(settings, savedSettings) || (settings.entryRoleEnabled && !settings.entryRoleId) || (settings.welcomeEnabled && !settings.welcomeChannelId)}>Salvar configuração</button></div></>}
  </section><aside className="verification-aside"><div className="panel verification-preview-panel"><h3>Prévia das boas-vindas</h3><p>Aparência aproximada no Discord</p>{settings ? <div className="discord-preview"><div className="discord-preview-avatar">v</div><div className="discord-preview-body"><div className="discord-preview-author">vh00 <span>APP</span></div><div className="discord-preview-container" style={{ borderLeftColor: settings.welcomeColor }}><DiscordMarkdown content={`## ${preview(settings.welcomeTitle || 'Boas-vindas')}\n${preview(settings.welcomeDescription || 'Mensagem de entrada')}`} channels={options?.mentionChannels} roles={options?.mentionRoles} />{/^https:\/\//.test(settings.welcomeImageUrl) && <img className="discord-preview-image" src={settings.welcomeImageUrl} alt="Prévia da imagem configurada" />}{settings.welcomeFooter && <div className="discord-preview-footer"><DiscordMarkdown content={preview(settings.welcomeFooter)} channels={options?.mentionChannels} roles={options?.mentionRoles} /></div>}</div></div></div> : !error && <Skeleton height={250} radius={8} />}</div><div className="context-panel"><div className="context-mark"><Settings2 size={18} /></div><h3>Entrada e verificação</h3><p>O cargo de entrada é concedido quando o membro chega. O cargo de verificado depende da autenticação pública.</p></div></aside></div>
}

export function UsersPage() {
  const [users, setUsers] = useState<User[] | null>(null)
  const [detail, setDetail] = useState<UserDetail | null>(null)
  const [banType, setBanType] = useState<'discord' | 'ip' | 'hwid'>('discord')
  const [hash, setHash] = useState('')
  const [reason, setReason] = useState('')
  const [query, setQuery] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  useEffect(() => { request<User[]>('/api/admin/users').then(setUsers).catch(e => setError(e.message)) }, [])
  async function inspect(id: string) {
    setError(''); setMessage(''); setDetail(null); setConfirmed(false); setReason(''); setHash(''); setBanType('discord')
    try { setDetail(await request<UserDetail>(`/api/admin/users/${id}`)) }
    catch (e) { setError(e instanceof Error ? e.message : 'Falha ao carregar usuário') }
  }
  async function act(action: 'ban' | 'approve') {
    if (!detail) return
    setBusy(true); setError(''); setMessage('')
    try {
      await request(`/api/admin/users/${detail.discordId}/${action}`, action === 'approve' ? { method: 'POST' } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: banType, hash: banType === 'discord' ? undefined : hash, reason }) })
      setMessage(action === 'approve' ? 'Conta aprovada e cargo concedido.' : 'Ban aplicado e registrado.')
      setDetail(await request<UserDetail>(`/api/admin/users/${detail.discordId}`))
      setUsers(await request<User[]>('/api/admin/users'))
      setConfirmed(false)
    } catch (e) { setError(e instanceof Error ? e.message : 'Falha na ação') }
    finally { setBusy(false) }
  }
  const hashes = banType === 'ip' ? detail?.ipHashes ?? [] : detail?.hwidHashes ?? []
  const filteredUsers = users?.filter(user => `${user.displayName} ${user.discordId} ${user.status}`.toLocaleLowerCase('pt-BR').includes(query.trim().toLocaleLowerCase('pt-BR')))
  const suggestions = users?.flatMap(user => [user.displayName, user.discordId]) ?? []
  return <section className="panel users-panel"><div className="section-heading"><div className="section-icon"><Users size={20} /></div><div><h2>Usuários registrados</h2><p>Contas que passaram pelo fluxo público de autenticação.</p></div></div>
    {error && <div className="message error" role="alert">{error}</div>}
    {message && <div className="message success" role="status">{message}</div>}
    {!users && !error && <div className="form-skeleton"><Skeleton width="40%" height={16} />{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} height={48} radius={8} />)}</div>}
    {users?.length === 0 && <div className="users-empty">Nenhum usuário registrado ainda. Eles aparecerão depois de entrar pela verificação pública.</div>}
    {users && users.length > 0 && <SearchField id="users-search" label="Buscar usuários" value={query} onChange={setQuery} suggestions={[...new Set(suggestions)]} />}
    {users && users.length > 0 && filteredUsers?.length === 0 && <div className="users-empty">Nenhum usuário encontrado.</div>}
    {users && users.length > 0 && filteredUsers && filteredUsers.length > 0 && <div className="users-table-wrap"><table className="users-table"><thead><tr><th>Conta</th><th>Estado</th><th>IP(s)</th><th>HWID(s)</th><th>Último acesso</th><th></th></tr></thead><tbody>{filteredUsers.map(user => <tr key={user.discordId}><td><div className="user-cell">{user.avatarUrl && <img src={user.avatarUrl} alt="" />}<div><strong>{user.displayName}</strong><small>{user.discordId}</small></div></div></td><td>{user.status}</td><td>{user.ipHashCount}</td><td>{user.hwidHashCount}</td><td>{user.lastSeenAt ? new Date(user.lastSeenAt).toLocaleString('pt-BR') : '—'}</td><td><button className="secondary-button" onClick={() => inspect(user.discordId)}>Detalhes</button></td></tr>)}</tbody></table></div>}
    {detail && <Dialog title={`Detalhes de ${detail.displayName}`} onClose={() => setDetail(null)}><div className="user-detail"><p className="mono">{detail.discordId}</p>
      <div className="detail-meta"><span>Estado: <strong>{detail.status}</strong></span><span>IPs registrados: <strong>{detail.ipHashes.length}</strong></span><span>HWIDs registrados: <strong>{detail.hwidHashes.length}</strong></span></div>
      {detail.linkedAccounts.length > 0 && <p className="detail-warning">Outras contas usaram a mesma conexão: {detail.linkedAccounts.join(', ')}. Compartilhar IP não prova que são da mesma pessoa.</p>}
      {detail.status === 'review' && <button className="secondary-button" disabled={busy} onClick={() => act('approve')}>Aprovar conta e conceder cargo</button>}
      {detail.status !== 'banned' && <div className="ban-form"><h3>Banir conta</h3><Select id="ban-type" label="Tipo de vínculo" value={banType} options={[{ value: 'discord', label: 'Conta Discord' }, { value: 'ip', label: 'IP registrado' }, { value: 'hwid', label: 'HWID registrado' }]} onValueChange={value => { setBanType(value); setHash(''); setConfirmed(false) }} />
        {banType !== 'discord' && <Select id="ban-hash" label={banType === 'ip' ? 'IP protegido' : 'HWID protegido'} value={hash} options={[{ value: '', label: 'Selecione um identificador' }, ...hashes.map(item => ({ value: item, label: `${item.slice(0, 12)}…` }))]} onValueChange={setHash} disabled={hashes.length === 0} />}
        <TextArea id="ban-reason" label="Motivo" value={reason} maxLength={300} onChange={e => setReason(e.target.value)} />
        <p className="detail-warning">O bot banirá esta conta pelo Discord ID. Um IP ou HWID vinculado fará contas futuras entrarem em revisão; outras pessoas que compartilham o IP não serão banidas automaticamente.</p>
        <div className="setting-toggle"><Checkbox id="ban-confirm" label="Confirmo a ação e revisei possíveis contas relacionadas" checked={confirmed} onCheckedChange={setConfirmed} /></div>
        <button className="primary-button danger-button" disabled={busy || !confirmed || reason.trim().length < 3 || (banType !== 'discord' && !hash)} onClick={() => act('ban')}>Aplicar ban</button>
      </div>}
    </div></Dialog>}
  </section>
}
