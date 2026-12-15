'use client';
import { useEffect, useRef, useState } from 'react';
import { cleanHtml, textToHtml, toText } from '@/lib/richtext';
import { toCloud, urlToCloud } from '@/lib/cloud';
import { Icon } from './icons';

const escA = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Tanda poin di awal baris (hasil copy dari WhatsApp, Notes, Word, dsb.) dibuang karena sudah diganti poin daftar
const BULLET = /^\s*(?:[-*\u2022\u00b7\u25aa\u25cf\u25e6\u2714\u2713\u2705\u274c\u2717\u2718\u2611\u2013\u2014]\ufe0f?|\d{1,2}[.)])\s*/u;
// Mode daftar: teks biasa, satu baris = satu poin
const linesToList = (text) => {
  const items = String(text || '').split(/\r?\n/).map((l) => l.replace(BULLET, '').trim()).filter(Boolean);
  return items.length ? '<ul>' + items.map((i) => `<li>${escA(i)}</li>`).join('') + '</ul>' : '';
};
// Mode daftar: paragraf/baris hasil paste HTML tanpa daftar diubah menjadi poin
const paraToList = (h) => {
  if (!h || /<(ul|ol|table|h[2-4]|blockquote|img|hr|pre)\b/i.test(h)) return h;
  const items = h.split(/<\/p>/i).flatMap((x) => x.replace(/<p(?: [^>]*)?>/i, '').split(/<br\s*\/?>/i))
    .map((x) => x.replace(BULLET, '').trim()).filter((x) => toText(x));
  return items.length ? '<ul>' + items.map((x) => `<li>${x}</li>`).join('') + '</ul>' : h;
};

