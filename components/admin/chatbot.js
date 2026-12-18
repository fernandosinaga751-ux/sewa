'use client';
import { useEffect, useMemo, useState } from 'react';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { buildAutoKb, buildIndex, answer, rank, THRESH, STARTER } from '@/lib/chatbot';
import { safeHref } from '@/lib/celebration';
import { Rich } from '@/components/ChatWidget';
import { Icon } from '@/components/icons';
import { Field, Head, Empty, Badge, Drawer, useSaver, ask } from './kit';

const blank = () => ({ q: '', kwText: '', a: '', cta: { type: 'none', text: '', url: '', msg: '' }, quick: false, label: '', on: true });
const CTA = [['none', 'Tanpa tombol'], ['wa', 'Chat WhatsApp'], ['link', 'Link halaman']];
const kwOf = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 20).map((x) => x.slice(0, 80));

// Chat otomatis: tanya-jawab buatan admin (disimpan di settings/chatbot) + jawaban otomatis dari data website
export default function ChatbotPanel({ d, reload, notify, intent, clearIntent }) {
  const bot = d.bot || { on: true, name: 'Asisten Virtual', welcome: '', fallback: '', entries: [] };
  const entries = bot.entries || [];
  const logs = d.chatlogs || [];
  const [tab, setTab] = useState('qa');
  const [f, setF] = useState(null);
  const [fromLog, setFromLog] = useState('');
  const [q, setQ] = useState('');
  const [tq, setTq] = useState('');
  const [set, setSet] = useState(null);
  const [busy, run] = useSaver(notify, reload);
  const auto = useMemo(() => buildAutoKb({ cars: d.cars || [], units: d.units || [], posts: d.posts || [], s: d.s || {} }), [d.cars, d.units, d.posts, d.s]);
  const ix = useMemo(() => buildIndex([...entries.filter((e) => e.on !== false), ...auto]), [entries, auto]);

  const open = (e, log) => {
    setFromLog(log || '');
    setF(e ? { ...blank(), ...e, kwText: (e.kw || []).join('\n'), cta: { ...blank().cta, ...(e.cta || {}) } } : blank());
  };
  useEffect(() => {
    if (!intent) return;
    if (intent.action === 'new') { setTab('qa'); open(null); }
    clearIntent();
  }, [intent]); // eslint-disable-line

  const persist = (patch, ok) => run(() => setDoc(doc(db, 'settings', 'chatbot'), { on: bot.on !== false, name: bot.name || 'Asisten Virtual', welcome: bot.welcome || '', fallback: bot.fallback || '', entries, ...patch }), ok);

  const save = async () => {
    const done = await run(async () => {
      if ((f.q || '').trim().length < 3) throw new Error('Pertanyaan minimal 3 huruf');
      if (!(f.a || '').trim()) throw new Error('Jawaban wajib diisi');
      const cta = { type: f.cta.type, text: (f.cta.text || '').trim(), url: (f.cta.url || '').trim(), msg: (f.cta.msg || '').trim() };
      if (cta.type !== 'none') {
        if (!cta.text) throw new Error('Isi tulisan pada tombol, atau pilih "Tanpa tombol"');
        if (cta.type === 'link' && !safeHref(cta.url)) throw new Error('Link tombol harus diawali / (halaman di website ini) atau https://');
      }
      const item = { id: f.id || `qa-${Date.now().toString(36)}`, q: f.q.trim(), kw: kwOf(f.kwText), a: f.a.trim(), cta, quick: !!f.quick, label: (f.label || '').trim().slice(0, 30), on: f.on !== false };
      const next = entries.some((x) => x.id === item.id) ? entries.map((x) => (x.id === item.id ? item : x)) : [item, ...entries];
      await setDoc(doc(db, 'settings', 'chatbot'), { on: bot.on !== false, name: bot.name || 'Asisten Virtual', welcome: bot.welcome || '', fallback: bot.fallback || '', entries: next });
      if (fromLog) { try { await deleteDoc(doc(db, 'chatlogs', fromLog)); } catch (e) { /* abaikan */ } }
    }, 'Tanya-jawab tersimpan');
    if (done) { setF(null); setFromLog(''); }
  };
  const toggle = (e) => persist({ entries: entries.map((x) => (x.id === e.id ? { ...x, on: x.on === false } : x)) }, e.on === false ? 'Diaktifkan' : 'Dinonaktifkan');
  const del = async (e) => {
    if (!(await ask({ title: 'Hapus tanya-jawab ini?', text: e.q, ok: 'Hapus', danger: true }))) return;
    persist({ entries: entries.filter((x) => x.id !== e.id) }, 'Dihapus');
  };
  const starter = async () => {
    if (!(await ask({ title: 'Tambah contoh tanya-jawab?', text: `${STARTER.length} contoh pertanyaan umum ditambahkan dalam keadaan NONAKTIF. Isi bagian [dalam kurung] sesuai aturan usaha Anda, lalu aktifkan satu per satu.`, ok: 'Tambahkan' }))) return;
    const have = new Set(entries.map((e) => e.q));
    const add = STARTER.filter(([qq]) => !have.has(qq)).map(([qq, kw, a], i) => ({ id: `qa-s${Date.now().toString(36)}${i}`, q: qq, kw: kw.split('\n'), a, cta: { type: 'none', text: '', url: '', msg: '' }, quick: false, label: '', on: false }));
    persist({ entries: [...entries, ...add] }, `${add.length} contoh ditambahkan (nonaktif)`);
  };
  const delLog = async (l) => { try { await deleteDoc(doc(db, 'chatlogs', l.id)); await reload(); } catch (e) { notify('Gagal menghapus', 'err'); } };

  const list = entries.filter((e) => !q || `${e.q} ${(e.kw || []).join(' ')} ${e.a}`.toLowerCase().includes(q.toLowerCase()));
  const sortedLogs = [...logs].sort((a, b) => (b.n || 1) - (a.n || 1) || String(b.t).localeCompare(String(a.t)));

  const test = tq.trim().length >= 2 ? { r: answer(ix, tq, { brand: d.s?.siteName }), top: rank(ix, tq, 5) } : null;

  return (
    <>
      <Head title="Chat Otomatis" desc="Asisten di website yang menjawab pertanyaan pengunjung dari database Anda: tanya-jawab buatan Anda dan data mobil, harga, serta paket tour.">
        <button className="ad-btn" onClick={() => open(null)}><Icon n="plus" size={17} />Tambah tanya-jawab</button>
      </Head>

      <div className={`ad-banner ${bot.on !== false ? 'ok' : ''}`}>
        <p><b>{bot.on !== false ? 'Chat otomatis aktif di website.' : 'Chat otomatis sedang dimatikan.'}</b> Selain tanya-jawab buatan Anda, bot otomatis menjawab dari data: <b>{(d.cars || []).length} mobil</b>, <b>{(d.units || []).filter((u) => u.service === 'tour-sumatera').length} paket tour</b>, kontak, alamat, dan jam buka. Data itu selalu mengikuti perubahan terbaru.</p>
        <button className="ad-btn ghost" onClick={() => setTab('set')}>Pengaturan</button>
      </div>

      <div className="ad-seg ad-seg-tabs">
        {[['qa', `Tanya-jawab (${entries.length})`], ['unanswered', `Belum terjawab${logs.length ? ` (${logs.length})` : ''}`], ['test', 'Uji chat'], ['set', 'Pengaturan']].map(([k, n]) => <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{n}</button>)}
      </div>

      {tab === 'qa' && (
        <>
          <p className="ad-note">Tambahkan pertanyaan yang sering ditanyakan pelanggan beserta jawabannya. Isi <b>variasi pertanyaan</b> (cara lain orang menanyakan hal yang sama) agar bot lebih sering menemukan jawabannya. Cek hasilnya di tab <b>Uji chat</b>.</p>
          {entries.length > 0 && <div className="ad-search"><input placeholder="Cari tanya-jawab…" value={q} onChange={(e) => setQ(e.target.value)} /></div>}
          {list.length ? (
            <div className="ad-qalist">{list.map((e) => (
              <article className="ad-qa" key={e.id}>
                <div className="ad-qa-b">
                  <h3>{e.q}</h3>
                  <p>{e.a.replace(/\*\*/g, '').replace(/\n+/g, ' ').slice(0, 150)}{e.a.length > 150 ? '…' : ''}</p>
                  <div className="ad-sts"><Badge ok={e.on !== false}>{e.on === false ? 'Nonaktif' : 'Aktif'}</Badge>{e.quick && <Badge ok>Pertanyaan cepat</Badge>}{e.cta && e.cta.type !== 'none' && <Badge ok>Tombol</Badge>}</div>
                </div>
                <div className="ad-ia">
                  <button className="ad-btn sm ghost" onClick={() => toggle(e)}>{e.on === false ? 'Aktifkan' : 'Nonaktifkan'}</button>
                  <button className="ad-btn sm ghost" onClick={() => open(e)}><Icon n="edit" size={15} />Edit</button>
                  <button className="ad-btn sm danger" onClick={() => del(e)} aria-label="Hapus"><Icon n="trash" size={15} /></button>
                </div>
              </article>
            ))}</div>
          ) : (
            <Empty icon="chat" title={entries.length ? 'Tidak ada yang cocok' : 'Belum ada tanya-jawab buatan Anda'} text={entries.length ? 'Coba kata kunci lain.' : 'Bot sudah bisa menjawab soal mobil, harga, paket tour, kontak, dan jam buka. Tambahkan tanya-jawab untuk aturan usaha Anda, misalnya DP, syarat sewa, atau pembatalan.'}>
              <button className="ad-btn ghost" onClick={starter}><Icon n="spark" size={16} />Tambah contoh tanya-jawab (nonaktif)</button>
            </Empty>
          )}
          {entries.length > 0 && <div className="ad-foot-act"><button className="ad-btn sm ghost" onClick={starter}><Icon n="spark" size={15} />Tambah contoh tanya-jawab (nonaktif)</button></div>}
        </>
      )}

      {tab === 'unanswered' && (
        <>
          <p className="ad-note">Pertanyaan pengunjung yang belum bisa dijawab bot tercatat di sini, diurutkan dari yang paling sering ditanyakan. Klik <b>Jawab</b> untuk membuat tanya-jawabnya; setelah disimpan, catatannya otomatis hilang dari daftar ini.</p>
          {d.chatlogsErr && (
            <div className="ad-banner"><p><b>Pencatatan belum aktif.</b> Tempel aturan <code>chatlogs</code> dari file <code>firestore.rules</code> proyek ini ke Firebase Console &gt; Firestore &gt; Rules, lalu klik Publish. Selama belum, bot tetap berjalan, hanya pertanyaan yang belum terjawab tidak tersimpan (pengunjung tetap diarahkan ke WhatsApp).</p></div>
          )}
          {sortedLogs.length ? (
            <div className="ad-qalist">{sortedLogs.map((l) => (
              <article className="ad-qa" key={l.id}>
                <div className="ad-qa-b"><h3>{l.q}</h3><p>{l.n > 1 ? `Ditanyakan ${l.n} kali` : 'Ditanyakan 1 kali'} · terakhir {l.t ? new Date(l.t).toLocaleDateString('id-ID', { dateStyle: 'medium' }) : '-'}</p></div>
                <div className="ad-ia">
                  <button className="ad-btn sm" onClick={() => { setTab('qa'); open({ ...blank(), q: l.q }, l.id); }}>Jawab</button>
                  <button className="ad-btn sm danger" onClick={() => delLog(l)} aria-label="Hapus"><Icon n="trash" size={15} /></button>
                </div>
              </article>
            ))}</div>
          ) : !d.chatlogsErr && <Empty icon="check" title="Tidak ada pertanyaan yang tertunda" text="Semua pertanyaan pengunjung sejauh ini bisa dijawab bot." />}
        </>
      )}

      {tab === 'test' && (
        <>
          <p className="ad-note">Ketik pertanyaan seperti yang akan diketik pengunjung. Anda akan melihat jawaban yang tampil dan skor kecocokannya. Hanya tanya-jawab yang <b>aktif</b> yang ikut diuji. Skor di atas {Math.round(THRESH.answer * 100)}% dijawab langsung, {Math.round(THRESH.suggest * 100)}-{Math.round(THRESH.answer * 100)}% bot menawarkan pilihan.</p>
          <Field label="Pertanyaan uji"><input value={tq} onChange={(e) => setTq(e.target.value)} placeholder="Contoh: berapa harga sewa innova sehari?" /></Field>
          {test && (
            <div className="ad-test">
              <div className="cb-m bot ad-test-b">
                {test.r.kind === 'answer' && <>{test.r.unknown && test.r.unknown.length > 0 && <p><small>Kata yang tidak dikenal bot: <b>{test.r.unknown.join(', ')}</b>. Pengunjung akan melihat catatan "belum punya info khusus" dan pertanyaan ini dicatat di tab Belum terjawab.</small></p>}<Rich text={test.r.entry.a} /></>}
                {test.r.kind === 'small' && <p>{test.r.reply}</p>}
                {test.r.kind === 'suggest' && <><p>Saya belum yakin dengan maksud Anda. Apakah salah satu ini?</p><ul>{test.r.options.map((o) => <li key={o.id}>{o.q}</li>)}</ul></>}
                {test.r.kind === 'none' && <p><b>Tidak ada jawaban.</b> Pengunjung akan diarahkan ke WhatsApp dan pertanyaan ini tercatat di tab "Belum terjawab". Tambahkan tanya-jawabnya agar bisa dijawab.</p>}
              </div>
              <h4>Kandidat teratas</h4>
              <table className="ad-tbl"><thead><tr><th>Pertanyaan</th><th>Sumber</th><th>Skor</th></tr></thead><tbody>
                {test.top.map((t, i) => (
                  <tr key={t.entry.id}><td>{i === 0 && test.r.kind === 'answer' ? <b>{t.entry.q}</b> : t.entry.q}</td><td>{t.manual ? 'Buatan Anda' : 'Otomatis'}</td><td><Badge ok={t.score >= THRESH.answer}>{Math.round(t.score * 100)}%</Badge></td></tr>
                ))}
                {!test.top.length && <tr><td colSpan="3">Tidak ada kata yang cocok.</td></tr>}
              </tbody></table>
            </div>
          )}
        </>
      )}

      {tab === 'set' && (() => {
        const v = set || { on: bot.on !== false, name: bot.name || '', welcome: bot.welcome || '', fallback: bot.fallback || '' };
        return (
          <div className="ad-form ad-setform">
            <Field label="Chat otomatis di website"><select value={v.on ? 'on' : 'off'} onChange={(e) => setSet({ ...v, on: e.target.value === 'on' })}><option value="on">Aktif (tombol chat tampil di semua halaman)</option><option value="off">Dimatikan</option></select></Field>
            <Field label="Nama asisten" count={`${v.name.length}/30`}><input maxLength={30} value={v.name} onChange={(e) => setSet({ ...v, name: e.target.value })} placeholder="Asisten Virtual" /></Field>
            <Field label="Pesan sambutan" hint="Kosongkan untuk memakai pesan bawaan." count={`${v.welcome.length}/300`}><textarea rows="3" maxLength={300} value={v.welcome} onChange={(e) => setSet({ ...v, welcome: e.target.value })} /></Field>
            <Field label="Pesan jika bot tidak tahu jawabannya" hint="Kosongkan untuk memakai pesan bawaan. Tombol WhatsApp otomatis ikut tampil." count={`${v.fallback.length}/300`}><textarea rows="3" maxLength={300} value={v.fallback} onChange={(e) => setSet({ ...v, fallback: e.target.value })} /></Field>
            <div><button className="ad-btn" disabled={busy} onClick={() => persist({ on: v.on, name: v.name.trim() || 'Asisten Virtual', welcome: v.welcome.trim(), fallback: v.fallback.trim() }, 'Pengaturan chat tersimpan').then(() => setSet(null))}>{busy ? 'Menyimpan…' : 'Simpan pengaturan'}</button></div>
          </div>
        );
      })()}

      <Drawer open={!!f} wide title={f?.id ? 'Edit tanya-jawab' : 'Tambah tanya-jawab'} sub="Jawaban yang tampil di chat website" onClose={() => setF(null)}
        footer={<><button className="ad-btn ghost" onClick={() => setF(null)}>Batal</button><button className="ad-btn" onClick={save} disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button></>}>
        {f && <div className="ad-form">
          <Field label="Pertanyaan" count={`${f.q.length}/150`}><input maxLength={150} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Contoh: Apakah harus bayar DP?" /></Field>
          <Field label="Variasi pertanyaan atau kata kunci" hint="Satu per baris. Tulis cara lain orang menanyakan hal yang sama, termasuk bahasa santai dan singkatan." count={`${kwOf(f.kwText).length}/20`}><textarea rows="5" value={f.kwText} onChange={(e) => setF({ ...f, kwText: e.target.value })} placeholder={'uang muka\ncara bayar\nbooking fee\nbayar dulu berapa'} /></Field>
          <Field label="Jawaban" count={`${f.a.length}/1200`} hint="Gunakan **teks tebal**, awali baris dengan - untuk daftar poin, dan [teks link](/armada) untuk tautan."><textarea rows="8" maxLength={1200} value={f.a} onChange={(e) => setF({ ...f, a: e.target.value })} /></Field>
          {f.a.trim() && <div className="ad-sec"><h4>Pratinjau jawaban</h4><div className="cb-m bot ad-test-b"><Rich text={f.a} /></div></div>}
          <div className="ad-sec"><h4>Tombol di bawah jawaban (opsional)</h4>
            <div className="ad-r2">
              <Field label="Jenis tombol"><select value={f.cta.type} onChange={(e) => setF({ ...f, cta: { ...f.cta, type: e.target.value, text: f.cta.text || (e.target.value === 'wa' ? 'Chat WhatsApp' : '') } })}>{CTA.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Field>
              {f.cta.type !== 'none' && <Field label="Tulisan pada tombol"><input maxLength={30} value={f.cta.text} onChange={(e) => setF({ ...f, cta: { ...f.cta, text: e.target.value } })} /></Field>}
            </div>
            {f.cta.type === 'link' && <Field label="Link" hint="Halaman di website ini diawali /, contoh /armada. Website lain diawali https://."><input value={f.cta.url} onChange={(e) => setF({ ...f, cta: { ...f.cta, url: e.target.value } })} placeholder="/layanan/tour-sumatera" /></Field>}
            {f.cta.type === 'wa' && <Field label="Pesan WhatsApp otomatis (opsional)" hint="Kosongkan untuk memakai pertanyaan pengunjung."><input maxLength={150} value={f.cta.msg || ''} onChange={(e) => setF({ ...f, cta: { ...f.cta, msg: e.target.value } })} placeholder="Halo, saya ingin booking mobil" /></Field>}
          </div>
          <div className="ad-r2">
            <Field label="Pertanyaan cepat" hint="Tampil sebagai tombol pilihan di awal chat."><select value={f.quick ? 'y' : 'n'} onChange={(e) => setF({ ...f, quick: e.target.value === 'y' })}><option value="n">Tidak</option><option value="y">Ya, tampilkan</option></select></Field>
            {f.quick && <Field label="Tulisan tombol (singkat)" count={`${(f.label || '').length}/30`}><input maxLength={30} value={f.label || ''} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder="Bayar DP" /></Field>}
          </div>
          <Field label="Status"><select value={f.on === false ? 'off' : 'on'} onChange={(e) => setF({ ...f, on: e.target.value === 'on' })}><option value="on">Aktif (bot memakai jawaban ini)</option><option value="off">Nonaktif (disimpan sebagai draf)</option></select></Field>
        </div>}
      </Drawer>
    </>
  );
}
