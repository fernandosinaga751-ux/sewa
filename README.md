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
Dashboard: mode terang/gelap (tombol bulan/matahari di kanan atas), sidebar yang bisa diciutkan, dan pencarian/perintah cepat dengan Ctrl+K (Cmd+K di Mac) untuk berpindah halaman, menambah data, atau mencari mobil/paket/panduan-wisata. Di HP, menu ada di bar bawah.
Dashboard punya menu: Ringkasan, Armada & Harga, Car Wedding & Airport, Paket Tour, Artikel, dan Pengaturan Web.
- **Chat Otomatis** (menu Dashboard > Chat Otomatis): tombol chat di semua halaman website yang menjawab pertanyaan pengunjung dari database Anda, tanpa layanan AI berbayar.
  - **Jawaban otomatis dari data website**: daftar mobil dan harganya (tiap mobil), kapasitas penumpang, paket tour (harga, itinerary, sudah/belum termasuk), layanan, kontak, alamat, jam buka, dan cara memesan. Selalu mengikuti data terbaru, tidak perlu diisi ulang.
  - **Tanya-jawab buatan Anda**: tambahkan pertanyaan beserta variasi cara menanyakannya dan jawabannya (bisa dengan tombol WhatsApp atau link). Tombol **Tambah contoh tanya-jawab** menyiapkan 10 pertanyaan umum (DP, BBM, syarat sewa, pembatalan, dll.) dalam keadaan NONAKTIF; isi bagian [dalam kurung] sesuai aturan usaha Anda lalu aktifkan.
  - **Uji chat**: ketik pertanyaan dan lihat jawaban serta skor kecocokannya sebelum pengunjung mencobanya.
  - **Belum terjawab**: pertanyaan yang tidak bisa dijawab bot tercatat dan diurutkan dari yang paling sering ditanyakan. Klik *Jawab* untuk membuat tanya-jawabnya. Fitur pencatatan ini butuh aturan Firestore koleksi `chatlogs`: salin aturan terbaru dari `firestore.rules` ke Firebase Console > Firestore > Rules, lalu Publish. Tanpa itu, bot tetap berjalan normal.
  - Bila bot tidak yakin atau tidak tahu, pengunjung diarahkan ke WhatsApp dengan pertanyaannya sudah terisi. Bot memberi catatan jujur ("belum punya info khusus tentang ...") untuk kata yang tidak ada di database.
  - Chat bisa dimatikan, dan nama serta pesan sambutannya diubah, di tab Pengaturan. Event GA4/GTM: `chat_open` dan `chat_question`.
- **Perayaan & Promo** (menu Dashboard > Perayaan): pasang foto atau video ucapan Natal, Tahun Baru, Imlek, Ramadan, Idul Fitri/Adha, 17 Agustus, atau promo apa saja di beranda.
  - Pilih *Mulai cepat* untuk mengisi ucapan, warna, dan tanggal otomatis, lalu unggah foto atau video (video maksimal 40 MB, disarankan 10-30 detik; MP4, WebM, atau MOV).
  - Atur tanggal mulai dan selesai (waktu WIB). Perayaan muncul dan hilang sendiri, tidak perlu diubah manual. Jika ada beberapa yang jadwalnya bertepatan, yang mulainya paling baru yang tampil.
  - Cara tampil: banner besar di atas beranda, popup saat beranda dibuka (sekali per hari per pengunjung), atau keduanya. Tombol bisa diarahkan ke WhatsApp, Armada, Paket Tour, atau link lain.
  - Video diputar otomatis tanpa suara dan berulang, dengan tombol jeda dan suara; tidak diputar otomatis bagi pengunjung yang mengaktifkan pengurangan animasi di perangkatnya.
  - Tambahkan `?perayaan=1` di akhir alamat beranda untuk mencoba popup kapan saja.
  - Data disimpan di dokumen `settings/celebrations`, jadi aturan Firestore tidak perlu diubah. Upload video memakai endpoint Cloudinary `video/upload` lewat API tanda tangan yang sama.
