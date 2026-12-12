// TEMPLATE META TAG SIAP PAKAI untuk halaman baru.
// Contoh di halaman mana pun (app/(site)/halaman-baru/page.js):
//
//   import { pageMeta } from '@/lib/meta';
//   export async function generateMetadata() {
//     return pageMeta({ title: 'Judul 30-60 karakter', description: 'Deskripsi 110-155 karakter', path: '/halaman-baru' });
//   }
//
// Hasilnya otomatis: <title>, meta description, canonical, Open Graph (Facebook/WhatsApp/LinkedIn),
// Twitter Card, og:url, og:site_name, og:locale, dan gambar preview (gambar halaman, atau gambar situs dari Pengaturan).
import { getSettings } from './data';
import { cldUrl, OG_T } from './utils';

export async function pageMeta({ title, description, path = '/', image, type = 'website' }) {
  const s = await getSettings();
  const img = image ? cldUrl(image, OG_T) : s.ogImage ? cldUrl(s.ogImage, OG_T) : undefined;
  // tanpa title = beranda: pakai judul & deskripsi bawaan situs
  const ogTitle = title ? `${title} | ${s.siteName}` : s.homeTitle || `${s.name} | Rental Mobil Lepas Kunci & Dengan Sopir`;
  const desc = description || s.homeDesc || `Sewa mobil di Medan terpercaya: lepas kunci, mobil + supir, all inclusive dalam & luar kota. Harga transparan, unit terawat. Hubungi ${s.phone1}.`;
  return {
    ...(title ? { title } : {}),
    description: desc,
    alternates: { canonical: path },
    openGraph: {
      type, url: path, title: ogTitle, description: desc, siteName: s.siteName, locale: 'id_ID',
      images: img ? [{ url: img, width: 1200, height: 630, alt: title || s.siteName }] : undefined,
    },
    twitter: { card: 'summary_large_image', title: ogTitle, description: desc, images: img ? [img] : undefined },
  };
}
