// Schermo TV di Effetto Domino: fa da arbitro (tiene la partita e parla con i telefoni) e mette in scena.
/* global qrcode */
import * as E from './engine.js';
import { Palco, PalcoFinto } from './scena3d.js';
import { musica, canzone, effetto, prepara, BPM } from './audio.js';
import { PREFIX, GIOCHI, COLORI, esc, euro } from './comune.js';
import { Host, randomCode, isLocal, swapId, sameName } from '../../js/net.js';
import { unlockAudio, sfx, setMuted, setVolumeMusica } from '../../js/sound.js';
import { parla, setVoce, voceDisponibile, zitto } from '../../js/voce.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
let code = (params.get('room') || '').toUpperCase();
if (!/^[A-Z]{4}$/.test(code)) { code = randomCode(); params.set('room', code); history.replaceState(null, '', location.pathname + '?' + params); }
const SALVA = 'domino-save-' + code;
const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* spazio finito */ } };

// ---------- comandi ----------
const imp = leggi('domino-imp', {}); // musica 0-3, effetti, voce, grafica, durata
const VOL = [0, 0.18, 0.34, 0.55];
imp.musica = imp.musica ?? 2; imp.effetti = imp.effetti ?? true; imp.voce = imp.voce ?? true; imp.grafica = imp.grafica || 'auto'; imp.durata = imp.durata || 'completa';
let palco;
try { palco = new Palco($('#palco'), { qualita: imp.grafica }); } catch { palco = new PalcoFinto(); document.body.classList.add('no3d'); }
function applica() {
  setMuted(!imp.effetti); setVoce(imp.voce); setVolumeMusica(VOL[imp.musica]);
  $('#bMusica').textContent = 'Musica: ' + ['spenta', 'bassa', 'media', 'alta'][imp.musica]; $('#bEffetti').textContent = 'Effetti: ' + (imp.effetti ? 'sì' : 'no');
  $('#bVoce').textContent = 'Voce: ' + (imp.voce ? 'sì' : 'no'); $('#bVoce').hidden = !voceDisponibile(); $('#bGrafica').textContent = 'Grafica: ' + { auto: 'automatica', alta: 'alta', leggera: 'leggera' }[imp.grafica]; $('#bGrafica').hidden = !!palco.finto;
  $('#bDurata').textContent = imp.durata === 'completa' ? 'Partita completa (15 min)' : 'Partita veloce (10 min)';
  scrivi('domino-imp', imp);
}
const tasto = (s, f) => { $(s).onclick = () => { f(); applica(); }; };
tasto('#bMusica', () => { imp.musica = (imp.musica + 3) % 4; }); tasto('#bEffetti', () => { imp.effetti = !imp.effetti; }); tasto('#bVoce', () => { imp.voce = !imp.voce; });
tasto('#bGrafica', () => { imp.grafica = { auto: 'alta', alta: 'leggera', leggera: 'auto' }[imp.grafica]; palco.qualita(imp.grafica); });
tasto('#bDurata', () => { imp.durata = imp.durata === 'completa' ? 'veloce' : 'completa'; if (S.fase === 'lobby') { S.settings.durata = imp.durata; aggiorna(); } });
$('#bSchermo').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
const menu = (su) => { $('#menu').hidden = !su; (su ? $('#bPausa').hidden ? $('#bMusica') : $('#bPausa') : $('#bMenu')).focus(); };
$('#bMenu').onclick = () => menu($('#menu').hidden); $('#bChiudi').onclick = () => menu(false);
$('#bRegole').onclick = () => { $('#regole').hidden = false; $('#bRegoleOk').focus(); parla(['Due squadre si sfidano a colpi di parole.', 'All\'Intesa si decide chi va in finale. Poi, l\'ultima tessera: ogni errore dimezza il montepremi, e gli altri possono rubarne metà!'], { subito: true }); };
$('#bRegoleOk').onclick = () => { $('#regole').hidden = true; zitto(); $('#avvia').focus(); };
$('#entra').onclick = () => { unlockAudio(); setVolumeMusica(VOL[imp.musica]); $('#ingresso').hidden = true; document.body.classList.remove('fermo'); setTimeout(prepara, 60); svegliaSchermo(); if (S.fase === 'lobby') { parla('Benvenuti a Effetto Domino! Inquadrate il codice con il telefono.'); ($('#avvia').disabled ? $('#bDurata') : $('#avvia')).focus(); } else document.activeElement?.blur(); };

