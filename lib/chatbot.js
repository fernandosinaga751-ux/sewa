// Chatbot berbasis database: mencocokkan pertanyaan pengunjung (Bahasa Indonesia) dengan daftar tanya-jawab.
// Tanpa layanan AI berbayar: jawaban hanya berasal dari (1) tanya-jawab buatan admin dan (2) data website
// (mobil, harga, paket tour, kontak) yang disusun otomatis oleh buildAutoKb().
import { PRICE, rp, money, tourRows, tourFrom, hoursText, mapLink, waNum, priceList, minPrice } from './utils';
import { SERVICES } from './services';

// ---------------------------------------------------------------- normalisasi teks
const PHRASES = [
  [/\blepas ?kunci\b|\bself ?drive\b|\btanpa (sopir|supir|driver)\b|\bnyetir sendiri\b/g, ' lepaskunci '],
  [/\bluar ?kota\b|\bantar ?kota\b|\bkeluar kota\b|\bout ?of ?town\b/g, ' luarkota '],
  [/\bdalam ?kota\b/g, ' dalamkota '],
  [/\ball ?in(clusive)?\b|\bfull ?service\b/g, ' allinclusive '],
  [/\bdown ?payment\b|\buang muka\b|\buang panjar\b|\bpanjar\b/g, ' dp '],
  [/\bbukit ?lawang\b/g, ' bukitlawang '],
  [/\bdanau toba\b/g, ' toba '],
  [/\bcar ?wedding\b|\bmobil pengantin\b/g, ' wedding '],
  [/\bantar ?jemput\b|\bairport transfer\b|\bairport\b/g, ' jemput bandara '],
  [/\bjalan[- ]?jalan\b/g, ' wisata '],
  [/\b24 ?jam\b/g, ' duapuluhempatjam '],
  [/\b(belum|tidak|tak|ga|gak|nggak|ngga|enggak) (termasuk|include|masuk)\b/g, ' tidaktermasuk '],
  [/\b(sudah|udah) (termasuk|include|masuk)\b/g, ' termasuk '],
  [/\bcustomer service\b|\borang asli\b|\bbicara dengan\b/g, ' admin '],
  [/\b(\d+) ?(orang|org|penumpang|seat|seater|kursi)\b/g, ' kapasitas $1 '],
];
const SYN = {};
const grp = (canon, words) => words.forEach((w) => { SYN[w] = canon; });
grp('harga', ['harga', 'tarif', 'biaya', 'ongkos', 'price', 'pricelist', 'hrg', 'brp', 'berapa', 'murah', 'hemat', 'cost', 'budget']);
grp('sewa', ['sewa', 'rental', 'rent', 'carter', 'charter', 'nyewa', 'menyewa', 'disewa', 'sewain', 'pesan', 'pesen', 'mesen', 'memesan', 'pemesanan', 'order', 'booking', 'book', 'reservasi', 'reserve']);
grp('sopir', ['sopir', 'supir', 'driver', 'pengemudi', 'sopirnya', 'supirnya']);
grp('mobil', ['mobil', 'kendaraan', 'car', 'unit', 'armada', 'mobilnya']);
grp('bandara', ['bandara', 'kualanamu', 'kno', 'bandaranya']);
grp('jemput', ['jemput', 'antar', 'penjemputan', 'pickup', 'dropoff', 'drop']);
grp('wedding', ['wedding', 'pengantin', 'nikah', 'pernikahan', 'menikah', 'akad', 'resepsi', 'kawinan']);
grp('wisata', ['wisata', 'tour', 'tur', 'liburan', 'trip', 'piknik', 'traveling', 'travel', 'holiday', 'vacation', 'destinasi']);
grp('bayar', ['bayar', 'pembayaran', 'payment', 'lunas', 'pelunasan', 'cicil', 'dibayar', 'membayar', 'rekening', 'norek', 'qris']);
grp('bensin', ['bensin', 'bbm', 'solar', 'fuel', 'pertamax', 'pertalite']);
grp('syarat', ['syarat', 'persyaratan', 'dokumen', 'ketentuan', 'aturan', 'ktp', 'sim', 'identitas', 'kelengkapan']);
grp('lokasi', ['lokasi', 'alamat', 'kantor', 'dimana', 'maps', 'peta', 'garasi', 'location', 'address', 'posisi']);
grp('jam', ['jam', 'buka', 'operasional', 'tutup', 'duapuluhempatjam']);
grp('kontak', ['kontak', 'hubungi', 'telepon', 'telp', 'telpon', 'whatsapp', 'wa', 'nomor', 'hp', 'nohp', 'contact', 'call', 'kontaknya']);
grp('promo', ['promo', 'diskon', 'potongan', 'voucher', 'cashback', 'gratis']);
grp('tersedia', ['tersedia', 'ready', 'kosong', 'available', 'stok', 'sedia', 'ketersediaan']);
grp('batal', ['batal', 'cancel', 'pembatalan', 'refund', 'reschedule']);
grp('termasuk', ['termasuk', 'include', 'inklusif', 'mencakup', 'fasilitas']);
grp('terpercaya', ['terpercaya', 'percaya', 'aman', 'amanah', 'legal', 'resmi', 'penipuan', 'tipu', 'testimoni', 'review', 'ulasan', 'rating', 'bagus']);

