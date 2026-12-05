'use client';
import { useState } from 'react';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toCloud } from '@/lib/cloud';
import { PRICE, slugify, minPrice, rp, carImgs, tgl } from '@/lib/utils';
import { Icon } from '@/components/icons';
import { Field, Head, Empty, Drawer, PhotoPicker, useSaver } from './kit';

const iso = () => new Date().toISOString();
const SV = { 'car-wedding': 'Car Wedding', 'airport-transfer': 'Airport Transfer' };

const Thumb = ({ src }) => <div className="ad-tn">{src ? <img src={src} alt="" /> : <Icon n="img" size={22} />}</div>;

// ---------- Ringkasan ----------
export function Overview({ d, go }) {
  const tours = d.units.filter((u) => u.service === 'tour-sumatera');
  const others = d.units.length - tours.length;
  const s = d.s;
  const checks = [
    ['Logo sudah diunggah', !!s.logo, 'settings'],
    ['Gambar preview link sudah diunggah', !!s.ogImage, 'settings'],
    ['Judul & deskripsi beranda untuk Google diisi', !!(s.homeTitle && s.homeDesc), 'settings'],
    ['Instagram atau TikTok diisi', !!(s.instagram || s.tiktok), 'settings'],
    ['Semua mobil punya harga', d.cars.length > 0 && d.cars.every((c) => minPrice(c) > 0), 'cars'],
    ['Semua mobil punya foto', d.cars.length > 0 && d.cars.every((c) => carImgs(c).length), 'cars'],
    ['Ada minimal 1 paket tour', tours.length > 0, 'tours'],
    ['Ada minimal 1 artikel', d.posts.length > 0, 'posts'],
  ];
  const done = checks.filter((c) => c[1]).length;
  const pct = Math.round((done / checks.length) * 100);
  const stats = [['Mobil', d.cars.length, 'car', 'cars'], ['Paket tour', tours.length, 'compass', 'tours'], ['Unit layanan', others, 'heart', 'services'], ['Artikel', d.posts.length, 'doc', 'posts']];
  return (
    <>
      <div className="ad-hero">
        <div><h2>Selamat datang kembali</h2><p>Kelola armada, harga, paket tour, artikel, dan pengaturan website dari satu tempat. Perubahan tampil di website dalam sekitar 1 menit.</p>
          <div className="ad-qa"><button className="ad-btn" onClick={() => go('cars')}><Icon n="plus" size={17} />Tambah mobil</button><button className="ad-btn ghost-w" onClick={() => go('tours')}>Tambah paket tour</button><button className="ad-btn ghost-w" onClick={() => go('posts')}>Tulis artikel</button></div></div>
        <div className="ad-ring" style={{ '--p': pct }}><b>{pct}%</b><small>kelengkapan</small></div>
      </div>
      <div className="ad-stats">{stats.map(([n, v, i, k]) => <button key={n} className="ad-stat" onClick={() => go(k)}><span><Icon n={i} size={22} /></span><b>{v}</b><small>{n}</small></button>)}</div>
      <section className="ad-card">
        <h3>Kelengkapan website</h3><p className="ad-sub">Lengkapi daftar ini agar website lebih menjual dan mudah ditemukan di Google.</p>
        <ul className="ad-chk">{checks.map(([t, ok, k]) => (
          <li key={t} className={ok ? 'ok' : ''}><span>{ok ? <Icon n="check" size={16} /> : null}</span><p>{t}</p>{!ok && <button className="ad-btn sm ghost" onClick={() => go(k)}>Atur</button>}</li>
        ))}</ul>
      </section>
    </>
  );
}

