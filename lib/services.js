// Edit teks layanan di sini. slug dipakai sebagai alamat halaman: /layanan/<slug>
export const SERVICES = [
  {
    slug: 'car-wedding', icon: 'heart', title: 'Car Wedding',
    short: 'Mobil pengantin untuk hari bahagia Anda.',
    seoTitle: 'Sewa Mobil Pengantin Medan | Car Wedding',
    seoDesc: 'Sewa mobil pengantin (car wedding) di Medan, tersedia dengan sopir. Pilih mobil, tentukan jadwal dan rute, pesan mudah lewat WhatsApp.',
    h1: 'Sewa Mobil Pengantin (Car Wedding) di Medan',
    lead: 'Hari pernikahan butuh kendaraan yang bersih, nyaman, dan datang tepat waktu. Kami menyediakan mobil untuk pengantin dan keluarga di Medan, lengkap dengan sopir.',
    points: ['Pilihan mobil nyaman untuk pengantin dan keluarga', 'Tersedia paket mobil + supir', 'Jadwal dan rute menyesuaikan susunan acara Anda', 'Konfirmasi cepat lewat WhatsApp'],
    sections: [
      ['Mobil pengantin untuk hari istimewa', 'Pilih mobil dari armada kami sesuai kebutuhan: untuk pengantin saja, atau beserta rombongan keluarga. Sampaikan tanggal, jam acara, dan lokasi, lalu kami bantu atur kendaraan yang sesuai.'],
      ['Cara memesan car wedding', 'Kirim pesan WhatsApp berisi tanggal acara, lokasi penjemputan, dan jumlah penumpang. Kami cek ketersediaan unit dan menginformasikan paket serta harganya. Dekorasi dan permintaan khusus bisa didiskusikan langsung.'],
    ],
    unitsTitle: 'Unit Mobil Pengantin', empty: 'Unit mobil pengantin segera hadir. Hubungi kami untuk informasi.',
    wa: 'Halo, saya ingin sewa mobil pengantin (car wedding) di Medan',
  },
  {
    slug: 'airport-transfer', icon: 'plane', title: 'Airport Transfer',
    short: 'Antar jemput Bandara Kualanamu.',
    seoTitle: 'Airport Transfer Medan | Antar Jemput Bandara Kualanamu',
    seoDesc: 'Layanan airport transfer Medan: antar jemput Bandara Kualanamu dengan mobil dan sopir. Pilih mobil sesuai jumlah penumpang, pesan via WhatsApp.',
    h1: 'Airport Transfer Medan, Antar Jemput Bandara Kualanamu',
    lead: 'Tiba atau berangkat dari Bandara Kualanamu tanpa repot mencari kendaraan. Kami menyediakan mobil dengan sopir untuk antar jemput dari dan ke bandara.',
    points: ['Tersedia paket mobil + supir', 'Penjemputan menyesuaikan jadwal penerbangan Anda', 'Pilih mobil sesuai jumlah penumpang dan bagasi', 'Pesan cepat lewat WhatsApp'],
    sections: [
      ['Antar jemput bandara yang praktis', 'Cukup beri tahu nomor penerbangan atau jam kedatangan, tujuan, dan jumlah penumpang. Kami bantu pilihkan mobil yang pas, dari mobil keluarga hingga untuk rombongan.'],
      ['Cara memesan airport transfer', 'Kirim pesan WhatsApp berisi tanggal, jam, lokasi tujuan atau penjemputan, dan jumlah penumpang. Kami konfirmasi ketersediaan unit beserta harga paketnya.'],
    ],
    unitsTitle: 'Unit Airport Transfer', empty: 'Unit airport transfer segera hadir. Hubungi kami untuk informasi.',
    wa: 'Halo, saya ingin pesan airport transfer (antar jemput Bandara Kualanamu)',
  },
  {
    slug: 'tour-sumatera', icon: 'map', title: 'Tour Sumatera',
    short: 'Perjalanan wisata keliling Sumatera Utara.',
    seoTitle: 'Sewa Mobil Tour Sumatera Utara dari Medan',
    seoDesc: 'Sewa mobil untuk tour Sumatera Utara dari Medan: Danau Toba, Berastagi, Bukit Lawang. Tersedia paket all inclusive luar kota, pesan via WhatsApp.',
    h1: 'Sewa Mobil Tour Sumatera Utara dari Medan',
    lead: 'Jelajahi Sumatera Utara dengan kendaraan yang nyaman. Berangkat dari Medan, rute dan tujuan bisa disesuaikan dengan rencana perjalanan Anda.',
    points: ['Tersedia paket All Inclusive Luar Kota', 'Rute dan jadwal menyesuaikan rencana Anda', 'Pilihan mobil untuk keluarga hingga rombongan', 'Konsultasi rute lewat WhatsApp'],
    sections: [
      ['Tujuan wisata dari Medan', 'Contoh tujuan populer dari Medan antara lain Danau Toba, Berastagi, dan Bukit Lawang. Anda juga bisa menyusun rute sendiri, kami bantu menyesuaikan mobil dan paketnya.'],
      ['Cara memesan tour', 'Kirim pesan WhatsApp berisi tujuan, tanggal, lama perjalanan, dan jumlah penumpang. Kami menyarankan mobil dan paket yang cocok, lalu menginformasikan harganya.'],
    ],
    unitsTitle: 'Paket Tour Sumatera', empty: 'Paket tour segera hadir. Hubungi kami untuk menyusun perjalanan Anda.',
    wa: 'Halo, saya ingin sewa mobil untuk tour Sumatera Utara',
  },
];
export const getService = (slug) => SERVICES.find((s) => s.slug === slug);
