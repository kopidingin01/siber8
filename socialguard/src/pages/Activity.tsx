import { useState } from 'react'
import { ACT_LABEL } from '../constants'
import { fmtDateTime } from '../lib/time'
import { Link } from '../router'
import { useStore } from '../store'
import type { ActType } from '../types'
import { Badge, Empty, Notice } from '../ui'

export default function Activity() {
  const { activity, cases } = useStore()
  const [type, setType] = useState<'' | ActType>('')
  const [cid, setCid] = useState('')
  const [q, setQ] = useState('')
  const rows = activity.filter((a) => (!type || a.type === type) && (!cid || a.caseId === cid) && (!q || (a.msg + a.actor).toLowerCase().includes(q.toLowerCase())))
  return (
    <>
      <div className="pagehead"><h1>Riwayat Aktivitas</h1><p>Pembuatan/perubahan kasus, bukti, penilaian, review, ekspor, dan status.</p></div>
      <Notice tone="yellow" title="Bukan audit log tahan manipulasi">Riwayat ini disimpan lokal di browser (IndexedDB), dapat dihapus bersama data situs, dan tidak ditandatangani atau dirantai. Jangan diperlakukan sebagai catatan forensik.</Notice>
      <div className="filters">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari pesan atau pelaku…" aria-label="Cari riwayat" />
        <select value={type} onChange={(e) => setType(e.target.value as ActType | '')} aria-label="Filter jenis aktivitas"><option value="">Semua jenis</option>{(Object.keys(ACT_LABEL) as ActType[]).map((k) => <option key={k} value={k}>{ACT_LABEL[k]}</option>)}</select>
        <select value={cid} onChange={(e) => setCid(e.target.value)} aria-label="Filter kasus"><option value="">Semua kasus</option>{cases.map((c) => <option key={c.id} value={c.id}>{c.id}</option>)}</select>
        <span className="count" aria-live="polite">{rows.length} dari {activity.length} entri</span>
      </div>
      {rows.length === 0 ? <Empty>Tidak ada aktivitas yang cocok.</Empty> : (
        <div className="tablewrap"><table className="tbl">
          <thead><tr><th>Waktu</th><th>Kasus</th><th>Jenis</th><th>Pelaku (peran demo)</th><th>Aktivitas</th></tr></thead>
          <tbody>{rows.slice(0, 300).map((a) => (
            <tr key={a.id}><td className="nowrap sm">{fmtDateTime(a.at)}</td><td className="mono nowrap">{a.caseId ? <Link to={`/kasus/${a.caseId}?tab=riwayat`}>{a.caseId}</Link> : '—'}</td><td><Badge tone="blue">{ACT_LABEL[a.type]}</Badge></td><td className="sm">{a.actor}</td><td>{a.msg}</td></tr>
          ))}</tbody>
        </table></div>
      )}
      {rows.length > 300 && <p className="muted sm">Menampilkan 300 entri terbaru dari {rows.length}.</p>}
    </>
  )
}
