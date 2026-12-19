'use client';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/icons';
import { imageSrc, videoPoster, videoSources, todayWib } from '@/lib/celebration';

const Svg = ({ children }) => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;

// Foto atau video perayaan. Foto/video ditampilkan utuh (tidak terpotong) di atas latar blur dari gambar yang sama,
// jadi poster tegak maupun video lanskap sama-sama rapi.
function Media({ c, priority }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const isVid = c.kind === 'video';
  const bg = isVid ? videoPoster(c.media, 96) : imageSrc(c.media, 96);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { v.pause(); setPlaying(false); return; }
    v.play().catch(() => setPlaying(false));
  }, [c.media]);

  const toggle = () => { const v = ref.current; if (!v) return; if (v.paused) v.play().catch(() => {}); else v.pause(); };
  const sound = () => { const v = ref.current; if (!v) return; v.muted = !v.muted; setMuted(v.muted); };

  return (
    <div className="cel-m">
      {bg && <i className="cel-bg" style={{ backgroundImage: `url("${bg}")` }} aria-hidden="true" />}
      {isVid ? (
        <>
          <video ref={ref} autoPlay muted loop playsInline preload="metadata" poster={videoPoster(c.media) || undefined} aria-label={c.title || 'Video perayaan'}
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}>
            {videoSources(c.media).map((s) => <source key={s.src} src={s.src} type={s.type} />)}
          </video>
          <div className="cel-ctl">
            <button type="button" onClick={toggle} aria-label={playing ? 'Jeda video' : 'Putar video'}>
              <Svg>{playing ? <><path d="M8 5v14" /><path d="M16 5v14" /></> : <path d="M7 4l13 8-13 8z" />}</Svg>
            </button>
            <button type="button" onClick={sound} aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}>
              <Svg><path d="M11 5L6 9H3v6h3l5 4z" />{muted ? <><path d="M22 9l-6 6" /><path d="M16 9l6 6" /></> : <><path d="M15.5 8.5a5 5 0 010 7" /><path d="M18.5 5.5a9 9 0 010 13" /></>}</Svg>
            </button>
          </div>
        </>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageSrc(c.media, 720)} srcSet={[480, 720, 1080].map((w) => `${imageSrc(c.media, w)} ${w}w`).join(', ')} sizes="(max-width:700px) 92vw, 560px" alt={c.title || 'Perayaan'} {...(priority ? { fetchPriority: 'high' } : { loading: 'lazy' })} decoding="async" />
      )}
    </div>
  );
}

function Text({ c, tag: H = 'h2' }) {
  const cta = c.cta;
  return (
    <div className="cel-t">
      {c.icon && <span className="cel-i" aria-hidden="true">{c.icon}</span>}
      {c.title && <H>{c.title}</H>}
      {c.greeting && <p>{c.greeting}</p>}
      {cta && <a className="cel-btn" href={cta.href} {...(cta.ext ? { target: '_blank', rel: 'noopener' } : {})}>{cta.text}</a>}
    </div>
  );
}

// Banner besar di bagian atas beranda
export function CelebrationBanner({ c }) {
  const solo = !c.title && !c.greeting && !c.cta;
  return (
    <section className="cel celth" data-th={c.theme || 'umum'} aria-label={c.title || 'Perayaan'}>
      <div className={`w cel-in${solo ? ' solo' : ''}`}>
        <Media c={c} priority />
        {!solo && <Text c={c} />}
      </div>
    </section>
  );
}

// Popup saat beranda dibuka: sekali per hari per perangkat. Tambahkan ?perayaan=1 pada alamat beranda untuk mencobanya kapan saja.
export function CelebrationPopup({ c }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    let force = false;
    try { force = /(^|[?&])perayaan=1(&|$)/.test(window.location.search); } catch (e) { /* abaikan */ }
    const key = `cel:${c.id}`;
    let seen = false;
    try { seen = localStorage.getItem(key) === todayWib(); } catch (e) { /* abaikan */ }
    if (seen && !force) return undefined;
    const t = setTimeout(() => setOpen(true), 900);
    return () => clearTimeout(t);
  }, [c.id]);

  const close = () => {
    setOpen(false);
    try { localStorage.setItem(`cel:${c.id}`, todayWib()); } catch (e) { /* abaikan */ }
  };
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    const k = (e) => e.key === 'Escape' && close();
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', k);
    box.current?.focus();
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; if (prev && prev.focus) prev.focus(); };
  }, [open]); // eslint-disable-line

  if (!open) return null;
  return (
    <div className="celp" onClick={close}>
      <div ref={box} tabIndex={-1} className="celp-b celth" data-th={c.theme || 'umum'} role="dialog" aria-modal="true" aria-label={c.title || 'Perayaan'} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="celp-x" onClick={close} aria-label="Tutup"><Icon n="close" size={20} /></button>
        <Media c={c} />
        {(c.title || c.greeting || c.cta) && <Text c={c} tag="h2" />}
      </div>
    </div>
  );
}
