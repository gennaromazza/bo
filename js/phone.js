// Telefono del concorrente: il "telecomando" per giocare.
import { Client, isLocal, rememberGame, forgetGame } from './net.js';
import { CONSONANTS, VOWEL_LIST } from './board.js';
import { renderBoard, euro, esc, ranking } from './ui.js';
import { WHEEL } from './wheel.js';
import { sfx, unlockAudio } from './sound.js';

const $ = (s) => document.querySelector(s);
const VOWEL_COST = 250;

const params = new URLSearchParams(location.search);
let room = (params.get('room') || '').toUpperCase();
// In modalità locale (più schede nello stesso browser) ogni scheda è un giocatore diverso.
const idStore = isLocal() ? sessionStorage : localStorage;
let clientId = idStore.getItem('gi-id');
if (!clientId) { clientId = 'p' + Math.random().toString(36).slice(2, 10); idStore.setItem('gi-id', clientId); }

let net = null;
let V = null; // vista pubblica della partita
let me = -1;
let online = [];
let mode = null; // null | 'vowel' | 'solve'
let timerLeft = null;
let status = 'idle';
let lastTurnKey = null;

// ---------- accesso ----------
$('#codeIn').value = room;
$('#nameIn').value = localStorage.getItem('gi-name') || '';
if (room) $('#codeRow').hidden = true;
show('join');

$('#joinForm').onsubmit = (e) => {
  e.preventDefault();
  const name = $('#nameIn').value.trim();
  const code = $('#codeIn').value.trim().toUpperCase();
  if (!name) { $('#nameIn').focus(); return; }
  if (!/^[A-Z]{4}$/.test(code)) { $('#joinErr').textContent = 'Il codice stanza è di 4 lettere (lo vedi sulla TV).'; return; }
  localStorage.setItem('gi-name', name);
  rememberGame('gira', code, name);
  idStore.setItem('gi-stanza', code);
  room = code;
  const p = new URLSearchParams(location.search);
  p.set('room', room);
  history.replaceState(null, '', location.pathname + '?' + p);
  connect(name);
  keepAwake();
};

function connect(name) {
  show('wait');
  $('#waitText').textContent = 'Collegamento alla TV…';
  net = new Client(room, {
    onStatus: (s) => {
      status = s;
      if (s === 'open') net.send({ type: 'join', id: clientId, name });
      if (s === 'notfound') $('#waitText').textContent = `Stanza ${room} non trovata. Controlla il codice sulla TV… riprovo.`;
      if (s === 'lost' || s === 'error') $('#waitText').textContent = 'Collegamento perso, mi ricollego…';
      renderStatus();
    },
    onMessage: (m) => {
      if (m.type === 'state') {
        V = m.view; me = m.you; online = m.online || []; timerLeft = m.timer;
        if (me < 0) return;
        render();
      } else if (m.type === 'timer') {
        timerLeft = m.left; renderTimer();
      } else if (m.type === 'error') {
        toast(m.text);
      } else if (m.type === 'rejected') {
        forgetGame();
        show('join');
        $('#joinErr').textContent = m.text;
        net = null;
      }
    },
  });
}

function show(id) {
  ['join', 'wait', 'game'].forEach((s) => { $('#' + s).hidden = s !== id; });
}

function renderStatus() {
  $('#conn').className = 'dot ' + (status === 'open' ? 'on' : '');
}

function toast(t) {
  const el = $('#toast');
  el.textContent = t;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2500);
}

function send(action) { net?.send({ type: 'act', action }); }

async function keepAwake() {
  try { await navigator.wakeLock?.request('screen'); } catch { /* non supportato */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });

