import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getUnits, getSettings } from '@/lib/data';
import { JsonLd, Body } from '@/components/ui';
import { TourGallery, TourTabs, TourPrices, WishButton } from '@/components/TourParts';
import ShareBar from '@/components/ShareBar';
import { Icon } from '@/components/icons';
import { tourSeoAuto } from '@/lib/seo';
import { excerpt, hasContent, plainBody, itineraryHtml } from '@/lib/richtext';
import { SITE, carImgs, cldUrl, OG_T, tourRows, tourMin, tourFrom, waLink, waNum, tel } from '@/lib/utils';

export const revalidate = 60;

const find = async (id) => (await getUnits('tour-sumatera')).find((x) => x.id === id);

export async function generateStaticParams() { return (await getUnits('tour-sumatera')).map((u) => ({ id: u.id })); }

export async function generateMetadata({ params }) {
  const [s, u] = await Promise.all([getSettings(), find(params.id)]);
  if (!u) return {};
  const auto = tourSeoAuto(u);
  const title = (u.seoTitle || '').trim() || auto.title;
  // deskripsi manual > awal isi deskripsi (jika cukup panjang) > saran otomatis dari nama, durasi, dan highlight
  const ex = excerpt(u.desc, undefined, 155);
  const d = (u.seoDesc || '').trim() || (ex.length >= 80 ? ex : '') || auto.desc;
  const img = carImgs(u, 12)[0] || s.ogImage;
  const kws = [...new Set([(u.seoKeyword || '').trim(), ...(u.tags || []), ...(u.seoKeyword || u.tags?.length ? [] : auto.tags)].filter(Boolean))];
  const url = `/paket-tour/${u.id}`;
  return {
    title, description: d, keywords: kws.length ? kws : undefined,
    alternates: { canonical: url },
    openGraph: { type: 'website', url, title, description: d, siteName: s.siteName, locale: 'id_ID', images: img ? [{ url: cldUrl(img, OG_T), width: 1200, height: 630, alt: u.name }] : undefined },
    twitter: { card: 'summary_large_image', title, description: d, images: img ? [cldUrl(img, OG_T)] : undefined },
  };
}

