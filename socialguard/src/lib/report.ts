import {
  CATEGORY, CTYPE, DEMO_BANNER, EXCEPTION_LABEL, PLATFORM, PRIORITY_LABEL, STATUS_LABEL,
  TRANSCRIPT_LABEL, VERDICT_LABEL, YT_TRACK_LABEL, kindOf,
} from '../constants'
import type { Case, Policy } from '../types'
import { fmtSize, fmtObserved } from './time'

export const UNVERIFIED = '[BELUM DIVERIFIKASI]'

export interface ReportOpts {
  analyst: boolean
  url: boolean
  text: boolean
  transcript: boolean
  reviewer: boolean
  evidenceNotes: boolean
  evidenceIds: string[]
  embedFiles: boolean // hanya untuk JSON
}

/** Bawaan: sertakan salinan tersamarkan, dan berkas asli hanya bila belum punya salinan tersamarkan. */
export function defaultOpts(c: Case): ReportOpts {
  const redactedOf = new Set(c.evidence.filter((e) => e.originalId).map((e) => e.originalId!))
  return {
    analyst: true, url: true, text: true, transcript: true, reviewer: true, evidenceNotes: true, embedFiles: false,
    evidenceIds: c.evidence.filter((e) => e.variant === 'tersamarkan' || !redactedOf.has(e.id)).map((e) => e.id),
  }
}

const polFor = (ids: string[], policies: Policy[]) => ids.map((id) => policies.find((p) => p.id === id)).filter((p): p is Policy => !!p)
const polTag = (p: Policy) => (p.verify === 'terverifikasi' ? `[Terverifikasi — diperiksa ${p.checkedAt || '?'}]` : UNVERIFIED)
const orDash = (s: string, alt = '(belum diisi)') => (s.trim() ? s.trim() : alt)
const cell = (s: string) => s.replace(/\s*\n\s*/g, ' ').replace(/\|/g, '/').trim() || '—'

