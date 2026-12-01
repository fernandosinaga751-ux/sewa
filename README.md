# Sewa Mobil Di Medan Terpercaya (Next.js + Firebase + Cloudinary + Vercel)

Data (mobil, harga, artikel, pengaturan) disimpan di Firebase Firestore. Semua foto disimpan di Cloudinary. Halaman publik dirender di server (ISR, update tiap 60 detik) sehingga terbaca penuh oleh Google.

## 1. Firebase (data + login admin)
1. https://console.firebase.google.com > buat project > tambahkan **Web app**, salin config ke Environment Variables (lihat `.env.example`).
2. **Firestore Database**: Create database (production, region asia-southeast2/Jakarta).
3. **Authentication > Sign-in method**: aktifkan Email/Password. Di tab Users tambah 1 user admin, salin **User UID**. Di Settings > User actions matikan "Enable create (sign-up)".
4. Buka `firestore.rules` (sekarang juga mengizinkan koleksi `units` untuk data layanan), ganti `GANTI_UID_ADMIN` dengan UID admin, salin ke tab **Rules** Firestore, lalu Publish.
(Firebase Storage tidak dipakai lagi, jadi tidak perlu paket Blaze.)

## 2. Cloudinary (semua foto)
1. Daftar gratis di https://cloudinary.com.
2. Di Dashboard buka **Settings > API Keys** (atau halaman "Product Environment Credentials"). Salin **Cloud name**, **API Key**, **API Secret**.
3. Isi di Vercel (tanpa awalan NEXT_PUBLIC_, karena rahasia):
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `ADMIN_UID` = UID admin Firebase (sama dengan di firestore.rules)
4. Upload dari dashboard admin otomatis masuk ke folder `sewa-mobil-medan` di Media Library Cloudinary. Upload ditandatangani server dan hanya bisa dilakukan admin yang login.
5. Ukuran dan format gambar disesuaikan otomatis oleh Cloudinary (WebP/AVIF, sesuai lebar layar), tanpa memakai kuota optimasi gambar Vercel.

## 3. GitHub
```
git init && git add . && git commit -m "init"
git branch -M main
git remote add origin https://github.com/USERNAME/sewa-mobil-medan.git
git push -u origin main
```

## 4. Vercel
1. Import repo di vercel.com. Isi semua Environment Variables dari `.env.example`.
2. Deploy. Tambahkan domain di Settings > Domains, isi `NEXT_PUBLIC_SITE_URL` dengan domain tsb lalu Redeploy.
3. Tambahkan domain di Firebase Authentication > Settings > Authorized domains.

## 5. Admin
Buka `https://domainanda.com/<ADMIN_PATH>` lalu login. Alamat `/admin` dan alamat internal aslinya menampilkan 404.
Tab "Our Service": tambah unit Car Wedding (nama, deskripsi, harga, foto), unit Airport Transfer (foto + keterangan), dan paket Tour Sumatera (nama, durasi, deskripsi, harga, foto).
Tab "No HP, WA & Alamat" juga untuk: Instagram, TikTok, kata kunci peta, dan gambar preview link.
Teks halaman Our Service ada di `lib/services.js`.

## 6. SEO setelah online
1. Daftarkan domain di Google Search Console, isi `NEXT_PUBLIC_GSC_VERIFICATION`, submit `/sitemap.xml`.
2. Buat Google Business Profile dengan nama, alamat, nomor yang sama persis dengan website.
3. Isi foto asli tiap mobil, harga semua paket, dan tulis artikel rutin.

Catatan: foto lama yang sebelumnya diunggah ke Firebase Storage tetap tampil. Untuk memindahkannya ke Cloudinary, edit mobil/artikel tersebut dan unggah ulang fotonya.