- **Paket Tour**: tiap paket punya halaman detail (`/paket-tour/<id>`) dengan galeri, tab Deskripsi, Tentang Aktivitas, Itinerary, Harga, Termasuk, dan FAQ. Semuanya diisi di dashboard. Harga diisi per jenis mobil untuk setiap mata uang.
  - **Tab Termasuk**: isi *Sudah termasuk* dan *Belum termasuk* (satu baris = satu poin). Di halaman paket tampil dua kolom bertanda centang dan silang. Tombol "Isi contoh" membantu memulai.
  - **Copy-paste dari website lain**: Deskripsi, Aktivitas, Itinerary, Catatan harga, Termasuk, dan jawaban FAQ memakai editor yang mempertahankan tampilan asli (judul, tebal, daftar, tabel, tautan, gambar). Gambar dari website lain otomatis disalin ke Cloudinary milik Anda agar tidak hilang. Ctrl+Shift+V menempel sebagai teks biasa.
  - **Itinerary rapi**: tiap hari tampil sebagai kartu. Daftar yang diawali jam (contoh `08.00 – Penjemputan di hotel`) otomatis dipisah menjadi kolom jam, judul kegiatan, dan keterangan. Judul hasil paste yang sama dengan judul hari tidak ditampilkan dua kali. Daftar tanpa jam tampil seperti biasa.
  - **Rapi untuk SEO**: di website, judul hasil paste otomatis disesuaikan agar urutan H1 > H2 > H3 benar (satu H1 per halaman), gambar tanpa alt diberi alt otomatis, dan tautan ke website lain diberi `nofollow`. Skor SEO di tab SEO kini juga menilai panjang deskripsi, kelengkapan Termasuk, dan FAQ.
  - **Bagikan**: tombol WhatsApp, Facebook, X, Telegram, Gmail, Email, Salin link, dan menu Bagikan bawaan HP (untuk Instagram, TikTok, dsb.) tampil di atas dan di bawah halaman paket. Klik tombol tercatat sebagai event `share` (content_type `tour`) di GA4/GTM.
  - **Tata letak halaman**: kartu pesan menempel di kanan (harga mulai dari, durasi, tombol WhatsApp dan telepon, share). Di HP kartu tampil tepat di bawah foto. Tag dipindah ke bagian bawah.
  - Data paket lama (teks biasa) tetap tampil seperti semula dan otomatis dikonversi saat dibuka di editor, tidak perlu migrasi.
- **Pengaturan Web > Mata Uang**: atur mata uang (kode, simbol, nama). Yang pertama jadi default; pengunjung bisa berganti mata uang di halaman paket.
- **Pengaturan Web** juga berisi kontak, media sosial, Brand & SEO, dan Jenis Mobil.
Teks halaman Our Service ada di `lib/services.js`.

## 6. Logo, nama situs, dan Google Ads
- Admin > tab "No HP, WA & Alamat" > bagian **Brand & SEO Google**: isi Nama situs ("Sewa Mobil Di Medan"), judul dan deskripsi beranda, lalu unggah **Logo** (persegi, latar transparan lebih baik) atau tempel link Cloudinary. Simpan.
- Logo dipakai otomatis untuk: logo di menu, ikon tab/favicon (`/icon`), ikon iPhone, logo di data terstruktur Google (`/logo.png`), dan manifest. Sebelum ada logo, dipakai ikon mobil bawaan.
- Nama situs dikirim ke Google lewat data terstruktur WebSite, og:site_name, dan judul halaman ("... | Sewa Mobil Di Medan").
- **Google Ads**: setelah logo dan gambar preview disimpan, admin menampilkan tautan aset siap pakai (logo 1:1 dan 4:1, gambar 1.91:1 dan 1:1). Di Google Ads buka Aset > Logo dan Nama bisnis, lalu unggah gambar tsb dan isi nama bisnis "Sewa Mobil Di Medan".
- Google yang memutuskan kapan nama situs dan favicon tampil di hasil pencarian. Biasanya beberapa hari sampai beberapa minggu setelah halaman diindeks ulang. Percepat dengan Search Console > URL Inspection > Request Indexing untuk beranda.

## 7. Efek parallax beranda
Efek gerak saat scroll ada di `components/ScrollFX.js` (memakai atribut `data-par`/`data-parx` di `app/page.js`). Efek otomatis mati bagi pengunjung yang mengaktifkan "kurangi gerakan" di perangkatnya, dan dikurangi di layar HP.

