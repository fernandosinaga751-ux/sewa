'use client';
import Script from 'next/script';
import { useEffect } from 'react';

// Google Analytics 4 + pelacakan konversi bisnis rental:
//  - click_whatsapp / click_telepon / click_email (dan generate_lead untuk WhatsApp & telepon)
//  - share (tombol bagikan artikel)
// Hanya aktif di situs produksi dan jika Measurement ID (G-XXXXXXXX) sudah diisi.
export default function Analytics({ id }) {
  useEffect(() => {
    if (!id) return undefined;
    const send = (name, p) => { if (typeof window.gtag === 'function') window.gtag('event', name, { page_path: window.location.pathname, ...p }); };
    const onClick = (e) => {
      const el = e.target && e.target.closest ? e.target.closest('a,button') : null;
      if (!el) return;
      const href = el.getAttribute('href') || '';
      const text = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80);
      const share = el.getAttribute('data-share');
      if (share) return send('share', { method: share, content_type: 'article', item_id: window.location.pathname });
      if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) { send('click_whatsapp', { link_text: text }); return send('generate_lead', { method: 'whatsapp', link_text: text }); }
      if (href.startsWith('tel:')) { send('click_telepon', { link_text: text }); return send('generate_lead', { method: 'telepon', link_text: text }); }
      if (href.startsWith('mailto:')) return send('click_email', { link_text: text });
      return undefined;
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [id]);

  if (!id || process.env.NODE_ENV !== 'production') return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}');`}</Script>
    </>
  );
}
