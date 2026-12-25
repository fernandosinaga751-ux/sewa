import './link.css';
import { getSettings, getCars, getUnits } from '@/lib/data';
import { TRIP_URL, carImgs, cldUrl, waNum, gaId, gtmId } from '@/lib/utils';
import Analytics from '@/components/Analytics';
import { Icon } from '@/components/icons';

export const revalidate = 60;
export const metadata = { title: 'Tautan', description: 'Booking sewa mobil, paket trip Sumatera Utara, WhatsApp, email, dan alamat kami.', alternates: { canonical: 'https://link.dearmarentcar.com' } };

export default async function LinkPage() {
  const [s, cars, tours] = await Promise.all([getSettings(), getCars(), getUnits('tour-sumatera')]);
  const thumb = (list) => { const src = list.map((x) => carImgs(x)[0]).find(Boolean); return src ? cldUrl(src, 'c_fill,w_440,h_600,f_auto,q_auto') : ''; };
  const wa = (n) => `https://wa.me/${waNum(n)}?text=${encodeURIComponent('Halo, saya lihat tautan di Instagram. Mau tanya sewa mobil.')}`;
  const main = 'https://www.dearmarentcar.com';
  const cards = [
    { href: main, title: 'Sewa Mobil Medan', sub: 'dearmarentcar.com', tag: 'Sewa mobil', img: thumb(cars), icon: 'car' },
    { href: TRIP_URL, title: 'Trip SUMUT', sub: 'Private dan open trip', tag: 'Paket wisata', img: thumb(tours), icon: 'compass' },
  ];
  const map = s.address && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.mapQuery || s.address)}`;
  const rows = [
    s.wa && { href: wa(s.wa), title: 'WhatsApp 1', sub: s.wa, icon: 'wa', color: '#22c55e' },
    s.phone2 && { href: wa(s.phone2), title: 'WhatsApp 2', sub: s.phone2, icon: 'wa', color: '#14b8a6' },
    s.email && { href: `mailto:${s.email}`, title: 'Email', sub: s.email, icon: 'mail', color: '#3b82f6' },
    map && { href: map, title: 'Alamat', sub: s.address, icon: 'pin', color: '#a855f7' },
    ...(s.links || []).filter((l) => /^(https?:\/\/|mailto:|tel:)/i.test(l.url)).map((l) => ({ href: l.url, title: l.title, sub: l.url.replace(/^(https?:\/\/(www\.)?|mailto:|tel:)/i, '').replace(/\/$/, ''), icon: 'link', color: '#f4b41a' })),
  ].filter(Boolean);
  const dock = [
    { href: main, label: 'Sewa mobil', icon: 'car' }, { href: TRIP_URL, label: 'Trip SUMUT', icon: 'compass' },
    s.wa && { href: wa(s.wa), label: 'WhatsApp', icon: 'wa' }, map && { href: map, label: 'Alamat', icon: 'pin' },
  ].filter(Boolean);
  return (
    <main className="lk">
      <Analytics id={gaId(s)} gtm={gtmId(s)} />
      <div className="lk-top">
        <img className="lk-logo" src={s.logo ? cldUrl(s.logo, 'c_pad,w_96,h_96,b_white,f_auto') : '/logo.png'} alt="" width="44" height="44" />
        <span>{s.siteName}</span>
      </div>
      <h1 className="lk-sr">Sewa mobil dan paket wisata</h1>
      <div className="lk-cards">
        {cards.map((c) => (
          <a key={c.title} className="lk-card" href={c.href}>
            {c.img ? <img src={c.img} alt="" /> : <span className="lk-none"><Icon n={c.icon} size={56} /></span>}
            <span className="lk-tag">{c.tag}</span>
            <span className="lk-cap"><b>{c.title}</b><small>{c.sub}</small></span>
          </a>
        ))}
      </div>
      <h2>Hubungi kami</h2>
      <ul className="lk-list">
        {rows.map((r) => (
          <li key={r.title + r.href} style={{ '--c': r.color }}>
            <a href={r.href} target={r.href.startsWith('mailto:') ? undefined : '_blank'} rel="noopener">
              <span><b>{r.title}</b><small>{r.sub}</small></span><Icon n={r.icon} size={22} />
            </a>
          </li>
        ))}
      </ul>
      <p className="lk-web"><a href={main}>www.dearmarentcar.com</a></p>
      <div className="lk-dock">{dock.map((d) => <a key={d.label} href={d.href} aria-label={d.label}><Icon n={d.icon} size={22} /></a>)}</div>
    </main>
  );
}
