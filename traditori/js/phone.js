// Telefono del giocatore: ruolo segreto, risposte, voti e azioni notturne.
import { Client, isLocal, rememberGame, forgetGame } from '../../js/net.js';
import { EMBLEMA_LEALE, EMBLEMA_TRADITORE } from './emblemi.js';

const $ = (s) => document.querySelector(s);
const PREFIX = 'castello-ombre-v1-';
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const euro = (n) => '€' + Number(n || 0).toLocaleString('it-IT');

const params = new URLSearchParams(location.search);
let room = (params.get('room') || '').toUpperCase();
const idStore = isLocal() ? sessionStorage : localStorage;
let clientId = idStore.getItem('castello-id');
if (!clientId) { clientId = 'p' + Math.random().toString(36).slice(2, 10); idStore.setItem('castello-id', clientId); }

let net = null;
let V = null; // vista pubblica
let ME = null; // vista privata
let recv = 0;
let lastKey = '';
let lastPhase = null;
let lastRole = null;
const drafts = {}; // testi scritti negli spazi (sopravvivono ai ridisegni)

// ---------- accesso ----------
$('#codeIn').value = room;
$('#nameIn').value = localStorage.getItem('castello-nome') || localStorage.getItem('gi-name') || '';
if (room) $('#codeRow').hidden = true;
show('join');

$('#joinForm').onsubmit = (e) => {
  e.preventDefault();
  const name = $('#nameIn').value.trim();
  const code = $('#codeIn').value.trim().toUpperCase();
  if (!name) { $('#nameIn').focus(); return; }
  if (!/^[A-Z]{4}$/.test(code)) { $('#joinErr').textContent = 'Il codice è di 4 lettere: lo vedi sulla TV.'; $('#codeRow').hidden = false; return; }
  localStorage.setItem('castello-nome', name);
  room = code;
  idStore.setItem('castello-stanza', room);
  rememberGame('castello', room, name);
  const p = new URLSearchParams(location.search);
  p.set('room', room);
  history.replaceState(null, '', location.pathname + '?' + p);
  connect(name);
  keepAwake();
};

function connect(name) {
  show('wait');
  $('#waitText').textContent = 'Bussando al portone…';
  net = new Client(room, {
    prefix: PREFIX,
    onStatus: (s) => {
      if (s === 'open') net.send({ type: 'join', id: clientId, name });
      if (s === 'notfound') $('#waitText').textContent = `Castello ${room} non trovato. Controlla il codice sulla TV… riprovo.`;
      const st = $('#stato');
      st.textContent = s === 'open' ? '' : 'Collegamento perso, mi ricollego…';
      st.className = 'stato-tel ' + (s === 'open' ? '' : 'bad');
    },
    onMessage: (m) => {
      if (m.type === 'state') { V = m.view; ME = m.me; recv = Date.now(); if (ME) render(); }
      else if (m.type === 'error') toast(m.text);
      else if (m.type === 'rejected') {
        forgetGame(); idStore.removeItem('castello-stanza'); show('join'); $('#joinErr').textContent = m.text; net = null; }
    },
  });
}

function show(id) { ['join', 'wait', 'game'].forEach((s) => { $('#' + s).hidden = s !== id; }); }
let toastT = null;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
async function keepAwake() { try { await navigator.wakeLock?.request('screen'); } catch { /* ignora */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && net) keepAwake(); });
const act = (action) => { net?.send({ type: 'act', action }); navigator.vibrate?.(25); };

// ---------- orologio ----------
setInterval(renderOra, 500);
function renderOra() {
  if (!V) return;
  const l = V.left == null ? null : Math.max(0, V.left - Math.floor((Date.now() - recv) / 1000));
  $('#ora').textContent = l == null || ['reveal', 'breakfast', 'finalReveal', 'end', 'lobby'].includes(V.phase) ? '' : '🕯 ' + mmss(l);
  const off = ME?.night?.offer;
  if (off && !off.answer) { const el = $('#offLeft'); if (el) el.textContent = Math.max(0, off.left - Math.floor((Date.now() - recv) / 1000)); }
}

// ---------- disegno ----------
const nome = (i) => V.players[i]?.name || '?';
const vivi = () => V.players.map((p, i) => [p, i]).filter(([p]) => p.alive);

