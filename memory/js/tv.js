// Schermo TV di Coppie Geniali: è l'arbitro (tiene la partita e parla con i telefoni)
// e mostra il tavolo con le carte.
/* global qrcode */
import * as E from './engine.js';
import { MAZZI } from './mazzi.js';
import { faccia, COLORE_MAZZO } from './carte.js';
import { Host, randomCode, isLocal, swapId, sameName } from '../../js/net.js';
import { unlockAudio, sfx, setMuted } from '../../js/sound.js';
import { parla, setVoce, leggi, curiosita, REGOLE } from './voce.js';
import { PREFIX, esc, pti, tinta, logo } from './comune.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);

// ---------- stanza ----------
let code = (params.get('room') || '').toUpperCase();
if (!/^[A-Z]{4}$/.test(code)) {
  code = randomCode();
  params.set('room', code);
  history.replaceState(null, '', location.pathname + '?' + params);
}
const SAVE_KEY = 'coppie-save-' + code;

$('#logoTesta').innerHTML = logo();
$('#logoGrande').innerHTML = logo('COPPIE\nGENIALI');
$('#logoIngresso').innerHTML = logo('COPPIE\nGENIALI');

// ---------- audio, voce e schermo ----------
let muto = localStorage.getItem('coppie-muto') === '1';
setMuted(muto);
const etAudio = () => { $('#bAudio').textContent = muto ? 'Audio: no' : 'Audio: sì'; };
etAudio();
$('#bAudio').onclick = () => { muto = !muto; setMuted(muto); localStorage.setItem('coppie-muto', muto ? '1' : '0'); etAudio(); };
let voceOn = localStorage.getItem('coppie-voce') !== '0';
setVoce(voceOn);
const etVoce = () => { $('#bVoce').textContent = voceOn ? 'Voce: sì' : 'Voce: no'; };
etVoce();
$('#bVoce').onclick = () => { voceOn = !voceOn; setVoce(voceOn); localStorage.setItem('coppie-voce', voceOn ? '1' : '0'); etVoce(); };
$('#bSchermo').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
$('#entra').onclick = () => {
  unlockAudio(); $('#ingresso').hidden = true;
  if (V?.phase === 'lobby') parla('Benvenuti a Coppie Geniali! Io sono il Professor Gufo. Inquadrate il codice con il telefono per entrare.');
};
$('#bRegole').onclick = () => { unlockAudio(); parla(REGOLE[S.settings.mode], { subito: true, forza: true }); };

// =====================================================================
//  ARBITRO
// =====================================================================
let S = null;
let host = null;
const connPlayer = new Map();
let lastSent = '';

function loadGame() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; } }
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { /* spazio esaurito */ } }
function settingsSaved() { try { return JSON.parse(localStorage.getItem('coppie-set')) || {}; } catch { return {}; } }
const online = () => new Set(connPlayer.values());

function broadcast(force = false) {
  const now = Date.now();
  const view = E.publicView(S, now);
  const on = online();
  view.online = S.players.map((p, i) => (on.has(p.id) ? i : -1)).filter((i) => i >= 0);
  view.code = code;
  const key = JSON.stringify(view) + JSON.stringify(S.peek);
  if (!force && key === lastSent) return;
  lastSent = key;
  for (const [c, pid] of connPlayer) host.send(c, { type: 'state', view, me: E.privateView(S, pid, now) });
  render(view);
}
function update() { saveGame(); broadcast(true); }
// chi non è collegato salta il turno (in sala d'ingresso non conta)
function segnaAssenti() {
  if (S.phase === 'lobby') return;
  const on = online();
  E.setAway(S, S.players.filter((p) => !on.has(p.id)).map((p) => p.id));
}

