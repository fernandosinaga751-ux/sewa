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
async function sign(type = 'image') {
  const token = await getAuth(app).currentUser.getIdToken();
  const sg = await fetch('/api/upload-sign', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ type }) }).then((r) => r.json());
  if (!sg.signature) throw new Error(sg.error || 'Gagal meminta izin upload');
  return sg;
}
async function send(sg, file) {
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

export async function toCloud(file) {
  if (file.size > 10 * 1024 * 1024) throw new Error('Ukuran foto maksimal 10 MB');
  return send(await sign(), file);
}

// Salin gambar dari alamat web lain ke Cloudinary (Cloudinary yang mengunduhnya, jadi tidak terkena batas CORS).
// Dipakai saat admin menempel artikel dari website lain, supaya gambarnya tidak hilang jika situs asal menghapus atau memblokirnya.
export async function urlToCloud(url) {
  if (!/^https:\/\//i.test(url)) throw new Error('Alamat gambar harus https');
  return send(await sign(), url);
}

// Upload video (untuk perayaan) dengan indikator progres. Mengembalikan { promise, abort }.
export const MAX_VIDEO_MB = 40;
export function uploadVideo(file, onProgress) {
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) return { promise: Promise.reject(new Error(`Ukuran video maksimal ${MAX_VIDEO_MB} MB. Kompres dulu atau potong durasinya (disarankan 10-30 detik).`)), abort() {} };
  const xhr = new XMLHttpRequest();
  const promise = sign('video').then((sg) => new Promise((resolve, reject) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('api_key', sg.apiKey);
    fd.append('timestamp', sg.timestamp);
    fd.append('signature', sg.signature);
    fd.append('folder', sg.folder);
    fd.append('allowed_formats', sg.allowedFormats);
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${sg.cloudName}/video/upload`);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onerror = () => reject(new Error('Koneksi terputus saat mengunggah video'));
    xhr.onabort = () => reject(new Error('Unggah dibatalkan'));
    xhr.onload = () => {
      let j = {};
      try { j = JSON.parse(xhr.responseText); } catch (e) { /* abaikan */ }
      if (j.secure_url) resolve(j.secure_url); else reject(new Error(j.error?.message || 'Upload video gagal'));
    };
    xhr.send(fd);
  }));
  return { promise, abort: () => xhr.abort() };
}
