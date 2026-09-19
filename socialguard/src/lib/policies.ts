import { CATEGORY, CATEGORY_KEYS, PLATFORM_KEYS } from '../constants'
import type { CategoryKey, PlatformKey, Policy, YtTrack } from '../types'

/**
 * Katalog kebijakan awal. PENTING: seluruh entri berstatus "Belum diverifikasi".
 * - URL hanya titik awal sumber resmi yang diberikan pemilik proyek.
 * - Ringkasan hanyalah label orientasi internal, BUKAN kutipan atau parafrase kebijakan.
 * - Klausul, tanggal periksa, dan pemeriksa kosong sampai analis memeriksa sumber resmi
 *   dan mengisinya sendiri (halaman Referensi Kebijakan → "Tandai terverifikasi").
 */
const SRC = {
  x: 'https://help.x.com/en/rules-and-policies/x-rules',
  meta: 'https://transparency.meta.com/policies/community-standards/',
  tiktok: 'https://www.tiktok.com/community-guidelines/en/',
  ytcg: 'https://www.youtube.com/howyoutubeworks/policies/community-guidelines/',
  ythelp: 'https://support.google.com/youtube/',
}

const DOCS: Record<Exclude<PlatformKey, 'youtube'>, { doc: string; url: string; scope: string }> = {
  x: { doc: 'X Rules', url: SRC.x, scope: 'Aturan X. Kebijakan khusus (mis. hak cipta/merek) dapat berada di halaman terpisah — periksa manual.' },
  threads: { doc: 'Meta Community Standards (cakupan Threads)', url: SRC.meta, scope: 'Cakupan dan pengecualian untuk Threads belum diverifikasi dan tidak boleh disamakan dengan Facebook atau Instagram.' },
  instagram: { doc: 'Meta Community Standards (cakupan Instagram)', url: SRC.meta, scope: 'Cakupan dan pengecualian untuk Instagram belum diverifikasi dan tidak boleh disamakan dengan Facebook atau Threads.' },
  facebook: { doc: 'Meta Community Standards (cakupan Facebook)', url: SRC.meta, scope: 'Cakupan dan pengecualian untuk Facebook belum diverifikasi dan tidak boleh disamakan dengan Instagram atau Threads.' },
  tiktok: { doc: 'TikTok Community Guidelines', url: SRC.tiktok, scope: 'Aturan TikTok. Kebijakan khusus di luar Community Guidelines perlu diperiksa manual.' },
}

const blank = { verify: 'belum' as const, clause: '', checkedAt: '', checkedBy: '' }
const summ = (cat: CategoryKey, doc: string) =>
  `Area topik "${CATEGORY[cat]}" pada ${doc}. Label orientasi internal untuk navigasi — isi, ambang batas, dan pengecualian harus diperiksa langsung di sumber resmi.`

function build(): Policy[] {
  const out: Policy[] = []
  for (const p of PLATFORM_KEYS) {
    if (p === 'youtube') continue
    const d = DOCS[p]
    for (const cat of CATEGORY_KEYS)
      out.push({
        id: `${p}-${cat}`, platform: p, doc: d.doc, name: `${d.doc} — ${CATEGORY[cat]}`, category: cat,
        summary: summ(cat, d.doc), url: d.url, scope: d.scope, requiresCapacity: cat === 'hki' || undefined, ...blank,
      })
  }
  const yt = (id: string, track: YtTrack, cat: CategoryKey, doc: string, url: string, name: string, extra?: Partial<Policy>): Policy => ({
    id: `youtube-${id}`, platform: 'youtube', doc, name, category: cat, summary: summ(cat, doc), url,
    scope: 'Jalur penilaian YouTube dipisahkan (Community Guidelines, privasi, hak cipta, penyamaran, lainnya). Periksa jalur yang berlaku di sumber resmi.',
    ytTrack: track, ...blank, ...extra,
  })
  out.push(
    yt('cg-ancaman', 'community', 'ancaman', 'YouTube Community Guidelines', SRC.ytcg, 'Community Guidelines — Ancaman kekerasan'),
    yt('cg-pelecehan', 'community', 'pelecehan', 'YouTube Community Guidelines', SRC.ytcg, 'Community Guidelines — Pelecehan'),
    yt('cg-kebencian', 'community', 'kebencian', 'YouTube Community Guidelines', SRC.ytcg, 'Community Guidelines — Ujaran kebencian'),
    yt('cg-penipuan', 'community', 'penipuan', 'YouTube Community Guidelines', SRC.ytcg, 'Community Guidelines — Penipuan atau phishing'),
    yt('cg-spam', 'community', 'spam', 'YouTube Community Guidelines', SRC.ytcg, 'Community Guidelines — Spam atau manipulasi platform'),
    yt('privasi', 'privasi', 'pribadi', 'YouTube — Privasi (Pusat Bantuan)', SRC.ythelp, 'Jalur Privasi — Informasi pribadi'),
    yt('hak-cipta', 'hak_cipta', 'hki', 'YouTube — Hak cipta (Pusat Bantuan)', SRC.ythelp, 'Jalur Hak cipta — Dugaan pelanggaran hak kekayaan intelektual', { requiresCapacity: true }),
    yt('penyamaran', 'penyamaran', 'penyamaran', 'YouTube — Penyamaran (Pusat Bantuan)', SRC.ythelp, 'Jalur Penyamaran'),
    yt('lain', 'lain', 'lainnya', 'YouTube — Kebijakan lain (Pusat Bantuan)', SRC.ythelp, 'Kebijakan lain yang relevan (belum ditetapkan)'),
    yt('kanal', 'lain', 'lainnya', 'YouTube — Penilaian tingkat kanal', SRC.ythelp, 'Penilaian tingkat kanal (pola/bukti multi-konten)'),
  )
  return out
}

export const seedPolicies = build
