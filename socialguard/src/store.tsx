import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { APPROVED_STATES, CATEGORY, ROLE_LABEL } from './constants'
import type { ActType, Activity, Case, Evidence, Filters, Policy, Role } from './types'
import { idb } from './lib/db'
import { buildEvidence, type Prepared } from './lib/evidence'
import { buildSeed } from './lib/seed'

export const emptyFilters: Filters = { q: '', platform: '', type: '', status: '', priority: '', analyst: '', from: '', to: '' }

export function applyFilters(cases: Case[], f: Filters): Case[] {
  const q = f.q.trim().toLowerCase()
  return cases.filter((c) => {
    if (f.platform && c.platform !== f.platform) return false
    if (f.type && c.contentType !== f.type) return false
    if (f.status && c.status !== f.status) return false
    if (f.priority && c.priority !== f.priority) return false
    if (f.analyst && c.analyst !== f.analyst) return false
    const d = c.observedAt.slice(0, 10)
    if (f.from && d < f.from) return false
    if (f.to && d > f.to) return false
    if (q && ![c.id, c.title, c.text, c.accountName, c.handle, c.url, CATEGORY[c.category]].some((s) => s.toLowerCase().includes(q))) return false
    return true
  })
}

const ls = {
  get: (k: string, d: string) => { try { return localStorage.getItem(k) ?? d } catch { return d } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* penyimpanan diblokir: abaikan */ } },
}

export interface Store {
  ready: boolean
  error: string
  cases: Case[]
  filtered: Case[]
  activity: Activity[]
  policies: Policy[]
  role: Role
  setRole: (r: Role) => void
  analyst: string
  setAnalyst: (s: string) => void
  linksActive: boolean
  setLinksActive: (b: boolean) => void
  filters: Filters
  setFilters: (f: Filters) => void
  toast: string
  notify: (m: string) => void
  nextSeq: () => number
  log: (caseId: string, type: ActType, msg: string) => void
  createCase: (c: Case, staged: Prepared[]) => Promise<Case>
  /** Terapkan perubahan pada kasus. touch=true → jika sudah disetujui, kembali ke tahap review. */
  update: (id: string, fn: (c: Case) => Case, log: { type: ActType; msg: string }, touch?: boolean) => Promise<Case | undefined>
  addEvidence: (caseId: string, items: Prepared[], variant?: Evidence['variant'], originalId?: string) => Promise<void>
  removeEvidence: (caseId: string, evId: string) => Promise<void>
  getFile: (key: string) => Promise<Blob | undefined>
  savePolicy: (p: Policy, msg: string) => Promise<void>
  resetDemo: () => Promise<void>
}

const C = createContext<Store>(null as unknown as Store)
export const useStore = () => useContext(C)

async function seedDb() {
  const s = await buildSeed()
  await idb.putMany('files', s.files)
  await idb.putMany('cases', s.cases.map((c) => [c]))
  await idb.putMany('activity', s.activity.map((a) => [a]))
  await idb.putMany('policies', s.policies.map((p) => [p]))
}

