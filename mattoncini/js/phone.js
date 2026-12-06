// Telefono del costruttore: scelta del livello, cantiere 3D dove si costruisce, risultati.
import { Client, isLocal, rememberGame, forgetGame } from '../../js/net.js';
import { unlockAudio, sfx } from '../../js/sound.js';
import { THREE, makeRenderer, makeScene, makePlate, Costruzione, Orbita, Palco } from './mattoni3d.js';
import { COLORI } from './modelli.js';
import { LIVELLI, compare } from './engine.js';
import { parla, zitto as zittisci, REGOLE, AIUTO_COSTRUZIONE, TIPI_VOCE } from './voce.js';
import { PREFIX, esc, mmss, pti, perc, logo, stelle, TIPI } from './comune.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
let room = (params.get('room') || '').toUpperCase();
const idStore = isLocal() ? sessionStorage : localStorage;
let clientId = idStore.getItem('mattoncini-id');
if (!clientId) { clientId = 'p' + Math.random().toString(36).slice(2, 10); idStore.setItem('mattoncini-id', clientId); }

let net = null;
let V = null;
let ME = null;
let recv = 0;
let lastKey = '';
let lastPhase = null;
// stato del cantiere 3D
const B = {
  attivo: false, roundKey: null, size: 6, height: 6, palette: [], colore: null,
  cells: new Map(), storia: [], gomma: false, inviaT: null, piazzati: 0,
};

// ---------- prova guidata (prima della partita, solo sul telefono) ----------
const MODELLINO = [[1, 1, 0, 'r'], [2, 1, 0, 'r'], [2, 1, 1, 'y']];
const PASSI = [
  { id: 'colore', testo: '👇 Tocca un colore qui sotto', voce: 'Proviamo! Per prima cosa, tocca un colore, qui sotto.' },
  { id: 'metti', testo: '👆 Tocca la tavoletta verde per mettere un mattoncino', voce: 'Bene! Ora tocca la tavoletta verde, per mettere un mattoncino.' },
  { id: 'sopra', testo: '⬆️ Tocca il mattoncino per metterne un altro sopra', voce: 'Bravo! Adesso tocca la cima del mattoncino, per metterne un altro sopra.' },
  { id: 'gira', testo: '🔄 Trascina il dito sulla tavoletta per girarla', voce: 'Ottimo! Ora appoggia il dito e trascinalo, per girare la tavoletta.' },
  { id: 'togli', testo: '✋ Tieni premuto un mattoncino per toglierlo (oppure usa la gomma 🧽)', voce: 'Perfetto! Per togliere un mattoncino, tienilo premuto un pochino. Oppure usa la gomma.' },
  { id: 'copia', testo: '🏗️ Ora costruisci uguale il modellino che vedi in alto!', voce: 'Bravissimo! Adesso costruisci uguale il modellino che vedi in alto: due mattoncini rossi, e uno giallo sopra.' },
  { id: 'fatto', testo: '🟡 Uguale! Ora tieni premuto il pulsante giallo «Fatto!»', voce: 'È uguale! Ora tieni premuto il pulsante giallo, Fatto!' },
];
const P = { attiva: false, passo: 0, girato: 0, finita: false };

$('#logo').innerHTML = logo();

// ---------- accesso ----------
$('#codeIn').value = room;
$('#nameIn').value = localStorage.getItem('mattoncini-nome') || localStorage.getItem('castello-nome') || localStorage.getItem('gi-name') || '';
if (room) $('#codeRow').hidden = true;
show('join');

$('#joinForm').onsubmit = (e) => {
  e.preventDefault();
  unlockAudio();
  const name = $('#nameIn').value.trim();
  const code = $('#codeIn').value.trim().toUpperCase();
  if (!name) { $('#nameIn').focus(); return; }
  if (!/^[A-Z]{4}$/.test(code)) { $('#joinErr').textContent = 'Il codice è di 4 lettere: lo vedi sulla TV.'; $('#codeRow').hidden = false; return; }
  localStorage.setItem('mattoncini-nome', name);
  room = code;
  rememberGame('mattoncini', room, name);
  const p = new URLSearchParams(location.search);
  p.set('room', room);
  history.replaceState(null, '', location.pathname + '?' + p);
  connect(name);
  keepAwake();
};

const mioLivello = () => Number(localStorage.getItem('mattoncini-lv')) || 2;

