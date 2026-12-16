const socket = io();
let currentRoom = null;
let playerId = null;
let playerName = '';
let selectedCreateMode = 'duel';
let selectedCreateGoal = 5;
let selectedRematchGoal = 5;
let victoryModalDismissed = false;
let tourSteps = [];
let tourIndex = 0;

function saveSession(code, name) {
  try {
    sessionStorage.setItem('gameroom_session', JSON.stringify({ code, name }));
  } catch {}
}
function clearSession() {
  try {
    sessionStorage.removeItem('gameroom_session');
  } catch {}
}
function loadSession() {
  try {
    const raw = sessionStorage.getItem('gameroom_session');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(code, name) {
  try {
    sessionStorage.setItem('gameroom_session', JSON.stringify({ code, name }));
  } catch {}
}
function clearSession() {
  try {
    sessionStorage.removeItem('gameroom_session');
  } catch {}
}
function loadSession() {
  try {
    const raw = sessionStorage.getItem('gameroom_session');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
let countdownInterval = null;
let bombInterval = null;
let memoryTimer = null;
let reactionTimer = null;
let stopwatchInterval = null;
let lastRenderedStageKey = '';

const $ = id => document.getElementById(id);
const welcome = $('welcomeScreen');
const roomScreen = $('roomScreen');

function toast(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('show'), 2600);
}

function call(event, data = {}) {
  return new Promise(resolve =>
    socket.emit(event, data, result => resolve(result || { ok: false, error: 'Tidak ada respons dari server.' }))
  );
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function enterRoom(room, id, name) {
  currentRoom = room;
  playerId = id;
  playerName = name;
  saveSession(room.code, name);
  saveSession(room.code, name);
  welcome.classList.add('hidden');
  roomScreen.classList.remove('hidden');
  $('profileName').textContent = name;
  $('profileAvatar').textContent = name.charAt(0).toUpperCase();
  $('profileRole').textContent = room.mode === 'duel' ? '1 vs 1 Challenger' : 'Investigator account';
  if (!room.serverVersion || room.serverVersion < 8) {
    toast('⚠️ Server masih versi lama! Restart server (Ctrl+C lalu npm start) agar 128+ game aktif.');
  }
  renderRoom(room);
}

function updateVictoryBanner(room) {
  const banner = $('victoryBanner');
  const modal = $('victoryModal');
  if (room.status !== 'match_over' || !room.matchWinner) {
    banner.classList.add('hidden');
    modal.classList.add('hidden');
    victoryModalDismissed = false;
    return;
  }
  const w = room.matchWinner;
  const isMe = w.id === playerId;
  const titleText = isMe ? `👑 Kamu Juara Match!` : `👑 ${w.name} Menjuarai Match!`;
  const medals = ['🥇', '🥈', '🥉'];
  const podium =
    Array.isArray(w.standings) && w.standings.length > 2
      ? w.standings
          .slice(0, 3)
          .map((s, i) => `${medals[i] || `#${i + 1}`} ${s.name} (${s.score})`)
          .join(' · ')
      : `Menang ${w.score} — ${w.opponentScore} jenis game`;
  const subText = `${podium} · ${w.gamesPlayed} game dimainkan (First to ${w.targetScore} Game)`;
  banner.classList.remove('hidden');
  $('victoryTitle').textContent = titleText;
  $('victorySub').textContent = subText;

  $('victoryModalTitle').textContent = titleText;
  $('victoryModalSub').textContent = subText;
  selectedRematchGoal = room.targetScore;
  document.querySelectorAll('[data-rematch-goal]').forEach(b => {
    b.classList.toggle('active', Number(b.dataset.rematchGoal) === selectedRematchGoal);
  });
  if (!victoryModalDismissed) {
    modal.classList.remove('hidden');
  }
}

function updateCountdownBanner(room) {
  clearInterval(countdownInterval);
  const banner = $('nextBanner');
  if (!room.nextGameAt || !room.game?.ended || room.status === 'match_over') {
    banner.classList.add('hidden');
    return;
  }

  banner.classList.remove('hidden');
  const nextLabel =
    room.mode === 'duel'
      ? `${room.game.nextIcon || '🎮'} Game #${room.gameNumber + 1}: ${room.game.nextTitle}`
      : `📁 Kasus #${room.gameNumber + 1}: ${room.game.nextTitle}`;

  $('nextBannerTitle').textContent = `Game #${room.gameNumber} selesai!`;

  const tick = () => {
    const secs = Math.max(0, Math.ceil((room.nextGameAt - Date.now()) / 1000));
    $('nextBannerSub').textContent = `Otomatis lanjut ke ${nextLabel} dalam ${secs} detik…`;
    if (secs <= 0) clearInterval(countdownInterval);
  };
  tick();
  countdownInterval = setInterval(tick, 300);
}

function renderPlayersStrip(room) {
  const strip = $('playersStrip');
  const isDuel = room.mode === 'duel';

  if (isDuel && room.players.length === 2) {
    const [p1, p2] = room.players;
    const total1 = room.scores?.[p1.id] ?? 0;
    const total2 = room.scores?.[p2.id] ?? 0;
    const round1 = room.game?.roundScores?.[p1.id] ?? 0;
    const round2 = room.game?.roundScores?.[p2.id] ?? 0;
    const goalText = room.targetScore > 0 ? `First to ${room.targetScore} Game` : 'Endless ∞';
    const subText = room.game ? `Skor game ini ${round1}-${round2} · ${goalText}` : goalText;
    const renderStars = count => {
      if (!room.targetScore) return '';
      return `<span class="win-stars">${count}/${room.targetScore} game</span>`;
    };

    strip.innerHTML = `
      <div class="scoreboard">
        <div class="score-player ${p1.id === playerId ? 'me' : ''}">
          <span class="mini-avatar">${escapeHtml(p1.name[0].toUpperCase())}</span>
          <div><span>${escapeHtml(p1.name)}</span>${renderStars(total1)}</div>
          <i class="online-dot ${p1.online ? '' : 'offline'}"></i>
        </div>
        <div class="score-center">
          <div class="score-nums"><strong>${total1}</strong><span>VS</span><strong>${total2}</strong></div>
          <span class="score-sub">${escapeHtml(subText)}</span>
        </div>
        <div class="score-player right ${p2.id === playerId ? 'me' : ''}">
          <i class="online-dot ${p2.online ? '' : 'offline'}"></i>
          <div><span>${escapeHtml(p2.name)}</span>${renderStars(total2)}</div>
          <span class="mini-avatar">${escapeHtml(p2.name[0].toUpperCase())}</span>
        </div>
      </div>
    `;
    return;
  }

  if (isDuel && room.players.length >= 3) {
    const ranked = [...room.players].sort((a, b) => (room.scores?.[b.id] ?? 0) - (room.scores?.[a.id] ?? 0));
    const medals = ['🥇', '🥈', '🥉'];
    const goalLabel = room.targetScore > 0 ? `Target: ${room.targetScore} Game` : 'Endless ∞';
    strip.innerHTML = `
      <div class="multi-board">
        <div class="multi-meta"><span>${room.players.length}/${room.maxPlayers || 8} Pemain</span><span>${escapeHtml(goalLabel)}</span></div>
        <div class="multi-chips">
          ${ranked
            .map((p, idx) => {
              const total = room.scores?.[p.id] ?? 0;
              const rPts = room.game?.roundScores?.[p.id] ?? 0;
              const rank = medals[idx] || `#${idx + 1}`;
              return `<div class="rank-chip ${p.id === playerId ? 'me' : ''}">
                <span class="rank-pos">${rank}</span>
                <span class="rank-name">${escapeHtml(p.name)}</span>
                <strong class="rank-score">${total}${room.targetScore > 0 ? `/${room.targetScore}` : ''}</strong>
                ${room.game ? `<small class="rank-round">+${rPts}</small>` : ''}
                <i class="online-dot ${p.online ? '' : 'offline'}"></i>
              </div>`;
            })
            .join('')}
        </div>
      </div>
    `;
    return;
  }

  strip.innerHTML = room.players
    .map(
      p =>
        `<div class="player-chip"><span class="mini-avatar">${escapeHtml(p.name[0].toUpperCase())}</span>${escapeHtml(
          p.name
        )}${p.id === room.hostId ? ' · Host' : ''} <i class="online-dot ${p.online ? '' : 'offline'}" title="${
          p.online ? 'Online' : 'Offline'
        }"></i></div>`
    )
    .join('');
}

function startBombCountdown(deadline) {
  clearInterval(bombInterval);
  const tick = () => {
    const label = $('bombTimerText');
    const bar = $('bombTimerBar');
    if (!label || !bar) return clearInterval(bombInterval);
    const msLeft = Math.max(0, deadline - Date.now());
    const secs = (msLeft / 1000).toFixed(1);
    label.textContent = `💣 ${secs}s`;
    bar.style.width = `${Math.min(100, (msLeft / 10000) * 100)}%`;
    if (msLeft <= 3500) bar.classList.add('danger');
    else bar.classList.remove('danger');
    if (msLeft <= 0) clearInterval(bombInterval);
  };
  tick();
  bombInterval = setInterval(tick, 100);
}

function renderDuelStage(room) {
  const stageEl = $('duelStage');
  const g = room.game;
  if (room.mode !== 'duel' || !g || g.ended) {
    clearInterval(bombInterval);
    clearTimeout(memoryTimer);
    clearTimeout(reactionTimer);
    clearInterval(stopwatchInterval);
    stageEl.classList.add('hidden');
    lastRenderedStageKey = '';
    return;
  }

  stageEl.classList.remove('hidden');
  const submittedCount = (g.submittedIds || []).length;
  const requiredCount = g.requiredSubmissions || room.players.length;
  const skipRequired = g.skipRequired || 2;
  const hasSubmitted = (g.submittedIds || []).includes(playerId);

  const stageKey = JSON.stringify({
    gameNumber: g.gameNumber,
    type: g.type,
    engine: g.engine,
    round: g.round,
    roundResolved: g.roundResolved,
    hasSubmitted,
    submittedCount,
    requiredCount,
    hint: g.stage?.hint,
    skipVotes: g.skipVotes?.length || 0,
    skipRequired,
    lastRoundSummary: g.lastRoundSummary,
    clueLevel: g.stage?.clueLevel,
    currentWord: g.stage?.currentWord,
    turnPlayerId: g.stage?.turnPlayerId
  });
  if (stageKey === lastRenderedStageKey) return;
  lastRenderedStageKey = stageKey;

  clearInterval(bombInterval);
  clearTimeout(memoryTimer);
  clearTimeout(reactionTimer);
  clearInterval(stopwatchInterval);

  const statusLine = g.roundResolved
    ? `<div class="stage-result">${escapeHtml(g.lastRoundSummary || 'Menyiapkan ronde berikutnya...')}</div>`
    : hasSubmitted
      ? `<div class="stage-waiting">✓ Pilihanmu terkunci (${submittedCount}/${requiredCount} pemain sudah memilih…)</div>`
      : submittedCount > 0
        ? `<div class="stage-waiting ready">⚡ ${submittedCount}/${requiredCount} pemain sudah memilih! Giliranmu sekarang.</div>`
        : '';

  let bodyHtml = '';
  const engine = g.engine;

  if (engine === 'choice' && g.stage) {
    const s = g.stage;
    const isMemory = s.visualType === 'memory';
    const msLeft = isMemory ? Math.max(0, (s.revealUntil || 0) - Date.now()) : 0;
    const memorizing = isMemory && msLeft > 0 && !g.roundResolved;

    let visualHtml = '';
    if (s.visualType === 'image' && s.imageUrl) {
      visualHtml = `<div class="flag-display"><img src="${escapeHtml(s.imageUrl)}" alt="Gambar Soal" loading="eager"></div>`;
    } else if (s.visualType === 'meal' && s.imageUrl) {
      visualHtml = `<div class="meal-row"><img class="meal-thumb" src="${escapeHtml(s.imageUrl)}" alt="${escapeHtml(s.dishName || '')}" loading="eager"><div><div class="stage-prompt" style="margin-bottom:2px"><strong>${escapeHtml(s.dishName || '')}</strong></div><small style="color:#a5a5a5;font-size:11px">${escapeHtml(s.question)}</small></div></div>`;
    } else if (s.visualType === 'color' && s.hex) {
      visualHtml = `<div class="color-swatch" style="background:${escapeHtml(s.hex)}"><span>${escapeHtml(s.hex)}</span></div>`;
    } else if (s.visualType === 'stroop' && s.stroopWord) {
      visualHtml = `<div class="stroop-box" style="color:${escapeHtml(s.stroopHex)}">${escapeHtml(s.stroopWord)}</div>`;
    } else if (s.visualType === 'grid' && s.emojiGrid) {
      visualHtml = `<div class="emoji-grid-box">${escapeHtml(s.emojiGrid).replace(/\n/g, '<br>')}</div>`;
    } else if (s.visualType === 'memory') {
      visualHtml = `<div class="emoji-display" id="memorySeqBox">${memorizing || g.roundResolved ? escapeHtml((s.sequence || []).join(' ')) : '❓ ❓ ❓ ❓ ❓'}</div>`;
    } else if (s.visualType === 'deduction' && Array.isArray(s.clues)) {
      visualHtml = `<ul class="deduction-clues">${s.clues.map(c => `<li>${escapeHtml(c)}</li>`).join('')}</ul>`;
    }

    const promptHtml =
      s.visualType === 'meal'
        ? ''
        : `<div class="stage-prompt" id="memoryPrompt">${memorizing ? 'Hafalkan urutan di atas (3,5 detik)…' : escapeHtml(s.question)}</div>`;

    const gridClass = s.options.length === 3 ? 'options-grid three' : 'options-grid';
    bodyHtml = `
      <div class="stage-meta-row">
        <span class="meta-tag">${escapeHtml(s.category || g.title)}</span>
        <span class="meta-tag source">🌍 ${escapeHtml(s.source || 'Live Dataset')}</span>
      </div>
      ${s.visualType === 'deduction' ? promptHtml + visualHtml : visualHtml + promptHtml}
      <div class="${gridClass}">
        ${s.options
          .map((opt, idx) => {
            const isCorrect = g.roundResolved && s.correctIndex === idx;
            return `<button type="button" class="opt-btn ${isMemory ? 'memory-opt' : ''} ${isCorrect ? 'correct' : ''}" data-duel-action="choice" data-value="${idx}" ${
              memorizing || hasSubmitted || g.roundResolved ? 'disabled' : ''
            }><span>${String.fromCharCode(65 + idx)}</span>${escapeHtml(opt)}</button>`;
          })
          .join('')}
      </div>
      ${statusLine}
    `;
  } else if (engine === 'truefalse' && g.stage) {
    bodyHtml = `
      <div class="stage-meta-row">
        <span class="meta-tag">${escapeHtml(g.stage.category)}</span>
        <span class="meta-tag source">🌍 ${escapeHtml(g.stage.source)}</span>
      </div>
      <div class="stage-prompt">"${escapeHtml(g.stage.statement)}"</div>
      <div class="options-grid">
        <button type="button" class="opt-btn tf-btn ${g.roundResolved && g.stage.correctAnswer === true ? 'correct' : ''}" data-duel-action="truefalse" data-value="true" ${
          hasSubmitted || g.roundResolved ? 'disabled' : ''
        }><span>✓</span> BENAR</button>
        <button type="button" class="opt-btn tf-btn ${g.roundResolved && g.stage.correctAnswer === false ? 'correct' : ''}" data-duel-action="truefalse" data-value="false" ${
          hasSubmitted || g.roundResolved ? 'disabled' : ''
        }><span>✕</span> SALAH / HOAKS</button>
      </div>
      ${statusLine}
    `;
  } else if (engine === 'text' && g.stage) {
    const s = g.stage;
    let extraVisual = '';
    if (s.visualType === 'emoji' && s.emoji) {
      extraVisual = `<div class="stage-meta-row"><span class="meta-tag">Kategori: ${escapeHtml(s.category)}</span></div><div class="emoji-display">${escapeHtml(s.emoji)}</div>`;
    } else if (s.visualType === 'who' && Array.isArray(s.clues)) {
      extraVisual = `<div class="stage-meta-row"><span class="meta-tag">Kategori: ${escapeHtml(s.category)}</span><span class="meta-tag source">Petunjuk ${s.clueLevel}/3 · +1 poin</span></div><ul class="deduction-clues">${s.clues.map((c, i) => `<li><strong>Petunjuk #${i + 1}:</strong> ${escapeHtml(c)}</li>`).join('')}</ul>`;
    } else {
      extraVisual = `<div class="stage-prompt">${escapeHtml(s.prompt).replace(/\n/g, '<br>')}</div>`;
    }
    bodyHtml = `
      ${extraVisual}
      ${s.hint ? `<div class="stage-hint">💡 Petunjuk: ${escapeHtml(s.hint)}</div>` : ''}
      ${
        g.roundResolved
          ? statusLine
          : `
        <form class="stage-inline-form" id="quickGuessForm">
          <input id="quickGuessInput" type="text" placeholder="Ketik jawaban cepat di sini (atau di chat)..." autocomplete="off" maxlength="140">
          <button type="submit" class="primary-btn compact">Jawab</button>
        </form>
        <div class="stage-actions-row">
          ${s.hintAvailable !== false && s.visualType !== 'who' ? `<button type="button" class="chip-btn" id="hintBtn" ${s.hintAvailable ? '' : 'disabled'}>💡 Petunjuk</button>` : ''}
          <button type="button" class="chip-btn" id="skipBtn" ${(g.skipVotes || []).includes(playerId) ? 'disabled' : ''}>⏭️ Lewati (${(g.skipVotes || []).length}/${skipRequired})</button>
        </div>
      `
      }
    `;
  } else if (engine === 'math' && g.stage) {
    bodyHtml = `
      <div class="stage-meta-row"><span class="meta-tag">${escapeHtml(g.stage.category)} · Generator ∞</span></div>
      <div class="stage-prompt math-prompt">${escapeHtml(g.stage.prompt)}</div>
      ${
        g.roundResolved
          ? statusLine
          : `
        <form class="stage-inline-form" id="quickGuessForm">
          <input id="quickGuessInput" type="number" step="any" placeholder="Ketik angka hasil..." autocomplete="off">
          <button type="submit" class="primary-btn compact">Kirim</button>
        </form>
        <div class="stage-actions-row">
          <button type="button" class="chip-btn" id="skipBtn" ${(g.skipVotes || []).includes(playerId) ? 'disabled' : ''}>⏭️ Lewati (${(g.skipVotes || []).length}/${skipRequired})</button>
        </div>
      `
      }
    `;
  } else if (engine === 'rps' && g.stage) {
    bodyHtml = `
      <div class="stage-prompt">Pilih gerakanmu secara rahasia!</div>
      <div class="rps-grid">
        ${g.stage.choices
          .map(
            c => `
          <button type="button" class="rps-btn" data-duel-action="rps" data-value="${c.id}" ${
            hasSubmitted || g.roundResolved ? 'disabled' : ''
          }>
            <span class="rps-emoji">${c.emoji}</span>
            <strong>${c.label}</strong>
          </button>
        `
          )
          .join('')}
      </div>
      ${statusLine}
    `;
  } else if (engine === 'estimate' && g.stage) {
    bodyHtml = `
      <div class="stage-prompt">${escapeHtml(g.stage.prompt)}</div>
      ${
        g.roundResolved
          ? statusLine
          : `
        <form class="stage-inline-form" id="estimateForm">
          <input id="estimateInput" type="number" min="${g.stage.min}" max="${g.stage.max}" placeholder="Angka (${g.stage.min} - ${g.stage.max})" ${
            hasSubmitted ? 'disabled' : ''
          } required>
          <button type="submit" class="primary-btn compact" ${hasSubmitted ? 'disabled' : ''}>Kunci Angka</button>
        </form>
        ${statusLine}
      `
      }
    `;
  } else if (engine === 'wordchain' && g.stage) {
    const myTurn = g.stage.turnPlayerId === playerId;
    const turnPlayer = room.players.find(p => p.id === g.stage.turnPlayerId);
    bodyHtml = `
      <div class="bomb-bar-wrap">
        <div class="bomb-bar-head">
          <span class="turn-pill ${myTurn ? 'mine' : ''}">${
            myTurn ? '⚡ GILIRANMU! Ketik cepat!' : `⏳ Giliran ${escapeHtml(turnPlayer?.name || 'Lawan')}…`
          }</span>
          <strong id="bombTimerText">💣 10.0s</strong>
        </div>
        <div class="bomb-track"><div class="bomb-fill" id="bombTimerBar"></div></div>
      </div>
      <div class="chain-row">
        ${(g.stage.chainHistory || []).map(w => `<span class="chain-word">${escapeHtml(w)}</span>`).join('<span class="chain-arrow">→</span>')}
        <span class="chain-next">Awali huruf: <strong>${escapeHtml(g.stage.requiredLetter)}</strong></span>
      </div>
      ${
        g.roundResolved
          ? statusLine
          : `
        <form class="stage-inline-form" id="wordChainForm">
          <input id="wordChainInput" type="text" placeholder="${
            myTurn ? `Kata berawalan "${g.stage.requiredLetter}"...` : 'Menunggu giliran pemain lain...'
          }" autocomplete="off" maxlength="40" ${myTurn ? '' : 'disabled'}>
          <button type="submit" class="primary-btn compact" ${myTurn ? '' : 'disabled'}>Lempar Bom 💣</button>
        </form>
      `
      }
    `;
  } else if (engine === 'stopwatch' && g.stage) {
    bodyHtml = `
      <div class="stage-prompt">Target: tekan <strong>STOP!</strong> tepat di <strong>${g.stage.targetSec.toFixed(2)} detik</strong> (timer tersembunyi setelah 1 detik)!</div>
      <div class="skill-panel">
        <div class="stopwatch-readout" id="stopwatchDisplay">0.00s</div>
        <button type="button" class="primary-btn skill-btn" id="stopwatchStopBtn" ${hasSubmitted || g.roundResolved ? 'disabled' : ''}>⏹ STOP SEKARANG!</button>
      </div>
      ${statusLine}
    `;
  } else if (engine === 'reaction' && g.stage) {
    const isGreen = Date.now() >= (g.stage.greenAt || 0);
    bodyHtml = `
      <div class="stage-prompt">Tunggu kotak berubah <strong>HIJAU</strong> lalu klik secepat kilat! (Klik saat merah = curi start!)</div>
      <button type="button" class="reaction-pad ${isGreen ? 'go' : 'wait'}" id="reactionBtn" ${hasSubmitted || g.roundResolved ? 'disabled' : ''}>
        ${isGreen ? '🟢 KLIK SEKARANG!' : '🔴 TUNGGU HIJAU…'}
      </button>
      ${statusLine}
    `;
  }

  stageEl.innerHTML = `
    <div class="stage-header">
      <span class="stage-badge">${escapeHtml(g.icon || '🎮')} GAME #${g.gameNumber} · ${escapeHtml(g.title)}</span>
      <span class="stage-round">Ronde ${g.round}/${g.totalRounds}</span>
    </div>
    ${bodyHtml}
  `;

  if (engine === 'wordchain' && g.stage?.turnDeadline && !g.roundResolved) {
    startBombCountdown(g.stage.turnDeadline);
    if (g.stage.turnPlayerId === playerId) setTimeout(() => $('wordChainInput')?.focus(), 30);
  }

  if (engine === 'choice' && g.stage?.visualType === 'memory' && g.stage?.revealUntil && !g.roundResolved) {
    const msLeft = g.stage.revealUntil - Date.now();
    if (msLeft > 0) {
      memoryTimer = setTimeout(() => {
        const seqBox = $('memorySeqBox');
        const memPrompt = $('memoryPrompt');
        if (seqBox) seqBox.textContent = '❓ ❓ ❓ ❓ ❓';
        if (memPrompt) memPrompt.textContent = g.stage.question;
        if (!hasSubmitted) stageEl.querySelectorAll('.memory-opt').forEach(b => (b.disabled = false));
      }, msLeft);
    }
  }

  if (engine === 'stopwatch' && g.stage?.startedAt && !g.roundResolved) {
    const disp = $('stopwatchDisplay');
    const tickSw = () => {
      if (!disp) return clearInterval(stopwatchInterval);
      const sec = (Date.now() - g.stage.startedAt) / 1000;
      disp.textContent = sec <= 1.2 ? `${sec.toFixed(2)}s` : '?.?? s';
    };
    tickSw();
    stopwatchInterval = setInterval(tickSw, 60);
    const stopBtn = $('stopwatchStopBtn');
    if (stopBtn) {
      stopBtn.addEventListener('click', async () => {
        const r = await call('duel:action', { action: 'stop' });
        if (!r.ok) toast(r.error);
      });
    }
  }

  if (engine === 'reaction' && g.stage?.greenAt && !g.roundResolved) {
    const pad = $('reactionBtn');
    const msUntilGreen = g.stage.greenAt - Date.now();
    if (msUntilGreen > 0 && pad) {
      reactionTimer = setTimeout(() => {
        pad.classList.remove('wait');
        pad.classList.add('go');
        pad.textContent = '🟢 KLIK SEKARANG!';
      }, msUntilGreen);
    }
    if (pad) {
      pad.addEventListener('click', async () => {
        const r = await call('duel:action', { action: 'react' });
        if (!r.ok) toast(r.error);
      });
    }
  }

  // Wire up interactive stage handlers
  stageEl.querySelectorAll('[data-duel-action]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const action = btn.dataset.duelAction;
      let val = btn.dataset.value;
      if (action === 'truefalse') val = val === 'true';
      else if (action !== 'rps') val = Number(val);
      const r = await call('duel:action', { action, value: val });
      if (!r.ok) toast(r.error);
    });
  });

  const quickForm = $('quickGuessForm');
  if (quickForm) {
    quickForm.addEventListener('submit', async e => {
      e.preventDefault();
      const input = $('quickGuessInput');
      const val = input.value.trim();
      if (!val) return;
      const r = await call('duel:action', { action: 'guess', value: val });
      if (r.ok) input.value = '';
      else toast(r.error);
    });
  }

  const chainForm = $('wordChainForm');
  if (chainForm) {
    chainForm.addEventListener('submit', async e => {
      e.preventDefault();
      const input = $('wordChainInput');
      const val = input.value.trim();
      if (!val) return;
      const r = await call('duel:action', { action: 'chain', value: val });
      if (r.ok) input.value = '';
      else toast(r.error);
    });
  }

  const hintBtn = $('hintBtn');
  if (hintBtn) {
    hintBtn.addEventListener('click', async () => {
      const r = await call('duel:action', { action: 'hint' });
      if (!r.ok) toast(r.error);
    });
  }

  const skipBtn = $('skipBtn');
  if (skipBtn) {
    skipBtn.addEventListener('click', async () => {
      const r = await call('duel:action', { action: 'skip' });
      if (!r.ok) toast(r.error);
    });
  }

  const estForm = $('estimateForm');
  if (estForm) {
    estForm.addEventListener('submit', async e => {
      e.preventDefault();
      const input = $('estimateInput');
      const val = input.value.trim();
      if (!val) return;
      const r = await call('duel:action', { action: 'estimate', value: Number(val) });
      if (!r.ok) toast(r.error);
    });
  }
}

