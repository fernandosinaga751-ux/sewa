import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getCars, getSettings } from '@/lib/data';
import { CarCard, JsonLd, PageHead } from '@/components/ui';
import { Icon } from '@/components/icons';
import { SERVICES, getService } from '@/lib/services';
import { SITE, tel, waLink } from '@/lib/utils';

export const revalidate = 60;

export function generateStaticParams() { return SERVICES.map((s) => ({ slug: s.slug })); }

export function generateMetadata({ params }) {
  const v = getService(params.slug);
  if (!v) return {};
  return { title: v.seoTitle, description: v.seoDesc, alternates: { canonical: `/layanan/${v.slug}` } };
}

export default async function Layanan({ params }) {
  const v = getService(params.slug);
  if (!v) notFound();
  const [s, cars] = await Promise.all([getSettings(), getCars()]);
  const ld = {
    '@context': 'https://schema.org', '@type': 'Service', name: v.h1, description: v.seoDesc, serviceType: v.title,
    provider: { '@id': SITE + '/#bisnis' }, areaServed: { '@type': 'City', name: 'Medan' }, url: `${SITE}/layanan/${v.slug}`,
  };
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Our Service', '/layanan'], [v.title, `/layanan/${v.slug}`]].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) };
  return (
    <>
      <JsonLd data={ld} /><JsonLd data={bc} />
      <PageHead title={v.h1} sub={v.lead} />
      <div className="w pg">
        <nav className="crumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/layanan">Our Service</Link><span>/</span><span>{v.title}</span></nav>
        <div className="sv">
          <div className="sv-t">
            <ul className="chk">{v.points.map((p) => <li key={p}><Icon n="shield" size={20} />{p}</li>)}</ul>
            {v.sections.map(([h, t]) => <section key={h}><h2>{h}</h2><p>{t}</p></section>)}
          </div>
          <aside className="sv-c">
            <span className="ic"><Icon n={v.icon} size={22} /></span>
            <h2>Pesan {v.title}</h2>
            <p>Kirim detail kebutuhan Anda, kami konfirmasi ketersediaan dan harga.</p>
            <a className="btn wa" href={waLink(s, v.wa)} target="_blank" rel="noopener"><Icon n="wa" size={18} />Chat WhatsApp</a>
            <a className="sv-tel" href={tel(s.phone1)}><Icon n="phone" size={16} />{s.phone1}</a>
          </aside>
        </div>
        {cars.length > 0 && <section><h2 className="sv-h">Pilihan mobil</h2><div className="grid">{cars.slice(0, 3).map((c) => <CarCard key={c.id} c={c} s={s} />)}</div>
          <p className="ctr"><Link className="lnk" href="/armada">Lihat semua armada</Link></p></section>}
        <section><h2 className="sv-h">Layanan lainnya</h2>
          <div className="svc">{SERVICES.filter((x) => x.slug !== v.slug).map((x) => (
            <Link key={x.slug} href={`/layanan/${x.slug}`} className="svc-i"><span className="ic"><Icon n={x.icon} size={22} /></span><h3>{x.title}</h3><p>{x.short}</p></Link>))}</div></section>
      </div>
    </>
  );
}
