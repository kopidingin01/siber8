export type PlatformKey = 'x' | 'threads' | 'tiktok' | 'instagram' | 'facebook' | 'youtube'
export type ContentType =
  | 'post' | 'reply' | 'story'
  | 'video' | 'shorts' | 'live' | 'reel'
  | 'comment' | 'livechat' | 'community' | 'profile' | 'channel'
/** Jenis konten dikelompokkan menjadi "kind" yang menentukan kolom formulir & bukti. */
export type ContentKind = 'post' | 'video' | 'comment' | 'livechat' | 'community' | 'profile' | 'channel'

export type CategoryKey =
  | 'ancaman' | 'pelecehan' | 'kebencian' | 'pribadi' | 'penyamaran'
  | 'penipuan' | 'spam' | 'hki' | 'lainnya'

export type Status =
  | 'draft' | 'assessment' | 'review' | 'ready' | 'sent' | 'result'
  | 'needs_evidence' | 'returned' | 'closed'

export type Verdict = 'didukung' | 'tinjau' | 'belum_cukup' | 'tidak_ada'
export type Priority = 'tinggi' | 'sedang' | 'rendah'
export type Role = 'analis' | 'reviewer' | 'admin'
export type SimOutcome = 'menunggu' | 'info_tambahan' | 'tidak_diambil' | 'dibatasi' | 'dihapus'
export type YtTrack = 'community' | 'privasi' | 'hak_cipta' | 'penyamaran' | 'lain'
export type ExceptionKey = 'berita' | 'pendidikan' | 'dokumenter' | 'seni' | 'satire' | 'kritik' | 'lain'
export type TranscriptSource = '' | 'manual' | 'subtitle' | 'sintetis'
export type ReviewDecision = 'setuju' | 'kembalikan' | 'bukti_tambahan' | 'tutup'
export type ActType =
  | 'kasus' | 'bukti' | 'penilaian' | 'review' | 'ekspor' | 'status' | 'simulasi' | 'kebijakan' | 'sistem'

export interface Segment {
  id: string
  start: string // HH:MM:SS — posisi waktu dalam video (bukan waktu observasi)
  end: string
  transcript: string
  visual: string
  before: string
  after: string
  evidenceIds: string[]
  category: CategoryKey | ''
  policyIds: string[]
}

export interface Evidence {
  id: string
  name: string
  mime: string
  size: number
  addedAt: string // ISO UTC
  source: string
  note: string
  sha256: string
  fileKey: string
  variant: 'asli' | 'tersamarkan'
  originalId?: string
}

export interface Assessment {
  verdict: Verdict | ''
  policyIds: string[]
  ytTrack: YtTrack | ''
  evidenceIds: string[]
  segmentIds: string[]
  ruleExplanation: string
  contextSufficient: '' | 'ya' | 'sebagian' | 'belum'
  exceptions: ExceptionKey[]
  exceptionExplanation: string
  facts: string
  interpretation: string
  unknowns: string
  copyrightCapacity: '' | 'pemilik' | 'perwakilan' | 'bukan'
  copyrightNote: string
  channelBasis: string
}

export interface ReviewRec {
  decision: ReviewDecision
  reason: string
  reviewer: string
  at: string
}

export interface Case {
  id: string
  seq: number
  sample: boolean
  title: string
  platform: PlatformKey
  contentType: ContentType
  url: string
  parentUrl: string
  accountName: string
  handle: string
  publishedAt: string // datetime-local, boleh kosong
  observedAt: string // datetime-local
  timezone: string
  text: string
  context: string
  replyContext: string
  chatTime: string
  broadcastContext: string
  imageDescription: string
  duration: string // HH:MM:SS, boleh kosong
  transcriptSource: TranscriptSource
  category: CategoryKey
  initialReason: string
  analyst: string
  priority: Priority
  segments: Segment[]
  evidence: Evidence[]
  assessment: Assessment
  review?: ReviewRec
  status: Status
  sim?: { outcome: SimOutcome; sentAt: string; at: string }
  reportDraft?: string
  contentKey: string | null
  createdAt: string
  updatedAt: string
}

export interface Activity {
  id: string
  at: string
  caseId: string
  type: ActType
  actor: string
  msg: string
}

export type VerifyStatus = 'belum' | 'terverifikasi'
export interface Policy {
  id: string
  platform: PlatformKey
  doc: string
  name: string
  category: CategoryKey
  summary: string
  url: string
  scope: string
  ytTrack?: YtTrack
  requiresCapacity?: boolean
  verify: VerifyStatus
  clause: string
  checkedAt: string
  checkedBy: string
}

export interface Filters {
  q: string
  platform: '' | PlatformKey
  type: '' | ContentType
  status: '' | Status
  priority: '' | Priority
  analyst: string
  from: string
  to: string
}
