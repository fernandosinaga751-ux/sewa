'use client';
import { useState } from 'react';
import { collection, doc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { SITE } from '@/lib/utils';
import { hostOf, replaceDomain } from '@/lib/domain';
import { ask } from './kit';

// Koleksi yang dipindai. Seluruh dokumen diperiksa, termasuk teks artikel, pengaturan, paket tour, dan tanya-jawab chat.
const COLS = [['settings', 'Pengaturan'], ['posts', 'Panduan wisata'], ['units', 'Paket tour & layanan'], ['cars', 'Armada'], ['proofs', 'Testimoni']];
const CHECKLIST = [
  ['Hosting', 'Ubah NEXT_PUBLIC_SITE_URL menjadi alamat baru, isi OLD_DOMAINS dengan domain lama, lalu deploy ulang. Sambungkan domain baru dan pastikan SSL aktif. Biarkan domain lama tetap tersambung ke proyek yang sama agar pengalihan 301 berjalan.'],
  ['Firebase', 'Authentication > Settings > Authorized domains: tambahkan domain baru. Tanpa ini login admin gagal di domain baru. Jika API key dibatasi referrer di Google Cloud, tambahkan juga domain baru.'],
  ['Google Search Console', 'Tambahkan properti domain baru (disarankan tipe Domain, verifikasi lewat DNS), kirim sitemap /sitemap.xml, lalu di properti DOMAIN LAMA buka Pengaturan > Perubahan alamat dan pilih domain baru. Pastikan pengalihan 301 sudah aktif lebih dulu.'],
  ['Google Analytics 4', 'Tetap pakai properti dan Measurement ID yang sama agar riwayat data tidak putus. Admin > Aliran data > klik aliran web > ubah URL situs. Periksa juga daftar pengecualian rujukan (referral exclusion) dan filter hostname jika ada.'],
  ['Tag Manager', 'Periksa trigger atau variabel yang memakai nama host lama (kondisi Page Hostname) lalu perbarui. Container ID tidak berubah.'],
  ['Bing Webmaster', 'Gunakan fitur Site Move, atau tambahkan situs baru (bisa impor dari Search Console), lalu kirim sitemap.'],
  ['Profil & iklan', 'Ganti alamat website di Google Business Profile, Google Ads (URL akhir), Facebook, Instagram, TikTok, WhatsApp Business, marketplace, dan direktori. Perbarui juga tanda tangan email dan materi cetak.'],
  ['Backlink', 'Minta situs yang menautkan ke Anda (direktori, blog, mitra) mengganti linknya ke domain baru. Pengalihan 301 menjaga nilai SEO, tetapi link langsung tetap lebih baik.'],
];

export default function DomainMove({ notify }) {
  const [oldH, setOldH] = useState('sewamobilmurah.site');
  // domain baru = alamat resmi di env jika sudah diubah, selain itu bawaan
  const [newH, setNewH] = useState(/^https:\/\//.test(SITE) && hostOf(SITE) !== 'sewamobilmurah.site' ? hostOf(SITE) : 'dearmarentcar.com');
  const [scan, setScan] = useState(null);
  const [busy, setBusy] = useState(false);
  const siteHost = hostOf(SITE);
  const same = siteHost === hostOf(newH);

  const run = async () => {
    setBusy(true); setScan(null);
    try {
      const docs = [];
      for (const [col, label] of COLS) {
        const sn = await getDocs(collection(db, col));
        sn.forEach((x) => {
          const r = replaceDomain(x.data(), oldH, newH);
          if (r.changes.length || r.skipped.length) docs.push({ col, label, id: x.id, ...r });
        });
      }
      setScan({ docs, total: docs.reduce((n, x) => n + x.changes.length, 0), emails: docs.reduce((n, x) => n + x.skipped.length, 0) });
    } catch (e) { notify('Gagal memindai data: ' + (e.message || e), 'err'); }
    setBusy(false);
  };

  const apply = async () => {
    const todo = scan.docs.filter((x) => x.changes.length);
    if (!(await ask({ title: `Ganti alamat lama di ${todo.length} dokumen?`, text: `${scan.total} teks akan diubah dari ${hostOf(oldH)} menjadi ${hostOf(newH)}. Pastikan Anda sudah meninjau daftar perubahan. Halaman akan dimuat ulang setelah selesai.`, ok: 'Ganti semua' }))) return;
    setBusy(true);
    let ok = 0, fail = 0;
    for (const x of todo) {
      try { await setDoc(doc(db, x.col, x.id), x.data); ok += 1; } catch (e) { fail += 1; }
    }
    setBusy(false);
    notify(fail ? `${ok} dokumen diperbarui, ${fail} gagal` : `${ok} dokumen diperbarui`, fail ? 'err' : 'ok');
    if (!fail) setTimeout(() => window.location.reload(), 1400);
  };

  const rows = scan ? scan.docs.flatMap((x) => x.changes.map((c) => ({ x, c }))) : [];
  const snip = (t, host) => { const i = t.toLowerCase().indexOf(host); const a = Math.max(0, i - 30); return (a ? '…' : '') + t.slice(a, a + 110) + (t.length > a + 110 ? '…' : ''); };

  return (
    <div className="ad-domain">
      <div className={`ad-banner ${same ? 'ok' : ''}`}>
        <p><b>Alamat resmi website saat ini:</b> {SITE}. {same ? 'Sudah sama dengan domain baru.' : <>Ini belum sama dengan domain baru. Ubah variabel <code>NEXT_PUBLIC_SITE_URL</code> di hosting menjadi <code>https://{hostOf(newH)}</code>, lalu deploy ulang.</>}</p>
      </div>

      <div className="ad-sec">
        <h4>1. Ganti alamat lama di data website</h4>
        <p>Memindai artikel, pengaturan, paket tour, armada, testimoni, dan tanya-jawab chat yang masih memuat alamat lama (misalnya link yang Anda tulis di artikel), lalu menggantinya. Alamat email dengan domain lama sengaja tidak diubah karena kotak email di domain baru belum tentu ada.</p>
        <div className="ad-r2">
          <label className="ad-f"><span className="ad-l">Domain lama</span><input value={oldH} onChange={(e) => setOldH(e.target.value)} placeholder="sewamobilmurah.site" /></label>
          <label className="ad-f"><span className="ad-l">Domain baru</span><input value={newH} onChange={(e) => setNewH(e.target.value)} placeholder="dearmarentcar.com" /></label>
        </div>
        <div><button type="button" className="ad-btn" onClick={run} disabled={busy || !hostOf(oldH) || !hostOf(newH) || hostOf(oldH) === hostOf(newH)}>{busy && !scan ? 'Memindai…' : 'Pindai data'}</button></div>

        {scan && (
          <div className="ad-dscan">
            {scan.total === 0 ? <p><b>Tidak ada alamat lama yang ditemukan di data.</b> Tidak ada yang perlu diganti.</p> : (
              <>
                <p><b>{scan.total} teks</b> di {scan.docs.filter((x) => x.changes.length).length} dokumen akan diganti. Tinjau contohnya:</p>
                <div className="ad-dtbl"><table className="ad-tbl"><thead><tr><th>Lokasi</th><th>Sebelum</th><th>Sesudah</th></tr></thead><tbody>
                  {rows.slice(0, 40).map(({ x, c }, i) => (
                    <tr key={i}><td><b>{x.label}</b><br /><small>{x.id}: {c.path}</small></td><td><small>{snip(c.before, hostOf(oldH))}</small></td><td><small>{snip(c.after, hostOf(newH))}</small></td></tr>
                  ))}
                </tbody></table></div>
                {rows.length > 40 && <p><small>…dan {rows.length - 40} lainnya.</small></p>}
                <button type="button" className="ad-btn" onClick={apply} disabled={busy}>{busy ? 'Mengganti…' : `Ganti semua (${scan.total})`}</button>
              </>
            )}
            {scan.emails > 0 && <p className="ad-note">{scan.emails} alamat email dengan domain lama ditemukan dan <b>tidak diubah</b>. Periksa dan ganti manual bila perlu: {scan.docs.flatMap((x) => x.skipped.map((s) => `${x.label} (${x.id}: ${s.path})`)).slice(0, 4).join('; ')}.</p>}
          </div>
        )}
      </div>

      <div className="ad-sec">
        <h4>2. Yang perlu diubah di luar website</h4>
        <p>Bagian ini dikerjakan di dashboard layanan masing-masing, tidak bisa lewat website.</p>
        <ol className="ad-check">{CHECKLIST.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>
      </div>
    </div>
  );
}
