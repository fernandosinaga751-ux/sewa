'use client';
import DomainMove from './domain';
import { useEffect, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toCloud } from '@/lib/cloud';
import { cldUrl, metaCode, toPairs, fromPairs } from '@/lib/utils';
import { DEFAULT_REVIEW_SUMMARY } from '@/lib/seed-reviews';
import { Icon } from '@/components/icons';
import { Field, Head, PhotoPicker, useSaver } from './kit';

const TABS = [['kontak', 'Kontak & Lokasi'], ['sosial', 'Media Sosial'], ['brand', 'Brand & SEO'], ['ulasan', 'Ulasan Marketplace'], ['google', 'Google & Analytics'], ['domain', 'Pindah Domain'], ['mata', 'Mata Uang'], ['jenis', 'Jenis Mobil'], ['tautan', 'Tautan Bio']];

const num = (v) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
// "Nama | 9,1" per baris -> [['Nama', 9.1]]
const lines = (t) => String(t || '').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((p) => p[0] && p[1]).map(([n, v]) => [n, num(v)]);
const normSum = (r) => {
  r = { ...DEFAULT_REVIEW_SUMMARY, ...(r || {}) };
  return {
    source: String(r.source || '').trim(), vendor: String(r.vendor || '').trim(), score: Math.max(0, Math.min(10, num(r.score))), label: String(r.label || '').trim(),
    count: Math.max(0, Math.round(num(r.count))), asOf: r.asOf || '', url: String(r.url || '').trim(),
    sub: fromPairs(r.subText !== undefined ? lines(r.subText) : r.sub),
    topics: fromPairs(r.topicsText !== undefined ? lines(r.topicsText).map(([n, v]) => [n, Math.round(v)]) : r.topics),
  };
};

const pick = (s) => JSON.stringify({
  reviewSummary: normSum(s.reviewSummary),
  links: (s.links || []).map((l) => {
    const url = String(l.url || '').trim();
    return { title: String(l.title || '').trim(), url: url && !/^(https?:\/\/|mailto:|tel:)/i.test(url) ? `https://${url}` : url };
  }).filter((l) => l.title || l.url),
  name: s.name, phone1: s.phone1, phone2: s.phone2, email: (s.email || '').trim(), wa: s.wa, address: s.address, mapQuery: s.mapQuery || '', instagram: s.instagram || '', tiktok: s.tiktok || '',
  siteName: s.siteName || '', homeTitle: s.homeTitle || '', homeDesc: s.homeDesc || '', ga4Id: (s.ga4Id || '').trim().toUpperCase(), gtmId: (s.gtmId || '').trim().toUpperCase(), gscCode: metaCode(s.gscCode), bingCode: metaCode(s.bingCode), logo: s.logo || '', ogImage: s.ogImage || '', types: s.types,
  legalName: (s.legalName || '').trim(), legalNote: (s.legalNote || '').trim(), open24: s.open24 !== false, hoursFrom: s.hoursFrom || '08:00', hoursTo: s.hoursTo || '20:00',
  currencies: s.currencies.map((c) => ({ code: String(c.code).trim().toUpperCase(), symbol: String(c.symbol).trim() || String(c.code).trim().toUpperCase(), name: String(c.name).trim() })),
});

