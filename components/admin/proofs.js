'use client';
import { useEffect, useState } from 'react';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toCloud } from '@/lib/cloud';
import { bln } from '@/lib/utils';
import { Icon } from '@/components/icons';
import { Field, Head, Empty, Badge, Drawer, PhotoPicker, useSaver, ask } from './kit';

const KINDS = [['testimoni', 'Testimoni Pelanggan'], ['serah-terima', 'Foto Serah Terima']];
const today = () => new Date().toISOString().slice(0, 10);
const blank = (kind) => (kind === 'testimoni'
  ? { kind, name: '', detail: '', rating: 5, text: '', img: '', date: today(), hidden: false }
  : { kind, car: '', caption: '', img: '', date: today(), hidden: false });

// Social proof: testimoni pelanggan dan foto serah terima unit (koleksi 'proofs')
export default function ProofsPanel({ d, reload, notify, intent, clearIntent }) {
  const [kind, setKind] = useState('testimoni');
  const [f, setF] = useState(null);
  const [files, setFiles] = useState([]);
  const [busy, run] = useSaver(notify, reload);
  const items = (d.proofs || []).filter((p) => p.kind === kind).sort((a, b) => String(b.date || b.created).localeCompare(String(a.date || a.created)));
  const open = (p) => { setFiles([]); setF(p ? { ...blank(p.kind), ...p } : blank(kind)); };
  useEffect(() => {
    if (!intent) return;
    if (intent.kind) setKind(intent.kind);
    if (intent.action === 'new') setF(blank(intent.kind || kind));
    clearIntent();
  }, [intent]); // eslint-disable-line
  const set = (k, v) => setF({ ...f, [k]: v });
  const isT = f?.kind === 'testimoni';

  const save = async () => {
    const ok = await run(async () => {
      if (isT) {
        if (!f.name?.trim()) throw new Error('Nama pelanggan wajib diisi');
        if (!f.text?.trim() || f.text.trim().length < 15) throw new Error('Isi testimoni minimal 15 karakter');
      } else if (!f.img && !files[0]) throw new Error('Foto serah terima wajib ada');
      const img = files[0] ? await toCloud(files[0]) : f.img || '';
      const id = f.id || `${f.kind}-${Date.now().toString(36)}`;
      const base = { kind: f.kind, img, date: f.date || today(), hidden: !!f.hidden, created: f.created || new Date().toISOString() };
      await setDoc(doc(db, 'proofs', id), isT
        ? { ...base, name: f.name.trim(), detail: (f.detail || '').trim(), rating: Math.max(1, Math.min(5, Number(f.rating) || 5)), text: f.text.trim() }
        : { ...base, car: (f.car || '').trim(), caption: (f.caption || '').trim() });
    }, isT ? 'Testimoni tersimpan' : 'Foto serah terima tersimpan');
    if (ok) setF(null);
  };
  const del = async (p) => { if (await ask({ title: 'Hapus item ini?', text: 'Item akan hilang dari website.', ok: 'Hapus', danger: true })) run(() => deleteDoc(doc(db, 'proofs', p.id)), 'Item dihapus'); };
  const toggle = (p) => run(() => setDoc(doc(db, 'proofs', p.id), { ...p, id: undefined, hidden: !p.hidden }), p.hidden ? 'Ditampilkan di website' : 'Disembunyikan dari website');

  return (
    <>
      <Head title="Testimoni & Serah Terima" desc="Bukti sosial yang meyakinkan calon penyewa: ulasan pelanggan dan foto serah terima mobil.">
        <button className="ad-btn" onClick={() => open(null)}><Icon n="plus" size={17} />{kind === 'testimoni' ? 'Tambah testimoni' : 'Tambah foto serah terima'}</button>
      </Head>
      <div className="ad-seg wrap">{KINDS.map(([k, n]) => <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{n} ({(d.proofs || []).filter((p) => p.kind === k).length})</button>)}</div>
      <p className="ad-note">Hanya masukkan testimoni dan foto dari pelanggan yang sudah setuju. Untuk foto serah terima, samarkan plat nomor atau wajah bila perlu. Yang disembunyikan tidak tampil di website tapi tetap tersimpan.</p>
      {items.length ? (
        <div className="ad-grid">{items.map((p) => (
          <article className="ad-item" key={p.id}>
            {p.kind === 'serah-terima' && <div className="ad-im">{p.img ? <img src={p.img} alt="" /> : <Icon n="key" size={34} />}</div>}
            <div className="ad-ib">
              {p.kind === 'testimoni'
                ? <><h3>{p.name}</h3><p>{'★'.repeat(p.rating || 5)}{'☆'.repeat(5 - (p.rating || 5))} · {p.detail || bln(p.date)}</p><p className="ad-clamp">{p.text}</p></>
                : <><h3>{p.car || 'Serah terima unit'}</h3><p>{p.caption || 'Tanpa keterangan'}</p><p>{bln(p.date)}</p></>}
              <div className="ad-sts"><Badge ok={!p.hidden}>{p.hidden ? 'Disembunyikan' : 'Tampil'}</Badge></div>
            </div>
            <div className="ad-ia">
              <button className="ad-btn sm ghost" onClick={() => toggle(p)}>{p.hidden ? 'Tampilkan' : 'Sembunyikan'}</button>
              <button className="ad-btn sm ghost" onClick={() => open(p)}><Icon n="edit" size={15} />Edit</button>
              <button className="ad-btn sm danger" onClick={() => del(p)} aria-label="Hapus"><Icon n="trash" size={15} /></button>
            </div>
          </article>))}</div>
      ) : <Empty icon={kind === 'testimoni' ? 'star' : 'key'} title={kind === 'testimoni' ? 'Belum ada testimoni' : 'Belum ada foto serah terima'}
        text={kind === 'testimoni' ? 'Salin ulasan pelanggan dari WhatsApp atau Google, lalu tambahkan di sini.' : 'Unggah foto saat unit diserahkan ke pelanggan agar calon penyewa yakin unitnya nyata.'}>
        <button className="ad-btn" onClick={() => open(null)}>Tambah sekarang</button></Empty>}

      <Drawer open={!!f} title={f?.id ? 'Edit' : 'Tambah'} sub={isT ? 'Testimoni pelanggan' : 'Foto serah terima unit'} onClose={() => setF(null)}
        footer={<><button className="ad-btn ghost" onClick={() => setF(null)}>Batal</button><button className="ad-btn" onClick={save} disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button></>}>
        {f && <div className="ad-form">
          {isT ? <>
            <Field label="Nama pelanggan" hint="Disarankan nama depan atau inisial, misalnya Bapak Andi atau Ibu R."><input value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <Field label="Keterangan perjalanan (opsional)" hint="Contoh: Wisata Danau Toba, Innova Reborn"><input value={f.detail || ''} onChange={(e) => set('detail', e.target.value)} /></Field>
            <div className="ad-f"><span className="ad-l">Bintang</span>
              <div className="ad-seg" role="radiogroup" aria-label="Bintang">{[5, 4, 3, 2, 1].map((n) => <button type="button" role="radio" aria-checked={Number(f.rating) === n} key={n} className={Number(f.rating) === n ? 'on' : ''} onClick={() => set('rating', n)}>{n} ★</button>)}</div></div>
            <Field label="Isi testimoni" count={`${(f.text || '').length}/500`} hint="Tulis persis seperti dari pelanggan. Jangan diubah maknanya."><textarea rows="5" maxLength={500} value={f.text} onChange={(e) => set('text', e.target.value)} /></Field>
            <div className="ad-sec"><h4>Foto pelanggan (opsional)</h4><p>Foto profil kecil. Kosongkan jika pelanggan tidak ingin fotonya tampil.</p>
              <PhotoPicker imgs={f.img ? [f.img] : []} setImgs={(v) => set('img', v[0] || '')} files={files} setFiles={setFiles} max={1} onError={(m) => notify(m, 'err')} /></div>
          </> : <>
            <div className="ad-sec"><h4>Foto serah terima</h4><p>Foto saat kunci atau unit diserahkan ke pelanggan. Lanskap lebih baik.</p>
              <PhotoPicker imgs={f.img ? [f.img] : []} setImgs={(v) => set('img', v[0] || '')} files={files} setFiles={setFiles} max={1} onError={(m) => notify(m, 'err')} /></div>
            <Field label="Mobil" hint="Contoh: Toyota Innova Reborn"><input value={f.car || ''} onChange={(e) => set('car', e.target.value)} /></Field>
            <Field label="Keterangan singkat" hint="Contoh: Diserahkan kepada Bapak Andi untuk perjalanan ke Danau Toba"><input maxLength={140} value={f.caption || ''} onChange={(e) => set('caption', e.target.value)} /></Field>
          </>}
          <div className="ad-r2">
            <Field label="Tanggal"><input type="date" value={f.date || ''} onChange={(e) => set('date', e.target.value)} /></Field>
            <Field label="Status di website"><select value={f.hidden ? 'h' : 't'} onChange={(e) => set('hidden', e.target.value === 'h')}><option value="t">Tampilkan</option><option value="h">Sembunyikan</option></select></Field>
          </div>
        </div>}
      </Drawer>
    </>
  );
}
