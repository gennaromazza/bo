// Telefono del giocatore di Coppie Geniali: scelta del livello, tavolo per girare le carte,
// Furbetto, risposte lampo e quaderno finale.
import { Client, isLocal, rememberGame, forgetGame } from '../../js/net.js';
import { unlockAudio, sfx } from '../../js/sound.js';
import { LIVELLI, LV_ICO, LV_DESC } from './engine.js';
import { faccia, COLORE_MAZZO } from './carte.js';
import { parla, leggi, REGOLE } from './voce.js';
import { PREFIX, esc, pti, tinta, logo } from './comune.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
let room = (params.get('room') || '').toUpperCase();
const idStore = isLocal() ? sessionStorage : localStorage;
let clientId = idStore.getItem('coppie-id');
if (!clientId) { clientId = 'p' + Math.random().toString(36).slice(2, 10); idStore.setItem('coppie-id', clientId); }

let net = null;
let V = null;
let ME = null;
let recv = 0;
let lastKey = '';
let prev = null;

$('#logo').innerHTML = logo('COPPIE\nGENIALI');

// ---------- accesso ----------
$('#codeIn').value = room;
$('#nameIn').value = localStorage.getItem('coppie-nome') || localStorage.getItem('mattoncini-nome') || localStorage.getItem('castello-nome') || localStorage.getItem('gi-name') || '';
if (room) $('#codeRow').hidden = true;
show('join');

$('#joinForm').onsubmit = (e) => {
  e.preventDefault();
  unlockAudio();
  const name = $('#nameIn').value.trim();
  const code = $('#codeIn').value.trim().toUpperCase();
  if (!name) { $('#nameIn').focus(); return; }
  if (!/^[A-Z]{4}$/.test(code)) { $('#joinErr').textContent = 'Il codice è di 4 lettere: lo vedi sulla TV.'; $('#codeRow').hidden = false; return; }
  localStorage.setItem('coppie-nome', name);
  room = code;
  rememberGame('coppie', room, name);
  const p = new URLSearchParams(location.search);
  p.set('room', room);
  history.replaceState(null, '', location.pathname + '?' + p);
  connect(name);
  keepAwake();
};

const mioLivello = () => Number(localStorage.getItem('coppie-lv')) || 1;

function connect(name) {
  show('pagina');
  $('#pagina').innerHTML = attesa('🔌', 'Mi collego…', 'Cerco il tavolo sulla TV.');
  net = new Client(room, {
    prefix: PREFIX,
    onStatus: (s) => {
      if (s === 'open') net.send({ type: 'join', id: clientId, name, lv: mioLivello() });
      if (s === 'notfound' && !V) $('#pagina').innerHTML = attesa('🔎', `Stanza ${esc(room)} non trovata`, 'Controlla il codice sulla TV… riprovo.');
      const st = $('#stato');
      st.textContent = s === 'open' ? '' : 'Collegamento perso, mi ricollego…';
      st.className = 'stato-tel ' + (s === 'open' ? '' : 'bad');
    },
    onMessage: (m) => {
      if (m.type === 'state') { prev = V; V = m.view; ME = m.me; recv = Date.now(); if (ME && ME.i >= 0) render(); }
      else if (m.type === 'error') toast(m.text);
      else if (m.type === 'rejected') { forgetGame(); show('join'); $('#joinErr').textContent = m.text; net = null; }
    },
  });
}

function show(id) {
  $('#join').hidden = id !== 'join';
  $('#pagina').hidden = id !== 'pagina';
  $('#gioco').hidden = id !== 'gioco';
}
let toastT = null;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400); }
async function keepAwake() { try { await navigator.wakeLock?.request('screen'); } catch { /* ignora */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && net) keepAwake(); });
const act = (action) => net?.send({ type: 'act', action });
const attesa = (ico, t, p) => `<div class="attesa"><span class="grande">${ico}</span><h2>${t}</h2><p>${p || ''}</p></div>`;
const nome = (i) => V.players[i]?.name || '';
const classificaPos = () => V.players.map((p, i) => i).sort((a, b) => V.players[b].score - V.players[a].score).indexOf(ME.i) + 1;

