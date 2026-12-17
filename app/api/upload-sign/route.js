import crypto from 'crypto';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const FORMATS = { image: 'jpg,jpeg,png,webp,avif', video: 'mp4,webm,mov' };
const FOLDER = 'sewa-mobil-medan';

// Memberi "tanda tangan" upload Cloudinary, hanya untuk admin yang login (UID = ADMIN_UID).
export async function POST(req) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return NextResponse.json({ error: 'Belum login' }, { status: 401 });

  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret, ADMIN_UID, NEXT_PUBLIC_FIREBASE_API_KEY: fbKey } = process.env;
  if (!cloud || !key || !secret || !ADMIN_UID) return NextResponse.json({ error: 'Pengaturan Cloudinary/ADMIN_UID di Vercel belum lengkap' }, { status: 500 });

  let uid;
  try {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${fbKey}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }), cache: 'no-store',
    });
    uid = (await r.json()).users?.[0]?.localId;
  } catch (e) { /* diabaikan: dianggap tidak valid */ }
  if (!uid || uid !== ADMIN_UID) return NextResponse.json({ error: 'Tidak berwenang' }, { status: 403 });

  // jenis berkas: gambar (bawaan) atau video untuk perayaan
  let type = 'image';
  try { if ((await req.json()).type === 'video') type = 'video'; } catch (e) { /* tanpa isi = gambar */ }
  const formats = FORMATS[type];

  const timestamp = Math.floor(Date.now() / 1000);
  // parameter harus urut abjad
  const toSign = `allowed_formats=${formats}&folder=${FOLDER}&timestamp=${timestamp}`;
  const signature = crypto.createHash('sha1').update(toSign + secret).digest('hex');
  return NextResponse.json({ cloudName: cloud, apiKey: key, timestamp, signature, folder: FOLDER, allowedFormats: formats, resourceType: type });
}
