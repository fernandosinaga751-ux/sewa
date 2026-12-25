'use client';
import { calcTour } from '@/lib/tourPrice';
import { money } from '@/lib/utils';
import { Icon } from '@/components/icons';
import { Field } from './kit';

export const blankCost = () => ({ items: [{ name: '', qty: 1, price: '', per: 'group' }], pax: 2, reserve: 0, margin: 20, open: [{ pax: 2, add: 10, unit: '%' }] });
const rp = (n) => money(Math.round(n), { code: 'IDR', symbol: 'Rp' });
// Komponen yang umum dipakai menyusun harga paket tour
const COMMON = [['Sewa mobil (per hari)', 'group'], ['BBM', 'group'], ['Supir (per hari)', 'group'], ['Tol dan parkir', 'group'], ['Uang makan dan inap supir', 'group'], ['Tour guide', 'group'], ['Penginapan (per orang per malam)', 'person'], ['Makan (per orang per kali)', 'person'], ['Tiket wisata', 'person'], ['Tiket kapal / penyeberangan', 'person'], ['Air mineral', 'person'], ['Asuransi perjalanan', 'person'], ['Dokumentasi', 'group']];

export default function TourCost({ cost, onChange, included, rows, onUse }) {
  const r = calcTour(cost);
  const set = (k, v) => onChange({ ...cost, [k]: v });
  const upd = (k, i, patch) => set(k, cost[k].map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const rm = (k, i) => set(k, cost[k].filter((_, j) => j !== i));
  const addNames = (list) => {
    const have = cost.items.filter((x) => x.name || x.price);
    set('items', [...have, ...list.filter(([n]) => !have.some((x) => x.name === n)).map(([name, per]) => ({ name, qty: 1, price: '', per }))]);
  };
  const fromIncluded = () => addNames([...new DOMParser().parseFromString(included || '', 'text/html').querySelectorAll('li')].map((e) => [e.textContent.trim(), 'group']).filter(([n]) => n));
  return (
    <>
      <p className="ad-note">Data ini <b>hanya untuk admin</b>, dalam Rupiah. Subtotal = jumlah × harga satuan. Biaya <b>per orang</b> otomatis dikali jumlah pax.</p>
      <div className="ad-sec"><h4>1. Komponen biaya</h4>
        <button type="button" className="ad-btn ghost sm" onClick={() => addNames(COMMON)}><Icon n="spark" size={16} />Isi komponen umum</button>{' '}
        <button type="button" className="ad-btn ghost sm" onClick={fromIncluded}>Ambil dari tab Termasuk</button>
        {cost.items.map((x, i) => (
          <div className="ad-rep" key={i}>
            <div className="ad-rep-h"><b>{x.name || `Biaya ${i + 1}`}: {rp((Number(x.qty) || 0) * (Number(x.price) || 0))}{x.per === 'person' ? ' / orang' : ''}</b><button type="button" className="ad-ic sm" onClick={() => rm('items', i)} aria-label="Hapus biaya"><Icon n="trash" size={16} /></button></div>
            <Field label="Nama biaya"><input value={x.name} onChange={(e) => upd('items', i, { name: e.target.value })} /></Field>
            <div className="ad-r3">
              <Field label="Jumlah (hari/malam/kali)"><input type="number" min="0" value={x.qty} onChange={(e) => upd('items', i, { qty: e.target.value })} /></Field>
              <Field label="Harga satuan (Rp)"><input type="number" min="0" value={x.price} onChange={(e) => upd('items', i, { price: e.target.value })} /></Field>
              <Field label="Dihitung"><select value={x.per} onChange={(e) => upd('items', i, { per: e.target.value })}><option value="group">Per rombongan</option><option value="person">Per orang</option></select></Field>
            </div>
          </div>))}
        <button type="button" className="ad-btn ghost sm" onClick={() => set('items', [...cost.items, { name: '', qty: 1, price: '', per: 'group' }])}><Icon n="plus" size={16} />Tambah biaya</button>
      </div>
      <div className="ad-sec"><h4>2. Harga private trip</h4>
        <div className="ad-r3">
          <Field label="Jumlah peserta private"><input type="number" min="1" value={cost.pax} onChange={(e) => set('pax', e.target.value)} /></Field>
          <Field label="Biaya tak terduga (%)"><input type="number" min="0" value={cost.reserve} onChange={(e) => set('reserve', e.target.value)} /></Field>
          <Field label="Margin private (%)"><input type="number" min="0" value={cost.margin} onChange={(e) => set('margin', e.target.value)} /></Field>
        </div>
        <p>Total biaya: {rp(r.biaya)}<br />Total modal: <b>{rp(r.modal)}</b><br />Harga private ({r.pax} pax): <b>{rp(r.jual)}</b><br />Keuntungan bersih: <b>{rp(r.untung)}</b></p>
        {r.jual > 0 && <div>{(rows.length ? rows : [{ car: '' }]).map((x, i) => <button type="button" key={i} className="ad-btn ghost sm" onClick={() => onUse(i, r.jual)}>Pakai untuk {x.car || 'Private trip'}</button>)}</div>}
      </div>
      <div className="ad-sec"><h4>3. Harga open trip per pax</h4><p>Harga private untuk jumlah pax tersebut dibagi rata, lalu ditambah margin per pax.</p>
        {cost.open.map((o, i) => {
          const x = r.open[i];
          return (
            <div className="ad-rep" key={i}>
              <div className="ad-rep-h"><b>Open trip {i + 1}</b><button type="button" className="ad-ic sm" onClick={() => rm('open', i)} aria-label="Hapus open trip"><Icon n="trash" size={16} /></button></div>
              <div className="ad-r3">
                <Field label="Jumlah pax"><input type="number" min="1" value={o.pax} onChange={(e) => upd('open', i, { pax: e.target.value })} /></Field>
                <Field label="Margin per pax"><input type="number" min="0" value={o.add} onChange={(e) => upd('open', i, { add: e.target.value })} /></Field>
                <Field label="Jenis margin"><select value={o.unit} onChange={(e) => upd('open', i, { unit: e.target.value })}><option value="%">Persen (%)</option><option value="rp">Rupiah per pax</option></select></Field>
              </div>
              {x.modal > 0 && <p>Acuan private: {rp(x.privat)} ÷ {x.pax} = {rp(x.dasar)}<br />Harga tampil: <b>{rp(x.perPax)} / pax</b><br />Total kotor: <b>{rp(x.kotor)}</b><br />Modal: {rp(x.modal)}<br />Keuntungan bersih: <b>{rp(x.bersih)}</b> ({x.persen.toFixed(1)}% dari modal)</p>}
            </div>
          );
        })}
        <button type="button" className="ad-btn ghost sm" onClick={() => set('open', [...cost.open, { pax: (Number(cost.open.at(-1)?.pax) || 0) + 2, add: 10, unit: '%' }])}><Icon n="plus" size={16} />Tambah pilihan pax</button>
      </div>
    </>
  );
}
