const crypto = require('crypto');
const { SCRAMBLE_CATEGORIES, DYNAMIC_WORD_SCRAMBLES } = require('./word-bank');

// Rich game content bank for Detective Co-op & 1 vs 1 Duel Arena (11 creative game types)

const DETECTIVE_CASES = [
  {
    id: 'case-1',
    title: 'Malam Terakhir di Villa Arunika',
    subtitle: 'Kasus #001 · Pembunuhan misterius',
    intro:
      'Pemilik Villa Arunika, Adrian Pratama, ditemukan tak bernyawa di ruang kerjanya. Hujan deras membuat semua orang yang berada di villa tidak bisa pergi. Ada tiga orang yang memiliki alasan untuk menyembunyikan sesuatu.',
    culprit: 'Dimas',
    suspects: [
      { name: 'Maya', role: 'Asisten pribadi', motive: 'Adrian berencana memecatnya.', statement: 'Aku berada di dapur sejak pukul 21.00.' },
      { name: 'Raka', role: 'Adik korban', motive: 'Sengketa warisan keluarga.', statement: 'Aku berada di teras dan mendengar suara benda jatuh.' },
      { name: 'Dimas', role: 'Rekan bisnis', motive: 'Korban mengetahui penggelapan dana.', statement: 'Aku berada di kamar tamu dan sedang menelepon.' }
    ],
    clues: [
      { id: 'c1', title: 'Gelas teh', description: 'Di meja kerja terdapat dua gelas teh. Salah satunya masih hangat.', detail: 'Pada bibir gelas kedua ditemukan bekas lipstik berwarna merah tua.', owner: 0 },
      { id: 'c2', title: 'Catatan robek', description: 'Sobekan kertas bertuliskan: “Transfer terakhir harus dibatalkan sebelum tengah malam.”', detail: 'Tulisan pada catatan cocok dengan tulisan tangan di buku agenda Dimas.', owner: 1 },
      { id: 'c3', title: 'Pintu samping', description: 'Pintu samping villa tidak terkunci dengan jejak lumpur ke taman belakang.', detail: 'Ukuran jejak sepatu relatif besar dan cocok dengan sepatu pria dewasa.', owner: -1 },
      { id: 'c4', title: 'Rekaman CCTV', description: 'Kamera lorong mati selama 11 menit pada malam kejadian.', detail: 'Sistem CCTV dimatikan dari panel keamanan yang hanya bisa diakses penghuni villa.', owner: -1 },
      { id: 'c5', title: 'Riwayat telepon', description: 'Ponsel Dimas menunjukkan panggilan keluar pada pukul 21.17.', detail: 'Panggilan hanya berlangsung 8 detik, tidak cukup untuk percakapan panjang.', owner: 1 }
    ],
    solution:
      'Dimas adalah pelakunya. Ia mematikan CCTV, menemui Adrian, lalu membuat alibi panggilan 8 detik. Catatan robek mengungkap motif penggelapan dana.'
  },
  {
    id: 'case-2',
    title: 'Lukisan Hilang di Galeri Senja',
    subtitle: 'Kasus #002 · Pencurian karya seni',
    intro:
      'Lukisan langka "Bintang di Atas Pelabuhan" senilai 4 miliar rupiah raib dari Galeri Senja tepat saat lampu padam selama 6 menit. Pintu utama terkunci otomatis.',
    culprit: 'Nadia',
    suspects: [
      { name: 'Bram', role: 'Kepala keamanan', motive: 'Terlilit utang pinjaman besar.', statement: 'Aku berada di ruang kontrol menyalakan genset.' },
      { name: 'Nadia', role: 'Kurator galeri', motive: 'Karyanya tidak pernah diakui pemilik galeri.', statement: 'Aku sedang memeriksa daftar tamu di lobi.' },
      { name: 'Toby', role: 'Teknisi listrik', motive: 'Gajinya dipotong bulan lalu.', statement: 'Aku sedang memperbaiki AC di lantai dua.' }
    ],
    clues: [
      { id: 'g1', title: 'Kartu akses ruang pamer', description: 'Log pintu mencatat akses masuk 2 menit sebelum lampu padam.', detail: 'Kartu akses terdaftar atas nama akun admin kurator, bukan keamanan.', owner: 0 },
      { id: 'g2', title: 'Sarung tangan putih', description: 'Sepasang sarung tangan katun ditemukan di balik tirai ruang pamer.', detail: 'Ada noda tinta ungu khas pulpen kaligrafi yang selalu dipakai Nadia.', owner: 1 },
      { id: 'g3', title: 'Panel sekring', description: 'Sekring utama tidak rusak, melainkan diturunkan secara manual.', detail: 'Hanya ada serat kain katun putih di tuas sekring.', owner: -1 },
      { id: 'g4', title: 'Catatan genset', description: 'Log genset menunjukkan upaya restart berulang dari ruang kontrol.', detail: 'Bram benar-benar berada di ruang kontrol sepanjang pemadaman.', owner: -1 },
      { id: 'g5', title: 'Tabung gambar kosong', description: 'Tabung penyimpan kanvas besar ditemukan di bagasi mobil kurator.', detail: 'Bagian dalam tabung masih berbau vernis segar dari lukisan yang hilang.', owner: 1 }
    ],
    solution:
      'Nadia adalah pelakunya. Ia menurunkan sekring dengan sarung tangan katun, masuk memakai kartu akses kurator, lalu menggulung lukisan ke tabung kanvas.'
  },
  {
    id: 'case-3',
    title: 'Sandi Rahasia di Kereta Malam',
    subtitle: 'Kasus #003 · Sabotase dokumen rahasia',
    intro:
      'Dokumen tender proyek nasional dicuri dari koper terkunci milik Direktur Hendra di gerbong eksekutif Kereta Malam Ekspres saat kereta melaju kencang.',
    culprit: 'Sinta',
    suspects: [
      { name: 'Fajar', role: 'Pengacara perusahaan', motive: 'Tahu isi tender bernilai tinggi.', statement: 'Aku ketiduran di kursi 2A setelah minum kopi.' },
      { name: 'Sinta', role: 'Jurnalis investigasi', motive: 'Ingin membocorkan skandal proyek.', statement: 'Aku berada di gerbong makan sejak pukul 22.00.' },
      { name: 'Gilang', role: 'Rival bisnis', motive: 'Ingin memenangkan tender.', statement: 'Aku hanya duduk di kursi 4C membaca majalah.' }
    ],
    clues: [
      { id: 'k1', title: 'Struk gerbong makan', description: 'Kasir menyimpan struk pembayaran kopi dan roti.', detail: 'Struk atas nama Sinta baru dicetak pukul 22.42 — jauh lebih lambat dari pengakuannya.', owner: 0 },
      { id: 'k2', title: 'Kartu memori mini', description: 'Kartu memori cadangan jatuh di bawah kursi Direktur Hendra.', detail: 'Di dalamnya ada draft berita bertanda tangan inisial "S.W.".', owner: 1 },
      { id: 'k3', title: 'Kunci koper', description: 'Koper dibuka dengan kombinasi angka yang tepat tanpa kerusakan.', detail: 'Di tombol angka 4 dan 9 ada sisa bedak halus.', owner: -1 },
      { id: 'k4', title: 'Kesaksian pramugara', description: 'Pramugara melihat Fajar tidur pulas sejak 21.45.', detail: 'Gilang juga terpantau tidak pernah meninggalkan kursinya.', owner: -1 },
      { id: 'k5', title: 'Catatan kode', description: 'Di buku catatan Sinta tertulis tanggal lahir Hendra: 04-09.', detail: 'Kombinasi koper Hendra menggunakan tanggal lahirnya sendiri.', owner: 0 }
    ],
    solution:
      'Sinta adalah pelakunya. Ia membuka koper Hendra menggunakan kombinasi tanggal lahir 04-09, memotret dokumen, lalu baru pergi ke gerbong makan.'
  },
  {
    id: 'case-4',
    title: 'Resep Rahasia di Restoran Bintang',
    subtitle: 'Kasus #004 · Pencurian buku resep legendaris',
    intro:
      'Buku resep saus rahasia milik Chef Marco hilang dari brankas dapur 15 menit sebelum inspeksi kritikus kuliner. Hanya tiga staf yang berada di lantai dapur.',
    culprit: 'Kevin',
    suspects: [
      { name: 'Lina', role: 'Sous-chef', motive: 'Ingin membuka restoran sendiri.', statement: 'Aku sedang mengaduk kaldu di kompor utama sepanjang waktu.' },
      { name: 'Kevin', role: 'Manajer restoran', motive: 'Ditawari uang besar oleh restoran pesaing.', statement: 'Aku sedang mengecek reservasi tamu di meja depan.' },
      { name: 'Rico', role: 'Pastry chef', motive: 'Sering dimarahi Chef Marco.', statement: 'Aku berada di ruang pendingin menyiapkan es krim.' }
    ],
    clues: [
      { id: 'r1', title: 'Tepung di lantai', description: 'Ada jejak sepatu di dekat brankas dapur yang terkena debu tepung.', detail: 'Pola sol sepatunya adalah sepatu pantofel kulit, bukan sepatu anti-slip dapur.', owner: 0 },
      { id: 'r2', title: 'Log komputer reservasi', description: 'Komputer resepsionis tercatat idle selama 12 menit tepat saat pencurian.', detail: 'Tidak ada input reservasi sama sekali di jam tersebut.', owner: 1 },
      { id: 'r3', title: 'Kamera ruang pendingin', description: 'Rico terekam berada di ruang pendingin selama 20 menit penuh.', detail: 'Rico tidak pernah mendekati area brankas.', owner: -1 },
      { id: 'r4', title: 'Kesaksian pencuci piring', description: 'Staf melihat Lina tidak pernah meninggalkan kompor kaldu.', detail: 'Lina bahkan meminta bantuan mengambil garam karena tangannya penuh.', owner: -1 },
      { id: 'r5', title: 'Pesan terhapus', description: 'Di ponsel meja manajer ada notifikasi: "Sudah dapat bukunya? Ketemu di parkiran."', detail: 'Pesan datang dari pemilik restoran pesaing.', owner: 0 }
    ],
    solution:
      'Kevin adalah pelakunya. Ia memakai sepatu pantofel, meninggalkan meja reservasi saat komputer idle, lalu mengambil buku resep untuk dijual ke pesaing.'
  }
];

