'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@/components/icons';
import { NAV } from './Shell';

const SVN = { 'car-wedding': 'Car Wedding', 'airport-transfer': 'Airport Transfer', 'tour-sumatera': 'Paket Tour' };

// Pencarian & perintah cepat (Ctrl/Cmd + K)
export default function Palette({ open, onClose, d, go, toggleTheme }) {
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const inp = useRef(null);
  useEffect(() => { if (open) { setQ(''); setI(0); setTimeout(() => inp.current?.focus(), 40); } }, [open]);

  const items = useMemo(() => {
    const a = [
      ...NAV.map(([k, n, ic]) => ({ g: 'Pindah ke', t: n, ic, run: () => go(k) })),
      { g: 'Buat baru', t: 'Tambah mobil', ic: 'plus', run: () => go('cars', { action: 'new' }) },
      { g: 'Buat baru', t: 'Tambah paket tour', ic: 'plus', run: () => go('tours', { action: 'new' }) },
      { g: 'Buat baru', t: 'Tambah perayaan (Natal, Imlek, dll.)', ic: 'spark', run: () => go('celebrations', { action: 'new' }) },
      { g: 'Buat baru', t: 'Tambah tanya-jawab chat otomatis', ic: 'chat', run: () => go('chatbot', { action: 'new' }) },
      { g: 'Buat baru', t: 'Tulis panduan wisata', ic: 'plus', run: () => go('posts', { action: 'new' }) },
      { g: 'Buat baru', t: 'Tambah unit Car Wedding', ic: 'heart', run: () => go('services', { action: 'new', svc: 'car-wedding' }) },
      { g: 'Buat baru', t: 'Tambah unit Airport Transfer', ic: 'plane', run: () => go('services', { action: 'new', svc: 'airport-transfer' }) },
      { g: 'Pengaturan', t: 'Kontak, WhatsApp & alamat', ic: 'phone', run: () => go('settings', { tab: 'kontak' }) },
      { g: 'Pengaturan', t: 'Instagram & TikTok', ic: 'ig', run: () => go('settings', { tab: 'sosial' }) },
      { g: 'Pengaturan', t: 'Logo, SEO & Google Ads', ic: 'shield', run: () => go('settings', { tab: 'brand' }) },
      { g: 'Pengaturan', t: 'Mata uang', ic: 'tag', run: () => go('settings', { tab: 'mata' }) },
      { g: 'Pengaturan', t: 'Jenis mobil', ic: 'car', run: () => go('settings', { tab: 'jenis' }) },
      { g: 'Lainnya', t: 'Ganti tema terang / gelap', ic: 'moon', run: toggleTheme },
      { g: 'Lainnya', t: 'Lihat website', ic: 'ext', run: () => window.open('/', '_blank') },
    ];
    d.cars.forEach((c) => a.push({ g: 'Mobil', t: c.name, sub: c.type, ic: 'car', run: () => go('cars', { action: 'edit', id: c.id }) }));
    d.units.forEach((u) => a.push({ g: u.service === 'tour-sumatera' ? 'Paket tour' : 'Unit layanan', t: u.name || (u.desc || 'Unit').slice(0, 50), sub: SVN[u.service], ic: u.service === 'tour-sumatera' ? 'compass' : u.service === 'car-wedding' ? 'heart' : 'plane', run: () => go(u.service === 'tour-sumatera' ? 'tours' : 'services', { action: 'edit', id: u.id, svc: u.service }) }));
    d.posts.forEach((p) => a.push({ g: 'Panduan Wisata', t: p.title, ic: 'doc', run: () => go('posts', { action: 'edit', id: p.id }) }));
    return a;
  }, [d, go, toggleTheme]);

  const list = items.filter((x) => `${x.t} ${x.sub || ''} ${x.g}`.toLowerCase().includes(q.toLowerCase())).slice(0, 40);
  const pick = (x) => { onClose(); x.run(); };
  const key = (e) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'ArrowDown') { e.preventDefault(); setI((v) => Math.min(v + 1, list.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setI((v) => Math.max(v - 1, 0)); }
    if (e.key === 'Enter' && list[i]) pick(list[i]);
  };
  useEffect(() => { document.querySelector('.ad-pal li.on')?.scrollIntoView({ block: 'nearest' }); }, [i]);
  if (!open) return null;
  return (
    <div className="ad-pov" onClick={onClose}>
      <div className="ad-pal" role="dialog" aria-modal="true" aria-label="Cari dan perintah cepat" onClick={(e) => e.stopPropagation()} onKeyDown={key}>
        <div className="ad-pal-i"><Icon n="search" size={19} /><input ref={inp} placeholder="Cari mobil, paket, panduan, atau perintah…" value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} /><kbd>Esc</kbd></div>
        <ul>
          {list.map((x, n) => (
            <li key={n} className={n === i ? 'on' : ''} onMouseEnter={() => setI(n)} onClick={() => pick(x)}>
              {(n === 0 || list[n - 1].g !== x.g) && <em className="ad-pal-g">{x.g}</em>}
              <div><span><Icon n={x.ic} size={17} /></span><b>{x.t}</b>{x.sub && <small>{x.sub}</small>}</div>
            </li>
          ))}
          {!list.length && <p className="ad-pal-e">Tidak ada hasil untuk &quot;{q}&quot;.</p>}
        </ul>
      </div>
    </div>
  );
}
