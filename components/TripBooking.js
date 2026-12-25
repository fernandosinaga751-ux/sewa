'use client';
import { useEffect, useState } from 'react';
import { money, tgl } from '@/lib/utils';
import { track } from '@/lib/track';
import { Icon } from './icons';

export default function TripBooking({ name, url, rows, currencies, wa, open = [] }) {
  const [type, setType] = useState('private');
  const [grp, setGrp] = useState(0);
  const isOpen = type === 'open' && open[grp];
  const idr = (n) => money(n, { code: 'IDR', symbol: 'Rp' });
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
      isOpen ? `Jenis: Open Trip (${isOpen.pax} pax)` : 'Jenis: Private Trip', !isOpen && r ? `Pilihan: ${r.car}` : '', `Harga: ${isOpen ? `${idr(isOpen.price)} per pax` : price(r) || 'mohon diinformasikan'}`, url].filter(Boolean).join('\n');
    const info = { method: 'whatsapp', package_name: name, trip_type: isOpen ? 'open' : 'private' };
    track('click_whatsapp', info); track('generate_lead', info);
    window.location.href = `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <form className="bf" onSubmit={send}>
      <label>Tanggal berangkat<input type="date" name="date" min={today} required /></label>
      {open.length > 0 && (
        <div className="cur" role="group" aria-label="Jenis trip">
          {[['private', 'Private Trip'], ['open', 'Open Trip']].map(([k, n]) => <button type="button" key={k} className={type === k ? 'on' : ''} aria-pressed={type === k} onClick={() => setType(k)}>{n}</button>)}
        </div>
      )}
      {isOpen && <label>Jumlah peserta open trip<select value={grp} onChange={(e) => setGrp(Number(e.target.value))}>{open.map((o, i) => <option key={i} value={i}>{o.pax} pax - {idr(o.price)} / pax</option>)}</select></label>}
      {!isOpen && rows.length > 1 && <label>Pilihan mobil<select value={car} onChange={(e) => setCar(Number(e.target.value))}>{rows.map((r, i) => <option key={i} value={i}>{r.car}</option>)}</select></label>}
      {!isOpen && list.length > 1 && (
        <div className="cur" role="group" aria-label="Pilih mata uang">
          {list.map((c) => <button type="button" key={c.code} className={c.code === code ? 'on' : ''} aria-pressed={c.code === code} onClick={() => setCode(c.code)}>{c.code}</button>)}
        </div>
      )}
      <p className="bf-p" aria-live="polite"><span>{isOpen ? 'Harga per pax' : `Harga${rows.length === 1 ? ` (${rows[0].car})` : ''}`}</span><b>{isOpen ? idr(isOpen.price) : price(rows[car]) || 'Dikonfirmasi admin'}</b></p>
      <button className="btn wa" type="submit"><Icon n="wa" size={18} />Pesan</button>
    </form>
  );
}
