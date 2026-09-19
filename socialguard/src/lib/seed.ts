import type { Activity, Assessment, Case, ContentType, Evidence, PlatformKey, ReviewRec, SimOutcome, Status } from '../types'
import { blankAssessment, blankCase } from './blank'
import { buildEvidence } from './evidence'
import { sha256Hex } from './hash'
import { seedPolicies } from './policies'
import { contentKey } from './url'
import { OUTCOME_LABEL, ROLE_LABEL, STATUS_LABEL } from '../constants'

/** Semua data di bawah SINTETIS: nama, akun, dan URL fiktif. Tidak merujuk orang atau kejadian nyata. */

const SRC = 'Data sintetis demo (placeholder)'
const A1 = 'Sari Analis (demo)'
const A2 = 'Bima Analis (demo)'
const REV = 'Reviewer Demo'

/** PNG placeholder digambar lewat canvas; hash dihitung dari byte PNG yang dihasilkan. */
async function placeholderPng(label: string): Promise<Blob> {
  const c = document.createElement('canvas')
  c.width = 800
  c.height = 450
  const g = c.getContext('2d')!
  g.fillStyle = '#1b2740'
  g.fillRect(0, 0, 800, 450)
  g.strokeStyle = '#4c8dff'
  g.setLineDash([10, 8])
  g.lineWidth = 2
  g.strokeRect(20, 20, 760, 410)
  g.fillStyle = '#c9d4ee'
  g.textAlign = 'center'
  g.font = 'bold 30px sans-serif'
  g.fillText('PLACEHOLDER SINTETIS', 400, 190)
  g.font = '20px sans-serif'
  g.fillText(label, 400, 235)
  g.fillStyle = '#9aa8c4'
  g.fillText('Bukan tangkapan layar konten nyata', 400, 275)
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Gagal membuat PNG'))), 'image/png'))
}

interface Def {
  platform: PlatformKey
  type: ContentType
  title: string
  status: Status
  day: number
  analyst?: string
  priority?: Case['priority']
  category: Case['category']
  c: Partial<Case>
  a: Partial<Assessment>
  ev: { label: string; note: string; redacted?: { label: string; note: string } }[]
  review?: Omit<ReviewRec, 'reviewer' | 'at'>
  outcome?: SimOutcome
}

