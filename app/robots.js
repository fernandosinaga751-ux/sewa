import { SITE } from '@/lib/utils';
// Catatan: baris "Host:" sengaja tidak dipakai (hanya dikenal Yandex; Bing menandainya sebagai error).
export default function robots() {
  return { rules: { userAgent: '*', allow: '/', disallow: ['/api/'] }, sitemap: `${SITE}/sitemap.xml` };
}