const STOP = new Set(('yang dan di ke dari untuk dengan ini itu apa apakah bagaimana gimana bisa dapat kah nya saya aku kami kita anda kamu mau ingin pengen tanya nanya mohon tolong ada adakah atau pada dalam akan sudah udah juga sih dong ya kak kakak min gan bang mas mbak pak bu halo hai hi selamat pagi siang sore malam dgn yg utk krn karena jadi kalau kalo kl jika bila biar agar supaya lagi lah kok deh nih tuh nya lho loh aja saja banget bgt sangat cuma hanya mohon info informasi mengenai tentang soal terkait butuh perlu minta kasih kasi berikan boleh tahu tau sama ga gak nggak ngga enggak dulu pakai pake pakek memakai menggunakan gunakan lewat via'.split(' ')));

function stem(w) {
  if (w.length <= 4 || /\d/.test(w)) return w;
  let x = w.replace(/(lah|kah|nya|pun)$/, '');
  if (x.length > 5) x = x.replace(/^(meng|meny|mem|men|me|ber|ter|per|pe|di|ke|se)(?=[a-z]{4,})/, '');
  if (x.length > 5) x = x.replace(/(kan|an|i)$/, '');
  return x.length >= 3 ? x : w;
}
const canon = (t) => SYN[t] || SYN[stem(t)] || stem(t);

export const normStr = (s) => ` ${String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()} `;
export function tokens(text) {
  let s = String(text || '').toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/-/g, ' ');
  PHRASES.forEach(([re, to]) => { s = s.replace(re, to); });
  const out = [];
  s.split(/\s+/).forEach((w) => {
    if (!w) return;
    if (STOP.has(w)) return;
    const c = canon(w);
    if (STOP.has(c) || c.length < 2 && !/\d/.test(c)) return;
    if (!out.includes(c)) out.push(c);
  });
  return out;
}

function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= n; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[n];
}
const fuzzy = (t, set) => {
  if (t.length < 5 || /\d/.test(t)) return false;
  const max = t.length >= 8 ? 2 : 1;
  for (const v of set) if (v.length >= 5 && !/\d/.test(v) && lev(t, v, max) <= max) return true;
  return false;
};

// ---------------------------------------------------------------- indeks & pencocokan
const stripMarkup = (a) => String(a || '').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/^- /gm, '');

export function buildIndex(entries) {
  const docs = (entries || []).filter((e) => e && e.q && e.a && e.on !== false).map((e) => {
    const kw = Array.isArray(e.kw) ? e.kw : String(e.kw || '').split('\n');
    const qt = new Set(tokens(e.q));
    const kt = new Set(kw.flatMap((k) => tokens(k)));
    const at = new Set(tokens(stripMarkup(e.a).slice(0, 220)));
    return { e, qt, kt, at, qn: normStr(e.q), kn: kw.map(normStr).filter((k) => k.trim().length >= 5), manual: !String(e.id || '').startsWith('auto-') };
  });
  const df = new Map();
  docs.forEach((d) => new Set([...d.qt, ...d.kt, ...d.at]).forEach((t) => df.set(t, (df.get(t) || 0) + 1)));
  const N = Math.max(docs.length, 1);
  const idf = (t) => Math.log(1 + N / (df.get(t) || 0.5));
  const vocab = new Set(df.keys());
  return { docs, idf, vocab, N };
}

