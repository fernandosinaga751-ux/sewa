import Link from 'next/link';
import { PageHead } from '@/components/ui';
import { Icon } from '@/components/icons';
import { SERVICES } from '@/lib/services';

export const metadata = {
  title: 'Our Service: Car Wedding, Airport Transfer & Tour Sumatera',
  description: 'Layanan rental mobil Medan: car wedding, airport transfer Bandara Kualanamu, dan tour Sumatera Utara. Pesan mudah lewat WhatsApp.',
  alternates: { canonical: '/layanan' },
};

export default function Layanan() {
  return (
    <>
      <PageHead title="Our Service" sub="Selain sewa mobil harian, kami melayani kebutuhan khusus Anda di Medan dan sekitarnya." />
      <div className="w pg">
        <div className="svc">{SERVICES.map((x) => (
          <Link key={x.slug} href={`/layanan/${x.slug}`} className="svc-i"><span className="ic"><Icon n={x.icon} size={22} /></span><h2>{x.title}</h2><p>{x.short}</p><span className="lnk">Selengkapnya</span></Link>))}</div>
      </div>
    </>
  );
}