// La TV non deve spegnere lo schermo: prima il modo ufficiale, altrimenti un video muto e invisibile.
let blocco = null;
async function svegliaSchermo() {
  try { if (navigator.wakeLock) { blocco = await navigator.wakeLock.request('screen'); return; } } catch { /* si prova l'altro modo */ }
  try { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); if (!c.captureStream || $('#sveglia')) return; setInterval(() => { x.fillStyle = Math.random() < 0.5 ? '#000' : '#010101'; x.fillRect(0, 0, 16, 16); }, 1000); const v = document.createElement('video'); v.id = 'sveglia'; v.muted = true; v.setAttribute('playsinline', ''); v.style.cssText = 'position:fixed;width:2px;height:2px;opacity:.01;pointer-events:none'; v.srcObject = c.captureStream(1); document.body.appendChild(v); await v.play(); } catch { /* ignora */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && blocco) svegliaSchermo(); });

// Telecomando: le frecce spostano la selezione sul pulsante più vicino in quella direzione, OK preme, Play/Pausa ferma il gioco.
document.addEventListener('keydown', (e) => {
  if (e.key === 'MediaPlayPause') { if (S.fase !== 'lobby') mettiPausa(!S.pausa); return; }
  if ((e.key === 'Escape' || e.key === 'GoBack') && !$('#menu').hidden) { e.preventDefault(); menu(false); return; }
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return;
  const sopra = ['#ingresso', '#pausa', '#regole', '#menu'].map($).find((x) => !x.hidden); const tutti = [...(sopra || document).querySelectorAll('button, a')].filter((b) => b.offsetWidth && !b.disabled); if (!tutti.length) return;
  e.preventDefault(); const q = tutti.includes(document.activeElement) ? document.activeElement : null; if (!q) { tutti[0].focus(); return; }
  const c = (b) => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }; const [x, y] = c(q); let best = null; let m = 1e9;
  for (const b of tutti) { if (b === q) continue; const [bx, by] = c(b); const av = (bx - x) * d[0] + (by - y) * d[1]; const lat = Math.abs((bx - x) * d[1]) + Math.abs((by - y) * d[0]); if (av > 4 && av + lat * 2.2 < m) { m = av + lat * 2.2; best = b; } }
  if (best) best.focus();
});

// =====================================================================
//  ARBITRO
// =====================================================================
let S; let host;
const conn = new Map(); const ultimoInvio = new Map(); const sparito = new Map();
// Il tempo della partita è un contatore: fermo in pausa, e se la pagina si ricarica riparte da dov'era.
let prima = Date.now();
function ora() { const t = Date.now(); if (!S.pausa) S.orologio = (S.orologio || 0) + Math.min(1500, Math.max(0, t - prima)); prima = t; return S.orologio; }
const online = () => new Set(conn.values());
function assenti() { const on = online(); const t = Date.now(); return S.players.map((p, i) => { if (on.has(p.id)) { sparito.delete(p.id); return -1; } if (!sparito.has(p.id)) sparito.set(p.id, t); return t - sparito.get(p.id) > 12000 ? i : -1; }).filter((i) => i >= 0); }

