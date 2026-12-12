'use client';
import { useEffect, useState } from 'react';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toCloud } from '@/lib/cloud';
import { PRICE, slugify, uniqueSlug, SITE, minPrice, rp, carImgs, tgl } from '@/lib/utils';
import { seoReport } from '@/lib/seo';
import { Icon } from '@/components/icons';
import RichEditor from '@/components/RichEditor';
import { cleanHtml, editorHtml, toText, excerpt, wordCount } from '@/lib/richtext';
import { Field, Head, Empty, Badge, Drawer, PhotoPicker, useSaver, ask } from './kit';

const iso = () => new Date().toISOString();
const SV = { 'car-wedding': 'Car Wedding', 'airport-transfer': 'Airport Transfer' };
const SVN = { ...SV, 'tour-sumatera': 'Paket Tour' };
const readLS = (k, f) => { try { return localStorage.getItem(k) || f; } catch (e) { return f; } };
const ago = (t) => {
  const s = (Date.now() - new Date(t)) / 1000;
  if (!(s >= 0)) return tgl(t);
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} mnt lalu`;
  if (s < 86400) return `${Math.round(s / 3600)} jam lalu`;
  if (s < 2592000) return `${Math.round(s / 86400)} hari lalu`;
  return tgl(t);
};
const Thumb = ({ src }) => <div className="ad-tn">{src ? <img src={src} alt="" /> : <Icon n="img" size={22} />}</div>;

// ---------- Ringkasan (bento) ----------
const TOOLS = [
  ['Cloudinary', 'Kelola foto', 'https://console.cloudinary.com/'],
  ['Firebase', 'Data & login', 'https://console.firebase.google.com/'],
  ['Vercel', 'Deploy & domain', 'https://vercel.com/dashboard'],
  ['Search Console', 'Performa Google', 'https://search.google.com/search-console'],
  ['Google Business', 'Profil di Maps', 'https://business.google.com/'],
];
export function Overview({ d, go, user }) {
  const tours = d.units.filter((u) => u.service === 'tour-sumatera');
  const others = d.units.length - tours.length;
  const s = d.s;
  const noPhoto = d.cars.filter((c) => !carImgs(c).length).length;
  const noPrice = d.cars.filter((c) => !minPrice(c)).length;
  const checks = [
    ['Unggah logo', !!s.logo, 'settings', { tab: 'brand' }],
    ['Unggah gambar preview link', !!s.ogImage, 'settings', { tab: 'brand' }],
    ['Isi judul & deskripsi beranda untuk Google', !!(s.homeTitle && s.homeDesc), 'settings', { tab: 'brand' }],
    ['Tambah testimoni atau foto serah terima pelanggan', (d.proofs || []).length > 0, 'proofs', { action: 'new' }],
    ['Pasang Google Analytics (GTM atau Measurement ID GA4)', !!(s.ga4Id || s.gtmId), 'settings', { tab: 'google' }],
    ['Isi kode Search Console (atau verifikasi lewat DNS)', !!s.gscCode, 'settings', { tab: 'google' }],
    ['Isi Instagram atau TikTok', !!(s.instagram || s.tiktok), 'settings', { tab: 'sosial' }],
    ['Semua mobil punya harga', d.cars.length > 0 && noPrice === 0, 'cars'],
    ['Semua mobil punya foto', d.cars.length > 0 && noPhoto === 0, 'cars'],
    ['Buat minimal 1 paket tour', tours.length > 0, 'tours', { action: 'new' }],
    ['Tulis minimal 1 panduan wisata', d.posts.length > 0, 'posts', { action: 'new' }],
  ];
  const done = checks.filter((c) => c[1]).length;
  const pct = Math.round((done / checks.length) * 100);
  const hr = new Date().getHours();
  const hello = hr < 11 ? 'Selamat pagi' : hr < 15 ? 'Selamat siang' : hr < 19 ? 'Selamat sore' : 'Selamat malam';
  const byType = d.s.types.map((t) => [t, d.cars.filter((c) => c.type === t).length]);
  const max = Math.max(1, ...byType.map((x) => x[1]));
  const stats = [
    ['Mobil', d.cars.length, 'car', 'cars', noPhoto || noPrice ? `${noPhoto} tanpa foto, ${noPrice} tanpa harga` : 'Semua lengkap'],
    ['Paket tour', tours.length, 'compass', 'tours', tours.length ? `${tours.filter((t) => t.itinerary?.length).length} punya itinerary` : 'Belum ada paket'],
    ['Unit layanan', others, 'heart', 'services', 'Car Wedding & Airport'],
    ['Panduan Wisata', d.posts.length, 'doc', 'posts', d.posts[0] ? `Terbaru ${ago(d.posts[0].date)}` : 'Belum ada panduan'],
  ];
  const icFor = (u) => (u.service === 'tour-sumatera' ? 'compass' : u.service === 'car-wedding' ? 'heart' : 'plane');
  const recent = [
    ...d.posts.map((p) => ({ ic: 'doc', t: p.title, sub: 'Panduan Wisata', when: p.date, to: ['posts', { action: 'edit', id: p.id }] })),
    ...d.units.map((u) => ({ ic: icFor(u), t: u.name || (u.desc || 'Unit').slice(0, 44), sub: SVN[u.service], when: u.created, to: [u.service === 'tour-sumatera' ? 'tours' : 'services', { action: 'edit', id: u.id, svc: u.service }] })),
  ].filter((x) => x.when).sort((a, b) => String(b.when).localeCompare(String(a.when))).slice(0, 6);
  return (
    <div className="ad-bento">
      <section className="ad-hero b-hero">
        <div>
          <h2>{hello}, {(user.email || 'admin').split('@')[0]}</h2>
          <p>Kelola armada, harga, paket tour, panduan wisata, dan pengaturan website dari satu tempat. Perubahan tampil di website dalam sekitar 1 menit.</p>
          <div className="ad-qa"><button className="ad-btn" onClick={() => go('cars', { action: 'new' })}><Icon n="plus" size={17} />Tambah mobil</button><button className="ad-btn ghost-w" onClick={() => go('tours', { action: 'new' })}>Paket tour</button><button className="ad-btn ghost-w" onClick={() => go('posts', { action: 'new' })}>Artikel</button></div>
        </div>
        <div className="ad-ring" style={{ '--p': pct }}><b>{pct}%</b><small>lengkap</small></div>
      </section>
      {stats.map(([n, v, i, k, cap]) => (
        <button key={n} className="ad-stat" onClick={() => go(k)}>
          <span><Icon n={i} size={20} /></span><small>{n}</small><b>{v}</b><em>{cap}</em>
        </button>
      ))}
      <section className="ad-card b-type">
        <h3>Armada per jenis</h3><p className="ad-sub">Jumlah mobil di tiap kategori.</p>
        <div className="ad-bars">{byType.map(([t, n]) => <div key={t}><span>{t}</span><div><i style={{ width: `${(n / max) * 100}%` }} /></div><b>{n}</b></div>)}</div>
      </section>
      <section className="ad-card b-recent">
        <h3>Aktivitas terbaru</h3><p className="ad-sub">Paket, unit, dan panduan yang baru ditambahkan.</p>
        {recent.length ? <ul className="ad-act">{recent.map((r, i) => <li key={i}><button onClick={() => go(...r.to)}><span><Icon n={r.ic} size={17} /></span><div><b>{r.t}</b><small>{r.sub}</small></div><time>{ago(r.when)}</time></button></li>)}</ul> : <p className="ad-muted">Belum ada aktivitas.</p>}
      </section>
      <section className="ad-card b-chk">
        <h3>Kelengkapan website</h3><p className="ad-sub">{done} dari {checks.length} langkah selesai. Lengkapi agar website lebih menjual dan mudah ditemukan di Google.</p>
        <ul className="ad-chk">{checks.map(([t, ok, k, it]) => (
          <li key={t} className={ok ? 'ok' : ''}><span>{ok ? <Icon n="check" size={14} /> : null}</span><p>{t}</p>{!ok && <button className="ad-btn sm ghost" onClick={() => go(k, it)}>Atur</button>}</li>
        ))}</ul>
      </section>
      <section className="ad-card b-tools">
        <h3>Pintasan</h3><p className="ad-sub">Buka layanan yang Anda pakai.</p>
        <div className="ad-tools">{TOOLS.map(([n, c, u]) => <a key={n} href={u} target="_blank" rel="noopener"><div><b>{n}</b><small>{c}</small></div><Icon n="ext" size={16} /></a>)}</div>
      </section>
    </div>
  );
}

// ---------- Armada & Harga ----------
export function CarsPanel({ d, reload, notify, intent, clearIntent }) {
  const [q, setQ] = useState('');
  const [view, setView] = useState(() => readLS('ad-cars-view', 'table'));
  const [sort, setSort] = useState({ k: 'name', dir: 1 });
  const [f, setF] = useState(null);
  const [files, setFiles] = useState([]);
  const [busy, run] = useSaver(notify, reload);
  useEffect(() => { try { localStorage.setItem('ad-cars-view', view); } catch (e) { /* abaikan */ } }, [view]);
  const val = (c) => (sort.k === 'price' ? minPrice(c) || 1e12 : sort.k === 'type' ? c.type : c.name.toLowerCase());
  const list = d.cars.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (val(a) > val(b) ? 1 : -1) * sort.dir);
  const open = (c) => { setFiles([]); setF(c ? { ...c, imgs: carImgs(c), prices: { ...c.prices } } : { name: '', type: d.s.types[0], seats: 7, trans: 'Manual/Matic', desc: '', imgs: [], prices: {} }); };
  useEffect(() => {
    if (!intent) return;
    if (intent.action === 'new') open(null);
    if (intent.action === 'edit') { const c = d.cars.find((x) => x.id === intent.id); if (c) open(c); }
    clearIntent();
  }, [intent]); // eslint-disable-line
  const set = (k, v) => setF({ ...f, [k]: v });
  const sortBy = (k) => setSort(sort.k === k ? { k, dir: -sort.dir } : { k, dir: 1 });
  const save = async () => {
    const ok = await run(async () => {
      if (!f.name?.trim()) throw new Error('Nama mobil wajib diisi');
      const imgs = [...f.imgs];
      for (const fl of files) imgs.push(await toCloud(fl));
      const prices = {};
      PRICE.forEach(([k]) => { const v = Number(f.prices?.[k]); if (v > 0) prices[k] = v; });
      await setDoc(doc(db, 'cars', f.id || uniqueSlug(slugify(f.name) || 'mobil', d.cars.map((x) => x.id))), { name: f.name.trim(), type: f.type, seats: Number(f.seats) || 0, trans: f.trans, desc: f.desc || '', imgs, img: imgs[0] || '', prices });
    }, 'Mobil tersimpan');
    if (ok) setF(null);
  };
  const del = async (c) => { if (await ask({ title: `Hapus ${c.name}?`, text: 'Mobil ini akan hilang dari website. Tindakan ini tidak bisa dibatalkan.', ok: 'Hapus', danger: true })) run(() => deleteDoc(doc(db, 'cars', c.id)), 'Mobil dihapus'); };
  const Sh = ({ k, children }) => <th><button className="ad-sh" onClick={() => sortBy(k)}>{children}<Icon n="sort" size={13} /></button></th>;
  const card = (c) => (
    <article className="ad-item" key={c.id}>
      <div className="ad-im">{carImgs(c)[0] ? <img src={carImgs(c)[0]} alt="" /> : <Icon n="car" size={34} />}<span className="ad-tag">{c.type}</span></div>
      <div className="ad-ib"><h3>{c.name}</h3><p>{c.seats} kursi · {c.trans}</p><p className="ad-price">{minPrice(c) ? `Mulai ${rp(minPrice(c))}` : 'Harga belum diisi'}</p></div>
      <div className="ad-ia"><button className="ad-btn sm ghost" onClick={() => open(c)}><Icon n="edit" size={15} />Edit</button><button className="ad-btn sm danger" onClick={() => del(c)} aria-label={`Hapus ${c.name}`}><Icon n="trash" size={15} /></button></div>
    </article>
  );
  return (
    <>
      <Head title="Armada & Harga" desc={`${d.cars.length} mobil. Atur harga untuk empat paket sewa.`}>
        <div className="ad-search"><Icon n="search" size={17} /><input placeholder="Cari mobil" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="ad-vt" role="group" aria-label="Tampilan"><button className={view === 'table' ? 'on' : ''} onClick={() => setView('table')} aria-label="Tampilan tabel"><Icon n="list" size={17} /></button><button className={view === 'grid' ? 'on' : ''} onClick={() => setView('grid')} aria-label="Tampilan kartu"><Icon n="grid" size={17} /></button></div>
        <button className="ad-btn" onClick={() => open(null)}><Icon n="plus" size={17} />Tambah mobil</button>
      </Head>
      {list.length ? (view === 'table' ? (<>
        <div className="ad-tbl-w"><table className="ad-tbl">
          <thead><tr><Sh k="name">Mobil</Sh><Sh k="type">Jenis</Sh><th>Kapasitas</th><Sh k="price">Harga mulai</Sh><th>Status</th><th /></tr></thead>
          <tbody>{list.map((c) => (
            <tr key={c.id} onClick={() => open(c)}>
              <td><div className="ad-cell"><Thumb src={carImgs(c)[0]} /><div><b>{c.name}</b><small>{(c.desc || '').slice(0, 48) || 'Tanpa deskripsi'}</small></div></div></td>
              <td><span className="ad-chip">{c.type}</span></td>
              <td>{c.seats} kursi<small className="blk">{c.trans}</small></td>
              <td><b>{minPrice(c) ? rp(minPrice(c)) : '-'}</b></td>
              <td><div className="ad-sts"><Badge ok={carImgs(c).length > 0}>{carImgs(c).length ? `${carImgs(c).length} foto` : 'Tanpa foto'}</Badge><Badge ok={minPrice(c) > 0}>{minPrice(c) ? 'Harga' : 'Tanpa harga'}</Badge></div></td>
              <td className="ad-ta" onClick={(e) => e.stopPropagation()}><button className="ad-ic sm" onClick={() => open(c)} aria-label={`Edit ${c.name}`}><Icon n="edit" size={16} /></button><button className="ad-ic sm dng" onClick={() => del(c)} aria-label={`Hapus ${c.name}`}><Icon n="trash" size={16} /></button></td>
            </tr>))}</tbody>
        </table></div>
        <div className="ad-grid only-m">{list.map(card)}</div>
      </>) : <div className="ad-grid">{list.map(card)}</div>
      ) : <Empty icon="car" title={q ? 'Mobil tidak ditemukan' : 'Belum ada mobil'} text={q ? 'Coba kata kunci lain.' : 'Tambahkan mobil pertama Anda agar tampil di halaman Armada.'}>{!q && <button className="ad-btn" onClick={() => open(null)}>Tambah mobil</button>}</Empty>}
      <Drawer open={!!f} title={f?.id ? 'Edit mobil' : 'Tambah mobil'} onClose={() => setF(null)}
        footer={<><button className="ad-btn ghost" onClick={() => setF(null)}>Batal</button><button className="ad-btn" onClick={save} disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan mobil'}</button></>}>
        {f && <div className="ad-form">
          <Field label="Nama mobil"><input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Contoh: Toyota Innova Reborn" /></Field>
          <div className="ad-r3">
            <Field label="Jenis mobil"><select value={f.type} onChange={(e) => set('type', e.target.value)}>{d.s.types.map((t) => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Jumlah kursi"><input type="number" value={f.seats} onChange={(e) => set('seats', e.target.value)} /></Field>
            <Field label="Transmisi"><input value={f.trans} onChange={(e) => set('trans', e.target.value)} /></Field>
          </div>
          <Field label="Deskripsi"><textarea rows="3" value={f.desc} onChange={(e) => set('desc', e.target.value)} /></Field>
          <div className="ad-sec"><h4>Harga per hari (Rp)</h4><p>Kosongkan paket yang tidak tersedia, otomatis tidak tampil di website.</p>
            <div className="ad-r2">{PRICE.map(([k, l]) => <Field key={k} label={l}><div className="ad-pre"><span>Rp</span><input type="number" value={f.prices?.[k] ?? ''} onChange={(e) => setF({ ...f, prices: { ...f.prices, [k]: e.target.value } })} /></div></Field>)}</div></div>
          <div className="ad-sec"><h4>Foto mobil</h4><p>Tampil sebagai slide otomatis di halaman mobil.</p>
            <PhotoPicker imgs={f.imgs} setImgs={(v) => set('imgs', v)} files={files} setFiles={setFiles} max={6} onError={(m) => notify(m, 'err')} /></div>
        </div>}
      </Drawer>
    </>
  );
}

// ---------- Car Wedding & Airport Transfer ----------
export function ServicesPanel({ d, reload, notify, intent, clearIntent }) {
  const [svc, setSvc] = useState('car-wedding');
  const [f, setF] = useState(null);
  const [files, setFiles] = useState([]);
  const [busy, run] = useSaver(notify, reload);
  const air = svc === 'airport-transfer';
  const list = d.units.filter((u) => u.service === svc);
  const open = (u, sv = svc) => { setFiles([]); setF(u ? { ...u, imgs: carImgs(u), price: u.price || '' } : { service: sv, name: '', desc: '', price: '', imgs: [] }); };
  useEffect(() => {
    if (!intent) return;
    const sv = intent.svc || svc;
    if (intent.svc) setSvc(intent.svc);
    if (intent.action === 'new') open(null, sv);
    if (intent.action === 'edit') { const u = d.units.find((x) => x.id === intent.id); if (u) open(u); }
    clearIntent();
  }, [intent]); // eslint-disable-line
  const set = (k, v) => setF({ ...f, [k]: v });
  const save = async () => {
    const ok = await run(async () => {
      if (f.service === 'car-wedding' && !f.name?.trim()) throw new Error('Nama unit wajib diisi');
      if (f.service === 'airport-transfer' && !f.desc?.trim() && !f.imgs.length && !files.length) throw new Error('Isi keterangan atau unggah foto');
      const imgs = [...f.imgs];
      for (const fl of files) imgs.push(await toCloud(fl));
      await setDoc(doc(db, 'units', f.id || `${f.service}-${Date.now()}`), { service: f.service, name: (f.name || '').trim(), duration: '', desc: f.desc || '', price: Number(f.price) || 0, imgs, img: imgs[0] || '', created: f.created || iso() });
    }, 'Unit tersimpan');
    if (ok) setF(null);
  };
  const del = async (u) => { if (await ask({ title: 'Hapus unit ini?', text: 'Unit akan hilang dari halaman layanan. Tindakan ini tidak bisa dibatalkan.', ok: 'Hapus', danger: true })) run(() => deleteDoc(doc(db, 'units', u.id)), 'Unit dihapus'); };
  return (
    <>
      <Head title="Car Wedding & Airport Transfer" desc="Unit yang tampil di halaman layanan masing-masing.">
        <button className="ad-btn" onClick={() => open(null)}><Icon n="plus" size={17} />Tambah unit</button>
      </Head>
      <div className="ad-seg">{Object.entries(SV).map(([k, n]) => <button key={k} className={svc === k ? 'on' : ''} onClick={() => setSvc(k)}>{n}<em>{d.units.filter((u) => u.service === k).length}</em></button>)}</div>
      {list.length ? (
        <div className="ad-list">{list.map((u) => (
          <article className="ad-row" key={u.id}>
            <Thumb src={carImgs(u)[0]} />
            <div className="ad-rb"><h3>{u.name || (u.desc || 'Unit').slice(0, 60)}</h3><p>{air ? `${carImgs(u).length} foto` : (u.price ? rp(u.price) : 'Harga: hubungi kami')}{!air && u.desc ? ` · ${u.desc.slice(0, 60)}` : ''}</p></div>
            <button className="ad-btn sm ghost" onClick={() => open(u)}><Icon n="edit" size={15} />Edit</button>
            <button className="ad-btn sm danger" onClick={() => del(u)} aria-label="Hapus unit"><Icon n="trash" size={15} /></button>
          </article>))}</div>
      ) : <Empty icon={air ? 'plane' : 'heart'} title={`Belum ada unit ${SV[svc]}`} text="Tambahkan unit agar tampil di halaman layanan."><button className="ad-btn" onClick={() => open(null)}>Tambah unit</button></Empty>}
      <Drawer open={!!f} title={`${f?.id ? 'Edit' : 'Tambah'} unit ${f ? SV[f.service] : ''}`} onClose={() => setF(null)}
        footer={<><button className="ad-btn ghost" onClick={() => setF(null)}>Batal</button><button className="ad-btn" onClick={save} disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan unit'}</button></>}>
        {f && <div className="ad-form">
          {f.service === 'car-wedding' && <Field label="Nama unit mobil"><input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Contoh: Mercedes Putih" /></Field>}
          <Field label={f.service === 'airport-transfer' ? 'Keterangan unit' : 'Deskripsi'}><textarea rows="5" value={f.desc} onChange={(e) => set('desc', e.target.value)} /></Field>
          {f.service === 'car-wedding' && <Field label="Harga (Rp)" hint="Kosongkan agar tampil &quot;Hubungi kami&quot;."><div className="ad-pre"><span>Rp</span><input type="number" value={f.price} onChange={(e) => set('price', e.target.value)} /></div></Field>}
          <div className="ad-sec"><h4>Foto</h4><p>{f.service === 'airport-transfer' ? 'Foto lanskap (wide) tampil utuh tanpa terpotong. Foto pertama menjadi foto besar.' : 'Tampil sebagai slide otomatis.'}</p>
            <PhotoPicker imgs={f.imgs} setImgs={(v) => set('imgs', v)} files={files} setFiles={setFiles} max={6} onError={(m) => notify(m, 'err')} /></div>
        </div>}
      </Drawer>
    </>
  );
}

// ---------- Panduan Wisata (koleksi 'posts') ----------
export function PostsPanel({ d, reload, notify, intent, clearIntent }) {
  const [f, setF] = useState(null);
  const [files, setFiles] = useState([]);
  const [pv, setPv] = useState(false);
  const [busy, run] = useSaver(notify, reload);
  const open = (p) => { setFiles([]); setPv(false); setF(p ? { ...p, body: editorHtml(p.body, p.fmt) } : { title: '', desc: '', body: '', img: '' }); };
  useEffect(() => {
    if (!intent) return;
    if (intent.action === 'new') open(null);
    if (intent.action === 'edit') { const p = d.posts.find((x) => x.id === intent.id); if (p) open(p); }
    clearIntent();
  }, [intent]); // eslint-disable-line
  const set = (k, v) => setF({ ...f, [k]: v });
  const save = async () => {
    const ok = await run(async () => {
      if (!f.title?.trim()) throw new Error('Judul wajib diisi');
      const body = cleanHtml(f.body);
      if (!toText(body) && !/<img/.test(body)) throw new Error('Isi panduan masih kosong');
      const img = files[0] ? await toCloud(files[0]) : f.img || '';
      let id = f.id;
      if (!id) id = uniqueSlug(slugify(f.slug || f.title) || 'artikel', d.posts.map((x) => x.id));
      const desc = (f.desc || '').trim() || excerpt(body, 'html', 155);
      await setDoc(doc(db, 'posts', id), { title: f.title.trim(), desc, body, fmt: 'html', img, date: f.date || iso(), updated: iso() });
    }, 'Panduan tersimpan');
    if (ok) setF(null);
  };
  const del = async (p) => { if (await ask({ title: 'Hapus panduan ini?', text: `"${p.title}" akan hilang dari website.`, ok: 'Hapus', danger: true })) run(() => deleteDoc(doc(db, 'posts', p.id)), 'Artikel dihapus'); };
  const words = f ? wordCount(f.body, 'html') : 0;
  return (
    <>
      <Head title="Panduan Wisata" desc="Tulis panduan wisata rutin (rute, tips, destinasi) agar website lebih mudah ditemukan di Google.">
        <button className="ad-btn" onClick={() => open(null)}><Icon n="plus" size={17} />Tulis panduan</button>
      </Head>
      {d.posts.length ? (
        <div className="ad-list">{d.posts.map((p) => (
          <article className="ad-row" key={p.id}>
            <Thumb src={p.img} />
            <div className="ad-rb"><h3>{p.title}</h3><p>{tgl(p.date)}{(p.desc || p.body) ? ` · ${(p.desc || excerpt(p.body, p.fmt, 70)).slice(0, 70)}` : ''}</p></div>
            <button className="ad-btn sm ghost" onClick={() => open(p)}><Icon n="edit" size={15} />Edit</button>
            <button className="ad-btn sm danger" onClick={() => del(p)} aria-label="Hapus panduan"><Icon n="trash" size={15} /></button>
          </article>))}</div>
      ) : <Empty icon="doc" title="Belum ada panduan wisata" text="Mulai dengan panduan seperti tips memilih rental mobil atau rute wisata dari Medan."><button className="ad-btn" onClick={() => open(null)}>Tulis artikel</button></Empty>}
      <Drawer open={!!f} wide title={f?.id ? 'Edit panduan wisata' : 'Tulis panduan wisata'} onClose={() => setF(null)}
        footer={<><button className="ad-btn ghost" onClick={() => setF(null)}>Batal</button><button className="ad-btn" onClick={save} disabled={busy}>{busy ? 'Menyimpan…' : 'Terbitkan'}</button></>}>
        {f && <div className="ad-form">
          <Field label="Judul"><input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
          {f.id
            ? <p className="ad-hint">Alamat: <b>/panduan-wisata/{f.id}</b> (tidak diubah agar link yang sudah dibagikan tetap jalan)</p>
            : <Field label="Alamat halaman (slug)" hint={`Hasil: ${SITE.replace(/^https?:\/\//, '')}/panduan-wisata/${slugify(f.slug || f.title) || '…'}`}><input placeholder="otomatis dari judul, contoh: tips-sewa-mobil-ke-danau-toba" value={f.slug || ''} onChange={(e) => set('slug', e.target.value)} /></Field>}
          <Field label="Deskripsi singkat untuk Google" count={`${(f.desc || '').length}/155`} hint="Boleh dikosongkan: akan dibuat otomatis dari awal isi artikel."><input maxLength={160} value={f.desc || ''} onChange={(e) => set('desc', e.target.value)} /></Field>
          <div className="ad-f">
            <span className="ad-l">Isi panduan<em>{words} kata · ± {Math.max(1, Math.round(words / 200))} menit baca</em></span>
            <div className="re-tabs" role="tablist" aria-label="Mode isi artikel">
              <button type="button" role="tab" aria-selected={!pv} className={!pv ? 'on' : ''} onClick={() => setPv(false)}>Tulis</button>
              <button type="button" role="tab" aria-selected={pv} className={pv ? 'on' : ''} onClick={() => setPv(true)}>Pratinjau</button>
            </div>
            <div style={{ display: pv ? 'none' : 'block' }}>
              <RichEditor value={f.body} onChange={(h) => set('body', h)} onError={(m) => notify(m, 'err')} imgAlt={f.title || ''} />
            </div>
            {pv && <div className="re-pv prose" dangerouslySetInnerHTML={{ __html: cleanHtml(f.body, { render: true }) || '<p>Belum ada isi.</p>' }} />}
          </div>
          <div className="ad-sec"><h4>Gambar utama</h4>
            <PhotoPicker imgs={f.img ? [f.img] : []} setImgs={(v) => set('img', v[0] || '')} files={files} setFiles={setFiles} max={1} onError={(m) => notify(m, 'err')} /></div>
          {(() => {
            const r = seoReport({ title: f.title || '', desc: f.desc || '', body: f.body || '', img: f.img || files[0] ? 'ada' : '', slug: f.id || slugify(f.slug || f.title) });
            return (
              <div className="ad-sec"><h4>Skor SEO: {r.score}/100</h4>
                <p>Saran agar panduan mudah ditemukan di Google. Tidak wajib dipenuhi semua.</p>
                <ul className="ad-seo">{r.items.map((i) => <li key={i.label} className={i.good ? 'ok' : 'no'}><Icon n={i.good ? 'check' : 'info'} size={16} /><span><b>{i.label}</b>{!i.good && <em>{i.tip}</em>}</span></li>)}</ul>
              </div>);
          })()}
        </div>}
      </Drawer>
    </>
  );
}
