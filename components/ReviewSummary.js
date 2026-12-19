import { Icon } from './icons';
import { bln, fmtScore, toPairs } from '@/lib/utils';

// Ringkasan skor (gaya marketplace perjalanan): skor besar, rincian per aspek, dan topik yang sering dibahas.
// Angka berasal dari Admin > Pengaturan Web > Ulasan, sesuai halaman penyedia di marketplace (bukan hitungan website ini).
export default function ReviewSummary({ sum, compact }) {
  if (!sum || !sum.score) return null;
  const sub = toPairs(sum.sub), topics = toPairs(sum.topics);
  return (
    <section className={`rv-sum${compact ? ' c' : ''}`} aria-label={`Rating ${fmtScore(sum.score)} dari ${sum.count} ulasan di ${sum.source}`}>
      <div className="rv-sum-main">
        <div className="rv-big" aria-hidden="true"><span>{fmtScore(sum.score)}</span></div>
        <div>
          <p className="rv-label">{sum.label}</p>
          <p className="rv-cnt">Dari {sum.count} review</p>
          <p className="rv-by">Oleh traveler di <b>{sum.source}</b></p>
        </div>
      </div>
      {sub.length > 0 && !compact && (
        <ul className="rv-bars" aria-label="Rincian skor">
          {sub.map(([n, v]) => (
            <li key={n}><span>{n}</span><span className="rv-bar"><i style={{ width: `${Math.max(0, Math.min(100, Number(v) * 10))}%` }} /></span><b>{fmtScore(v)}</b></li>
          ))}
        </ul>
      )}
      {topics.length > 0 && !compact && (
        <div className="rv-topics">
          <p>Yang banyak dibahas tentang {sum.vendor}</p>
          <ul>{topics.map(([n, c]) => <li key={n}><Icon n="check" size={14} />{n} <b>({c})</b></li>)}</ul>
        </div>
      )}
      <p className="rv-note">Ulasan untuk <b>{sum.vendor}</b> di {sum.source}{sum.asOf ? `, data per ${bln(sum.asOf)}` : ''}.{' '}
        {sum.url && <a href={sum.url} target="_blank" rel="noopener noreferrer">Lihat di {sum.source}</a>}</p>
    </section>
  );
}
