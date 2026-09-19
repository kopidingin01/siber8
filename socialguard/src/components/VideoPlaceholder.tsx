import { PlayCircle } from 'lucide-react'
import { parseHMS } from '../lib/time'
import type { Case } from '../types'

/** Pratinjau video HANYA placeholder: tidak ada pemutaran atau pemuatan konten eksternal. */
export function VideoPlaceholder({ c }: { c: Case }) {
  const d = c.duration ? parseHMS(c.duration) : null
  return (
    <div className="vph">
      <div className="frame" role="img" aria-label="Placeholder pratinjau video">
        <PlayCircle size={40} aria-hidden />
        <span>Pratinjau demo (placeholder)</span>
        <small>Video eksternal tidak dimuat atau diputar oleh aplikasi ini.</small>
      </div>
      <div className="timeline" aria-label="Posisi segmen dalam video">
        {d ? c.segments.map((s) => {
          const a = parseHMS(s.start)
          const b = parseHMS(s.end)
          if (a === null || b === null || b > d) return null
          return <i key={s.id} style={{ left: `${(a / d) * 100}%`, width: `${Math.max(((b - a) / d) * 100, 0.8)}%` }} title={`${s.start}–${s.end}`} />
        }) : null}
      </div>
      <div className="tl-legend">
        <span>00:00:00</span>
        <span>{d ? `${c.segments.length} segmen · posisi waktu dalam video` : 'Durasi tidak diketahui — posisi segmen tidak diskalakan'}</span>
        <span>{c.duration || '?'}</span>
      </div>
    </div>
  )
}
