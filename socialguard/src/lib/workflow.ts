import { APPROVED_STATES, kindOf } from '../constants'
import type { Case, Policy, ReviewDecision, Role, SimOutcome, Status } from '../types'

export interface Action {
  key: string
  label: string
  to: Status
  roles: Role[]
  /** Reviewer wajib menulis alasan. */
  reason?: ReviewDecision
  tone?: 'primary' | 'ok' | 'warn' | 'danger'
}

const A = (key: string, label: string, to: Status, roles: Role[], extra: Partial<Action> = {}): Action => ({ key, label, to, roles, ...extra })
const ANL: Role[] = ['analis', 'admin']
const REV: Role[] = ['reviewer', 'admin']

/** Transisi yang tersedia per status (peran hanya demonstrasi, bukan kontrol akses sungguhan). */
export function actionsFor(c: Case): Action[] {
  switch (c.status) {
    case 'draft': return [A('mulai', 'Mulai Penilaian', 'assessment', ANL, { tone: 'primary' })]
    case 'assessment': return [A('ajukan', 'Ajukan ke Review', 'review', ANL, { tone: 'primary' })]
    case 'review': return [
      A('setuju', 'Setujui → Siap Dilaporkan', 'ready', REV, { reason: 'setuju', tone: 'ok' }),
      A('kembalikan', 'Kembalikan untuk Perbaikan', 'returned', REV, { reason: 'kembalikan', tone: 'warn' }),
      A('bukti', 'Minta Bukti Tambahan', 'needs_evidence', REV, { reason: 'bukti_tambahan', tone: 'warn' }),
      A('tutup', 'Tutup Tanpa Pelaporan', 'closed', REV, { reason: 'tutup', tone: 'danger' }),
    ]
    case 'returned':
    case 'needs_evidence': return [A('lanjut', 'Lanjutkan Perbaikan / Tambah Bukti', 'assessment', ANL, { tone: 'primary' })]
    case 'ready': return [A('kirim', 'Simulasikan Pengiriman', 'sent', ANL, { tone: 'primary' })]
    case 'result': return c.sim?.outcome === 'info_tambahan' ? [A('bukti2', 'Buka Kembali: Perlu Bukti Tambahan', 'needs_evidence', ANL, { tone: 'warn' })] : []
    case 'closed': return [A('buka', 'Buka Kembali Kasus', 'assessment', ['analis', 'reviewer', 'admin'])]
    default: return []
  }
}

export const outcomeStatus = (o: SimOutcome): Status => (o === 'menunggu' ? 'sent' : 'result')

/** Syarat sebelum kasus boleh diajukan ke review. Daftar kosong = siap. */
export function readiness(c: Case, policies: Policy[]): string[] {
  const a = c.assessment
  const miss: string[] = []
  if (!a.verdict) miss.push('Pilih hasil penilaian.')
  if (!a.facts.trim()) miss.push('Isi "Fakta yang diamati".')
  if (a.verdict && a.verdict !== 'tidak_ada' && a.policyIds.length === 0) miss.push('Kaitkan minimal satu kebijakan platform.')
  if (a.verdict === 'didukung' && c.evidence.length === 0) miss.push('Penilaian "didukung bukti" memerlukan minimal satu lampiran bukti.')
  if (a.verdict === 'didukung' && kindOf(c.contentType) === 'video' && c.segments.length === 0) miss.push('Catat minimal satu segmen waktu bukti untuk konten video.')
  if (a.exceptions.length > 0 && !a.exceptionExplanation.trim()) miss.push('Jelaskan relevansi konteks/pengecualian yang dipilih terhadap kebijakan.')
  if (!a.contextSufficient) miss.push('Nyatakan apakah konteks sudah cukup.')
  const needsCap = a.policyIds.some((id) => policies.find((p) => p.id === id)?.requiresCapacity)
  if (needsCap && !a.copyrightCapacity) miss.push('Jalur hak kekayaan intelektual: isi kapasitas pelapor.')
  return miss
}

export function stateOrder(s: Status): number {
  return ['draft', 'assessment', 'review', 'ready', 'sent', 'result'].indexOf(s)
}
export const isApproved = (s: Status) => APPROVED_STATES.includes(s)
