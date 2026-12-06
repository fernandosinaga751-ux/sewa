import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { DEFAULT_SETTINGS } from './utils';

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
