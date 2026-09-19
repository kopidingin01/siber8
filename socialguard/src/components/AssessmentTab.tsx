import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import { CATEGORY, DECISION_LABEL, EXCEPTION_LABEL, VERDICT_LABEL, YT_TRACK_LABEL, kindOf } from '../constants'
import { readiness } from '../lib/workflow'
import { useStore } from '../store'
import type { Assessment, Case, ExceptionKey, Verdict, YtTrack } from '../types'
import { Field, Notice, Panel, Sep, VerdictBadge, VerifyBadge } from '../ui'
import { WorkflowBar } from './WorkflowBar'

const VERDICT_HELP: Record<Verdict, string> = {
  didukung: 'Ada bukti yang terdokumentasi dan dikaitkan dengan aturan platform.',
  tinjau: 'Ada indikasi, tetapi konteks/pengecualian perlu ditinjau lebih lanjut.',
  belum_cukup: 'Bukti yang tercatat belum cukup untuk menilai.',
  tidak_ada: 'Kritik, satire, atau opini negatif bukan otomatis pelanggaran.',
}
const CTX = { ya: 'Ya, cukup', sebagian: 'Sebagian', belum: 'Belum cukup' } as const

export function AssessmentTab({ c }: { c: Case }) {
  const { policies, update, notify, role } = useStore()
  const [d, setD] = useState<Assessment>(c.assessment)
  const [dirty, setDirty] = useState(false)
  useEffect(() => { if (!dirty) setD(c.assessment) }, [c.assessment, dirty])

  const kind = kindOf(c.contentType)
  const set = (p: Partial<Assessment>) => { setD((x) => ({ ...x, ...p })); setDirty(true) }
  const toggle = <K extends 'policyIds' | 'evidenceIds' | 'segmentIds' | 'exceptions'>(k: K, v: Assessment[K][number]) =>
    set({ [k]: (d[k] as string[]).includes(v as string) ? (d[k] as string[]).filter((x) => x !== v) : [...(d[k] as string[]), v] } as Partial<Assessment>)

  const pols = policies
    .filter((p) => p.platform === c.platform && (c.platform !== 'youtube' || !d.ytTrack || p.ytTrack === d.ytTrack))
    .sort((a, b) => Number(b.category === c.category) - Number(a.category === c.category))
  const needsCap = d.ytTrack === 'hak_cipta' || d.policyIds.some((id) => policies.find((p) => p.id === id)?.requiresCapacity)
  const miss = readiness({ ...c, assessment: d }, policies)
  const canEdit = role !== 'reviewer'

  function save() {
    const changed = (Object.keys(d) as (keyof Assessment)[]).filter((k) => JSON.stringify(d[k]) !== JSON.stringify(c.assessment[k]))
    void update(c.id, (x) => ({ ...x, assessment: d }), { type: 'penilaian', msg: `Penilaian diubah: ${changed.join(', ') || 'tanpa perubahan nilai'}${d.verdict ? ` · hasil: ${VERDICT_LABEL[d.verdict]}` : ''}` }, true)
    setDirty(false)
    notify('Penilaian disimpan.')
  }

  return (
    <div className="split">
      <div className="stack">
        {role === 'reviewer' && <Notice>Peran Reviewer (demo) hanya membaca penilaian. Ganti ke Analis atau Administrator demo untuk mengedit.</Notice>}
        <fieldset disabled={!canEdit} className="fs">
          <Panel title="A. Hasil penilaian">
            <div className="radios" role="radiogroup" aria-label="Hasil penilaian">
              {(Object.keys(VERDICT_LABEL) as Verdict[]).map((v) => (
                <label key={v} className={`radio${d.verdict === v ? ' on' : ''}`}>
                  <input type="radio" name="verdict" checked={d.verdict === v} onChange={() => set({ verdict: v })} />
                  <span><b>{VERDICT_LABEL[v]}</b><small>{VERDICT_HELP[v]}</small></span>
                </label>
              ))}
            </div>
            <p className="muted sm">Prioritas penanganan (<b>{c.priority}</b>) terpisah dari kekuatan bukti. Aplikasi tidak menampilkan probabilitas takedown atau skor kepercayaan AI karena tidak ada dasar penghitungannya.</p>
          </Panel>

          <Panel title="B. Kebijakan platform yang dirujuk">
            <p className="muted sm">Kategori internal “{CATEGORY[c.category]}” hanya membantu navigasi. Kesimpulan harus dikaitkan dengan kebijakan platform yang sesuai.</p>
            {c.platform === 'youtube' && (
              <Field label="Jalur penilaian YouTube" hint="Community Guidelines, privasi, hak cipta, dan penyamaran adalah jalur berbeda.">
                <select value={d.ytTrack} onChange={(e) => set({ ytTrack: e.target.value as YtTrack | '' })}><option value="">— semua jalur —</option>{(Object.keys(YT_TRACK_LABEL) as YtTrack[]).map((t) => <option key={t} value={t}>{YT_TRACK_LABEL[t]}</option>)}</select>
              </Field>
            )}
            {['threads', 'instagram', 'facebook'].includes(c.platform) && <Notice tone="yellow">Cakupan aturan Threads, Instagram, dan Facebook harus diverifikasi terpisah — jangan menganggap aturan dan pengecualiannya sama.</Notice>}
            <div className="polist">
              {pols.map((p) => (
                <label key={p.id} className={`pol${d.policyIds.includes(p.id) ? ' on' : ''}`}>
                  <input type="checkbox" checked={d.policyIds.includes(p.id)} onChange={() => toggle('policyIds', p.id)} />
                  <span><b>{p.name}</b> <VerifyBadge v={p.verify} /></span>
                </label>
              ))}
            </div>
            <Field label="Jelaskan kaitan aturan dengan bagian konten" wide hint="Klausul spesifik harus diperiksa di sumber resmi; jangan mengarang nomor klausul.">
              <textarea rows={3} value={d.ruleExplanation} onChange={(e) => set({ ruleExplanation: e.target.value })} />
            </Field>
            {needsCap && (
              <div className="capbox">
                <Notice tone="yellow" title="Jalur hak kekayaan intelektual">Jalur ini memerlukan kapasitas pelapor (pemilik hak atau perwakilan berwenang). Pengaduan tidak dapat diasumsikan boleh diajukan oleh sembarang pengguna — periksa syarat pada sumber resmi.</Notice>
                <Field label="Kapasitas pelapor">
                  <select value={d.copyrightCapacity} onChange={(e) => set({ copyrightCapacity: e.target.value as Assessment['copyrightCapacity'] })}>
                    <option value="">— pilih —</option><option value="pemilik">Pemilik hak</option><option value="perwakilan">Perwakilan berwenang</option><option value="bukan">Bukan pemilik/perwakilan berwenang</option>
                  </select>
                </Field>
                {d.copyrightCapacity === 'bukan' && <Notice tone="red">Jika pelapor bukan pemilik hak atau perwakilan berwenang, jalur ini mungkin tidak dapat digunakan. Pertimbangkan meneruskan kepada pemilik hak, atau tutup tanpa pelaporan.</Notice>}
                <Field label="Keterangan kapasitas / dasar kewenangan"><input value={d.copyrightNote} onChange={(e) => set({ copyrightNote: e.target.value })} placeholder="mis. nama pemilik hak & bukti kewenangan (data sintetis)" /></Field>
              </div>
            )}
          </Panel>

          <Panel title="C. Checklist penilaian">
            <ol className="check">
              <li><b>Bukti apa yang mendukung penilaian?</b>
                {c.evidence.length ? <div className="checks">{c.evidence.map((e) => <label key={e.id} className="chk"><input type="checkbox" checked={d.evidenceIds.includes(e.id)} onChange={() => toggle('evidenceIds', e.id)} /><span className="mono">{e.id}</span> {e.name}</label>)}</div> : <span className="muted sm"> Belum ada lampiran (tab Bukti).</span>}
              </li>
              <li><b>Bagian konten atau segmen waktu mana yang relevan?</b>
                {kind === 'video'
                  ? (c.segments.length ? <div className="checks">{c.segments.map((s) => <label key={s.id} className="chk"><input type="checkbox" checked={d.segmentIds.includes(s.id)} onChange={() => toggle('segmentIds', s.id)} /><span className="mono">{s.start}–{s.end}</span> {s.visual || s.transcript.slice(0, 60)}</label>)}</div> : <span className="muted sm"> Belum ada segmen (tab Bukti).</span>)
                  : <span className="muted sm"> Jelaskan bagian yang relevan pada “Fakta yang diamati”.</span>}
              </li>
              <li><b>Aturan mana yang sesuai?</b> <span className="muted sm">{d.policyIds.length ? `${d.policyIds.length} kebijakan dipilih pada bagian B.` : 'Belum ada kebijakan dipilih pada bagian B.'}</span></li>
              <li><b>Apakah konteks sudah cukup?</b>
                <div className="inline">{(Object.keys(CTX) as (keyof typeof CTX)[]).map((k) => <label key={k} className="chk"><input type="radio" name="ctx" checked={d.contextSufficient === k} onChange={() => set({ contextSufficient: k })} />{CTX[k]}</label>)}</div>
              </li>
              <li><b>Adakah pengecualian atau konteks yang perlu ditinjau?</b>
                <div className="checks">{(Object.keys(EXCEPTION_LABEL) as ExceptionKey[]).map((k) => <label key={k} className="chk"><input type="checkbox" checked={d.exceptions.includes(k)} onChange={() => toggle('exceptions', k)} />{EXCEPTION_LABEL[k]}</label>)}</div>
                <p className="muted sm">Konteks tersebut tidak otomatis membebaskan konten dari penilaian. Reviewer perlu penjelasan relevansinya terhadap kebijakan.</p>
                {d.exceptions.length > 0 && <textarea rows={3} value={d.exceptionExplanation} onChange={(e) => set({ exceptionExplanation: e.target.value })} placeholder="Jelaskan mengapa konteks ini relevan (atau tidak) terhadap kebijakan yang dirujuk…" aria-label="Relevansi konteks terhadap kebijakan" />}
              </li>
              <li><b>Informasi apa yang masih kurang?</b>
                <textarea rows={3} value={d.unknowns} onChange={(e) => set({ unknowns: e.target.value })} placeholder="Daftar hal yang belum diketahui / belum dapat diverifikasi" aria-label="Informasi yang belum diketahui" />
              </li>
            </ol>
          </Panel>

          <Panel title="D. Pemisahan fakta dan interpretasi">
            <Field label="Fakta yang diamati" wide hint="Hanya yang terlihat/terbaca pada bukti. Tanpa kata seperti 'sepertinya' atau 'pasti'."><textarea rows={4} value={d.facts} onChange={(e) => set({ facts: e.target.value })} /></Field>
            <Field label="Interpretasi analis" wide hint="Dugaan/penilaian analis. Bukan fakta, bukan keputusan platform."><textarea rows={3} value={d.interpretation} onChange={(e) => set({ interpretation: e.target.value })} /></Field>
            {c.contentType === 'channel' && <Field label="Dasar penilaian tingkat kanal" wide hint="Jelaskan pola/bukti multi-konten. Satu video tidak otomatis menjadi dasar menilai seluruh kanal."><textarea rows={3} value={d.channelBasis} onChange={(e) => set({ channelBasis: e.target.value })} /></Field>}
          </Panel>
        </fieldset>
        <div className="formfoot"><span className={dirty ? 'warn' : 'muted sm'}>{dirty ? '● Ada perubahan yang belum disimpan' : 'Tersimpan'}</span>
          <button className="btn primary" disabled={!dirty || !canEdit} onClick={save}><Save size={15} />Simpan Penilaian</button></div>
      </div>

      <aside className="stack">
        <Panel title="Kesiapan review">
          {miss.length === 0 ? <Notice tone="green">Semua syarat terpenuhi{dirty ? ' (setelah simpan)' : ''}.</Notice> : <ul className="misslist">{miss.map((m) => <li key={m}>{m}</li>)}</ul>}
          <p className="muted sm">Hasil saat ini: <VerdictBadge v={d.verdict} /></p>
        </Panel>
        <Panel title="Catatan reviewer">
          <Sep kind="decision" title="Keputusan reviewer">
            {c.review ? <><b>{DECISION_LABEL[c.review.decision]}</b><p>{c.review.reason}</p><small className="muted">{c.review.reviewer} · {new Date(c.review.at).toLocaleString('id-ID')}</small></> : <span className="muted">Belum ada keputusan reviewer.</span>}
          </Sep>
          {c.status === 'review' && <div className="revact"><Notice tone="yellow">Menunggu review. Reviewer wajib mengisi alasan persetujuan atau penolakan.</Notice><WorkflowBar c={c} /></div>}
          <p className="muted sm">Mengubah bukti atau penilaian setelah persetujuan mengembalikan kasus ke tahap review.</p>
        </Panel>
      </aside>
    </div>
  )
}
