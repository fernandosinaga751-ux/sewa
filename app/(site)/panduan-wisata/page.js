import Link from 'next/link';
import { pageMeta } from '@/lib/meta';
import { getPosts } from '@/lib/data';
import { Photo, PageHead } from '@/components/ui';
import { tgl } from '@/lib/utils';
import { excerpt } from '@/lib/richtext';

export const revalidate = 60;
export async function generateMetadata() {
  return pageMeta({ title: 'Panduan Wisata Medan & Sumatera Utara: Tips Sewa Mobil dan Rute Liburan', description: 'Tips memilih rental mobil, rute wisata, dan panduan sewa mobil di Medan dan sekitarnya.', path: '/panduan-wisata' });
}

export default async function PanduanWisata() {
  const posts = await getPosts();
  return (
    <>
      <PageHead title="Panduan Wisata" sub="Rute wisata, tips perjalanan, dan informasi seputar sewa mobil di Medan dan Sumatera Utara." />
      <div className="w pg">
        <div className="grid">{posts.map((p) => (
          <article className="car" key={p.id}>
            <Link href={`/panduan-wisata/${p.id}`} className="car-im" tabIndex={-1} aria-hidden="true"><Photo src={p.img} alt="" /></Link>
            <div className="car-b"><p className="m">{tgl(p.date)}</p><h2><Link href={`/panduan-wisata/${p.id}`}>{p.title}</Link></h2><p className="m">{p.desc || excerpt(p.body, p.fmt, 140)}</p></div>
          </article>))}</div>
        {!posts.length && <p className="empty">Panduan wisata segera hadir.</p>}
      </div>
    </>
  );
}
