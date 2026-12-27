// Schermo TV di Mastro Mattoncino: è l'arbitro (tiene la partita e parla con i telefoni)
// e mostra i modelli in 3D.
/* global qrcode */
import * as E from './engine.js';
import { MODELLI, LETTERE } from './modelli.js';
import { Palco, normalizza } from './mattoni3d.js';
import { Palco2D } from './mattoni2d.js';
import { Host, randomCode, isLocal, swapId, sameName } from '../../js/net.js';
import { unlockAudio, sfx, setMuted } from '../../js/sound.js';
import { parla, setVoce, REGOLE, TIPI_VOCE } from './voce.js';
import { PREFIX, esc, mmss, pti, perc, tinta, logo, stelle, TIPI } from './comune.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);

// ---------- stanza ----------
let code = (params.get('room') || '').toUpperCase();
if (!/^[A-Z]{4}$/.test(code)) {
  code = randomCode();
  params.set('room', code);
  history.replaceState(null, '', location.pathname + '?' + params);
}
const SAVE_KEY = 'mattoncini-save-' + code;

// ---------- scenografia ----------
$('#logoTesta').innerHTML = logo();
$('#logoGrande').innerHTML = logo('MASTRO\nMATTONCINO');
$('#logoIngresso').innerHTML = logo('MASTRO\nMATTONCINO');
for (let i = 0; i < 6; i++) {
  const n = document.createElement('div');
  n.className = 'nuvola';
  const w = 8 + Math.random() * 10;
  n.style.cssText = `width:${w}vw;height:${w * 0.3}vw;top:${3 + Math.random() * 45}vh;animation-duration:${70 + Math.random() * 80}s;animation-delay:${-Math.random() * 150}s`;
  $('#nuvole').appendChild(n);
}
let palco;
try { palco = new Palco($('#palco')); } catch {
  // browser senza grafica 3D (molte smart TV): i modelli si disegnano lo stesso, in modo più semplice.
  // Serve un canvas nuovo: quello di prima può essere rimasto impegnato dal tentativo fallito.
  const tela = $('#palco').cloneNode(false);
  $('#palco').replaceWith(tela);
  palco = new Palco2D(tela);
}

// ---------- audio e schermo ----------
let muto = localStorage.getItem('mattoncini-muto') === '1';
setMuted(muto);
const etichettaAudio = () => { $('#bAudio').textContent = muto ? 'Audio: no' : 'Audio: sì'; };
etichettaAudio();
$('#bAudio').onclick = () => { muto = !muto; setMuted(muto); localStorage.setItem('mattoncini-muto', muto ? '1' : '0'); etichettaAudio(); };
$('#bSchermo').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
$('#entra').onclick = () => { unlockAudio(); $('#ingresso').hidden = true; if (V?.phase === 'lobby') parla('Benvenuti a Mastro Mattoncino! Inquadrate il codice con il telefono per entrare.'); };

// voce narrante: spiega il gioco ad alta voce per chi non sa ancora leggere
let voceOn = localStorage.getItem('mattoncini-voce') !== '0';
setVoce(voceOn);
const etichettaVoce = () => { $('#bVoce').textContent = voceOn ? 'Voce: sì' : 'Voce: no'; };
etichettaVoce();
$('#bVoce').onclick = () => { voceOn = !voceOn; setVoce(voceOn); localStorage.setItem('mattoncini-voce', voceOn ? '1' : '0'); etichettaVoce(); };
$('#bRegole').onclick = () => { unlockAudio(); parla(REGOLE, { subito: true, forza: true }); };
const NUM = ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci'];
const numero = (n) => NUM[n] || String(n);

// =====================================================================
//  ARBITRO
// =====================================================================
let S = null;
let host = null;
const connPlayer = new Map(); // connId -> id giocatore
let lastSent = '';

function loadGame() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; } }
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { /* spazio esaurito */ } }
function settingsSaved() { try { return JSON.parse(localStorage.getItem('mattoncini-set')) || {}; } catch { return {}; } }
const online = () => new Set(connPlayer.values());