function scelte(gruppo, lista, sel, disabled = false) {
  return `<div class="scelte">${lista.map((i) => `<button class="scelta ${sel === i ? 'sel' : ''}" data-g="${gruppo}" data-i="${i}" ${disabled ? 'disabled' : ''}><span class="mono">${esc(nome(i)[0])}</span>${esc(nome(i))}</button>`).join('')}</div>`;
}
function titolo(t, sotto) { return `<div class="tel-titolo">${t}</div>${sotto ? `<p class="tel-sotto">${sotto}</p>` : ''}`; }
function carta(testo = 'Tieni premuto per vedere il tuo ruolo') {
  const tr = ME.role === 'traditore';
  const alleati = tr && ME.allies?.length ? `<div class="alleati">${ME.allies.length > 1 ? 'I tuoi complici' : 'Il tuo complice'}: ${ME.allies.map((a) => esc(nome(a.i)) + (a.alive ? '' : ' †')).join(', ')}</div>` : '';
  const solo = tr && !ME.allies?.length ? '<div class="alleati">Sei l\'unico Traditore.</div>' : '';
  const lealeTxt = tr ? '' : '<div class="alleati">Scova i Traditori e bandiscili.</div>';
  return `<div class="cartaruolo" id="cartaRuolo"><div class="carta"><div class="faccia dorso"></div>
    <div class="faccia fronte ${ME.role}">${tr ? EMBLEMA_TRADITORE : EMBLEMA_LEALE}<div class="ruolo">${tr ? 'TRADITORE' : 'LEALE'}</div>${alleati}${solo}${lealeTxt}${ME.shield ? '<div class="alleati">🛡 Hai lo scudo per stanotte</div>' : ''}</div></div></div>
    <p class="nota">${testo}</p>`;
}
function fantasma(extra = '') {
  return titolo('Sei un fantasma', 'Non puoi più parlare né votare… ma puoi ancora osservare.') + extra;
}
function guardaTV(t, sotto) { return titolo(t || 'Guarda la TV', sotto || 'Il castello sta parlando.'); }

