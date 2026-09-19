import { useEffect, useRef, type ComponentType } from 'react'
import { BookOpen, FilePlus2, FileText, FlaskConical, FolderOpen, History, LayoutDashboard, Settings as Cog, ShieldCheck, UserCog } from 'lucide-react'
import { DEMO_BANNER, ROLE_LABEL } from './constants'
import { Link, useRoute } from './router'
import { StoreProvider, useStore } from './store'
import type { Role } from './types'
import { Notice } from './ui'
import Activity from './pages/Activity'
import CaseDetail from './pages/CaseDetail'
import CaseForm from './pages/CaseForm'
import CaseList from './pages/CaseList'
import Dashboard from './pages/Dashboard'
import Policies from './pages/Policies'
import ReportPage from './pages/ReportPage'
import Settings from './pages/Settings'

const NAV: [string, string, ComponentType<{ size?: number }>][] = [
  ['/', 'Dashboard', LayoutDashboard],
  ['/kasus', 'Daftar Kasus', FolderOpen],
  ['/kasus/baru', 'Kasus Baru', FilePlus2],
  ['/kebijakan', 'Referensi Kebijakan', BookOpen],
  ['/laporan', 'Penyusun Laporan', FileText],
  ['/riwayat', 'Riwayat Aktivitas', History],
  ['/pengaturan', 'Pengaturan Demo', Cog],
]

function Shell() {
  const { ready, error, role, setRole, analyst, toast } = useStore()
  const { path, segs, query } = useRoute()
  const main = useRef<HTMLElement>(null)
  useEffect(() => { main.current?.scrollTo(0, 0) }, [path])

  const active = (to: string) => (to === '/' ? path === '/' : to === '/kasus' ? path === '/kasus' || (path.startsWith('/kasus/') && path !== '/kasus/baru') : path === to)

  let page = <Dashboard />
  if (segs[0] === 'kasus') {
    if (!segs[1]) page = <CaseList />
    else if (segs[1] === 'baru') page = <CaseForm key="new" />
    else if (segs[2] === 'ubah') page = <CaseForm key={segs[1]} editId={segs[1]} />
    else page = <CaseDetail id={segs[1]} tab={query.get('tab') ?? 'ringkasan'} />
  } else if (segs[0] === 'kebijakan') page = <Policies />
  else if (segs[0] === 'laporan') page = <ReportPage />
  else if (segs[0] === 'riwayat') page = <Activity />
  else if (segs[0] === 'pengaturan') page = <Settings />

  return (
    <div className="app">
      <aside className="side">
        <div className="brand"><ShieldCheck size={26} aria-hidden /><div><b>SOCIALGUARD</b><small>Social Media Reporting &amp; Review</small></div></div>
        <nav aria-label="Navigasi utama">
          {NAV.map(([to, label, Icon]) => (
            <Link key={to} to={to} className={`nav${active(to) ? ' on' : ''}`}><Icon size={17} />{label}</Link>
          ))}
        </nav>
        <p className="sidenote">GUI berbasis browser lokal (127.0.0.1). Data hanya di browser ini; tanpa backend, akun media sosial, atau layanan AI.</p>
      </aside>
      <div className="main">
        <div className="demobanner" role="status"><FlaskConical size={15} aria-hidden />{DEMO_BANNER}</div>
        <header className="topbar">
          <div className="roles" role="group" aria-label="Peran demo (bukan autentikasi)">
            <UserCog size={15} aria-hidden />
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <button key={r} className={role === r ? 'on' : ''} aria-pressed={role === r} onClick={() => setRole(r)}>{ROLE_LABEL[r]}</button>
            ))}
          </div>
          <span className="muted sm">Peran hanya demonstrasi — bukan autentikasi. Masuk sebagai <b>{analyst}</b></span>
        </header>
        <main ref={main} className="content" id="main">
          {error ? <Notice tone="red" title="Penyimpanan bermasalah">{error} Aplikasi memerlukan IndexedDB (jangan gunakan mode privat yang memblokirnya).</Notice>
            : !ready ? <p className="muted">Menyiapkan data demo…</p> : page}
        </main>
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    </div>
  )
}

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>
}
