// Schermo TV del Castello delle Ombre.
// Modalità normale: questa pagina è l'arbitro (tiene la partita e parla con i telefoni).
// Con ?spettatore=1 è solo uno schermo che guarda: utile a chi gioca da lontano.
import * as E from './engine.js';
import { DOMANDE } from './domande.js';
import * as A from './atmosfera.js';
import { Host, Client, randomCode, isLocal, swapId, sameName } from '../../js/net.js';
import { EMBLEMA_LEALE, EMBLEMA_TRADITORE } from './emblemi.js';

/* global qrcode */
const $ = (s) => document.querySelector(s);
const PREFIX = 'castello-ombre-v1-';
const params = new URLSearchParams(location.search);
const SPETTATORE = params.has('spettatore');
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const euro = (n) => '€' + Number(n || 0).toLocaleString('it-IT');


// ---------- stanza ----------
let code = (params.get('room') || '').toUpperCase();
if (!/^[A-Z]{4}$/.test(code)) {
  code = randomCode();
  params.set('room', code);
  history.replaceState(null, '', location.pathname + '?' + params);
}
const SAVE_KEY = 'castello-save-' + code;

// ---------- scenografia: candele e braci ----------
[[4, 9], [9, 14], [14, 7], [86, 11], [91, 16], [96, 8]].forEach(([x, h]) => {
  const c = document.createElement('div');
  c.className = 'candela';
  c.style.left = x + 'vw'; c.style.height = h + 'vh';
  c.innerHTML = '<div class="alone"></div><div class="fiamma"></div>';
  c.querySelector('.fiamma').style.animationDuration = (1 + Math.random()) + 's';
  $('#candele').appendChild(c);
});
for (let i = 0; i < 18; i++) {
  const b = document.createElement('div');
  b.className = 'brace';
  b.style.left = Math.random() * 100 + 'vw';
  b.style.animationDuration = 8 + Math.random() * 10 + 's';
  b.style.animationDelay = -Math.random() * 15 + 's';
  $('#braci').appendChild(b);
}

// ---------- audio ----------
let muto = localStorage.getItem('castello-muto') === '1';
const suono = (fn) => { if (!muto) { try { fn(); } catch { /* ignora */ } } };
$('#bAudio').textContent = muto ? 'Audio: no' : 'Audio: sì';
$('#bAudio').onclick = () => {
  muto = !muto; localStorage.setItem('castello-muto', muto ? '1' : '0');
  $('#bAudio').textContent = muto ? 'Audio: no' : 'Audio: sì';
  if (muto) A.ventoOff(); else { A.avviaAudio(); if (V?.phase === 'night') A.ventoOn(0.12); }
};
$('#bSchermo').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); };

// =====================================================================
//  ARBITRO (TV principale)
// =====================================================================
let S = null;
let host = null;
let client = null;
const connPlayer = new Map(); // connId -> id giocatore
const watchers = new Set();   // connId degli schermi spettatori
let lastSent = '';

function loadGame() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; } }
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { /* spazio esaurito */ } }
function settingsSaved() { try { return JSON.parse(localStorage.getItem('castello-set')) || {}; } catch { return {}; } }

function online() { return [...new Set(connPlayer.values())]; }

function broadcast(force = false) {
  const now = Date.now();
  const view = E.publicView(S, now);
  view.online = online().map((id) => S.players.findIndex((p) => p.id === id)).filter((i) => i >= 0);
  view.code = code;
  const key = JSON.stringify(view);
  if (!force && key === lastSent) return;
  lastSent = key;
  for (const c of watchers) host.send(c, { type: 'state', view });
  for (const [c, pid] of connPlayer) host.send(c, { type: 'state', view, me: E.privateView(S, pid, now) });
  render(view);
}

function update() { saveGame(); broadcast(true); }

