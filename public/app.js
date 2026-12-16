const socket = io();
let currentRoom = null;
let playerId = null;
let playerName = '';
let pendingPrivate = null;
const $ = id => document.getElementById(id);
const welcome = $('welcomeScreen'), roomScreen = $('roomScreen');

function toast(message) { const el=$('toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove('show'),2600); }
function call(event, data={}) { return new Promise(resolve => socket.emit(event,data,result=>resolve(result||{ok:false,error:'Tidak ada respons dari server.'}))); }
function enterRoom(room, id, name) { currentRoom=room; playerId=id; playerName=name; welcome.classList.add('hidden'); roomScreen.classList.remove('hidden'); $('profileName').textContent=name; $('profileAvatar').textContent=name.charAt(0).toUpperCase(); renderRoom(room); }
function renderRoom(room) {
  currentRoom=room; $('roomCodeDisplay').textContent=room.code; $('bigCode').textContent=room.code;
  $('shareBtn').disabled=false; $('memberCount').textContent=`${room.players.length}/2`;
  $('roomStatus').textContent=room.status==='lobby'?'WAITING FOR PLAYER':room.status==='finished'?'CASE SOLVED':'INVESTIGATION IN PROGRESS';
  $('caseTitle').textContent=room.game?'Malam Terakhir di Villa Arunika':'Your investigation room';
  $('caseSubtitle').textContent=room.game?'Kasus #001 · Pembunuhan misterius':'Undang temanmu untuk memulai kasus.';
  $('fileTitle').textContent=room.game?'Malam Terakhir di Villa Arunika':'No active case';
  $('fileSub').textContent=room.game?'3 suspects · 5 evidence files':'Waiting for detectives';
  $('caseDescription').textContent=room.game?'Kumpulkan bukti, diskusikan alibi, dan sepakati siapa pelakunya.':'Kasus akan dimulai ketika host menekan tombol Start investigation.';
  const ready=room.players.length===2; $('startBtn').disabled=!ready||room.status!=='lobby'; $('startBtn').textContent=ready?'Start investigation →':'Waiting for second player…';
  $('lobbyOverlay').classList.toggle('hidden',!!room.game);
  $('clueBtn').disabled=!room.game||room.status==='finished'; $('accuseBtn').disabled=!room.game||room.status==='finished';
  $('playersStrip').innerHTML=room.players.map(p=>`<div class="player-chip"><span class="mini-avatar">${escapeHtml(p.name[0].toUpperCase())}</span>${escapeHtml(p.name)} <i class="online-dot" title="${p.online?'Online':'Offline'}"></i></div>`).join('');
  $('memberList').innerHTML=room.players.map(p=>`<div class="member"><span class="mini-avatar">${escapeHtml(p.name[0].toUpperCase())}</span><div class="member-copy"><strong>${escapeHtml(p.name)}${p.id===room.hostId?' · Host':''}</strong><small>${p.online?'Online':'Offline'}</small></div><i class="online-dot"></i></div>`).join('')+(room.players.length<2?'<div class="member"><span class="mini-avatar">?</span><div class="member-copy"><strong>Waiting for partner</strong><small>Share your room code</small></div></div>':'');
  renderMessages(room.messages);
}
function renderMessages(messages) {
  const feed=$('chatFeed'); const wasBottom=feed.scrollHeight-feed.scrollTop-feed.clientHeight<100;
  if(!messages.length){feed.innerHTML='<div class="empty-chat"><div class="empty-icon">◈</div><h2>Your room is ready.</h2><p>Bagikan kode room kepada temanmu. Game Master akan memandu investigasi setelah kedua pemain bergabung.</p></div>';return;}
  feed.innerHTML=messages.map(m=>{const user=m.kind==='player',mine=m.playerId===playerId;const time=new Date(m.time).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});return `<article class="message ${user&&mine?'user':''} ${m.kind}"><div class="message-avatar">${user?escapeHtml((m.name||'?')[0].toUpperCase()):'◈'}</div><div class="message-body"><div class="message-head"><strong>${escapeHtml(user?(mine?'You':m.name):'Game Master')}</strong><time>${time}</time></div><div class="message-text">${escapeHtml(m.text).replace(/\n/g,'<br>')}</div></div></article>`;}).join('');
  if(wasBottom||messages.length<3) feed.scrollTop=feed.scrollHeight;
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
async function createRoom(){const name=$('createName').value.trim()||'Detective 1';const result=await call('room:create',{name});if(!result.ok)return toast(result.error);enterRoom(result.room,result.playerId,name);}
async function joinRoom(){const name=$('joinName').value.trim()||'Detective 2',code=$('roomCode').value.trim().toUpperCase();if(!code)return toast('Masukkan room code terlebih dahulu.');const result=await call('room:join',{name,code});if(!result.ok)return toast(result.error);enterRoom(result.room,result.playerId,name);}
$('createBtn').addEventListener('click',createRoom);$('joinBtn').addEventListener('click',joinRoom);$('newRoomBtn').addEventListener('click',()=>{currentRoom=null;playerId=null;roomScreen.classList.add('hidden');welcome.classList.remove('hidden');$('sidebar').classList.remove('open');});
$('roomCode').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6));
$('startBtn').addEventListener('click',async()=>{const r=await call('game:start');if(!r.ok)toast(r.error);});
$('chatForm').addEventListener('submit',async e=>{e.preventDefault();const input=$('chatInput'),text=input.value.trim();if(!text)return;const r=await call('chat:send',{text});if(r.ok){input.value='';input.style.height='auto';}else toast(r.error);});
$('chatInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('chatForm').requestSubmit();}});
$('chatInput').addEventListener('input',e=>{e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,120)+'px';});
$('clueBtn').addEventListener('click',async()=>{const r=await call('game:request-clue');if(!r.ok)toast(r.error);});
$('accuseBtn').addEventListener('click',()=>$('confirmModal').classList.remove('hidden'));
document.querySelectorAll('[data-pick]').forEach(btn=>btn.addEventListener('click',async()=>{const r=await call('game:accuse',{suspect:btn.dataset.pick});$('confirmModal').classList.add('hidden');if(!r.ok)toast(r.error);}));
$('copyCode').addEventListener('click',copyCode);$('copyCode2').addEventListener('click',copyCode);$('shareBtn').addEventListener('click',copyCode);
async function copyCode(){if(!currentRoom)return;try{await navigator.clipboard.writeText(currentRoom.code);toast('Room code berhasil disalin!');}catch{toast(`Room code: ${currentRoom.code}`);}}
$('closePrivate').addEventListener('click',()=>$('privateModal').classList.add('hidden'));$('ackPrivate').addEventListener('click',()=>$('privateModal').classList.add('hidden'));$('closeConfirm').addEventListener('click',()=>$('confirmModal').classList.add('hidden'));
$('openSidebar').addEventListener('click',()=>$('sidebar').classList.add('open'));$('closeSidebar').addEventListener('click',()=>$('sidebar').classList.remove('open'));
socket.on('room:update',room=>{if(currentRoom&&room.code===currentRoom.code)renderRoom(room);});
socket.on('game:private-clue',clue=>{$('privateTitle').textContent=clue.title;$('privateDescription').textContent=clue.description;$('privateHint').textContent=clue.hint;$('privateModal').classList.remove('hidden');});
socket.on('connect',()=>{});socket.on('disconnect',()=>toast('Koneksi terputus. Mencoba menyambungkan kembali…'));