function renderSuspectModal(room) {
  const container = $('modalSuspects');
  const suspects = room.game?.suspects || [];
  container.innerHTML = suspects
    .map(
      s => `<button type="button" data-pick="${escapeHtml(s.name)}">${escapeHtml(s.name)} <span>${escapeHtml(s.role)}</span></button>`
    )
    .join('');

  container.querySelectorAll('[data-pick]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const r = await call('game:accuse', { suspect: btn.dataset.pick });
      $('confirmModal').classList.add('hidden');
      if (!r.ok) toast(r.error);
    });
  });
}

function renderRoom(room) {
  currentRoom = room;
  const isHost = room.hostId === playerId;
  const isDuel = room.mode === 'duel';

  $('roomCodeDisplay').textContent = room.code;
  $('bigCode').textContent = room.code;
  $('shareBtn').disabled = false;
  $('topTitle').innerHTML = `${isDuel ? '⚔️ 1 vs 1 Duel Room' : '🔍 Detective Room'} <span class="chevron">⌄</span>`;

  $('roomStatus').textContent =
    room.status === 'lobby'
      ? 'WAITING FOR PLAYER'
      : room.status === 'match_over'
        ? 'MATCH COMPLETE · CHAMPION CROWNED'
        : room.status === 'transition'
          ? 'NEXT GAME STARTING SOON'
          : isDuel
            ? `1 VS 1 · GAME #${room.gameNumber}`
            : `INVESTIGATION · CASE #${room.gameNumber}`;

  if (room.game) {
    $('caseTitle').textContent = isDuel ? `${room.game.icon || '🎮'} ${room.game.title}` : room.game.title;
    $('caseSubtitle').textContent = room.game.subtitle;
  } else {
    $('caseTitle').textContent = isDuel ? '1 vs 1 Duel Arena' : 'Detective Investigation Room';
    $('caseSubtitle').textContent = isDuel
      ? '10 game variatif + Live Quiz API · Siap adu cepat & strategi.'
      : 'Undang temanmu untuk memecahkan kasus misteri bersama.';
  }

  // Lobby overlay (supports 2 to 8 players!)
  const maxP = room.maxPlayers || 8;
  const ready = room.players.length >= 2;
  $('lobbyOverlay').classList.toggle('hidden', !!room.game);
  $('lobbyIcon').textContent = isDuel ? '⚔️' : '◈';
  $('lobbyEyebrow').textContent = isDuel ? `MULTIPLAYER ARENA (${room.players.length}/${maxP} PEMAIN)` : `CO-OP INVESTIGATION (${room.players.length}/${maxP} DETECTIVE)`;
  $('lobbyHeading').textContent = ready
    ? isHost
      ? `${room.players.length} pemain siap bermain!`
      : `Menunggu host memulai (${room.players.length}/${maxP})…`
    : `Waiting for players (${room.players.length}/${maxP}).`;
  const totalGames = room.totalCatalogGames || 128;
  $('lobbyDesc').textContent = isDuel
    ? `${totalGames} jenis game acak + puluhan ribu soal live (2–8 pemain)! ${
        room.targetScore > 0 ? `Pemain pertama menang ${room.targetScore} jenis game langsung jadi juara!` : 'Mode Endless tanpa batas.'
      }`
    : 'Pecahkan 4 kasus misteri beruntun bersama timmu (2–8 pemain).';

  const lobbyPlayersEl = $('lobbyPlayers');
  if (lobbyPlayersEl) {
    lobbyPlayersEl.innerHTML = room.players
      .map(
        p =>
          `<span class="lobby-player-pill">${escapeHtml(p.name)}${p.id === room.hostId ? ' ★' : ''}</span>`
      )
      .join('');
  }

  const lobbyConfig = $('lobbyConfig');
  lobbyConfig.classList.toggle('hidden', !isHost || !!room.game);
  lobbyConfig.querySelectorAll('[data-lobby-mode]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lobbyMode === room.mode);
  });
  $('lobbyGoalPicker').classList.toggle('hidden', !isDuel);
  $('lobbyCustomGoalWrap').classList.toggle('hidden', !isDuel);
  const presetGoals = [0, 3, 5, 10];
  lobbyConfig.querySelectorAll('[data-lobby-goal]').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.lobbyGoal) === room.targetScore);
  });
  const lobbyCustomInput = $('lobbyCustomGoal');
  if (lobbyCustomInput && document.activeElement !== lobbyCustomInput) {
    lobbyCustomInput.value = !presetGoals.includes(room.targetScore) && room.targetScore > 0 ? room.targetScore : '';
  }

  $('startBtn').disabled = !ready || !isHost || room.status !== 'lobby';
  $('startBtn').textContent = !ready
    ? `Menunggu minimal 2 pemain (${room.players.length}/${maxP})…`
    : isHost
      ? isDuel
        ? `Start Match (${room.players.length}/${maxP} pemain) →`
        : `Start Investigation (${room.players.length}/${maxP}) →`
      : `Menunggu host memulai (${room.players.length}/${maxP})…`;

  // Detective tools visibility
  const detTools = $('detectiveToolsRow');
  detTools.classList.toggle('hidden', isDuel);
  $('clueBtn').disabled = isDuel || !room.game || room.game.ended;
  $('accuseBtn').disabled = isDuel || !room.game || room.game.ended;

  renderPlayersStrip(room);
  updateVictoryBanner(room);
  updateCountdownBanner(room);
  renderDuelStage(room);
  if (!isDuel && room.game) renderSuspectModal(room);
  renderMessages(room.messages);
}

