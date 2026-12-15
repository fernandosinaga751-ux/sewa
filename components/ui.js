import Link from 'next/link';
import Image from 'next/image';
import { priceList, minPrice, rp, waLink, carImgs, tourFrom } from '@/lib/utils';
import { bodyHtml, excerpt } from '@/lib/richtext';
import { Icon } from './icons';
import Slider from './Slider';
import PhotoGrid from './PhotoGrid';

export function JsonLd({ data }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export function PageHead({ title, sub }) {
  return (
    <div className="phead"><div className="w"><h1>{title}</h1>{sub && <p>{sub}</p>}</div></div>
  );
}

export function Photo({ src, alt, priority }) {
  return src
    ? <Image src={src} alt={alt} fill sizes="(max-width:700px) 100vw, 380px" priority={priority} style={{ objectFit: 'cover' }} />
    : <div className="ph" aria-hidden="true"><Icon n="car" size={56} /></div>;
}

export function CarCard({ c, s }) {
  const m = minPrice(c);
  return (
    <article className="car">
      <Link href={`/armada/${c.id}`} className="car-im" tabIndex={-1} aria-hidden="true"><Photo src={carImgs(c)[0]} alt="" /><span className="tag">{c.type}</span></Link>
      <div className="car-b">
        <h3><Link href={`/armada/${c.id}`}>{c.name}</Link></h3>
        <ul className="spec"><li><Icon n="users" size={16} />{c.seats} kursi</li><li><Icon n="gear" size={16} />{c.trans}</li></ul>
        <div className="car-f">
          <p className="pr">{m ? <><small>Mulai</small><b>{rp(m)}</b><small>per hari</small></> : <b>Hubungi kami</b>}</p>
          <div className="car-a">
            <Link className="btn s" href={`/armada/${c.id}`}>Lihat harga</Link>
            <a className="btn s wa ico" aria-label={`Pesan ${c.name} lewat WhatsApp`} href={waLink(s, `Halo, saya ingin sewa ${c.name} di Medan`)} target="_blank" rel="noopener"><Icon n="wa" size={18} /></a>
          </div>
        </div>
      </div>
    </article>
  );
}

export function PriceTable({ c, s }) {
  const list = priceList(c);
  if (!list.length) return <p>Hubungi kami untuk informasi harga {c.name}.</p>;
  return (
    <div className="pks">
      {list.map((x) => (
        <div className="pk" key={x.k}>
          <h3>{x.l}</h3>
          <p className="pk-p"><b>{rp(x.v)}</b><small>per hari</small></p>
          <a className="btn s wa" href={waLink(s, `Halo, saya ingin pesan ${c.name} paket ${x.l} (${rp(x.v)})`)} target="_blank" rel="noopener"><Icon n="wa" size={16} />Pesan paket ini</a>
        </div>
      ))}
    </div>
  );
}

// Isi artikel / bagian halaman: HTML hasil editor (sudah dibersihkan), atau teks lama dengan "## subjudul"
//  shift     : geser level judul hasil paste (1 = H2 jadi H3) agar urutan heading halaman tetap benar
//  alt       : alt cadangan untuk gambar hasil paste yang tidak punya alt
//  className : kelas tambahan pembungkus
export function Body({ text, fmt, shift, alt, className = '' }) {
  return <div className={`prose${className ? ' ' + className : ''}`} dangerouslySetInnerHTML={{ __html: bodyHtml(text, fmt, { shift, alt }) }} />;
}

// Ilustrasi hero: mobil melaju (roda berputar, marka jalan bergerak)
export function CarScene() {
  return (
    <div className="scene" aria-hidden="true">
      <div className="sun" data-par="0.14" />
      <div className="carx" data-parx="0.22">
      <svg viewBox="0 0 520 214" className="carsvg">
        <path d="M30 168 L28 112 Q28 92 52 84 L96 66 Q104 62 118 62 L300 62 Q330 62 352 84 L398 108 L462 116 Q490 122 494 144 L496 164 Q496 168 490 168 Z" fill="#f2f5f2" />
        <path d="M72 108 L88 80 Q94 72 106 72 L190 72 L190 108 Z" fill="#0e3b36" />
        <path d="M200 72 L296 72 Q316 74 330 92 L348 108 L200 108 Z" fill="#0e3b36" />
        <path d="M196 72 V166" stroke="#c9d4d0" strokeWidth="2" />
        <rect x="34" y="118" width="10" height="16" rx="3" fill="#e5484d" />
        <rect x="474" y="124" width="18" height="10" rx="4" fill="#f4b41a" />
        <path d="M78 168 A42 42 0 0 1 162 168 Z" fill="#0e3b36" />
        <path d="M362 168 A42 42 0 0 1 446 168 Z" fill="#0e3b36" />
        {[120, 404].map((x) => (
          <g key={x}>
            <circle cx={x} cy="168" r="34" fill="#11201e" />
            <g className="wheel" style={{ transformOrigin: `${x}px 168px` }}>
              <circle cx={x} cy="168" r="19" fill="#cfd8d4" />
              <path d={`M${x} 152 V184 M${x - 16} 168 H${x + 16} M${x - 11} 157 L${x + 11} 179 M${x + 11} 157 L${x - 11} 179`} stroke="#11201e" strokeWidth="3" />
            </g>
          </g>
        ))}
      </svg>
      </div>
    </div>
  );
}

// Kartu unit untuk halaman Our Service (Car Wedding, Airport Transfer, Tour Sumatera)
export function UnitCard({ u, s, svc }) {
  const isTour = svc.slug === 'tour-sumatera';
  const isAir = svc.slug === 'airport-transfer';
  const label = u.name || svc.title;
  const dsc = isTour ? excerpt(u.desc, undefined, 220) : u.desc;
  const msg = isAir
    ? `Halo, saya ingin pesan airport transfer${u.desc ? ` (unit: ${u.desc.slice(0, 60)})` : ''}`
    : isTour ? `Halo, saya tertarik dengan paket tour ${u.name}` : `Halo, saya ingin sewa mobil pengantin ${u.name}`;
  if (isAir) {
    return (
      <article className="car unit air">
        <div className="air-p"><PhotoGrid imgs={carImgs(u)} alt={`${svc.title} ${label}`} /></div>
        <div className="car-b">
          {u.desc && <p className="ud">{u.desc}</p>}
          <div className="car-f"><a className="btn wa" href={waLink(s, msg)} target="_blank" rel="noopener"><Icon n="wa" size={18} />Hubungi WA</a></div>
        </div>
      </article>
    );
  }
  return (
    <article className="car unit">
      <Slider imgs={carImgs(u)} alt={`${svc.title} ${label}`} compact />
      <div className="car-b">
        {u.name && <h3>{u.name}</h3>}
        {isTour && u.duration && <p className="dur"><Icon n="clock" size={16} />{u.duration}</p>}
        {dsc && <p className="ud">{dsc}</p>}
        <div className="car-f">
          {!isAir && <p className="pr">{u.price ? <><small>Harga</small><b>{rp(u.price)}</b></> : <b>Hubungi kami</b>}</p>}
          <a className="btn wa" href={waLink(s, msg)} target="_blank" rel="noopener"><Icon n="wa" size={18} />{isAir ? 'Hubungi WA' : isTour ? 'Tanya paket ini' : 'Pesan via WhatsApp'}</a>
        </div>
      </div>
    </article>
  );
}

// Teks bebas dari admin: paragraf dipisah baris kosong, baris berawalan "- " jadi daftar poin
export function Rich({ text }) {
  const blocks = String(text || '').split(/\n\s*\n/).filter((b) => b.trim());
  return blocks.map((b, i) => {
    const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.every((l) => l.startsWith('- '))) return <ul key={i} className="rich">{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>;
    return <p key={i} className="rich-p">{lines.join(' ')}</p>;
  });
}

// Kartu paket tour: klik membuka halaman detail paket
export function TourCard({ u, s }) {
  const from = tourFrom(u, s.currencies);
  const href = `/paket-tour/${u.id}`;
  const summary = excerpt(u.desc, undefined, 200);
  return (
    <article className="car tour">
      <Link href={href} className="car-im" tabIndex={-1} aria-hidden="true"><Photo src={carImgs(u)[0]} alt="" />{u.duration && <span className="tag">{u.duration}</span>}</Link>
      <div className="car-b">
        <h3><Link href={href}>{u.name}</Link></h3>
        {u.highlight && <p className="dur"><Icon n="compass" size={16} />{u.highlight}</p>}
        {summary && <p className="ud ud-c">{summary}</p>}
        <div className="car-f">
          <p className="pr">{from ? <><small>Mulai</small><b>{from}</b></> : <b>Hubungi kami</b>}</p>
          <div className="car-a">
            <Link className="btn s" href={href}>Lihat detail</Link>
            <a className="btn s wa ico" aria-label={`Tanya paket ${u.name} lewat WhatsApp`} href={waLink(s, `Halo, saya tertarik dengan paket tour ${u.name}`)} target="_blank" rel="noopener"><Icon n="wa" size={18} /></a>
          </div>
        </div>
      </div>
    </article>
  );
}
