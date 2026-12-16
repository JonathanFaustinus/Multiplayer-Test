// Massive Indonesian vocabulary bank (500+ words across 10 categories) for dynamic randomized word scrambles
// Combined with live APIs (The Trivia API 4,000+, OpenTDB 500+, FlagCDN 252) -> 5,000+ unique questions!

const crypto = require('crypto');

const SCRAMBLE_CATEGORIES = {
  'Hewan': [
    'HARIMAU', 'GAJAH', 'JERAPAH', 'KOMODO', 'CENDRAWASIH', 'ORANGUTAN', 'LUMBA', 'PINGUIN', 'KANGURU', 'KOALA',
    'CHEETAH', 'SERIGALA', 'BERUANG', 'BUAYA', 'PENYU', 'GURITA', 'UBUR', 'KUPU', 'CAPUNG', 'BELALANG',
    'KELELAWAR', 'LANDAK', 'TUPAI', 'MUSANG', 'RUSA', 'KIJANG', 'BANTENG', 'KERBAU', 'KUDA', 'KELEDAI',
    'UNTA', 'ZEBRA', 'BADAK', 'SINGA', 'MACAN', 'ELANG', 'RAJAWALI', 'MERPATI', 'KAKAKTUA', 'FLAMINGO',
    'PELIKAN', 'BANGAU', 'ANGSA', 'BEBEK', 'AYAM', 'BURUNG', 'KELINCI', 'HAMSTER', 'KUCING', 'ANJING',
    'PAUS', 'HIU', 'SALMON', 'TUNA', 'LELE', 'GURAME', 'UDANG', 'KEPITING', 'LOBSTER', 'KERANG'
  ],
  'Negara Dunia': [
    'INDONESIA', 'JEPANG', 'KOREA', 'PRANCIS', 'JERMAN', 'ITALIA', 'SPANYOL', 'PORTUGAL', 'BELANDA', 'BELGIA',
    'SWISS', 'AUSTRIA', 'SWEDIA', 'NORWEGIA', 'DENMARK', 'FINLANDIA', 'POLANDIA', 'YUNANI', 'TURKI', 'MESIR',
    'MAROKO', 'NIGERIA', 'KENYA', 'BRASIL', 'ARGENTINA', 'CHILI', 'KOLOMBIA', 'PERU', 'MEKSIKO', 'KANADA',
    'AUSTRALIA', 'INDIA', 'TIONGKOK', 'THAILAND', 'VIETNAM', 'MALAYSIA', 'SINGAPURA', 'FILIPINA', 'BRUNEI', 'LAOS',
    'KAMBOJA', 'MYANMAR', 'NEPAL', 'PAKISTAN', 'IRAN', 'IRAK', 'YORDANIA', 'OMAN', 'QATAR', 'KUWAIT',
    'RUSIA', 'UKRAINA', 'CEKO', 'HUNGARIA', 'RUMANIA', 'KROASIA', 'SERBIA', 'IRLANDIA', 'ISLANDIA', 'KUBA'
  ],
  'Kota Indonesia': [
    'JAKARTA', 'BANDUNG', 'SURABAYA', 'SEMARANG', 'YOGYAKARTA', 'SOLO', 'MALANG', 'BOGOR', 'DEPOK', 'BEKASI',
    'TANGERANG', 'CIREBON', 'TASIKMALAYA', 'GARUT', 'SUKABUMI', 'PURWOKERTO', 'MAGELANG', 'KUDUS', 'PEKALONGAN', 'TEGAL',
    'KEDIRI', 'BLITAR', 'JEMBER', 'BANYUWANGI', 'MADIUN', 'PASURUAN', 'PROBOLINGGO', 'DENPASAR', 'UBUD', 'MATARAM',
    'KUPANG', 'MEDAN', 'PADANG', 'PALEMBANG', 'PEKANBARU', 'BATAM', 'JAMBI', 'BENGKULU', 'LAMPUNG', 'ACEH',
    'PONTIANAK', 'BANJARMASIN', 'BALIKPAPAN', 'SAMARINDA', 'PALANGKARAYA', 'MAKASSAR', 'MANADO', 'PALU', 'KENDARI', 'GORONTALO',
    'AMBON', 'TERNATE', 'JAYAPURA', 'SORONG', 'MERAUKE', 'TIMIKA', 'SABANG', 'BUKITTINGGI', 'PANGKALPINANG', 'TARAKAN'
  ],
  'Makanan & Minuman': [
    'RENDANG', 'NASIGORENG', 'SATE', 'BAKSO', 'SOTO', 'RAWON', 'GUDEG', 'PEMPEK', 'MARTABAK', 'SEBLAK',
    'SIOMAY', 'BATAGOR', 'KETOPRAK', 'GADOGADO', 'PECEL', 'OPOR', 'GULAI', 'SEMUR', 'BALADO', 'RICARICA',
    'EMPAL', 'SOPBUNTUT', 'TONGSENG', 'TENGKLENG', 'SERABI', 'KLEPON', 'ONDEONDE', 'LEMPER', 'RISOLES', 'PASTEL',
    'PISANG', 'DONAT', 'PIZZA', 'PASTA', 'BURGER', 'RAMEN', 'SUSHI', 'UDON', 'TEMPURA', 'KIMCHI',
    'BIBIMBAP', 'BULGOGI', 'TACOS', 'BURRITO', 'CROISSANT', 'TIRAMISU', 'GELATO', 'ESPRESO', 'KAPUCINO', 'MATCHA',
    'CENDOL', 'DAWET', 'BAJIGUR', 'BANDREK', 'WEDANG', 'TEHTARIK', 'KOPI', 'COKELAT', 'JUSALPUKAT', 'ESKELAPA'
  ],
  'Buah & Sayur': [
    'MANGGA', 'SEMANGKA', 'MELON', 'APEL', 'JERUK', 'ANGGUR', 'STROBERI', 'NANAS', 'PEPAYA', 'DURIAN',
    'RAMBUTAN', 'MANGGIS', 'SALAK', 'DUKU', 'LENGKENG', 'JAMBU', 'ALPUKAT', 'SIRSAK', 'SAWO', 'BELIMBING',
    'MARKISA', 'DELIMA', 'KIWI', 'LEMON', 'KELAPA', 'KURMA', 'CERI', 'PERSIK', 'PLUM', 'PIR',
    'BAYAM', 'KANGKUNG', 'WORTEL', 'BROKOLI', 'KUBIS', 'SAWI', 'SELADA', 'TOMAT', 'TIMUN', 'TERONG',
    'KENTANG', 'UBI', 'SINGKONG', 'JAGUNG', 'BUNCIS', 'KACANG', 'LABU', 'PAPRIKA', 'BAWANG', 'CABAI'
  ],
  'Profesi & Pekerjaan': [
    'DOKTER', 'PERAWAT', 'APOTEKER', 'GURU', 'DOSEN', 'ARSITEK', 'INSINYUR', 'PILOT', 'PRAMUGARI', 'NAHKODA',
    'MASINIS', 'POLISI', 'TENTARA', 'HAKIM', 'JAKSA', 'PENGACARA', 'NOTARIS', 'AKUNTAN', 'BANKIR', 'PROGRAMMER',
    'DESAINER', 'FOTOGRAFER', 'VIDEOGRAFER', 'JURNALIS', 'PENULIS', 'EDITOR', 'MUSISI', 'PENYANYI', 'AKTOR', 'SUTRADARA',
    'PELUKIS', 'PEMATUNG', 'KOKI', 'BARISTA', 'BAKER', 'PETANI', 'NELAYAN', 'PETERNAK', 'MEKANIK', 'TEKNISI',
    'ASTRONOT', 'ILMUWAN', 'PENELITI', 'PSIKOLOG', 'DIPLOMAT', 'PENERJEMAH', 'PUSTAKAWAN', 'KURATOR', 'ATLET', 'PELATIH'
  ],
  'Sains & Alam': [
    'MATAHARI', 'BULAN', 'BINTANG', 'GALAKSI', 'PLANET', 'MERKURIUS', 'VENUS', 'BUMI', 'MARS', 'JUPITER',
    'SATURNUS', 'URANUS', 'NEPTUNUS', 'KOMET', 'ASTEROID', 'METEOR', 'GRAVITASI', 'ATMOSFER', 'OKSIGEN', 'NITROGEN',
    'HIDROGEN', 'KARBON', 'ATOM', 'MOLEKUL', 'ELEKTRON', 'PROTON', 'MAGNET', 'LISTRIK', 'ENERGI', 'CAHAYA',
    'PELANGI', 'PETIR', 'GUNTUR', 'BADAI', 'TOPAN', 'TSUNAMI', 'GEMPA', 'VULKANIK', 'LAVA', 'MAGMA',
    'SAMUDRA', 'LAUTAN', 'SUNGAI', 'DANAU', 'GUNUNG', 'LEMBAH', 'GURUN', 'HUTAN', 'SABANA', 'TUNDRA'
  ],
  'Olahraga & Game': [
    'SEPAKBOLA', 'BASKET', 'VOLI', 'TENIS', 'BADMINTON', 'RENANG', 'ATLETIK', 'MARATON', 'TINJU', 'KARATE',
    'TAEKWONDO', 'JUDO', 'SILAT', 'GULAT', 'ANGGAR', 'PANAHAN', 'MENEMBAK', 'GOLF', 'BOLING', 'BILIAR',
    'CATUR', 'KARAMBOL', 'FUTSAL', 'HOKI', 'KRIKET', 'BISBOL', 'RUGBI', 'SELANCAR', 'SELAM', 'DAYUNG',
    'BALAP', 'SEPEDA', 'SENAM', 'SKATEBOARD', 'SKI', 'ESPORT', 'MINECRAFT', 'VALORANT', 'ROBLOX', 'TETRIS'
  ],
  'Teknologi & Benda': [
    'KOMPUTER', 'LAPTOP', 'TELEPON', 'TABLET', 'KAMERA', 'PROYEKTOR', 'SPEAKER', 'HEADPHONE', 'MIKROFON', 'KEYBOARD',
    'MONITOR', 'PRINTER', 'ROUTER', 'SERVER', 'SATELIT', 'DRONE', 'ROBOT', 'MIKROSKOP', 'TELESKOP', 'KOMPAS',
    'TEROPONG', 'KALKULATOR', 'BATERAI', 'ADAPTOR', 'KABEL', 'MEMORI', 'PROSESOR', 'APLIKASI', 'INTERNET', 'WEBSITE',
    'ALGORITMA', 'DATABASE', 'JARINGAN', 'SINYAL', 'ANTENA', 'SENSOR', 'RADAR', 'LASER', 'PANEL', 'TURBIN'
  ],
  'Alat Musik & Seni': [
    'PIANO', 'GITAR', 'BIOLA', 'DRUM', 'BAS', 'SERULING', 'TEROMPET', 'SAKSOFON', 'KLARINET', 'HARPA',
    'AKORDEON', 'UKULELE', 'BANJO', 'MANDOLIN', 'ANGKLUNG', 'GAMELAN', 'KOLINTANG', 'SASANDO', 'KENDANG', 'REBAB',
    'GONG', 'SITAR', 'HARMONIKA', 'SIMBAL', 'MARAKAS', 'TAMBORIN', 'XILOFON', 'LUKISAN', 'PATUNG', 'TEATER'
  ]
};

function scrambleWord(word) {
  const letters = word.split('');
  let scrambled = word;
  for (let attempt = 0; attempt < 8 && scrambled === word; attempt++) {
    for (let i = letters.length - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    scrambled = letters.join('');
  }
  return letters.join(' - ');
}

function buildScrambleQuestions() {
  const list = [];
  for (const [category, words] of Object.entries(SCRAMBLE_CATEGORIES)) {
    for (const word of words) {
      list.push({
        prompt: `Susun huruf acak (${category}): ${scrambleWord(word)}`,
        answers: [word.toLowerCase()],
        hint: `Kategori ${category}, diawali huruf "${word[0]}" dan terdiri dari ${word.length} huruf.`,
        isDynamicScramble: true,
        rawWord: word,
        category
      });
    }
  }
  return list;
}

const DYNAMIC_WORD_SCRAMBLES = buildScrambleQuestions();

module.exports = {
  SCRAMBLE_CATEGORIES,
  DYNAMIC_WORD_SCRAMBLES,
  scrambleWord
};