function broadcast(force = false) {
  const now = Date.now();
  const view = E.publicView(S, now);
  const on = online();
  view.online = S.players.map((p, i) => (on.has(p.id) ? i : -1)).filter((i) => i >= 0);
  view.code = code;
  const key = JSON.stringify(view);
  if (!force && key === lastSent) return;
  lastSent = key;
  // ai telefoni non servono le costruzioni di tutti durante la rivelazione: la vista resta leggera
  const light = { ...view, players: view.players.map((p) => ({ ...p, build: null, history: null })) };
  for (const [c, pid] of connPlayer) host.send(c, { type: 'state', view: light, me: E.privateView(S, pid, now) });
  render(view);
}
let dirty = false;
function update() { saveGame(); broadcast(true); }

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
      host.send(connId, { type: 'rejected', text: S.phase === 'lobby' ? `Il cantiere è pieno (massimo ${E.MAX_PLAYERS} costruttori).` : 'La partita è già iniziata: aspetta la prossima.' });
      return;
    }
    for (const [c, pid] of connPlayer) if (pid === p.id && c !== connId) connPlayer.delete(c);
    connPlayer.set(connId, p.id);
    if (isNew) sfx.join();
    update();
    return;
  }
  const pid = connPlayer.get(connId);
  if (!pid) return;
  if (m.type === 'leave') { E.removePlayer(S, pid); connPlayer.delete(connId); update(); return; }
  if (m.type === 'act') {
    const a = m.action || {};
    const res = E.act(S, pid, a, Date.now());
    if (res?.error) { host.send(connId, { type: 'error', text: res.error }); return; }
    // i mattoncini arrivano spesso: si salva e si avvisa al prossimo giro dell'orologio
    if (a.type === 'build') { dirty = true; return; }
    update();
  }
}

function startHost() {
  S = loadGame() || E.createGame(settingsSaved());
  if (S.phase !== 'lobby' && !S.models) S = E.createGame(settingsSaved());
  host = new Host(code, {
    prefix: PREFIX,
    onReady: () => { const r = $('#rete'); r.textContent = 'Cantiere aperto: potete entrare.'; r.className = 'stato-rete ok'; },
    onError: (t, fatal) => { const r = $('#rete'); r.textContent = t; r.className = 'stato-rete ' + (fatal ? 'bad' : ''); avviso(t); },
    onMessage: handleMessage,
    onClose: (connId) => { connPlayer.delete(connId); broadcast(true); },
  });
  setInterval(() => {
    if (E.tick(S, Date.now())) dirty = true;
    if (dirty) { dirty = false; saveGame(); broadcast(true); } else broadcast();
  }, 300);

  const set = S.settings;
  $('#optRounds').value = String(set.rounds);
  $('#optSame').value = set.same ? '1' : '0';
  $('#optMemory').value = set.memory ? '1' : '0';
  const salva = () => {
    S.settings.rounds = Number($('#optRounds').value);
    S.settings.same = $('#optSame').value === '1';
    S.settings.memory = $('#optMemory').value === '1';
    localStorage.setItem('mattoncini-set', JSON.stringify(S.settings));
    update();
  };
  ['#optRounds', '#optSame', '#optMemory'].forEach((s) => { $(s).onchange = salva; });
  $('#avvia').onclick = () => { unlockAudio(); if (E.startGame(S, MODELLI, LETTERE, Date.now())) update(); };
  $('#bPiu').onclick = () => { E.hostControl(S, 'plus', Date.now()); update(); };
  $('#bSalta').onclick = () => { E.hostControl(S, 'skip', Date.now()); update(); };
  $('#bNuova').onclick = () => {
    if (S.phase !== 'end' && !confirm('Interrompere la partita e tornare alla sala d\'ingresso?')) return;
    const g = E.createGame(S.settings);
    S.players.forEach((p) => E.addPlayer(g, p.id, p.name, p.lv));
    S = g; update();
  };
  document.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm]');
    if (!rm || S.phase !== 'lobby') return;
    const id = S.players[Number(rm.dataset.rm)]?.id;
    if (!id) return;
    E.removePlayer(S, id);
    for (const [c, pid] of connPlayer) if (pid === id) { host.send(c, { type: 'rejected', text: 'Sei stato tolto dal cantiere.' }); connPlayer.delete(c); }
    update();
  });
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
function avviso(t, ms = 4000) { const a = $('#avviso'); a.textContent = t; a.hidden = false; clearTimeout(avvisoT); avvisoT = setTimeout(() => { a.hidden = true; }, ms); }

