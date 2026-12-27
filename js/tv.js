// Schermo TV: tabellone, ruota e punteggi. È anche l'"arbitro" della partita.
import * as E from './engine.js';
import { DEFAULT_PHRASES, estimateLevel } from './phrases.js';
import { layoutPhrase } from './board.js';
import { WHEEL, WEDGE_DEG, drawWheel } from './wheel.js';
import { Host, randomCode, isLocal, swapId, sameName } from './net.js';
import { sfx, unlockAudio, setMuted, isMuted, setVolumeMusica, audio } from './sound.js';
import { suona, riprendi } from './musica.js';
import { parla, setVoce, zitto, voceDisponibile } from './voce.js';
import { renderBoard, flashCells, euro, esc, ranking, flipRender } from './ui.js';
let lastRankHtml = '';
/* global qrcode */

const $ = (s) => document.querySelector(s);
const FAST_TIME = 25;
const TYPING_TIME = 40;
const NEXT_MANCHE_DELAY = 10;

// ---------- stanza ----------
const params = new URLSearchParams(location.search);
let code = (params.get('room') || '').toUpperCase();
if (!/^[A-Z]{4}$/.test(code)) {
  code = randomCode();
  params.set('room', code);
  history.replaceState(null, '', location.pathname + '?' + params);
}
const SAVE_KEY = 'gi-save-' + code;

let S = loadGame() || freshGame([]);
const connPlayer = new Map(); // connId -> id giocatore

function loadGame() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; }
}
function saveGame() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { /* spazio esaurito */ }
}

// ---------- frasi ----------
function customPhrases() {
  try { return JSON.parse(localStorage.getItem('gi-custom') || '[]'); } catch { return []; }
}
function onlyCustom() { return localStorage.getItem('gi-only-custom') === '1'; }
function allPhrases() {
  const c = customPhrases().map((p) => ({ ...p, level: p.level || estimateLevel(p.text) }));
  if (onlyCustom() && c.length >= 3) return c;
  return [...DEFAULT_PHRASES, ...c];
}
// Frasi già uscite nelle partite precedenti: non si ripetono finché non sono quasi finite.
function seenList() {
  try { return JSON.parse(localStorage.getItem('gi-seen') || '[]'); } catch { return []; }
}
function markSeen(text) {
  const seen = seenList();
  if (!seen.includes(text)) { seen.push(text); localStorage.setItem('gi-seen', JSON.stringify(seen)); }
}
function phrases() {
  const all = allPhrases();
  const seen = new Set(seenList());
  const fresh = all.filter((p) => !seen.has(p.text.toUpperCase()));
  if (fresh.length >= 30) return fresh;
  localStorage.setItem('gi-seen', '[]');
  return all;
}

// ---------- difficoltà ----------
// 'auto' = si adatta alla bravura dei giocatori; '1'..'5' = livello fisso.
function diffSetting() { return localStorage.getItem('gi-diff') || 'auto'; }
function learnedLevel() { const n = Number(localStorage.getItem('gi-level')); return n >= 1 && n <= 5 ? n : 2; }
function applyDifficulty(g) {
  const d = diffSetting();
  g.adaptive = d === 'auto';
  g.level = d === 'auto' ? learnedLevel() : Number(d);
}
function freshGame(players) {
  const g = E.createGame();
  players.forEach((p) => E.addPlayer(g, p.id, p.name));
  applyDifficulty(g);
  return g;
}

// ---------- rete ----------
const statusEl = $('#netStatus');
const host = new Host(code, {
  onReady: () => { statusEl.textContent = 'Pronto: i giocatori possono collegarsi'; statusEl.className = 'net ok'; },
  onError: (t, fatal) => { statusEl.textContent = t; statusEl.className = 'net ' + (fatal ? 'bad' : 'warn'); },
  onMessage: handleMessage,
  onClose: (connId) => { connPlayer.delete(connId); render(); },
});