function handleMessage(connId, m) {
  if (!m || typeof m !== 'object') return;
  if (m.type === 'join') {
    let isNew = !S.players.some((p) => p.id === String(m.id));
    if (isNew) {
      const on = online();
      const old = S.players.find((p) => sameName(p.name, m.name) && !on.has(p.id));
      if (old) { S = swapId(S, old.id, String(m.id)); m.name = old.name; isNew = false; }
    }
    const p = E.addPlayer(S, String(m.id), String(m.name || '').trim(), m.lv);
    if (!p) {
      host.send(connId, { type: 'rejected', text: S.phase === 'lobby' ? `Il tavolo è pieno (massimo ${E.MAX_PLAYERS} giocatori).` : 'La partita è già iniziata: aspetta la prossima.' });
      return;
    }
    for (const [c, pid] of connPlayer) if (pid === p.id && c !== connId) connPlayer.delete(c);
    connPlayer.set(connId, p.id);
    if (isNew) sfx.join();
    segnaAssenti();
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
  if (!S.settings || S.v !== 1) S = E.createGame(settingsSaved());
  host = new Host(code, {
    prefix: PREFIX,
    onReady: () => { const r = $('#rete'); r.textContent = 'Quaderno aperto: potete entrare.'; r.className = 'stato-rete ok'; },
    onError: (t, fatal) => { const r = $('#rete'); r.textContent = t; r.className = 'stato-rete ' + (fatal ? 'bad' : ''); avviso(t); },
    onMessage: handleMessage,
    onClose: (connId) => { connPlayer.delete(connId); segnaAssenti(); broadcast(true); },
  });
  setInterval(() => {
    segnaAssenti();
    if (E.tick(S, Date.now())) { saveGame(); broadcast(true); } else broadcast();
  }, 250);

  $('#mazzi').innerHTML = Object.entries(MAZZI).map(([k, m]) => `<button class="scelta mini mazzo" data-opt="deck" data-val="${k}" style="--c:${COLORE_MAZZO[k]}">${m.ico} ${esc(m.nome)}</button>`).join('');
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-opt]');
    if (o && S.phase === 'lobby') {
      const set = S.settings;
      const v = o.dataset.val;
      if (o.dataset.opt === 'mode') set.mode = v;
      if (o.dataset.opt === 'pairs') set.pairs = Number(v);
      if (o.dataset.opt === 'speciali') set.speciali = !set.speciali;
      if (o.dataset.opt === 'deck') {
        set.decks = set.decks.includes(v) ? set.decks.filter((d) => d !== v) : [...set.decks, v];
        if (!set.decks.length) set.decks = [v];
      }
      localStorage.setItem('coppie-set', JSON.stringify(set));
      update();
    }
    const rm = e.target.closest('[data-rm]');
    if (rm && S.phase === 'lobby') {
      const id = S.players[Number(rm.dataset.rm)]?.id;
      if (!id) return;
      E.removePlayer(S, id);
      for (const [c, pid] of connPlayer) if (pid === id) { host.send(c, { type: 'rejected', text: 'Sei stato tolto dal tavolo.' }); connPlayer.delete(c); }
      update();
    }
  });
  $('#avvia').onclick = () => { unlockAudio(); if (E.startGame(S, Date.now())) { segnaAssenti(); update(); } };
  $('#bSalta').onclick = () => { E.hostControl(S, 'skip', Date.now()); update(); };
  $('#bFine').onclick = () => { if (confirm('Terminare la partita adesso?')) { E.hostControl(S, 'end', Date.now()); update(); } };
  $('#bNuova').onclick = () => {
    if (S.phase !== 'end' && !confirm('Interrompere la partita e tornare alla sala d\'ingresso?')) return;
    const g = E.createGame(S.settings);
    S.players.forEach((p) => E.addPlayer(g, p.id, p.name, p.lv));
    S = g; update();
  };
  drawQR();
  broadcast(true);
}

