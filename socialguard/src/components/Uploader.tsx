import { useState } from 'react'
import { Loader2, Upload } from 'lucide-react'
import { MAX_FILE_LABEL } from '../constants'
import { ACCEPT, prepareFile, type Prepared } from '../lib/evidence'
import { Notice } from '../ui'

export const SOURCES = [
  'Tangkapan layar manual oleh analis',
  'Berkas dari perangkat analis',
  'Ekspor/unduhan resmi dari platform',
  'Data sintetis demo',
]

/** Pilih/seret berkas → validasi (ukuran, magic bytes) → hitung SHA-256 → serahkan ke pemanggil. */
export function Uploader({ onAdd, label = 'Pilih berkas atau seret ke sini', showMeta = true }: { onAdd: (items: Prepared[]) => void | Promise<void>; label?: string; showMeta?: boolean }) {
  const [source, setSource] = useState(SOURCES[0])
  const [note, setNote] = useState('')
  const [errs, setErrs] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)

  async function pick(list: FileList | null) {
    if (!list?.length) return
    setBusy(true)
    const ok: Prepared[] = []
    const bad: string[] = []
    for (const f of Array.from(list)) {
      try { ok.push(await prepareFile(f, source, note.trim())) } catch (e) { bad.push(e instanceof Error ? e.message : String(e)) }
    }
    setErrs(bad)
    if (ok.length) await onAdd(ok)
    setNote('')
    setBusy(false)
  }

  return (
    <div className="uploader">
      {showMeta && (
        <div className="row2">
          <label className="field"><span className="fl">Sumber bukti</span>
            <select value={source} onChange={(e) => setSource(e.target.value)}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select>
          </label>
          <label className="field"><span className="fl">Catatan analis (untuk berkas berikutnya)</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="mis. bagian yang relevan pada tangkapan layar" />
          </label>
        </div>
      )}
      <label className={`drop${drag ? ' drag' : ''}`} onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); void pick(e.dataTransfer.files) }}>
        {busy ? <Loader2 size={20} className="spin" /> : <Upload size={20} />}
        <span><b>{busy ? 'Menghitung SHA-256…' : label}</b><br /><small>PNG, JPG, PDF · maks. {MAX_FILE_LABEL} per berkas · hash dihitung dari byte berkas asli</small></span>
        <input type="file" multiple accept={ACCEPT} onChange={(e) => { void pick(e.target.files); e.target.value = '' }} />
      </label>
      {errs.map((e) => <Notice key={e} tone="red">{e}</Notice>)}
    </div>
  )
}