## 8. SEO setelah online
1. Daftarkan domain di Google Search Console, isi `NEXT_PUBLIC_GSC_VERIFICATION`, submit `/sitemap.xml`.
2. Buat Google Business Profile dengan nama, alamat, nomor yang sama persis dengan website.
3. Isi foto asli tiap mobil, harga semua paket, dan tulis artikel rutin.

Catatan: foto lama yang sebelumnya diunggah ke Firebase Storage tetap tampil. Untuk memindahkannya ke Cloudinary, edit mobil/panduan-wisata tersebut dan unggah ulang fotonya.

## Jika deploy di Vercel gagal ("npm run build exited with 1")
1. Buka email/Deployments di Vercel, klik deployment yang gagal, lalu buka **Build Logs**. Pesan error sebenarnya ada di sana (bukan di email).
2. Penyebab paling sering setelah memperbarui file: **file lama tertinggal** di repo. Halaman publik sekarang ada di `app/(site)/`. Jika `app/page.js`, `app/armada`, `app/panduan-wisata`, `app/kontak`, atau `app/layanan` masih ada di repo, build gagal dengan pesan "You cannot have two parallel pages". Skrip `scripts/clean-stale.js` menghapusnya otomatis saat build, tetapi sebaiknya hapus juga dari GitHub.
3. Pastikan semua Environment Variables di `.env.example` sudah terisi di Vercel.