function renderMessages(messages) {
  const feed = $('chatFeed');
  const wasBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 120;
  if (!messages.length) {
    feed.innerHTML =
      '<div class="empty-chat"><div class="empty-icon">◈</div><h2>Your room is ready.</h2><p>Bagikan kode room kepada temanmu. Game Master akan memandu permainan setelah kedua pemain bergabung.</p></div>';
    return;
  }
  feed.innerHTML = messages
    .map(m => {
      const user = m.kind === 'player';
      const mine = m.playerId === playerId;
      const time = new Date(m.time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      return `<article class="message ${user && mine ? 'user' : ''} ${m.kind}"><div class="message-avatar">${
        user ? escapeHtml((m.name || '?')[0].toUpperCase()) : '◈'
      }</div><div class="message-body"><div class="message-head"><strong>${escapeHtml(
        user ? (mine ? 'You' : m.name) : 'Game Master'
      )}</strong><time>${time}</time></div><div class="message-text">${escapeHtml(m.text).replace(/\n/g, '<br>')}</div></div></article>`;
    })
    .join('');
  if (wasBottom || messages.length < 4) feed.scrollTop = feed.scrollHeight;
}

// --- Event Listeners ---
document.querySelectorAll('#createModePicker .mode-pill').forEach(btn => {
  btn.addEventListener('click', () => {
    selectedCreateMode = btn.dataset.mode;
    document.querySelectorAll('#createModePicker .mode-pill').forEach(b => b.classList.toggle('active', b === btn));
    $('createTargetWrap').classList.toggle('hidden', selectedCreateMode !== 'duel');
  });
});

document.querySelectorAll('#createGoalPicker .goal-pill').forEach(btn => {
  btn.addEventListener('click', () => {
    selectedCreateGoal = Number(btn.dataset.goal);
    $('createCustomGoal').value = '';
    document.querySelectorAll('#createGoalPicker .goal-pill').forEach(b => b.classList.toggle('active', b === btn));
  });
});

$('createCustomGoal').addEventListener('input', e => {
  const n = parseInt(e.target.value, 10);
  if (Number.isInteger(n) && n >= 1 && n <= 999) {
    selectedCreateGoal = n;
    document.querySelectorAll('#createGoalPicker .goal-pill').forEach(b => b.classList.remove('active'));
  }
});

document.querySelectorAll('[data-lobby-mode]').forEach(btn => {
  btn.addEventListener('click', async () => {
    const r = await call('room:set-config', { mode: btn.dataset.lobbyMode });
    if (!r.ok) toast(r.error);
  });
});

document.querySelectorAll('[data-lobby-goal]').forEach(btn => {
  btn.addEventListener('click', async () => {
    $('lobbyCustomGoal').value = '';
    const r = await call('room:set-config', { targetScore: Number(btn.dataset.lobbyGoal) });
    if (!r.ok) toast(r.error);
  });
});

async function applyCustomLobbyGoal() {
  const n = parseInt($('lobbyCustomGoal').value, 10);
  if (!Number.isInteger(n) || n < 1 || n > 999) {
    return toast('Masukkan angka target antara 1 sampai 999.');
  }
  const r = await call('room:set-config', { targetScore: n });
  if (r.ok) toast(`Target diubah ke First to ${n} Game!`);
  else toast(r.error);
}
$('applyLobbyGoal').addEventListener('click', applyCustomLobbyGoal);
$('lobbyCustomGoal').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    applyCustomLobbyGoal();
  }
});

