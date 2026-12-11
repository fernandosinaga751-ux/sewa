import { Icon } from './icons';
import { Photo } from './ui';
import { bln } from '@/lib/utils';

export function Stars({ n = 5 }) {
  const v = Math.max(1, Math.min(5, Math.round(Number(n) || 5)));
  return (
    <span className="stars" role="img" aria-label={`${v} dari 5 bintang`}>
      {[0, 1, 2, 3, 4].map((i) => <span key={i} className={i < v ? 'on' : ''}><Icon n="star" size={16} /></span>)}
    </span>
  );
}

// Testimoni pelanggan (teks dari pelanggan nyata; foto pelanggan opsional)
export function Testimonials({ items }) {
  return (
    <div className="tst-grid">
      {items.map((t) => (
        <figure className="tst" key={t.id}>
          <Stars n={t.rating} />
          <blockquote><p>{t.text}</p></blockquote>
          <figcaption>
            {t.img && <span className="tst-av"><Photo src={t.img} alt={`Foto ${t.name}`} /></span>}
            <span><b>{t.name}</b><small>{[t.detail, bln(t.date)].filter(Boolean).join(' · ')}</small></span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

// Foto serah terima unit ke pelanggan
export function Handovers({ items }) {
  return (
    <div className="ho-grid">
      {items.map((h) => (
        <figure className="ho" key={h.id}>
          <div className="ho-im"><Photo src={h.img} alt={`Serah terima ${h.car || 'unit mobil'} kepada pelanggan${h.caption ? ': ' + h.caption : ''}`} /></div>
          <figcaption>
            {h.car && <b>{h.car}</b>}
            {h.caption && <span>{h.caption}</span>}
            {h.date && <small>{bln(h.date)}</small>}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
