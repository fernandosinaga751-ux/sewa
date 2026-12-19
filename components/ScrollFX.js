'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Elemen yang muncul perlahan saat di-scroll (hanya yang berada di bawah layar saat halaman dibuka)
const REVEAL = '.sh2,.sec>h2,.sec .sub,.car,.pak,.svc-i,.why li,.steps li,.fq,.cta,.cc,.pk,.sv-c,.chk li,.soc,.pb-in';

// Parallax: elemen ber-atribut data-par (gerak vertikal) / data-parx (gerak horizontal)
// di dalam wadah [data-pz] bergeser dengan kecepatan berbeda saat halaman di-scroll.
export default function ScrollFX() {
  const path = usePathname();
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const k = window.innerWidth < 700 ? 0.6 : 1;

    // ---- parallax ----
    const boxes = new Map();
    document.querySelectorAll('[data-par],[data-parx]').forEach((el) => {
      const box = el.closest('[data-pz]') || el.parentElement;
      if (!boxes.has(box)) boxes.set(box, []);
      boxes.get(box).push(el);
    });
    const vis = new Set();
    const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? vis.add(e.target) : vis.delete(e.target))), { rootMargin: '30% 0px' });
    boxes.forEach((_, b) => io.observe(b));
    let tick = false;
    const update = () => {
      tick = false;
      const vh = window.innerHeight;
      // 1) baca semua ukuran lebih dulu, 2) baru tulis style (menghindari forced reflow)
      const reads = [];
      vis.forEach((box) => {
        const r = box.getBoundingClientRect();
        reads.push([box, box.dataset.pzm === 'top' ? -window.scrollY : r.top + r.height / 2 - vh / 2]);
      });
      reads.forEach(([box, c]) => {
        (boxes.get(box) || []).forEach((el) => {
          const y = -c * (parseFloat(el.dataset.par) || 0) * k;
          const x = -c * (parseFloat(el.dataset.parx) || 0) * k;
          el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
        });
      });
    };
    const onScroll = () => { if (!tick) { tick = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    setTimeout(onScroll, 50);

    // ---- reveal saat scroll ----
    const rv = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, d = parseInt(el.dataset.d || '0', 10);
      rv.unobserve(el);
      el.style.transition = `opacity .8s cubic-bezier(.7,0,.2,1) ${d}ms, transform .8s cubic-bezier(.7,0,.2,1) ${d}ms`;
      el.classList.remove('pre');
      setTimeout(() => { el.style.transition = ''; }, 1000 + d);
    }), { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    const els = [...document.querySelectorAll(REVEAL)];
    const lim = window.innerHeight * 0.92;
    const tops = els.map((el) => el.getBoundingClientRect().top); // semua pembacaan sekaligus
    els.forEach((el, n) => {
      if (tops[n] < lim) return;
      const i = [...el.parentElement.children].indexOf(el);
      el.dataset.d = String((i % 6) * 80);
      el.classList.add('pre');
      rv.observe(el);
    });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      io.disconnect(); rv.disconnect();
    };
  }, [path]);
  return null;
}