function handleMessage(connId, m) {
  if (!m || typeof m !== 'object') return;
  if (m.type === 'join') {
    let isNew = !S.players.some((p) => p.id === m.id);
    if (isNew) {
      // stesso nome di un giocatore scollegato: è lui che rientra da un altro browser
      const on = new Set(connPlayer.values());
      const old = S.players.find((p) => sameName(p.name, m.name) && !on.has(p.id));
      if (old) { S = swapId(S, old.id, String(m.id)); m.name = old.name; isNew = false; }
    }
    const p = E.addPlayer(S, String(m.id), String(m.name || '').trim());
    if (!p) {
      host.send(connId, { type: 'rejected', text: S.phase === 'lobby' ? 'La partita è al completo (massimo 4 concorrenti o squadre).' : 'La partita è già iniziata.' });
      return;
    }
    // un solo collegamento per giocatore
    for (const [c, pid] of connPlayer) if (pid === p.id && c !== connId) connPlayer.delete(c);
    connPlayer.set(connId, p.id);
    if (isNew) sfx.join();
    update();
    return;
  }
  const pid = connPlayer.get(connId);
  const idx = S.players.findIndex((p) => p.id === pid);
  if (idx < 0) return;
  if (m.type === 'leave') { E.removePlayer(S, pid); connPlayer.delete(connId); update(); return; }
  if (m.type === 'act') {
    const action = m.action || {};
    const res = E.act(S, idx, action);
    if (res?.error) { host.send(connId, { type: 'error', text: res.error }); return; }
    if (action.type === 'typing' && S.step === 'fastSolve' && action.on) extendTimer(TYPING_TIME);
    onEvent(res);
    update();
  }
}

function broadcast() {
  const view = E.publicView(S);
  const online = [...new Set(connPlayer.values())];
  for (const [connId, pid] of connPlayer) {
    host.send(connId, { type: 'state', view, you: S.players.findIndex((p) => p.id === pid), online, timer: timerLeft(), code });
  }
}

function update() {
  if (S.puzzle) markSeen(S.puzzle.text);
  if (S.adaptive && S.phase !== 'lobby') localStorage.setItem('gi-level', String(S.level));
  saveGame();
  render();
  broadcast();
}

// ---------- eventi / suoni ----------
function onEvent(res) {
  if (!res) return;
  if (res.spin !== undefined) {
    spinWheel(res.spin, () => {
      const w = WHEEL[S.wedge];
      E.spinDone(S, res.spinId);
      if (w.t === 'BANCAROTTA') sfx.bankrupt();
      else if (w.t === 'PASSA') sfx.pass();
      else if (w.mystery && S.mysteryActive) sfx.mystery();
      else if (w.v >= 1000) sfx.bigPrize();
      else sfx.prize();
      update();
    });
  }
  if (res.count === 0) sfx.thud();
  // spicchio MISTERO: la lettera c'è, ora bisogna scegliere
  if (res.count > 0 && S.step === 'mystery') setTimeout(() => sfx.suspense(), res.count * 500 + 300);
  if (res.solved === true) sfx.fanfare();
  if (res.solved === false) sfx.buzz();
  if (res.mystery === '5000') { sfx.bigPrize(); sfx.applause(2.5); }
  if (res.mystery === 'BANCAROTTA') sfx.bankrupt();
}

// ---------- musica e voce ----------
// La musica segue il momento della partita; la voce legge i messaggi del conduttore.
function musicaGiusta(v) {
  suona(v.phase === 'lobby' || v.phase === 'end' ? 'attesa' : v.round === 3 ? 'finale' : 'gioco');
}
let dettoSeq = S.seq; // dopo un ricaricamento non si ripete l'ultimo messaggio
let dettaManche = S.phase === 'play' ? `${S.round}-${S.mancheInRound}` : null;
const NUMERI = ['', 'uno', 'due', 'tre'];
function narra(v) {
  if (v.seq === dettoSeq || v.phase === 'lobby' || !v.message) return;
  dettoSeq = v.seq;
  const t = v.message.text;
  if (/gira la ruota/.test(t)) return; // qui parlano gli scatti della ruota
  const frasi = [];
  const manche = `${v.round}-${v.mancheInRound}`;
  if (v.phase === 'play' && manche !== dettaManche) {
    // comincia una manche: round, categoria e chi parte
    dettaManche = manche;
    if (v.mancheInRound === 0) {
      frasi.push(`Round ${NUMERI[v.round]}.`);
      frasi.push(v.roundType === 'fast' ? 'Round veloce: niente ruota. Scegliete una casella, e poi provate la soluzione.'
        : v.round === 3 ? 'Ultimo round! Attenti agli spicchi mistero.' : 'Si gira la ruota! Chiamate le consonanti, e indovinate la frase.');
    } else frasi.push('Nuova manche.');
    frasi.push(`La categoria è: ${v.puzzle.category.toLowerCase()}.`, `Tocca a ${v.players[v.turn].name}!`);
  } else {
    frasi.push(t);
    if (v.phase === 'mancheEnd' && v.puzzle?.solution) frasi.push(`La frase era: ${v.puzzle.solution.toLowerCase()}.`);
    if (v.phase === 'end') frasi.push('Complimenti a tutti!');
  }
  parla(frasi, { subito: true });
}