// =====================================================================
//  DISEGNO
// =====================================================================
let V = null;
let lastScene = -1;
let timers = [];
let lastTick = null;
let annunciatoPronti = false;
let vetrinaV = null;
let vetrinaT = null;
const groupViews = [];
const SEZ = ['#sLobby', '#sIntro', '#sBuild', '#sReveal', '#sScores', '#sEnd'];

function later(ms, fn) { timers.push(setTimeout(fn, Math.max(0, ms))); }
function pulisci() {
  timers.forEach(clearTimeout); timers = [];
  clearInterval(vetrinaT); vetrinaT = null;
  palco.svuota();
  vetrinaV = null;
  groupViews.length = 0;
  SEZ.forEach((s) => { $(s).hidden = true; });
}
const av = (i) => `<span class="av" style="background:${tinta(i)}">${esc((V.players[i]?.name || '?')[0].toUpperCase())}</span>`;
const nomiGruppo = (g) => g.ids.map((i) => esc(V.players[i]?.name)).join(', ');

function render(view) {
  const prev = V;
  V = view;
  const nuova = V.scene !== lastScene;
  if (nuova) { lastScene = V.scene; pulisci(); entra(prev); }
  aggiorna();
}

// costruisce la scena quando cambia fase
function entra(prev) {
  const ph = V.phase;
  const inGame = !['lobby', 'end'].includes(ph);
  $('#bPiu').hidden = ph !== 'build';
  $('#bSalta').hidden = !inGame;
  $('#bNuova').hidden = ph === 'lobby';
  $('#info').textContent = V.round && ph !== 'lobby' && ph !== 'end' ? `Round ${V.round.n} di ${V.settings.rounds} · ${TIPI[V.round.type].titolo}` : '';
  $('#logoTesta').style.visibility = ph === 'lobby' ? 'hidden' : '';

  if (ph === 'lobby') {
    $('#sLobby').hidden = false;
    let k = Math.floor(Math.random() * MODELLI.length);
    const mostra = () => {
      palco.togli(vetrinaV);
      const m = MODELLI[k++ % MODELLI.length];
      vetrinaV = palco.vista($('#vetrina'), m.cells, { spin: 0.08, drop: true });
      $('#vetrina .cartellino').innerHTML = `${esc(m.nome)} ${stelle(m.lv)}`;
    };
    mostra();
    vetrinaT = setInterval(mostra, 7000);
  }

  if (ph === 'intro') {
    $('#sIntro').hidden = false;
    const t = TIPI[V.round.type];
    $('#iNum').textContent = `Round ${V.round.n} di ${V.settings.rounds}`;
    $('#iTipo').textContent = t.titolo;
    $('#iSpiega').textContent = t.spiega;
    sfx.start();
    parla(`Round ${numero(V.round.n)} di ${numero(V.settings.rounds)}. ${TIPI_VOCE[V.round.type]}`, { subito: true });
  }

  if (ph === 'memorize' || ph === 'build') {
    $('#sBuild').hidden = false;
    const memoria = V.round.type === 'memoria';
    const nascosto = memoria && ph === 'build';
    $('#gruppi').innerHTML = V.round.groups.map((g, gi) => `
      <div class="carta gruppo" data-g="${gi}">
        ${V.round.groups.length > 1 || !V.settings.same ? `<div class="lv">${stelle(g.lv)}</div>` : ''}
        <div class="vista"></div>
        ${nascosto ? '<div class="sipario"><div>🤫 A memoria!<small>Ricostruiscilo come te lo ricordi</small></div></div>' : ''}
        ${ph === 'memorize' ? '<div class="memo">👀 Memorizza!</div>' : ''}
        <div class="piede"><span class="chi">${nomiGruppo(g)}</span><span class="t" data-t="${gi}"></span></div>
      </div>`).join('');
    V.round.groups.forEach((g, gi) => {
      if (nascosto) return;
      groupViews[gi] = palco.vista($(`.gruppo[data-g="${gi}"] .vista`), g.model.cells, { spin: 0.07, drop: true });
    });
    if (ph === 'build' && !memoria) { sfx.ding(); parla('Via! Costruite!'); }
    if (ph === 'memorize') parla('Guardate bene il modello!', { subito: true });
    if (prev?.phase === 'memorize') { sfx.pass(); parla('Sipario! Ora costruitelo a memoria!', { subito: true }); }
  }

  if (ph === 'reveal') rivela();
  if (ph === 'scores') classifica();
  if (ph === 'end') fine();
}

