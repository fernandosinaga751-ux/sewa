'use client';
import { calcTour } from '@/lib/tourPrice';
import { money } from '@/lib/utils';
import { Icon } from '@/components/icons';
import { Field } from './kit';

export const blankCost = () => ({ items: [{ name: '', amount: '' }], margin: 20, open: [{ pax: 2, extra: 10 }] });
const rp = (n) => money(n, { code: 'IDR', symbol: 'Rp' });

export default function TourCost({ cost, onChange, included, rows, onUse }) {
  const r = calcTour(cost);
  const set = (k, v) => onChange({ ...cost, [k]: v });
  const upd = (k, i, patch) => set(k, cost[k].map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const rm = (k, i) => set(k, cost[k].filter((_, j) => j !== i));
  const fromIncluded = () => {
    const names = [...new DOMParser().parseFromString(included || '', 'text/html').querySelectorAll('li')].map((e) => e.textContent.trim()).filter(Boolean);
    const have = cost.items.filter((x) => x.name || x.amount);
    set('items', [...have, ...names.filter((n) => !have.some((x) => x.name === n)).map((name) => ({ name, amount: '' }))]);
  };
  return (
    <>
      <p className="ad-note">Data ini <b>hanya untuk admin</b>. Isi modal untuk seluruh rombongan (bukan per orang), dalam Rupiah.</p>
      <div className="ad-sec"><h4>1. Yang termasuk harga (modal)</h4>
        {cost.items.map((x, i) => (
          <div className="ad-rep" key={i}>
            <div className="ad-rep-h"><b>Biaya {i + 1}</b><button type="button" className="ad-ic sm" onClick={() => rm('items', i)} aria-label="Hapus biaya"><Icon n="trash" size={16} /></button></div>
            <div className="ad-r2">
              <Field label="Nama biaya"><input value={x.name} onChange={(e) => upd('items', i, { name: e.target.value })} placeholder="Mobil + BBM, supir, tiket, hotel…" /></Field>
              <Field label="Modal (Rp)"><input type="number" min="0" value={x.amount} onChange={(e) => upd('items', i, { amount: e.target.value })} /></Field>
            </div>
          </div>))}
        <button type="button" className="ad-btn ghost sm" onClick={() => set('items', [...cost.items, { name: '', amount: '' }])}><Icon n="plus" size={16} />Tambah biaya</button>{' '}
        <button type="button" className="ad-btn ghost sm" onClick={fromIncluded}>Ambil dari tab Termasuk</button>
      </div>
      <div className="ad-sec"><h4>2. Harga private trip</h4>
        <Field label="Margin (% dari modal)"><input type="number" min="0" value={cost.margin} onChange={(e) => set('margin', e.target.value)} /></Field>
        <p>Total modal: <b>{rp(r.modal)}</b><br />Harga private: <b>{rp(r.jual)}</b><br />Keuntungan bersih: <b>{rp(r.untung)}</b></p>
        {r.jual > 0 && <div>{(rows.length ? rows : [{ car: '' }]).map((x, i) => <button type="button" key={i} className="ad-btn ghost sm" onClick={() => onUse(i, r.jual)}>Pakai untuk {x.car || 'Private trip'}</button>)}</div>}
      </div>
      <div className="ad-sec"><h4>3. Harga open trip per pax</h4><p>Harga private dibagi jumlah pax, lalu ditambah keuntungan open trip.</p>
        {cost.open.map((o, i) => (
          <div className="ad-rep" key={i}>
            <div className="ad-rep-h"><b>Open trip {i + 1}</b><button type="button" className="ad-ic sm" onClick={() => rm('open', i)} aria-label="Hapus open trip"><Icon n="trash" size={16} /></button></div>
            <div className="ad-r2">
              <Field label="Jumlah pax"><input type="number" min="1" value={o.pax} onChange={(e) => upd('open', i, { pax: e.target.value })} /></Field>
              <Field label="Tambahan keuntungan (%)"><input type="number" min="0" value={o.extra} onChange={(e) => upd('open', i, { extra: e.target.value })} /></Field>
            </div>
            {r.modal > 0 && <p>Harga tampil: <b>{rp(r.open[i].perPax)} / pax</b><br />Total kotor ({r.open[i].pax} pax): <b>{rp(r.open[i].kotor)}</b><br />Modal: {rp(r.modal)}<br />Keuntungan bersih: <b>{rp(r.open[i].bersih)}</b> ({r.open[i].persen.toFixed(1)}% dari modal)</p>}
          </div>))}
        <button type="button" className="ad-btn ghost sm" onClick={() => set('open', [...cost.open, { pax: (Number(cost.open.at(-1)?.pax) || 0) + 2, extra: 10 }])}><Icon n="plus" size={16} />Tambah pilihan pax</button>
      </div>
    </>
  );
}
