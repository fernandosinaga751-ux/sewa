import { getAuth } from 'firebase/auth';
import { app } from './firebase';

// Validasi link foto Cloudinary yang ditempel admin
export function cleanLink(raw) {
  let u;
  try { u = new URL(String(raw).trim()); } catch (e) { throw new Error('Link tidak valid: ' + String(raw).trim().slice(0, 40)); }
  if (u.protocol === 'http:') u.protocol = 'https:';
  if (u.protocol !== 'https:' || !/(^|\.)cloudinary\.com$/.test(u.hostname) || !u.pathname.includes('/upload/'))
    throw new Error('Gunakan link gambar Cloudinary, contoh: https://res.cloudinary.com/namaanda/image/upload/...');
  return u.toString();
}

// Upload ke Cloudinary lewat tanda tangan dari server (/api/upload-sign), hanya untuk admin login
export async function toCloud(file) {
  if (file.size > 10 * 1024 * 1024) throw new Error('Ukuran foto maksimal 10 MB');
  const token = await getAuth(app).currentUser.getIdToken();
  const sg = await fetch('/api/upload-sign', { method: 'POST', headers: { Authorization: 'Bearer ' + token } }).then((r) => r.json());
  if (!sg.signature) throw new Error(sg.error || 'Gagal meminta izin upload');
  const fd = new FormData();
  fd.append('file', file);
  fd.append('api_key', sg.apiKey);
  fd.append('timestamp', sg.timestamp);
  fd.append('signature', sg.signature);
  fd.append('folder', sg.folder);
  fd.append('allowed_formats', sg.allowedFormats);
  const j = await fetch(`https://api.cloudinary.com/v1_1/${sg.cloudName}/image/upload`, { method: 'POST', body: fd }).then((r) => r.json());
  if (!j.secure_url) throw new Error(j.error?.message || 'Upload gagal');
  return j.secure_url;
}
