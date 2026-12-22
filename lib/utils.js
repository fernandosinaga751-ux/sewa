import { DEFAULT_REVIEW_SUMMARY } from './seed-reviews';
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

export const DEFAULT_SETTINGS = {
  name: 'Sewa Mobil Di Medan Terpercaya',
  phone1: '0811664492',
  phone2: '0818520057',
  wa: '0811664492',
  address: 'Jl Surya Haji Komplek Mentari Ion, Medan',
  mapQuery: '',
  instagram: '',
  tiktok: '',
  ogImage: '',
  siteName: 'Sewa Mobil Di Medan',
  logo: '',
  homeTitle: '',
  homeDesc: '',
  legalName: '',
  legalNote: '',
  open24: true,
  hoursFrom: '08:00',
  hoursTo: '20:00',
  reviewSummary: DEFAULT_REVIEW_SUMMARY,
  ga4Id: '',
  gtmId: 'GTM-MKMQPQNH',
  gscCode: '',
  bingCode: '',
  types: ['MPV', 'SUV', 'Minibus', 'Sedan'],
  currencies: [{ code: 'IDR', symbol: 'Rp', name: 'Rupiah' }, { code: 'USD', symbol: '$', name: 'US Dollar' }],
};

// key di database, label di website
export const PRICE = [
  ['lepasKunci', 'Sewa Mobil (Lepas Kunci)'],
  ['denganSupir', 'Mobil + Supir'],
  ['aiDalam', 'All Inclusive Dalam Kota'],
  ['aiLuar', 'All Inclusive Luar Kota'],
];

// Firestore menolak array di dalam array. Rincian ulasan disimpan sebagai [{n, v}] dan dipakai di kode sebagai pasangan [nama, nilai].
export const toPairs = (a) => (Array.isArray(a) ? a : []).map((x) => (Array.isArray(x) ? [x[0], x[1]] : x && typeof x === 'object' ? [x.n, x.v] : null)).filter((x) => x && x[0] !== undefined);
export const fromPairs = (a) => toPairs(a).map(([n, v]) => ({ n, v }));

export const rp = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
// Alamat halaman bersih: huruf kecil, tanpa aksen/simbol, kata dipisah strip, maks. 60 karakter (dipotong di batas kata)
export const slugify = (t) => {
  const s = String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' dan ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (s.length <= 60) return s;
  const c = s.slice(0, 60);
  return (s[60] === '-' ? c : c.replace(/-[^-]*$/, '') || c).replace(/-+$/, '');
};
// id unik: jika sudah dipakai, tambahkan -2, -3, dst. agar data lama tidak tertimpa
export const uniqueSlug = (base, taken) => { let id = base, n = 2; while (taken.includes(id)) id = `${base}-${n++}`; return id; };

// Jam operasional: teks untuk footer & struktur data bisnis untuk Google
export const hoursText = (s) => (s.open24 !== false ? 'Buka 24 Jam' : `Setiap hari ${String(s.hoursFrom || '08:00').replace(':', '.')} - ${String(s.hoursTo || '20:00').replace(':', '.')} WIB`);
export const hoursSpec = (s) => [{
  '@type': 'OpeningHoursSpecification',
  dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  opens: s.open24 !== false ? '00:00' : s.hoursFrom || '08:00', closes: s.open24 !== false ? '23:59' : s.hoursTo || '20:00',
}];
// "Desember 2026" untuk tanggal testimoni / serah terima
export const bln = (d) => { const x = d ? new Date(d) : null; return x && !isNaN(x) ? x.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) : ''; };

