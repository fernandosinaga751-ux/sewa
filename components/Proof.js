import ReviewCard from './ReviewCard';
import { Photo } from './ui';
import { bln } from '@/lib/utils';

// Testimoni (kartu bergaya marketplace perjalanan)
export function Testimonials({ items }) {
  return <div className="rv-stack">{items.map((t) => <ReviewCard key={t.id} r={t} />)}</div>;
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