function connect(name) {
  show('pagina');
  $('#pagina').innerHTML = attesa('🔌', 'Mi collego…', 'Cerco il cantiere sulla TV.');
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
      if (m.type === 'state') { V = m.view; ME = m.me; recv = Date.now(); if (ME) render(); }
      else if (m.type === 'error') toast(m.text);
      else if (m.type === 'rejected') { forgetGame(); show('join'); $('#joinErr').textContent = m.text; net = null; }
    },
  });
}

function show(id) {
  $('#join').hidden = id !== 'join';
  $('#pagina').hidden = id !== 'pagina';
  $('#cantiere').hidden = id !== 'cantiere';
  B.attivo = id === 'cantiere';
}
let toastT = null;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400); }
async function keepAwake() { try { await navigator.wakeLock?.request('screen'); } catch { /* ignora */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && net) keepAwake(); });
const act = (action) => net?.send({ type: 'act', action });

const attesa = (ico, t, p) => `<div class="attesa"><span class="grande">${ico}</span><h2>${t}</h2><p>${p || ''}</p></div>`;
const LV_ICO = ['', '🐣', '🔨', '🧱', '🏗️', '🏛️'];
const LV_DESC = ['', 'Modelli piccoli, pochi colori', 'Qualche piano in più', 'Modelli medi, più colori', 'Modelli grandi e colori trabocchetto', 'Per veri esperti!'];

// =====================================================================
//  PAGINE (tutto tranne il cantiere)
// =====================================================================
function pagina() {
  const me = V.players[ME.i];
  switch (V.phase) {
    case 'lobby':
      return `<div class="intesta"><div class="logo">${logo('CIAO ' + me.name.toUpperCase())}</div></div>
        <div class="box prova-box">${me.prova === 'pronto'
          ? '<h2>✅ Sei pronto!</h2><p class="sotto">Hai fatto la prova. Vuoi riprovare?</p><button class="btn bianco" data-prova>🧱 Rifai la prova</button>'
          : '<h2>🧱 Mai giocato?</h2><p class="sotto">Prova a costruire un modellino: ti spiego tutti i pulsanti, passo dopo passo.</p><button class="btn" data-prova>🧱 Prova a costruire</button>'}</div>
        <div class="box"><h2 style="font-size:20px">Che costruttore sei?</h2><div class="livelli">${[1, 2, 3, 4, 5].map((lv) => `<button class="livello ${ME.lv === lv ? 'sel' : ''}" data-lv="${lv}">
          <span class="ico">${LV_ICO[lv]}</span><span class="col">${LIVELLI[lv]} ${stelle(lv)}<small>${LV_DESC[lv]}</small></span></button>`).join('')}</div>
          <p class="sotto" style="margin:14px 0 0">Il livello cambia da solo durante la partita: se costruisci bene e in fretta, sali!</p>
          <button class="btn blu ascolta" data-ascolta="regole">🔊 Ascolta come si gioca</button></div>
        <p class="piccolo">Quando ci sono tutti, si parte dalla TV.</p>
        <button class="btn bianco" data-esci style="margin-top:8px">Esci</button>`;
    case 'intro': {
      const t = TIPI[V.round.type];
      return attesa('📺', `Round ${V.round.n}: ${t.titolo}`, `${t.spiega}<br><br>Sei ${LIVELLI[ME.lv]} ${stelle(ME.lv)}`) +
        '<button class="btn bianco ascolta" data-ascolta="round">🔊 Ascolta</button>';
    }
    case 'reveal': case 'scores': {
      const r = ME.result;
      if (!r) return attesa('📺', 'Guarda la TV!', '');
      const ord = V.players.map((p, i) => i).sort((a, b) => V.players[b].score - V.players[a].score);
      const pos = ord.indexOf(ME.i) + 1;
      const tags = [];
      if (r.acc >= 1) tags.push('<span class="tag">✨ Perfetto!</span>');
      if (r.fastBonus) tags.push('<span class="tag">⚡ Il più veloce</span>');
      if (r.lvAfter > r.lvBefore) tags.push(`<span class="tag verde">▲ Ora sei ${LIVELLI[r.lvAfter]}</span>`);
      if (r.lvAfter < r.lvBefore) tags.push(`<span class="tag">Ora sei ${LIVELLI[r.lvAfter]}: più facile!</span>`);
      return `<div class="box risultato" style="margin-top:12vh"><div class="sotto">Il tuo modello era uguale al</div>
        <div class="perc" style="color:${r.acc >= 0.9 ? 'var(--verde)' : r.acc >= 0.6 ? 'var(--arancio)' : 'var(--rosso)'}">${perc(r.acc)}</div>
        <div class="pti">+${pti(r.total)} punti</div>${tags.join('')}
        <p class="sotto" style="margin-top:14px">${r.exact} mattoncini giusti${r.near ? `, ${r.near} del colore sbagliato` : ''}${r.extra ? `, ${r.extra} in più` : ''}${r.missing ? `, ${r.missing} mancanti` : ''}.</p>
        ${V.phase === 'scores' ? `<h2>Sei ${pos}° in classifica</h2><p class="sotto">${pti(V.players[ME.i].score)} punti in tutto</p>` : ''}</div>`;
    }
    case 'end': {
      const ord = V.players.map((p, i) => i).sort((a, b) => V.players[b].score - V.players[a].score);
      const pos = ord.indexOf(ME.i) + 1;
      return attesa(['🏆', '🥈', '🥉'][pos - 1] || '🧱', pos === 1 ? 'Hai vinto!' : `Sei arrivato ${pos}°`,
        `${pti(V.players[ME.i].score)} punti · ora sei ${LIVELLI[ME.lv]} ${stelle(ME.lv)}<br><br>Per un'altra partita, guardate la TV.`);
    }
    default:
      return attesa('📺', 'Guarda la TV!', '');
  }
}

