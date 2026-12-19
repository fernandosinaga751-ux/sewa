// Loader gambar: untuk URL Cloudinary, ukuran/format/kualitas diatur oleh Cloudinary (f_auto, q_auto).
// Ukuran mengikuti srcset dari next/image, jadi HP tidak mengunduh gambar berukuran desktop.
// URL lain (misalnya foto lama) dipakai apa adanya.
export default function cloudinaryLoader({ src, width }) {
  if (src.includes('res.cloudinary.com') && src.includes('/upload/')) {
    return src.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`);
  }
  return src;
}
