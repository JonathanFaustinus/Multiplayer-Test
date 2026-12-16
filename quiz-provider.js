// Multi-source Live External Dataset Provider (15,000+ to 600,000+ live items, zero API keys!):
// 1. The Trivia API v2 (~4,000+ categorized multiple-choice questions)
// 2. Open Trivia Database / OpenTDB (~4,000+ multiple-choice & boolean questions, safe rate-limit spacing)
// 3. FlagCDN (252 live countries + HD PNG flags)
// 4. CountriesNow Capitals (240+ live countries & capitals)
// 5. CountriesNow Population (~200 live countries => ~19,900 unique Higher/Lower pairs!)
// 6. PokéAPI (1,025 Pokémon with official HD artwork)
// 7. TheMealDB (300+ world dishes with photos & cuisine origins)
// 8. Wikipedia Indonesia REST API (600,000+ Indonesian articles!)

const crypto = require('crypto');

function decodeHtmlEntities(str) {
  if (!str) return '';
  return String(str)
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&ldquo;/g, '"')
    .replace(/&rdquo;/g, '"')
    .replace(/&lsquo;/g, "'")
    .replace(/&rsquo;/g, "'")
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&hellip;/g, '…')
    .replace(/&deg;/g, '°')
    .replace(/&eacute;/g, 'é')
    .replace(/&ouml;/g, 'ö')
    .replace(/&uuml;/g, 'ü')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)));
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function capitalize(str) {
  return String(str || '')
    .split('-')
    .map(w => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

const triviaPool = [];
const booleanPool = [];
const wikiPool = [];
let flagCountries = [];
let capitalCountries = [];
let populationCountries = [];
let pokemonList = [];
let mealList = [];
let otdbToken = null;
let lastOtdbAt = 0;

// Shared in-flight promises to eliminate concurrent race conditions
let triviaFetchPromise = null;
let booleanFetchPromise = null;
let flagsFetchPromise = null;
let capitalsFetchPromise = null;
let populationFetchPromise = null;
let pokemonFetchPromise = null;
let mealsFetchPromise = null;
let wikiFetchPromise = null;

async function fetchWithTimeout(url, timeoutMs = 5500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'GameRoom1v1/2.0 (multiplayer educational quiz)' }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchOtdbSafe(url) {
  const wait = 5500 - (Date.now() - lastOtdbAt);
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  lastOtdbAt = Date.now();
  return fetchWithTimeout(url, 6000);
}

async function ensureOtdbToken() {
  if (otdbToken) return otdbToken;
  try {
    const data = await fetchOtdbSafe('https://opentdb.com/api_token.php?command=request');
    if (data?.response_code === 0 && data.token) otdbToken = data.token;
  } catch {}
  return otdbToken;
}

// --- 1. Trivia (The Trivia API v2 + OpenTDB) ---
async function refillTriviaPool() {
  if (triviaPool.length >= 30) return;
  if (triviaFetchPromise) return triviaFetchPromise;
  triviaFetchPromise = (async () => {
    try {
      try {
        const data = await fetchWithTimeout(
          'https://the-trivia-api.com/v2/questions?limit=50&categories=science,geography,history,film_and_tv,music,sport_and_leisure,food_and_drink,arts_and_literature,society_and_culture,general_knowledge'
        );
        if (Array.isArray(data)) {
          data.forEach(item => {
            if (!item?.question?.text || !item?.correctAnswer || !Array.isArray(item?.incorrectAnswers)) return;
            const allOptions = shuffle([item.correctAnswer, ...item.incorrectAnswers.slice(0, 3)]);
            triviaPool.push({
              id: `tta-${item.id || item.question.text.slice(0, 40)}`,
              question: item.question.text,
              options: allOptions,
              answer: allOptions.indexOf(item.correctAnswer),
              category: (item.category || 'General').replace(/_/g, ' '),
              source: 'The Trivia API'
            });
          });
        }
      } catch {}

      if (triviaPool.length < 15) {
        try {
          const token = await ensureOtdbToken();
          const url = `https://opentdb.com/api.php?amount=30&type=multiple${token ? `&token=${token}` : ''}`;
          const data = await fetchOtdbSafe(url);
          if (data?.response_code === 4) {
            otdbToken = null;
          } else if (data?.response_code === 0 && Array.isArray(data.results)) {
            data.results.forEach(item => {
              const qText = decodeHtmlEntities(item.question);
              const correct = decodeHtmlEntities(item.correct_answer);
              const incorrects = (item.incorrect_answers || []).map(decodeHtmlEntities);
              const allOptions = shuffle([correct, ...incorrects.slice(0, 3)]);
              triviaPool.push({
                id: `otdb-${qText.slice(0, 48)}`,
                question: qText,
                options: allOptions,
                answer: allOptions.indexOf(correct),
                category: decodeHtmlEntities(item.category || 'General'),
                source: 'OpenTDB'
              });
            });
          }
        } catch {}
      }

      if (triviaPool.length > 1) {
        const mixed = shuffle(triviaPool);
        triviaPool.length = 0;
        triviaPool.push(...mixed);
      }
    } finally {
      triviaFetchPromise = null;
    }
  })();
  return triviaFetchPromise;
}

// --- 2. OpenTDB Boolean (True/False) ---
async function refillBooleanPool() {
  if (booleanPool.length >= 20) return;
  if (booleanFetchPromise) return booleanFetchPromise;
  booleanFetchPromise = (async () => {
    try {
      const data = await fetchOtdbSafe('https://opentdb.com/api.php?amount=30&type=boolean');
      if (data?.response_code === 0 && Array.isArray(data.results)) {
        data.results.forEach(item => {
          const q = decodeHtmlEntities(item.question);
          booleanPool.push({
            id: `otdb-bool-${q.slice(0, 48)}`,
            statement: q,
            answer: item.correct_answer === 'True',
            explanation: `Kategori: ${decodeHtmlEntities(item.category || 'General')} (${item.correct_answer === 'True' ? 'Benar / True' : 'Salah / False'}).`,
            category: decodeHtmlEntities(item.category || 'General'),
            source: 'OpenTDB'
          });
        });
      }
    } catch {} finally {
      booleanFetchPromise = null;
    }
  })();
  return booleanFetchPromise;
}

// --- 3. FlagCDN (252 Countries) ---
async function loadFlagCountries() {
  if (flagCountries.length > 50) return flagCountries;
  if (flagsFetchPromise) return flagsFetchPromise;
  flagsFetchPromise = (async () => {
    try {
      const data = await fetchWithTimeout('https://flagcdn.com/en/codes.json');
      if (data && typeof data === 'object') {
        flagCountries = Object.entries(data)
          .filter(([code, name]) => /^[a-z]{2}$/.test(code) && name && name.length <= 32)
          .map(([code, name]) => ({ code, name, flagUrl: `https://flagcdn.com/w320/${code}.png` }));
      }
    } catch {
      const fallback = [
        ['id', 'Indonesia'], ['jp', 'Japan'], ['kr', 'South Korea'], ['fr', 'France'],
        ['de', 'Germany'], ['it', 'Italy'], ['es', 'Spain'], ['br', 'Brazil'],
        ['ar', 'Argentina'], ['us', 'United States'], ['gb', 'United Kingdom'], ['ca', 'Canada'],
        ['au', 'Australia'], ['cn', 'China'], ['in', 'India'], ['th', 'Thailand'],
        ['vn', 'Vietnam'], ['my', 'Malaysia'], ['sg', 'Singapore'], ['ph', 'Philippines'],
        ['tr', 'Turkey'], ['eg', 'Egypt'], ['mx', 'Mexico'], ['nl', 'Netherlands']
      ];
      flagCountries = fallback.map(([code, name]) => ({ code, name, flagUrl: `https://flagcdn.com/w320/${code}.png` }));
    } finally {
      flagsFetchPromise = null;
    }
    return flagCountries;
  })();
  return flagsFetchPromise;
}

// --- 4. CountriesNow Capitals (240+ Countries) ---
async function loadCapitalCountries() {
  if (capitalCountries.length > 50) return capitalCountries;
  if (capitalsFetchPromise) return capitalsFetchPromise;
  capitalsFetchPromise = (async () => {
    try {
      const data = await fetchWithTimeout('https://countriesnow.space/api/v0.1/countries/capital');
      if (Array.isArray(data?.data)) {
        capitalCountries = data.data
          .filter(c => c.name && c.capital && c.capital.trim().length >= 2 && c.name.length <= 32)
          .map(c => ({ name: c.name.trim(), capital: c.capital.trim(), iso2: (c.iso2 || '').toLowerCase() }));
      }
    } catch {
      capitalCountries = [
        { name: 'Indonesia', capital: 'Jakarta' }, { name: 'Japan', capital: 'Tokyo' },
        { name: 'South Korea', capital: 'Seoul' }, { name: 'France', capital: 'Paris' },
        { name: 'Germany', capital: 'Berlin' }, { name: 'Italy', capital: 'Rome' },
        { name: 'Spain', capital: 'Madrid' }, { name: 'Australia', capital: 'Canberra' },
        { name: 'Brazil', capital: 'Brasilia' }, { name: 'Canada', capital: 'Ottawa' },
        { name: 'Egypt', capital: 'Cairo' }, { name: 'Turkey', capital: 'Ankara' },
        { name: 'Thailand', capital: 'Bangkok' }, { name: 'Vietnam', capital: 'Hanoi' },
        { name: 'India', capital: 'New Delhi' }, { name: 'United Kingdom', capital: 'London' }
      ];
    } finally {
      capitalsFetchPromise = null;
    }
    return capitalCountries;
  })();
  return capitalsFetchPromise;
}

// --- 5. CountriesNow Population (~19,900 Higher/Lower pairs!) ---
async function loadPopulationCountries() {
  if (populationCountries.length > 50) return populationCountries;
  if (populationFetchPromise) return populationFetchPromise;
  populationFetchPromise = (async () => {
    try {
      const [popData, capList] = await Promise.all([
        fetchWithTimeout('https://countriesnow.space/api/v0.1/countries/population'),
        loadCapitalCountries()
      ]);
      const validNames = new Set(capList.map(c => c.name.toLowerCase()));
      if (Array.isArray(popData?.data)) {
        populationCountries = popData.data
          .filter(item => {
            if (!item?.country || !Array.isArray(item.populationCounts) || !item.populationCounts.length) return false;
            const latest = item.populationCounts[item.populationCounts.length - 1];
            return Number(latest?.value) >= 500000 && (validNames.size < 20 || validNames.has(item.country.toLowerCase()));
          })
          .map(item => {
            const latest = item.populationCounts[item.populationCounts.length - 1];
            return { country: item.country.trim(), population: Math.round(Number(latest.value)), year: latest.year };
          });
      }
    } catch {}
    if (populationCountries.length < 12) {
      populationCountries = [
        { country: 'India', population: 1428000000 }, { country: 'China', population: 1412000000 },
        { country: 'United States', population: 334000000 }, { country: 'Indonesia', population: 277000000 },
        { country: 'Pakistan', population: 240000000 }, { country: 'Nigeria', population: 223000000 },
        { country: 'Brazil', population: 216000000 }, { country: 'Bangladesh', population: 173000000 },
        { country: 'Russia', population: 144000000 }, { country: 'Mexico', population: 128000000 },
        { country: 'Japan', population: 124000000 }, { country: 'Philippines', population: 117000000 },
        { country: 'Egypt', population: 112000000 }, { country: 'Vietnam', population: 99000000 },
        { country: 'Turkey', population: 85000000 }, { country: 'Germany', population: 84000000 },
        { country: 'Thailand', population: 71000000 }, { country: 'France', population: 68000000 },
        { country: 'United Kingdom', population: 67000000 }, { country: 'Italy', population: 59000000 },
        { country: 'South Korea', population: 51000000 }, { country: 'Spain', population: 48000000 },
        { country: 'Argentina', population: 46000000 }, { country: 'Canada', population: 40000000 },
        { country: 'Malaysia', population: 34000000 }, { country: 'Australia', population: 26000000 }
      ];
    }
    populationFetchPromise = null;
    return populationCountries;
  })();
  return populationFetchPromise;
}

// --- 6. PokéAPI (1,025 Pokémon with Official HD Artwork!) ---
async function loadPokemonList() {
  if (pokemonList.length > 100) return pokemonList;
  if (pokemonFetchPromise) return pokemonFetchPromise;
  pokemonFetchPromise = (async () => {
    try {
      const data = await fetchWithTimeout('https://pokeapi.co/api/v2/pokemon?limit=1025');
      if (Array.isArray(data?.results)) {
        pokemonList = data.results.map((p, idx) => {
          const id = idx + 1;
          return {
            id,
            name: capitalize(p.name),
            imageUrl: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`
          };
        });
      }
    } catch {
      const fallback = [
        [1, 'Bulbasaur'], [4, 'Charmander'], [7, 'Squirtle'], [25, 'Pikachu'],
        [39, 'Jigglypuff'], [52, 'Meowth'], [54, 'Psyduck'], [94, 'Gengar'],
        [131, 'Lapras'], [133, 'Eevee'], [143, 'Snorlax'], [150, 'Mewtwo'],
        [151, 'Mew'], [249, 'Lugia'], [384, 'Rayquaza'], [448, 'Lucario']
      ];
      pokemonList = fallback.map(([id, name]) => ({
        id,
        name,
        imageUrl: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`
      }));
    } finally {
      pokemonFetchPromise = null;
    }
    return pokemonList;
  })();
  return pokemonFetchPromise;
}

// --- 7. TheMealDB (300+ World Dishes with Photos & Origin!) ---
async function loadMealList() {
  if (mealList.length > 80) return mealList;
  if (mealsFetchPromise) return mealsFetchPromise;
  mealsFetchPromise = (async () => {
    try {
      const letters = shuffle(['a', 'b', 'c', 'm', 'p', 's', 't', 'k', 'r', 'g']).slice(0, 5);
      const responses = await Promise.all(
        letters.map(l => fetchWithTimeout(`https://www.themealdb.com/api/json/v1/1/search.php?f=${l}`).catch(() => null))
      );
      const seenMeals = new Set();
      responses.forEach(res => {
        if (!Array.isArray(res?.meals)) return;
        res.meals.forEach(m => {
          if (!m?.idMeal || !m?.strMeal || !m?.strArea || m.strArea === 'Unknown' || !m?.strMealThumb) return;
          if (seenMeals.has(m.idMeal)) return;
          seenMeals.add(m.idMeal);
          mealList.push({
            id: m.idMeal,
            name: m.strMeal.trim(),
            area: m.strArea.trim(),
            category: m.strCategory || 'Kuliner',
            imageUrl: m.strMealThumb
          });
        });
      });
    } catch {}
    if (mealList.length < 8) {
      mealList = [
        { id: 'f1', name: 'Sushi', area: 'Japanese', category: 'Seafood', imageUrl: 'https://www.themealdb.com/images/media/meals/g046bb1663960946.jpg' },
        { id: 'f2', name: 'Pizza Margherita', area: 'Italian', category: 'Main', imageUrl: 'https://www.themealdb.com/images/media/meals/x0lk931587671540.jpg' },
        { id: 'f3', name: 'Pad Thai', area: 'Thai', category: 'Noodles', imageUrl: 'https://www.themealdb.com/images/media/meals/uuuspp1511297945.jpg' },
        { id: 'f4', name: 'Beef Rendang', area: 'Malaysian', category: 'Beef', imageUrl: 'https://www.themealdb.com/images/media/meals/bc8v651619789840.jpg' }
      ];
    }
    mealsFetchPromise = null;
    return mealList;
  })();
  return mealsFetchPromise;
}

// --- 8. Wikipedia Indonesia Live MediaWiki API (600,000+ Indonesian Articles in 1 single call!) ---
async function refillWikiPool() {
  if (wikiPool.length >= 16) return;
  if (wikiFetchPromise) return wikiFetchPromise;
  wikiFetchPromise = (async () => {
    try {
      const data = await fetchWithTimeout(
        'https://id.wikipedia.org/w/api.php?action=query&generator=random&grnnamespace=0&grnlimit=20&prop=extracts&exintro=1&explaintext=1&exsentences=2&format=json',
        5500
      );
      const pages = Object.values(data?.query?.pages || {});
      const rich = [];
      const fallback = [];
      pages.forEach(item => {
        if (!item?.title || !item?.extract) return;
        if (item.title.length < 3 || item.title.length > 42 || item.title.includes(':')) return;
        const cleanExtract = item.extract.replace(/\s+/g, ' ').trim();
        if (cleanExtract.length < 60) return;
        const entry = {
          id: `wiki-${item.pageid || item.title}`,
          title: item.title.trim(),
          extract: cleanExtract.slice(0, 220) + (cleanExtract.length > 220 ? '…' : '')
        };
        if (/desa di kecamatan|kelurahan di kecamatan|spesies kumbang|spesies laba-laba/i.test(cleanExtract)) {
          fallback.push(entry);
        } else {
          rich.push(entry);
        }
      });
      const chosen = rich.length >= 6 ? rich : [...rich, ...fallback];
      wikiPool.push(...shuffle(chosen));
    } catch {} finally {
      wikiFetchPromise = null;
    }
  })();
  return wikiFetchPromise;
}

// --- Public Question Getters ---
async function getLiveTriviaQuestion(seenIds) {
  if (triviaPool.length < 10) await refillTriviaPool();
  while (triviaPool.length > 0) {
    const q = triviaPool.shift();
    if (!seenIds.has(q.id)) {
      seenIds.add(q.id);
      if (triviaPool.length < 12) refillTriviaPool();
      return q;
    }
  }
  return null;
}

async function getLiveBooleanQuestion(seenIds) {
  if (booleanPool.length < 8) await refillBooleanPool();
  while (booleanPool.length > 0) {
    const q = booleanPool.shift();
    if (!seenIds.has(q.id)) {
      seenIds.add(q.id);
      if (booleanPool.length < 10) refillBooleanPool();
      return q;
    }
  }
  return null;
}

async function getLiveFlagQuestion(seenIds) {
  const list = await loadFlagCountries();
  let available = list.filter(c => !seenIds.has(`flag-${c.code}`));
  if (!available.length) available = list;
  const target = available[crypto.randomInt(0, available.length)];
  seenIds.add(`flag-${target.code}`);
  const distractors = shuffle(list.filter(c => c.code !== target.code)).slice(0, 3);
  const options = shuffle([target.name, ...distractors.map(d => d.name)]);
  return {
    id: `flag-${target.code}`,
    flagUrl: target.flagUrl,
    countryCode: target.code,
    options,
    answer: options.indexOf(target.name),
    source: `FlagCDN (${list.length} Negara)`
  };
}

async function getLiveCapitalQuestion(seenIds) {
  const list = await loadCapitalCountries();
  let available = list.filter(c => !seenIds.has(`cap-${c.name}`));
  if (!available.length) available = list;
  const target = available[crypto.randomInt(0, available.length)];
  seenIds.add(`cap-${target.name}`);
  const distractors = shuffle(list.filter(c => c.capital !== target.capital)).slice(0, 3);
  const options = shuffle([target.capital, ...distractors.map(d => d.capital)]);
  return {
    id: `cap-${target.name}`,
    question: `Apa ibu kota dari negara ${target.name}?`,
    options,
    answer: options.indexOf(target.capital),
    category: 'Ibu Kota Dunia',
    source: `CountriesNow (${list.length} Negara)`
  };
}

async function getLiveHigherLowerQuestion(seenIds) {
  const list = await loadPopulationCountries();
  let a, b, pairKey;
  for (let tries = 0; tries < 25; tries++) {
    const i = crypto.randomInt(0, list.length);
    const j = crypto.randomInt(0, list.length);
    if (i === j) continue;
    const ca = list[i], cb = list[j];
    if (ca.population === cb.population) continue;
    pairKey = `hl-${[ca.country, cb.country].sort().join('|')}`;
    if (!seenIds.has(pairKey)) {
      a = ca;
      b = cb;
      break;
    }
  }
  if (!a || !b) {
    a = list[0];
    b = list[1];
    pairKey = `hl-${a.country}|${b.country}`;
  }
  seenIds.add(pairKey);
  const answer = a.population > b.population ? 0 : 1;
  const fmt = n => n.toLocaleString('id-ID');
  return {
    id: pairKey,
    question: 'Negara mana yang jumlah penduduknya LEBIH BANYAK?',
    options: [a.country, b.country],
    answer,
    explanation: `${a.country}: ${fmt(a.population)} jiwa vs ${b.country}: ${fmt(b.population)} jiwa.`,
    category: 'Populasi Dunia',
    source: `CountriesNow (~${Math.round((list.length * (list.length - 1)) / 2).toLocaleString('id-ID')} Kombinasi)`
  };
}

async function getLivePokemonQuestion(seenIds) {
  const list = await loadPokemonList();
  let available = list.filter(p => !seenIds.has(`poke-${p.id}`));
  if (!available.length) available = list;
  const target = available[crypto.randomInt(0, available.length)];
  seenIds.add(`poke-${target.id}`);
  const distractors = shuffle(list.filter(p => p.id !== target.id)).slice(0, 3);
  const options = shuffle([target.name, ...distractors.map(d => d.name)]);
  return {
    id: `poke-${target.id}`,
    imageUrl: target.imageUrl,
    options,
    answer: options.indexOf(target.name),
    source: `PokéAPI (${list.length} Pokémon)`
  };
}

async function getLiveMealQuestion(seenIds) {
  const list = await loadMealList();
  let available = list.filter(m => !seenIds.has(`meal-${m.id}`));
  if (!available.length) available = list;
  const target = available[crypto.randomInt(0, available.length)];
  seenIds.add(`meal-${target.id}`);
  const uniqueAreas = [...new Set(list.map(m => m.area))].filter(a => a !== target.area);
  const distractorAreas = shuffle(uniqueAreas).slice(0, 3);
  const options = shuffle([target.area, ...distractorAreas]);
  return {
    id: `meal-${target.id}`,
    dishName: target.name,
    imageUrl: target.imageUrl,
    category: target.category,
    options,
    answer: options.indexOf(target.area),
    source: `TheMealDB (${list.length}+ Kuliner)`
  };
}

async function getLiveWikiQuestion(seenIds) {
  if (wikiPool.length < 6) await refillWikiPool();
  const valid = wikiPool.filter(w => !seenIds.has(w.id));
  if (valid.length < 4) return null;

  const picked = shuffle(valid).slice(0, 4);
  const target = picked[0];
  seenIds.add(target.id);

  // Remove target from pool to keep pool fresh
  const idx = wikiPool.findIndex(w => w.id === target.id);
  if (idx >= 0) wikiPool.splice(idx, 1);
  if (wikiPool.length < 6) refillWikiPool();

  // Mask title words inside the Indonesian summary
  const escaped = target.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const masked = target.extract.replace(new RegExp(escaped, 'gi'), '_____');
  const options = shuffle(picked.map(p => p.title));
  return {
    id: target.id,
    question: masked,
    options,
    answer: options.indexOf(target.title),
    category: 'Ensiklopedia',
    source: 'Wikipedia ID (600.000+ Artikel)'
  };
}

const categoryPools = new Map();
const categoryPromises = new Map();

async function getLiveTriviaByCategory(categorySlug, label, seenIds) {
  let pool = categoryPools.get(categorySlug);
  if (!pool) {
    pool = [];
    categoryPools.set(categorySlug, pool);
  }
  if (pool.length < 6) {
    if (!categoryPromises.has(categorySlug)) {
      const p = (async () => {
        try {
          const data = await fetchWithTimeout(
            `https://the-trivia-api.com/v2/questions?limit=30&categories=${encodeURIComponent(categorySlug)}`
          );
          if (Array.isArray(data)) {
            data.forEach(item => {
              if (!item?.question?.text || !item?.correctAnswer || !Array.isArray(item?.incorrectAnswers)) return;
              const allOptions = shuffle([item.correctAnswer, ...item.incorrectAnswers.slice(0, 3)]);
              pool.push({
                id: `tta-${categorySlug}-${item.id || item.question.text.slice(0, 32)}`,
                question: item.question.text,
                options: allOptions,
                answer: allOptions.indexOf(item.correctAnswer),
                category: label,
                source: `The Trivia API · ${label}`
              });
            });
          }
        } catch {} finally {
          categoryPromises.delete(categorySlug);
        }
      })();
      categoryPromises.set(categorySlug, p);
    }
    await categoryPromises.get(categorySlug);
  }
  while (pool.length > 0) {
    const q = pool.shift();
    if (!seenIds.has(q.id)) {
      seenIds.add(q.id);
      return q;
    }
  }
  return getLiveTriviaQuestion(seenIds);
}

async function getLiveReverseCapitalQuestion(seenIds) {
  const list = await loadCapitalCountries();
  let available = list.filter(c => !seenIds.has(`rcap-${c.name}`));
  if (!available.length) available = list;
  const target = available[crypto.randomInt(0, available.length)];
  seenIds.add(`rcap-${target.name}`);
  const distractors = shuffle(list.filter(c => c.name !== target.name)).slice(0, 3);
  const options = shuffle([target.name, ...distractors.map(d => d.name)]);
  return {
    id: `rcap-${target.name}`,
    question: `"${target.capital}" adalah ibu kota dari negara...`,
    options,
    answer: options.indexOf(target.name),
    category: 'Ibu Kota → Negara',
    source: `CountriesNow (${list.length} Negara)`
  };
}

async function getLivePokemonByGen(minId, maxId, genLabel, seenIds) {
  const all = await loadPokemonList();
  const subset = all.filter(p => p.id >= minId && p.id <= maxId);
  const pool = subset.length >= 4 ? subset : all;
  let available = pool.filter(p => !seenIds.has(`poke-${p.id}`));
  if (!available.length) available = pool;
  const target = available[crypto.randomInt(0, available.length)];
  seenIds.add(`poke-${target.id}`);
  const distractors = shuffle(pool.filter(p => p.id !== target.id)).slice(0, 3);
  const options = shuffle([target.name, ...distractors.map(d => d.name)]);
  return {
    id: `poke-${target.id}`,
    imageUrl: target.imageUrl,
    options,
    answer: options.indexOf(target.name),
    source: `PokéAPI · ${genLabel}`
  };
}

async function getLiveMealNameQuestion(seenIds) {
  const list = await loadMealList();
  let available = list.filter(m => !seenIds.has(`mname-${m.id}`));
  if (!available.length) available = list;
  const target = available[crypto.randomInt(0, available.length)];
  seenIds.add(`mname-${target.id}`);
  const distractors = shuffle(list.filter(m => m.id !== target.id)).slice(0, 3);
  const options = shuffle([target.name, ...distractors.map(d => d.name)]);
  return {
    id: `mname-${target.id}`,
    dishName: `Hidangan ${target.area} (${target.category})`,
    imageUrl: target.imageUrl,
    category: 'Tebak Nama Hidangan',
    options,
    answer: options.indexOf(target.name),
    source: `TheMealDB (${list.length}+ Foto)`
  };
}

function warmUpDatasets() {
  refillTriviaPool().catch(() => {});
  refillBooleanPool().catch(() => {});
  loadFlagCountries().catch(() => {});
  loadCapitalCountries().catch(() => {});
  loadPopulationCountries().catch(() => {});
  loadPokemonList().catch(() => {});
  loadMealList().catch(() => {});
  refillWikiPool().catch(() => {});
}

module.exports = {
  getLiveTriviaQuestion,
  getLiveTriviaByCategory,
  getLiveBooleanQuestion,
  getLiveFlagQuestion,
  getLiveCapitalQuestion,
  getLiveReverseCapitalQuestion,
  getLiveHigherLowerQuestion,
  getLivePokemonQuestion,
  getLivePokemonByGen,
  getLiveMealQuestion,
  getLiveMealNameQuestion,
  getLiveWikiQuestion,
  warmUpDatasets
};
