const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const crypto = require('crypto');
const { DETECTIVE_CASES } = require('./games-data');
const { GAME_CATALOG } = require('./game-catalog');
const { warmUpDatasets } = require('./quiz-provider');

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
app.get('/health', (_req, res) => res.json({ ok: true, games: GAME_CATALOG.length }));

warmUpDatasets();

const rooms = new Map();
const MAX_PLAYERS = 8;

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
    room.playlistOrder.push(...shuffleIndices(GAME_CATALOG.length, last));
  }
  return room.playlistOrder[step];
}

function getActivePlayers(room) {
  const online = room.players.filter(p => p.online);
  return online.length >= 2 ? online : room.players;
}

function getSkipThreshold(room) {
  const count = getActivePlayers(room).length;
  return Math.max(2, Math.ceil(count / 2));
}

function clearRoomTimers(room) {
  ['nextGameTimer', 'roundTimer', 'bombTimer', 'clueTimer'].forEach(k => {
    if (room[k]) {
      clearTimeout(room[k]);
      room[k] = null;
    }
  });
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

  const meta = GAME_CATALOG[g.playlistIndex];
  const nextMeta = GAME_CATALOG[getPlaylistIndexForStep(room, g.playlistStep + 1)];
  const q = g.currentQuestion;

  const base = {
    mode: 'duel',
    type: g.type,
    engine: g.engine,
    gameNumber: room.gameNumber,
    playlistStep: g.playlistStep,
    totalTypes: GAME_CATALOG.length,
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
    requiredSubmissions: getActivePlayers(room).length,
    skipVotes: g.skipVotes || [],
    skipRequired: getSkipThreshold(room),
    nextTitle: nextMeta.name,
    nextIcon: nextMeta.icon
  };

  if (g.engine === 'choice' && q) {
    base.stage = {
      visualType: q.visualType || 'text',
      question: q.question,
      options: q.options,
      category: q.category || meta.name,
      source: q.source || 'Live Dataset',
      imageUrl: q.imageUrl || null,
      dishName: q.dishName || null,
      hex: q.hex || null,
      stroopWord: q.stroopWord || null,
      stroopHex: q.stroopHex || null,
      emojiGrid: q.emojiGrid || null,
      clues: q.clues || null,
      sequence: q.sequence || null,
      revealUntil: g.memoryRevealUntil || null,
      correctIndex: g.roundResolved ? q.answer : null
    };
  } else if (g.engine === 'truefalse' && q) {
    base.stage = {
      statement: q.statement,
      category: q.category || 'Fakta',
      source: q.source || 'Live Dataset',
      correctAnswer: g.roundResolved ? q.answer : null,
      explanation: g.roundResolved ? q.explanation : null
    };
  } else if (g.engine === 'text' && q) {
    base.stage = {
      visualType: q.visualType || 'word',
      prompt: q.prompt,
      emoji: q.emoji || null,
      category: q.category || meta.name,
      clues: q.visualType === 'who' ? q.clues.slice(0, g.clueLevel || 1) : null,
      clueLevel: g.clueLevel || 1,
      hint: g.hintShown ? q.hint : null,
      hintAvailable: Boolean(q.hint) && !g.hintShown && !g.roundResolved
    };
  } else if (g.engine === 'math' && q) {
    base.stage = {
      prompt: q.prompt,
      category: q.category || meta.name
    };
  } else if (g.engine === 'rps') {
    base.stage = {
      choices: [
        { id: 'batu', label: 'Batu', emoji: '✊' },
        { id: 'kertas', label: 'Kertas', emoji: '✋' },
        { id: 'gunting', label: 'Gunting', emoji: '✌️' }
      ],
      revealedChoices: g.roundResolved ? g.submissions : null
    };
  } else if (g.engine === 'estimate' && q) {
    base.stage = {
      prompt: q.prompt,
      unit: q.unit,
      min: q.min,
      max: q.max,
      target: g.roundResolved ? q.target : null
    };
  } else if (g.engine === 'wordchain') {
    base.stage = {
      currentWord: g.currentWord,
      requiredLetter: g.requiredLetter,
      turnPlayerId: g.turnPlayerId,
      turnDeadline: g.turnDeadline,
      chainHistory: (g.chainHistory || []).slice(-8)
    };
  } else if (g.engine === 'stopwatch' && q) {
    base.stage = {
      targetSec: q.targetSec,
      startedAt: g.roundStartedAt
    };
  } else if (g.engine === 'reaction' && q) {
    base.stage = {
      greenAt: g.reactionGreenAt,
      startedAt: g.roundStartedAt
    };
  }

  return base;
}

function publicRoom(room) {
  return {
    serverVersion: 8,
    maxPlayers: MAX_PLAYERS,
    totalCatalogGames: GAME_CATALOG.length,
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
    const clue = activeCase.clues.find(c => c.owner === i) || activeCase.clues[i % activeCase.clues.length];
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
      startDetectiveCase(room, room.game ? room.game.caseIndex + 1 : 0);
    } else {
      startDuelGame(room, room.game ? room.game.playlistStep + 1 : 0);
    }
  }, delayMs);
}

