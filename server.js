const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => res.json({ ok: true }));

const rooms = new Map();
const CASE = {
  title: 'Malam Terakhir di Villa Arunika',
  subtitle: 'Kasus #001 · Pembunuhan misterius',
  intro: 'Pemilik Villa Arunika, Adrian Pratama, ditemukan tak bernyawa di ruang kerjanya. Hujan deras membuat semua orang yang berada di villa tidak bisa pergi. Ada tiga orang yang memiliki alasan untuk menyembunyikan sesuatu. Kalian punya waktu untuk mengungkap apa yang sebenarnya terjadi.',
  suspects: [
    { name: 'Maya', role: 'Asisten pribadi', motive: 'Adrian berencana memecatnya.', statement: 'Aku berada di dapur sejak pukul 21.00. Aku tidak masuk ke ruang kerja.' },
    { name: 'Raka', role: 'Adik korban', motive: 'Sengketa warisan keluarga.', statement: 'Aku berada di teras. Aku mendengar suara benda jatuh, tetapi tidak melihat siapa pun.' },
    { name: 'Dimas', role: 'Rekan bisnis', motive: 'Korban mengetahui penggelapan dana.', statement: 'Aku berada di kamar tamu dan sedang menelepon.' }
  ],
  clues: [
    { id: 'c1', title: 'Gelas teh', description: 'Di meja kerja terdapat dua gelas teh. Salah satunya masih hangat, meski korban tinggal sendiri di ruangan itu.', detail: 'Pada bibir gelas kedua ditemukan bekas lipstik berwarna merah tua.', owner: 0 },
    { id: 'c2', title: 'Catatan robek', description: 'Sobekan kertas ditemukan di dekat tempat sampah. Tertulis: “Transfer terakhir harus dibatalkan sebelum tengah malam.”', detail: 'Tulisan pada catatan cocok dengan tulisan tangan di buku agenda Dimas.', owner: 1 },
    { id: 'c3', title: 'Pintu samping', description: 'Pintu samping villa tidak terkunci. Ada jejak lumpur yang mengarah ke taman belakang.', detail: 'Ukuran jejak sepatu relatif besar dan cocok dengan sepatu pria dewasa.', owner: -1 },
    { id: 'c4', title: 'Rekaman CCTV', description: 'Kamera lorong mati selama 11 menit pada malam kejadian.', detail: 'Sistem CCTV dimatikan dari panel keamanan yang hanya bisa diakses penghuni villa.', owner: -1 },
    { id: 'c5', title: 'Riwayat telepon', description: 'Ponsel Dimas menunjukkan panggilan keluar pada pukul 21.17.', detail: 'Panggilan hanya berlangsung 8 detik. Tidak cukup untuk percakapan panjang seperti yang ia klaim.', owner: 1 }
  ],
  solution: 'Dimas adalah pelakunya. Ia mematikan CCTV dari panel keamanan, menemui Adrian, lalu mencoba membuat alibinya dengan panggilan singkat. Catatan robek mengungkap motif penggelapan dana. Gelas kedua dan jejak di pintu samping adalah pengalih perhatian yang sengaja ditinggalkan.'
};

function code() { return crypto.randomBytes(3).toString('hex').toUpperCase(); }
function publicRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    players: room.players.map(p => ({ id: p.id, name: p.name, online: p.online })),
    messages: room.messages,
    game: room.game ? { title: CASE.title, subtitle: CASE.subtitle, startedAt: room.game.startedAt, revealed: room.game.revealed, accusations: room.game.accusations, ended: room.game.ended } : null
  };
}
function broadcast(room) { io.to(room.code).emit('room:update', publicRoom(room)); }
function gm(room, text, kind='gm') {
  room.messages.push({ id: crypto.randomUUID(), kind, name: 'Game Master', text, time: Date.now() });
  broadcast(room);
}
function findRoom(socket) {
  for (const room of rooms.values()) if (room.players.some(p => p.id === socket.id)) return room;
  return null;
}

