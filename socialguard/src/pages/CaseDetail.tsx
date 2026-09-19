import { ArrowLeft, Check, ClipboardList, FileText, History, Paperclip, Pencil, ScrollText } from 'lucide-react'
import { ACT_LABEL, CTYPE, MAIN_FLOW, STATUS_LABEL } from '../constants'
import { AssessmentTab } from '../components/AssessmentTab'
import { EvidenceTab } from '../components/EvidenceTab'
import { ReportPanel } from '../components/ReportPanel'
import { SummaryTab } from '../components/SummaryTab'
import { SimPanel, WorkflowBar } from '../components/WorkflowBar'
import { stateOrder } from '../lib/workflow'
import { fmtDateTime } from '../lib/time'
import { go, Link } from '../router'
import { useStore } from '../store'
import type { Case } from '../types'
import { Badge, Empty, Notice, PlatformChip, PriorityBadge, StatusBadge, Tabs, VerdictBadge } from '../ui'

type Tab = 'ringkasan' | 'bukti' | 'penilaian' | 'laporan' | 'riwayat'

function Stepper({ c }: { c: Case }) {
  const idx = stateOrder(c.status)
  const alt = idx < 0
  return (
    <ol className="stepper" aria-label="Alur status utama">
      {MAIN_FLOW.map((s, i) => {
        const done = alt ? i < 3 : i < idx // jalur alternatif: alur utama berhenti setelah Review
        const cur = !alt && i === idx
        return (
          <li key={s} className={`${done ? 'done' : ''}${cur ? ' cur' : ''}${alt && i > 2 ? ' dim' : ''}`} aria-current={cur ? 'step' : undefined}>
            <span className="dot">{done ? <Check size={12} /> : i + 1}</span>{STATUS_LABEL[s]}
          </li>
        )
      })}
    </ol>
  )
}

function HistoryTab({ c }: { c: Case }) {
  const { activity } = useStore()
  const rows = activity.filter((a) => a.caseId === c.id)
  return (
    <div className="stack">
      <Notice tone="yellow" title="Bukan audit log">Riwayat ini disimpan lokal di browser dan dapat diubah atau terhapus bersama data browser. Belum merupakan audit log tahan manipulasi.</Notice>
      {rows.length === 0 ? <Empty>Belum ada riwayat.</Empty> : (
        <ul className="timeline">
          {rows.map((a) => (
            <li key={a.id}><time>{fmtDateTime(a.at)}</time><Badge tone="blue">{ACT_LABEL[a.type]}</Badge><span className="actor">{a.actor}</span><p>{a.msg}</p></li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function CaseDetail({ id, tab }: { id: string; tab: string }) {
  const { cases, role } = useStore()
  const c = cases.find((x) => x.id === id)
  if (!c) return <><Notice tone="red" title="Kasus tidak ditemukan">ID {id} tidak ada di penyimpanan browser ini (mungkin data direset).</Notice><Link to="/kasus" className="btn">Kembali ke Daftar Kasus</Link></>
  const t = (['ringkasan', 'bukti', 'penilaian', 'laporan', 'riwayat'].includes(tab) ? tab : 'ringkasan') as Tab
  const alt = ['needs_evidence', 'returned', 'closed'].includes(c.status)

  return (
    <>
      <Link to="/kasus" className="back"><ArrowLeft size={14} />Daftar Kasus</Link>
      <header className="casehead">
        <div className="chmain">
          <div className="chid"><span className="mono">{c.id}</span><PlatformChip p={c.platform} /><span className="muted">{CTYPE[c.contentType].label}</span>{c.sample && <em className="sample">data contoh</em>}</div>
          <h1>{c.title}</h1>
          <div className="chbadges"><StatusBadge s={c.status} /><PriorityBadge p={c.priority} /><VerdictBadge v={c.assessment.verdict} /></div>
        </div>
        <div className="chact">
          <WorkflowBar c={c} />
          <button className="btn" disabled={role === 'reviewer'} title={role === 'reviewer' ? 'Reviewer (demo) tidak mengubah data kasus' : ''} onClick={() => go(`/kasus/${c.id}/ubah`)}><Pencil size={14} />Ubah</button>
        </div>
      </header>
      <Stepper c={c} />
      {alt && <Notice tone={c.status === 'closed' ? 'blue' : 'yellow'} title={`Jalur alternatif: ${STATUS_LABEL[c.status]}`}>{c.review?.reason ?? 'Belum ada alasan tercatat.'}</Notice>}
      {(c.status === 'sent' || c.status === 'result') && <SimPanel c={c} />}
      <Tabs<Tab> value={t} onChange={(x) => go(`/kasus/${c.id}?tab=${x}`)} tabs={[
        ['ringkasan', 'Ringkasan', <ClipboardList key="a" size={14} />],
        ['bukti', `Bukti (${c.evidence.length})`, <Paperclip key="b" size={14} />],
        ['penilaian', 'Penilaian Kebijakan', <ScrollText key="c" size={14} />],
        ['laporan', 'Draf Laporan', <FileText key="d" size={14} />],
        ['riwayat', 'Riwayat', <History key="e" size={14} />],
      ]} />
      <div className="tabbody">
        {t === 'ringkasan' && <SummaryTab c={c} />}
        {t === 'bukti' && <EvidenceTab c={c} />}
        <div hidden={t !== 'penilaian'}><AssessmentTab key={c.id} c={c} /></div>
        {t === 'laporan' && <ReportPanel key={c.id} c={c} />}
        {t === 'riwayat' && <HistoryTab c={c} />}
      </div>
    </>
  )
}