document.addEventListener('click', (e) => {
  const lv = e.target.closest('[data-lv]');
  if (lv) { const n = Number(lv.dataset.lv); localStorage.setItem('mattoncini-lv', String(n)); act({ type: 'level', lv: n }); navigator.vibrate?.(15); }
  const asc = e.target.closest('[data-ascolta]');
  if (asc) {
    unlockAudio();
    if (asc.dataset.ascolta === 'regole') parla(REGOLE, { subito: true, forza: true });
    if (asc.dataset.ascolta === 'round' && V?.round) parla(TIPI_VOCE[V.round.type], { subito: true, forza: true });
  }
  if (e.target.closest('[data-prova]')) { unlockAudio(); avviaProva(); }
  if (e.target.closest('[data-provafine]')) chiudiProva();
  if (e.target.closest('[data-provaancora]')) avviaProva();
  if (e.target.closest('[data-salta]')) avanzaProva();
  if (e.target.closest('[data-riascolta]')) parla(PASSI[P.passo]?.voce, { subito: true, forza: true });
  if (e.target.closest('[data-esci]')) { net?.send({ type: 'leave' }); forgetGame(); location.href = '../index.html'; }
});

function render() {
  if (ME.i < 0) return;
  if (V.phase !== lastPhase) {
    if (lastPhase) navigator.vibrate?.([40, 30, 40]);
    lastPhase = V.phase;
  }
  if (V.phase === 'end') localStorage.setItem('mattoncini-lv', String(ME.lv));
  if (P.attiva && V.phase !== 'lobby') {
    // la partita è partita mentre si provava: si va al gioco vero
    P.attiva = false; B.roundKey = null; $('#guida').hidden = true; $('#modellino').hidden = true; $('#velo').hidden = true;
  }
  if (P.attiva) { show('cantiere'); return; }
  if (V.phase === 'memorize' || V.phase === 'build') { show('cantiere'); cantiere(); return; }
  show('pagina');
  const k = JSON.stringify([V.phase, V.scene, ME.lv, ME.result, V.players.map((p) => p.score), V.players[ME.i]?.name, V.players[ME.i]?.prova]);
  if (k === lastKey) return;
  lastKey = k;
  $('#pagina').innerHTML = pagina();
}

// =====================================================================
//  CANTIERE 3D
// =====================================================================
const canvas = $('#tela');
const renderer = makeRenderer(canvas, { alpha: true, maxDpr: 2 });
let scene = null;
let plate = null;
let cs = null;
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
const orb = new Orbita(camera, { yaw: -0.5, pitch: 0.75, radius: 14 });
const ray = new THREE.Raycaster();