// --- Scoring & Match Victory ---
function awardPoints(room, playerId, pts) {
  if (!room.game || !pts) return;
  room.game.roundScores[playerId] = (room.game.roundScores[playerId] || 0) + pts;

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
  const ranked = [...room.players].sort((a, b) => (room.scores[b.id] || 0) - (room.scores[a.id] || 0));
  const top = ranked[0];
  const second = ranked[1];
  const topScore = room.scores[top.id] || 0;
  const secondScore = room.scores[second.id] || 0;
  if (topScore < room.targetScore) return false;
  if (topScore === secondScore) return false;

  if (room.game) room.game.ended = true;
  room.status = 'match_over';
  const standings = ranked.map(p => ({
    id: p.id,
    name: p.name,
    score: room.scores[p.id] || 0,
    bestStreak: room.bestStreaks?.[p.id] || 0
  }));
  room.matchWinner = {
    id: top.id,
    name: top.name,
    score: topScore,
    opponentName: second.name,
    opponentScore: secondScore,
    gamesPlayed: room.gameNumber,
    targetScore: room.targetScore,
    standings
  };
  clearRoomTimers(room);
  const medals = ['🥇', '🥈', '🥉'];
  const boardLines = standings
    .map((s, idx) => `${medals[idx] || `#${idx + 1}`} ${s.name}: ${s.score} game (Best Streak ${s.bestStreak}x)`)
    .join('\n');
  gm(
    room,
    `👑 MATCH SELESAI! ${top.name} MENJADI JUARA (Target First to ${room.targetScore} Game)!\n\n📊 Klasemen Akhir (${room.gameNumber} game dimainkan):\n${boardLines}\n\nKlik "Main Lagi (Rematch)" atau ketik /rematch untuk tanding ulang!`
  );
  broadcast(room);
  return true;
}

// --- Timers for WordChain & Who Am I ---
function armBombTimer(room) {
  if (room.bombTimer) clearTimeout(room.bombTimer);
  const g = room.game;
  if (!g || g.ended || g.roundResolved || g.engine !== 'wordchain') return;
  g.turnDeadline = Date.now() + 10000;
  broadcast(room);

  room.bombTimer = setTimeout(() => {
    room.bombTimer = null;
    if (!rooms.has(room.code) || !room.game || room.game.ended || room.game.roundResolved) return;
    const loser = getPlayer(room, g.turnPlayerId);
    const survivors = room.players.filter(p => p.id !== g.turnPlayerId);
    if (!survivors.length) return;
    g.roundResolved = true;

    const passer = g.lastWordPlayerId ? getPlayer(room, g.lastWordPlayerId) : null;
    if (passer && passer.id !== g.turnPlayerId) {
      awardPoints(room, passer.id, 1);
      g.lastRoundSummary = `💥 BOOM! Waktu ${loser?.name || 'pemain'} habis! ${passer.name} (pelempar bom terakhir) menang ronde ini (+1 poin).`;
    } else if (survivors.length === 1) {
      awardPoints(room, survivors[0].id, 1);
      g.lastRoundSummary = `💥 BOOM! Waktu ${loser?.name || 'pemain'} habis! ${survivors[0].name} menang ronde ini (+1 poin).`;
    } else {
      survivors.forEach(p => awardPoints(room, p.id, 1));
      g.lastRoundSummary = `💥 BOOM! Waktu ${loser?.name || 'pemain'} habis di giliran pertama! Semua pemain lain selamat (+1 poin).`;
    }
    gm(room, g.lastRoundSummary);
    advanceDuelRoundOrFinish(room, 2500);
  }, 10000);
}

function scheduleWhoClueReveal(room) {
  if (room.clueTimer) clearTimeout(room.clueTimer);
  const g = room.game;
  if (!g || g.ended || g.roundResolved || g.currentQuestion?.visualType !== 'who' || (g.clueLevel || 1) >= 3) return;

  room.clueTimer = setTimeout(() => {
    room.clueTimer = null;
    if (!rooms.has(room.code) || !room.game || room.game.ended || room.game.roundResolved) return;
    g.clueLevel = (g.clueLevel || 1) + 1;
    const clueText = g.currentQuestion.clues[g.clueLevel - 1];
    gm(room, `🕵️ Petunjuk #${g.clueLevel}: ${clueText}`, 'clue');
    broadcast(room);
    if (g.clueLevel < 3) scheduleWhoClueReveal(room);
  }, 6500);
}

// --- Unified 128-Game Arena Engine ---
async function startDuelGame(room, playlistStep) {
  clearRoomTimers(room);
  const playlistIndex = getPlaylistIndexForStep(room, playlistStep);
  const meta = GAME_CATALOG[playlistIndex];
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
    engine: meta.engine,
    playlistIndex,
    playlistStep,
    round: 0,
    totalRounds: meta.rounds || 3,
    roundScores,
    submissions: {},
    skipVotes: [],
    hintShown: false,
    roundResolved: false,
    lastRoundSummary: null,
    currentQuestion: null,
    ended: false
  };

  gm(room, `${meta.icon} GAME #${room.gameNumber}: ${meta.name}\n${meta.subtitle} (${room.game.totalRounds} ronde).`);
  await startDuelRound(room);
}