// Kata umum yang jarang menentukan maksud pertanyaan: bobotnya diturunkan
const LOWW = new Set(['per', 'hari', 'kali', 'orang', 'kapasitas', 'cara', 'mulai']);
function scoreDoc(ix, d, qt, qn) {
  const unknownW = 0.25 * Math.log(1 + ix.N);
  let total = 0, got = 0, matchedQ = 0;
  qt.forEach((t) => {
    const w = (ix.vocab.has(t) ? ix.idf(t) : /\d/.test(t) ? unknownW * 0.3 : unknownW) * (LOWW.has(t) ? 0.35 : 1);
    total += w;
    let m = 0;
    if (d.qt.has(t)) { m = 1; matchedQ += 1; }
    else if (d.kt.has(t)) m = 0.9;
    else if (d.at.has(t)) m = 0.25;
    else if (fuzzy(t, d.qt) || fuzzy(t, d.kt)) { m = 0.75; if (fuzzy(t, d.qt)) matchedQ += 0.75; }
    got += m * w;
  });
  if (!total) return 0;
  const cover = got / total;
  const prec = d.qt.size ? Math.min(1, matchedQ / d.qt.size) : 0;
  let sc = cover * (0.75 + 0.25 * prec);
  if (d.kn.some((k) => qn.includes(k))) sc += 0.18;
  if (d.qn.trim().length >= 6 && (qn.includes(d.qn) || (qt.length >= 3 && d.qn.includes(qn) && qn.trim().length >= 6))) sc += 0.12;
  return Math.min(1, sc) * (d.manual ? 1.06 : 1);
}

export const THRESH = { answer: 0.5, suggest: 0.28 };

// Kata pengisi waktu/jumlah yang tidak perlu dianggap "tidak dikenal"
const FILLER = new Set('sehari seminggu sebulan setahun hari minggu bulan tahun besok nanti kemarin sekarang hari ini itu murah bagus enak nyaman cepat lama jauh dekat banyak sedikit beda lain lainnya semua seluruh paling sangat bener benar bulan'.split(' '));
function unknownWords(ix, raw) {
  return String(raw).toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/-/g, ' ').split(/\s+/).filter((w) => w.length >= 4 && !/\d/.test(w) && !STOP.has(w) && !FILLER.has(w)).filter((w) => {
    const c = canon(w);
    return !STOP.has(c) && !ix.vocab.has(c) && !fuzzy(c, ix.vocab);
  }).filter((w, i, a) => a.indexOf(w) === i).slice(0, 2);
}

// Peringkat kandidat jawaban (dipakai menu "Uji Chat" di admin untuk melihat skor kecocokan)
export function rank(ix, text, n = 6) {
  const qt = tokens(text);
  const qn = normStr(text);
  return ix.docs.map((d) => ({ entry: d.e, manual: d.manual, score: scoreDoc(ix, d, qt, qn) })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, n);
}

