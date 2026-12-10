import { NextResponse } from 'next/server';

// Dashboard admin sebenarnya ada di /ruang-kontrol, tetapi hanya bisa dibuka
// lewat alamat rahasia dari env ADMIN_PATH. Akses langsung ke alamat aslinya = 404.
const INTERNAL = '/ruang-kontrol';

export function middleware(req) {
  const { pathname } = req.nextUrl;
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
