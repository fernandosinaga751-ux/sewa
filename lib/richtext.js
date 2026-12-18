// Pengolah teks artikel (dipakai server & browser, tanpa library tambahan).
// - cleanHtml: membersihkan HTML hasil paste (Word, Google Docs, web) tapi tetap mempertahankan
//   judul, tebal, miring, daftar, tautan, gambar, tabel, dan rata teks. Tag/atribut berbahaya dibuang.
// - Artikel lama (teks biasa dengan "## subjudul") tetap tampil lewat legacyToHtml.
import { SITE, cldUrl } from './utils';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => esc(s).replace(/"/g, '&quot;');
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const dec = (s) => String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  e = e.toLowerCase();
  if (e[0] === '#') {
    const c = e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : '';
  }
  return NAMED[e] !== undefined ? NAMED[e] : m;
});

const ALIAS = {
  p: 'p', div: 'p', h1: 'h2', h2: 'h2', h3: 'h3', h4: 'h4', h5: 'h4', h6: 'h4',
  b: 'strong', strong: 'strong', i: 'em', em: 'em', u: 'u', ins: 'u', s: 's', strike: 's', del: 's',
  ul: 'ul', ol: 'ol', li: 'li', blockquote: 'blockquote', pre: 'pre', code: 'code', sub: 'sub', sup: 'sup',
  a: 'a', br: 'br', hr: 'hr', img: 'img', span: 'span',
  table: 'table', thead: 'thead', tbody: 'tbody', tfoot: 'tfoot', tr: 'tr', th: 'th', td: 'td',
};
const DROP = new Set(['script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template', 'title', 'head', 'xml', 'svg', 'math']);
const INLINE = new Set(['strong', 'em', 'u', 's', 'a', 'code', 'sub', 'sup', 'span']);
const TEXTBLOCK = new Set(['p', 'h2', 'h3', 'h4', 'li', 'td', 'th', 'pre']);
const HEAD = new Set(['h2', 'h3', 'h4']);
const CELL = new Set(['td', 'th']);
const SECTION = new Set(['table', 'thead', 'tbody', 'tfoot']);

const HOST = (() => { try { return new URL(SITE).host; } catch (e) { return ''; } })();
const isExt = (v) => { if (!/^https?:/i.test(v)) return false; try { return new URL(v).host !== HOST; } catch (e) { return true; } };

const getAttr = (raw, name) => {
  const m = new RegExp('(?:^|[\\s"\'/])' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s"\'>]+))', 'i').exec(raw || '');
  return m ? (m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2] : m[3]) : null;
};
const boldOf = (s) => {
  const m = /font-weight\s*:\s*([a-z0-9]+)/.exec(s);
  if (!m) return null;
  if (m[1] === 'normal') return false;
  if (m[1] === 'bold' || m[1] === 'bolder') return true;
  const x = Number(m[1]);
  return Number.isFinite(x) ? x >= 600 : null;
};

// Daftar dari Microsoft Word (paragraf bertanda "mso-list") diubah jadi <ul>/<ol>
function wordLists(h) {
  if (!/mso-list/i.test(h)) return h;
  h = h.replace(/<p\b[^>]*mso-list:(?!\s*none)[^>]*>([\s\S]*?)<\/p>/gi, (_, inner) => {
    const mk = /<!\[if !supportLists\]>([\s\S]*?)<!\[endif\]>/i.exec(inner);
    const mark = mk ? mk[1].replace(/<[^>]*>/g, '').replace(/&nbsp;|\s/g, '') : '';
    const ord = /^(\d+|[a-z]|[ivxlcdm]+)[.)]$/i.test(mark);
    const body = inner.replace(/<!\[if !supportLists\]>[\s\S]*?<!\[endif\]>/gi, '');
    return `\u0001${ord ? 'o' : 'u'}\u0002<li>${body}</li>`;
  });
  return h.replace(/\u0001([ou])\u0002<li>[\s\S]*?<\/li>\s*(?:\u0001\1\u0002<li>[\s\S]*?<\/li>\s*)*/g, (blk) => {
    const t = blk.charAt(1) === 'o' ? 'ol' : 'ul';
    return `<${t}>${blk.replace(/\u0001[ou]\u0002/g, '')}</${t}>`;
  });
}