async function createRoom() {
  const name = $('createName').value.trim() || 'Player 1';
  const result = await call('room:create', { name, mode: selectedCreateMode, targetScore: selectedCreateGoal });
  if (!result.ok) return toast(result.error);
  enterRoom(result.room, result.playerId, name);
}

async function joinRoom() {
  const name = $('joinName').value.trim() || 'Player 2';
  const code = $('roomCode').value.trim().toUpperCase();
  if (!code) return toast('Masukkan room code terlebih dahulu.');
  const result = await call('room:join', { name, code });
  if (!result.ok) return toast(result.error);
  enterRoom(result.room, result.playerId, name);
}

function leaveCurrentRoom() {
  if (currentRoom) {
    socket.emit('room:leave');
  }
  clearSession();
  clearInterval(countdownInterval);
  clearInterval(bombInterval);
  clearTimeout(memoryTimer);
  clearTimeout(reactionTimer);
  clearInterval(stopwatchInterval);
  currentRoom = null;
  playerId = null;
  lastRenderedStageKey = '';
  $('victoryModal').classList.add('hidden');
  roomScreen.classList.add('hidden');
  welcome.classList.remove('hidden');
  $('sidebar').classList.remove('open');
}

$('createBtn').addEventListener('click', createRoom);
$('joinBtn').addEventListener('click', joinRoom);
$('newRoomBtn').addEventListener('click', leaveCurrentRoom);
$('closeLobbyBtn').addEventListener('click', leaveCurrentRoom);