function handleMessage(connId, m) {
  if (!m || typeof m !== 'object') return;
  if (m.type === 'watch') { watchers.add(connId); host.send(connId, { type: 'state', view: { ...E.publicView(S, Date.now()), code } }); return; }
  if (m.type === 'join') {
    let isNew = !S.players.some((p) => p.id === String(m.id));
    if (isNew) {
      // stesso nome di un giocatore scollegato: è lui che rientra da un altro browser
      const on = new Set(connPlayer.values());
      const old = S.players.find((p) => sameName(p.name, m.name) && !on.has(p.id));
      if (old) { S = swapId(S, old.id, String(m.id)); m.name = old.name; isNew = false; }
    }
    const p = E.addPlayer(S, String(m.id), String(m.name || '').trim());
    if (!p) {
      host.send(connId, { type: 'rejected', text: S.phase === 'lobby' ? 'Il castello è pieno (massimo 10 giocatori).' : 'La partita è già iniziata: aspetta la prossima.' });
      return;
    }
    for (const [c, pid] of connPlayer) if (pid === p.id && c !== connId) connPlayer.delete(c);
    connPlayer.set(connId, p.id);
    if (isNew) suono(() => A.porta());
    update();
    return;
  }
  const pid = connPlayer.get(connId);
  if (!pid) return;
  if (m.type === 'leave') { E.removePlayer(S, pid); connPlayer.delete(connId); update(); return; }
  if (m.type === 'act') {
    const res = E.act(S, pid, m.action || {}, Date.now());
    if (res?.error) { host.send(connId, { type: 'error', text: res.error }); return; }
    update();
  }
}

function startHost() {
  S = loadGame() || E.createGame(settingsSaved());
  if (params.has('veloce')) S.settings = { ...S.settings, night: 12000, discussion: 20000 }; // solo per le prove
  host = new Host(code, {
    prefix: PREFIX,
    onReady: () => { const r = $('#rete'); r.textContent = 'Portone aperto: i giocatori possono entrare.'; r.className = 'stato-rete ok'; },
    onError: (t, fatal) => { const r = $('#rete'); r.textContent = t; r.className = 'stato-rete ' + (fatal ? 'bad' : ''); },
    onMessage: handleMessage,
    onClose: (connId) => { connPlayer.delete(connId); watchers.delete(connId); broadcast(true); },
  });
  setInterval(() => {
    if (E.tick(S, Date.now())) saveGame();
    broadcast();
  }, 400);

  // impostazioni nella sala d'ingresso
  const set = S.settings;
  $('#optDisc').value = String(set.discussion);
  $('#optNotte').value = String(set.night);
  const salva = () => {
    S.settings.discussion = Number($('#optDisc').value);
    S.settings.night = Number($('#optNotte').value);
    localStorage.setItem('castello-set', JSON.stringify(S.settings));
    update();
  };
  $('#optDisc').onchange = salva; $('#optNotte').onchange = salva;
  $('#avvia').onclick = () => {
    A.avviaAudio();
    if (E.startGame(S, DOMANDE, Date.now())) update();
  };
  $('#bPiu').onclick = () => { E.hostControl(S, 'plus', Date.now()); update(); };
  $('#bVota').onclick = () => { E.hostControl(S, 'vote', Date.now()); update(); };
  $('#bSalta').onclick = () => { E.hostControl(S, 'skip', Date.now()); update(); };
  $('#bNuova').onclick = () => {
    if (S.phase !== 'end' && !confirm('Interrompere la partita e tornare alla sala d\'ingresso?')) return;
    const g = E.createGame(S.settings);
    S.players.forEach((p) => E.addPlayer(g, p.id, p.name));
    S = g; update();
  };
  document.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm]');
    if (!rm || S.phase !== 'lobby') return;
    const id = S.players[Number(rm.dataset.rm)]?.id;
    if (!id) return;
    E.removePlayer(S, id);
    for (const [c, pid] of connPlayer) if (pid === id) { host.send(c, { type: 'rejected', text: 'Sei stato accompagnato fuori dal castello.' }); connPlayer.delete(c); }
    update();
  });
  drawQR();
  broadcast(true);
}

