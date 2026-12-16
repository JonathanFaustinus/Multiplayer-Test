const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const crypto = require('crypto');
const {
  DETECTIVE_CASES,
  DUEL_WORD_QUESTIONS,
  DUEL_EMOJI_QUESTIONS,
  DUEL_TRIVIA_QUESTIONS,
  DUEL_TRUEFALSE_QUESTIONS,
  DUEL_ESTIMATION_QUESTIONS,
  DUEL_MINI_MYSTERIES,
  DUEL_WHO_QUESTIONS,
  DUEL_WORDCHAIN_STARTERS,
  DUEL_PLAYLIST,
  generateMathQuestion
} = require('./games-data');
const { scrambleWord } = require('./word-bank');
const {
  getLiveTriviaQuestion,
  getLiveBooleanQuestion,
  getLiveFlagQuestion,
  warmUpDatasets
} = require('./quiz-provider');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use((req, res, next) => {
  if (req.path === '/' || req.path.endsWith('.js') || req.path.endsWith('.css') || req.path.endsWith('.html')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  }
  next();
});
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => res.json({ ok: true }));

warmUpDatasets();

const rooms = new Map();

function code() {
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function shuffleIndices(length, avoidFirst = -1) {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (avoidFirst >= 0 && arr.length > 1 && arr[0] === avoidFirst) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

function getPlaylistIndexForStep(room, step) {
  while (room.playlistOrder.length <= step + 1) {
    const last = room.playlistOrder.length ? room.playlistOrder[room.playlistOrder.length - 1] : -1;
    room.playlistOrder.push(...shuffleIndices(DUEL_PLAYLIST.length, last));
  }
  return room.playlistOrder[step];
}

function pickNextFromBank(room, bankKey, bank) {
  if (!room.usedBank[bankKey] || room.usedBank[bankKey].length >= bank.length) {
    room.usedBank[bankKey] = [];
  }
  const available = bank
    .map((item, idx) => ({ item, idx }))
    .filter(({ idx }) => !room.usedBank[bankKey].includes(idx));
  const chosen = available[crypto.randomInt(0, available.length)];
  room.usedBank[bankKey].push(chosen.idx);
  return chosen.item;
}

function clearRoomTimers(room) {
  if (room.nextGameTimer) {
    clearTimeout(room.nextGameTimer);
    room.nextGameTimer = null;
  }
  if (room.roundTimer) {
    clearTimeout(room.roundTimer);
    room.roundTimer = null;
  }
  if (room.bombTimer) {
    clearTimeout(room.bombTimer);
    room.bombTimer = null;
  }
  if (room.clueTimer) {
    clearTimeout(room.clueTimer);
    room.clueTimer = null;
  }
  room.nextGameAt = null;
}

function sanitizeGame(room) {
  const g = room.game;
  if (!g) return null;

  if (room.mode === 'detective') {
    const activeCase = DETECTIVE_CASES[g.caseIndex % DETECTIVE_CASES.length];
    return {
      mode: 'detective',
      gameNumber: room.gameNumber,
      caseIndex: g.caseIndex,
      totalCases: DETECTIVE_CASES.length,
      title: activeCase.title,
      subtitle: activeCase.subtitle,
      suspects: activeCase.suspects.map(s => ({ name: s.name, role: s.role })),
      clueCount: activeCase.clues.length,
      startedAt: g.startedAt,
      revealed: g.revealed,
      accusations: g.accusations,
      ended: g.ended,
      nextTitle: DETECTIVE_CASES[(g.caseIndex + 1) % DETECTIVE_CASES.length].title
    };
  }

  // Duel 1 vs 1 mode
  const meta = DUEL_PLAYLIST[g.playlistIndex];
  const nextPlaylistIdx = getPlaylistIndexForStep(room, g.playlistStep + 1);
  const nextMeta = DUEL_PLAYLIST[nextPlaylistIdx];

  const base = {
    mode: 'duel',
    type: g.type,
    gameNumber: room.gameNumber,
    playlistStep: g.playlistStep,
    totalTypes: DUEL_PLAYLIST.length,
    title: meta.name,
    subtitle: meta.subtitle,
    icon: meta.icon,
    round: g.round,
    totalRounds: g.totalRounds,
    roundScores: g.roundScores,
    ended: g.ended,
    roundResolved: g.roundResolved,
    lastRoundSummary: g.lastRoundSummary || null,
    submittedIds: Object.keys(g.submissions || {}),
    skipVotes: g.skipVotes || [],
    nextTitle: nextMeta.name,
    nextIcon: nextMeta.icon
  };

  if (g.type === 'word' && g.currentQuestion) {
    base.stage = {
      prompt: g.currentQuestion.prompt,
      hint: g.hintShown ? g.currentQuestion.hint : null,
      hintAvailable: !g.hintShown && !g.roundResolved
    };
  } else if (g.type === 'emoji' && g.currentQuestion) {
    base.stage = {
      emoji: g.currentQuestion.emoji,
      category: g.currentQuestion.category,
      hint: g.hintShown ? g.currentQuestion.hint : null,
      hintAvailable: !g.hintShown && !g.roundResolved
    };
  } else if (g.type === 'math' && g.currentQuestion) {
    base.stage = {
      prompt: g.currentQuestion.prompt,
      category: g.currentQuestion.category
    };
  } else if (g.type === 'rps') {
    base.stage = {
      choices: [
        { id: 'batu', label: 'Batu', emoji: '✊' },
        { id: 'kertas', label: 'Kertas', emoji: '✋' },
        { id: 'gunting', label: 'Gunting', emoji: '✌️' }
      ],
      revealedChoices: g.roundResolved ? g.submissions : null
    };
  } else if (g.type === 'trivia' && g.currentQuestion) {
    base.stage = {
      question: g.currentQuestion.question,
      options: g.currentQuestion.options,
      category: g.currentQuestion.category || 'Umum',
      source: g.currentQuestion.source || 'Soal Lokal',
      correctIndex: g.roundResolved ? g.currentQuestion.answer : null
    };
  } else if (g.type === 'flag' && g.currentQuestion) {
    base.stage = {
      flagUrl: g.currentQuestion.flagUrl,
      options: g.currentQuestion.options,
      source: g.currentQuestion.source || 'FlagCDN',
      correctIndex: g.roundResolved ? g.currentQuestion.answer : null
    };
  } else if (g.type === 'truefalse' && g.currentQuestion) {
    base.stage = {
      statement: g.currentQuestion.statement,
      category: g.currentQuestion.category || 'Fakta',
      source: g.currentQuestion.source || 'Soal Lokal',
      correctAnswer: g.roundResolved ? g.currentQuestion.answer : null,
      explanation: g.roundResolved ? g.currentQuestion.explanation : null
    };
  } else if (g.type === 'estimate' && g.currentQuestion) {
    base.stage = {
      prompt: g.currentQuestion.prompt,
      unit: g.currentQuestion.unit,
      min: g.currentQuestion.min,
      max: g.currentQuestion.max,
      target: g.roundResolved ? g.currentQuestion.target : null
    };
  } else if (g.type === 'deduction' && g.currentQuestion) {
    base.stage = {
      caseTitle: g.currentQuestion.title,
      story: g.currentQuestion.story,
      clues: g.currentQuestion.clues,
      suspects: g.currentQuestion.suspects,
      culpritIndex: g.roundResolved ? g.currentQuestion.culprit : null,
      explanation: g.roundResolved ? g.currentQuestion.explanation : null
    };
  } else if (g.type === 'wordchain') {
    base.stage = {
      currentWord: g.currentWord,
      requiredLetter: g.requiredLetter,
      turnPlayerId: g.turnPlayerId,
      turnDeadline: g.turnDeadline,
      chainHistory: (g.chainHistory || []).slice(-8)
    };
  } else if (g.type === 'who' && g.currentQuestion) {
    base.stage = {
      category: g.currentQuestion.category,
      clues: g.currentQuestion.clues.slice(0, g.clueLevel || 1),
      clueLevel: g.clueLevel || 1
    };
  }

  return base;
}

function publicRoom(room) {
  return {
    serverVersion: 5,
    code: room.code,
    hostId: room.hostId,
    mode: room.mode,
    targetScore: room.targetScore,
    status: room.status,
    gameNumber: room.gameNumber,
    nextGameAt: room.nextGameAt,
    matchWinner: room.matchWinner || null,
    scores: room.scores,
    players: room.players.map(p => ({ id: p.id, name: p.name, online: p.online })),
    messages: room.messages.slice(-120),
    game: sanitizeGame(room)
  };
}

function broadcast(room) {
  io.to(room.code).emit('room:update', publicRoom(room));
}

function gm(room, text, kind = 'gm') {
  room.messages.push({
    id: crypto.randomUUID(),
    kind,
    name: 'Game Master',
    text,
    time: Date.now()
  });
  broadcast(room);
}

function findRoom(socket) {
  for (const room of rooms.values()) {
    if (room.players.some(p => p.id === socket.id)) return room;
  }
  return null;
}

function getPlayer(room, id) {
  return room.players.find(p => p.id === id);
}

// --- Detective Co-op Engine ---
function startDetectiveCase(room, caseIndex) {
  clearRoomTimers(room);
  const idx = caseIndex % DETECTIVE_CASES.length;
  const activeCase = DETECTIVE_CASES[idx];
  room.gameNumber += 1;
  room.status = 'playing';
  room.matchWinner = null;
  room.game = {
    caseIndex: idx,
    startedAt: Date.now(),
    revealed: [],
    accusations: [],
    ended: false
  };

  gm(room, `📁 Kasus #${room.gameNumber} · ${activeCase.title}\n${activeCase.intro}`);
  gm(
    room,
    `Tiga tersangka: ${activeCase.suspects.map(s => `${s.name} (${s.role})`).join(', ')}. Diskusikan teori kalian di chat. Setiap detective menerima 1 petunjuk rahasia!`
  );

  room.players.forEach((p, i) => {
    const clue = activeCase.clues.find(c => c.owner === i) || activeCase.clues[i];
    if (clue) {
      io.to(p.id).emit('game:private-clue', {
        title: clue.title,
        description: clue.detail,
        hint: 'Petunjuk ini hanya terlihat olehmu. Bagikan kepada rekanmu jika menurutmu penting.'
      });
    }
  });
  broadcast(room);
}

function scheduleNextGame(room, delayMs = 5000) {
  clearRoomTimers(room);
  room.nextGameAt = Date.now() + delayMs;
  broadcast(room);

  room.nextGameTimer = setTimeout(() => {
    room.nextGameTimer = null;
    room.nextGameAt = null;
    if (!rooms.has(room.code) || room.players.length < 2) return;
    if (room.mode === 'detective') {
      const nextIdx = room.game ? room.game.caseIndex + 1 : 0;
      startDetectiveCase(room, nextIdx);
    } else {
      const nextStep = room.game ? room.game.playlistStep + 1 : 0;
      startDuelGame(room, nextStep);
    }
  }, delayMs);
}

// --- 1 vs 1 Duel Engine ---
async function startDuelGame(room, playlistStep) {
  clearRoomTimers(room);
  const playlistIndex = getPlaylistIndexForStep(room, playlistStep);
  const meta = DUEL_PLAYLIST[playlistIndex];
  room.gameNumber += 1;
  room.status = 'playing';
  room.matchWinner = null;

  const roundScores = {};
  room.players.forEach(p => {
    roundScores[p.id] = 0;
    if (typeof room.scores[p.id] !== 'number') room.scores[p.id] = 0;
  });

  room.game = {
    type: meta.type,
    playlistIndex,
    playlistStep,
    round: 0,
    totalRounds: meta.rounds,
    roundScores,
    submissions: {},
    skipVotes: [],
    hintShown: false,
    roundResolved: false,
    lastRoundSummary: null,
    currentQuestion: null,
    ended: false
  };

  gm(
    room,
    `${meta.icon} GAME #${room.gameNumber}: ${meta.name}\n${meta.subtitle} (${meta.rounds} ronde).`
  );

  await startDuelRound(room);
}

function awardPoints(room, playerId, pts) {
  if (!room.game || !pts) return;
  room.game.roundScores[playerId] = (room.game.roundScores[playerId] || 0) + pts;

  // Track round win streaks
  if (!room.streaks) room.streaks = {};
  if (!room.bestStreaks) room.bestStreaks = {};
  room.players.forEach(p => {
    if (p.id === playerId) {
      room.streaks[p.id] = (room.streaks[p.id] || 0) + 1;
      room.bestStreaks[p.id] = Math.max(room.bestStreaks[p.id] || 0, room.streaks[p.id]);
    } else {
      room.streaks[p.id] = 0;
    }
  });

  const scorer = getPlayer(room, playerId);
  if (scorer && room.streaks[playerId] >= 3) {
    gm(room, `🔥 ON FIRE! ${scorer.name} mencetak ${room.streaks[playerId]} ronde menang beruntun!`);
  }
}

function checkMatchVictory(room) {
  if (!room.targetScore || room.targetScore <= 0 || room.players.length < 2) return false;
  const [p1, p2] = room.players;
  const s1 = room.scores[p1.id] || 0;
  const s2 = room.scores[p2.id] || 0;
  if (s1 < room.targetScore && s2 < room.targetScore) return false;
  if (s1 === s2) return false;

  const champ = s1 > s2 ? p1 : p2;
  const runnerUp = champ.id === p1.id ? p2 : p1;
  if (room.game) room.game.ended = true;
  room.status = 'match_over';
  room.matchWinner = {
    id: champ.id,
    name: champ.name,
    score: room.scores[champ.id] || 0,
    opponentName: runnerUp.name,
    opponentScore: room.scores[runnerUp.id] || 0,
    gamesPlayed: room.gameNumber,
    targetScore: room.targetScore
  };
  clearRoomTimers(room);
  const b1 = room.bestStreaks?.[p1.id] || 0;
  const b2 = room.bestStreaks?.[p2.id] || 0;
  gm(
    room,
    `👑 MATCH SELESAI! ${champ.name} MENJADI JUARA dengan memenangkan ${room.scores[champ.id]} — ${room.scores[runnerUp.id]} jenis game (Target First to ${room.targetScore} Game)!\n📈 Rekap: ${room.gameNumber} game dimainkan · Best Streak: ${p1.name} (${b1}x) vs ${p2.name} (${b2}x).\nKlik "Main Lagi (Rematch)" atau ketik /rematch untuk tanding ulang!`
  );
  broadcast(room);
  return true;
}

function armBombTimer(room) {
  if (room.bombTimer) clearTimeout(room.bombTimer);
  const g = room.game;
  if (!g || g.ended || g.roundResolved || g.type !== 'wordchain') return;
  g.turnDeadline = Date.now() + 10000;
  broadcast(room);

  room.bombTimer = setTimeout(() => {
    room.bombTimer = null;
    if (!rooms.has(room.code) || !room.game || room.game.ended || room.game.roundResolved) return;
    const loser = getPlayer(room, g.turnPlayerId);
    const winner = room.players.find(p => p.id !== g.turnPlayerId);
    if (!winner) return;
    g.roundResolved = true;
    awardPoints(room, winner.id, 1);
    g.lastRoundSummary = `💥 BOOM! Waktu ${loser?.name || 'pemain'} habis! ${winner.name} menang ronde ini (+1 poin).`;
    gm(room, g.lastRoundSummary);
    advanceDuelRoundOrFinish(room, 2500);
  }, 10000);
}

function scheduleWhoClueReveal(room) {
  if (room.clueTimer) clearTimeout(room.clueTimer);
  const g = room.game;
  if (!g || g.ended || g.roundResolved || g.type !== 'who' || (g.clueLevel || 1) >= 3) return;

  room.clueTimer = setTimeout(() => {
    room.clueTimer = null;
    if (!rooms.has(room.code) || !room.game || room.game.ended || room.game.roundResolved || room.game.type !== 'who') return;
    g.clueLevel = (g.clueLevel || 1) + 1;
    const clueText = g.currentQuestion.clues[g.clueLevel - 1];
    gm(room, `🕵️ Petunjuk #${g.clueLevel}: ${clueText}`, 'clue');
    broadcast(room);
    if (g.clueLevel < 3) scheduleWhoClueReveal(room);
  }, 6500);
}

async function startDuelRound(room) {
  const g = room.game;
  if (!g || g.ended) return;

  if (room.bombTimer) {
    clearTimeout(room.bombTimer);
    room.bombTimer = null;
  }
  if (room.clueTimer) {
    clearTimeout(room.clueTimer);
    room.clueTimer = null;
  }

  g.round += 1;
  g.roundStartedAt = Date.now();
  g.submissions = {};
  g.skipVotes = [];
  g.hintShown = false;
  g.roundResolved = false;

  if (g.type === 'word') {
    const picked = pickNextFromBank(room, 'word', DUEL_WORD_QUESTIONS);
    g.currentQuestion = picked.isDynamicScramble
      ? { ...picked, prompt: `Susun huruf acak (${picked.category}): ${scrambleWord(picked.rawWord)}` }
      : picked;
    gm(room, `⚡ Ronde ${g.round}/${g.totalRounds} — Tebak Kata:\n"${g.currentQuestion.prompt}"`, 'clue');
  } else if (g.type === 'emoji') {
    g.currentQuestion = pickNextFromBank(room, 'emoji', DUEL_EMOJI_QUESTIONS);
    gm(room, `🎭 Ronde ${g.round}/${g.totalRounds} — Tebak Emoji (${g.currentQuestion.category}): ${g.currentQuestion.emoji}`, 'clue');
  } else if (g.type === 'math') {
    g.currentQuestion = generateMathQuestion();
    gm(room, `🔢 Ronde ${g.round}/${g.totalRounds} — ${g.currentQuestion.category}:\n${g.currentQuestion.prompt}`, 'clue');
  } else if (g.type === 'rps') {
    g.currentQuestion = null;
    gm(room, `✊ Ronde ${g.round}/${g.totalRounds} — Suit Taktis!\nPilih Batu, Kertas, atau Gunting di panel game.`, 'clue');
  } else if (g.type === 'trivia') {
    // 95% live international dataset (4,000+ questions), 5% Indonesian local trivia
    let liveQ = null;
    if (crypto.randomInt(0, 100) < 95) {
      liveQ = await getLiveTriviaQuestion(room.seenQuizIds);
    }
    if (liveQ) {
      g.currentQuestion = liveQ;
    } else {
      const localQ = pickNextFromBank(room, 'trivia', DUEL_TRIVIA_QUESTIONS);
      g.currentQuestion = { ...localQ, source: 'Soal Lokal 🇮🇩' };
    }
    gm(
      room,
      `🧠 Ronde ${g.round}/${g.totalRounds} — [${g.currentQuestion.category} · ${g.currentQuestion.source}]\n${g.currentQuestion.question}`,
      'clue'
    );
  } else if (g.type === 'flag') {
    const flagQ = await getLiveFlagQuestion(room.seenQuizIds);
    g.currentQuestion = flagQ;
    gm(
      room,
      `🏳️ Ronde ${g.round}/${g.totalRounds} — Tebak Bendera Dunia [${flagQ.source}]\nBendera negara manakah yang tampil di panel game?`,
      'clue'
    );
  } else if (g.type === 'truefalse') {
    let liveBool = null;
    if (crypto.randomInt(0, 100) < 90) {
      liveBool = await getLiveBooleanQuestion(room.seenQuizIds);
    }
    if (liveBool) {
      g.currentQuestion = liveBool;
    } else {
      const localB = pickNextFromBank(room, 'truefalse', DUEL_TRUEFALSE_QUESTIONS);
      g.currentQuestion = { ...localB, source: 'Fakta Lokal 🇮🇩' };
    }
    gm(
      room,
      `⚖️ Ronde ${g.round}/${g.totalRounds} — Benar atau Hoaks? [${g.currentQuestion.source}]\n"${g.currentQuestion.statement}"`,
      'clue'
    );
  } else if (g.type === 'estimate') {
    g.currentQuestion = pickNextFromBank(room, 'estimate', DUEL_ESTIMATION_QUESTIONS);
    gm(
      room,
      `🎯 Ronde ${g.round}/${g.totalRounds} — Tebak Angka:\n${g.currentQuestion.prompt} (${g.currentQuestion.min}–${g.currentQuestion.max})`,
      'clue'
    );
  } else if (g.type === 'deduction') {
    g.currentQuestion = pickNextFromBank(room, 'deduction', DUEL_MINI_MYSTERIES);
    gm(
      room,
      `🔍 Duel Deduksi — ${g.currentQuestion.title}\n${g.currentQuestion.story}\nBaca 3 petunjuk di panel game dan pilih pelakunya secepat mungkin!`,
      'clue'
    );
  } else if (g.type === 'wordchain') {
    const starter = pickNextFromBank(room, 'wordchain', DUEL_WORDCHAIN_STARTERS);
    g.currentWord = starter;
    g.requiredLetter = starter[starter.length - 1];
    g.chainHistory = [starter];
    g.usedWords = new Set([starter.toLowerCase()]);
    const starterPlayer = room.players[(g.round - 1) % room.players.length];
    g.turnPlayerId = starterPlayer.id;
    gm(
      room,
      `💣 Ronde ${g.round}/${g.totalRounds} — Bom Kata Berantai!\nKata awal: "${starter}". Giliran ${starterPlayer.name}: kirim kata berawalan huruf "${g.requiredLetter}" dalam 10 detik!`,
      'clue'
    );
    armBombTimer(room);
    return;
  } else if (g.type === 'who') {
    g.currentQuestion = pickNextFromBank(room, 'who', DUEL_WHO_QUESTIONS);
    g.clueLevel = 1;
    gm(
      room,
      `🕵️ Ronde ${g.round}/${g.totalRounds} — Siapa/Apa Aku? (${g.currentQuestion.category})\nPetunjuk #1: ${g.currentQuestion.clues[0]}`,
      'clue'
    );
    scheduleWhoClueReveal(room);
  }

  broadcast(room);
}

function advanceDuelRoundOrFinish(room, delayMs = 2400) {
  const g = room.game;
  if (!g) return;

  if (room.bombTimer) {
    clearTimeout(room.bombTimer);
    room.bombTimer = null;
  }
  if (room.clueTimer) {
    clearTimeout(room.clueTimer);
    room.clueTimer = null;
  }

  // Early clinch check: if lead > remaining rounds (e.g. 2-0 after round 2 of 3), clinch the game!
  const remainingRounds = g.totalRounds - g.round;
  let clinched = false;
  if (room.players.length === 2 && remainingRounds > 0) {
    const [p1, p2] = room.players;
    const diff = Math.abs((g.roundScores[p1.id] || 0) - (g.roundScores[p2.id] || 0));
    if (diff > remainingRounds) clinched = true;
  }

  if (g.round >= g.totalRounds || clinched) {
    finishDuelGame(room);
    return;
  }

  broadcast(room);
  room.roundTimer = setTimeout(() => {
    room.roundTimer = null;
    if (!rooms.has(room.code) || !room.game || room.game.ended) return;
    startDuelRound(room);
  }, delayMs);
}

function finishDuelGame(room) {
  const g = room.game;
  g.ended = true;

  const [p1, p2] = room.players;
  const s1 = g.roundScores[p1.id] || 0;
  const s2 = g.roundScores[p2.id] || 0;
  const meta = DUEL_PLAYLIST[g.playlistIndex];

  const prevLeader =
    (room.scores[p1.id] || 0) > (room.scores[p2.id] || 0)
      ? p1.id
      : (room.scores[p2.id] || 0) > (room.scores[p1.id] || 0)
        ? p2.id
        : null;

  let resultLine;
  let gameWinnerId = null;
  if (s1 > s2) {
    gameWinnerId = p1.id;
    room.scores[p1.id] = (room.scores[p1.id] || 0) + 1;
    resultLine = `🏆 ${p1.name} memenangkan game ${meta.name} (${s1} - ${s2})! (+1 Game Win)`;
  } else if (s2 > s1) {
    gameWinnerId = p2.id;
    room.scores[p2.id] = (room.scores[p2.id] || 0) + 1;
    resultLine = `🏆 ${p2.name} memenangkan game ${meta.name} (${s2} - ${s1})! (+1 Game Win)`;
  } else {
    resultLine = `🤝 Game ${meta.name} berakhir seri (${s1} - ${s2}) — belum ada poin game bertambah.`;
  }

  if (gameWinnerId && prevLeader && prevLeader !== gameWinnerId) {
    const newLeader =
      (room.scores[p1.id] || 0) > (room.scores[p2.id] || 0)
        ? p1.id
        : (room.scores[p2.id] || 0) > (room.scores[p1.id] || 0)
          ? p2.id
          : null;
    if (newLeader === gameWinnerId) {
      const winner = getPlayer(room, gameWinnerId);
      if (winner) gm(room, `⚡ COMEBACK! ${winner.name} membalikkan keadaan dan memimpin skor game!`);
    }
  }

  if (checkMatchVictory(room)) return;

  const total1 = room.scores[p1.id] || 0;
  const total2 = room.scores[p2.id] || 0;

  room.status = 'transition';
  const nextIdx = getPlaylistIndexForStep(room, g.playlistStep + 1);
  const nextMeta = DUEL_PLAYLIST[nextIdx];
  const targetNote = room.targetScore > 0 ? ` (First to ${room.targetScore} Game)` : ' (Mode Endless ∞)';

  gm(
    room,
    `${resultLine}\n📊 Skor Game Menang: ${p1.name} ${total1} — ${total2} ${p2.name}${targetNote}\n\n⏭️ Lanjut otomatis ke Game #${room.gameNumber + 1}: ${nextMeta.icon} ${nextMeta.name} dalam 5 detik...`
  );

  scheduleNextGame(room, 5000);
}

// --- Guess / Answer Handlers ---
function handleFreeTextGameInput(room, player, rawText) {
  const g = room.game;
  if (!g || g.ended || g.roundResolved) return false;

  if (g.type === 'word' || g.type === 'emoji' || g.type === 'who') {
    const guess = normalizeText(rawText);
    if (!guess || !g.currentQuestion) return false;
    const isCorrect = g.currentQuestion.answers.some(ans => {
      const norm = normalizeText(ans);
      return guess === norm || guess.includes(norm);
    });
    if (!isCorrect) return false;

    g.roundResolved = true;
    awardPoints(room, player.id, 1);
    g.lastRoundSummary = `⚡ ${player.name} menjawab benar ("${g.currentQuestion.answers[0]}")! +1 poin`;
    gm(room, g.lastRoundSummary);
    advanceDuelRoundOrFinish(room, 2200);
    return true;
  }

  if (g.type === 'math' && g.currentQuestion) {
    const cleaned = String(rawText || '').trim().replace(/,/g, '.');
    if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return false;
    if (Number(cleaned) !== g.currentQuestion.answer) return false;

    g.roundResolved = true;
    awardPoints(room, player.id, 1);
    g.lastRoundSummary = `🔥 ${player.name} paling cepat menghitung! Jawabannya ${g.currentQuestion.answer} (+1 poin).`;
    gm(room, g.lastRoundSummary);
    advanceDuelRoundOrFinish(room, 2000);
    return true;
  }

  if (g.type === 'wordchain') {
    if (player.id !== g.turnPlayerId) return false;
    const word = String(rawText || '').trim().replace(/[^a-zA-Z]/g, '').toUpperCase();
    if (word.length < 2) return false;
    if (word[0] !== g.requiredLetter) return false;
    if (g.usedWords.has(word.toLowerCase())) return false;

    g.usedWords.add(word.toLowerCase());
    g.currentWord = word;
    g.requiredLetter = word[word.length - 1];
    g.chainHistory.push(word);
    const nextPlayer = room.players.find(p => p.id !== player.id);
    if (!nextPlayer) return false;
    g.turnPlayerId = nextPlayer.id;
    armBombTimer(room);
    return true;
  }

  return false;
}

function resolveRpsRound(room) {
  const g = room.game;
  const [p1, p2] = room.players;
  const c1 = g.submissions[p1.id].value;
  const c2 = g.submissions[p2.id].value;
  const emoji = { batu: '✊ Batu', kertas: '✋ Kertas', gunting: '✌️ Gunting' };

  g.roundResolved = true;
  let winnerText;
  if (c1 === c2) {
    winnerText = `Seri! Keduanya memilih ${emoji[c1]}.`;
  } else if (
    (c1 === 'batu' && c2 === 'gunting') ||
    (c1 === 'kertas' && c2 === 'batu') ||
    (c1 === 'gunting' && c2 === 'kertas')
  ) {
    awardPoints(room, p1.id, 1);
    winnerText = `${p1.name} menang ronde ini! (+1 poin)`;
  } else {
    awardPoints(room, p2.id, 1);
    winnerText = `${p2.name} menang ronde ini! (+1 poin)`;
  }

  g.lastRoundSummary = `${p1.name}: ${emoji[c1]} vs ${p2.name}: ${emoji[c2]} — ${winnerText}`;
  gm(room, `✊ Hasil Ronde ${g.round}: ${g.lastRoundSummary}`);
  advanceDuelRoundOrFinish(room, 2400);
}

function resolveChoiceRound(room) {
  const g = room.game;
  let correctVal;
  let correctLabel;
  let getLabel;

  if (g.type === 'trivia' || g.type === 'flag') {
    correctVal = g.currentQuestion.answer;
    correctLabel = g.currentQuestion.options[correctVal];
    getLabel = v => g.currentQuestion.options[v];
  } else if (g.type === 'deduction') {
    correctVal = g.currentQuestion.culprit;
    correctLabel = g.currentQuestion.suspects[correctVal];
    getLabel = v => g.currentQuestion.suspects[v];
  } else {
    // truefalse
    correctVal = g.currentQuestion.answer;
    correctLabel = correctVal ? 'BENAR (Fakta)' : 'SALAH (Hoaks)';
    getLabel = v => (v ? 'Benar' : 'Hoaks');
  }

  g.roundResolved = true;
  const startedAt = g.roundStartedAt || Date.now();
  const entries = room.players
    .map(p => ({
      player: p,
      ...g.submissions[p.id],
      elapsedSec: Math.max(0.1, (g.submissions[p.id].time - startedAt) / 1000).toFixed(1)
    }))
    .sort((a, b) => a.time - b.time);

  const correctEntries = entries.filter(e => e.value === correctVal);
  const lines = [];

  if (correctEntries.length === 1) {
    const winner = correctEntries[0];
    awardPoints(room, winner.player.id, 1);
    entries.forEach(entry => {
      const picked = getLabel(entry.value);
      if (entry.player.id === winner.player.id) {
        lines.push(`✅ ${entry.player.name} (${picked} · ${entry.elapsedSec} dtk) +1 poin`);
      } else {
        lines.push(`❌ ${entry.player.name} (${picked}) +0`);
      }
    });
  } else if (correctEntries.length === 2) {
    const [fast, slow] = correctEntries;
    const gapMs = slow.time - fast.time;
    if (gapMs <= 50) {
      awardPoints(room, fast.player.id, 1);
      awardPoints(room, slow.player.id, 1);
      lines.push(`✅ ${fast.player.name} (${fast.elapsedSec} dtk) +1 poin`);
      lines.push(`✅ ${slow.player.name} (${slow.elapsedSec} dtk) +1 poin (Sama cepat!)`);
    } else {
      awardPoints(room, fast.player.id, 1);
      lines.push(`⚡ ${fast.player.name} (${getLabel(fast.value)} · ${fast.elapsedSec} dtk) +1 poin (Tercepat!)`);
      lines.push(`✓ ${slow.player.name} benar (${slow.elapsedSec} dtk · kalah cepat ${(gapMs / 1000).toFixed(1)} dtk) +0`);
    }
  } else {
    entries.forEach(entry => {
      lines.push(`❌ ${entry.player.name} (${getLabel(entry.value)}) +0`);
    });
  }

  const extra = g.currentQuestion.explanation ? `\n💡 ${g.currentQuestion.explanation}` : '';
  g.lastRoundSummary = `Jawaban: ${correctLabel}. ${lines.join(' · ')}`;
  gm(room, `📋 Hasil Ronde ${g.round}:\nJawaban: ${correctLabel}\n${lines.join('\n')}${extra}`);
  advanceDuelRoundOrFinish(room, g.type === 'trivia' || g.type === 'flag' ? 2500 : 3000);
}

function resolveEstimateRound(room) {
  const g = room.game;
  const [p1, p2] = room.players;
  const v1 = Number(g.submissions[p1.id].value);
  const v2 = Number(g.submissions[p2.id].value);
  const target = g.currentQuestion.target;
  const unit = g.currentQuestion.unit ? ` ${g.currentQuestion.unit}` : '';
  const d1 = Math.abs(v1 - target);
  const d2 = Math.abs(v2 - target);

  g.roundResolved = true;
  let result;
  if (d1 < d2) {
    awardPoints(room, p1.id, 1);
    result = `${p1.name} lebih dekat (selisih ${d1})! +1 poin`;
  } else if (d2 < d1) {
    awardPoints(room, p2.id, 1);
    result = `${p2.name} lebih dekat (selisih ${d2})! +1 poin`;
  } else {
    awardPoints(room, p1.id, 1);
    awardPoints(room, p2.id, 1);
    result = `Sama dekatnya! Keduanya +1 poin`;
  }

  g.lastRoundSummary = `Target: ${target}${unit} | ${p1.name}: ${v1} vs ${p2.name}: ${v2} — ${result}`;
  gm(room, `🎯 Hasil Ronde ${g.round}: ${g.lastRoundSummary}`);
  advanceDuelRoundOrFinish(room, 2600);
}

function sanitizeTargetScore(val) {
  if (val === 0 || val === '0') return 0;
  if (val === null || val === undefined || val === '') return 5;
  const n = parseInt(String(val), 10);
  if (Number.isInteger(n) && n >= 1 && n <= 999) return n;
  return 5;
}

// --- Socket.IO handlers ---
io.on('connection', socket => {
  socket.on('room:create', ({ name, mode, targetScore }, cb) => {
    name = String(name || 'Player 1').trim().slice(0, 24);
    const selectedMode = mode === 'detective' ? 'detective' : 'duel';
    const goal = sanitizeTargetScore(targetScore);
    let roomCode;
    do {
      roomCode = code();
    } while (rooms.has(roomCode));

    const room = {
      code: roomCode,
      hostId: socket.id,
      mode: selectedMode,
      targetScore: goal,
      status: 'lobby',
      gameNumber: 0,
      nextGameAt: null,
      matchWinner: null,
      nextGameTimer: null,
      roundTimer: null,
      bombTimer: null,
      clueTimer: null,
      scores: { [socket.id]: 0 },
      streaks: { [socket.id]: 0 },
      bestStreaks: { [socket.id]: 0 },
      lastActivityAt: Date.now(),
      usedBank: {},
      seenQuizIds: new Set(),
      playlistOrder: shuffleIndices(DUEL_PLAYLIST.length),
      players: [{ id: socket.id, name, online: true }],
      messages: [],
      game: null
    };
    rooms.set(roomCode, room);
    socket.join(roomCode);
    cb?.({ ok: true, room: publicRoom(room), playerId: socket.id });
  });

  socket.on('room:join', ({ code: rawCode, name }, cb) => {
    const room = rooms.get(String(rawCode || '').trim().toUpperCase());
    if (!room) return cb?.({ ok: false, error: 'Room tidak ditemukan. Periksa kembali kode undangan.' });
    if (room.players.length >= 2) return cb?.({ ok: false, error: 'Room sudah penuh. Maksimal 2 pemain.' });
    if (room.players.some(p => p.id === socket.id)) {
      return cb?.({ ok: true, room: publicRoom(room), playerId: socket.id });
    }
    let playerName = String(name || 'Player 2').trim().slice(0, 24) || 'Player 2';
    if (room.players.some(p => p.name.toLowerCase() === playerName.toLowerCase())) {
      playerName = `${playerName.slice(0, 20)} (2)`;
    }
    room.players.push({ id: socket.id, name: playerName, online: true });
    room.scores[socket.id] = 0;
    room.streaks[socket.id] = 0;
    room.bestStreaks[socket.id] = 0;
    room.lastActivityAt = Date.now();
    socket.join(room.code);
    const modeLabel =
      room.mode === 'duel'
        ? `1 vs 1 Duel (${room.targetScore > 0 ? `First to ${room.targetScore}` : 'Endless'})`
        : 'Detective Co-op';
    if (room.players.length === 2) {
      gm(room, `${playerName} bergabung! Mode aktif: ${modeLabel}. Host dapat memulai permainan sekarang.`);
    } else {
      broadcast(room);
    }
    cb?.({ ok: true, room: publicRoom(room), playerId: socket.id });
  });

  socket.on('room:rejoin', ({ code: rawCode, name }, cb) => {
    const room = rooms.get(String(rawCode || '').trim().toUpperCase());
    if (!room) return cb?.({ ok: false, error: 'Room sudah tidak tersedia.' });
    const player = room.players.find(p => p.name === String(name || '').trim());
    if (!player) return cb?.({ ok: false, error: 'Pemain tidak ditemukan di room ini.' });
    const oldId = player.id;
    player.id = socket.id;
    player.online = true;
    room.lastActivityAt = Date.now();
    if (room.hostId === oldId) room.hostId = socket.id;
    const migrateKey = obj => {
      if (obj && Object.prototype.hasOwnProperty.call(obj, oldId)) {
        obj[socket.id] = obj[oldId];
        delete obj[oldId];
      }
    };
    migrateKey(room.scores);
    migrateKey(room.streaks);
    migrateKey(room.bestStreaks);
    if (room.game) {
      migrateKey(room.game.roundScores);
      migrateKey(room.game.submissions);
      if (room.game.turnPlayerId === oldId) room.game.turnPlayerId = socket.id;
      if (Array.isArray(room.game.skipVotes)) {
        room.game.skipVotes = room.game.skipVotes.map(id => (id === oldId ? socket.id : id));
      }
    }
    socket.join(room.code);
    broadcast(room);
    cb?.({ ok: true, room: publicRoom(room), playerId: socket.id });
  });

  socket.on('room:set-config', ({ mode, targetScore }, cb) => {
    const room = findRoom(socket);
    if (!room) return cb?.({ ok: false, error: 'Room tidak ditemukan.' });
    if (room.hostId !== socket.id) return cb?.({ ok: false, error: 'Hanya host yang bisa mengubah pengaturan.' });
    if (room.status === 'playing') return cb?.({ ok: false, error: 'Tidak bisa ubah pengaturan saat game berlangsung.' });
    if (mode !== undefined) room.mode = mode === 'detective' ? 'detective' : 'duel';
    if (targetScore !== undefined) room.targetScore = sanitizeTargetScore(targetScore);
    room.game = null;
    room.status = 'lobby';
    room.gameNumber = 0;
    room.matchWinner = null;
    clearRoomTimers(room);
    broadcast(room);
    cb?.({ ok: true });
  });

  socket.on('game:start', async (_data, cb) => {
    const room = findRoom(socket);
    if (!room) return cb?.({ ok: false, error: 'Kamu belum berada di room.' });
    if (room.hostId !== socket.id) return cb?.({ ok: false, error: 'Hanya host yang bisa memulai game.' });
    if (room.players.length !== 2) return cb?.({ ok: false, error: 'Tunggu sampai dua pemain bergabung.' });
    if (room.game && !room.game.ended) return cb?.({ ok: false, error: 'Game sedang berjalan.' });

    if (room.mode === 'detective') {
      startDetectiveCase(room, 0);
    } else {
      room.playlistOrder = shuffleIndices(DUEL_PLAYLIST.length);
      await startDuelGame(room, 0);
    }
    cb?.({ ok: true });
  });

  socket.on('game:next-now', async (_data, cb) => {
    const room = findRoom(socket);
    if (!room) return cb?.({ ok: false, error: 'Room tidak ditemukan.' });
    if (room.players.length !== 2) return cb?.({ ok: false, error: 'Butuh 2 pemain untuk lanjut.' });
    if (room.status === 'match_over') return cb?.({ ok: false, error: 'Match sudah selesai. Gunakan tombol Rematch!' });
    if (!room.game || !room.game.ended) return cb?.({ ok: false, error: 'Game saat ini belum selesai.' });

    if (room.mode === 'detective') {
      startDetectiveCase(room, room.game.caseIndex + 1);
    } else {
      await startDuelGame(room, room.game.playlistStep + 1);
    }
    cb?.({ ok: true });
  });

  socket.on('game:rematch', async ({ targetScore } = {}, cb) => {
    const room = findRoom(socket);
    if (!room) return cb?.({ ok: false, error: 'Room tidak ditemukan.' });
    if (room.players.length !== 2) return cb?.({ ok: false, error: 'Butuh 2 pemain untuk rematch.' });

    clearRoomTimers(room);
    if (targetScore !== undefined) {
      room.targetScore = sanitizeTargetScore(targetScore);
    }
    room.players.forEach(p => {
      room.scores[p.id] = 0;
      room.streaks[p.id] = 0;
      room.bestStreaks[p.id] = 0;
    });
    room.gameNumber = 0;
    room.matchWinner = null;
    const lastIdx = room.game ? room.game.playlistIndex : -1;
    room.playlistOrder = shuffleIndices(DUEL_PLAYLIST.length, lastIdx);
    const goalLabel = room.targetScore > 0 ? `First to ${room.targetScore} Menang` : 'Endless ∞';
    gm(room, `🔄 REMATCH DIMULAI (${goalLabel})! Skor di-reset ke 0 — 0 dengan urutan game acak & soal yang tetap fresh!`);
    await startDuelGame(room, 0);
    cb?.({ ok: true });
  });

  socket.on('chat:send', ({ text }, cb) => {
    const room = findRoom(socket);
    if (!room) return cb?.({ ok: false, error: 'Room tidak ditemukan.' });
    const player = getPlayer(room, socket.id);
    const message = String(text || '').trim().slice(0, 1200);
    if (!message) return cb?.({ ok: false, error: 'Pesan tidak boleh kosong.' });
    room.lastActivityAt = Date.now();

    // Support quick chat slash commands (/score, /hint, /skip, /next, /rematch, /commands)
    if (message.startsWith('/')) {
      const cmd = message.split(/\s+/)[0].toLowerCase();
      if (cmd === '/score' || cmd === '/skor') {
        const lines = room.players.map(
          p => `• ${p.name}: ${room.scores[p.id] || 0} game menang (Best Streak: ${room.bestStreaks?.[p.id] || 0}x)`
        );
        const goal = room.targetScore > 0 ? `First to ${room.targetScore} Game` : 'Endless ∞';
        gm(room, `📊 Skor Saat Ini (${goal} · Game #${room.gameNumber}):\n${lines.join('\n')}`);
        return cb?.({ ok: true });
      }
      if (cmd === '/commands' || cmd === '/cmd') {
        gm(room, '⌨️ Perintah Cepat Chat:\n/score — Cek skor & win streak\n/hint — Minta petunjuk soal\n/skip — Vote lewati soal\n/next — Lanjut ke game berikutnya\n/rematch — Mulai ulang match setelah selesai');
        return cb?.({ ok: true });
      }
      if (cmd === '/hint' && room.mode === 'duel' && room.game && !room.game.ended && !room.game.roundResolved) {
        if ((room.game.type === 'word' || room.game.type === 'emoji') && !room.game.hintShown) {
          room.game.hintShown = true;
          gm(room, `💡 Petunjuk (${player.name}): ${room.game.currentQuestion.hint}`, 'clue');
        }
        return cb?.({ ok: true });
      }
      if (cmd === '/skip' && room.mode === 'duel' && room.game && !room.game.ended && !room.game.roundResolved) {
        if (['word', 'emoji', 'math', 'who'].includes(room.game.type)) {
          if (!room.game.skipVotes.includes(socket.id)) room.game.skipVotes.push(socket.id);
          if (room.game.skipVotes.length >= 2) {
            room.game.roundResolved = true;
            const ansText = room.game.type === 'math' ? room.game.currentQuestion.answer : room.game.currentQuestion.answers[0];
            room.game.lastRoundSummary = `⏭️ Ronde dilewati. Jawaban: "${ansText}".`;
            gm(room, room.game.lastRoundSummary);
            advanceDuelRoundOrFinish(room, 2000);
          } else {
            gm(room, `${player.name} ingin melewati soal ini (/skip). Menunggu lawan...`);
          }
        }
        return cb?.({ ok: true });
      }
      if (cmd === '/next' && room.game?.ended && room.status !== 'match_over' && room.players.length === 2) {
        if (room.mode === 'detective') startDetectiveCase(room, room.game.caseIndex + 1);
        else startDuelGame(room, room.game.playlistStep + 1);
        return cb?.({ ok: true });
      }
      if (cmd === '/rematch' && room.mode === 'duel' && room.players.length === 2) {
        clearRoomTimers(room);
        room.players.forEach(p => {
          room.scores[p.id] = 0;
          room.streaks[p.id] = 0;
          room.bestStreaks[p.id] = 0;
        });
        room.gameNumber = 0;
        room.matchWinner = null;
        const lastIdx = room.game ? room.game.playlistIndex : -1;
        room.playlistOrder = shuffleIndices(DUEL_PLAYLIST.length, lastIdx);
        gm(room, `🔄 REMATCH DIMULAI oleh ${player.name}! Skor reset ke 0 — 0!`);
        startDuelGame(room, 0);
        return cb?.({ ok: true });
      }
    }

    room.messages.push({
      id: crypto.randomUUID(),
      kind: 'player',
      playerId: socket.id,
      name: player.name,
      text: message,
      time: Date.now()
    });
    broadcast(room);

    if (room.mode === 'duel' && room.game && !room.game.ended && !room.game.roundResolved) {
      handleFreeTextGameInput(room, player, message);
    }
    cb?.({ ok: true });
  });

  // --- 1 vs 1 Duel Actions ---
  socket.on('duel:action', ({ action, value }, cb) => {
    const room = findRoom(socket);
    if (!room || room.mode !== 'duel' || !room.game || room.game.ended) {
      return cb?.({ ok: false, error: 'Tidak ada duel aktif.' });
    }
    const g = room.game;
    const player = getPlayer(room, socket.id);
    if (!player) return cb?.({ ok: false, error: 'Pemain tidak valid.' });
    if (g.roundResolved) return cb?.({ ok: false, error: 'Ronde sedang berpindah...' });

    // Free-text games (word, emoji, math, who)
    if (['word', 'emoji', 'math', 'who'].includes(g.type)) {
      if (action === 'hint' && (g.type === 'word' || g.type === 'emoji')) {
        if (!g.hintShown) {
          g.hintShown = true;
          gm(room, `💡 Petunjuk (${player.name}): ${g.currentQuestion.hint}`, 'clue');
        }
        return cb?.({ ok: true });
      }
      if (action === 'skip') {
        if (!g.skipVotes.includes(socket.id)) g.skipVotes.push(socket.id);
        if (g.skipVotes.length >= 2) {
          g.roundResolved = true;
          const ansText = g.type === 'math' ? g.currentQuestion.answer : g.currentQuestion.answers[0];
          g.lastRoundSummary = `⏭️ Ronde dilewati. Jawaban: "${ansText}".`;
          gm(room, g.lastRoundSummary);
          advanceDuelRoundOrFinish(room, 2000);
        } else {
          gm(room, `${player.name} ingin melewati soal ini. Menunggu persetujuan lawan...`);
        }
        return cb?.({ ok: true });
      }
      if (action === 'guess') {
        const guessStr = String(value || '').trim().slice(0, 120);
        if (!guessStr) return cb?.({ ok: false, error: 'Masukkan jawaban terlebih dahulu.' });
        room.messages.push({
          id: crypto.randomUUID(),
          kind: 'player',
          playerId: socket.id,
          name: player.name,
          text: guessStr,
          time: Date.now()
        });
        broadcast(room);
        handleFreeTextGameInput(room, player, guessStr);
        return cb?.({ ok: true });
      }
    }

    // Word Chain Bomb
    if (g.type === 'wordchain' && action === 'chain') {
      if (player.id !== g.turnPlayerId) return cb?.({ ok: false, error: 'Bukan giliranmu!' });
      const word = String(value || '').trim().replace(/[^a-zA-Z]/g, '').toUpperCase();
      if (word.length < 2) return cb?.({ ok: false, error: 'Kata minimal 2 huruf (hanya huruf A-Z).' });
      if (word[0] !== g.requiredLetter) {
        return cb?.({ ok: false, error: `Kata harus diawali huruf "${g.requiredLetter}"!` });
      }
      if (g.usedWords.has(word.toLowerCase())) {
        return cb?.({ ok: false, error: `Kata "${word}" sudah dipakai di ronde ini!` });
      }
      room.messages.push({
        id: crypto.randomUUID(),
        kind: 'player',
        playerId: socket.id,
        name: player.name,
        text: `💣 ${word}`,
        time: Date.now()
      });
      handleFreeTextGameInput(room, player, word);
      return cb?.({ ok: true });
    }

    // RPS
    if (g.type === 'rps') {
      if (!['batu', 'kertas', 'gunting'].includes(value)) {
        return cb?.({ ok: false, error: 'Pilihan tidak valid.' });
      }
      if (g.submissions[socket.id]) return cb?.({ ok: false, error: 'Kamu sudah memilih di ronde ini.' });
      g.submissions[socket.id] = { value, time: Date.now() };
      if (Object.keys(g.submissions).length >= 2) {
        resolveRpsRound(room);
      } else {
        broadcast(room);
      }
      return cb?.({ ok: true });
    }

    // Trivia / Flag / Deduction / TrueFalse
    if (g.type === 'trivia' || g.type === 'flag' || g.type === 'deduction' || g.type === 'truefalse') {
      if (g.submissions[socket.id]) return cb?.({ ok: false, error: 'Kamu sudah menjawab ronde ini.' });
      let parsed = value;
      if (g.type === 'truefalse') {
        if (typeof value !== 'boolean') return cb?.({ ok: false, error: 'Pilihan harus Benar atau Hoaks.' });
      } else {
        parsed = Number(value);
        const maxLen =
          g.type === 'trivia' || g.type === 'flag'
            ? g.currentQuestion.options.length
            : g.currentQuestion.suspects.length;
        if (!Number.isInteger(parsed) || parsed < 0 || parsed >= maxLen) {
          return cb?.({ ok: false, error: 'Pilihan tidak valid.' });
        }
      }
      g.submissions[socket.id] = { value: parsed, time: Date.now() };
      if (Object.keys(g.submissions).length >= 2) {
        resolveChoiceRound(room);
      } else {
        broadcast(room);
      }
      return cb?.({ ok: true });
    }

    // Estimate
    if (g.type === 'estimate') {
      const num = Number(value);
      if (!Number.isFinite(num)) return cb?.({ ok: false, error: 'Masukkan angka yang valid.' });
      if (g.submissions[socket.id]) return cb?.({ ok: false, error: 'Kamu sudah memasukkan angka.' });
      g.submissions[socket.id] = { value: Math.round(num), time: Date.now() };
      if (Object.keys(g.submissions).length >= 2) {
        resolveEstimateRound(room);
      } else {
        broadcast(room);
      }
      return cb?.({ ok: true });
    }

    cb?.({ ok: false, error: 'Aksi tidak dikenali.' });
  });

  // --- Detective Co-op Actions ---
  socket.on('game:request-clue', (_data, cb) => {
    const room = findRoom(socket);
    if (!room || room.mode !== 'detective' || !room.game || room.game.ended) {
      return cb?.({ ok: false, error: 'Belum ada investigasi aktif.' });
    }
    const activeCase = DETECTIVE_CASES[room.game.caseIndex % DETECTIVE_CASES.length];
    const available = activeCase.clues.filter(c => !room.game.revealed.includes(c.id));
    if (!available.length) return cb?.({ ok: false, error: 'Semua petunjuk sudah ditemukan.' });
    const clue = available[0];
    room.game.revealed.push(clue.id);
    gm(room, `🔍 Petunjuk baru ditemukan: ${clue.title}\n${clue.description}`, 'clue');
    broadcast(room);
    cb?.({ ok: true });
  });

  socket.on('game:accuse', ({ suspect }, cb) => {
    const room = findRoom(socket);
    if (!room || room.mode !== 'detective' || !room.game || room.game.ended) {
      return cb?.({ ok: false, error: 'Belum ada investigasi aktif.' });
    }
    const activeCase = DETECTIVE_CASES[room.game.caseIndex % DETECTIVE_CASES.length];
    if (!activeCase.suspects.some(s => s.name === suspect)) {
      return cb?.({ ok: false, error: 'Tersangka tidak valid.' });
    }
    const player = getPlayer(room, socket.id);
    room.game.accusations.push({ playerId: socket.id, name: player.name, suspect });
    gm(room, `${player.name} menuduh ${suspect}. Apakah detective lain setuju?`);
    if (room.game.accusations.length >= 2) {
      const a = room.game.accusations[0];
      const b = room.game.accusations[1];
      if (a.suspect === b.suspect) {
        room.game.ended = true;
        room.status = 'transition';
        const nextCase = DETECTIVE_CASES[(room.game.caseIndex + 1) % DETECTIVE_CASES.length];
        const solved = a.suspect === activeCase.culprit;
        gm(
          room,
          (solved
            ? `🎉 Kasus terpecahkan! Kalian berhasil menangkap pelaku.\n\n${activeCase.solution}`
            : `❌ Tuduhan kalian salah. ${a.suspect} bukan pelakunya.\n\n${activeCase.solution}`) +
            `\n\n⏭️ Lanjut otomatis ke kasus berikutnya: ${nextCase.title} dalam 6 detik...`
        );
        scheduleNextGame(room, 6000);
      } else {
        gm(room, 'Pendapat kalian berbeda. Diskusikan kembali dan buat tuduhan baru setelah menyatukan teori.');
      }
      room.game.accusations = [];
    }
    broadcast(room);
    cb?.({ ok: true });
  });

  socket.on('room:leave', (_data, cb) => {
    const room = findRoom(socket);
    if (!room) return cb?.({ ok: true });
    const leaver = getPlayer(room, socket.id);
    room.players = room.players.filter(p => p.id !== socket.id);
    socket.leave(room.code);
    if (room.players.length === 0) {
      clearRoomTimers(room);
      rooms.delete(room.code);
    } else {
      if (room.hostId === socket.id) room.hostId = room.players[0].id;
      clearRoomTimers(room);
      room.status = 'lobby';
      room.game = null;
      gm(room, `👋 ${leaver?.name || 'Pemain'} keluar dari room. Menunggu pemain baru bergabung…`);
    }
    cb?.({ ok: true });
  });

  socket.on('disconnect', () => {
    const room = findRoom(socket);
    if (!room) return;
    const player = getPlayer(room, socket.id);
    if (player) player.online = false;
    broadcast(room);
  });
});

// Periodic cleanup of abandoned rooms (all players offline > 30 mins)
setInterval(() => {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [roomCode, room] of rooms.entries()) {
    const anyOnline = room.players.some(p => p.online);
    if (!anyOnline && (room.lastActivityAt || 0) < cutoff) {
      clearRoomTimers(room);
      rooms.delete(roomCode);
    }
  }
}, 5 * 60 * 1000).unref();

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Detective & 1v1 Duel Room running on http://localhost:${PORT}`);
});