export default async function Tour({ params }) {
  const [s, u] = await Promise.all([getSettings(), find(params.id)]);
  if (!u) notFound();
  const imgs = carImgs(u, 12);
  const rows = tourRows(u);
  const itin = (u.itinerary || []).filter((d) => d.title || hasContent(d.desc));
  const faq = (u.faq || []).filter((f) => f.q && hasContent(f.a));
  const hasDesc = hasContent(u.desc), hasAbout = hasContent(u.about), hasNote = hasContent(u.priceNote);
  const inc = hasContent(u.included), exc = hasContent(u.excluded);
  const alt = `Paket tour ${u.name}`;
  const tabs = [
    hasDesc && { id: 'deskripsi', label: 'Deskripsi' },
    hasAbout && { id: 'aktivitas', label: 'Tentang Aktivitas' },
    itin.length && { id: 'itinerary', label: 'Itinerary' },
    rows.length && { id: 'harga', label: 'Harga' },
    (inc || exc) && { id: 'termasuk', label: 'Termasuk' },
    faq.length && { id: 'faq', label: 'FAQ' },
  ].filter(Boolean);
  const from = tourFrom(u, s.currencies);
  const share = {
    url: `${SITE}/paket-tour/${u.id}`, path: `/paket-tour/${u.id}`,
    title: /^(paket|tour)\b/i.test(u.name) ? u.name : `Paket tour ${u.name}`,
    text: [[u.duration, u.highlight].filter(Boolean).join(' · '), from ? `Harga mulai ${from}` : ''].filter(Boolean).join('. '),
    kind: 'tour', label: 'Bagikan paket tour', cta: 'Lihat detail dan harga paket',
  };
  const idr = s.currencies.find((c) => c.code === 'IDR');
  const low = idr ? tourMin(u, 'IDR') : 0;
  const ld = {
    '@context': 'https://schema.org', '@type': 'TouristTrip', name: u.name, description: (u.seoDesc || plainBody(u.desc) || u.highlight || '').toString().replace(/\s+/g, ' ').slice(0, 300), inLanguage: 'id-ID', keywords: (u.tags || []).length ? u.tags.join(', ') : undefined, image: imgs.length ? imgs : undefined,
    touristType: 'Wisata keluarga dan rombongan', provider: { '@id': SITE + '/#bisnis' }, url: `${SITE}/paket-tour/${u.id}`,
    itinerary: itin.length ? { '@type': 'ItemList', itemListElement: itin.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: d.title || `Hari ${i + 1}`, description: plainBody(d.desc) || undefined })) } : undefined,
    offers: low ? { '@type': 'Offer', priceCurrency: 'IDR', price: low, availability: 'https://schema.org/InStock', url: `${SITE}/paket-tour/${u.id}` } : undefined,
  };
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Tour Sumatera', '/layanan/tour-sumatera'], [u.name, `/paket-tour/${u.id}`]].map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + p })) };
  const fq = faq.length ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: plainBody(f.a) } })) } : null;
  return (
    <div className="w tour-pg">
      <JsonLd data={ld} /><JsonLd data={bc} />{fq && <JsonLd data={fq} />}
      <nav className="crumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/layanan/tour-sumatera">Tour Sumatera</Link><span>/</span><span>{u.name}</span></nav>
      <h1 className="tour-h">{u.name}</h1>
      <div className="tour-m">
        <div className="tour-chips">
          {u.duration && <span className="chipx"><Icon n="clock" size={16} />{u.duration}</span>}
          {u.highlight && <span className="chipx"><Icon n="compass" size={16} />{u.highlight}</span>}
        </div>
        <WishButton id={u.id} />
      </div>
      <TourGallery imgs={imgs} alt={alt} />
      <div className="tour-lay">
        <div className="tour-main">
          {tabs.length > 0 && <TourTabs items={tabs} />}
          {hasDesc && <section id="deskripsi" className="tsec"><h2>Deskripsi</h2><Body text={u.desc} shift={1} alt={alt} /></section>}
          {hasAbout && <section id="aktivitas" className="tsec"><h2>Tentang Aktivitas</h2><Body text={u.about} shift={1} alt={`Aktivitas ${alt}`} /></section>}
          {itin.length > 0 && <section id="itinerary" className="tsec"><h2>Itinerary</h2>
            <ol className="itin">{itin.map((d, i) => {
              const name = d.title || `Hari ${i + 1}`;
              const html = hasContent(d.desc) ? itineraryHtml(d.desc, name, { alt: `${name} - ${alt}` }) : '';
              return (
                <li key={i}>
                  <div className="itin-h"><span className="itin-d">Hari {i + 1}</span><h3>{name}</h3></div>
                  {html && <div className="prose itin-b" dangerouslySetInnerHTML={{ __html: html }} />}
                </li>
              );
            })}</ol></section>}
          {rows.length > 0 && <section id="harga" className="tsec"><h2>Harga</h2>
            <TourPrices rows={rows} currencies={s.currencies} wa={waNum(s.wa)} name={u.name} />
            {hasNote && <div className="pnote"><Body text={u.priceNote} shift={2} alt={`Harga ${alt}`} /></div>}</section>}
          {(inc || exc) && <section id="termasuk" className="tsec"><h2>Sudah Termasuk &amp; Belum Termasuk</h2>
            <div className={`inc-g${inc && exc ? '' : ' one'}`}>
              {inc && <div className="inc yes"><h3><Icon n="check" size={20} />Sudah Termasuk</h3><Body text={u.included} shift={2} alt={`Termasuk dalam ${alt}`} /></div>}
              {exc && <div className="inc no"><h3><Icon n="close" size={20} />Belum Termasuk</h3><Body text={u.excluded} shift={2} alt={`Belum termasuk dalam ${alt}`} /></div>}
            </div></section>}
          {faq.length > 0 && <section id="faq" className="tsec"><h2>FAQ</h2>
            {faq.map((f, i) => <details key={i} className="fq"><summary><h3>{f.q}</h3><Icon n="chev" size={20} /></summary><Body text={f.a} shift={2} /></details>)}</section>}
          {(u.tags || []).length > 0 && <ul className="tags tour-tags" aria-label="Tag paket">{u.tags.map((t) => <li key={t}>{t}</li>)}</ul>}
          <ShareBar {...share} />
          <div className="tour-cta end m-only"><a className="btn wa" href={waLink(s, `Halo, saya tertarik dengan paket tour ${u.name}`)} target="_blank" rel="noopener"><Icon n="wa" size={18} />Tanya dan pesan lewat WhatsApp</a></div>
        </div>
        <aside className="tour-side" aria-label="Pesan paket ini">
          <div className="bk">
            <p className="bk-l">{from ? 'Harga mulai dari' : 'Harga paket'}</p>
            <p className="bk-p">{from ? <><b>{from}</b><small>per paket</small></> : <b>Hubungi kami</b>}</p>
            {(u.duration || u.highlight || rows.length > 0) && (
              <ul className="bk-ul">
                {u.duration && <li><Icon n="clock" size={18} />{u.duration}</li>}
                {u.highlight && <li><Icon n="pin" size={18} />{u.highlight}</li>}
                {rows.length > 0 && <li><Icon n="car" size={18} />{rows.length} pilihan mobil</li>}
              </ul>
            )}
            <a className="btn wa" href={waLink(s, `Halo, saya tertarik dengan paket tour ${u.name}`)} target="_blank" rel="noopener"><Icon n="wa" size={18} />Pesan via WhatsApp</a>
            {s.phone1 && <a className="btn ghost" href={tel(s.phone1)}><Icon n="phone" size={18} />Telepon {s.phone1}</a>}
            <ShareBar {...share} compact />
          </div>
        </aside>
      </div>
    </div>
  );
}
