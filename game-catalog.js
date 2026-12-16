// 115+ Distinct Playable Multiplayer Game Catalog (2–8 Players!)
// Every game maps to one of 9 clean engine templates:
// 'choice' | 'truefalse' | 'text' | 'math' | 'rps' | 'estimate' | 'wordchain' | 'stopwatch' | 'reaction'

const crypto = require('crypto');
const {
  DUEL_WORD_QUESTIONS,
  DUEL_EMOJI_QUESTIONS,
  DUEL_TRIVIA_QUESTIONS,
  DUEL_TRUEFALSE_QUESTIONS,
  DUEL_ESTIMATION_QUESTIONS,
  DUEL_MINI_MYSTERIES,
  DUEL_WHO_QUESTIONS,
  DUEL_WORDCHAIN_STARTERS,
  generateMathQuestion,
  generateOddOneOutQuestion,
  generateMemoryQuestion,
  generateColorQuestion
} = require('./games-data');
const { SCRAMBLE_CATEGORIES, scrambleWord } = require('./word-bank');
const {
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
} = require('./extra-datasets');
const qp = require('./quiz-provider');

function pickUnused(room, key, list) {
  if (!room.usedBank[key] || room.usedBank[key].length >= list.length) {
    room.usedBank[key] = [];
  }
  const avail = list.map((item, idx) => ({ item, idx })).filter(({ idx }) => !room.usedBank[key].includes(idx));
  const chosen = avail[crypto.randomInt(0, avail.length)];
  room.usedBank[key].push(chosen.idx);
  return chosen.item;
}