function screen() {
  const p = V.players[ME.i];
  const morto = !ME.alive;
  switch (V.phase) {
    case 'lobby':
      return titolo('Sei nel castello', 'Aspetta che tutti entrino: la TV chiuderà i cancelli.') +
        `<div class="elenco-tel">${V.players.map((x) => `<span>${esc(x.name)}</span>`).join('')}</div>
        <p class="nota">Consiglio: d'ora in poi tieni il telefono lontano dagli sguardi.</p>
        <button class="bottone scuro grande" data-do="leave">Esci</button>`;
    case 'roles':
      return titolo('Il tuo destino', 'Copri lo schermo. Nessuno deve vederlo.') + carta() +
        (ME.ready ? '<p class="grosso">In attesa degli altri…</p>' : '<button class="bottone grande" data-do="ready">Ho capito</button>');
    case 'mission': {
      const m = V.mission;
      if (morto) return fantasma('<p class="nota">La missione è per i vivi.</p>');
      if (m.done) {
        return titolo('Missione conclusa', `Il montepremi ora è di ${euro(V.pot)}.`) +
          (ME.gotShield ? '<div class="blocco"><h3>🛡 HAI L\'ARMATURA</h3><p>Sei stato il più abile: stanotte i Traditori non possono ucciderti. Puoi dirlo… o tenerlo per te.</p></div>'
            : '<p class="nota">Lo scudo è andato a qualcun altro… o a nessuno.</p>');
      }
      return `<div class="tel-sotto" style="margin-top:14px">Missione · domanda ${m.n} di ${m.tot}</div>
        <div class="domanda">${esc(m.q)}</div>
        <div class="risposte">${m.opts.map((o, k) => {
          let cls = ME.answer === k ? 'sel' : '';
          if (m.showing) cls = k === m.ok ? 'giusta' : (ME.answer === k ? 'sbagliata' : 'spenta');
          const dis = ME.answer != null || m.showing ? 'disabled' : '';
          return `<button class="risp ${cls}" data-ans="${k}" ${dis}><b>${'ABCD'[k]}</b>${esc(o)}</button>`;
        }).join('')}</div>
        <p class="nota" style="margin-top:12px">${m.showing ? (ME.answer === m.ok ? 'Esatto! +' + euro(100) + ' nel montepremi.' : ME.answer == null ? 'Tempo scaduto.' : 'Sbagliato.') : ME.answer != null ? 'Risposta data. Aspetta gli altri…' : 'Più sei veloce, più è facile ottenere lo scudo.'}</p>`;
    }
    case 'table':
      if (morto) return fantasma('<p class="nota">Ascolta la discussione dalla tua cornice.</p>');
      return titolo(V.table.final ? 'L\'ultima Tavola Rotonda' : 'La Tavola Rotonda', 'Discutete ad alta voce. Quando hai deciso, segnalalo.') +
        `<button class="bottone grande ${p.ready ? 'scuro' : ''}" data-do="ready">${p.ready ? 'Non sono più pronto' : 'Pronto a votare'}</button>
        <p class="nota" style="margin-top:10px">Pronti: ${V.table.readyCount} · ne servono ${V.table.need}</p>` + carta('Tieni premuto per rivedere il tuo ruolo');
    case 'vote': {
      if (morto) return fantasma('<p class="nota">I vivi stanno votando.</p>');
      const cand = V.vote.candidates.filter((i) => i !== ME.i);
      return titolo(V.vote.round > 1 ? 'Ballottaggio' : 'Il voto', 'Chi vuoi bandire dal castello? Puoi cambiare idea finché il voto è aperto.') +
        `<div class="blocco">${scelte('voto', cand, ME.vote)}</div>` +
        `<p class="nota">${ME.vote != null ? `Hai votato ${esc(nome(ME.vote))}.` : 'Non hai ancora votato.'}</p>`;
    }
    case 'reveal': return guardaTV('Guarda la TV', 'I voti vengono letti uno alla volta…');
    case 'night': return notte(morto);
    case 'breakfast':
      return guardaTV('La colazione', 'Guarda la TV: chi è sopravvissuto alla notte?') +
        (ME.presentimentOk ? '<div class="blocco"><h3>✦ SESTO SENSO</h3><p>Il tuo presentimento era giusto.</p></div>' : '');
    case 'final':
      if (morto) return fantasma('<p class="nota">I sopravvissuti stanno scegliendo.</p>');
      return titolo('Il momento della verità', 'Scegli in segreto. Se tutti scelgono “Fine dei giochi”, la partita finisce e si scoprono i ruoli.') +
        `<button class="bottone grande ${ME.finalChoice === 'fine' ? '' : 'scuro'}" data-final="fine">Fine dei giochi${ME.finalChoice === 'fine' ? ' ✓' : ''}</button>
        <button class="bottone grande ${ME.finalChoice === 'bandisci' ? '' : 'scuro'}" data-final="bandisci">Bandiamo ancora${ME.finalChoice === 'bandisci' ? ' ✓' : ''}</button>` +
        carta('Tieni premuto per rivedere il tuo ruolo');
    case 'finalReveal': return guardaTV('Guarda la TV', 'Le scelte vengono svelate…');
    case 'end': {
      const r = V.result;
      const vinto = r.winners.includes(ME.i);
      return titolo(vinto ? 'Hai vinto' : (r.side === 'leali' ? 'Hanno vinto i Leali' : 'Hanno vinto i Traditori'),
        vinto ? `Porti a casa ${euro(r.share)}.` : 'Questa volta il castello non ti ha premiato.') +
        `<div class="elenco-tel">${V.players.map((x) => `<span class="${x.role} ${x.alive ? '' : 'morto'}">${esc(x.name)} · ${x.role === 'traditore' ? 'Traditore' : 'Leale'}</span>`).join('')}</div>
        <p class="nota">La TV può avviare una nuova partita.</p>`;
    }
    default: return guardaTV();
  }
}

