import { NextResponse } from 'next/server';
import { getSettings, getCars, getAllUnits, getPosts, getChatbot } from '@/lib/data';
import { buildAutoKb } from '@/lib/chatbot';
import { waNum } from '@/lib/utils';

export const dynamic = 'force-dynamic';

// Basis pengetahuan chatbot: tanya-jawab buatan admin + data website (mobil, harga, paket tour, kontak).
// Dimuat hanya saat pengunjung membuka chat, lalu di-cache CDN beberapa menit.
export async function GET() {
  const [s, cars, units, posts, bot] = await Promise.all([getSettings(), getCars(), getAllUnits(), getPosts(), getChatbot()]);
  const manual = bot.entries.filter((e) => e && e.on !== false && e.q && e.a).map((e) => ({
    id: e.id, q: e.q, kw: Array.isArray(e.kw) ? e.kw : [], a: e.a, quick: !!e.quick, label: e.label || '',
    cta: e.cta && e.cta.type && e.cta.type !== 'none' && e.cta.text ? e.cta : null,
  }));
  const entries = [...manual, ...buildAutoKb({ cars, units, posts, s })];
  const brand = s.siteName || s.name || 'kami';
  return NextResponse.json({
    on: bot.on !== false, ai: !!process.env.ANTHROPIC_API_KEY, brand, name: bot.name || 'Asisten Virtual', wa: waNum(s.wa),
    welcome: bot.welcome || `Hallo, ada yang bisa di bantu seputar Rental Mobil Medan? Saya ${bot.name || 'asisten virtual'} ${brand}. Tanyakan harga mobil, paket tour, jam buka, atau cara memesan.`,
    fallback: bot.fallback || 'Maaf, saya belum punya jawaban untuk pertanyaan itu. Pertanyaan Anda sudah kami catat. Untuk jawaban cepat, silakan chat admin kami lewat WhatsApp.',
    entries,
  }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } });
}