## 9. Menulis artikel (copy-paste dan bagikan)
- Admin > Panduan Wisata > Tulis panduan memakai editor dengan toolbar (H2/H3, tebal, miring, daftar, kutipan, rata teks, tautan, gambar, tabel dari paste).
- **Paste dari Word, Google Docs, atau website** tetap tampil sama (judul, tebal, miring, daftar, tautan, gambar, tabel). Format sampah (font, warna, ukuran) dan kode berbahaya dibuang otomatis. **Ctrl+Shift+V** menempel sebagai teks biasa (baris `## Judul`, `- poin`, `1. nomor`, dan `**tebal**` otomatis dikenali).
- Gambar bisa di-paste (screenshot), diseret ke editor, atau lewat tombol gambar; otomatis masuk Cloudinary.
- Tab **Pratinjau** menampilkan hasil seperti di website. Deskripsi Google boleh dikosongkan, dibuat otomatis dari isi artikel.
- Artikel lama (teks dengan `## subjudul`) tetap tampil normal; saat diedit otomatis dibuka di editor baru.
- Setiap artikel punya tombol bagikan: Facebook, WhatsApp, X, Gmail (Google), Email, Salin link, dan menu Bagikan bawaan HP. Pratinjau di Facebook/WhatsApp memakai judul, deskripsi, dan gambar utama artikel. Jika preview lama masih muncul, tempel link di https://developers.facebook.com/tools/debug/ lalu klik "Scrape Again".
- **Pintar saat paste**: alamat web (https://, www.), email, dan nomor HP Indonesia di teks otomatis jadi tautan yang bisa diklik (HP membuka telepon). Teks dari Excel/Google Sheets/halaman web yang kolomnya dipisah tab, atau tabel gaya `| a | b |`, otomatis jadi tabel (baris pertama jadi judul kolom bila berupa teks). Tabel dari Word/Docs/web (HTML) dipertahankan apa adanya.

## 10. SEO, Google Search Console, dan GA4
**Google Search Console (GSC)**
1. Buka search.google.com/search-console > Tambahkan properti. Paling mudah: **Domain** (verifikasi DNS TXT di tempat Anda membeli domain, tidak perlu kode di website). Alternatif: **Awalan URL** > metode "Tag HTML", lalu tempel kodenya di Admin > Pengaturan > Google & Analytics.
2. Setelah terverifikasi: menu **Sitemap** > kirim `sitemap.xml`.
3. Menu **Pemeriksaan URL**: tempel alamat beranda, halaman armada, dan artikel baru > **Minta pengindeksan**.
4. Cek menu Halaman, Performa (klik dan kata kunci), dan Pengalaman Halaman secara berkala.

**Google Analytics 4 (GA4)**
1. analytics.google.com > buat properti > Data stream **Web** > salin **Measurement ID** (G-XXXXXXXXXX).
2. Tempel di Admin > Pengaturan > Google & Analytics > Simpan. (Cadangan: env `NEXT_PUBLIC_GA4_ID`.)
3. Event otomatis: `click_whatsapp`, `click_telepon`, `click_email`, `generate_lead` (WhatsApp/telepon), `share`. Di GA4 > Admin > Events, tandai **generate_lead** sebagai *Key event*.
4. Hubungkan GA4 dengan Search Console: GA4 > Admin > Product links > Search Console links.
5. GA4 hanya aktif di website produksi (bukan saat development/localhost).

**Bing Webmaster Tools** (opsional): kode verifikasi di tab yang sama. Bing dipakai Copilot dan beberapa pencarian AI.

**URL bersih**
- Alamat selalu huruf kecil tanpa garis miring di akhir; versi lain (huruf besar, `//`, `/`) dialihkan permanen (308) ke satu alamat resmi.
- Slug otomatis: tanpa aksen/simbol, maks. 60 karakter, dipotong di batas kata. Slug artikel baru bisa diubah sebelum terbit; setelah terbit tidak diubah agar link yang sudah dibagikan tetap hidup.
- Jika slug sudah dipakai, otomatis diberi `-2`, `-3` (data lama tidak tertimpa). Paket tour memakai slug bersih tanpa kode acak.

**FAQ beranda**: edit di `lib/faq.js`. Teks di halaman dan data terstruktur FAQPage diambil dari daftar yang sama. Jaga jawaban 40-50 kata, diawali jawaban langsung. Sesuaikan isi (terutama syarat sewa) dengan ketentuan usaha Anda.

**SEO paket tour**: Admin > Paket Tour > Edit > tab **SEO**. Isi judul Google (30-60 karakter), deskripsi (110-155), kata kunci utama, tag (3-8, pisahkan koma), dan slug untuk paket baru. Tombol "Isi otomatis" membuat saran dari nama, durasi, dan highlight. Kolom yang kosong tetap diisi otomatis di website. Tag dipakai di meta keywords, data terstruktur TouristTrip, dan tampil sebagai chip di halaman paket. Foto pertama jadi gambar preview Google/Facebook/WhatsApp.

## 11. Identitas usaha, Panduan Wisata, dan Social Proof
- **Identitas legal & jam buka**: Admin > Pengaturan Web > Kontak & Lokasi > "Identitas usaha & jam operasional". Isi nama badan usaha (CV/PT), keterangan legalitas (NIB dan sejenisnya, hanya yang benar-benar dimiliki), dan jam buka (default **Buka 24 Jam**). Tampil di footer, halaman Kontak, dan data bisnis Google (legalName + openingHoursSpecification).
- **Menu Artikel diganti Panduan Wisata**: alamat baru `/panduan-wisata`. Link lama `/artikel/...` dialihkan permanen (308), jadi link yang sudah dibagikan tetap jalan. Data di database (koleksi `posts`) tidak berubah.
- **Testimoni & Serah Terima**: Admin > Testimoni & Serah Terima. Tampil di beranda ("Dipercaya pelanggan di Medan") dan halaman `/testimoni`. Item bisa disembunyikan tanpa dihapus.
- **WAJIB: perbarui aturan Firestore.** Salin isi `firestore.rules` ke Firebase Console > Firestore > Rules (ganti `GANTI_UID_ADMIN` dengan UID admin Anda) lalu Publish. Tanpa ini, koleksi `proofs` tidak bisa dibaca website maupun ditulis admin.
- Jangan menambahkan bintang/rating ke data terstruktur Google dari testimoni milik sendiri: Google tidak menampilkannya untuk bisnis sendiri dan bisa dianggap menyesatkan.

## 12. Google Tag Manager (GTM) + GA4
- ID container GTM sudah terisi `GTM-MKMQPQNH` (bisa diganti/dikosongkan di Admin > Pengaturan Web > Google & Analytics). Website memuat GTM otomatis di semua halaman (kode manual dari GTM **tidak perlu** ditempel lagi, nanti terhitung dua kali).
- Jika GTM terisi, GA4 diatur **di dalam GTM**; kolom Measurement ID GA4 diabaikan agar tidak ada data ganda.
- Di tagmanager.google.com (container GTM-MKMQPQNH):
  1. Tags > New > **Google tag**, Tag ID = Measurement ID GA4 (G-…), Trigger **Initialization - All Pages**.
  2. Tags > New > **Google Analytics: GA4 Event**, Measurement ID sama, Event name `{{Event}}` (aktifkan built-in variable *Event* di Variables > Configure), Trigger **Custom Event**, event name `click_whatsapp|click_telepon|click_email|generate_lead|share`, centang **Use regex matching**.
  3. Klik **Preview** untuk menguji, lalu **Submit > Publish** (tanpa Publish, tidak ada data yang masuk).
  4. Di GA4: Admin > Events, tandai `generate_lead` sebagai Key event. Cek lewat Reports > Realtime.
- Event yang dikirim website ke dataLayer: `click_whatsapp`, `click_telepon`, `click_email`, `generate_lead`, `share` (parameter: `link_text`, `method`, `page_path`).

## 13. Template meta tag & schema untuk halaman baru
- **Meta tag**: pakai `pageMeta()` dari `lib/meta.js` (contoh pemakaian ada di komentar file itu). Otomatis: title, description, canonical, Open Graph (og:url, og:site_name, og:image), dan Twitter Card.
- **Schema JSON-LD**: pakai komponen `<JsonLd data={{...}} />` dari `components/ui.js`. Contoh ada di `app/(site)/layout.js` (bisnis), `lib/faq.js` (FAQ), dan halaman detail armada/paket tour/panduan wisata.
- Setelah menambah halaman, daftarkan di `app/sitemap.js`, lalu uji di search.google.com/test/rich-results.

## 14. Menu Testimoni bergaya Traveloka
- Menu **Testimoni** ada di header dan footer; halamannya `/testimoni`. Isi: kartu skor besar (9,7 Istimewa), rincian skor, topik yang banyak dibahas, filter urutan/skor, dan 20 ulasan bergaya marketplace (avatar inisial, jenis perjalanan, mobil, skor /10, tanggal, "orang merasa terbantu").
- 20 ulasan awal disalin dari rekaman layar halaman Traveloka "HITA Rent Car Medan" (15 Des 2026) dan tampil otomatis dari `lib/seed-reviews.js`, tanpa perlu setup database. Tanggal diperkirakan dari "N minggu lalu". Foto profil pelanggan tidak disalin.
- **Mengedit/menyembunyikan ulasan**: Admin > Testimoni & Serah Terima > klik **Impor ulasan Traveloka** (perlu aturan Firestore terbaru, lihat bagian 11), lalu Sembunyikan/Edit/Hapus per ulasan.
- **Ringkasan skor (9,7 / 165 review / rincian / topik)**: Admin > Pengaturan Web > **Ulasan Marketplace**. Salin angka persis dari halaman penyedia Anda dan perbarui berkala.
- Beranda menampilkan 3 "Ulasan pilihan" (skor 9 ke atas); halaman `/testimoni` menampilkan semua.
- Jangan menambahkan schema `aggregateRating`/`Review` dari ulasan ini: Google tidak menampilkannya untuk ulasan bisnis sendiri dan itu bisa dianggap menyesatkan.

## Pindah domain (misalnya dari domain lama ke dearmarentcar.com)
Alamat website tidak tertulis permanen di kode; semuanya (canonical, sitemap, robots, Open Graph, data terstruktur, tombol share) mengikuti variabel `NEXT_PUBLIC_SITE_URL`.

1. Di hosting, ubah variabel: `NEXT_PUBLIC_SITE_URL=https://dearmarentcar.com` dan `OLD_DOMAINS=sewamobilmurah.site` (domain lama, pisahkan dengan koma jika lebih dari satu). Sambungkan kedua domain ke proyek yang sama, lalu **deploy ulang** (nilai `NEXT_PUBLIC_` ditanam saat build).
2. Hasilnya otomatis: domain lama (dengan dan tanpa www) dan `www.dearmarentcar.com` dialihkan permanen (301/308) ke `https://dearmarentcar.com` dengan path yang sama. Pastikan pengaturan "domain utama" di hosting juga `dearmarentcar.com` agar tidak terjadi pengalihan bolak-balik.
3. Buka Dashboard > Pengaturan Web > **Pindah Domain**: pindai dan ganti alamat lama yang masih ada di artikel, pengaturan, paket tour, dan sebagainya, lalu ikuti daftar langkah di Search Console, Analytics, Firebase, Bing, dan profil bisnis.
