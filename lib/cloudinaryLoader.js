// Loader gambar: untuk URL Cloudinary, ukuran/format/kualitas diatur oleh Cloudinary (f_auto, q_auto).
// URL lain (misalnya foto lama) dipakai apa adanya.
export default function cloudinaryLoader({ src, width, quality }) {
  if (src.includes('res.cloudinary.com') && src.includes('/upload/')) {
    return src.replace('/upload/', `/upload/f_auto,q_${quality || 'auto'},c_limit,w_${width}/`);
  }
  return src;
}