const DEFS: Def[] = [
  {
    platform: 'x', type: 'profile', title: 'Akun diduga menyamar sebagai layanan pelanggan "Bank Nusantara Contoh"', status: 'review', day: 3, priority: 'tinggi', category: 'penyamaran',
    c: {
      url: 'https://x.com/contoh_bnusa_cs', accountName: 'Bank Nusantara Contoh CS', handle: '@contoh_bnusa_cs',
      text: 'Bio: "Layanan pelanggan resmi Bank Nusantara Contoh. DM kami untuk verifikasi rekening."',
      context: 'Entitas "Bank Nusantara Contoh" adalah organisasi fiktif. Akun resmi fiktifnya (@bnusa_contoh_resmi) tercatat pada materi contoh.',
      initialReason: 'Nama tampilan dan foto profil meniru identitas organisasi, dan akun mengajak pengguna mengirim pesan langsung.',
    },
    a: {
      verdict: 'didukung', policyIds: ['x-penyamaran'], contextSufficient: 'ya',
      facts: 'Nama tampilan memuat "Bank Nusantara Contoh CS". Bio menyebut "layanan pelanggan resmi". Akun tidak memiliki tanda verifikasi pada tangkapan layar. Bio mengajak pengguna mengirim DM.',
      interpretation: 'Analis menduga akun meniru identitas organisasi dan dapat menyesatkan pengguna. Ini dugaan; keputusan ada pada platform.',
      unknowns: 'Belum diketahui apakah ada pernyataan parodi/fan account di bagian lain profil. Usia akun belum tercatat.',
      ruleExplanation: 'Elemen yang dinilai: nama tampilan dan bio yang menyatakan diri sebagai layanan resmi. Klausul persisnya harus diperiksa pada X Rules (belum diverifikasi).',
    },
    ev: [{ label: 'Tangkapan layar profil', note: 'Profil pada saat observasi.' }],
  },
  {
    platform: 'x', type: 'post', title: 'Kritik pelanggan terhadap layanan ekspedisi "KirimCepat Contoh"', status: 'closed', day: 4, priority: 'rendah', category: 'lainnya',
    c: {
      url: 'https://x.com/contoh_pelanggan_01/status/1000000000000000002', accountName: 'Pelanggan Contoh 01', handle: '@contoh_pelanggan_01',
      text: 'Paket saya telat 5 hari lagi. Layanan KirimCepat Contoh makin buruk, tidak akan pakai lagi.',
      context: 'Ulasan konsumen atas layanan perusahaan fiktif. Tidak menyebut individu tertentu.',
      initialReason: 'Bernada keras terhadap perusahaan; dicatat untuk memastikan tidak ada unsur pelecehan.',
    },
    a: {
      verdict: 'tidak_ada', exceptions: ['kritik'], contextSufficient: 'ya',
      exceptionExplanation: 'Kritik atas kualitas layanan tanpa serangan pada individu, ancaman, atau data pribadi; tidak ada aturan yang tampak relevan.',
      facts: 'Postingan berisi keluhan keterlambatan pengiriman dan pernyataan berhenti memakai layanan. Tidak ada nama individu, ancaman, atau hinaan personal.',
      interpretation: 'Opini negatif tentang layanan komersial; tidak tampak memenuhi dasar pelaporan.',
      unknowns: 'Tidak ada informasi krusial yang kurang.',
    },
    ev: [{ label: 'Tangkapan layar postingan', note: 'Postingan utuh.' }],
    review: { decision: 'tutup', reason: 'Kritik terhadap layanan tanpa dasar pelaporan. Tidak ada elemen yang dikaitkan dengan aturan platform. Ditutup tanpa pelaporan.' },
  },
  {
    platform: 'threads', type: 'reply', title: 'Balasan bernada merendahkan pada utas diskusi (perlu konteks)', status: 'needs_evidence', day: 5, priority: 'sedang', category: 'pelecehan', analyst: A2,
    c: {
      url: 'https://www.threads.net/@contoh_pembalas/post/CxContoh002', parentUrl: 'https://www.threads.net/@contoh_penulis/post/CxContoh001',
      accountName: 'Pembalas Contoh', handle: '@contoh_pembalas',
      text: 'Kamu memang tidak pernah belajar. Berhenti menulis, tidak ada yang mau baca.',
      replyContext: 'Balasan langsung pada postingan penulis. Riwayat utas sebelumnya belum tercatat.',
      context: 'Kemungkinan bagian dari perdebatan berkelanjutan antara dua akun fiktif.',
      initialReason: 'Bernada merendahkan dan menyerang pribadi, namun belum jelas apakah ada pola berulang.',
    },
    a: {
      verdict: 'tinjau', policyIds: ['threads-pelecehan'], contextSufficient: 'belum',
      facts: 'Balasan berisi kalimat merendahkan yang ditujukan langsung kepada penulis postingan.',
      interpretation: 'Dapat masuk kategori pelecehan bila terbukti berulang atau menargetkan; saat ini belum cukup konteks.',
      unknowns: 'Riwayat utas sebelumnya; apakah ada balasan berulang dari akun yang sama; apakah kedua akun saling kenal.',
    },
    ev: [{ label: 'Tangkapan layar balasan', note: 'Hanya balasan terlihat; utas induk belum ditangkap.' }],
    review: { decision: 'bukti_tambahan', reason: 'Tambahkan tangkapan layar utas induk dan riwayat balasan dari akun yang sama sebelum penilaian dilanjutkan.' },
  },
  {
    platform: 'threads', type: 'post', title: 'Postingan hadiah palsu dengan tautan example.invalid (dugaan phishing)', status: 'ready', day: 6, priority: 'tinggi', category: 'penipuan', analyst: A2,
    c: {
      url: 'https://www.threads.net/@contoh_promo/post/CxContoh003', accountName: 'Promo Contoh', handle: '@contoh_promo',
      text: 'SELAMAT! Anda terpilih menerima saldo Rp5.000.000. Klaim di https://klaim-hadiah.example.invalid/nusa sebelum 23.59 dan masukkan PIN Anda.',
      context: 'Domain example.invalid tidak dapat di-resolve (contoh sintetis). Tidak ada tautan aktif dalam data ini.',
      initialReason: 'Menjanjikan hadiah dan meminta PIN melalui tautan eksternal.',
    },
    a: {
      verdict: 'didukung', policyIds: ['threads-penipuan'], contextSufficient: 'ya',
      facts: 'Postingan menjanjikan saldo Rp5.000.000, memuat tautan ke domain klaim-hadiah.example.invalid, dan meminta pengguna memasukkan PIN.',
      interpretation: 'Pola menyerupai upaya phishing (imbalan tak wajar + permintaan kredensial). Dugaan analis.',
      unknowns: 'Belum diketahui apakah akun pernah mengunggah konten serupa.',
      ruleExplanation: 'Elemen yang dinilai: janji hadiah + permintaan PIN via tautan. Klausul harus diperiksa pada cakupan Threads (belum diverifikasi).',
    },
    ev: [{ label: 'Tangkapan layar postingan', note: 'Tautan tidak dibuka.' }],
    review: { decision: 'setuju', reason: 'Bukti dan penjelasan aturan memadai; permintaan PIN terdokumentasi. Disetujui untuk simulasi pengiriman.' },
  },
  {
    platform: 'tiktok', type: 'video', title: 'Video menampilkan dokumen identitas fiktif tanpa sensor', status: 'result', outcome: 'dibatasi', day: 7, priority: 'tinggi', category: 'pribadi',
    c: {
      url: 'https://www.tiktok.com/@contoh_kreator_01/video/7000000000000000005', accountName: 'Kreator Contoh 01', handle: '@contoh_kreator_01',
      duration: '00:00:45', transcriptSource: 'sintetis',
      text: 'Video 45 detik yang memperlihatkan dokumen berlabel "CONTOH" (data fiktif) dan menyebut alamat.',
      context: 'Seluruh data pada dokumen adalah data fiktif untuk demo.',
      initialReason: 'Dokumen identitas fiktif terlihat penuh dan alamat disebutkan.',
      segments: [{
        id: 'seg-5-1', start: '00:00:12', end: '00:00:20', evidenceIds: ['EV-0005-01', 'EV-0005-02'], category: 'pribadi', policyIds: ['tiktok-pribadi'],
        transcript: '"...ini nomor kartu identitasnya, 0000-0000-0000-0000, dan alamatnya di Jalan Contoh nomor nol..."',
        visual: 'Dokumen berlabel CONTOH terlihat penuh di depan kamera.',
        before: 'Kreator memperkenalkan topik "cek data orang".', after: 'Kreator beralih ke topik lain tanpa menyensor.',
      }],
    },
    a: {
      verdict: 'didukung', policyIds: ['tiktok-pribadi'], contextSufficient: 'ya', segmentIds: ['seg-5-1'],
      facts: 'Pada 00:00:12–00:00:20 dokumen berlabel CONTOH terlihat penuh dan nomor serta alamat dibacakan.',
      interpretation: 'Diduga mengungkap informasi pribadi pihak lain. Dugaan analis.',
      unknowns: 'Belum diketahui apakah pemilik dokumen memberi izin (belum ada informasi).',
      ruleExplanation: 'Elemen yang dinilai: penampilan dan pembacaan identitas + alamat. Klausul perlu diperiksa pada TikTok Community Guidelines (belum diverifikasi).',
    },
    ev: [{ label: 'Tangkapan layar 00:00:15 (asli)', note: 'Salinan asli; disimpan internal.', redacted: { label: 'Tangkapan layar 00:00:15 (disamarkan)', note: 'Data pada dokumen ditutup untuk laporan.' } }],
    review: { decision: 'setuju', reason: 'Segmen dan salinan tersamarkan tersedia; data pribadi tidak ikut dilampirkan pada laporan. Disetujui.' },
  },
  {
    platform: 'tiktok', type: 'comment', title: 'Komentar mengajak "cek profil" (bukti belum cukup)', status: 'draft', day: 8, priority: 'rendah', category: 'spam', analyst: A2,
    c: {
      url: '', parentUrl: 'https://www.tiktok.com/@contoh_kreator_02/video/7000000000000000006', accountName: 'Akun Bonus Contoh', handle: '@contoh_bonus_01',
      text: 'cek profil aku, ada bonus untuk kamu',
      replyContext: 'Komentar tingkat atas pada video kreator fiktif.', context: 'Hanya satu komentar teramati.',
      initialReason: 'Dicurigai bagian dari komentar promosi berulang.',
    },
    a: {
      verdict: 'belum_cukup', policyIds: ['tiktok-spam'], contextSufficient: 'belum',
      facts: 'Satu komentar mengajak pengguna membuka profil dengan iming-iming bonus.',
      interpretation: 'Belum dapat disimpulkan sebagai spam tanpa pola pengulangan.',
      unknowns: 'Apakah komentar serupa muncul di video lain; isi profil tujuan (tidak dibuka); usia akun.',
    },
    ev: [{ label: 'Tangkapan layar komentar', note: 'Satu komentar.' }],
  },
  {
    platform: 'instagram', type: 'reel', title: 'Reel undian hadiah motor dengan biaya admin (dugaan penipuan)', status: 'sent', outcome: 'menunggu', day: 9, priority: 'tinggi', category: 'penipuan',
    c: {
      url: 'https://www.instagram.com/reel/CContohReel07/', accountName: 'Undian Motor Contoh', handle: '@contoh_undian_motor',
      duration: '00:00:30', transcriptSource: 'sintetis',
      text: 'Reel 30 detik mengumumkan undian motor dan meminta biaya admin.',
      context: 'Akun dan undian fiktif. Tidak ada transaksi nyata.',
      initialReason: 'Hadiah bernilai besar dengan syarat transfer biaya di muka.',
      segments: [{
        id: 'seg-7-1', start: '00:00:05', end: '00:00:22', evidenceIds: ['EV-0007-01'], category: 'penipuan', policyIds: ['instagram-penipuan'],
        transcript: '"Transfer biaya admin seratus ribu dulu, hadiah motor dikirim besok."',
        visual: 'Teks layar menampilkan nomor rekening fiktif 000-000-000.',
        before: 'Pengumuman pemenang tanpa penjelasan mekanisme undian.', after: 'Ajakan membagikan reel dan mengirim bukti transfer.',
      }],
    },
    a: {
      verdict: 'didukung', policyIds: ['instagram-penipuan'], contextSufficient: 'ya', segmentIds: ['seg-7-1'],
      facts: 'Pada 00:00:05–00:00:22 penutur meminta biaya admin sebelum hadiah dikirim dan menampilkan nomor rekening.',
      interpretation: 'Pola meminta pembayaran di muka untuk hadiah menyerupai penipuan. Dugaan analis.',
      unknowns: 'Belum diketahui berapa banyak akun lain yang membagikan reel serupa.',
      ruleExplanation: 'Elemen: permintaan pembayaran di muka. Klausul harus diperiksa pada cakupan Instagram (belum diverifikasi).',
    },
    ev: [{ label: 'Tangkapan layar 00:00:12', note: 'Teks layar rekening fiktif.' }],
    review: { decision: 'setuju', reason: 'Segmen dan bukti jelas. Disetujui untuk simulasi pengiriman.' },
  },
  {
    platform: 'instagram', type: 'profile', title: 'Akun menyerupai figur publik fiktif "Dewi Kartika Contoh"', status: 'assessment', day: 10, priority: 'sedang', category: 'penyamaran', analyst: A2,
    c: {
      url: 'https://www.instagram.com/dewi.kartika.contoh_', accountName: 'Dewi Kartika Contoh', handle: '@dewi.kartika.contoh_',
      text: 'Bio: "Dewi Kartika Contoh ✨ kolaborasi: DM". Foto profil menyerupai figur publik fiktif.',
      context: 'Figur publik "Dewi Kartika Contoh" adalah tokoh fiktif. Akun resmi fiktifnya adalah @dewikartika_contoh.',
      initialReason: 'Nama dan foto menyerupai akun resmi; belum jelas apakah akun penggemar/parodi.',
    },
    a: {
      verdict: 'tinjau', policyIds: ['instagram-penyamaran'], exceptions: ['satire'], contextSufficient: 'sebagian',
      exceptionExplanation: 'Belum ada label "fan account" atau parodi pada bio, tetapi keterangan lain (highlight, unggahan lama) belum diperiksa. Perlu ditinjau apakah pengecualian parodi dapat berlaku menurut kebijakan Instagram (belum diverifikasi).',
      facts: 'Nama pengguna dan nama tampilan menyerupai akun resmi fiktif. Bio mengajak DM untuk kolaborasi.',
      interpretation: 'Mungkin penyamaran; mungkin akun penggemar. Belum dapat disimpulkan.',
      unknowns: 'Isi unggahan; usia akun; apakah ada pengungkapan parodi.',
    },
    ev: [{ label: 'Tangkapan layar profil', note: 'Bagian atas profil.' }],
  },
  {
    platform: 'facebook', type: 'post', title: 'Postingan grup warga memuat data pribadi (disamarkan pada laporan)', status: 'result', outcome: 'tidak_diambil', day: 11, priority: 'sedang', category: 'pribadi',
    c: {
      url: 'https://www.facebook.com/contoh.grup.warga/posts/1000000000009', accountName: 'Grup Warga Contoh', handle: 'contoh.grup.warga',
      text: 'Data warga bermasalah: Budi Contoh, NIK 0000000000000000 (data fiktif), alamat Jl. Contoh No. 0.',
      context: 'Nama, NIK, dan alamat seluruhnya fiktif. Postingan di grup fiktif.',
      initialReason: 'Nomor identitas dan alamat individu dipublikasikan di grup.',
    },
    a: {
      verdict: 'didukung', policyIds: ['facebook-pribadi'], contextSufficient: 'ya',
      facts: 'Postingan mencantumkan nama, nomor identitas, dan alamat seseorang beserta label "bermasalah".',
      interpretation: 'Diduga mengungkap informasi pribadi. Dugaan analis.',
      unknowns: 'Belum diketahui apakah individu tersebut memberi izin.',
      ruleExplanation: 'Elemen: nama + nomor identitas + alamat. Klausul harus diperiksa pada cakupan Facebook (belum diverifikasi).',
    },
    ev: [{ label: 'Tangkapan layar postingan (asli)', note: 'Salinan asli disimpan internal.', redacted: { label: 'Tangkapan layar postingan (disamarkan)', note: 'NIK dan alamat ditutup.' } }],
    review: { decision: 'setuju', reason: 'Salinan tersamarkan tersedia untuk lampiran laporan. Disetujui.' },
  },
  {
    platform: 'facebook', type: 'comment', title: 'Komentar menuduh "penipu" pada postingan halaman (perlu konteks)', status: 'returned', day: 12, priority: 'sedang', category: 'pelecehan',
    c: {
      url: 'https://www.facebook.com/contoh.halaman/posts/1000000000010?comment_id=1000000000110', parentUrl: 'https://www.facebook.com/contoh.halaman/posts/1000000000010',
      accountName: 'Komentator Contoh', handle: '',
      text: 'Dasar penipu, semua orang tahu kelakuanmu!',
      replyContext: 'Balasan atas komentar pemilik halaman.', context: 'Halaman fiktif; kemungkinan sengketa dagang antara dua pihak fiktif.',
      initialReason: 'Tuduhan personal bernada menyerang.',
    },
    a: {
      verdict: 'tinjau', policyIds: ['facebook-pelecehan'], contextSufficient: 'belum', exceptions: ['kritik'],
      exceptionExplanation: 'Mungkin ulasan/kritik atas transaksi; belum jelas apakah ditujukan pada individu atau usaha.',
      facts: 'Komentar menyebut lawan bicara "penipu" dan menyatakan "semua orang tahu".',
      interpretation: 'Sepertinya pelecehan, dan sepertinya ada sengketa dagang di baliknya.',
      unknowns: 'Isi transaksi yang disengketakan; tanggapan pihak lain.',
    },
    ev: [{ label: 'Tangkapan layar komentar', note: 'Komentar dan balasan langsung.' }],
    review: { decision: 'kembalikan', reason: 'Fakta dan interpretasi masih tercampur ("sepertinya"). Pisahkan keduanya dan lengkapi konteks utas sebelum diajukan ulang.' },
  },
  {
    platform: 'youtube', type: 'video', title: 'Video investasi "gandakan saldo" dengan klaim keuntungan pasti (dugaan penipuan)', status: 'review', day: 13, priority: 'tinggi', category: 'penipuan', analyst: A1,
    c: {
      url: 'https://www.youtube.com/watch?v=CONTOHvid11', accountName: 'Kanal Investasi Contoh', handle: '@investasi_contoh',
      duration: '00:14:32', transcriptSource: 'sintetis',
      text: 'Video 14:32 berjudul "Gandakan saldo 3x sehari, tanpa risiko" (judul sintetis).',
      context: 'Kanal dan skema fiktif. Penilaian hanya pada VIDEO ini, bukan pada seluruh kanal.',
      initialReason: 'Klaim keuntungan pasti dan ajakan setor dana melalui rekening pribadi.',
      segments: [
        {
          id: 'seg-11-1', start: '00:02:10', end: '00:02:48', evidenceIds: ['EV-0011-01'], category: 'penipuan', policyIds: ['youtube-cg-penipuan'],
          transcript: '"Setor satu juta hari ini, besok saldo menjadi tiga juta. Tidak ada risiko sama sekali."',
          visual: 'Grafik saldo naik dengan teks "PASTI UNTUNG 300%".',
          before: 'Pengantar tentang "rahasia investasi cepat".', after: 'Testimoni yang ditampilkan sebagai tangkapan layar chat.',
        },
        {
          id: 'seg-11-2', start: '00:09:05', end: '00:09:40', evidenceIds: ['EV-0011-02'], category: 'penipuan', policyIds: ['youtube-cg-penipuan'],
          transcript: '"Transfer ke rekening pribadi ini saja, jangan lewat aplikasi resmi supaya cepat."',
          visual: 'Layar menampilkan nomor rekening fiktif 000-000-000.',
          before: 'Penutur menyebut kuota peserta terbatas.', after: 'Ajakan bergabung grup pesan privat.',
        },
      ],
    },
    a: {
      verdict: 'didukung', policyIds: ['youtube-cg-penipuan'], ytTrack: 'community', contextSufficient: 'ya', segmentIds: ['seg-11-1', 'seg-11-2'], evidenceIds: ['EV-0011-01', 'EV-0011-02'],
      facts: 'Pada 00:02:10–00:02:48 penutur menjanjikan saldo menjadi tiga kali lipat tanpa risiko. Pada 00:09:05–00:09:40 penutur meminta transfer ke rekening pribadi dan menghindari aplikasi resmi.',
      interpretation: 'Klaim keuntungan pasti dan permintaan transfer ke rekening pribadi diduga mengarah pada penipuan finansial. Dugaan analis; kanal secara keseluruhan tidak dinilai.',
      unknowns: 'Video lain di kanal belum ditinjau; transkrip sintetis belum dibandingkan dengan audio asli.',
      ruleExplanation: 'Elemen: klaim keuntungan pasti (segmen 1) dan permintaan transfer pribadi (segmen 2). Klausul harus diperiksa pada Community Guidelines YouTube (belum diverifikasi).',
    },
    ev: [
      { label: 'Tangkapan layar 00:02:30', note: 'Segmen 1.' },
      { label: 'Tangkapan layar 00:09:20', note: 'Segmen 2.' },
    ],
  },
  {
    platform: 'youtube', type: 'comment', title: 'Komentar kritis pada video tutorial (ditutup: tidak ada dasar pelaporan)', status: 'closed', day: 14, priority: 'rendah', category: 'pelecehan', analyst: A1,
    c: {
      url: '', parentUrl: 'https://www.youtube.com/watch?v=CONTOHvid12', accountName: 'Penonton Contoh', handle: '@penonton_contoh',
      text: 'Materinya membosankan dan pembawaannya buruk. Unsubscribe.',
      replyContext: 'Komentar tingkat atas pada video tutorial fiktif.', context: 'Ulasan atas kualitas konten; tidak menyebut data pribadi atau ancaman.',
      initialReason: 'Bernada negatif terhadap kreator.',
    },
    a: {
      verdict: 'tidak_ada', ytTrack: 'community', exceptions: ['kritik'], contextSufficient: 'ya',
      exceptionExplanation: 'Kritik atas mutu video tanpa serangan personal berbasis atribut, ancaman, atau data pribadi. Tidak ada aturan yang tampak relevan.',
      facts: 'Komentar menyatakan materi membosankan dan pembawaan buruk, lalu menyatakan berhenti berlangganan.',
      interpretation: 'Opini negatif tentang konten, bukan pelecehan.',
      unknowns: 'Tidak ada.',
    },
    ev: [{ label: 'Tangkapan layar komentar', note: 'Komentar utuh.' }],
    review: { decision: 'tutup', reason: 'Kritik dan ketidaksetujuan bukan otomatis pelanggaran. Tidak ditemukan dasar pelaporan; ditutup tanpa pelaporan.' },
  },
]

