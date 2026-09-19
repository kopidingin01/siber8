# SOCIALGUARD — Social Media Reporting & Review

> **MODE DEMO — Tidak mengirim laporan ke platform.**

Prototipe interaktif konsol analis untuk mencatat konten media sosial, mengelola bukti, menilai *dugaan* pelanggaran kebijakan platform, menyusun draf laporan, dan mencatat hasil peninjauan. Platform: **X, Threads, TikTok, Instagram, Facebook, YouTube**.

**Ini GUI berbasis browser lokal, bukan aplikasi Windows `.exe`.** Anda menjalankan server pengembangan lokal, lalu membuka alamat `http://127.0.0.1:5173` di browser (Chrome, Edge, Firefox, Chromium di Kali). Tanpa backend, tanpa akun media sosial, tanpa API key, tanpa layanan AI eksternal.

Aplikasi **tidak** menghapus konten, **tidak** menjamin takedown, dan tidak punya fitur pelaporan massal, multi-akun, pengulangan otomatis, bypass CAPTCHA, scraping, pengunduhan video, atau integrasi API pelaporan. Kritik, satire, dan opini negatif bukan otomatis pelanggaran — salah satu hasil penilaian adalah *"Tidak ditemukan dasar pelaporan"*.

---

## 1. Prasyarat

| Kebutuhan | Versi |
|---|---|
| Node.js | **22.12 atau lebih baru** (disarankan LTS 22/24). Minimal 20.19 untuk menjalankan/membangun aplikasi; tes memakai Vitest yang meminta Node ≥ 22.12 |
| npm | ikut Node.js |
| Browser | Chrome/Edge/Firefox/Chromium versi terbaru (perlu IndexedDB dan Web Crypto) |
| Internet | Hanya untuk `npm install` pertama dan untuk membuka sumber kebijakan resmi. **Setelah dependensi terpasang, fitur demo utama berjalan tanpa internet.** |

Buka aplikasi lewat `http://127.0.0.1:5173` atau `http://localhost:5173` (konteks aman, dibutuhkan Web Crypto untuk SHA-256). Jangan buka lewat IP jaringan lain.

## 2. Instalasi & menjalankan — Kali Linux (Terminal)

```bash
# 1) Pasang Node.js. Paket apt Kali bisa lebih lama dari 20.19 — cek dulu:
node -v
# Jika belum ada / terlalu lama, pakai nvm (tanpa sudo):
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
source ~/.bashrc
nvm install 22

# 2) Masuk ke folder proyek lalu pasang dependensi (butuh internet)
cd socialguard
npm install

# 3) Jalankan (hanya mendengarkan 127.0.0.1)
npm run dev
```

Buka <http://127.0.0.1:5173>. Hentikan dengan `Ctrl+C`.

Versi produksi (statis, ikut CSP ketat):

```bash
npm run build
npm run preview      # http://127.0.0.1:4173
```

## 3. Instalasi & menjalankan — Windows (PowerShell)

```powershell
# 1) Pasang Node.js LTS (https://nodejs.org) atau: winget install OpenJS.NodeJS.LTS
node -v

# 2) Masuk ke folder proyek lalu pasang dependensi (butuh internet)
cd .\socialguard
npm install

# 3) Jalankan (hanya mendengarkan 127.0.0.1)
npm run dev
```

Buka <http://127.0.0.1:5173>. Hentikan dengan `Ctrl+C`.

Jika PowerShell menolak menjalankan `npm` (*"running scripts is disabled"*), izinkan hanya untuk sesi ini:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Perintah lain (Kali maupun Windows): `npm test` (tes unit logika inti), `npm run typecheck`, `npm run build`.

> **Keamanan jaringan:** `vite.config.ts` mengunci `host: '127.0.0.1'`. Jangan mengubahnya menjadi `0.0.0.0` / `--host` kecuali Anda paham bahwa aplikasi lalu dapat diakses dari jaringan.

## 4. Struktur folder