// ---------- ruota ----------
const wheelCanvas = $('#wheel');
// il carattere della ruota arriva dopo: appena è pronto la ridisegno
document.fonts?.load('900 40px Inter').then(() => { if (drawnMystery !== null) drawWheel(wheelCanvas, drawnMystery); });
const wheelSpin = $('#wheelSpin');
let wheelRot = 0;
let drawnMystery = null;
let spinning = false;

function setRot(r) { wheelRot = r; wheelSpin.style.transform = `rotate(${r}deg)`; }
if (S.wedge !== null && S.wedge !== undefined) setRot(360 - (S.wedge + 0.5) * WEDGE_DEG);

function spinWheel(i, done) {
  spinning = true;
  const a = (i + 0.5) * WEDGE_DEG;
  const jitter = (Math.random() - 0.5) * WEDGE_DEG * 0.7;
  const targetMod = (((360 - a + jitter) % 360) + 360) % 360;
  const cur = ((wheelRot % 360) + 360) % 360;
  const final = wheelRot + 360 * 4 + ((targetMod - cur + 360) % 360);
  const from = wheelRot;
  const dur = 5200 + Math.random() * 1200;
  const t0 = performance.now();
  let last = -1;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    setRot(final);
    spinning = false;
    setTimeout(done, 400);
  };
  const frame = (now) => {
    if (finished) return;
    const t = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - t, 4);
    setRot(from + (final - from) * e);
    const under = Math.floor((((360 - (wheelRot % 360)) % 360) + 360) % 360 / WEDGE_DEG);
    if (under !== last) { last = under; sfx.tick(); }
    if (t < 1) requestAnimationFrame(frame); else finish();
  };
  requestAnimationFrame(frame);
  setTimeout(finish, dur + 1500); // se la scheda è in secondo piano
}

// Se la TV è stata ricaricata durante un giro, completa il giro.
if (S.phase === 'play' && S.step === 'spinning') { E.spinDone(S, S.spinId); saveGame(); }

// ---------- timer round veloce ----------
let timer = { key: null, end: 0 };
function timerKey() { return S.phase === 'play' && S.step === 'fastSolve' ? `${S.mancheCount}-${S.turn}-${S.seq}` : null; }
function timerLeft() { return timer.key && timer.key === timerKey() ? Math.max(0, Math.ceil((timer.end - Date.now()) / 1000)) : null; }
function extendTimer(sec) { timer.end = Math.max(timer.end, Date.now() + sec * 1000); timer.key = timerKey(); }
setInterval(() => {
  const k = timerKey();
  if (!k) { timer.key = null; } else if (timer.key !== k) {
    timer = { key: k, end: Date.now() + FAST_TIME * 1000 };
  }
  const left = timerLeft();
  $('#timer').textContent = left !== null ? left : '';
  $('#timer').classList.toggle('show', left !== null);
  if (left !== null && left <= 10 && left > 0) sfx.clock(left);
  if (left === 0) {
    timer.key = null;
    E.act(S, S.turn, { type: 'pass' });
    sfx.buzz();
    update();
    return;
  }
  if (left !== null) for (const [connId] of connPlayer) host.send(connId, { type: 'timer', left });
}, 1000);

