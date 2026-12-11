// Dijalankan otomatis sebelum "npm run build" (lewat script "prebuild").
// Halaman publik sekarang ada di app/(site)/. Jika file lama (app/page.js, app/armada, dst.) masih
// tertinggal di repo karena file baru hanya ditimpa tanpa menghapus yang lama, Next.js menolak build
// ("You cannot have two parallel pages ..."). Skrip ini menghapus sisa file lama itu.
const fs = require('fs');
const path = require('path');

const app = path.join(__dirname, '..', 'app');
if (!fs.existsSync(path.join(app, '(site)', 'page.js'))) process.exit(0);

['page.js', 'armada', 'artikel', 'kontak', 'layanan', 'icon.svg'].forEach((name) => {
  const p = path.join(app, name);
  if (fs.existsSync(p)) {
    fs.rmSync(p, { recursive: true, force: true });
    console.log(`[clean-stale] dihapus sisa file lama: app/${name}`);
  }
});

// Folder (site)/artikel diganti (site)/panduan-wisata. Hapus sisa folder lama jika file baru hanya ditimpa.
const oldPosts = path.join(app, '(site)', 'artikel');
if (fs.existsSync(path.join(app, '(site)', 'panduan-wisata')) && fs.existsSync(oldPosts)) {
  fs.rmSync(oldPosts, { recursive: true, force: true });
  console.log('[clean-stale] dihapus sisa file lama: app/(site)/artikel');
}
