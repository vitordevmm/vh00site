import { useEffect, useState, type ComponentType } from 'react'
import { Activity, ArrowUpRight, Bot, ChevronRight, CreditCard, Fingerprint, KeyRound, LayoutDashboard, LockKeyhole, LogOut, Menu, Package, Settings2, ShieldCheck, Users, X } from 'lucide-react'
import { ScrollArea, Select, Skeleton, TextField, type SelectOption } from './components/ui'
import { GuildSettingsPage, UsersPage, VerificationPage } from './ManagementPages'
import { LicensesPage } from './LicensesPage'
import { ProductsManagementPage } from './ProductManagement'
import { CouponsPage, PaymentsPage } from './CommercePages'
import { ZpayPage } from './ZpayPage'
import { hasUnsavedChanges } from './utils/settings'
import './App.css'
import './components/ui/ui.css'

type Page = 'overview' | 'products' | 'licenses' | 'payments' | 'coupons' | 'users' | 'bot' | 'verification' | 'guild' | 'zpay' | 'security' | 'integrations'
type Item = { id: Page; label: string; icon: ComponentType<{ size?: number; strokeWidth?: number }> }
type Overview = { licenses: number; payments: number; users: number; bot: { online: boolean; guilds: number } }
type BotSettings = { presenceText: string; presenceStatus: 'online' | 'idle' | 'dnd' }
type BotHealth = { connected: boolean; uptimeMs: number | null; gatewayPingMs: number | null; guildName: string | null; memberCount: number | null; channelCount: number | null; roleCount: number | null; measuredAt: string }
const statusOptions: readonly SelectOption<BotSettings['presenceStatus']>[] = [
  { value: 'online', label: 'Online' },
  { value: 'idle', label: 'Ausente' },
  { value: 'dnd', label: 'Não perturbe' },
]
type Profile = { id: string; displayName: string; avatarUrl: string | null; guild: { name: string; iconUrl: string | null } }

const operations: Item[] = [
  { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'products', label: 'Produtos', icon: Package },
  { id: 'licenses', label: 'Licenças e keys', icon: KeyRound },
  { id: 'payments', label: 'Pagamentos', icon: CreditCard },
  { id: 'coupons', label: 'Cupons', icon: CreditCard },
  { id: 'users', label: 'Usuários', icon: Users },
]
const system: Item[] = [
  { id: 'bot', label: 'Bot do Discord', icon: Bot },
  { id: 'verification', label: 'Verificação', icon: Fingerprint },
  { id: 'guild', label: 'Configurações gerais', icon: Settings2 },
  { id: 'zpay', label: 'ZPay', icon: CreditCard },
  { id: 'security', label: 'Segurança', icon: ShieldCheck },
  { id: 'integrations', label: 'Integrações', icon: Settings2 },
]
const names = Object.fromEntries([...operations, ...system].map(item => [item.id, item.label])) as Record<Page, string>
const descriptions: Record<Page, string> = {
  overview: 'O estado atual do servidor e dos dados em um só lugar.',
  products: 'Catálogo e regras de entrega dos produtos.',
  licenses: 'Keys, ativações e vínculo com dispositivos.',
  payments: 'Transações e confirmações de pagamento.',
  coupons: 'Descontos disponíveis para o carrinho.',
  users: 'Contas vinculadas ao servidor.',
  bot: 'Presença e comportamento do bot no Discord.',
  verification: 'Regras de entrada e validação de contas.',
  guild: 'Configurações gerais do servidor Discord.',
  zpay: 'Chaves, webhooks e avisos de vendas.',
  security: 'Controles de acesso e moderação.',
  integrations: 'Conexões entre o bot, painel e aplicativo.',
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { credentials: 'include', ...init })
  if (!response.ok) throw new Error(response.status === 401 ? 'Sessão encerrada' : `Falha na requisição (${response.status})`)
  return response.json() as Promise<T>
}