function joinUrl() {
  const u = new URL('play.html', location.href);
  u.search = '';
  u.searchParams.set('room', code);
  if (isLocal()) u.searchParams.set('local', '1');
  return u.toString();
}
function drawQR() {
  const url = joinUrl();
  const qr = qrcode(0, 'M');
  qr.addData(url); qr.make();
  $('#qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 1, scalable: true });
  $('#codice').textContent = code;
  $('#url').textContent = url.replace(/^https?:\/\//, '');
}
let avvisoT = null;
function avviso(t) { const a = $('#avviso'); a.textContent = t; a.hidden = false; clearTimeout(avvisoT); avvisoT = setTimeout(() => { a.hidden = true; }, 4000); }

// =====================================================================
//  DISEGNO
// =====================================================================
let V = null;
let P = null; // vista precedente
let lastScene = -1;
let vetrinaT = null;
const SEZ = ['#sLobby', '#sGioco', '#sEnd'];
const av = (i) => `<span class="av" style="background:${tinta(i)}">${esc((V.players[i]?.name || '?')[0].toUpperCase())}</span>`;
const nome = (i) => V.players[i]?.name || '';
const plur = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;

function render(view) {
  P = V;
  V = view;
  if (V.scene !== lastScene) { lastScene = V.scene; entra(); }
  aggiorna();
  annuncia();
}

function entra() {
  const ph = V.phase;
  SEZ.forEach((s) => { $(s).hidden = true; });
  clearInterval(vetrinaT);
  $('#fatto').hidden = true;
  const inGame = !['lobby', 'end'].includes(ph);
  $('#bSalta').hidden = !inGame;
  $('#bFine').hidden = !inGame;
  $('#bNuova').hidden = ph === 'lobby';
  $('#logoTesta').style.visibility = ph === 'lobby' ? 'hidden' : '';
  if (ph === 'lobby') { $('#sLobby').hidden = false; vetrina(); }
  else if (ph === 'end') fine();
  else { $('#sGioco').hidden = false; tavolo(true); }
}

// in sala d'ingresso alcune coppie di esempio si girano da sole
function vetrina() {
  const esempi = [
    [{ k: 'e', v: '🐔' }, { k: 'e', v: '🐣' }, 'animali'],
    [{ k: 'f', v: 'jp' }, { k: 't', v: 'Tokyo' }, 'bandiere'],
    [{ k: 'e', v: '🦉' }, { k: 'en', v: 'owl' }, 'inglese'],
    [{ k: 'x', v: '7 × 8' }, { k: 'n', v: '56' }, 'numeri'],
    [{ k: 't', v: 'Oro' }, { k: 'x', v: 'Au' }, 'scienza'],
    [{ k: 'f', v: 'br' }, { k: 'e', v: '⚽' }, 'bandiere'],
    [{ k: 'e', v: '🐙' }, { k: 't', v: 'Ha 3 cuori' }, 'animali'],
  ];
  let k = Math.floor(Math.random() * esempi.length);
  const mostra = () => {
    const [a, b, d] = esempi[k++ % esempi.length];
    $('#vetrina').innerHTML = [a, b].map((f, i) => `<div class="carta grande" style="--c:${COLORE_MAZZO[d]}"><div class="dentro"><div class="retro"></div><div class="fronte">${faccia(f)}</div></div></div>${i ? '' : '<span class="piu">＝</span>'}`).join('');
    setTimeout(() => $('#vetrina').querySelectorAll('.carta').forEach((c, i) => setTimeout(() => c.classList.add('su'), i * 500)), 300);
  };
  mostra();
  vetrinaT = setInterval(mostra, 5000);
}

const FRASI_GUFO = [
  'Lo sapevi? Il polpo ha tre cuori!',
  'Ogni coppia trovata nasconde una curiosità.',
  'I piccoli giocano con le figure, i grandi con capitali e simboli.',
  'In modalità Lampo giocate tutti insieme!',
  'Con le carte speciali succede di tutto…',
];

// ---------- tavolo ----------
function cartaHtml(i) {
  return `<div class="carta" data-i="${i}"><div class="dentro"><div class="retro"><span>🦉</span></div><div class="fronte"></div></div><div class="presa-da"></div></div>`;
}
function tavolo(nuovo) {
  const t = $('#tavolo');
  if (nuovo || t.children.length !== V.cards.length) {
    t.style.setProperty('--cols', V.cols);
    t.style.setProperty('--rows', V.rows);
    t.innerHTML = V.cards.map((c, i) => cartaHtml(i)).join('');
    if (V.phase === 'deal') t.querySelectorAll('.carta').forEach((el, i) => { el.style.animationDelay = `${i * 45}ms`; el.classList.add('distribuisci'); });
  }
  const picks = new Set(V.picks);
  V.cards.forEach((c, i) => {
    const el = t.children[i];
    const key = c.f ? JSON.stringify(c.f) + c.pid : '';
    if (el.dataset.k !== key) {
      el.dataset.k = key;
      if (c.f) { el.querySelector('.fronte').innerHTML = faccia(c.f); el.style.setProperty('--c', COLORE_MAZZO[c.d]); }
    }
    el.classList.toggle('su', !!c.f);
    el.classList.toggle('presa', c.gone);
    el.classList.toggle('scelta', picks.has(i) || (V.q && i === V.q.shown));
    el.querySelector('.presa-da').style.background = c.gone && c.by >= 0 ? tinta(c.by) : 'transparent';
    el.querySelector('.presa-da').textContent = c.gone && c.by >= 0 ? nome(c.by)[0].toUpperCase() : '';
  });
  const L = V.last;
  t.querySelectorAll('.giusta,.sbagliata,.rubata').forEach((el) => el.classList.remove('giusta', 'sbagliata', 'rubata'));
  if (L && ['match', 'miss', 'steal', 'answer'].includes(V.phase)) {
    const cls = V.phase === 'miss' ? 'sbagliata' : V.phase === 'steal' ? 'rubata' : 'giusta';
    const quali = V.phase === 'answer' ? [L.shown, L.partner] : V.phase === 'steal' ? [L.picks[0], L.partner] : L.picks;
    quali.forEach((i) => t.children[i]?.classList.add(cls));
    if (V.phase === 'steal') t.children[L.picks[1]]?.classList.add('sbagliata');
  }
}
// Mescolino: le due carte volano una al posto dell'altra
let fxVisto = null;
function mescola(fx) {
  const t = $('#tavolo');
  const a = t.children[fx.a]; const b = t.children[fx.b];
  if (!a || !b) return;
  const ra = a.getBoundingClientRect(); const rb = b.getBoundingClientRect();
  a.style.transform = `translate(${rb.left - ra.left}px, ${rb.top - ra.top}px)`;
  b.style.transform = `translate(${ra.left - rb.left}px, ${ra.top - rb.top}px)`;
  a.classList.add('vola'); b.classList.add('vola');
  setTimeout(() => { [a, b].forEach((el) => { el.classList.remove('vola'); el.style.transform = ''; }); }, 1700);
}

// ---------- aggiornamenti continui ----------
function aggiorna() {
  renderOffline();
  const ph = V.phase;
  const t = $('#timer');
  const conTempo = ['turn', 'ask'].includes(ph) && V.left != null;
  t.hidden = !conTempo;
  if (conTempo) { t.textContent = '⏱ ' + V.left; t.classList.toggle('urgente', V.left <= 5); }
  const modo = V.settings.mode === 'lampo' ? '⚡ Lampo' : '🦊 A turno';
  $('#info').textContent = ph === 'lobby' || ph === 'end' ? '' : `${modo} · ${V.remaining} coppie da trovare`;

  if (ph === 'lobby') return lobby();
  if (ph === 'end') return;
  tavolo(false);
  if (V.fx && V.fx.n !== fxVisto) { if (fxVisto !== null || P?.phase !== 'lobby') mescola(V.fx); fxVisto = V.fx.n; }
  messaggio();
  banco();
  pannelloFatto();
}

function lobby() {
  const set = V.settings;
  document.querySelectorAll('[data-opt]').forEach((b) => {
    const o = b.dataset.opt; const v = b.dataset.val;
    const on = o === 'mode' ? set.mode === v : o === 'pairs' ? set.pairs === Number(v) : o === 'speciali' ? set.speciali : set.decks.includes(v);
    b.classList.toggle('on', on);
  });
  $('#optSpeciali').hidden = set.mode !== 'turno';
  const on = new Set(V.online);
  $('#listaGioc').innerHTML = V.players.length ? V.players.map((p, i) => `
    <div class="gioc ${on.has(i) ? '' : 'off'}">${av(i)}<span class="nm">${esc(p.name)}</span><span class="lv">${E.LV_ICO[p.lv]} ${E.LIVELLI[p.lv]}</span><button class="x" data-rm="${i}" title="Togli">✕</button></div>`).join('')
    : '<div class="vuoto">Nessuno ancora… inquadrate il QR code!</div>';
  const n = V.players.length;
  $('#avvia').disabled = n < E.MIN_PLAYERS;
  $('#notaLobby').textContent = n < E.MIN_PLAYERS ? 'Entrate con il telefono per cominciare.'
    : `${n} giocator${n > 1 ? 'i' : 'e'} · ognuno sceglie sul telefono quanto difficili vuole le sue carte.`;
  const g = $('#gufoLobby');
  const k = Math.floor(Date.now() / 6000) % FRASI_GUFO.length;
  if (g.dataset.k !== String(k)) { g.dataset.k = String(k); g.textContent = FRASI_GUFO[k]; }
}

function messaggio() {
  const ph = V.phase;
  const L = V.last;
  let m = '';
  if (ph === 'deal') m = '🦉 Mescolo le carte…';
  if (ph === 'turn') {
    const furbi = V.guessers.length ? ` · 🦊 ${V.guessers.length} Furbett${V.guessers.length > 1 ? 'i hanno' : 'o ha'} scelto` : '';
    m = `${av(V.turn)} Tocca a <b>${esc(nome(V.turn))}</b>: ${V.picks.length ? 'gira la seconda carta!' : 'gira due carte!'}${V.picks.length ? furbi : ''}`;
    if (V.picks.length === 1 && V.players.length > 1 && !V.guessers.length) m += '<small>Gli altri: fate i Furbetti! Dove sarà la compagna?</small>';
  }
  if (ph === 'match') m = L.pair?.special ? `${av(L.who)} <b>${esc(nome(L.who))}</b> trova una carta speciale!` : `✨ Coppia per <b>${esc(nome(L.who))}</b>! +${L.pts}${L.combo > 1 ? ` <span class="combo">combo ×${L.combo}</span>` : ''}`;
  if (ph === 'miss') m = '❌ Non sono compagne… memorizzate bene!';
  if (ph === 'steal') m = `🦊 <b>${esc(nome(L.thief))}</b> fa il Furbetto e ruba la coppia!`;
  if (ph === 'show') m = V.ripasso ? '👀 Ripasso! Guardate bene dove sono le carte…' : '👀 Memorizzate tutte le carte!';
  if (ph === 'ask') m = `⚡ Dov'è la compagna? Toccatela sul telefono! <span class="risposte">${V.q.answered.length}/${V.players.filter((p) => !p.away).length}</span>`;
  if (ph === 'answer') m = L.first >= 0 ? `⚡ <b>${esc(nome(L.first))}</b> è stato il più veloce!` : '🦉 Nessuno l\'ha trovata… eccola qui!';
  const el = $('#messaggio');
  if (el.dataset.m !== m) { el.dataset.m = m; el.innerHTML = `<span>${m}</span>`; }
  if (ph === 'show') {
    const tot = V.ripasso ? null : V.left;
    el.dataset.m = ''; el.innerHTML = `<span>${m}${tot != null ? ` <span class="risposte">${V.left}</span>` : ''}</span>`;
  }
}

function banco() {
  const ord = V.players.map((p, i) => i).sort((a, b) => V.players[b].score - V.players[a].score);
  const on = new Set(V.online);
  const lampo = V.settings.mode === 'lampo';
  const html = `<h3>Punti</h3>` + ord.map((i) => {
    const p = V.players[i];
    const turno = !lampo && V.phase === 'turn' && V.turn === i;
    const furbo = !lampo && V.guessers.includes(i);
    const risp = lampo && V.q?.answered.includes(i);
    return `<div class="riga-p ${turno ? 'turno' : ''} ${on.has(i) ? '' : 'off'}">${av(i)}<span class="nm">${esc(p.name)}${turno ? ' 👈' : ''}${furbo ? ' 🦊' : ''}${risp ? ' ✅' : ''}</span>
      <span class="coppie">${p.pairs ? '🃏 ' + p.pairs : ''}</span><span class="pt">${pti(p.score)}</span></div>`;
  }).join('') + `<div class="contatore">📒 ${V.learned} curiosità scoperte</div>`;
  const b = $('#banco');
  if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; }
}

// ---------- Lo sapevi? ----------
let fattoK = '';
function pannelloFatto() {
  const L = V.last;
  const box = $('#fatto');
  const mostra = L?.pair && ((['match', 'steal'].includes(V.phase)) || V.phase === 'answer');
  if (!mostra) { box.hidden = true; fattoK = ''; return; }
  const k = V.phase + L.pid + V.scene + (L.picks || []).join();
  if (k === fattoK) return;
  fattoK = k;
  const pr = L.pair;
  const chi = V.phase === 'steal' ? L.thief : V.phase === 'match' ? L.who : L.first;
  const uguali = JSON.stringify(pr.a) === JSON.stringify(pr.b);
  box.className = 'fatto ' + (pr.special ? 'speciale' : '');
  box.innerHTML = `<div class="foglio dentro-fatto">
    <div class="coppia">${[pr.a, uguali ? null : pr.b].filter(Boolean).map((f) => `<div class="carta grande su" style="--c:${COLORE_MAZZO[pr.deck]}"><div class="dentro"><div class="retro"></div><div class="fronte">${faccia(f)}</div></div></div>`).join('<span class="piu">＝</span>')}</div>
    <div class="testo"><div class="gufo">🦉</div><div><h3>${pr.special ? (pr.special === 'mescola' ? '🌀 Mescolino!' : '👀 Occhiolino!') : 'Lo sapevi?'}</h3>
    <p>${esc(pr.fatto)}</p>${chi >= 0 ? `<div class="chi">${av(chi)} ${esc(nome(chi))}${V.phase === 'steal' ? ' 🦊 ruba la coppia!' : ''}</div>` : ''}</div></div></div>`;
  // compare dopo che le carte si sono girate sul tavolo
  box.hidden = true;
  setTimeout(() => { if (fattoK === k) box.hidden = false; }, V.phase === 'answer' ? 1200 : 900);
}

// ---------- voce e suoni ----------
function annuncia() {
  if (!P || P.phase === undefined) return;
  const ph = V.phase;
  const L = V.last;
  const nuovaFase = P.phase !== ph || P.scene !== V.scene;
  if (ph === 'deal' && nuovaFase) { sfx.start(); parla('Mescolo le carte… Si comincia!', { subito: true }); }
  if (ph === 'turn') {
    const giaPrima = P.phase === 'turn' && P.turn === V.turn;
    if (!giaPrima) {
      if (P.phase === 'match' && P.last?.who === V.turn) parla(`Bravo ${nome(V.turn)}, ancora tu!`);
      else { sfx.join(); parla(`Tocca a ${nome(V.turn)}!`); }
    }
    // una carta appena girata: il gufo la legge
    const nuove = V.picks.filter((i) => !(P.picks || []).includes(i) || P.phase !== 'turn');
    nuove.forEach((i) => { sfx.tick(); parla(leggi(V.cards[i].f)); });
  }
  if (['match', 'miss', 'steal'].includes(ph) && nuovaFase && L) {
    if (P.phase === 'turn' && !(P.picks || []).includes(L.picks[1])) parla(leggi(V.cards[L.picks[1]]?.f));
    const pr = L.pair;
    if (ph === 'match') {
      sfx.ding();
      if (pr.special === 'mescola') { sfx.mystery(); parla('Mescolino! Due carte si scambiano di posto. Occhi aperti!'); }
      else if (pr.special === 'occhio') { sfx.mystery(); parla(`Occhiolino! ${nome(L.who)}, guarda il tuo telefono: puoi sbirciare due carte!`); }
      else parla([L.combo > 2 ? 'Che serie!' : 'Coppia!', ...curiosita(pr)]);
      if (L.furbi.length) parla(`E i furbetti ${L.furbi.map(nome).join(' e ')} l'avevano capito: tre punti!`);
    }
    if (ph === 'miss') sfx.buzz();
    if (ph === 'steal') { sfx.mystery(); parla([`Furbetto! ${nome(L.thief)} ruba la coppia!`, ...(pr.special ? [] : curiosita(pr))]); }
  }
  if (ph === 'show' && nuovaFase) { sfx.pass(); parla(V.ripasso ? 'Ripasso! Guardate bene le carte.' : 'Memorizzate tutte le carte! Tra poco si coprono.', { subito: true }); }
  if (ph === 'ask' && (nuovaFase || P.q?.n !== V.q?.n)) {
    sfx.ding();
    parla(['Dov\'è la compagna di…', leggi(V.cards[V.q.shown]?.f)], { subito: true });
  }
  if (ph === 'ask' && P.phase === 'ask' && V.q.answered.length > P.q.answered.length) sfx.tick();
  if (ph === 'answer' && nuovaFase && L) {
    L.first >= 0 ? sfx.win() : sfx.buzz();
    parla([L.first >= 0 ? `Eccola! ${nome(L.first)} è stato il più veloce.` : 'Eccola qui!', ...curiosita(L.pair)]);
  }
  if (ph === 'turn' && V.left === 5 && P.left !== 5) sfx.timer();
}

// Avviso quando qualcuno perde il collegamento, con QR e codice per rientrare.
function renderOffline() {
  const box = $('#offBanner');
  const on = new Set(V.online);
  const off = V.phase === 'lobby' || V.phase === 'end' ? [] : V.players.filter((p, i) => !on.has(i));
  box.hidden = !off.length;
  if (!off.length) { box.dataset.k = ''; return; }
  const nomi = off.map((p) => esc(p.name)).join(', ');
  const key = nomi + code;
  if (box.dataset.k === key) return;
  box.dataset.k = key;
  parla(`${off.map((p) => p.name).join(' e ')}: ${off.length > 1 ? 'avete' : 'hai'} perso il collegamento. Inquadra il codice sulla televisione per rientrare.`);
  const qr = qrcode(0, 'M'); qr.addData(joinUrl()); qr.make();
  const sito = new URL('../', location.href).toString().replace(/^https?:\/\//, '');
  box.innerHTML = `<div class="offqr">${qr.createSvgTag({ cellSize: 4, margin: 1, scalable: true })}</div>
    <div><div class="offtit">📵 ${nomi} ${off.length > 1 ? 'hanno' : 'ha'} perso il collegamento</div>
    Per rientrare inquadra il QR, oppure apri <b>${esc(sito)}</b> e tocca «Rientra nella partita».
    Codice stanza <b class="offcode">${code}</b>. I tuoi punti ti aspettano! (Intanto il tuo turno viene saltato.)</div>`;
}

// ---------- fine ----------
function fine() {
  $('#sEnd').hidden = false;
  const ord = V.players.map((p, i) => i).sort((a, b) => V.players[b].score - V.players[a].score);
  const posti = [ord[1], ord[0], ord[2]];
  $('#podio').innerHTML = posti.map((i, k) => (i == null ? '' : `<div class="gradino p${[2, 1, 3][k]}">
    <div class="chi" style="animation-delay:${[0.8, 1.6, 0][k]}s">${esc(V.players[i].name)}</div><div class="pt">${pti(V.players[i].score)} punti</div>
    <div class="blocco">${[2, 1, 3][k]}</div></div>`)).join('');
  const premi = [];
  const top = (f) => V.players.map((p, i) => ({ i, n: f(p) })).sort((a, b) => b.n - a.n)[0];
  const coppie = top((p) => p.pairs);
  if (coppie?.n) premi.push(['🃏 Cacciatore di coppie', `${nome(coppie.i)} · ${plur(coppie.n, 'coppia', 'coppie')}`]);
  const serie = top((p) => p.best);
  if (serie?.n > 1) premi.push(['🔥 Serie più lunga', `${nome(serie.i)} · ${serie.n} di fila`]);
  const furbo = top((p) => p.furbi + p.rubate * 2);
  if (furbo?.n) premi.push(['🦊 Il più furbetto', `${nome(furbo.i)} · ${plur(V.players[furbo.i].rubate, 'coppia rubata', 'coppie rubate')}, ${plur(V.players[furbo.i].furbi, 'indovinata', 'indovinate')}`]);
  const lampo = top((p) => p.veloce);
  if (lampo?.n) premi.push(['⚡ Fulmine', `${nome(lampo.i)} · il più veloce ${lampo.n} volt${lampo.n > 1 ? 'e' : 'a'}`]);
  $('#premi').innerHTML = premi.map(([t, d]) => `<div class="foglio"><b>${t}</b>${esc(d)}</div>`).join('');
  const learned = Array.isArray(V.learned) ? V.learned : [];
  $('#quaderno').innerHTML = learned.length ? learned.map((pr) => {
    const uguali = JSON.stringify(pr.a) === JSON.stringify(pr.b);
    return `<div class="nota-q" style="--c:${COLORE_MAZZO[pr.deck]}"><div class="mini">${[pr.a, uguali ? null : pr.b].filter(Boolean).map((f) => `<div class="carta piccola su"><div class="dentro"><div class="retro"></div><div class="fronte">${faccia(f)}</div></div></div>`).join('')}</div><p>${esc(pr.fatto)}</p></div>`;
  }).join('') : '<p class="vuoto">Nessuna curiosità questa volta… si rigioca?</p>';
  sfx.win();
  if (ord.length) parla(`Ha vinto ${nome(ord[0])}! Stasera abbiamo scoperto ${learned.length} curiosità. Siete proprio dei geni!`, { subito: true });
}

startHost();
