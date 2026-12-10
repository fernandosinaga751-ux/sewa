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
    [!!slug && slug.length <= 60, `Alamat artikel: /artikel/${slug || '…'}`, 'Singkat, huruf kecil, memuat kata kunci utama.'],
    [words >= 300, `${words} kata`, 'Artikel minimal 300 kata, idealnya 600+ untuk topik yang bersaing.'],
    [words < 300 || h2 >= 2, `${h2} subjudul (H2/H3)`, 'Bagi isi dengan subjudul agar mudah dibaca dan diambil Google sebagai snippet.'],
    [links >= 1, `${links} tautan internal`, 'Tautkan ke /armada atau /layanan agar pembaca lanjut ke halaman sewa.'],
    [!!img, img ? 'Gambar utama ada' : 'Belum ada gambar utama', 'Gambar utama dipakai di Google, Facebook, dan WhatsApp.'],
  ];
  const ok = items.filter((i) => i[0]).length;
  return { score: Math.round((ok / items.length) * 100), items: items.map(([good, label, tip]) => ({ good, label, tip })) };
}
