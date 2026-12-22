import './trip.css';
import { getSettings } from '@/lib/data';
import { gaId, gtmId } from '@/lib/utils';
import Analytics from '@/components/Analytics';

export const revalidate = 60;

export default async function TripLayout({ children }) {
  const s = await getSettings();
  return (
    <>
      <Analytics id={gaId(s)} gtm={gtmId(s)} />
      <main>{children}</main>
      <footer className="tf"><a href="https://www.dearmarentcar.com">www.dearmarentcar.com</a></footer>
    </>
  );
}
