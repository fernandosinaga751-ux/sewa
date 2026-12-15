import { Icon } from './icons';
import { bln, fmtScore, scoreOf } from '@/lib/utils';

const initials = (name) => {
  const w = String(name || '').replace(/[*.]/g, ' ').split(/\s+/).filter(Boolean);
  return (w.slice(0, 2).map((x) => x[0]).join('') || '?').toUpperCase();
};

// Kartu ulasan bergaya marketplace perjalanan: avatar + nama + jenis perjalanan + mobil | skor + tanggal + isi ulasan
export default function ReviewCard({ r }) {
  const s = scoreOf(r);
  return (
    <article className="rv-card">
      <div className="rv-who">
        <span className="rv-av" aria-hidden="true">{initials(r.name)}</span>
        <div className="rv-id">
          <b className="rv-name">{r.name}</b>
          {(r.trip || r.detail) && <p><Icon n="compass" size={16} /><span>{r.trip || r.detail}</span></p>}
          {r.car && <p><Icon n="car" size={16} /><span>{r.car}</span></p>}
        </div>
      </div>
      <div className="rv-main">
        <div className="rv-top">
          <span className="rv-score" aria-label={`Skor ${fmtScore(s)} dari 10`}><Icon n="star" size={15} />{fmtScore(s)}<small>/10</small></span>
          {r.date && <span className="rv-when">Diulas {bln(r.date)}</span>}
          {r.source && <span className="rv-src">via {r.source}</span>}
        </div>
        <p className="rv-text">{r.text}</p>
        {r.helpful > 0 && <p className="rv-help"><Icon n="thumb" size={15} />{r.helpful} orang merasa terbantu</p>}
      </div>
    </article>
  );
}