// ---------- Armada & Harga ----------
export function CarsPanel({ d, reload, notify }) {
  const [q, setQ] = useState('');
  const [f, setF] = useState(null);
  const [files, setFiles] = useState([]);
  const [busy, run] = useSaver(notify, reload);
  const list = d.cars.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));
  const open = (c) => { setFiles([]); setF(c ? { ...c, imgs: carImgs(c), prices: { ...c.prices } } : { name: '', type: d.s.types[0], seats: 7, trans: 'Manual/Matic', desc: '', imgs: [], prices: {} }); };
  const set = (k, v) => setF({ ...f, [k]: v });
  const save = async () => {
    const ok = await run(async () => {
      if (!f.name?.trim()) throw new Error('Nama mobil wajib diisi');
      const imgs = [...f.imgs];
      for (const fl of files) imgs.push(await toCloud(fl));
      const prices = {};
      PRICE.forEach(([k]) => { const v = Number(f.prices?.[k]); if (v > 0) prices[k] = v; });
      await setDoc(doc(db, 'cars', f.id || slugify(f.name)), { name: f.name.trim(), type: f.type, seats: Number(f.seats) || 0, trans: f.trans, desc: f.desc || '', imgs, img: imgs[0] || '', prices });
    }, 'Mobil tersimpan');
    if (ok) setF(null);
  };
  const del = (c) => confirm(`Hapus ${c.name}?`) && run(() => deleteDoc(doc(db, 'cars', c.id)), 'Mobil dihapus');
  return (
    <>
      <Head title="Armada & Harga" desc="Daftar mobil beserta harga untuk empat paket sewa.">
        <div className="ad-search"><Icon n="search" size={17} /><input placeholder="Cari mobil" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <button className="ad-btn" onClick={() => open(null)}><Icon n="plus" size={17} />Tambah mobil</button>
      </Head>
      {list.length ? (
        <div className="ad-grid">{list.map((c) => (
          <article className="ad-item" key={c.id}>
            <div className="ad-im">{carImgs(c)[0] ? <img src={carImgs(c)[0]} alt="" /> : <Icon n="car" size={34} />}<span className="ad-tag">{c.type}</span></div>
            <div className="ad-ib"><h3>{c.name}</h3><p>{c.seats} kursi · {c.trans}</p><p className="ad-price">{minPrice(c) ? `Mulai ${rp(minPrice(c))}` : 'Harga belum diisi'}</p></div>
            <div className="ad-ia"><button className="ad-btn sm ghost" onClick={() => open(c)}><Icon n="edit" size={15} />Edit</button><button className="ad-btn sm danger" onClick={() => del(c)} aria-label={`Hapus ${c.name}`}><Icon n="trash" size={15} /></button></div>
          </article>))}</div>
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
export function ServicesPanel({ d, reload, notify }) {
  const [svc, setSvc] = useState('car-wedding');
  const [f, setF] = useState(null);
  const [files, setFiles] = useState([]);
  const [busy, run] = useSaver(notify, reload);
  const air = svc === 'airport-transfer';
  const list = d.units.filter((u) => u.service === svc);
  const open = (u) => { setFiles([]); setF(u ? { ...u, imgs: carImgs(u), price: u.price || '' } : { service: svc, name: '', desc: '', price: '', imgs: [] }); };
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
  const del = (u) => confirm('Hapus unit ini?') && run(() => deleteDoc(doc(db, 'units', u.id)), 'Unit dihapus');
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

// ---------- Artikel ----------
export function PostsPanel({ d, reload, notify }) {
  const [f, setF] = useState(null);
  const [files, setFiles] = useState([]);
  const [busy, run] = useSaver(notify, reload);
  const open = (p) => { setFiles([]); setF(p ? { ...p } : { title: '', desc: '', body: '', img: '' }); };
  const set = (k, v) => setF({ ...f, [k]: v });
  const save = async () => {
    const ok = await run(async () => {
      if (!f.title?.trim()) throw new Error('Judul wajib diisi');
      const img = files[0] ? await toCloud(files[0]) : f.img || '';
      await setDoc(doc(db, 'posts', f.id || slugify(f.title)), { title: f.title.trim(), desc: f.desc || '', body: f.body || '', img, date: f.date || iso(), updated: iso() });
    }, 'Artikel tersimpan');
    if (ok) setF(null);
  };
  const del = (p) => confirm(`Hapus artikel "${p.title}"?`) && run(() => deleteDoc(doc(db, 'posts', p.id)), 'Artikel dihapus');
  return (
    <>
      <Head title="Artikel" desc="Tulis artikel rutin agar website lebih mudah ditemukan di Google.">
        <button className="ad-btn" onClick={() => open(null)}><Icon n="plus" size={17} />Tulis artikel</button>
      </Head>
      {d.posts.length ? (
        <div className="ad-list">{d.posts.map((p) => (
          <article className="ad-row" key={p.id}>
            <Thumb src={p.img} />
            <div className="ad-rb"><h3>{p.title}</h3><p>{tgl(p.date)}{p.desc ? ` · ${p.desc.slice(0, 70)}` : ''}</p></div>
            <button className="ad-btn sm ghost" onClick={() => open(p)}><Icon n="edit" size={15} />Edit</button>
            <button className="ad-btn sm danger" onClick={() => del(p)} aria-label="Hapus artikel"><Icon n="trash" size={15} /></button>
          </article>))}</div>
      ) : <Empty icon="doc" title="Belum ada artikel" text="Mulai dengan artikel seperti tips memilih rental mobil atau rute wisata dari Medan."><button className="ad-btn" onClick={() => open(null)}>Tulis artikel</button></Empty>}
      <Drawer open={!!f} wide title={f?.id ? 'Edit artikel' : 'Tulis artikel'} onClose={() => setF(null)}
        footer={<><button className="ad-btn ghost" onClick={() => setF(null)}>Batal</button><button className="ad-btn" onClick={save} disabled={busy}>{busy ? 'Menyimpan…' : 'Terbitkan'}</button></>}>
        {f && <div className="ad-form">
          <Field label="Judul"><input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
          <Field label="Deskripsi singkat untuk Google" count={`${(f.desc || '').length}/155`}><input maxLength={160} value={f.desc} onChange={(e) => set('desc', e.target.value)} /></Field>
          <Field label="Isi artikel" hint="Pisahkan paragraf dengan baris kosong. Awali baris dengan ## untuk subjudul."><textarea rows="14" value={f.body} onChange={(e) => set('body', e.target.value)} /></Field>
          <div className="ad-sec"><h4>Gambar utama</h4>
            <PhotoPicker imgs={f.img ? [f.img] : []} setImgs={(v) => set('img', v[0] || '')} files={files} setFiles={setFiles} max={1} onError={(m) => notify(m, 'err')} /></div>
        </div>}
      </Drawer>
    </>
  );
}
