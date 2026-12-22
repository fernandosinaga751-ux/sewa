import './trip.css';
import { getSettings } from '@/lib/data';
import { SITE, cldUrl, waLink, tel, gaId, gtmId } from '@/lib/utils';
import Analytics from '@/components/Analytics';
import { Icon } from '@/components/icons';

export const revalidate = 60;

export default async function TripLayout({ children }) {
  const s = await getSettings();
  return (
    <>
      <header className="th">
        <div className="w th-in">
          <a href="/" className="th-brand">
            {s.logo && <img src={cldUrl(s.logo, 'c_pad,w_96,h_96,b_transparent,f_png')} alt="" width="36" height="36" />}
            <span>{s.siteName}</span>
          </a>
          <a className="btn s wa" href={waLink(s, 'Halo, saya ingin tanya paket trip')} target="_blank" rel="noopener"><Icon n="wa" size={16} />Tanya admin</a>
        </div>
      </header>
      <Analytics id={gaId(s)} gtm={gtmId(s)} />
      <main>{children}</main>
      <footer className="tf">
        <div className="w">
          <p>{s.address}</p>
          <p><a href={tel(s.phone1)}>{s.phone1}</a> · <a href={SITE}>Sewa mobil di {SITE.replace(/^https?:\/\//, '')}</a></p>
        </div>
      </footer>
    </>
  );
}
