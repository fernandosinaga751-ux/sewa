// Kirim event ke GA4 (gtag) atau GTM (dataLayer)
export function track(name, params = {}) {
  if (typeof window === 'undefined') return;
  const data = { page_path: window.location.pathname, ...params };
  if (typeof window.gtag === 'function') window.gtag('event', name, data);
  else if (window.dataLayer) window.dataLayer.push({ event: name, ...data });
}