```
socialguard/
├── index.html
├── package.json · tsconfig.json · vite.config.ts
└── src/
    ├── main.tsx · App.tsx · router.tsx     # shell, sidebar, router hash
    ├── store.tsx                           # state + persistensi IndexedDB + log aktivitas
    ├── types.ts · constants.ts             # model data, label Indonesia
    ├── ui.tsx · styles.css                 # komponen bersama, CSS lokal (tema gelap navy)
    ├── lib/
    │   ├── db.ts          # pembungkus IndexedDB
    │   ├── hash.ts        # SHA-256 (Web Crypto) + deteksi tipe berkas dari magic bytes
    │   ├── evidence.ts    # validasi ukuran/tipe, ID bukti, salinan tersamarkan
    │   ├── url.ts         # validasi URL/domain, ekstraksi ID konten, kunci duplikasi
    │   ├── time.ts        # validasi segmen HH:MM:SS & durasi
    │   ├── workflow.ts    # transisi status, peran, syarat kesiapan review
    │   ├── report.ts      # penyusun laporan TXT/JSON
    │   ├── policies.ts    # katalog kebijakan (semua "Belum diverifikasi")
    │   ├── seed.ts        # 12 kasus sintetis + placeholder PNG
    │   └── core.test.ts   # tes unit
    ├── components/        # tab Bukti/Penilaian/Ringkasan, panel laporan, alur kerja, unggah, filter
    └── pages/             # Dashboard, Daftar Kasus, Kasus Baru/Ubah, Detail, Kebijakan, Laporan, Riwayat, Pengaturan
```

## 5. Fitur nyata vs simulasi

| Berjalan **nyata** (lokal di browser) | **Simulasi / demonstrasi** |
|---|---|
| Buat & ubah kasus; tersimpan di IndexedDB, bertahan setelah reload | **Pengiriman laporan dan respons platform** (tombol *Simulasikan Pengiriman*; semua hasil berlabel `SIMULASI`) |
| Validasi format URL & kecocokan domain (X, Threads, TikTok, Instagram, Facebook, YouTube termasuk `watch`, `youtu.be`, `shorts`, `live`); pola tak dikenal tetap boleh ditinjau manual | Peran Analis/Reviewer/Administrator: hanya demonstrasi alur, **bukan autentikasi** atau kontrol akses |
| Deteksi duplikasi dari platform + ID konten; komentar/live chat memakai identitas tambahan (induk + akun + teks) | Riwayat aktivitas: lokal, **bukan audit log tahan manipulasi** |
| Segmen waktu video + validasi HH:MM:SS, selesai ≥ mulai, ≤ durasi | Pratinjau video: **placeholder**; tidak ada pemutaran/pemuatan konten eksternal |
| Unggah PNG/JPG/PDF (maks. 10 MB, tipe dicek dari byte awal) + **SHA-256 dihitung dari byte berkas asli**, verifikasi ulang hash, salinan tersamarkan terpisah dari berkas asli | 12 kasus contoh: sintetis; URL berlabel contoh dan tidak pernah dijadikan tautan; placeholder PNG digambar aplikasi (hash-nya dihitung nyata dari PNG tersebut) |
| Pencarian & filter (platform, jenis, status, prioritas, tanggal, analis); statistik dan grafik dihitung dari data tersimpan | Katalog kebijakan: **belum diverifikasi** sampai analis memeriksa sumber resmi dan mengisinya sendiri |
| Alur review dengan alasan wajib; perubahan bukti/penilaian setelah persetujuan mengembalikan kasus ke *Menunggu review* | |
| Penyusun laporan: pratinjau, edit, salin, unduh TXT, ekspor JSON, cetak/simpan PDF lewat dialog browser | |
| Reset Data Demo | |

Tidak ada sama sekali: scraping, unduh video, pemutaran otomatis, pelaporan massal, multi-akun, pengulangan laporan, bypass CAPTCHA, API pelaporan, backend, AI/skor keyakinan/probabilitas takedown.

## 6. Alur status & peran