// 1. Tebak Kata & Teka-Teki Cepat (30 soal)
const DUEL_WORD_QUESTIONS = [
  { prompt: 'Aku punya kota tapi tidak punya rumah, punya gunung tapi tidak punya pohon, punya air tapi tidak punya ikan. Apakah aku?', answers: ['peta', 'map'], hint: 'Biasanya dipakai untuk mencari arah (4 huruf).' },
  { prompt: 'Susun huruf acak ini menjadi nama planet: U - R - K - E - M - I - S - U', answers: ['merkurius'], hint: 'Planet terdekat dengan Matahari.' },
  { prompt: 'Semakin banyak diambil, semakin besar jadinya. Apakah itu?', answers: ['lubang', 'lobang'], hint: 'Bisa digali di tanah (6 huruf).' },
  { prompt: 'Susun huruf acak ini menjadi nama negara: N - A - G - P - E - J', answers: ['jepang'], hint: 'Dijuluki Negeri Sakura.' },
  { prompt: 'Aku selalu datang tapi tidak pernah tiba hari ini. Apakah aku?', answers: ['besok', 'esok'], hint: 'Berhubungan dengan waktu (5 huruf).' },
  { prompt: 'Susun huruf acak ini menjadi benda elektronik: P - O - K - M - U - T - R - E', answers: ['komputer'], hint: 'Dipakai untuk bekerja dan main game.' },
  { prompt: 'Apa yang punya banyak kunci tapi tidak bisa membuka satu pun pintu?', answers: ['piano', 'keyboard'], hint: 'Alat musik bertuts hitam dan putih.' },
  { prompt: 'Susun huruf acak ini menjadi hewan: G - R - A - I - M - A - H - U', answers: ['harimau'], hint: 'Kucing besar bercorak loreng.' },
  { prompt: 'Aku ringan seperti bulu, tapi orang terkuat pun tak sanggup menahanku lebih dari beberapa menit. Apakah aku?', answers: ['napas', 'nafas'], hint: 'Kita melakukannya setiap detik.' },
  { prompt: 'Susun huruf acak ini menjadi makanan khas Indonesia: D - A - R - E - N - G - N', answers: ['rendang'], hint: 'Masakan daging khas Minangkabau.' },
  { prompt: 'Benda apa yang semakin sering dipakai mengeringkan, justru semakin basah?', answers: ['handuk', 'lap'], hint: 'Dipakai setelah mandi.' },
  { prompt: 'Susun huruf acak ini menjadi buah: K - A - S - A - N - G - E - M', answers: ['semangka'], hint: 'Buah besar berkulit hijau dan berdaging merah.' },
  { prompt: 'Aku punya leher tapi tidak punya kepala. Apakah aku?', answers: ['botol', 'baju', 'kemeja'], hint: 'Sering dipakai menyimpan air minum.' },
  { prompt: 'Susun huruf acak ini menjadi profesi: T - E - K - A - R - S - I', answers: ['arsitek'], hint: 'Perancang bangunan.' },
  { prompt: 'Apa yang naik terus dan tidak pernah turun kembali?', answers: ['umur', 'usia'], hint: 'Bertambah setiap ulang tahun.' },
  { prompt: 'Susun huruf acak ini menjadi kota di Indonesia: G - A - N - D - U - B - N', answers: ['bandung'], hint: 'Dijuluki Kota Kembang.' },
  { prompt: 'Aku bisa mengisi satu ruangan penuh tanpa memakan tempat sama sekali. Apakah aku?', answers: ['cahaya', 'sinar', 'lampu', 'suara'], hint: 'Muncul saat saklar dinyalakan.' },
  { prompt: 'Susun huruf acak ini menjadi alat transportasi: W - A - T - S - E - P - A', answers: ['pesawat'], hint: 'Terbang tinggi di udara.' },
  { prompt: 'Punya jarum tapi tidak bisa menjahit, berjalan terus tapi tidak punya kaki. Apakah aku?', answers: ['jam', 'arloji'], hint: 'Penunjuk waktu.' },
  { prompt: 'Susun huruf acak ini menjadi nama benua: K - A - A - F - I - R', answers: ['afrika'], hint: 'Benua tempat Gurun Sahara berada.' },
  { prompt: 'Aku milikmu, tapi orang lain jauh lebih sering menggunakanku daripada kamu sendiri. Apakah aku?', answers: ['nama'], hint: 'Dipanggil saat orang menyapamu.' },
  { prompt: 'Susun huruf acak ini menjadi olahraga: L - I - V - O', answers: ['voli', 'volly'], hint: 'Dimainkan 6 orang per tim melewati net.' },
  { prompt: 'Benda apa yang harus dipecahkan dulu sebelum bisa digunakan?', answers: ['telur', 'telor'], hint: 'Sering digoreng untuk sarapan.' },
  { prompt: 'Susun huruf acak ini menjadi benda langit: T - A - R - A - M - A - H - I', answers: ['matahari'], hint: 'Pusat tata surya kita.' },
  { prompt: 'Aku punya gigi yang banyak tapi tidak bisa menggigit. Apakah aku?', answers: ['sisir', 'gergaji', 'resleting'], hint: 'Dipakai merapikan rambut.' },
  { prompt: 'Susun huruf acak ini menjadi warna: G - N - U - U', answers: ['ungu'], hint: 'Campuran merah dan biru.' },
  { prompt: 'Semakin banyak kamu melihatku, semakin sedikit yang bisa kamu lihat. Apakah aku?', answers: ['kegelapan', 'gelap'], hint: 'Kebalikan dari terang.' },
  { prompt: 'Susun huruf acak ini menjadi minuman: S - E - R - E - P - S - O', answers: ['espreso', 'espresso'], hint: 'Kopi pekat khas Italia.' },
  { prompt: 'Aku punya satu mata tapi tidak bisa melihat. Apakah aku?', answers: ['jarum'], hint: 'Dipakai bersama benang untuk menjahit.' },
  { prompt: 'Susun huruf acak ini menjadi instrumen musik: L - A - I - O - B', answers: ['biola'], hint: 'Alat musik gesek bersenar empat.' },
  { prompt: 'Apa yang bisa keliling dunia tapi tetap diam di pojok?', answers: ['perangko', 'prangko'], hint: 'Ditempel di sudut amplop surat.' },
  { prompt: 'Susun huruf acak ini menjadi hewan laut: A - U - P - S', answers: ['paus'], hint: 'Mamalia terbesar di lautan.' },
  { prompt: 'Aku jatuh tapi tidak pernah terluka, dan membuat tanah basah. Apakah aku?', answers: ['hujan', 'air hujan'], hint: 'Turun dari awan mendung.' },
  { prompt: 'Susun huruf acak ini menjadi nama pulau di Indonesia: L - A - W - E - S - U - I - S', answers: ['sulawesi'], hint: 'Pulau berbentuk huruf K.' },
  { prompt: 'Punya sayap tapi bukan burung, punya mesin tapi bukan mobil. Apakah aku?', answers: ['pesawat', 'helikopter'], hint: 'Berangkat dari bandara.' },
  { prompt: 'Susun huruf acak ini menjadi buah tropis: G - A - N - M - G - A', answers: ['mangga'], hint: 'Buah manis berwarna kuning oranye di dalamnya.' },
  { prompt: 'Semakin cepat kamu berlari, semakin sulit kamu menangkapku. Apakah aku?', answers: ['napas', 'nafas', 'bayangan'], hint: 'Terasa ngos-ngosan saat lari.' },
  { prompt: 'Susun huruf acak ini menjadi nama olahraga: K - U - L - T - A - G - N - I - S - B - U', answers: ['bulutangkis', 'bulu tangkis', 'badminton'], hint: 'Pakai raket dan kok.' },
  { prompt: 'Aku punya kulit tapi bukan hewan, punya daun tapi bukan pohon, punya isi tapi bukan kotak. Apakah aku?', answers: ['buku', 'jagung'], hint: 'Dibaca di perpustakaan.' },
  { prompt: 'Susun huruf acak ini menjadi benda langit: K - A - S - A - G - A - L - I', answers: ['galaksi'], hint: 'Bima Sakti adalah salah satunya.' },
  { prompt: 'Apa yang selalu ada di depanmu tapi tidak pernah bisa kamu lihat?', answers: ['masa depan'], hint: 'Belum terjadi hari ini.' },
  { prompt: 'Susun huruf acak ini menjadi makanan: T - A - M - A - B - A - R - K', answers: ['martabak'], hint: 'Jajanan malam manis atau telur.' },
  { prompt: 'Aku bisa terbang tanpa sayap dan menangis tanpa mata. Apakah aku?', answers: ['awan'], hint: 'Melayang di langit biru.' },
  { prompt: 'Susun huruf acak ini menjadi negara Eropa: M - A - N - J - E - R', answers: ['jerman'], hint: 'Terkenal dengan mobil BMW dan Mercedes.' },
  { prompt: 'Benda apa yang punya empat kaki tapi tidak bisa berjalan?', answers: ['meja', 'kursi', 'kasur'], hint: 'Perabotan di ruang tamu atau kamar.' },
  { prompt: 'Susun huruf acak ini menjadi hewan: P - A - H - E - J - A - R', answers: ['jerapah'], hint: 'Hewan berleher paling panjang.' },
  { prompt: 'Aku punya angka 1 sampai 12, tapi tidak bisa berhitung. Apakah aku?', answers: ['jam', 'jam dinding'], hint: 'Tergantung di dinding rumah.' },
  { prompt: 'Susun huruf acak ini menjadi bumbu dapur: K - U - Y - I - N - T', answers: ['kunyit'], hint: 'Bumbu berwarna kuning cerah untuk nasi kuning.' }
];

