import type { Segment } from '../types'

const HMS = /^(\d{1,3}):([0-5]\d):([0-5]\d)$/

export const parseHMS = (s: string): number | null => {
  const m = HMS.exec(s.trim())
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null
}

/** Validasi segmen: format HH:MM:SS, selesai tidak mendahului mulai, dan tidak melebihi durasi (jika diketahui). */
export function segmentErrors(s: Pick<Segment, 'start' | 'end'>, duration: string): string[] {
  const errs: string[] = []
  const a = parseHMS(s.start)
  const b = parseHMS(s.end)
  if (a === null) errs.push('Waktu mulai harus berformat HH:MM:SS.')
  if (b === null) errs.push('Waktu selesai harus berformat HH:MM:SS.')
  if (a !== null && b !== null && b < a) errs.push('Waktu selesai tidak boleh mendahului waktu mulai.')
  const d = duration.trim() ? parseHMS(duration) : null
  if (d !== null) {
    if (a !== null && a > d) errs.push(`Waktu mulai melebihi durasi video (${duration}).`)
    if (b !== null && b > d) errs.push(`Waktu selesai melebihi durasi video (${duration}).`)
  }
  return errs
}

export const fmtDateTime = (iso: string) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return isNaN(+d) ? iso : d.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
}
/** datetime-local (tanpa zona) ditampilkan apa adanya bersama zona waktu yang dicatat analis. */
export const fmtObserved = (local: string, tz: string) => (local ? `${local.replace('T', ' ')} (${tz})` : '—')
export const fmtSize = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`)
