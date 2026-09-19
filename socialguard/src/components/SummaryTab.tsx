import { CATEGORY, CTYPE, DECISION_LABEL, EXCEPTION_LABEL, OUTCOME_LABEL, PLATFORM, TRANSCRIPT_LABEL, kindOf } from '../constants'
import { fmtDateTime, fmtObserved, fmtSize } from '../lib/time'
import { go, Link } from '../router'
import { useStore } from '../store'
import type { Case } from '../types'
import { Empty, Notice, Panel, PlatformChip, PriorityBadge, Sep, SimBadge, StatusBadge, UrlText, VerdictBadge, VerifyBadge } from '../ui'
import { KindData } from './KindData'
import { VideoPlaceholder } from './VideoPlaceholder'

export function SummaryTab({ c }: { c: Case }) {
  const { policies, cases } = useStore()
  const kind = kindOf(c.contentType)
  const a = c.assessment
  const pols = a.policyIds.map((id) => policies.find((p) => p.id === id)).filter(Boolean)
  const sameChannel = c.platform === 'youtube' && c.handle ? cases.filter((x) => x.id !== c.id && x.platform === 'youtube' && x.handle === c.handle) : []

  return (
    <div className="grid3 areas">
      <Panel title="1 · Identitas kasus & status">
        <dl className="dl">
          <dt>ID kasus</dt><dd className="mono">{c.id}{c.sample && <em className="sample"> (data contoh)</em>}</dd>
          <dt>Status</dt><dd><StatusBadge s={c.status} /></dd>
          <dt>Prioritas</dt><dd><PriorityBadge p={c.priority} /></dd>
          <dt>Platform</dt><dd><PlatformChip p={c.platform} /></dd>
          <dt>Jenis konten</dt><dd>{CTYPE[c.contentType].label}</dd>
          <dt>Akun / kanal</dt><dd>{c.accountName || '—'} {c.handle && <span className="mono">{c.handle}</span>}</dd>
          <dt>URL</dt><dd><UrlText url={c.url} sample={c.sample} /></dd>
          {c.parentUrl && kind !== 'comment' && kind !== 'livechat' && <><dt>URL induk</dt><dd><UrlText url={c.parentUrl} sample={c.sample} /></dd></>}
          <dt>Waktu publikasi</dt><dd>{c.publishedAt ? `${c.publishedAt.replace('T', ' ')} (${c.timezone})` : <span className="muted">tidak diketahui</span>}</dd>
          <dt>Waktu observasi</dt><dd>{fmtObserved(c.observedAt, c.timezone)}</dd>
          <dt>Kategori internal</dt><dd>{CATEGORY[c.category]}</dd>
          <dt>Analis</dt><dd>{c.analyst}</dd>
          <dt>Dibuat</dt><dd>{fmtDateTime(c.createdAt)}</dd>
          <dt>Diperbarui</dt><dd>{fmtDateTime(c.updatedAt)}</dd>
        </dl>
        <div className="alert-links"><Link to={`/kasus/${c.id}/ubah`} className="btn sm">Ubah data kasus</Link></div>
        {c.sim && <div className="simmini"><SimBadge /> Respons simulasi: <b>{OUTCOME_LABEL[c.sim.outcome]}</b><br /><small className="muted">Diperbarui {fmtDateTime(c.sim.at)} · bukan respons platform nyata</small></div>}
      </Panel>

      <Panel title="2 · Konten & bukti">
        <Sep kind="fact" title="Teks / deskripsi yang tercatat">
          <div className="quote">{c.text || <span className="muted">—</span>}</div>
        </Sep>
        {c.context && <p className="sm"><b>Konteks:</b> {c.context}</p>}
        {c.initialReason && <p className="sm"><b>Alasan awal analis:</b> {c.initialReason}</p>}
        {kind === 'video' && (<><VideoPlaceholder c={c} />
          <p className="sm">Durasi {c.duration || 'tidak diketahui'} · Transkrip: {TRANSCRIPT_LABEL[c.transcriptSource || '']}.</p>
          {c.segments.length > 0 && <ul className="seglist">{c.segments.map((s) => <li key={s.id}><b className="mono">{s.start}–{s.end}</b> {s.visual || s.transcript.slice(0, 80)}</li>)}</ul>}
          {c.transcriptSource && <Notice tone="yellow">Transkrip/subtitle perlu diperiksa terhadap konten asli sebelum dijadikan dasar penilaian.</Notice>}
        </>)}
        {(kind === 'comment' || kind === 'livechat' || kind === 'community') && <KindData c={c} />}
        {kind === 'channel' && <Notice tone="yellow" title="Tingkat kanal">Penilaian ini hanya untuk kanal sebagai entitas. Temuan pada satu konten tidak otomatis menjadi dasar menyimpulkan seluruh kanal.</Notice>}
        {c.platform === 'youtube' && kind !== 'channel' && <Notice>Kasus ini menilai konten tunggal, bukan seluruh kanal.{sameChannel.length > 0 && <> Kasus lain pada kanal yang sama: {sameChannel.map((x) => <Link key={x.id} to={`/kasus/${x.id}`}>{x.id} </Link>)}</>}</Notice>}
        <h4 className="subh">Bukti ({c.evidence.length})</h4>
        {c.evidence.length === 0 ? <Empty>Belum ada bukti.</Empty> : (
          <ul className="evmini">{c.evidence.map((e) => (
            <li key={e.id}><button className="linkbtn mono" onClick={() => go(`/kasus/${c.id}?tab=bukti`)}>{e.id}</button> {e.name} <span className="muted sm">· {fmtSize(e.size)} · {e.variant === 'tersamarkan' ? 'tersamarkan' : 'asli'} · SHA-256 {e.sha256.slice(0, 12)}…</span></li>
          ))}</ul>
        )}
      </Panel>

      <Panel title="3 · Penilaian kebijakan & catatan reviewer">
        <p><VerdictBadge v={a.verdict} /></p>
        <Sep kind="fact" title="Fakta yang diamati">{a.facts || <span className="muted">Belum diisi.</span>}</Sep>
        <Sep kind="interp" title="Interpretasi analis">{a.interpretation || <span className="muted">Belum diisi.</span>}</Sep>
        <Sep kind="unknown" title="Informasi yang belum diketahui">{a.unknowns || <span className="muted">Belum dicatat.</span>}</Sep>
        <Sep kind="decision" title="Keputusan reviewer">
          {c.review ? <><b>{DECISION_LABEL[c.review.decision]}</b><p>{c.review.reason}</p><small className="muted">{c.review.reviewer} · {fmtDateTime(c.review.at)}</small></> : <span className="muted">Belum ada keputusan reviewer.</span>}
        </Sep>
        {a.exceptions.length > 0 && <p className="sm"><b>Konteks ditinjau:</b> {a.exceptions.map((x) => EXCEPTION_LABEL[x]).join(', ')}{a.exceptionExplanation && <> — {a.exceptionExplanation}</>}</p>}
        <h4 className="subh">Kebijakan dirujuk</h4>
        {pols.length === 0 ? <span className="muted sm">Belum ada.</span> : <ul className="evmini">{pols.map((p) => p && <li key={p.id}>{p.name} <VerifyBadge v={p.verify} /></li>)}</ul>}
        <p className="muted sm">Platform: {PLATFORM[c.platform].label}. Keputusan akhir selalu ada pada platform; aplikasi tidak menjamin takedown.</p>
      </Panel>
    </div>
  )
}