function nuovoCantiere(pl = ME.plate, palette = ME.palette, build = ME.build) {
  B.size = pl.size; B.height = pl.height; B.palette = palette;
  B.cells = new Map(); B.storia = []; B.gomma = false; B.piazzati = 0;
  if (!B.palette.includes(B.colore)) B.colore = B.palette[0];
  scene = makeScene(B.size);
  plate = makePlate(B.size);
  scene.add(plate);
  cs = new Costruzione(B.size);
  scene.add(cs);
  orb.yaw = -0.5; orb.pitch = 0.75; orb.goalYaw = null;
  orb.target.set(0, 0.8, 0);
  // la tavoletta riempie quasi tutta la larghezza dello schermo
  const aspect = Math.max(0.45, canvas.clientWidth / Math.max(1, canvas.clientHeight));
  orb.radius = (B.size * 1.15) / (2 * Math.tan((38 * Math.PI) / 360) * Math.min(1, aspect)) + 2;
  B.raggioBase = orb.radius;
  orb.apply();
  // se il telefono si era scollegato, la TV gli restituisce quello che aveva costruito
  if (build?.length) { build.forEach(([x, y, z, c]) => B.cells.set(`${x},${y},${z}`, c)); cs.setCells(celle(), { pop: false }); }
  $('#tavolozza').innerHTML = B.palette.map((c) => `<button class="colore" data-col="${c}" style="background:${COLORI[c].hex}" aria-label="${COLORI[c].nome}"></button>`).join('');
  $('#sugg').style.opacity = 1;
  aggiornaAttrezzi();
}

const celle = () => [...B.cells].map(([k, c]) => { const [x, y, z] = k.split(',').map(Number); return [x, y, z, c]; });

function cantiere() {
  if (ME.roundKey !== B.roundKey && ME.plate) { B.roundKey = ME.roundKey; nuovoCantiere(); }
  const me = V.players[ME.i];
  $('#cNome').innerHTML = `${esc(me.name)} ${stelle(ME.lv)}`;
  const velo = $('#velo');
  const memoria = V.round.type === 'memoria';
  if (V.phase === 'memorize') {
    velo.hidden = false; velo.className = 'velo';
    velo.innerHTML = `<div><div class="grande">📺👀</div><h2>Guarda la TV!</h2><p>Memorizza bene il modello:<br>tra poco sparisce.</p></div>`;
  } else if (ME.done) {
    velo.hidden = false; velo.className = 'velo trasparente';
    velo.innerHTML = '<div class="fumetto">✅ Consegnato! Aspetta gli altri</div>';
  } else { velo.hidden = true; }
  $('#bSbircia').hidden = !(memoria && V.phase === 'build' && !ME.done);
  $('#bSbircia').textContent = ME.peeks ? `👀 Sbircia (${ME.peeks})` : '👀 Sbircia';
  $('#bFatto').disabled = ME.done || V.phase !== 'build';
  aggiornaTempo();
  aggiornaAttrezzi();
}

function aggiornaTempo() {
  if (!V || !ME) return;
  const el = $('#cTempo');
  const base = V.phase === 'build' ? ME.left : V.left;
  if (base == null) { el.textContent = ''; return; }
  const l = Math.max(0, base - Math.floor((Date.now() - recv) / 1000));
  el.textContent = (V.phase === 'memorize' ? '👀 ' : '⏱ ') + mmss(l);
  el.classList.toggle('urgente', V.phase === 'build' && l <= 10);
}
setInterval(aggiornaTempo, 500);

function aggiornaAttrezzi() {
  $('#cPezzi').textContent = '🧱 ' + B.cells.size;
  $('#tGomma').classList.toggle('on', B.gomma);
  document.querySelectorAll('.colore').forEach((el) => el.classList.toggle('sel', !B.gomma && el.dataset.col === B.colore));
}

const puoCostruire = () => B.attivo && (P.attiva ? !P.finita : V?.phase === 'build' && ME && !ME.done);

function invia() {
  if (P.attiva) { controllaCopia(); return; }
  clearTimeout(B.inviaT);
  B.inviaT = setTimeout(() => act({ type: 'build', cells: celle() }), 150);
}

