'use client';
import { useEffect, useState } from 'react';
import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toCloud } from '@/lib/cloud';
import { slugify, uniqueSlug, carImgs, tourFrom, SITE } from '@/lib/utils';
import { tourSeoAuto, tourSeoReport, parseTags } from '@/lib/seo';
import { Icon } from '@/components/icons';
import RichEditor from '@/components/RichEditor';
import { cleanHtml, editorHtml, toText, wordCount } from '@/lib/richtext';
import TourCost, { blankCost } from './tourCost';
import { calcTour, upgradeCost } from '@/lib/tourPrice';
import { Field, Head, Empty, Badge, Drawer, PhotoPicker, useSaver, ask } from './kit';

const TABS = [['info', 'Info & Foto'], ['desc', 'Deskripsi'], ['akt', 'Aktivitas'], ['itin', 'Itinerary'], ['harga', 'Harga'], ['modal', 'Modal & Margin'], ['inc', 'Termasuk'], ['faq', 'FAQ'], ['seo', 'SEO']];

// Contoh isian cepat untuk tab Termasuk (hanya mengisi kolom yang masih kosong)
const SAMPLE_IN = '<ul><li>Mobil sesuai pilihan + BBM</li><li>Supir berpengalaman</li><li>Parkir dan tol</li><li>Air mineral selama perjalanan</li></ul>';
const SAMPLE_EX = '<ul><li>Tiket masuk objek wisata</li><li>Makan dan minum</li><li>Penginapan (jika paket lebih dari 1 hari)</li><li>Pengeluaran pribadi dan tips</li></ul>';

// Isian teks disimpan sebagai HTML bersih; kolom yang hanya berisi baris kosong disimpan kosong
const H = (v) => { const h = cleanHtml(v || ''); return toText(h) || /<img/.test(h) ? h : ''; };
const blank = () => ({ name: '', duration: '', highlight: '', desc: '', about: '', included: '', excluded: '', itinerary: [{ title: '', desc: '' }], priceRows: [{ car: '', p: {} }], priceNote: '', faq: [], imgs: [], seoTitle: '', seoDesc: '', seoKeyword: '', tagsText: '', slug: '' });

