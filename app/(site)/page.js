import Link from 'next/link';
import { getCars, getPosts, getSettings } from '@/lib/data';
import { CarCard, CarScene, JsonLd, Photo } from '@/components/ui';
import { Icon } from '@/components/icons';
import Image from 'next/image';
import { waLink, tel, tgl, carImgs } from '@/lib/utils';
import { SERVICES } from '@/lib/services';
import RotatingWord from '@/components/RotatingWord';

export const revalidate = 60;
export const metadata = { alternates: { canonical: '/' } };

const FAQ = [
  ['Apa saja pilihan paket sewa mobil di Medan?', 'Tersedia empat pilihan: sewa mobil lepas kunci, mobil + supir, all inclusive dalam kota, dan all inclusive luar kota. Harga tiap paket ditampilkan di halaman masing-masing mobil.'],
  ['Bagaimana cara memesan mobil?', 'Pilih mobil di halaman Armada, lalu klik tombol WhatsApp atau hubungi nomor telepon kami. Kami akan konfirmasi ketersediaan unit.'],
  ['Di mana lokasi rental mobil ini?', 'Kantor kami berada di Medan. Alamat lengkap dan peta ada di halaman Kontak.'],
];
const PACK = [
  ['key', 'Lepas Kunci', 'Anda yang mengemudi sendiri.'],
  ['users', 'Mobil + Supir', 'Duduk tenang, sopir kami yang mengemudi.'],
  ['pin', 'All Inclusive Dalam Kota', 'Paket menyeluruh untuk perjalanan di dalam kota.'],
  ['compass', 'All Inclusive Luar Kota', 'Paket menyeluruh untuk perjalanan ke luar kota.'],
];
const WHY = [
  ['shield', 'Terpercaya', 'Proses sewa jelas, tanpa biaya yang disembunyikan.'],
  ['wrench', 'Unit terawat', 'Armada bersih, diperiksa, dan siap jalan jauh.'],
  ['tag', 'Harga terbuka', 'Setiap paket punya harga yang tertera di halaman mobil.'],
  ['clock', 'Respon cepat', 'Tanya ketersediaan kapan saja lewat WhatsApp.'],
];
const ROT = ['Sewa Mobil', 'Rental Mobil', 'Rental Lepas Kunci', 'Airport Transfer', 'Car Wedding', 'Tour Samosir', 'Tour Berastagi', 'Tour Bukit Lawang'];
const WORDS = ['Lepas Kunci', 'Dengan Sopir', 'All Inclusive', 'Car Wedding', 'Airport Transfer', 'Tour Sumatera'];

