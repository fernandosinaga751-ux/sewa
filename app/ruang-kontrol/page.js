'use client';
import { useCallback, useEffect, useState } from 'react';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, getDocs, doc, getDoc, query, orderBy, limit } from 'firebase/firestore';
import { app, db } from '@/lib/firebase';
import { DEFAULT_SETTINGS } from '@/lib/utils';
import { Icon } from '@/components/icons';
import Shell from '@/components/admin/Shell';
import { Overview, CarsPanel, ServicesPanel, PostsPanel } from '@/components/admin/panels';
import ToursPanel from '@/components/admin/tours';
import ProofsPanel from '@/components/admin/proofs';
import CelebrationsPanel from '@/components/admin/celebrations';
import ChatbotPanel from '@/components/admin/chatbot';
import SettingsPanel from '@/components/admin/settings';
import Palette from '@/components/admin/Palette';
import { ConfirmHost } from '@/components/admin/kit';

async function fetchAll() {
  const g = async (c) => (await getDocs(collection(db, c))).docs.map((x) => ({ id: x.id, ...x.data() }));
  const [cars, posts, units, st] = await Promise.all([g('cars'), g('posts'), g('units'), getDoc(doc(db, 'settings', 'site'))]);
  // koleksi baru 'proofs': jika aturan Firestore belum diperbarui, jangan gagalkan seluruh dashboard
  const proofs = await g('proofs').catch(() => []);
  const celeb = await getDoc(doc(db, 'settings', 'celebrations')).then((x) => (x.exists() && Array.isArray(x.data().items) ? x.data().items : [])).catch(() => []);
  const botDoc = await getDoc(doc(db, 'settings', 'chatbot')).then((x) => (x.exists() ? x.data() : {})).catch(() => ({}));
  const bot = { on: true, name: 'Asisten Virtual', welcome: '', fallback: '', ...botDoc, entries: Array.isArray(botDoc.entries) ? botDoc.entries : [] };
  // catatan pertanyaan yang belum terjawab; gagal dibaca = aturan Firestore "chatlogs" belum dipasang
  let chatlogs = [], chatlogsErr = false;
  try { chatlogs = (await getDocs(query(collection(db, 'chatlogs'), orderBy('t', 'desc'), limit(150)))).docs.map((x) => ({ id: x.id, ...x.data() })); } catch (e) { chatlogsErr = true; }
  const s = { ...DEFAULT_SETTINGS, ...(st.exists() ? st.data() : {}) };
  if (!Array.isArray(s.currencies) || !s.currencies.length) s.currencies = DEFAULT_SETTINGS.currencies;
  if (!Array.isArray(s.types) || !s.types.length) s.types = DEFAULT_SETTINGS.types;
  return {
    cars: cars.sort((a, b) => String(a.name).localeCompare(String(b.name))),
    posts: posts.sort((a, b) => String(b.date).localeCompare(String(a.date))),
    proofs: proofs.sort((a, b) => String(b.date || b.created).localeCompare(String(a.date || a.created))),
    celeb,
    bot,
    chatlogs,
    chatlogsErr,
    units: units.sort((a, b) => String(b.created).localeCompare(String(a.created))),
    s,
  };
}

function Login() {
  const [em, setEm] = useState('');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true); setMsg('');
    try { await signInWithEmailAndPassword(getAuth(app), em, pw); }
    catch (e) { setMsg('Email atau password salah'); }
    setBusy(false);
  };
  return (
    <div className="ad-login">
      <div className="ad-login-l"><span><Icon n="car" size={30} /></span><h1>Dashboard Admin</h1><p>Kelola armada, harga, paket tour, panduan wisata, dan pengaturan website Anda.</p></div>
      <div className="ad-login-r">
        <h2>Masuk</h2><p>Gunakan akun admin Anda.</p>
        <div className="ad-form">
          <div className="ad-f"><span className="ad-l">Email</span><input type="email" value={em} onChange={(e) => setEm(e.target.value)} autoComplete="username" /></div>
          <div className="ad-f"><span className="ad-l">Password</span><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" onKeyDown={(e) => e.key === 'Enter' && go()} /></div>
          {msg && <p className="ad-err">{msg}</p>}
          <button className="ad-btn" onClick={go} disabled={busy}>{busy ? 'Memproses…' : 'Masuk'}</button>
        </div>
      </div>
    </div>
  );
}

export default function Admin() {
  const [user, setUser] = useState(undefined);
  const [d, setD] = useState(null);
  const [view, setView] = useState('overview');
  const [toast, setToast] = useState(null);
  const [loadErr, setLoadErr] = useState('');
  const [intent, setIntent] = useState(null);
  const [pal, setPal] = useState(false);
  const [theme, setTheme] = useState(() => {
    try { const v = localStorage.getItem('ad-theme'); if (v) return v; return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch (e) { return 'light'; }
  });
  const go = useCallback((v, it) => { setView(v); setIntent(it ? { ...it, k: Date.now() } : null); window.scrollTo({ top: 0 }); }, []);
  const clearIntent = useCallback(() => setIntent(null), []);
  const toggleTheme = useCallback(() => setTheme((v) => (v === 'dark' ? 'light' : 'dark')), []);
  useEffect(() => { try { localStorage.setItem('ad-theme', theme); } catch (e) { /* abaikan */ } }, [theme]);
  useEffect(() => {
    const k = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPal((v) => !v); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  const notify = useCallback((msg, type = 'ok') => { setToast({ msg, type, k: Date.now() }); }, []);
  const reload = useCallback(async () => { setD(await fetchAll()); }, []);

  useEffect(() => onAuthStateChanged(getAuth(app), setUser), []);
  useEffect(() => { if (user) reload().catch((e) => setLoadErr(e.message || 'Gagal memuat data')); }, [user, reload]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3800); return () => clearTimeout(t); }, [toast]);

  if (user === undefined) return <div className="ad-boot"><div className="ad-spin" /></div>;
  if (!user) return <Login />;

  const p = { d, reload, notify, intent, clearIntent };
  return (
    <Shell view={view} setView={go} user={user} brand={d?.s.siteName || 'Admin'} onLogout={() => signOut(getAuth(app))} onSearch={() => setPal(true)} theme={theme} setTheme={setTheme}>
      {!d ? (loadErr ? <p className="ad-err">{loadErr}</p> : <div className="ad-skel"><i /><i /><i /></div>) : (
        <div key={view} className="ad-view">
          {view === 'overview' && <Overview d={d} go={go} user={user} />}
          {view === 'cars' && <CarsPanel {...p} />}
          {view === 'services' && <ServicesPanel {...p} />}
          {view === 'tours' && <ToursPanel {...p} />}
          {view === 'posts' && <PostsPanel {...p} />}
          {view === 'proofs' && <ProofsPanel {...p} />}
          {view === 'celebrations' && <CelebrationsPanel {...p} />}
          {view === 'chatbot' && <ChatbotPanel {...p} />}
          {view === 'settings' && <SettingsPanel {...p} />}
        </div>
      )}
      {d && <Palette open={pal} onClose={() => setPal(false)} d={d} go={go} toggleTheme={toggleTheme} />}
      <ConfirmHost />
      {toast && <div className={`ad-toast ${toast.type}`} role="status" key={toast.k}><Icon n={toast.type === 'ok' ? 'check' : 'close'} size={18} />{toast.msg}</div>}
    </Shell>
  );
}
