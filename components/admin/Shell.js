'use client';
import { useState } from 'react';
import { Icon } from '@/components/icons';

const NAV = [
  ['overview', 'Ringkasan', 'dash'],
  ['cars', 'Armada & Harga', 'car'],
  ['services', 'Car Wedding & Airport', 'heart'],
  ['tours', 'Paket Tour', 'compass'],
  ['posts', 'Artikel', 'doc'],
  ['settings', 'Pengaturan Web', 'gear'],
];

export default function Shell({ view, setView, user, onLogout, brand, children }) {
  const [open, setOpen] = useState(false);
  const cur = NAV.find((n) => n[0] === view);
  return (
    <div className="ad">
      <aside className={`ad-side${open ? ' open' : ''}`}>
        <div className="ad-brand"><span><Icon n="car" size={22} /></span><div><b>{brand}</b><small>Dashboard Admin</small></div></div>
        <nav aria-label="Menu admin">
          {NAV.map(([k, n, i]) => (
            <button key={k} className={view === k ? 'on' : ''} onClick={() => { setView(k); setOpen(false); }}><Icon n={i} size={19} />{n}</button>
          ))}
        </nav>
        <div className="ad-side-f">
          <a href="/" target="_blank" rel="noopener"><Icon n="ext" size={17} />Lihat website</a>
          <div className="ad-user"><span>{(user.email || 'A')[0].toUpperCase()}</span><p>{user.email}</p></div>
          <button onClick={onLogout}><Icon n="out" size={17} />Keluar</button>
        </div>
      </aside>
      {open && <div className="ad-scrim" onClick={() => setOpen(false)} />}
      <div className="ad-main">
        <header className="ad-top">
          <button className="ad-ic ad-burger" onClick={() => setOpen(true)} aria-label="Buka menu"><Icon n="menu" size={22} /></button>
          <h1>{cur?.[1]}</h1>
          <a className="ad-btn ghost sm" href="/" target="_blank" rel="noopener"><Icon n="ext" size={16} />Lihat website</a>
        </header>
        <main className="ad-content">{children}</main>
      </div>
    </div>
  );
}