```
Draf → Penilaian → Menunggu review → Siap dilaporkan → Terkirim simulasi → Hasil simulasi
                        │
                        ├─ Perlu bukti tambahan ─┐
                        ├─ Dikembalikan          ├─→ kembali ke Penilaian
                        └─ Ditutup tanpa pelaporan (dapat dibuka kembali)
```

- **Analis**: membuat/mengubah kasus, bukti, penilaian; mengajukan ke review; menyimulasikan pengiriman.
- **Reviewer**: menyetujui, mengembalikan, meminta bukti tambahan, atau menutup — **alasan wajib** (≥ 10 karakter). Persetujuan hanya untuk penilaian *"didukung bukti"*.
- **Administrator demo**: semua aksi + Reset Data Demo.
- Mengubah bukti, segmen, atau penilaian pada kasus yang sudah disetujui/terkirim mengembalikannya ke *Menunggu review* dan membatalkan persetujuan serta status simulasi.
- Hasil simulasi: *Menunggu respons, Memerlukan informasi tambahan, Tidak diambil tindakan, Konten dibatasi, Konten dihapus* — status internal demo, bukan istilah resmi platform mana pun.

Penilaian analis: *Dugaan pelanggaran didukung bukti · Perlu peninjauan tambahan · Bukti belum cukup · Tidak ditemukan dasar pelaporan*. **Prioritas penanganan** (Tinggi/Sedang/Rendah) terpisah dari kekuatan bukti. Fakta yang diamati, interpretasi analis, informasi yang belum diketahui, dan keputusan reviewer ditampilkan dalam empat blok terpisah.

## 7. Data contoh (12 kasus sintetis, semua nama & URL fiktif)

| # | Platform | Kasus | Status akhir contoh |
|---|---|---|---|
| 1 | X | Dugaan penyamaran layanan pelanggan (profil) | Menunggu review |
| 2 | X | Kritik terhadap layanan tanpa dasar pelaporan | Ditutup |
| 3 | Threads | Balasan merendahkan, perlu konteks | Perlu bukti tambahan |
| 4 | Threads | Hadiah palsu, tautan `example.invalid` (phishing) | Siap dilaporkan |
| 5 | TikTok | Dokumen identitas fiktif (bukti asli + salinan tersamarkan) | Hasil simulasi: dibatasi |
| 6 | TikTok | Komentar "cek profil", bukti belum cukup | Draf |
| 7 | Instagram | Reel undian dengan biaya admin | Terkirim simulasi (menunggu) |
| 8 | Instagram | Akun menyerupai figur publik fiktif (parodi belum jelas) | Penilaian |
| 9 | Facebook | Data pribadi di grup (disamarkan) | Hasil simulasi: tidak diambil tindakan |
| 10 | Facebook | Komentar menuduh, fakta & interpretasi tercampur | Dikembalikan |
| 11 | YouTube | Video "gandakan saldo": 2 segmen waktu, transkrip sintetis, 2 screenshot placeholder | Menunggu review |
| 12 | YouTube | Komentar kritis pada video, tidak ditemukan dasar pelaporan | Ditutup |

Hanya satu kasus berakhir "Konten dibatasi" dan tidak ada yang berakhir "Konten dihapus" — sengaja, agar demo tidak menyiratkan hasil pasti.

## 8. Referensi kebijakan — apa yang sengaja *tidak* diklaim

Katalog memuat 55 entri: X, Threads, TikTok, Instagram, Facebook (masing-masing 9 area topik) dan YouTube (10 entri dengan jalur Community Guidelines, Privasi, Hak cipta, Penyamaran, Lainnya, dan tingkat kanal). Titik awal sumber:

- X: <https://help.x.com/en/rules-and-policies/x-rules>
- Meta (Facebook/Instagram/Threads): <https://transparency.meta.com/policies/community-standards/>
- TikTok: <https://www.tiktok.com/community-guidelines/en/>
- YouTube: <https://www.youtube.com/howyoutubeworks/policies/community-guidelines/> dan <https://support.google.com/youtube/>