// =====================================================================
//  PAGINE (sala d'ingresso e fine)
// =====================================================================
function pagina() {
  const me = V.players[ME.i];
  if (V.phase === 'lobby') {
    const modo = V.settings.mode === 'lampo' ? '⚡ Lampo: tutti insieme, vince il più veloce' : '🦊 A turno, con i Furbetti';
    return `<div class="intesta"><div class="logo">${logo('CIAO ' + me.name.toUpperCase())}</div></div>
      <div class="foglio"><h2>Che giocatore sei?</h2><div class="livelli">${[1, 2, 3].map((lv) => `<button class="livello ${ME.lv === lv ? 'sel' : ''}" data-lv="${lv}">
        <span class="ico">${LV_ICO[lv]}</span><span class="col">${LIVELLI[lv]}<small>${LV_DESC[lv]}</small></span></button>`).join('')}</div>
        <p class="sotto">Ognuno porta in tavola carte del suo livello: piccoli e grandi giocano insieme!</p></div>
      <div class="foglio"><p class="sotto" style="margin:0 0 10px">Si gioca: <b>${modo}</b></p>
        <button class="btn blu" data-ascolta>🔊 Ascolta come si gioca</button></div>
      <p class="piccolo">Quando ci sono tutti, si parte dalla TV.</p>
      <button class="btn bianco" data-esci>Esci</button>`;
  }
  if (V.phase === 'deal') return attesa('🦉', 'Mescolo le carte…', 'Guarda la TV!');
  if (V.phase === 'end') {
    const pos = classificaPos();
    const learned = Array.isArray(V.learned) ? V.learned : [];
    return attesa(['🏆', '🥈', '🥉'][pos - 1] || '🦉', pos === 1 ? 'Hai vinto!' : `Sei arrivato ${pos}°`,
      `${pti(me.score)} punti · ${me.pairs} coppie`) +
      `<div class="foglio quaderno tel-q"><h3>📒 Il quaderno della serata</h3>${learned.map((pr) => `<div class="nota-q" style="--c:${COLORE_MAZZO[pr.deck]}"><p>${esc(pr.fatto)}</p></div>`).join('') || '<p class="sotto">Nessuna curiosità questa volta.</p>'}</div>
      <p class="piccolo">Per un'altra partita, guardate la TV.</p>`;
  }
  return attesa('📺', 'Guarda la TV!', '');
}

document.addEventListener('click', (e) => {
  const lv = e.target.closest('[data-lv]');
  if (lv) { const n = Number(lv.dataset.lv); localStorage.setItem('coppie-lv', String(n)); act({ type: 'level', lv: n }); navigator.vibrate?.(15); }
  if (e.target.closest('[data-ascolta]')) { unlockAudio(); parla(REGOLE[V?.settings?.mode || 'turno'], { subito: true, forza: true }); }
  if (e.target.closest('[data-leggi]') && V?.q) { parla(leggi(V.cards[V.q.shown]?.f), { subito: true, forza: true }); }
  if (e.target.closest('[data-esci]')) { net?.send({ type: 'leave' }); forgetGame(); location.href = '../index.html'; }
  const c = e.target.closest('#tTavolo .carta');
  if (c) tocca(Number(c.dataset.i));
});

