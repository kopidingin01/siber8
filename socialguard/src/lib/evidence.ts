import { MAX_FILE, MAX_FILE_LABEL } from '../constants'
import type { Evidence } from '../types'
import { sha256Hex, sniffMime } from './hash'

/** Berkas yang sudah divalidasi dan di-hash, menunggu disimpan ke kasus. */
export interface Prepared {
  file: Blob
  name: string
  mime: string
  size: number
  sha256: string
  source: string
  note: string
}

export const ACCEPT = '.png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf'

/** Validasi ukuran + tipe (magic bytes) lalu hitung SHA-256 dari byte asli. */
export async function prepareFile(file: File, source: string, note: string): Promise<Prepared> {
  if (file.size === 0) throw new Error(`${file.name}: berkas kosong.`)
  if (file.size > MAX_FILE) throw new Error(`${file.name}: melebihi batas ${MAX_FILE_LABEL}.`)
  const mime = await sniffMime(file)
  if (!mime) throw new Error(`${file.name}: hanya PNG, JPG, dan PDF yang didukung (isi berkas tidak cocok).`)
  return { file, name: file.name, mime, size: file.size, sha256: await sha256Hex(file), source, note }
}

/** Ubah berkas siap-simpan menjadi metadata bukti + pasangan (kunci, blob) untuk IndexedDB. */
export function buildEvidence(
  caseId: string, seq: number, existing: Evidence[], items: Prepared[], variant: Evidence['variant'] = 'asli', originalId?: string,
): { evidence: Evidence[]; files: [string, Blob][] } {
  let n = existing.reduce((m, e) => Math.max(m, +(e.id.split('-').pop() ?? 0)), 0)
  const now = new Date().toISOString()
  const evidence: Evidence[] = []
  const files: [string, Blob][] = []
  for (const it of items) {
    n += 1
    const id = `EV-${String(seq).padStart(4, '0')}-${String(n).padStart(2, '0')}`
    const fileKey = `${caseId}/${id}`
    evidence.push({ id, name: it.name, mime: it.mime, size: it.size, addedAt: now, source: it.source, note: it.note, sha256: it.sha256, fileKey, variant, originalId })
    files.push([fileKey, it.file])
  }
  return { evidence, files }
}
