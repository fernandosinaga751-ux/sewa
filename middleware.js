import { NextResponse } from 'next/server';

// Dashboard admin sebenarnya ada di /ruang-kontrol, tetapi hanya bisa dibuka
// lewat alamat rahasia dari env ADMIN_PATH. Akses langsung ke alamat aslinya = 404.
const INTERNAL = '/ruang-kontrol';

// Subdomain booking paket trip (trip.dearmarentcar.com) memakai halaman di folder app/trip.
const TRIP_URL = (process.env.NEXT_PUBLIC_TRIP_URL || 'https://trip.dearmarentcar.com').replace(/\/$/, '');
const MAIN_HOST = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/^https?:\/\//, '').replace(/[/:].*$/, '');

export function middleware(req) {
  const { pathname } = req.nextUrl;
  const host = (req.headers.get('host') || '').toLowerCase().split(':')[0];
  const isTripPath = pathname === '/trip' || pathname.startsWith('/trip/');
  // Subdomain tautan bio Instagram (link.dearmarentcar.com) memakai halaman app/link
  if (host.startsWith('link.')) {
    if (pathname === '/icon' || pathname === '/apple-icon') return NextResponse.next();
    if (pathname !== '/') {
      const url = req.nextUrl.clone();
      url.pathname = '/';
      return NextResponse.redirect(url, 307);
    }
    return NextResponse.rewrite(new URL('/link' + req.nextUrl.search, req.url));
  }
  if (host.startsWith('trip.')) {
    if (pathname === '/icon' || pathname === '/apple-icon') return NextResponse.next();
    const low = pathname.replace(/\/{2,}/g, '/').toLowerCase();
    if (low !== pathname || isTripPath) {
      const url = req.nextUrl.clone();
      url.pathname = low.replace(/^\/trip(?=\/|$)/, '') || '/';
      return NextResponse.redirect(url, 308);
    }
    return NextResponse.rewrite(new URL('/trip' + (pathname === '/' ? '' : pathname) + req.nextUrl.search, req.url));
  }
  // Di domain utama, /trip dialihkan ke subdomain agar tidak ada dua alamat untuk halaman yang sama
  if (isTripPath && host === MAIN_HOST) return NextResponse.redirect(TRIP_URL + (pathname.slice(5) || '/'), 307);
  const secret = (process.env.ADMIN_PATH || '').replace(/^\/+|\/+$/g, '');
  if (pathname === INTERNAL || pathname.startsWith(INTERNAL + '/')) {
    return NextResponse.rewrite(new URL('/halaman-tidak-ada', req.url));
  }
  if (secret && pathname === '/' + secret) {
    const res = NextResponse.rewrite(new URL(INTERNAL, req.url));
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    res.headers.set('Cache-Control', 'no-store');
    return res;
  }
  // URL bersih: alamat dengan huruf besar atau garis miring ganda dialihkan permanen (308) ke versi kecil.
  // Ini mencegah halaman yang sama terindeks Google dengan beberapa alamat berbeda.
  const clean = pathname.replace(/\/{2,}/g, '/').toLowerCase();
  if (clean !== pathname) {
    const url = req.nextUrl.clone();
    url.pathname = clean;
    return NextResponse.redirect(url, 308);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/|api/|favicon.ico|.*\\..*).*)'] };
