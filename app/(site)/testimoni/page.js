import { getSettings, getProofs } from '@/lib/data';
import { pageMeta } from '@/lib/meta';
import { PageHead } from '@/components/ui';
import { Testimonials, Handovers } from '@/components/Proof';
import { Icon } from '@/components/icons';
import { waLink } from '@/lib/utils';

export const revalidate = 60;
export async function generateMetadata() {
  return pageMeta({ title: 'Testimoni Pelanggan & Foto Serah Terima Unit Rental Mobil Medan', description: 'Ulasan pelanggan dan foto serah terima unit rental mobil di Medan: lepas kunci, dengan sopir, dan tour Sumatera Utara. Lihat pengalaman nyata penyewa kami.', path: '/testimoni' });
}

export default async function Testimoni() {
  const [s, testi, hand] = await Promise.all([getSettings(), getProofs('testimoni'), getProofs('serah-terima')]);
  return (
    <>
      <PageHead title="Testimoni & Serah Terima Unit" sub="Pengalaman pelanggan dan dokumentasi serah terima mobil, langsung dari perjalanan mereka." />
      <div className="w pg proof">
        {testi.length > 0 && <section><h2>Kata pelanggan ({testi.length})</h2><Testimonials items={testi} /></section>}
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
