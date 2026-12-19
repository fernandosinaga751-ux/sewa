'use client';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Icon } from './icons';
import Lightbox from './Lightbox';

// Galeri ala marketplace tour: 1 foto besar di kiri + sampai 4 foto kecil (grid 2x2) di kanan, langsung tampil 5 foto.
// Jumlah foto kurang dari 5 tetap rapi (tata letak menyesuaikan). Klik foto membuka semua foto di lightbox.
export function TourGallery({ imgs, alt }) {
  const [open, setOpen] = useState(-1);
  const n = imgs.length;
  if (!n) return <div className="tg tg1"><div className="ph" aria-hidden="true"><Icon n="car" size={72} /></div></div>;
  const show = imgs.slice(0, 5);
  const k = show.length;
  return (
    <div className={`tg tg-n${k}`}>
      {show.map((u, i) => (
        <button key={`${u}-${i}`} type="button" className={`tg-c ${['tg-a','tg-bb','tg-cc','tg-dd','tg-ee'][i]}`} onClick={() => setOpen(i)} aria-label={i === 0 ? 'Perbesar foto utama' : `Perbesar foto ${i + 1}`}>
          <Image src={u} alt={i === 0 ? alt : `${alt}, foto ${i + 1}`} fill priority={i === 0}
            sizes={i === 0 ? '(max-width:860px) 100vw, 580px' : '(max-width:860px) 50vw, 290px'} style={{ objectFit: 'cover' }} />
        </button>
      ))}
      {n > 1 && <button type="button" className="tg-b" onClick={() => setOpen(0)}><Icon n="gallery" size={18} />Galeri foto{n > 5 ? ` (${n})` : ''}</button>}
      <Lightbox imgs={imgs} index={open} setIndex={setOpen} alt={alt} />
    </div>
  );
}

// Tab navigasi yang menempel di atas; tab aktif mengikuti bagian yang sedang dibaca
export function TourTabs({ items }) {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean);
    const io = new IntersectionObserver((es) => {
      const v = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (v) setActive(v.target.id);
    }, { rootMargin: '-30% 0px -60% 0px' });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);
  return (
    <nav className="ttabs" aria-label="Bagian paket tour">
      <div className="ttabs-in">{items.map((i) => <a key={i.id} href={`#${i.id}`} className={active === i.id ? 'on' : ''} aria-current={active === i.id ? 'true' : undefined}>{i.label}</a>)}</div>
    </nav>
  );
}

// Tabel harga: jenis mobil x mata uang yang dipilih pengunjung
export function TourPrices({ rows, currencies, wa, name }) {
  const avail = currencies.filter((c) => rows.some((r) => Number(r.p?.[c.code]) > 0));
  const list = avail.length ? avail : currencies.slice(0, 1);
  const [code, setCode] = useState(list[0]?.code);
  useEffect(() => {
    try { const v = localStorage.getItem('cur'); if (v && list.some((c) => c.code === v)) setCode(v); } catch (e) { /* abaikan */ }
  }, []); // eslint-disable-line
  const pick = (c) => { setCode(c); try { localStorage.setItem('cur', c); } catch (e) { /* abaikan */ } };
  const cur = list.find((c) => c.code === code) || list[0];
  const fmt = (n) => `${cur.symbol} ${Number(n).toLocaleString(cur.code === 'IDR' ? 'id-ID' : 'en-US')}`;
  return (
    <div>
      {list.length > 1 && (
        <div className="cur" role="group" aria-label="Pilih mata uang">
          {list.map((c) => <button type="button" key={c.code} className={c.code === cur.code ? 'on' : ''} onClick={() => pick(c.code)} aria-pressed={c.code === cur.code}>{c.code}</button>)}
        </div>
      )}
      <div className="tp">
        {rows.map((r, i) => {
          const v = Number(r.p?.[cur.code]) || 0;
          const msg = `Halo, saya tertarik paket tour ${name} dengan ${r.car}${v ? ` (${fmt(v)})` : ''}`;
          return (
            <div className="tp-r" key={i}>
              <div className="tp-c"><Icon n="car" size={20} /><b>{r.car}</b></div>
              <div className="tp-p">{v ? <><b>{fmt(v)}</b><small>per paket</small></> : <b>Hubungi kami</b>}</div>
              <a className="btn s wa" href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener"><Icon n="wa" size={16} />Pesan</a>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function WishButton({ id }) {
  const [on, setOn] = useState(false);
  useEffect(() => { try { setOn((JSON.parse(localStorage.getItem('wish') || '[]')).includes(id)); } catch (e) { /* abaikan */ } }, [id]);
  const toggle = () => {
    try {
      const a = JSON.parse(localStorage.getItem('wish') || '[]');
      const next = a.includes(id) ? a.filter((x) => x !== id) : [...a, id];
      localStorage.setItem('wish', JSON.stringify(next));
      setOn(next.includes(id));
    } catch (e) { setOn(!on); }
  };
  return <button type="button" className={`wish${on ? ' on' : ''}`} onClick={toggle} aria-pressed={on}><Icon n="heart" size={18} />{on ? 'Tersimpan di Wishlist' : 'Tambahkan ke Wishlist'}</button>;
}