function baseUrl(page) {
  const u = new URL(page, location.href);
  u.search = '';
  u.searchParams.set('room', code);
  if (isLocal()) u.searchParams.set('local', '1');
  return u;
}
function drawQR() {
  const url = baseUrl('play.html').toString();
  const qr = qrcode(0, 'M');
  qr.addData(url); qr.make();
  $('#qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 1, scalable: true });
  $('#codice').textContent = code;
  $('#url').textContent = url.replace(/^https?:\/\//, '');
  const sp = baseUrl('tv.html'); sp.searchParams.set('spettatore', '1');
  $('#spett').innerHTML = `Chi gioca da lontano apre sul telefono il link qui sopra e, su un computer o tablet, lo schermo del castello: <code>${esc(sp.toString().replace(/^https?:\/\//, ''))}</code> (oppure lo segue in videochiamata).`;
}

// =====================================================================
//  SPETTATORE (schermo a distanza)
// =====================================================================
function startSpectator() {
  $('#comandi').querySelectorAll('#bPiu,#bVota,#bSalta,#bNuova').forEach((b) => b.remove());
  $('#ingTesto').textContent = `Stai guardando il castello ${code} da lontano. Gioca con il telefono come tutti gli altri.`;
  $('#entra').textContent = 'Guarda il castello';
  client = new Client(code, {
    prefix: PREFIX,
    onStatus: (s) => {
      if (s === 'open') client.send({ type: 'watch' });
      if (s === 'notfound') mostraAttesa(`Castello ${code} non trovato. Controlla che la TV sia accesa… riprovo.`);
      if (s === 'lost' || s === 'error') mostraAttesa('Collegamento perso, mi ricollego…');
    },
    onMessage: (m) => { if (m.type === 'state') { recv = Date.now(); render(m.view); } },
  });
  mostraAttesa('Collegamento al castello…');
  // il conto alla rovescia scorre anche tra un messaggio e l'altro
  setInterval(() => { if (V && V.left != null) aggiornaOrologio(Math.max(0, V.left - Math.floor((Date.now() - recv) / 1000))); }, 500);
}
let recv = 0;
function mostraAttesa(t) {
  if (V) return;
  nascondiTutto();
  $('#sCentro').hidden = false;
  $('#cTitolo').textContent = 'Il castello è lontano';
  $('#cSotto').textContent = t;
}

// =====================================================================
//  DISEGNO DELLE SCENE
// =====================================================================
let V = null;
let lastScene = -1;
let lastPhase = null;
let timers = [];
let sussT = null;
let totale = 1;
const G = { hidden: new Set(), badges: {}, scelto: null, buio: false, vivo: null }; // stato della galleria guidato dalle animazioni

const nome = (i) => V.players[i]?.name || '?';

function nascondiTutto() {
  ['#sLobby', '#sCentro', '#sMissione', '#sSospetti', '#sCarta', '#sFine'].forEach((s) => { $(s).hidden = true; });
}
function pulisci() {
  timers.forEach(clearTimeout); timers = [];
  clearInterval(sussT); sussT = null;
  nascondiTutto();
  G.hidden = new Set(); G.badges = {}; G.scelto = null; G.buio = false; G.vivo = null;
  $('#galleria').hidden = false;
  $('#cielo').style.filter = ''; $('#luna').style.opacity = '';
  $('#cRiga').textContent = ''; $('#cExtra').textContent = '';
  $('#cTitolo').className = 'annuncio'; $('#kTitolo').className = 'annuncio';
  $('#orologio').classList.remove('grande');
  if ($('#orologio').parentElement !== $('.scena')) $('#galleria').before($('#orologio'));
}
// Pianifica un evento della scena. Se la scena è già avanzata (es. spettatore entrato a metà) lo esegue subito in silenzio.
function later(offset, ms, fn) {
  const d = ms - offset;
  if (d <= 0) fn(true);
  else timers.push(setTimeout(() => fn(false), d));
}
function lampo(id) { const l = $(id); l.classList.remove('via'); void l.offsetWidth; l.classList.add('via'); }

function render(view) {
  V = view;
  recv = Date.now();
  const enter = V.scene !== lastScene || V.phase !== lastPhase;
  const phaseChanged = V.phase !== lastPhase;
  lastScene = V.scene; lastPhase = V.phase;

  // intestazione
  const inGioco = V.phase !== 'lobby';
  $('#testata').classList.toggle('piccola', inGioco);
  $('#angGiorno').hidden = !inGioco || V.phase === 'end';
  $('#angGiorno').innerHTML = `<small>${V.finalActive ? 'IL FINALE' : 'GIORNO'}</small><span class="oro">${V.finalActive ? '✦' : toRoman(V.day)}</span>`;
  $('#angPremio').hidden = !inGioco;
  $('#premio').textContent = euro(V.pot);
  const vivi = V.players.filter((p) => p.alive).length;
  $('#sottotitolo').textContent = inGioco ? `${vivi} anime nel castello · ${V.nTraitors === 1 ? 'un Traditore' : V.nTraitors + ' Traditori'} all'inizio` : `Stanza ${V.code || code}`;

  // comandi della TV
  if (!SPETTATORE) {
    $('#bPiu').hidden = V.phase !== 'table';
    $('#bVota').hidden = V.phase !== 'table';
    $('#bSalta').hidden = V.phase !== 'roles';
    $('#bNuova').hidden = V.phase === 'lobby';
  }

  if (enter) {
    pulisci();
    totale = Math.max(1, V.left || 1);
    const offset = sceneOffset();
    (ENTRA[V.phase] || (() => {}))(offset, phaseChanged);
  }
  totale = Math.max(totale, V.left || 0);
  (AGGIORNA[V.phase] || (() => {}))();
  avvisoUsciti();
  aggiornaOrologio(V.left);
  galleria();
}

// quanto tempo è già passato nella scena (per chi si collega a metà)
function sceneOffset() {
  if (V.left == null) return 0;
  const n = V.players.length;
  let dur = null;
  if (V.phase === 'reveal') dur = E.revealDuration(V.reveal.order.length) - (V.reveal.tie ? 9000 : 0);
  if (V.phase === 'breakfast') dur = E.breakfastDuration(V.breakfast.entries.length);
  if (V.phase === 'finalReveal') dur = E.finalRevealDuration(V.finalReveal.list.length);
  if (!dur) return 0;
  void n;
  return Math.max(0, dur - V.left * 1000 - 1000);
}

const FASI_OROLOGIO = ['roles', 'mission', 'table', 'vote', 'night', 'final'];
function aggiornaOrologio(left) {
  const o = $('#orologio');
  const vis = left != null && FASI_OROLOGIO.includes(V.phase) && !(V.phase === 'mission' && V.mission?.showing);
  o.hidden = !vis;
  if (!vis) return;
  $('#contoNum').textContent = mmss(left);
  $('#arco').style.strokeDashoffset = String(276.5 * (1 - left / totale));
  const urg = left <= 10 && ['table', 'vote', 'night', 'final'].includes(V.phase);
  o.classList.toggle('urgente', urg);
  if (urg && left > 0 && left !== aggiornaOrologio.ultimo) suono(() => A.cuore(1));
  aggiornaOrologio.ultimo = left;
}

// Avviso quando qualcuno perde il collegamento: nome, codice e QR per rientrare.
function avvisoUsciti() {
  const box = $('#avviso');
  const off = V.phase === 'lobby' || !V.online ? [] : V.players.map((p, i) => [p, i]).filter(([, i]) => !V.online.includes(i)).map(([p]) => p.name);
  box.hidden = !off.length;
  if (!off.length) return;
  const k = off.join(',');
  if (box.dataset.k === k) return;
  box.dataset.k = k;
  const qr = qrcode(0, 'M'); qr.addData(baseUrl('play.html').toString()); qr.make();
  const sito = new URL('../', location.href).toString().replace(/^https?:\/\//, '');
  box.innerHTML = `<div class="avviso-qr">${qr.createSvgTag({ cellSize: 4, margin: 1, scalable: true })}</div>
    <div><b>${off.map(esc).join(', ')}</b> ${off.length > 1 ? 'sono usciti' : 'è uscito'} dal castello.<br>
    Per rientrare: inquadra il QR, oppure apri <b>${esc(sito)}</b> e tocca «Rientra». Codice <b class="cod">${code}</b></div>`;
}

function galleria() {
  const g = $('#galleria');
  g.classList.toggle('molti', V.players.length > 7);
  const mostraRuoli = V.phase === 'end';
  const html = V.players.map((p, i) => {
    const cls = ['ritratto'];
    if (G.hidden.has(i)) cls.push('nascosto');
    const alive = p.alive || G.vivo === i; // il bandito resta "vivo" finché la carta non viene girata
    if (!alive) cls.push('morto');
    if (G.buio && alive) cls.push('buio');
    if (G.scelto === i) cls.push('scelto');
    if (V.online && !V.online.includes(i)) cls.push('offline');
    const b = G.badges[i];
    const segno = b ? `<div class="segno ${b.cls || ''}">${esc(b.t)}</div>` : '';
    const ruolo = (p.role && (!alive || mostraRuoli)) ? `<div class="ruolino ${p.role}">${p.role === 'traditore' ? 'TRADITORE' : 'LEALE'}</div>` : '';
    const rm = V.phase === 'lobby' && !SPETTATORE ? ` data-rm="${i}" title="Tocca per togliere"` : '';
    return `<div class="${cls.join(' ')}"${rm}><div class="cornice">${esc(p.name[0] || '?')}</div><div class="nome">${esc(p.name)}</div>${ruolo}${segno}</div>`;
  }).join('');
  if (html !== g.dataset.html) { g.innerHTML = html; g.dataset.html = html; }
}

function toRoman(n) {
  const R = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = ''; let k = n || 1;
  for (const [v, r] of R) while (k >= v) { s += r; k -= v; }
  return s;
}

function centro(titolo, sotto, cls = '') {
  $('#sCentro').hidden = false;
  $('#cTitolo').className = 'annuncio ' + cls;
  $('#cTitolo').textContent = titolo;
  $('#cSotto').textContent = sotto || '';
}
function sussurri(lista, ogni = 6500, conSuoni = true) {
  let k = 0;
  const s = $('#cSotto');
  const mostra = () => {
    s.classList.add('spento');
    setTimeout(() => { s.textContent = lista[k++ % lista.length]; s.classList.remove('spento'); }, 1200);
    if (conSuoni && k > 0) suono(() => (k % 2 ? A.passi(5) : A.porta()));
  };
  mostra(); sussT = setInterval(mostra, ogni);
}

// ---------------- entrata nelle scene ----------------
const ENTRA = {
  lobby() {
    $('#sLobby').hidden = false;
    A.ventoOff();
  },
  roles(off, nuovo) {
    centro('I ruoli sono stati assegnati', 'Guardate il vostro telefono, in segreto. Tenete premuta la carta per scoprire chi siete.');
    $('#cExtra').textContent = '';
    if (nuovo) { suono(() => A.rintocchi(3)); suono(() => A.ventoOn(0.08)); }
  },
  mission(off, nuovo) {
    $('#sMissione').hidden = false;
    $('#cielo').style.filter = 'brightness(1.15) sepia(.2)'; $('#luna').style.opacity = '.3';
    const m = V.mission;
    if (nuovo) suono(() => { A.ventoOff(); A.campana(392, 0.15); });
    if (m.done) {
      $('#mEtichetta').textContent = `MISSIONE DEL GIORNO ${toRoman(V.day)} · CONCLUSA`;
      $('#mDomanda').textContent = `La missione ha fruttato ${euro(m.earned)}`;
      $('#mRisposte').innerHTML = '';
      $('#mEsito').textContent = m.shield
        ? 'Al più abile della missione è stato consegnato, in segreto, uno scudo. Stanotte i Traditori non potranno toccarlo.'
        : 'Nessuno ha meritato lo scudo, oggi.';
      suono(() => A.campana(523, 0.12));
    } else if (!m.showing) suono(() => A.campana(330 + m.n * 40, 0.1));
    else if (m.lastCorrect) suono(() => A.rivelaLeale());
    else suono(() => A.colpo());
  },
  table(off, nuovo) {
    centro(V.table?.final ? 'L\'ultima Tavola Rotonda' : 'La Tavola Rotonda', 'Discutete. Accusate. Difendetevi. Chi tra voi mente?');
    if (nuovo) suono(() => { A.ventoOff(); A.campana(196, 0.2); A.campana(247, 0.15, 0.4); });
    sussurri(['Discutete. Accusate. Difendetevi. Chi tra voi mente?', 'Chi ha parlato troppo poco, oggi?', 'Ricordate chi è stato salvato… e chi no.', 'Quando siete pronti, toccate “Pronto a votare” sul telefono.', 'Un Traditore sorride sempre al momento sbagliato.'], 9000, false);
  },
  vote(off, nuovo) {
    const ball = V.vote.round > 1;
    centro(ball ? 'Ballottaggio' : 'Il voto segreto', ball ? 'Si vota solo tra chi era in parità.' : 'Votate sul telefono chi volete bandire dal castello.');
    if (ball) $('#cExtra').textContent = V.vote.candidates.map(nome).join(' · ');
    if (nuovo) suono(() => A.tensione(3));
  },
  reveal(off) {
    const r = V.reveal;
    centro('Il voto è chiuso', 'Ecco i voti, uno alla volta…');
    const n = r.order.length;
    if (!n) $('#cSotto').textContent = 'Nessuno ha votato…';
    suono(() => A.rintocchi(1));
    r.order.forEach(([da, a], k) => later(off, 4000 + k * 2600, (q) => {
      const b = G.badges[a] || { t: 0 };
      G.badges[a] = { t: b.t + 1 };
      const riga = $('#cRiga');
      riga.innerHTML = `${esc(nome(da))}<span class="frec">→</span>${esc(nome(a))}`;
      riga.classList.remove('via'); void riga.offsetWidth; riga.classList.add('via');
      $('#cSotto').textContent = `Voto ${k + 1} di ${n}`;
      if (!q) suono(() => A.colpo());
      galleria();
    }));
    const dopo = 4000 + n * 2600;
    if (r.tie) {
      later(off, dopo, (q) => {
        centro('Parità!', `${r.tie.map(nome).join(' e ')} hanno gli stessi voti. Si vota di nuovo, solo tra loro.`, 'sangue');
        $('#cRiga').textContent = '';
        if (!q) suono(() => A.tensione(2));
      });
      return;
    }
    const b = r.banished;
    G.vivo = b;
    later(off, dopo, (q) => {
      G.scelto = b;
      centro(`${nome(b)} è bandito dal castello`, r.sorte ? 'Ancora parità: ha deciso la sorte.' : 'Il castello ha deciso.', 'sangue');
      $('#cRiga').textContent = '';
      if (!q) suono(() => A.rintocchi(2));
      galleria();
    });
    later(off, dopo + 3000, (q) => {
      $('#sCentro').hidden = true; $('#galleria').hidden = true;
      $('#sCarta').hidden = false;
      $('#carta').classList.remove('girata');
      $('#fronte').className = 'faccia fronte ' + r.role;
      $('#fronte').innerHTML = (r.role === 'traditore' ? EMBLEMA_TRADITORE : EMBLEMA_LEALE) + `<div class="ruolo">${r.role === 'traditore' ? 'TRADITORE' : 'LEALE'}</div>`;
      $('#kTitolo').className = 'annuncio';
      $('#kTitolo').textContent = `${nome(b)}, rivela chi sei davvero…`;
      $('#kSotto').textContent = '';
      if (!q) suono(() => { A.tensione(3.5); A.cuore(4, 0.8); });
    });
    later(off, dopo + 6500, () => $('#carta').classList.add('girata'));
    later(off, dopo + 7800, (q) => {
      G.vivo = null;
      const tr = r.role === 'traditore';
      $('#kTitolo').className = 'annuncio ' + (tr ? 'sangue' : '');
      $('#kTitolo').textContent = tr ? 'Avete smascherato un Traditore!' : `${nome(b)} era Leale…`;
      $('#kSotto').textContent = tr ? 'Ma il castello nasconde ancora delle ombre?' : 'Avete bandito un innocente. I Traditori ringraziano.';
      if (!q) { lampo(tr ? '#lampoRosso' : '#lampoOro'); suono(() => (tr ? A.rivelaTraditore() : A.rivelaLeale())); }
    });
  },
  night(off, nuovo) {
    centro('Cala la notte sul castello', '');
    $('#orologio').classList.add('grande');
    $('#sCentro').appendChild($('#orologio'));
    $('#cielo').style.filter = 'brightness(.75)';
    G.buio = true;
    if (nuovo) suono(() => { A.ventoOn(0.12); A.rintocchi(3); });
    sussurri([
      'Si sentono passi nel corridoio dell\'ala est…',
      'Una porta si è appena chiusa, da qualche parte nella torre.',
      'Qualcuno, in questo momento, sta decidendo il vostro destino.',
      'Le candele tremano. Non c\'è vento, qui dentro.',
      `I Traditori si sono riuniti. Uno di voi potrebbe non vedere l'alba.`,
      'Guardate il vostro telefono. Nessuno deve capire cosa state facendo.',
    ]);
  },
  breakfast(off) {
    const b = V.breakfast;
    A.ventoOff();
    $('#cielo').style.filter = 'brightness(1.25) sepia(.3)'; $('#luna').style.opacity = '.2';
    centro('La colazione è servita', 'Uno alla volta, i sopravvissuti scendono nella sala…');
    V.players.forEach((p, i) => { if (p.alive || i === b.victim) G.hidden.add(i); });
    suono(() => A.campana(392, 0.15));
    b.entries.forEach((i, k) => later(off, 3000 + k * 1700, (q) => {
      G.hidden.delete(i); $('#cSotto').textContent = `Entra ${nome(i)}.`;
      if (!q) suono(() => A.campana(523 + k * 40, 0.07));
      galleria();
    }));
    const dopo = 3000 + b.entries.length * 1700;
    later(off, dopo, (q) => {
      $('#cSotto').textContent = b.victim != null ? 'Manca qualcuno…' : 'Ci siete… tutti?';
      if (!q) suono(() => { A.cuore(5, 0.75); A.tensione(4); });
    });
    later(off, dopo + 4200, (q) => {
      if (b.victim != null) {
        G.hidden.delete(b.victim); G.scelto = b.victim;
        centro(`${nome(b.victim)} non si è svegliato`, 'I Traditori hanno colpito ancora.', 'sangue');
        if (!q) { lampo('#lampoRosso'); suono(() => { A.colpo(); A.rintocchi(1); }); }
      } else if (b.saved) {
        centro('Nessuno è morto stanotte', 'Uno scudo ha respinto i Traditori. Qualcuno, tra voi, è stato salvato.');
        if (!q) { lampo('#lampoOro'); suono(() => A.rivelaLeale()); }
      } else {
        centro('Nessuno è morto stanotte', b.recruited ? 'Strano… I Traditori non hanno ucciso. Che abbiano trovato un nuovo alleato?' : 'Stavolta i Traditori hanno risparmiato tutti.');
        if (!q) suono(() => A.tensione(3));
      }
      galleria();
    });
    later(off, dopo + 6500, (q) => {
      $('#sCentro').hidden = true; $('#galleria').hidden = true;
      $('#sSospetti').hidden = false;
      const tot = Math.max(1, ...b.susp.map(([, c]) => c));
      $('#barre').innerHTML = b.susp.length
        ? b.susp.map(([i, c]) => `<div class="barra"><span>${esc(nome(i))}</span><div class="riemp"><i data-w="${(c / tot) * 100}"></i></div><b>${c}</b></div>`).join('')
        : '<p class="sussurro">Nessuno ha espresso sospetti stanotte.</p>';
      $('#pergamene').innerHTML = b.accusations.length
        ? b.accusations.map((a) => `<div class="pergamena">«${esc(a)}»<small>— una mano anonima</small></div>`).join('')
        : '<p class="sussurro">Nessuna accusa è stata lasciata sotto le porte.</p>';
      setTimeout(() => document.querySelectorAll('.barra i').forEach((i) => { i.style.width = i.dataset.w + '%'; }), q ? 0 : 500);
      if (!q) suono(() => A.tensione(2));
    });
    b.accusations.forEach((_, k) => later(off, dopo + 8500 + k * 2600, (q) => {
      document.querySelectorAll('.pergamena')[k]?.classList.add('vista');
      if (!q) suono(() => A.porta());
    }));
  },
  final(off, nuovo) {
    centro('Il momento della verità', 'Siete rimasti in pochi. Sul telefono, in segreto: credete che i Traditori siano finiti, o volete bandire ancora?');
    if (nuovo) suono(() => { A.tensione(4); A.rintocchi(2); });
  },
  finalReveal(off) {
    const f = V.finalReveal;
    centro('Ecco le vostre scelte', '');
    suono(() => A.rintocchi(1));
    f.list.forEach(([i, c], k) => later(off, 3000 + k * 2200, (q) => {
      G.badges[i] = c === 'fine' ? { t: '✓', cls: 'ok' } : { t: '⚔' };
      $('#cRiga').innerHTML = `${esc(nome(i))}<span class="frec">·</span>${c === 'fine' ? 'Fine dei giochi' : 'Bandiamo ancora'}`;
      if (!q) suono(() => (c === 'fine' ? A.campana(523, 0.1) : A.colpo()));
      galleria();
    }));
    later(off, 3000 + f.list.length * 2200, (q) => {
      $('#cRiga').textContent = '';
      if (f.ending) centro('Siete tutti d\'accordo', 'Il gioco finisce qui. Ora… la verità.', 'sangue');
      else centro('Non siete tutti convinti', V.players.filter((p) => p.alive).length <= 2 ? 'Siete rimasti in due: il gioco finisce comunque.' : 'Si torna alla Tavola Rotonda: qualcun altro dovrà lasciare il castello.');
      if (!q) suono(() => A.tensione(3));
    });
  },
  end() {
    const r = V.result;
    A.ventoOff();
    $('#sFine').hidden = false;
    const leali = r.side === 'leali';
    $('#fTitolo').className = 'annuncio ' + (leali ? '' : 'sangue');
    $('#fTitolo').textContent = leali ? 'I Leali hanno liberato il castello' : 'I Traditori hanno vinto';
    $('#fSotto').textContent = r.winners.length
      ? `${r.winners.map(nome).join(', ')} si ${r.winners.length > 1 ? 'dividono' : 'prende'} il montepremi di ${euro(V.pot)}${r.winners.length > 1 ? ` (${euro(r.share)} a testa)` : ''}.`
      : 'Nessuno porta a casa il montepremi.';
    const top = (k) => { const m = Math.max(...r.stats.map((s) => s[k])); return m > 0 ? r.stats.map((s, i) => (s[k] === m ? nome(i) : null)).filter(Boolean).join(', ') + ` (${m})` : '—'; };
    $('#premi').innerHTML = [
      ['IL PIÙ ABILE NELLE MISSIONI', top('quiz'), 'risposte esatte'],
      ['SESTO SENSO', top('senso'), 'vittime previste nella notte'],
      ['IL FANTASMA PIÙ ACUTO', top('fantasma'), 'Traditori indicati da morto'],
    ].map(([a, b, c]) => `<div class="premio"><small>${a}</small><b>${esc(b)}</b><span>${c}</span></div>`).join('');
    const frasi = { bando: (l) => `bandito alla Tavola Rotonda (${l.role === 'traditore' ? 'Traditore' : 'Leale'})`, omicidio: () => 'ucciso nella notte', reclutato: () => 'reclutato dai Traditori' };
    $('#diario').innerHTML = r.log.map((l) => `Giorno ${toRoman(l.day)}: <b>${esc(nome(l.i))}</b> ${frasi[l.type]?.(l) || ''}`).join('<br>');
    if (leali) { lampo('#lampoOro'); suono(() => A.rivelaLeale()); } else { lampo('#lampoRosso'); suono(() => A.rivelaTraditore()); }
  },
};

// ---------------- aggiornamenti continui ----------------
const AGGIORNA = {
  lobby() {
    const n = V.players.length;
    if (!SPETTATORE) {
      $('#avvia').disabled = n < E.MIN_PLAYERS;
      $('#notaLobby').textContent = n < E.MIN_PLAYERS
        ? `Nel castello: ${n}. Ne servono almeno ${E.MIN_PLAYERS}.`
        : `Nel castello: ${n} · ${E.traitorsFor(n) === 1 ? 'ci sarà 1 Traditore' : `ci saranno ${E.traitorsFor(n)} Traditori`}. Tocca un ritratto per togliere un giocatore.`;
    } else {
      $('#sLobby').hidden = true;
      centro('Il castello attende', `Nel castello: ${n}. La partita comincerà presto.`);
    }
  },
  roles() {
    const pronti = V.players.filter((p) => p.ready).length;
    $('#cExtra').textContent = `${pronti} di ${V.players.length} hanno scoperto il proprio ruolo`;
    V.players.forEach((p, i) => { if (p.ready) G.badges[i] = { t: '✓', cls: 'ok' }; });
  },
  mission() {
    const m = V.mission;
    if (m.done) return;
    $('#mEtichetta').textContent = `MISSIONE DEL GIORNO ${toRoman(V.day)} · DOMANDA ${m.n} DI ${m.tot}`;
    $('#mDomanda').textContent = m.q;
    $('#mRisposte').innerHTML = m.opts.map((o, k) => {
      const cls = m.showing ? (k === m.ok ? 'giusta' : 'spenta') : '';
      return `<div class="risp ${cls}"><b>${'ABCD'[k]}</b>${esc(o)}</div>`;
    }).join('');
    const vivi = V.players.filter((p) => p.alive).length;
    $('#mEsito').textContent = m.showing
      ? (m.lastCorrect ? `${m.lastCorrect === 1 ? 'Una risposta esatta' : m.lastCorrect + ' risposte esatte'}: +${euro(m.lastCorrect * E.PRIZE_PER_ANSWER)} nel montepremi` : 'Nessuno ha indovinato.')
      : `Rispondete sul telefono · ${m.answered} di ${vivi}`;
  },
  table() {
    $('#cExtra').textContent = `Pronti a votare: ${V.table.readyCount} · ne servono ${V.table.need}`;
    G.badges = {};
    V.players.forEach((p, i) => { if (p.alive && p.ready) G.badges[i] = { t: '✓', cls: 'ok' }; });
  },
  vote() {
    const vivi = V.players.filter((p) => p.alive).length;
    $('#cRiga').textContent = `${V.vote.voted.length} / ${vivi}`;
    G.badges = {};
    V.vote.voted.forEach((i) => { G.badges[i] = { t: '✓', cls: 'oro' }; });
  },
  final() {
    const vivi = V.players.filter((p) => p.alive).length;
    $('#cRiga').textContent = `${V.final.chosen} / ${vivi}`;
  },
};

// ---------------- avvio ----------------
let puntT = null;
const mostraComandi = () => { document.body.classList.add('puntatore'); clearTimeout(puntT); puntT = setTimeout(() => document.body.classList.remove('puntatore'), 5000); };
['mousemove', 'pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, mostraComandi));
$('#entra').onclick = () => {
  A.avviaAudio();
  $('#ingresso').hidden = true;
  document.documentElement.requestFullscreen?.().catch(() => {});
  if (V) { lastScene = -1; render(V); }
};
if (SPETTATORE) startSpectator(); else startHost();
