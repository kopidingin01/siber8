import { ReportPanel } from '../components/ReportPanel'
import { go, useRoute } from '../router'
import { useStore } from '../store'
import { Empty, Field, PlatformChip, StatusBadge } from '../ui'

export default function ReportPage() {
  const { cases } = useStore()
  const { query } = useRoute()
  const id = query.get('case') ?? cases[0]?.id
  const c = cases.find((x) => x.id === id)
  return (
    <>
      <div className="pagehead"><h1>Penyusun Laporan</h1><p>Susun draf laporan faktual dan netral dari data kasus. Delapan bagian baku; kasus video menambahkan tabel segmen.</p></div>
      <div className="pickcase">
        <Field label="Pilih kasus">
          <select value={id} onChange={(e) => go(`/laporan?case=${e.target.value}`)}>{cases.map((x) => <option key={x.id} value={x.id}>{x.id} — {x.title}</option>)}</select>
        </Field>
        {c && <div className="pcinfo"><PlatformChip p={c.platform} /><StatusBadge s={c.status} /></div>}
      </div>
      {c ? <ReportPanel key={c.id} c={c} /> : <Empty>Belum ada kasus.</Empty>}
    </>
  )
}
