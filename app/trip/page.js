import Link from 'next/link';
import Image from 'next/image';
import { getUnits } from '@/lib/data';
import { TRIP_URL, carImgs } from '@/lib/utils';
import TripScene from '@/components/TripScene';
import { Icon } from '@/components/icons';

export const revalidate = 60;

const title = 'Booking Paket Trip dari Medan';
const description = 'Pilih paket trip, tentukan tanggal, lalu pesan lewat WhatsApp.';
export const metadata = { title, description, alternates: { canonical: TRIP_URL }, openGraph: { url: TRIP_URL, title, description } };

export default async function TripHome() {
  const tours = await getUnits('tour-sumatera');
  return (
    <>
      <TripScene />
      <div className="tg-wrap">
        {tours.length === 0 && <p>Belum ada paket. Silakan tanya admin.</p>}
        <ul className="tcards">
          {tours.map((u, i) => {
            const img = carImgs(u)[0];
            return (
              <li key={u.id}><Link href={`/${u.id}`}>
                <span className="tc-im">{img ? <Image src={img} alt="" fill priority={i < 2} sizes="(max-width:620px) 100vw, (max-width:940px) 50vw, 340px" style={{ objectFit: 'cover' }} /> : <Icon n="compass" size={48} />}</span>
                <span className="tc-n">{u.name}</span>
              </Link></li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
