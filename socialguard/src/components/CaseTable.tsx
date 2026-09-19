import { CTYPE } from '../constants'
import { fmtDateTime } from '../lib/time'
import { go, Link } from '../router'
import type { Case } from '../types'
import { Empty, PlatformChip, PriorityBadge, StatusBadge, VerdictBadge } from '../ui'

export function CaseTable({ cases, limit }: { cases: Case[]; limit?: number }) {
  const rows = [...cases].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, limit)
  if (!rows.length) return <Empty>Tidak ada kasus yang cocok dengan filter.</Empty>
  return (
    <div className="tablewrap">
      <table className="tbl">
        <thead>
          <tr><th>ID</th><th>Judul kasus</th><th>Platform</th><th>Jenis</th><th>Status</th><th>Prioritas</th><th>Penilaian analis</th><th>Analis</th><th>Diperbarui</th></tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id} className="click" onClick={() => go(`/kasus/${c.id}`)}>
              <td className="mono nowrap">{c.id}</td>
              <td className="title"><Link to={`/kasus/${c.id}`}>{c.title}</Link>{c.sample && <em className="sample"> contoh</em>}<div className="muted sm">{c.accountName || '—'} {c.handle}</div></td>
              <td><PlatformChip p={c.platform} /></td>
              <td>{CTYPE[c.contentType].label}</td>
              <td><StatusBadge s={c.status} /></td>
              <td><PriorityBadge p={c.priority} /></td>
              <td><VerdictBadge v={c.assessment.verdict} /></td>
              <td className="sm">{c.analyst}</td>
              <td className="sm nowrap">{fmtDateTime(c.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
