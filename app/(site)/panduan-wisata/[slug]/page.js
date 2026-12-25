import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getPosts, getSettings, getUnits } from '@/lib/data';
import { Photo, Body, JsonLd } from '@/components/ui';
import { Icon } from '@/components/icons';
import ShareBar from '@/components/ShareBar';
import { SITE, tgl, cldUrl, OG_T } from '@/lib/utils';
import { excerpt, readMin, wordCount } from '@/lib/richtext';

export const revalidate = 60;

export async function generateStaticParams() { return (await getPosts()).map((p) => ({ slug: p.id })); }

export async function generateMetadata({ params }) {
  const [s, posts] = await Promise.all([getSettings(), getPosts()]);
  const p = posts.find((x) => x.id === params.slug);
  if (!p) return {};
  const d = p.desc || excerpt(p.body, p.fmt, 158);
  const img = p.img ? cldUrl(p.img, OG_T) : s.ogImage ? cldUrl(s.ogImage, OG_T) : undefined;
  const url = `/panduan-wisata/${p.id}`;
  // Facebook, WhatsApp, dan Google membaca judul/deskripsi/gambar dari sini saat artikel dibagikan
  return {
    title: p.title, description: d, alternates: { canonical: url },
    openGraph: {
      type: 'article', url, title: p.title, description: d, siteName: s.siteName, locale: 'id_ID',
      publishedTime: p.date, modifiedTime: p.updated || p.date,
      images: img ? [{ url: img, width: 1200, height: 630, alt: p.title }] : undefined,
    },
    twitter: { card: 'summary_large_image', title: p.title, description: d, images: img ? [img] : undefined },
  };
}

export default async function Post({ params }) {
  const [s, posts, tours] = await Promise.all([getSettings(), getPosts(), getUnits('tour-sumatera')]);
  const p = posts.find((x) => x.id === params.slug);
  if (!p) notFound();
  const d = p.desc || excerpt(p.body, p.fmt, 158);
  const url = `${SITE}/panduan-wisata/${p.id}`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: d, inLanguage: 'id-ID',
    image: p.img ? [cldUrl(p.img, OG_T)] : undefined, wordCount: wordCount(p.body, p.fmt),
    datePublished: p.date, dateModified: p.updated || p.date, mainEntityOfPage: url,
    author: { '@type': 'Organization', name: s.siteName || s.name, url: SITE },
    publisher: { '@type': 'Organization', name: s.siteName || s.name, logo: { '@type': 'ImageObject', url: `${SITE}/logo.png` } },
  };
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Panduan Wisata', '/panduan-wisata'], [p.title, `/panduan-wisata/${p.id}`]].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) };
  // Bergilir sesuai posisi artikel, agar setiap artikel mendapat tautan internal
  const at = posts.indexOf(p);
  const lain = [...posts.slice(at + 1), ...posts.slice(0, at)].slice(0, 3);
  // Paket tour yang namanya disebut di judul artikel didahulukan
  const judul = p.title.toLowerCase();
  const skor = (u) => u.name.toLowerCase().split(/\W+/).filter((w) => w.length > 3 && !['paket', 'tour', 'trip', 'medan'].includes(w) && judul.includes(w)).length;
  const paket = [...tours].sort((a, b) => skor(b) - skor(a)).slice(0, 3);
  const share = { url, path: `/panduan-wisata/${p.id}`, title: p.title, text: d };
  return (
    <div className="w pg"><JsonLd data={ld} /><JsonLd data={bc} />
      <article className="art">
        <nav className="crumb" aria-label="Breadcrumb"><Link href="/panduan-wisata">Panduan Wisata</Link><span>/</span><time dateTime={p.date}>{tgl(p.date)}</time><span>·</span><span>{readMin(p.body, p.fmt)} menit baca</span></nav>
        <h1>{p.title}</h1>
        <ShareBar {...share} compact />
        {p.img && <div className="im big-im"><Photo src={p.img} alt={p.title} priority /></div>}
        <Body text={p.body} fmt={p.fmt} />
        {paket.length > 0 && (<><h2>Paket tour dari Medan</h2><ul>{paket.map((u) => <li key={u.id}><Link href={`/paket-tour/${u.id}`}>{u.name}</Link></li>)}</ul></>)}
        <ShareBar {...share} />
        <p><Link className="btn" href="/armada">Lihat armada dan harga</Link></p>
      </article>
      {lain.length > 0 && (
        <section className="rel" aria-label="Panduan lainnya">
          <h2>Panduan wisata lainnya</h2>
          <div className="grid">{lain.map((x) => (
            <article className="car" key={x.id}>
              <Link href={`/panduan-wisata/${x.id}`} className="car-im" tabIndex={-1} aria-hidden="true"><Photo src={x.img} alt="" /></Link>
              <div className="car-b"><p className="m">{tgl(x.date)}</p><h3><Link href={`/panduan-wisata/${x.id}`}>{x.title}</Link></h3><p className="m">{x.desc || excerpt(x.body, x.fmt, 110)}</p></div>
            </article>))}</div>
        </section>
      )}
    </div>
  );
}
