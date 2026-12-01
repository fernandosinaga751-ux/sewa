import { getSettings } from '@/lib/data';

export const revalidate = 3600;
export default async function manifest() {
  const s = await getSettings();
  return {
    name: s.siteName, short_name: s.siteName.slice(0, 20), description: `${s.name}: sewa mobil lepas kunci, dengan sopir, all inclusive.`,
    start_url: '/', display: 'standalone', background_color: '#f2f5f2', theme_color: '#0e3b36', lang: 'id',
    icons: [{ src: '/icon', sizes: '192x192', type: 'image/png' }, { src: '/logo.png', sizes: '512x512', type: 'image/png' }],
  };
}
