import { useEffect, useState, type ReactNode } from 'react'
import {
  AlertTriangle, Ban, ChevronDown, ChevronsUp, ChevronUp, CircleCheck, CircleSlash, ClipboardCheck, Copy, FileQuestion, FilePen,
  CircleHelp, Eye, Gavel, Lightbulb, FlaskConical, Hourglass, Info, Search, Send, ShieldAlert, ShieldCheck, ShieldQuestion, Undo2, X, TriangleAlert, Check,
  type LucideIcon,
} from 'lucide-react'
import { PLATFORM, PRIORITY_LABEL, STATUS_LABEL, VERDICT_LABEL } from './constants'
import type { PlatformKey, Priority, Status, Verdict, VerifyStatus } from './types'
import { useStore } from './store'

export type Tone = 'blue' | 'yellow' | 'green' | 'red' | 'grey'

export const STATUS_UI: Record<Status, { tone: Tone; Icon: LucideIcon }> = {
  draft: { tone: 'grey', Icon: FilePen },
  assessment: { tone: 'blue', Icon: Search },
  review: { tone: 'yellow', Icon: Hourglass },
  needs_evidence: { tone: 'yellow', Icon: FileQuestion },
  returned: { tone: 'yellow', Icon: Undo2 },
  ready: { tone: 'green', Icon: CircleCheck },
  sent: { tone: 'green', Icon: Send },
  result: { tone: 'green', Icon: ClipboardCheck },
  closed: { tone: 'grey', Icon: Ban },
}
const PRIORITY_UI: Record<Priority, { tone: Tone; Icon: LucideIcon }> = {
  tinggi: { tone: 'red', Icon: ChevronsUp },
  sedang: { tone: 'blue', Icon: ChevronUp },
  rendah: { tone: 'grey', Icon: ChevronDown },
}
const VERDICT_UI: Record<Verdict, { tone: Tone; Icon: LucideIcon }> = {
  didukung: { tone: 'blue', Icon: ShieldAlert },
  tinjau: { tone: 'yellow', Icon: Search },
  belum_cukup: { tone: 'yellow', Icon: FileQuestion },
  tidak_ada: { tone: 'grey', Icon: CircleSlash },
}

export const Badge = ({ tone, Icon, children, title }: { tone: Tone; Icon?: LucideIcon; children: ReactNode; title?: string }) => (
  <span className={`badge t-${tone}`} title={title}>
    {Icon && <Icon size={13} aria-hidden />}
    {children}
  </span>
)
export const StatusBadge = ({ s }: { s: Status }) => <Badge tone={STATUS_UI[s].tone} Icon={STATUS_UI[s].Icon}>{STATUS_LABEL[s]}</Badge>
export const PriorityBadge = ({ p }: { p: Priority }) => (
  <Badge tone={PRIORITY_UI[p].tone} Icon={PRIORITY_UI[p].Icon} title="Prioritas penanganan (bukan kekuatan bukti)">Prioritas {PRIORITY_LABEL[p]}</Badge>
)
export const VerdictBadge = ({ v }: { v: Verdict | '' }) =>
  v ? <Badge tone={VERDICT_UI[v].tone} Icon={VERDICT_UI[v].Icon}>{VERDICT_LABEL[v]}</Badge> : <Badge tone="grey" Icon={ShieldQuestion}>Belum dinilai</Badge>
export const VerifyBadge = ({ v }: { v: VerifyStatus }) =>
  v === 'terverifikasi' ? <Badge tone="green" Icon={ShieldCheck}>Terverifikasi</Badge> : <Badge tone="yellow" Icon={TriangleAlert}>Belum diverifikasi</Badge>
export const SimBadge = () => <Badge tone="blue" Icon={FlaskConical}>SIMULASI</Badge>
export const PlatformChip = ({ p }: { p: PlatformKey }) => (
  <span className="pchip"><b className={`pl pl-${p}`} aria-hidden>{PLATFORM[p].letter}</b>{PLATFORM[p].label}</span>
)