let initP: Promise<void> | null = null // hindari seeding ganda (StrictMode/HMR)
const init = async () => {
  if (!(await idb.all('policies')).length) await seedDb()
}

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [cases, setCasesS] = useState<Case[]>([])
  const casesRef = useRef<Case[]>([])
  const [activity, setActivity] = useState<Activity[]>([])
  const [policies, setPolicies] = useState<Policy[]>([])
  const [role, setRoleS] = useState<Role>(() => ls.get('sg.role', 'analis') as Role)
  const [analyst, setAnalystS] = useState(() => ls.get('sg.analyst', 'Sari Analis (demo)'))
  const [linksActive, setLinksS] = useState(() => ls.get('sg.links', '0') === '1')
  const [filters, setFilters] = useState<Filters>(emptyFilters)
  const [toast, setToast] = useState('')
  const who = useRef('')
  who.current = `${ROLE_LABEL[role]} · ${analyst}`

  const setCases = (n: Case[]) => { casesRef.current = n; setCasesS(n) }
  const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e))

  const load = useCallback(async () => {
    const [c, a, p] = await Promise.all([idb.all<Case>('cases'), idb.all<Activity>('activity'), idb.all<Policy>('policies')])
    setCases(c.sort((x, y) => y.seq - x.seq))
    setActivity(a.sort((x, y) => y.at.localeCompare(x.at)))
    setPolicies(p)
  }, [])

  useEffect(() => {
    ;(initP ??= init()).then(load).then(() => setReady(true)).catch(fail)
  }, [load])

  const notify = useCallback((m: string) => {
    setToast(m)
    setTimeout(() => setToast((t) => (t === m ? '' : t)), 3500)
  }, [])

  const log = useCallback((caseId: string, type: ActType, msg: string) => {
    const a: Activity = { id: uid(), at: new Date().toISOString(), caseId, type, actor: who.current, msg }
    setActivity((p) => [a, ...p])
    idb.put('activity', a).catch(fail)
  }, [])

  const update: Store['update'] = useCallback(async (id, fn, l, touch) => {
    const cur = casesRef.current.find((c) => c.id === id)
    if (!cur) return undefined
    let next = fn(cur)
    const reverted = touch && APPROVED_STATES.includes(cur.status)
    if (reverted) next = { ...next, status: 'review', review: undefined, sim: undefined }
    next = { ...next, updatedAt: new Date().toISOString() }
    setCases(casesRef.current.map((c) => (c.id === id ? next : c)))
    log(id, l.type, l.msg)
    if (reverted) log(id, 'status', 'Bukti/penilaian diubah setelah persetujuan → kasus kembali ke "Menunggu review"; persetujuan dan status simulasi sebelumnya dibatalkan.')
    try { await idb.put('cases', next) } catch (e) { fail(e) }
    return next
  }, [log])

  const createCase: Store['createCase'] = useCallback(async (c, staged) => {
    const { evidence, files } = buildEvidence(c.id, c.seq, [], staged)
    const full = { ...c, evidence }
    await idb.putMany('files', files.map(([k, b]) => [b, k]))
    await idb.put('cases', full)
    setCases([full, ...casesRef.current])
    log(c.id, 'kasus', `Kasus dibuat: ${c.title}`)
    if (evidence.length) log(c.id, 'bukti', `Bukti ditambahkan saat pembuatan: ${evidence.map((e) => `${e.id} (SHA-256 ${e.sha256.slice(0, 12)}…)`).join(', ')}`)
    return full
  }, [log])

  const addEvidence: Store['addEvidence'] = useCallback(async (caseId, items, variant = 'asli', originalId) => {
    const cur = casesRef.current.find((c) => c.id === caseId)
    if (!cur || !items.length) return
    const { evidence, files } = buildEvidence(cur.id, cur.seq, cur.evidence, items, variant, originalId)
    await idb.putMany('files', files.map(([k, b]) => [b, k]))
    await update(caseId, (c) => ({ ...c, evidence: [...c.evidence, ...evidence] }), {
      type: 'bukti',
      msg: `${variant === 'tersamarkan' ? 'Salinan tersamarkan' : 'Bukti'} ditambahkan: ${evidence.map((e) => `${e.id} (SHA-256 ${e.sha256.slice(0, 12)}…)`).join(', ')}`,
    }, true)
  }, [update])

  const removeEvidence: Store['removeEvidence'] = useCallback(async (caseId, evId) => {
    const cur = casesRef.current.find((c) => c.id === caseId)
    const ev = cur?.evidence.find((e) => e.id === evId)
    if (!cur || !ev) return
    await idb.del('files', ev.fileKey)
    await update(caseId, (c) => ({
      ...c,
      evidence: c.evidence.filter((e) => e.id !== evId),
      segments: c.segments.map((s) => ({ ...s, evidenceIds: s.evidenceIds.filter((x) => x !== evId) })),
      assessment: { ...c.assessment, evidenceIds: c.assessment.evidenceIds.filter((x) => x !== evId) },
    }), { type: 'bukti', msg: `Bukti dihapus: ${ev.id} (${ev.name}, SHA-256 ${ev.sha256.slice(0, 12)}…)` }, true)
  }, [update])

  const savePolicy: Store['savePolicy'] = useCallback(async (p, msg) => {
    setPolicies((prev) => prev.map((x) => (x.id === p.id ? p : x)))
    await idb.put('policies', p)
    log('', 'kebijakan', msg)
  }, [log])

  const resetDemo = useCallback(async () => {
    setReady(false)
    await Promise.all((['cases', 'files', 'activity', 'policies'] as const).map((s) => idb.clear(s)))
    await seedDb()
    await load()
    setFilters(emptyFilters)
    log('', 'sistem', 'Data demo direset ke kondisi awal (12 kasus sintetis, katalog kebijakan belum diverifikasi).')
    setReady(true)
  }, [load, log])

  const filtered = useMemo(() => applyFilters(cases, filters), [cases, filters])

  const value: Store = {
    ready, error, cases, filtered, activity, policies, role, analyst, linksActive, filters, setFilters, toast, notify,
    setRole: (r) => { setRoleS(r); ls.set('sg.role', r) },
    setAnalyst: (s) => { setAnalystS(s); ls.set('sg.analyst', s) },
    setLinksActive: (b) => { setLinksS(b); ls.set('sg.links', b ? '1' : '0') },
    nextSeq: () => casesRef.current.reduce((m, c) => Math.max(m, c.seq), 0) + 1,
    log, createCase, update, addEvidence, removeEvidence, savePolicy, resetDemo,
    getFile: (key) => idb.get<Blob>('files', key),
  }
  return <C.Provider value={value}>{children}</C.Provider>
}
