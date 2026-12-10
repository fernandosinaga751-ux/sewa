'use client';
import { useEffect, useRef, useState } from 'react';
import { cleanHtml, textToHtml, toText } from '@/lib/richtext';
import { toCloud } from '@/lib/cloud';
import { Icon } from './icons';

const escA = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Editor artikel (WYSIWYG). Hasil paste dari Word / Google Docs / website dipertahankan
// (judul, tebal, miring, daftar, tautan, gambar, tabel) dan dibersihkan dari format sampah.
export default function RichEditor({ value, onChange, onError, imgAlt = '' }) {
  const ref = useRef(null);
  const last = useRef(null);
  const saved = useRef(null);
  const fileRef = useRef(null);
  const [act, setAct] = useState({});
  const [lk, setLk] = useState(null);
  const [up, setUp] = useState(false);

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
    const clean = html ? cleanHtml(html) : '';
    if (toText(clean) || /<img/.test(clean)) { insertHtml(clean); return; }
    if (imgs.length) { upload(imgs); return; }
    if (text) insertHtml(cleanHtml(textToHtml(text)));
  };
  const onDrop = (e) => {
    const fs = Array.from((e.dataTransfer && e.dataTransfer.files) || []).filter((f) => f.type.startsWith('image/'));
    if (fs.length) { e.preventDefault(); upload(fs); }
  };
  const onFocus = () => {
    const el = ref.current;
    if (!el.textContent && !el.querySelector('img,table,ul,ol')) {
      el.innerHTML = '<p><br></p>';
      const r = document.createRange(); r.setStart(el.firstChild, 0); r.collapse(true);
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
    <div className="re">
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
        <div className="re-g">
          {B('Rata kiri', () => cmd('justifyLeft'), <Icon n="alignl" size={16} />)}
          {B('Rata tengah', () => cmd('justifyCenter'), <Icon n="alignc" size={16} />)}
          {B('Rata kanan', () => cmd('justifyRight'), <Icon n="alignr" size={16} />)}
          {B('Rata kanan-kiri', () => cmd('justifyFull'), <Icon n="alignj" size={16} />)}
        </div>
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
        {empty && <div className="re-ph" aria-hidden="true">Tulis atau tempel artikel di sini. Hasil copy-paste dari Word, Google Docs, atau website akan tampil sama.</div>}
        <div ref={ref} className="re-ed prose" contentEditable suppressContentEditableWarning spellCheck lang="id"
          role="textbox" aria-multiline="true" aria-label="Isi artikel"
          onInput={sync} onBlur={sync} onFocus={onFocus} onPaste={onPaste} onDrop={onDrop} />
      </div>
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { const fs = Array.from(e.target.files || []); e.target.value = ''; if (fs.length) upload(fs); }} />
      <p className="re-hint">Tips: paste langsung dari Word atau Google Docs. Ctrl+Shift+V menempel sebagai teks biasa. Gambar bisa di-paste, diseret ke sini, atau lewat tombol gambar (maks. 10 MB).</p>
    </div>
  );
}
