'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toCloud, uploadVideo, MAX_VIDEO_MB } from '@/lib/cloud';
import { tgl, waLink } from '@/lib/utils';
import { THEMES, MODES, CTA_TYPES, PRESETS, celStatus, todayWib, safeHref, imageSrc, videoPoster } from '@/lib/celebration';
import { CelebrationBanner } from '@/components/Celebration';
import { Icon } from '@/components/icons';
import { Field, Head, Empty, Badge, Drawer, PhotoPicker, useSaver, ask } from './kit';

const blank = () => ({ title: '', greeting: '', kind: 'image', media: '', icon: '', theme: 'umum', mode: 'both', cta: { type: 'none', text: '', url: '' }, start: '', end: '', on: true });
const CTA_TEXT = { wa: 'Chat WhatsApp', armada: 'Lihat Armada', tour: 'Lihat Paket Tour' };
const STATUS = { tampil: 'Sedang tampil', terjadwal: 'Terjadwal', berakhir: 'Berakhir', nonaktif: 'Nonaktif' };
const shiftYear = (d, n) => (d ? String(Number(d.slice(0, 4)) + n) + d.slice(4) : d);

// Pilih video: seret & lepas atau pilih dari komputer, diunggah langsung dengan indikator progres
function VideoPicker({ url, setUrl, onError, onBusy }) {
  const [pct, setPct] = useState(null);
  const [drag, setDrag] = useState(false);
  const [link, setLink] = useState('');
  const job = useRef(null);
  const pick = async (file) => {
    if (!file) return;
    if (!/^video\//.test(file.type) && !/\.(mp4|webm|mov)$/i.test(file.name)) { onError('Pilih berkas video MP4, WebM, atau MOV'); return; }
    setPct(0); onBusy(true);
    job.current = uploadVideo(file, setPct);
    try { setUrl(await job.current.promise); }
    catch (e) { if (e.message !== 'Unggah dibatalkan') onError(e.message); }
    finally { setPct(null); onBusy(false); job.current = null; }
  };
  const addLink = () => {
    try {
      const u = new URL(link.trim());
      if (u.protocol !== 'https:' || !/(^|\.)cloudinary\.com$/.test(u.hostname) || !u.pathname.includes('/video/upload/')) throw new Error();
      setUrl(u.toString()); setLink('');
    } catch (e) { onError('Gunakan link video Cloudinary, contoh: https://res.cloudinary.com/namaanda/video/upload/...'); }
  };
  if (pct !== null) {
    return (
      <div className="ad-vp">
        <div className="ad-vp-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
        <p>Mengunggah video… <b>{pct}%</b> <small>Jangan tutup halaman ini.</small></p>
        <button type="button" className="ad-btn sm ghost" onClick={() => job.current?.abort()}>Batalkan</button>
      </div>
    );
  }
  if (url) {
    return (
      <div className="ad-vp">
        <video src={url} poster={videoPoster(url, 640) || undefined} controls muted playsInline preload="metadata" />
        <div className="ad-vp-a">
          <label className="ad-btn sm ghost"><input type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" hidden onChange={(e) => { pick(e.target.files[0]); e.target.value = ''; }} />Ganti video</label>
          <button type="button" className="ad-btn sm danger" onClick={() => setUrl('')}><Icon n="trash" size={15} />Hapus</button>
        </div>
      </div>
    );
  }
  return (
    <div className="ad-vp">
      <label className={`ad-vp-drop${drag ? ' on' : ''}`} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}>
        <input type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" hidden onChange={(e) => { pick(e.target.files[0]); e.target.value = ''; }} />
        <Icon n="plus" size={24} /><b>Pilih video atau seret ke sini</b>
        <small>MP4, WebM, atau MOV. Maksimal {MAX_VIDEO_MB} MB. Disarankan 10-30 detik.</small>
      </label>
      <div className="ad-lk">
        <input placeholder="Atau tempel link video Cloudinary" value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addLink()} />
        <button type="button" className="ad-btn sm" onClick={addLink}>Tambah link</button>
      </div>
    </div>
  );
}