$('roomCode').addEventListener('input', e => {
  e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
});

$('startBtn').addEventListener('click', async () => {
  const r = await call('game:start');
  if (!r.ok) toast(r.error);
});

$('nextNowBtn').addEventListener('click', async () => {
  const r = await call('game:next-now');
  if (!r.ok) toast(r.error);
});

$('rematchBtn').addEventListener('click', async () => {
  const r = await call('game:rematch', { targetScore: selectedRematchGoal });
  if (!r.ok) toast(r.error);
});

$('victoryRematchBtn').addEventListener('click', async () => {
  const r = await call('game:rematch', { targetScore: selectedRematchGoal });
  if (!r.ok) toast(r.error);
});

$('closeVictoryModal').addEventListener('click', () => {
  victoryModalDismissed = true;
  $('victoryModal').classList.add('hidden');
});

document.querySelectorAll('[data-rematch-goal]').forEach(btn => {
  btn.addEventListener('click', () => {
    selectedRematchGoal = Number(btn.dataset.rematchGoal);
    $('rematchCustomGoal').value = '';
    document.querySelectorAll('[data-rematch-goal]').forEach(b => b.classList.toggle('active', b === btn));
  });
});

$('rematchCustomGoal').addEventListener('input', e => {
  const n = parseInt(e.target.value, 10);
  if (Number.isInteger(n) && n >= 1 && n <= 999) {
    selectedRematchGoal = n;
    document.querySelectorAll('[data-rematch-goal]').forEach(b => b.classList.remove('active'));
  }
});