function metti(x, y, z) {
  if (x < 0 || y < 0 || z < 0 || x >= B.size || y >= B.size || z >= B.height) { toast(z >= B.height ? 'Più in alto non si può!' : 'Sei fuori dalla tavoletta'); return; }
  if (!B.colore) { toast('Prima scegli un colore qui sotto 👇'); return; }
  const k = `${x},${y},${z}`;
  if (B.cells.has(k)) return;
  B.cells.set(k, B.colore);
  B.storia.push({ k, prima: null, dopo: B.colore });
  cs.setCells(celle());
  navigator.vibrate?.(12);
  sfx.tick();
  if (++B.piazzati === 3) $('#sugg').style.opacity = 0;
  evento(z > 0 ? 'sopra' : 'metti');
  if (z > 0) evento('metti');
  aggiornaAttrezzi(); invia();
}
function togli(k) {
  if (!B.cells.has(k)) return;
  B.storia.push({ k, prima: B.cells.get(k), dopo: null });
  B.cells.delete(k);
  cs.setCells(celle());
  navigator.vibrate?.(30);
  evento('togli');
  aggiornaAttrezzi(); invia();
}

// ---------- tocchi: girare, ingrandire, mettere, togliere ----------
const punti = new Map();
let gesto = null;

function colpito(cx, cy) {
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
  const hits = ray.intersectObjects([plate, cs], true).filter((h) => h.object.isMesh);
  return hits[0] || null;
}

function tocco(cx, cy, lungo) {
  if (!puoCostruire()) return;
  const h = colpito(cx, cy);
  if (!h) return;
  const cell = h.object.userData.cell;
  if (cell) {
    const k = cell.join(',');
    if (B.gomma || lungo) { togli(k); return; }
    let n = h.object.userData.stud ? new THREE.Vector3(0, 1, 0) : h.face.normal.clone();
    n = new THREE.Vector3(Math.round(n.x), Math.round(n.y), Math.round(n.z));
    metti(cell[0] + n.x, cell[1] + n.z, cell[2] + n.y);
    return;
  }
  if (B.gomma || lungo) return;
  // tavoletta: casella sotto il dito
  const off = (B.size - 1) / 2;
  metti(Math.round(h.point.x + off), Math.round(h.point.z + off), 0);
}

canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  punti.set(e.pointerId, { x: e.clientX, y: e.clientY });
  unlockAudio();
  if (punti.size === 1) {
    gesto = { x0: e.clientX, y0: e.clientY, mosso: false, t0: performance.now(), lungo: false };
    gesto.timer = setTimeout(() => {
      if (!gesto || gesto.mosso || punti.size !== 1) return;
      const h = colpito(gesto.x0, gesto.y0);
      if (h?.object.userData.cell && puoCostruire()) { gesto.lungo = true; tocco(gesto.x0, gesto.y0, true); }
    }, 480);
  } else {
    if (gesto) { clearTimeout(gesto.timer); gesto.mosso = true; }
    const [a, b] = [...punti.values()];
    gesto = { ...(gesto || {}), pinch: Math.hypot(a.x - b.x, a.y - b.y), raggio: orb.radius, mosso: true };
  }
});
canvas.addEventListener('pointermove', (e) => {
  const p = punti.get(e.pointerId);
  if (!p || !gesto) return;
  const dx = e.clientX - p.x; const dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (punti.size === 1) {
    if (Math.hypot(e.clientX - gesto.x0, e.clientY - gesto.y0) > 9) { gesto.mosso = true; clearTimeout(gesto.timer); }
    if (!gesto.mosso) return;
    orb.goalYaw = null;
    orb.yaw -= dx * 0.011;
    P.girato += Math.abs(dx * 0.011) + Math.abs(dy * 0.008);
    if (P.girato > 1.2) evento('gira');
    orb.pitch = Math.max(0.12, Math.min(1.45, orb.pitch + dy * 0.008));
    orb.apply();
  } else if (punti.size === 2 && gesto.pinch) {
    const [a, b] = [...punti.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    orb.radius = Math.max(B.raggioBase * 0.45, Math.min(B.raggioBase * 1.8, gesto.raggio * (gesto.pinch / Math.max(1, d))));
    orb.apply();
  }
});
const fine = (e) => {
  if (!punti.has(e.pointerId)) return;
  punti.delete(e.pointerId);
  if (!gesto) return;
  clearTimeout(gesto.timer);
  if (punti.size === 0) {
    if (!gesto.mosso && !gesto.lungo && performance.now() - gesto.t0 < 480) tocco(gesto.x0, gesto.y0, false);
    gesto = null;
  }
};
canvas.addEventListener('pointerup', fine);
canvas.addEventListener('pointercancel', fine);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); orb.radius = Math.max(B.raggioBase * 0.45, Math.min(B.raggioBase * 1.8, orb.radius * (1 + e.deltaY * 0.001))); orb.apply(); }, { passive: false });

