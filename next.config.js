/** @type {import('next').NextConfig} */
module.exports = {
  poweredByHeader: false,
  compress: true,
  images: { loader: 'custom', loaderFile: './lib/cloudinaryLoader.js' },
};
