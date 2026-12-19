'use client';
import { useState } from 'react';
import { Icon } from '@/components/icons';

// Tombol salin (nomor telepon / alamat). Memberi umpan balik "Tersalin" selama 2 detik.
export default function CopyBtn({ text, label = 'Salin' }) {
  const [ok, setOk] = useState(false);
  const copy = async () => {
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(text);
      else {
        const t = document.createElement('textarea');
        t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
      }
      setOk(true); setTimeout(() => setOk(false), 2000);
    } catch (e) { /* abaikan */ }
  };
  return (
    <button type="button" className={`kt-copy${ok ? ' ok' : ''}`} onClick={copy} aria-label={`${label}: ${text}`}>
      <Icon n={ok ? 'check' : 'copy'} size={16} /><span>{ok ? 'Tersalin' : label}</span>
    </button>
  );
}
