import './link.css';
import { getSettings, getCars, getUnits } from '@/lib/data';
import { TRIP_URL, carImgs, cldUrl, waNum, gaId, gtmId } from '@/lib/utils';
import Analytics from '@/components/Analytics';
import { Icon } from '@/components/icons';

export const revalidate = 60;
export const metadata = { title: 'Tautan', description: 'Booking sewa mobil, paket trip Sumatera Utara, WhatsApp, email, dan alamat kami.', alternates: { canonical: '/link' } };

export default async function LinkPage() {
  const [s, cars, tours] = await Promise.all([getSettings(), getCars(), getUnits('tour-sumatera')]);
  const thumb = (list) => { const src = list.map((x) => carImgs(x)[0]).find(Boolean); return src ? cldUrl(src, 'c_fill,w_800,h_360,f_auto,q_auto') : ''; };
  const wa = (n) => `https://wa.me/${waNum(n)}?text=${encodeURIComponent('Halo, saya lihat tautan di Instagram. Mau tanya sewa mobil.')}`;
  const big = [
    { href: 'https://booking.dearmarentcar.com', title: 'Booking Mobil', sub: 'Pilih mobil dan pesan', img: thumb(cars), icon: 'key' },
    { href: TRIP_URL, title: 'Trip SUMUT', sub: 'Paket private dan open trip', img: thumb(tours), icon: 'compass' },
  ];
  const rows = [
    s.wa && { href: wa(s.wa), title: 'WhatsApp 1', sub: s.wa, icon: 'wa' },
    s.phone2 && { href: wa(s.phone2), title: 'WhatsApp 2', sub: s.phone2, icon: 'wa' },
    s.email && { href: `mailto:${s.email}`, title: 'Email', sub: s.email, icon: 'mail' },
    s.address && { href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.mapQuery || s.address)}`, title: 'Alamat', sub: s.address, icon: 'pin' },
  ].filter(Boolean);
  return (
    <main className="lk">
      <Analytics id={gaId(s)} gtm={gtmId(s)} />
      <header>
        <img className="lk-logo" src={s.logo ? cldUrl(s.logo, 'c_pad,w_192,h_192,b_white,f_auto') : '/logo.png'} alt="" width="84" height="84" />
        <h1>{s.siteName}</h1>
        <p>Sewa mobil dan paket wisata dari Medan</p>
      </header>
      {big.map((c) => (
        <a key={c.title} className="lk-big" href={c.href}>
          <span className="lk-im">{c.img ? <img src={c.img} alt="" /> : <Icon n={c.icon} size={48} />}</span>
          <span className="lk-cap"><b>{c.title}</b><small>{c.sub}</small></span>
        </a>
      ))}
      {rows.map((r) => (
        <a key={r.title} className="lk-row" href={r.href} target={r.href.startsWith('mailto:') ? undefined : '_blank'} rel="noopener">
          <span className="lk-ic"><Icon n={r.icon} size={22} /></span>
          <span><b>{r.title}</b><small>{r.sub}</small></span>
        </a>
      ))}
      <footer><a href="https://www.dearmarentcar.com">www.dearmarentcar.com</a></footer>
    </main>
  );
}
