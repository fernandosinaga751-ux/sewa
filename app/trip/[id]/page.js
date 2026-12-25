import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSettings, getUnits } from '@/lib/data';
import { TourGallery } from '@/components/TourParts';
import PdfButton from '@/components/PdfButton';
import TripBooking from '@/components/TripBooking';
import { excerpt, hasContent, bodyHtml } from '@/lib/richtext';
import { carImgs, tourRows, waNum, cldUrl, OG_T, TRIP_URL } from '@/lib/utils';

export const revalidate = 60;

const find = async (id) => (await getUnits('tour-sumatera')).find((x) => x.id === id);
export async function generateStaticParams() { return (await getUnits('tour-sumatera')).map((u) => ({ id: u.id })); }

export async function generateMetadata({ params }) {
  const u = await find(params.id);
  if (!u) return {};
  const title = `Booking ${u.name}`;
  const description = excerpt(u.desc, undefined, 155) || `Booking paket ${u.name} dari Medan.`;
  const url = `${TRIP_URL}/${u.id}`;
  const img = carImgs(u)[0];
  return { title, description, alternates: { canonical: url }, openGraph: { url, title, description, images: img ? [cldUrl(img, OG_T)] : undefined } };
}

export default async function TripDetail({ params }) {
  const [s, u] = await Promise.all([getSettings(), find(params.id)]);
  if (!u) notFound();
  const detail = {
    name: u.name, duration: u.duration || '', highlight: u.highlight || '', img: cldUrl(carImgs(u)[0] || '', 'c_fill,w_1200,h_630,f_jpg,q_auto'),
    sections: [['Deskripsi', u.desc], ['Aktivitas', u.about],
      ...(u.itinerary || []).map((d, i) => [`Hari ${i + 1}${d.title ? `: ${d.title}` : ''}`, d.desc]),
      ['Sudah termasuk', u.included], ['Belum termasuk', u.excluded], ['Catatan harga', u.priceNote],
      ...(u.faq || []).map((f) => [f.q, f.a])].filter(([t, v]) => t && (hasContent(v) || t.startsWith('Hari'))).map(([t, v]) => [t, hasContent(v) ? bodyHtml(v) : '']),
  };
  return (
    <div className="tw">
      <Link href="/" className="tback">Semua paket</Link>
      <h1>{u.name}</h1>
      <TourGallery imgs={carImgs(u, 12)} alt={`Paket tour ${u.name}`} />
      <TripBooking name={u.name} url={`${TRIP_URL}/${u.id}`} rows={tourRows(u)} currencies={s.currencies} wa={waNum(s.wa)} open={u.openTrip || []} />
      <PdfButton open={u.openTrip || []} detail={detail} rows={tourRows(u)} currencies={s.currencies} file={`${u.id}.pdf`} />
    </div>
  );
}