export default function ToursPanel({ d, reload, notify, intent, clearIntent }) {
  const [f, setF] = useState(null);
  const [tab, setTab] = useState('info');
  const [files, setFiles] = useState([]);
  const [busy, run] = useSaver(notify, reload);
  const cur = d.s.currencies;
  const tours = d.units.filter((u) => u.service === 'tour-sumatera');
  const open = (u) => {
    setTab('info'); setFiles([]);
    setF(u ? { ...blank(), ...u, desc: editorHtml(u.desc), about: editorHtml(u.about), included: editorHtml(u.included), excluded: editorHtml(u.excluded), priceNote: editorHtml(u.priceNote), imgs: carImgs(u, 12), itinerary: (u.itinerary?.length ? u.itinerary : [{ title: '', desc: '' }]).map((x) => ({ ...x, desc: editorHtml(x.desc) })), priceRows: u.priceRows?.length ? u.priceRows : (u.price ? [{ car: 'Harga paket', p: { IDR: u.price } }] : [{ car: '', p: {} }]), faq: (u.faq || []).map((x) => ({ ...x, a: editorHtml(x.a) })), tagsText: (u.tags || []).join(', '), cost: undefined } : { ...blank(), cost: blankCost() });
    // Modal dimuat terpisah; selama belum termuat, data lama tidak akan ditimpa
    if (u) getDoc(doc(db, 'tourCosts', u.id))
      .then((x) => setF((p) => (p && p.id === u.id ? { ...p, cost: upgradeCost({ ...blankCost(), ...(x.exists() ? x.data() : { open: [] }) }) } : p)))
      .catch(() => notify('Data modal tidak bisa dibaca. Publish aturan tourCosts di Firebase.', 'err'));
  };
  useEffect(() => {
    if (!intent) return;
    if (intent.action === 'new') open(null);
    if (intent.action === 'edit') { const u = tours.find((x) => x.id === intent.id); if (u) open(u); }
    clearIntent();
  }, [intent]); // eslint-disable-line
  const set = (k, v) => setF({ ...f, [k]: v });
  const upd = (key, i, patch) => set(key, f[key].map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const rm = (key, i) => set(key, f[key].filter((_, j) => j !== i));
  const move = (key, i, dir) => { const a = [...f[key]]; const j = i + dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set(key, a); };

  const save = async () => {
    const ok = await run(async () => {
      if (!f.name?.trim()) { setTab('info'); throw new Error('Nama paket tour wajib diisi'); }
      const imgs = [...f.imgs];
      for (const fl of files) imgs.push(await toCloud(fl));
      const priceRows = f.priceRows.filter((r) => r.car?.trim()).map((r) => {
        const p = {}; cur.forEach((c) => { const v = Number(r.p?.[c.code]); if (v > 0) p[c.code] = v; });
        return { car: r.car.trim(), p };
      });
      const id = f.id || uniqueSlug(slugify(f.slug || f.name) || 'tour', d.units.map((x) => x.id));
      let openTrip = f.openTrip || [];
      if (f.cost) {
        const items = f.cost.items.filter((x) => x.name?.trim() || Number(x.price) > 0).map((x) => ({ name: (x.name || '').trim(), qty: Number(x.qty) || 0, price: Number(x.price) || 0, per: x.per }));
        const open = f.cost.open.filter((o) => Number(o.pax) > 0).map((o) => ({ pax: Math.floor(Number(o.pax)), add: Number(o.add) || 0, unit: o.unit }));
        const cost = { items, pax: Number(f.cost.pax) || 2, reserve: Number(f.cost.reserve) || 0, margin: Number(f.cost.margin) || 0, open };
        const r = calcTour(cost);
        openTrip = r.open.filter((o) => o.modal > 0).map((o) => ({ pax: o.pax, price: o.perPax }));
        if (items.length || f.id) await setDoc(doc(db, 'tourCosts', id), cost);
      }
      await setDoc(doc(db, 'units', id), {
        openTrip,
        service: 'tour-sumatera', name: f.name.trim(), duration: f.duration || '', highlight: f.highlight || '', desc: H(f.desc), about: H(f.about),
        included: H(f.included), excluded: H(f.excluded),
        itinerary: f.itinerary.map((x) => ({ title: (x.title || '').trim(), desc: H(x.desc) })).filter((x) => x.title || x.desc), priceRows, priceNote: H(f.priceNote),
        faq: f.faq.map((x) => ({ q: (x.q || '').trim(), a: H(x.a) })).filter((x) => x.q && x.a), imgs,
        seoTitle: (f.seoTitle || '').trim(), seoDesc: (f.seoDesc || '').trim(), seoKeyword: (f.seoKeyword || '').trim().toLowerCase(), tags: parseTags(f.tagsText), img: imgs[0] || '', created: f.created || new Date().toISOString(),
      });
    }, 'Paket tour tersimpan');
    if (ok) setF(null);
  };
  const del = async (u) => { if (await ask({ title: 'Hapus paket tour ini?', text: `"${u.name}" akan hilang dari website, termasuk halaman detailnya.`, ok: 'Hapus', danger: true })) run(async () => { await deleteDoc(doc(db, 'units', u.id)); await deleteDoc(doc(db, 'tourCosts', u.id)).catch(() => {}); }, 'Paket tour dihapus'); };
  const names = [...new Set([...d.cars.map((c) => c.name), ...d.s.types])];

  return (
    <>
      <Head title="Paket Tour" desc="Setiap paket punya halaman detail sendiri: deskripsi, aktivitas, itinerary, harga, apa yang termasuk, dan FAQ.">
        <button className="ad-btn" onClick={() => open(null)}><Icon n="plus" size={17} />Tambah paket tour</button>
      </Head>
      {tours.length ? (
        <div className="ad-grid">{tours.map((u) => (
          <article className="ad-item" key={u.id}>
            <div className="ad-im">{carImgs(u)[0] ? <img src={carImgs(u)[0]} alt="" /> : <Icon n="compass" size={34} />}{u.duration && <span className="ad-tag">{u.duration}</span>}</div>
            <div className="ad-ib"><h3>{u.name}</h3><p>{u.highlight || 'Tanpa highlight'}</p><p className="ad-price">{tourFrom(u, cur) ? `Mulai ${tourFrom(u, cur)}` : 'Harga belum diisi'}</p><div className="ad-sts"><Badge ok={carImgs(u).length > 0}>Foto</Badge><Badge ok={!!(u.seoTitle && u.seoDesc)}>SEO</Badge><Badge ok={!!u.itinerary?.length}>Itinerary</Badge><Badge ok={!!(u.priceRows?.length || u.price)}>Harga</Badge><Badge ok={!!(toText(u.included) && toText(u.excluded))}>Termasuk</Badge></div></div>
            <div className="ad-ia"><a className="ad-btn sm ghost" href={`/paket-tour/${u.id}`} target="_blank" rel="noopener"><Icon n="ext" size={15} /></a><button className="ad-btn sm ghost" onClick={() => open(u)}><Icon n="edit" size={15} />Edit</button><button className="ad-btn sm danger" onClick={() => del(u)} aria-label={`Hapus ${u.name}`}><Icon n="trash" size={15} /></button></div>
          </article>))}</div>
      ) : <Empty icon="compass" title="Belum ada paket tour" text="Buat paket pertama, misalnya Danau Toba atau Bukit Lawang."><button className="ad-btn" onClick={() => open(null)}>Tambah paket tour</button></Empty>}

      <Drawer open={!!f} wide title={f?.id ? 'Edit paket tour' : 'Tambah paket tour'} sub="Isi tiap tab sesuai bagian di halaman paket." onClose={() => setF(null)}
        footer={<><button className="ad-btn ghost" onClick={() => setF(null)}>Batal</button><button className="ad-btn" onClick={save} disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan paket'}</button></>}>
        {f && <>
          <div className="ad-tabs" role="tablist">{TABS.map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{n}</button>)}</div>
          <div className="ad-form">
            {tab === 'info' && <>
              <Field label="Nama paket tour"><input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Contoh: Bukit Lawang Orangutan 2D1N" /></Field>
              <div className="ad-r2">
                <Field label="Durasi"><input value={f.duration} onChange={(e) => set('duration', e.target.value)} placeholder="2 Hari 1 Malam" /></Field>
                <Field label="Highlight"><input value={f.highlight} onChange={(e) => set('highlight', e.target.value)} placeholder="Trekking Hutan Gunung Leuser" /></Field>
              </div>
              <div className="ad-sec"><h4>Foto galeri</h4><p>Foto pertama menjadi foto besar, foto kedua tampil di samping, sisanya di tombol Galeri foto.</p>
                <PhotoPicker imgs={f.imgs} setImgs={(v) => set('imgs', v)} files={files} setFiles={setFiles} max={12} onError={(m) => notify(m, 'err')} /></div>
            </>}
            {tab === 'desc' && <Field label="Deskripsi" count={`${wordCount(f.desc, 'html')} kata`} hint="Ringkasan paket, idealnya 100-200 kata. Tempel langsung dari Word, Google Docs, atau website lain: judul, tebal, daftar, tabel, dan gambar ikut terbawa.">
              <RichEditor value={f.desc} onChange={(h) => set('desc', h)} onError={(m) => notify(m, 'err')} imgAlt={`Paket tour ${f.name || ''}`.trim()} placeholder="Tulis atau tempel deskripsi paket di sini…" />
            </Field>}
            {tab === 'akt' && <Field label="Tentang aktivitas" count={`${wordCount(f.about, 'html')} kata`} hint="Jelaskan kegiatan dan tempat yang dikunjungi. Gunakan tombol daftar poin untuk menyusun kegiatan.">
              <RichEditor value={f.about} onChange={(h) => set('about', h)} onError={(m) => notify(m, 'err')} imgAlt={`Aktivitas paket tour ${f.name || ''}`.trim()} placeholder="Contoh: trekking melihat orangutan liar, tubing di Sungai Bahorok…" />
            </Field>}
            {tab === 'itin' && <>
              {f.itinerary.map((x, i) => (
                <div className="ad-rep" key={i}>
                  <div className="ad-rep-h"><b>Hari {i + 1}</b><div><button type="button" className="ad-ic sm" onClick={() => move('itinerary', i, -1)} aria-label="Naik"><Icon n="up" size={16} /></button><button type="button" className="ad-ic sm" onClick={() => move('itinerary', i, 1)} aria-label="Turun"><Icon n="chev" size={16} /></button><button type="button" className="ad-ic sm" onClick={() => rm('itinerary', i)} aria-label="Hapus"><Icon n="trash" size={16} /></button></div></div>
                  <Field label="Judul hari"><input value={x.title} onChange={(e) => upd('itinerary', i, { title: e.target.value })} placeholder="Medan - Bukit Lawang" /></Field>
                  <Field label="Kegiatan" hint="Tulis per jam, satu kegiatan satu poin, contoh: 08.00 – Penjemputan di hotel. Baris di bawahnya menjadi keterangan. Di website otomatis tampil sebagai jadwal rapi."><RichEditor compact value={x.desc} onChange={(h) => upd('itinerary', i, { desc: h })} onError={(m) => notify(m, 'err')} imgAlt={x.title || `Hari ${i + 1} ${f.name || ''}`.trim()} placeholder="Jadwal dan kegiatan hari ini…" /></Field>
                </div>))}
              <button type="button" className="ad-btn ghost" onClick={() => set('itinerary', [...f.itinerary, { title: '', desc: '' }])}><Icon n="plus" size={16} />Tambah hari</button>
            </>}
            {tab === 'harga' && <>
              <p className="ad-note">Isi harga tiap jenis mobil untuk setiap mata uang. Kolom kosong tampil sebagai &quot;Hubungi kami&quot;, dan mata uang tanpa harga sama sekali disembunyikan. Daftar mata uang diatur di Pengaturan Web, tab Mata Uang.</p>
              <datalist id="cars-dl">{names.map((n) => <option key={n} value={n} />)}</datalist>
              {f.priceRows.map((r, i) => (
                <div className="ad-rep" key={i}>
                  <div className="ad-rep-h"><b>Jenis mobil {i + 1}</b><button type="button" className="ad-ic sm" onClick={() => rm('priceRows', i)} aria-label="Hapus baris"><Icon n="trash" size={16} /></button></div>
                  <Field label="Jenis mobil"><input list="cars-dl" value={r.car} onChange={(e) => upd('priceRows', i, { car: e.target.value })} placeholder="Contoh: Innova Reborn (1-4 orang)" /></Field>
                  <div className="ad-r3">{cur.map((c) => (
                    <Field key={c.code} label={`Harga ${c.code}`}><div className="ad-pre"><span>{c.symbol}</span><input type="number" value={r.p?.[c.code] ?? ''} onChange={(e) => upd('priceRows', i, { p: { ...r.p, [c.code]: e.target.value } })} /></div></Field>))}</div>
                </div>))}
              <button type="button" className="ad-btn ghost" onClick={() => set('priceRows', [...f.priceRows, { car: '', p: {} }])}><Icon n="plus" size={16} />Tambah jenis mobil</button>
              <Field label="Catatan harga (opsional)" hint="Catatan tambahan di bawah tabel harga, misalnya syarat pemesanan atau harga musim ramai. Daftar yang sudah dan belum termasuk diisi di tab Termasuk.">
                <RichEditor compact value={f.priceNote} onChange={(h) => set('priceNote', h)} onError={(m) => notify(m, 'err')} imgAlt={`Harga paket tour ${f.name || ''}`.trim()} />
              </Field>
            </>}
            {tab === 'modal' && (f.cost ? <TourCost cost={f.cost} onChange={(c) => set('cost', c)} included={f.included} rows={f.priceRows}
              onUse={(i, v) => { const a = f.priceRows.length ? f.priceRows : [{ car: '', p: {} }]; set('priceRows', a.map((x, j) => (j === i ? { car: x.car || 'Private trip', p: { ...x.p, IDR: v } } : x))); notify('Harga private diisi di tab Harga. Klik Simpan paket.'); }} />
              : <p className="ad-note">Memuat data modal…</p>)}
            {tab === 'seo' && (() => {
              const auto = tourSeoAuto(f);
              const slug = f.id || slugify(f.slug || f.name);
              const r = tourSeoReport(f, slug);
              const T = (f.seoTitle || '').trim() || auto.title, D = (f.seoDesc || '').trim() || auto.desc;
              return <>
                <p className="ad-note">Tag SEO menentukan bagaimana paket ini tampil di Google, Facebook, dan WhatsApp. Kolom yang dikosongkan diisi otomatis dari nama, durasi, dan highlight paket.</p>
                <div><button type="button" className="ad-btn ghost" onClick={() => setF({ ...f, seoTitle: auto.title, seoDesc: auto.desc, seoKeyword: auto.keyword, tagsText: auto.tags.join(', ') })}><Icon n="spark" size={16} />Isi otomatis dari data paket</button></div>
                <div className="serp" aria-label="Pratinjau tampilan di Google">
                  <span className="serp-u">{SITE.replace(/^https?:\/\//, '')} › paket-tour › {slug || '…'}</span>
                  <span className="serp-t">{T || 'Judul paket'}</span>
                  <span className="serp-d">{D || 'Deskripsi paket akan tampil di sini.'}</span>
                </div>
                <Field label="Judul untuk Google" count={`${(f.seoTitle || '').length}/60`} hint="Tanpa nama situs (otomatis ditambahkan di belakang). Contoh: Paket Tour Danau Toba 3 Hari 2 Malam dari Medan"><input maxLength={70} value={f.seoTitle || ''} onChange={(e) => set('seoTitle', e.target.value)} placeholder={auto.title} /></Field>
                <Field label="Deskripsi untuk Google" count={`${(f.seoDesc || '').length}/155`} hint="Sebut tujuan, durasi, keunggulan, dan ajakan memesan."><textarea rows="3" maxLength={170} value={f.seoDesc || ''} onChange={(e) => set('seoDesc', e.target.value)} placeholder={auto.desc} /></Field>
                <Field label="Kata kunci utama" hint="Satu frasa yang paling ingin Anda kuasai, huruf kecil. Contoh: paket tour danau toba"><input value={f.seoKeyword || ''} onChange={(e) => set('seoKeyword', e.target.value)} placeholder={auto.keyword} /></Field>
                <Field label="Tag SEO" hint="Pisahkan dengan koma, 3-8 tag. Contoh: tour danau toba, wisata samosir, sewa mobil toba"><textarea rows="2" value={f.tagsText || ''} onChange={(e) => set('tagsText', e.target.value)} placeholder={auto.tags.join(', ')} /></Field>
                {!f.id && <Field label="Alamat halaman (slug)" hint={`Hasil: ${SITE.replace(/^https?:\/\//, '')}/paket-tour/${slug || '…'}`}><input value={f.slug || ''} onChange={(e) => set('slug', e.target.value)} placeholder="otomatis dari nama paket" /></Field>}
                {f.id && <p className="ad-hint">Alamat halaman: <b>/paket-tour/{f.id}</b> (tidak diubah agar link yang sudah dibagikan tetap jalan)</p>}
                <div className="ad-sec"><h4>Skor SEO: {r.score}/100</h4>
                  <ul className="ad-seo">{r.items.map((i) => <li key={i.label} className={i.good ? 'ok' : 'no'}><Icon n={i.good ? 'check' : 'info'} size={16} /><span><b>{i.label}</b>{!i.good && <em>{i.tip}</em>}</span></li>)}</ul></div>
              </>;
            })()}
            {tab === 'inc' && <>
              <p className="ad-note">Tulis apa saja yang <b>sudah termasuk</b> dan <b>belum termasuk</b> dalam harga paket. Satu baris = satu poin. Tempel daftar dari WhatsApp, Word, atau website lain, tanda poinnya dirapikan otomatis. Di halaman paket keduanya tampil berdampingan dengan tanda centang dan silang.</p>
              {!toText(f.included) && !toText(f.excluded) && <div><button type="button" className="ad-btn ghost sm" onClick={() => setF({ ...f, included: SAMPLE_IN, excluded: SAMPLE_EX })}><Icon n="spark" size={16} />Isi contoh, lalu ubah sesuai paket</button></div>}
              <Field label="Sudah termasuk" count={`${(f.included.match(/<li\b/g) || []).length} poin`}>
                <RichEditor compact listMode value={f.included} onChange={(h) => set('included', h)} onError={(m) => notify(m, 'err')} imgAlt={`Termasuk dalam paket ${f.name || ''}`.trim()} placeholder="Contoh: Mobil + BBM, Supir, Parkir dan tol…" />
              </Field>
              <Field label="Belum termasuk" count={`${(f.excluded.match(/<li\b/g) || []).length} poin`}>
                <RichEditor compact listMode value={f.excluded} onChange={(h) => set('excluded', h)} onError={(m) => notify(m, 'err')} imgAlt={`Belum termasuk dalam paket ${f.name || ''}`.trim()} placeholder="Contoh: Tiket masuk, Makan, Penginapan…" />
              </Field>
            </>}
            {tab === 'faq' && <>
              {f.faq.map((x, i) => (
                <div className="ad-rep" key={i}>
                  <div className="ad-rep-h"><b>Pertanyaan {i + 1}</b><button type="button" className="ad-ic sm" onClick={() => rm('faq', i)} aria-label="Hapus"><Icon n="trash" size={16} /></button></div>
                  <Field label="Pertanyaan"><input value={x.q} onChange={(e) => upd('faq', i, { q: e.target.value })} /></Field>
                  <Field label="Jawaban"><RichEditor compact value={x.a} onChange={(h) => upd('faq', i, { a: h })} onError={(m) => notify(m, 'err')} imgAlt={x.q || ''} /></Field>
                </div>))}
              <button type="button" className="ad-btn ghost" onClick={() => set('faq', [...f.faq, { q: '', a: '' }])}><Icon n="plus" size={16} />Tambah pertanyaan</button>
            </>}
          </div>
        </>}
      </Drawer>
    </>
  );
}
