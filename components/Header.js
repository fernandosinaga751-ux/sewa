'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons';
import { SERVICES } from '@/lib/services';

export default function Header({ wa, phone, brand = 'Sewa Mobil Di Medan', logo = '' }) {
  const words = brand.split(' ');
  const last = words.pop();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [sc, setSc] = useState(false);
  const [dd, setDd] = useState(false);
  const [acc, setAcc] = useState(false);
  const ddRef = useRef(null);
  const on = (h) => (h === '/' ? path === '/' : path.startsWith(h));
  const hover = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;

  useEffect(() => {
    const f = () => setSc(window.scrollY > 12);
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);
  useEffect(() => { setOpen(false); setDd(false); }, [path]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const k = (e) => { if (e.key === 'Escape') { setOpen(false); setDd(false); } };
    window.addEventListener('keydown', k);
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open]);
  useEffect(() => {
    if (!dd) return;
    const c = (e) => { if (!ddRef.current?.contains(e.target)) setDd(false); };
    document.addEventListener('mousedown', c);
    return () => document.removeEventListener('mousedown', c);
  }, [dd]);

  const tab = open ? 0 : -1;
  return (
    <header className={`sh${sc ? ' sc' : ''}${open ? ' open' : ''}`}>
      <div className="w sh-in">
        <Link className="lg" href="/" aria-label={`${brand}, ke beranda`}>
          <span className={`lg-i${logo ? ' has' : ''}`}>{logo ? <img src={logo} alt="" width="38" height="38" /> : <Icon n="car" size={22} />}</span>
          <span>{words.join(' ')} <b>{last}</b></span>
        </Link>
        <nav className="dnav" aria-label="Menu utama">
          <Link href="/" className={on('/') ? 'on' : ''} aria-current={on('/') ? 'page' : undefined}>Home</Link>
          <Link href="/armada" className={on('/armada') ? 'on' : ''} aria-current={on('/armada') ? 'page' : undefined}>Armada</Link>
          <div className="dd" ref={ddRef} onMouseEnter={() => hover() && setDd(true)} onMouseLeave={() => hover() && setDd(false)}>
            <button type="button" className={`dd-b${on('/layanan') || dd ? ' on' : ''}`} aria-expanded={dd} aria-haspopup="true" aria-controls="dd-p" onClick={() => setDd(!dd)}>
              Our Service<Icon n="chev" size={16} />
            </button>
            <div className={`dd-p${dd ? ' show' : ''}`} id="dd-p">
              <div className="dd-c">
                {SERVICES.map((s) => (
                  <Link key={s.slug} href={`/layanan/${s.slug}`} className="dd-i" tabIndex={dd ? 0 : -1}>
                    <span className="ic"><Icon n={s.icon} size={20} /></span>
                    <span><b>{s.title}</b><small>{s.short}</small></span>
                  </Link>
                ))}
                <Link href="/layanan" className="dd-all" tabIndex={dd ? 0 : -1}>Lihat semua layanan</Link>
              </div>
            </div>
          </div>
          <Link href="/panduan-wisata" className={on('/panduan-wisata') ? 'on' : ''} aria-current={on('/panduan-wisata') ? 'page' : undefined}>Panduan Wisata</Link>
          <Link href="/testimoni" className={on('/testimoni') ? 'on' : ''} aria-current={on('/testimoni') ? 'page' : undefined}>Testimoni</Link>
          <Link href="/kontak" className={on('/kontak') ? 'on' : ''} aria-current={on('/kontak') ? 'page' : undefined}>Kontak</Link>
        </nav>
        <a className="btn s wa dcta" href={wa} target="_blank" rel="noopener"><Icon n="wa" size={16} />Chat WhatsApp</a>
        <button className="burger" aria-label={open ? 'Tutup menu' : 'Buka menu'} aria-expanded={open} aria-controls="panel" onClick={() => setOpen(!open)}>
          <span /><span /><span />
        </button>
      </div>
      <div className="panel" id="panel">
        <nav aria-label="Menu seluler">
          <Link href="/" className={on('/') ? 'on' : ''} style={{ '--i': 0 }} tabIndex={tab}>Home</Link>
          <Link href="/armada" className={on('/armada') ? 'on' : ''} style={{ '--i': 1 }} tabIndex={tab}>Armada</Link>
          <div className="acc">
            <button type="button" className={`acc-h${on('/layanan') ? ' on' : ''}`} style={{ '--i': 2 }} aria-expanded={acc} onClick={() => setAcc(!acc)} tabIndex={tab}>
              Our Service<Icon n="chev" size={26} />
            </button>
            <div className={`acc-b${acc ? ' show' : ''}`}>
              <div>
                {SERVICES.map((s) => <Link key={s.slug} href={`/layanan/${s.slug}`} tabIndex={acc && open ? 0 : -1}><Icon n={s.icon} size={18} />{s.title}</Link>)}
              </div>
            </div>
          </div>
          <Link href="/panduan-wisata" className={on('/panduan-wisata') ? 'on' : ''} style={{ '--i': 3 }} tabIndex={tab}>Panduan Wisata</Link>
          <Link href="/testimoni" className={on('/testimoni') ? 'on' : ''} style={{ '--i': 4 }} tabIndex={tab}>Testimoni</Link>
          <Link href="/kontak" className={on('/kontak') ? 'on' : ''} style={{ '--i': 5 }} tabIndex={tab}>Kontak</Link>
        </nav>
        <div className="panel-f" style={{ '--i': 6 }}>
          <a className="btn wa" href={wa} target="_blank" rel="noopener" tabIndex={tab}><Icon n="wa" size={18} />Chat WhatsApp</a>
          <a className="panel-tel" href={'tel:' + phone} tabIndex={tab}><Icon n="phone" size={16} />{phone}</a>
        </div>
      </div>
    </header>
  );
}
