/** Pembungkus IndexedDB minimal (tanpa dependensi). Semua data hanya ada di browser ini. */
const NAME = 'socialguard-demo'
export type Store = 'cases' | 'files' | 'activity' | 'policies'

let dbp: Promise<IDBDatabase> | null = null
const open = () =>
  (dbp ??= new Promise((res, rej) => {
    if (!('indexedDB' in globalThis)) return rej(new Error('IndexedDB tidak tersedia di browser ini.'))
    const r = indexedDB.open(NAME, 1)
    r.onupgradeneeded = () => {
      const d = r.result
      d.createObjectStore('cases', { keyPath: 'id' })
      d.createObjectStore('files')
      d.createObjectStore('activity', { keyPath: 'id' })
      d.createObjectStore('policies', { keyPath: 'id' })
    }
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error ?? new Error('Gagal membuka IndexedDB.'))
  }))

async function run<T>(store: Store, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest | void): Promise<T> {
  const db = await open()
  return new Promise<T>((res, rej) => {
    const t = db.transaction(store, mode)
    const req = fn(t.objectStore(store))
    t.oncomplete = () => res((req ? req.result : undefined) as T)
    t.onerror = t.onabort = () => rej(t.error ?? new Error('Transaksi IndexedDB gagal.'))
  })
}

export const idb = {
  all: <T>(s: Store) => run<T[]>(s, 'readonly', (o) => o.getAll()),
  get: <T>(s: Store, key: string) => run<T | undefined>(s, 'readonly', (o) => o.get(key)),
  put: (s: Store, value: unknown, key?: string) => run<void>(s, 'readwrite', (o) => (key === undefined ? o.put(value) : o.put(value, key))),
  putMany: (s: Store, items: [unknown, string?][]) =>
    run<void>(s, 'readwrite', (o) => {
      items.forEach(([v, k]) => (k === undefined ? o.put(v) : o.put(v, k)))
    }),
  del: (s: Store, key: string) => run<void>(s, 'readwrite', (o) => o.delete(key)),
  clear: (s: Store) => run<void>(s, 'readwrite', (o) => o.clear()),
}
