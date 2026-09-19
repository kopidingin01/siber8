import { useMemo, type ReactNode } from 'react'
import { Ban, CircleCheck, ClipboardCheck, Folder, Hourglass, FileQuestion, FilePen, Send, Undo2, Search } from 'lucide-react'
import { CATEGORY, CATEGORY_KEYS, OUTCOME_LABEL, PLATFORM, PLATFORM_KEYS, STATUS_LABEL } from '../constants'
import { CaseTable } from '../components/CaseTable'
import { FilterBar } from '../components/FilterBar'
import { Link } from '../router'
import { useStore } from '../store'
import type { SimOutcome, Status } from '../types'
import { Panel, SimBadge } from '../ui'

function Bars({ rows, unit = 'kasus' }: { rows: { label: string; value: number }[]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <>
      <ul className="bars">
        {rows.map((r) => (
          <li key={r.label} title={`${r.label}: ${r.value} ${unit}`}>
            <span className="bl">{r.label}</span>
            <span className="bt"><i style={{ width: `${(r.value / max) * 100}%` }} /></span>
            <span className="bv">{r.value}</span>
          </li>
        ))}
      </ul>
      <details className="tview"><summary>Tampilan tabel</summary>
        <table className="tbl mini"><tbody>{rows.map((r) => <tr key={r.label}><td>{r.label}</td><td className="num">{r.value}</td></tr>)}</tbody></table>
      </details>
    </>
  )
}

export default function Dashboard() {
  const { filtered, cases, filters, setFilters } = useStore()
  const s = useMemo(() => {
    const by = (st: Status) => filtered.filter((c) => c.status === st).length
    const outcome = (o: SimOutcome) => filtered.filter((c) => c.sim?.outcome === o).length
    return {
      by,
      byPlatform: PLATFORM_KEYS.map((p) => ({ label: PLATFORM[p].label, value: filtered.filter((c) => c.platform === p).length })),
      byCategory: CATEGORY_KEYS.map((k) => ({ label: CATEGORY[k], value: filtered.filter((c) => c.category === k).length })),
      outcomes: (Object.keys(OUTCOME_LABEL) as SimOutcome[]).map((o) => ({ label: OUTCOME_LABEL[o], value: outcome(o) })),
    }
  }, [filtered])

  const tile = (label: string, value: number, icon: ReactNode, status?: Status, tone = 'blue') => {
    const on = status && filters.status === status
    return (
      <button key={label} className={`tile t-${tone}${on ? ' on' : ''}`} disabled={!status} onClick={() => status && setFilters({ ...filters, status: on ? '' : status })} aria-pressed={status ? !!on : undefined}
        title={status ? `Klik untuk memfilter: ${STATUS_LABEL[status]}` : undefined}>
        <span className="ti">{icon}</span><b>{value}</b><span>{label}</span>
      </button>
    )
  }

  return (
    <>
      <div className="pagehead"><h1>Dashboard</h1><p>Statistik dihitung dari kasus tersimpan di browser ini dan ikut berubah ketika kasus diperbarui atau filter diterapkan.</p></div>
      <FilterBar />
      <div className="tiles">
        {tile('Total kasus', filtered.length, <Folder size={18} />)}
        {tile('Draf', s.by('draft'), <FilePen size={18} />, 'draft', 'grey')}
        {tile('Menunggu review', s.by('review'), <Hourglass size={18} />, 'review', 'yellow')}
        {tile('Perlu bukti tambahan', s.by('needs_evidence'), <FileQuestion size={18} />, 'needs_evidence', 'yellow')}
        {tile('Siap dilaporkan', s.by('ready'), <CircleCheck size={18} />, 'ready', 'green')}
        {tile('Terkirim simulasi', s.by('sent'), <Send size={18} />, 'sent', 'green')}
        {tile('Hasil simulasi platform', s.by('result'), <ClipboardCheck size={18} />, 'result', 'green')}
      </div>
      <p className="muted sm others">
        Status lain (termasuk dalam total): <Search size={12} /> Penilaian {s.by('assessment')} · <Undo2 size={12} /> Dikembalikan {s.by('returned')} · <Ban size={12} /> Ditutup tanpa pelaporan {s.by('closed')}.
        {' '}“Terkirim/Hasil simulasi” adalah status internal demo — tidak ada laporan yang dikirim ke platform.
      </p>

      <div className="grid3">
        <Panel title="Kasus per platform"><Bars rows={s.byPlatform} /></Panel>
        <Panel title="Kasus per kategori dugaan pelanggaran"><Bars rows={s.byCategory} /></Panel>
        <Panel title={<>Hasil simulasi platform <SimBadge /></>}>
          <Bars rows={s.outcomes} />
          <p className="muted sm">Pilihan hasil adalah status internal demo, bukan klaim bahwa semua platform memakai istilah atau proses yang sama.</p>
        </Panel>
      </div>

      <Panel title={`Kasus terbaru (${Math.min(8, filtered.length)} dari ${filtered.length})`} actions={<Link to="/kasus" className="btn sm">Lihat semua ({cases.length})</Link>}>
        <CaseTable cases={filtered} limit={8} />
      </Panel>
    </>
  )
}
