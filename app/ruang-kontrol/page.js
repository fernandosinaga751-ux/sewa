'use client';
import { useEffect, useState } from 'react';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, getDocs, doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { app, db } from '@/lib/firebase';
import { PRICE, DEFAULT_SETTINGS, slugify, minPrice, rp, carImgs, cldUrl } from '@/lib/utils';

const iso = () => new Date().toISOString();
const SV = { 'car-wedding': 'Car Wedding', 'airport-transfer': 'Airport Transfer', 'tour-sumatera': 'Tour Sumatera' };

// Upload ke Cloudinary lewat tanda tangan dari server (/api/upload-sign), hanya untuk admin login
async function toCloud(file) {
  if (file.size > 10 * 1024 * 1024) throw new Error('Ukuran foto maksimal 10 MB');
  const token = await getAuth(app).currentUser.getIdToken();
  const sg = await fetch('/api/upload-sign', { method: 'POST', headers: { Authorization: 'Bearer ' + token } }).then((r) => r.json());
  if (!sg.signature) throw new Error(sg.error || 'Gagal meminta izin upload');
  const fd = new FormData();
  fd.append('file', file);
  fd.append('api_key', sg.apiKey);
  fd.append('timestamp', sg.timestamp);
  fd.append('signature', sg.signature);
  fd.append('folder', sg.folder);
  fd.append('allowed_formats', sg.allowedFormats);
  const j = await fetch(`https://api.cloudinary.com/v1_1/${sg.cloudName}/image/upload`, { method: 'POST', body: fd }).then((r) => r.json());
  if (!j.secure_url) throw new Error(j.error?.message || 'Upload gagal');
  return j.secure_url;
}

// Validasi link foto Cloudinary yang ditempel admin
function cleanLink(raw) {
  let u;
  try { u = new URL(String(raw).trim()); } catch (e) { throw new Error('Link tidak valid: ' + String(raw).trim().slice(0, 40)); }
  if (u.protocol === 'http:') u.protocol = 'https:';
  if (u.protocol !== 'https:' || !/(^|\.)cloudinary\.com$/.test(u.hostname) || !u.pathname.includes('/upload/'))
    throw new Error('Gunakan link gambar Cloudinary, contoh: https://res.cloudinary.com/namaanda/image/upload/...');
  return u.toString();
}