export function buildReportText(c: Case, policies: Policy[], o: ReportOpts): string {
  const a = c.assessment
  const kind = kindOf(c.contentType)
  const pols = polFor(a.policyIds, policies)
  const ev = c.evidence.filter((e) => o.evidenceIds.includes(e.id))
  const L: string[] = []
  const H = (n: number, t: string) => L.push('', `${n}. ${t}`, '-'.repeat(t.length + 3))

  L.push(DEMO_BANNER, '', 'DRAF LAPORAN — SOCIALGUARD (Social Media Reporting & Review)', '='.repeat(60))
  if (a.verdict !== 'didukung')
    L.push(`PERINGATAN: hasil penilaian analis saat ini "${a.verdict ? VERDICT_LABEL[a.verdict] : 'belum dinilai'}" — draf ini belum layak diajukan sebagai laporan.`)

  H(1, 'IDENTITAS KASUS')
  L.push(`ID kasus           : ${c.id}`, `Judul              : ${c.title}`)
  if (o.analyst) L.push(`Analis (demo)      : ${c.analyst}`)
  L.push(`Prioritas penanganan: ${PRIORITY_LABEL[c.priority]} (prioritas ≠ kekuatan bukti)`, `Waktu observasi    : ${fmtObserved(c.observedAt, c.timezone)}`, `Status internal    : ${STATUS_LABEL[c.status]}`)

  H(2, 'PLATFORM, JENIS KONTEN, DAN URL')
  L.push(`Platform           : ${PLATFORM[c.platform].label}`, `Jenis konten       : ${CTYPE[c.contentType].label}`)
  L.push(`Akun/kanal         : ${orDash(c.accountName, '—')}${c.handle ? ` (${c.handle})` : ''}`)
  if (c.publishedAt) L.push(`Waktu publikasi    : ${c.publishedAt.replace('T', ' ')} (${c.timezone})`)
  if (o.url) {
    L.push(`URL konten         : ${orDash(c.url, '—')}`)
    if (c.parentUrl) L.push(`URL konten induk   : ${c.parentUrl}`)
    L.push('  (URL hanya referensi; keberadaan konten tidak diverifikasi oleh aplikasi ini.)')
  }
  if (kind === 'channel') L.push('  Penilaian ini pada tingkat KANAL; temuan pada satu konten tidak otomatis berlaku untuk seluruh kanal.')

  H(3, 'RINGKASAN FAKTA YANG DIAMATI')
  L.push(orDash(a.facts))
  if (o.text && c.text.trim()) L.push('', `Teks/deskripsi konten (disalin apa adanya): "${c.text.trim()}"`)
  if (kind === 'comment' || kind === 'livechat') {
    if (c.replyContext.trim()) L.push(`Konteks balasan: ${c.replyContext.trim()}`)
    if (kind === 'livechat') L.push(`Waktu pesan yang terlihat: ${orDash(c.chatTime, 'tidak tersedia')}`, `Konteks siaran: ${orDash(c.broadcastContext, 'tidak tersedia')}`)
  }
  if (kind === 'community' && c.imageDescription.trim()) L.push(`Deskripsi gambar: ${c.imageDescription.trim()}`)

  H(4, 'DUGAAN PELANGGARAN')
  L.push(`Kategori internal (hanya navigasi): ${CATEGORY[c.category]}`, `Hasil penilaian analis: ${a.verdict ? VERDICT_LABEL[a.verdict] : '(belum dinilai)'}`)
  if (a.interpretation.trim()) L.push('', 'Interpretasi analis (bukan fakta; keputusan tetap pada platform):', a.interpretation.trim())
  if (c.platform === 'youtube' && a.ytTrack) L.push(`Jalur kebijakan YouTube: ${YT_TRACK_LABEL[a.ytTrack]}`)
  if (a.copyrightCapacity) L.push(`Kapasitas pelapor (jalur hak kekayaan intelektual): ${{ pemilik: 'Pemilik hak', perwakilan: 'Perwakilan berwenang', bukan: 'Bukan pemilik/perwakilan berwenang' }[a.copyrightCapacity]}${a.copyrightNote ? ` — ${a.copyrightNote}` : ''}`)
  if (kind === 'channel' && a.channelBasis.trim()) L.push('', `Dasar penilaian tingkat kanal: ${a.channelBasis.trim()}`)

  H(5, 'KEBIJAKAN DAN SUMBER RUJUKAN')
  if (!pols.length) L.push('(belum ada kebijakan yang dikaitkan)')
  pols.forEach((p) => {
    L.push(`- ${polTag(p)} ${p.name}`, `    Sumber: ${p.url}`, `    Klausul relevan: ${p.verify === 'terverifikasi' && p.clause ? p.clause : '(belum diperiksa)'}`)
  })
  if (a.ruleExplanation.trim()) L.push('', `Kaitan aturan dengan konten: ${a.ruleExplanation.trim()}`)

  H(6, 'BUKTI PENDUKUNG')
  if (!ev.length) L.push('(tidak ada lampiran yang dipilih)')
  ev.forEach((e) => {
    L.push(`- ${e.id} · ${e.name} · ${e.mime} · ${fmtSize(e.size)} · ${e.variant === 'tersamarkan' ? `salinan tersamarkan dari ${e.originalId ?? 'asli'}` : 'berkas asli'}`, `    SHA-256: ${e.sha256}`, `    Sumber: ${e.source}${o.evidenceNotes && e.note ? ` · Catatan: ${e.note}` : ''}`)
  })
  L.push('Catatan: hash SHA-256 membantu mendeteksi perubahan berkas sejak dicatat; hash tidak membuktikan kebenaran isi atau identitas pembuat konten.')

  if (kind === 'video') {
    L.push('', 'TABEL SEGMEN VIDEO (posisi waktu dalam video, bukan waktu observasi)', 'Waktu mulai–selesai | Temuan | Bukti terkait | Kebijakan yang relevan')
    if (!c.segments.length) L.push('(belum ada segmen)')
    c.segments.forEach((s) => {
      const finding = [o.transcript && s.transcript ? `Transkrip: "${s.transcript}"` : '', s.visual ? `Visual: ${s.visual}` : ''].filter(Boolean).join(' · ')
      const refs = s.evidenceIds.filter((id) => o.evidenceIds.includes(id)).join(', ')
      const pl = polFor(s.policyIds, policies).map((p) => `${polTag(p)} ${p.name}`).join('; ')
      L.push(`${s.start}–${s.end} | ${cell(finding)} | ${cell(refs)} | ${cell(pl)}`)
    })
    if (o.transcript && c.segments.some((s) => s.transcript))
      L.push(`Sumber transkrip: ${TRANSCRIPT_LABEL[c.transcriptSource || '']}. Transkrip/subtitle perlu diperiksa terhadap konten asli sebelum dijadikan dasar penilaian.`)
  }

  H(7, 'KONTEKS SERTA KETERBATASAN')
  L.push(`Konteks: ${orDash(c.context)}`)
  L.push(`Kecukupan konteks (menurut analis): ${{ '': '(belum dinilai)', ya: 'Cukup', sebagian: 'Sebagian', belum: 'Belum cukup' }[a.contextSufficient]}`)
  if (a.exceptions.length) L.push(`Konteks/pengecualian yang ditinjau: ${a.exceptions.map((x) => EXCEPTION_LABEL[x]).join(', ')}`, `Relevansi terhadap kebijakan: ${orDash(a.exceptionExplanation)}`)
  L.push(`Informasi yang belum diketahui: ${orDash(a.unknowns, '(tidak dicatat)')}`)
  if (o.reviewer && c.review) L.push(`Keputusan reviewer (internal): ${c.review.decision} — ${c.review.reason} (${c.review.reviewer})`)
  L.push('Keterbatasan: laporan disusun dari pencatatan manual analis; aplikasi tidak memeriksa keberadaan atau keaslian konten. Mode demo tidak mengirim apa pun ke platform.')

  H(8, 'PERMINTAAN PENINJAUAN')
  L.push('Mohon platform meninjau konten di atas terhadap kebijakan yang dirujuk. Laporan ini merupakan masukan analis berbasis bukti; keputusan sepenuhnya berada pada platform.')
  return L.join('\n')
}

