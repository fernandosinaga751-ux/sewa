'use client';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons';
import { cldUrl } from '@/lib/utils';

// Tampilan foto layar penuh (lewat portal agar tidak terkurung kartu induk)
export default function Lightbox({ imgs, index, setIndex, alt }) {
  const n = imgs.length;
  const open = index >= 0;
  useEffect(() => {
    if (!open) return;
    const k = (e) => {
      if (e.key === 'Escape') setIndex(-1);
      if (e.key === 'ArrowRight') setIndex((index + 1) % n);
      if (e.key === 'ArrowLeft') setIndex((index - 1 + n) % n);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', k);
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, index, n, setIndex]);
  if (!open) return null;
  return createPortal(
    <div className="lb" role="dialog" aria-modal="true" aria-label={`Foto ${alt}`} onClick={() => setIndex(-1)}>
      <button className="lb-x" aria-label="Tutup" onClick={() => setIndex(-1)}>×</button>
      <img src={cldUrl(imgs[index], 'c_limit,w_1800,f_auto,q_auto')} alt={`${alt}, foto ${index + 1}`} onClick={(e) => e.stopPropagation()} />
      {n > 1 && <>
        <button className="sl-b l" aria-label="Foto sebelumnya" onClick={(e) => { e.stopPropagation(); setIndex((index - 1 + n) % n); }}><Icon n="prev" size={22} /></button>
        <button className="sl-b r" aria-label="Foto berikutnya" onClick={(e) => { e.stopPropagation(); setIndex((index + 1) % n); }}><Icon n="next" size={22} /></button>
        <span className="lb-c">{index + 1} / {n}</span>
      </>}
    </div>,
    document.body,
  );
}
