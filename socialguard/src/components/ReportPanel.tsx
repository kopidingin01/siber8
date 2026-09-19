import { useMemo, useState } from 'react'
import { Copy, Download, FileJson, Pencil, Printer, RotateCcw, Save, SlidersHorizontal } from 'lucide-react'
import { DEMO_BANNER, kindOf } from '../constants'
import { buildJson, buildReportText, finalizeText, UNVERIFIED, type ReportOpts } from '../lib/report'
import { fmtSize } from '../lib/time'
import { useStore } from '../store'
import type { Case } from '../types'
import { Confirm, download, Modal, Notice, Panel } from '../ui'

type Mode = 'opts' | 'txt' | 'json' | 'copy' | 'print'

async function b64(blob: Blob) {
  const u = new Uint8Array(await blob.arrayBuffer())
  let s = ''
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000))
  return btoa(s)
}

export function ReportPanel({ c }: { c: Case }) {
  const { policies, update, log, getFile, notify } = useStore()
  // Bukti asli yang sudah punya salinan tersamarkan dikecualikan secara bawaan (salinan tersamarkan yang dipakai).
  const [excl, setExcl] = useState<string[]>(() => c.evidence.filter((e) => c.evidence.some((x) => x.originalId === e.id)).map((e) => e.id))
  const [flags, setFlags] = useState({ analyst: true, url: true, text: true, transcript: true, reviewer: true, evidenceNotes: true, embedFiles: false })
  const [mode, setMode] = useState<Mode | null>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [reset, setReset] = useState(false)

  const o: ReportOpts = useMemo(() => ({ ...flags, evidenceIds: c.evidence.filter((e) => !excl.includes(e.id)).map((e) => e.id) }), [flags, excl, c.evidence])
  const auto = useMemo(() => buildReportText(c, policies, o), [c, policies, o])
  const custom = c.reportDraft !== undefined
  const text = finalizeText(custom ? c.reportDraft! : auto, c, policies)
  const linked = [...new Set([...c.assessment.policyIds, ...c.segments.flatMap((s) => s.policyIds)])].map((id) => policies.find((p) => p.id === id)).filter((p) => p && p.verify !== 'terverifikasi')
  const isVideo = kindOf(c.contentType) === 'video'

  async function run(m: Mode) {
    const what = `${o.evidenceIds.length} lampiran dipilih`
    if (m === 'txt') {
      download(`${c.id}-laporan-demo.txt`, text, 'text/plain;charset=utf-8')
      log(c.id, 'ekspor', `Ekspor TXT (${what}; label MODE DEMO dan penanda kebijakan disertakan).`)
    } else if (m === 'json') {
      const embedded: Record<string, string> = {}
      if (o.embedFiles) for (const e of c.evidence.filter((x) => o.evidenceIds.includes(x.id))) { const b = await getFile(e.fileKey); if (b) embedded[e.id] = await b64(b) }
      download(`${c.id}-laporan-demo.json`, JSON.stringify(buildJson(c, policies, o, embedded), null, 2), 'application/json')
      log(c.id, 'ekspor', `Ekspor JSON (${what}; ${o.embedFiles ? 'berkas disematkan base64' : 'metadata + hash saja'}).`)
    } else if (m === 'copy') {
      try { await navigator.clipboard.writeText(text); notify('Teks laporan disalin.'); log(c.id, 'ekspor', 'Teks laporan disalin ke clipboard.') } catch { notify('Gagal menyalin — pilih teks pratinjau lalu salin manual.') }
    } else if (m === 'print') {
      log(c.id, 'ekspor', 'Cetak / simpan PDF melalui dialog cetak browser.')
      setTimeout(() => window.print(), 150)
    }
    setMode(null)
  }
  const F = (k: keyof typeof flags, label: string) => <label className="chk"><input type="checkbox" checked={flags[k]} onChange={(e) => setFlags({ ...flags, [k]: e.target.checked })} />{label}</label>
  const ask = (m: Mode) => () => setMode(m)

  return (
    <div className="stack">
      <Notice>{DEMO_BANNER} Laporan ini hanya draf lokal; tidak ada yang dikirim ke platform.</Notice>
      {linked.length > 0 && <Notice tone="yellow" title="Kebijakan belum diverifikasi">{linked.length} kebijakan yang dirujuk berstatus “Belum diverifikasi”; penanda <code>{UNVERIFIED}</code> tetap muncul di laporan dan tidak dapat dihapus saat ekspor.</Notice>}
      {c.assessment.verdict !== 'didukung' && <Notice tone="yellow">Hasil penilaian saat ini bukan “didukung bukti”; draf ini belum layak diajukan.</Notice>}
      <Panel title={editing ? 'Edit draf laporan' : 'Pratinjau laporan'} actions={
        editing ? <>
          <button className="btn sm" onClick={() => setEditing(false)}>Batal</button>
          <button className="btn sm primary" onClick={() => { void update(c.id, (x) => ({ ...x, reportDraft: draft }), { type: 'kasus', msg: 'Draf laporan diedit manual.' }); setEditing(false) }}><Save size={13} />Simpan draf</button>
        </> : <>
          <button className="btn sm" onClick={() => { setDraft(text); setEditing(true) }}><Pencil size={13} />Edit draf</button>
          <button className="btn sm" onClick={ask('opts')}><SlidersHorizontal size={13} />Opsi data & lampiran</button>
          {custom && <button className="btn sm" onClick={() => setReset(true)}><RotateCcw size={13} />Kembali ke draf otomatis</button>}
        </>}>
        {editing
          ? <textarea className="mono reportedit" rows={26} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Teks draf laporan" />
          : <div className="report-doc print-area"><pre>{text}</pre></div>}
        <p className="muted sm">{custom ? 'Draf telah diedit manual — pilihan data hanya memengaruhi JSON.' : 'Draf disusun otomatis dari data kasus dan mengikuti pilihan data. Bahasa faktual dan netral; tanpa tuduhan di luar bukti.'}{isVideo && ' Tabel segmen video disertakan.'}</p>
      </Panel>
      <div className="exportbar">
        <button className="btn" disabled={editing} onClick={ask('copy')}><Copy size={15} />Salin teks</button>
        <button className="btn" disabled={editing} onClick={ask('txt')}><Download size={15} />Unduh TXT</button>
        <button className="btn" disabled={editing} onClick={ask('json')}><FileJson size={15} />Ekspor JSON</button>
        <button className="btn" disabled={editing} onClick={ask('print')}><Printer size={15} />Cetak / simpan PDF</button>
        <span className="muted sm">Pilih data yang disertakan sebelum ekspor. “Simpan PDF” memakai dialog cetak browser.</span>
      </div>

      {mode && (
        <Modal title={mode === 'opts' ? 'Opsi data & lampiran laporan' : 'Pilih data sebelum ekspor'} onClose={() => setMode(null)} wide footer={<>
          <button className="btn" onClick={() => setMode(null)}>{mode === 'opts' ? 'Tutup' : 'Batal'}</button>
          {mode !== 'opts' && <button className="btn primary" onClick={() => void run(mode)}>{{ txt: 'Unduh TXT', json: 'Ekspor JSON', copy: 'Salin teks', print: 'Lanjut ke dialog cetak' }[mode]}</button>}
        </>}>
          <Notice tone="yellow">Periksa apa yang ikut keluar dari aplikasi. Penanda kebijakan “belum diverifikasi” dan label MODE DEMO selalu disertakan.</Notice>
          <div className="optgrid">
            <fieldset><legend>Data kasus</legend>
              {F('analyst', 'Nama analis')}{F('url', 'URL konten (referensi)')}{F('text', 'Teks/deskripsi konten')}{F('transcript', 'Kutipan transkrip segmen')}{F('reviewer', 'Keputusan reviewer')}{F('evidenceNotes', 'Catatan analis pada bukti')}
            </fieldset>
            <fieldset><legend>Lampiran bukti</legend>
              {c.evidence.length === 0 && <span className="muted sm">Belum ada lampiran.</span>}
              {c.evidence.map((e) => (
                <label key={e.id} className="chk"><input type="checkbox" checked={!excl.includes(e.id)} onChange={(x) => setExcl(x.target.checked ? excl.filter((i) => i !== e.id) : [...excl, e.id])} />
                  <span className="mono">{e.id}</span> {e.name} <em className="muted">({e.variant === 'tersamarkan' ? 'tersamarkan' : 'asli'}, {fmtSize(e.size)})</em></label>
              ))}
              {mode === 'json' && <label className="chk emb"><input type="checkbox" checked={flags.embedFiles} onChange={(e) => setFlags({ ...flags, embedFiles: e.target.checked })} />Sematkan isi berkas (base64) di JSON — ukuran file besar</label>}
              <p className="muted sm">TXT selalu memuat metadata dan hash, bukan isi berkas. Berkas asli yang memiliki salinan tersamarkan dikecualikan secara bawaan.</p>
            </fieldset>
          </div>
          {custom && <Notice>Draf diedit manual: pilihan data tidak mengubah teks draf, hanya JSON.</Notice>}
        </Modal>
      )}
      {reset && <Confirm title="Kembali ke draf otomatis?" confirmLabel="Ganti dengan draf otomatis" danger onClose={() => setReset(false)} onConfirm={() => void update(c.id, (x) => ({ ...x, reportDraft: undefined }), { type: 'kasus', msg: 'Draf laporan dikembalikan ke versi otomatis.' })}><p>Edit manual pada draf akan hilang.</p></Confirm>}
    </div>
  )
}
