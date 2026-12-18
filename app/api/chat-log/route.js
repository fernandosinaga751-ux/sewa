import { NextResponse } from 'next/server';
import { doc, setDoc, updateDoc, increment } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { normStr } from '@/lib/chatbot';

export const dynamic = 'force-dynamic';

// Mencatat pertanyaan yang belum bisa dijawab chatbot, supaya admin bisa menambahkan jawabannya.
// Butuh aturan Firestore untuk koleksi "chatlogs" (lihat firestore.rules dan README). Jika belum dipasang, pencatatan dilewati
// dan chatbot tetap berjalan normal.
const hits = new Map();
const limited = (ip) => {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60000);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 8;
};

export async function POST(req) {
  try {
    const ip = (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim();
    if (limited(ip)) return NextResponse.json({ ok: false }, { status: 429 });
    const { q } = await req.json();
    const text = String(q || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (text.length < 3 || /https?:\/\//i.test(text)) return NextResponse.json({ ok: false }, { status: 400 });
    const id = normStr(text).trim().replace(/\s+/g, '-').slice(0, 80);
    if (!id) return NextResponse.json({ ok: false }, { status: 400 });
    const ref = doc(db, 'chatlogs', id);
    const t = new Date().toISOString();
    try { await updateDoc(ref, { n: increment(1), t }); }
    catch (e) { await setDoc(ref, { q: text, t, n: 1 }); }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false });
  }
}
