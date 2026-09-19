import { kindOf } from '../constants'
import { fmtObserved } from '../lib/time'
import type { Case } from '../types'
import { Panel, UrlText } from '../ui'

/** Data khusus per jenis konten (komentar, live chat, postingan komunitas). Semua teks ditampilkan sebagai teks biasa. */
export function KindData({ c }: { c: Case }) {
  const k = kindOf(c.contentType)
  if (k !== 'comment' && k !== 'livechat' && k !== 'community') return null
  return (
    <Panel title={k === 'comment' ? 'Data komentar / balasan' : k === 'livechat' ? 'Data pesan live chat' : 'Data postingan komunitas'}>
      <dl className="dl">
        {k !== 'community' && <><dt>Teks</dt><dd className="quote">{c.text || '—'}</dd><dt>Nama akun terlihat</dt><dd>{c.accountName || '—'} {c.handle}</dd></>}
        {k !== 'community' && <><dt>URL {k === 'comment' ? 'komentar' : 'pesan'}</dt><dd><UrlText url={c.url} sample={c.sample} /></dd><dt>URL konten induk</dt><dd><UrlText url={c.parentUrl} sample={c.sample} /></dd></>}
        {k === 'comment' && <><dt>Konteks balasan</dt><dd>{c.replyContext || '—'}</dd></>}
        {k === 'livechat' && <><dt>Waktu pesan yang terlihat</dt><dd>{c.chatTime || <span className="muted">tidak tersedia (tidak dikarang)</span>}</dd><dt>Konteks siaran</dt><dd>{c.broadcastContext || '—'}</dd><dt>Waktu observasi nyata</dt><dd>{fmtObserved(c.observedAt, c.timezone)}</dd></>}
        {k === 'community' && <><dt>Teks</dt><dd className="quote">{c.text || '—'}</dd><dt>Deskripsi gambar</dt><dd>{c.imageDescription || '—'}</dd><dt>Konteks komentar relevan</dt><dd>{c.context || '—'}</dd></>}
      </dl>
    </Panel>
  )
}
