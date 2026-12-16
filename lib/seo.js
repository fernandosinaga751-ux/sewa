// Pemeriksa SEO artikel (ditampilkan di editor admin). Murni saran, tidak memblokir penyimpanan.
import { toText, cleanHtml } from './richtext';
import { SITE } from './utils';

const LOCAL = /medan|sumatera|sumut|kualanamu|toba|berastagi|samosir|bukit lawang|deli|binjai/i;

export function seoReport({ title = '', desc = '', body = '', img = '', slug = '' }) {
  const html = cleanHtml(body);
  const text = toText(html);
  const words = text ? text.split(' ').length : 0;
  const h2 = (html.match(/<h[23]\b/g) || []).length;
  const links = (html.match(/<a\b[^>]*href="([^"]+)"/g) || []).filter((a) => /href="(\/|#)/.test(a) || a.includes(SITE.replace(/^https?:\/\//, ''))).length;
  const t = title.trim(), d = desc.trim();
  const items = [
    [t.length >= 30 && t.length <= 60, `Judul ${t.length} karakter`, 'Ideal 30-60 karakter agar tidak terpotong di Google.'],
    [LOCAL.test(t + ' ' + d), 'Judul/deskripsi memuat kata kunci lokal', 'Sebut Medan, Kualanamu, Danau Toba, atau tujuan yang relevan.'],
    [d.length >= 110 && d.length <= 160, d ? `Deskripsi ${d.length} karakter` : 'Deskripsi kosong (dibuat otomatis)', 'Tulis sendiri 110-155 karakter yang mengajak klik.'],
    [!!slug && slug.length <= 60, `Alamat: /panduan-wisata/${slug || '…'}`, 'Singkat, huruf kecil, memuat kata kunci utama.'],
    [words >= 300, `${words} kata`, 'Panduan minimal 300 kata, idealnya 600+ untuk topik yang bersaing.'],
    [words < 300 || h2 >= 2, `${h2} subjudul (H2/H3)`, 'Bagi isi dengan subjudul agar mudah dibaca dan diambil Google sebagai snippet.'],
    [links >= 1, `${links} tautan internal`, 'Tautkan ke /armada atau /layanan agar pembaca lanjut ke halaman sewa.'],
    [!!img, img ? 'Gambar utama ada' : 'Belum ada gambar utama', 'Gambar utama dipakai di Google, Facebook, dan WhatsApp.'],
  ];
  const ok = items.filter((i) => i[0]).length;
  return { score: Math.round((ok / items.length) * 100), items: items.map(([good, label, tip]) => ({ good, label, tip })) };
}

// ---------- SEO paket tour ----------
const cut = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const c = t.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(' '), n - 20)).replace(/[\s,;:.\-–]+$/, ''); };

// Saran otomatis dari data paket (dipakai jika kolom SEO dikosongkan, dan untuk tombol "Isi otomatis" di admin)
const DUR = /\b\d+\s*[dD]\s*\d+\s*[nN]\b|\b\d+\s*hari(?:\s*\d+\s*malam)?\b/gi;
export function tourSeoAuto(u) {
  const name = String(u.name || '').replace(/\s+/g, ' ').trim();
  const dur = String(u.duration || '').trim();
  const hl = String(u.highlight || '').replace(/\s+/g, ' ').trim();
  const plain = name.replace(DUR, '').replace(/\s+/g, ' ').trim() || name;         // nama tanpa durasi
  const hasDur = DUR.test(name); DUR.lastIndex = 0;
  const hasMedan = /medan/i.test(name);
  let title = name;
  if (dur && !hasDur) title += ' ' + dur;
  if (!hasMedan) title += ' dari Medan';
  title = cut(title, 60);
  const lead = /^(paket|tour)\b/i.test(name) ? name : `Paket tour ${name}`;
  const desc = cut(`${lead}${dur && !hasDur ? ' ' + dur : ''}${hl ? ': ' + hl : ''}. Mobil dan supir dari Medan, harga transparan. Pesan via WhatsApp.`, 155);
  const kw = cut(/^(paket|tour)\b/i.test(plain) ? plain : `paket tour ${plain}`, 50).toLowerCase();
  const hlTags = hl.split(/[,·|/]/).map((x) => x.trim().toLowerCase()).filter((x) => x.length > 2).slice(0, 2);
  const tags = [...new Set([kw, 'paket tour medan', 'tour sumatera utara', 'sewa mobil dengan supir medan', 'wisata dari medan', ...hlTags])].slice(0, 8);
  return { title, desc, keyword: kw, tags };
}

