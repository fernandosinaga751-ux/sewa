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

export const rp = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
export const slugify = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);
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