// Measurement ID Google Analytics 4 bawaan (aliran data "Rental Mobil Medan", dearmarentcar.com).
// Dipasang langsung di kode, jadi tidak perlu diisi lewat admin. Admin atau env tetap bisa menimpanya.
export const GA4_DEFAULT = 'G-D23Y3QSMDC';
export const gaId = (s) => {
  const v = String((s && s.ga4Id) || process.env.NEXT_PUBLIC_GA4_ID || GA4_DEFAULT).trim().toUpperCase();
  return /^G-[A-Z0-9]{6,14}$/.test(v) ? v : '';
};
// Container Google Tag Manager (GTM-XXXXXXX). Jika terisi, GTM dipakai (GA4 diatur di dalam GTM)
export const gtmId = (s) => {
  const raw = s && s.gtmId !== undefined ? s.gtmId : process.env.NEXT_PUBLIC_GTM_ID;
  const v = String(raw || '').trim().toUpperCase();
  return /^GTM-[A-Z0-9]{4,10}$/.test(v) ? v : '';
};
// Kode verifikasi Search Console / Bing: boleh menempel kode saja atau seluruh tag <meta ... content="KODE">
export const metaCode = (v) => {
  v = String(v || '').trim();
  const m = /content\s*=\s*["']([^"']+)["']/i.exec(v);
  return (m ? m[1] : v).replace(/[^A-Za-z0-9_-]/g, '');
};
export const waNum = (n) => { const d = String(n || '').replace(/\D/g, ''); return d.startsWith('0') ? '62' + d.slice(1) : d; };
export const waLink = (s, t) => `https://wa.me/${waNum(s.wa)}?text=${encodeURIComponent(t)}`;
export const tel = (n) => 'tel:+' + waNum(n);
export const priceList = (c) => PRICE.map(([k, l]) => ({ k, l, v: Number(c.prices?.[k]) || 0 })).filter((x) => x.v > 0);
export const minPrice = (c) => { const p = priceList(c); return p.length ? Math.min(...p.map((x) => x.v)) : 0; };
export const tgl = (d) => (d ? new Date(d).toLocaleDateString('id-ID', { dateStyle: 'long' }) : '');

// foto mobil: maksimal 6, kompatibel dengan data lama (satu foto)
export const carImgs = (c, max = 6) => { const a = Array.isArray(c.imgs) ? c.imgs.filter(Boolean) : []; return a.length ? a.slice(0, max) : (c.img ? [c.img] : []); };
export const socialUrl = (k, v) => {
  v = String(v || '').trim(); if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  const u = v.replace(/^@/, '').replace(/^(www\.)?(instagram\.com|tiktok\.com)\/@?/i, '');
  return k === 'ig' ? `https://www.instagram.com/${u}` : `https://www.tiktok.com/@${u}`;
};
export const mapSrc = (s) => `https://www.google.com/maps?q=${encodeURIComponent(s.mapQuery || s.address)}&z=16&output=embed`;
export const mapLink = (s) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.mapQuery || s.address)}`;

// Cloudinary: sisipkan transformasi ke URL gambar (untuk gambar preview/OG)
export const OG_T = 'c_fill,w_1200,h_630,f_jpg,q_auto';
export const cldUrl = (u, t) => (u && u.includes('res.cloudinary.com') && u.includes('/upload/') ? u.replace('/upload/', `/upload/${t}/`) : u);

// ---- Paket tour: harga per jenis mobil dalam beberapa mata uang ----
export const money = (n, c) => `${c.symbol} ${Number(n).toLocaleString(c.code === 'IDR' ? 'id-ID' : 'en-US')}`;
// baris harga: [{ car: 'Innova (1-4 orang)', p: { IDR: 3500000, USD: 230 } }]
export const tourRows = (u) => (Array.isArray(u.priceRows) && u.priceRows.length ? u.priceRows : (Number(u.price) > 0 ? [{ car: 'Harga paket', p: { IDR: Number(u.price) } }] : []));
export const tourMin = (u, code) => { const v = tourRows(u).map((r) => Number(r.p?.[code]) || 0).filter((x) => x > 0); return v.length ? Math.min(...v) : 0; };
// harga "mulai dari" dalam mata uang pertama yang punya harga
export const tourFrom = (u, currencies) => { for (const c of currencies) { const m = tourMin(u, c.code); if (m) return money(m, c); } return ''; };

// Skor ulasan skala 0-10 (gaya Traveloka). Data lama yang masih bintang 1-5 otomatis dikonversi.
export const scoreOf = (p) => (p && p.score !== undefined && p.score !== null && p.score !== '' ? Number(p.score) : (Number(p && p.rating) || 5) * 2);
export const fmtScore = (n) => (Math.round((Number(n) || 0) * 10) / 10).toFixed(1).replace('.', ',');

// Alamat web booking paket trip
export const TRIP_URL = (process.env.NEXT_PUBLIC_TRIP_URL || 'https://trip.dearmarentcar.com').replace(/\/$/, '');
