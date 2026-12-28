// Pengalihan domain (301/308) agar peringkat Google tidak hilang saat pindah domain atau beda www/non-www.
//  NEXT_PUBLIC_SITE_URL = alamat resmi (kanonis), contoh https://dearmarentcar.com
//  OLD_DOMAINS          = domain lama yang masih diarahkan ke website ini, pisahkan dengan koma (opsional)
// Versi www/non-www lawan dari alamat resmi juga otomatis dialihkan ke alamat resmi.
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
const SITE_HOST = (() => { try { return new URL(SITE_URL).hostname; } catch (e) { return ''; } })();
const ALT_HOST = SITE_HOST ? (SITE_HOST.startsWith('www.') ? SITE_HOST.slice(4) : `www.${SITE_HOST}`) : '';
const OLD_HOSTS = (process.env.OLD_DOMAINS || '').split(',').map((x) => x.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#].*$/, '')).filter(Boolean);
const OLD_WITH_WWW = OLD_HOSTS.flatMap((h) => (h.startsWith('www.') ? [h, h.slice(4)] : [h, `www.${h}`]));
const hostRedirects = /^https:\/\//.test(SITE_URL)
  ? [...new Set([...OLD_WITH_WWW, ALT_HOST])].filter((h) => h && h !== SITE_HOST).map((h) => ({
    source: '/:path*', has: [{ type: 'host', value: h.replace(/\./g, '\\.') }], destination: `${SITE_URL}/:path*`, permanent: true,
  }))
  : [];

/** @type {import('next').NextConfig} */
module.exports = {
  poweredByHeader: false,
  compress: true,
  staticPageGenerationTimeout: 180,
  images: { loader: 'custom', loaderFile: './lib/cloudinaryLoader.js', deviceSizes: [360, 480, 640, 750, 828, 1080, 1280, 1600], imageSizes: [64, 96, 128, 256, 384] },
  // Menu "Artikel" diganti "Panduan Wisata": link lama (/artikel/...) dialihkan permanen agar link yang sudah dibagikan dan peringkat Google tidak hilang
  async redirects() {
    return [
      ...hostRedirects,
      { source: '/artikel', destination: '/panduan-wisata', permanent: true },
      // Alamat lama artikel ferry (salah ketik) yang sudah tampil di Google
      { source: '/panduan-wisata/arif-kapal-ferry-samosir-terbaru-2026', destination: '/panduan-wisata/tarif-kapal-ferry-samosir-terbaru-2026', permanent: true },
      { source: '/artikel/:slug', destination: '/panduan-wisata/:slug', permanent: true },
    ];
  },
  async headers() {
    return [{ source: '/manifest.webmanifest', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }, { source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    ] }];
  },
};
