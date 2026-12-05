'use client';
import { useCallback, useEffect, useState } from 'react';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { app, db } from '@/lib/firebase';
import { DEFAULT_SETTINGS } from '@/lib/utils';
import { Icon } from '@/components/icons';
import Shell from '@/components/admin/Shell';
import { Overview, CarsPanel, ServicesPanel, PostsPanel } from '@/components/admin/panels';
import ToursPanel from '@/components/admin/tours';
import SettingsPanel from '@/components/admin/settings';

async function fetchAll() {
  const g = async (c) => (await getDocs(collection(db, c))).docs.map((x) => ({ id: x.id, ...x.data() }));
  const [cars, posts, units, st] = await Promise.all([g('cars'), g('posts'), g('units'), getDoc(doc(db, 'settings', 'site'))]);
  const s = { ...DEFAULT_SETTINGS, ...(st.exists() ? st.data() : {}) };
  if (!Array.isArray(s.currencies) || !s.currencies.length) s.currencies = DEFAULT_SETTINGS.currencies;
  if (!Array.isArray(s.types) || !s.types.length) s.types = DEFAULT_SETTINGS.types;
  return {
    cars: cars.sort((a, b) => String(a.name).localeCompare(String(b.name))),
    posts: posts.sort((a, b) => String(b.date).localeCompare(String(a.date))),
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
      <div className="ad-login-l"><span><Icon n="car" size={30} /></span><h1>Dashboard Admin</h1><p>Kelola armada, harga, paket tour, artikel, dan pengaturan website Anda.</p></div>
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

  const notify = useCallback((msg, type = 'ok') => { setToast({ msg, type, k: Date.now() }); }, []);
  const reload = useCallback(async () => { setD(await fetchAll()); }, []);

  useEffect(() => onAuthStateChanged(getAuth(app), setUser), []);
  useEffect(() => { if (user) reload().catch((e) => setLoadErr(e.message || 'Gagal memuat data')); }, [user, reload]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3800); return () => clearTimeout(t); }, [toast]);

  if (user === undefined) return <div className="ad-boot"><div className="ad-spin" /></div>;
  if (!user) return <Login />;

  const p = { d, reload, notify };
  return (
    <Shell view={view} setView={setView} user={user} brand={d?.s.siteName || 'Admin'} onLogout={() => signOut(getAuth(app))}>
      {!d ? (loadErr ? <p className="ad-err">{loadErr}</p> : <div className="ad-skel"><i /><i /><i /></div>) : (
        <div key={view} className="ad-view">
          {view === 'overview' && <Overview d={d} go={setView} />}
          {view === 'cars' && <CarsPanel {...p} />}
          {view === 'services' && <ServicesPanel {...p} />}
          {view === 'tours' && <ToursPanel {...p} />}
          {view === 'posts' && <PostsPanel {...p} />}
          {view === 'settings' && <SettingsPanel {...p} />}
        </div>
      )}
      {toast && <div className={`ad-toast ${toast.type}`} role="status" key={toast.k}><Icon n={toast.type === 'ok' ? 'check' : 'close'} size={18} />{toast.msg}</div>}
    </Shell>
  );
}
