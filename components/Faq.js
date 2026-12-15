'use client';
import { useState } from 'react';
import { Icon } from './icons';

// FAQ akordeon: hanya SATU pertanyaan terbuka. Membuka pertanyaan lain otomatis menutup yang sebelumnya;
// mengklik pertanyaan yang sedang terbuka menutupnya. Semua jawaban tetap ada di HTML (baik untuk SEO).
export default function Faq({ items, first = true }) {
  const [open, setOpen] = useState(first ? 0 : -1);
  return (
    <div className="fqa-list">
      {items.map(([q, a], i) => {
        const on = open === i;
        return (
          <div className={`fqa${on ? ' open' : ''}`} key={q}>
            <h3>
              <button type="button" id={`faq-q-${i}`} aria-expanded={on} aria-controls={`faq-a-${i}`} onClick={() => setOpen(on ? -1 : i)}>
                <span>{q}</span><Icon n="chev" size={20} />
              </button>
            </h3>
            <div className="fqa-a" id={`faq-a-${i}`} role="region" aria-labelledby={`faq-q-${i}`}>
              <div><p>{a}</p></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
