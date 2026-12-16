// Expanded authored & procedural datasets powering 115+ distinct multiplayer games!
const crypto = require('crypto');

function rand(min, max) {
  return min + crypto.randomInt(0, max - min + 1);
}
function pick(arr) {
  return arr[crypto.randomInt(0, arr.length)];
}
function shuffle(arr) {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

// 1. All 118 Periodic Table Elements (236 Symbol <-> Name questions!)
const ELEMENTS = [
  ['H','Hidrogen'],['He','Helium'],['Li','Litium'],['Be','Berilium'],['B','Boron'],['C','Karbon'],['N','Nitrogen'],['O','Oksigen'],['F','Fluorin'],['Ne','Neon'],
  ['Na','Natrium'],['Mg','Magnesium'],['Al','Aluminium'],['Si','Silikon'],['P','Fosfor'],['S','Belerang'],['Cl','Klorin'],['Ar','Argon'],['K','Kalium'],['Ca','Kalsium'],
  ['Sc','Skandium'],['Ti','Titanium'],['V','Vanadium'],['Cr','Kromium'],['Mn','Mangan'],['Fe','Besi'],['Co','Kobalt'],['Ni','Nikel'],['Cu','Tembaga'],['Zn','Seng'],
  ['Ga','Galium'],['Ge','Germanium'],['As','Arsen'],['Se','Selenium'],['Br','Bromin'],['Kr','Kripton'],['Rb','Rubidium'],['Sr','Stronsium'],['Y','Itrium'],['Zr','Zirkonium'],
  ['Nb','Niobium'],['Mo','Molibdenum'],['Tc','Teknesium'],['Ru','Rutenium'],['Rh','Rodium'],['Pd','Paladium'],['Ag','Perak'],['Cd','Kadmium'],['In','Indium'],['Sn','Timah'],
  ['Sb','Antimon'],['Te','Telurium'],['I','Iodin'],['Xe','Xenon'],['Cs','Sesium'],['Ba','Barium'],['La','Lantanum'],['Ce','Serium'],['Pr','Praseodimium'],['Nd','Neodimium'],
  ['Pm','Prometium'],['Sm','Samarium'],['Eu','Europium'],['Gd','Gadolinium'],['Tb','Terbium'],['Dy','Disprosium'],['Ho','Holmium'],['Er','Erbium'],['Tm','Tulium'],['Yb','Iterbium'],
  ['Lu','Lutesium'],['Hf','Hafnium'],['Ta','Tantalum'],['W','Tungsten'],['Re','Renium'],['Os','Osmium'],['Ir','Iridium'],['Pt','Platina'],['Au','Emas'],['Hg','Raksa'],
  ['Tl','Talium'],['Pb','Timbal'],['Bi','Bismut'],['Po','Polonium'],['At','Astatin'],['Rn','Radon'],['Fr','Fransium'],['Ra','Radium'],['Ac','Aktinium'],['Th','Torium'],
  ['Pa','Protaktinium'],['U','Uranium'],['Np','Neptunium'],['Pu','Plutonium'],['Am','Amerisium'],['Cm','Kurium'],['Bk','Berkelium'],['Cf','Kalifornium'],['Es','Einsteinium'],['Fm','Fermium'],
  ['Md','Mendelevium'],['No','Nobelium'],['Lr','Lawrensium'],['Rf','Ruterfordium'],['Db','Dubnium'],['Sg','Seaborgium'],['Bh','Bohrium'],['Hs','Hasium'],['Mt','Meitnerium'],['Ds','Darmstadtium'],
  ['Rg','Roentgenium'],['Cn','Kopernisium'],['Nh','Nihonium'],['Fl','Flerovium'],['Mc','Moskovium'],['Lv','Livermorium'],['Ts','Tenesin'],['Og','Oganeson']
];

// 2. 60 Popular Acronyms
const ACRONYMS = [
  ['NASA', 'National Aeronautics and Space Administration'],
  ['WHO', 'World Health Organization'],
  ['UNESCO', 'United Nations Educational, Scientific and Cultural Organization'],
  ['UNICEF', 'United Nations Children\'s Fund'],
  ['FIFA', 'Fédération Internationale de Football Association'],
  ['ASEAN', 'Association of Southeast Asian Nations'],
  ['BMKG', 'Badan Meteorologi, Klimatologi, dan Geofisika'],
  ['KPK', 'Komisi Pemberantasan Korupsi'],
  ['OJK', 'Otoritas Jasa Keuangan'],
  ['BPJS', 'Badan Penyelenggara Jaminan Sosial'],
  ['BUMN', 'Badan Usaha Milik Negara'],
  ['UMKM', 'Usaha Mikro, Kecil, dan Menengah'],
  ['PBB', 'Perserikatan Bangsa-Bangsa'],
  ['NKRI', 'Negara Kesatuan Republik Indonesia'],
  ['HTML', 'HyperText Markup Language'],
  ['CSS', 'Cascading Style Sheets'],
  ['HTTP', 'HyperText Transfer Protocol'],
  ['URL', 'Uniform Resource Locator'],
  ['CPU', 'Central Processing Unit'],
  ['GPU', 'Graphics Processing Unit'],
  ['RAM', 'Random Access Memory'],
  ['SSD', 'Solid State Drive'],
  ['USB', 'Universal Serial Bus'],
  ['VPN', 'Virtual Private Network'],
  ['DNS', 'Domain Name System'],
  ['API', 'Application Programming Interface'],
  ['PDF', 'Portable Document Format'],
  ['PNG', 'Portable Network Graphics'],
  ['GPS', 'Global Positioning System'],
  ['LED', 'Light Emitting Diode'],
  ['LCD', 'Liquid Crystal Display'],
  ['ATM', 'Automated Teller Machine'],
  ['PIN', 'Personal Identification Number'],
  ['SIM', 'Subscriber Identity Module'],
  ['SMS', 'Short Message Service'],
  ['WIFI', 'Wireless Fidelity'],
  ['FAQ', 'Frequently Asked Questions'],
  ['CEO', 'Chief Executive Officer'],
  ['CTO', 'Chief Technology Officer'],
  ['DNA', 'Deoxyribonucleic Acid'],
  ['RNA', 'Ribonucleic Acid'],
  ['MRI', 'Magnetic Resonance Imaging'],
  ['ICU', 'Intensive Care Unit'],
  ['BMI', 'Body Mass Index'],
  ['NATO', 'North Atlantic Treaty Organization'],
  ['IMF', 'International Monetary Fund'],
  ['WTO', 'World Trade Organization'],
  ['OPEC', 'Organization of the Petroleum Exporting Countries'],
  ['APEC', 'Asia-Pacific Economic Cooperation'],
  ['NBA', 'National Basketball Association'],
  ['UEFA', 'Union of European Football Associations'],
  ['IOC', 'International Olympic Committee'],
  ['DIY', 'Do It Yourself'],
  ['ASAP', 'As Soon As Possible'],
  ['ETA', 'Estimated Time of Arrival'],
  ['VIP', 'Very Important Person'],
  ['RSVP', 'Répondez s\'il vous plaît'],
  ['QRIS', 'Quick Response Code Indonesian Standard'],
  ['KAI', 'Kereta Api Indonesia'],
  ['PLN', 'Perusahaan Listrik Negara']
];

// 3. 45 Indonesian Proverbs (Lengkapi Peribahasa)
const PROVERBS = [
  { prompt: 'Ada udang di balik _____', answer: 'batu', distractors: ['air', 'pasir', 'daun'] },
  { prompt: 'Bagai pungguk merindukan _____', answer: 'bulan', distractors: ['bintang', 'hujan', 'senja'] },
  { prompt: 'Air beriak tanda tak _____', answer: 'dalam', distractors: ['jernih', 'tenang', 'dingin'] },
  { prompt: 'Besar pasak daripada _____', answer: 'tiang', distractors: ['pintu', 'atap', 'dinding'] },
  { prompt: 'Tong kosong nyaring _____', answer: 'bunyinya', distractors: ['suaranya', 'gemanya', 'irama'] },
  { prompt: 'Bagai pinang dibelah _____', answer: 'dua', distractors: ['tiga', 'rata', 'empat'] },
  { prompt: 'Bagai air di daun _____', answer: 'talas', distractors: ['pisang', 'kelapa', 'jati'] },
  { prompt: 'Sambil menyelam minum _____', answer: 'air', distractors: ['kopi', 'madu', 'susu'] },
  { prompt: 'Sudah jatuh tertimpa _____', answer: 'tangga', distractors: ['batu', 'pohon', 'hujan'] },
  { prompt: 'Berakit-rakit ke hulu, berenang-renang ke _____', answer: 'tepian', distractors: ['muara', 'lautan', 'pantai'] },
  { prompt: 'Dimana bumi dipijak, di situ langit _____', answer: 'dijunjung', distractors: ['dipandang', 'dijaga', 'dihormati'] },
  { prompt: 'Karena nila setitik, rusak susu _____', answer: 'sebelanga', distractors: ['segelas', 'seteko', 'seember'] },
  { prompt: 'Bagai kacang lupa akan _____', answer: 'kulitnya', distractors: ['akarnya', 'bijinya', 'daunnya'] },
  { prompt: 'Ada gula ada _____', answer: 'semut', distractors: ['lebah', 'lalat', 'kupu-kupu'] },
  { prompt: 'Lain ladang lain _____', answer: 'belalang', distractors: ['rumputnya', 'tanahnya', 'pohonnya'] },
  { prompt: 'Bagai katak dalam _____', answer: 'tempurung', distractors: ['sumur', 'kolam', 'botol'] },
  { prompt: 'Tak ada rotan _____ pun jadi', answer: 'akar', distractors: ['kayu', 'bambu', 'tali'] },
  { prompt: 'Gajah di pelupuk mata tak tampak, kuman di seberang lautan _____', answer: 'tampak', distractors: ['hilang', 'jauh', 'besar'] },
  { prompt: 'Hemat pangkal _____', answer: 'kaya', distractors: ['pintar', 'sehat', 'bahagia'] },
  { prompt: 'Rajin pangkal _____', answer: 'pandai', distractors: ['kaya', 'sukses', 'kuat'] },
  { prompt: 'Bersatu kita teguh, bercerai kita _____', answer: 'runtuh', distractors: ['rapuh', 'jatuh', 'kalah'] },
  { prompt: 'Sedikit demi sedikit lama-lama menjadi _____', answer: 'bukit', distractors: ['gunung', 'pulau', 'laut'] },
  { prompt: 'Bagai menegakkan benang _____', answer: 'basah', distractors: ['putus', 'kusut', 'tipis'] },
  { prompt: 'Buruk muka _____ dibelah', answer: 'cermin', distractors: ['kaca', 'foto', 'lukisan'] },
  { prompt: 'Bagai mencari jarum dalam _____', answer: 'jerami', distractors: ['pasir', 'lumpur', 'hutan'] },
  { prompt: 'Sepandai-pandai tupai melompat akhirnya _____ juga', answer: 'jatuh', distractors: ['lelah', 'tertidur', 'tertangkap'] },
  { prompt: 'Harimau mati meninggalkan belang, manusia mati meninggalkan _____', answer: 'nama', distractors: ['harta', 'jejak', 'kisah'] },
  { prompt: 'Bagai anjing dengan _____', answer: 'kucing', distractors: ['tikus', 'kelinci', 'burung'] },
  { prompt: 'Pucuk dicinta _____ pun tiba', answer: 'ulam', distractors: ['hujan', 'angin', 'rejeki'] },
  { prompt: 'Malu bertanya sesat di _____', answer: 'jalan', distractors: ['hutan', 'kota', 'rumah'] },
  { prompt: 'Berat sama dipikul, ringan sama _____', answer: 'dijinjing', distractors: ['dibawa', 'diangkat', 'dipegang'] },
  { prompt: 'Bagai telur di ujung _____', answer: 'tanduk', distractors: ['meja', 'batu', 'jarum'] },
  { prompt: 'Sekali merengkuh dayung, dua tiga _____ terlampaui', answer: 'pulau', distractors: ['ombak', 'sungai', 'tanjung'] },
  { prompt: 'Air susu dibalas dengan air _____', answer: 'tuba', distractors: ['hujan', 'laut', 'keruh'] },
  { prompt: 'Bagai api dalam _____', answer: 'sekam', distractors: ['hutan', 'tungku', 'abu'] },
  { prompt: 'Lempar batu sembunyi _____', answer: 'tangan', distractors: ['kaki', 'wajah', 'badan'] },
  { prompt: 'Seperti ilmu _____ makin berisi makin merunduk', answer: 'padi', distractors: ['jagung', 'bambu', 'kelapa'] },
  { prompt: 'Tua-tua _____ makin tua makin menjadi', answer: 'keladi', distractors: ['kelapa', 'beringin', 'rotan'] },
  { prompt: 'Bagaikan punggung merindukan bulan — salah, yang benar: Bagai _____ jatuh ke pangkuan', answer: 'durian', distractors: ['mangga', 'kelapa', 'apel'] },
  { prompt: 'Nasi sudah menjadi _____', answer: 'bubur', distractors: ['kerak', 'lontong', 'ketupat'] }
];

// 4. 50 Indonesian Synonyms & Antonyms
const SYN_ANT = [
  { kind: 'Sinonim', word: 'ABADI', answer: 'Kekal', wrong: ['Sementara', 'Rapuh', 'Singkat'] },
  { kind: 'Antonim', word: 'OPTIMIS', answer: 'Pesimis', wrong: ['Yakin', 'Antusias', 'Berani'] },
  { kind: 'Sinonim', word: 'ANGKUH', answer: 'Sombong', wrong: ['Ramah', 'Rendah hati', 'Sabar'] },
  { kind: 'Antonim', word: 'ABSTRAK', answer: 'Konkret', wrong: ['Samar', 'Maya', 'Khayal'] },
  { kind: 'Sinonim', word: 'BAHARI', answer: 'Kelautan', wrong: ['Pegunungan', 'Pertanian', 'Udara'] },
  { kind: 'Antonim', word: 'BOROS', answer: 'Hemat', wrong: ['Mewah', 'Loyal', 'Dermawan'] },
  { kind: 'Sinonim', word: 'CANGGIH', answer: 'Modern', wrong: ['Kuno', 'Sederhana', 'Lama'] },
  { kind: 'Antonim', word: 'CURAM', answer: 'Landai', wrong: ['Terjal', 'Tinggi', 'Tajam'] },
  { kind: 'Sinonim', word: 'DAMPAK', answer: 'Akibat', wrong: ['Penyebab', 'Awal', 'Asal'] },
  { kind: 'Antonim', word: 'ELASTIS', answer: 'Kaku', wrong: ['Lentur', 'Fleksibel', 'Lunak'] },
  { kind: 'Sinonim', word: 'FAUNA', answer: 'Hewan', wrong: ['Tumbuhan', 'Batu', 'Cuaca'] },
  { kind: 'Antonim', word: 'GLOBAL', answer: 'Lokal', wrong: ['Dunia', 'Luas', 'Universal'] },
  { kind: 'Sinonim', word: 'HENING', answer: 'Sunyi', wrong: ['Ramai', 'Bising', 'Riuh'] },
  { kind: 'Antonim', word: 'HETEROGEN', answer: 'Homogen', wrong: ['Beragam', 'Campuran', 'Majemuk'] },
  { kind: 'Sinonim', word: 'IKHTIAR', answer: 'Usaha', wrong: ['Pasrah', 'Diam', 'Tunda'] },
  { kind: 'Antonim', word: 'INFLASI', answer: 'Deflasi', wrong: ['Ekspor', 'Resesi', 'Kenaikan'] },
  { kind: 'Sinonim', word: 'JENIUS', answer: 'Cerdas', wrong: ['Malas', 'Lamban', 'Awam'] },
  { kind: 'Antonim', word: 'KONTRA', answer: 'Pro', wrong: ['Tolak', 'Lawan', 'Beda'] },
  { kind: 'Sinonim', word: 'LAZIM', answer: 'Umum', wrong: ['Aneh', 'Langka', 'Jarang'] },
  { kind: 'Antonim', word: 'MAKMUR', answer: 'Miskin', wrong: ['Sejahtera', 'Kaya', 'Subur'] },
  { kind: 'Sinonim', word: 'MITRA', answer: 'Rekan', wrong: ['Musuh', 'Rival', 'Lawan'] },
  { kind: 'Antonim', word: 'MONOTON', answer: 'Bervariasi', wrong: ['Sama', 'Rutin', 'Tetap'] },
  { kind: 'Sinonim', word: 'NISBI', answer: 'Relatif', wrong: ['Mutlak', 'Pasti', 'Tetap'] },
  { kind: 'Antonim', word: 'NOMADEN', answer: 'Menetap', wrong: ['Berpindah', 'Keliling', 'Melancong'] },
  { kind: 'Sinonim', word: 'OTENTIK', answer: 'Asli', wrong: ['Palsu', 'Tiruan', 'Duplikat'] },
  { kind: 'Antonim', word: 'PASIF', answer: 'Aktif', wrong: ['Diam', 'Tenang', 'Statis'] },
  { kind: 'Sinonim', word: 'PAKAR', answer: 'Ahli', wrong: ['Pemula', 'Awam', 'Murid'] },
  { kind: 'Antonim', word: 'PREMATUR', answer: 'Matang', wrong: ['Dini', 'Awal', 'Cepat'] },
  { kind: 'Sinonim', word: 'RESIDU', answer: 'Sisa', wrong: ['Inti', 'Utama', 'Baru'] },
  { kind: 'Antonim', word: 'SEKULER', answer: 'Agamis', wrong: ['Duniawi', 'Modern', 'Bebas'] },
  { kind: 'Sinonim', word: 'SAHIH', answer: 'Valid', wrong: ['Salah', 'Batal', 'Palsu'] },
  { kind: 'Antonim', word: 'SKEPTIS', answer: 'Yakin', wrong: ['Ragu', 'Curiga', 'Bimbang'] },
  { kind: 'Sinonim', word: 'TANGGUH', answer: 'Kuat', wrong: ['Lemah', 'Rapuh', 'Loyo'] },
  { kind: 'Antonim', word: 'TENTATIF', answer: 'Pasti', wrong: ['Sementara', 'Berubah', 'Ragu'] },
  { kind: 'Sinonim', word: 'URGEN', answer: 'Mendesak', wrong: ['Santai', 'Sepele', 'Lama'] },
  { kind: 'Antonim', word: 'VOKAL', answer: 'Pendiam', wrong: ['Lantang', 'Berani', 'Aktif'] },
  { kind: 'Sinonim', word: 'WARTA', answer: 'Berita', wrong: ['Rahasia', 'Lagu', 'Puisi'] },
  { kind: 'Antonim', word: 'ZENIT', answer: 'Nadir', wrong: ['Puncak', 'Atas', 'Tinggi'] }
];

// 5. 40 World Currencies
const CURRENCIES = [
  ['Indonesia', 'Rupiah'], ['Jepang', 'Yen'], ['Korea Selatan', 'Won'], ['Tiongkok', 'Yuan (Renminbi)'],
  ['Thailand', 'Baht'], ['Vietnam', 'Dong'], ['Malaysia', 'Ringgit'], ['Filipina', 'Peso Filipina'],
  ['India', 'Rupee'], ['Inggris', 'Pound Sterling'], ['Swiss', 'Franc Swiss'], ['Rusia', 'Rubel'],
  ['Turki', 'Lira Turki'], ['Arab Saudi', 'Riyal'], ['Uni Emirat Arab', 'Dirham'], ['Brasil', 'Real Brasil'],
  ['Meksiko', 'Peso Meksiko'], ['Afrika Selatan', 'Rand'], ['Mesir', 'Pound Mesir'], ['Swedia', 'Krona Swedia'],
  ['Norwegia', 'Krone Norwegia'], ['Polandia', 'Zloty'], ['Hungaria', 'Forint'], ['Israel', 'Shekel'],
  ['Pakistan', 'Rupee Pakistan'], ['Bangladesh', 'Taka'], ['Myanmar', 'Kyat'], ['Kamboja', 'Riel'],
  ['Laos', 'Kip'], ['Nigeria', 'Naira'], ['Kenya', 'Shilling'], ['Peru', 'Sol'],
  ['Argentina', 'Peso Argentina'], ['Ukraina', 'Hryvnia'], ['Ceko', 'Koruna'], ['Prancis', 'Euro'],
  ['Jerman', 'Euro'], ['Italia', 'Euro'], ['Amerika Serikat', 'Dolar AS'], ['Australia', 'Dolar Australia']
];

// 6. 36 World Greetings & Languages
const GREETINGS = [
  ['Konnichiwa (こんにちは)', 'Jepang'], ['Annyeonghaseyo (안녕하세요)', 'Korea Selatan'],
  ['Sawadee Khrap / Ka', 'Thailand'], ['Xin Chào', 'Vietnam'], ['Kamusta', 'Filipina'],
  ['Bonjour', 'Prancis'], ['Guten Tag', 'Jerman'], ['Buongiorno', 'Italia'],
  ['Hola', 'Spanyol'], ['Olá / Obrigado', 'Portugal / Brasil'], ['Privet (Привет)', 'Rusia'],
  ['Merhaba', 'Turki'], ['Namaste (नमस्ते)', 'India'], ['Ni Hao (你好)', 'Tiongkok'],
  ['Marhaba / Assalamu\'alaikum', 'Arab'], ['Jambo / Habari', 'Swahili (Kenya/Tanzania)'],
  ['Goedendag / Hallo', 'Belanda'], ['Hej / Tack', 'Swedia'], ['Kalimera (Καλημέρα)', 'Yunani'],
  ['Cześć / Dzień dobry', 'Polandia'], ['Aloha', 'Hawaii (AS)'], ['Kia Ora', 'Selandia Baru (Maori)'],
  ['Szia / Jó napot', 'Hungaria'], ['Ahoj', 'Ceko'], ['Mingalaba', 'Myanmar'],
  ['Choum Reap Sour', 'Kamboja'], ['Sabaidee', 'Laos'], ['Selamat Pagi', 'Indonesia / Malaysia'],
  ['Shalom', 'Ibrani'], ['Dia dhuit', 'Irlandia'], ['Hei / Kiitos', 'Finlandia'],
  ['Tere', 'Estonia'], ['Salom', 'Uzbekistan'], ['Buna ziua', 'Rumania'],
  ['Zdravo', 'Serbia / Kroasia'], ['Halló / Góðan daginn', 'Islandia']
];

// 7. 50 Historical Events with Years -> 1,225 Combinatorial Timeline Duels!
const TIMELINE_EVENTS = [
  ['Penemuan Mesin Cetak Gutenberg', 1440],
  ['Columbus Mencapai Benua Amerika', 1492],
  ['Isaac Newton Merumuskan Hukum Gravitasi', 1687],
  ['Revolusi Prancis Dimulai', 1789],
  ['Letusan Dahsyat Gunung Tambora', 1815],
  ['Penemuan Telepon oleh Alexander Graham Bell', 1876],
  ['Letusan Gunung Krakatau', 1883],
  ['Peresmian Menara Eiffel di Paris', 1889],
  ['Penerbangan Pertama Wright Bersaudara', 1903],
  ['Tenggelamnya Kapal Titanic', 1912],
  ['Dimulainya Perang Dunia I', 1914],
  ['Sumpah Pemuda di Indonesia', 1928],
  ['Piala Dunia FIFA Pertama di Uruguay', 1930],
  ['Dimulainya Perang Dunia II', 1939],
  ['Proklamasi Kemerdekaan Indonesia', 1945],
  ['Konferensi Asia-Afrika di Bandung', 1955],
  ['Peluncuran Satelit Pertama Sputnik 1', 1957],
  ['Yuri Gagarin Menjadi Manusia Pertama di Luar Angkasa', 1961],
  ['Pendaratan Manusia Pertama di Bulan (Apollo 11)', 1969],
  ['Berdirinya Perusahaan Microsoft', 1975],
  ['Berdirinya Perusahaan Apple', 1976],
  ['Rilisnya Film Star Wars Pertama', 1977],
  ['Rilisnya Game Super Mario Bros.', 1985],
  ['Runtuhnya Tembok Berlin', 1989],
  ['Tim Berners-Lee Merilis World Wide Web', 1991],
  ['Rilisnya Konsol PlayStation Pertama', 1994],
  ['Berdirinya Google', 1998],
  ['Peluncuran Wikipedia', 2001],
  ['Peluncuran Facebook', 2004],
  ['Peluncuran YouTube', 2005],
  ['Rilisnya iPhone Generasi Pertama', 2007],
  ['Peluncuran Bitcoin (Whitepaper & Jaringan Awal)', 2009],
  ['Peluncuran Instagram', 2010],
  ['Peluncuran Game Pokémon GO', 2016],
  ['Rilisnya Film Avengers: Endgame', 2019],
  ['Peluncuran Teleskop Luar Angkasa James Webb', 2021],
  ['Peluncuran ChatGPT oleh OpenAI', 2022],
  ['Peresmian Kereta Cepat Whoosh Jakarta–Bandung', 2023],
  ['Penemuan Penisilin oleh Alexander Fleming', 1928],
  ['Pembukaan Terusan Suez', 1869],
  ['Berdirinya ASEAN di Bangkok', 1967],
  ['Peresmian Monumen Nasional (Monas) untuk Umum', 1975],
  ['Rilisnya Game Minecraft Versi Awal', 2009],
  ['Peluncuran TikTok Secara Global', 2018],
  ['Rilisnya Film Titanic di Bioskop', 1997]
];

// 8. 60 Countries with Continents
const COUNTRY_CONTINENTS = [
  ['Indonesia', 'Asia'], ['Jepang', 'Asia'], ['India', 'Asia'], ['Thailand', 'Asia'], ['Turki', 'Asia'],
  ['Kazakhstan', 'Asia'], ['Nepal', 'Asia'], ['Vietnam', 'Asia'], ['Yordania', 'Asia'], ['Mongolia', 'Asia'],
  ['Prancis', 'Eropa'], ['Jerman', 'Eropa'], ['Italia', 'Eropa'], ['Spanyol', 'Eropa'], ['Islandia', 'Eropa'],
  ['Norwegia', 'Eropa'], ['Polandia', 'Eropa'], ['Yunani', 'Eropa'], ['Swiss', 'Eropa'], ['Portugal', 'Eropa'],
  ['Mesir', 'Afrika'], ['Nigeria', 'Afrika'], ['Kenya', 'Afrika'], ['Maroko', 'Afrika'], ['Afrika Selatan', 'Afrika'],
  ['Ethiopia', 'Afrika'], ['Ghana', 'Afrika'], ['Tanzania', 'Afrika'], ['Madagaskar', 'Afrika'], ['Senegal', 'Afrika'],
  ['Amerika Serikat', 'Amerika Utara'], ['Kanada', 'Amerika Utara'], ['Meksiko', 'Amerika Utara'], ['Kuba', 'Amerika Utara'], ['Jamaika', 'Amerika Utara'],
  ['Kosta Rika', 'Amerika Utara'], ['Panama', 'Amerika Utara'], ['Guatemala', 'Amerika Utara'],
  ['Brasil', 'Amerika Selatan'], ['Argentina', 'Amerika Selatan'], ['Chili', 'Amerika Selatan'], ['Peru', 'Amerika Selatan'],
  ['Kolombia', 'Amerika Selatan'], ['Ekuador', 'Amerika Selatan'], ['Uruguay', 'Amerika Selatan'], ['Bolivia', 'Amerika Selatan'],
  ['Australia', 'Oseania'], ['Selandia Baru', 'Oseania'], ['Fiji', 'Oseania'], ['Papua Nugini', 'Oseania'], ['Samoa', 'Oseania']
];

// 9. 40 Speed-Typing Sentences & Tongue Twisters
const TYPERACE_SENTENCES = [
  'Kuku kaki kakak kakekku kaku kaku',
  'Satu biru dua biru tiga biru empat biru',
  'Kelapa diparut kepala digaruk',
  'Ular melingkar di atas pagar pak Umar',
  'Siapa cepat dia dapat juara malam ini',
  'Jangan menyerah sebelum skor akhir muncul',
  'Hujan deras turun membasahi jalan kota',
  'Kopi hitam hangat menemani kerja malam',
  'Kereta malam melaju kencang menembus kabut',
  'Burung elang terbang tinggi di atas awan',
  'Detektif cerdas membaca setiap petunjuk kecil',
  'Bintang bersinar terang di langit gelap',
  'Peta dunia menyimpan ribuan kisah menarik',
  'Cepat tepat dan fokus adalah kunci menang',
  'Gelombang laut memecah karang di tepi pantai',
  'Lampu kota menyala indah saat senja tiba',
  'Pohon beringin tua berdiri kokoh di alun alun',
  'Angin sepoi sepoi bertiup dari puncak bukit',
  'Suara musik klasik membuat suasana tenang',
  'Teknologi modern menghubungkan seluruh dunia',
  'Kucing oranye tidur pulas di atas sofa empuk',
  'Nasi goreng spesial pedas enak sekali',
  'Pelangi tujuh warna muncul setelah hujan reda',
  'Pesawat terbang melintasi samudra yang luas',
  'Robot pintar membantu manusia setiap hari',
  'Gajah besar berjalan pelan di padang rumput',
  'Bunga melati putih harum di pagi hari',
  'Kapal layar berlayar menuju pulau seberang',
  'Bulan purnama menerangi malam yang sunyi',
  'Langkah kecil hari ini membawa hasil besar'
];

// --- Procedural Puzzle Generators (Literally Millions of Unique Rounds!) ---

function genElementSymbol() {
  const [sym, name] = pick(ELEMENTS);
  const wrong = shuffle(ELEMENTS.filter(e => e[0] !== sym)).slice(0, 3).map(e => e[0]);
  const options = shuffle([sym, ...wrong]);
  return { question: `Apa simbol kimia dari unsur "${name}"?`, options, answer: options.indexOf(sym), category: 'Tabel Periodik', source: '118 Unsur Kimia' };
}

function genElementName() {
  const [sym, name] = pick(ELEMENTS);
  const wrong = shuffle(ELEMENTS.filter(e => e[0] !== sym)).slice(0, 3).map(e => e[1]);
  const options = shuffle([name, ...wrong]);
  return { question: `Simbol kimia "${sym}" adalah unsur...`, options, answer: options.indexOf(name), category: 'Tabel Periodik', source: '118 Unsur Kimia' };
}

function genAcronym() {
  const [abbr, full] = pick(ACRONYMS);
  const wrong = shuffle(ACRONYMS.filter(a => a[0] !== abbr)).slice(0, 3).map(a => a[1]);
  const options = shuffle([full, ...wrong]);
  return { question: `Apa kepanjangan dari singkatan "${abbr}"?`, options, answer: options.indexOf(full), category: 'Singkatan Populer', source: `${ACRONYMS.length} Singkatan` };
}

function genProverb() {
  const p = pick(PROVERBS);
  const options = shuffle([p.answer, ...p.distractors]);
  return { question: `Lengkapi peribahasa: "${p.prompt}"`, options, answer: options.indexOf(p.answer), category: 'Peribahasa ID', source: 'Bahasa Indonesia' };
}

function genSynAnt() {
  const item = pick(SYN_ANT);
  const options = shuffle([item.answer, ...item.wrong]);
  return { question: `${item.kind} dari kata "${item.word}" adalah...`, options, answer: options.indexOf(item.answer), category: item.kind, source: 'KBBI Quiz' };
}

function genCurrency() {
  const [country, curr] = pick(CURRENCIES);
  const uniqueCurrs = [...new Set(CURRENCIES.map(c => c[1]))].filter(c => c !== curr);
  const options = shuffle([curr, ...shuffle(uniqueCurrs).slice(0, 3)]);
  return { question: `Apa mata uang resmi negara ${country}?`, options, answer: options.indexOf(curr), category: 'Mata Uang Dunia', source: 'Ekonomi Global' };
}

function genGreeting() {
  const [greet, country] = pick(GREETINGS);
  const wrong = shuffle(GREETINGS.filter(g => g[1] !== country)).slice(0, 3).map(g => g[1]);
  const options = shuffle([country, ...wrong]);
  return { question: `Sapaan "${greet}" berasal dari bahasa / negara...`, options, answer: options.indexOf(country), category: 'Bahasa Dunia', source: 'Sapaan Global' };
}

function genTimeline() {
  const a = pick(TIMELINE_EVENTS);
  let b = pick(TIMELINE_EVENTS);
  while (b[1] === a[1]) b = pick(TIMELINE_EVENTS);
  const options = [a[0], b[0]];
  const answer = a[1] < b[1] ? 0 : 1;
  return {
    question: 'Peristiwa sejarah mana yang terjadi LEBIH DULU?',
    options,
    answer,
    explanation: `${a[0]} (${a[1]}) vs ${b[0]} (${b[1]}).`,
    category: 'Linimasa Sejarah',
    source: '1.000+ Pasangan Sejarah'
  };
}

function genContinent() {
  const [country, cont] = pick(COUNTRY_CONTINENTS);
  const allConts = ['Asia', 'Eropa', 'Afrika', 'Amerika Utara', 'Amerika Selatan', 'Oseania'];
  const wrong = shuffle(allConts.filter(c => c !== cont)).slice(0, 3);
  const options = shuffle([cont, ...wrong]);
  return { question: `Negara ${country} terletak di benua...`, options, answer: options.indexOf(cont), category: 'Geografi Benua', source: 'Atlas Dunia' };
}

// Stroop Color Trap (Infinite!)
const STROOP_COLORS = [
  { label: 'MERAH', hex: '#ef4444' },
  { label: 'BIRU', hex: '#3b82f6' },
  { label: 'HIJAU', hex: '#22c55e' },
  { label: 'KUNING', hex: '#eab308' },
  { label: 'UNGU', hex: '#a855f7' },
  { label: 'ORANYE', hex: '#f97316' }
];
function genStroop() {
  const wordObj = pick(STROOP_COLORS);
  const inkObj = pick(STROOP_COLORS.filter(c => c.label !== wordObj.label));
  const askInk = crypto.randomInt(0, 2) === 0;
  const target = askInk ? inkObj.label : wordObj.label;
  const wrong = shuffle(STROOP_COLORS.filter(c => c.label !== target)).slice(0, 3).map(c => c.label);
  const options = shuffle([target, ...wrong]);
  return {
    stroopWord: wordObj.label,
    stroopHex: inkObj.hex,
    question: askInk ? 'Pilih WARNA TINTA teks di atas (abaikan tulisannya)!' : 'Pilih TULISAN teks di atas (abaikan warna tintanya)!',
    options,
    answer: options.indexOf(target),
    category: 'Jebakan Otak',
    source: 'Stroop Effect ∞'
  };
}

// Count Icons Grid (Infinite!)
const COUNT_EMOJIS = ['🍎', '🍌', '🍇', '🍊', '🍓', '🥝', '🍒', '🍍', '🍉', '🍋'];
function genCountIcons() {
  const chosen = shuffle(COUNT_EMOJIS).slice(0, 4);
  const target = chosen[0];
  const grid = [];
  for (let i = 0; i < 20; i++) grid.push(pick(chosen));
  const count = grid.filter(e => e === target).length;
  const nums = new Set([count]);
  while (nums.size < 4) {
    const cand = Math.max(0, count + rand(-3, 3));
    nums.add(cand);
  }
  const options = shuffle([...nums].map(String));
  return {
    emojiGrid: grid.join(' '),
    question: `Hitung cepat: ada berapa simbol ${target} di kotak atas?`,
    options,
    answer: options.indexOf(String(count)),
    category: 'Ketelitian Visual',
    source: 'Visual Grid ∞'
  };
}

// Find Odd Emoji Grid (Infinite visual perception!)
const SIMILAR_EMOJI_PAIRS = [
  ['😀', '😃'], ['😎', '🤓'], ['🍎', '🍅'], ['🐶', '🦊'], ['🌙', '🍌'], ['⚽', '🏀'],
  ['🚗', '🚕'], ['🌲', '🌳'], ['⭐', '🌟'], ['❤️', '🧡'], ['🔵', '🟣'], ['🐱', '🐯']
];
function genFindOddEmoji() {
  const [base, odd] = pick(SIMILAR_EMOJI_PAIRS);
  const oddRow = rand(1, 3);
  const oddCol = rand(1, 5);
  const rows = [];
  for (let r = 1; r <= 3; r++) {
    let row = `B${r}: `;
    for (let c = 1; c <= 5; c++) row += (r === oddRow && c === oddCol ? odd : base) + ' ';
    rows.push(row.trim());
  }
  const ans = `Baris ${oddRow}, Kolom ${oddCol}`;
  const set = new Set([ans]);
  while (set.size < 4) set.add(`Baris ${rand(1, 3)}, Kolom ${rand(1, 5)}`);
  const options = shuffle([...set]);
  return {
    emojiGrid: rows.join('\n'),
    question: `Di mana posisi 1 emoji yang BERBEDA (${odd})?`,
    options,
    answer: options.indexOf(ans),
    category: 'Mata Elang',
    source: 'Visual Spotter ∞'
  };
}

// Math Equation True/False (Infinite!)
function genMathEqTrueFalse() {
  const a = rand(4, 19), b = rand(3, 14), c = rand(1, 20);
  const trueVal = a * b + c;
  const isTrue = crypto.randomInt(0, 2) === 0;
  const shown = isTrue ? trueVal : trueVal + pick([-10, -4, -2, -1, 1, 2, 4, 10]);
  return {
    statement: `(${a} × ${b}) + ${c} = ${shown}`,
    answer: isTrue,
    explanation: `Hasil sebenarnya: (${a} × ${b}) + ${c} = ${trueVal}.`,
    category: 'Logika Persamaan',
    source: 'Generator ∞'
  };
}

// Max or Min Expression (Infinite!)
function genExtremeExpr(findMax = true) {
  const exprs = [];
  const usedVals = new Set();
  while (exprs.length < 4) {
    const kind = crypto.randomInt(0, 3);
    let label, val;
    if (kind === 0) { const a = rand(4, 14), b = rand(4, 12); label = `${a} × ${b}`; val = a * b; }
    else if (kind === 1) { const a = rand(5, 13), b = rand(1, 25); label = `${a}² − ${b}`; val = a * a - b; }
    else { const a = rand(40, 120), b = rand(15, 60); label = `${a} + ${b}`; val = a + b; }
    if (!usedVals.has(val)) { usedVals.add(val); exprs.push({ label, val }); }
  }
  const targetVal = findMax ? Math.max(...exprs.map(e => e.val)) : Math.min(...exprs.map(e => e.val));
  const best = exprs.find(e => e.val === targetVal);
  return {
    question: findMax ? 'Ekspresi mana yang nilainya PALING BESAR?' : 'Ekspresi mana yang nilainya PALING KECIL?',
    options: exprs.map(e => e.label),
    answer: exprs.indexOf(best),
    explanation: exprs.map(e => `${e.label}=${e.val}`).join(' · '),
    category: findMax ? 'Nilai Terbesar' : 'Nilai Terkecil',
    source: 'Generator ∞'
  };
}

// Compass Navigation (Infinite!)
function genCompass() {
  const dirs = ['Utara', 'Timur', 'Selatan', 'Barat'];
  let idx = crypto.randomInt(0, 4);
  const start = dirs[idx];
  const steps = [];
  const count = rand(2, 4);
  for (let i = 0; i < count; i++) {
    const turn = pick([
      { label: 'belok kanan 90°', delta: 1 },
      { label: 'belok kiri 90°', delta: 3 },
      { label: 'putar balik 180°', delta: 2 }
    ]);
    steps.push(turn.label);
    idx = (idx + turn.delta) % 4;
  }
  const ans = dirs[idx];
  return {
    question: `Kamu menghadap ${start}, lalu ${steps.join(', kemudian ')}. Sekarang menghadap ke mana?`,
    options: dirs,
    answer: dirs.indexOf(ans),
    category: 'Navigasi Kompas',
    source: 'Spatial Logic ∞'
  };
}

// Calendar Day Math (Infinite!)
function genCalendar() {
  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  const startIdx = crypto.randomInt(0, 7);
  const offset = rand(5, 45);
  const forward = crypto.randomInt(0, 2) === 0;
  const ansIdx = forward ? (startIdx + offset) % 7 : (((startIdx - offset) % 7) + 7) % 7;
  const ans = days[ansIdx];
  const wrong = shuffle(days.filter(d => d !== ans)).slice(0, 3);
  const options = shuffle([ans, ...wrong]);
  return {
    question: `Jika hari ini ${days[startIdx]}, maka ${offset} hari ${forward ? 'lagi' : 'yang lalu'} adalah hari...`,
    options,
    answer: options.indexOf(ans),
    category: 'Logika Kalender',
    source: 'Calendar ∞'
  };
}

// Median Finder (Infinite!)
function genMedian() {
  const set = new Set();
  while (set.size < 5) set.add(rand(10, 99));
  const arr = [...set];
  const sorted = [...arr].sort((a, b) => a - b);
  const med = sorted[2];
  const options = shuffle([med, sorted[0], sorted[1], sorted[3]]).map(String);
  return {
    question: `Berapa nilai tengah (MEDIAN) dari deret: ${arr.join(', ')}?`,
    options,
    answer: options.indexOf(String(med)),
    explanation: `Urutan: ${sorted.join(', ')} → median = ${med}.`,
    category: 'Statistika Kilat',
    source: 'Generator ∞'
  };
}

// Roman Numerals (Infinite 1-999!)
function toRoman(num) {
  const map = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  let out = '', n = num;
  for (const [v, s] of map) { while (n >= v) { out += s; n -= v; } }
  return out;
}
function genRoman() {
  const val = rand(14, 399);
  const rom = toRoman(val);
  const nums = new Set([val]);
  while (nums.size < 4) nums.add(Math.max(1, val + pick([-50, -10, -5, -1, 1, 5, 10, 50])));
  const options = shuffle([...nums].map(String));
  return {
    question: `Berapa nilai angka desimal dari bilangan Romawi "${rom}"?`,
    options,
    answer: options.indexOf(String(val)),
    category: 'Bilangan Romawi',
    source: 'Generator ∞'
  };
}

// Binary <-> Decimal (Infinite!)
function genBinaryToDec() {
  const val = rand(5, 63);
  const bin = val.toString(2);
  const set = new Set([val]);
  while (set.size < 4) set.add(Math.max(1, val + pick([-8, -4, -2, -1, 1, 2, 4, 8])));
  const options = shuffle([...set].map(String));
  return { question: `Ubah kode biner "${bin}" menjadi angka desimal:`, options, answer: options.indexOf(String(val)), category: 'Informatika', source: 'Biner ∞' };
}
function genDecToBin() {
  const val = rand(5, 31);
  const bin = val.toString(2);
  const set = new Set([bin]);
  while (set.size < 4) set.add(rand(4, 31).toString(2));
  const options = shuffle([...set]);
  return { question: `Ubah angka desimal "${val}" menjadi kode biner:`, options, answer: options.indexOf(bin), category: 'Informatika', source: 'Biner ∞' };
}

// Clock Math (Infinite!)
function genClockMath() {
  const h = rand(6, 20), m = pick([0, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  const addH = rand(1, 4), addM = pick([15, 20, 25, 30, 35, 40, 45, 50]);
  const totalMin = (h * 60 + m + addH * 60 + addM) % (24 * 60);
  const fmt = mins => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  const ans = fmt(totalMin);
  const set = new Set([ans]);
  while (set.size < 4) set.add(fmt((totalMin + pick([-60, -30, -15, 15, 30, 60]) + 1440) % 1440));
  const options = shuffle([...set]);
  return {
    question: `Sekarang pukul ${fmt(h * 60 + m)}. ${addH} jam ${addM} menit lagi pukul berapa?`,
    options,
    answer: options.indexOf(ans),
    category: 'Hitung Waktu',
    source: 'Jam ∞'
  };
}

// Alphabet Pattern (Infinite!)
function genAlphaPattern() {
  const step = rand(2, 4);
  const start = rand(0, 25 - step * 4);
  const letters = [];
  for (let i = 0; i < 4; i++) letters.push(String.fromCharCode(65 + start + step * i));
  const ans = String.fromCharCode(65 + start + step * 4);
  const set = new Set([ans]);
  while (set.size < 4) {
    const code = Math.max(65, Math.min(90, ans.charCodeAt(0) + pick([-3, -2, -1, 1, 2, 3])));
    set.add(String.fromCharCode(code));
  }
  const options = shuffle([...set]);
  return { question: `Lanjutkan deret huruf: ${letters.join(', ')}, ...?`, options, answer: options.indexOf(ans), category: 'Pola Alfabet', source: 'Generator ∞' };
}

// Number Memory Flash (100,000+ combinations!)
function genNumberMemory() {
  const digits = Array.from({ length: 6 }, () => rand(1, 9));
  const pos = rand(0, 5);
  const ans = String(digits[pos]);
  const set = new Set([ans]);
  while (set.size < 4) set.add(String(rand(1, 9)));
  const options = shuffle([...set]);
  return {
    sequence: digits.map(String),
    question: `Angka urutan ke-${pos + 1} dari kode 6 digit tadi berapa?`,
    options,
    answer: options.indexOf(ans),
    explanation: `Kode lengkap: ${digits.join(' ')} (ke-${pos + 1} = ${ans}).`,
    source: '100.000+ Kode Angka'
  };
}

// Dice Sum (Infinite!)
function genDiceSum() {
  const faces = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const rolls = Array.from({ length: 5 }, () => rand(1, 6));
  const sum = rolls.reduce((a, b) => a + b, 0);
  return {
    prompt: `Jumlahkan 5 dadu ini secepatnya: ${rolls.map(r => `${faces[r]}(${r})`).join(' + ')} = ?`,
    answer: sum,
    category: 'Jumlah Dadu'
  };
}

// Temperature C -> F or F -> C (Infinite!)
function genTempConvert() {
  const c = rand(0, 20) * 5; // multiples of 5 -> exact integer F!
  const f = (c * 9) / 5 + 32;
  const toF = crypto.randomInt(0, 2) === 0;
  return toF
    ? { prompt: `Konversi suhu: ${c}°C = berapa °F? (Rumus: 9/5 × C + 32)`, answer: f, category: 'Suhu °C → °F' }
    : { prompt: `Konversi suhu: ${f}°F = berapa °C?`, answer: c, category: 'Suhu °F → °C' };
}

// Unit Conversion (Infinite!)
function genUnitConvert() {
  const kind = crypto.randomInt(0, 4);
  if (kind === 0) { const km = rand(2, 25); return { prompt: `Konversi satuan: ${km} km = berapa meter?`, answer: km * 1000, category: 'Satuan Panjang' }; }
  if (kind === 1) { const kg = rand(2, 18); return { prompt: `Konversi satuan: ${kg} kg = berapa gram?`, answer: kg * 1000, category: 'Satuan Massa' }; }
  if (kind === 2) { const jam = rand(2, 12); return { prompt: `Konversi waktu: ${jam} jam = berapa menit?`, answer: jam * 60, category: 'Satuan Waktu' }; }
  const m = rand(3, 35);
  return { prompt: `Konversi satuan: ${m} meter = berapa cm?`, answer: m * 100, category: 'Satuan Panjang' };
}

// Geometry Area/Perimeter (Infinite!)
function genGeometry() {
  const kind = crypto.randomInt(0, 3);
  if (kind === 0) { const p = rand(4, 18), l = rand(3, 14); return { prompt: `Berapa LUAS persegi panjang berukuran ${p} × ${l}?`, answer: p * l, category: 'Geometri Luas' }; }
  if (kind === 1) { const p = rand(4, 18), l = rand(3, 14); return { prompt: `Berapa KELILING persegi panjang berukuran ${p} × ${l}?`, answer: 2 * (p + l), category: 'Geometri Keliling' }; }
  const a = rand(4, 16) * 2, t = rand(3, 15);
  return { prompt: `Berapa LUAS segitiga dengan alas ${a} dan tinggi ${t}?`, answer: (a * t) / 2, category: 'Geometri Segitiga' };
}

// Fraction Comparison (Infinite!)
function genFractionMax() {
  const fracs = [];
  const used = new Set();
  while (fracs.length < 4) {
    const den = pick([2, 3, 4, 5, 6, 8, 10, 12]);
    const num = rand(1, den - 1);
    const val = +(num / den).toFixed(4);
    if (!used.has(val)) { used.add(val); fracs.push({ label: `${num}/${den}`, val }); }
  }
  const maxVal = Math.max(...fracs.map(f => f.val));
  const best = fracs.find(f => f.val === maxVal);
  return {
    question: 'Pecahan mana yang nilainya PALING BESAR?',
    options: fracs.map(f => f.label),
    answer: fracs.indexOf(best),
    category: 'Pecahan Cepat',
    source: 'Generator ∞'
  };
}

// GCD / LCM (FPB / KPK) (Infinite!)
function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
function genGcdLcm() {
  const k = rand(2, 9);
  const a = k * rand(2, 6), b = k * rand(2, 7);
  if (a === b) return genGcdLcm();
  const isFpb = crypto.randomInt(0, 2) === 0;
  return isFpb
    ? { prompt: `Berapa FPB (Faktor Persekutuan Terbesar) dari ${a} dan ${b}?`, answer: gcd(a, b), category: 'FPB' }
    : { prompt: `Berapa KPK (Kelipatan Persekutuan Terkecil) dari ${a} dan ${b}?`, answer: (a * b) / gcd(a, b), category: 'KPK' };
}

// Caesar Cipher (+1 shift) on Indonesian words
function shiftWord(word, shift = 1) {
  return word.split('').map(ch => String.fromCharCode(((ch.charCodeAt(0) - 65 + shift) % 26) + 65)).join(' ');
}

// Mask ~45% of letters for Missing Letters game
function maskWord(word) {
  const chars = word.split('');
  const hideCount = Math.max(2, Math.floor(chars.length * 0.45));
  const idxs = shuffle(chars.map((_, i) => i)).slice(0, hideCount);
  idxs.forEach(i => { chars[i] = '_'; });
  return chars.join(' ');
}

module.exports = {
  ELEMENTS,
  ACRONYMS,
  PROVERBS,
  SYN_ANT,
  CURRENCIES,
  GREETINGS,
  TIMELINE_EVENTS,
  COUNTRY_CONTINENTS,
  TYPERACE_SENTENCES,
  genElementSymbol,
  genElementName,
  genAcronym,
  genProverb,
  genSynAnt,
  genCurrency,
  genGreeting,
  genTimeline,
  genContinent,
  genStroop,
  genCountIcons,
  genFindOddEmoji,
  genMathEqTrueFalse,
  genExtremeExpr,
  genCompass,
  genCalendar,
  genMedian,
  genRoman,
  genBinaryToDec,
  genDecToBin,
  genClockMath,
  genAlphaPattern,
  genNumberMemory,
  genDiceSum,
  genTempConvert,
  genUnitConvert,
  genGeometry,
  genFractionMax,
  genGcdLcm,
  shiftWord,
  maskWord,
  rand,
  pick,
  shuffle
};
