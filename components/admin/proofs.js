'use client';
import { useEffect, useState } from 'react';
import { doc, setDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toCloud } from '@/lib/cloud';
import { bln, fmtScore, scoreOf } from '@/lib/utils';
import { SEED_REVIEWS } from '@/lib/seed-reviews';
import { Icon } from '@/components/icons';
import { Field, Head, Empty, Badge, Drawer, PhotoPicker, useSaver, ask } from './kit';

const KINDS = [['testimoni', 'Testimoni Pelanggan'], ['serah-terima', 'Foto Serah Terima']];
const SOURCES = ['', 'Traveloka', 'Google Maps', 'WhatsApp', 'Instagram', 'Website'];
const SEED_IDS = new Set(SEED_REVIEWS.map((x) => x.id));
const today = () => new Date().toISOString().slice(0, 10);
const blank = (kind) => (kind === 'testimoni'
  ? { kind, name: '', trip: '', car: '', score: '10', source: '', helpful: 0, text: '', img: '', date: today(), hidden: false }
  : { kind, car: '', caption: '', img: '', date: today(), hidden: false });
const num = (v) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };

// Social proof: testimoni pelanggan (skor 0-10, gaya marketplace) dan foto serah terima unit (koleksi 'proofs')
export default function ProofsPanel({ d, reload, notify, intent, clearIntent }) {
  const [kind, setKind] = useState('testimoni');
  const [f, setF] = useState(null);
  const [files, setFiles] = useState([]);
  const [busy, run] = useSaver(notify, reload);
  const all = d.proofs || [];
  const items = all.filter((p) => p.kind === kind && !p.removed).sort((a, b) => String(b.date || b.created).localeCompare(String(a.date || a.created)));
  const have = new Set(all.map((p) => p.id));
  const pending = SEED_REVIEWS.filter((x) => !have.has(x.id)).length;
  const open = (p) => {
    setFiles([]);
    setF(p ? { ...blank(p.kind), ...p, trip: p.trip || p.detail || '', score: String(scoreOf(p)).replace('.', ',') } : blank(kind));
  };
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
      let score = 10;
      if (isT) {
        if (!f.name?.trim()) throw new Error('Nama pelanggan wajib diisi');
        if (!f.text?.trim() || f.text.trim().length < 15) throw new Error('Isi testimoni minimal 15 karakter');
        score = num(f.score);
        if (!(score >= 0 && score <= 10)) throw new Error('Skor harus angka 0 sampai 10');
      } else if (!f.img && !files[0]) throw new Error('Foto serah terima wajib ada');
      const img = files[0] ? await toCloud(files[0]) : f.img || '';
      const id = f.id || `${f.kind}-${Date.now().toString(36)}`;
      const base = { kind: f.kind, img, date: f.date || today(), hidden: !!f.hidden, created: f.created || new Date().toISOString() };
      await setDoc(doc(db, 'proofs', id), isT
        ? { ...base, name: f.name.trim(), trip: (f.trip || '').trim(), car: (f.car || '').trim(), score: Math.round(score * 10) / 10, source: f.source || '', helpful: Math.max(0, Math.round(Number(f.helpful) || 0)), text: f.text.trim() }
        : { ...base, car: (f.car || '').trim(), caption: (f.caption || '').trim() });
    }, isT ? 'Testimoni tersimpan' : 'Foto serah terima tersimpan');
    if (ok) setF(null);
  };
  // Ulasan bawaan: dihapus = ditandai "removed" (jika dihapus total, ulasan bawaan akan muncul lagi)
  const del = async (p) => {
    if (!(await ask({ title: 'Hapus item ini?', text: 'Item akan hilang dari website.', ok: 'Hapus', danger: true }))) return;
    if (SEED_IDS.has(p.id)) run(() => setDoc(doc(db, 'proofs', p.id), { ...p, id: undefined, hidden: true, removed: true }), 'Item dihapus');
    else run(() => deleteDoc(doc(db, 'proofs', p.id)), 'Item dihapus');
  };
  const toggle = (p) => run(() => setDoc(doc(db, 'proofs', p.id), { ...p, id: undefined, hidden: !p.hidden }), p.hidden ? 'Ditampilkan di website' : 'Disembunyikan dari website');
  const importSeed = async () => {
    if (!(await ask({ title: `Impor ${pending} ulasan Traveloka?`, text: 'Ulasan akan disimpan ke database sehingga bisa diedit, disembunyikan, atau dihapus satu per satu. Tampilan website tidak berubah.', ok: 'Impor' }))) return;
    run(async () => {
      const b = writeBatch(db);
      SEED_REVIEWS.filter((x) => !have.has(x.id)).forEach((x) => b.set(doc(db, 'proofs', x.id), { ...x, id: undefined, hidden: false, created: new Date().toISOString() }));
      await b.commit();
    }, 'Ulasan Traveloka diimpor');
  };

  return (
    <>
      <Head title="Testimoni & Serah Terima" desc="Bukti sosial yang meyakinkan calon penyewa: ulasan pelanggan dan foto serah terima mobil.">
        <button className="ad-btn" onClick={() => open(null)}><Icon n="plus" size={17} />{kind === 'testimoni' ? 'Tambah testimoni' : 'Tambah foto serah terima'}</button>
      </Head>
      <div className="ad-seg wrap">{KINDS.map(([k, n]) => <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{n} ({all.filter((p) => p.kind === k && !p.removed).length})</button>)}</div>
      {kind === 'testimoni' && pending > 0 && (
        <div className="ad-banner">
          <p><b>{pending} ulasan Traveloka bawaan</b> sedang tampil di website, tetapi belum bisa diedit di sini. Impor ke database agar bisa disembunyikan atau diubah satu per satu. Ringkasan skor (9,7 dan sebagainya) diatur di Pengaturan Web &gt; Ulasan Marketplace.</p>
          <button className="ad-btn" onClick={importSeed} disabled={busy}>Impor ulasan Traveloka</button>
        </div>
      )}
      <p className="ad-note">Hanya masukkan testimoni dan foto yang asli dan sudah disetujui pelanggan. Salin teks apa adanya. Untuk foto serah terima, samarkan plat nomor atau wajah bila perlu. Yang disembunyikan tidak tampil di website tapi tetap tersimpan.</p>
      {items.length ? (
        <div className="ad-grid">{items.map((p) => (
          <article className="ad-item" key={p.id}>
            {p.kind === 'serah-terima' && <div className="ad-im">{p.img ? <img src={p.img} alt="" /> : <Icon n="key" size={34} />}</div>}
            <div className="ad-ib">
              {p.kind === 'testimoni'
                ? <><h3>{p.name}</h3><p>Skor {fmtScore(scoreOf(p))}/10 · {[p.source, p.car || p.trip || p.detail, bln(p.date)].filter(Boolean).join(' · ')}</p><p className="ad-clamp">{p.text}</p></>
                : <><h3>{p.car || 'Serah terima unit'}</h3><p>{p.caption || 'Tanpa keterangan'}</p><p>{bln(p.date)}</p></>}
              <div className="ad-sts"><Badge ok={!p.hidden}>{p.hidden ? 'Disembunyikan' : 'Tampil'}</Badge></div>
            </div>
            <div className="ad-ia">
              <button className="ad-btn sm ghost" onClick={() => toggle(p)}>{p.hidden ? 'Tampilkan' : 'Sembunyikan'}</button>
              <button className="ad-btn sm ghost" onClick={() => open(p)}><Icon n="edit" size={15} />Edit</button>
              <button className="ad-btn sm danger" onClick={() => del(p)} aria-label="Hapus"><Icon n="trash" size={15} /></button>
            </div>
          </article>))}</div>
      ) : <Empty icon={kind === 'testimoni' ? 'star' : 'key'} title={kind === 'testimoni' ? 'Belum ada testimoni di database' : 'Belum ada foto serah terima'}
        text={kind === 'testimoni' ? 'Impor ulasan Traveloka di atas, atau tambahkan ulasan pelanggan secara manual.' : 'Unggah foto saat unit diserahkan ke pelanggan agar calon penyewa yakin unitnya nyata.'}>
        <button className="ad-btn" onClick={() => open(null)}>Tambah sekarang</button></Empty>}

      <Drawer open={!!f} title={f?.id ? 'Edit' : 'Tambah'} sub={isT ? 'Testimoni pelanggan' : 'Foto serah terima unit'} onClose={() => setF(null)}
        footer={<><button className="ad-btn ghost" onClick={() => setF(null)}>Batal</button><button className="ad-btn" onClick={save} disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button></>}>
        {f && <div className="ad-form">
          {isT ? <>
            <Field label="Nama pelanggan" hint="Seperti tampil di sumbernya, misalnya Risdiansyah P. atau R***d."><input value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <div className="ad-r2">
              <Field label="Jenis perjalanan (opsional)" hint="Contoh: Bisnis dengan teman"><input value={f.trip || ''} onChange={(e) => set('trip', e.target.value)} /></Field>
              <Field label="Mobil (opsional)" hint="Contoh: Toyota Innova Reborn"><input value={f.car || ''} onChange={(e) => set('car', e.target.value)} /></Field>
            </div>
            <div className="ad-r2">
              <Field label="Skor (0 - 10)" hint="Salin persis dari sumbernya, misalnya 9,5."><input inputMode="decimal" value={f.score} onChange={(e) => set('score', e.target.value)} /></Field>
              <Field label="Sumber"><select value={f.source || ''} onChange={(e) => set('source', e.target.value)}>{SOURCES.map((x) => <option key={x} value={x}>{x || 'Tidak ditampilkan'}</option>)}</select></Field>
            </div>
            <Field label="Isi testimoni" count={`${(f.text || '').length}/600`} hint="Tulis persis seperti dari pelanggan. Jangan diubah maknanya."><textarea rows="5" maxLength={600} value={f.text} onChange={(e) => set('text', e.target.value)} /></Field>
            <Field label="Orang yang merasa terbantu (opsional)"><input inputMode="numeric" value={f.helpful || 0} onChange={(e) => set('helpful', e.target.value)} /></Field>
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
