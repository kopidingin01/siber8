/** SHA-256 dihitung dari byte berkas sebenarnya (Web Crypto). Tidak ada nilai buatan. */
export async function sha256Hex(blob: Blob): Promise<string> {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('Web Crypto tidak tersedia (butuh konteks aman: buka lewat http://127.0.0.1 atau localhost).')
  const digest = await subtle.digest('SHA-256', await blob.arrayBuffer())
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Deteksi jenis berkas dari magic bytes, bukan hanya ekstensi/MIME yang diklaim browser. */
export async function sniffMime(blob: Blob): Promise<'image/png' | 'image/jpeg' | 'application/pdf' | null> {
  const h = new Uint8Array(await blob.slice(0, 5).arrayBuffer())
  if (h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47) return 'image/png'
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return 'image/jpeg'
  if (h[0] === 0x25 && h[1] === 0x50 && h[2] === 0x44 && h[3] === 0x46) return 'application/pdf'
  return null
}
