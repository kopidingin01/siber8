import { useState } from 'react'
import { Check, FlaskConical } from 'lucide-react'
import { OUTCOME_LABEL, ROLE_LABEL, STATUS_LABEL } from '../constants'
import { actionsFor, outcomeStatus, readiness, type Action } from '../lib/workflow'
import { useStore } from '../store'
import type { Case, SimOutcome } from '../types'
import { Field, Modal, Notice, SimBadge } from '../ui'

const DEMO_TITLE = 'Peran hanya demonstrasi (bukan autentikasi atau kontrol akses sungguhan).'

export function WorkflowBar({ c }: { c: Case }) {
  const { role, analyst, policies, update, notify } = useStore()
  const [pending, setPending] = useState<Action | null>(null)
  const [reason, setReason] = useState('')
  const acts = actionsFor(c)
  const miss = readiness(c, policies)

  const blocked = (a: Action): string => {
    if (!a.roles.includes(role)) return `Aksi ini untuk peran: ${a.roles.map((r) => ROLE_LABEL[r]).join(' / ')}. ${DEMO_TITLE}`
    if (a.key === 'ajukan' && miss.length) return 'Lengkapi syarat kesiapan review terlebih dahulu.'
    if (a.key === 'setuju' && c.assessment.verdict !== 'didukung') return 'Persetujuan hanya untuk penilaian "Dugaan pelanggaran didukung bukti". Gunakan "Minta Bukti Tambahan", "Kembalikan", atau "Tutup".'
    return ''
  }

  function run(a: Action, why?: string) {
    const now = new Date().toISOString()
    void update(c.id, (x) => {
      const n: Case = { ...x, status: a.to }
      if (a.reason) n.review = { decision: a.reason, reason: why ?? '', reviewer: `${analyst} (${ROLE_LABEL[role]})`, at: now }
      if (a.key === 'ajukan') n.review = undefined
      if (a.key === 'kirim') n.sim = { outcome: 'menunggu', sentAt: now, at: now }
      return n
    }, {
      type: a.reason ? 'review' : a.key === 'kirim' ? 'simulasi' : 'status',
      msg: a.key === 'kirim' ? 'SIMULASI: pengiriman disimulasikan — tidak ada laporan yang dikirim ke platform.' : a.reason ? `Keputusan reviewer — ${a.label}. Alasan: ${why}` : `${a.label} → ${STATUS_LABEL[a.to]}`,
    })
    notify(a.key === 'kirim' ? 'Pengiriman disimulasikan (tidak ada yang dikirim).' : `Status: ${STATUS_LABEL[a.to]}`)
  }

  const click = (a: Action) => (a.reason ? (setReason(''), setPending(a)) : run(a))

  if (!acts.length) return null
  return (
    <div className="wf">
      {acts.map((a) => {
        const why = blocked(a)
        return <button key={a.key} className={`btn ${a.tone ?? ''}`} disabled={!!why} title={why || DEMO_TITLE} onClick={() => click(a)}>{a.key === 'kirim' && <FlaskConical size={15} />}{a.label}</button>
      })}
      {pending && (
        <Modal title={pending.label} onClose={() => setPending(null)} footer={<>
          <button className="btn" onClick={() => setPending(null)}>Batal</button>
          <button className={`btn ${pending.tone ?? 'primary'}`} disabled={reason.trim().length < 10} onClick={() => { run(pending, reason.trim()); setPending(null) }}>Simpan Keputusan</button>
        </>}>
          <Notice>Reviewer wajib menjelaskan alasan (minimal 10 karakter). Alasan tercatat pada riwayat dan laporan internal.</Notice>
          <Field label={pending.reason === 'setuju' ? 'Alasan persetujuan' : 'Alasan keputusan'} req>
            <textarea rows={4} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Apa dasar keputusan ini? Rujuk bukti/kebijakan yang dipertimbangkan." />
          </Field>
        </Modal>
      )}
    </div>
  )
}

export function SimPanel({ c }: { c: Case }) {
  const { role, update, notify } = useStore()
  if (!c.sim) return null
  const can = role !== 'reviewer'
  const set = (o: SimOutcome) => {
    void update(c.id, (x) => ({ ...x, status: outcomeStatus(o), sim: { outcome: o, sentAt: x.sim?.sentAt ?? new Date().toISOString(), at: new Date().toISOString() } }),
      { type: 'simulasi', msg: `SIMULASI: hasil dicatat — ${OUTCOME_LABEL[o]}` })
    notify(`Hasil simulasi: ${OUTCOME_LABEL[o]}`)
  }
  return (
    <div className="simpanel">
      <div className="simh"><SimBadge /><b>Respons platform (simulasi)</b></div>
      <p className="muted sm">Pilihan berikut adalah status internal demo, bukan klaim bahwa semua platform memakai istilah atau proses yang sama, dan bukan respons nyata. Konten tidak benar-benar dihapus atau dibatasi.</p>
      <div className="outcomes" role="radiogroup" aria-label="Hasil simulasi">
        {(Object.keys(OUTCOME_LABEL) as SimOutcome[]).map((o) => (
          <button key={o} role="radio" aria-checked={c.sim!.outcome === o} className={`opt${c.sim!.outcome === o ? ' on' : ''}`} disabled={!can} onClick={() => set(o)}>
            {c.sim!.outcome === o && <Check size={14} />}{OUTCOME_LABEL[o]} <SimBadge />
          </button>
        ))}
      </div>
    </div>
  )
}