io.on('connection', socket => {
  socket.on('room:create', ({ name }, cb) => {
    name = String(name || 'Detective 1').trim().slice(0, 24);
    let roomCode; do { roomCode = code(); } while (rooms.has(roomCode));
    const room = { code: roomCode, hostId: socket.id, status: 'lobby', players: [{ id: socket.id, name, online: true }], messages: [], game: null };
    rooms.set(roomCode, room); socket.join(roomCode);
    cb?.({ ok: true, room: publicRoom(room), playerId: socket.id });
  });

  socket.on('room:join', ({ code: rawCode, name }, cb) => {
    const room = rooms.get(String(rawCode || '').trim().toUpperCase());
    if (!room) return cb?.({ ok: false, error: 'Room tidak ditemukan. Periksa kembali kode undangan.' });
    if (room.players.length >= 2) return cb?.({ ok: false, error: 'Room sudah penuh. Maksimal 2 pemain.' });
    if (room.players.some(p => p.id === socket.id)) return cb?.({ ok: true, room: publicRoom(room), playerId: socket.id });
    const playerName = String(name || 'Detective 2').trim().slice(0, 24);
    room.players.push({ id: socket.id, name: playerName, online: true });
    socket.join(room.code);
    if (room.players.length === 2) gm(room, `${playerName} bergabung. Kedua detective sudah hadir. Host dapat memulai investigasi.`);
    else broadcast(room);
    cb?.({ ok: true, room: publicRoom(room), playerId: socket.id });
  });

  socket.on('room:rejoin', ({ code: rawCode, name }, cb) => {
    const room = rooms.get(String(rawCode || '').toUpperCase());
    if (!room) return cb?.({ ok: false, error: 'Room sudah tidak tersedia.' });
    const player = room.players.find(p => p.name === String(name || '').trim());
    if (!player) return cb?.({ ok: false, error: 'Pemain tidak ditemukan di room ini.' });
    const oldId = player.id; player.id = socket.id; player.online = true;
    if (room.hostId === oldId) room.hostId = socket.id;
    socket.join(room.code); broadcast(room);
    cb?.({ ok: true, room: publicRoom(room), playerId: socket.id });
  });

  socket.on('game:start', (_data, cb) => {
    const room = findRoom(socket);
    if (!room) return cb?.({ ok: false, error: 'Kamu belum berada di room.' });
    if (room.hostId !== socket.id) return cb?.({ ok: false, error: 'Hanya host yang bisa memulai kasus.' });
    if (room.players.length !== 2) return cb?.({ ok: false, error: 'Tunggu sampai dua pemain bergabung.' });
    if (room.game && !room.game.ended) return cb?.({ ok: false, error: 'Investigasi sudah berjalan.' });
    room.status = 'playing'; room.game = { startedAt: Date.now(), revealed: [], accusations: [], ended: false };
    gm(room, `📁 ${CASE.title}\n${CASE.intro}`);
    gm(room, 'Tiga tersangka telah diperiksa. Diskusikan teori kalian melalui chat. Setiap detective juga menerima satu petunjuk rahasia.');
    room.players.forEach((p, i) => {
      const clue = CASE.clues.find(c => c.owner === i);
      io.to(p.id).emit('game:private-clue', { title: clue.title, description: clue.detail, hint: 'Petunjuk ini hanya terlihat olehmu. Bagikan kepada rekanmu jika menurutmu penting.' });
    });
    broadcast(room); cb?.({ ok: true });
  });

  socket.on('chat:send', ({ text }, cb) => {
    const room = findRoom(socket);
    if (!room) return cb?.({ ok: false, error: 'Room tidak ditemukan.' });
    const player = room.players.find(p => p.id === socket.id);
    const message = String(text || '').trim().slice(0, 1200);
    if (!message) return cb?.({ ok: false, error: 'Pesan tidak boleh kosong.' });
    room.messages.push({ id: crypto.randomUUID(), kind: 'player', playerId: socket.id, name: player.name, text: message, time: Date.now() });
    broadcast(room); cb?.({ ok: true });
  });

  socket.on('game:request-clue', (_data, cb) => {
    const room = findRoom(socket);
    if (!room?.game || room.game.ended) return cb?.({ ok: false, error: 'Belum ada investigasi aktif.' });
    const available = CASE.clues.filter(c => !room.game.revealed.includes(c.id));
    if (!available.length) return cb?.({ ok: false, error: 'Semua petunjuk sudah ditemukan.' });
    const clue = available[0]; room.game.revealed.push(clue.id);
    gm(room, `🔍 Petunjuk baru ditemukan: ${clue.title}\n${clue.description}`, 'clue');
    broadcast(room); cb?.({ ok: true });
  });

  socket.on('game:accuse', ({ suspect }, cb) => {
    const room = findRoom(socket);
    if (!room?.game || room.game.ended) return cb?.({ ok: false, error: 'Belum ada investigasi aktif.' });
    if (!CASE.suspects.some(s => s.name === suspect)) return cb?.({ ok: false, error: 'Tersangka tidak valid.' });
    const player = room.players.find(p => p.id === socket.id);
    room.game.accusations.push({ playerId: socket.id, name: player.name, suspect });
    gm(room, `${player.name} menuduh ${suspect}. Apakah detective lain setuju?`);
    if (room.game.accusations.length >= 2) {
      const a = room.game.accusations[0], b = room.game.accusations[1];
      if (a.suspect === b.suspect) {
        room.game.ended = true; room.status = 'finished';
        gm(room, a.suspect === 'Dimas' ? `🎉 Kasus terpecahkan! Kalian berhasil menangkap pelaku.\n\n${CASE.solution}` : `❌ Tuduhan kalian salah. ${a.suspect} bukan pelakunya.\n\n${CASE.solution}`);
      } else gm(room, 'Pendapat kalian berbeda. Diskusikan kembali dan buat tuduhan baru setelah menyatukan teori.');
      room.game.accusations = [];
    }
    broadcast(room); cb?.({ ok: true });
  });

  socket.on('disconnect', () => {
    const room = findRoom(socket);
    if (!room) return;
    const player = room.players.find(p => p.id === socket.id);
    if (player) player.online = false;
    broadcast(room);
  });
});

server.listen(PORT, '0.0.0.0', () => console.log(`Detective Room running on http://localhost:${PORT}`));
