'use client';
import { useMemo, useState } from 'react';
import ReviewCard from './ReviewCard';
import { scoreOf } from '@/lib/utils';

const SORTS = [['baru', 'Terbaru'], ['tinggi', 'Skor tertinggi'], ['rendah', 'Skor terendah']];
const RANGES = [['semua', 'Semua skor'], ['9', 'Skor 9 - 10'], ['7', 'Skor 7 - 8,9'], ['0', 'Di bawah 7']];
const inRange = (s, k) => (k === 'semua' ? true : k === '9' ? s >= 9 : k === '7' ? s >= 7 && s < 9 : s < 7);

// Daftar ulasan dengan "Urutkan dari" dan filter skor. Semua ulasan tetap ada di HTML awal (baik untuk SEO).
export default function ReviewList({ items, step = 24 }) {
  const [sort, setSort] = useState('baru');
  const [range, setRange] = useState('semua');
  const [limit, setLimit] = useState(step);
  const rows = useMemo(() => {
    const r = items.filter((x) => inRange(scoreOf(x), range));
    const by = { baru: (a, b) => String(b.date).localeCompare(String(a.date)), tinggi: (a, b) => scoreOf(b) - scoreOf(a) || String(b.date).localeCompare(String(a.date)), rendah: (a, b) => scoreOf(a) - scoreOf(b) || String(b.date).localeCompare(String(a.date)) };
    return r.sort(by[sort]);
  }, [items, sort, range]);
  return (
    <div className="rv-list">
      <div className="rv-ctl">
        <label><span>Urutkan dari</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>{SORTS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <label><span>Tampilkan</span>
          <select value={range} onChange={(e) => { setRange(e.target.value); setLimit(step); }}>{RANGES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <p className="rv-count" aria-live="polite">{rows.length} ulasan</p>
      </div>
      <h2 className="rv-h">Ulasan pengguna</h2>
      {rows.slice(0, limit).map((r) => <ReviewCard key={r.id} r={r} />)}
      {rows.length === 0 && <p className="empty">Tidak ada ulasan pada rentang skor ini.</p>}
      {rows.length > limit && <button type="button" className="btn ghost" onClick={() => setLimit(limit + step)}>Tampilkan lebih banyak</button>}
    </div>
  );
}
