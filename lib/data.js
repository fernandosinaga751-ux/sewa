import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { DEFAULT_SETTINGS } from './utils';
import { SEED_REVIEWS } from './seed-reviews';

// Batas waktu pembacaan Firestore agar build/halaman tidak menggantung bila koneksi lambat
function withTimeout(promise, ms = 12000) {
  let t;
  return Promise.race([promise, new Promise((_, rej) => { t = setTimeout(() => rej(new Error('timeout')), ms); })]).finally(() => clearTimeout(t));
}

export async function getSettings() {
  try {
    const s = await withTimeout(getDoc(doc(db, 'settings', 'site')));
    return { ...DEFAULT_SETTINGS, ...(s.exists() ? s.data() : {}) };
  } catch (e) { return DEFAULT_SETTINGS; }
}
export async function getCars() {
  try {
    const s = await withTimeout(getDocs(collection(db, 'cars')));
    return s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  } catch (e) { return []; }
}
export async function getPosts() {
  try {
    const s = await withTimeout(getDocs(collection(db, 'posts')));
    return s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  } catch (e) { return []; }
}

// Unit/paket layanan (Car Wedding, Airport Transfer, Tour Sumatera) dari koleksi 'units'
export async function getUnits(service) {
  try {
    const s = await withTimeout(getDocs(collection(db, 'units')));
    return s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((u) => u.service === service)
      .sort((a, b) => String(b.created).localeCompare(String(a.created)));
  } catch (e) { return []; }
}

// Social proof: kind = 'testimoni' (ulasan pelanggan) atau 'serah-terima' (foto serah terima unit).
// Ulasan bawaan (SEED_REVIEWS, dari Traveloka) tampil selama belum diimpor ke database; setelah diimpor,
// versi database yang dipakai (bisa diedit, disembunyikan, atau dihapus dari Admin).
export async function getProofs(kind) {
  let rows = [];
  try {
    const s = await withTimeout(getDocs(collection(db, 'proofs')));
    rows = s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => p.kind === kind);
  } catch (e) { rows = []; }
  if (kind === 'testimoni') {
    const ids = new Set(rows.map((p) => p.id));
    rows = [...rows, ...SEED_REVIEWS.filter((x) => !ids.has(x.id))];
  }
  return rows.filter((p) => !p.hidden && !p.removed)
    .sort((a, b) => String(b.date || b.created).localeCompare(String(a.date || a.created)));
}

// Perayaan & momen spesial (Natal, Imlek, dll.): satu dokumen settings/celebrations berisi { items: [...] }
export async function getCelebrations() {
  try {
    const s = await withTimeout(getDoc(doc(db, 'settings', 'celebrations')));
    const items = s.exists() ? s.data().items : [];
    return Array.isArray(items) ? items : [];
  } catch (e) { return []; }
}

// Semua unit layanan (Car Wedding, Airport Transfer, Tour Sumatera) sekaligus, dipakai chatbot
export async function getAllUnits() {
  try {
    const s = await withTimeout(getDocs(collection(db, 'units')));
    return s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.created).localeCompare(String(a.created)));
  } catch (e) { return []; }
}

// Pengaturan chatbot: dokumen settings/chatbot = { on, name, welcome, fallback, entries: [...] }
export const DEFAULT_BOT = { on: true, name: 'Asisten Virtual', welcome: '', fallback: '', entries: [] };
export async function getChatbot() {
  try {
    const s = await withTimeout(getDoc(doc(db, 'settings', 'chatbot')));
    const v = s.exists() ? s.data() : {};
    return { ...DEFAULT_BOT, ...v, entries: Array.isArray(v.entries) ? v.entries : [] };
  } catch (e) { return DEFAULT_BOT; }
}