// Avviso sulla TV quando qualcuno perde il collegamento (pagina chiusa per sbaglio, telefono spento…),
// con QR e codice per rientrare: si ritrova la sua costruzione e il suo punteggio.
function renderOffline() {
  const box = $('#offBanner');
  const on = new Set(V.online);
  const off = V.phase === 'lobby' ? [] : V.players.filter((p, i) => !on.has(i));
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
    Codice stanza <b class="offcode">${code}</b>. Ritrovi la tua costruzione e i tuoi punti!</div>`;
}

// aggiornamenti continui: tempo, lista giocatori, avanzamento
function aggiorna() {
  renderOffline();
  const ph = V.phase;
  const t = $('#timer');
  const showT = ['memorize', 'build'].includes(ph) && V.left != null;
  t.hidden = !showT;
  if (showT) {
    t.textContent = (ph === 'memorize' ? '👀 ' : '⏱ ') + mmss(V.left);
    t.classList.toggle('urgente', ph === 'build' && V.left <= 10);
    if (ph === 'build' && V.left <= 10 && V.left > 0 && lastTick !== V.left) { if (V.left === 10 && lastTick !== null) parla('Ultimi dieci secondi!'); lastTick = V.left; sfx.timer(); }
  }

  if (ph === 'lobby') {
    const on = new Set(V.online);
    $('#listaGioc').innerHTML = V.players.length ? V.players.map((p, i) => `
      <div class="gioc ${on.has(i) ? '' : 'off'}">${av(i)}<span class="nm">${esc(p.name)}</span><span class="prova-st">${p.prova === 'pronto' ? '✅ pronto' : p.prova === 'in' ? '🧱 sta provando' : ''}</span>${stelle(p.lv)}<button class="x" data-rm="${i}" title="Togli">✕</button></div>`).join('')
      : '<div class="vuoto">Nessuno ancora… inquadrate il QR code!</div>';
    const n = V.players.length;
    $('#avvia').disabled = n < E.MIN_PLAYERS;
    const pronti = V.players.filter((p) => p.prova === 'pronto').length;
    const provano = V.players.filter((p) => p.prova === 'in').length;
    $('#notaLobby').textContent = n < E.MIN_PLAYERS ? `Servono almeno ${E.MIN_PLAYERS} costruttori.`
      : provano ? `${provano} ${provano > 1 ? 'stanno' : 'sta'} ancora facendo la prova sul telefono… aspettate un attimo!`
        : pronti === n ? `Tutti pronti! Premete «Si costruisce!»`
          : `${n} costruttori. Chi non ha mai giocato può toccare «Prova a costruire» sul telefono.`;
    // quando tutti hanno finito la prova, la TV lo annuncia
    const tuttiPronti = n >= E.MIN_PLAYERS && pronti === n;
    if (tuttiPronti && !annunciatoPronti) parla('Tutti pronti! Quando volete, premete: si costruisce!');
    annunciatoPronti = tuttiPronti;
  }

  if (ph === 'memorize' || ph === 'build') {
    const on = new Set(V.online);
    V.round.groups.forEach((g, gi) => {
      const el = document.querySelector(`[data-t="${gi}"]`);
      if (el) el.textContent = ph === 'build' && V.round.groups.length > 1 && g.left != null ? mmss(g.left) : '';
    });
    $('#squadra').innerHTML = V.players.map((p, i) => {
      const g = V.round.groups.find((x) => x.ids.includes(i));
      const n = g?.model?.cells.length || 1;
      return `<div class="chip ${p.done ? 'fatto' : ''} ${on.has(i) ? '' : 'off'}">${av(i)}<div class="col"><div class="nm">${esc(p.name)}</div>
        <div class="barra"><i style="width:${Math.min(100, (p.placed / n) * 100)}%"></i></div></div>
        <span class="ok">${p.done ? '✅' : '🧱'}</span></div>`;
    }).join('');
  }
}

// ---------- rivelazione ----------
function rivela() {
  const sec = $('#sReveal');
  sec.hidden = false;
  const elapsed = Math.max(0, E.revealDuration(V.players.length) - (V.left ?? 0) * 1000);
  // ordine di uscita: dal punteggio più basso al più alto, per creare suspense
  const ordine = V.players.map((p, i) => i).filter((i) => V.players[i].result).sort((a, b) => V.players[a].result.total - V.players[b].result.total);
  const best = ordine[ordine.length - 1];
  sec.innerHTML = V.round.groups.map((g, gi) => `
    <div class="riga-riv">
      <div class="carta originale"><div class="vista" data-orig="${gi}"></div><div class="cap">Era ${esc(g.model.nome)}!<small>${g.model.cells.length} mattoncini · ${stelle(g.lv)}</small></div></div>
      <div class="opere">${g.ids.map((i) => `<div class="carta opera nascosta" data-op="${i}">
        <div class="badge" data-badge="${i}"></div><div class="vista"></div>
        <div class="nm">${esc(V.players[i].name)}</div><div class="perc" data-perc="${i}">0%</div><div class="pti" data-pti="${i}"></div></div>`).join('')}</div>
    </div>`).join('');
  V.round.groups.forEach((g, gi) => palco.vista(sec.querySelector(`[data-orig="${gi}"]`), g.model.cells, { spin: 0.05 }));
  if (elapsed < 1500) parla(['Tempo scaduto! Vediamo com\'è andata.', ...V.round.groups.map((g) => `Era ${g.model.nome}!`)], { subito: true });
  ordine.forEach((i, k) => {
    const at = 2500 + k * 1800 - elapsed;
    const card = sec.querySelector(`[data-op="${i}"]`);
    const r = V.players[i].result;
    const fai = (quiet) => {
      card.classList.remove('nascosta');
      const cells = normalizza(V.players[i].build || []);
      if (cells.length) palco.vista(card.querySelector('.vista'), cells, { spin: 0.05, drop: !quiet, turntable: false });
      const badges = [];
      if (r.acc >= 1) badges.push('✨ Perfetto!');
      if (r.fastBonus) badges.push('⚡ Il più veloce');
      if (r.peeks) badges.push(`👀 ×${r.peeks}`);
      if (r.mult > 1) badges.push('×2');
      if (r.lvAfter > r.lvBefore) badges.push(`<span class="lvsu">▲ Livello ${r.lvAfter}</span>`);
      if (r.lvAfter < r.lvBefore) badges.push(`<span class="lvgiu">▼ Livello ${r.lvAfter}</span>`);
      card.querySelector('[data-badge]').innerHTML = badges.map((b) => (b.startsWith('<') ? b : `<span>${b}</span>`)).join('');
      card.querySelector('[data-pti]').textContent = `+${pti(r.total)} punti` + (r.done && !r.timeout ? ` · ${r.secs}s` : '');
      const p = card.querySelector('[data-perc]');
      if (quiet) { p.textContent = perc(r.acc); } else {
        const t0 = performance.now();
        const step = (t) => { const k2 = Math.min(1, (t - t0) / 900); p.textContent = Math.round(r.acc * 100 * k2) + '%'; if (k2 < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
        r.acc >= 1 ? sfx.win() : sfx.ding();
        const pc = Math.round(r.acc * 100);
        parla(`${V.players[i].name}: ${r.acc >= 1 ? 'perfetto!' : pc + ' per cento' + (pc >= 90 ? ', bravissimo!' : '')}`);
      }
      p.style.color = r.acc >= 0.9 ? 'var(--verde)' : r.acc >= 0.6 ? 'var(--arancio)' : 'var(--rosso)';
      if (i === best && k === ordine.length - 1 && ordine.length > 1) card.classList.add('top');
    };
    if (at <= 0) fai(true); else later(at, () => fai(false));
  });
}

// ---------- classifica ----------
function classifica() {
  $('#sScores').hidden = false;
  $('#clTitolo').textContent = V.roundN >= V.settings.rounds ? 'Classifica finale' : `Classifica dopo ${V.roundN} round`;
  const ord = V.players.map((p, i) => i).sort((a, b) => V.players[b].score - V.players[a].score);
  $('#classifica').innerHTML = ord.map((i, k) => {
    const p = V.players[i];
    return `<div class="carta riga-cl" style="animation-delay:${k * 0.12}s"><span class="pos">${['🥇', '🥈', '🥉'][k] || k + 1}</span>${av(i)}
      <span>${esc(p.name)} ${stelle(p.lv)}</span><span class="delta">+${pti(p.result?.total)}</span><span class="tot">${pti(p.score)}</span></div>`;
  }).join('');
  if (ord.length) parla(`In testa alla classifica c'è ${V.players[ord[0]].name}!`, { subito: true });
}