function notte(morto) {
  const n = ME.night || {};
  const altri = vivi().map(([, i]) => i).filter((i) => i !== ME.i);
  if (morto) {
    return fantasma(`<section class="blocco"><h3>LA SCOMMESSA DEL FANTASMA</h3>
      <p>Chi è un Traditore? Se indovini guadagni punti per la classifica finale.</p>${scelte('ghost', vivi().map(([, i]) => i), n.ghostBet)}</section>`);
  }
  const tr = ME.role === 'traditore';
  let terzo;
  if (tr) {
    const leali = altri.filter((i) => !(ME.allies || []).some((a) => a.i === i));
    const chat = (n.chat || []).map(([f, t]) => `<div><b>${esc(nome(f))}</b>${esc(t)}</div>`).join('') + (ME.allies?.length ? '' : note.map((t) => `<div><b>TU</b>${esc(t)}</div>`).join(''));
    const intesa = (n.allyPicks || []).map(([a, t]) => `${esc(nome(a))} vuole ${esc(nome(t))}`).join(' · ');
    if (n.recruitMode) {
      terzo = `<h3>III · IL RECLUTAMENTO</h3>
        <p>Un Traditore è stato bandito: stanotte potete reclutare un Leale invece di uccidere. Se rifiuta, morirà.</p>
        ${n.offerSent ? `<p class="grosso">L'offerta è stata recapitata a ${esc(nome(n.offerTo))}. Attendete…</p>` : scelte('pick', leali, n.pick)}`;
    } else {
      terzo = `<h3>III · LA SCELTA DEI TRADITORI</h3>
        <p>Scegliete insieme chi non vedrà l'alba. Vale la scelta su cui siete d'accordo.</p>${scelte('pick', leali, n.pick)}`;
    }
    terzo += `${intesa ? `<p style="margin-top:10px">${intesa}</p>` : ''}
      <p style="margin-top:10px">${ME.allies?.length ? 'Consiglio segreto:' : 'Pensieri tuoi (li vedi solo tu):'}</p>
      <div class="chat">${chat}</div>
      <div class="riga-in"><input id="inChat" maxlength="140" placeholder="${ME.allies?.length ? 'Scrivi ai complici…' : 'Note personali…'}"><button data-do="chat">Invia</button></div>`;
  } else {
    terzo = `<h3>III · IL PRESENTIMENTO</h3>
      <p>Chi cadrà stanotte? Se indovini guadagni punti "sesto senso".</p>${scelte('pres', altri, n.presentiment)}
      <p style="margin-top:10px">Pensieri tuoi (li vedi solo tu):</p>
      <div class="chat">${(note || []).map((t) => `<div><b>TU</b>${esc(t)}</div>`).join('')}</div>
      <div class="riga-in"><input id="inChat" maxlength="140" placeholder="Note personali…"><button data-do="nota">Invia</button></div>`;
  }
  return titolo('La notte è calata', 'Nessuno deve vedere il tuo schermo.') +
    `<section class="blocco"><h3>I · IL TUO SOSPETTO</h3><p>Chi credi che sia un Traditore? Il voto resta anonimo.</p>${scelte('susp', altri, n.suspect)}</section>
    <section class="blocco"><h3>II · ACCUSA ANONIMA</h3><p>Scrivi una frase: domattina verrà letta sulla TV, senza il tuo nome.</p>
      <textarea id="inAccusa" rows="2" maxlength="120" placeholder="Es. Ieri qualcuno ha cambiato idea troppo in fretta…"></textarea>
      <div class="riga-in" style="justify-content:flex-end"><button data-do="accusa" style="padding:8px 14px">Lascia l'accusa</button></div>
      <div class="inviato">${n.accusation ? 'Accusa lasciata. Puoi riscriverla.' : ''}</div></section>
    <section class="blocco">${terzo}</section>`;
}
let note = [];

function chiave() {
  const n = ME.night ? { ...ME.night, offer: ME.night.offer ? ME.night.offer.answer : undefined } : null;
  const pv = V.players.map((p) => [p.alive, p.ready, p.role]);
  const fase = { ...V, left: 0, online: 0 };
  return JSON.stringify([fase, { ...ME, night: n }, pv, note.length]);
}

