import { useEffect, useState, type ReactNode } from 'react'

/** Router berbasis hash (#/kasus/SG-2026-0001?tab=bukti) — tanpa dependensi dan tanpa konfigurasi server. */
export function useRoute() {
  const read = () => {
    const [path, qs = ''] = (location.hash.slice(1) || '/').split('?')
    return { path, query: new URLSearchParams(qs), segs: path.split('/').filter(Boolean) }
  }
  const [r, setR] = useState(read)
  useEffect(() => {
    const f = () => setR(read())
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  return r
}

export const go = (to: string) => { location.hash = to }

export const Link = ({ to, children, className, title }: { to: string; children: ReactNode; className?: string; title?: string }) => (
  <a href={`#${to}`} className={className} title={title}>{children}</a>
)
