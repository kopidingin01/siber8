import { useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { ANALYSTS, DEMO_BANNER, MAX_FILE_LABEL, ROLE_LABEL } from '../constants'
import { fmtSize } from '../lib/time'
import { useStore } from '../store'
import type { Role } from '../types'
import { Confirm, Field, Notice, Panel } from '../ui'

const ROLE_HELP: Record<Role, string> = {
  analis: 'Membuat/mengubah kasus dan bukti, mengajukan ke review, menyimulasikan pengiriman.',
  reviewer: 'Menyetujui, mengembalikan, meminta bukti tambahan, atau menutup — wajib menulis alasan.',
  admin: 'Semua aksi di atas ditambah Reset Data Demo.',
}

export default function Settings() {
  const { role, setRole, analyst, setAnalyst, linksActive, setLinksActive, cases, activity, policies, resetDemo, notify } = useStore()
  const [confirm, setConfirm] = useState(false)
  const [est, setEst] = useState('')
  useEffect(() => {
    void navigator.storage?.estimate?.().then((e) => setEst(`${fmtSize(e.usage ?? 0)} dipakai dari kuota ±${fmtSize(e.quota ?? 0)}`)).catch(() => setEst('tidak tersedia'))
  }, [cases])
  const evCount = cases.reduce((n, c) => n + c.evidence.length, 0)

  return (
    <>
      <div className="pagehead"><h1>Pengaturan Demo</h1><p>Pengaturan ini hanya untuk demonstrasi di browser lokal.</p></div>
      <div className="grid2">
        <Panel title="Peran demo">
          <Notice tone="yellow">Pergantian peran hanya demonstrasi alur kerja — <b>bukan autentikasi atau kontrol akses sungguhan</b>. Siapa pun dapat mengganti peran.</Notice>
          <div className="radios">{(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
            <label key={r} className={`radio${role === r ? ' on' : ''}`}><input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} /><span><b>{ROLE_LABEL[r]}</b><small>{ROLE_HELP[r]}</small></span></label>
          ))}</div>
          <Field label="Nama demo (tercatat di riwayat & keputusan)"><input list="an" value={analyst} onChange={(e) => setAnalyst(e.target.value)} /><datalist id="an">{ANALYSTS.map((a) => <option key={a} value={a} />)}</datalist></Field>
        </Panel>

        <Panel title="URL & tautan">
          <label className="chk"><input type="checkbox" checked={linksActive} onChange={(e) => setLinksActive(e.target.checked)} />Jadikan URL kasus buatan sendiri dapat diklik</label>
          <p className="muted sm">Bawaan: nonaktif. URL selalu disimpan sebagai teks referensi; aplikasi tidak mengakses, men-scrape, atau mengunduh konten. URL contoh (data sintetis) tidak pernah dijadikan tautan. Tautan diberi rel=noopener noreferrer.</p>
          <h4 className="subh">Lampiran</h4>
          <p className="sm">PNG, JPG, PDF · maks. {MAX_FILE_LABEL} per berkas · tipe diperiksa dari byte awal berkas · SHA-256 dihitung dari byte berkas asli (Web Crypto).</p>
        </Panel>

        <Panel title="Penyimpanan lokal">
          <dl className="dl"><dt>Kasus</dt><dd>{cases.length}</dd><dt>Lampiran</dt><dd>{evCount}</dd><dt>Entri riwayat</dt><dd>{activity.length}</dd><dt>Entri kebijakan</dt><dd>{policies.length} ({policies.filter((p) => p.verify === 'terverifikasi').length} terverifikasi)</dd><dt>Penggunaan browser</dt><dd>{est || '…'}</dd></dl>
          <Notice tone="yellow">Data disimpan di IndexedDB browser ini. Penyimpanan browser dapat terhapus (mis. bersihkan data situs, mode privat, atau kebijakan browser). Prototipe ini <b>belum ditujukan untuk menyimpan bukti operasional sensitif</b> — gunakan data sintetis.</Notice>
          <button className="btn danger" disabled={role !== 'admin'} title={role !== 'admin' ? 'Ganti ke peran Administrator demo untuk mereset' : ''} onClick={() => setConfirm(true)}><RotateCcw size={15} />Reset Data Demo</button>
          {role !== 'admin' && <p className="muted sm">Reset hanya untuk peran Administrator demo (simulasi).</p>}
        </Panel>

        <Panel title="Fitur nyata vs simulasi">
          <table className="tbl mini"><thead><tr><th>Berjalan nyata (lokal)</th><th>Simulasi / batasan</th></tr></thead><tbody><tr>
            <td><ul className="tight"><li>Buat/ubah kasus, tersimpan di IndexedDB</li><li>Validasi format URL &amp; domain; deteksi duplikasi dari teks URL</li><li>Segmen waktu video + validasi HH:MM:SS/durasi</li><li>Unggah bukti + <b>SHA-256 dihitung dari byte</b>, verifikasi ulang</li><li>Pencarian, filter, statistik dari data tersimpan</li><li>Alur review, alasan wajib, kembali ke review saat bukti/penilaian berubah</li><li>Penyusun laporan; salin, TXT, JSON, cetak/PDF browser</li></ul></td>
            <td><ul className="tight"><li><b>Pengiriman laporan &amp; respons platform: simulasi</b></li><li>Peran &amp; “login”: demonstrasi, bukan autentikasi</li><li>Riwayat: lokal, bukan audit log tahan manipulasi</li><li>Kasus contoh: sintetis, URL tidak aktif</li><li>Kebijakan: belum diverifikasi sampai Anda memeriksa sumber resmi</li><li>Tidak ada: scraping, unduh/putar video, pelaporan massal, multi-akun, pengulangan otomatis, bypass CAPTCHA, API pelaporan, backend, AI eksternal</li></ul></td>
          </tr></tbody></table>
        </Panel>
      </div>
      <p className="muted sm">{DEMO_BANNER} Aplikasi tidak dapat menghapus konten dan tidak menjamin takedown; keputusan sepenuhnya milik platform.</p>
      {confirm && (
        <Confirm title="Reset Data Demo?" danger confirmLabel="Ya, reset semua data" onClose={() => setConfirm(false)} onConfirm={() => { void resetDemo().then(() => notify('Data demo direset.')) }}>
          <p>Semua kasus, lampiran, riwayat, dan verifikasi kebijakan di browser ini akan <b>dihapus</b> lalu diganti 12 kasus sintetis awal. Tindakan ini tidak dapat dibatalkan.</p>
        </Confirm>
      )}
    </>
  )
}