async function startDuelRound(room) {
  const g = room.game;
  if (!g || g.ended) return;

  ['bombTimer', 'clueTimer'].forEach(k => {
    if (room[k]) {
      clearTimeout(room[k]);
      room[k] = null;
    }
  });

  const meta = GAME_CATALOG[g.playlistIndex];
  g.round += 1;
  g.roundStartedAt = Date.now();
  g.submissions = {};
  g.skipVotes = [];
  g.hintShown = false;
  g.roundResolved = false;
  g.memoryRevealUntil = null;
  g.reactionGreenAt = null;

  const q = await meta.generate(room);
  g.currentQuestion = q;

  if (g.engine === 'choice') {
    if (q.visualType === 'memory') {
      g.memoryRevealUntil = Date.now() + 3500;
      g.roundStartedAt = g.memoryRevealUntil;
      gm(room, `${meta.icon} Ronde ${g.round}/${g.totalRounds} — ${meta.name}: Hafalkan urutan di panel game dalam 3,5 detik!`, 'clue');
    } else {
      gm(room, `${meta.icon} Ronde ${g.round}/${g.totalRounds} — ${meta.name}\n${q.question}`, 'clue');
    }
  } else if (g.engine === 'truefalse') {
    gm(room, `${meta.icon} Ronde ${g.round}/${g.totalRounds} — ${meta.name}\n"${q.statement}"`, 'clue');
  } else if (g.engine === 'text') {
    if (q.visualType === 'who') {
      g.clueLevel = 1;
      gm(room, `🕵️ Ronde ${g.round}/${g.totalRounds} — ${q.prompt}\nPetunjuk #1: ${q.clues[0]}`, 'clue');
      scheduleWhoClueReveal(room);
    } else if (q.visualType === 'emoji') {
      gm(room, `${meta.icon} Ronde ${g.round}/${g.totalRounds} — ${q.prompt} ${q.emoji}`, 'clue');
    } else {
      gm(room, `${meta.icon} Ronde ${g.round}/${g.totalRounds} — ${q.prompt}`, 'clue');
    }
  } else if (g.engine === 'math') {
    gm(room, `${meta.icon} Ronde ${g.round}/${g.totalRounds} — ${q.prompt}`, 'clue');
  } else if (g.engine === 'rps') {
    gm(room, `${meta.icon} Ronde ${g.round}/${g.totalRounds} — Suit Taktis! Pilih Batu, Kertas, atau Gunting di panel game.`, 'clue');
  } else if (g.engine === 'estimate') {
    gm(room, `🎯 Ronde ${g.round}/${g.totalRounds} — ${q.prompt} (${q.min}–${q.max})`, 'clue');
  } else if (g.engine === 'wordchain') {
    const starter = q.starter;
    g.currentWord = starter;
    g.requiredLetter = starter[starter.length - 1];
    g.chainHistory = [starter];
    g.usedWords = new Set([starter.toLowerCase()]);
    g.lastWordPlayerId = null;
    const starterPlayer = room.players[(g.round - 1) % room.players.length];
    g.turnPlayerId = starterPlayer.id;
    gm(
      room,
      `💣 Ronde ${g.round}/${g.totalRounds} — Bom Kata Berantai!\nKata awal: "${starter}". Giliran ${starterPlayer.name}: kirim kata berawalan "${g.requiredLetter}" dalam 10 detik!`,
      'clue'
    );
    armBombTimer(room);
    return;
  } else if (g.engine === 'stopwatch') {
    gm(room, `⏱️ Ronde ${g.round}/${g.totalRounds} — Tekan STOP sedekat mungkin dengan ${q.targetSec.toFixed(2)} detik!`, 'clue');
  } else if (g.engine === 'reaction') {
    g.reactionGreenAt = Date.now() + q.delayMs;
    gm(room, `🟢 Ronde ${g.round}/${g.totalRounds} — Adu Refleks! Tunggu lampu HIJAU di panel game lalu klik secepat kilat!`, 'clue');
  }

  broadcast(room);
}