function render() {
  show('game');
  if (ME.i < 0) return;
  $('#chi').textContent = (nome(ME.i) + (ME.alive ? '' : ' †')).toUpperCase();
  if (V.phase !== lastPhase) {
    if (lastPhase) navigator.vibrate?.([60, 40, 60]);
    if (V.phase === 'night') note = [];
    lastPhase = V.phase;
  }
  if (lastRole && ME.role !== lastRole && ME.role === 'traditore') toast('Ora sei un Traditore. Tieni premuta la carta per vedere i complici.');
  lastRole = ME.role;
  offerta();
  renderOra();
  const k = chiave();
  if (k === lastKey) return;
  lastKey = k;
  // salva testi e focus prima di ridisegnare
  const att = document.activeElement?.id;
  document.querySelectorAll('#corpo input, #corpo textarea').forEach((el) => { drafts[el.id] = el.value; });
  $('#corpo').innerHTML = screen();
  document.querySelectorAll('#corpo input, #corpo textarea').forEach((el) => { if (drafts[el.id]) el.value = drafts[el.id]; });
  if (att && document.getElementById(att)) document.getElementById(att).focus();
  agganciaCarta();
}

function offerta() {
  const box = $('#offerta');
  const o = ME.night?.offer;
  if (!o || o.answer || V.phase !== 'night') { box.hidden = true; box.innerHTML = ''; return; }
  if (!box.hidden) return;
  box.hidden = false;
  navigator.vibrate?.([200, 100, 200]);
  box.innerHTML = `<h2>UN'OFFERTA NELL'OMBRA</h2>
    <p>I Traditori ti hanno scelto. Puoi unirti a loro e vincere con loro… oppure rifiutare. Ma chi rifiuta, stanotte muore.</p>
    <p>Hai <b id="offLeft">${o.left}</b> secondi.</p>
    <div class="riga"><button class="bottone" data-rec="si">Mi unisco</button><button class="bottone scuro" data-rec="no">Rifiuto</button></div>`;
}

// carta da tenere premuta
function agganciaCarta() {
  const c = document.querySelector('#cartaRuolo .carta');
  if (!c) return;
  const on = (e) => { e.preventDefault(); c.classList.add('girata'); };
  const off = () => c.classList.remove('girata');
  const w = $('#cartaRuolo');
  w.addEventListener('pointerdown', on);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => w.addEventListener(ev, off));
  w.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ---------- tocchi ----------
document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t || t.disabled) return;
  if (t.dataset.do === 'leave') { net?.send({ type: 'leave' }); idStore.removeItem('castello-stanza'); forgetGame(); location.reload(); return; }
  if (t.dataset.do === 'ready') { act({ type: 'ready' }); return; }
  if (t.dataset.ans != null) { act({ type: 'answer', choice: Number(t.dataset.ans) }); return; }
  if (t.dataset.final) { act({ type: 'finalChoice', choice: t.dataset.final }); return; }
  if (t.dataset.rec) { act({ type: 'recruitAnswer', answer: t.dataset.rec }); $('#offerta').hidden = true; toast(t.dataset.rec === 'si' ? 'Ora sei dei loro.' : 'Hai rifiutato. Che il castello ti protegga.'); return; }
  if (t.dataset.do === 'accusa') {
    const v = $('#inAccusa').value.trim();
    if (!v) return;
    act({ type: 'accuse', text: v }); toast('Accusa lasciata sotto una porta.');
    return;
  }
  if (t.dataset.do === 'chat' || t.dataset.do === 'nota') {
    const inp = $('#inChat'); const v = inp.value.trim();
    if (!v) return;
    inp.value = ''; drafts.inChat = '';
    if (t.dataset.do === 'chat' && ME.allies?.length) act({ type: 'chat', text: v });
    else { note.push(v); lastKey = ''; render(); }
    return;
  }
  if (t.dataset.g) {
    const i = Number(t.dataset.i);
    const tipo = { voto: 'vote', susp: 'suspect', pres: 'presentiment', pick: 'pick', ghost: 'ghostBet' }[t.dataset.g];
    if (tipo === 'vote' || tipo === 'pick') act({ type: tipo, target: V.players[i].id });
    else act({ type: tipo, target: V.players[i].id });
    document.querySelectorAll(`.scelta[data-g="${t.dataset.g}"]`).forEach((x) => x.classList.toggle('sel', x === t));
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'inChat') { e.preventDefault(); document.querySelector('[data-do="chat"],[data-do="nota"]')?.click(); }
});

// rientro automatico se la pagina viene ricaricata durante una partita
if (room && localStorage.getItem('castello-nome') && idStore.getItem('castello-stanza') === room) $('#joinForm').requestSubmit();