export default async function Home() {
  const [s, cars, posts] = await Promise.all([getSettings(), getCars(), getPosts()]);
  const wa = waLink(s, 'Halo, saya ingin sewa mobil di Medan');
  const bg = cars.map(carImgs).find((a) => a.length)?.[0];
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  return (
    <>
      <JsonLd data={ld} />

      <section className="hero" data-pz data-pzm="top">
        <div className="sky" aria-hidden="true">
          <div className="dots" data-par="0.3" />
          <div className="cloud a" data-par="0.32" data-parx="0.06" />
          <div className="cloud b" data-par="0.22" data-parx="-0.05" />
          <div className="cloud c" data-par="0.28" data-parx="0.04" />
        </div>
        <div className="hills" aria-hidden="true">
          <svg viewBox="0 0 1280 160" preserveAspectRatio="none" className="h1" data-par="0.1"><path d="M0 160V90Q90 20 190 70T380 60T590 95T800 40T1010 85T1280 35V160Z" /></svg>
          <svg viewBox="0 0 1280 160" preserveAspectRatio="none" className="h2" data-par="0.05"><path d="M0 160V115Q120 70 240 105T470 95T700 120T940 80T1280 110V160Z" /></svg>
        </div>
        <div className="w hero-in">
          <div className="hero-t" data-par="-0.12">
            <h1>
              <span className="sr">Sewa Mobil Di Medan Terpercaya</span>
              <span aria-hidden="true">
                <span className="ln"><span style={{ '--d': '0ms' }}><RotatingWord words={ROT} /></span></span>
                <span className="ln"><span style={{ '--d': '120ms' }}>Di Medan</span></span>
                <span className="ln"><span style={{ '--d': '240ms' }}>Terpercaya</span></span>
              </span>
            </h1>
            <p>Rental mobil lepas kunci, dengan sopir, dan paket all inclusive dalam maupun luar kota. Unit terawat, harga jelas, pesan cukup lewat WhatsApp.</p>
            <div className="hero-a">
              <a className="btn wa" href={wa} target="_blank" rel="noopener"><Icon n="wa" size={18} />Pesan via WhatsApp</a>
              <Link className="btn o" href="/armada">Lihat armada</Link>
            </div>
            <a className="hero-tel" href={tel(s.phone1)}><Icon n="phone" size={16} />{s.phone1}</a>
          </div>
          <CarScene />
        </div>
        <div className="road" aria-hidden="true" />
      </section>

      <div className="mq" data-pz aria-hidden="true">
        <div className="mq-r" data-parx="0.35">{[...WORDS, ...WORDS].map((w, i) => <span key={i}>{w}</span>)}</div>
        <div className="mq-r f" data-parx="-0.35">{[...WORDS, ...WORDS].reverse().map((w, i) => <span key={i}>{w}</span>)}</div>
      </div>

      <section className="w sec">
        <h2>Empat cara sewa, harga jelas di setiap mobil</h2>
        <div className="paket">
          {PACK.map(([i, t, d]) => (
            <Link href="/armada" className="pak" key={t}><span className="ic"><Icon n={i} size={22} /></span><h3>{t}</h3><p>{d}</p></Link>
          ))}
        </div>
      </section>

      <section className="w sec">
        <div className="sh2"><h2>Our Service</h2><Link className="lnk" href="/layanan">Semua layanan</Link></div>
        <div className="svc">{SERVICES.map((x) => (
          <Link key={x.slug} href={`/layanan/${x.slug}`} className="svc-i"><span className="ic"><Icon n={x.icon} size={22} /></span><h3>{x.title}</h3><p>{x.short}</p></Link>))}</div>
      </section>

      <section className="w sec">
        <div className="sh2"><h2>Armada sewa mobil Medan</h2><Link className="lnk" href="/armada">Semua armada</Link></div>
        <div className="grid">{cars.slice(0, 6).map((c) => <CarCard key={c.id} c={c} s={s} />)}</div>
        {!cars.length && <p className="empty">Armada segera hadir. Hubungi kami untuk informasi unit yang tersedia.</p>}
      </section>

      <section className="pb" data-pz>
        <div className="pb-img" data-par="0.2" aria-hidden="true">
          {bg ? <Image src={bg} alt="" fill sizes="100vw" style={{ objectFit: 'cover' }} /> : <div className="pb-fb"><span /></div>}
        </div>
        <div className="pb-in">
          <h2>Perjalanan nyaman, tanpa repot</h2>
          <p>Dari urusan kota sampai perjalanan jauh keliling Sumatera Utara, tinggal pilih mobil dan paketnya.</p>
          <a className="btn wa" href={wa} target="_blank" rel="noopener"><Icon n="wa" size={18} />Tanya ketersediaan</a>
        </div>
      </section>

      <section className="w sec">
        <div className="split">
          <div><h2>Kenapa menyewa di sini</h2><p className="sub">Layanan sewa mobil Medan yang mengutamakan kenyamanan dan kepastian harga.</p>
            <a className="btn" href={wa} target="_blank" rel="noopener">Tanya ketersediaan</a></div>
          <ul className="why">{WHY.map(([i, t, d]) => <li key={t}><span className="ic"><Icon n={i} size={22} /></span><div><h3>{t}</h3><p>{d}</p></div></li>)}</ul>
        </div>
      </section>

      <section className="w sec">
        <h2>Cara memesan</h2>
        <ol className="steps">
          <li><h3>Pilih mobil dan paket</h3><p>Lihat harga lepas kunci, dengan sopir, atau all inclusive di halaman Armada.</p></li>
          <li><h3>Kirim pesan WhatsApp</h3><p>Tekan tombol pesan, pesan otomatis sudah berisi mobil dan paket pilihan Anda.</p></li>
          <li><h3>Kami konfirmasi</h3><p>Kami cek ketersediaan unit dan jadwal, lalu mengabari Anda.</p></li>
        </ol>
      </section>

      <section className="w sec faq">
        <h2>Pertanyaan yang sering diajukan</h2>
        {FAQ.map(([q, a]) => <details key={q} className="fq"><summary>{q}<Icon n="chev" size={20} /></summary><p>{a}</p></details>)}
      </section>

      {posts.length > 0 && <section className="w sec">
        <div className="sh2"><h2>Artikel terbaru</h2><Link className="lnk" href="/artikel">Semua artikel</Link></div>
        <div className="grid">{posts.slice(0, 3).map((p) => (
          <article className="car" key={p.id}>
            <Link href={`/artikel/${p.id}`} className="car-im" tabIndex={-1} aria-hidden="true"><Photo src={p.img} alt="" /></Link>
            <div className="car-b"><p className="m">{tgl(p.date)}</p><h3><Link href={`/artikel/${p.id}`}>{p.title}</Link></h3><p className="m">{p.desc}</p></div>
          </article>))}</div>
      </section>}

      <section className="w sec"><div className="cta" data-pz>
        <span className="o1" data-par="0.25" aria-hidden="true" /><span className="o2" data-par="-0.2" aria-hidden="true" />
        <h2>Siap berangkat? Pesan sekarang</h2><p>Konfirmasi cepat melalui WhatsApp.</p>
        <a className="btn wa" href={wa} target="_blank" rel="noopener"><Icon n="wa" size={18} />Chat WhatsApp</a>
      </div></section>
    </>
  );
}
