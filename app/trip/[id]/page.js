import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSettings, getUnits } from '@/lib/data';
import { Body } from '@/components/ui';
import { TourGallery } from '@/components/TourParts';
import TripBooking from '@/components/TripBooking';
import { excerpt, hasContent, itineraryHtml } from '@/lib/richtext';
import { carImgs, tourRows, waNum, cldUrl, OG_T } from '@/lib/utils';

export const revalidate = 60;

const TRIP = (process.env.NEXT_PUBLIC_TRIP_URL || 'https://trip.dearmarentcar.com').replace(/\/$/, '');
const find = async (id) => (await getUnits('tour-sumatera')).find((x) => x.id === id);
export async function generateStaticParams() { return (await getUnits('tour-sumatera')).map((u) => ({ id: u.id })); }

export async function generateMetadata({ params }) {
  const u = await find(params.id);
  if (!u) return {};
  const title = `Booking ${u.name}`;
  const description = excerpt(u.desc, undefined, 155) || `Booking paket ${u.name} dari Medan.`;
  const url = `${TRIP}/${u.id}`;
  const img = carImgs(u)[0];
  return { title, description, alternates: { canonical: url }, openGraph: { url, title, description, images: img ? [cldUrl(img, OG_T)] : undefined } };
}

export default async function TripDetail({ params }) {
  const [s, u] = await Promise.all([getSettings(), find(params.id)]);
  if (!u) notFound();
  const itin = (u.itinerary || []).filter((d) => d.title || hasContent(d.desc));
  const faq = (u.faq || []).filter((f) => f.q && hasContent(f.a));
  return (
    <div className="w td">
      <Link href="/" className="td-back">Semua paket</Link>
      <h1>{u.name}</h1>
      <p className="td-meta">{[u.duration, u.highlight].filter(Boolean).join(' · ')}</p>
      <TourGallery imgs={carImgs(u, 12)} alt={`Paket tour ${u.name}`} />
      <div className="td-lay">
        <div className="td-main">
          {hasContent(u.desc) && <section><h2>Tentang paket</h2><Body text={u.desc} shift={1} alt={u.name} /></section>}
          {hasContent(u.about) && <section><h2>Aktivitas</h2><Body text={u.about} shift={1} alt={u.name} /></section>}
          {itin.length > 0 && <section><h2>Itinerary</h2>
            <ol className="itin">{itin.map((d, i) => {
              const name = d.title || `Hari ${i + 1}`;
              return (
                <li key={i}>
                  <div className="itin-h"><span className="itin-d">Hari {i + 1}</span><h3>{name}</h3></div>
                  {hasContent(d.desc) && <div className="prose itin-b" dangerouslySetInnerHTML={{ __html: itineraryHtml(d.desc, name, { alt: name }) }} />}
                </li>
              );
            })}</ol></section>}
          {hasContent(u.included) && <section><h2>Sudah termasuk</h2><Body text={u.included} shift={1} /></section>}
          {hasContent(u.excluded) && <section><h2>Belum termasuk</h2><Body text={u.excluded} shift={1} /></section>}
          {hasContent(u.priceNote) && <section><h2>Catatan harga</h2><Body text={u.priceNote} shift={1} /></section>}
          {faq.length > 0 && <section><h2>Pertanyaan umum</h2>
            {faq.map((f, i) => <details key={i}><summary>{f.q}</summary><Body text={f.a} shift={2} /></details>)}</section>}
        </div>
        <aside id="booking"><TripBooking name={u.name} url={`${TRIP}/${u.id}`} rows={tourRows(u)} currencies={s.currencies} wa={waNum(s.wa)} /></aside>
      </div>
      <a href="#booking" className="btn td-jump">Booking paket ini</a>
    </div>
  );
}
