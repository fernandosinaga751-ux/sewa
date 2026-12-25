'use client';
import Script from 'next/script';
import { useEffect } from 'react';
import { TRIP_URL } from '@/lib/utils';

// Pelacakan:
//  - Mode GA4  (id  = 'G-XXXX')  : memuat gtag.js langsung. Dipakai lebih dulu (ID bawaan ada di lib/utils.js).
//  - Mode GTM  (gtm = 'GTM-XXXX'): hanya bila ID GA4 kosong. GA4 diatur di dalam GTM. Event dikirim ke dataLayer.
// Event bisnis rental: click_whatsapp, click_telepon, click_email, generate_lead, share.
// Hanya aktif di situs produksi (bukan saat development).
export default function Analytics({ id, gtm: gtmId }) {
  // GA4 langsung diutamakan. GTM hanya dipakai bila tidak ada ID GA4, supaya data tidak terhitung dua kali.
  const gtm = id ? '' : gtmId;
  const active = !!(gtm || id);
  useEffect(() => {
    if (!active) return undefined;
    const send = (name, p) => {
      const data = { page_path: window.location.pathname, ...p };
      if (gtm) { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: name, ...data }); }
      else if (typeof window.gtag === 'function') window.gtag('event', name, data);
    };
    const onClick = (e) => {
      const el = e.target && e.target.closest ? e.target.closest('a,button') : null;
      if (!el) return;
      const href = el.getAttribute('href') || '';
      const text = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80);
      const share = el.getAttribute('data-share');
      if (share) { const box = el.closest('[data-share-type]'); return send('share', { method: share, content_type: box ? box.getAttribute('data-share-type') : 'article', item_id: window.location.pathname }); }
      if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) { send('click_whatsapp', { link_text: text }); return send('generate_lead', { method: 'whatsapp', link_text: text }); }
      if (href.startsWith(TRIP_URL) || href.startsWith('https://booking.')) return send('click_booking', { link_url: href, link_text: text });
      if (href.startsWith('tel:')) { send('click_telepon', { link_text: text }); return send('generate_lead', { method: 'telepon', link_text: text }); }
      if (href.startsWith('mailto:')) return send('click_email', { link_text: text });
      return undefined;
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [active, gtm]);

  if (!active || process.env.NODE_ENV !== 'production') return null;
  if (gtm) {
    return (
      <>
        <Script id="gtm-init" strategy="lazyOnload">{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');`}</Script>
        <noscript><iframe src={`https://www.googletagmanager.com/ns.html?id=${gtm}`} height="0" width="0" style={{ display: 'none', visibility: 'hidden' }} title="Google Tag Manager" /></noscript>
      </>
    );
  }
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="lazyOnload" />
      <Script id="ga4-init" strategy="lazyOnload">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}');`}</Script>
    </>
  );
}
