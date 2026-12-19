import { getSettings } from '@/lib/data';
import { pageMeta } from '@/lib/meta';
import { Icon } from '@/components/icons';
import CopyBtn from '@/components/CopyBtn';
import { tel, waLink, mapSrc, mapLink, socialUrl, hoursText } from '@/lib/utils';

export const revalidate = 60;
export async function generateMetadata() {
  return pageMeta({ title: 'Kontak & Alamat Rental Mobil Medan', description: 'Hubungi rental mobil Medan terpercaya. Alamat, peta lokasi, telepon, WhatsApp, Instagram, dan TikTok untuk pemesanan sewa mobil.', path: '/kontak' });
}

// Pilihan cepat: membuka WhatsApp dengan pesan yang sudah terisi sesuai kebutuhan
const TOPICS = [
  ['key', 'Sewa lepas kunci', 'Halo, saya ingin sewa mobil lepas kunci di Medan. Mohon info unit dan harganya.'],
  ['car', 'Mobil + sopir', 'Halo, saya ingin sewa mobil dengan sopir di Medan. Mohon info unit dan harganya.'],
  ['plane', 'Airport transfer', 'Halo, saya ingin pesan antar jemput bandara. Mohon info tarifnya.'],
  ['compass', 'Paket tour', 'Halo, saya tertarik paket tour Sumatera Utara. Mohon info paket dan harganya.'],
  ['heart', 'Car wedding', 'Halo, saya ingin sewa mobil untuk pernikahan (car wedding). Mohon info paketnya.'],
];

export default async function Kontak() {
  const s = await getSettings();
  const ig = socialUrl('ig', s.instagram), tt = socialUrl('tt', s.tiktok);
  const phones = [s.phone1, s.phone2].filter(Boolean);
  const wa = (t) => waLink(s, t);
  return (
    <>
      <section className="kt-hero">
        <div className="w">
          <span className="kt-badge"><i aria-hidden="true" />{hoursText(s)}</span>
          <h1>Hubungi {s.siteName || 'kami'}</h1>
          <p>Tanya ketersediaan unit, harga, atau paket perjalanan. Admin kami membalas paling cepat lewat WhatsApp.</p>
          <div className="kt-hero-a">
            <a className="btn wa" href={wa('Halo, saya ingin sewa mobil di Medan')} target="_blank" rel="noopener"><Icon n="wa" size={18} />Chat WhatsApp</a>
            {phones[0] && <a className="btn o" href={tel(phones[0])}><Icon n="phone" size={18} />Telepon sekarang</a>}
          </div>
        </div>
      </section>

      <div className="w kt">
        <section className="kt-quick" aria-label="Pilih kebutuhan Anda">
          <h2>Anda perlu apa?</h2>
          <p className="kt-sub">Pilih salah satu, WhatsApp langsung terbuka dengan pesan yang sudah terisi.</p>
          <div className="kt-chips">
            {TOPICS.map(([ic, l, t]) => (
              <a key={l} className="kt-chip" href={wa(t)} target="_blank" rel="noopener"><span><Icon n={ic} size={18} /></span>{l}<Icon n="next" size={16} /></a>
            ))}
          </div>
        </section>

        <div className="kt-grid">
          <div className="kt-col">
            <article className="kt-card kt-wa">
              <span className="kt-ic"><Icon n="wa" size={24} /></span>
              <div><h2>WhatsApp</h2><p>Respon tercepat untuk cek ketersediaan unit dan harga.</p></div>
              <a className="btn wa" href={wa('Halo, saya ingin sewa mobil di Medan')} target="_blank" rel="noopener">Mulai chat<Icon n="next" size={16} /></a>
            </article>

            {phones.length > 0 && (
              <article className="kt-card">
                <span className="kt-ic"><Icon n="phone" size={22} /></span>
                <div className="kt-body">
                  <h2>Telepon</h2>
                  <ul className="kt-list">
                    {phones.map((p) => (
                      <li key={p}><a className="kt-num" href={tel(p)}>{p}</a><CopyBtn text={p} label="Salin" /></li>
                    ))}
                  </ul>
                </div>
              </article>
            )}

            <article className="kt-card">
              <span className="kt-ic"><Icon n="clock" size={22} /></span>
              <div className="kt-body"><h2>Jam layanan</h2><p><b>{hoursText(s)}</b></p><p className="kt-m">Pemesanan via WhatsApp dan telepon.</p></div>
            </article>

            {(ig || tt) && (
              <article className="kt-card">
                <span className="kt-ic"><Icon n="heart" size={22} /></span>
                <div className="kt-body"><h2>Media sosial</h2>
                  <div className="kt-soc">
                    {ig && <a className="btn s ig" href={ig} target="_blank" rel="noopener"><Icon n="ig" size={16} />Instagram</a>}
                    {tt && <a className="btn s tk" href={tt} target="_blank" rel="noopener"><Icon n="tt" size={16} />TikTok</a>}
                  </div>
                </div>
              </article>
            )}
          </div>

          <article className="kt-map">
            <div className="kt-frame"><iframe src={mapSrc(s)} title={`Peta lokasi ${s.name}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /></div>
            <div className="kt-addr">
              <span className="kt-ic"><Icon n="pin" size={22} /></span>
              <div className="kt-body"><h2>Alamat kantor</h2><p>{s.address}</p></div>
              <div className="kt-addr-a">
                <a className="btn s" href={mapLink(s)} target="_blank" rel="noopener"><Icon n="map" size={16} />Petunjuk arah</a>
                <CopyBtn text={s.address} label="Salin alamat" />
              </div>
            </div>
          </article>
        </div>

        <section className="kt-steps" aria-label="Cara memesan">
          <h2>Pesan dalam 3 langkah</h2>
          <ol>
            <li><b>1</b><div><h3>Kirim pesan</h3><p>Sebutkan tanggal, tujuan, dan jumlah penumpang.</p></div></li>
            <li><b>2</b><div><h3>Kami konfirmasi</h3><p>Kami cek unit dan jadwal, lalu kirim penawaran harga.</p></div></li>
            <li><b>3</b><div><h3>Mobil siap</h3><p>Unit diantar atau diambil sesuai kesepakatan.</p></div></li>
          </ol>
        </section>
      </div>
    </>
  );
}