// ---------- disegno ----------
function render() {
  show('game');
  renderStatus();
  const p = V.players[me];
  $('#myName').textContent = p.name;
  $('#myManche').textContent = euro(p.manche);
  $('#myGame').textContent = euro(p.game);
  $('#roomLbl').textContent = room;

  const myTurn = V.phase === 'play' && V.turn === me;
  const turnKey = `${V.round}-${V.mancheInRound}-${V.turn}-${V.phase}`;
  if (myTurn && turnKey !== lastTurnKey) { navigator.vibrate?.([120, 60, 120]); sfx.turn(); }
  lastTurnKey = turnKey;
  if (!myTurn && mode) closeMode(false);
  if (myTurn && mode === 'vowel' && V.step !== 'choose') mode = null;

  $('#msg').textContent = V.message?.text || '';
  $('#msg').className = 'message ' + (V.message?.kind || '');

  // tabellone in miniatura
  const pick = myTurn && V.step === 'fastPick';
  renderBoard($('#miniBoard'), V.puzzle, { pickable: pick, onPick: (num) => send({ type: 'pick', num }) });
  $('#miniCat').textContent = V.puzzle?.category || '';
  $('#boardWrap').hidden = !V.puzzle;

  const rk = ranking(V.players);
  const myPos = rk.find((r) => r.i === me)?.pos;
  $('#myPos').textContent = V.phase === 'lobby' ? '' : `${myPos}° su ${V.players.length}`;
  $('#others').innerHTML = V.phase === 'lobby' ? '' : '<div class="rktitle">Classifica</div>' + rk.map(({ i, pos }) => {
    const o = V.players[i];
    return `<div class="rkrow ${i === me ? 'me' : ''} ${i === V.turn && V.phase === 'play' ? 'turn' : ''}"><span class="rkpos">${pos}°</span><i class="dot ${online.includes(o.id) ? 'on' : ''}"></i><span class="rkname">${esc(o.name)}${i === me ? ' (tu)' : ''}</span><small>${euro(o.manche)}</small><b>${euro(o.game)}</b></div>`;
  }).join('');

  $('#actions').innerHTML = actionsHtml(myTurn, p);
  document.body.classList.toggle('myturn', myTurn);
  renderTimer();
}

function renderTimer() {
  const el = $('#ptimer');
  if (!el) return;
  el.textContent = timerLeft !== null && timerLeft !== undefined ? `⏱ ${timerLeft}s` : '';
}

function keyboard(letters, kind) {
  return `<div class="kbd ${kind}">${letters.map((l) => `<button data-letter="${l}" data-kind="${kind}" ${V.called.includes(l) ? 'disabled' : ''}>${l}</button>`).join('')}</div>`;
}

function actionsHtml(myTurn, p) {
  if (V.phase === 'lobby') {
    return `<div class="info"><h2>Sei dentro! 🎉</h2><p>Aspetta che la partita venga avviata dalla TV.</p>
      <ul class="plist">${V.players.map((o) => `<li>${esc(o.name)}</li>`).join('')}</ul>
      <button class="small ghost" data-do="leave">Esci</button></div>`;
  }
  if (V.phase === 'end') {
    const rank = [...V.players].sort((a, b) => b.game - a.game);
    return `<div class="info"><h2>${esc(V.message?.text || 'Fine!')}</h2><ol class="ranking">${rank.map((o) => { const st = V.stats?.[V.players.indexOf(o)]; return `<li><span>${esc(o.name)}${st ? `<small>${st.solved} indovinate${st.avg !== null ? `, media ${st.avg}% scoperto` : ''}</small>` : ''}</span><b>${euro(o.game)}</b></li>`; }).join('')}</ol></div>`;
  }
  if (V.phase === 'mancheEnd') {
    return `<div class="info"><p class="sol">${esc(V.puzzle?.solution || '')}</p>${V.levelNote ? `<p><b>${esc(V.levelNote.text)}</b></p>` : ''}<p>Prossima manche tra poco…</p></div>`;
  }
  if (!myTurn) {
    const who = V.players[V.turn]?.name;
    return `<div class="info wait"><p>Tocca a <b>${esc(who)}</b></p>${V.typing ? '<p class="muted">sta scrivendo la soluzione…</p>' : ''}</div>`;
  }
  if (mode === 'solve') return '';

  // --- round veloce ---
  if (V.step === 'fastPick') {
    const any = V.puzzle.cells.some((c) => c.used && !c.ch);
    return any
      ? '<div class="info turn"><h2>Tocca a te!</h2><p><b>Round veloce: niente ruota.</b> Tocca il <b>numero di una casella bianca</b> sul tabellone qui sopra: la lettera si scopre. Poi potrai dare la soluzione (1000 €).</p><p class="muted">Dal round 2 si gira la ruota e si dicono le lettere.</p></div>'
      : '<div class="info turn"><h2>Tocca a te!</h2><button class="big gold" data-do="solve">Dai la soluzione</button></div>';
  }
  if (V.step === 'fastSolve') {
    return `<div class="info turn"><h2>Sai la soluzione? <span id="ptimer"></span></h2>
      <button class="big gold" data-do="solve">Sì, do la soluzione</button>
      <button class="big ghost" data-do="pass">Passo</button></div>`;
  }

  // --- round classico ---
  if (V.step === 'spinning') return '<div class="info turn"><h2>La ruota gira… 🎡</h2><p>Guarda la TV!</p></div>';
  if (V.step === 'consonant') {
    const w = WHEEL[V.wedge];
    const label = w?.mystery && V.mysteryActive ? `MISTERO (${w.v} €)` : euro(w?.v);
    return `<div class="info turn"><h2>${label} — scegli una consonante</h2>${keyboard(CONSONANTS, 'cons')}</div>`;
  }
  if (V.step === 'mystery') {
    return `<div class="info turn"><h2>Spicchio MISTERO!</h2>
      <button class="big gold" data-do="take">Prendo ${euro(500 * V.pendingCount)}</button>
      <button class="big red" data-do="flip">Scopro la carta: 5000 € o BANCAROTTA?</button></div>`;
  }
  if (V.step === 'choose') {
    if (mode === 'vowel') {
      return `<div class="info turn"><h2>Quale vocale? (−250 €)</h2>${keyboard(VOWEL_LIST, 'vow')}<button class="small ghost" data-do="cancel">Annulla</button></div>`;
    }
    const canSpin = V.consonantsLeft;
    const canVowel = p.manche >= VOWEL_COST && V.vowelsLeft;
    const note = !V.consonantsLeft ? '<p class="muted">Le consonanti sono finite: puoi solo comprare vocali o dare la soluzione.</p>' : '';
    return `<div class="info turn"><h2>Tocca a te!</h2>${note}<p class="muted">Gira la ruota, poi scegli una consonante: se c'è vinci il valore dello spicchio per ogni lettera.</p>
      <button class="big spin" data-do="spin" ${canSpin ? '' : 'disabled'}>🎡 GIRA LA RUOTA</button>
      <button class="big" data-do="vowel" ${canVowel ? '' : 'disabled'}>Compra una vocale (250 €)</button>
      <button class="big gold" data-do="solve">Dai la soluzione</button></div>`;
  }
  return '';
}

