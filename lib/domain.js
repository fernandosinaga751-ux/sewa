// Alat pindah domain: mencari dan mengganti alamat website lama di data (artikel, pengaturan, paket tour, dll.).
export const hostOf = (v) => String(v || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[/?#].*$/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Cocokkan alamat lama (dengan/tanpa https://, dengan/tanpa www). Alamat email (…@domainlama) sengaja TIDAK ikut diganti,
// karena kotak email di domain baru belum tentu ada.
export function patterns(oldHost) {
  const h = esc(oldHost);
  return {
    url: new RegExp(`(?<![@\\w.-])((?:https?:)?\\/\\/)?(?:www\\.)?${h}(?![\\w-])`, 'gi'),
    mail: new RegExp(`[\\w.+-]+@(?:www\\.)?${h}(?![\\w-])`, 'gi'),
  };
}

// Mengembalikan salinan data yang sudah diganti, daftar perubahan, dan alamat email yang dilewati
export function replaceDomain(data, oldHost, newHost) {
  const oh = hostOf(oldHost), nh = hostOf(newHost);
  const changes = [], skipped = [];
  if (!oh || !nh || oh === nh) return { data, changes, skipped };
  const { url, mail } = patterns(oh);
  const fix = (m, scheme) => (!scheme ? nh : scheme === '//' ? `//${nh}` : `https://${nh}`);
  const go = (v, path) => {
    if (typeof v === 'string') {
      mail.lastIndex = 0;
      if (mail.test(v)) skipped.push({ path, value: v.slice(0, 120) });
      url.lastIndex = 0;
      if (!url.test(v)) return v;
      url.lastIndex = 0;
      const out = v.replace(url, fix);
      changes.push({ path, before: v, after: out });
      return out;
    }
    if (Array.isArray(v)) return v.map((x, i) => go(x, `${path}[${i}]`));
    if (v && Object.getPrototypeOf(v) === Object.prototype) {
      const o = {};
      Object.keys(v).forEach((k) => { o[k] = go(v[k], path ? `${path}.${k}` : k); });
      return o;
    }
    return v; // angka, tanggal Firestore, dll. dibiarkan
  };
  return { data: go(data, ''), changes, skipped };
}
