import { useEffect, useState } from 'react'
import { BadgeCheck, EyeOff, FileText, Pencil, Plus, ScanEye, ShieldAlert, Trash2 } from 'lucide-react'
import { CATEGORY, CATEGORY_KEYS, TRANSCRIPT_LABEL, kindOf } from '../constants'
import { sha256Hex } from '../lib/hash'
import { fmtDateTime, fmtSize, segmentErrors } from '../lib/time'
import { Link } from '../router'
import { useStore } from '../store'
import type { Case, Evidence, Segment } from '../types'
import { Badge, Confirm, CopyBtn, Empty, Field, Modal, Notice, Panel, useObjectUrl } from '../ui'
import { KindData } from './KindData'
import { Uploader } from './Uploader'
import { VideoPlaceholder } from './VideoPlaceholder'

function useBlob(key: string) {
  const { getFile } = useStore()
  const [b, setB] = useState<Blob>()
  useEffect(() => {
    let live = true
    void getFile(key).then((x) => live && setB(x))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return b
}

function Thumb({ e, big }: { e: Evidence; big?: boolean }) {
  const blob = useBlob(e.fileKey)
  const url = useObjectUrl(blob)
  if (e.mime === 'application/pdf') return <div className={`thumb pdf${big ? ' big' : ''}`}><FileText size={big ? 48 : 28} /><span>PDF</span></div>
  return <div className={`thumb${big ? ' big' : ''}`}>{url ? <img src={url} alt={`Pratinjau ${e.name}`} /> : <span>…</span>}</div>
}

function EvidenceCard({ c, e }: { c: Case; e: Evidence }) {
  const { update, removeEvidence, addEvidence, getFile, notify } = useStore()
  const [verify, setVerify] = useState<'' | 'ok' | 'bad' | 'missing'>('')
  const [prev, setPrev] = useState(false)
  const [del, setDel] = useState(false)
  const [red, setRed] = useState(false)
  const [editNote, setEditNote] = useState<string | null>(null)
  const blob = useBlob(e.fileKey)
  const pdfUrl = useObjectUrl(e.mime === 'application/pdf' ? blob : undefined)
  const hasRedacted = c.evidence.some((x) => x.originalId === e.id)

  async function reverify() {
    const b = await getFile(e.fileKey)
    if (!b) return setVerify('missing')
    setVerify((await sha256Hex(b)) === e.sha256 ? 'ok' : 'bad')
  }

  return (
    <article className="evcard">
      <button className="thumbbtn" onClick={() => setPrev(true)} aria-label={`Pratinjau ${e.name}`}><Thumb e={e} /></button>
      <div className="evbody">
        <div className="evtitle">
          <b className="mono">{e.id}</b>
          {e.variant === 'tersamarkan'
            ? <Badge tone="blue" Icon={EyeOff}>Salinan tersamarkan dari {e.originalId}</Badge>
            : <Badge tone="grey" Icon={ScanEye}>Berkas asli{hasRedacted ? ' (dipertahankan)' : ''}</Badge>}
        </div>
        <div className="evname">{e.name}</div>
        <div className="muted sm">{e.mime} · {fmtSize(e.size)} · ditambahkan {fmtDateTime(e.addedAt)}</div>
        <div className="muted sm">Sumber: {e.source}</div>
        <div className="hashrow"><span className="hl">SHA-256</span><code className="mono hash">{e.sha256}</code><CopyBtn text={e.sha256} label="" /></div>
        {editNote === null ? (
          <div className="sm">Catatan analis: {e.note || <span className="muted">—</span>} <button className="linkbtn" onClick={() => setEditNote(e.note)}><Pencil size={11} /> ubah</button></div>
        ) : (
          <div className="noteedit">
            <input value={editNote} onChange={(x) => setEditNote(x.target.value)} aria-label="Catatan analis" />
            <button className="btn sm primary" onClick={() => { void update(c.id, (x) => ({ ...x, evidence: x.evidence.map((v) => (v.id === e.id ? { ...v, note: editNote } : v)) }), { type: 'bukti', msg: `Catatan bukti ${e.id} diubah` }, true); setEditNote(null) }}>Simpan</button>
            <button className="btn sm" onClick={() => setEditNote(null)}>Batal</button>
          </div>
        )}
        <div className="evact">
          <button className="btn sm" onClick={reverify}><BadgeCheck size={13} />Verifikasi ulang hash</button>
          {verify === 'ok' && <Badge tone="green" Icon={BadgeCheck}>Cocok — berkas tidak berubah sejak dicatat</Badge>}
          {verify === 'bad' && <Badge tone="red" Icon={ShieldAlert}>TIDAK cocok — berkas berbeda dari saat dicatat</Badge>}
          {verify === 'missing' && <Badge tone="red" Icon={ShieldAlert}>Berkas tidak ditemukan di penyimpanan</Badge>}
          {e.variant === 'asli' && <button className="btn sm" onClick={() => setRed(true)}><EyeOff size={13} />Tambah salinan tersamarkan</button>}
          <button className="btn sm danger-o" onClick={() => setDel(true)}><Trash2 size={13} />Hapus</button>
        </div>
      </div>

      {prev && (
        <Modal title={`${e.id} — ${e.name}`} onClose={() => setPrev(false)} wide>
          {e.mime === 'application/pdf'
            ? <Notice>Pratinjau PDF tidak disematkan. {pdfUrl && <a href={pdfUrl} target="_blank" rel="noopener noreferrer">Buka PDF di tab baru</a>}</Notice>
            : <Thumb e={e} big />}
          <p className="mono hash sm">SHA-256: {e.sha256}</p>
        </Modal>
      )}
      {del && (
        <Confirm title="Hapus bukti?" danger confirmLabel="Hapus bukti" onClose={() => setDel(false)} onConfirm={() => { void removeEvidence(c.id, e.id); notify(`${e.id} dihapus.`) }}>
          <p>Berkas <b>{e.id} ({e.name})</b> akan dihapus dari penyimpanan browser dan dilepas dari segmen/penilaian. Penghapusan tercatat di riwayat lokal.</p>
        </Confirm>
      )}
      {red && (
        <Modal title={`Salinan tersamarkan untuk ${e.id}`} onClose={() => setRed(false)}>
          <Notice>Unggah versi yang sudah disamarkan/diringkas (mis. data pribadi ditutup). Berkas asli <b>tetap dipertahankan</b>; salinan disimpan terpisah dengan hash SHA-256 sendiri dan menjadi pilihan bawaan untuk lampiran laporan.</Notice>
          <Uploader label="Pilih salinan tersamarkan" onAdd={async (items) => { await addEvidence(c.id, items, 'tersamarkan', e.id); setRed(false) }} />
        </Modal>
      )}
    </article>
  )
}

const blankSeg = (): Segment => ({ id: '', start: '', end: '', transcript: '', visual: '', before: '', after: '', evidenceIds: [], category: '', policyIds: [] })

function SegmentEditor({ c, seg, onClose }: { c: Case; seg: Segment; onClose: () => void }) {
  const { update, policies } = useStore()
  const [s, setS] = useState(seg)
  const [tried, setTried] = useState(false)
  const errs = segmentErrors(s, c.duration)
  const pols = policies.filter((p) => p.platform === c.platform)
  const toggle = (k: 'evidenceIds' | 'policyIds', v: string) => setS({ ...s, [k]: s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v] })

  function save() {
    setTried(true)
    if (errs.length) return
    const isNew = !s.id
    const next = { ...s, id: s.id || `seg-${c.seq}-${Date.now().toString(36)}` }
    void update(c.id, (x) => ({ ...x, segments: isNew ? [...x.segments, next] : x.segments.map((v) => (v.id === next.id ? next : v)) }),
      { type: 'bukti', msg: `Segmen ${isNew ? 'ditambahkan' : 'diubah'}: ${next.start}–${next.end}` }, true)
    onClose()
  }

  return (
    <Modal title={seg.id ? 'Ubah segmen bukti' : 'Tambah segmen bukti'} onClose={onClose} wide footer={<><button className="btn" onClick={onClose}>Batal</button><button className="btn primary" onClick={save}>Simpan Segmen</button></>}>
      <Notice>Waktu mulai/selesai adalah <b>posisi dalam video</b> (HH:MM:SS), bukan waktu observasi nyata ({c.observedAt.replace('T', ' ')}, {c.timezone}).{c.duration ? ` Durasi video: ${c.duration}.` : ' Durasi video belum diketahui, sehingga batas durasi tidak divalidasi.'}</Notice>
      <div className="form">
        <Field label="Waktu mulai (HH:MM:SS)" req><input value={s.start} onChange={(e) => setS({ ...s, start: e.target.value })} placeholder="00:02:10" className="mono" /></Field>
        <Field label="Waktu selesai (HH:MM:SS)" req><input value={s.end} onChange={(e) => setS({ ...s, end: e.target.value })} placeholder="00:02:48" className="mono" /></Field>
        {tried && errs.length > 0 && <div className="wide">{errs.map((x) => <div key={x} className="err" role="alert">{x}</div>)}</div>}
        <Field label="Kutipan transkrip (dimasukkan manual)" wide hint={`Sumber transkrip kasus: ${TRANSCRIPT_LABEL[c.transcriptSource || '']}. Periksa terhadap konten asli.`}><textarea rows={2} value={s.transcript} onChange={(e) => setS({ ...s, transcript: e.target.value })} /></Field>
        <Field label="Deskripsi visual" wide><textarea rows={2} value={s.visual} onChange={(e) => setS({ ...s, visual: e.target.value })} /></Field>
        <Field label="Konteks sebelum segmen"><textarea rows={2} value={s.before} onChange={(e) => setS({ ...s, before: e.target.value })} /></Field>
        <Field label="Konteks sesudah segmen"><textarea rows={2} value={s.after} onChange={(e) => setS({ ...s, after: e.target.value })} /></Field>
        <Field label="Dugaan pelanggaran yang berkaitan (kategori internal)">
          <select value={s.category} onChange={(e) => setS({ ...s, category: e.target.value as Segment['category'] })}><option value="">— belum ditentukan —</option>{CATEGORY_KEYS.map((k) => <option key={k} value={k}>{CATEGORY[k]}</option>)}</select>
        </Field>
        <div className="field wide"><span className="fl">Lampiran screenshot terkait</span>
          {c.evidence.length ? <div className="checks">{c.evidence.map((e) => <label key={e.id} className="chk"><input type="checkbox" checked={s.evidenceIds.includes(e.id)} onChange={() => toggle('evidenceIds', e.id)} />{e.id} · {e.name}</label>)}</div> : <span className="muted sm">Belum ada lampiran — unggah dulu pada bagian bawah tab ini.</span>}
        </div>
        <div className="field wide"><span className="fl">Kebijakan yang relevan (untuk tabel laporan)</span>
          <div className="checks scroll">{pols.map((p) => <label key={p.id} className="chk"><input type="checkbox" checked={s.policyIds.includes(p.id)} onChange={() => toggle('policyIds', p.id)} />{p.name}{p.verify === 'belum' && <em className="muted"> (belum diverifikasi)</em>}</label>)}</div>
        </div>
      </div>
    </Modal>
  )
}

export function EvidenceTab({ c }: { c: Case }) {
  const { addEvidence, update, notify } = useStore()
  const kind = kindOf(c.contentType)
  const [seg, setSeg] = useState<Segment | null>(null)
  const [delSeg, setDelSeg] = useState<Segment | null>(null)
  const sorted = [...c.segments]

  return (
    <div className="stack">
      <Notice tone="yellow" title="Hash bukan bukti keaslian">SHA-256 dihitung dari byte berkas yang Anda unggah. Hash membantu mendeteksi perubahan berkas sejak pencatatan, tetapi tidak membuktikan kebenaran isi atau identitas pembuat konten.</Notice>
      <KindData c={c} />

      {kind === 'video' && (
        <Panel title="Segmen bukti video" actions={<button className="btn sm primary" onClick={() => setSeg(blankSeg())}><Plus size={14} />Tambah segmen</button>}>
          <div className="segtop">
            <VideoPlaceholder c={c} />
            <div>
              <p className="sm"><b>Sumber transkrip:</b> {TRANSCRIPT_LABEL[c.transcriptSource || '']} · <b>Durasi:</b> {c.duration || 'tidak diketahui'} <Link to={`/kasus/${c.id}/ubah`} className="sm">(ubah di Data Kasus)</Link></p>
              <Notice tone="yellow" title="Periksa transkrip">Transkrip atau subtitle perlu diperiksa terhadap konten asli sebelum dijadikan dasar penilaian. Aplikasi tidak mengunduh atau memutar video.</Notice>
            </div>
          </div>
          {sorted.length === 0 ? <Empty>Belum ada segmen. Tambahkan segmen waktu yang relevan (bisa lebih dari satu).</Empty> : (
            <table className="tbl">
              <thead><tr><th>Posisi waktu (video)</th><th>Transkrip &amp; visual</th><th>Konteks</th><th>Bukti</th><th>Dugaan</th><th /></tr></thead>
              <tbody>{sorted.map((s) => (
                <tr key={s.id}>
                  <td className="mono nowrap"><b>{s.start}–{s.end}</b></td>
                  <td>{s.transcript && <div>“{s.transcript}”</div>}{s.visual && <div className="muted sm">Visual: {s.visual}</div>}</td>
                  <td className="sm">{s.before && <div>Sebelum: {s.before}</div>}{s.after && <div>Sesudah: {s.after}</div>}</td>
                  <td className="sm mono">{s.evidenceIds.join(', ') || '—'}</td>
                  <td className="sm">{s.category ? CATEGORY[s.category] : '—'}</td>
                  <td className="nowrap"><button className="btn ghost icon" aria-label="Ubah segmen" onClick={() => setSeg(s)}><Pencil size={14} /></button><button className="btn ghost icon" aria-label="Hapus segmen" onClick={() => setDelSeg(s)}><Trash2 size={14} /></button></td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </Panel>
      )}

      <Panel title={`Lampiran bukti (${c.evidence.length})`}>
        {c.evidence.length === 0 ? <Empty>Belum ada lampiran.</Empty> : <div className="evlist">{c.evidence.map((e) => <EvidenceCard key={e.id} c={c} e={e} />)}</div>}
        <h4 className="subh">Tambah bukti</h4>
        <Uploader onAdd={async (items) => { await addEvidence(c.id, items); notify(`${items.length} bukti ditambahkan.`) }} />
      </Panel>

      {seg && <SegmentEditor c={c} seg={seg} onClose={() => setSeg(null)} />}
      {delSeg && (
        <Confirm title="Hapus segmen?" danger confirmLabel="Hapus segmen" onClose={() => setDelSeg(null)}
          onConfirm={() => void update(c.id, (x) => ({ ...x, segments: x.segments.filter((v) => v.id !== delSeg.id), assessment: { ...x.assessment, segmentIds: x.assessment.segmentIds.filter((v) => v !== delSeg.id) } }), { type: 'bukti', msg: `Segmen dihapus: ${delSeg.start}–${delSeg.end}` }, true)}>
          <p>Segmen {delSeg.start}–{delSeg.end} akan dihapus.</p>
        </Confirm>
      )}
    </div>
  )
}
