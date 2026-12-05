import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getUnits, getSettings } from '@/lib/data';
import { JsonLd, Rich } from '@/components/ui';
import { TourGallery, TourTabs, TourPrices, WishButton } from '@/components/TourParts';
import { Icon } from '@/components/icons';
import { SITE, carImgs, cldUrl, OG_T, tourRows, tourMin, waLink, waNum } from '@/lib/utils';

export const revalidate = 60;

const find = async (id) => (await getUnits('tour-sumatera')).find((x) => x.id === id);

export async function generateStaticParams() { return (await getUnits('tour-sumatera')).map((u) => ({ id: u.id })); }

export async function generateMetadata({ params }) {
  const u = await find(params.id);
  if (!u) return {};
  const d = (u.desc || u.highlight || `Paket tour ${u.name} dari Medan`).replace(/\s+/g, ' ').slice(0, 158);
  const img = carImgs(u, 12)[0];
  return {
    title: `${u.name}${u.duration ? ' ' + u.duration : ''}`.slice(0, 70), description: d,
    alternates: { canonical: `/paket-tour/${u.id}` },
    openGraph: { type: 'website', images: img ? [cldUrl(img, OG_T)] : undefined },
  };
}

export default async function Tour({ params }) {
  const [s, u] = await Promise.all([getSettings(), find(params.id)]);
  if (!u) notFound();
  const imgs = carImgs(u, 12);
  const rows = tourRows(u);
  const itin = (u.itinerary || []).filter((d) => d.title || d.desc);
  const faq = (u.faq || []).filter((f) => f.q && f.a);
  const tabs = [
    u.desc && { id: 'deskripsi', label: 'Deskripsi' },
    u.about && { id: 'aktivitas', label: 'Tentang Aktivitas' },
    itin.length && { id: 'itinerary', label: 'Itinerary' },
    rows.length && { id: 'harga', label: 'Harga' },
    faq.length && { id: 'faq', label: 'FAQ' },
  ].filter(Boolean);
  const idr = s.currencies.find((c) => c.code === 'IDR');
  const low = idr ? tourMin(u, 'IDR') : 0;
  const ld = {
    '@context': 'https://schema.org', '@type': 'TouristTrip', name: u.name, description: u.desc || u.highlight, image: imgs.length ? imgs : undefined,
    touristType: 'Wisata keluarga dan rombongan', provider: { '@id': SITE + '/#bisnis' }, url: `${SITE}/paket-tour/${u.id}`,
    itinerary: itin.length ? { '@type': 'ItemList', itemListElement: itin.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: d.title || `Hari ${i + 1}`, description: d.desc })) } : undefined,
    offers: low ? { '@type': 'Offer', priceCurrency: 'IDR', price: low, availability: 'https://schema.org/InStock', url: `${SITE}/paket-tour/${u.id}` } : undefined,
  };
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Tour Sumatera', '/layanan/tour-sumatera'], [u.name, `/paket-tour/${u.id}`]].map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + p })) };
  const fq = faq.length ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) } : null;
  return (
    <div className="w tour-pg">
      <JsonLd data={ld} /><JsonLd data={bc} />{fq && <JsonLd data={fq} />}
      <nav className="crumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/layanan/tour-sumatera">Tour Sumatera</Link><span>/</span><span>{u.name}</span></nav>
      <h1 className="tour-h">{u.name}</h1>
      <div className="tour-m">
        {(u.duration || u.highlight) && <span className="chipx">{[u.duration, u.highlight].filter(Boolean).join(' · ')}</span>}
        <WishButton id={u.id} />
      </div>
      <TourGallery imgs={imgs} alt={`Paket tour ${u.name}`} />
      <div className="tour-cta"><a className="btn wa" href={waLink(s, `Halo, saya tertarik dengan paket tour ${u.name}`)} target="_blank" rel="noopener"><Icon n="wa" size={18} />Pesan paket ini via WhatsApp</a></div>
      {tabs.length > 0 && <TourTabs items={tabs} />}
      {u.desc && <section id="deskripsi" className="tsec"><h2>Deskripsi</h2><Rich text={u.desc} /></section>}
      {u.about && <section id="aktivitas" className="tsec"><h2>Tentang Aktivitas</h2><Rich text={u.about} /></section>}
      {itin.length > 0 && <section id="itinerary" className="tsec"><h2>Itinerary</h2>
        <ol className="itin">{itin.map((d, i) => <li key={i}><span className="itin-d">Hari {i + 1}</span><div><h3>{d.title}</h3>{d.desc && <Rich text={d.desc} />}</div></li>)}</ol></section>}
      {rows.length > 0 && <section id="harga" className="tsec"><h2>Harga</h2>
        <TourPrices rows={rows} currencies={s.currencies} wa={waNum(s.wa)} name={u.name} />
        {u.priceNote && <div className="pnote"><Rich text={u.priceNote} /></div>}</section>}
      {faq.length > 0 && <section id="faq" className="tsec"><h2>FAQ</h2>
        {faq.map((f, i) => <details key={i} className="fq"><summary>{f.q}<Icon n="chev" size={20} /></summary><p>{f.a}</p></details>)}</section>}
      <div className="tour-cta end"><a className="btn wa" href={waLink(s, `Halo, saya tertarik dengan paket tour ${u.name}`)} target="_blank" rel="noopener"><Icon n="wa" size={18} />Tanya dan pesan lewat WhatsApp</a></div>
    </div>
  );
}