$('chatForm').addEventListener('submit', async e => {
  e.preventDefault();
  const input = $('chatInput');
  const text = input.value.trim();
  if (!text) return;
  const r = await call('chat:send', { text });
  if (r.ok) {
    input.value = '';
    input.style.height = 'auto';
  } else toast(r.error);
});

$('chatInput').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    $('chatForm').requestSubmit();
  }
});

$('chatInput').addEventListener('input', e => {
  e.target.style.height = 'auto';
  e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
});

$('clueBtn').addEventListener('click', async () => {
  const r = await call('game:request-clue');
  if (!r.ok) toast(r.error);
});

$('accuseBtn').addEventListener('click', () => $('confirmModal').classList.remove('hidden'));

async function copyCode() {
  if (!currentRoom) return;
  try {
    await navigator.clipboard.writeText(currentRoom.code);
    toast('Room code berhasil disalin!');
  } catch {
    toast(`Room code: ${currentRoom.code}`);
  }
}
async function shareInviteLink() {
  if (!currentRoom) return;
  const inviteUrl = `${window.location.origin}/?room=${currentRoom.code}`;
  try {
    await navigator.clipboard.writeText(inviteUrl);
    toast(`Link undangan disalin! (${currentRoom.code})`);
  } catch {
    copyCode();
  }
}
$('copyCode').addEventListener('click', copyCode);
$('copyCode2').addEventListener('click', copyCode);
$('shareBtn').addEventListener('click', shareInviteLink);