function aggiorna(forza = false) {
  const t = ora(); scrivi(SALVA, S); scrivi('domino-usati', S.usati); spedisci(t, forza); disegna(E.vista(S, t));
}
function spedisci(t, forza) {
  for (const [c, pid] of conn) {
    const io = E.telefono(S, pid, t); if (!io) continue;
    const k = JSON.stringify([{ ...io, resta: 0 }, !!S.pausa]); if (!forza && ultimoInvio.get(c) === k) continue;
    ultimoInvio.set(c, k); host.send(c, { type: 'io', io, pausa: !!S.pausa });
  }
}
function messaggio(c, m) {
  if (!m || typeof m !== 'object') return;
  if (m.type === 'join') {
    const pid = String(m.id || '').slice(0, 24); const nome = String(m.name || '').trim().slice(0, 12); if (!pid) return;
    const nuovo = !S.players.some((p) => p.id === pid);
    // rientra da un altro browser con lo stesso nome: ritrova il suo posto
    if (nuovo) { const on = online(); const v = S.players.find((p) => sameName(p.nome, nome) && !on.has(p.id)); if (v) S = swapId(S, v.id, pid); }
    const p = E.entra(S, pid, nome);
    if (!p) { host.send(c, { type: 'rejected', text: S.fase === 'lobby' ? 'Siete già in dodici: il gioco è al completo.' : 'La partita è al completo o sta finendo: aspetta la prossima.' }); return; }
    for (const [x, y] of conn) if (y === pid && x !== c) conn.delete(x);
    conn.set(c, pid); ultimoInvio.delete(c); if (nuovo && S.fase === 'lobby') sfx.join(); aggiorna(); return;
  }
  const pid = conn.get(c); if (!pid) return;
  if (m.type === 'leave') { E.esce(S, pid); conn.delete(c); aggiorna(); return; }
  if (m.type === 'act' && !S.pausa) { const t = ora(); if (E.agisci(S, pid, m.action, t)) aggiorna(); else { ultimoInvio.delete(c); spedisci(t);  } }
}
// (la rivelazione finale è una sequenza unica: non si ferma a metà)
function mettiPausa(su) { if (su && ['lobby', 'fine', 'verita'].includes(S.fase)) return; ora(); S.pausa = su; $('#pausa').hidden = !su; if (su) { zitto(); $('#menu').hidden = true; $('#bRiprendi').focus(); } aggiorna(true); }

function parti() {
  S = leggi(SALVA, null); if (!S || !S.fase || !S.usati) S = E.creaPartita({ durata: imp.durata }, leggi('domino-usati', {})); if (S.fase === 'lobby') S.settings.durata = imp.durata;
  evVisti = S.evN; $('#pausa').hidden = !S.pausa;
  host = new Host(code, { prefix: PREFIX, onMessage: messaggio, onClose: (c) => { conn.delete(c); ultimoInvio.delete(c); }, onReady: () => rete('Stanza aperta: potete entrare', 'ok'), onError: (t) => rete(t, 'bad') });
  setInterval(() => { const t = ora(); if (S.pausa) { spedisci(t); return; } if (E.tick(S, t, assenti())) aggiorna(); else { spedisci(t); disegna(E.vista(S, t)); } }, 150);
  setInterval(() => scrivi(SALVA, S), 4000);
  // in sala chi se n'è andato da un po' lascia il posto (se il telefono si riaccende rientra da solo)
  setInterval(() => { if (S.fase !== 'lobby') return; const via = assenti().map((i) => S.players[i].id).filter((id) => Date.now() - sparito.get(id) > 20000); if (via.length) { via.forEach((id) => { E.esce(S, id); sparito.delete(id); }); aggiorna(); } }, 2000);
  $('#avvia').onclick = () => { unlockAudio(); S.settings.durata = imp.durata; if (E.inizia(S, ora())) { aggiorna(); document.activeElement?.blur(); } };
  $('#bMescola').onclick = () => { E.mescolaSquadre(S); aggiorna(); };
  $('#bPausa').onclick = () => mettiPausa(true); $('#bRiprendi').onclick = () => { mettiPausa(false); document.activeElement?.blur(); };
  $('#bAvanti').onclick = () => { zitto(); if (E.avanti(S, ora())) aggiorna(); };
  const nuova = () => { const v = S; S = E.creaPartita({ durata: imp.durata }, v.usati); S.orologio = v.orologio; S.scena = v.scena + 1; S.evN = v.evN; S.squadre.forEach((x, i) => { x.nome = v.squadre[i].nome; }); v.players.forEach((p) => { E.entra(S, p.id, p.nome).q = p.q; }); $('#menu').hidden = true; $('#pausa').hidden = true; aggiorna(true); $('#avvia').focus(); };
  $('#bNuova').onclick = nuova; document.addEventListener('click', (e) => { if (e.target.closest('[data-nuova]')) nuova(); });
  const u = new URL('play.html', location.href); u.search = ''; u.searchParams.set('room', code); if (isLocal()) u.searchParams.set('local', '1'); indirizzo = u.toString();
  $('#qr').innerHTML = qr(indirizzo); $('#codice').textContent = code; $('#url').textContent = indirizzo.replace(/^https?:\/\//, '');
  aggiorna(true);
}
let indirizzo = '';
function qr(t) { const q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 6, margin: 1, scalable: true }); }
function rete(t, c) { const r = $('#rete'); r.textContent = t; r.className = 'rete ' + c; }

