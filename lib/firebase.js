import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, initializeFirestore } from 'firebase/firestore';

const cfg = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
export const app = getApps().length ? getApp() : initializeApp(cfg);
// Di browser, Firestore otomatis beralih ke long-polling kalau koneksi streaming/QUIC bermasalah
// (error seperti ERR_QUIC_PROTOCOL_ERROR di beberapa jaringan seluler/Wi-Fi). Di server tetap default.
function makeDb() {
  if (typeof window === 'undefined') return getFirestore(app);
  try { return initializeFirestore(app, { experimentalAutoDetectLongPolling: true }); } catch (e) { return getFirestore(app); }
}
export const db = makeDb();