$('closePrivate').addEventListener('click', () => $('privateModal').classList.add('hidden'));
$('ackPrivate').addEventListener('click', () => $('privateModal').classList.add('hidden'));
$('closeConfirm').addEventListener('click', () => $('confirmModal').classList.add('hidden'));
$('openSidebar').addEventListener('click', () => $('sidebar').classList.add('open'));
$('closeSidebar').addEventListener('click', () => $('sidebar').classList.remove('open'));

// --- Interactive Spotlight Guided Tour (?) ---
function isVisibleEl(el) {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
}

function buildTourSteps() {
  const inWelcome = !welcome.classList.contains('hidden');
  const candidates = inWelcome
    ? [
        {
          selector: '#createModePicker',
          icon: '⚔️',
          title: '1. Pilih Mode Permainan',
          body: 'Klik ⚔️ 1 vs 1 Duel untuk tanding 11 game acak + Live API, atau 🔍 Detective Co-op untuk memecahkan 4 kasus misteri bersama.'
        },
        {
          selector: '#createGoalPicker',
          icon: '🏆',
          title: '2. Pilih Target Skor (First to)',
          body: 'Klik First to 3, First to 5, atau First to 10 agar otomatis menang begitu skor mencapai target! Atau pilih Endless ∞ untuk main terus.'
        },
        {
          selector: '#createBtn',
          icon: '✨',
          title: '3. Buat Room Privat',
          body: 'Isi namamu di atas lalu klik tombol Create room → ini untuk membuat room baru dan mendapatkan kode 6 huruf.'
        },
        {
          selector: '#roomCode',
          icon: '🔑',
          title: '4. Gabung ke Room Teman',
          body: 'Kalau temanmu yang buat room, cukup ketik kode 6 huruf dari dia di kolom ini lalu tekan Join room →!'
        },
        {
          selector: '#helpBtn',
          icon: '💡',
          title: '5. Panduan Kapan Saja',
          body: 'Tombol ? ini juga bisa diklik saat sudah masuk ke dalam room untuk melihat panduan scoreboard, panel game, & chat!'
        }
      ]
    : [
        {
          selector: isVisibleEl($('bigCode')) ? '#bigCode' : '#copyCode',
          icon: '🔑',
          title: '1. Salin & Bagikan Kode Room',
          body: 'Bagikan kode 6 huruf ini ke temanmu supaya dia bisa gabung ke room yang sama dari HP atau laptopnya.'
        },
        {
          selector: isVisibleEl($('lobbyConfig')) ? '#lobbyConfig' : '#playersStrip',
          icon: '🏆',
          title: isVisibleEl($('lobbyConfig')) ? '2. Atur Mode & Target Skor' : '2. Scoreboard & Target Live',
          body: isVisibleEl($('lobbyConfig'))
            ? 'Host bisa ganti mode & target First to 3 / 5 / 10 / Endless di sini sebelum memulai permainan!'
            : 'Pantau skor 1 vs 1 dan progres target poin secara real-time di sini. Begitu mencapai target, pemenang langsung diumumkan!'
        },
        {
          selector: isVisibleEl($('startBtn')) ? '#startBtn' : isVisibleEl($('duelStage')) ? '#duelStage' : '#detectiveToolsRow',
          icon: '🎮',
          title: isVisibleEl($('startBtn')) ? '3. Mulai Pertandingan!' : '3. Panel Aksi Game',
          body: isVisibleEl($('startBtn'))
            ? 'Begitu pemain ke-2 bergabung, tombol ini aktif. Klik untuk langsung memulai 11 game variatif secara acak!'
            : 'Semua aksi game (pilih jawaban kuis, tebak bendera, suit rahasia, atau lempar bom kata 10 detik) dilakukan langsung di panel ini.'
        },
        {
          selector: '#chatForm',
          icon: '💬',
          title: '4. Chat & Jawab Cepat',
          body: 'Selain untuk ngobrol, kamu juga bisa mengetik jawaban Tebak Kata, Tebak Emoji, Hitung Cepat, & Bom Kata langsung di sini lalu tekan Enter!'
        }
      ];

  return candidates.filter(step => isVisibleEl(document.querySelector(step.selector)));
}

