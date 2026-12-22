'use client';
import { useEffect, useState } from 'react';
import { money, tgl } from '@/lib/utils';
import { Icon } from './icons';

export default function TripBooking({ name, url, rows, currencies, wa }) {
  const list = currencies.filter((c) => rows.some((r) => Number(r.p?.[c.code]) > 0));
  const [code, setCode] = useState(list[0]?.code);
  const [car, setCar] = useState(0);
  const [today, setToday] = useState('');
  useEffect(() => { const d = new Date(); setToday(new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)); }, []);
  const cur = list.find((c) => c.code === code) || list[0];
  const price = (r) => (cur && Number(r?.p?.[cur.code]) > 0 ? money(r.p[cur.code], cur) : '');

  const send = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const r = rows[car];
    const msg = [
      'Halo, saya mau booking paket trip.', '',
      `Paket: ${name}`,
      r && `Mobil: ${r.car}`,
      `Harga: ${price(r) || 'mohon diinformasikan'}`,
      `Tanggal berangkat: ${tgl(f.date + 'T00:00:00')}`,
      `Jumlah peserta: ${f.pax} orang`,
      `Nama: ${f.nama}`,
      `No. WhatsApp: ${f.hp}`,
      `Lokasi jemput: ${f.jemput}`,
      f.note && `Catatan: ${f.note}`,
      '', url,
    ].filter((x) => x !== undefined && x !== false && x !== 0 && x !== null).join('\n');
    window.location.href = `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <form className="bf" onSubmit={send}>
      <h2>Form booking</h2>
      {list.length > 1 && <label>Mata uang<select value={code} onChange={(e) => setCode(e.target.value)}>{list.map((c) => <option key={c.code}>{c.code}</option>)}</select></label>}
      {rows.length > 0 && <label>Pilihan mobil<select value={car} onChange={(e) => setCar(Number(e.target.value))}>{rows.map((r, i) => <option key={i} value={i}>{r.car}{price(r) ? ` (${price(r)})` : ''}</option>)}</select></label>}
      <div className="bf-2">
        <label>Tanggal berangkat<input type="date" name="date" min={today} required /></label>
        <label>Jumlah peserta<input type="number" name="pax" min="1" max="100" defaultValue="2" required /></label>
      </div>
      <label>Nama<input name="nama" autoComplete="name" required /></label>
      <label>Nomor WhatsApp<input type="tel" name="hp" autoComplete="tel" minLength="8" required /></label>
      <label>Lokasi jemput<input name="jemput" placeholder="Contoh: Bandara Kualanamu" required /></label>
      <label>Catatan (opsional)<textarea name="note" rows="3" /></label>
      <p className="bf-p" aria-live="polite"><span>Harga paket</span><b>{price(rows[car]) || 'Dikonfirmasi admin'}</b></p>
      <button className="btn wa" type="submit"><Icon n="wa" size={18} />Kirim booking lewat WhatsApp</button>
      <small>Booking berlaku setelah admin mengonfirmasi jadwal dan pembayaran.</small>
    </form>
  );
}
