'use client';
import { useEffect, useState } from 'react';

// Baris judul yang berganti otomatis (slot vertikal). Kata pertama tampil lebih lama,
// setelah kata terakhir kembali ke kata pertama tanpa lompatan.
export default function RotatingWord({ words, first = 3200, hold = 2400 }) {
  const list = [...words, words[0]];
  const last = list.length - 1;
  const [i, setI] = useState(0);
  const [anim, setAnim] = useState(true);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || i >= last) return;
    const t = setTimeout(() => { setAnim(true); setI((v) => v + 1); }, i === 0 ? first : hold);
    return () => clearTimeout(t);
  }, [i, last, first, hold]);

  useEffect(() => {
    if (i !== last) return;
    const t = setTimeout(() => { setAnim(false); setI(0); }, 800);
    return () => clearTimeout(t);
  }, [i, last]);

  return (
    <span className="rw">
      <span className="rw-t" style={{ transform: `translateY(-${(i * 100) / list.length}%)`, transition: anim ? 'transform .75s cubic-bezier(.7,0,.2,1)' : 'none' }}>
        {list.map((w, k) => <span className="rw-i" key={k}><span data-w={w} /></span>)}
      </span>
    </span>
  );
}