function positionTourStep() {
  if (!tourSteps.length) return closeTour();
  const step = tourSteps[tourIndex];
  const target = document.querySelector(step.selector);
  if (!target) return closeTour();

  target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });

  const place = () => {
    const rect = target.getBoundingClientRect();
    const pad = 8;
    const spot = $('tourSpotlight');
    spot.style.top = `${Math.max(6, rect.top - pad)}px`;
    spot.style.left = `${Math.max(6, rect.left - pad)}px`;
    spot.style.width = `${rect.width + pad * 2}px`;
    spot.style.height = `${rect.height + pad * 2}px`;

    const card = $('tourCard');
    const cardW = Math.min(350, window.innerWidth - 28);
    card.style.width = `${cardW}px`;
    const cardH = card.offsetHeight || 220;

    let top = rect.bottom + 18;
    let pointerAbove = true;
    if (top + cardH > window.innerHeight - 16) {
      top = Math.max(14, rect.top - cardH - 18);
      pointerAbove = false;
    }
    let left = rect.left + rect.width / 2 - cardW / 2;
    left = Math.max(14, Math.min(window.innerWidth - cardW - 14, left));

    card.style.top = `${top}px`;
    card.style.left = `${left}px`;

    const ptr = $('tourPointer');
    ptr.textContent = pointerAbove ? '👇' : '👆';
    ptr.classList.toggle('bottom', !pointerAbove);
  };

  $('tourStepBadge').textContent = `LANGKAH ${tourIndex + 1} / ${tourSteps.length}`;
  $('tourIcon').textContent = step.icon;
  $('tourTitle').textContent = step.title;
  $('tourBody').textContent = step.body;
  $('tourPrev').disabled = tourIndex === 0;
  $('tourNext').textContent = tourIndex === tourSteps.length - 1 ? 'Selesai ✓' : 'Lanjut →';

  const dots = $('tourDots');
  dots.innerHTML = tourSteps
    .map((_, i) => `<button type="button" class="help-dot ${i === tourIndex ? 'active' : ''}" data-tour-dot="${i}"></button>`)
    .join('');
  dots.querySelectorAll('[data-tour-dot]').forEach(btn => {
    btn.addEventListener('click', () => {
      tourIndex = Number(btn.dataset.tourDot);
      positionTourStep();
    });
  });

  place();
  setTimeout(place, 260);
}

function startTour() {
  tourSteps = buildTourSteps();
  if (!tourSteps.length) return toast('Tidak ada elemen panduan di layar ini.');
  tourIndex = 0;
  $('tourLayer').classList.remove('hidden');
  positionTourStep();
}

function closeTour() {
  $('tourLayer').classList.add('hidden');
}

$('helpBtn').addEventListener('click', startTour);
$('tourClose').addEventListener('click', closeTour);
$('tourPrev').addEventListener('click', () => {
  if (tourIndex > 0) {
    tourIndex -= 1;
    positionTourStep();
  }
});
$('tourNext').addEventListener('click', () => {
  if (tourIndex < tourSteps.length - 1) {
    tourIndex += 1;
    positionTourStep();
  } else {
    closeTour();
  }
});
window.addEventListener('resize', () => {
  if (!$('tourLayer').classList.contains('hidden')) positionTourStep();
});
document.addEventListener('keydown', e => {
  if ($('tourLayer').classList.contains('hidden')) return;
  if (e.key === 'ArrowRight') $('tourNext').click();
  if (e.key === 'ArrowLeft') $('tourPrev').click();
  if (e.key === 'Escape') closeTour();
});

socket.on('room:update', room => {
  if (currentRoom && room.code === currentRoom.code) renderRoom(room);
});

socket.on('game:private-clue', clue => {
  $('privateTitle').textContent = clue.title;
  $('privateDescription').textContent = clue.description;
  $('privateHint').textContent = clue.hint;
  $('privateModal').classList.remove('hidden');
});

socket.on('disconnect', () => toast('Koneksi terputus. Mencoba menyambungkan kembali…'));

socket.on('connect', async () => {
  // Auto-rejoin active room after brief network drop or page refresh
  const saved = currentRoom ? { code: currentRoom.code, name: playerName } : loadSession();
  if (saved?.code && saved?.name) {
    const res = await call('room:rejoin', { code: saved.code, name: saved.name });
    if (res.ok) {
      enterRoom(res.room, res.playerId, saved.name);
      if (currentRoom) toast('Tersambung kembali ke room ' + saved.code);
    } else {
      clearSession();
    }
  }
});

// Pre-fill room code from ?room=XXXXXX invite link
(function applyInviteUrlParam() {
  const params = new URLSearchParams(window.location.search);
  const codeParam = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (codeParam) {
    $('roomCode').value = codeParam;
    toast(`Kode room ${codeParam} terisi otomatis! Klik Join room →`);
  }
})();