export default function Admin() {
  const [u, setU] = useState(undefined);
  const [tab, setTab] = useState('mobil');
  const [cars, setCars] = useState([]);
  const [posts, setPosts] = useState([]);
  const [units, setUnits] = useState([]);
  const [svc, setSvc] = useState('car-wedding');
  const [s, setS] = useState(null);
  const [f, setF] = useState(null);
  const [file, setFile] = useState(null);
  const [files, setFiles] = useState([]);
  const [link, setLink] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [linkLogo, setLinkLogo] = useState('');
  const [msg, setMsg] = useState('');
  const [em, setEm] = useState('');
  const [pw, setPw] = useState('');

  useEffect(() => onAuthStateChanged(getAuth(app), setU), []);
  useEffect(() => { if (u) load(); }, [u]);

  async function load() {
    const g = async (c) => (await getDocs(collection(db, c))).docs.map((d) => ({ id: d.id, ...d.data() }));
    setCars((await g('cars')).sort((a, b) => a.name.localeCompare(b.name)));
    setUnits((await g('units')).sort((a, b) => String(b.created).localeCompare(String(a.created))));
    setPosts((await g('posts')).sort((a, b) => String(b.date).localeCompare(String(a.date))));
    const st = await getDoc(doc(db, 'settings', 'site'));
    const d = { ...DEFAULT_SETTINGS, ...(st.exists() ? st.data() : {}) };
    setS({ ...d, typesText: d.types.join(', ') });
  }
  async function run(fn, ok) {
    setMsg('Menyimpan…');
    try { await fn(); await load(); setF(null); setFile(null); setFiles([]); setLink(''); setLogoFile(null); setLinkLogo(''); setMsg(ok); }
    catch (e) { setMsg('Gagal: ' + (e.code || e.message)); }
  }
  async function upload() {
    if (!file) return f.img || '';
    return toCloud(file);
  }
  async function uploadMany() {
    const out = [...(f.imgs || [])];
    for (const fl of files) out.push(await toCloud(fl));
    return out;
  }
  const set = (k, v) => setF({ ...f, [k]: v });
  const remove = (col, id) => confirm('Hapus data ini?') && run(() => deleteDoc(doc(db, col, id)), 'Terhapus');

  const saveCar = () => run(async () => {
    if (!f.name?.trim()) throw new Error('Nama mobil wajib diisi');
    const id = f.id || slugify(f.name);
    const prices = {};
    PRICE.forEach(([k]) => { const v = Number(f.prices?.[k]); if (v > 0) prices[k] = v; });
    if ((f.imgs || []).length + files.length > 6) throw new Error('Maksimal 6 foto per mobil');
    const imgs = await uploadMany();
    await setDoc(doc(db, 'cars', id), { name: f.name.trim(), type: f.type, seats: Number(f.seats) || 0, trans: f.trans, desc: f.desc || '', imgs, img: imgs[0] || '', prices });
  }, 'Mobil tersimpan');

  const saveUnit = () => run(async () => {
    const sv = f.service;
    if (sv !== 'airport-transfer' && !f.name?.trim()) throw new Error('Nama wajib diisi');
    if (sv === 'airport-transfer' && !f.desc?.trim() && !(f.imgs || []).length && !files.length) throw new Error('Isi keterangan atau unggah foto');
    if ((f.imgs || []).length + files.length > 6) throw new Error('Maksimal 6 foto');
    const imgs = await uploadMany();
    const id = f.id || `${sv}-${Date.now()}`;
    await setDoc(doc(db, 'units', id), { service: sv, name: (f.name || '').trim(), duration: f.duration || '', desc: f.desc || '', price: Number(f.price) || 0, imgs, img: imgs[0] || '', created: f.created || iso() });
  }, 'Tersimpan');

  const savePost = () => run(async () => {
    if (!f.title?.trim()) throw new Error('Judul wajib diisi');
    const id = f.id || slugify(f.title);
    await setDoc(doc(db, 'posts', id), { title: f.title.trim(), desc: f.desc || '', body: f.body || '', img: await upload(), date: f.date || iso(), updated: iso() });
  }, 'Artikel tersimpan');

  const saveSet = () => run(async () => {
    const { typesText, ...rest } = s;
    if (file) rest.ogImage = await toCloud(file);
    if (logoFile) rest.logo = await toCloud(logoFile);
    await setDoc(doc(db, 'settings', 'site'), { ...rest, types: typesText.split(',').map((x) => x.trim()).filter(Boolean) });
  }, 'Pengaturan tersimpan');

  if (u === undefined) return <p className="w pg">Memuat…</p>;
  if (!u) return (
    <div className="w pg lg-box">
      <h1>Masuk</h1>
      <div className="fm">
        <input type="email" placeholder="Email" value={em} onChange={(e) => setEm(e.target.value)} autoComplete="username" />
        <input type="password" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password"
          onKeyDown={(e) => e.key === 'Enter' && signInWithEmailAndPassword(getAuth(app), em, pw).catch(() => setMsg('Email atau password salah'))} />
        <button className="btn" onClick={() => signInWithEmailAndPassword(getAuth(app), em, pw).catch(() => setMsg('Email atau password salah'))}>Masuk</button>
        <p className="m">{msg}</p>
      </div>
    </div>
  );

  const types = s?.types || DEFAULT_SETTINGS.types;
  const newCar = () => { setFile(null); setFiles([]); setF({ imgs: [], name: '', type: types[0], seats: 7, trans: 'Manual/Matic', desc: '', img: '', prices: {} }); };
  const newPost = () => { setFile(null); setF({ title: '', desc: '', body: '', img: '' }); };
  const addLinks = () => {
    try {
      const urls = link.split(/[\s,]+/).filter(Boolean).map(cleanLink);
      if (!urls.length) throw new Error('Tempel link foto Cloudinary dulu');
      const cur = f.imgs || [];
      const next = [...cur, ...urls.filter((x) => !cur.includes(x))];
      if (next.length + files.length > 6) throw new Error('Maksimal 6 foto per item');
      setF({ ...f, imgs: next }); setLink(''); setMsg('');
    } catch (e) { setMsg(e.message); }
  };
  const setOne = (apply) => {
    try { apply(cleanLink(link)); setLink(''); setMsg(''); } catch (e) { setMsg(e.message); }
  };
  const hint = 'Cara dapat link: buka Cloudinary Media Library, klik foto, lalu Copy URL.';
  const photosInput = () => (
    <div>
      <label>Foto (maksimal 6, tampil sebagai slide otomatis)</label>
      <div className="thumbs">{(f.imgs || []).map((u, i) => (
        <div className="th" key={u}>
          <img src={u} alt="" />
          <button type="button" aria-label="Hapus foto" onClick={() => setF({ ...f, imgs: f.imgs.filter((_, j) => j !== i) })}>×</button>
          {i === 0 && <span>Utama</span>}
          {i > 0 && <button type="button" className="mk" onClick={() => setF({ ...f, imgs: [f.imgs[i], ...f.imgs.filter((_, j) => j !== i)] })}>Jadikan utama</button>}
        </div>))}</div>
      <input type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files))} />
      <label style={{ marginTop: 12 }}>Atau tempel link foto Cloudinary (boleh beberapa, pisahkan dengan spasi atau baris baru)</label>
      <textarea rows="2" placeholder="https://res.cloudinary.com/..." value={link} onChange={(e) => setLink(e.target.value)} />
      <button type="button" className="btn s" style={{ marginTop: 8 }} onClick={addLinks}>Tambah dari link</button>
      <p className="m">{hint}</p>
      <p className="m">{(f.imgs || []).length} foto tersimpan, {files.length} foto baru dipilih. Total maksimal 6, tiap foto maks 10 MB.</p>
    </div>
  );
  const fileInput = () => (
    <div>
      <label>Foto (maks 10 MB)</label>
      {f.img && !file && <div className="thumbs"><div className="th"><img src={f.img} alt="" /><button type="button" aria-label="Hapus foto" onClick={() => setF({ ...f, img: '' })}>×</button></div></div>}
      <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0])} />
      <label style={{ marginTop: 12 }}>Atau tempel link foto Cloudinary</label>
      <input placeholder="https://res.cloudinary.com/..." value={link} onChange={(e) => setLink(e.target.value)} />
      <button type="button" className="btn s" style={{ marginTop: 8 }} onClick={() => setOne((u) => { setFile(null); setF({ ...f, img: u }); })}>Pakai link ini</button>
      <p className="m">{hint}</p>
    </div>
  );

  return (
    <div className="w pg">
      <div className="bar"><h1>Dashboard Admin</h1><button className="chip" onClick={() => signOut(getAuth(app))}>Keluar</button></div>
      <div className="tabs">{[['mobil', 'Mobil & Harga'], ['layanan', 'Our Service'], ['artikel', 'Artikel'], ['pengaturan', 'No HP, WA & Alamat']].map(([k, n]) =>
        <button key={k} className={'chip ' + (tab === k ? 'on' : '')} onClick={() => { setTab(k); setF(null); setFile(null); setFiles([]); setLink(''); setMsg(''); }}>{n}</button>)}</div>
      {msg && <p className="note">{msg}</p>}

      {tab === 'mobil' && (f ? (
        <div className="fm">
          <h3>{f.id ? 'Edit' : 'Tambah'} Mobil</h3>
          <div><label>Nama mobil</label><input value={f.name} onChange={(e) => set('name', e.target.value)} /></div>
          <div className="r2">
            <div><label>Jenis</label><select value={f.type} onChange={(e) => set('type', e.target.value)}>{types.map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><label>Jumlah kursi</label><input type="number" value={f.seats} onChange={(e) => set('seats', e.target.value)} /></div>
            <div><label>Transmisi</label><input value={f.trans} onChange={(e) => set('trans', e.target.value)} /></div>
          </div>
          <div><label>Deskripsi</label><textarea rows="3" value={f.desc} onChange={(e) => set('desc', e.target.value)} /></div>
          <h4>Harga per hari (kosongkan jika paket tidak tersedia)</h4>
          <div className="r2">{PRICE.map(([k, l]) => <div key={k}><label>{l} (Rp)</label><input type="number" value={f.prices?.[k] ?? ''} onChange={(e) => setF({ ...f, prices: { ...f.prices, [k]: e.target.value } })} /></div>)}</div>
          {photosInput()}
          <div className="acts"><button className="btn" onClick={saveCar}>Simpan</button><button className="chip" onClick={() => setF(null)}>Batal</button></div>
        </div>
      ) : (<>
        <button className="btn" onClick={newCar}>+ Tambah Mobil</button>
        <div style={{ marginTop: 16 }}>{cars.map((c) => (
          <div className="row" key={c.id}><div className="i"><b>{c.name}</b><small>{c.type} · {minPrice(c) ? 'mulai ' + rp(minPrice(c)) : 'harga belum diisi'}</small></div>
            <button className="btn s" onClick={() => { setFile(null); setFiles([]); setF({ ...c, imgs: carImgs(c), prices: { ...c.prices } }); }}>Edit</button>
            <button className="btn s d" onClick={() => remove('cars', c.id)}>Hapus</button></div>))}</div>
      </>))}

      {tab === 'layanan' && (f ? (
        <div className="fm">
          <h3>{f.id ? 'Edit' : 'Tambah'} {f.service === 'tour-sumatera' ? 'Paket Tour' : 'Unit'}: {SV[f.service]}</h3>
          {f.service !== 'airport-transfer' && <div><label>{f.service === 'tour-sumatera' ? 'Nama paket tour' : 'Nama unit mobil'}</label><input value={f.name} onChange={(e) => set('name', e.target.value)} /></div>}
          {f.service === 'tour-sumatera' && <div><label>Durasi (contoh: 3 Hari 2 Malam)</label><input value={f.duration} onChange={(e) => set('duration', e.target.value)} /></div>}
          <div><label>{f.service === 'airport-transfer' ? 'Keterangan unit' : f.service === 'tour-sumatera' ? 'Deskripsi paket / rute' : 'Deskripsi'}</label><textarea rows="5" value={f.desc} onChange={(e) => set('desc', e.target.value)} /></div>
          {f.service !== 'airport-transfer' && <div><label>Harga (Rp, kosongkan jika ingin tampil "Hubungi kami")</label><input type="number" value={f.price} onChange={(e) => set('price', e.target.value)} /></div>}
          {f.service === 'airport-transfer' && <p className="m">Foto lanskap (wide) ditampilkan utuh tanpa terpotong. Foto pertama menjadi foto besar, foto lainnya jadi deretan kecil di bawahnya.</p>}
          {photosInput()}
          <div className="acts"><button className="btn" onClick={saveUnit}>Simpan</button><button className="chip" onClick={() => setF(null)}>Batal</button></div>
        </div>
      ) : (<>
        <div className="tabs">{Object.entries(SV).map(([k, n]) => <button key={k} className={'chip ' + (svc === k ? 'on' : '')} onClick={() => setSvc(k)}>{n}</button>)}</div>
        <button className="btn" onClick={() => { setFile(null); setFiles([]); setF({ service: svc, imgs: [], name: '', duration: '', desc: '', price: '' }); }}>{svc === 'tour-sumatera' ? '+ Tambah Paket Tour' : '+ Tambah Unit'}</button>
        <div style={{ marginTop: 16 }}>{units.filter((x) => x.service === svc).map((x) => (
          <div className="row" key={x.id}><div className="i"><b>{x.name || (x.desc || '').slice(0, 50) || 'Unit'}</b><small>{x.price ? rp(x.price) : `${carImgs(x).length} foto`}</small></div>
            <button className="btn s" onClick={() => { setFile(null); setFiles([]); setF({ ...x, imgs: carImgs(x), price: x.price || '' }); }}>Edit</button>
            <button className="btn s d" onClick={() => remove('units', x.id)}>Hapus</button></div>))}
          {!units.some((x) => x.service === svc) && <p className="m">Belum ada data untuk layanan ini.</p>}</div>
      </>))}

      {tab === 'artikel' && (f ? (
        <div className="fm">
          <h3>{f.id ? 'Edit' : 'Tulis'} Artikel</h3>
          <div><label>Judul</label><input value={f.title} onChange={(e) => set('title', e.target.value)} /></div>
          <div><label>Deskripsi singkat untuk Google (maks 155 karakter)</label><input maxLength={160} value={f.desc} onChange={(e) => set('desc', e.target.value)} /></div>
          <div><label>Isi artikel (pisahkan paragraf dengan baris kosong; awali baris dengan ## untuk subjudul)</label><textarea rows="12" value={f.body} onChange={(e) => set('body', e.target.value)} /></div>
          {fileInput()}
          <div className="acts"><button className="btn" onClick={savePost}>Terbitkan</button><button className="chip" onClick={() => setF(null)}>Batal</button></div>
        </div>
      ) : (<>
        <button className="btn" onClick={newPost}>+ Tulis Artikel</button>
        <div style={{ marginTop: 16 }}>{posts.map((p) => (
          <div className="row" key={p.id}><div className="i"><b>{p.title}</b><small>{String(p.date).slice(0, 10)}</small></div>
            <button className="btn s" onClick={() => { setFile(null); setF({ ...p }); }}>Edit</button>
            <button className="btn s d" onClick={() => remove('posts', p.id)}>Hapus</button></div>))}</div>
      </>))}

      {tab === 'pengaturan' && s && (
        <div className="fm">
          <div><label>Nama bisnis</label><input value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} /></div>
          <div className="r2">
            <div><label>No HP 1</label><input value={s.phone1} onChange={(e) => setS({ ...s, phone1: e.target.value })} /></div>
            <div><label>No HP 2</label><input value={s.phone2} onChange={(e) => setS({ ...s, phone2: e.target.value })} /></div>
            <div><label>No WhatsApp (tombol di halaman)</label><input value={s.wa} onChange={(e) => setS({ ...s, wa: e.target.value })} /></div>
          </div>
          <div><label>Alamat</label><textarea rows="2" value={s.address} onChange={(e) => setS({ ...s, address: e.target.value })} /></div>
          <div><label>Kata kunci peta (opsional, isi jika peta tidak pas, misalnya nama tempat + alamat)</label><input value={s.mapQuery || ''} onChange={(e) => setS({ ...s, mapQuery: e.target.value })} /></div>
          <div className="r2">
            <div><label>Instagram (username atau link)</label><input placeholder="contoh: sewamobilmedan" value={s.instagram || ''} onChange={(e) => setS({ ...s, instagram: e.target.value })} /></div>
            <div><label>TikTok (username atau link)</label><input placeholder="contoh: sewamobilmedan" value={s.tiktok || ''} onChange={(e) => setS({ ...s, tiktok: e.target.value })} /></div>
          </div>
          <div><label>Jenis mobil (pisahkan dengan koma)</label><input value={s.typesText} onChange={(e) => setS({ ...s, typesText: e.target.value })} /></div>
          <h4>Brand & SEO Google</h4>
          <div><label>Nama situs di Google (disarankan: Sewa Mobil Di Medan)</label><input value={s.siteName || ''} onChange={(e) => setS({ ...s, siteName: e.target.value })} /></div>
          <div><label>Judul beranda di Google<span className="cnt">{(s.homeTitle || '').length}/60</span></label><input maxLength={70} placeholder="Kosongkan untuk judul otomatis" value={s.homeTitle || ''} onChange={(e) => setS({ ...s, homeTitle: e.target.value })} /></div>
          <div><label>Deskripsi beranda di Google<span className="cnt">{(s.homeDesc || '').length}/155</span></label><textarea rows="2" maxLength={170} placeholder="Kosongkan untuk deskripsi otomatis" value={s.homeDesc || ''} onChange={(e) => setS({ ...s, homeDesc: e.target.value })} /></div>
          <div><label>Logo (persegi, latar transparan lebih baik; dipakai sebagai logo menu, ikon tab/favicon, dan logo di Google)</label>
            {s.logo && !logoFile && <div className="thumbs"><div className="th"><img src={s.logo} alt="" /></div></div>}
            <input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files[0])} />
            <label style={{ marginTop: 12 }}>Atau tempel link logo Cloudinary</label>
            <input placeholder="https://res.cloudinary.com/..." value={linkLogo} onChange={(e) => setLinkLogo(e.target.value)} />
            <button type="button" className="btn s" style={{ marginTop: 8 }} onClick={() => { try { const u = cleanLink(linkLogo); setLogoFile(null); setS({ ...s, logo: u }); setLinkLogo(''); setMsg(''); } catch (e) { setMsg(e.message); } }}>Pakai link logo ini</button>
            <p className="m">Klik Simpan Pengaturan setelahnya. Ikon tab dan logo di Google memakai logo ini.</p></div>
          <div><label>Gambar preview saat link dibagikan di WhatsApp/Facebook/Google (banner atau logo, disarankan mendatar)</label>
            <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0])} />
            {s.ogImage && !file && <p className="m">Gambar preview sudah ada. Pilih file baru atau tempel link untuk mengganti.</p>}
            <label style={{ marginTop: 12 }}>Atau tempel link gambar Cloudinary</label>
            <input placeholder="https://res.cloudinary.com/..." value={link} onChange={(e) => setLink(e.target.value)} />
            <button type="button" className="btn s" style={{ marginTop: 8 }} onClick={() => setOne((u) => { setFile(null); setS({ ...s, ogImage: u }); })}>Pakai link ini</button>
            <p className="m">{hint} Klik Simpan Pengaturan setelahnya.</p></div>
          {(s.logo || s.ogImage) && <div><label>Aset siap pakai untuk Google Ads (buka, lalu simpan gambar)</label><ul className="adlinks">
            {s.logo && <li><a href={cldUrl(s.logo, 'c_pad,w_1200,h_1200,b_white,f_png')} target="_blank" rel="noopener">Logo persegi 1:1 (1200 x 1200)</a></li>}
            {s.logo && <li><a href={cldUrl(s.logo, 'c_pad,w_1200,h_300,b_white,f_png')} target="_blank" rel="noopener">Logo lanskap 4:1 (1200 x 300)</a></li>}
            {s.ogImage && <li><a href={cldUrl(s.ogImage, 'c_fill,w_1200,h_628,f_jpg,q_auto')} target="_blank" rel="noopener">Gambar lanskap 1.91:1 (1200 x 628)</a></li>}
            {s.ogImage && <li><a href={cldUrl(s.ogImage, 'c_fill,w_1200,h_1200,f_jpg,q_auto')} target="_blank" rel="noopener">Gambar persegi 1:1 (1200 x 1200)</a></li>}
          </ul></div>}
          <button className="btn" onClick={saveSet}>Simpan Pengaturan</button>
        </div>
      )}
    </div>
  );
}