// =====================================================================
//  REGIA
// =====================================================================
let V = null; let scena = -1; let evVisti = 0; let timer = []; let ultimoSec = null; let chiave3d = '';
const dopo = (ms, f) => { timer.push(setTimeout(() => f(ms <= -400), Math.max(0, ms))); };
const P = (i) => esc(V.players[i]?.nome); const Q = (q) => esc(V.squadre[q].nome); const TQ = (q) => `<span class="t${q}">${Q(q)}</span>`;
// monta una scenografia solo se non c'è già
const set3d = (k, tipo, d) => { if (chiave3d === k) return; chiave3d = k; if (tipo) palco.monta(tipo, d); else palco.smonta(); };
const fascia = (t, q = '') => `<div class="fascia entra"><div class="${q === '' ? '' : 'q' + q}">${t}</div></div>`;
const annuncio = (t, s = '') => `<div class="annuncio pop"><div><div class="tit">${t}</div>${s ? `<p>${s}</p>` : ''}</div></div>`;
const piatte = (l) => (palco.finto ? `<div class="piatte">${l.map(([t, c]) => `<div class="${c || ''}">${esc(t) || '&nbsp;'}</div>`).join('')}</div>` : '');
const buco = (l) => l.map((c) => c || '_').join(' ');
const MUSICHE = { lobby: 'attesa', prepara: 'intesa', intesa: 'intesa', giudizio: 'intesa', intesaFine: 'intesa', esito: 'gioco', legame: 'finale', legameR: 'finale', ultima: 'finale' };
// chi può rispondere adesso, nei giochi a prenotazione
const invito = (x, cosa) => (x.pren ? fascia(`${P(x.pren.i)} risponde<small>${Q(x.pren.q)}</small>`, x.pren.q) : fascia(x.fuori[0] || x.fuori[1] ? `Solo ${Q(x.fuori[0] ? 1 : 0)} può rispondere` : cosa));
const premio = (x, w) => annuncio(x.vince === null ? `Era ${esc(w)}` : `${TQ(x.vince)}`, x.vince === null ? 'Nessuna squadra l\'ha presa' : `${esc(w)}: +${euro(x.premio)}`);

