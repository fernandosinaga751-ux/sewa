import { getCars, getPosts, getUnits } from '@/lib/data';
import { SITE } from '@/lib/utils';
import { SERVICES } from '@/lib/services';

export const revalidate = 3600;
const TRIP = (process.env.NEXT_PUBLIC_TRIP_URL || 'https://trip.dearmarentcar.com').replace(/\/$/, '');

export default async function sitemap() {
  const [cars, posts, tours] = await Promise.all([getCars(), getPosts(), getUnits('tour-sumatera')]);
  // lastModified hanya diisi bila tanggal aslinya diketahui (Google mengabaikan tanggal yang selalu "hari ini")
  const dt = (v) => { const d = v ? new Date(v) : null; return d && !isNaN(d) ? d : undefined; };
  const latest = (a) => a.map(dt).filter(Boolean).sort((x, y) => y - x)[0];
  const lastPost = latest(posts.map((p) => p.updated || p.date));
  const lastTour = latest(tours.map((u) => u.created));
  return [
    { url: SITE, lastModified: latest([lastPost, lastTour]), changeFrequency: 'weekly', priority: 1 },
    { url: SITE + '/armada', changeFrequency: 'weekly', priority: 0.9 },
    { url: SITE + '/panduan-wisata', lastModified: lastPost, changeFrequency: 'weekly', priority: 0.7 },
    { url: SITE + '/layanan', lastModified: lastTour, changeFrequency: 'monthly', priority: 0.8 },
    ...SERVICES.map((v) => ({ url: `${SITE}/layanan/${v.slug}`, lastModified: v.slug === 'tour-sumatera' ? lastTour : undefined, changeFrequency: 'monthly', priority: 0.8 })),
    { url: SITE + '/testimoni', changeFrequency: 'monthly', priority: 0.5 },
    { url: SITE + '/kontak', changeFrequency: 'yearly', priority: 0.6 },
    ...cars.map((c) => ({ url: `${SITE}/armada/${c.id}`, changeFrequency: 'weekly', priority: 0.8 })),
    ...tours.map((u) => ({ url: `${SITE}/paket-tour/${u.id}`, lastModified: dt(u.created), changeFrequency: 'weekly', priority: 0.8 })),
    { url: TRIP, lastModified: lastTour, changeFrequency: 'weekly', priority: 0.8 },
    ...tours.map((u) => ({ url: `${TRIP}/${u.id}`, lastModified: dt(u.created), changeFrequency: 'weekly', priority: 0.7 })),
    ...posts.map((p) => ({ url: `${SITE}/panduan-wisata/${p.id}`, lastModified: dt(p.updated || p.date), changeFrequency: 'monthly', priority: 0.6 })),
];
}
