// FAQ beranda. Teks yang tampil di halaman dan di data terstruktur FAQPage diambil dari daftar yang SAMA
// (Google mewajibkan keduanya identik). Jawaban sengaja 40-50 kata, diawali jawaban langsung,
// agar mudah diambil Google sebagai featured snippet. Sesuaikan dengan ketentuan usaha Anda.
export const FAQ = [
  ['Berapa harga sewa mobil di Medan?',
    'Harga sewa mobil di Medan bergantung pada jenis mobil, paket, dan lama sewa. Kami menyediakan empat paket: lepas kunci, mobil dengan supir, all inclusive dalam kota, dan all inclusive luar kota. Harga per hari setiap paket tertera jelas di halaman masing-masing mobil, tanpa biaya tersembunyi.'],
  ['Apa bedanya sewa mobil lepas kunci dan dengan supir?',
    'Lepas kunci berarti Anda mengemudi sendiri dan bertanggung jawab atas mobil selama masa sewa. Paket dengan supir berarti pengemudi berpengalaman dari kami mengantar Anda, sehingga Anda bisa duduk tenang. Paket all inclusive lebih lengkap, dan rinciannya dijelaskan saat pesanan dikonfirmasi.'],
  ['Apa syarat sewa mobil lepas kunci di Medan?',
    'Umumnya penyewa menyiapkan identitas diri seperti KTP dan SIM yang masih berlaku, serta mengisi data pemesanan. Syarat lengkap, jaminan, dan ketentuan lainnya kami informasikan lewat WhatsApp sebelum pesanan dikonfirmasi, sehingga Anda bisa menyiapkan semuanya dengan tenang dan tanpa terburu-buru sebelum hari keberangkatan tiba.'],
  ['Apakah bisa antar jemput Bandara Kualanamu?',
    'Bisa. Kami melayani airport transfer dari dan ke Bandara Kualanamu dengan mobil dan sopir. Sampaikan nomor penerbangan atau jam kedatangan, tujuan, dan jumlah penumpang lewat WhatsApp. Kami pilihkan mobil yang pas untuk rombongan dan bagasi Anda, lalu menjemput tepat sesuai jadwal penerbangan.'],
  ['Bagaimana cara memesan sewa mobil di Medan?',
    'Pilih mobil dan paket di halaman Armada, lalu klik tombol WhatsApp atau hubungi nomor telepon kami. Sebutkan tanggal, lama sewa, dan tujuan perjalanan. Kami mengecek ketersediaan unit, menginformasikan harga, lalu mengonfirmasi pesanan Anda dengan cepat, tanpa proses yang rumit dan tanpa perlu datang ke kantor.'],
];

export const faqLd = () => ({
  '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: 'id-ID',
  mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});
