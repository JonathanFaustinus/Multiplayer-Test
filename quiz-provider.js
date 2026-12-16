// Live external dataset provider:
// 1. The Trivia API v2 (thousands of categorized multiple-choice questions)
// 2. Open Trivia Database (OpenTDB) with Session Token (guarantees zero duplicates across thousands of questions)
// 3. FlagCDN (252 countries + live PNG flags for Flag Quiz 1v1)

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

const triviaPool = [];
const booleanPool = [];
let flagCountries = [];
let otdbToken = null;
let lastOtdbAt = 0;
let triviaFetchPromise = null;
let booleanFetchPromise = null;
let flagsFetchPromise = null;

async function fetchWithTimeout(url, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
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
    if (data?.response_code === 0 && data.token) {
      otdbToken = data.token;
    }
  } catch {
    // Ignore; OpenTDB still works without token
  }
  return otdbToken;
}

async function refillTriviaPool() {
  if (triviaPool.length >= 30) return;
  if (triviaFetchPromise) return triviaFetchPromise;
  triviaFetchPromise = (async () => {
    try {
      // 1. Primary: The Trivia API v2 (fast, no 5s rate limit, thousands of varied questions)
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
      } catch {
        // Fall through to OpenTDB
      }

      // 2. Fallback / secondary: OpenTDB only if The Trivia API didn't fill enough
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
        } catch {
          // Offline or rate-limited; local fallback handles seamlessly
        }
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

async function refillBooleanPool() {
  if (booleanPool.length >= 20) return;
  if (booleanFetchPromise) return booleanFetchPromise;
  booleanFetchPromise = (async () => {
    try {
      const url = 'https://opentdb.com/api.php?amount=30&type=boolean';
      const data = await fetchOtdbSafe(url);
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
    } catch {
      // Offline or rate-limited; local fallback handles seamlessly
    } finally {
      booleanFetchPromise = null;
    }
  })();
  return booleanFetchPromise;
}

async function loadFlagCountries() {
  if (flagCountries.length > 50) return flagCountries;
  if (flagsFetchPromise) return flagsFetchPromise;
  flagsFetchPromise = (async () => {
    try {
      const data = await fetchWithTimeout('https://flagcdn.com/en/codes.json');
      if (data && typeof data === 'object') {
        flagCountries = Object.entries(data)
          .filter(([code, name]) => /^[a-z]{2}$/.test(code) && name && name.length <= 32)
          .map(([code, name]) => ({
            code,
            name,
            flagUrl: `https://flagcdn.com/w320/${code}.png`
          }));
      }
    } catch {
      // Fallback list of 24 iconic countries with flagcdn URLs
      const fallback = [
        ['id', 'Indonesia'], ['jp', 'Japan'], ['kr', 'South Korea'], ['fr', 'France'],
        ['de', 'Germany'], ['it', 'Italy'], ['es', 'Spain'], ['br', 'Brazil'],
        ['ar', 'Argentina'], ['us', 'United States'], ['gb', 'United Kingdom'], ['ca', 'Canada'],
        ['au', 'Australia'], ['cn', 'China'], ['in', 'India'], ['th', 'Thailand'],
        ['vn', 'Vietnam'], ['my', 'Malaysia'], ['sg', 'Singapore'], ['ph', 'Philippines'],
        ['tr', 'Turkey'], ['eg', 'Egypt'], ['mx', 'Mexico'], ['nl', 'Netherlands']
      ];
      flagCountries = fallback.map(([code, name]) => ({
        code,
        name,
        flagUrl: `https://flagcdn.com/w320/${code}.png`
      }));
    } finally {
      flagsFetchPromise = null;
    }
    return flagCountries;
  })();
  return flagsFetchPromise;
}

async function getLiveTriviaQuestion(seenIds) {
  if (triviaPool.length < 10) {
    await refillTriviaPool();
  }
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
  if (booleanPool.length < 8) {
    await refillBooleanPool();
  }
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
  if (!list || list.length < 4) return null;
  let available = list.filter(c => !seenIds.has(`flag-${c.code}`));
  if (available.length === 0) available = list;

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
    source: 'FlagCDN (252 Negara)'
  };
}

function warmUpDatasets() {
  refillTriviaPool().catch(() => {});
  refillBooleanPool().catch(() => {});
  loadFlagCountries().catch(() => {});
}

module.exports = {
  getLiveTriviaQuestion,
  getLiveBooleanQuestion,
  getLiveFlagQuestion,
  warmUpDatasets
};