function App() {
  const [auth, setAuth] = useState<'loading' | 'granted' | 'denied'>('loading')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [page, setPage] = useState<Page>('overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [overview, setOverview] = useState<Overview | null>(null)
  const [settings, setSettings] = useState<BotSettings | null>(null)
  const [savedSettings, setSavedSettings] = useState<BotSettings | null>(null)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { api<Profile>('/api/admin/me').then(data => { setProfile(data); setAuth('granted') }).catch(() => setAuth('denied')) }, [])
  useEffect(() => {
    if (auth !== 'granted') return
    api<Overview>('/api/admin/overview').then(setOverview).catch(e => setError(e.message))
    api<BotSettings>('/api/admin/settings/bot').then(data => { setSettings(data); setSavedSettings(data) }).catch(e => setError(e.message))
  }, [auth])

  async function saveBot() {
    if (!settings || !hasUnsavedChanges(settings, savedSettings)) return
    setSaving(true); setNotice(''); setError('')
    try {
      const data = await api<BotSettings>('/api/admin/settings/bot', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings),
      })
      setSettings(data); setSavedSettings(data); setNotice('Presença salva e enviada ao bot.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Falha ao salvar') }
    finally { setSaving(false) }
  }

  async function logout() { await fetch('/auth/logout', { method: 'POST', credentials: 'include' }); setAuth('denied') }
  function updateBotSettings(next: BotSettings) { setSettings(next); setNotice(''); setError('') }
  function select(id: Page) { setPage(id); setMenuOpen(false); setNotice(''); setError('') }

  if (auth === 'loading') return <div className="auth-screen" aria-label="Carregando painel"><img className="auth-logo" src={`${import.meta.env.BASE_URL}brand/vh00-logo.png`} alt="vh00" /><div className="login-panel auth-loading-panel"><Skeleton width="60%" height={24} /><Skeleton width="90%" height={14} /><Skeleton width="75%" height={14} /><Skeleton height={40} radius={8} /></div></div>
  if (auth === 'denied') return <div className="auth-screen"><img className="auth-logo" src={`${import.meta.env.BASE_URL}brand/vh00-logo.png`} alt="vh00" /><div className="login-panel"><LockKeyhole size={24} strokeWidth={1.5} /><h1>Painel privado</h1><p>Entre com a conta Discord autorizada para administrar o servidor vh00.</p><a className="primary-button" href="/auth/discord">Entrar com Discord <ArrowUpRight size={16} /></a></div><small>Acesso restrito ao proprietário do servidor.</small></div>

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><img className="brand-logo" src={`${import.meta.env.BASE_URL}brand/vh00-logo.png`} alt="vh00" /><small>Console privado</small><button className="icon-button mobile-close" aria-label="Fechar menu" onClick={() => setMenuOpen(false)}><X size={18} /></button></div>
      <div className="workspace">{profile?.guild.iconUrl ? <img className="workspace-icon" src={profile.guild.iconUrl} alt="" /> : <span className="workspace-mark">v</span>}<div><strong>Servidor {profile?.guild.name ?? 'vh00'}</strong><small>Ambiente principal</small></div></div>
      <ScrollArea className="sidebar-scroll"><nav aria-label="Navegação principal"><NavGroup title="Operação" items={operations} active={page} onSelect={select} /><NavGroup title="Sistema" items={system} active={page} onSelect={select} /></nav></ScrollArea>
      <div className="sidebar-bottom"><div className="sidebar-health"><span className="health-dot" /><div><strong>{overview?.bot.online ? 'Bot conectado' : 'Estado do bot'}</strong><small>Discord · servidor vh00</small></div></div><button className="logout" onClick={logout}><LogOut size={16} strokeWidth={1.5} /> Sair do painel</button></div>
    </aside>
    {menuOpen && <button className="mobile-scrim" aria-label="Fechar menu" onClick={() => setMenuOpen(false)} />}
    <div className="main-area"><header className="topbar"><button className="icon-button menu-button" aria-label="Abrir menu" onClick={() => setMenuOpen(true)}><Menu size={20} /></button><span>vh00 <ChevronRight size={14} /> {names[page]}</span><div className="topbar-right"><span className="private-label"><LockKeyhole size={13} /> Acesso privado</span><div className="account"><span>{profile?.displayName ?? 'Administrador'}</span>{profile?.avatarUrl ? <img className="avatar-image" src={profile.avatarUrl} alt={`Foto de ${profile.displayName}`} /> : <div className="avatar">V</div>}</div></div></header>
      <main className="content"><div className="page-heading"><div><span className="page-kicker">Painel / {names[page]}</span><h1>{names[page]}</h1><p>{descriptions[page]}</p></div><span className="env-indicator"><span /> Ambiente local</span></div>
        {error && <div className="message error" role="alert">{error}</div>}{notice && <div className="message success" role="status">{notice}</div>}
        {page === 'overview' && <OverviewPage data={overview} onNavigate={select} />}
        {page === 'bot' && <BotPage settings={settings} setSettings={updateBotSettings} saving={saving} dirty={hasUnsavedChanges(settings, savedSettings)} onSave={saveBot} />}
        {page === 'verification' && <VerificationPage />}
        {page === 'guild' && <GuildSettingsPage />}
        {page === 'users' && <UsersPage />}
        {page === 'products' && <ProductsManagementPage />}
        {page === 'licenses' && <LicensesPage />}
        {page === 'payments' && <PaymentsPage />}
        {page === 'coupons' && <CouponsPage />}
        {page === 'zpay' && <ZpayPage />}
        {page !== 'overview' && page !== 'bot' && page !== 'verification' && page !== 'guild' && page !== 'users' && page !== 'products' && page !== 'licenses' && page !== 'payments' && page !== 'coupons' && page !== 'zpay' && <PendingPage page={page} />}
      </main></div>
  </div>
}