// ---------- prossima manche automatica ----------
let nextT = null;
let nextLeft = 0;
function scheduleNext() {
  if (S.phase !== 'mancheEnd') { clearInterval(nextT); nextT = null; return; }
  if (nextT) return;
  nextLeft = NEXT_MANCHE_DELAY;
  nextT = setInterval(() => {
    nextLeft--;
    $('#nextCount').textContent = nextLeft;
    if (nextLeft <= 0) goNext();
  }, 1000);
}
function goNext() {
  clearInterval(nextT); nextT = null;
  E.nextManche(S, phrases());
  if (S.phase === 'end') sfx.champion(); else sfx.start();
  update();
}

// ---------- disegno ----------
let lastSeq = -1;
// Avviso sulla TV quando qualcuno perde il collegamento, con codice e QR per rientrare.
function renderOffline() {
  const box = $('#offBanner');
  const on = new Set(connPlayer.values());
  const off = S.phase === 'lobby' ? [] : S.players.filter((p) => !on.has(p.id));
  box.hidden = !off.length;
  if (!off.length) return;
  const nomi = off.map((p) => esc(p.name)).join(', ');
  const key = nomi + code;
  if (box.dataset.k === key) return;
  box.dataset.k = key;
  const qr = qrcode(0, 'M'); qr.addData(joinUrl()); qr.make();
  const sito = new URL('./', location.href).toString().replace(/^https?:\/\//, '');
  box.innerHTML = `<div class="offqr">${qr.createSvgTag({ cellSize: 4, margin: 1, scalable: true })}</div>
    <div><b>${nomi}</b> ${off.length > 1 ? 'sono usciti' : 'è uscito'} dal gioco.<br>
    Per rientrare: inquadra il QR, oppure apri <b>${esc(sito)}</b> e tocca «Rientra». Codice stanza <b class="offcode">${code}</b></div>`;
}

function render() {
  renderOffline();
  const v = E.publicView(S);
  musicaGiusta(v);
  narra(v);
  document.body.dataset.phase = v.phase;

  // lobby
  $('#lobby').hidden = v.phase !== 'lobby';
  $('#roomCode').textContent = code;
  $('#roomCodeSmall').textContent = code;
  const online = new Set(connPlayer.values());
  $('#lobbyPlayers').innerHTML = v.players.length
    ? v.players.map((p) => `<li><span class="dot ${online.has(p.id) ? 'on' : ''}"></span>${esc(p.name)} <button class="x" data-rm="${esc(p.id)}" title="Rimuovi">✕</button></li>`).join('')
    : '<li class="muted">Nessuno ancora… inquadra il QR code!</li>';
  $('#startBtn').disabled = v.players.length < 2;
  $('#startBtn').textContent = v.players.length < 2 ? 'Servono almeno 2 giocatori' : `Inizia la partita (${v.players.length} giocatori)`;

  // intestazione
  $('#roundInfo').textContent = v.phase === 'play' || v.phase === 'mancheEnd'
    ? `Round ${v.round} di 3 · ${v.roundType === 'fast' ? 'Veloce' : 'Classico'} · Manche ${v.mancheInRound + 1} di ${v.players.length}`
    : v.phase === 'end' ? 'Partita finita' : '';
  $('#levelInfo').innerHTML = v.phase === 'lobby' ? '' : `Difficoltà <span class="stars">${'★'.repeat(v.level)}<i>${'★'.repeat(5 - v.level)}</i></span>${v.adaptive ? ' <small>auto</small>' : ''}`;
  $('#learned').textContent = `Livello raggiunto finora: ${Math.round(learnedLevel())} su 5`;

  // tabellone
  const newly = renderBoard($('#board'), v.puzzle);
  if (newly.length) flashCells($('#board'), newly, (k) => sfx.letter(k));
  $('#category').textContent = v.puzzle ? v.puzzle.category : '';

  // ruota
  if (drawnMystery !== v.mysteryActive) { drawWheel(wheelCanvas, v.mysteryActive); drawnMystery = v.mysteryActive; }
  const w = v.wedge !== null && v.wedge !== undefined && !spinning && v.step === 'consonant' ? WHEEL[v.wedge] : null;
  $('#wedgeValue').textContent = w ? (w.mystery && v.mysteryActive ? `MISTERO ${w.v} €` : euro(w.v)) : '';
  $('#wheelArea').classList.toggle('dim', v.roundType === 'fast');
  $('#mysteryBadge').hidden = !v.mysteryActive;

  // giocatori
  const medals = ['🥇', '🥈', '🥉', '4°'];
  const rankHtml = ranking(v.players).map(({ i, pos }) => {
    const p = v.players[i];
    return `
    <div data-key="${esc(p.id)}" class="pcard c${i} ${pos === 1 && p.game > 0 ? 'leader' : ''} ${i === v.turn && v.phase === 'play' ? 'turn' : ''} ${v.winner === i && v.phase === 'mancheEnd' ? 'winner' : ''}">
      <div class="pos">${medals[pos - 1]}</div>
      <div class="pname"><span class="dot ${online.has(p.id) ? 'on' : ''}"></span>${esc(p.name)}</div>
      <div class="pm"><small>Manche</small><b>${euro(p.manche)}</b></div>
      <div class="pg"><small>Gioco</small><b>${euro(p.game)}</b></div>
      ${i === v.turn && v.phase === 'play' ? `<div class="turntag">${v.typing ? 'sta scrivendo la soluzione…' : 'di turno'}</div>` : ''}
    </div>`;
  }).join('');
  if (rankHtml !== lastRankHtml) { flipRender($('#players'), rankHtml); lastRankHtml = rankHtml; }

  // messaggio
  const mEl = $('#message');
  if (v.message) {
    mEl.textContent = v.message.text;
    mEl.className = 'message ' + v.message.kind;
    if (v.seq !== lastSeq) { mEl.classList.remove('pop'); void mEl.offsetWidth; mEl.classList.add('pop'); lastSeq = v.seq; }
  }

  // lettere chiamate
  $('#called').innerHTML = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
    .map((l) => `<span class="${v.called.includes(l) ? 'used' : ''} ${'AEIOU'.includes(l) ? 'vow' : ''}">${l}</span>`).join('');
  $('#calledWrap').hidden = v.roundType !== 'classic' || v.phase !== 'play';

  // spiegazione sempre visibile
  $('#hint').innerHTML = v.phase !== 'play' ? '' : v.roundType === 'fast'
    ? '<b>Round veloce</b>: niente ruota. Chi è di turno sceglie il <b>numero di una casella</b> e la lettera si scopre. Poi può provare la soluzione: <b>1000 €</b>.'
    : '<b>Gira la ruota</b>, poi di\' una <b>consonante</b>: se c\'è si scopre da sola e vinci <b>il valore dello spicchio × ogni lettera</b>. Vocale: 250 €.';
  showIntro(v);

  // correzione soluzione
  const lw = v.lastWrong && v.phase === 'play' ? v.lastWrong : null;
  $('#acceptBox').hidden = !lw;
  if (lw) $('#acceptBtn').textContent = `✔ Era giusta: accetta «${lw.text}» di ${v.players[lw.player].name}`;

  // fine manche
  $('#mancheEnd').hidden = v.phase !== 'mancheEnd';
  if (v.phase === 'mancheEnd') {
    $('#solutionText').textContent = v.puzzle.solution;
    $('#mancheWinner').textContent = v.message?.text || '';
    $('#levelNote').textContent = v.levelNote?.text || '';
    $('#levelNote').className = 'levelnote ' + (v.levelNote ? (v.levelNote.dir > 0 ? 'up' : 'down') : '');
    $('#nextCount').textContent = nextLeft || NEXT_MANCHE_DELAY;
  }
  scheduleNext();

  // fine partita
  $('#endScreen').hidden = v.phase !== 'end';
  if (v.phase === 'end') {
    const rank = [...v.players].sort((a, b) => b.game - a.game);
    $('#ranking').innerHTML = rank.map((p, i) => {
      const st = v.stats[v.players.indexOf(p)];
      const info = st.solved ? `${st.solved} ${st.solved === 1 ? 'frase indovinata' : 'frasi indovinate'}, in media con il ${st.avg}% di lettere scoperte` : 'nessuna frase indovinata';
      return `<li class="r${i}"><span>${['🥇', '🥈', '🥉', '4°'][i]} ${esc(p.name)}<small>${info}</small></span><b>${euro(p.game)}</b></li>`;
    }).join('');
    $('#endLevel').textContent = v.adaptive ? `Difficoltà raggiunta: livello ${v.level} su 5. La prossima partita riparte da qui.` : '';
    $('#endTitle').textContent = v.message?.text || 'Fine!';
  }
}

// ---------- presentazione di ogni round ----------
let introShown = null;
let introT = null;
function showIntro(v) {
  if (v.phase !== 'play' || v.mancheInRound !== 0) return;
  const key = `${v.round}-${v.fastRound}`;
  if (introShown === key) return;
  introShown = key;
  const last = v.round === 3;
  $('#introTitle').textContent = `Round ${v.round} di 3 · ${v.roundType === 'fast' ? 'VELOCE' : 'CLASSICO'}`;
  const rules = v.roundType === 'fast' ? [
    'In questo round <b>non si gira la ruota</b>.',
    'Chi è di turno sceglie sul telefono il <b>numero di una casella</b> e la lettera si scopre.',
    'Poi può dare la soluzione: se è giusta vince <b>1000 €</b>. Altrimenti tocca al prossimo.',
    'Dal round 2 si gira la ruota!',
  ] : [
    'Al tuo turno puoi: <b>girare la ruota</b>, <b>comprare una vocale</b> (250 €) o <b>dare la soluzione</b>.',
    'Giri la ruota e poi dici una <b>consonante</b>: se c\'è, <b>si scopre da sola</b> e vinci <b>il valore dello spicchio × ogni volta che compare</b>. Es.: 150 € e 3 lettere = 450 €.',
    'Se la lettera non c\'è, o esce <b>PASSA</b>, tocca al prossimo. Con <b>BANCAROTTA</b> perdi il montepremi della manche.',
    'Chi indovina la frase sposta il montepremi della manche nel montepremi di gioco (minimo 500 €).',
    ...(last ? ['<b>Ultimo round: spicchi MISTERO attivi!</b> 500 € a lettera oppure scopri la carta: 5000 € o BANCAROTTA.'] : []),
  ];
  $('#introRules').innerHTML = rules.map((r) => `<li>${r}</li>`).join('');
  $('#roundIntro').hidden = false;
  let n = 8;
  $('#introCount').textContent = n;
  clearInterval(introT);
  introT = setInterval(() => { n--; $('#introCount').textContent = n; if (n <= 0) hideIntro(); }, 1000);
}
function hideIntro() { clearInterval(introT); $('#roundIntro').hidden = true; }
$('#introOk').onclick = hideIntro;

// ---------- QR e link ----------
function joinUrl() {
  const u = new URL('play.html', location.href);
  u.search = '';
  u.searchParams.set('room', code);
  if (isLocal()) u.searchParams.set('local', '1');
  return u.toString();
}
function drawQR() {
  const qr = qrcode(0, 'M');
  qr.addData(joinUrl());
  qr.make();
  $('#qr').innerHTML = qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
  $('#joinUrl').textContent = joinUrl().replace(/^https?:\/\//, '');
}

// ---------- pulsanti ----------
document.addEventListener('click', (e) => {
  const rm = e.target.closest('[data-rm]');
  if (rm) { E.removePlayer(S, rm.dataset.rm); for (const [c, pid] of connPlayer) if (pid === rm.dataset.rm) { host.send(c, { type: 'rejected', text: 'Sei stato rimosso dalla partita.' }); connPlayer.delete(c); } update(); }
});
$('#startBtn').onclick = () => {
  localStorage.setItem('gi-fast', $('#fastChk').checked ? '1' : '0');
  localStorage.setItem('gi-diff', $('#diffSel').value);
  applyDifficulty(S);
  if (E.startGame(S, phrases(), Math.random, { fastRound: $('#fastChk').checked })) { sfx.start(); update(); }
};
$('#nextBtn').onclick = () => goNext();
$('#acceptBtn').onclick = () => { E.acceptLastWrong(S); sfx.fanfare(); update(); };
$('#newGameBtn').onclick = () => { S = freshGame(S.players); update(); };
$('#quitBtn').onclick = () => {
  if (!confirm('Vuoi interrompere la partita e tornare alla sala d\'attesa? I punteggi andranno persi.')) return;
  S = freshGame(S.players); update();
};
// audio: effetti, musica (tre volumi o spenta) e voce, ognuno col suo pulsante; la TV ricorda le scelte
const pref = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } };
const ricorda = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignora */ } };
const VOLUMI = [[0.9, '🎵 Musica: alta'], [0.5, '🎵 Musica: media'], [0.22, '🎵 Musica: bassa'], [0, '🎵 Musica: no']];
let volume = Math.min(VOLUMI.length - 1, Number(pref('gi-musica', '1')) || 0);
let voceOn = pref('gi-voce', '1') === '1';
setMuted(pref('gi-muto', '0') === '1');
function audioPulsanti() {
  $('#muteBtn').textContent = isMuted() ? '🔇' : '🔊';
  document.querySelectorAll('[data-audio="musica"]').forEach((b) => { b.textContent = VOLUMI[volume][1]; });
  document.querySelectorAll('[data-audio="voce"]').forEach((b) => { b.textContent = voceOn ? '🗣 Voce: sì' : '🗣 Voce: no'; b.hidden = !voceDisponibile(); });
  setVolumeMusica(VOLUMI[volume][0]);
  setVoce(voceOn);
}
audioPulsanti();
$('#muteBtn').onclick = () => { setMuted(!isMuted()); ricorda('gi-muto', isMuted() ? '1' : '0'); audioPulsanti(); };
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-audio]');
  if (!b) return;
  if (b.dataset.audio === 'musica') { volume = (volume + 1) % VOLUMI.length; ricorda('gi-musica', String(volume)); }
  else { voceOn = !voceOn; ricorda('gi-voce', voceOn ? '1' : '0'); }
  audioPulsanti();
  if (b.dataset.audio === 'voce') { if (voceOn) parla('Voce accesa.'); else zitto(); }
});
$('#fsBtn').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); };
// I browser fanno partire l'audio solo dopo un tocco o un tasto: al primo, parte la musica.
let sbloccato = false;
function sblocca() {
  unlockAudio();
  setVolumeMusica(VOLUMI[volume][0]);
  // l'audio può metterci un attimo a partire
  setTimeout(() => {
    if (!audio()) return;
    riprendi();
    $('#audioHint').hidden = true;
    if (!sbloccato && S.phase === 'lobby') parla('Benvenuti a Gira e Indovina! Inquadrate il codice con il telefono per entrare.');
    sbloccato = true;
  }, 150);
}
['pointerdown', 'touchstart', 'mousedown', 'keydown', 'click'].forEach((e) => document.addEventListener(e, sblocca, true));

