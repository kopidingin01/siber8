import { useState } from 'react'
import { ExternalLink, ShieldCheck, ShieldOff } from 'lucide-react'
import { CATEGORY, CATEGORY_KEYS, PLATFORM, PLATFORM_KEYS, YT_TRACK_LABEL } from '../constants'
import { useStore } from '../store'
import type { CategoryKey, PlatformKey, Policy, YtTrack } from '../types'
import { Field, Modal, Notice, Panel, PlatformChip, VerifyBadge } from '../ui'

const today = () => new Date().toISOString().slice(0, 10)

function VerifyModal({ p, onClose }: { p: Policy; onClose: () => void }) {
  const { savePolicy, analyst, notify } = useStore()
  const [clause, setClause] = useState(p.clause)
  const [date, setDate] = useState(p.checkedAt || today())
  const [who, setWho] = useState(p.checkedBy || analyst)
  const [ok, setOk] = useState(false)
  const valid = clause.trim().length >= 3 && !!date && !!who.trim() && ok
  return (
    <Modal title={`Tandai terverifikasi — ${p.name}`} onClose={onClose} footer={<>
      <button className="btn" onClick={onClose}>Batal</button>
      <button className="btn primary" disabled={!valid} onClick={() => { void savePolicy({ ...p, verify: 'terverifikasi', clause: clause.trim(), checkedAt: date, checkedBy: who.trim() }, `Kebijakan ditandai terverifikasi: ${p.name} (diperiksa ${date} oleh ${who.trim()}).`); notify('Kebijakan ditandai terverifikasi.'); onClose() }}>Simpan verifikasi</button>
    </>}>
      <Notice tone="yellow">Isi hanya setelah Anda membuka dan membaca sumber resmi. Aplikasi tidak memeriksa sumber untuk Anda dan tidak mengisi klausul, nomor bagian, atau tanggal secara otomatis.</Notice>
      <p className="sm">Sumber: <a href={p.url} target="_blank" rel="noopener noreferrer">{p.url}</a> (butuh internet)</p>
      <div className="form">
        <Field label="Klausul / bagian yang relevan (ditulis sendiri oleh pemeriksa)" wide req><textarea rows={3} value={clause} onChange={(e) => setClause(e.target.value)} placeholder="Nama bagian atau ringkasan singkat yang Anda baca di sumber resmi" /></Field>
        <Field label="Tanggal pemeriksaan" req><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Diperiksa oleh" req><input value={who} onChange={(e) => setWho(e.target.value)} /></Field>
        <label className="chk wide"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /> Saya telah memeriksa sumber resmi pada tanggal di atas.</label>
      </div>
    </Modal>
  )
}

export default function Policies() {
  const { policies, savePolicy, notify } = useStore()
  const [pf, setPf] = useState<PlatformKey>('x')
  const [cat, setCat] = useState<'' | CategoryKey>('')
  const [edit, setEdit] = useState<Policy | null>(null)
  const list = policies.filter((p) => p.platform === pf && (!cat || p.category === cat))
  const verified = policies.filter((p) => p.verify === 'terverifikasi').length
  const groups: [string, Policy[]][] = pf === 'youtube'
    ? (Object.keys(YT_TRACK_LABEL) as YtTrack[]).map((t): [string, Policy[]] => [`Jalur: ${YT_TRACK_LABEL[t]}`, list.filter((p) => p.ytTrack === t)]).filter(([, l]) => l.length)
    : [['', list]]

  return (
    <>
      <div className="pagehead"><h1>Referensi Kebijakan</h1><p>Katalog terpisah untuk enam platform. Status awal <b>seluruhnya “Belum diverifikasi”</b> ({verified} dari {policies.length} terverifikasi).</p></div>
      <Notice tone="yellow" title="Cara membaca katalog">URL adalah titik awal sumber resmi. “Ringkasan” hanya label orientasi internal, bukan kutipan atau parafrase kebijakan. Klausul, tanggal periksa, dan pemeriksa kosong sampai Anda memeriksa sumber resmi dan mengisinya sendiri. Membuka sumber resmi memerlukan koneksi internet; fitur lain berjalan tanpa internet. Aturan dan pengecualian tiap platform tidak boleh dianggap sama.</Notice>
      <div className="ptabs" role="tablist">
        {PLATFORM_KEYS.map((k) => <button key={k} role="tab" aria-selected={pf === k} className={pf === k ? 'on' : ''} onClick={() => setPf(k)}><PlatformChip p={k} /><span className="cnt">{policies.filter((p) => p.platform === k).length}</span></button>)}
      </div>
      <div className="filters"><select value={cat} onChange={(e) => setCat(e.target.value as CategoryKey | '')} aria-label="Filter kategori"><option value="">Semua kategori</option>{CATEGORY_KEYS.map((k) => <option key={k} value={k}>{CATEGORY[k]}</option>)}</select>
        <span className="count">{list.length} entri · {PLATFORM[pf].label}</span></div>
      {list[0] && <Notice>{list[0].scope}</Notice>}
      {groups.map(([g, rows]) => (
        <Panel key={g || 'all'} title={g || undefined}>
          <div className="tablewrap"><table className="tbl">
            <thead><tr><th>Kebijakan</th><th>Kategori</th><th>Ringkasan (orientasi)</th><th>Sumber resmi</th><th>Klausul relevan</th><th>Diperiksa</th><th>Status</th><th /></tr></thead>
            <tbody>{rows.map((p) => (
              <tr key={p.id}>
                <td className="title"><b>{p.name}</b>{p.requiresCapacity && <div className="warn sm">Memerlukan kapasitas pelapor</div>}</td>
                <td className="sm">{CATEGORY[p.category]}</td>
                <td className="sm">{p.summary}</td>
                <td className="sm"><a href={p.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={12} /> Buka sumber</a><div className="mono url">{p.url}</div></td>
                <td className="sm">{p.verify === 'terverifikasi' ? p.clause : <span className="muted">Belum diperiksa</span>}</td>
                <td className="sm nowrap">{p.verify === 'terverifikasi' ? <>{p.checkedAt}<br /><span className="muted">{p.checkedBy}</span></> : <span className="muted">—</span>}</td>
                <td><VerifyBadge v={p.verify} /></td>
                <td className="nowrap">
                  <button className="btn sm" onClick={() => setEdit(p)}><ShieldCheck size={13} />{p.verify === 'terverifikasi' ? 'Ubah' : 'Tandai terverifikasi'}</button>
                  {p.verify === 'terverifikasi' && <button className="btn sm ghost" onClick={() => { void savePolicy({ ...p, verify: 'belum', clause: '', checkedAt: '', checkedBy: '' }, `Verifikasi dicabut: ${p.name}`); notify('Verifikasi dicabut.') }}><ShieldOff size={13} />Cabut</button>}
                </td>
              </tr>
            ))}</tbody>
          </table></div>
        </Panel>
      ))}
      {edit && <VerifyModal p={edit} onClose={() => setEdit(null)} />}
    </>
  )
}
