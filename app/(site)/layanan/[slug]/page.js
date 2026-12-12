import { notFound } from 'next/navigation';
import { pageMeta } from '@/lib/meta';
import Link from 'next/link';
import { getUnits, getSettings } from '@/lib/data';
import { UnitCard, TourCard, JsonLd, PageHead } from '@/components/ui';
import { Icon } from '@/components/icons';
import { SERVICES, getService } from '@/lib/services';
import { SITE, tel, waLink } from '@/lib/utils';

export const revalidate = 60;

export function generateStaticParams() { return SERVICES.map((s) => ({ slug: s.slug })); }

export async function generateMetadata({ params }) {
  const v = getService(params.slug);
  if (!v) return {};
  return pageMeta({ title: v.seoTitle, description: v.seoDesc, path: `/layanan/${v.slug}` });
}

export default async function Layanan({ params }) {
  const v = getService(params.slug);
  if (!v) notFound();
  const [s, units] = await Promise.all([getSettings(), getUnits(v.slug)]);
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
        <section>
          <h2 className="sv-h" style={{ marginTop: 8 }}>{v.unitsTitle}</h2>
          {units.length ? <div className={`grid${v.slug === 'airport-transfer' ? ' wide' : ''}`}>{units.map((u) => (v.slug === 'tour-sumatera' ? <TourCard key={u.id} u={u} s={s} /> : <UnitCard key={u.id} u={u} s={s} svc={v} />))}</div> : <p className="empty">{v.empty}</p>}
        </section>
        <div className="sv" style={{ marginTop: 48 }}>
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
        <section><h2 className="sv-h">Layanan lainnya</h2>
          <div className="svc">{SERVICES.filter((x) => x.slug !== v.slug).map((x) => (
            <Link key={x.slug} href={`/layanan/${x.slug}`} className="svc-i"><span className="ic"><Icon n={x.icon} size={22} /></span><h3>{x.title}</h3><p>{x.short}</p></Link>))}</div></section>
      </div>
    </>
  );
}