export default function SettingsPanel({ d, reload, notify, intent, clearIntent }) {
  const [tab, setTab] = useState(intent?.tab || 'kontak');
  useEffect(() => { if (intent) { if (intent.tab) setTab(intent.tab); clearIntent(); } }, [intent]); // eslint-disable-line
  const [s, setS] = useState({ ...d.s, types: [...d.s.types], currencies: d.s.currencies.map((c) => ({ ...c })) });
  const [logoF, setLogoF] = useState([]);
  const [ogF, setOgF] = useState([]);
  const [newType, setNewType] = useState('');
  const [busy, run] = useSaver(notify, reload);
  const set = (k, v) => setS({ ...s, [k]: v });
  const err = (m) => notify(m, 'err');

  const save = () => run(async () => {
    const codes = s.currencies.map((c) => c.code.trim().toUpperCase());
    if (!codes.length || codes.some((c) => !c)) { setTab('mata'); throw new Error('Mata uang: kode tidak boleh kosong, minimal 1 mata uang'); }
    if (new Set(codes).size !== codes.length) { setTab('mata'); throw new Error('Kode mata uang tidak boleh sama'); }
    if (!s.types.length) { setTab('jenis'); throw new Error('Minimal 1 jenis mobil'); }
    if (s.gtmId && !/^GTM-[A-Z0-9]{4,10}$/i.test(s.gtmId.trim())) { setTab('google'); throw new Error('ID Tag Manager harus berformat GTM-XXXXXXX'); }
    if (s.ga4Id && !/^G-[A-Z0-9]{6,14}$/i.test(s.ga4Id.trim())) { setTab('google'); throw new Error('Measurement ID GA4 harus berformat G-XXXXXXXXXX'); }
    if ((s.links || []).some((l) => !!String(l.title || '').trim() !== !!String(l.url || '').trim())) { setTab('tautan'); throw new Error('Tautan Bio: nama dan alamat harus diisi keduanya'); }
    const logo = logoF[0] ? await toCloud(logoF[0]) : s.logo || '';
    const ogImage = ogF[0] ? await toCloud(ogF[0]) : s.ogImage || '';
    const payload = JSON.parse(pick({ ...s, logo, ogImage }));
    await setDoc(doc(db, 'settings', 'site'), payload);
    setLogoF([]); setOgF([]); setS({ ...s, ...payload });
  }, 'Pengaturan tersimpan');

  const dirty = pick(s) !== pick(d.s) || logoF.length > 0 || ogF.length > 0;
  const reset = () => { setS({ ...d.s, types: [...d.s.types], currencies: d.s.currencies.map((c) => ({ ...c })) }); setLogoF([]); setOgF([]); };
  const curMove = (i, dir) => { const a = [...s.currencies]; const j = i + dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set('currencies', a); };
  const curSet = (i, patch) => set('currencies', s.currencies.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const addType = () => { const t = newType.trim(); if (t && !s.types.includes(t)) set('types', [...s.types, t]); setNewType(''); };

  return (
    <>
      <Head title="Pengaturan Web" desc="Kontak, media sosial, brand, SEO Google, mata uang, dan jenis mobil." />
      <div className="ad-seg wrap">{TABS.map(([k, n]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{n}</button>)}</div>
      <section className="ad-card ad-form">
        {tab === 'kontak' && <>
          <Field label="Nama bisnis" hint="Dipakai di judul beranda dan data bisnis Google."><input value={s.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <div className="ad-r3">
            <Field label="No HP 1"><input value={s.phone1} onChange={(e) => set('phone1', e.target.value)} /></Field>
            <Field label="No HP 2"><input value={s.phone2} onChange={(e) => set('phone2', e.target.value)} /></Field>
            <Field label="Email (halaman /link)"><input type="email" value={s.email || ''} onChange={(e) => set('email', e.target.value)} /></Field>
            <Field label="No WhatsApp" hint="Untuk semua tombol WhatsApp. Format 08… otomatis diubah ke 62…"><input value={s.wa} onChange={(e) => set('wa', e.target.value)} /></Field>
          </div>
          <Field label="Alamat"><textarea rows="2" value={s.address} onChange={(e) => set('address', e.target.value)} /></Field>
          <div className="ad-sec"><h4>Identitas usaha & jam operasional</h4>
            <p>Tampil di footer website dan di data bisnis Google. Badan usaha resmi dan jam buka membuat bisnis tampak lebih kredibel.</p>
            <Field label="Nama badan usaha resmi" hint="Contoh: CV Dearma Jaya Transport atau PT Nama Perusahaan Anda."><input value={s.legalName || ''} onChange={(e) => set('legalName', e.target.value)} placeholder="CV / PT pengelola" /></Field>
            <Field label="Keterangan legalitas (opsional)" hint="Contoh: NIB 1234567890123 · Terdaftar Kemenkumham. Tulis hanya nomor yang benar-benar Anda miliki."><input value={s.legalNote || ''} onChange={(e) => set('legalNote', e.target.value)} /></Field>
            <Field label="Jam operasional"><select value={s.open24 === false ? 'jam' : '24'} onChange={(e) => set('open24', e.target.value === '24')}><option value="24">Buka 24 Jam setiap hari</option><option value="jam">Atur jam buka dan tutup</option></select></Field>
            {s.open24 === false && <div className="ad-r2"><Field label="Buka pukul"><input type="time" value={s.hoursFrom || '08:00'} onChange={(e) => set('hoursFrom', e.target.value)} /></Field><Field label="Tutup pukul"><input type="time" value={s.hoursTo || '20:00'} onChange={(e) => set('hoursTo', e.target.value)} /></Field></div>}
          </div>
          <Field label="Kata kunci peta (opsional)" hint="Isi jika peta di halaman Kontak kurang pas, misalnya nama tempat + alamat."><input value={s.mapQuery || ''} onChange={(e) => set('mapQuery', e.target.value)} /></Field>
        </>}
        {tab === 'sosial' && <div className="ad-r2">
          <Field label="Instagram" hint="Username atau link lengkap."><div className="ad-pre"><span><Icon n="ig" size={16} /></span><input placeholder="sewamobilmedan" value={s.instagram || ''} onChange={(e) => set('instagram', e.target.value)} /></div></Field>
          <Field label="TikTok" hint="Username atau link lengkap."><div className="ad-pre"><span><Icon n="tt" size={16} /></span><input placeholder="sewamobilmedan" value={s.tiktok || ''} onChange={(e) => set('tiktok', e.target.value)} /></div></Field>
        </div>}
        {tab === 'ulasan' && (() => {
          const r = { ...DEFAULT_REVIEW_SUMMARY, ...(s.reviewSummary || {}) };
          const setR = (p) => set('reviewSummary', { ...r, ...p });
          const toLines = (a) => toPairs(a).map(([n, v]) => `${n} | ${String(v).replace('.', ',')}`).join('\n');
          return <>
            <div className="ad-sec"><h4>Ringkasan skor dari marketplace</h4>
              <p>Tampil di halaman Testimoni dan beranda dengan tulisan sumbernya. <b>Salin angka persis</b> dari halaman penyedia Anda (misalnya Traveloka) dan perbarui berkala. Jangan diisi dengan angka yang bukan dari sumber itu.</p>
              <div className="ad-r2">
                <Field label="Sumber"><input value={r.source || ''} onChange={(e) => setR({ source: e.target.value })} placeholder="Traveloka" /></Field>
                <Field label="Nama usaha di sumber"><input value={r.vendor || ''} onChange={(e) => setR({ vendor: e.target.value })} placeholder="HITA Rent Car Medan" /></Field>
              </div>
              <div className="ad-r2">
                <Field label="Skor (0-10)"><input inputMode="decimal" value={String(r.score ?? '').replace('.', ',')} onChange={(e) => setR({ score: e.target.value })} placeholder="9,7" /></Field>
                <Field label="Predikat"><input value={r.label || ''} onChange={(e) => setR({ label: e.target.value })} placeholder="Istimewa" /></Field>
              </div>
              <div className="ad-r2">
                <Field label="Jumlah review"><input inputMode="numeric" value={r.count ?? ''} onChange={(e) => setR({ count: e.target.value })} placeholder="165" /></Field>
                <Field label="Data per tanggal"><input type="date" value={r.asOf || ''} onChange={(e) => setR({ asOf: e.target.value })} /></Field>
              </div>
              <Field label="Link halaman ulasan (opsional)" hint="Jika diisi, muncul tombol 'Lihat di Traveloka'."><input value={r.url || ''} onChange={(e) => setR({ url: e.target.value })} placeholder="https://www.traveloka.com/..." /></Field>
              <Field label="Rincian skor" hint="Satu baris satu aspek, format: Nama | skor"><textarea rows="4" value={r.subText ?? toLines(r.sub)} onChange={(e) => setR({ subText: e.target.value })} /></Field>
              <Field label="Yang banyak dibahas" hint="Satu baris satu topik, format: Nama | jumlah"><textarea rows="8" value={r.topicsText ?? toLines(r.topics)} onChange={(e) => setR({ topicsText: e.target.value })} /></Field>
            </div>
          </>;
        })()}
        {tab === 'google' && <>
          <div className="ad-sec"><h4>Google Tag Manager (GTM)</h4>
            <p>Memuat GTM di semua halaman website. Jika diisi, <b>GA4 diatur di dalam GTM</b> (bukan di kolom GA4 di bawah) supaya data tidak terhitung dua kali. Klik WhatsApp, telepon, email, dan share dikirim ke GTM sebagai event.</p>
            <Field label="ID container GTM" hint="Contoh: GTM-MKMQPQNH. Kosongkan jika tidak memakai GTM."><input placeholder="GTM-XXXXXXX" value={s.gtmId || ''} onChange={(e) => set('gtmId', e.target.value.toUpperCase())} /></Field></div>
          <div className="ad-sec"><h4>Google Analytics 4 (GA4) langsung</h4>
            <p>Dipakai hanya jika ID GTM di atas kosong. Memantau pengunjung, asal trafik, dan berapa kali tombol WhatsApp/telepon diklik. Buat properti di analytics.google.com, lalu salin Measurement ID (diawali G-).</p>
            <Field label="Measurement ID GA4" hint="Contoh: G-AB12CD34EF. Kosongkan jika belum dipakai."><input placeholder="G-XXXXXXXXXX" value={s.ga4Id || ''} onChange={(e) => set('ga4Id', e.target.value.toUpperCase())} /></Field>
            <p>Event otomatis terkirim: click_whatsapp, click_telepon, click_email, generate_lead, dan share. Tandai generate_lead sebagai Key event di GA4 agar terhitung sebagai konversi.</p></div>
          <div className="ad-sec"><h4>Google Search Console</h4>
            <p>Agar website muncul dan terpantau di Google. Di search.google.com/search-console, tambahkan properti, pilih metode "Tag HTML", lalu tempel kodenya di sini. Boleh menempel seluruh tag meta atau hanya isi content.</p>
            <Field label="Kode verifikasi Google" hint="Tidak perlu jika Anda memverifikasi lewat DNS (properti Domain)."><input placeholder="contoh: AbCdEf123..." value={s.gscCode || ''} onChange={(e) => set('gscCode', e.target.value)} /></Field>
            <p>Setelah terverifikasi, kirim sitemap: alamat-website-anda.com/sitemap.xml.</p></div>
          <div className="ad-sec"><h4>Bing Webmaster Tools (opsional)</h4>
            <p>Bing juga dipakai sebagai sumber hasil pencarian Copilot dan beberapa AI search.</p>
            <Field label="Kode verifikasi Bing"><input placeholder="msvalidate.01" value={s.bingCode || ''} onChange={(e) => set('bingCode', e.target.value)} /></Field></div>
        </>}
        {tab === 'brand' && <>
          <Field label="Nama situs di Google" hint="Disarankan: Sewa Mobil Di Medan"><input value={s.siteName || ''} onChange={(e) => set('siteName', e.target.value)} /></Field>
          <Field label="Judul beranda di Google" count={`${(s.homeTitle || '').length}/60`}><input maxLength={70} placeholder="Kosongkan untuk judul otomatis" value={s.homeTitle || ''} onChange={(e) => set('homeTitle', e.target.value)} /></Field>
          <Field label="Deskripsi beranda di Google" count={`${(s.homeDesc || '').length}/155`}><textarea rows="2" maxLength={170} placeholder="Kosongkan untuk deskripsi otomatis" value={s.homeDesc || ''} onChange={(e) => set('homeDesc', e.target.value)} /></Field>
          <div className="ad-sec"><h4>Logo</h4><p>Persegi, latar transparan lebih baik. Dipakai di menu, ikon tab, dan logo di Google.</p>
            <PhotoPicker imgs={s.logo ? [s.logo] : []} setImgs={(v) => set('logo', v[0] || '')} files={logoF} setFiles={setLogoF} max={1} onError={err} hint="Klik Simpan pengaturan setelah memilih." /></div>
          <div className="ad-sec"><h4>Gambar preview link</h4><p>Banner atau logo lanskap untuk preview saat link dibagikan di WhatsApp, Facebook, dan Google.</p>
            <PhotoPicker imgs={s.ogImage ? [s.ogImage] : []} setImgs={(v) => set('ogImage', v[0] || '')} files={ogF} setFiles={setOgF} max={1} onError={err} hint="Klik Simpan pengaturan setelah memilih." /></div>
          {(s.logo || s.ogImage) && <div className="ad-sec"><h4>Aset siap pakai untuk Google Ads</h4><p>Buka lalu simpan gambarnya, kemudian unggah di Google Ads (Aset &gt; Logo).</p>
            <ul className="ad-ads">
              {s.logo && <li><a href={cldUrl(s.logo, 'c_pad,w_1200,h_1200,b_white,f_png')} target="_blank" rel="noopener">Logo persegi 1:1 (1200 × 1200)</a></li>}
              {s.logo && <li><a href={cldUrl(s.logo, 'c_pad,w_1200,h_300,b_white,f_png')} target="_blank" rel="noopener">Logo lanskap 4:1 (1200 × 300)</a></li>}
              {s.ogImage && <li><a href={cldUrl(s.ogImage, 'c_fill,w_1200,h_628,f_jpg,q_auto')} target="_blank" rel="noopener">Gambar lanskap 1.91:1 (1200 × 628)</a></li>}
              {s.ogImage && <li><a href={cldUrl(s.ogImage, 'c_fill,w_1200,h_1200,f_jpg,q_auto')} target="_blank" rel="noopener">Gambar persegi 1:1 (1200 × 1200)</a></li>}
            </ul></div>}
        </>}
        {tab === 'mata' && <>
          <p className="ad-note">Mata uang yang dipakai pada harga paket tour. Mata uang pertama menjadi default dan dipakai untuk harga &quot;Mulai&quot; di daftar paket. Pengunjung bisa berganti mata uang di halaman paket.</p>
          {s.currencies.map((c, i) => (
            <div className="ad-cur" key={i}>
              <Field label="Kode"><input maxLength={3} value={c.code} onChange={(e) => curSet(i, { code: e.target.value.toUpperCase() })} placeholder="USD" /></Field>
              <Field label="Simbol"><input maxLength={5} value={c.symbol} onChange={(e) => curSet(i, { symbol: e.target.value })} placeholder="$" /></Field>
              <Field label="Nama"><input value={c.name} onChange={(e) => curSet(i, { name: e.target.value })} placeholder="US Dollar" /></Field>
              <div className="ad-cur-a">{i === 0 && <span className="ad-pill">Default</span>}<button type="button" className="ad-ic sm" onClick={() => curMove(i, -1)} aria-label="Naik"><Icon n="up" size={16} /></button><button type="button" className="ad-ic sm" onClick={() => curMove(i, 1)} aria-label="Turun"><Icon n="chev" size={16} /></button><button type="button" className="ad-ic sm" onClick={() => set('currencies', s.currencies.filter((_, j) => j !== i))} aria-label="Hapus"><Icon n="trash" size={16} /></button></div>
            </div>))}
          <button type="button" className="ad-btn ghost" onClick={() => set('currencies', [...s.currencies, { code: '', symbol: '', name: '' }])}><Icon n="plus" size={16} />Tambah mata uang</button>
        </>}
        {tab === 'domain' && <DomainMove notify={notify} />}
        {tab === 'tautan' && (() => {
          const list = s.links || [];
          const upd = (i, patch) => set('links', list.map((x, j) => (j === i ? { ...x, ...patch } : x)));
          const move = (i, dir) => { const a = [...list]; const j = i + dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set('links', a); };
          return <>
            <p className="ad-note">Tautan tambahan di halaman link.dearmarentcar.com, misalnya TikTok, Google Review, atau promo. Klik Simpan setelah mengubah.</p>
            {list.map((l, i) => (
              <div className="ad-rep" key={i}>
                <div className="ad-rep-h"><b>Tautan {i + 1}</b><div><button type="button" className="ad-ic sm" onClick={() => move(i, -1)} aria-label="Naik"><Icon n="up" size={16} /></button><button type="button" className="ad-ic sm" onClick={() => move(i, 1)} aria-label="Turun"><Icon n="chev" size={16} /></button><button type="button" className="ad-ic sm" onClick={() => set('links', list.filter((_, j) => j !== i))} aria-label="Hapus tautan"><Icon n="trash" size={16} /></button></div></div>
                <div className="ad-r2">
                  <Field label="Nama"><input value={l.title} onChange={(e) => upd(i, { title: e.target.value })} placeholder="Contoh: Ulasan Google" /></Field>
                  <Field label="Alamat tautan"><input value={l.url} onChange={(e) => upd(i, { url: e.target.value })} placeholder="https://…" /></Field>
                </div>
              </div>))}
            <button type="button" className="ad-btn ghost" onClick={() => set('links', [...list, { title: '', url: '' }])}><Icon n="plus" size={16} />Tambah tautan</button>
          </>;
        })()}
        {tab === 'jenis' && <>
          <p className="ad-note">Jenis mobil dipakai untuk mengelompokkan armada dan sebagai pilihan saat menambah mobil.</p>
          <div className="ad-chips">{s.types.map((t) => <span key={t}>{t}<button type="button" onClick={() => set('types', s.types.filter((x) => x !== t))} aria-label={`Hapus ${t}`}><Icon n="close" size={14} /></button></span>)}</div>
          <div className="ad-lk"><input placeholder="Tambah jenis, misalnya Elf" value={newType} onChange={(e) => setNewType(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addType()} /><button type="button" className="ad-btn sm" onClick={addType}>Tambah</button></div>
        </>}
      </section>
      {dirty && <div className="ad-dirty" role="status"><span><i />Ada perubahan yang belum disimpan</span><div><button className="ad-btn ghost-w sm" onClick={reset} disabled={busy}>Batalkan</button><button className="ad-btn sm" onClick={save} disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan perubahan'}</button></div></div>}
    </>
  );
}