function makeCategoryScramble(catName, icon) {
  const words = SCRAMBLE_CATEGORIES[catName];
  return {
    type: `scramble_${catName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    engine: 'text',
    name: `Acak Kata: ${catName}`,
    subtitle: `Susun huruf acak bertema ${catName} secepat mungkin!`,
    icon,
    rounds: 3,
    async generate(room) {
      const w = pickUnused(room, `sc_${catName}`, words);
      return {
        prompt: `Susun huruf acak (${catName}): ${scrambleWord(w)}`,
        answers: [w.toLowerCase()],
        hint: `Diawali huruf "${w[0]}", terdiri dari ${w.length} huruf.`
      };
    }
  };
}

function makeCategoryMissing(catName, icon) {
  const words = SCRAMBLE_CATEGORIES[catName];
  return {
    type: `missing_${catName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    engine: 'text',
    name: `Huruf Hilang: ${catName}`,
    subtitle: `Tebak kata ${catName} dari huruf yang disamarkan!`,
    icon,
    rounds: 3,
    async generate(room) {
      const w = pickUnused(room, `ms_${catName}`, words);
      return {
        prompt: `Lengkapi huruf hilang (${catName}): ${maskWord(w)}`,
        answers: [w.toLowerCase()],
        hint: `Diawali "${w[0]}", diakhiri "${w[w.length - 1]}" (${w.length} huruf).`
      };
    }
  };
}

function makeCategoryReverse(catName, icon) {
  const words = SCRAMBLE_CATEGORIES[catName];
  return {
    type: `reverse_${catName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    engine: 'text',
    name: `Kata Terbalik: ${catName}`,
    subtitle: `Baca mundur kata ${catName} lalu ketik versi normalnya!`,
    icon,
    rounds: 3,
    async generate(room) {
      const w = pickUnused(room, `rv_${catName}`, words);
      const rev = w.split('').reverse().join(' ');
      return {
        prompt: `Baca terbalik (${catName}): ${rev}`,
        answers: [w.toLowerCase()],
        hint: `Kata ini memiliki ${w.length} huruf dan berawalan "${w[0]}".`
      };
    }
  };
}

function makeCategoryCipher(catName, icon) {
  const words = SCRAMBLE_CATEGORIES[catName].filter(w => w.length <= 8);
  return {
    type: `cipher_${catName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    engine: 'text',
    name: `Sandi Caesar: ${catName}`,
    subtitle: `Geser tiap huruf mundur -1 (B→A, C→B) untuk dekode kata ${catName}!`,
    icon,
    rounds: 3,
    async generate(room) {
      const w = pickUnused(room, `cp_${catName}`, words);
      return {
        prompt: `Dekode Sandi Caesar (+1 → geser balik -1, tema ${catName}):\n${shiftWord(w, 1)}`,
        answers: [w.toLowerCase()],
        hint: `Huruf pertama asli adalah "${w[0]}" (${w.length} huruf).`
      };
    }
  };
}

function makeCategoryOddOneOut(catName, icon) {
  const allCats = Object.keys(SCRAMBLE_CATEGORIES);
  return {
    type: `odd_${catName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    engine: 'choice',
    name: `Beda Kelompok: ${catName}`,
    subtitle: `Temukan 1 penyusup yang bukan termasuk kategori ${catName}!`,
    icon,
    rounds: 3,
    async generate() {
      const mainWords = shuffle(SCRAMBLE_CATEGORIES[catName]).slice(0, 3);
      const otherCat = pick(allCats.filter(c => c !== catName));
      const oddWord = pick(SCRAMBLE_CATEGORIES[otherCat]);
      const options = shuffle([...mainWords, oddWord]);
      return {
        question: `Tiga kata di bawah adalah "${catName}". Pilih 1 yang BUKAN!`,
        options,
        answer: options.indexOf(oddWord),
        explanation: `${oddWord} termasuk "${otherCat}", bukan "${catName}".`,
        category: catName,
        source: '500.000+ Kombinasi'
      };
    }
  };
}

function makeLiveTriviaCat(slug, label, icon) {
  return {
    type: `trivia_${slug}`,
    engine: 'choice',
    name: `Kuis ${label}`,
    subtitle: `Ribuan soal live kategori ${label} — benar & tercepat +1 poin!`,
    icon,
    rounds: 3,
    async generate(room) {
      const q = await qp.getLiveTriviaByCategory(slug, label, room.seenQuizIds);
      if (q) return q;
      const local = pickUnused(room, 'trivia', DUEL_TRIVIA_QUESTIONS);
      return { ...local, source: 'Soal Lokal 🇮🇩' };
    }
  };
}

function makeMathVariant(type, name, subtitle, icon, fn) {
  return {
    type,
    engine: 'math',
    name,
    subtitle,
    icon,
    rounds: 3,
    async generate() {
      return fn();
    }
  };
}

function makeChoiceVariant(type, name, subtitle, icon, fn) {
  return {
    type,
    engine: 'choice',
    name,
    subtitle,
    icon,
    rounds: 3,
    async generate(room) {
      return fn(room);
    }
  };
}

// ============================================================================
// BUILD THE 115+ DISTINCT MULTIPLAYER GAME CATALOG!
// ============================================================================
const GAME_CATALOG = [
  // --- A. FLAGSHIP LIVE API GAMES (22 games) ---
  makeChoiceVariant('trivia', 'Duel Kuis Global', '4.000+ soal live lintas kategori — benar & tercepat +1 poin', '🧠', async room => {
    const q = crypto.randomInt(0, 100) < 95 ? await qp.getLiveTriviaQuestion(room.seenQuizIds) : null;
    if (q) return q;
    return { ...pickUnused(room, 'trivia', DUEL_TRIVIA_QUESTIONS), source: 'Soal Lokal 🇮🇩' };
  }),
  makeLiveTriviaCat('science', 'Sains & Fisika', '🔬'),
  makeLiveTriviaCat('geography', 'Geografi Dunia', '🗺️'),
  makeLiveTriviaCat('history', 'Sejarah Dunia', '🏛️'),
  makeLiveTriviaCat('film_and_tv', 'Film & Serial TV', '🎬'),
  makeLiveTriviaCat('music', 'Musik Global', '🎵'),
  makeLiveTriviaCat('sport_and_leisure', 'Olahraga Dunia', '⚽'),
  makeLiveTriviaCat('food_and_drink', 'Makanan & Minuman', '🍔'),
  makeLiveTriviaCat('arts_and_literature', 'Seni & Sastra', '🎨'),
  makeLiveTriviaCat('society_and_culture', 'Budaya & Masyarakat', '🌍'),
  makeLiveTriviaCat('general_knowledge', 'Pengetahuan Umum', '💡'),

  makeChoiceVariant('flag', 'Tebak Bendera Dunia', '248 bendera negara live — tebak benar & tercepat!', '🏳️', async room => {
    const f = await qp.getLiveFlagQuestion(room.seenQuizIds);
    return { ...f, visualType: 'image', imageUrl: f.flagUrl, question: 'Bendera negara manakah ini?', category: 'Bendera Dunia' };
  }),
  makeChoiceVariant('capital', 'Tebak Ibu Kota Dunia', '243 negara & ibu kota live — uji wawasan geografimu!', '🏛️', room => qp.getLiveCapitalQuestion(room.seenQuizIds)),
  makeChoiceVariant('revcapital', 'Negara dari Ibu Kota', 'Diberi nama ibu kota, tebak negaranya dari 243 negara!', '🧭', room => qp.getLiveReverseCapitalQuestion(room.seenQuizIds)),
  makeChoiceVariant('higherlower', 'Mana Lebih Banyak?', '11.000+ duel populasi negara live — pilih yang lebih besar!', '📈', room => qp.getLiveHigherLowerQuestion(room.seenQuizIds)),
  makeChoiceVariant('pokemon', 'Siapa Pokémon Ini? (All Gen)', '1.025 Pokémon live dengan artwork resmi HD!', '⚡', async room => {
    const p = await qp.getLivePokemonQuestion(room.seenQuizIds);
    return { ...p, visualType: 'image', question: 'Siapakah nama Pokémon ini?', category: 'Pokédex Global' };
  }),
  makeChoiceVariant('pokemon_gen1', 'Pokémon Gen 1 (Kanto)', '151 Pokémon klasik legendaris Gen 1!', '🔥', async room => {
    const p = await qp.getLivePokemonByGen(1, 151, 'Gen 1 Kanto', room.seenQuizIds);
    return { ...p, visualType: 'image', question: 'Tebak Pokémon klasik Gen 1 ini!', category: 'Kanto 151' };
  }),
  makeChoiceVariant('pokemon_gen23', 'Pokémon Gen 2–3 (Johto/Hoenn)', 'Pokémon era Johto & Hoenn (#152–#386)!', '🌊', async room => {
    const p = await qp.getLivePokemonByGen(152, 386, 'Gen 2–3', room.seenQuizIds);
    return { ...p, visualType: 'image', question: 'Tebak Pokémon Johto/Hoenn ini!', category: 'Johto & Hoenn' };
  }),
  makeChoiceVariant('pokemon_modern', 'Pokémon Modern (Gen 4–9)', '639 Pokémon modern (#387–#1025)!', '✨', async room => {
    const p = await qp.getLivePokemonByGen(387, 1025, 'Gen 4–9', room.seenQuizIds);
    return { ...p, visualType: 'image', question: 'Tebak Pokémon modern ini!', category: 'Gen 4–9' };
  }),
  makeChoiceVariant('meal', 'Tebak Asal Kuliner Dunia', '270+ foto makanan asli — tebak dari negara mana!', '🍜', async room => {
    const m = await qp.getLiveMealQuestion(room.seenQuizIds);
    return { ...m, visualType: 'meal', question: `Berasal dari mana hidangan "${m.dishName}"?` };
  }),
  makeChoiceVariant('mealname', 'Tebak Nama Hidangan', 'Lihat foto makanan dunia & tebak nama masakannya!', '🍽️', async room => {
    const m = await qp.getLiveMealNameQuestion(room.seenQuizIds);
    return { ...m, visualType: 'meal', question: 'Apa nama hidangan pada foto di atas?' };
  }),
  makeChoiceVariant('wiki', 'Tebak Wikipedia Indonesia', '600.000+ artikel Wikipedia ID — tebak judul artikel tersensor!', '📖', async room => {
    return (await qp.getLiveWikiQuestion(room.seenQuizIds)) || generateOddOneOutQuestion();
  }),

  // --- B. REAL-TIME SKILL, REFLEX & PARTY GAMES (9 games) ---
  {
    type: 'stopwatch_3',
    engine: 'stopwatch',
    name: 'Stop Tepat 3,00 Detik',
    subtitle: 'Stopwatch tersembunyi — tekan STOP sedekat mungkin dengan 3,00 detik!',
    icon: '⏱️',
    rounds: 3,
    async generate() { return { targetSec: 3.0 }; }
  },
  {
    type: 'stopwatch_5',
    engine: 'stopwatch',
    name: 'Stop Tepat 5,00 Detik',
    subtitle: 'Uji insting waktu — tekan STOP sedekat mungkin dengan 5,00 detik!',
    icon: '⏱️',
    rounds: 3,
    async generate() { return { targetSec: 5.0 }; }
  },
  {
    type: 'stopwatch_random',
    engine: 'stopwatch',
    name: 'Stopwatch Target Acak',
    subtitle: 'Target detik berubah tiap ronde (2,5s – 6,5s) — siapa paling presisi?',
    icon: '⏲️',
    rounds: 3,
    async generate() { return { targetSec: pick([2.5, 3.5, 4.0, 4.5, 5.5, 6.0, 6.5]) }; }
  },
  {
    type: 'reaction',
    engine: 'reaction',
    name: 'Adu Refleks Lampu Hijau',
    subtitle: 'Tunggu lampu berubah HIJAU lalu klik secepat kilat (jangan curi start)!',
    icon: '🟢',
    rounds: 3,
    async generate() { return { delayMs: rand(1800, 4600) }; }
  },
  {
    type: 'rps',
    engine: 'rps',
    name: 'Suit Taktis Battle Royale',
    subtitle: 'Pilih Batu, Kertas, atau Gunting secara rahasia (Best of 3)!',
    icon: '✊',
    rounds: 3,
    async generate() { return {}; }
  },
  {
    type: 'rps_5',
    engine: 'rps',
    name: 'Suit Maraton (Best of 5)',
    subtitle: 'Pertarungan psikologi Suit 5 ronde — siapa raja tebak gerakan?',
    icon: '✌️',
    rounds: 5,
    async generate() { return {}; }
  },
  {
    type: 'wordchain',
    engine: 'wordchain',
    name: 'Bom Kata Berantai 10 Detik',
    subtitle: 'Sambung kata dari huruf terakhir sebelum bom 10 detik meledak!',
    icon: '💣',
    rounds: 3,
    async generate(room) {
      return { starter: pickUnused(room, 'wordchain', DUEL_WORDCHAIN_STARTERS) };
    }
  },
  {
    type: 'estimate',
    engine: 'estimate',
    name: 'Tebak Angka Fakta Dunia',
    subtitle: 'Masukkan angka paling dekat dengan fakta sebenarnya!',
    icon: '🎯',
    rounds: 3,
    async generate(room) { return pickUnused(room, 'estimate', DUEL_ESTIMATION_QUESTIONS); }
  },
  {
    type: 'typerace',
    engine: 'text',
    name: 'Adu Ketik Cepat (Type Race)',
    subtitle: 'Ketik kalimat persis sama secepat mungkin — siapa jari paling kilat?',
    icon: '⌨️',
    rounds: 3,
    async generate(room) {
      const sentence = pickUnused(room, 'typerace', TYPERACE_SENTENCES);
      return {
        prompt: `Ketik cepat kalimat ini:\n"${sentence}"`,
        answers: [sentence.toLowerCase()],
        hint: 'Perhatikan ejaan huruf dan spasi (huruf besar/kecil bebas).'
      };
    }
  },

  // --- C. BRAIN TRAPS, VISUAL, MEMORY & KNOWLEDGE GAMES (23 games) ---
  makeChoiceVariant('stroop', 'Jebakan Warna Stroop', 'Jangan tertipu warna teks! Pilih warna tinta atau tulisannya!', '🌀', () => ({ ...genStroop(), visualType: 'stroop' })),
  makeChoiceVariant('counticons', 'Hitung Cepat Simbol', 'Hitung jumlah 1 emoji di antara 20 simbol secepat kilat!', '🔢', () => ({ ...genCountIcons(), visualType: 'grid' })),
  makeChoiceVariant('findoddemoji', 'Mata Elang: Cari Emoji Beda', 'Temukan posisi 1 emoji penyusup di dalam grid 3×5!', '🦅', () => ({ ...genFindOddEmoji(), visualType: 'grid' })),
  makeChoiceVariant('memory', 'Memori Kilat Simbol', 'Hafalkan 5 emoji dalam 3,5 detik lalu tebak posisinya!', '👁️', () => ({ ...generateMemoryQuestion(), visualType: 'memory' })),
  makeChoiceVariant('memorynum', 'Memori Kilat 6 Digit', 'Hafalkan kode 6 angka dalam 3,5 detik lalu tebak digitnya!', '🔐', () => ({ ...genNumberMemory(), visualType: 'memory' })),
  makeChoiceVariant('color', 'Tebak Warna Visual', 'Lihat warna di layar & pilih nama warna yang tepat!', '🎨', () => ({ ...generateColorQuestion(), visualType: 'color' })),
  makeChoiceVariant('oddoneout', 'Cari yang Beda (Acak)', '500.000+ kombinasi kata — pilih 1 yang bukan sekelompok!', '🧩', () => generateOddOneOutQuestion()),
  makeChoiceVariant('chemistry', 'Simbol Unsur Kimia (118)', 'Tebak simbol tabel periodik dari nama unsurnya!', '🧪', () => genElementSymbol()),
  makeChoiceVariant('chemname', 'Nama Unsur Kimia (118)', 'Tebak nama unsur dari simbol tabel periodiknya!', '⚗️', () => genElementName()),
  makeChoiceVariant('acronym', 'Tebak Singkatan Populer', 'NASA, BMKG, HTML, ASEAN, QRIS — tahu kepanjangannya?', '💡', () => genAcronym()),
  makeChoiceVariant('proverb', 'Lengkapi Peribahasa ID', 'Uji wawasan peribahasa klasik Bahasa Indonesia!', '📜', () => genProverb()),
  makeChoiceVariant('synant', 'Sinonim & Antonim KBBI', 'Cari persamaan atau lawan kata Bahasa Indonesia!', '📚', () => genSynAnt()),
  makeChoiceVariant('currency', 'Tebak Mata Uang Dunia', 'Tebak mata uang resmi dari 40 negara di dunia!', '💱', () => genCurrency()),
  makeChoiceVariant('greeting', 'Tebak Bahasa & Sapaan', 'Konnichiwa, Sawadee, Bonjour — dari negara mana?', '🗣️', () => genGreeting()),
  makeChoiceVariant('timeline', 'Mana Terjadi Lebih Dulu?', '1.000+ duel linimasa sejarah — mana yang lebih tua?', '⏳', () => genTimeline()),
  makeChoiceVariant('continent', 'Tebak Benua Negara', 'Pilih benua yang tepat untuk negara-negara dunia!', '🌏', () => genContinent()),
  makeChoiceVariant('compass', 'Logika Arah Kompas', 'Ikuti belokan kanan/kiri/putar balik — menghadap mana sekarang?', '🧭', () => genCompass()),
  makeChoiceVariant('calendar', 'Logika Hari & Kalender', 'Hitung hari X hari lagi atau X hari yang lalu!', '📅', () => genCalendar()),
  makeChoiceVariant('median', 'Cari Nilai Tengah (Median)', 'Temukan angka median dari 5 bilangan acak secepatnya!', '🎯', () => genMedian()),
  makeChoiceVariant('roman', 'Angka Romawi Kuno', 'Ubah bilangan Romawi (XLIV, CCXC) menjadi angka desimal!', '🏛️', () => genRoman()),
  makeChoiceVariant('binary', 'Kode Biner → Desimal', 'Ubah kode 0 dan 1 komputer menjadi angka desimal!', '💻', () => genBinaryToDec()),
  makeChoiceVariant('dec2bin', 'Desimal → Kode Biner', 'Ubah angka biasa menjadi kode biner komputer!', '🖥️', () => genDecToBin()),
  makeChoiceVariant('clockmath', 'Hitung Jam & Menit', 'Tambah jam & menit dengan cepat tanpa salah hitung!', '🕒', () => genClockMath()),
  makeChoiceVariant('alphapattern', 'Deret Pola Alfabet', 'Temukan huruf selanjutnya dari deret alfabet!', '🔡', () => genAlphaPattern()),
  makeChoiceVariant('maxexpr', 'Cari Hasil Terbesar', 'Bandingkan 4 rumus — mana yang nilainya paling besar?', '📊', () => genExtremeExpr(true)),
  makeChoiceVariant('minexpr', 'Cari Hasil Terkecil', 'Bandingkan 4 rumus — mana yang nilainya paling kecil?', '📉', () => genExtremeExpr(false)),
  makeChoiceVariant('fraction', 'Perbandingan Pecahan', 'Mana pecahan yang nilainya paling besar?', '🥧', () => genFractionMax()),
  makeChoiceVariant('deduction', 'Duel Deduksi Kilat', 'Baca 3 petunjuk kasus mini & tebak pelakunya lebih cepat!', '🔍', room => {
    const m = pickUnused(room, 'deduction', DUEL_MINI_MYSTERIES);
    return {
      question: `${m.title} — ${m.story}`,
      clues: m.clues,
      visualType: 'deduction',
      options: m.suspects,
      answer: m.culprit,
      explanation: m.explanation,
      category: 'Mini-Misteri',
      source: 'Kasus Detektif'
    };
  }),

  // --- D. TRUE/FALSE GAMES (3 games) ---
  {
    type: 'truefalse',
    engine: 'truefalse',
    name: 'Benar atau Hoaks? (Global)',
    subtitle: 'Fakta unik dari OpenTDB & lokal — bedakan fakta vs mitos!',
    icon: '⚖️',
    rounds: 3,
    async generate(room) {
      const live = crypto.randomInt(0, 100) < 88 ? await qp.getLiveBooleanQuestion(room.seenQuizIds) : null;
      if (live) return live;
      return { ...pickUnused(room, 'truefalse', DUEL_TRUEFALSE_QUESTIONS), source: 'Fakta Lokal 🇮🇩' };
    }
  },
  {
    type: 'truefalse_indo',
    engine: 'truefalse',
    name: 'Fakta Unik vs Mitos ID',
    subtitle: 'Khusus fakta unik sains, biologi, & dunia berbahasa Indonesia!',
    icon: '🇮🇩',
    rounds: 3,
    async generate(room) {
      return { ...pickUnused(room, 'truefalse', DUEL_TRUEFALSE_QUESTIONS), source: 'Fakta Lokal 🇮🇩' };
    }
  },
  {
    type: 'matheq',
    engine: 'truefalse',
    name: 'Cek Persamaan Benar/Salah',
    subtitle: 'Cek secepat kilat apakah hasil persamaan matematika ini BENAR atau SALAH!',
    icon: '🧮',
    rounds: 3,
    async generate() { return genMathEqTrueFalse(); }
  },

  // --- E. FREE-TEXT RIDDLES, EMOJI & WHO AM I (6 games) ---
  {
    type: 'word',
    engine: 'text',
    name: 'Tebak Kata & Teka-Teki',
    subtitle: '548 teka-teki & susun huruf acak — tercepat +1 poin!',
    icon: '✍️',
    rounds: 3,
    async generate(room) {
      const picked = pickUnused(room, 'word', DUEL_WORD_QUESTIONS);
      return picked.isDynamicScramble
        ? { ...picked, prompt: `Susun huruf acak (${picked.category}): ${scrambleWord(picked.rawWord)}` }
        : picked;
    }
  },
  {
    type: 'emoji',
    engine: 'text',
    name: 'Tebak Emoji (Semua Tema)',
    subtitle: 'Tebak film, makanan, negara, anime, & game dari emoji!',
    icon: '🎭',
    rounds: 3,
    async generate(room) {
      const q = pickUnused(room, 'emoji', DUEL_EMOJI_QUESTIONS);
      return { ...q, visualType: 'emoji', prompt: `Tebak arti emoji (${q.category}):` };
    }
  },
  {
    type: 'emoji_film',
    engine: 'text',
    name: 'Tebak Emoji: Film & Serial',
    subtitle: 'Khusus tebak judul film, anime, & serial dari kombinasi emoji!',
    icon: '🍿',
    rounds: 3,
    async generate(room) {
      const subset = DUEL_EMOJI_QUESTIONS.filter(e => /Film|Anime|Serial|Superhero/i.test(e.category));
      const q = pickUnused(room, 'emoji_film', subset);
      return { ...q, visualType: 'emoji', prompt: `Tebak judul (${q.category}):` };
    }
  },
  {
    type: 'emoji_world',
    engine: 'text',
    name: 'Tebak Emoji: Negara & Kuliner',
    subtitle: 'Khusus tebak negara, makanan, & budaya populer dari emoji!',
    icon: '🌍',
    rounds: 3,
    async generate(room) {
      const subset = DUEL_EMOJI_QUESTIONS.filter(e => !/Film|Anime|Serial|Superhero/i.test(e.category));
      const q = pickUnused(room, 'emoji_world', subset);
      return { ...q, visualType: 'emoji', prompt: `Tebak (${q.category}):` };
    }
  },
  {
    type: 'who',
    engine: 'text',
    name: 'Siapa / Apa Aku?',
    subtitle: '3 petunjuk bertahap setiap 6,5 detik — tebak lebih cepat dari lawan!',
    icon: '🕵️',
    rounds: 3,
    async generate(room) {
      const q = pickUnused(room, 'who', DUEL_WHO_QUESTIONS);
      return { ...q, visualType: 'who', prompt: `Siapa/Apa Aku? (${q.category})` };
    }
  },

  // --- F. INFINITE MATH & NUMERIC SPECIALTIES (11 games) ---
  makeMathVariant('math', 'Adu Cepat Hitung Campuran', '10 pola soal matematika acak tak terbatas!', '🔢', () => generateMathQuestion()),
  makeMathVariant('math_algebra', 'Aljabar Kilat (Cari x)', 'Temukan nilai x secepat mungkin!', '✖️', () => {
    const a = rand(2, 9), x = rand(2, 16), b = rand(3, 25);
    return { prompt: `Cari nilai x: ${a}x + ${b} = ${a * x + b}`, answer: x, category: 'Aljabar' };
  }),
  makeMathVariant('math_percent', 'Persentase Kilat', 'Hitung persen dalam hitungan detik!', '💯', () => {
    const p = pick([10, 20, 25, 30, 40, 50, 75]);
    const base = rand(2, 22) * 20;
    return { prompt: `Berapa ${p}% dari ${base}?`, answer: (p * base) / 100, category: 'Persentase' };
  }),
  makeMathVariant('math_squares', 'Kuadrat & Akar Cepat', 'Uji hafalan pangkat dua & akar kuadrat!', '√', () => {
    if (crypto.randomInt(0, 2) === 0) {
      const n = rand(6, 18), sub = rand(1, 20);
      return { prompt: `Hitung: ${n}² − ${sub} = ?`, answer: n * n - sub, category: 'Kuadrat' };
    }
    const r = rand(4, 16), add = rand(5, 30);
    return { prompt: `Hitung: √${r * r} + ${add} = ?`, answer: r + add, category: 'Akar Kuadrat' };
  }),
  makeMathVariant('math_fibo', 'Deret Pola Fibonacci', 'Tebak angka ke-5 dari pola penjumlahan!', '🌀', () => {
    const a = rand(1, 9), b = rand(2, 10), c = a + b, d = b + c;
    return { prompt: `Lanjutkan deret: ${a}, ${b}, ${c}, ${d}, ...?`, answer: c + d, category: 'Fibonacci' };
  }),
  makeMathVariant('math_dice', 'Jumlah 5 Dadu Kilat', 'Jumlahkan semua mata dadu secepat kilat!', '🎲', () => genDiceSum()),
  makeMathVariant('math_temp', 'Konversi Suhu °C ↔ °F', 'Ubah Celsius ke Fahrenheit atau sebaliknya!', '🌡️', () => genTempConvert()),
  makeMathVariant('math_units', 'Konversi Satuan Cepat', 'Ubah km→m, kg→g, jam→menit, m→cm!', '⚖️', () => genUnitConvert()),
  makeMathVariant('math_geometry', 'Luas & Keliling Bangun', 'Hitung luas/keliling persegi panjang & segitiga!', '📐', () => genGeometry()),
  makeMathVariant('math_gcdlcm', 'FPB & KPK Cepat', 'Cari FPB atau KPK dua bilangan secepatnya!', '🧮', () => genGcdLcm()),
  makeMathVariant('math_multiply', 'Perkalian & Pembagian Kilat', 'Tes refleks perkalian & pembagian mental!', '⚡', () => {
    const a = rand(6, 19), b = rand(4, 15);
    return { prompt: `Hitung cepat: ${a} × ${b} = ?`, answer: a * b, category: 'Perkalian' };
  }),

  // --- G. 10-CATEGORY WORD SCRAMBLES (10 games) ---
  makeCategoryScramble('Hewan', '🦁'),
  makeCategoryScramble('Negara Dunia', '🌍'),
  makeCategoryScramble('Kota Indonesia', '🏙️'),
  makeCategoryScramble('Makanan & Minuman', '🍛'),
  makeCategoryScramble('Buah & Sayur', '🍉'),
  makeCategoryScramble('Profesi & Pekerjaan', '👨‍⚕️'),
  makeCategoryScramble('Sains & Alam', '🌋'),
  makeCategoryScramble('Olahraga & Game', '🏆'),
  makeCategoryScramble('Teknologi & Benda', '📱'),
  makeCategoryScramble('Alat Musik & Seni', '🎸'),

  // --- H. 10-CATEGORY MISSING LETTERS / HANGMAN KILAT (10 games) ---
  makeCategoryMissing('Hewan', '🐾'),
  makeCategoryMissing('Negara Dunia', '🗺️'),
  makeCategoryMissing('Kota Indonesia', '🚉'),
  makeCategoryMissing('Makanan & Minuman', '🍲'),
  makeCategoryMissing('Buah & Sayur', '🍓'),
  makeCategoryMissing('Profesi & Pekerjaan', '👩‍✈️'),
  makeCategoryMissing('Sains & Alam', '🔭'),
  makeCategoryMissing('Olahraga & Game', '🎮'),
  makeCategoryMissing('Teknologi & Benda', '💻'),
  makeCategoryMissing('Alat Musik & Seni', '🎻'),

  // --- I. 10-CATEGORY REVERSE WORDS (10 games) ---
  makeCategoryReverse('Hewan', '🦓'),
  makeCategoryReverse('Negara Dunia', '🧭'),
  makeCategoryReverse('Kota Indonesia', '🌉'),
  makeCategoryReverse('Makanan & Minuman', '🍕'),
  makeCategoryReverse('Buah & Sayur', '🍍'),
  makeCategoryReverse('Profesi & Pekerjaan', '👷'),
  makeCategoryReverse('Sains & Alam', '☄️'),
  makeCategoryReverse('Olahraga & Game', '🏀'),
  makeCategoryReverse('Teknologi & Benda', '🤖'),
  makeCategoryReverse('Alat Musik & Seni', '🎹'),

  // --- J. 10-CATEGORY CAESAR CIPHER (10 games) ---
  makeCategoryCipher('Hewan', '🔐'),
  makeCategoryCipher('Negara Dunia', '🕵️'),
  makeCategoryCipher('Kota Indonesia', '🗝️'),
  makeCategoryCipher('Makanan & Minuman', '🔏'),
  makeCategoryCipher('Buah & Sayur', '🧬'),
  makeCategoryCipher('Profesi & Pekerjaan', '🛡️'),
  makeCategoryCipher('Sains & Alam', '🛰️'),
  makeCategoryCipher('Olahraga & Game', '🎖️'),
  makeCategoryCipher('Teknologi & Benda', '💾'),
  makeCategoryCipher('Alat Musik & Seni', '🎼'),

  // --- K. 10-CATEGORY ODD ONE OUT (10 games) ---
  makeCategoryOddOneOut('Hewan', '🦊'),
  makeCategoryOddOneOut('Negara Dunia', '🌐'),
  makeCategoryOddOneOut('Kota Indonesia', '🇮🇩'),
  makeCategoryOddOneOut('Makanan & Minuman', '🍜'),
  makeCategoryOddOneOut('Buah & Sayur', '🥑'),
  makeCategoryOddOneOut('Profesi & Pekerjaan', '🧑‍🔬'),
  makeCategoryOddOneOut('Sains & Alam', '🌌'),
  makeCategoryOddOneOut('Olahraga & Game', '🥇'),
  makeCategoryOddOneOut('Teknologi & Benda', '🔌'),
  makeCategoryOddOneOut('Alat Musik & Seni', '🥁')
];

module.exports = {
  GAME_CATALOG
};
