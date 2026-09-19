import type {
  CategoryKey, ContentKind, ContentType, ExceptionKey, PlatformKey, Priority, Role,
  SimOutcome, Status, Verdict, YtTrack, ReviewDecision, ActType,
} from './types'

export const DEMO_BANNER = 'MODE DEMO — Tidak mengirim laporan ke platform.'
export const MAX_FILE = 10 * 1024 * 1024 // 10 MB per berkas
export const MAX_FILE_LABEL = '10 MB'

export const PLATFORM_KEYS: PlatformKey[] = ['x', 'threads', 'tiktok', 'instagram', 'facebook', 'youtube']

export const PLATFORM: Record<PlatformKey, { label: string; letter: string; hosts: string[]; types: ContentType[] }> = {
  x: { label: 'X', letter: 'X', hosts: ['x.com', 'twitter.com'], types: ['post', 'reply', 'profile'] },
  threads: { label: 'Threads', letter: 'Th', hosts: ['threads.net', 'threads.com'], types: ['post', 'reply', 'profile'] },
  tiktok: { label: 'TikTok', letter: 'Tt', hosts: ['tiktok.com'], types: ['video', 'comment', 'profile'] },
  instagram: { label: 'Instagram', letter: 'Ig', hosts: ['instagram.com', 'instagr.am'], types: ['post', 'reel', 'story', 'comment', 'profile'] },
  facebook: { label: 'Facebook', letter: 'Fb', hosts: ['facebook.com', 'fb.com', 'fb.watch'], types: ['post', 'video', 'comment', 'profile'] },
  youtube: { label: 'YouTube', letter: 'Yt', hosts: ['youtube.com', 'youtu.be'], types: ['video', 'shorts', 'live', 'comment', 'livechat', 'community', 'channel'] },
}

export const CTYPE: Record<ContentType, { label: string; kind: ContentKind }> = {
  post: { label: 'Postingan', kind: 'post' },
  reply: { label: 'Balasan', kind: 'comment' },
  story: { label: 'Cerita (Story)', kind: 'post' },
  video: { label: 'Video', kind: 'video' },
  shorts: { label: 'Shorts', kind: 'video' },
  live: { label: 'Siaran langsung atau rekamannya', kind: 'video' },
  reel: { label: 'Reel', kind: 'video' },
  comment: { label: 'Komentar', kind: 'comment' },
  livechat: { label: 'Pesan live chat', kind: 'livechat' },
  community: { label: 'Postingan komunitas', kind: 'community' },
  profile: { label: 'Profil akun / halaman', kind: 'profile' },
  channel: { label: 'Kanal (tingkat kanal)', kind: 'channel' },
}
export const kindOf = (t: ContentType): ContentKind => CTYPE[t].kind

export const CATEGORY: Record<CategoryKey, string> = {
  ancaman: 'Ancaman kekerasan',
  pelecehan: 'Pelecehan',
  kebencian: 'Ujaran kebencian',
  pribadi: 'Pengungkapan informasi pribadi',
  penyamaran: 'Penyamaran',
  penipuan: 'Penipuan atau phishing',
  spam: 'Spam atau manipulasi platform',
  hki: 'Dugaan pelanggaran hak kekayaan intelektual',
  lainnya: 'Kategori lain yang memerlukan review',
}
export const CATEGORY_KEYS = Object.keys(CATEGORY) as CategoryKey[]

export const STATUS_LABEL: Record<Status, string> = {
  draft: 'Draf',
  assessment: 'Penilaian',
  review: 'Menunggu review',
  ready: 'Siap dilaporkan',
  sent: 'Terkirim simulasi',
  result: 'Hasil simulasi',
  needs_evidence: 'Perlu bukti tambahan',
  returned: 'Dikembalikan untuk perbaikan',
  closed: 'Ditutup tanpa pelaporan',
}
export const STATUS_KEYS = Object.keys(STATUS_LABEL) as Status[]
/** Alur utama untuk stepper. */
export const MAIN_FLOW: Status[] = ['draft', 'assessment', 'review', 'ready', 'sent', 'result']
/** Status yang menandakan persetujuan sudah diberikan (perubahan bukti/penilaian → kembali ke review). */
export const APPROVED_STATES: Status[] = ['ready', 'sent', 'result']

export const VERDICT_LABEL: Record<Verdict, string> = {
  didukung: 'Dugaan pelanggaran didukung bukti',
  tinjau: 'Perlu peninjauan tambahan',
  belum_cukup: 'Bukti belum cukup',
  tidak_ada: 'Tidak ditemukan dasar pelaporan',
}
export const PRIORITY_LABEL: Record<Priority, string> = { tinggi: 'Tinggi', sedang: 'Sedang', rendah: 'Rendah' }
export const OUTCOME_LABEL: Record<SimOutcome, string> = {
  menunggu: 'Menunggu respons',
  info_tambahan: 'Memerlukan informasi tambahan',
  tidak_diambil: 'Tidak diambil tindakan',
  dibatasi: 'Konten dibatasi',
  dihapus: 'Konten dihapus',
}
export const ROLE_LABEL: Record<Role, string> = { analis: 'Analis', reviewer: 'Reviewer', admin: 'Administrator demo' }
export const DECISION_LABEL: Record<ReviewDecision, string> = {
  setuju: 'Disetujui',
  kembalikan: 'Dikembalikan untuk perbaikan',
  bukti_tambahan: 'Perlu bukti tambahan',
  tutup: 'Ditutup tanpa pelaporan',
}
export const EXCEPTION_LABEL: Record<ExceptionKey, string> = {
  berita: 'Konteks pemberitaan',
  pendidikan: 'Konteks pendidikan',
  dokumenter: 'Konteks dokumenter',
  seni: 'Konteks seni',
  satire: 'Satire',
  kritik: 'Kritik / opini negatif',
  lain: 'Pengecualian lain',
}
export const YT_TRACK_LABEL: Record<YtTrack, string> = {
  community: 'Community Guidelines',
  privasi: 'Privasi',
  hak_cipta: 'Hak cipta',
  penyamaran: 'Penyamaran',
  lain: 'Kebijakan lain (perlu diverifikasi)',
}
export const ACT_LABEL: Record<ActType, string> = {
  kasus: 'Kasus', bukti: 'Bukti', penilaian: 'Penilaian', review: 'Review', ekspor: 'Ekspor',
  status: 'Status', simulasi: 'Simulasi', kebijakan: 'Kebijakan', sistem: 'Sistem',
}
export const TRANSCRIPT_LABEL = {
  '': 'Belum ada transkrip',
  manual: 'Dicatat manual',
  subtitle: 'Disalin dari subtitle yang tersedia',
  sintetis: 'Data sintetis demo',
} as const

export const TIMEZONES = [
  'Asia/Jakarta (WIB)', 'Asia/Makassar (WITA)', 'Asia/Jayapura (WIT)', 'UTC', 'Asia/Singapore', 'Asia/Tokyo', 'Europe/London', 'America/New_York',
]

export const ANALYSTS = ['Sari Analis (demo)', 'Bima Analis (demo)', 'Reviewer Demo', 'Admin Demo']