// Deteksi otomatis: alamat web, email, dan nomor HP Indonesia di teks biasa -> tautan yang bisa diklik
const LINK_RE = /((?:https?:\/\/|www\.)[^\s<>"']+)|([A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)|((?:\+62|62|0)[\s-]?8\d{1,3}[\s-]?\d{3,4}[\s-]?\d{2,5})/g;
function linkify(s, rel = 'noopener') {
  let o = '', i = 0, m;
  LINK_RE.lastIndex = 0;
  while ((m = LINK_RE.exec(s))) {
    let tok = m[0], href = '';
    const prev = s[m.index - 1];
    if (m[1]) {
      tok = tok.replace(/[.,;:!?)\]}'"]+$/, '');
      if (tok.length < 8 || /^(https?:\/\/|www\.)$/i.test(tok)) continue;
      href = /^www\./i.test(tok) ? 'https://' + tok : tok;
      LINK_RE.lastIndex = m.index + tok.length;
    } else if (m[2]) {
      if (prev && /[\w.@-]/.test(prev)) continue;
      href = 'mailto:' + tok;
    } else {
      const d = tok.replace(/\D/g, '');
      if ((prev && /[\d+]/.test(prev)) || d.length < 10 || d.length > 14) continue;
      href = 'tel:+' + (d.startsWith('0') ? '62' + d.slice(1) : d);
    }
    const h = dec(href);
    o += s.slice(i, m.index).replace(/>/g, '&gt;')
      + `<a href="${attr(h)}"${isExt(h) ? ` target="_blank" rel="${rel}"` : ''}>${tok}</a>`;
    i = m.index + tok.length;
  }
  return o + s.slice(i).replace(/>/g, '&gt;');
}

// Pilihan (opt):
//  render : untuk tampil di website (gambar lazy + Cloudinary, tautan luar diberi nofollow)
//  shift  : geser level judul agar urutan H1 > H2 > H3 tetap benar di dalam bagian halaman
//           (contoh shift 1: judul H2 hasil paste menjadi H3, karena H2 sudah dipakai judul bagian)
//  alt    : teks alt cadangan untuk gambar hasil paste yang tidak punya alt
export function cleanHtml(input, opt = {}) {
  const src = wordLists(String(input || ''));
  const shift = Math.max(0, Math.min(3, Number(opt.shift) || 0));
  const norm = (tag) => { const n = ALIAS[tag]; return shift && HEAD.has(n) ? 'h' + Math.min(4, Number(n[1]) + shift) : n; };
  const REL = opt.render ? 'noopener nofollow' : 'noopener';
  let altN = 0;
  const out = [];
  const st = [];
  const closeTop = () => { out.push(st.pop().c); };
  const top = () => st[st.length - 1];
  const inTextBlock = () => st.some((e) => TEXTBLOCK.has(e.n));
  const ensureBlock = () => { if (!inTextBlock()) { out.push('<p>'); st.push({ n: 'p', c: '</p>' }); } };
  const popFlow = () => { while (st.length) { const n = top().n; if (INLINE.has(n) || n === 'p' || HEAD.has(n)) closeTop(); else break; } };
  const inHead = () => st.some((e) => HEAD.has(e.n));
  const inLink = () => st.some((e) => e.n === 'a' && e.c);
  const flag = (k) => st.some((e) => e[k]);
  const align = (raw, style) => {
    const m = /text-align\s*:\s*(center|right|justify)/.exec(style) || /(?:^|\s)align\s*=\s*["']?(center|right|justify)/i.exec(raw);
    return m ? ` class="al-${{ center: 'c', right: 'r', justify: 'j' }[m[1].toLowerCase()]}"` : '';
  };

  const text = (t) => {
    const inPre = st.some((e) => e.n === 'pre');
    const s = inPre ? t : t.replace(/\s+/g, ' ');
    if (!inPre && !s.trim()) { if (inTextBlock()) out.push(' '); return; }
    ensureBlock();
    out.push(inPre || inLink() || st.some((e) => e.n === 'code') ? s.replace(/>/g, '&gt;') : linkify(s, REL));
  };

  const openTag = (tag, raw) => {
    const n = norm(tag);
    if (!n) return;
    const style = (getAttr(raw, 'style') || '').toLowerCase();

    if (n === 'br') { if (inTextBlock()) out.push('<br>'); return; }
    if (n === 'hr') { popFlow(); out.push('<hr>'); return; }
    if (n === 'img') {
      let s = dec(getAttr(raw, 'src') || '').trim();
      if (/^http:\/\//i.test(s)) s = 'https://' + s.slice(7);
      if (!/^https:\/\/\S+$/i.test(s)) return;
      let alt = dec(getAttr(raw, 'alt') || '').trim();
      if (!alt && opt.alt) { altN += 1; alt = altN > 1 ? `${opt.alt} - foto ${altN}` : opt.alt; }
      ensureBlock();
      const u = opt.render ? cldUrl(s, 'c_limit,w_1400,f_auto,q_auto') : s;
      out.push(`<img src="${attr(u)}" alt="${attr(alt)}"${opt.render ? ' loading="lazy" decoding="async"' : ''}>`);
      return;
    }
    if (n === 'p' || HEAD.has(n)) { popFlow(); out.push(`<${n}${align(raw, style)}>`); st.push({ n, c: `</${n}>` }); return; }
    if (n === 'ul' || n === 'ol') {
      popFlow();
      const start = n === 'ol' ? Number(dec(getAttr(raw, 'start') || '')) : 0;
      out.push(`<${n}${start > 1 && start < 1000 ? ` start="${Math.floor(start)}"` : ''}>`);
      st.push({ n, c: `</${n}>` });
      return;
    }
    if (n === 'li') {
      popFlow();
      if (st.length && top().n === 'li') closeTop();
      if (!st.length || (top().n !== 'ul' && top().n !== 'ol')) { out.push('<ul>'); st.push({ n: 'ul', c: '</ul>' }); }
      out.push('<li>'); st.push({ n: 'li', c: '</li>' });
      return;
    }
    if (n === 'blockquote' || n === 'pre') { popFlow(); out.push(`<${n}>`); st.push({ n, c: `</${n}>` }); return; }
    if (n === 'table') { popFlow(); out.push('<div class="tbl"><table>'); st.push({ n, c: '</table></div>' }); return; }
    if (n === 'thead' || n === 'tbody' || n === 'tfoot') {
      popFlow();
      while (st.length && ['td', 'th', 'tr', 'thead', 'tbody', 'tfoot'].includes(top().n)) closeTop();
      if (!st.length || top().n !== 'table') return;
      out.push(`<${n}>`); st.push({ n, c: `</${n}>` });
      return;
    }
    if (n === 'tr') {
      popFlow();
      while (st.length && (CELL.has(top().n) || top().n === 'tr')) closeTop();
      if (!st.length || !SECTION.has(top().n)) return;
      out.push('<tr>'); st.push({ n, c: '</tr>' });
      return;
    }
    if (CELL.has(n)) {
      popFlow();
      if (st.length && CELL.has(top().n)) closeTop();
      if (st.length && SECTION.has(top().n)) { out.push('<tr>'); st.push({ n: 'tr', c: '</tr>' }); }
      if (!st.length || top().n !== 'tr') return;
      const cs = Number(dec(getAttr(raw, 'colspan') || '')), rs = Number(dec(getAttr(raw, 'rowspan') || ''));
      out.push(`<${n}${cs > 1 && cs <= 20 ? ` colspan="${Math.floor(cs)}"` : ''}${rs > 1 && rs <= 20 ? ` rowspan="${Math.floor(rs)}"` : ''}>`);
      st.push({ n, c: `</${n}>` });
      return;
    }
    if (n === 'a') {
      const v = dec(getAttr(raw, 'href') || '').trim();
      const t = v.replace(/[\u0000-\u0020\u007f-\u009f]/g, '');
      if (!v || !/^(https?:\/\/|mailto:|tel:|#|\/(?![/\\]))/i.test(t) || inLink()) { st.push({ n: 'a', c: '' }); return; }
      ensureBlock();
      out.push(`<a href="${attr(v)}"${isExt(v) ? ` target="_blank" rel="${REL}"` : ''}>`);
      st.push({ n: 'a', c: '</a>' });
      return;
    }
    if (n === 'span') {
      const ops = [], cls = [];
      const e = { n: 'span', c: '' };
      if (boldOf(style) === true && !flag('b') && !inHead()) { ops.push('<strong>'); cls.push('</strong>'); e.b = true; }
      if (/font-style\s*:\s*italic/.test(style) && !flag('i')) { ops.push('<em>'); cls.push('</em>'); e.i = true; }
      if (/text-decoration[^;]*underline/.test(style) && !flag('u') && !inLink()) { ops.push('<u>'); cls.push('</u>'); e.u = true; }
      if (/text-decoration[^;]*line-through/.test(style) && !flag('s')) { ops.push('<s>'); cls.push('</s>'); e.s = true; }
      const va = /vertical-align\s*:\s*(super|sub)/.exec(style);
      if (va) { const t = va[1] === 'super' ? 'sup' : 'sub'; ops.push(`<${t}>`); cls.push(`</${t}>`); }
      if (ops.length) { ensureBlock(); out.push(ops.join('')); }
      e.c = cls.reverse().join('');
      st.push(e);
      return;
    }
    // strong, em, u, s, code, sub, sup
    const fk = { strong: 'b', em: 'i', u: 'u', s: 's' }[n];
    const normal = (n === 'strong' && boldOf(style) === false) || (n === 'em' && /font-style\s*:\s*normal/.test(style));
    const dup = fk && (flag(fk) || (n === 'strong' && inHead()) || (n === 'u' && inLink()));
    if (normal || dup) { st.push({ n, c: '' }); return; }
    ensureBlock();
    out.push(`<${n}>`);
    const e = { n, c: `</${n}>` };
    if (fk) e[fk] = true;
    st.push(e);
  };

  const closeTag = (tag) => {
    const n = norm(tag);
    if (!n || n === 'br' || n === 'hr' || n === 'img') return;
    let i = -1;
    for (let k = st.length - 1; k >= 0; k--) if (st[k].n === n) { i = k; break; }
    if (i < 0) return;
    while (st.length > i) closeTop();
  };

  const re = /<!--[\s\S]*?-->|<[!?][^>]*>|<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|[^<]+|</g;
  let m, skip = null, depth = 0;
  while ((m = re.exec(src))) {
    const tok = m[0];
    const tag = m[2] ? m[2].toLowerCase() : '';
    if (skip) {
      if (tag === skip) { if (m[1]) { if (--depth <= 0) skip = null; } else if (!/\/\s*$/.test(m[3])) depth++; }
      continue;
    }
    if (tag) {
      if (DROP.has(tag)) { if (!m[1] && !/\/\s*$/.test(m[3])) { skip = tag; depth = 1; } continue; }
      if (m[1]) closeTag(tag); else openTag(tag, m[3]);
    } else if (tok === '<') text('&lt;');
    else if (tok[0] !== '<') text(tok);
  }
  while (st.length) closeTop();

  let h = out.join('');
  h = h.replace(/(<(?:p|h[234]|li|td|th|blockquote)(?: [^>]*)?>)\s+/g, '$1').replace(/\s+(<\/(?:p|h[234]|li|td|th)>)/g, '$1');
  h = h.replace(/<(strong|em|u|s|sup|sub|code)>\s*<\/\1>/g, '');
  h = h.replace(/<(p|h[234]|li)(?: [^>]*)?>(?:\s|&nbsp;|<br>)*<\/\1>/g, '');
  return h.trim();
}

// Teks biasa hasil paste -> HTML. Baris kosong = paragraf baru, baris biasa = pindah baris.
// Awalan "## " (judul), "- " atau "* " (daftar), "1. " (daftar nomor) dan **tebal** ikut dikenali.
export function textToHtml(t) {
  const lines = String(t || '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let para = [], list = null, tb = null;
  const inl = (s) => esc(s).replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
  const flushP = () => { if (para.length) { out.push('<p>' + para.map(inl).join('<br>') + '</p>'); para = []; } };
  const flushL = () => { if (list) { out.push(`<${list.t}>` + list.items.map((i) => `<li>${inl(i)}</li>`).join('') + `</${list.t}>`); list = null; } };
  // Baris tabel: kolom dipisah tab (copy dari Excel/Sheets/web) atau tanda | (gaya markdown)
  const rowOf = (raw) => {
    const l = raw.replace(/\s+$/, '');
    if (l.includes('\t') && l.split('\t').filter((c) => c.trim()).length >= 2) return { k: 'tab', c: l.split('\t').map((c) => c.trim()) };
    const tl = l.trim();
    if (/^\|.*\|$/.test(tl) || (tl.match(/ \| /g) || []).length >= 1 && tl.split('|').length >= 3) return { k: 'pipe', c: tl.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim()) };
    return null;
  };
  const flushT = () => {
    if (!tb) return;
    const sep = (r) => r.every((c) => /^:?-{2,}:?$/.test(c));
    const hasSep = tb.rows.length > 1 && sep(tb.rows[1]);
    const rows = tb.rows.filter((r) => !sep(r));
    tb = null;
    if (rows.length < 2) { para.push(...rows.map((r) => r.join(' '))); return; }
    const n = Math.max(...rows.map((r) => r.length));
    const pad = (r) => Array.from({ length: n }, (_, i) => r[i] || '');
    const num = (c) => /\d/.test(c) && /^(rp\.?|idr|usd|\$)?\s*[\d.,\s]+(%|jt|rb|k)?$/i.test(c);
    const hdr = hasSep || !rows[0].some(num);
    const tr = (r, tag) => '<tr>' + pad(r).map((c) => `<${tag}>${inl(c)}</${tag}>`).join('') + '</tr>';
    out.push('<table>' + (hdr ? `<thead>${tr(rows[0], 'th')}</thead>` : '') + '<tbody>' + rows.slice(hdr ? 1 : 0).map((r) => tr(r, 'td')).join('') + '</tbody></table>');
  };
  for (const raw of lines) {
    const l = raw.trim();
    let m;
    const row = l ? rowOf(raw) : null;
    if (row) {
      if (tb && tb.k !== row.k) flushT();
      if (!tb) { flushP(); flushL(); tb = { k: row.k, rows: [] }; }
      tb.rows.push(row.c);
      continue;
    }
    flushT();
    if (!l) { flushP(); flushL(); continue; }
    if ((m = /^(#{1,6})\s+(.+)$/.exec(l))) { flushP(); flushL(); const lv = m[1].length <= 2 ? 'h2' : 'h3'; out.push(`<${lv}>${inl(m[2])}</${lv}>`); continue; }
    if ((m = /^[-*\u2022]\s+(.+)$/.exec(l))) { flushP(); if (!list || list.t !== 'ul') { flushL(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = /^\d{1,2}[.)]\s+(.+)$/.exec(l))) { flushP(); if (!list || list.t !== 'ol') { flushL(); list = { t: 'ol', items: [] }; } list.items.push(m[1]); continue; }
    flushL();
    para.push(l);
  }
  flushT();
  flushP(); flushL();
  return out.join('');
}

// Artikel lama: teks biasa, paragraf dipisah baris kosong, "## " = subjudul
export function legacyToHtml(text) {
  return String(text || '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).map((b) => {
    if (b.startsWith('### ')) return `<h3>${esc(b.slice(4).trim())}</h3>`;
    if (b.startsWith('## ')) return `<h2>${esc(b.slice(3).trim())}</h2>`;
    const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length && lines.every((l) => l.startsWith('- '))) return `<ul>${lines.map((l) => `<li>${esc(l.slice(2))}</li>`).join('')}</ul>`;
    return `<p>${esc(lines.join(' '))}</p>`;
  }).join('');
}

export const isHtml = (body, fmt) => fmt === 'html' || /^\s*<(p|h[1-6]|ul|ol|div|blockquote|table|img|figure)[\s>/]/i.test(String(body || ''));

// HTML siap tampil di website (sudah dibersihkan)
export const bodyHtml = (body, fmt, opt) => (isHtml(body, fmt) ? cleanHtml(body, { ...opt, render: true }) : legacyToHtml(body));
// HTML untuk dimuat ke editor admin
export const editorHtml = (body, fmt) => (isHtml(body, fmt) ? cleanHtml(body) : legacyToHtml(body));

export function toText(html) {
  return dec(String(html || '')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/(p|h[1-6]|li|tr|blockquote|div|ul|ol|table)>|<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
}
export const plainBody = (body, fmt) => toText(isHtml(body, fmt) ? body : legacyToHtml(body));
// true jika ada isi yang tampil (teks atau gambar); dipakai untuk menyembunyikan bagian yang kosong
export const hasContent = (body, fmt) => !!plainBody(body, fmt) || /<img\b/i.test(String(body || ''));
export const wordCount = (body, fmt) => { const t = plainBody(body, fmt); return t ? t.split(' ').length : 0; };
export const readMin = (body, fmt) => Math.max(1, Math.round(wordCount(body, fmt) / 200));
export function excerpt(body, fmt, n = 155) {
  const t = plainBody(body, fmt);
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), n - 30)).replace(/[\s,;:.\-–]+$/, '') + '…';
}

// ===== Itinerary: ubah daftar "08.00 – Judul kegiatan + keterangan" hasil paste menjadi jadwal yang rapi =====
// Bekerja pada HTML yang sudah dibersihkan (cleanHtml), jadi aman untuk ditampilkan.
const TIME = '(\\d{1,2}[.:]\\d{2}(?:\\s*(?:-|\\u2013|\\u2014|s/d|sd|hingga)\\s*\\d{1,2}[.:]\\d{2})?(?:\\s*(?:WIB|WITA|WIT))?)';
const TIME_RE = new RegExp(`^((?:\\s*<(?:strong|b|em)>)*)\\s*${TIME}\\s*((?:</(?:strong|b|em)>\\s*)*)\\s*(?:[-\\u2013\\u2014:|]\\s*)?`, 'i');
const txt = (h) => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const normT = (h) => txt(h).replace(/&amp;/g, '&').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Cari daftar <ul>/<ol> paling luar beserta isinya
function topLists(html) {
  const re = /<(\/?)(ul|ol)\b[^>]*>/gi;
  const out = [];
  let depth = 0, start = -1, innerStart = -1, m;
  while ((m = re.exec(html))) {
    if (!m[1]) { if (depth === 0) { start = m.index; innerStart = re.lastIndex; } depth += 1; }
    else if (depth > 0) { depth -= 1; if (depth === 0) out.push({ start, end: re.lastIndex, inner: html.slice(innerStart, m.index) }); }
  }
  return out;
}
// Pecah isi daftar menjadi item <li> paling luar
function topItems(inner) {
  const re = /<(\/?)li\b[^>]*>/gi;
  const out = [];
  let depth = 0, innerStart = -1, m;
  while ((m = re.exec(inner))) {
    if (!m[1]) { if (depth === 0) innerStart = re.lastIndex; depth += 1; }
    else if (depth > 0) { depth -= 1; if (depth === 0) out.push(inner.slice(innerStart, m.index)); }
  }
  return out;
}
// Buang tag format yang tidak berpasangan agar potongan HTML tidak merusak halaman
function balance(html) {
  const stack = [];
  const out = String(html).replace(/<(\/?)(strong|em|a|code)\b[^>]*>/gi, (tag, close, name) => {
    name = name.toLowerCase();
    if (!close) { stack.push(name); return tag; }
    const i = stack.lastIndexOf(name);
    if (i < 0) return '';
    const closers = stack.splice(i).reverse().map((n) => `</${n}>`);
    return closers.join('');
  });
  return out + stack.reverse().map((n) => `</${n}>`).join('');
}
const plainFmt = (h) => String(h).replace(/<\/?(strong|b|em)>/gi, '').trim();
const segs = (inner) => String(inner).replace(/^\s*<p[^>]*>/i, '').replace(/<\/p>\s*$/i, '').split(/<br\s*\/?>|<\/p>\s*<p[^>]*>/i).map((x) => x.trim()).filter((x) => txt(x) || /<img\b/i.test(x));

function parseItem(li) {
  const nested = topLists(li);
  let rest = li, desc = [];
  for (let i = nested.length - 1; i >= 0; i -= 1) {
    desc = topItems(nested[i].inner).map((x) => segs(x).join(' ')).filter(Boolean).concat(desc);
    rest = rest.slice(0, nested[i].start) + rest.slice(nested[i].end);
  }
  const s = segs(rest);
  if (!s.length) return null;
  let head = s.shift();
  let time = '';
  const m = head.match(TIME_RE);
  if (m) { time = m[2].replace(/\s+/g, ' ').replace(/\s*[\u2014]\s*/g, '\u2013'); head = head.slice(m[0].length); }
  if (!txt(head) && s.length) head = s.shift();
  return { time, title: plainFmt(head), desc: s.concat(desc).map(balance) };
}

// Ubah satu daftar menjadi jadwal bila sebagian besar itemnya diawali jam; jika bukan, kembalikan null
function listToTimeline(inner) {
  const items = topItems(inner).map(parseItem).filter((x) => x && txt(x.title));
  if (items.length < 2 || items.filter((x) => x.time).length < Math.ceil(items.length * 0.6)) return null;
  const wide = items.some((x) => x.time.length > 6);
  const rows = items.map((x) => `<li><span class="tl-time">${x.time}</span><div class="tl-c"><span class="tl-t">${x.title}</span>${x.desc.map((d) => `<p>${d}</p>`).join('')}</div></li>`).join('');
  return `<ol class="tl${wide ? ' tl-r' : ''}">${rows}</ol>`;
}

// Isi itinerary satu hari: judul yang sama dengan judul hari dibuang (tidak ditulis dua kali), jadwal jam dirapikan
export function itineraryHtml(body, dayTitle, opt = {}) {
  let html = bodyHtml(body, undefined, { shift: 2, ...opt });
  const h = html.match(/^\s*<(h[2-4]|p)>(?:\s*<(?:strong|b)>)?([\s\S]*?)(?:<\/(?:strong|b)>\s*)?<\/\1>/i);
  if (h && dayTitle && normT(h[2]) && normT(h[2]) === normT(dayTitle)) html = html.slice(h[0].length);
  const lists = topLists(html);
  for (let i = lists.length - 1; i >= 0; i -= 1) {
    const tl = listToTimeline(lists[i].inner);
    if (tl) html = html.slice(0, lists[i].start) + tl + html.slice(lists[i].end);
  }
  return html;
}
