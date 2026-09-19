import { useMemo, useState } from 'react'
import { Save, Trash2 } from 'lucide-react'
import { ANALYSTS, CATEGORY, CATEGORY_KEYS, CTYPE, PLATFORM, PLATFORM_KEYS, PRIORITY_LABEL, TIMEZONES, TRANSCRIPT_LABEL, kindOf } from '../constants'
import { Uploader } from '../components/Uploader'
import { blankCase, caseId } from '../lib/blank'
import type { Prepared } from '../lib/evidence'
import { fmtSize, parseHMS } from '../lib/time'
import { analyzeUrl, contentKey } from '../lib/url'
import { go, Link } from '../router'
import { useStore } from '../store'
import type { Case, ContentType, PlatformKey, Priority, TranscriptSource } from '../types'
import { Field, Notice, Panel } from '../ui'

const TEXT_LABEL: Record<string, string> = {
  post: 'Teks postingan', video: 'Judul / deskripsi video', comment: 'Teks komentar / balasan', livechat: 'Teks pesan live chat',
  community: 'Teks postingan komunitas', profile: 'Bio / nama tampilan yang teramati', channel: 'Nama & deskripsi kanal yang teramati',
}
const EDITABLE: (keyof Case)[] = ['title', 'platform', 'contentType', 'url', 'parentUrl', 'accountName', 'handle', 'publishedAt', 'observedAt', 'timezone', 'text', 'context',
  'replyContext', 'chatTime', 'broadcastContext', 'imageDescription', 'duration', 'transcriptSource', 'category', 'initialReason', 'analyst', 'priority']