// =====================================================================
//  TAVOLO
// =====================================================================
function cosaPossoFare() {
  const ph = V.phase;
  if (ph === 'turn' && ME.myTurn) return 'flip';
  if (ph === 'turn' && V.picks.length === 1 && ME.guess < 0 && V.players.length > 1) return 'guess';
  if (ph === 'ask' && ME.answer < 0) return 'answer';
  return null;
}
function tocca(i) {
  const cosa = cosaPossoFare();
  const c = V.cards[i];
  if (!cosa || !c || c.gone || c.f) return;
  if (cosa === 'flip') { act({ type: 'flip', pos: i }); navigator.vibrate?.(20); }
  if (cosa === 'guess') { act({ type: 'guess', pos: i }); ME.guess = i; navigator.vibrate?.(20); sfx.tick(); disegna(); }
  if (cosa === 'answer') { act({ type: 'answer', pos: i }); ME.answer = i; navigator.vibrate?.(20); sfx.tick(); disegna(); }
}

function render() {
  if (prev && prev.phase !== V.phase) navigator.vibrate?.([30, 20, 30]);
  if (V.phase === 'end') localStorage.setItem('coppie-lv', String(ME.lv));
  if (['lobby', 'deal', 'end'].includes(V.phase)) {
    show('pagina');
    const me = V.players[ME.i];
    const k = JSON.stringify([V.phase, V.scene, ME.lv, me.name, me.score, V.settings.mode]);
    if (k !== lastKey) { lastKey = k; $('#pagina').innerHTML = pagina(); }
    return;
  }
  lastKey = '';
  show('gioco');
  // il mio turno appena cominciato: vibra forte
  if (V.phase === 'turn' && ME.myTurn && !(prev?.phase === 'turn' && prev.turn === V.turn)) { navigator.vibrate?.([80, 40, 80]); sfx.join(); }
  disegna();
}

function disegna() {
  const t = $('#tTavolo');
  if (t.children.length !== V.cards.length) {
    t.style.setProperty('--cols', V.cols);
    t.style.setProperty('--rows', V.rows);
    t.innerHTML = V.cards.map((c, i) => `<div class="carta" data-i="${i}"><div class="dentro"><div class="retro"><span>🦉</span></div><div class="fronte"></div></div></div>`).join('');
  }
  const peek = new Map((ME.peek?.cards || []).map((p) => [p.pos, p.f]));
  const L = V.last;
  const cosa = cosaPossoFare();
  V.cards.forEach((c, i) => {
    const el = t.children[i];
    const f = c.f || peek.get(i);
    const key = f ? JSON.stringify(f) : '';
    if (el.dataset.k !== key) { el.dataset.k = key; if (f) el.querySelector('.fronte').innerHTML = faccia(f); }
    if (c.d) el.style.setProperty('--c', COLORE_MAZZO[c.d]);
    el.classList.toggle('su', !!f);
    el.classList.toggle('presa', c.gone);
    el.classList.toggle('sbircia', peek.has(i));
    el.classList.toggle('mia', (V.phase === 'turn' && ME.guess === i) || (['ask', 'answer'].includes(V.phase) && ME.answer === i));
    el.classList.toggle('scelta', V.picks.includes(i) || (V.q && i === V.q.shown));
    el.classList.toggle('attiva', !!cosa && !c.gone && !c.f);
    el.classList.remove('giusta', 'sbagliata');
  });
  if (L && ['match', 'miss', 'steal', 'answer'].includes(V.phase)) {
    const cls = V.phase === 'miss' ? 'sbagliata' : 'giusta';
    const quali = V.phase === 'answer' ? [L.shown, L.partner] : V.phase === 'steal' ? [L.picks[0], L.partner] : L.picks;
    quali.forEach((i) => t.children[i]?.classList.add(cls));
  }
  const me = V.players[ME.i];
  $('#gNome').innerHTML = `<span class="av" style="background:${tinta(ME.i)}">${esc(me.name[0].toUpperCase())}</span> ${esc(me.name)}`;
  $('#gPunti').textContent = `${pti(me.score)} punti`;
  istruzione();
  tempo();
}

