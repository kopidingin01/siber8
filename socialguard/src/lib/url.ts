import { PLATFORM, PLATFORM_KEYS, kindOf } from '../constants'
import type { Case, ContentType, PlatformKey } from '../types'

export type UrlState = 'empty' | 'invalid' | 'mismatch' | 'unrecognized' | 'ok'
export interface UrlInfo {
  state: UrlState
  message: string
  contentId?: string
  commentId?: string
  /** Petunjuk jenis konten dari pola URL (dipakai untuk peringatan lunak). */
  hint?: ContentType
}

const hostIn = (host: string, list: string[]) => list.some((h) => host === h || host.endsWith('.' + h))
type Hit = { id: string; comment?: string; hint?: ContentType }
const RESERVED = new Set(['home', 'explore', 'search', 'i', 'settings', 'accounts', 'p', 'reel', 'reels', 'watch', 'login', 'share', 'hashtag', 'tags'])

function extract(platform: PlatformKey, host: string, path: string, q: URLSearchParams): Hit | null {
  let m: RegExpExecArray | null
  switch (platform) {
    case 'x':
      if ((m = /^\/([^/]+)\/status(?:es)?\/(\d+)/.exec(path))) return { id: m[2], hint: 'post' }
      if ((m = /^\/([A-Za-z0-9_]{1,15})\/?$/.exec(path)) && !RESERVED.has(m[1].toLowerCase())) return { id: m[1].toLowerCase(), hint: 'profile' }
      return null
    case 'threads':
      if ((m = /^\/@([^/]+)\/post\/([\w-]+)/.exec(path))) return { id: m[2], hint: 'post' }
      if ((m = /^\/@([^/]+)\/?$/.exec(path))) return { id: m[1].toLowerCase(), hint: 'profile' }
      return null
    case 'tiktok':
      if ((m = /^\/@([^/]+)\/video\/(\d+)/.exec(path))) return { id: m[2], comment: q.get('comment_id') ?? undefined, hint: 'video' }
      if ((m = /^\/@([^/]+)\/?$/.exec(path))) return { id: m[1].toLowerCase(), hint: 'profile' }
      return null // termasuk tautan pendek vm.tiktok.com: tidak diikuti/di-resolve
    case 'instagram':
      if ((m = /^\/(?:[^/]+\/)?(p|reel|reels|tv)\/([\w-]+)(?:\/c\/(\d+))?/.exec(path)))
        return { id: m[2], comment: m[3] ?? q.get('comment_id') ?? undefined, hint: m[1] === 'p' ? 'post' : 'reel' }
      if ((m = /^\/stories\/([^/]+)\/(\d+)/.exec(path))) return { id: m[2], hint: 'story' }
      if ((m = /^\/([A-Za-z0-9._]{1,30})\/?$/.exec(path)) && !RESERVED.has(m[1].toLowerCase())) return { id: m[1].toLowerCase(), hint: 'profile' }
      return null
    case 'facebook': {
      const cm = q.get('comment_id') ?? q.get('reply_comment_id') ?? undefined
      if (host === 'fb.watch' && (m = /^\/([\w-]+)/.exec(path))) return { id: m[1], hint: 'video' }
      if ((m = /\/(?:posts|videos)\/([\w-]+)/.exec(path))) return { id: m[1], comment: cm, hint: /videos/.test(path) ? 'video' : 'post' }
      if ((m = /^\/reel\/(\d+)/.exec(path))) return { id: m[1], comment: cm, hint: 'video' }
      if (path.startsWith('/permalink.php') && q.get('story_fbid')) return { id: q.get('story_fbid')!, comment: cm, hint: 'post' }
      if (path.startsWith('/watch') && q.get('v')) return { id: q.get('v')!, comment: cm, hint: 'video' }
      if (path.startsWith('/photo') && q.get('fbid')) return { id: q.get('fbid')!, comment: cm, hint: 'post' }
      if ((m = /^\/([A-Za-z0-9.]{3,})\/?$/.exec(path)) && !RESERVED.has(m[1].toLowerCase())) return { id: m[1].toLowerCase(), hint: 'profile' }
      return null
    }
    case 'youtube': {
      const lc = q.get('lc') ?? undefined
      if (host === 'youtu.be' && (m = /^\/([\w-]{6,})/.exec(path))) return { id: m[1], comment: lc, hint: 'video' }
      if (path === '/watch' && q.get('v')) return { id: q.get('v')!, comment: lc, hint: 'video' }
      if ((m = /^\/shorts\/([\w-]{6,})/.exec(path))) return { id: m[1], comment: lc, hint: 'shorts' }
      if ((m = /^\/live\/([\w-]{6,})/.exec(path))) return { id: m[1], comment: lc, hint: 'live' }
      if ((m = /^\/embed\/([\w-]{6,})/.exec(path))) return { id: m[1], hint: 'video' }
      if ((m = /^\/post\/([\w-]{10,})/.exec(path))) return { id: m[1], hint: 'community' }
      if ((m = /^\/channel\/([\w-]{6,})/.exec(path))) return { id: m[1].toLowerCase(), hint: 'channel' }
      if ((m = /^\/(@[^/]+)/.exec(path)) || (m = /^\/(?:c|user)\/([^/]+)/.exec(path))) return { id: m[1].toLowerCase(), hint: 'channel' }
      return null
    }
  }
}