function NavGroup({ title, items, active, onSelect }: { title: string; items: Item[]; active: Page; onSelect: (id: Page) => void }) {
  return <div className="nav-group"><div className="nav-title">{title}</div>{items.map(item => { const Icon = item.icon; return <button key={item.id} className={`nav-item ${active === item.id ? 'active' : ''}`} onClick={() => onSelect(item.id)}><Icon size={17} strokeWidth={1.5} /><span>{item.label}</span>{active === item.id && <ChevronRight className="nav-active-arrow" size={15} strokeWidth={1.8} />}</button> })}</div>
}

function OverviewPage({ data, onNavigate }: { data: Overview | null; onNavigate: (page: Page) => void }) {
  const stats = [{ label: 'Licenças', value: data?.licenses, page: 'licenses' as Page }, { label: 'Pagamentos', value: data?.payments, page: 'payments' as Page }, { label: 'Usuários', value: data?.users, page: 'users' as Page }]
  return <><div className="stats-grid">{stats.map(stat => <button className="stat-card" key={stat.label} onClick={() => onNavigate(stat.page)}><span>{stat.label}</span><strong>{stat.value ?? (data ? '—' : <Skeleton width={58} height={34} />)}</strong><small>Registros no Firestore <ArrowUpRight size={14} /></small></button>)}</div>
    <div className="overview-grid"><section className="panel activity-panel"><div className="panel-head"><div><h2>Atividade recente</h2><p>Movimentações de keys, pagamentos e contas.</p></div><Activity size={18} strokeWidth={1.5} /></div><div className="empty-activity"><div className="empty-icon"><Activity size={22} strokeWidth={1.3} /></div><strong>Nenhuma atividade registrada</strong><p>Os eventos aparecerão aqui quando os fluxos de venda e verificação estiverem ativos.</p></div></section><section className="panel status-panel"><div className="panel-head"><div><h2>Estado do sistema</h2><p>Serviços conectados agora.</p></div></div><div className="status-row"><span className="status-symbol"><Bot size={18} /></span><div><strong>Bot Discord</strong><small>{data?.bot.online ? 'Online no servidor vh00' : 'Aguardando dados'}</small></div><span className={`status-text ${data?.bot.online ? 'positive' : ''}`}>{data?.bot.online ? 'Ativo' : '—'}</span></div><div className="status-row"><span className="status-symbol"><Settings2 size={18} /></span><div><strong>Firestore</strong><small>Projeto vh00-56457</small></div><span className="status-text positive">Conectado</span></div><button className="text-link" onClick={() => onNavigate('bot')}>Configurar o bot <ChevronRight size={16} /></button></section></div></>
}