// Jawab satu pertanyaan. Hasil:
//  { kind: 'small', reply }              obrolan ringan (salam, terima kasih, minta admin)
//  { kind: 'answer', entry, related }    jawaban yakin (related = pertanyaan terkait)
//  { kind: 'suggest', options }          kurang yakin: tawarkan pilihan
//  { kind: 'none' }                      tidak ada jawaban
export function answer(ix, text, ctx = {}) {
  const raw = String(text || '').trim().slice(0, 200);
  const low = raw.toLowerCase();
  const qt = tokens(raw);
  const qn = normStr(raw);
  const brand = ctx.brand || 'kami';

  const ranked = ix.docs.map((d) => ({ d, s: scoreDoc(ix, d, qt, qn) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  const best = ranked[0];

  // Obrolan ringan: salam, terima kasih, pamit, tanya identitas, minta admin
  const SMALL = [
    [/\b(terima ?kasih|makasih|mksh|thanks|thank you|thx|tengkyu|trims|suwun)\b/g, 'thanks'],
    [/\b(halo|hallo|helo|hello|hai|hi|permisi|assalamu ?alaikum|assalamualaikum|salam|selamat (pagi|siang|sore|malam))\b/g, 'hello'],
    [/\b(bye|dadah|sampai jumpa|sampai nanti)\b/g, 'bye'],
  ];
  let core = low, smallKind = '';
  SMALL.forEach(([re, k]) => { if (re.test(core)) { smallKind = smallKind || k; core = core.replace(re, ' '); } });
  if (smallKind && tokens(core).length === 0) {
    if (smallKind === 'thanks') return { kind: 'small', reply: 'Sama-sama! Kalau ada pertanyaan lain, silakan tanya kapan saja. Selamat berlibur!' };
    if (smallKind === 'bye') return { kind: 'small', reply: 'Terima kasih sudah berkunjung. Sampai jumpa!' };
    return { kind: 'small', reply: `Halo! Selamat datang di ${brand}. Ada yang bisa saya bantu? Pilih topik di bawah atau ketik pertanyaan Anda.` };
  }
  if (/\b(siapa (kamu|anda|nama)|kamu (bot|robot|manusia|ai)|anda (bot|robot))\b/.test(low)) return { kind: 'small', reply: `Saya asisten virtual ${brand}. Saya menjawab dari data resmi website ini. Untuk hal yang belum saya ketahui, Anda bisa lanjut chat dengan admin lewat WhatsApp.` };
  if (!best || best.s < THRESH.answer) {
    if (/\b(admin|petugas|operator)\b/.test(low) || /bicara.*(orang|manusia)/.test(low)) return { kind: 'small', reply: 'Baik, silakan lanjut chat dengan admin kami lewat WhatsApp. Admin akan membalas secepatnya.', handoff: true };
  }
  if (best && best.s >= THRESH.answer) {
    const floor = Math.max(0.42, best.s * 0.8);
    const related = ranked.slice(1).filter((x) => x.s >= floor && x.d.e.id !== best.d.e.id).slice(0, 3).map((x) => x.d.e);
    return { kind: 'answer', entry: best.d.e, related, score: best.s, unknown: best.s < 0.92 ? unknownWords(ix, raw) : [] };
  }
  const opts = ranked.filter((x) => x.s >= THRESH.suggest).slice(0, 3).map((x) => x.d.e);
  if (opts.length) return { kind: 'suggest', options: opts };
  return { kind: 'none' };
}

// ---------------------------------------------------------------- basis pengetahuan otomatis dari data website
const num = (n) => Number(n) > 0;
const liItems = (h) => {
  const s = String(h || '');
  const m = s.match(/<li[^>]*>[\s\S]*?<\/li>/gi);
  const clean = (x) => x.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
  if (m) return m.map(clean).filter(Boolean);
  return s.split('\n').map((l) => clean(l.replace(/^\s*[-*•]\s*/, ''))).filter(Boolean);
};
const list = (arr, max = 8) => arr.slice(0, max).map((x) => `- ${x}`).join('\n') + (arr.length > max ? `\n- dan ${arr.length - max} lainnya` : '');

export function buildAutoKb({ cars = [], units = [], posts = [], s = {} } = {}) {
  const out = [];
  const waMsg = (t) => ({ type: 'wa', text: 'Tanya admin via WhatsApp', msg: t });
  const cur = (s.currencies && s.currencies[0]) || { code: 'IDR', symbol: 'Rp' };

  // --- armada
  const withPrice = cars.filter((c) => minPrice(c) > 0);
  if (cars.length) {
    const lines = cars.slice(0, 14).map((c) => `**${c.name}**, ${c.seats || '-'} kursi${minPrice(c) ? `, mulai ${rp(minPrice(c))}` : ''}`);
    out.push({ id: 'auto-armada', quick: true, label: 'Daftar mobil', q: 'Mobil apa saja yang tersedia?', kw: ['daftar mobil', 'armada', 'pilihan mobil', 'jenis mobil', 'unit apa saja', 'ada mobil apa'],
      a: `Armada kami:\n${list(lines, 14)}\n\nKetik nama mobilnya untuk melihat daftar harga lengkap.`, cta: { type: 'link', text: 'Lihat semua armada', url: '/armada' } });
    // kapasitas
    const grp2 = (lo, hi) => cars.filter((c) => Number(c.seats) >= lo && Number(c.seats) <= hi).map((c) => `${c.name} (${c.seats} kursi)`);
    const g1 = grp2(1, 5), g2 = grp2(6, 8), g3 = grp2(9, 99);
    const parts = [];
    if (g1.length) parts.push(`**Sampai 5 penumpang:**\n${list(g1, 6)}`);
    if (g2.length) parts.push(`**6-8 penumpang:**\n${list(g2, 6)}`);
    if (g3.length) parts.push(`**9 penumpang atau lebih:**\n${list(g3, 6)}`);
    if (parts.length) out.push({ id: 'auto-kapasitas', q: 'Mobil yang cocok untuk jumlah penumpang tertentu', kw: ['kapasitas mobil', 'muat berapa orang', 'untuk rombongan', 'jumlah penumpang', 'mobil keluarga', 'mobil besar', 'seat', 'seater'], a: `${parts.join('\n\n')}\n\nSebutkan jumlah penumpang dan tujuan Anda, kami bantu pilihkan yang paling pas.`, cta: { type: 'link', text: 'Lihat armada', url: '/armada' } });
  }
  if (withPrice.length) {
    const cheapest = withPrice.reduce((a, b) => (minPrice(a) <= minPrice(b) ? a : b));
    out.push({ id: 'auto-harga', q: 'Berapa harga sewa mobil?', kw: ['tarif sewa', 'biaya sewa', 'daftar harga', 'harga mulai', 'harga sewa mobil per hari', 'harga murah'],
      a: `Harga tergantung mobil dan paketnya. Pilihan paket: ${PRICE.map(([, l]) => l).join(', ')}.\n\nHarga paling terjangkau saat ini: **${cheapest.name}** mulai ${rp(minPrice(cheapest))}.\n\nKetik nama mobil (misalnya "${cheapest.name}") untuk melihat semua paket dan harganya.`, cta: { type: 'link', text: 'Lihat daftar harga', url: '/armada' } });
  }
  cars.forEach((c) => {
    const pl = priceList(c);
    const head = `**${c.name}**${c.type ? ` (${c.type})` : ''}${c.seats ? `, ${c.seats} kursi` : ''}${c.trans ? `, ${c.trans}` : ''}`;
    const body = pl.length ? `${head}\n${list(pl.map((p) => `${p.l}: ${rp(p.v)}`))}\n\nUntuk memastikan unit tersedia di tanggal Anda, hubungi admin.` : `${head}\nHarga belum ditampilkan. Silakan hubungi admin untuk tarif terbaru.`;
    out.push({ id: `auto-car-${c.id}`, q: `Harga sewa ${c.name}`, kw: [c.name, `sewa ${c.name}`, `${c.name} berapa`, `${c.name} ready`, c.type].filter(Boolean), a: body, cta: { type: 'link', text: `Lihat ${c.name}`, url: `/armada/${c.id}` } });
  });

  // --- layanan
  SERVICES.forEach((v) => {
    const us = units.filter((u) => u.service === v.slug && v.slug !== 'tour-sumatera');
    const extra = us.length ? `\n\nUnit tersedia:\n${list(us.map((u) => `**${u.name || 'Unit'}**${num(u.price) ? `, mulai ${rp(u.price)}` : ''}`), 6)}` : '';
    out.push({ id: `auto-svc-${v.slug}`, q: `Apakah ada layanan ${v.title}?`, kw: [v.title, v.short, v.h1, ...(v.slug === 'airport-transfer' ? ['antar jemput bandara', 'jemput di bandara kualanamu'] : []), ...(v.slug === 'car-wedding' ? ['mobil pengantin', 'sewa mobil nikahan'] : [])],
      a: `${v.lead}\n\n${list(v.points)}${extra}`, cta: { type: 'link', text: `Lihat ${v.title}`, url: `/layanan/${v.slug}` } });
  });

  // --- paket tour
  const tours = units.filter((u) => u.service === 'tour-sumatera' && u.name);
  if (tours.length) {
    const lines = tours.slice(0, 10).map((u) => { const f = tourFrom(u, s.currencies || [cur]); return `**${u.name}**${u.duration ? ` (${u.duration})` : ''}${f ? `, mulai ${f}` : ''}`; });
    out.push({ id: 'auto-tour', quick: true, label: 'Paket tour', q: 'Paket tour apa saja yang tersedia?', kw: ['paket wisata', 'tour sumatera', 'liburan sumatera utara', 'daftar paket tour', 'wisata dari medan'], a: `Paket tour kami:\n${list(lines, 10)}\n\nKetik nama paketnya untuk melihat harga, itinerary, dan apa saja yang termasuk.`, cta: { type: 'link', text: 'Lihat paket tour', url: '/layanan/tour-sumatera' } });
  }
  tours.forEach((u) => {
    const rows = tourRows(u);
    const code = (s.currencies || [cur])[0]?.code || 'IDR';
    const useCur = (s.currencies || [cur]).find((c) => rows.some((r) => num(r.p?.[c.code]))) || cur;
    const priceLines = rows.filter((r) => num(r.p?.[useCur.code])).map((r) => `${r.car}: ${money(r.p[useCur.code], useCur)}`);
    const inc = liItems(u.included), exc = liItems(u.excluded);
    const itin = (u.itinerary || []).filter((d) => d.title).map((d, i) => `Hari ${i + 1}: ${d.title}`);
    const parts = [`**${u.name}**${u.duration ? ` (${u.duration})` : ''}`];
    if (u.highlight) parts.push(u.highlight);
    if (priceLines.length) parts.push(`**Harga:**\n${list(priceLines, 6)}`);
    if (itin.length) parts.push(`**Itinerary:**\n${list(itin, 5)}`);
    if (inc.length) parts.push(`**Sudah termasuk:**\n${list(inc)}`);
    if (exc.length) parts.push(`**Belum termasuk:**\n${list(exc)}`);
    void code;
    out.push({ id: `auto-tour-${u.id}`, q: `Paket ${u.name}`, kw: [u.name, `harga ${u.name}`, u.duration, u.highlight].filter(Boolean), a: parts.join('\n\n'), cta: { type: 'link', text: 'Lihat detail paket', url: `/paket-tour/${u.id}` } });
    if (inc.length || exc.length) {
      out.push({ id: `auto-tourinc-${u.id}`, q: `Apa saja yang termasuk di paket ${u.name}?`, kw: [`${u.name} termasuk apa`, `${u.name} include apa`, `yang tidak termasuk ${u.name}`],
        a: [inc.length ? `**Sudah termasuk:**\n${list(inc, 12)}` : '', exc.length ? `**Belum termasuk:**\n${list(exc, 12)}` : ''].filter(Boolean).join('\n\n'), cta: { type: 'link', text: 'Lihat detail paket', url: `/paket-tour/${u.id}` } });
    }
  });

  // --- informasi usaha
  const phones = [s.phone1, s.phone2].filter(Boolean);
  out.push({ id: 'auto-kontak', quick: true, label: 'Hubungi admin', q: 'Bagaimana cara menghubungi admin? Berapa nomor WhatsApp?', kw: ['nomor telepon', 'kontak', 'nomor wa', 'nomor hp', 'hubungi'], a: `Anda bisa menghubungi kami lewat WhatsApp atau telepon:\n${list([`WhatsApp: [${s.wa || phones[0]}](https://wa.me/${waNum(s.wa || phones[0])})`, ...phones.map((p) => `Telepon: ${p}`)])}\n\nBalasan tercepat lewat WhatsApp.`, cta: waMsg('Halo, saya ingin bertanya') });
  if (s.address) out.push({ id: 'auto-lokasi', quick: true, label: 'Lokasi kantor', q: 'Di mana alamat kantor atau lokasi garasi?', kw: ['alamat', 'lokasi kantor', 'peta', 'google maps', 'dimana kantornya'], a: `Alamat kami:\n${s.address}\n\n[Buka di Google Maps](${mapLink(s)})`, cta: { type: 'link', text: 'Buka Google Maps', url: mapLink(s) } });
  out.push({ id: 'auto-jam', q: 'Jam berapa buka? Apa ada layanan 24 jam?', kw: ['jam operasional', 'jam buka', 'buka hari apa', 'kapan buka', 'jam kerja'], a: `${hoursText(s)}. Pemesanan dilayani lewat WhatsApp dan telepon.`, cta: waMsg('Halo, saya ingin bertanya') });
  out.push({ id: 'auto-pesan', quick: true, label: 'Cara memesan', q: 'Bagaimana cara memesan atau menyewa mobil?', kw: ['cara sewa', 'cara booking', 'cara pesan', 'prosedur sewa', 'langkah pemesanan'], a: 'Cara memesan:\n- Pilih mobil atau paket yang Anda inginkan\n- Kirim pesan WhatsApp berisi tanggal, tujuan atau lokasi penjemputan, dan jumlah penumpang\n- Kami cek ketersediaan unit dan konfirmasi harganya\n\nBisa langsung klik tombol di bawah.', cta: waMsg('Halo, saya ingin sewa mobil di Medan') });
  out.push({ id: 'auto-testimoni', q: 'Apakah rental ini terpercaya? Ada testimoni pelanggan?', kw: ['review', 'ulasan pelanggan', 'rating', 'aman', 'dokumentasi serah terima unit', 'penipuan'], a: 'Kami menampilkan ulasan pelanggan dan dokumentasi serah terima unit di halaman testimoni, supaya Anda bisa menilai sendiri.', cta: { type: 'link', text: 'Lihat testimoni', url: '/testimoni' } });
  if (posts.length) out.push({ id: 'auto-wisata', q: 'Rekomendasi tempat wisata di Medan dan sekitarnya', kw: ['tempat wisata', 'panduan wisata', 'destinasi', 'mau liburan kemana', 'objek wisata'], a: `Beberapa panduan wisata dari kami:\n${list(posts.slice(0, 5).map((p) => `[${p.title}](/panduan-wisata/${p.id})`), 5)}`, cta: { type: 'link', text: 'Lihat semua panduan', url: '/panduan-wisata' } });
  return out;
}

// Contoh isian untuk admin. Dibuat NONAKTIF karena kebijakan tiap rental berbeda; admin wajib memeriksa dan mengisi sendiri.
export const STARTER = [
  ['Apakah harus bayar DP? Bagaimana cara pembayarannya?', 'uang muka\ndp\ncara bayar\nrekening\nlunas', 'Pembayaran: [isi, misalnya besaran DP dan metode pembayaran yang diterima].\n\nDetail lengkap akan dikonfirmasi admin saat pemesanan.'],
  ['Apakah harga sudah termasuk BBM, tol, dan parkir?', 'bensin\nbbm\ntol\nparkir\nbiaya tambahan', 'Rincian biaya: [isi, misalnya paket mana yang sudah termasuk BBM, tol, dan parkir].'],
  ['Apa syarat sewa mobil lepas kunci?', 'syarat sewa\ndokumen\nktp sim\nsewa tanpa sopir', 'Syarat sewa lepas kunci: [isi, misalnya KTP, SIM A, jaminan, dan usia minimal penyewa].'],
  ['Apakah bisa diantar ke hotel, rumah, atau bandara?', 'antar mobil\nantar ke rumah\njemput di hotel\nantar ke lokasi', 'Pengantaran mobil: [isi, misalnya area yang dilayani dan biaya antar jika ada].'],
  ['Bagaimana jika ingin membatalkan atau mengubah jadwal?', 'batal\nubah jadwal\nreschedule\nrefund', 'Kebijakan pembatalan dan perubahan jadwal: [isi sesuai aturan Anda].'],
  ['Berapa jam sewa dalam satu hari? Bagaimana jika lebih dari itu?', 'jam sewa\nlembur\novertime\nkelebihan jam\n12 jam', 'Durasi sewa: [isi, misalnya jam sewa per hari dan tarif kelebihan jam].'],
  ['Apakah mobil bisa dibawa ke luar kota atau luar provinsi?', 'luar kota\nke toba\nke berastagi\nluar provinsi\nbawa ke aceh', 'Perjalanan luar kota: [isi, misalnya tujuan yang dilayani dan ketentuannya].'],
  ['Apakah ada sopir? Apakah sopirnya berpengalaman?', 'dengan sopir\nsupir\ndriver\nsopir berpengalaman', 'Sopir: [isi, misalnya pengalaman sopir dan ketentuan mobil + sopir].'],
  ['Bagaimana jika terjadi kerusakan atau kecelakaan?', 'asuransi\nkerusakan\nkecelakaan\nmobil rusak\nganti rugi', 'Ketentuan kerusakan dan asuransi: [isi sesuai aturan Anda].'],
  ['Apakah bisa membawa anak kecil atau hewan peliharaan?', 'anak\nbayi\nkursi bayi\nhewan\nkucing anjing', 'Ketentuan penumpang anak dan hewan: [isi sesuai aturan Anda].'],
];
