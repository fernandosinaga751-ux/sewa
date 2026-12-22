import Link from 'next/link';
import Image from 'next/image';
import { getSettings, getUnits } from '@/lib/data';
import { carImgs, tourFrom } from '@/lib/utils';
import { Icon } from '@/components/icons';

export const revalidate = 60;

const TRIP = (process.env.NEXT_PUBLIC_TRIP_URL || 'https://trip.dearmarentcar.com').replace(/\/$/, '');
const title = 'Booking Paket Trip dari Medan';
const description = 'Pilih paket tour dari Medan, tentukan tanggal dan mobil, lalu booking lewat WhatsApp.';
export const metadata = { title, description, alternates: { canonical: TRIP }, openGraph: { url: TRIP, title, description } };

export default async function TripHome() {
  const [s, tours] = await Promise.all([getSettings(), getUnits('tour-sumatera')]);
  return (
    <>
      <section className="th-hero">
        <div className="w">
          <h1>Mau trip ke mana?</h1>
          <p>Berangkat dari Medan. Pilih paket, tentukan tanggal dan mobil, lalu kirim bookingan Anda.</p>
        </div>
      </section>
      <div className="w tl">
        {tours.length === 0 && <p className="empty">Belum ada paket yang bisa dibooking. Hubungi admin untuk menyusun perjalanan Anda.</p>}
        {tours.map((u, i) => {
          const from = tourFrom(u, s.currencies);
          const img = carImgs(u)[0];
          return (
            <Link key={u.id} href={`/${u.id}`} className="tk">
              <div className="tk-im">{img ? <Image src={img} alt={u.name} fill priority={i < 2} sizes="(max-width:700px) 100vw, 320px" style={{ objectFit: 'cover' }} /> : <Icon n="compass" size={48} />}</div>
              <div className="tk-b">
                <h2>{u.name}</h2>
                {u.duration && <p><Icon n="clock" size={16} />{u.duration}</p>}
                {u.highlight && <p><Icon n="compass" size={16} />{u.highlight}</p>}
              </div>
              <div className="tk-s">
                <small>{from ? 'Mulai dari' : 'Harga'}</small>
                <b>{from || 'Tanya admin'}</b>
                <span className="btn s">Booking</span>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
