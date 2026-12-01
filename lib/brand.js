import { ImageResponse } from 'next/og';
import { getSettings } from './data';
import { cldUrl } from './utils';

// Ambil logo dari Cloudinary jadi data-URI persegi (agar bisa dipakai di ikon)
async function logoData(url, px) {
  try {
    const r = await fetch(cldUrl(url, `c_pad,w_${px},h_${px},b_transparent,f_png`));
    if (!r.ok) return null;
    return 'data:image/png;base64,' + Buffer.from(await r.arrayBuffer()).toString('base64');
  } catch (e) { return null; }
}

// Gambar merek persegi: logo yang diunggah admin, atau ikon mobil bawaan jika belum ada logo
export async function brandImage(px, solid = false) {
  const s = await getSettings();
  const data = s.logo ? await logoData(s.logo, px) : null;
  const box = { width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' };
  return new ImageResponse(
    data ? (
      <div style={{ ...box, background: solid ? '#ffffff' : 'transparent' }}><img src={data} width={px} height={px} /></div>
    ) : (
      <div style={{ ...box, background: '#f4b41a', borderRadius: solid ? 0 : px * 0.22 }}>
        <svg width={px * 0.62} height={px * 0.62} viewBox="0 0 24 24" fill="none" stroke="#0e3b36" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 13l2-6a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 6" />
          <path d="M3 13v5h2v2h2v-2h10v2h2v-2h2v-5z" />
          <path d="M7.5 16h.01" /><path d="M16.5 16h.01" />
        </svg>
      </div>
    ),
    { width: px, height: px },
  );
}
