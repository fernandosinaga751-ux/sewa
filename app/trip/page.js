import Link from 'next/link';
import { getUnits } from '@/lib/data';
import { TRIP_URL } from '@/lib/utils';
import { Icon } from '@/components/icons';

export const revalidate = 60;

const title = 'Booking Paket Trip dari Medan';
const description = 'Pilih paket trip, tentukan tanggal, lalu pesan lewat WhatsApp.';
export const metadata = { title, description, alternates: { canonical: TRIP_URL }, openGraph: { url: TRIP_URL, title, description } };

export default async function TripHome() {
  const tours = await getUnits('tour-sumatera');
  return (
    <div className="tw">
      <h1>Pilih paket trip</h1>
      {tours.length === 0 ? <p>Belum ada paket. Silakan tanya admin.</p> : (
        <ul className="tn">
          {tours.map((u) => <li key={u.id}><Link href={`/${u.id}`}><span>{u.name}</span><Icon n="chev" size={20} /></Link></li>)}
        </ul>
      )}
    </div>
  );
}