// ---------- azioni ----------
document.addEventListener('click', (e) => {
  const k = e.target.closest('[data-letter]');
  if (k && !k.disabled) {
    if (k.dataset.kind === 'cons') send({ type: 'consonant', letter: k.dataset.letter });
    else { send({ type: 'vowel', letter: k.dataset.letter }); mode = null; }
    k.disabled = true;
    return;
  }
  const b = e.target.closest('[data-do]');
  if (!b || b.disabled) return;
  const d = b.dataset.do;
  if (d === 'spin') { send({ type: 'spin' }); b.disabled = true; }
  else if (d === 'vowel') { mode = 'vowel'; render(); }
  else if (d === 'cancel') { mode = null; render(); }
  else if (d === 'solve') openSolve();
  else if (d === 'pass') send({ type: 'pass' });
  else if (d === 'take') send({ type: 'mystery', choice: 'take' });
  else if (d === 'flip') send({ type: 'mystery', choice: 'flip' });
  else if (d === 'leave') { net?.send({ type: 'leave' }); forgetGame(); idStore.removeItem('gi-stanza'); location.reload(); }
});

function openSolve() {
  mode = 'solve';
  $('#solveIn').value = '';
  $('#solveModal').hidden = false;
  $('#solveIn').focus();
  send({ type: 'typing', on: true });
  render();
}
function closeMode(notify = true) {
  if (mode === 'solve') {
    $('#solveModal').hidden = true;
    if (notify) send({ type: 'typing', on: false });
  }
  mode = null;
}
$('#solveForm').onsubmit = (e) => {
  e.preventDefault();
  const text = $('#solveIn').value.trim();
  if (!text) return;
  $('#solveModal').hidden = true;
  mode = null;
  send({ type: 'solve', text });
};
$('#solveCancel').onclick = () => { closeMode(true); render(); };

if (isLocal()) document.title += ' (locale)';

// Rientro automatico: se il telefono era già in questa stanza, si ricollega da solo.
try {
  const last = JSON.parse(localStorage.getItem('ultima-partita') || 'null');
  if (last && last.game === 'gira' && room && last.room === room && idStore.getItem('gi-stanza') === room && $('#nameIn').value && Date.now() - last.t < 12 * 3600e3) $('#joinForm').requestSubmit();
} catch { /* ignora */ }

// il suono "tocca a te" può partire solo dopo che si è toccato lo schermo
['pointerdown', 'touchstart', 'click'].forEach((e) => document.addEventListener(e, unlockAudio, true));
