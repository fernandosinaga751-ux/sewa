import { getSettings, getProofs } from '@/lib/data';
import { PageHead } from '@/components/ui';
import { Handovers } from '@/components/Proof';
import ReviewSummary from '@/components/ReviewSummary';
import ReviewList from '@/components/ReviewList';
import { Icon } from '@/components/icons';
import { pageMeta } from '@/lib/meta';
import { waLink } from '@/lib/utils';

export const revalidate = 60;

export async function generateMetadata() {
  return pageMeta({
    title: 'Testimoni Rental Mobil Medan: Ulasan Asli Traveloka',
    description: 'Ulasan asli pelanggan rental mobil Medan dari Traveloka: skor, pengalaman sopir dan kondisi mobil, plus foto serah terima unit. Baca sebelum memesan.',
    path: '/testimoni',
  });
}

export default async function Testimoni() {
  const [s, testi, hand] = await Promise.all([getSettings(), getProofs('testimoni'), getProofs('serah-terima')]);
  const sum = s.reviewSummary;
  return (
    <>
      <PageHead title="Testimoni Pelanggan" sub="Ulasan asli dari traveler yang pernah menyewa mobil bersama kami, apa adanya." />
      <div className="w pg proof">
        <ReviewSummary sum={sum} />
        {testi.length > 0 && <ReviewList items={testi} />}
        {hand.length > 0 && <section><h2>Foto serah terima unit ({hand.length})</h2><Handovers items={hand} /></section>}
        {!testi.length && !hand.length && <p className="empty">Testimoni dan foto serah terima segera hadir.</p>}
        <div className="proof-cta">
          <p>Pernah menyewa mobil bersama kami? Ceritakan pengalaman Anda.</p>
          <a className="btn wa" href={waLink(s, 'Halo, saya ingin mengirim testimoni sewa mobil')} target="_blank" rel="noopener"><Icon n="wa" size={18} />Kirim testimoni via WhatsApp</a>
        </div>
      </div>
    </>
  );
}