const PATH: Record<Status, Status[]> = {
  draft: [], assessment: ['assessment'], review: ['assessment', 'review'], ready: ['assessment', 'review', 'ready'],
  sent: ['assessment', 'review', 'ready', 'sent'], result: ['assessment', 'review', 'ready', 'sent', 'result'],
  needs_evidence: ['assessment', 'review', 'needs_evidence'], returned: ['assessment', 'review', 'returned'],
  closed: ['assessment', 'review', 'closed'],
}

export async function buildSeed() {
  const cases: Case[] = []
  const files: [unknown, string][] = []
  const activity: Activity[] = []
  let aid = 0
  const log = (caseId: string, at: string, type: Activity['type'], actor: string, msg: string) =>
    activity.push({ id: `seed-${String(++aid).padStart(4, '0')}`, at, caseId, type, actor, msg })

  for (let i = 0; i < DEFS.length; i++) {
    const d = DEFS[i]
    const seq = i + 1
    const id = `SG-2026-${String(seq).padStart(4, '0')}`
    const analyst = d.analyst ?? A1
    const base = blankCase(id, seq, analyst)
    const stamp = (h: number) => `2026-09-${String(d.day).padStart(2, '0')}T${String(2 + h).padStart(2, '0')}:00:00.000Z`
    const k = { ...base, ...d.c }
    const cs: Case = {
      ...k, sample: true, title: d.title, platform: d.platform, contentType: d.type, category: d.category, priority: d.priority ?? 'sedang', status: d.status,
      analyst, observedAt: `2026-09-${String(d.day).padStart(2, '0')}T09:30`, publishedAt: '', timezone: 'Asia/Jakarta (WIB)',
      assessment: { ...blankAssessment(), ...d.a }, evidence: [], contentKey: null,
      createdAt: stamp(0), updatedAt: stamp(PATH[d.status].length + 1),
    }
    cs.contentKey = contentKey(cs)

    // bukti: hash dihitung dari byte PNG yang benar-benar dihasilkan
    let ev: Evidence[] = []
    for (const e of d.ev) {
      const png = await placeholderPng(`${id} · ${e.label}`)
      const sha = await sha256Hex(png)
      const orig = buildEvidence(id, seq, ev, [{ file: png, name: `${id}-${e.label.split(' (')[0].toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`, mime: 'image/png', size: png.size, sha256: sha, source: SRC, note: e.note }])
      ev = [...ev, ...orig.evidence]
      orig.files.forEach((f) => files.push([f[1], f[0]]))
      if (e.redacted) {
        const rp = await placeholderPng(`${id} · ${e.redacted.label}`)
        const red = buildEvidence(id, seq, ev, [{ file: rp, name: `${id}-tersamarkan.png`, mime: 'image/png', size: rp.size, sha256: await sha256Hex(rp), source: SRC, note: e.redacted.note }], 'tersamarkan', orig.evidence[0].id)
        ev = [...ev, ...red.evidence]
        red.files.forEach((f) => files.push([f[1], f[0]]))
      }
    }
    const t0 = stamp(0)
    cs.evidence = ev.map((e) => ({ ...e, addedAt: t0 }))
    if (!cs.assessment.evidenceIds.length && d.a.verdict === 'didukung') cs.assessment.evidenceIds = [cs.evidence[0].id]

    if (d.review) cs.review = { ...d.review, reviewer: REV, at: stamp(PATH[d.status].indexOf('review') + 2) }
    if (d.status === 'sent' || d.status === 'result')
      cs.sim = { outcome: d.outcome ?? 'menunggu', sentAt: stamp(PATH[d.status].indexOf('sent') + 1), at: stamp(PATH[d.status].length + 1) }

    const who = `${ROLE_LABEL.analis} · ${analyst}`
    log(id, stamp(0), 'kasus', who, `Kasus sintetis dibuat: ${d.title}`)
    if (cs.evidence.length) log(id, stamp(0), 'bukti', who, `${cs.evidence.length} lampiran placeholder ditambahkan (hash dihitung dari byte berkas).`)
    PATH[d.status].forEach((s, n) => {
      const at = stamp(n + 1)
      if (s === 'assessment') log(id, at, 'status', who, `Status → ${STATUS_LABEL[s]}`)
      else if (s === 'review') log(id, at, 'status', who, `Diajukan ke review → ${STATUS_LABEL[s]}`)
      else if (s === 'sent') log(id, at, 'simulasi', who, 'SIMULASI: pengiriman disimulasikan (tidak ada laporan dikirim).')
      else if (s === 'result') log(id, at, 'simulasi', who, `SIMULASI: hasil dicatat — ${cs.sim ? OUTCOME_LABEL[cs.sim.outcome] : ''}`)
      else log(id, at, 'review', `${ROLE_LABEL.reviewer} · ${REV}`, `Keputusan: ${STATUS_LABEL[s]} — ${cs.review?.reason ?? ''}`)
    })
    cases.push(cs)
  }
  return { cases, files, activity, policies: seedPolicies() }
}