// ---------- fine ----------
function fine() {
  $('#sEnd').hidden = false;
  const ord = V.players.map((p, i) => i).sort((a, b) => V.players[b].score - V.players[a].score);
  const posti = [ord[1], ord[0], ord[2]];
  $('#podio').innerHTML = posti.map((i, k) => (i == null ? '' : `<div class="gradino p${[2, 1, 3][k]}">
    <div class="chi" style="animation-delay:${[0.8, 1.6, 0][k]}s">${esc(V.players[i].name)}</div><div class="pt">${pti(V.players[i].score)} punti</div>
    <div class="blocco">${[2, 1, 3][k]}</div></div>`)).join('');
  // premi curiosi
  const premi = [];
  const h = V.players.map((p, i) => ({ i, h: p.history || [] }));
  const perfetti = h.map((x) => ({ i: x.i, n: x.h.filter((r) => r.acc >= 1).length })).sort((a, b) => b.n - a.n);
  if (perfetti[0]?.n) premi.push(['✨ Re dei perfetti', `${V.players[perfetti[0].i].name} · ${perfetti[0].n} modelli identici`]);
  const veloci = h.flatMap((x) => x.h.filter((r) => r.acc >= 1).map((r) => ({ i: x.i, s: r.secs }))).sort((a, b) => a.s - b.s);
  if (veloci[0]) premi.push(['⚡ Mani più veloci', `${V.players[veloci[0].i].name} · un modello perfetto in ${veloci[0].s} secondi`]);
  const precisi = h.map((x) => ({ i: x.i, m: x.h.reduce((a, r) => a + r.acc, 0) / Math.max(1, x.h.length) })).sort((a, b) => b.m - a.m);
  if (precisi[0]) premi.push(['🎯 Il più preciso', `${V.players[precisi[0].i].name} · ${perc(precisi[0].m)} di media`]);
  const saliti = V.players.map((p, i) => ({ i, up: p.lv - (p.history?.[0]?.lv ?? p.lv) })).sort((a, b) => b.up - a.up);
  if (saliti[0]?.up > 0) premi.push(['🚀 Ha fatto carriera', `${V.players[saliti[0].i].name} · è salito di ${saliti[0].up} livell${saliti[0].up > 1 ? 'i' : 'o'}`]);
  $('#premi').innerHTML = premi.map(([t, d]) => `<div class="carta"><b>${t}</b>${esc(d)}</div>`).join('');
  sfx.win();
  if (ord.length) parla(`Ha vinto ${V.players[ord[0]].name}! Bravissimi tutti, siete grandi costruttori!`, { subito: true });
}

startHost();
