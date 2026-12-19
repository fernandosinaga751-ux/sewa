import Link from 'next/link';
import { getSettings, getChatbot } from '@/lib/data';
import { SITE, tel, waLink, socialUrl, cldUrl, OG_T, mapLink, gaId, gtmId, hoursText, hoursSpec } from '@/lib/utils';
import Analytics from '@/components/Analytics';
import { JsonLd } from '@/components/ui';
import Header from '@/components/Header';
import ScrollFX from '@/components/ScrollFX';
import ChatWidget from '@/components/ChatWidget';
import { Icon } from '@/components/icons';
import { SERVICES } from '@/lib/services';

export const revalidate = 60;

export default async function SiteLayout({ children }) {
  const [s, bot] = await Promise.all([getSettings(), getChatbot()]);
  const wa = waLink(s, 'Halo, saya ingin sewa mobil di Medan');
  const ld = {
    '@context': 'https://schema.org', '@type': 'AutoRental', '@id': SITE + '/#bisnis',
    name: s.siteName, alternateName: s.name, legalName: s.legalName || undefined, url: SITE, logo: `${SITE}/logo.png`, image: s.ogImage ? cldUrl(s.ogImage, OG_T) : `${SITE}/logo.png`, hasMap: mapLink(s), telephone: [s.phone1, s.phone2].filter(Boolean),
    address: { '@type': 'PostalAddress', streetAddress: s.address, addressLocality: 'Medan', addressRegion: 'Sumatera Utara', addressCountry: 'ID' },
    areaServed: { '@type': 'City', name: 'Medan' }, priceRange: 'Rp', openingHoursSpecification: hoursSpec(s),
    sameAs: [socialUrl('ig', s.instagram), socialUrl('tt', s.tiktok)].filter(Boolean),
  };
  const site = { '@context': 'https://schema.org', '@type': 'WebSite', '@id': SITE + '/#website', url: SITE, name: s.siteName, alternateName: [s.name], inLanguage: 'id-ID', publisher: { '@id': SITE + '/#bisnis' } };
  return (
    <>
        <JsonLd data={site} />
        <JsonLd data={ld} />
        <Header wa={wa} phone={s.phone1} brand={s.siteName} logo={s.logo ? cldUrl(s.logo, 'c_pad,w_96,h_96,b_transparent,f_png') : ''} />
        <ScrollFX />
        <Analytics id={gaId(s)} gtm={gtmId(s)} />
        <main>{children}</main>
        <footer className="foot">
          <div className="w ft">
            <div className="ft-b"><b>{s.siteName}</b><p>Rental mobil di Medan: lepas kunci, dengan sopir, dan paket all inclusive.</p>
              <ul className="ft-id" aria-label="Identitas usaha">
                {s.legalName && <li><Icon n="shield" size={16} /><span><b>{s.legalName}</b>{s.legalNote && <small>{s.legalNote}</small>}</span></li>}
                <li><Icon n="clock" size={16} /><span><b>{hoursText(s)}</b><small>Melayani pemesanan via WhatsApp dan telepon</small></span></li>
              </ul></div>
            <div><h2>Hubungi kami</h2>
              <p><Icon n="pin" size={16} />{s.address}</p>
              <p><Icon n="phone" size={16} /><a href={tel(s.phone1)}>{s.phone1}</a>{s.phone2 && <> dan <a href={tel(s.phone2)}>{s.phone2}</a></>}</p>
              {(s.instagram || s.tiktok) && <p className="ft-soc">
                {s.instagram && <a href={socialUrl('ig', s.instagram)} target="_blank" rel="noopener" aria-label="Instagram"><Icon n="ig" size={20} /></a>}
                {s.tiktok && <a href={socialUrl('tt', s.tiktok)} target="_blank" rel="noopener" aria-label="TikTok"><Icon n="tt" size={20} /></a>}
              </p>}</div>
            <div><h2>Halaman</h2><p><Link href="/armada">Armada</Link></p>{SERVICES.map((v) => <p key={v.slug}><Link href={`/layanan/${v.slug}`}>{v.title}</Link></p>)}<p><Link href="/panduan-wisata">Panduan Wisata</Link></p><p><Link href="/testimoni">Testimoni</Link></p><p><Link href="/kontak">Kontak</Link></p></div>
          </div>
          <div className="w ft-c">© {new Date().getFullYear()} {s.legalName || s.siteName}</div>
        </footer>
        {bot.on !== false && <ChatWidget name={bot.name} />}
        {bot.on === false && <a className="fab" href={wa} target="_blank" rel="noopener" aria-label="Chat WhatsApp"><Icon n="wa" size={26} /></a>}
    </>
  );
}