// 2. Tebak Emoji (30 soal kreatif!)
const DUEL_EMOJI_QUESTIONS = [
  { emoji: '🦁 👑', category: 'Film', answers: ['lion king', 'the lion king', 'raja singa'], hint: 'Film animasi Disney tentang Simba.' },
  { emoji: '🕷️ 👨 🕸️', category: 'Superhero', answers: ['spiderman', 'spider man', 'spider-man'], hint: 'Pahlawan super dari New York.' },
  { emoji: '🚢 🧊 💔', category: 'Film', answers: ['titanic'], hint: 'Kapal legendaris yang menabrak gunung es.' },
  { emoji: '🍜 🌶️ 🔥', category: 'Makanan', answers: ['mie pedas', 'mi pedas', 'ramen pedas', 'seblak', 'mie goreng pedas'], hint: 'Hidangan mi dengan rasa super pedas.' },
  { emoji: '🦇 👨 🌃', category: 'Superhero', answers: ['batman'], hint: 'Penjaga kota Gotham.' },
  { emoji: '⚡ 👓 🧙‍♂️', category: 'Film', answers: ['harry potter'], hint: 'Penyihir muda dari Hogwarts.' },
  { emoji: '❄️ 👸 ⛄', category: 'Film', answers: ['frozen'], hint: 'Film Disney dengan lagu "Let It Go".' },
  { emoji: '🗼 🥐 🍷', category: 'Negara', answers: ['prancis', 'perancis', 'france', 'paris'], hint: 'Negara dengan Menara Eiffel.' },
  { emoji: '🍣 🗻 🌸', category: 'Negara', answers: ['jepang', 'japan'], hint: 'Negara dengan Gunung Fuji dan bunga sakura.' },
  { emoji: '🍕 🍝 🏟️', category: 'Negara', answers: ['italia', 'italy'], hint: 'Negara asal pizza dan Colosseum.' },
  { emoji: '🦖 🏝️ 🚙', category: 'Film', answers: ['jurassic park', 'jurassic world'], hint: 'Taman dinosaurus yang lepas kendali.' },
  { emoji: '🤖 🚗 👽', category: 'Film', answers: ['transformers', 'transformer'], hint: 'Robot yang bisa berubah jadi mobil.' },
  { emoji: '🐼 🥋 🥟', category: 'Film', answers: ['kung fu panda', 'kungfu panda'], hint: 'Panda jago bela diri bernama Po.' },
  { emoji: '🔍 🐠 🌊', category: 'Film', answers: ['finding nemo', 'nemo'], hint: 'Ikan badut yang mencari anaknya.' },
  { emoji: '🏴‍☠️ 🧭 ⚓', category: 'Film / Anime', answers: ['one piece', 'pirates of the caribbean', 'bajak laut'], hint: 'Kisah bajak laut mencari harta karun.' },
  { emoji: '🌋 🏝️ 🇮🇩', category: 'Tempat', answers: ['bali', 'indonesia', 'lombok'], hint: 'Pulau wisata terkenal di Indonesia.' },
  { emoji: '☕ 🌙 💻', category: 'Aktivitas', answers: ['begadang', 'lembur', 'ngoding', 'coding'], hint: 'Kerja atau main sampai larut malam ditemani kopi.' },
  { emoji: '🎈 🏠 👴', category: 'Film', answers: ['up'], hint: 'Film Pixar tentang rumah terbang dengan ribuan balon.' },
  { emoji: '👻 🚫 🔫', category: 'Film', answers: ['ghostbusters', 'ghostbuster'], hint: 'Tim pemburu hantu legendaris.' },
  { emoji: '💍 🌋 🧙‍♂️', category: 'Film', answers: ['lord of the rings', 'the lord of the rings', 'lotr'], hint: 'Perjalanan menghancurkan cincin di Gunung Doom.' },
  { emoji: '🍔 🍟 🥤', category: 'Makanan', answers: ['fast food', 'makanan cepat saji', 'burger', 'mcd'], hint: 'Paket makanan cepat saji populer.' },
  { emoji: '⚽ 🏆 🇦🇷', category: 'Olahraga', answers: ['messi', 'argentina', 'piala dunia', 'world cup'], hint: 'Juara Piala Dunia 2022.' },
  { emoji: '🧛‍♂️ 🏰 🩸', category: 'Karakter', answers: ['dracula', 'drakula', 'vampir', 'vampire'], hint: 'Makhluk pengisap darah dari Transylvania.' },
  { emoji: '🚀 👨‍🚀 🌕', category: 'Sejarah', answers: ['apollo 11', 'neil armstrong', 'astronot', 'bulan', 'pendaratan bulan'], hint: 'Misi manusia pertama mendarat di Bulan.' },
  { emoji: '🐉 🟠 ⭐', category: 'Anime', answers: ['dragon ball', 'dragonball', 'goku'], hint: 'Anime mencari 7 bola naga.' },
  { emoji: '🍜 🍥 🦊', category: 'Anime', answers: ['naruto'], hint: 'Ninja berambut kuning penggemar ramen.' },
  { emoji: '🦑 🟢 🔴', category: 'Serial', answers: ['squid game'], hint: 'Serial Korea dengan permainan lampu merah lampu hijau.' },
  { emoji: '🧪 👨‍🏫 🚐', category: 'Serial', answers: ['breaking bad'], hint: 'Guru kimia yang membuat laboratorium di mobil RV.' },
  { emoji: '👑 ♟️ 👧', category: 'Serial', answers: ['queens gambit', 'the queens gambit', 'catur'], hint: 'Serial Netflix tentang gadis jenius catur.' },
  { emoji: '🎸 🎤 👑', category: 'Musik', answers: ['queen', 'freddie mercury', 'rock'], hint: 'Band legendaris pelantun Bohemian Rhapsody.' },
  { emoji: '🧙‍♂️ 💍 🏔️', category: 'Film', answers: ['the hobbit', 'hobbit', 'lord of the rings'], hint: 'Petualangan Bilbo Baggins ke gunung naga.' },
  { emoji: '🚗 💨 🔥', category: 'Film', answers: ['fast and furious', 'fast furious', 'balapan'], hint: 'Film balapan jalanan Dominic Toretto.' },
  { emoji: '🧠 😢 😂 😡', category: 'Film', answers: ['inside out'], hint: 'Film Pixar tentang emosi di dalam kepala.' },
  { emoji: '🐀 👨‍🍳 🇫🇷', category: 'Film', answers: ['ratatouille'], hint: 'Tikus pintar memasak di Paris.' },
  { emoji: '🏝️ 🏐 🧔', category: 'Film', answers: ['cast away', 'castaway'], hint: 'Terjebak di pulau terpencil bersama bola voli Wilson.' },
  { emoji: '🧱 ⛏️ 🟩', category: 'Game', answers: ['minecraft'], hint: 'Game sandbox kotak-kotak paling laris.' },
  { emoji: '🍄 ⭐ 🐢', category: 'Game', answers: ['super mario', 'mario', 'mario bros'], hint: 'Game petualangan tukang ledeng Nintendo.' },
  { emoji: '⚡ 🟡 🐭', category: 'Anime / Game', answers: ['pikachu', 'pokemon'], hint: 'Monster listrik kuning paling terkenal.' },
  { emoji: '🗡️ 👹 🌊', category: 'Anime', answers: ['demon slayer', 'kimetsu no yaiba', 'tanjiro'], hint: 'Anime pemburu iblis dengan teknik pernapasan air.' },
  { emoji: '🧱 🏃‍♂️ 👹', category: 'Anime', answers: ['attack on titan', 'aot', 'shingeki no kyojin'], hint: 'Manusia melawan raksasa di balik tembok.' },
  { emoji: '🍗 🍚 🌶️', category: 'Makanan', answers: ['ayam geprek', 'ayam penyet', 'nasi ayam'], hint: 'Ayam goreng crispy digeprek sambal bawang.' },
  { emoji: '🍢 🥜 🔥', category: 'Makanan', answers: ['sate', 'sate ayam', 'sate madura'], hint: 'Daging tusuk dibakar dengan bumbu kacang.' },
  { emoji: '🥥 🧊 🟢', category: 'Minuman', answers: ['es kelapa', 'es kelapa muda', 'degan'], hint: 'Minuman segar dari buah kelapa.' },
  { emoji: '🇰🇷 🎤 💃', category: 'Budaya Pop', answers: ['kpop', 'k-pop', 'bts', 'blackpink'], hint: 'Musik pop populer dari Korea Selatan.' },
  { emoji: '🏜️ 🐪 🔺', category: 'Negara', answers: ['mesir', 'egypt'], hint: 'Negara dengan gurun dan piramida.' },
  { emoji: '🦘 🐨 🏄', category: 'Negara', answers: ['australia'], hint: 'Negeri Kanguru.' },
  { emoji: '⚽ 🎭 🇧🇷', category: 'Negara', answers: ['brasil', 'brazil'], hint: 'Negara Samba dan juara Piala Dunia 5 kali.' },
  { emoji: '🎭 🃏 🦇', category: 'Karakter', answers: ['joker'], hint: 'Musuh bebuyutan Batman.' }
];

