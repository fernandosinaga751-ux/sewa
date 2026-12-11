/** @type {import('next').NextConfig} */
module.exports = {
  poweredByHeader: false,
  compress: true,
  staticPageGenerationTimeout: 180,
  images: { loader: 'custom', loaderFile: './lib/cloudinaryLoader.js' },
  // Menu "Artikel" diganti "Panduan Wisata": link lama (/artikel/...) dialihkan permanen agar link yang sudah dibagikan dan peringkat Google tidak hilang
  async redirects() {
    return [
      { source: '/artikel', destination: '/panduan-wisata', permanent: true },
      { source: '/artikel/:slug', destination: '/panduan-wisata/:slug', permanent: true },
    ];
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    ] }];
  },
};
