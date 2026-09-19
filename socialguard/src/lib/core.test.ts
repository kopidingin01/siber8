import { describe, expect, it } from 'vitest'
import { blankAssessment, blankCase } from './blank'
import { sha256Hex, sniffMime } from './hash'
import { seedPolicies } from './policies'
import { buildReportText, finalizeText, UNVERIFIED } from './report'
import { defaultOpts } from './report'
import { segmentErrors } from './time'
import { analyzeUrl, contentKey } from './url'
import { actionsFor, readiness } from './workflow'
import { DEMO_BANNER } from '../constants'

describe('SHA-256 dari byte sebenarnya', () => {
  it('cocok dengan vektor uji standar "abc"', async () => {
    expect(await sha256Hex(new Blob(['abc']))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })
  it('berubah bila satu byte berubah', async () => {
    expect(await sha256Hex(new Blob(['abd']))).not.toBe(await sha256Hex(new Blob(['abc'])))
  })
  it('mendeteksi tipe dari magic bytes, bukan nama berkas', async () => {
    expect(await sniffMime(new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0])]))).toBe('image/png')
    expect(await sniffMime(new Blob(['%PDF-1.7']))).toBe('application/pdf')
    expect(await sniffMime(new Blob(['<html>']))).toBeNull()
  })
})

describe('URL', () => {
  it('mengenali variasi URL YouTube', () => {
    for (const u of ['https://www.youtube.com/watch?v=abcDEF12345', 'https://youtu.be/abcDEF12345', 'https://youtube.com/shorts/abcDEF12345', 'https://www.youtube.com/live/abcDEF12345'])
      expect(analyzeUrl('youtube', u)).toMatchObject({ state: 'ok', contentId: 'abcDEF12345' })
  })
  it('menolak domain yang tidak cocok, tetapi pola tak dikenal tetap boleh ditinjau manual', () => {
    expect(analyzeUrl('youtube', 'https://x.com/a/status/1').state).toBe('mismatch')
    expect(analyzeUrl('youtube', 'https://www.youtube.com/feed/history').state).toBe('unrecognized')
    expect(analyzeUrl('x', 'bukan url').state).toBe('invalid')
  })
  it('komentar berbeda pada video yang sama tidak dianggap duplikat', () => {
    const base = { platform: 'youtube', contentType: 'comment', url: '', parentUrl: 'https://youtu.be/abcDEF12345', accountName: 'A', handle: '@a', chatTime: '' } as const
    const k1 = contentKey({ ...base, text: 'komentar satu' })
    const k2 = contentKey({ ...base, text: 'komentar dua' })
    expect(k1).not.toBeNull()
    expect(k1).not.toBe(k2)
    expect(contentKey({ ...base, text: 'Komentar  satu' })).toBe(k1) // spasi/kapitalisasi dinormalkan
  })
  it('konten yang sama (URL berbeda bentuk) memiliki kunci sama', () => {
    const b = { contentType: 'video', parentUrl: '', accountName: '', handle: '', text: '', chatTime: '' } as const
    expect(contentKey({ ...b, platform: 'youtube', url: 'https://youtu.be/abcDEF12345' })).toBe(contentKey({ ...b, platform: 'youtube', url: 'https://www.youtube.com/watch?v=abcDEF12345' }))
  })
})

describe('segmen waktu', () => {
  it('menolak selesai < mulai, format salah, dan melebihi durasi', () => {
    expect(segmentErrors({ start: '00:02:10', end: '00:02:48' }, '00:14:32')).toEqual([])
    expect(segmentErrors({ start: '00:05:00', end: '00:04:00' }, '')).toHaveLength(1)
    expect(segmentErrors({ start: '5:00', end: '00:04:00' }, '')).toHaveLength(1)
    expect(segmentErrors({ start: '00:10:00', end: '00:20:00' }, '00:14:32')).toHaveLength(1)
  })
})

describe('alur kerja & laporan', () => {
  const policies = seedPolicies()
  it('katalog kebijakan: enam platform, semuanya belum diverifikasi', () => {
    expect(new Set(policies.map((p) => p.platform)).size).toBe(6)
    expect(policies.every((p) => p.verify === 'belum' && !p.clause && !p.checkedAt)).toBe(true)
  })
  it('kesiapan review menuntut penilaian, fakta, kebijakan, dan bukti', () => {
    const c = blankCase('SG-T-1', 1, 'A')
    expect(readiness(c, policies).length).toBeGreaterThan(2)
    const ok = { ...c, evidence: [{ id: 'EV-1' }] as never, assessment: { ...blankAssessment(), verdict: 'didukung' as const, facts: 'x', policyIds: ['x-penyamaran'], contextSufficient: 'ya' as const } }
    expect(readiness(ok, policies)).toEqual([])
  })
  it('review: setiap keputusan reviewer memerlukan alasan', () => {
    const c = { ...blankCase('SG-T-2', 2, 'A'), status: 'review' as const }
    expect(actionsFor(c).every((a) => a.reason)).toBe(true)
  })
  it('laporan selalu memuat banner demo dan penanda belum diverifikasi', () => {
    const c = { ...blankCase('SG-T-3', 3, 'A'), assessment: { ...blankAssessment(), policyIds: ['x-penyamaran'] } }
    const stripped = buildReportText(c, policies, defaultOpts(c)).replaceAll(UNVERIFIED, '').replace(DEMO_BANNER, '')
    const out = finalizeText(stripped, c, policies) // simulasi edit manual yang menghapus penanda
    expect(out).toContain(DEMO_BANNER)
    expect(out).toContain(UNVERIFIED)
  })
})
