// Perhitungan harga paket tour. Dibulatkan ke atas ke ribuan rupiah.
const up = (n) => Math.ceil(Math.round(n) / 1000) * 1000;
export function calcTour({ items = [], margin = 0, open = [] } = {}) {
  const modal = items.reduce((t, x) => t + (Number(x.amount) || 0), 0);
  const jual = up(modal * (1 + (Number(margin) || 0) / 100));
  return {
    modal, jual, untung: jual - modal,
    open: open.map((o) => {
      const pax = Math.max(1, Math.floor(Number(o.pax) || 1));
      const perPax = up((jual / pax) * (1 + (Number(o.extra) || 0) / 100));
      const kotor = perPax * pax;
      return { pax, perPax, kotor, bersih: kotor - modal, persen: modal ? ((kotor - modal) / modal) * 100 : 0 };
    }),
  };
}
