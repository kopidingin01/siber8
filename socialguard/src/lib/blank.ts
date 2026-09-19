import type { Assessment, Case } from '../types'

export const blankAssessment = (): Assessment => ({
  verdict: '', policyIds: [], ytTrack: '', evidenceIds: [], segmentIds: [], ruleExplanation: '',
  contextSufficient: '', exceptions: [], exceptionExplanation: '', facts: '', interpretation: '', unknowns: '',
  copyrightCapacity: '', copyrightNote: '', channelBasis: '',
})

export function blankCase(id: string, seq: number, analyst: string): Case {
  const now = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  const local = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}T${p(now.getHours())}:${p(now.getMinutes())}`
  return {
    id, seq, sample: false, title: '', platform: 'x', contentType: 'post', url: '', parentUrl: '',
    accountName: '', handle: '', publishedAt: '', observedAt: local, timezone: 'Asia/Jakarta (WIB)',
    text: '', context: '', replyContext: '', chatTime: '', broadcastContext: '', imageDescription: '',
    duration: '', transcriptSource: '', category: 'lainnya', initialReason: '', analyst, priority: 'sedang',
    segments: [], evidence: [], assessment: blankAssessment(), status: 'draft', contentKey: null,
    createdAt: now.toISOString(), updatedAt: now.toISOString(),
  }
}

export const caseId = (seq: number, year = new Date().getFullYear()) => `SG-${year}-${String(seq).padStart(4, '0')}`
