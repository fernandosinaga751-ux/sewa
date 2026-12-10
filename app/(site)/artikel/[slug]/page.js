import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getPosts, getSettings } from '@/lib/data';
import { Photo, Body, JsonLd } from '@/components/ui';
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
  const url = `/artikel/${p.id}`;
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
  const [s, posts] = await Promise.all([getSettings(), getPosts()]);
  const p = posts.find((x) => x.id === params.slug);
  if (!p) notFound();
  const d = p.desc || excerpt(p.body, p.fmt, 158);
  const url = `${SITE}/artikel/${p.id}`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: d, inLanguage: 'id-ID',
    image: p.img ? [cldUrl(p.img, OG_T)] : undefined, wordCount: wordCount(p.body, p.fmt),
    datePublished: p.date, dateModified: p.updated || p.date, mainEntityOfPage: url,
    author: { '@type': 'Organization', name: s.siteName || s.name, url: SITE },
    publisher: { '@type': 'Organization', name: s.siteName || s.name, logo: { '@type': 'ImageObject', url: `${SITE}/logo.png` } },
  };
  const share = { url, path: `/artikel/${p.id}`, title: p.title, text: d };
  return (
    <div className="w pg"><JsonLd data={ld} />
      <article className="art">
        <nav className="crumb" aria-label="Breadcrumb"><Link href="/artikel">Artikel</Link><span>/</span><time dateTime={p.date}>{tgl(p.date)}</time><span>·</span><span>{readMin(p.body, p.fmt)} menit baca</span></nav>
        <h1>{p.title}</h1>
        <ShareBar {...share} compact />
        {p.img && <div className="im big-im"><Photo src={p.img} alt={p.title} priority /></div>}
        <Body text={p.body} fmt={p.fmt} />
        <ShareBar {...share} />
        <p><Link className="btn" href="/armada">Lihat armada dan harga</Link></p>
      </article>
    </div>
  );
}