function istruzione() {
  const ph = V.phase;
  const L = V.last;
  let m = '';
  let cls = '';
  if (ph === 'turn') {
    if (ME.myTurn) { m = V.picks.length ? '🎯 Ora gira la seconda carta!' : '🎯 Tocca a te! Gira due carte'; cls = 'mio'; }
    else if (V.picks.length === 1 && V.players.length > 1) {
      m = ME.guess >= 0 ? '🦊 Hai scelto! Se sbaglia, la coppia è tua…' : '🦊 Furbetto! Dove si nasconde la compagna? Tocca una carta';
      cls = ME.guess >= 0 ? '' : 'furbo';
    } else m = `👀 Tocca a ${esc(nome(V.turn))}. Guarda bene!`;
  }
  if (ME.peek) { m = '👀 Occhiolino! Solo tu vedi queste due carte: ricordale!'; cls = 'mio'; }
  if (ph === 'match' && !ME.peek) m = L.who === ME.i ? `✨ Coppia tua! +${L.pts}` : L.furbi.includes(ME.i) ? '🦊 L\'avevi capito: +3!' : `✨ Coppia per ${esc(nome(L.who))}`;
  if (ph === 'miss') m = L.who === ME.i ? '❌ Non sono compagne… ricordati dove sono!' : '❌ Niente coppia: memorizza!';
  if (ph === 'steal') m = L.thief === ME.i ? '🦊 Che furbetto! La coppia è tua: +10' : L.furbi.includes(ME.i) ? '🦊 Anche tu l\'avevi capito: +3' : `🦊 ${esc(nome(L.thief))} ruba la coppia!`;
  if (ph === 'show') m = V.ripasso ? '👀 Ripasso! Guarda bene le carte' : '👀 Memorizza dove sono le carte!';
  if (ph === 'ask') {
    m = ME.answer >= 0 ? '✅ Risposta data! Aspetta gli altri…'
      : `⚡ Trova la compagna di <span class="cerca" data-leggi><span class="carta su" style="--c:${COLORE_MAZZO[V.cards[V.q.shown]?.d]}"><span class="dentro"><span class="retro"></span><span class="fronte">${faccia(V.cards[V.q.shown]?.f)}</span></span></span></span> <button class="ascolta-mini" data-leggi>🔊</button>`;
    cls = ME.answer >= 0 ? '' : 'mio';
  }
  if (ph === 'answer') {
    const r = L.res.find((x) => x.i === ME.i);
    m = r?.ok ? `✅ Giusto! +${r.pts}${r.rank === 1 ? ' ⚡ il più veloce!' : ''}` : r ? '❌ Era quella che brilla in verde' : '⏰ Ecco dov\'era!';
    cls = r?.ok ? 'mio' : '';
  }
  const el = $('#istr');
  if (el.dataset.m !== m) { el.dataset.m = m; el.innerHTML = m; el.className = 'istruzione ' + cls; }
  const fatto = L?.pair && ['match', 'steal', 'answer'].includes(ph) && !L.pair.special ? `<div class="foglio fatto-tel"><b>🦉 Lo sapevi?</b> ${esc(L.pair.fatto)}</div>` : '';
  const p = $('#piede');
  if (p.dataset.h !== fatto) { p.dataset.h = fatto; p.innerHTML = fatto; }
}

function tempo() {
  if (!V || !ME || $('#gioco').hidden) return;
  const el = $('#gTempo');
  const conT = (V.phase === 'turn' && ME.myTurn) || (V.phase === 'ask' && ME.answer < 0);
  if (!conT || V.left == null) { el.textContent = ''; return; }
  const l = Math.max(0, V.left - Math.floor((Date.now() - recv) / 1000));
  el.textContent = '⏱ ' + l;
  el.classList.toggle('urgente', l <= 5);
}
setInterval(tempo, 500);

// entra subito se il telefono stava già giocando in questa stanza
if (room && localStorage.getItem('coppie-nome')) {
  try {
    const last = JSON.parse(localStorage.getItem('ultima-partita') || 'null');
    if (last?.game === 'coppie' && last.room === room) { connect(localStorage.getItem('coppie-nome')); keepAwake(); }
  } catch { /* ignora */ }
}