const QUADRI = {
  lobby() { set3d('lobby'); palco.inquadra('sala'); palco.rialza(); return ''; },
  intro() { const g = GIOCHI[V.gioco]; set3d('intro' + V.scena); palco.inquadra('intro'); palco.spingi(26); return `<div class="intro pop"><h2>${g.titolo}</h2><p>${g.spiega}</p></div>`; },
  caccia(x) { set3d('c' + x.k, 'cubi', { n: x.lettere.length }); palco.inquadra('scena'); return `<div class="tema"><span>${esc(x.tema)}</span></div>${piatte([[buco(x.lettere)]])}${invito(x, 'Chi la sa si prenota!')}`; },
  cacciaR(x) { set3d('c' + x.k, 'cubi', { n: x.lettere.length }); palco.lettere(x.lettere); palco.festaCubi(x.vince); return `<div class="tema"><span>${esc(x.tema)}</span></div>${piatte([[x.lettere.join(' ')]])}${fascia(x.vince === null ? 'Nessuno l\'ha presa' : `${Q(x.vince)}: +${euro(x.premio)}`, x.vince ?? '')}`; },
  quattro(x) { set3d('q' + x.k, 'quattro'); palco.indizi(x.ind); palco.inquadra('scena'); return `${piatte(x.ind.map((t) => [t]))}${invito(x, `Adesso vale <span id="vale">${euro(x.vale)}</span>`)}`; },
  quattroR(x) { set3d('q' + x.k, 'quattro'); palco.indizi(x.ind); return `${piatte(x.ind.map((t) => [t]))}${fascia(`${esc(x.w)}<small>${x.vince === null ? 'Nessuno l\'ha presa' : `${Q(x.vince)}: +${euro(x.premio)}`}</small>`, x.vince ?? '')}`; },
  musica(x) { set3d('m' + x.k, 'banda'); palco.inquadra('scena'); palco.bpm = x.pren ? 0 : BPM[x.file]; if (x.pren) musica(null); else canzone(x.file, x.t / 1000); return `${x.pren ? `<div class="opz entra">${x.opz.map((o) => `<div>${esc(o)}</div>`).join('')}</div>${`<div class="tema"><span>${P(x.pren.i)} risponde</span></div>`}` : invito(x, `Che musica è? Adesso vale <span id="vale">${euro(x.vale)}</span>`)}`; },
  musicaR(x) { set3d('m' + x.k, 'banda'); palco.banda(5); palco.bpm = BPM[x.file]; canzone(x.file, 24); return premio(x, x.w); },
  lato(x) { catena(x); return `${listaCatena(x)}${fascia(`${Q(V.mano)}: da che parte tirate?<small>Ogni parola vale ${euro(x.vale)}</small>`, V.mano)}`; },
  catena(x) { catena(x); return `${listaCatena(x)}${fascia(`${Q(V.mano)}, mettetevi d'accordo<small>Vale la prima risposta inviata</small>`, V.mano)}`; },
  catenaR(x) { catena(x); const e = x.esito; return `${listaCatena(x)}${fascia(e.ok ? `Giusta! +${euro(x.vale)}` : e.persa ? 'Questa cade da sola' : `${e.testo ? `«${esc(e.testo)}» non va` : 'Tempo scaduto'}<small>La mano passa a ${Q(V.mano)}</small>`, e.ok ? e.q : '')}`; },
  catenaFine(x) { catena(x); return `${listaCatena(x)}${fascia('Catena completa!')}`; },
  prepara(x) { set3d('intesa', 'torri', { punti: x.punti }); palco.inquadra('scena'); return annuncio(TQ(x.q), x.solo ? `${P(x.chi)} gioca con gli aiuti scritti` : `Indovina <b>${P(x.chi)}</b>, spalle ai compagni.<br>Arbitro: <b>${P(x.giudice)}</b>. ${Math.round(x.tempo / 1000)} secondi e 3 passi.`); },
  intesa: intesa, giudizio: intesa,
  intesaFine(x) { set3d('intesa', 'torri', { punti: x.punti }); return annuncio(`${x.punti[x.q]} ${x.punti[x.q] === 1 ? 'parola' : 'parole'}`, `per ${TQ(x.q)}`); },
  esito(x) { set3d('intesa', 'torri', { punti: x.punti }); palco.saltella(x.vince, 5); return annuncio(`${TQ(x.vince)} in finale!`, `con ${euro(V.squadre[x.vince].soldi)}. Gli altri, all'ultima parola, possono rubarne metà.`); },
  legame(x) { set3d('l' + x.k, 'trio', x); palco.inquadra('scena'); return `${pot(x)}${piatte([[x.a], [buco(x.b)], [x.c]])}${fascia(`${Q(x.q)}: che cosa le unisce?<small>Anello ${x.k + 1} di ${x.n}</small>`, x.q)}`; },
  legameR(x) { set3d('l' + x.k, 'trio', { ...x, b: x.b.map((c, i) => (i ? '' : c)) }); palco.trioCentro(x.b, x.esito.ok ? '#2ec27e' : '#a7a9bd'); return `${pot(x)}${piatte([[x.a], [x.b.join(' ')], [x.c]])}${fascia(x.esito.ok ? 'Giusta!' : `${x.esito.testo ? `«${esc(x.esito.testo)}» non va` : 'Tempo scaduto'}<small>Il montepremi si dimezza</small>`)}`; },
  ultima(x) { set3d('u', 'trio', x); palco.inquadra('scena'); return `${pot(x)}${piatte([[x.a], [buco(x.b)], [x.c || '?']])}${fascia('L\'ultima parola<small id="scr"></small>')}`; },
  verita, fine,
};
function catena(x) { set3d('catena' + x.vale, 'catena', x); palco.inquadra('scena'); palco.catena(x.parole, x.di, x.su, x.giu, x.pos); }
const listaCatena = (x) => piatte(x.parole.map((p, i) => [p.length ? buco(p) : '…', `${x.di[i] === 0 || x.di[i] === 1 ? 'p' + x.di[i] : ''} ${i === x.pos ? 'qui' : ''}`]));
function intesa(x) { set3d('intesa', 'torri', { punti: x.punti }); palco.inquadra('scena'); return `<div class="conto a">${x.punti[0]}</div><div class="conto b">${x.punti[1]}</div><div class="cron" id="cron"><div class="s" id="cronS"></div><div class="ult ${x.ultima?.esito || ''}">${x.ultima ? `${esc(x.ultima.w)} ${{ giusta: '✓', errore: '✗', passo: '→' }[x.ultima.esito] || ''}` : '&nbsp;'}</div><div class="r">${V.fase === 'giudizio' ? `<b>${P(x.chi)} risponde!</b><br>${P(x.giudice)} decide` : x.solo ? `Gioca <b>${P(x.chi)}</b>` : `Indovina <b>${P(x.chi)}</b><br>Passi rimasti: ${x.passi}`}</div></div>`; }
const pot = (x) => `<div class="pot"><span>${euro(x.pot)}</span></div>`;

// La rivelazione: la parola della squadra, il silenzio, e poi la fila di tessere arriva fino all'ultima.
function verita(x) {
  const da = V.durata - V.resta; musica(null); set3d('mono', 'monolite'); palco.inquadra('tessera'); palco.rialza(); const q = $('#quadro'); const scr = x.scritte[x.q];
  parla(scr ? `${V.squadre[x.q].nome} dicono: ${scr.toLowerCase()}.` : 'Il tempo è scaduto.', { subito: true });
  dopo(3000 - da, (z) => { if (z) return; palco.inquadra('corsa'); palco.spingi(999); effetto('fila', 1); dopo(2200, () => effetto('fila', 1)); });
  dopo(7200 - da, (z) => {
    palco.inquadra('tessera'); const bene = x.giusta || x.ruba; if (bene) { palco.cadeMonolite(z); if (!z) { effetto('tonfo', 1); dopo(700, () => { effetto('fuochi', 1); palco.coriandoli(0, 7, 0, 120, true); musica('vittoria'); }); } } else if (!z) effetto('boing', 1);
    q.innerHTML = annuncio(`<span class="parolona t${bene ? x.vince : 0}">${esc(x.w)}</span>`, x.giusta ? `${TQ(x.q)} ce l'hanno fatta!` : x.ruba ? `Colpo di mano! ${TQ(x.vince)} avevano la parola giusta: metà montepremi è loro` : 'Nessuno l\'ha trovata: l\'ultima tessera resta in piedi');
    if (bene) palco.saltella(x.vince, 9); if (!z) parla(x.giusta ? `${x.w.toLowerCase()}! Esatto! Avete vinto!` : x.ruba ? `La parola era ${x.w.toLowerCase()}. Colpo di mano: la rubano gli avversari!` : `La parola era ${x.w.toLowerCase()}.`, { subito: true });
  });
  return annuncio(esc(scr || '…'), `è la parola di ${TQ(x.q)}`).replace('annuncio', 'annuncio basso');
}
function fine(x) {
  set3d('fine'); palco.inquadra('squadre'); const v = x.vince; if (v !== null) { palco.saltella(v, 20); palco.coriandoli(0, 7, 0, 120, true); musica('vittoria'); } else musica('attesa'); setTimeout(() => $('[data-nuova]')?.focus(), 300);
  const top = V.players.map((p, i) => i).sort((a, b) => V.players[b].giuste - V.players[a].giuste)[0];
  return `<div class="fin pop"><div><div class="tit">${v === null ? 'Vince il domino!' : TQ(v)}</div><div class="s">${v === null ? `La parola era ${esc(x.w)}` : `vincono ${euro(V.squadre[v].finale)}`}</div><p>${V.players[top]?.giuste ? `Il cervellone della serata: <b>${P(top)}</b>, ${V.players[top].giuste} ${V.players[top].giuste === 1 ? 'parola giusta' : 'parole giuste'}` : ''}</p><button class="grosso" data-nuova type="button">Un'altra partita!</button></div></div>`;
}

const AVVISI = {
  via() {}, intro(e) { effetto('sigla'); effetto('fila', 0.5); parla(GIOCHI[e.gioco].voce, { subito: true }); }, passo(e) { if (e.f === 'quattro') effetto('tessera'); },
  prenota(e) { effetto('prenota', 1); palco.salta(e.i); parla(V.players[e.i].nome, { subito: true }); }, sbaglia(e) { effetto('boing', 0.9); palco.triste(e.q); },
  presa(e) { effetto('tonfo', 1); if (V.fase !== 'musicaR') sfx.applause(1.6); palco.spingi(14); effetto('fila', 0.5); palco.saltella(e.q); palco.coriandoli(e.q ? 4 : -4, 3, 1, 40); }, persa() { sfx.thud(); },
  lato() { effetto('tessera'); }, anello(e) { effetto('tonfo', 0.9); effetto('fila', 0.45); palco.spingi(12); palco.saltella(e.q); }, catenaFine() { sfx.fanfare(); palco.coriandoli(0, 6, 0, 80, true); },
  prepara(e) { sfx.start(); parla(`Tocca a ${V.squadre[e.q].nome}. Preparatevi!`, { subito: true }); }, viaIntesa() { zitto(); sfx.turn(); }, stop() { effetto('prenota', 1); }, intesaSi(e) { effetto('tonfo', 0.8); palco.saltella(e.q, 1); palco.torre(e.q, V.g.punti[e.q], V.g.ultima?.w); }, intesaNo(e) { effetto('boing'); palco.torre(e.q, V.g.punti[e.q]); }, passa() { effetto('tessera'); },
  tempo(e) { sfx.fanfare(); parla(`Tempo! ${V.g.punti[e.q]} ${V.g.punti[e.q] === 1 ? 'parola' : 'parole'}.`, { subito: true }); }, esito(e) { palco.coriandoli(0, 6, 0, 90, true); parla(`${V.squadre[e.q].nome} vanno in finale!`, { subito: true }); },
  legameSi() { effetto('tonfo', 1); palco.spingi(16); effetto('fila', 0.5); palco.saltella(V.g.q); }, legameNo() { effetto('boing', 1); palco.triste(V.g.q); }, ultima() { effetto('sigla', 0.8); parla('L\'ultima parola. Avete sessanta secondi.', { subito: true }); }, terzo() { effetto('tessera'); palco.trioTerzo(V.g.c); parla('Terza parola comprata: montepremi dimezzato.', { subito: true }); },
};

function disegna(v) {
  V = v; const x = v.g; const ph = v.fase;
  if (v.scena !== scena) {
    timer.forEach(clearTimeout); timer = []; scena = v.scena; ultimoSec = null; $('#lobby').hidden = ph !== 'lobby'; $('#testa').style.display = ['lobby', 'verita', 'fine'].includes(ph) ? 'none' : ''; $('#bPausa').hidden = $('#bAvanti').hidden = ['lobby', 'fine', 'verita'].includes(ph); $('#bMenu').hidden = false;
    $('#info').textContent = ['lobby', 'fine', 'intro', 'verita'].includes(ph) ? '' : GIOCHI[v.gioco].titolo + (x && x.n && ph !== 'ultima' ? ` · ${x.k + 1} di ${x.n}` : '');
    palco.bpm = 0; if (!['musica', 'musicaR', 'verita', 'fine'].includes(ph)) musica(ph === 'intro' ? null : MUSICHE[ph] || 'gioco'); $('#quadro').innerHTML = QUADRI[ph](x);
  }
  for (const e of v.ev) if (e.n > evVisti) { evVisti = e.n; AVVISI[e.tipo]?.(e); }
  palco.giocatori(v.players, ph === 'lobby' ? 'sala' : ['fine', 'esito'].includes(ph) ? 'tutti' : 'lati');
  const attiva = ['lato', 'catena'].includes(ph) ? v.mano : ['prepara', 'intesa', 'giudizio'].includes(ph) ? x.q : ['legame', 'legameR', 'ultima'].includes(ph) ? x.q : x?.pren ? x.pren.q : null;
  for (const q of [0, 1]) { const e = $('#sq' + q); const h = `<div class="n">${esc(v.squadre[q].nome)}</div><div class="e">${euro(v.squadre[q].soldi)}</div>`; if (e._h !== h) { e._h = h; e.innerHTML = h; } e.className = `sq s${q} ${attiva === q ? 'turno' : ''} ${x?.fuori?.[q] ? 'ferma' : ''}`; }
  const conta = v.resta !== null && (x?.pren || ['lato', 'catena', 'prepara', 'giudizio', 'legame', 'ultima'].includes(ph)) && !/R$/.test(ph); $('#tempo').hidden = !conta;
  if (conta) { const s = Math.ceil(v.resta / 1000); if ($('#tempoN').textContent !== String(s)) $('#tempoN').textContent = s; $('#barra').style.transform = `scaleX(${v.resta / v.durata})`; $('#tempo').className = s <= 5 ? 'tempo urgente' : 'tempo'; if (s !== ultimoSec) { if (s <= 5 && s > 0 && ultimoSec !== null) sfx.clock(s); ultimoSec = s; } }
  if (ph === 'caccia') { palco.lettere(x.lettere); const p = document.querySelector('.piatte div'); if (p) p.textContent = buco(x.lettere); }
  if (ph === 'quattro') { palco.indizi(x.ind); document.querySelectorAll('.piatte div').forEach((d, i) => { d.textContent = x.ind[i] || '…'; }); } if (ph === 'musica') palco.banda(x.strati); if ($('#vale') && x?.vale) $('#vale').textContent = euro(x.vale);
  if (ph === 'ultima') { const t = x.scritto.map((n, q) => `${v.squadre[q].nome}: ${n} ${n === 1 ? 'proposta' : 'proposte'}`).join(' · '); if ($('#scr').textContent !== t) $('#scr').textContent = t; const s = document.querySelector('.pot span'); if (s.textContent !== euro(x.pot)) s.textContent = euro(x.pot); }
  if (ph === 'intesa' || ph === 'giudizio') { const s = Math.ceil(x.tempo / 1000); $('#cronS').textContent = s; $('#cron').className = `cron ${s <= 10 ? 'urg' : ''}`; if (ph === 'intesa' && s <= 10 && s > 0 && s !== ultimoSec) { ultimoSec = s; sfx.clock(s); } }
  const on = online();
  if (ph === 'lobby') {
    const h = [0, 1].map((q) => { const m = v.players.filter((p) => p.q === q); return `<div class="${q ? 'b' : 'a'}"><b>${Q(q)}</b><span>${m.length ? m.map((p) => esc(p.nome)).join(', ') : 'Nessuno, per ora'}</span></div>`; }).join(''); if ($('#squadre')._h !== h) { $('#squadre')._h = h; $('#squadre').innerHTML = h; }
    const a = $('#avvia'); if (a.disabled === v.pronti) { a.disabled = !v.pronti; if (v.pronti && $('#ingresso').hidden && $('#menu').hidden) a.focus(); }
  }
  const b = $('#assenti'); let l = ['lobby', 'fine'].includes(ph) ? [] : v.players.filter((p, i) => { const k = S.players[i].id; return !on.has(k) && sparito.has(k) && Date.now() - sparito.get(k) > 4000; }).map((p) => esc(p.nome)); if (l.length > 3) l = [`${l.length} giocatori`]; const k = l.join(', '); b.hidden = !k; if (b._k !== k) { b._k = k; if (k) b.innerHTML = `<div class="q">${qr(indirizzo)}</div><div><b>${k}: collegamento perso</b><br>Inquadra il codice per rientrare. Stanza <b>${code}</b></div>`; }
}

applica();
const caratteri = document.fonts && document.fonts.load ? Promise.all(['400 40px "Titan One"', '700 40px "Lexend"'].map((f) => document.fonts.load(f))).catch(() => {}) : Promise.resolve();
Promise.race([caratteri, new Promise((r) => { setTimeout(r, 2500); })]).then(() => { parti(); $('#entra').focus(); });
if (isLocal()) window.__domino = { get S() { return S; }, palco, E, ora, aggiorna, pausa: mettiPausa };