function BotPage({ settings, setSettings, saving, dirty, onSave }: { settings: BotSettings | null; setSettings: (settings: BotSettings) => void; saving: boolean; dirty: boolean; onSave: () => void }) {
  const [health, setHealth] = useState<BotHealth | null>(null)
  const [healthError, setHealthError] = useState(false)
  useEffect(() => {
    let active = true
    async function refresh() {
      try { const data = await api<BotHealth>('/api/admin/bot/health'); if (active) { setHealth(data); setHealthError(false) } }
      catch { if (active) setHealthError(true) }
    }
    refresh()
    const timer = window.setInterval(refresh, 30_000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])
  const metrics = [
    { label: 'Conexão', value: healthError ? 'Sem resposta' : health ? (health.connected ? 'Online' : 'Offline') : '—', detail: 'Discord Gateway' },
    { label: 'Uptime', value: formatUptime(health?.uptimeMs), detail: 'Desde a última conexão' },
    { label: 'Ping', value: health?.gatewayPingMs == null ? '—' : `${health.gatewayPingMs} ms`, detail: 'Latência com o Discord' },
    { label: 'Membros', value: health?.memberCount?.toLocaleString('pt-BR') ?? '—', detail: health?.guildName ?? 'Servidor vh00' },
    { label: 'Canais', value: health?.channelCount?.toLocaleString('pt-BR') ?? '—', detail: 'Canais do servidor' },
    { label: 'Cargos', value: health?.roleCount?.toLocaleString('pt-BR') ?? '—', detail: 'Sem contar @everyone' },
  ]
  return <><section className="bot-health" aria-label="Dados do bot"><div className="bot-health-heading"><div><h2>Dados do bot</h2><p>Informações atuais da conexão e do servidor.</p></div><small>{healthError ? 'Falha na atualização' : health ? `Atualizado às ${new Date(health.measuredAt).toLocaleTimeString('pt-BR')}` : 'Carregando…'}</small></div><div className="bot-health-grid">{metrics.map(metric => <div className="bot-metric panel" key={metric.label}><span>{metric.label}</span><strong className={metric.label === 'Conexão' && health?.connected && !healthError ? 'metric-online' : ''}>{!health && !healthError ? <Skeleton width={76} height={25} /> : metric.value}</strong><small>{metric.detail}</small></div>)}</div></section>
    <div className="settings-layout"><section className="panel settings-panel"><div className="section-heading"><div className="section-icon"><Bot size={20} /></div><div><h2>Presença no Discord</h2><p>O texto e o estado exibidos no perfil do bot.</p></div></div>{settings ? <><TextField id="presence" label="Texto da atividade" value={settings.presenceText} maxLength={100} onChange={e => setSettings({ ...settings, presenceText: e.target.value })} hint={`O Discord exibirá: Observando ${settings.presenceText || '…'}`} /><Select id="status" label="Estado" value={settings.presenceStatus} options={statusOptions} onValueChange={value => setSettings({ ...settings, presenceStatus: value })} /><div className="form-footer"><span>Alterações são aplicadas ao bot após salvar.</span><button className="primary-button" disabled={saving || !dirty || settings.presenceText.trim().length < 2} onClick={onSave}>{saving ? 'Salvando…' : 'Salvar presença'}</button></div></> : <div className="bot-settings-skeleton"><Skeleton width="32%" height={14} /><Skeleton height={42} radius={8} /><Skeleton width="22%" height={14} /><Skeleton height={42} radius={8} /></div>}</section><aside className="context-panel"><div className="context-mark"><Activity size={18} /></div><h3>Ligado ao servidor</h3><p>Este painel controla a aplicação Discord vh00 e guarda as configurações no Firestore. O acesso é limitado à conta autorizada.</p><div className="context-divider" /><span>ID da aplicação</span><strong className="mono">1581734930730197222</strong></aside></div></>
}

function formatUptime(value: number | null | undefined) {
  if (value == null) return '—'
  const minutes = Math.floor(value / 60_000)
  const days = Math.floor(minutes / 1_440)
  const hours = Math.floor((minutes % 1_440) / 60)
  const remainingMinutes = minutes % 60
  return days > 0 ? `${days}d ${hours}h` : hours > 0 ? `${hours}h ${remainingMinutes}min` : `${remainingMinutes}min`
}

const pending: Record<'security' | 'integrations', { icon: ComponentType<{ size?: number; strokeWidth?: number }>; title: string; body: string; points: string[] }> = {
  security: { icon: ShieldCheck, title: 'Segurança em preparação', body: 'As ações de moderação e anti raid serão configuradas com registro e revisão.', points: ['Permissões', 'Canal isca', 'Auditoria'] },
  integrations: { icon: Settings2, title: 'Integrações em preparação', body: 'A API compartilhada ligará bot, painel e aplicativo quando o repositório do .exe estiver disponível.', points: ['Firestore', 'API autenticada', 'Contrato do aplicativo'] },
}
function PendingPage({ page }: { page: 'security' | 'integrations' }) {
  const item = pending[page]; const Icon = item.icon
  return <section className="panel pending-panel"><div className="pending-icon"><Icon size={26} strokeWidth={1.3} /></div><span className="phase">Próxima etapa</span><h2>{item.title}</h2><p>{item.body}</p><div className="pending-list">{item.points.map(point => <div key={point}><span />{point}</div>)}</div><div className="pending-foot">Os controles aparecerão quando a função estiver implementada.</div></section>
}

export default App
