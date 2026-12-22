'use client';
import { useEffect, useState } from 'react';
import { money, tgl } from '@/lib/utils';
import { Icon } from './icons';

export default function TripBooking({ name, url, rows, currencies, wa }) {
  const [car, setCar] = useState(0);
  const [today, setToday] = useState('');
  const list = currencies.filter((c) => rows.some((r) => Number(r.p?.[c.code]) > 0));
  const [code, setCode] = useState(list[0]?.code);
  const cur = list.find((c) => c.code === code);
  useEffect(() => {
    const d = new Date(); setToday(new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10));
    const n = Number(new URLSearchParams(window.location.search).get('mobil'));
    if (rows[n]) setCar(n); // mobil yang dipilih di web utama
  }, [rows]);
  const price = (r) => (cur && Number(r?.p?.[cur.code]) > 0 ? money(r.p[cur.code], cur) : '');

  const send = (e) => {
    e.preventDefault();
    const date = new FormData(e.currentTarget).get('date');
    const r = rows[car];
    const msg = ['Halo, saya mau pesan paket trip.', `Paket: ${name}`, `Tanggal: ${tgl(date + 'T00:00:00')}`,
      r ? `Pilihan: ${r.car}` : '', `Harga: ${price(r) || 'mohon diinformasikan'}`, url].filter(Boolean).join('\n');
    window.location.href = `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <form className="bf" onSubmit={send}>
      <label>Tanggal berangkat<input type="date" name="date" min={today} required /></label>
      {rows.length > 1 && <label>Pilihan mobil<select value={car} onChange={(e) => setCar(Number(e.target.value))}>{rows.map((r, i) => <option key={i} value={i}>{r.car}</option>)}</select></label>}
      {list.length > 1 && (
        <div className="cur" role="group" aria-label="Pilih mata uang">
          {list.map((c) => <button type="button" key={c.code} className={c.code === code ? 'on' : ''} aria-pressed={c.code === code} onClick={() => setCode(c.code)}>{c.code}</button>)}
        </div>
      )}
      <p className="bf-p" aria-live="polite"><span>Harga{rows.length === 1 ? ` (${rows[0].car})` : ''}</span><b>{price(rows[car]) || 'Dikonfirmasi admin'}</b></p>
      <button className="btn wa" type="submit"><Icon n="wa" size={18} />Pesan</button>
    </form>
  );
}