// editor frasi
$('#phrasesBtn').onclick = () => {
  $('#phraseText').value = customPhrases().map((p) => `${p.category}: ${p.text}`).join('\n');
  $('#onlyCustom').checked = onlyCustom();
  $('#phraseErr').textContent = '';
  $('#phraseCount').textContent = `${DEFAULT_PHRASES.length} frasi incluse nel gioco.`;
  $('#phrasesModal').hidden = false;
};
$('#phraseCancel').onclick = () => { $('#phrasesModal').hidden = true; };
$('#phraseSave').onclick = () => {
  const out = [];
  const errs = [];
  $('#phraseText').value.split('\n').map((l) => l.trim()).filter(Boolean).forEach((line, n) => {
    const m = line.match(/^([^:]+):\s*(.+)$/);
    if (!m) { errs.push(`Riga ${n + 1}: scrivi "CATEGORIA: FRASE"`); return; }
    const text = m[2].toUpperCase().replace(/\s+/g, ' ').trim();
    if (!layoutPhrase(text)) { errs.push(`Riga ${n + 1}: frase troppo lunga per il tabellone`); return; }
    out.push({ category: m[1].trim().toUpperCase().slice(0, 30), text, level: estimateLevel(text) });
  });
  if (errs.length) { $('#phraseErr').textContent = errs.join(' · '); return; }
  localStorage.setItem('gi-custom', JSON.stringify(out));
  localStorage.setItem('gi-only-custom', $('#onlyCustom').checked ? '1' : '0');
  $('#phrasesModal').hidden = true;
};

$('#fastChk').checked = localStorage.getItem('gi-fast') !== '0';
$('#diffSel').value = diffSetting();
$('#resetLevel').onclick = () => { localStorage.setItem('gi-level', '2'); render(); };
drawQR();
render();
