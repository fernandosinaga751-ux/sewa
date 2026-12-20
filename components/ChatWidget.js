'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/icons';
import { buildIndex, answer } from '@/lib/chatbot';
import { safeHref } from '@/lib/celebration';

const KEY = 'cb:v1';
const track = (name, p) => {
  try {
    if (typeof window.gtag === 'function') window.gtag('event', name, p || {});
    else if (window.dataLayer) window.dataLayer.push({ event: name, ...(p || {}) });
  } catch (e) { /* abaikan */ }
};

// Teks jawaban sederhana: **tebal**, [teks](link), baris diawali "- " menjadi daftar. Dirender sebagai elemen React (bukan HTML mentah), jadi aman.
export function Inline({ text, onNav }) {
  const out = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0, m, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={i++}>{m[1]}</strong>);
    else {
      const href = safeHref(m[3]);
      if (!href) out.push(m[2]);
      else if (href.startsWith('/')) out.push(<Link key={i++} href={href} onClick={onNav}>{m[2]}</Link>);
      else out.push(<a key={i++} href={href} target="_blank" rel="noopener">{m[2]}</a>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
export function Rich({ text, onNav }) {
  const blocks = [];
  let ul = null, p = null;
  String(text || '').split('\n').forEach((line, i) => {
    if (/^\s*[-•]\s+/.test(line)) { p = null; if (!ul) { ul = []; blocks.push({ t: 'ul', items: ul }); } ul.push(line.replace(/^\s*[-•]\s+/, '')); }
    else if (!line.trim()) { ul = null; p = null; }
    else { ul = null; if (!p) { p = []; blocks.push({ t: 'p', lines: p }); } p.push(line); }
    void i;
  });
  return blocks.map((b, i) => (b.t === 'ul'
    ? <ul key={i}>{b.items.map((x, j) => <li key={j}><Inline text={x} onNav={onNav} /></li>)}</ul>
    : <p key={i}>{b.lines.map((x, j) => <span key={j}>{j > 0 && <br />}<Inline text={x} onNav={onNav} /></span>)}</p>));
}

export default function ChatWidget({ name = 'Asisten Virtual' }) {
  const [open, setOpen] = useState(false);
  const [kb, setKb] = useState(null);       // null = belum dimuat, false = gagal
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [hint, setHint] = useState(false);
  const home = usePathname() === '/';
  const box = useRef(null), inp = useRef(null), btn = useRef(null), loading = useRef(false);
  const ix = useMemo(() => (kb ? buildIndex(kb.entries) : null), [kb]);
  const byId = useMemo(() => new Map((kb ? kb.entries : []).map((e) => [e.id, e])), [kb]);

  // pulihkan percakapan dalam satu sesi tab
  useEffect(() => {
    try {
      const v = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (v && Array.isArray(v.msgs)) setMsgs(v.msgs);
      if (v && v.open) setOpen(true);
    } catch (e) { /* abaikan */ }
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ open, msgs: msgs.slice(-30) })); } catch (e) { /* abaikan */ }
  }, [open, msgs]);

  const load = useCallback(async () => {
    if (kb || loading.current) return;
    loading.current = true;
    try {
      const r = await fetch('/api/chat-kb');
      if (!r.ok) throw new Error('x');
      setKb(await r.json());
    } catch (e) { setKb(false); } finally { loading.current = false; }
  }, [kb]);

  useEffect(() => { if (open) load(); }, [open, load]);
  useEffect(() => {
    if (kb && kb.entries && msgs.length === 0) setMsgs([{ from: 'bot', text: kb.welcome, chips: true }]);
  }, [kb]); // eslint-disable-line

  // sapaan di dekat tombol chat: di halaman utama muncul lebih cepat, sekali per sesi
  useEffect(() => {
    if (!home) return undefined;
    let seen = false;
    try { seen = sessionStorage.getItem('cb:hint') === '1'; } catch (e) { /* abaikan */ }
    if (seen) return undefined;
    const a = setTimeout(() => { setHint(true); try { sessionStorage.setItem('cb:hint', '1'); } catch (e) { /* abaikan */ } }, 1200);
    const b = setTimeout(() => setHint(false), 21000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [home]);

  // fokus, tombol Esc, kunci gulir halaman di layar kecil
  useEffect(() => {
    if (!open) return undefined;
    const k = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', k);
    const small = window.matchMedia('(max-width: 560px)').matches;
    if (small) document.body.style.overflow = 'hidden';
    setTimeout(() => inp.current && inp.current.focus({ preventScroll: true }), 80);
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open]); // eslint-disable-line
  useEffect(() => { const el = box.current; if (el) el.scrollTop = el.scrollHeight; }, [msgs, typing, open]);

  const close = () => { setOpen(false); setTimeout(() => btn.current && btn.current.focus({ preventScroll: true }), 0); };
  const openChat = () => { setOpen(true); setHint(false); track('chat_open'); };
  const onNav = () => { if (window.matchMedia('(max-width: 560px)').matches) setOpen(false); };

  const waHref = (msg) => `https://wa.me/${kb ? kb.wa : ''}?text=${encodeURIComponent(msg)}`;
  const ctaOf = (c, q) => {
    if (!c || !c.type) return null;
    if (c.type === 'wa') return { text: c.text || 'Chat WhatsApp', href: waHref(c.msg || `Halo, saya ingin bertanya: ${q}`), ext: true };
    const href = safeHref(c.url);
    return href ? { text: c.text, href, ext: !href.startsWith('/') } : null;
  };

  const reply = (m, q) => {
    const wait = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 350 + Math.min(650, String(m.text || '').length * 3);
    setTyping(true);
    setTimeout(() => { setTyping(false); setMsgs((x) => [...x, { from: 'bot', ...m }]); }, wait);
    void q;
  };
  const respondEntry = (e, related = [], unknown = []) => reply({
    text: unknown.length ? `Saya belum punya info khusus tentang "${unknown.join('", "')}". Ini jawaban yang paling mendekati:\n\n${e.a}` : e.a,
    cta: ctaOf(e.cta, e.q), related: related.map((r) => ({ id: r.id, q: r.label || r.q })),
  });
  const logQ = (t) => fetch('/api/chat-log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: t }), keepalive: true }).catch(() => {});

  const ask = (q) => {
    const t = String(q || '').trim().slice(0, 200);
    if (!t || !ix || typing) return;
    setMsgs((x) => [...x, { from: 'me', text: t }]);
    setText('');
    if (kb.ai) { askAi(t); return; }
    local(t);
  };
  // jawaban AI (server /api/chat-ai). Kalau gagal atau dibatasi, otomatis memakai jawaban bawaan.
  const askAi = (t) => {
    const hist = msgs.slice(-6).map((m) => ({ role: m.from === 'me' ? 'user' : 'assistant', content: String(m.text || '') })).filter((m) => m.content);
    setTyping(true);
    fetch('/api/chat-ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: t, history: hist }) })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('ai'))))
      .then((d) => {
        if (!d || !d.text) throw new Error('ai');
        setTyping(false);
        setMsgs((x) => [...x, { from: 'bot', text: d.text, cta: d.wa ? { text: 'Chat admin via WhatsApp', href: waHref(`Halo, saya ingin bertanya: ${t}`), ext: true } : null }]);
        track('chat_question', { result: 'ai' });
        if (d.wa) logQ(t);
      })
      .catch(() => { setTyping(false); local(t); });
  };
  const local = (t) => {
    const r = answer(ix, t, { brand: kb.brand });
    track('chat_question', { result: r.kind });
    if (r.kind === 'answer') { respondEntry(r.entry, r.related, r.unknown); if (r.unknown && r.unknown.length) logQ(t); }
    else if (r.kind === 'suggest') {
      reply({ text: 'Saya belum yakin dengan maksud Anda. Apakah salah satu ini yang Anda cari? Kalau bukan, tanya langsung ke admin ya.', related: r.options.map((o) => ({ id: o.id, q: o.label || o.q })), cta: { text: 'Tanya admin via WhatsApp', href: waHref(`Halo, saya ingin bertanya: ${t}`), ext: true } });
      logQ(t);
    }
    else if (r.kind === 'small') reply({ text: r.reply, chips: !r.handoff, cta: r.handoff ? { text: 'Chat admin via WhatsApp', href: waHref('Halo, saya ingin bertanya'), ext: true } : null });
    else {
      reply({ text: kb.fallback, cta: { text: 'Tanya admin via WhatsApp', href: waHref(`Halo, saya ingin bertanya: ${t}`), ext: true } });
      logQ(t);
    }
  };
  // memilih pertanyaan yang disarankan: tampilkan jawaban entri itu langsung
  const pick = (id, label) => {
    const e = byId.get(id);
    if (!e || typing) return;
    setMsgs((x) => [...x, { from: 'me', text: label || e.q }]);
    track('chat_question', { result: 'pick' });
    respondEntry(e, []);
  };
  const submit = (ev) => { ev.preventDefault(); ask(text); };

  const quick = useMemo(() => {
    if (!kb || !kb.entries) return [];
    const q = kb.entries.filter((e) => e.quick);
    const manual = q.filter((e) => !String(e.id).startsWith('auto-'));
    return [...manual, ...q.filter((e) => String(e.id).startsWith('auto-'))].slice(0, 6);
  }, [kb]);

  const Chips = () => (quick.length ? <div className="cb-chips">{quick.map((e) => <button type="button" key={e.id} onClick={() => pick(e.id, e.label || e.q)}>{e.label || e.q}</button>)}</div> : null);

  return (
    <>
      {!open && (
        <>
          {hint && <button type="button" className="cb-hint" onClick={openChat}>Hallo, ada yang bisa di bantu seputar Rental Mobil Medan? <b>Tanya di sini</b></button>}
          <button ref={btn} type="button" className="cb-fab" onClick={openChat} onMouseEnter={load} onFocus={load} aria-label="Buka chat, tanya jawab otomatis"><Icon n="chat" size={26} /></button>
        </>
      )}
      {open && (
        <section className="cb" role="dialog" aria-label={name}>
          <header className="cb-h">
            <span className="cb-av" aria-hidden="true"><Icon n="chat" size={20} /></span>
            <div className="cb-ht"><b>{name}</b><small><i aria-hidden="true" />Online, menjawab otomatis</small></div>
            {kb && <a className="cb-hb" href={waHref('Halo, saya ingin bertanya')} target="_blank" rel="noopener" aria-label="Chat admin lewat WhatsApp" title="Chat admin lewat WhatsApp"><Icon n="wa" size={19} /></a>}
            <button type="button" className="cb-hb" onClick={close} aria-label="Tutup chat"><Icon n="close" size={20} /></button>
          </header>
          <div className="cb-ms" ref={box} role="log" aria-live="polite">
            {kb === null && msgs.length === 0 && <p className="cb-note">Memuat…</p>}
            {kb === false && <div className="cb-m bot"><p>Maaf, chat otomatis sedang tidak bisa dimuat. Silakan tanya langsung lewat WhatsApp.</p></div>}
            {msgs.map((m, i) => (
              <div key={i} className={`cb-m ${m.from}`}>
                {m.from === 'bot' ? <Rich text={m.text} onNav={onNav} /> : <p>{m.text}</p>}
                {m.cta && <a className="cb-cta" href={m.cta.href} {...(m.cta.ext ? { target: '_blank', rel: 'noopener' } : { onClick: onNav })}>{m.cta.text}</a>}
                {m.related && m.related.length > 0 && <div className="cb-rel"><small>Pertanyaan terkait:</small>{m.related.map((r) => <button type="button" key={r.id} onClick={() => pick(r.id, r.q)}>{r.q}</button>)}</div>}
                {m.chips && i === msgs.length - 1 && <Chips />}
              </div>
            ))}
            {typing && <div className="cb-m bot cb-dots" aria-label="Sedang mengetik"><i /><i /><i /></div>}
          </div>
          <form className="cb-f" onSubmit={submit}>
            <label className="sr-only" htmlFor="cb-in">Ketik pertanyaan Anda</label>
            <input id="cb-in" ref={inp} value={text} maxLength={200} autoComplete="off" onChange={(e) => setText(e.target.value)} placeholder={kb ? 'Ketik pertanyaan Anda…' : 'Memuat…'} disabled={!kb} />
            <button type="submit" disabled={!kb || !text.trim() || typing} aria-label="Kirim"><Icon n="tg" size={20} /></button>
          </form>
        </section>
      )}
    </>
  );
}