export default function CaseForm({ editId }: { editId?: string }) {
  const st = useStore()
  const existing = editId ? st.cases.find((c) => c.id === editId) : undefined
  const seq = useMemo(() => existing?.seq ?? st.nextSeq(), [existing, st])
  const [f, setF] = useState<Case>(() => existing ?? blankCase(caseId(seq), seq, st.analyst))
  const [staged, setStaged] = useState<Prepared[]>([])
  const [tried, setTried] = useState(false)
  const [dupOk, setDupOk] = useState(false)
  const [busy, setBusy] = useState(false)

  if (editId && !existing) return <Notice tone="red">Kasus {editId} tidak ditemukan.</Notice>

  const set = (p: Partial<Case>) => setF((x) => ({ ...x, ...p }))
  const kind = kindOf(f.contentType)
  const isCmt = kind === 'comment' || kind === 'livechat'
  const types = PLATFORM[f.platform].types

  const setPlatform = (p: PlatformKey) => set({ platform: p, contentType: PLATFORM[p].types.includes(f.contentType) ? f.contentType : PLATFORM[p].types[0] })

  const uInfo = analyzeUrl(f.platform, f.url)
  const pInfo = analyzeUrl(f.platform, f.parentUrl)
  const dur = f.duration.trim()
  const key = contentKey(f)
  const dup = key ? st.cases.find((c) => c.contentKey === key && c.id !== f.id) : undefined

  const errs: Record<string, string> = {}
  if (!f.title.trim()) errs.title = 'Judul kasus wajib diisi.'
  if (isCmt ? !f.parentUrl.trim() : !f.url.trim()) errs[isCmt ? 'parentUrl' : 'url'] = isCmt ? 'URL konten induk wajib diisi (boleh diisi URL yang tidak dikenali).' : 'URL konten wajib diisi sebagai referensi.'
  if (f.url.trim() && (uInfo.state === 'invalid' || uInfo.state === 'mismatch')) errs.url = uInfo.message
  if (f.parentUrl.trim() && (pInfo.state === 'invalid' || pInfo.state === 'mismatch')) errs.parentUrl = pInfo.message
  if (isCmt && !f.text.trim()) errs.text = 'Teks komentar/pesan wajib dicatat.'
  if (!f.observedAt) errs.observedAt = 'Waktu observasi wajib diisi.'
  if (!f.analyst.trim()) errs.analyst = 'Nama analis wajib diisi.'
  if (!f.initialReason.trim()) errs.initialReason = 'Alasan awal analis wajib diisi.'
  if (dur && parseHMS(dur) === null) errs.duration = 'Durasi harus berformat HH:MM:SS.'
  if (f.publishedAt && f.observedAt && f.publishedAt > f.observedAt) errs.publishedAt = 'Waktu publikasi tidak boleh setelah waktu observasi (pada zona yang sama).'
  if (dup && !dupOk) errs.dup = 'Kemungkinan duplikat — centang konfirmasi untuk tetap menyimpan.'

  const yHint = f.platform === 'youtube' && uInfo.state === 'ok' && ['video', 'community', 'channel'].includes(kind) && uInfo.hint && uInfo.hint !== f.contentType
    ? `Pola URL tampak seperti "${CTYPE[uInfo.hint].label}", sedangkan jenis konten yang dipilih "${CTYPE[f.contentType].label}". Periksa kembali (hanya peringatan).` : ''
  // galat URL tampil langsung saat mengetik; galat lain baru setelah percobaan simpan
  const show = (k: string) => (tried || ((k === 'url' || k === 'parentUrl') && f[k].trim()) ? errs[k] : undefined)

  async function submit() {
    setTried(true)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      const clean = { ...f, title: f.title.trim(), contentKey: key, sample: existing?.sample ?? false }
      if (existing) {
        const changed = EDITABLE.filter((k) => JSON.stringify(f[k]) !== JSON.stringify(existing[k]))
        const patch = Object.fromEntries(EDITABLE.map((k) => [k, clean[k]])) as Partial<Case> // hanya kolom formulir; status/bukti/penilaian tidak tersentuh
        await st.update(existing.id, (c) => ({ ...c, ...patch, contentKey: key }),
          { type: 'kasus', msg: `Data kasus diubah${changed.length ? `: ${changed.join(', ')}` : ' (tanpa perubahan nilai)'}` })
        st.notify('Perubahan disimpan.')
        go(`/kasus/${existing.id}`)
      } else {
        const c = await st.createCase({ ...clean, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, staged)
        st.notify(`Kasus ${c.id} dibuat.`)
        go(`/kasus/${c.id}${kind === 'video' ? '?tab=bukti' : ''}`)
      }
    } finally { setBusy(false) }
  }

  const urlStatus = (i: ReturnType<typeof analyzeUrl>, err?: string) =>
    err ? null : i.state === 'ok' ? <span className="ok">✓ {i.message}</span> : i.state === 'unrecognized' ? <span className="warn">⚠ {i.message}</span> : null

  return (
    <>
      <div className="pagehead"><h1>{existing ? `Ubah Kasus ${existing.id}` : 'Kasus Baru'}</h1>
        <p>Catat konten yang diamati. Aplikasi ini <b>tidak</b> membuka, mengunduh, atau memverifikasi URL — URL hanya disimpan sebagai referensi.</p></div>

      <Panel title="1. Identitas kasus & platform">
        <div className="form">
          <Field label="ID kasus (otomatis)"><input value={f.id} readOnly className="mono" /></Field>
          <Field label="Judul kasus" req error={show('title')} wide><input value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="Ringkas dan netral, mis. 'Akun diduga menyamar sebagai …'" /></Field>
          <Field label="Platform" req>
            <select value={f.platform} onChange={(e) => setPlatform(e.target.value as PlatformKey)}>{PLATFORM_KEYS.map((k) => <option key={k} value={k}>{PLATFORM[k].label}</option>)}</select>
          </Field>
          <Field label="Jenis konten" req hint={`Hanya jenis yang relevan untuk ${PLATFORM[f.platform].label}.`}>
            <select value={f.contentType} onChange={(e) => set({ contentType: e.target.value as ContentType })}>{types.map((t) => <option key={t} value={t}>{CTYPE[t].label}</option>)}</select>
          </Field>
        </div>
        {f.platform === 'youtube' && kind === 'channel' && (
          <Notice tone="yellow" title="Penilaian tingkat kanal">Bagian ini khusus dugaan pelanggaran pada tingkat kanal (mis. penyamaran kanal). Temuan pada satu video atau komentar tidak otomatis menjadi dasar menyimpulkan seluruh kanal melanggar; laporkan konten tunggal sebagai kasus konten.</Notice>
        )}
        {f.platform === 'youtube' && kind !== 'channel' && (
          <Notice>Kasus ini menilai <b>satu konten</b>, bukan keseluruhan kanal. Untuk dugaan pelanggaran tingkat kanal, buat kasus terpisah dengan jenis "Kanal".</Notice>
        )}
      </Panel>

      <Panel title="2. Sumber & konten yang diamati">
        <div className="form">
          <Field label={isCmt ? (kind === 'livechat' ? 'URL pesan (jika tersedia)' : 'URL komentar/balasan (jika tersedia)') : 'URL konten'} req={!isCmt} wide error={show('url')}
            hint={urlStatus(uInfo, show('url')) ?? 'URL hanya disimpan sebagai teks referensi (tidak diakses, tidak diunduh).'}>
            <input value={f.url} onChange={(e) => set({ url: e.target.value })} placeholder="https://…" spellCheck={false} />
          </Field>
          {yHint && <div className="wide"><Notice tone="yellow">{yHint}</Notice></div>}
          {isCmt && (
            <Field label="URL konten induk (video/postingan)" req wide error={show('parentUrl')} hint={urlStatus(pInfo, show('parentUrl')) ?? 'Diperlukan agar komentar berbeda pada konten yang sama tidak dianggap duplikat.'}>
              <input value={f.parentUrl} onChange={(e) => set({ parentUrl: e.target.value })} placeholder="https://…" spellCheck={false} />
            </Field>
          )}
          <Field label={isCmt ? 'Nama akun yang terlihat' : 'Nama akun atau kanal'}><input value={f.accountName} onChange={(e) => set({ accountName: e.target.value })} /></Field>
          <Field label="Username / handle (jika tersedia)"><input value={f.handle} onChange={(e) => set({ handle: e.target.value })} placeholder="@…" /></Field>
          <Field label="Waktu publikasi (jika diketahui)" error={show('publishedAt')}><input type="datetime-local" value={f.publishedAt} onChange={(e) => set({ publishedAt: e.target.value })} /></Field>
          <Field label="Waktu observasi (waktu nyata analis melihat konten)" req error={show('observedAt')}><input type="datetime-local" value={f.observedAt} onChange={(e) => set({ observedAt: e.target.value })} /></Field>
          <Field label="Zona waktu" req hint="Berlaku untuk waktu publikasi dan observasi. Bukan posisi waktu dalam video.">
            <input list="tzs" value={f.timezone} onChange={(e) => set({ timezone: e.target.value })} /><datalist id="tzs">{TIMEZONES.map((z) => <option key={z} value={z} />)}</datalist>
          </Field>
          {kind === 'video' && (
            <>
              <Field label="Durasi video (HH:MM:SS, jika diketahui)" error={show('duration')} hint="Dipakai memvalidasi segmen bukti agar tidak melebihi durasi."><input value={f.duration} onChange={(e) => set({ duration: e.target.value })} placeholder="00:14:32" /></Field>
              <Field label="Sumber transkrip" hint="Transkrip atau subtitle perlu diperiksa terhadap konten asli sebelum dijadikan dasar penilaian.">
                <select value={f.transcriptSource} onChange={(e) => set({ transcriptSource: e.target.value as TranscriptSource })}>{Object.entries(TRANSCRIPT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              </Field>
            </>
          )}
          {kind === 'livechat' && (
            <>
              <Field label="Waktu pesan yang terlihat" hint="Salin apa adanya (mis. '20:14' atau '2 jam lalu'). Jangan mengarang timestamp video."><input value={f.chatTime} onChange={(e) => set({ chatTime: e.target.value })} /></Field>
              <Field label="Konteks siaran" wide><textarea rows={2} value={f.broadcastContext} onChange={(e) => set({ broadcastContext: e.target.value })} placeholder="Topik siaran, momen saat pesan muncul, dll." /></Field>
            </>
          )}
          {kind === 'comment' && <Field label="Konteks balasan" wide><textarea rows={2} value={f.replyContext} onChange={(e) => set({ replyContext: e.target.value })} placeholder="Membalas siapa/apa? Apakah bagian dari utas panjang?" /></Field>}
          {kind === 'community' && <Field label="Deskripsi gambar (jika ada)" wide><textarea rows={2} value={f.imageDescription} onChange={(e) => set({ imageDescription: e.target.value })} /></Field>}
          <Field label={`${TEXT_LABEL[kind]} — disalin apa adanya`} wide req={isCmt} error={show('text')} hint="Ditampilkan sebagai teks biasa; HTML/JavaScript tidak dijalankan.">
            <textarea rows={4} value={f.text} onChange={(e) => set({ text: e.target.value })} />
          </Field>
          <Field label="Konteks konten" wide hint="Apa yang mendahului/mengelilingi konten ini? Isi hanya yang teramati."><textarea rows={3} value={f.context} onChange={(e) => set({ context: e.target.value })} /></Field>
        </div>
        {kind === 'video' && <Notice>Segmen waktu bukti (mulai–selesai, transkrip, deskripsi visual) dicatat pada tab <b>Bukti</b> setelah kasus disimpan.</Notice>}
        {dup && (
          <Notice tone="yellow" title="Kemungkinan duplikat">Kasus <Link to={`/kasus/${dup.id}`}>{dup.id}</Link> ({dup.title}) memiliki platform dan ID konten yang sama.
            <label className="chk"><input type="checkbox" checked={dupOk} onChange={(e) => setDupOk(e.target.checked)} /> Tetap simpan sebagai kasus terpisah</label>
            {tried && errs.dup && <span className="err"> {errs.dup}</span>}
          </Notice>
        )}
      </Panel>

      <Panel title="3. Dugaan pelanggaran & penanganan">
        <div className="form">
          <Field label="Kategori dugaan pelanggaran (internal)" req hint="Hanya untuk navigasi. Kesimpulan tetap harus dikaitkan dengan kebijakan platform pada tab Penilaian Kebijakan.">
            <select value={f.category} onChange={(e) => set({ category: e.target.value as Case['category'] })}>{CATEGORY_KEYS.map((k) => <option key={k} value={k}>{CATEGORY[k]}</option>)}</select>
          </Field>
          <Field label="Prioritas penanganan" hint="Urgensi penanganan — terpisah dari kekuatan bukti.">
            <select value={f.priority} onChange={(e) => set({ priority: e.target.value as Priority })}>{(Object.keys(PRIORITY_LABEL) as Priority[]).map((k) => <option key={k} value={k}>{PRIORITY_LABEL[k]}</option>)}</select>
          </Field>
          <Field label="Nama analis (demo)" req error={show('analyst')}><input list="analysts" value={f.analyst} onChange={(e) => set({ analyst: e.target.value })} /><datalist id="analysts">{ANALYSTS.map((a) => <option key={a} value={a} />)}</datalist></Field>
          <Field label="Alasan awal analis" wide req error={show('initialReason')} hint="Alasan awal adalah dugaan, bukan kesimpulan.">
            <textarea rows={3} value={f.initialReason} onChange={(e) => set({ initialReason: e.target.value })} />
          </Field>
        </div>
      </Panel>

      <Panel title="4. Lampiran bukti">
        {existing ? <Notice>Lampiran dikelola pada tab <b>Bukti</b> di halaman detail kasus.</Notice> : (
          <>
            <Uploader onAdd={(items) => setStaged((s) => [...s, ...items])} />
            {staged.length > 0 && (
              <table className="tbl mini">
                <thead><tr><th>Berkas</th><th>Ukuran</th><th>SHA-256 (dihitung dari byte berkas)</th><th /></tr></thead>
                <tbody>{staged.map((s, i) => (
                  <tr key={i}><td>{s.name}<div className="muted sm">{s.source}{s.note ? ` · ${s.note}` : ''}</div></td><td className="nowrap">{fmtSize(s.size)}</td><td className="mono hash">{s.sha256}</td>
                    <td><button className="btn ghost icon" aria-label={`Hapus ${s.name}`} onClick={() => setStaged(staged.filter((_, j) => j !== i))}><Trash2 size={14} /></button></td></tr>
                ))}</tbody>
              </table>
            )}
            <p className="muted sm">Hash membantu mendeteksi perubahan berkas sejak pencatatan; hash tidak membuktikan kebenaran isi atau identitas pembuat konten. Gunakan data sintetis — jangan unggah identitas atau bukti operasional sensitif ke prototipe ini.</p>
          </>
        )}
      </Panel>

      {tried && Object.keys(errs).length > 0 && <Notice tone="red" title="Formulir belum lengkap">{Object.keys(errs).length} isian perlu diperbaiki (ditandai merah).</Notice>}
      <div className="formfoot">
        <Link to={existing ? `/kasus/${existing.id}` : '/kasus'} className="btn">Batal</Link>
        <button className="btn primary" onClick={submit} disabled={busy}><Save size={15} />{existing ? 'Simpan Perubahan' : dup ? 'Simpan Tetap (duplikat)' : 'Simpan Kasus'}</button>
      </div>
    </>
  )
}
