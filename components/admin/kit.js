'use client';
import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/icons';
import { cleanLink } from '@/lib/cloud';

export function Field({ label, hint, count, children, className = '' }) {
  return (
    <div className={`ad-f ${className}`}>
      <span className="ad-l">{label}{count != null && <em>{count}</em>}</span>
      {children}
      {hint && <small>{hint}</small>}
    </div>
  );
}

export function Head({ title, desc, children }) {
  return (
    <div className="ad-head">
      <div><h2>{title}</h2>{desc && <p>{desc}</p>}</div>
      <div className="ad-head-a">{children}</div>
    </div>
  );
}

export function Empty({ icon = 'img', title, text, children }) {
  return (
    <div className="ad-empty"><span><Icon n={icon} size={26} /></span><h3>{title}</h3><p>{text}</p>{children}</div>
  );
}

// Panel geser dari kanan untuk form tambah/edit
export function Drawer({ open, title, sub, onClose, wide, children, footer }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && onClose();
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', k);
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open]); // eslint-disable-line
  return (
    <div className={`ad-dr${open ? ' open' : ''}`} aria-hidden={!open}>
      <div className="ad-ov" onClick={onClose} />
      <aside className={`ad-pn${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header><div><h2>{title}</h2>{sub && <p>{sub}</p>}</div><button className="ad-ic" onClick={onClose} aria-label="Tutup"><Icon n="close" size={20} /></button></header>
        <div className="ad-pb">{open && children}</div>
        {footer && <footer>{footer}</footer>}
      </aside>
    </div>
  );
}

// Menjalankan penyimpanan: status sibuk, pesan sukses/gagal, muat ulang data
export function useSaver(notify, reload) {
  const [busy, setBusy] = useState(false);
  const run = async (fn, ok) => {
    setBusy(true);
    try { await fn(); await reload(); notify(ok, 'ok'); return true; }
    catch (e) { notify(e.message || 'Gagal menyimpan', 'err'); return false; }
    finally { setBusy(false); }
  };
  return [busy, run];
}

// Pilih foto: upload dari komputer atau tempel link Cloudinary
export function PhotoPicker({ imgs, setImgs, files, setFiles, max = 6, onError, hint }) {
  const [link, setLink] = useState('');
  const prev = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => prev.forEach((u) => URL.revokeObjectURL(u)), [prev]);
  const total = imgs.length + files.length;
  const addFiles = (list) => {
    let arr = Array.from(list);
    if (total + arr.length > max) { onError(`Maksimal ${max} foto`); arr = arr.slice(0, Math.max(0, max - total)); }
    setFiles([...files, ...arr]);
  };
  const addLinks = () => {
    try {
      const urls = link.split(/[\s,]+/).filter(Boolean).map(cleanLink);
      if (!urls.length) throw new Error('Tempel link foto Cloudinary dulu');
      const next = [...imgs, ...urls.filter((u) => !imgs.includes(u))];
      if (next.length + files.length > max) throw new Error(`Maksimal ${max} foto`);
      setImgs(next); setLink('');
    } catch (e) { onError(e.message); }
  };
  return (
    <div className="ad-ph">
      <div className="ad-th">
        {imgs.map((u, i) => (
          <figure key={u}>
            <img src={u} alt="" />{i === 0 && <span>Utama</span>}
            <div className="ad-tb">
              {i > 0 && <button type="button" title="Jadikan utama" onClick={() => setImgs([u, ...imgs.filter((_, j) => j !== i)])}><Icon n="up" size={16} /></button>}
              <button type="button" title="Hapus" onClick={() => setImgs(imgs.filter((_, j) => j !== i))}><Icon n="trash" size={16} /></button>
            </div>
          </figure>
        ))}
        {prev.map((u, i) => (
          <figure key={u} className="new">
            <img src={u} alt="" /><span>Baru</span>
            <div className="ad-tb"><button type="button" title="Batalkan" onClick={() => setFiles(files.filter((_, j) => j !== i))}><Icon n="trash" size={16} /></button></div>
          </figure>
        ))}
        {total < max && (
          <label className="ad-add"><input type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} /><Icon n="plus" size={22} /><span>Tambah foto</span></label>
        )}
      </div>
      <div className="ad-lk">
        <input placeholder="Atau tempel link foto Cloudinary" value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addLinks()} />
        <button type="button" className="ad-btn sm" onClick={addLinks}>Tambah link</button>
      </div>
      <small>{total}/{max} foto. {hint || 'Foto pertama menjadi foto utama. Maksimal 10 MB per foto.'}</small>
    </div>
  );
}
