'use client';
import { useState } from 'react';
import { track } from '@/lib/track';
import { money } from '@/lib/utils';

// Font bawaan PDF hanya mengenal huruf Latin, jadi tanda khusus diganti dan emoji dibuang
const clean = (t) => String(t || '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/→/g, '->').replace(/…/g, '...').replace(/•/g, '-').replace(/[^\n\x20-\x7e\xa0-\xff]/g, '').replace(/[ \t]+/g, ' ').trim();

// HTML dari editor admin menjadi baris-baris teks
function lines(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('li').forEach((e) => e.prepend('- '));
  doc.querySelectorAll('td,th').forEach((e) => e.append('  '));
  doc.querySelectorAll('br,p,li,tr,h1,h2,h3,h4,div,blockquote').forEach((e) => e.append('\n'));
  return doc.body.textContent.split('\n').map(clean).filter((x) => x && x !== '-');
}

async function photo(url) {
  try {
    const r = await fetch(url);
    if (!r.ok || !/jpe?g/.test(r.headers.get('content-type') || '')) return null;
    const b = await r.blob();
    return await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); });
  } catch (e) { return null; }
}

export default function PdfButton({ detail, rows, currencies, file, open = [] }) {
  const [state, setState] = useState('');
  const download = async () => {
    setState('busy');
    try {
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
      let y = 18;
      const write = (text, size = 11, bold = false, gap = 1.5) => {
        pdf.setFont('helvetica', bold ? 'bold' : 'normal'); pdf.setFontSize(size);
        pdf.splitTextToSize(clean(text), 178).forEach((l) => {
          if (y > 280) { pdf.addPage(); y = 18; }
          pdf.text(l, 16, y); y += size * 0.45;
        });
        y += gap;
      };
      const img = detail.img && await photo(detail.img);
      if (img) { pdf.addImage(img, 'JPEG', 16, 12, 178, 93); y = 115; }
      write(detail.name, 20, true, 3);
      const meta = [detail.duration, detail.highlight].filter(Boolean).join(' | ');
      if (meta) write(meta, 11, false, 4);
      if (rows.length) {
        write('Harga', 14, true);
        rows.forEach((r) => write(`${r.car}: ${currencies.filter((c) => Number(r.p?.[c.code]) > 0).map((c) => money(r.p[c.code], c)).join(' / ') || 'hubungi admin'}`));
      }
      if (open.length) {
        y += 3; write('Harga Open Trip', 14, true);
        open.forEach((o) => write(`${o.pax} pax: ${money(o.price, { code: 'IDR', symbol: 'Rp' })} per pax`));
      }
      detail.sections.forEach(([title, html]) => {
        y += 3; if (y > 265) { pdf.addPage(); y = 18; }
        write(title, 14, true);
        if (html) lines(html).forEach((l) => write(l));
      });
      pdf.save(file);
      track('download_pdf', { package_name: detail.name });
      setState('');
    } catch (e) { setState('error'); }
  };
  return (
    <div className="pdf">
      <button type="button" className="btn" onClick={download} disabled={state === 'busy'}>{state === 'busy' ? 'Menyiapkan PDF…' : 'Download detail paket (PDF)'}</button>
      {state === 'error' && <p role="alert">PDF gagal dibuat. Periksa koneksi lalu coba lagi.</p>}
    </div>
  );
}
