// Perayaan & momen spesial (Natal, Imlek, Ramadan, dll.): foto atau video yang tampil di beranda sesuai jadwal.
// Data disimpan di dokumen Firestore settings/celebrations: { items: [...] } (memakai koleksi 'settings' yang sudah ada,
// jadi aturan Firestore tidak perlu diubah).

export const THEMES = [
  ['natal', 'Natal (merah & hijau)'],
  ['tahunbaru', 'Tahun Baru (biru malam & emas)'],
  ['imlek', 'Imlek (merah & emas)'],
  ['ramadan', 'Ramadan (hijau tua & emas)'],
  ['lebaran', 'Idul Fitri / Idul Adha (hijau)'],
  ['merdeka', 'Kemerdekaan (merah putih)'],
  ['umum', 'Umum / Promo (warna website)'],
];

export const MODES = [
  ['banner', 'Banner besar di beranda'],
  ['popup', 'Popup saat beranda dibuka'],
  ['both', 'Banner dan popup'],
];

export const CTA_TYPES = [
  ['none', 'Tanpa tombol'],
  ['wa', 'Chat WhatsApp'],
  ['armada', 'Lihat Armada'],
  ['tour', 'Lihat Paket Tour'],
  ['custom', 'Link lain'],
];

// Isian cepat. Tanggal hanya diisi untuk hari raya yang tetap tiap tahun; Imlek, Ramadan, dan Idul Fitri/Adha
// berubah tiap tahun, jadi tanggalnya diisi admin sendiri.
export const PRESETS = (y) => [
  { key: 'natal', label: 'Natal', icon: '🎄', theme: 'natal', title: `Selamat Hari Natal ${y}`, greeting: 'Damai Natal bagi Anda dan keluarga. Terima kasih telah mempercayai kami. Kami siap menemani perjalanan liburan akhir tahun Anda di Sumatera Utara.', start: `${y}-12-20`, end: `${y}-12-26` },
  { key: 'tahunbaru', label: 'Tahun Baru', icon: '🎆', theme: 'tahunbaru', title: `Selamat Tahun Baru ${y + 1}`, greeting: 'Semoga tahun yang baru membawa kebahagiaan, kesehatan, dan perjalanan yang menyenangkan. Mari mulai tahun ini dengan liburan bersama kami.', start: `${y}-12-29`, end: `${y + 1}-01-02` },
  { key: 'imlek', label: 'Imlek', icon: '🧧', theme: 'imlek', title: 'Gong Xi Fa Cai', greeting: 'Selamat Tahun Baru Imlek. Semoga tahun ini dipenuhi rezeki, kesehatan, dan kebahagiaan bersama keluarga tercinta.', start: '', end: '' },
  { key: 'ramadan', label: 'Ramadan', icon: '🌙', theme: 'ramadan', title: 'Marhaban Ya Ramadan', greeting: 'Selamat menunaikan ibadah puasa. Semoga Ramadan kali ini membawa berkah dan ketenangan bagi Anda dan keluarga.', start: '', end: '' },
  { key: 'idulfitri', label: 'Idul Fitri', icon: '🕌', theme: 'lebaran', title: 'Selamat Hari Raya Idul Fitri', greeting: 'Taqabbalallahu minna wa minkum. Mohon maaf lahir dan batin. Kami siap mengantar perjalanan mudik dan silaturahmi Anda dengan aman dan nyaman.', start: '', end: '' },
  { key: 'iduladha', label: 'Idul Adha', icon: '🕋', theme: 'lebaran', title: 'Selamat Hari Raya Idul Adha', greeting: 'Semoga ibadah kurban Anda diterima dan membawa keberkahan bagi keluarga dan sesama.', start: '', end: '' },
  { key: 'merdeka', label: '17 Agustus', icon: '🇮🇩', theme: 'merdeka', title: 'Dirgahayu Republik Indonesia', greeting: 'Selamat memperingati Hari Kemerdekaan Republik Indonesia. Merdeka!', start: `${y}-08-14`, end: `${y}-08-18` },
  { key: 'promo', label: 'Promo / Lainnya', icon: '✨', theme: 'umum', title: '', greeting: '', start: '', end: '' },
];

// Tanggal hari ini di WIB (UTC+7) dalam format YYYY-MM-DD, supaya jadwal berganti tepat tengah malam waktu Medan
export const todayWib = (now = Date.now()) => new Date(now + 7 * 3600 * 1000).toISOString().slice(0, 10);

// nonaktif | terjadwal | tampil | berakhir
export function celStatus(c, today = todayWib()) {
  if (!c || c.on === false) return 'nonaktif';
  if (c.start && today < c.start) return 'terjadwal';
  if (c.end && today > c.end) return 'berakhir';
  return 'tampil';
}

// Satu perayaan yang sedang tampil. Jika ada beberapa yang bertepatan, dipilih yang mulainya paling baru.
export function pickActive(items, today = todayWib()) {
  return (Array.isArray(items) ? items : [])
    .filter((c) => c && /^https:\/\//.test(c.media || '') && celStatus(c, today) === 'tampil')
    .sort((a, b) => String(b.start || '').localeCompare(String(a.start || '')) || String(b.created || '').localeCompare(String(a.created || '')))[0] || null;
}

// Link tombol: hanya alamat internal (/...) atau http(s); selain itu (misalnya javascript:) ditolak
export function safeHref(u) {
  const v = String(u || '').trim();
  if (!v) return '';
  if (/^\/(?!\/)/.test(v) || /^https?:\/\//i.test(v)) return v;
  return '';
}

// ---- Media Cloudinary ----
const isCld = (u) => /res\.cloudinary\.com/.test(u || '') && /\/upload\//.test(u || '');
const noExt = (u) => u.replace(/\.[a-z0-9]{2,5}(\?.*)?$/i, '');
// Daftar sumber video: versi H.264 (diputar di semua browser, termasuk MOV dari iPhone), lalu file asli sebagai cadangan
export function videoSources(u) {
  if (!isCld(u)) return u ? [{ src: u, type: undefined }] : [];
  return [
    { src: noExt(u).replace('/upload/', '/upload/q_auto,vc_h264/') + '.mp4', type: 'video/mp4' },
    { src: u, type: undefined },
  ];
}
// Gambar sampul video (frame pertama)
export const videoPoster = (u, w = 1280) => (isCld(u) ? noExt(u).replace('/upload/', `/upload/so_0,f_jpg,q_auto,c_limit,w_${w}/`) + '.jpg' : '');
export const imageSrc = (u, w = 1200) => (isCld(u) ? u.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${w}/`) : u);