// ---------- pulsanti ----------
$('#tavolozza').addEventListener('click', (e) => {
  const c = e.target.closest('[data-col]');
  if (!c) return;
  B.colore = c.dataset.col; B.gomma = false;
  navigator.vibrate?.(10);
  evento('colore');
  aggiornaAttrezzi();
});
$('#tGomma').onclick = () => { B.gomma = !B.gomma; aggiornaAttrezzi(); };
$('#tAnnulla').onclick = () => {
  if (!puoCostruire()) return;
  const u = B.storia.pop();
  if (!u) { toast('Niente da annullare'); return; }
  if (u.prima) B.cells.set(u.k, u.prima); else B.cells.delete(u.k);
  cs.setCells(celle()); aggiornaAttrezzi(); invia();
};
$('#tSvuota').onclick = () => {
  if (!puoCostruire() || !B.cells.size) return;
  if (!confirm('Togliere tutti i mattoncini?')) return;
  for (const [k, c] of B.cells) B.storia.push({ k, prima: c, dopo: null });
  B.cells.clear(); cs.setCells([]); aggiornaAttrezzi(); invia();
};
$('#gSx').onclick = () => { orb.goalYaw = (orb.goalYaw ?? orb.yaw) + Math.PI / 2; evento('gira'); };
$('#gDx').onclick = () => { orb.goalYaw = (orb.goalYaw ?? orb.yaw) - Math.PI / 2; evento('gira'); };
$('#gAiuto').onclick = () => { unlockAudio(); if (P.attiva) { parla(PASSI[P.passo]?.voce || AIUTO_COSTRUZIONE, { subito: true, forza: true }); return; } parla(V?.phase === 'memorize' ? 'Guarda bene il modello sulla televisione: tra poco sparisce!' : AIUTO_COSTRUZIONE, { subito: true, forza: true }); };
$('#gSu').onclick = () => { orb.pitch = orb.pitch > 1.2 ? 0.75 : 1.45; orb.apply(); };

// "Fatto!" va tenuto premuto: così non si consegna per sbaglio
let holdT = null;
let holdStart = 0;
const riemp = $('#riemp');
function holdAnim() {
  if (!holdT) return;
  const k = Math.min(1, (performance.now() - holdStart) / 700);
  riemp.style.width = k * 100 + '%';
  if (k >= 1) {
    holdT = null; riemp.style.width = '0';
    if (!puoCostruire()) return;
    if (P.attiva) { if (PASSI[P.passo]?.id === 'fatto') finisciProva(); else toast('Prima segui le istruzioni qui sopra 🙂'); return; }
    clearTimeout(B.inviaT);
    act({ type: 'done', cells: celle() });
    navigator.vibrate?.([30, 40, 80]);
    sfx.ding();
    return;
  }
  requestAnimationFrame(holdAnim);
}
$('#bFatto').addEventListener('pointerdown', () => { if (!puoCostruire()) return; holdStart = performance.now(); holdT = true; requestAnimationFrame(holdAnim); });
['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => $('#bFatto').addEventListener(ev, () => {
  if (holdT && performance.now() - holdStart < 700) toast('Tieni premuto per consegnare');
  holdT = null; riemp.style.width = '0';
}));

// sbirciata (solo nei round a memoria): il modello appare per 3 secondi e costa punti
let palcoAnteprima = null;
let vistaAnteprima = null;
$('#bSbircia').onclick = () => {
  if (!puoCostruire() || !ME.target) return;
  if (!confirm('Sbirciare il modello per 3 secondi? Ti costa il 15% dei punti di questo round.')) return;
  act({ type: 'peek' });
  const box = $('#anteprima');
  if (!palcoAnteprima) {
    const c = document.createElement('canvas');
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border-radius:20px';
    box.prepend(c);
    palcoAnteprima = new Palco(c);
  }
  palcoAnteprima.togli(vistaAnteprima);
  box.hidden = false;
  vistaAnteprima = palcoAnteprima.vista(box, ME.target, { spin: 0.12 });
  setTimeout(() => { box.hidden = true; palcoAnteprima.togli(vistaAnteprima); }, 3000);
};