export function Notice({ tone = 'blue', children, title }: { tone?: 'blue' | 'yellow' | 'red' | 'green'; children: ReactNode; title?: string }) {
  const Icon = tone === 'yellow' ? AlertTriangle : tone === 'red' ? ShieldAlert : tone === 'green' ? Check : Info
  return (
    <div className={`notice n-${tone}`} role={tone === 'red' ? 'alert' : 'note'}>
      <Icon size={16} aria-hidden />
      <div>{title && <strong>{title}. </strong>}{children}</div>
    </div>
  )
}

export function Field({ label, hint, error, children, req, wide }: { label: string; hint?: ReactNode; error?: ReactNode; children: ReactNode; req?: boolean; wide?: boolean }) {
  return (
    <label className={`field${wide ? ' wide' : ''}`}>
      <span className="fl">{label}{req && <em title="wajib"> *</em>}</span>
      {children}
      {hint && <span className="hint">{hint}</span>}
      {error && <span className="err" role="alert">{error}</span>}
    </label>
  )
}

export function Panel({ title, icon, actions, children, className = '' }: { title?: ReactNode; icon?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`panel ${className}`}>
      {(title || actions) && <header className="ph"><h3>{icon}{title}</h3><div className="pa">{actions}</div></header>}
      <div className="pb">{children}</div>
    </section>
  )
}

export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header><h3>{title}</h3><button className="btn ghost icon" onClick={onClose} aria-label="Tutup"><X size={16} /></button></header>
        <div className="mb">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  )
}

export function Confirm({ title, children, confirmLabel, danger, onConfirm, onClose }: { title: string; children: ReactNode; confirmLabel: string; danger?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal title={title} onClose={onClose} footer={<>
      <button className="btn" onClick={onClose}>Batal</button>
      <button className={`btn ${danger ? 'danger' : 'primary'}`} onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</button>
    </>}>{children}</Modal>
  )
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: [T, string, ReactNode?][]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map(([k, label, icon]) => (
        <button key={k} role="tab" aria-selected={value === k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>{icon}{label}</button>
      ))}
    </div>
  )
}

export function CopyBtn({ text, label = 'Salin' }: { text: string; label?: string }) {
  const { notify } = useStore()
  return (
    <button className="btn sm" type="button" onClick={() => navigator.clipboard?.writeText(text).then(() => notify('Tersalin ke clipboard.'), () => notify('Gagal menyalin — salin manual.'))}>
      <Copy size={13} />{label}
    </button>
  )
}

/** URL selalu tampil sebagai teks. Menjadi tautan hanya jika diaktifkan di Pengaturan Demo dan bukan URL contoh. */
export function UrlText({ url, sample }: { url: string; sample?: boolean }) {
  const { linksActive } = useStore()
  if (!url) return <span className="muted">—</span>
  const safe = /^https?:\/\//i.test(url)
  return linksActive && !sample && safe
    ? <a className="mono url" href={url} target="_blank" rel="noopener noreferrer nofollow">{url}</a>
    : <span className="mono url">{url}{sample && <em className="sample"> (URL contoh — tidak aktif)</em>}</span>
}

export function useObjectUrl(blob: Blob | undefined) {
  const [u, setU] = useState('')
  useEffect(() => {
    if (!blob) return setU('')
    const x = URL.createObjectURL(blob)
    setU(x)
    return () => URL.revokeObjectURL(x)
  }, [blob])
  return u
}

export function download(name: string, data: BlobPart, type: string) {
  const a = document.createElement('a')
  const url = URL.createObjectURL(new Blob([data], { type }))
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>

const SEP_ICON = { fact: Eye, interp: Lightbulb, unknown: CircleHelp, decision: Gavel }
/** Memisahkan fakta teramati, interpretasi analis, informasi belum diketahui, dan keputusan reviewer. */
export function Sep({ kind, title, children }: { kind: keyof typeof SEP_ICON; title: string; children: ReactNode }) {
  const Icon = SEP_ICON[kind]
  return (
    <div className={`sep s-${kind}`}>
      <div className="sept"><Icon size={13} aria-hidden />{title}</div>
      <div className="sepb">{children}</div>
    </div>
  )
}
