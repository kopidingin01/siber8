import { FilterX, Search } from 'lucide-react'
import { CTYPE, PLATFORM, PLATFORM_KEYS, PRIORITY_LABEL, STATUS_KEYS, STATUS_LABEL } from '../constants'
import { emptyFilters, useStore } from '../store'
import type { ContentType, Filters, PlatformKey, Priority, Status } from '../types'

export function FilterBar() {
  const { filters: f, setFilters, cases, filtered } = useStore()
  const set = (p: Partial<Filters>) => setFilters({ ...f, ...p })
  const analysts = [...new Set(cases.map((c) => c.analyst))].sort()
  const active = JSON.stringify(f) !== JSON.stringify(emptyFilters)
  return (
    <div className="filters" role="search" aria-label="Pencarian dan filter kasus">
      <label className="search">
        <Search size={15} aria-hidden />
        <input value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Cari ID, judul, akun, teks, URL…" aria-label="Cari kasus" />
      </label>
      <select value={f.platform} onChange={(e) => set({ platform: e.target.value as PlatformKey | '' })} aria-label="Filter platform">
        <option value="">Semua platform</option>
        {PLATFORM_KEYS.map((k) => <option key={k} value={k}>{PLATFORM[k].label}</option>)}
      </select>
      <select value={f.type} onChange={(e) => set({ type: e.target.value as ContentType | '' })} aria-label="Filter jenis konten">
        <option value="">Semua jenis konten</option>
        {(Object.keys(CTYPE) as ContentType[]).map((k) => <option key={k} value={k}>{CTYPE[k].label}</option>)}
      </select>
      <select value={f.status} onChange={(e) => set({ status: e.target.value as Status | '' })} aria-label="Filter status">
        <option value="">Semua status</option>
        {STATUS_KEYS.map((k) => <option key={k} value={k}>{STATUS_LABEL[k]}</option>)}
      </select>
      <select value={f.priority} onChange={(e) => set({ priority: e.target.value as Priority | '' })} aria-label="Filter prioritas">
        <option value="">Semua prioritas</option>
        {(Object.keys(PRIORITY_LABEL) as Priority[]).map((k) => <option key={k} value={k}>{PRIORITY_LABEL[k]}</option>)}
      </select>
      <select value={f.analyst} onChange={(e) => set({ analyst: e.target.value })} aria-label="Filter analis">
        <option value="">Semua analis</option>
        {analysts.map((a) => <option key={a}>{a}</option>)}
      </select>
      <label className="dates">Observasi
        <input type="date" value={f.from} onChange={(e) => set({ from: e.target.value })} aria-label="Dari tanggal" />
        –
        <input type="date" value={f.to} onChange={(e) => set({ to: e.target.value })} aria-label="Sampai tanggal" />
      </label>
      <span className="count" aria-live="polite">{filtered.length} dari {cases.length} kasus</span>
      {active && <button className="btn sm" onClick={() => setFilters(emptyFilters)}><FilterX size={14} />Hapus filter</button>}
    </div>
  )
}
