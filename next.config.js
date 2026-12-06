/** @type {import('next').NextConfig} */
module.exports = {
  poweredByHeader: false,
  compress: true,
  staticPageGenerationTimeout: 180,
  images: { loader: 'custom', loaderFile: './lib/cloudinaryLoader.js' },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    ] }];
  },
};
