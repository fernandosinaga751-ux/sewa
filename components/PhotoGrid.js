'use client';
import Image from 'next/image';
import { useState } from 'react';
import { Icon } from './icons';
import Lightbox from './Lightbox';
import { cldUrl } from '@/lib/utils';

// Galeri foto lanskap: foto utama lebar + deretan foto kecil. Foto ditampilkan utuh (tidak terpotong),
// sisa ruang diisi latar buram dari foto yang sama. Klik foto untuk memperbesar.
export default function PhotoGrid({ imgs, alt }) {
  const n = imgs.length;
  const [open, setOpen] = useState(-1);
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
      <Lightbox imgs={imgs} index={open} setIndex={setOpen} alt={alt} />
    </div>
  );
}