**Semua entri berstatus "Belum diverifikasi".** Ringkasan hanyalah label orientasi internal — bukan kutipan atau parafrase kebijakan. Tidak ada nomor klausul, kutipan, atau tanggal periksa yang dikarang. Cakupan Facebook, Instagram, dan Threads dipisahkan dan masing-masing ditandai perlu diverifikasi terpisah. Untuk memverifikasi: buka sumber resmi (perlu internet), baca, lalu klik *Tandai terverifikasi* dan tulis sendiri klausul, tanggal, dan pemeriksa. Penanda `[BELUM DIVERIFIKASI]` selalu tetap muncul di laporan dan tidak dapat dihapus saat ekspor. Jalur hak kekayaan intelektual menyediakan kolom **kapasitas pelapor** (pemilik hak / perwakilan berwenang) dan memberi peringatan bila bukan keduanya.

## 9. Keamanan dasar & batasan

- Semua input pengguna dirender sebagai teks biasa (React tidak menjalankan HTML/JavaScript dari konten; tidak ada `dangerouslySetInnerHTML`). Build produksi menyertakan Content-Security-Policy ketat.
- URL hanya disimpan sebagai teks referensi. Tautan aktif hanya jika diaktifkan di *Pengaturan Demo*, dan tidak pernah untuk URL contoh.
- Tidak menyimpan kata sandi, cookie sesi, atau token akun media sosial.
- Hash SHA-256 membantu mendeteksi perubahan berkas sejak pencatatan, **tetapi tidak membuktikan kebenaran isi atau identitas pembuat konten**.
- Penyimpanan browser (IndexedDB) dapat terhapus (bersihkan data situs, mode privat, kebijakan browser). **Prototipe ini belum ditujukan untuk menyimpan bukti operasional sensitif** — gunakan data sintetis.
- Riwayat aktivitas belum merupakan audit log tahan manipulasi.

## 10. Status pemeriksaan (jujur)

Sudah dijalankan pada pengembangan ini (Windows 11, Node 24, browser bawaan Claude desktop):

- `npm run build` (typecheck TypeScript strict + build Vite): berhasil.
- `npm test`: 12 tes unit lulus (SHA-256 vs vektor standar "abc", magic bytes, variasi URL YouTube, domain tidak cocok, deduplikasi komentar, validasi segmen, kesiapan review, alasan wajib, banner & penanda belum-diverifikasi tetap ada pada laporan).
- Uji alur di browser (dijalankan lewat skrip DOM pada dev server): buat kasus YouTube via formulir; peringatan domain tidak cocok; unggah PNG nyata dan hash cocok dengan perhitungan independen; berkas palsu (HTML bernama .png) ditolak; segmen valid/tidak valid; data bertahan setelah reload; alur Draf→Penilaian→Review→Siap→Terkirim simulasi→Hasil simulasi; alasan reviewer wajib; perubahan bukti setelah persetujuan mengembalikan ke review; deteksi duplikat; filter; verifikasi ulang hash; verifikasi kebijakan manual muncul di laporan; HTML pada input tampil sebagai teks; ekspor JSON (salinan tersamarkan jadi bawaan, isi base64 cocok dengan hash); Reset Data Demo dengan konfirmasi; tidak ada overflow horizontal pada 1366×768 dan 1920×1080 (diukur, bukan hanya dilihat).

**Belum dijalankan / tidak dapat diverifikasi di sini:**

- Belum dijalankan di Kali Linux; petunjuk Kali disusun dari perilaku standar Node/npm.
- Dialog cetak/Simpan PDF browser (`window.print`) dan CSS cetak belum dicoba secara langsung; pengunduhan berkas TXT/JSON diuji pada tingkat pembuatan Blob, bukan lewat dialog simpan browser.
- Belum diuji di Firefox/Safari; belum ada uji aksesibilitas dengan pembaca layar (atribut ARIA dan status berikon+teks sudah ditambahkan).
- Tidak ada tes E2E otomatis yang tersimpan di repositori (pemeriksaan alur di atas dilakukan manual lewat skrip sekali pakai).
- Kebijakan platform tidak diverifikasi terhadap sumber resmi (lihat bagian 8).