// Editor teks (WYSIWYG). Hasil paste dari Word / Google Docs / website dipertahankan
// (judul, tebal, miring, daftar, tautan, gambar, tabel) dan dibersihkan dari format sampah.
// Gambar hasil paste dari website lain otomatis disalin ke Cloudinary agar tidak hilang.
//  compact : tinggi kecil (itinerary, FAQ, dsb.)
//  listMode: teks biasa / paragraf yang ditempel otomatis jadi daftar poin (satu baris = satu poin)
export default function RichEditor({ value, onChange, onError, imgAlt = '', compact = false, listMode = false, placeholder = '' }) {
  const ref = useRef(null);
  const last = useRef(null);
  const saved = useRef(null);
  const fileRef = useRef(null);
  const [act, setAct] = useState({});
  const [lk, setLk] = useState(null);
  const [up, setUp] = useState(false);
  const tried = useRef(new Set());

  useEffect(() => {
    if (ref.current && value !== last.current) { ref.current.innerHTML = value || ''; last.current = value; }
  }, [value]);

  useEffect(() => { try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) { /* diabaikan */ } }, []);

  const curBlock = () => {
    let b = '';
    try { b = String(document.queryCommandValue('formatBlock') || '').toLowerCase().replace(/[<>]/g, ''); } catch (e) { /* diabaikan */ }
    return b.startsWith('heading ') ? 'h' + b.slice(8) : b;
  };

  useEffect(() => {
    const h = () => {
      const s = window.getSelection();
      if (!s || !s.rangeCount || !ref.current || !ref.current.contains(s.anchorNode)) return;
      const q = (c) => { try { return document.queryCommandState(c); } catch (e) { return false; } };
      setAct({ bold: q('bold'), italic: q('italic'), underline: q('underline'), ul: q('insertUnorderedList'), ol: q('insertOrderedList'), blk: curBlock() });
    };
    document.addEventListener('selectionchange', h);
    return () => document.removeEventListener('selectionchange', h);
  }, []);

  const sync = () => { const h = ref.current.innerHTML; last.current = h; onChange(h); };
  const cmd = (c, v) => { ref.current.focus(); try { document.execCommand(c, false, v); } catch (e) { /* diabaikan */ } sync(); };
  const insertHtml = (h) => { ref.current.focus(); try { document.execCommand('insertHTML', false, h); } catch (e) { /* diabaikan */ } sync(); };
  const blk = (t) => cmd('formatBlock', curBlock() === t ? '<p>' : `<${t}>`);

  // Gambar dari website lain (hasil paste) disalin ke Cloudinary; jika gagal, tetap memakai alamat aslinya
  const rehost = async () => {
    const el = ref.current;
    if (!el) return;
    const list = Array.from(el.querySelectorAll('img')).filter((im) => {
      const src = im.getAttribute('src') || '';
      return /^https:\/\//i.test(src) && !/(^|\.)cloudinary\.com\//i.test(src.replace(/^https:\/\//i, '')) && !tried.current.has(src);
    }).slice(0, 15);
    if (!list.length) return;
    setUp(true);
    let fail = 0;
    for (const im of list) {
      const src = im.getAttribute('src');
      tried.current.add(src);
      try {
        const url = await urlToCloud(src);
        if (ref.current && ref.current.contains(im)) im.setAttribute('src', url);
      } catch (e) { fail += 1; }
    }
    setUp(false);
    if (ref.current) sync();
    if (fail && onError) onError(`${fail} gambar dari website lain tidak bisa disalin ke server dan tetap memakai alamat aslinya. Unggah ulang gambar itu agar aman.`);
  };

  const saveSel = () => {
    const s = window.getSelection();
    if (s && s.rangeCount && ref.current.contains(s.anchorNode)) { saved.current = s.getRangeAt(0).cloneRange(); return; }
    const r = document.createRange(); r.selectNodeContents(ref.current); r.collapse(false); saved.current = r;
  };
  const restoreSel = () => {
    ref.current.focus();
    if (saved.current) { const s = window.getSelection(); s.removeAllRanges(); s.addRange(saved.current); }
  };

  const upload = async (files) => {
    saveSel(); setUp(true);
    try {
      for (const f of files) {
        const url = await toCloud(f);
        restoreSel();
        insertHtml(`<p><img src="${escA(url)}" alt="${escA(imgAlt)}"></p>`);
        saveSel();
      }
    } catch (e) { if (onError) onError(e.message || 'Gagal mengunggah gambar'); }
    finally { setUp(false); }
  };

  const onPaste = (e) => {
    const cd = e.clipboardData;
    if (!cd) return;
    const html = cd.getData('text/html');
    const text = cd.getData('text/plain');
    const imgs = Array.from(cd.files || []).filter((f) => f.type.startsWith('image/'));
    e.preventDefault();
    let clean = html ? cleanHtml(html) : '';
    if (listMode) clean = paraToList(clean);
    if (toText(clean) || /<img/.test(clean)) { insertHtml(clean); setTimeout(rehost, 0); return; }
    if (imgs.length) { upload(imgs); return; }
    if (text) insertHtml(cleanHtml(listMode ? linesToList(text) : textToHtml(text)));
  };
  const onDrop = (e) => {
    const fs = Array.from((e.dataTransfer && e.dataTransfer.files) || []).filter((f) => f.type.startsWith('image/'));
    if (fs.length) { e.preventDefault(); upload(fs); }
  };
  const onFocus = () => {
    const el = ref.current;
    if (!el.textContent && !el.querySelector('img,table,ul,ol')) {
      el.innerHTML = listMode ? '<ul><li><br></li></ul>' : '<p><br></p>';
      const r = document.createRange(); r.setStart(listMode ? el.firstChild.firstChild : el.firstChild, 0); r.collapse(true);
      const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    }
  };

  const openLink = () => {
    saveSel();
    const s = window.getSelection();
    const a = s && s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement)?.closest?.('a');
    setLk({ url: a ? a.getAttribute('href') || '' : '' });
  };
  const applyLink = () => {
    let u = (lk.url || '').trim();
    setLk(null); restoreSel();
    if (!u) { cmd('unlink'); return; }
    if (!/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(u)) u = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u) ? 'mailto:' + u : 'https://' + u;
    const s = window.getSelection();
    const node = s && s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement);
    const a = node && node.closest && node.closest('a');
    if (a && ref.current.contains(a)) { a.setAttribute('href', u); sync(); return; }
    if (s && s.isCollapsed) insertHtml(`<a href="${escA(u)}">${escA(u.replace(/^(https?:\/\/|mailto:|tel:)/i, ''))}</a>&nbsp;`);
    else cmd('createLink', u);
  };

  const empty = !toText(value) && !/<(img|table)/.test(value || '');
  const B = (title, onClick, content, on) => (
    <button type="button" className={`re-b${on ? ' on' : ''}`} title={title} aria-label={title} aria-pressed={on ? 'true' : 'false'}
      onMouseDown={(e) => e.preventDefault()} onClick={onClick}>{content}</button>
  );

  return (
    <div className={`re${compact ? ' cp' : ''}`}>
      <div className="re-tb" role="toolbar" aria-label="Format teks">
        <div className="re-g">
          {B('Judul besar (H2)', () => blk('h2'), 'H2', act.blk === 'h2')}
          {B('Subjudul (H3)', () => blk('h3'), 'H3', act.blk === 'h3')}
          {B('Paragraf biasa', () => cmd('formatBlock', '<p>'), 'P', act.blk === 'p')}
        </div>
        <div className="re-g">
          {B('Tebal (Ctrl+B)', () => cmd('bold'), <Icon n="bold" size={16} />, act.bold)}
          {B('Miring (Ctrl+I)', () => cmd('italic'), <Icon n="italic" size={16} />, act.italic)}
          {B('Garis bawah (Ctrl+U)', () => cmd('underline'), <Icon n="underline" size={16} />, act.underline)}
        </div>
        <div className="re-g">
          {B('Daftar poin', () => cmd('insertUnorderedList'), <Icon n="list" size={16} />, act.ul)}
          {B('Daftar nomor', () => cmd('insertOrderedList'), <Icon n="ol" size={16} />, act.ol)}
          {B('Kutipan', () => blk('blockquote'), <Icon n="quote" size={16} />, act.blk === 'blockquote')}
        </div>
        {!compact && <div className="re-g">
          {B('Rata kiri', () => cmd('justifyLeft'), <Icon n="alignl" size={16} />)}
          {B('Rata tengah', () => cmd('justifyCenter'), <Icon n="alignc" size={16} />)}
          {B('Rata kanan', () => cmd('justifyRight'), <Icon n="alignr" size={16} />)}
          {B('Rata kanan-kiri', () => cmd('justifyFull'), <Icon n="alignj" size={16} />)}
        </div>}
        <div className="re-g">
          {B('Tautan', openLink, <Icon n="link" size={16} />)}
          {B(up ? 'Mengunggah gambar…' : 'Sisipkan gambar', () => { saveSel(); fileRef.current.click(); }, up ? '…' : <Icon n="img" size={16} />)}
        </div>
        <div className="re-g">
          {B('Urungkan (Ctrl+Z)', () => cmd('undo'), <Icon n="undo" size={16} />)}
          {B('Ulangi (Ctrl+Y)', () => cmd('redo'), <Icon n="redo" size={16} />)}
          {B('Hapus format pada teks terpilih', () => cmd('removeFormat'), <Icon n="eraser" size={16} />)}
        </div>
      </div>
      {lk && (
        <div className="re-lk">
          <input autoFocus placeholder="Tempel alamat tautan, contoh: https://contoh.com" value={lk.url}
            onChange={(e) => setLk({ url: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyLink(); } if (e.key === 'Escape') { setLk(null); restoreSel(); } }} />
          <button type="button" className="ad-btn sm" onClick={applyLink}>Terapkan</button>
          <button type="button" className="ad-btn sm ghost" onClick={() => { setLk(null); restoreSel(); cmd('unlink'); }}>Hapus tautan</button>
          <button type="button" className="ad-btn sm ghost" onClick={() => { setLk(null); restoreSel(); }}>Batal</button>
        </div>
      )}
      <div className="re-wrap">
        {empty && <div className="re-ph" aria-hidden="true">{placeholder || 'Tulis atau tempel di sini. Hasil copy-paste dari Word, Google Docs, atau website akan tampil sama.'}</div>}
        <div ref={ref} className="re-ed prose" contentEditable suppressContentEditableWarning spellCheck lang="id"
          role="textbox" aria-multiline="true" aria-label="Isi artikel"
          onInput={sync} onBlur={sync} onFocus={onFocus} onPaste={onPaste} onDrop={onDrop} />
      </div>
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { const fs = Array.from(e.target.files || []); e.target.value = ''; if (fs.length) upload(fs); }} />
      {!compact && <p className="re-hint">Tips: paste langsung dari Word, Google Docs, atau website lain, tampilannya dipertahankan dan gambar disalin ke server Anda. Ctrl+Shift+V menempel sebagai teks biasa. Gambar juga bisa diseret ke sini atau lewat tombol gambar (maks. 10 MB).</p>}
      {listMode && <p className="re-hint">Satu baris = satu poin. Tempel daftar dari WhatsApp atau Word, tanda poin otomatis dirapikan.</p>}
    </div>
  );
}
