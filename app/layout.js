import './globals.css';
import { getSettings } from '@/lib/data';
import { SITE, cldUrl, OG_T, metaCode } from '@/lib/utils';

// Kode verifikasi Google Search Console (metode Tag HTML). Admin > Pengaturan > Brand & SEO bisa menimpanya.
const GSC_DEFAULT = 'SUwMxzpyBmT3MhWFTKOhfnvAAzYohuufT3FpqvGDWqM';

export const revalidate = 60;

export async function generateMetadata() {
  const s = await getSettings();
  return {
    metadataBase: new URL(SITE),
    applicationName: s.siteName,
    title: { default: s.homeTitle || `${s.name} | Rental Mobil Lepas Kunci & Dengan Sopir`, template: `%s | ${s.siteName}` },
    description: s.homeDesc || `Sewa mobil di Medan terpercaya: lepas kunci, mobil + supir, all inclusive dalam & luar kota. Harga transparan, unit terawat. Hubungi ${s.phone1}.`,
    keywords: ['sewa mobil medan', 'rental mobil medan', 'sewa mobil medan lepas kunci', 'sewa mobil dengan sopir medan', 'rental mobil medan murah', 'sewa mobil all inclusive medan'],
    openGraph: { type: 'website', locale: 'id_ID', siteName: s.siteName, images: s.ogImage ? [cldUrl(s.ogImage, OG_T)] : undefined },
    twitter: { card: 'summary_large_image' },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
    // verifikasi Google Search Console & Bing Webmaster: isi dari Admin > Pengaturan > Brand & SEO (atau env)
    verification: (() => {
      const g = metaCode(s.gscCode || process.env.NEXT_PUBLIC_GSC_VERIFICATION || GSC_DEFAULT), b = metaCode(s.bingCode);
      return g || b ? { google: g || undefined, other: b ? { 'msvalidate.01': b } : undefined } : undefined;
    })(),
    formatDetection: { telephone: false },
    // meta apple-mobile-web-app-capable sudah usang: diganti mobile-web-app-capable (standar baru)
    appleWebApp: { title: s.siteName, capable: false },
    other: { 'mobile-web-app-capable': 'yes' },
  };
}

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0e3b36' };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="preload" href="/fonts/manrope-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/fraunces-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
      </head>
      <body>{children}</body>
    </html>
  );
}