/** Menjamin banner demo dan penanda "belum diverifikasi" tetap muncul walau draf diedit. */
export function finalizeText(text: string, c: Case, policies: Policy[]): string {
  let t = text
  if (!t.includes(DEMO_BANNER)) t = `${DEMO_BANNER}\n\n${t}`
  const ids = new Set([...c.assessment.policyIds, ...c.segments.flatMap((s) => s.policyIds)])
  const lacking = polFor([...ids], policies).filter(
    (p) => p.verify !== 'terverifikasi' && !t.split('\n').some((l) => l.includes(p.name) && l.includes(UNVERIFIED)),
  )
  if (lacking.length)
    t += `\n\nCatatan otomatis: kebijakan berikut ${UNVERIFIED}: ${lacking.map((p) => p.name).join('; ')}.`
  return t
}

export function buildJson(c: Case, policies: Policy[], o: ReportOpts, embedded?: Record<string, string>) {
  const ids = new Set([...c.assessment.policyIds, ...c.segments.flatMap((s) => s.policyIds)])
  return {
    demoNotice: DEMO_BANNER,
    generatedAt: new Date().toISOString(),
    note: 'Ekspor prototipe SOCIALGUARD. Bukan bukti forensik; riwayat lokal bukan audit log tahan manipulasi.',
    case: {
      id: c.id, title: c.title, platform: c.platform, contentType: c.contentType, status: c.status, priority: c.priority,
      category: c.category, observedAt: c.observedAt, timezone: c.timezone, publishedAt: c.publishedAt,
      account: { name: c.accountName, handle: c.handle },
      ...(o.analyst ? { analyst: c.analyst } : {}),
      ...(o.url ? { url: c.url, parentUrl: c.parentUrl } : {}),
      ...(o.text ? { text: c.text, imageDescription: c.imageDescription } : {}),
      context: c.context, replyContext: c.replyContext, chatTime: c.chatTime, broadcastContext: c.broadcastContext,
      duration: c.duration, transcriptSource: c.transcriptSource,
    },
    assessment: c.assessment,
    ...(o.reviewer ? { review: c.review ?? null } : {}),
    segments: c.segments.map((s) => (o.transcript ? s : { ...s, transcript: '' })),
    policies: polFor([...ids], policies).map((p) => ({
      id: p.id, name: p.name, url: p.url, verification: p.verify === 'terverifikasi' ? 'Terverifikasi' : 'Belum diverifikasi',
      clause: p.clause, checkedAt: p.checkedAt, checkedBy: p.checkedBy,
    })),
    evidence: c.evidence.filter((e) => o.evidenceIds.includes(e.id)).map((e) => ({
      id: e.id, name: e.name, mime: e.mime, size: e.size, addedAt: e.addedAt, source: e.source,
      ...(o.evidenceNotes ? { note: e.note } : {}), sha256: e.sha256, variant: e.variant, originalId: e.originalId,
      ...(embedded?.[e.id] ? { dataBase64: embedded[e.id] } : {}),
    })),
  }
}
