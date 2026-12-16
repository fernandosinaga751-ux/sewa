'use client';
import { useEffect, useState } from 'react';
import { Icon } from './icons';

// Tombol bagikan (artikel, paket tour, dsb.): WhatsApp, Facebook, X, Telegram, Gmail, Email, salin tautan,
// dan menu bagikan bawaan HP (lewat menu ini pengunjung bisa kirim ke Instagram, TikTok, LINE, dan aplikasi lain).
//  kind  : jenis halaman untuk laporan Analytics (article / tour)
//  label : teks pada kelompok tombol, misalnya "Bagikan paket tour"
//  cta   : kalimat ajakan sebelum tautan pada isi email
export default function ShareBar({ url, path, title, text, compact, kind = 'article', label = 'Bagikan artikel', cta = 'Baca selengkapnya' }) {
  const [u, setU] = useState(url);
  const [native, setNative] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // jika NEXT_PUBLIC_SITE_URL belum diisi, pakai alamat yang sedang dibuka
    if (!process.env.NEXT_PUBLIC_SITE_URL && path) setU(window.location.origin + path);
    setNative(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, [path]);

  const e = encodeURIComponent;
  const mailBody = `${title}\n\n${text ? text + '\n\n' : ''}${cta}: ${u}`;
  const links = [
    { k: 'fb', n: 'fb', l: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${e(u)}` },
    { k: 'wa', n: 'wa', l: 'WhatsApp', href: `https://wa.me/?text=${e(`${title}\n${u}`)}` },
    { k: 'x', n: 'x', l: 'X', href: `https://twitter.com/intent/tweet?text=${e(title)}&url=${e(u)}` },
    { k: 'tele', n: 'tg', l: 'Telegram', href: `https://t.me/share/url?url=${e(u)}&text=${e(title)}` },
    { k: 'gm', n: 'mailopen', l: 'Gmail', href: `https://mail.google.com/mail/?view=cm&fs=1&su=${e(title)}&body=${e(mailBody)}` },
    { k: 'em', n: 'mail', l: 'Email', href: `mailto:?subject=${e(title)}&body=${e(mailBody)}`, same: true },
  ];

  const share = () => { navigator.share({ title, text: text || title, url: u }).catch(() => {}); };
  const copy = async () => {
    try { await navigator.clipboard.writeText(u); } catch (err) {
      const t = document.createElement('textarea');
      t.value = u; t.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); } catch (e2) { /* diabaikan */ }
      t.remove();
    }
    setDone(true); setTimeout(() => setDone(false), 2200);
  };

  return (
    <div className={`shr${compact ? ' c' : ''}`} role="group" aria-label={label} data-share-type={kind}>
      <span className="shr-t">Bagikan:</span>
      {native && <button type="button" className="shr-b" data-share="menu_hp" onClick={share} title="Bagikan" aria-label="Bagikan lewat aplikasi lain"><Icon n="share" size={17} /><span>Bagikan</span></button>}
      {links.map((x) => (
        <a key={x.k} className={`shr-b ${x.k}`} data-share={x.l.toLowerCase()} href={x.href} title={x.l} aria-label={`Bagikan lewat ${x.l}`}
          {...(x.same ? {} : { target: '_blank', rel: 'noopener noreferrer' })}><Icon n={x.n} size={17} /><span>{x.l}</span></a>
      ))}
      <button type="button" className="shr-b" data-share="salin_link" onClick={copy} title="Salin tautan" aria-label="Salin tautan halaman ini"><Icon n={done ? 'check' : 'link'} size={17} /><span>{done ? 'Tersalin!' : 'Salin link'}</span></button>
      <span className="shr-live" aria-live="polite">{done ? 'Tautan disalin' : ''}</span>
    </div>
  );
}