export function analyzeUrl(platform: PlatformKey, raw: string): UrlInfo {
  const s = raw.trim()
  if (!s) return { state: 'empty', message: '' }
  let u: URL
  try {
    u = new URL(s)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error()
  } catch {
    return { state: 'invalid', message: 'Format URL tidak valid. Gunakan URL lengkap yang diawali https://' }
  }
  const host = u.hostname.toLowerCase().replace(/^www\./, '')
  if (!hostIn(host, PLATFORM[platform].hosts)) {
    const other = PLATFORM_KEYS.find((k) => hostIn(host, PLATFORM[k].hosts))
    return {
      state: 'mismatch',
      message: other
        ? `Domain ${host} milik platform ${PLATFORM[other].label}, tidak cocok dengan ${PLATFORM[platform].label}.`
        : `Domain ${host} tidak dikenali sebagai domain ${PLATFORM[platform].label} (${PLATFORM[platform].hosts.join(', ')}).`,
    }
  }
  const hit = extract(platform, host, u.pathname, u.searchParams)
  if (!hit)
    return {
      state: 'unrecognized',
      message: 'Domain cocok, tetapi pola URL tidak dikenali. Ini tidak berarti URL salah — kasus tetap dapat disimpan untuk peninjauan manual. ID konten tidak dapat diekstrak, sehingga deteksi duplikasi tidak aktif.',
    }
  return {
    state: 'ok',
    message: `Pola URL dikenali. ID konten: ${hit.id}${hit.comment ? ` · ID komentar: ${hit.comment}` : ''} (hanya dari teks URL; keberadaan konten tidak diperiksa).`,
    contentId: hit.id,
    commentId: hit.comment,
    hint: hit.hint,
  }
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()

/** Kunci deteksi duplikasi: platform + ID konten. Komentar/live chat memakai identitas tambahan. null = tidak dapat ditentukan. */
export function contentKey(c: Pick<Case, 'platform' | 'contentType' | 'url' | 'parentUrl' | 'accountName' | 'handle' | 'text' | 'chatTime'>): string | null {
  const kind = kindOf(c.contentType)
  if (kind === 'comment' || kind === 'livechat') {
    const parent = analyzeUrl(c.platform, c.parentUrl).contentId
    if (!parent) return null
    const own = analyzeUrl(c.platform, c.url)
    const extra = own.commentId
      ? `id:${own.commentId}`
      : `${norm(c.handle || c.accountName)}|${norm(c.text).slice(0, 160)}|${kind === 'livechat' ? norm(c.chatTime) : ''}`
    return `${c.platform}|${kind}|${parent}|${extra}`
  }
  const id = analyzeUrl(c.platform, c.url).contentId
  return id ? `${c.platform}|${kind}|${id}` : null
}