// Perayaan & promo: foto atau video yang tampil di beranda sesuai jadwal (disimpan di settings/celebrations)
export default function CelebrationsPanel({ d, reload, notify, intent, clearIntent }) {
  const items = d.celeb || [];
  const [f, setF] = useState(null);
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [busy, run] = useSaver(notify, reload);
  const today = todayWib();
  const blobUrl = useMemo(() => (files[0] ? URL.createObjectURL(files[0]) : ''), [files]);
  useEffect(() => () => { if (blobUrl) URL.revokeObjectURL(blobUrl); }, [blobUrl]);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const open = (c) => { setFiles([]); setF(c ? { ...blank(), ...c, cta: { ...blank().cta, ...(c.cta || {}) } } : blank()); };
  useEffect(() => {
    if (!intent) return;
    if (intent.action === 'new') open(null);
    clearIntent();
  }, [intent]); // eslint-disable-line

  const preset = (p) => {
    const now = new Date(); const y = now.getFullYear();
    let { start, end } = p;
    if (end && end < today) { start = shiftYear(start, 1); end = shiftYear(end, 1); }
    setF((x) => ({ ...x, title: p.title, greeting: p.greeting, icon: p.icon, theme: p.theme, start, end, presetKey: p.key, year: y }));
  };

  const persist = (next, ok) => run(() => setDoc(doc(db, 'settings', 'celebrations'), { items: next }), ok);
  const save = async () => {
    const ok = await run(async () => {
      if (!f.title.trim()) throw new Error('Judul ucapan wajib diisi');
      if (f.kind === 'image' ? !(f.media || files[0]) : !f.media) throw new Error(f.kind === 'image' ? 'Foto wajib diunggah' : 'Video wajib diunggah');
      if (f.start && f.end && f.end < f.start) throw new Error('Tanggal selesai tidak boleh sebelum tanggal mulai');
      const cta = { type: f.cta.type, text: (f.cta.text || '').trim(), url: (f.cta.url || '').trim() };
      if (cta.type !== 'none') {
        if (!cta.text) throw new Error('Isi tulisan pada tombol, atau pilih "Tanpa tombol"');
        if (cta.type === 'custom' && !safeHref(cta.url)) throw new Error('Link tombol harus diawali / (halaman di website ini) atau https://');
      } else { cta.text = ''; cta.url = ''; }
      const media = f.kind === 'image' && files[0] ? await toCloud(files[0]) : f.media;
      const id = f.id || `cel-${Date.now().toString(36)}`;
      const item = { id, title: f.title.trim(), greeting: (f.greeting || '').trim(), kind: f.kind, media, icon: (f.icon || '').trim().slice(0, 4), theme: f.theme, mode: f.mode, cta, start: f.start || '', end: f.end || '', on: f.on !== false, created: f.created || new Date().toISOString() };
      const next = items.some((x) => x.id === id) ? items.map((x) => (x.id === id ? item : x)) : [item, ...items];
      await setDoc(doc(db, 'settings', 'celebrations'), { items: next });
    }, 'Perayaan tersimpan');
    if (ok) setF(null);
  };
  const toggle = (c) => persist(items.map((x) => (x.id === c.id ? { ...x, on: x.on === false } : x)), c.on === false ? 'Perayaan diaktifkan' : 'Perayaan dinonaktifkan');
  const del = async (c) => {
    if (!(await ask({ title: 'Hapus perayaan ini?', text: 'Perayaan akan hilang dari beranda. Foto atau video di Cloudinary tidak ikut terhapus.', ok: 'Hapus', danger: true }))) return;
    persist(items.filter((x) => x.id !== c.id), 'Perayaan dihapus');
  };

  const shown = items.filter((c) => celStatus(c, today) === 'tampil' && c.media).sort((a, b) => String(b.start || '').localeCompare(String(a.start || '')) || String(b.created || '').localeCompare(String(a.created || '')));
  const sorted = [...items].sort((a, b) => String(b.created || '').localeCompare(String(a.created || '')));
  const pv = f && (f.media || files[0]) ? { ...f, media: f.kind === 'image' && blobUrl ? blobUrl : f.media } : null;
  const cta = f && f.cta.type !== 'none' && f.cta.text ? { text: f.cta.text, href: f.cta.type === 'wa' ? waLink(d.s, 'Halo') : f.cta.type === 'armada' ? '/armada' : f.cta.type === 'tour' ? '/layanan/tour-sumatera' : safeHref(f.cta.url) || '#', ext: false } : null;
  const year = new Date().getFullYear();

  return (
    <>
      <Head title="Perayaan & Promo" desc="Pasang foto atau video ucapan (Natal, Imlek, Ramadan, dan lainnya) yang tampil otomatis di beranda sesuai tanggal yang Anda atur.">
        <button className="ad-btn" onClick={() => open(null)}><Icon n="plus" size={17} />Tambah perayaan</button>
      </Head>

      {shown.length > 0 && (
        <div className="ad-banner ok">
          <p><b>Sedang tampil di beranda:</b> {shown[0].icon} {shown[0].title}{shown[0].end ? ` (sampai ${tgl(shown[0].end)})` : ''}.
            {shown.length > 1 && <> Ada {shown.length} perayaan yang jadwalnya bertepatan; hanya yang mulainya paling baru yang tampil.</>}</p>
          <a className="ad-btn ghost" href="/?perayaan=1" target="_blank" rel="noopener">Lihat di website</a>
        </div>
      )}
      <p className="ad-note">Perayaan muncul dan hilang sendiri sesuai tanggal mulai dan selesai (waktu Medan/WIB), jadi tidak perlu diubah manual setiap hari. Perubahan tampil di website dalam sekitar 1 menit. Popup hanya muncul sekali per hari untuk setiap pengunjung. Tambahkan <b>?perayaan=1</b> di akhir alamat beranda untuk mencobanya kapan saja.</p>

      {sorted.length ? (
        <div className="ad-grid">{sorted.map((c) => {
          const st = celStatus(c, today);
          return (
            <article className="ad-item" key={c.id}>
              <div className="ad-im">
                {c.media ? <img src={c.kind === 'video' ? videoPoster(c.media, 520) : imageSrc(c.media, 520)} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} /> : <Icon n="img" size={34} />}
                {c.kind === 'video' && <span className="ad-play" aria-hidden="true">▶ Video</span>}
              </div>
              <div className="ad-ib">
                <h3>{c.icon} {c.title}</h3>
                <p>{c.start || c.end ? `${c.start ? tgl(c.start) : 'Sekarang'} – ${c.end ? tgl(c.end) : 'tanpa batas'}` : 'Tanpa jadwal (tampil terus selama aktif)'}</p>
                <p>{MODES.find((m) => m[0] === c.mode)?.[1] || 'Banner dan popup'}</p>
                <div className="ad-sts"><Badge ok={st === 'tampil' || st === 'terjadwal'}>{STATUS[st]}</Badge></div>
              </div>
              <div className="ad-ia">
                <button className="ad-btn sm ghost" onClick={() => toggle(c)}>{c.on === false ? 'Aktifkan' : 'Nonaktifkan'}</button>
                <button className="ad-btn sm ghost" onClick={() => open(c)}><Icon n="edit" size={15} />Edit</button>
                <button className="ad-btn sm danger" onClick={() => del(c)} aria-label="Hapus"><Icon n="trash" size={15} /></button>
              </div>
            </article>
          );
        })}</div>
      ) : (
        <Empty icon="spark" title="Belum ada perayaan" text="Pilih salah satu perayaan di bawah untuk mulai dengan ucapan yang sudah disiapkan, lalu unggah foto atau videonya.">
          <div className="ad-presets">{PRESETS(year).map((p) => <button key={p.key} className="ad-btn sm ghost" onClick={() => { open(null); setTimeout(() => preset(p), 0); }}>{p.icon} {p.label}</button>)}</div>
        </Empty>
      )}

      <Drawer open={!!f} wide title={f?.id ? 'Edit perayaan' : 'Tambah perayaan'} sub="Foto atau video ucapan di beranda" onClose={() => !uploading && setF(null)}
        footer={<><button className="ad-btn ghost" onClick={() => setF(null)} disabled={uploading}>Batal</button><button className="ad-btn" onClick={save} disabled={busy || uploading}>{uploading ? 'Menunggu unggahan…' : busy ? 'Menyimpan…' : 'Simpan'}</button></>}>
        {f && <div className="ad-form">
          {!f.id && (
            <div className="ad-sec"><h4>Mulai cepat</h4><p>Pilih perayaan untuk mengisi ucapan, warna, dan tanggal otomatis. Semuanya masih bisa Anda ubah.</p>
              <div className="ad-presets">{PRESETS(year).map((p) => <button type="button" key={p.key} className={`ad-btn sm ${f.presetKey === p.key ? '' : 'ghost'}`} onClick={() => preset(p)}>{p.icon} {p.label}</button>)}</div>
              {f.presetKey && ['imlek', 'ramadan', 'idulfitri', 'iduladha'].includes(f.presetKey) && <small>Tanggal hari raya ini berbeda tiap tahun, jadi silakan isi tanggal tampilnya di bagian Jadwal.</small>}
            </div>
          )}
          <div className="ad-r2">
            <Field label="Judul ucapan" count={`${f.title.length}/70`}><input maxLength={70} value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Contoh: Selamat Hari Natal" /></Field>
            <Field label="Ikon (opsional)" hint="Satu emoji kecil di atas judul."><input maxLength={4} value={f.icon || ''} onChange={(e) => set('icon', e.target.value)} placeholder="🎄" /></Field>
          </div>
          <Field label="Ucapan atau isi promo (opsional)" count={`${(f.greeting || '').length}/300`}><textarea rows="4" maxLength={300} value={f.greeting || ''} onChange={(e) => set('greeting', e.target.value)} /></Field>

          <div className="ad-sec"><h4>Foto atau video</h4>
            <div className="ad-seg"><button type="button" className={f.kind === 'image' ? 'on' : ''} onClick={() => setF({ ...f, kind: 'image', media: '' })}>Foto</button><button type="button" className={f.kind === 'video' ? 'on' : ''} onClick={() => { setFiles([]); setF({ ...f, kind: 'video', media: '' }); }}>Video</button></div>
            {f.kind === 'image'
              ? <PhotoPicker imgs={f.media ? [f.media] : []} setImgs={(v) => set('media', v[0] || '')} files={files} setFiles={setFiles} max={1} onError={(m) => notify(m, 'err')} hint="Foto lanskap 16:9 paling pas. Poster tegak juga aman, tidak akan terpotong. Maksimal 10 MB." />
              : <VideoPicker url={f.media} setUrl={(v) => set('media', v)} onError={(m) => notify(m, 'err')} onBusy={setUploading} />}
          </div>

          <div className="ad-sec"><h4>Tombol (opsional)</h4>
            <div className="ad-r2">
              <Field label="Tujuan tombol"><select value={f.cta.type} onChange={(e) => setF({ ...f, cta: { ...f.cta, type: e.target.value, text: f.cta.text || CTA_TEXT[e.target.value] || '' } })}>{CTA_TYPES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Field>
              {f.cta.type !== 'none' && <Field label="Tulisan pada tombol"><input maxLength={30} value={f.cta.text} onChange={(e) => setF({ ...f, cta: { ...f.cta, text: e.target.value } })} /></Field>}
            </div>
            {f.cta.type === 'custom' && <Field label="Link tombol" hint="Halaman di website ini diawali /, contoh /layanan/car-wedding. Website lain diawali https://."><input value={f.cta.url} onChange={(e) => setF({ ...f, cta: { ...f.cta, url: e.target.value } })} placeholder="/armada" /></Field>}
          </div>

          <div className="ad-sec"><h4>Tampilan dan jadwal</h4>
            <div className="ad-r2">
              <Field label="Cara tampil"><select value={f.mode} onChange={(e) => set('mode', e.target.value)}>{MODES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Field>
              <Field label="Warna tema"><select value={f.theme} onChange={(e) => set('theme', e.target.value)}>{THEMES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Field>
            </div>
            <div className="ad-r2">
              <Field label="Mulai tampil" hint="Kosongkan agar langsung tampil."><input type="date" value={f.start || ''} onChange={(e) => set('start', e.target.value)} /></Field>
              <Field label="Selesai tampil" hint="Kosongkan agar tampil terus. Tampil sampai akhir hari ini."><input type="date" value={f.end || ''} onChange={(e) => set('end', e.target.value)} /></Field>
            </div>
            <Field label="Status"><select value={f.on === false ? 'off' : 'on'} onChange={(e) => set('on', e.target.value === 'on')}><option value="on">Aktif (tampil sesuai jadwal)</option><option value="off">Nonaktif (disembunyikan)</option></select></Field>
          </div>

          {pv && <div className="ad-sec"><h4>Pratinjau</h4><p>Tampilan banner di beranda (di komputer, teks berada di samping foto).</p>
            <div className="ad-cpv"><CelebrationBanner c={{ ...pv, cta }} /></div></div>}
        </div>}
      </Drawer>
    </>
  );
}
