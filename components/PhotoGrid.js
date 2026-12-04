'use client';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons';
import { cldUrl } from '@/lib/utils';

// Galeri foto lanskap: foto utama lebar + deretan foto kecil. Foto ditampilkan utuh (tidak terpotong),
// sisa ruang diisi latar buram dari foto yang sama. Klik foto untuk memperbesar.
export default function PhotoGrid({ imgs, alt }) {
  const n = imgs.length;
  const [open, setOpen] = useState(-1);

  useEffect(() => {
    if (open < 0) return;
    const k = (e) => {
      if (e.key === 'Escape') setOpen(-1);
      if (e.key === 'ArrowRight') setOpen((o) => (o + 1) % n);
      if (e.key === 'ArrowLeft') setOpen((o) => (o - 1 + n) % n);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', k);
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, n]);

  if (!n) return <div className="gal"><div className="pg-c"><div className="ph" aria-hidden="true"><Icon n="car" size={64} /></div></div></div>;

  const cell = (u, i, big) => (
    <button type="button" key={u} className="pg-c" onClick={() => setOpen(i)} aria-label={`Perbesar foto ${i + 1} dari ${n}`}>
      <span className="pg-bg" aria-hidden="true" style={{ backgroundImage: `url("${cldUrl(u, 'c_limit,w_80,q_30,f_auto')}")` }} />
      <Image src={u} alt={i === 0 ? alt : `${alt}, foto ${i + 1}`} fill sizes={big ? '(max-width:700px) 100vw, 560px' : '(max-width:700px) 33vw, 180px'} priority={i === 0} style={{ objectFit: 'contain' }} />
    </button>
  );

  return (
    <div className="gal">
      {cell(imgs[0], 0, true)}
      {n > 1 && <div className="pg-s" style={{ '--n': Math.min(n - 1, 5) }}>{imgs.slice(1).map((u, i) => cell(u, i + 1, false))}</div>}
      {open >= 0 && createPortal(
        <div className="lb" role="dialog" aria-modal="true" aria-label={`Foto ${alt}`} onClick={() => setOpen(-1)}>
          <button className="lb-x" aria-label="Tutup" onClick={() => setOpen(-1)}>×</button>
          <img src={cldUrl(imgs[open], 'c_limit,w_1800,f_auto,q_auto')} alt={`${alt}, foto ${open + 1}`} onClick={(e) => e.stopPropagation()} />
          {n > 1 && <>
            <button className="sl-b l" aria-label="Foto sebelumnya" onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + n) % n); }}><Icon n="prev" size={22} /></button>
            <button className="sl-b r" aria-label="Foto berikutnya" onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % n); }}><Icon n="next" size={22} /></button>
            <span className="lb-c">{open + 1} / {n}</span>
          </>}
        </div>,
        document.body,
      )}
    </div>
  );
}