// ---------- prova guidata ----------
let palcoModellino = null;
function avviaProva() {
  P.attiva = true; P.passo = 0; P.girato = 0; P.finita = false;
  act({ type: 'prova', stato: 'in' });
  show('cantiere');
  B.roundKey = null;
  nuovoCantiere({ size: 5, height: 4 }, ['r', 'y', 'g', 'b'], []);
  B.colore = null;
  aggiornaAttrezzi();
  $('#cNome').textContent = '🧱 Prova';
  $('#cTempo').textContent = '';
  $('#sugg').style.opacity = 0;
  $('#velo').hidden = true;
  $('#bSbircia').hidden = true;
  $('#bFatto').disabled = false;
  $('#bEsciProva').hidden = false;
  $('#modellino').hidden = true;
  mostraPasso();
}
function mostraPasso() {
  const ps = PASSI[P.passo];
  const g = $('#guida');
  g.hidden = false;
  g.innerHTML = `<div class="passo">Passo ${P.passo + 1} di ${PASSI.length}</div><div class="testo">${ps.testo}</div>
    <div class="riga"><button data-riascolta>🔊 Riascolta</button><button data-salta>Salta ›</button></div>`;
  g.classList.remove('nuovo'); void g.offsetWidth; g.classList.add('nuovo');
  parla(ps.voce, { subito: true, forza: true });
  if (ps.id === 'copia') {
    // si riparte da una tavoletta pulita e appare il modellino da copiare
    B.cells.clear(); B.storia = []; B.gomma = false; cs.setCells([]); aggiornaAttrezzi();
    const box = $('#modellino');
    box.hidden = false;
    if (!palcoModellino) {
      const c = document.createElement('canvas');
      c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border-radius:18px';
      box.prepend(c);
      palcoModellino = new Palco(c);
    }
    palcoModellino.svuota();
    palcoModellino.vista(box, MODELLINO.map(([x, y, z, c]) => [x - 1, y - 1, z, c]), { spin: 0.1 });
  }
}
function evento(tipo) {
  if (!P.attiva || P.finita) return;
  if (PASSI[P.passo]?.id === tipo) avanzaProva();
}
function avanzaProva() {
  if (!P.attiva) return;
  if (PASSI[P.passo]?.id === 'fatto') { finisciProva(); return; }
  P.passo++;
  sfx.ding();
  navigator.vibrate?.([20, 30, 20]);
  mostraPasso();
}
function controllaCopia() {
  if (PASSI[P.passo]?.id === 'copia' && compare(MODELLINO, celle()).acc >= 1) setTimeout(avanzaProva, 350);
}
function finisciProva() {
  P.finita = true;
  act({ type: 'prova', stato: 'pronto' });
  $('#guida').hidden = true;
  $('#modellino').hidden = true;
  sfx.win();
  navigator.vibrate?.([40, 40, 120]);
  parla('Fantastico! Hai imparato tutto. Sei pronto per giocare!', { subito: true, forza: true });
  const velo = $('#velo');
  velo.hidden = false; velo.className = 'velo';
  velo.innerHTML = `<div><div class="grande">🎉</div><h2>Sei pronto!</h2><p>Hai imparato tutti i pulsanti.<br>Ora aspetta che la partita cominci.</p>
    <button class="btn" data-provafine style="margin-top:16px">Torna alla sala</button>
    <button class="btn bianco" data-provaancora style="margin-top:12px">Rifai la prova</button></div>`;
}
function chiudiProva() {
  if (P.attiva && !P.finita) act({ type: 'prova', stato: 'no' });
  P.attiva = false;
  zittisci();
  $('#guida').hidden = true; $('#modellino').hidden = true; $('#velo').hidden = true; $('#bEsciProva').hidden = true;
  B.roundKey = null;
  lastKey = '';
  if (V) render();
}
$('#bEsciProva').onclick = chiudiProva;

// ---------- disegno continuo ----------
let ultimo = performance.now();
function loop(t) {
  const dt = Math.min(0.05, (t - ultimo) / 1000);
  ultimo = t;
  if (B.attivo && scene) {
    const w = canvas.clientWidth; const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    }
    orb.update(dt);
    cs.update(dt);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// entra subito se il telefono stava già giocando in questa stanza
if (room && localStorage.getItem('mattoncini-nome')) {
  try {
    const last = JSON.parse(localStorage.getItem('ultima-partita') || 'null');
    if (last?.game === 'mattoncini' && last.room === room) { connect(localStorage.getItem('mattoncini-nome')); keepAwake(); }
  } catch { /* ignora */ }
}