function advanceDuelRoundOrFinish(room, delayMs = 2400) {
  const g = room.game;
  if (!g) return;

  ['bombTimer', 'clueTimer'].forEach(k => {
    if (room[k]) {
      clearTimeout(room[k]);
      room[k] = null;
    }
  });

  const remainingRounds = g.totalRounds - g.round;
  let clinched = false;
  if (room.players.length >= 2 && remainingRounds > 0) {
    const sortedRoundScores = room.players.map(p => g.roundScores[p.id] || 0).sort((a, b) => b - a);
    if (sortedRoundScores[0] - sortedRoundScores[1] > remainingRounds) clinched = true;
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

  const meta = GAME_CATALOG[g.playlistIndex];
  const prevRanked = [...room.players].sort((a, b) => (room.scores[b.id] || 0) - (room.scores[a.id] || 0));
  const prevLeader =
    prevRanked.length >= 2 && (room.scores[prevRanked[0].id] || 0) > (room.scores[prevRanked[1].id] || 0)
      ? prevRanked[0].id
      : null;

  const roundRanked = [...room.players].sort((a, b) => (g.roundScores[b.id] || 0) - (g.roundScores[a.id] || 0));
  const topRoundScore = g.roundScores[roundRanked[0]?.id] || 0;
  const topPlayers = roundRanked.filter(p => (g.roundScores[p.id] || 0) === topRoundScore);

  let resultLine;
  let gameWinnerId = null;
  if (topRoundScore > 0 && topPlayers.length === 1) {
    const winner = topPlayers[0];
    gameWinnerId = winner.id;
    room.scores[winner.id] = (room.scores[winner.id] || 0) + 1;
    const scoreSummary = roundRanked.map(p => `${p.name} ${g.roundScores[p.id] || 0}`).join(' · ');
    resultLine = `🏆 ${winner.name} memenangkan ${meta.name}! (${scoreSummary}) (+1 Game Win)`;
  } else {
    const tiedNames = topPlayers.map(p => p.name).join(' & ');
    resultLine = `🤝 ${meta.name} berakhir seri (${tiedNames}: ${topRoundScore} poin) — belum ada poin game bertambah.`;
  }

  if (gameWinnerId && prevLeader && prevLeader !== gameWinnerId) {
    const newRanked = [...room.players].sort((a, b) => (room.scores[b.id] || 0) - (room.scores[a.id] || 0));
    if (newRanked[0].id === gameWinnerId && (room.scores[newRanked[0].id] || 0) > (room.scores[newRanked[1].id] || 0)) {
      const winner = getPlayer(room, gameWinnerId);
      if (winner) gm(room, `⚡ COMEBACK! ${winner.name} membalikkan keadaan dan memimpin klasemen!`);
    }
  }

  if (checkMatchVictory(room)) return;

  room.status = 'transition';
  const nextMeta = GAME_CATALOG[getPlaylistIndexForStep(room, g.playlistStep + 1)];
  const targetNote = room.targetScore > 0 ? ` (First to ${room.targetScore} Game)` : ' (Mode Endless ∞)';
  const standingsLine = [...room.players]
    .sort((a, b) => (room.scores[b.id] || 0) - (room.scores[a.id] || 0))
    .map(p => `${p.name} ${room.scores[p.id] || 0}`)
    .join(' · ');

  gm(
    room,
    `${resultLine}\n📊 Klasemen Game: ${standingsLine}${targetNote}\n\n⏭️ Lanjut otomatis ke Game #${room.gameNumber + 1}: ${nextMeta.icon} ${nextMeta.name} dalam 5 detik...`
  );
  scheduleNextGame(room, 5000);
}

// --- Free-Text & Engine Resolvers ---
function handleFreeTextGameInput(room, player, rawText) {
  const g = room.game;
  if (!g || g.ended || g.roundResolved) return false;

  if (g.engine === 'text' && g.currentQuestion) {
    const guess = normalizeText(rawText);
    if (!guess) return false;
    const isCorrect = g.currentQuestion.answers.some(ans => {
      const norm = normalizeText(ans);
      return guess === norm || (norm.length >= 4 && guess.includes(norm));
    });
    if (!isCorrect) return false;

    g.roundResolved = true;
    awardPoints(room, player.id, 1);
    g.lastRoundSummary = `⚡ ${player.name} menjawab benar ("${g.currentQuestion.answers[0]}")! +1 poin`;
    gm(room, g.lastRoundSummary);
    advanceDuelRoundOrFinish(room, 2200);
    return true;
  }

  if (g.engine === 'math' && g.currentQuestion) {
    const cleaned = String(rawText || '').trim().replace(/,/g, '.');
    if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return false;
    if (Number(cleaned) !== g.currentQuestion.answer) return false;

    g.roundResolved = true;
    awardPoints(room, player.id, 1);
    g.lastRoundSummary = `🔥 ${player.name} tercepat menghitung! Jawabannya ${g.currentQuestion.answer} (+1 poin).`;
    gm(room, g.lastRoundSummary);
    advanceDuelRoundOrFinish(room, 2000);
    return true;
  }

  if (g.engine === 'wordchain') {
    if (player.id !== g.turnPlayerId) return false;
    const word = String(rawText || '').trim().replace(/[^a-zA-Z]/g, '').toUpperCase();
    if (word.length < 2 || word[0] !== g.requiredLetter || g.usedWords.has(word.toLowerCase())) return false;

    g.usedWords.add(word.toLowerCase());
    g.currentWord = word;
    g.requiredLetter = word[word.length - 1];
    g.chainHistory.push(word);
    g.lastWordPlayerId = player.id;
    const active = getActivePlayers(room);
    const curIdx = active.findIndex(p => p.id === player.id);
    const nextPlayer = active[(curIdx + 1) % active.length];
    if (!nextPlayer || nextPlayer.id === player.id) return false;
    g.turnPlayerId = nextPlayer.id;
    armBombTimer(room);
    return true;
  }

  return false;
}

function resolveRpsRound(room) {
  const g = room.game;
  const emoji = { batu: '✊ Batu', kertas: '✋ Kertas', gunting: '✌️ Gunting' };
  const submitted = room.players.filter(p => g.submissions[p.id]);
  const choicesSet = new Set(submitted.map(p => g.submissions[p.id].value));

  g.roundResolved = true;
  let winnerText;
  if (choicesSet.size !== 2) {
    winnerText = choicesSet.size === 1 ? 'Seri! Semua memilih gerakan yang sama.' : 'Seri! Ketiga gerakan muncul semua.';
  } else {
    const arr = [...choicesSet];
    const beats = { batu: 'gunting', kertas: 'batu', gunting: 'kertas' };
    const winChoice = beats[arr[0]] === arr[1] ? arr[0] : arr[1];
    const winners = submitted.filter(p => g.submissions[p.id].value === winChoice);
    winners.forEach(w => awardPoints(room, w.id, 1));
    winnerText = `${winners.map(w => w.name).join(', ')} menang dengan ${emoji[winChoice]}! (+1 poin)`;
  }

  const picksSummary = submitted.map(p => `${p.name}: ${emoji[g.submissions[p.id].value]}`).join(' | ');
  g.lastRoundSummary = `${picksSummary} — ${winnerText}`;
  gm(room, `✊ Hasil Ronde ${g.round}: ${g.lastRoundSummary}`);
  advanceDuelRoundOrFinish(room, 2400);
}

function resolveChoiceRound(room) {
  const g = room.game;
  const isTF = g.engine === 'truefalse';
  const correctVal = g.currentQuestion.answer;
  const correctLabel = isTF
    ? correctVal ? 'BENAR (Fakta)' : 'SALAH (Hoaks)'
    : g.currentQuestion.options[correctVal];
  const getLabel = v => (isTF ? (v ? 'Benar' : 'Hoaks') : g.currentQuestion.options[v]);

  g.roundResolved = true;
  const startedAt = g.roundStartedAt || Date.now();
  const entries = room.players
    .filter(p => g.submissions[p.id])
    .map(p => ({
      player: p,
      ...g.submissions[p.id],
      elapsedSec: Math.max(0.1, (g.submissions[p.id].time - startedAt) / 1000).toFixed(1)
    }))
    .sort((a, b) => a.time - b.time);

  const correctEntries = entries.filter(e => e.value === correctVal);
  const lines = [];

  if (correctEntries.length >= 1) {
    const fastestTime = correctEntries[0].time;
    const winners = correctEntries.filter(e => e.time - fastestTime <= 50);
    const winnerIds = new Set(winners.map(w => w.player.id));
    winners.forEach(w => awardPoints(room, w.player.id, 1));

    entries.forEach(entry => {
      const picked = getLabel(entry.value);
      if (winnerIds.has(entry.player.id)) {
        lines.push(`⚡ ${entry.player.name} (${picked} · ${entry.elapsedSec} dtk) +1 poin${correctEntries.length > 1 ? ' (Tercepat!)' : ''}`);
      } else if (entry.value === correctVal) {
        const gap = ((entry.time - fastestTime) / 1000).toFixed(1);
        lines.push(`✓ ${entry.player.name} benar (${entry.elapsedSec} dtk · +${gap} dtk lebih lambat) +0`);
      } else {
        lines.push(`❌ ${entry.player.name} (${picked}) +0`);
      }
    });
  } else {
    entries.forEach(entry => {
      lines.push(`❌ ${entry.player.name} (${getLabel(entry.value)}) +0`);
    });
  }

  const extra = g.currentQuestion.explanation ? `\n💡 ${g.currentQuestion.explanation}` : '';
  g.lastRoundSummary = `Jawaban: ${correctLabel}. ${lines.slice(0, 4).join(' · ')}`;
  gm(room, `📋 Hasil Ronde ${g.round}:\nJawaban: ${correctLabel}\n${lines.join('\n')}${extra}`);
  advanceDuelRoundOrFinish(room, 2500);
}

function resolveEstimateRound(room) {
  const g = room.game;
  const target = g.currentQuestion.target;
  const unit = g.currentQuestion.unit ? ` ${g.currentQuestion.unit}` : '';
  const entries = room.players
    .filter(p => g.submissions[p.id])
    .map(p => {
      const val = Number(g.submissions[p.id].value);
      return { player: p, val, diff: Math.abs(val - target) };
    })
    .sort((a, b) => a.diff - b.diff);

  g.roundResolved = true;
  const minDiff = entries[0]?.diff ?? Infinity;
  const winners = entries.filter(e => e.diff === minDiff);
  winners.forEach(w => awardPoints(room, w.player.id, 1));

  const guessList = entries.map(e => `${e.player.name}: ${e.val}`).join(' · ');
  g.lastRoundSummary = `Target: ${target}${unit} | ${guessList} — ${winners.map(w => w.player.name).join(' & ')} paling dekat (selisih ${minDiff})! +1 poin`;
  gm(room, `🎯 Hasil Ronde ${g.round}: ${g.lastRoundSummary}`);
  advanceDuelRoundOrFinish(room, 2600);
}

function resolveStopwatchRound(room) {
  const g = room.game;
  const targetMs = g.currentQuestion.targetSec * 1000;
  const entries = room.players
    .filter(p => g.submissions[p.id])
    .map(p => {
      const elapsedMs = Math.max(0, g.submissions[p.id].time - g.roundStartedAt);
      return { player: p, elapsedSec: (elapsedMs / 1000).toFixed(2), diffMs: Math.abs(elapsedMs - targetMs) };
    })
    .sort((a, b) => a.diffMs - b.diffMs);

  g.roundResolved = true;
  const minDiff = entries[0]?.diffMs ?? Infinity;
  const winners = entries.filter(e => Math.abs(e.diffMs - minDiff) <= 15);
  winners.forEach(w => awardPoints(room, w.player.id, 1));

  const list = entries.map(e => `${e.player.name}: ${e.elapsedSec}s (±${(e.diffMs / 1000).toFixed(2)}s)`).join(' · ');
  g.lastRoundSummary = `Target ${g.currentQuestion.targetSec.toFixed(2)}s | ${list} — 🏆 ${winners.map(w => w.player.name).join(' & ')} +1 poin!`;
  gm(room, `⏱️ Hasil Ronde ${g.round}: ${g.lastRoundSummary}`);
  advanceDuelRoundOrFinish(room, 2500);
}

function resolveReactionRound(room) {
  const g = room.game;
  const entries = room.players
    .filter(p => g.submissions[p.id])
    .map(p => ({ player: p, ...g.submissions[p.id] }));

  g.roundResolved = true;
  const valid = entries.filter(e => !e.falseStart).sort((a, b) => a.reactionMs - b.reactionMs);
  const lines = [];

  if (valid.length >= 1) {
    const best = valid[0].reactionMs;
    const winners = valid.filter(v => v.reactionMs - best <= 15);
    const winIds = new Set(winners.map(w => w.player.id));
    winners.forEach(w => awardPoints(room, w.player.id, 1));

    entries.forEach(e => {
      if (e.falseStart) lines.push(`🚫 ${e.player.name} (Curi start!) +0`);
      else if (winIds.has(e.player.id)) lines.push(`⚡ ${e.player.name} (${e.reactionMs} ms) +1 poin!`);
      else lines.push(`✓ ${e.player.name} (${e.reactionMs} ms) +0`);
    });
  } else {
    entries.forEach(e => lines.push(`🚫 ${e.player.name} (Curi start!) +0`));
  }

  g.lastRoundSummary = lines.join(' · ');
  gm(room, `🟢 Hasil Refleks Ronde ${g.round}:\n${lines.join('\n')}`);
  advanceDuelRoundOrFinish(room, 2400);
}

function maybeResolvePendingRound(room) {
  const g = room.game;
  if (!g || g.ended || g.roundResolved) return;
  const needed = getActivePlayers(room).length;
  const count = Object.keys(g.submissions || {}).length;
  if (count < needed || needed < 2) return;
  if (g.engine === 'rps') resolveRpsRound(room);
  else if (g.engine === 'estimate') resolveEstimateRound(room);
  else if (g.engine === 'choice' || g.engine === 'truefalse') resolveChoiceRound(room);
  else if (g.engine === 'stopwatch') resolveStopwatchRound(room);
  else if (g.engine === 'reaction') resolveReactionRound(room);
}

function sanitizeTargetScore(val) {
  if (val === 0 || val === '0') return 0;
  if (val === null || val === undefined || val === '') return 5;
  const n = parseInt(String(val), 10);
  if (Number.isInteger(n) && n >= 1 && n <= 999) return n;
  return 5;
}

// --- Socket.IO Handlers ---
io.on('connection', socket => {
  socket.on('room:create', ({ name, mode, targetScore }, cb) => {
    name = String(name || 'Player 1').trim().slice(0, 24);
    const selectedMode = mode === 'detective' ? 'detective' : 'duel';
    const goal = sanitizeTargetScore(targetScore);
    let roomCode;
    do { roomCode = code(); } while (rooms.has(roomCode));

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
      playlistOrder: shuffleIndices(GAME_CATALOG.length),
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
    if (room.players.length >= MAX_PLAYERS) {
      return cb?.({ ok: false, error: `Room sudah penuh. Maksimal ${MAX_PLAYERS} pemain.` });
    }
    if (room.players.some(p => p.id === socket.id)) {
      return cb?.({ ok: true, room: publicRoom(room), playerId: socket.id });
    }
    const baseName = String(name || `Player ${room.players.length + 1}`).trim().slice(0, 20) || `Player ${room.players.length + 1}`;
    let playerName = baseName;
    let suffix = 2;
    while (room.players.some(p => p.name.toLowerCase() === playerName.toLowerCase())) {
      playerName = `${baseName} (${suffix++})`;
    }
    room.players.push({ id: socket.id, name: playerName, online: true });
    room.scores[socket.id] = 0;
    room.streaks[socket.id] = 0;
    room.bestStreaks[socket.id] = 0;
    if (room.game?.roundScores) room.game.roundScores[socket.id] = 0;
    room.lastActivityAt = Date.now();
    socket.join(room.code);
    const modeLabel =
      room.mode === 'duel'
        ? `Arena ${GAME_CATALOG.length} Game (${room.targetScore > 0 ? `First to ${room.targetScore} Game` : 'Endless'})`
        : 'Detective Co-op';
    if (room.players.length >= 2) {
      gm(
        room,
        `${playerName} bergabung (${room.players.length}/${MAX_PLAYERS} pemain)! Mode: ${modeLabel}. ${
          room.status === 'lobby' ? 'Host bisa mulai sekarang atau tunggu pemain lain (maks 8).' : 'Langsung ikut bermain di ronde aktif!'
        }`
      );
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
    if (room.players.length < 2) return cb?.({ ok: false, error: 'Minimal 2 pemain untuk memulai game.' });
    if (room.game && !room.game.ended) return cb?.({ ok: false, error: 'Game sedang berjalan.' });

    if (room.mode === 'detective') {
      startDetectiveCase(room, 0);
    } else {
      room.playlistOrder = shuffleIndices(GAME_CATALOG.length);
      await startDuelGame(room, 0);
    }
    cb?.({ ok: true });
  });

  socket.on('game:next-now', async (_data, cb) => {
    const room = findRoom(socket);
    if (!room) return cb?.({ ok: false, error: 'Room tidak ditemukan.' });
    if (room.players.length < 2) return cb?.({ ok: false, error: 'Minimal 2 pemain untuk lanjut.' });
    if (room.status === 'match_over') return cb?.({ ok: false, error: 'Match sudah selesai. Gunakan tombol Rematch!' });
    if (!room.game || !room.game.ended) return cb?.({ ok: false, error: 'Game saat ini belum selesai.' });

    if (room.mode === 'detective') startDetectiveCase(room, room.game.caseIndex + 1);
    else await startDuelGame(room, room.game.playlistStep + 1);
    cb?.({ ok: true });
  });

  socket.on('game:rematch', async ({ targetScore } = {}, cb) => {
    const room = findRoom(socket);
    if (!room) return cb?.({ ok: false, error: 'Room tidak ditemukan.' });
    if (room.players.length < 2) return cb?.({ ok: false, error: 'Minimal 2 pemain untuk rematch.' });

    clearRoomTimers(room);
    if (targetScore !== undefined) room.targetScore = sanitizeTargetScore(targetScore);
    room.players.forEach(p => {
      room.scores[p.id] = 0;
      room.streaks[p.id] = 0;
      room.bestStreaks[p.id] = 0;
    });
    room.gameNumber = 0;
    room.matchWinner = null;
    const lastIdx = room.game ? room.game.playlistIndex : -1;
    room.playlistOrder = shuffleIndices(GAME_CATALOG.length, lastIdx);
    const goalLabel = room.targetScore > 0 ? `First to ${room.targetScore} Game` : 'Endless ∞';
    gm(room, `🔄 REMATCH DIMULAI (${goalLabel})! Skor di-reset ke 0 dengan urutan acak dari ${GAME_CATALOG.length} game!`);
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

    if (message.startsWith('/')) {
      const cmd = message.split(/\s+/)[0].toLowerCase();
      if (cmd === '/score' || cmd === '/skor') {
        const lines = [...room.players]
          .sort((a, b) => (room.scores[b.id] || 0) - (room.scores[a.id] || 0))
          .map(p => `• ${p.name}: ${room.scores[p.id] || 0} game menang (Best Streak: ${room.bestStreaks?.[p.id] || 0}x)`);
        const goal = room.targetScore > 0 ? `First to ${room.targetScore} Game` : 'Endless ∞';
        gm(room, `📊 Skor Saat Ini (${goal} · Game #${room.gameNumber}):\n${lines.join('\n')}`);
        return cb?.({ ok: true });
      }
      if (cmd === '/commands' || cmd === '/cmd') {
        gm(room, `⌨️ Perintah Cepat Chat (${GAME_CATALOG.length} game tersedia):\n/score — Cek klasemen & win streak\n/hint — Minta petunjuk soal\n/skip — Vote lewati soal\n/next — Lanjut ke game berikutnya\n/rematch — Mulai ulang match`);
        return cb?.({ ok: true });
      }
      if (cmd === '/hint' && room.mode === 'duel' && room.game && !room.game.ended && !room.game.roundResolved) {
        if (room.game.engine === 'text' && room.game.currentQuestion?.hint && !room.game.hintShown) {
          room.game.hintShown = true;
          gm(room, `💡 Petunjuk (${player.name}): ${room.game.currentQuestion.hint}`, 'clue');
        }
        return cb?.({ ok: true });
      }
      if (cmd === '/skip' && room.mode === 'duel' && room.game && !room.game.ended && !room.game.roundResolved) {
        if (room.game.engine === 'text' || room.game.engine === 'math') {
          const need = getSkipThreshold(room);
          if (!room.game.skipVotes.includes(socket.id)) room.game.skipVotes.push(socket.id);
          if (room.game.skipVotes.length >= need) {
            room.game.roundResolved = true;
            const ansText = room.game.engine === 'math' ? room.game.currentQuestion.answer : room.game.currentQuestion.answers[0];
            room.game.lastRoundSummary = `⏭️ Ronde dilewati. Jawaban: "${ansText}".`;
            gm(room, room.game.lastRoundSummary);
            advanceDuelRoundOrFinish(room, 2000);
          } else {
            gm(room, `${player.name} ingin melewati soal (${room.game.skipVotes.length}/${need} vote).`);
          }
        }
        return cb?.({ ok: true });
      }
      if (cmd === '/next' && room.game?.ended && room.status !== 'match_over' && room.players.length >= 2) {
        if (room.mode === 'detective') startDetectiveCase(room, room.game.caseIndex + 1);
        else startDuelGame(room, room.game.playlistStep + 1);
        return cb?.({ ok: true });
      }
      if (cmd === '/rematch' && room.mode === 'duel' && room.players.length >= 2) {
        clearRoomTimers(room);
        room.players.forEach(p => { room.scores[p.id] = 0; room.streaks[p.id] = 0; room.bestStreaks[p.id] = 0; });
        room.gameNumber = 0;
        room.matchWinner = null;
        const lastIdx = room.game ? room.game.playlistIndex : -1;
        room.playlistOrder = shuffleIndices(GAME_CATALOG.length, lastIdx);
        gm(room, `🔄 REMATCH DIMULAI oleh ${player.name}! Skor reset ke 0!`);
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

  // --- Unified Duel Actions ---
  socket.on('duel:action', ({ action, value }, cb) => {
    const room = findRoom(socket);
    if (!room || room.mode !== 'duel' || !room.game || room.game.ended) {
      return cb?.({ ok: false, error: 'Tidak ada game aktif.' });
    }
    const g = room.game;
    const player = getPlayer(room, socket.id);
    if (!player) return cb?.({ ok: false, error: 'Pemain tidak valid.' });
    if (g.roundResolved) return cb?.({ ok: false, error: 'Ronde sedang berpindah...' });

    if (g.engine === 'text' || g.engine === 'math') {
      if (action === 'hint' && g.engine === 'text' && g.currentQuestion?.hint) {
        if (!g.hintShown) {
          g.hintShown = true;
          gm(room, `💡 Petunjuk (${player.name}): ${g.currentQuestion.hint}`, 'clue');
        }
        return cb?.({ ok: true });
      }
      if (action === 'skip') {
        const need = getSkipThreshold(room);
        if (!g.skipVotes.includes(socket.id)) g.skipVotes.push(socket.id);
        if (g.skipVotes.length >= need) {
          g.roundResolved = true;
          const ansText = g.engine === 'math' ? g.currentQuestion.answer : g.currentQuestion.answers[0];
          g.lastRoundSummary = `⏭️ Ronde dilewati. Jawaban: "${ansText}".`;
          gm(room, g.lastRoundSummary);
          advanceDuelRoundOrFinish(room, 2000);
        } else {
          gm(room, `${player.name} ingin melewati soal ini (${g.skipVotes.length}/${need} vote).`);
        }
        return cb?.({ ok: true });
      }
      if (action === 'guess') {
        const guessStr = String(value || '').trim().slice(0, 140);
        if (!guessStr) return cb?.({ ok: false, error: 'Masukkan jawaban terlebih dahulu.' });
        room.messages.push({ id: crypto.randomUUID(), kind: 'player', playerId: socket.id, name: player.name, text: guessStr, time: Date.now() });
        broadcast(room);
        handleFreeTextGameInput(room, player, guessStr);
        return cb?.({ ok: true });
      }
    }

    if (g.engine === 'wordchain' && action === 'chain') {
      if (player.id !== g.turnPlayerId) return cb?.({ ok: false, error: 'Bukan giliranmu!' });
      const word = String(value || '').trim().replace(/[^a-zA-Z]/g, '').toUpperCase();
      if (word.length < 2) return cb?.({ ok: false, error: 'Kata minimal 2 huruf (hanya A-Z).' });
      if (word[0] !== g.requiredLetter) return cb?.({ ok: false, error: `Kata harus diawali huruf "${g.requiredLetter}"!` });
      if (g.usedWords.has(word.toLowerCase())) return cb?.({ ok: false, error: `Kata "${word}" sudah dipakai di ronde ini!` });
      room.messages.push({ id: crypto.randomUUID(), kind: 'player', playerId: socket.id, name: player.name, text: `💣 ${word}`, time: Date.now() });
      handleFreeTextGameInput(room, player, word);
      return cb?.({ ok: true });
    }

    if (g.engine === 'rps') {
      if (!['batu', 'kertas', 'gunting'].includes(value)) return cb?.({ ok: false, error: 'Pilihan tidak valid.' });
      if (g.submissions[socket.id]) return cb?.({ ok: false, error: 'Kamu sudah memilih di ronde ini.' });
      g.submissions[socket.id] = { value, time: Date.now() };
      if (Object.keys(g.submissions).length >= getActivePlayers(room).length) resolveRpsRound(room);
      else broadcast(room);
      return cb?.({ ok: true });
    }

    if (g.engine === 'choice' || g.engine === 'truefalse') {
      if (g.submissions[socket.id]) return cb?.({ ok: false, error: 'Kamu sudah menjawab ronde ini.' });
      let parsed = value;
      if (g.engine === 'truefalse') {
        if (typeof value !== 'boolean') return cb?.({ ok: false, error: 'Pilihan harus Benar atau Salah.' });
      } else {
        parsed = Number(value);
        if (!Number.isInteger(parsed) || parsed < 0 || parsed >= g.currentQuestion.options.length) {
          return cb?.({ ok: false, error: 'Pilihan tidak valid.' });
        }
      }
      g.submissions[socket.id] = { value: parsed, time: Date.now() };
      if (Object.keys(g.submissions).length >= getActivePlayers(room).length) resolveChoiceRound(room);
      else broadcast(room);
      return cb?.({ ok: true });
    }

    if (g.engine === 'estimate') {
      const num = Number(value);
      if (!Number.isFinite(num)) return cb?.({ ok: false, error: 'Masukkan angka yang valid.' });
      if (g.submissions[socket.id]) return cb?.({ ok: false, error: 'Kamu sudah memasukkan angka.' });
      g.submissions[socket.id] = { value: Math.round(num), time: Date.now() };
      if (Object.keys(g.submissions).length >= getActivePlayers(room).length) resolveEstimateRound(room);
      else broadcast(room);
      return cb?.({ ok: true });
    }

    if (g.engine === 'stopwatch' && action === 'stop') {
      if (g.submissions[socket.id]) return cb?.({ ok: false, error: 'Kamu sudah menekan STOP!' });
      g.submissions[socket.id] = { time: Date.now() };
      if (Object.keys(g.submissions).length >= getActivePlayers(room).length) resolveStopwatchRound(room);
      else broadcast(room);
      return cb?.({ ok: true });
    }

    if (g.engine === 'reaction' && action === 'react') {
      if (g.submissions[socket.id]) return cb?.({ ok: false, error: 'Kamu sudah klik di ronde ini!' });
      const now = Date.now();
      const falseStart = now < g.reactionGreenAt;
      g.submissions[socket.id] = { time: now, falseStart, reactionMs: falseStart ? 99999 : now - g.reactionGreenAt };
      if (Object.keys(g.submissions).length >= getActivePlayers(room).length) resolveReactionRound(room);
      else broadcast(room);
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
    room.game.accusations = room.game.accusations.filter(a => a.playerId !== socket.id);
    room.game.accusations.push({ playerId: socket.id, name: player.name, suspect });
    const requiredVotes = getActivePlayers(room).length;
    gm(room, `${player.name} menuduh ${suspect} (${room.game.accusations.length}/${requiredVotes} detective telah memilih).`);
    if (room.game.accusations.length >= requiredVotes) {
      const uniqueSuspects = [...new Set(room.game.accusations.map(a => a.suspect))];
      if (uniqueSuspects.length === 1) {
        const accused = uniqueSuspects[0];
        room.game.ended = true;
        room.status = 'transition';
        const nextCase = DETECTIVE_CASES[(room.game.caseIndex + 1) % DETECTIVE_CASES.length];
        const solved = accused === activeCase.culprit;
        gm(
          room,
          (solved
            ? `🎉 Kasus terpecahkan! Tim detective berhasil menangkap pelaku.\n\n${activeCase.solution}`
            : `❌ Tuduhan tim salah. ${accused} bukan pelakunya.\n\n${activeCase.solution}`) +
            `\n\n⏭️ Lanjut otomatis ke kasus berikutnya: ${nextCase.title} dalam 6 detik...`
        );
        scheduleNextGame(room, 6000);
      } else {
        gm(room, 'Pendapat tim masih berbeda. Diskusikan kembali dan buat tuduhan yang sama semua untuk menutup kasus!');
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
      if (room.players.length < 2) {
        clearRoomTimers(room);
        room.status = 'lobby';
        room.game = null;
        gm(room, `👋 ${leaver?.name || 'Pemain'} keluar dari room. Menunggu pemain baru bergabung (min 2 pemain)…`);
      } else {
        if (room.game && !room.game.ended && room.game.engine === 'wordchain' && room.game.turnPlayerId === socket.id) {
          room.game.turnPlayerId = room.players[0].id;
          armBombTimer(room);
        }
        gm(room, `👋 ${leaver?.name || 'Pemain'} keluar dari room (${room.players.length}/${MAX_PLAYERS} pemain tersisa).`);
        maybeResolvePendingRound(room);
      }
    }
    cb?.({ ok: true });
  });

  socket.on('disconnect', () => {
    const room = findRoom(socket);
    if (!room) return;
    const player = getPlayer(room, socket.id);
    if (player) player.online = false;
    broadcast(room);
    maybeResolvePendingRound(room);
  });
});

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
  console.log(`Multiplayer Game Room (${GAME_CATALOG.length} games, 2-${MAX_PLAYERS} players) running on http://localhost:${PORT}`);
});