// 3. Local Trivia Bank (35 soal Indonesia & Global — dipadukan dengan OpenTDB & The Trivia API!)
const DUEL_TRIVIA_QUESTIONS = [
  { question: 'Planet mana yang dijuluki "Planet Merah"?', options: ['Venus', 'Mars', 'Jupiter', 'Saturnus'], answer: 1, category: 'Sains' },
  { question: 'Unsur kimia dengan simbol "Au" adalah...', options: ['Perak', 'Besi', 'Emas', 'Tembaga'], answer: 2, category: 'Kimia' },
  { question: 'Negara dengan garis pantai terpanjang di dunia adalah...', options: ['Indonesia', 'Rusia', 'Kanada', 'Australia'], answer: 2, category: 'Geografi' },
  { question: 'Berapa jumlah sisi pada sebuah oktagon?', options: ['6', '7', '8', '9'], answer: 2, category: 'Matematika' },
  { question: 'Siapa penemu bola lampu pijar yang paling terkenal?', options: ['Nikola Tesla', 'Thomas Alva Edison', 'Albert Einstein', 'Isaac Newton'], answer: 1, category: 'Sejarah' },
  { question: 'Ibu kota negara Australia adalah...', options: ['Sydney', 'Melbourne', 'Canberra', 'Perth'], answer: 2, category: 'Geografi' },
  { question: 'Hewan darat tercepat di dunia adalah...', options: ['Cheetah', 'Singa', 'Kuda', 'Rusa'], answer: 0, category: 'Biologi' },
  { question: 'Gunung tertinggi di Indonesia adalah...', options: ['Gunung Semeru', 'Gunung Rinjani', 'Puncak Jaya', 'Gunung Kerinci'], answer: 2, category: 'Indonesia' },
  { question: 'Bahasa pemrograman yang berjalan native di browser web adalah...', options: ['Python', 'JavaScript', 'C++', 'Ruby'], answer: 1, category: 'Teknologi' },
  { question: 'Danau terbesar di Indonesia adalah...', options: ['Danau Singkarak', 'Danau Toba', 'Danau Sentani', 'Danau Poso'], answer: 1, category: 'Indonesia' },
  { question: 'Mata uang resmi negara Jepang adalah...', options: ['Won', 'Yuan', 'Yen', 'Baht'], answer: 2, category: 'Dunia' },
  { question: 'Organ tubuh manusia yang berfungsi memompa darah adalah...', options: ['Paru-paru', 'Hati', 'Ginjal', 'Jantung'], answer: 3, category: 'Biologi' },
  { question: 'Candi Borobudur terletak di provinsi...', options: ['Jawa Timur', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Barat'], answer: 1, category: 'Indonesia' },
  { question: 'Planet terbesar di Tata Surya kita adalah...', options: ['Saturnus', 'Neptunus', 'Jupiter', 'Uranus'], answer: 2, category: 'Astronomi' },
  { question: 'Siapa pelukis lukisan terkenal "Mona Lisa"?', options: ['Vincent van Gogh', 'Pablo Picasso', 'Leonardo da Vinci', 'Michelangelo'], answer: 2, category: 'Seni' },
  { question: 'Berapa jumlah pemain satu tim sepak bola di lapangan?', options: ['9', '10', '11', '12'], answer: 2, category: 'Olahraga' },
  { question: 'Gas terbanyak di atmosfer Bumi adalah...', options: ['Oksigen', 'Karbon Dioksida', 'Nitrogen', 'Hidrogen'], answer: 2, category: 'Sains' },
  { question: 'Benua terkecil di dunia berdasarkan luas daratannya adalah...', options: ['Eropa', 'Australia', 'Antartika', 'Amerika Selatan'], answer: 1, category: 'Geografi' },
  { question: 'Alat musik tradisional Angklung berasal dari...', options: ['Jawa Barat', 'Bali', 'Sumatera Utara', 'Sulawesi Selatan'], answer: 0, category: 'Indonesia' },
  { question: 'Sungai terpanjang di dunia (menurut mayoritas referensi) adalah...', options: ['Sungai Kapuas', 'Sungai Nil', 'Sungai Mississippi', 'Sungai Yangtze'], answer: 1, category: 'Geografi' },
  { question: 'Dalam catur, bidak mana yang hanya bisa bergerak secara diagonal?', options: ['Benteng (Rook)', 'Kuda (Knight)', 'Gajah (Bishop)', 'Raja (King)'], answer: 2, category: 'Game' },
  { question: 'Negara mana yang pertama kali menjadi tuan rumah Piala Dunia FIFA 1930?', options: ['Brasil', 'Italia', 'Uruguay', 'Argentina'], answer: 2, category: 'Olahraga' },
  { question: 'Berapa derajat sudut total dalam sebuah segitiga?', options: ['90°', '180°', '270°', '360°'], answer: 1, category: 'Matematika' },
  { question: 'Siapa pencipta lagu kebangsaan "Indonesia Raya"?', options: ['Ismail Marzuki', 'W.R. Supratman', 'Ibu Sud', 'Kusbini'], answer: 1, category: 'Indonesia' },
  { question: 'Hewan mamalia terbesar yang pernah hidup di Bumi adalah...', options: ['Gajah Afrika', 'Paus Biru', 'Hiu Paus', 'T-Rex'], answer: 1, category: 'Biologi' },
  { question: 'Simbol kimia untuk air adalah...', options: ['CO2', 'O2', 'H2O', 'NaCl'], answer: 2, category: 'Kimia' },
  { question: 'Kota mana yang dijuluki "Kota Seribu Sungai" di Indonesia?', options: ['Palembang', 'Banjarmasin', 'Pontianak', 'Samarinda'], answer: 1, category: 'Indonesia' },
  { question: 'Siapa pendiri perusahaan Apple bersama Steve Wozniak?', options: ['Bill Gates', 'Steve Jobs', 'Elon Musk', 'Jeff Bezos'], answer: 1, category: 'Teknologi' },
  { question: 'Berapa jumlah warna utama dalam pelangi?', options: ['5', '6', '7', '8'], answer: 2, category: 'Sains' },
  { question: 'Negara yang terkenal dengan Piramida Giza adalah...', options: ['Yunani', 'Mesir', 'Meksiko', 'Turki'], answer: 1, category: 'Sejarah' },
  { question: 'Apa nama samudra terluas di dunia?', options: ['Samudra Atlantik', 'Samudra Hindia', 'Samudra Pasifik', 'Samudra Arktik'], answer: 2, category: 'Geografi' },
  { question: 'Vitamin apa yang banyak dihasilkan tubuh saat terkena sinar matahari pagi?', options: ['Vitamin A', 'Vitamin B12', 'Vitamin C', 'Vitamin D'], answer: 3, category: 'Kesehatan' },
  { question: 'Siapa penulis novel "Laskar Pelangi"?', options: ['Tere Liye', 'Andrea Hirata', 'Pramoedya Ananta Toer', 'Dee Lestari'], answer: 1, category: 'Indonesia' },
  { question: 'Berapa jumlah senar standar pada gitar akustik biasa?', options: ['4', '5', '6', '7'], answer: 2, category: 'Musik' },
  { question: 'Satuan internasional (SI) untuk mengukur gaya adalah...', options: ['Joule', 'Watt', 'Newton', 'Volt'], answer: 2, category: 'Fisika' }
];

// 4. Benar atau Hoaks? (Local 28 soal + dipadukan dengan OpenTDB Boolean dataset!)
const DUEL_TRUEFALSE_QUESTIONS = [
  { statement: 'Gurita memiliki tiga buah jantung.', answer: true, explanation: 'Benar! Dua jantung memompa darah ke insang, dan satu lagi ke seluruh tubuh.', category: 'Biologi' },
  { statement: 'Tembok Besar Tiongkok dapat dilihat dengan mata telanjang dari Bulan.', answer: false, explanation: 'Hoaks! Astronot Apollo mengonfirmasi tembok itu terlalu sempit untuk dilihat dari Bulan.', category: 'Fakta Dunia' },
  { statement: 'Madu alami tidak pernah basi jika disimpan dalam wadah tertutup rapat.', answer: true, explanation: 'Benar! Arkeolog bahkan menemukan madu berusia 3.000 tahun di makam Mesir yang masih bisa dimakan.', category: 'Sains' },
  { statement: 'Pisang secara botani termasuk dalam kelompok buah beri (berry).', answer: true, explanation: 'Benar! Secara botani pisang adalah berry, sedangkan stroberi justru bukan.', category: 'Biologi' },
  { statement: 'Satu hari di planet Venus lebih pendek daripada satu tahun di Venus.', answer: false, explanation: 'Hoaks! Rotasi Venus sangat lambat sehingga 1 harinya (243 hari Bumi) lebih lama dari 1 tahunnya (225 hari Bumi).', category: 'Astronomi' },
  { statement: 'Indonesia adalah negara kepulauan dengan jumlah gunung berapi aktif terbanyak di dunia.', answer: true, explanation: 'Benar! Indonesia berada di Cincin Api Pasifik dengan lebih dari 120 gunung berapi aktif.', category: 'Indonesia' },
  { statement: 'Bunglon berubah warna terutama untuk menyamar dari predator.', answer: false, explanation: 'Sebenarnya salah! Bunglon mengubah warna terutama untuk komunikasi dan mengatur suhu tubuh.', category: 'Biologi' },
  { statement: 'Suara tidak dapat merambat di ruang hampa luar angkasa.', answer: true, explanation: 'Benar! Gelombang suara membutuhkan medium seperti udara atau air untuk merambat.', category: 'Fisika' },
  { statement: 'Hiu adalah satu-satunya ikan yang bisa berkedip dengan kedua matanya.', answer: true, explanation: 'Benar! Sebagian besar ikan tidak punya kelopak mata, tapi hiu memiliki membran khusus untuk berkedip.', category: 'Biologi' },
  { statement: 'Menara Eiffel bisa bertambah tinggi hingga sekitar 15 cm saat musim panas.', answer: true, explanation: 'Benar! Karena pemuaian panas pada struktur besinya.', category: 'Fisika' },
  { statement: 'Kilat tidak pernah menyambar tempat yang sama dua kali.', answer: false, explanation: 'Hoaks! Gedung tinggi seperti Empire State Building tersambar petir puluhan kali tiap tahun.', category: 'Sains' },
  { statement: 'Manusia hanya menggunakan 10% dari otaknya.', answer: false, explanation: 'Mitos populer! Pemindaian MRI membuktikan hampir seluruh bagian otak aktif sepanjang hari.', category: 'Sains' },
  { statement: 'Kuda nil menghasilkan keringat berwarna kemerahan yang berfungsi seperti tabir surya.', answer: true, explanation: 'Benar! Cairan merah muda itu melindungi kulit kuda nil dari sinar UV dan bakteri.', category: 'Biologi' },
  { statement: 'Ibu kota Brasil adalah Rio de Janeiro.', answer: false, explanation: 'Salah! Ibu kota Brasil adalah Brasília sejak tahun 1960.', category: 'Geografi' },
  { statement: 'Sidik jari koala hampir identik dengan sidik jari manusia jika dilihat di mikroskop.', answer: true, explanation: 'Benar! Saking miripnya, bahkan ahli forensik sempat kesulitan membedakannya.', category: 'Biologi' },
  { statement: 'Es lebih padat daripada air cair.', answer: false, explanation: 'Salah! Es justru kurang padat daripada air cair, makanya es bisa mengapung.', category: 'Fisika' },
  { statement: 'Komodo adalah kadal terbesar yang masih hidup di dunia saat ini.', answer: true, explanation: 'Benar! Komodo asli Indonesia bisa tumbuh hingga panjang 3 meter.', category: 'Indonesia' },
  { statement: 'Semut tidak memiliki paru-paru.', answer: true, explanation: 'Benar! Semut bernapas melalui lubang-lubang kecil di sisi tubuhnya yang disebut spirakel.', category: 'Biologi' },
  { statement: 'Gunung Everest terletak di perbatasan Nepal dan Tiongkok (Tibet).', answer: true, explanation: 'Benar! Puncaknya berada tepat di garis perbatasan kedua negara.', category: 'Geografi' },
  { statement: 'Banteng marah secara khusus karena melihat warna merah pada kain matador.', answer: false, explanation: 'Mitos! Banteng sebenarnya buta warna merah-hijau; mereka bereaksi pada gerakan kainnya.', category: 'Biologi' },
  { statement: 'Total panjang pembuluh darah manusia jika dibentangkan bisa mengelilingi Bumi lebih dari dua kali.', answer: true, explanation: 'Benar! Panjangnya sekitar 96.000 km.', category: 'Kesehatan' },
  { statement: 'Tomat secara botani adalah sayuran, bukan buah.', answer: false, explanation: 'Salah! Secara botani tomat adalah buah karena berkembang dari bunga dan mengandung biji.', category: 'Biologi' },
  { statement: 'Jepang memiliki lebih banyak mesin penjual otomatis (vending machine) per kapita dibanding kebanyakan negara lain.', answer: true, explanation: 'Benar! Ada jutaan vending machine yang menjual segala hal dari minuman hingga payung.', category: 'Dunia' },
  { statement: 'Kelelawar benar-benar buta total.', answer: false, explanation: 'Hoaks! Kelelawar bisa melihat dengan cukup baik, meski mereka juga memakai ekolokasi.', category: 'Biologi' },
  { statement: 'Bumi berbentuk bola sempurna tanpa tonjolan sedikit pun.', answer: false, explanation: 'Salah! Bumi sedikit pepat di kutub dan menggembung di khatulistiwa (oblate spheroid).', category: 'Astronomi' },
  { statement: 'Cokelat dulunya pernah digunakan sebagai mata uang oleh suku Aztec.', answer: true, explanation: 'Benar! Biji kakao sangat berharga hingga dipakai untuk transaksi jual beli.', category: 'Sejarah' },
  { statement: 'Air panas dalam kondisi tertentu bisa membeku lebih cepat daripada air dingin (Efek Mpemba).', answer: true, explanation: 'Benar! Fenomena fisika ini dikenal sebagai Efek Mpemba.', category: 'Fisika' },
  { statement: 'Lumba-lumba tidur dengan hanya satu belahan otaknya yang beristirahat.', answer: true, explanation: 'Benar! Belahan otak lainnya tetap terjaga agar mereka bisa naik ke permukaan untuk bernapas.', category: 'Biologi' }
];

// 5. Tebak Angka & Fakta Dunia (28 soal)
const DUEL_ESTIMATION_QUESTIONS = [
  { prompt: 'Berapa ketinggian Gunung Semeru di Jawa Timur (dalam meter)?', target: 3676, unit: 'meter', min: 1000, max: 6000 },
  { prompt: 'Tahun berapa Indonesia memproklamasikan kemerdekaannya?', target: 1945, unit: '', min: 1800, max: 2025 },
  { prompt: 'Berapa kecepatan cahaya di ruang hampa (dalam ribu km/detik)?', target: 300, unit: 'ribu km/s', min: 10, max: 1000 },
  { prompt: 'Berapa jumlah total tulang pada tubuh manusia dewasa?', target: 206, unit: 'tulang', min: 50, max: 500 },
  { prompt: 'Berapa jarak rata-rata Bumi ke Bulan (dalam ribu km)?', target: 384, unit: 'ribu km', min: 50, max: 1000 },
  { prompt: 'Berapa panjang Jembatan Suramadu (dalam meter)?', target: 5438, unit: 'meter', min: 500, max: 10000 },
  { prompt: 'Berapa menit dalam satu hari penuh (24 jam)?', target: 1440, unit: 'menit', min: 100, max: 5000 },
  { prompt: 'Tahun berapa pendaratan manusia pertama di Bulan (Apollo 11)?', target: 1969, unit: '', min: 1900, max: 2020 },
  { prompt: 'Berapa jumlah pulau di Indonesia secara kasar (dalam ribu pulau)?', target: 17, unit: 'ribu pulau', min: 1, max: 50 },
  { prompt: 'Berapa ketinggian Gunung Everest di atas permukaan laut (dalam meter)?', target: 8849, unit: 'meter', min: 4000, max: 12000 },
  { prompt: 'Berapa tinggi Menara Eiffel di Paris termasuk antena (dalam meter)?', target: 330, unit: 'meter', min: 50, max: 1000 },
  { prompt: 'Berapa tinggi Monas (Monumen Nasional) Jakarta (dalam meter)?', target: 132, unit: 'meter', min: 30, max: 400 },
  { prompt: 'Berapa jumlah provinsi di Indonesia saat ini?', target: 38, unit: 'provinsi', min: 20, max: 60 },
  { prompt: 'Tahun berapa YouTube pertama kali diluncurkan?', target: 2005, unit: '', min: 1995, max: 2020 },
  { prompt: 'Tahun berapa iPhone generasi pertama dirilis oleh Apple?', target: 2007, unit: '', min: 1998, max: 2020 },
  { prompt: 'Berapa suhu titik didih air pada tekanan 1 atm (dalam °C)?', target: 100, unit: '°C', min: 0, max: 300 },
  { prompt: 'Berapa jumlah kotak pada papan catur standar?', target: 64, unit: 'kotak', min: 16, max: 150 },
  { prompt: 'Berapa detik dalam satu jam penuh?', target: 3600, unit: 'detik', min: 600, max: 10000 },
  { prompt: 'Berapa tinggi gedung Burj Khalifa di Dubai (dalam meter)?', target: 828, unit: 'meter', min: 200, max: 1500 },
  { prompt: 'Berapa jumlah negara anggota PBB saat ini?', target: 193, unit: 'negara', min: 100, max: 260 },
  { prompt: 'Berapa usia rata-rata harapan hidup kura-kura raksasa Galapagos (dalam tahun)?', target: 150, unit: 'tahun', min: 30, max: 300 },
  { prompt: 'Tahun berapa game Minecraft pertama kali dirilis publik (versi awal)?', target: 2009, unit: '', min: 2000, max: 2022 },
  { prompt: 'Berapa kecepatan maksimal kereta cepat Whoosh Jakarta–Bandung (km/jam)?', target: 350, unit: 'km/jam', min: 100, max: 600 },
  { prompt: 'Berapa jumlah gigi permanen normal pada manusia dewasa?', target: 32, unit: 'gigi', min: 16, max: 60 },
  { prompt: 'Berapa kilometer panjang satu lomba lari maraton penuh (dibulatkan)?', target: 42, unit: 'km', min: 10, max: 100 },
  { prompt: 'Tahun berapa film Avengers: Endgame dirilis?', target: 2019, unit: '', min: 2010, max: 2025 },
  { prompt: 'Berapa ketinggian Gunung Rinjani di Lombok (dalam meter)?', target: 3726, unit: 'meter', min: 1500, max: 6000 },
  { prompt: 'Berapa jumlah kartu dalam satu dek remi standar (tanpa Joker)?', target: 52, unit: 'kartu', min: 20, max: 100 },
  { prompt: 'Berapa jumlah tuts pada piano standar ukuran penuh?', target: 88, unit: 'tuts', min: 30, max: 150 },
  { prompt: 'Tahun berapa film Titanic dirilis di bioskop?', target: 1997, unit: '', min: 1980, max: 2015 },
  { prompt: 'Berapa derajat suhu normal tubuh manusia sehat (dalam °C, dibulatkan)?', target: 37, unit: '°C', min: 25, max: 50 },
  { prompt: 'Berapa jumlah hari dalam satu tahun kabisat?', target: 366, unit: 'hari', min: 300, max: 400 },
  { prompt: 'Berapa tinggi Patung Liberty di New York termasuk alasnya (dalam meter)?', target: 93, unit: 'meter', min: 20, max: 250 },
  { prompt: 'Berapa jumlah tim peserta Piala Dunia FIFA 2022 di Qatar?', target: 32, unit: 'tim', min: 16, max: 64 },
  { prompt: 'Berapa kilometer keliling Bumi di garis khatulistiwa (dalam ribu km)?', target: 40, unit: 'ribu km', min: 10, max: 100 },
  { prompt: 'Tahun berapa Instagram pertama kali diluncurkan?', target: 2010, unit: '', min: 2000, max: 2020 },
  { prompt: 'Berapa jumlah unsur kimia dalam Tabel Periodik modern?', target: 118, unit: 'unsur', min: 50, max: 200 },
  { prompt: 'Berapa menit durasi normal pertandingan sepak bola (tanpa tambahan waktu)?', target: 90, unit: 'menit', min: 40, max: 150 }
];

// 6. Duel Deduksi Kilat (10 mini-misteri 1 vs 1)
const DUEL_MINI_MYSTERIES = [
  {
    title: 'Jam Tangan Hilang di Kafe',
    story: 'Jam tangan mewah hilang dari meja sudut kafe. Ada 3 orang yang sempat lewat:',
    clues: [
      'Barista sibuk membuat 4 pesanan kopi yang terekam jelas di CCTV.',
      'Pelayan membawa nampan penuh piring kotor dengan kedua tangan.',
      'Tamu berjaket biru membungkuk di dekat meja berpura-pura mengikat tali sepatu, padahal sepatunya model slip-on tanpa tali.'
    ],
    suspects: ['Barista', 'Pelayan', 'Tamu berjaket biru'],
    culprit: 2,
    explanation: 'Tamu berjaket biru berbohong soal tali sepatu karena ia memakai sepatu slip-on!'
  },
  {
    title: 'Kue Ulang Tahun Terpotong',
    story: 'Sepotong kue cokelat di kulkas kantor hilang sebelum acara dimulai:',
    clues: [
      'Rina alergi berat terhadap cokelat dan selalu membawa bekal buah.',
      'Dodi sedang rapat di luar kantor sejak pagi dan baru datang saat acara.',
      'Andi mengaku baru pulang dari gym, tapi ada remah cokelat di ujung keyboard mejanya.'
    ],
    suspects: ['Rina', 'Dodi', 'Andi'],
    culprit: 2,
    explanation: 'Remah cokelat di keyboard Andi membuktikan dialah yang memotong kue.'
  },
  {
    title: 'Sabotase Presentasi',
    story: 'File presentasi utama terhapus dari laptop ruang rapat pukul 09.15:',
    clues: [
      'Sari berada di lantai 1 menerima paket kurir pukul 09.10–09.20 (tercatat di resepsionis).',
      'Budi meminjam kabel charger di ruang rapat pukul 09.14 dan meminta orang lain keluar sebentar.',
      'Tono baru tiba di kantor pukul 09.30 karena macet.'
    ],
    suspects: ['Sari', 'Budi', 'Tono'],
    culprit: 1,
    explanation: 'Hanya Budi yang berada sendirian di ruang rapat tepat pukul 09.15.'
  },
  {
    title: 'Vas Antik Pecah di Museum',
    story: 'Sebuah vas antik di lorong barat pecah pada pukul 14.00:',
    clues: [
      'Penjaga museum sedang mengantar rombongan turis di lorong timur.',
      'Fotografer mengaku tripodnya tidak pernah dibuka, tapi ada goresan karet kaki tripod tepat di dekat pecahan vas.',
      'Petugas kebersihan sedang istirahat makan siang di kantin bersama 3 rekannya.'
    ],
    suspects: ['Penjaga museum', 'Fotografer', 'Petugas kebersihan'],
    culprit: 1,
    explanation: 'Bekas goresan karet tripod membuktikan fotografer menyenggol vas antik itu.'
  },
  {
    title: 'Pencurian Sepeda di Kos',
    story: 'Sepeda lipat penghuni kamar 5 hilang dari garasi tengah malam:',
    clues: [
      'Pak RT sedang ronda bersama warga di ujung gang sepanjang malam.',
      'Rendy mengaku tidur pulas sejak jam 10 malam, tapi di sepatunya ada oli rantai segar yang masih basah.',
      'Bima sedang pulang kampung ke luar kota sejak dua hari lalu.'
    ],
    suspects: ['Pak RT', 'Rendy', 'Bima'],
    culprit: 1,
    explanation: 'Noda oli rantai segar di sepatu Rendy membongkar alibi tidurnya.'
  },
  {
    title: 'Bocoran Soal Ujian',
    story: 'Amplop soal ujian di ruang guru terbuka sebelum jam ujian:',
    clues: [
      'Dewi berada di perpustakaan meminjam buku (tercatat di sistem perpustakaan).',
      'Fikri membantu guru membawa tumpukan kertas ke ruang guru dan tertinggal 5 menit sendirian.',
      'Rama sedang latihan basket di lapangan bersama pelatih.'
    ],
    suspects: ['Dewi', 'Fikri', 'Rama'],
    culprit: 1,
    explanation: 'Hanya Fikri yang sempat berada sendirian di ruang guru dekat amplop soal.'
  },
  {
    title: 'Dompet Hilang di Gym',
    story: 'Dompet di loker nomor 12 raib saat pemiliknya mandi:',
    clues: [
      'Trainer sedang memandu kelas yoga beranggotakan 15 orang.',
      'Resepsionis tidak pernah meninggalkan meja depan yang terekam kamera.',
      'Pengunjung bertopi hitam terlihat memegang kunci cadangan loker yang hilang dari meja resepsionis pagi tadi.'
    ],
    suspects: ['Trainer', 'Resepsionis', 'Pengunjung bertopi hitam'],
    culprit: 2,
    explanation: 'Pengunjung bertopi hitam memegang kunci cadangan loker yang hilang.'
  },
  {
    title: 'Kopi Tumpah di Server',
    story: 'Ruang server mendadak mati karena kopi tumpah di atas rak komputer:',
    clues: [
      'Alvin hanya minum air putih dan membawa botol bening tertutup rapat.',
      'Niko memesan es kopi susu 5 menit sebelumnya dan gelas kosongnya ditemukan di tempat sampah ruang server.',
      'Hana bekerja remote dari rumah hari itu.'
    ],
    suspects: ['Alvin', 'Niko', 'Hana'],
    culprit: 1,
    explanation: 'Gelas es kopi susu milik Niko ada tepat di dalam ruang server.'
  },
  {
    title: 'Paket Misterius Hilang',
    story: 'Paket berisi konsol game hilang dari teras rumah pukul 13.10:',
    clues: [
      'Kurir sudah memotret paket di teras pukul 13.02 lalu langsung pergi terekam dashcam.',
      'Tetangga sebelah sedang memotong rumput di halaman belakang bersama keluarganya.',
      'Pengendara motor merah terekam kamera jalanan berhenti di depan pagar pukul 13.08 dan pergi membawa kardus besar.'
    ],
    suspects: ['Kurir', 'Tetangga sebelah', 'Pengendara motor merah'],
    culprit: 2,
    explanation: 'Kamera jalanan merekam pengendara motor merah membawa kardus besar pukul 13.08.'
  },
  {
    title: 'Cincin Hilang di Pesta',
    story: 'Cincin berlian jatuh di kamar mandi tamu dan lenyap dalam 3 menit:',
    clues: [
      'Musisi sedang tampil menyanyi di panggung utama tanpa jeda.',
      'Tamu bergaun hijau masuk kamar mandi tepat setelah korban keluar, lalu langsung bergegas pulang tanpa pamit.',
      'Koki sedang sibuk memotong kue di aula utama di depan semua tamu.'
    ],
    suspects: ['Musisi', 'Tamu bergaun hijau', 'Koki'],
    culprit: 1,
    explanation: 'Hanya tamu bergaun hijau yang masuk kamar mandi tepat setelah korban dan langsung kabur.'
  }
];

// 7. Siapa / Apa Aku? (Progressive 3-clue guessing — 22 soal)
const DUEL_WHO_QUESTIONS = [
  { category: 'Tokoh Sains', clues: ['Aku lahir di Jerman pada tahun 1879.', 'Rambut putihku yang acak-acakan sangat ikonik.', 'Aku terkenal dengan rumus E = mc².'], answers: ['einstein', 'albert einstein'] },
  { category: 'Superhero', clues: ['Aku tidak punya kekuatan super bawaan, tapi aku sangat kaya.', 'Aku tinggal di kota gelap bernama Gotham.', 'Simbolku adalah seekor kelelawar.'], answers: ['batman', 'bruce wayne'] },
  { category: 'Landmark', clues: ['Aku dibangun di Paris untuk pameran dunia tahun 1889.', 'Seluruh strukturku terbuat dari besi setinggi 330 meter.', 'Aku adalah ikon paling terkenal di Prancis.'], answers: ['menara eiffel', 'eiffel'] },
  { category: 'Negara', clues: ['Aku dikenal sebagai negara kepulauan terbesar di dunia.', 'Aku punya lebih dari 17.000 pulau dan ratusan bahasa daerah.', 'Benderaku berwarna Merah dan Putih.'], answers: ['indonesia'] },
  { category: 'Hewan', clues: ['Aku adalah mamalia yang bisa terbang secara aktif.', 'Aku aktif di malam hari dan tidur terbalik.', 'Aku memakai ekolokasi (pantulan suara) untuk bernavigasi.'], answers: ['kelelawar', 'kalong'] },
  { category: 'Tokoh Teknologi', clues: ['Aku pernah dikeluarkan dari perusahaan yang kudirikan sendiri lalu kembali lagi.', 'Aku sering tampil mengenakan baju turtleneck hitam.', 'Aku memperkenalkan iPhone ke dunia pada tahun 2007.'], answers: ['steve jobs', 'jobs'] },
  { category: 'Planet', clues: ['Aku adalah planet keenam dari Matahari.', 'Aku adalah raksasa gas yang ringan.', 'Aku sangat terkenal karena sistem cincin esku yang megah.'], answers: ['saturnus', 'saturn'] },
  { category: 'Makanan', clues: ['Aku berasal dari Italia dan berbentuk bundar pipih.', 'Di atasku biasanya ada saus tomat, keju leleh, dan berbagai topping.', 'Aku dipotong menjadi beberapa bagian segitiga sebelum dimakan.'], answers: ['pizza'] },
  { category: 'Karakter Anime', clues: ['Aku seorang bajak laut yang bermimpi menjadi Raja Bajak Laut.', 'Tubuhku bisa melar seperti karet karena memakan Buah Iblis.', 'Aku selalu memakai topi jerami.'], answers: ['luffy', 'monkey d luffy'] },
  { category: 'Olahragawan', clues: ['Aku pesepakbola asal Portugal bernomor punggung 7.', 'Aku pernah bermain di Manchester United, Real Madrid, dan Juventus.', 'Selebrasi golku yang ikonik berteriak "Siuuu!".'], answers: ['ronaldo', 'cristiano ronaldo', 'cr7'] },
  { category: 'Landmark Indonesia', clues: ['Aku berada di Magelang, Jawa Tengah.', 'Aku adalah candi Buddha terbesar di dunia.', 'Bentukku bertingkat-tingkat dengan ratusan stupa batu.'], answers: ['borobudur', 'candi borobudur'] },
  { category: 'Karakter Game', clues: ['Aku adalah maskot ikonik dari Nintendo.', 'Aku memakai topi merah, kumis tebal, dan baju kodok biru.', 'Aku sering melompat menginjak jamur dan menyelamatkan Putri Peach.'], answers: ['mario', 'super mario'] },
  { category: 'Hewan', clues: ['Aku adalah hewan darat tertinggi di dunia.', 'Lidahku berwarna ungu kehitaman dan sangat panjang.', 'Leherku yang menjulang membantuku makan daun di puncak pohon.'], answers: ['jerapah', 'giraffe'] },
  { category: 'Benda', clues: ['Aku ditemukan di Tiongkok kuno ribuan tahun lalu.', 'Jarumku selalu tertarik ke arah medan magnet Bumi.', 'Aku membantu pelaut dan pendaki mengetahui arah Utara.'], answers: ['kompas', 'compass'] },
  { category: 'Negara', clues: ['Aku terkenal dengan kpop, drama romantis, dan kimchi.', 'Ibu kotaku adalah Seoul.', 'Perusahaan Samsung dan Hyundai berasal dariku.'], answers: ['korea selatan', 'korea', 'korsel'] },
  { category: 'Superhero', clues: ['Aku seorang miliarder jenius bernama Tony Stark.', 'Aku bertarung menggunakan baju zirah merah-emas berteknologi tinggi.', 'Kalimat ikonikku adalah "I am ___".'], answers: ['iron man', 'ironman'] },
  { category: 'Makanan Indonesia', clues: ['Aku adalah makanan khas Palembang berbahan dasar ikan dan sagu.', 'Bentukku ada yang kapal selam, lenjer, dan adaan.', 'Aku disajikan bersama kuah cuko berwarna cokelat asam pedas.'], answers: ['pempek', 'empek empek'] },
  { category: 'Tokoh Sejarah', clues: ['Aku adalah Presiden pertama Republik Indonesia.', 'Aku membacakan teks Proklamasi pada 17 Agustus 1945.', 'Aku dikenal sebagai Bapak Proklamator bersama Mohammad Hatta.'], answers: ['soekarno', 'sukarno', 'bung karno'] },
  { category: 'Hewan', clues: ['Aku hidup di benua Australia dan punya kantong di perut.', 'Aku bergerak dengan cara melompat sangat jauh.', 'Anakku yang masih kecil tinggal di dalam kantongku.'], answers: ['kanguru', 'kangguru', 'kangaroo'] },
  { category: 'Aplikasi', clues: ['Logoku berbentuk ikon telepon putih di dalam gelembung hijau.', 'Aku digunakan miliaran orang untuk berkirim pesan dan menelepon.', 'Aku diakuisisi oleh Meta (Facebook) pada tahun 2014.'], answers: ['whatsapp', 'wa'] },
  { category: 'Film', clues: ['Film ini berlatar di planet bernama Pandora.', 'Penduduk aslinya berkulit biru dan bertubuh tinggi bernama Na’vi.', 'Disutradarai oleh James Cameron dan menjadi film terlaris sepanjang masa.'], answers: ['avatar'] },
  { category: 'Alat Musik', clues: ['Aku berbentuk seperti kotak kayu besar atau elektronik dengan 88 tuts.', 'Tuts-tutsku berwarna putih dan hitam.', 'Mozart dan Beethoven menciptakan banyak mahakarya untukku.'], answers: ['piano'] }
];

// 8. Bom Kata Berantai — 80+ randomized starter words (Indonesia)
const DUEL_WORDCHAIN_STARTERS = [
  'API', 'BOLA', 'KOTA', 'NAGA', 'IKAN', 'MATA', 'ROTI', 'SUKA', 'TALI', 'ULAR',
  'WAKTU', 'AWAN', 'BUKU', 'CINTA', 'DAUN', 'ELANG', 'FOTO', 'GULA', 'HUJAN', 'INTAN',
  'JALAN', 'KOPI', 'LAMPU', 'MEJA', 'OBAT', 'PINTU', 'RUMAH', 'SABUN', 'TOPI', 'UDARA',
  'AKAR', 'BATU', 'CANGKIR', 'DINDING', 'EMAS', 'FISIKA', 'GARAM', 'HUTAN', 'ILMU', 'JARUM',
  'KACA', 'LAUT', 'MUSIK', 'NASI', 'OMBAK', 'PAGI', 'RASA', 'SUNGAI', 'TANAH', 'UANG',
  'VILLA', 'WARNA', 'YOGYA', 'ZEBRA', 'ANGIN', 'BUNGA', 'CERITA', 'DUNIA', 'EKOR', 'FILM',
  'GUNUNG', 'HARI', 'IDE', 'JAM', 'KATA', 'LANGIT', 'MIMPI', 'NAMA', 'ORANG', 'PULAU',
  'RAJA', 'SENJA', 'TANGAN', 'UNTUK', 'VIDEO', 'WAJAH', 'ZAMAN', 'BERITA', 'CAHAYA', 'DETIK'
];

// 9. Procedural Infinite Math & Logic Generator (10 distinct brain-teaser patterns — NEVER repeats!)
function generateMathQuestion() {
  const kind = crypto.randomInt(0, 10);
  if (kind === 0) {
    const a = 4 + crypto.randomInt(0, 13);
    const b = 3 + crypto.randomInt(0, 10);
    const c = 2 + crypto.randomInt(0, 25);
    const plus = crypto.randomInt(0, 2) === 0;
    return {
      prompt: `Hitung cepat: (${a} × ${b}) ${plus ? '+' : '−'} ${c} = ?`,
      answer: plus ? a * b + c : a * b - c,
      category: 'Aritmetika'
    };
  }
  if (kind === 1) {
    const start = 2 + crypto.randomInt(0, 20);
    const step = 3 + crypto.randomInt(0, 14);
    const seq = [start, start + step, start + step * 2, start + step * 3];
    return {
      prompt: `Lanjutkan deret angka: ${seq.join(', ')}, ...?`,
      answer: start + step * 4,
      category: 'Pola Deret'
    };
  }
  if (kind === 2) {
    const start = 1 + crypto.randomInt(0, 6);
    const mult = 2 + crypto.randomInt(0, 2);
    const seq = [start, start * mult, start * mult ** 2, start * mult ** 3];
    return {
      prompt: `Lanjutkan deret geometri: ${seq.join(', ')}, ...?`,
      answer: start * mult ** 4,
      category: 'Deret Geometri'
    };
  }
  if (kind === 3) {
    const percents = [10, 20, 25, 30, 40, 50, 75];
    const p = percents[crypto.randomInt(0, percents.length)];
    const base = (2 + crypto.randomInt(0, 20)) * 20;
    return {
      prompt: `Berapa ${p}% dari ${base}?`,
      answer: (p * base) / 100,
      category: 'Persentase'
    };
  }
  if (kind === 4) {
    const divisor = 3 + crypto.randomInt(0, 10);
    const quot = 4 + crypto.randomInt(0, 18);
    const dividend = divisor * quot;
    const add = 5 + crypto.randomInt(0, 30);
    return {
      prompt: `Hitung cepat: (${dividend} ÷ ${divisor}) + ${add} = ?`,
      answer: quot + add,
      category: 'Pembagian'
    };
  }
  if (kind === 5) {
    const n = 5 + crypto.randomInt(0, 12);
    const sub = 1 + crypto.randomInt(0, 20);
    return {
      prompt: `Hitung cepat: ${n}² − ${sub} = ?`,
      answer: n * n - sub,
      category: 'Kuadrat'
    };
  }
  if (kind === 6) {
    // Simple linear algebra: a*x + b = c
    const a = 2 + crypto.randomInt(0, 7);
    const x = 2 + crypto.randomInt(0, 15);
    const b = 3 + crypto.randomInt(0, 20);
    const c = a * x + b;
    return {
      prompt: `Cari nilai x: ${a}x + ${b} = ${c}`,
      answer: x,
      category: 'Aljabar Cepat'
    };
  }
  if (kind === 7) {
    // Square root + addition
    const root = 4 + crypto.randomInt(0, 13);
    const extra = 3 + crypto.randomInt(0, 25);
    return {
      prompt: `Hitung cepat: √${root * root} + ${extra} = ?`,
      answer: root + extra,
      category: 'Akar Kuadrat'
    };
  }
  if (kind === 8) {
    // Fibonacci-like sequence
    const a = 1 + crypto.randomInt(0, 8);
    const b = 2 + crypto.randomInt(0, 9);
    const c = a + b;
    const d = b + c;
    return {
      prompt: `Lanjutkan pola penjumlahan: ${a}, ${b}, ${c}, ${d}, ...?`,
      answer: c + d,
      category: 'Pola Fibonacci'
    };
  }
  // Quick 3-number sum/diff
  const a = 20 + crypto.randomInt(0, 80);
  const b = 15 + crypto.randomInt(0, 60);
  const c = 10 + crypto.randomInt(0, 40);
  return {
    prompt: `Hitung cepat: ${a} + ${b} − ${c} = ?`,
    answer: a + b - c,
    category: 'Hitung Cepat'
  };
}

// 10. Combinatorial Odd-One-Out Generator (500,000+ unique Indonesian combinations!)
function generateOddOneOutQuestion() {
  const categories = Object.keys(SCRAMBLE_CATEGORIES);
  const mainIdx = crypto.randomInt(0, categories.length);
  let oddIdx = crypto.randomInt(0, categories.length);
  while (oddIdx === mainIdx) oddIdx = crypto.randomInt(0, categories.length);

  const mainCat = categories[mainIdx];
  const oddCat = categories[oddIdx];
  const mainWords = [...SCRAMBLE_CATEGORIES[mainCat]];
  const oddWords = SCRAMBLE_CATEGORIES[oddCat];

  const pickedMain = [];
  for (let i = 0; i < 3; i++) {
    const k = crypto.randomInt(0, mainWords.length);
    pickedMain.push(mainWords.splice(k, 1)[0]);
  }
  const oddWord = oddWords[crypto.randomInt(0, oddWords.length)];

  const options = [...pickedMain, oddWord];
  for (let i = options.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [options[i], options[j]] = [options[j], options[i]];
  }

  return {
    question: 'Mana 1 kata yang TIDAK termasuk kelompok lainnya?',
    options,
    answer: options.indexOf(oddWord),
    explanation: `3 kata lainnya adalah "${mainCat}", sedangkan ${oddWord} adalah "${oddCat}"!`,
    category: 'Logika Kelompok',
    source: '500.000+ Kombinasi'
  };
}

// 11. Procedural Memory Flash Generator (100,000+ combinations!)
const MEMORY_ICONS = [
  '🦊', '🚀', '🎸', '🍕', '🌵', '⚡', '👑', '🎯', '🐉', '💎',
  '🌋', '🛸', '🐙', '🍉', '🎲', '🧭', '🦋', '🏆', '🌙', '🔥'
];

function generateMemoryQuestion() {
  const pool = [...MEMORY_ICONS];
  const sequence = [];
  for (let i = 0; i < 5; i++) {
    const idx = crypto.randomInt(0, pool.length);
    sequence.push(pool.splice(idx, 1)[0]);
  }
  const askPos = crypto.randomInt(0, 5); // 0..4
  const correctIcon = sequence[askPos];
  const distractors = [];
  const otherFromSeq = sequence.filter((_, idx) => idx !== askPos);
  for (let i = 0; i < 3; i++) {
    const idx = crypto.randomInt(0, otherFromSeq.length);
    distractors.push(otherFromSeq.splice(idx, 1)[0]);
  }
  const options = [correctIcon, ...distractors];
  for (let i = options.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [options[i], options[j]] = [options[j], options[i]];
  }

  return {
    sequence,
    question: `Simbol urutan ke-${askPos + 1} (dari kiri) tadi yang mana?`,
    options,
    answer: options.indexOf(correctIcon),
    explanation: `Urutan lengkapnya: ${sequence.join(' ')} (ke-${askPos + 1} adalah ${correctIcon}).`,
    source: '100.000+ Pola Memori'
  };
}

// 12. Color Swatch Duel (36 distinct high-contrast named colors)
const NAMED_COLORS = [
  { name: 'Crimson (Merah Tua)', hex: '#DC143C' },
  { name: 'Coral (Koral)', hex: '#FF7F50' },
  { name: 'Gold (Emas)', hex: '#FFD700' },
  { name: 'Olive (Zaitun)', hex: '#808000' },
  { name: 'Lime (Hijau Limau)', hex: '#32CD32' },
  { name: 'Emerald (Zamrud)', hex: '#10B981' },
  { name: 'Teal (Biru Toska Tua)', hex: '#008080' },
  { name: 'Cyan (Sian)', hex: '#00FFFF' },
  { name: 'Sky Blue (Biru Langit)', hex: '#38BDF8' },
  { name: 'Royal Blue (Biru Safir)', hex: '#2563EB' },
  { name: 'Navy (Biru Dongker)', hex: '#1E3A8A' },
  { name: 'Indigo (Nila)', hex: '#4F46E5' },
  { name: 'Violet (Ungu Terang)', hex: '#8B5CF6' },
  { name: 'Magenta (Fuchsia)', hex: '#EC4899' },
  { name: 'Rose Pink (Merah Muda)', hex: '#FB7185' },
  { name: 'Maroon (Merah Marun)', hex: '#7F1D1D' },
  { name: 'Chocolate (Cokelat)', hex: '#7C2D12' },
  { name: 'Amber (Oranye Madu)', hex: '#F59E0B' },
  { name: 'Lavender (Ungu Muda)', hex: '#C4B5FD' },
  { name: 'Mint (Hijau Mint)', hex: '#6EE7B7' },
  { name: 'Turquoise (Pirus)', hex: '#14B8A6' },
  { name: 'Peach (Persik)', hex: '#FDBA74' },
  { name: 'Charcoal (Abu Arang)', hex: '#374151' },
  { name: 'Silver (Perak)', hex: '#CBD5E1' },
  { name: 'Ivory (Putih Gading)', hex: '#FEFCE8' },
  { name: 'Mustard (Kuning Mustard)', hex: '#CA8A04' },
  { name: 'Plum (Ungu Plum)', hex: '#701A75' },
  { name: 'Salmon (Merah Salmon)', hex: '#FA8072' }
];

function generateColorQuestion() {
  const pool = [...NAMED_COLORS];
  const target = pool.splice(crypto.randomInt(0, pool.length), 1)[0];
  const distractors = [];
  for (let i = 0; i < 3; i++) {
    distractors.push(pool.splice(crypto.randomInt(0, pool.length), 1)[0]);
  }
  const options = [target.name, ...distractors.map(d => d.name)];
  for (let i = options.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [options[i], options[j]] = [options[j], options[i]];
  }
  return {
    hex: target.hex,
    question: `Nama warna yang tampil pada kotak di atas (${target.hex}) adalah...`,
    options,
    answer: options.indexOf(target.name),
    source: 'Visual Color Palette'
  };
}

// 19 Creative 1 vs 1 Game Types (semua Best-of-3 ronde, 1 poin/ronde!)
const DUEL_PLAYLIST = [
  { type: 'trivia', name: 'Duel Kuis Global', subtitle: '4.000+ soal live OpenTDB & The Trivia API — benar & tercepat +1 poin', icon: '🧠', rounds: 3 },
  { type: 'flag', name: 'Tebak Bendera Dunia', subtitle: '252 bendera negara live — tebak benar & tercepat +1 poin', icon: '🏳️', rounds: 3 },
  { type: 'capital', name: 'Tebak Ibu Kota Dunia', subtitle: '240+ negara & ibu kota live — uji wawasan geografimu!', icon: '🏛️', rounds: 3 },
  { type: 'higherlower', name: 'Mana Lebih Banyak?', subtitle: '19.900+ duel populasi negara live — pilih yang lebih besar!', icon: '📈', rounds: 3 },
  { type: 'pokemon', name: 'Siapa Pokémon Ini?', subtitle: '1.025 Pokémon live dengan gambar resmi — tebak namanya!', icon: '⚡', rounds: 3 },
  { type: 'meal', name: 'Tebak Asal Kuliner', subtitle: '300+ foto makanan dunia live — tebak dari negara mana!', icon: '🍜', rounds: 3 },
  { type: 'wiki', name: 'Tebak Wikipedia ID', subtitle: '600.000+ artikel Wikipedia Indonesia — tebak judulnya!', icon: '📖', rounds: 3 },
  { type: 'oddoneout', name: 'Cari yang Beda', subtitle: '500.000+ kombinasi kata — pilih 1 yang bukan sekelompok!', icon: '🧩', rounds: 3 },
  { type: 'memory', name: 'Memori Kilat', subtitle: 'Hafalkan 5 simbol dalam 3,5 detik lalu jawab posisinya!', icon: '👁️', rounds: 3 },
  { type: 'color', name: 'Tebak Warna Visual', subtitle: 'Lihat warna di layar & pilih nama warna yang tepat!', icon: '🎨', rounds: 3 },
  { type: 'emoji', name: 'Tebak Emoji', subtitle: 'Tebak film, negara, atau makanan dari kombinasi emoji', icon: '🎭', rounds: 3 },
  { type: 'rps', name: 'Suit Taktis 1v1', subtitle: 'Pilih Batu, Kertas, atau Gunting secara rahasia (Best of 3)', icon: '✊', rounds: 3 },
  { type: 'truefalse', name: 'Benar atau Hoaks?', subtitle: 'Fakta unik dari dataset dunia — benar & tercepat +1 poin', icon: '⚖️', rounds: 3 },
  { type: 'math', name: 'Adu Cepat Hitung', subtitle: 'Soal hitung & pola angka tanpa batas — tercepat +1 poin', icon: '🔢', rounds: 3 },
  { type: 'word', name: 'Tebak Kata & Teka-Teki', subtitle: '548 teka-teki & susun huruf acak — tercepat +1 poin', icon: '✍️', rounds: 3 },
  { type: 'wordchain', name: 'Bom Kata Berantai', subtitle: 'Sambung kata dari huruf terakhir dalam 10 detik sebelum meledak!', icon: '💣', rounds: 3 },
  { type: 'estimate', name: 'Tebak Angka Fakta', subtitle: 'Angka paling dekat dengan fakta sebenarnya menang ronde', icon: '🎯', rounds: 3 },
  { type: 'who', name: 'Siapa / Apa Aku?', subtitle: '3 petunjuk bertahap — tebak lebih cepat dari lawanmu!', icon: '🕵️', rounds: 3 },
  { type: 'deduction', name: 'Duel Deduksi Kilat', subtitle: 'Baca 3 petunjuk kasus mini & tebak pelakunya lebih cepat', icon: '🔍', rounds: 3 }
];

const ALL_WORD_QUESTIONS = [...DUEL_WORD_QUESTIONS, ...DYNAMIC_WORD_SCRAMBLES];

module.exports = {
  DETECTIVE_CASES,
  DUEL_WORD_QUESTIONS: ALL_WORD_QUESTIONS,
  DUEL_EMOJI_QUESTIONS,
  DUEL_TRIVIA_QUESTIONS,
  DUEL_TRUEFALSE_QUESTIONS,
  DUEL_ESTIMATION_QUESTIONS,
  DUEL_MINI_MYSTERIES,
  DUEL_WHO_QUESTIONS,
  DUEL_WORDCHAIN_STARTERS,
  DUEL_PLAYLIST,
  generateMathQuestion,
  generateOddOneOutQuestion,
  generateMemoryQuestion,
  generateColorQuestion
};
