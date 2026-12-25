// Perhitungan harga paket tour. Harga dibulatkan ke atas ke ribuan rupiah.
const up = (n) => Math.ceil(Math.round(n) / 1000) * 1000;
const num = (v) => Number(v) || 0;
const int = (v) => Math.max(1, Math.floor(num(v) || 1));

// Data versi sebelumnya (amount, extra) disesuaikan ke bentuk baru
export const upgradeCost = (c) => ({
  ...c,
  pax: c.pax || 2,
  reserve: c.reserve || 0,
  items: (c.items || []).map((x) => ({ name: x.name || '', qty: x.qty ?? 1, price: x.price ?? x.amount ?? '', per: x.per || 'group' })),
  open: (c.open || []).map((o) => ({ pax: o.pax, add: o.add ?? o.extra ?? 0, unit: o.unit || '%' })),
});

export function calcTour({ items = [], margin = 0, reserve = 0, pax = 2, open = [] } = {}) {
  // Harga private untuk n orang: biaya per orang ikut dikali n
  const priv = (n) => {
    const biaya = items.reduce((t, x) => t + num(x.qty) * num(x.price) * (x.per === 'person' ? n : 1), 0);
    const modal = Math.round(biaya * (1 + num(reserve) / 100));
    const jual = up(modal * (1 + num(margin) / 100));
    return { pax: n, biaya, modal, jual, untung: jual - modal };
  };
  return {
    ...priv(int(pax)),
    open: open.map((o) => {
      const n = int(o.pax);
      const p = priv(n);
      const dasar = p.jual / n; // acuan: harga private dibagi pax
      const tambah = o.unit === '%' ? (dasar * num(o.add)) / 100 : num(o.add);
      const perPax = up(dasar + tambah);
      const bersih = perPax * n - p.modal;
      return { pax: n, privat: p.jual, modal: p.modal, dasar, perPax, kotor: perPax * n, bersih, persen: p.modal ? (bersih / p.modal) * 100 : 0 };
    }),
  };
}