export const parseTags = (v) => [...new Set((Array.isArray(v) ? v : String(v || '').split(',')).map((x) => String(x).trim().toLowerCase()).filter(Boolean))].slice(0, 12);

export function tourSeoReport(f, slug) {
  const a = tourSeoAuto(f);
  const title = (f.seoTitle || '').trim(), desc = (f.seoDesc || '').trim(), kw = (f.seoKeyword || '').trim().toLowerCase();
  const tags = parseTags(f.tagsText);
  const T = (title || a.title).toLowerCase(), D = (desc || a.desc).toLowerCase();
  const words = (h) => { const t = toText(h); return t ? t.split(' ').length : 0; };
  const dw = words(f.desc);
  const faqN = (f.faq || []).filter((x) => x.q && toText(x.a)).length;
  const items = [
    [title.length >= 30 && title.length <= 60, title ? `Judul Google ${title.length} karakter` : 'Judul Google kosong (dibuat otomatis)', 'Isi sendiri 30-60 karakter, sebut tujuan dan Medan.'],
    [desc.length >= 110 && desc.length <= 160, desc ? `Deskripsi ${desc.length} karakter` : 'Deskripsi kosong (dibuat otomatis)', 'Tulis 110-155 karakter: tujuan, durasi, keunggulan, ajakan memesan.'],
    [!!kw && T.includes(kw), kw ? 'Kata kunci utama ada di judul' : 'Kata kunci utama belum diisi', 'Kata kunci utama (misal "paket tour danau toba") sebaiknya ada di judul.'],
    [!!kw && D.includes(kw), 'Kata kunci utama ada di deskripsi', 'Sebut kata kunci utama sekali di deskripsi.'],
    [tags.length >= 3, `${tags.length} tag`, 'Isi 3-8 tag: variasi kata kunci yang dicari orang.'],
    [(f.imgs || []).length > 0, (f.imgs || []).length ? 'Foto ada (jadi gambar preview Google & Facebook)' : 'Belum ada foto', 'Tambahkan minimal 1 foto lanskap yang jelas.'],
    [(f.itinerary || []).some((x) => x.title || toText(x.desc)), 'Itinerary terisi', 'Itinerary membuat halaman lebih kaya bagi Google.'],
    [dw >= 100, `Deskripsi ${dw} kata`, 'Tulis deskripsi minimal 100 kata (idealnya 150+): tujuan, suasana, cocok untuk siapa, dan keunggulan paket.'],
    [!!toText(f.included) && !!toText(f.excluded), 'Sudah termasuk & belum termasuk terisi', 'Isi kedua daftar di tab Termasuk agar calon tamu langsung paham isi harga.'],
    [faqN >= 2, `${faqN} FAQ`, 'Tambahkan minimal 2 pertanyaan umum; FAQ bisa tampil sebagai hasil kaya di Google.'],
    [!!slug && slug.length <= 60, `Alamat: /paket-tour/${slug || '…'}`, 'Singkat dan memuat nama tujuan.'],
  ];
  const ok = items.filter((i) => i[0]).length;
  return { score: Math.round((ok / items.length) * 100), items: items.map(([good, label, tip]) => ({ good, label, tip })) };
}
