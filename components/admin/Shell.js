'use client';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/icons';

export const NAV = [
  ['overview', 'Ringkasan', 'dash', 'Ringkasan'],
  ['cars', 'Armada & Harga', 'car', 'Armada'],
  ['services', 'Car Wedding & Airport', 'heart', 'Layanan'],
  ['tours', 'Paket Tour', 'compass', 'Tour'],
  ['posts', 'Panduan Wisata', 'doc', 'Panduan'],
  ['proofs', 'Testimoni & Serah Terima', 'star', 'Testimoni'],
  ['celebrations', 'Perayaan & Promo', 'spark', 'Perayaan'],
  ['chatbot', 'Chat Otomatis', 'chat', 'Chat'],
  ['settings', 'Pengaturan Web', 'gear', 'Atur'],
];

const read = (k, f) => { try { const v = localStorage.getItem(k); return v === null ? f : v; } catch (e) { return f; } };

export default function Shell({ view, setView, user, onLogout, brand, onSearch, theme, setTheme, children }) {
  const [col, setCol] = useState(() => read('ad-col', '0') === '1');
  const [menu, setMenu] = useState(false);
  const ref = useRef(null);
  const cur = NAV.find((n) => n[0] === view);
  useEffect(() => { try { localStorage.setItem('ad-col', col ? '1' : '0'); } catch (e) { /* abaikan */ } }, [col]);
  useEffect(() => {
    if (!menu) return;
    const c = (e) => { if (!ref.current?.contains(e.target)) setMenu(false); };
    document.addEventListener('mousedown', c);
    return () => document.removeEventListener('mousedown', c);
  }, [menu]);
  const name = (user.email || 'admin').split('@')[0];
  return (
    <div className="ad" data-theme={theme} data-col={col ? '1' : '0'}>
      <aside className="ad-side">
        <div className="ad-brand">
          <span><Icon n="car" size={20} /></span>
          <div><b>{brand}</b><small>Dashboard</small></div>
          <button className="ad-ic sm ad-colb" onClick={() => setCol(!col)} aria-label={col ? 'Perluas menu' : 'Ciutkan menu'}><Icon n={col ? 'next' : 'prev'} size={16} /></button>
        </div>
        <nav aria-label="Menu admin">
          {NAV.map(([k, n, i]) => (
            <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)} title={n} aria-current={view === k ? 'page' : undefined}><Icon n={i} size={19} /><span>{n}</span></button>
          ))}
        </nav>
        <div className="ad-side-f">
          <a href="/" target="_blank" rel="noopener" title="Lihat website"><Icon n="ext" size={18} /><span>Lihat website</span></a>
        </div>
      </aside>
      <div className="ad-main">
        <header className="ad-top">
          <div className="ad-crumb"><span>Dashboard</span><i>/</i><b>{cur?.[1]}</b></div>
          <button className="ad-cmd" onClick={onSearch}><Icon n="search" size={16} /><span>Cari atau jalankan perintah</span><kbd>Ctrl K</kbd></button>
          <button className="ad-ic ad-cmd-m" onClick={onSearch} aria-label="Cari"><Icon n="search" size={19} /></button>
          <button className="ad-ic" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Ganti tema" title="Ganti tema"><Icon n={theme === 'dark' ? 'sun' : 'moon'} size={19} /></button>
          <div className="ad-me" ref={ref}>
            <button className="ad-av" onClick={() => setMenu(!menu)} aria-label="Menu akun" aria-expanded={menu}>{name[0].toUpperCase()}</button>
            {menu && <div className="ad-menu" role="menu">
              <div className="ad-menu-h"><b>{name}</b><small>{user.email}</small></div>
              <a href="/" target="_blank" rel="noopener"><Icon n="ext" size={16} />Lihat website</a>
              <button onClick={onLogout}><Icon n="out" size={16} />Keluar</button>
            </div>}
          </div>
        </header>
        <main className="ad-content">{children}</main>
      </div>
      <nav className="ad-bnav" aria-label="Menu bawah">
        {NAV.map(([k, n, i, s]) => <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)} aria-label={n}><Icon n={i} size={21} /><span>{s}</span></button>)}
      </nav>
    </div>
  );
}
