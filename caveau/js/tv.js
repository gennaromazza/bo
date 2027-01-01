// Schermo TV de Il Caveau: fa da arbitro (tiene la partita e parla con i telefoni) e mette in scena.
/* global qrcode */
import * as E from './engine.js';
import { Palco, PalcoFinto } from './scena3d.js';
import { musica, effetto, prepara, riprendi } from './audio.js';
import { PREFIX, GIOCHI, TINTE, esc, euro } from './comune.js';
import { Host, randomCode, isLocal, swapId, sameName } from '../../js/net.js';
import { unlockAudio, sfx, setMuted, setVolumeMusica } from '../../js/sound.js';
import { parla, setVoce, voceDisponibile, zitto } from '../../js/voce.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
let code = (params.get('room') || '').toUpperCase();
if (!/^[A-Z]{4}$/.test(code)) { code = randomCode(); params.set('room', code); history.replaceState(null, '', location.pathname + '?' + params); }
const SALVA = 'caveau-save-' + code;
const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* spazio finito */ } };

// ---------- comandi ----------
const imp = leggi('caveau-imp', {}); // musica 0-3, effetti, voce, grafica, durata
const VOL = [0, 0.18, 0.34, 0.55];
imp.musica = imp.musica ?? 2; imp.effetti = imp.effetti ?? true; imp.voce = imp.voce ?? true; imp.grafica = imp.grafica || 'auto'; imp.durata = imp.durata || 'completa';
let palco;
try { palco = new Palco($('#palco'), { qualita: imp.grafica }); } catch { palco = new PalcoFinto(); document.body.classList.add('no3d'); }
function applica() {
  setMuted(!imp.effetti); setVoce(imp.voce); setVolumeMusica(VOL[imp.musica]);
  $('#bMusica').textContent = 'Musica: ' + ['spenta', 'bassa', 'media', 'alta'][imp.musica]; $('#bEffetti').textContent = 'Effetti: ' + (imp.effetti ? 'sì' : 'no');
  $('#bVoce').textContent = 'Voce: ' + (imp.voce ? 'sì' : 'no'); $('#bVoce').hidden = !voceDisponibile(); $('#bGrafica').textContent = 'Grafica: ' + { auto: 'automatica', alta: 'alta', leggera: 'leggera' }[imp.grafica]; $('#bGrafica').hidden = !!palco.finto;
  $('#bDurata').textContent = imp.durata === 'completa' ? 'Partita completa (15 min)' : 'Partita veloce (10 min)';
  scrivi('caveau-imp', imp);
}
const tasto = (s, f) => { $(s).onclick = () => { f(); applica(); }; };
tasto('#bMusica', () => { imp.musica = (imp.musica + 3) % 4; }); tasto('#bEffetti', () => { imp.effetti = !imp.effetti; }); tasto('#bVoce', () => { imp.voce = !imp.voce; });
tasto('#bGrafica', () => { imp.grafica = { auto: 'alta', alta: 'leggera', leggera: 'auto' }[imp.grafica]; palco.qualita(imp.grafica); });
tasto('#bDurata', () => { imp.durata = imp.durata === 'completa' ? 'veloce' : 'completa'; if (S.fase === 'lobby') { S.settings.durata = imp.durata; aggiorna(); } });
$('#bSchermo').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
const menu = (su) => { $('#menu').hidden = !su; (su ? $('#bPausa').hidden ? $('#bMusica') : $('#bPausa') : $('#bMenu')).focus(); };
$('#bMenu').onclick = () => menu($('#menu').hidden); $('#bChiudi').onclick = () => menu(false);
$('#bRegole').onclick = () => { $('#regole').hidden = false; $('#bRegoleOk').focus(); parla(['Accumulate il bottino nelle prime manche. Chi va peggio affronta la scalata.', 'Poi le sei cassette, la miccia, e infine il caveau: cinque serrature, e una parola sola.', 'Chi viene eliminato continua dal telefono, e alla fine può soffiare metà del tesoro!'], { subito: true }); };
$('#bRegoleOk').onclick = () => { $('#regole').hidden = true; zitto(); $('#avvia').focus(); };
$('#entra').onclick = () => { unlockAudio(); setVolumeMusica(VOL[imp.musica]); $('#ingresso').hidden = true; document.body.classList.remove('fermo'); setTimeout(() => { prepara(); riprendi(); }, 60); svegliaSchermo(); if (S.fase === 'lobby') { parla('Benvenuti al caveau. Inquadrate il codice con il telefono.'); ($('#avvia').disabled ? $('#bDurata') : $('#avvia')).focus(); } else document.activeElement?.blur(); };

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
  const t = ora(); scrivi(SALVA, S); scrivi('caveau-usati', S.usati); spedisci(t, forza); disegna(E.vista(S, t));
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
    if (!p) { host.send(c, { type: 'rejected', text: S.fase === 'lobby' ? 'La banda è al completo: massimo 6 giocatori.' : 'La partita è già iniziata: aspetta la prossima.' }); return; }
    for (const [x, y] of conn) if (y === pid && x !== c) conn.delete(x);
    conn.set(c, pid); ultimoInvio.delete(c); if (nuovo && S.fase === 'lobby') sfx.join(); aggiorna(); return;
  }
  const pid = conn.get(c); if (!pid) return;
  if (m.type === 'leave') { E.esce(S, pid); conn.delete(c); aggiorna(); return; }
  if (m.type === 'act' && !S.pausa) { const t = ora(); if (E.agisci(S, pid, m.action, t)) aggiorna(); else { ultimoInvio.delete(c); spedisci(t); if (S.fase === 'duello') disegna(E.vista(S, t)); } }
}
// (la rivelazione finale è una sequenza unica: non si ferma a metà)
function mettiPausa(su) { if (su && ['lobby', 'fine', 'verita'].includes(S.fase)) return; ora(); S.pausa = su; $('#pausa').hidden = !su; if (su) { zitto(); $('#menu').hidden = true; $('#bRiprendi').focus(); } aggiorna(true); }

function parti() {
  S = leggi(SALVA, null); if (!S || !S.fase || !S.usati) S = E.creaPartita({ durata: imp.durata }, leggi('caveau-usati', {})); if (S.fase === 'lobby') S.settings.durata = imp.durata;
  evVisti = S.evN; $('#pausa').hidden = !S.pausa;
  host = new Host(code, { prefix: PREFIX, onMessage: messaggio, onClose: (c) => { conn.delete(c); ultimoInvio.delete(c); }, onReady: () => rete('Stanza aperta: potete entrare', 'ok'), onError: (t) => rete(t, 'bad') });
  setInterval(() => { const t = ora(); if (S.pausa) { spedisci(t); return; } if (E.tick(S, t, assenti())) aggiorna(); else { spedisci(t); disegna(E.vista(S, t)); } }, 150);
  setInterval(() => scrivi(SALVA, S), 4000);
  // in sala chi se n'è andato da un po' lascia il posto (se il telefono si riaccende rientra da solo)
  setInterval(() => { if (S.fase !== 'lobby') return; const via = assenti().map((i) => S.players[i].id).filter((id) => Date.now() - sparito.get(id) > 20000); if (via.length) { via.forEach((id) => { E.esce(S, id); sparito.delete(id); }); aggiorna(); } }, 2000);
  $('#avvia').onclick = () => { unlockAudio(); S.settings.durata = imp.durata; if (E.inizia(S, ora())) { aggiorna(); document.activeElement?.blur(); } };
  $('#bPausa').onclick = () => mettiPausa(true); $('#bRiprendi').onclick = () => { mettiPausa(false); document.activeElement?.blur(); };
  $('#bAvanti').onclick = () => { zitto(); if (E.avanti(S, ora())) aggiorna(); };
  const nuova = () => { const v = S; S = E.creaPartita({ durata: imp.durata }, v.usati); S.orologio = v.orologio; S.scena = v.scena + 1; S.evN = v.evN; v.players.forEach((p) => E.entra(S, p.id, p.nome)); $('#menu').hidden = true; $('#pausa').hidden = true; aggiorna(true); $('#avvia').focus(); };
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
let V = null; let scena = -1; let evVisti = 0; let timer = []; let ultimoSec = null; let faseP = '';
// se il momento è già passato (TV ricaricata) si salta al risultato, dopo che la pagina è stata disegnata
const dopo = (ms, f) => { timer.push(setTimeout(() => f(ms <= -400), Math.max(0, ms))); };
const P = (i) => V.players[i]; const N = (i) => esc(P(i)?.nome);
const palla = (i) => `<span class="pl" style="background:${TINTE[P(i).colore]}">${esc(P(i).nome[0].toUpperCase())}</span>`;
const LET = ['A', 'B', 'C', 'D'];
const risposte = (opz, { via = [], ok = null, ans = {} } = {}) => `<div class="risp">${opz.map((o, k) => `<div class="${via.includes(k) ? 'tolta' : ''} ${ok === k ? 'giusta' : ''}"><b>${LET[k]}</b><span>${esc(o)}</span>${Object.entries(ans).filter(([, a]) => a.o === k).map(([i]) => palla(i)).join('')}</div>`).join('')}</div>`;
const piatte = (l) => (palco.finto ? `<div class="piatte">${l.map(([t, c]) => `<div class="${c}">${esc(t)}</div>`).join('')}</div>` : '');
const sotto = (t) => `<div class="sottopancia entra"><span>${t}</span></div>`;
const MUSICHE = { lobby: 'attesa', intro: null, scommesse: 'duello', duello: 'duello', duelloFine: 'gioco', micciaQ: 'miccia', micciaR: 'miccia', micciaFine: '', coppia: 'caveau', coppiaR: 'caveau', parola: 'caveau', verita: 'caveau', fine: 'vittoria' };

// Cosa mostrare in ogni momento. Ogni funzione prepara il 3D e ritorna il testo della pagina.
const QUADRI = {
  lobby() { palco.chiudiPorta(); palco.smonta(); palco.umore('oro'); palco.inquadra('sala'); return ''; },
  intro() { const g = GIOCHI[V.gioco]; palco.smonta(); palco.inquadra('intro'); palco.umore({ tensione: 'freddo', miccia: 'rosso', caveau: 'oro' }[V.gioco] || 'oro'); return `<div class="intro entra"><h2>${g.titolo}</h2><p>${g.spiega}</p></div>`; },
  indizio(x) { palco.monta('mistero'); palco.indizi(x.indizi.length); palco.inquadra('scena'); return `<div class="pd-indizi">${[0, 1, 2].map((k) => `<div class="ind ${x.indizi[k] ? 'entra' : 'vuoto'}" data-ind="${k}">${esc(x.indizi[k] || '…')}</div>`).join('')}</div><div class="vale" id="vale"></div><div class="pd-opz entra">${risposte(x.opz)}</div>`; },
  indiziR(x) { if (palco.tipo !== 'mistero') palco.monta('mistero'); palco.svelaMistero(Object.keys(x.premi).length); return `<div class="pd-indizi">${x.indizi.map((t) => `<div class="ind">${esc(t)}</div>`).join('')}</div><div class="vale timbro">${esc(x.opz[x.ok])}</div><div class="pd-opz">${risposte(x.opz, { ok: x.ok, ans: x.ans })}</div>`; },
  porta(x) { if (palco.tipo !== 'porte') palco.monta('porte', x); else palco.chiudiPorte(); palco.inquadra('scena'); return `<div class="tit grande entra"><small>${esc(x.titolo)}</small>${esc(x.voce)}</div>${piatte(x.porte.map((p) => [p, '']))}`; },
  portaR(x) { if (palco.tipo !== 'porte') palco.monta('porte', x); palco.svelaPorta(x.ok, Object.keys(x.premi).length); return `<div class="tit grande"><small>${esc(x.titolo)}</small>${esc(x.voce)}</div>${piatte(x.porte.map((p, k) => [p, k === x.ok ? 'presa' : 'spenta']))}<div class="scelte-3d">${x.porte.map((p, k) => `<div>${Object.entries(x.ans).filter(([, a]) => a.o === k).map(([i]) => palla(i)).join('')}</div>`).join('')}</div>`; },
  tocca(x) { if (palco.tipo !== 'piastre' || x.voci.every((v) => v.di === null)) palco.monta('piastre', x); palco.inquadra('scena'); palco.umore('freddo'); return `<div class="tit grande" style="font-size:3.6vw">${esc(x.titolo)}</div>${piatte(x.voci.map((v) => [v.t, v.di !== null ? 'presa' : '']))}${sotto(`Tocca a <b>${N(x.tocca)}</b>: una piastra è elettrica`)}`; },
  toccaR(x) { if (palco.tipo !== 'piastre') palco.monta('piastre', x); const s = x.scossa !== null; return `<div class="tit grande" style="font-size:3.6vw">${esc(x.titolo)}</div>${piatte(x.voci.map((v, k) => [v.t, k === x.scossa ? 'male' : v.di !== null ? 'presa' : '']))}${sotto(s ? `<b>${N(x.voci[x.scossa].di)}</b> ha preso la scossa!` : `Salvo! <b>${N(x.voci[x.ultima].di)}</b> guadagna 1.000 €`)}`; },
  sfida(x) { palco.smonta(); palco.inquadra('tutti'); palco.evidenzia(x.perde); return `<div class="tit vs timbro">${N(x.perde)}<small>è a rischio. Chi sfiderà alla Scalata?</small></div>`; },
  scommesse(x) { palco.monta('torri', { colori: [P(x.a).colore, P(x.b).colore] }); palco.torri([1, 1], 0); palco.inquadra('duello'); palco.umore('oro'); return `<div class="tit vs timbro">${N(x.a)} contro ${N(x.b)}<small>${x.elimina ? 'Chi perde è fuori. Chi vince prende tutto il suo bottino.' : 'In palio: 5.000 € dell\'avversario.'}</small></div>${V.players.length > 2 ? sotto('Gli altri, dal telefono: chi vince?') : ''}`; },
  duello(x) { if (palco.tipo !== 'torri') palco.monta('torri', { colori: [P(x.a).colore, P(x.b).colore] }); palco.inquadra('duello'); return `<div class="scal"><div class="presa">${x.presa ? `${N(x.presa.i)}: ${x.presa.w} ✓` : ''}</div><div class="def entra">${esc(x.def)}</div><div class="lettere" id="lettere"></div><div class="scr" id="scr"></div></div>${['a', 'b'].map((k) => `<div class="orol ${k} ${x.tocca === x[k] ? '' : 'fermo'}" id="o${k}"><div class="nm">${N(x[k])}</div><div class="s"></div></div>`).join('')}`; },
  duelloFine(x) { palco.smonta(); palco.inquadra('tutti'); palco.evidenzia(x.vince); return `<div class="tit vs timbro">${N(x.vince)} vince la Scalata<small>${x.elimina ? `${N(x.perde)} passa in tribuna. ` : ''}Bottino: +${euro(x.bottino)}</small></div>`; },
  scegli(x) { if (palco.tipo !== 'cassette' || faseP !== 'scegli') palco.monta('cassette', x); palco.umore('oro'); palco.inquadra('scena'); return `${piatte(x.box.map((b, k) => [b.aperta ? (b.val === 'ladro' ? 'Grimaldello' : euro(b.val)) : `${k + 1} · ${b.cat}`, b.aperta ? 'spenta' : '']))}<div class="tit grande" style="font-size:3.4vw">Le Sei Cassette</div>${sotto(`<b>${N(x.turno)}</b>, scegli una cassetta`)}`; },
  apri(x) { if (palco.tipo !== 'cassette') palco.monta('cassette', { box: x.box.map((b, k) => (k === x.k ? { ...b, aperta: false } : b)) }); palco.apriCassetta(x.k, x.box[x.k]); const v = x.box[x.k].val; return sotto(v === 'ladro' ? '<b>Grimaldello!</b> Puoi svuotare le tasche a un avversario' : `Dentro ci sono <b>${euro(v)}</b>`); },
  bersaglio(x) { return `<div class="tit vs timbro" style="top:8vw">Il grimaldello<small>${N(x.turno)} sceglie a chi rubare il bottino</small></div>${sotto(x.ricchi.map((i) => `${N(i)} ${euro(P(i).soldi)}`).join(' · '))}`; },
  domanda(x) { if (palco.tipo !== 'cassette') palco.monta('cassette', x); const v = x.box[x.k].val; return `<div class="pannello pd-cass entra"><div class="chi">Risponde <b>${N(x.chi)}</b> · ${v === 'ladro' ? (x.chi === x.turno ? `per rubare tutto a ${N(x.bersaglio)}` : `per prendersi metà del bottino di ${N(x.turno)}`) : `per ${euro(v)}`}</div><div class="dom">${esc(x.q)}</div>${risposte(x.opz, { via: x.via })}</div>`; },
  cassettaR(x) { if (palco.tipo !== 'cassette') palco.monta('cassette', x); const e = x.esito; return `<div class="pannello pd-cass"><div class="chi">${e.ok ? `<b>${N(e.i)}</b> prende ${euro(e.soldi)}${e.da !== undefined ? ` a ${N(e.da)}` : ''}` : e.vuoto ? 'Nessuno ha soldi da rubare!' : 'Nessuno la prende: cassetta bruciata'}</div>${e.vuoto ? '' : `<div class="dom">${esc(x.q)}</div>${risposte(x.opz, { via: x.via, ok: x.ok })}`}</div>`; },
  cassetteFine(x) { palco.smonta(); palco.inquadra('tutti'); const dentro = V.players.map((p, i) => i).filter((i) => !P(i).fuori); return `<div class="tit vs timbro">${x.filotto !== null ? `Filotto di ${N(x.filotto)}!` : dentro.map(N).join(' e ')}<small>${x.filotto !== null ? 'Sei su sei: dritti al caveau.' : 'si giocano l\'accesso al caveau con la Miccia'}</small></div>`; },
  micciaQ(x) { if (palco.tipo !== 'bomba') palco.monta('bomba', { colori: [P(x.a).colore, P(x.b).colore] }); palco.inquadra('bomba'); palco.umore('rosso'); return `<div class="pannello pd-cass"><div class="dom">${esc(x.q)}</div>${risposte(x.opz)}</div>`; },
  micciaR(x) { if (palco.tipo !== 'bomba') palco.monta('bomba', { colori: [0, 1] }); return `<div class="pannello pd-cass"><div class="dom">${esc(x.q)}</div>${risposte(x.opz, { ok: x.ok, via: x.esito.ok || x.esito.o === null ? [] : [x.esito.o] })}</div>`; },
  micciaFine(x) { palco.inquadra('tutti'); palco.evidenzia(x.vince); return `<div class="tit vs timbro">${N(x.vince)} va al caveau<small>con ${euro(P(x.vince).soldi)}. ${N(x.perde)} passa in tribuna</small></div>`; },
  coppia(x) { caveau(x); return `${pot(x)}<div class="coppia entra">${x.coppie[x.k].due.map((t) => `<div>${esc(t)}</div>`).join('')}</div>${trovati(x)}`; },
  coppiaR(x) { caveau(x); const c = x.coppie[x.k]; return `${pot(x)}<div class="coppia">${c.due.map((t, k) => `<div class="${k === c.ok ? 'giusta' : 'tolta'} ${k === c.scelta ? 'presa' : ''}">${esc(t)}</div>`).join('')}</div>${trovati(x)}`; },
  parola(x) { caveau(x); return `${pot(x)}<div class="tit cosa entra">Quale parola li lega tutti?</div>${trovati(x, true)}`; },
  verita, fine,
};
function caveau(x) { if (palco.tipo !== 'tesoro') { palco.monta('tesoro', { quota: x.pot / Math.max(1, x.partenza) }); } palco.umore('oro'); palco.inquadra('porta'); x.coppie.forEach((c, k) => palco.spia(k, !c ? 'spenta' : c.scelta === null ? 'attesa' : c.scelta === c.ok ? 'ok' : 'no')); palco.lingotti(x.pot / Math.max(1, x.partenza)); }
const pot = (x) => `<div class="tit pot"><small>${N(x.chi)} davanti al caveau</small><span id="pot">${euro(x.pot)}</span></div>`;
const trovati = (x, g) => `<div class="trovati ${g ? 'grandi' : ''}">${x.coppie.map((c) => (c && c.ok !== null ? `<span>${esc(c.due[c.ok])}</span>` : '<span class="v">?</span>')).join('')}</div>`;

// Il momento della verità: prima la parola scritta, poi il silenzio, poi la porta.
function verita(x) {
  const da = V.durata - V.resta; if (palco.tipo !== 'tesoro') palco.monta('tesoro', { quota: 1 }); palco.inquadra('vicino'); musica(null);
  const scr = x.scritte[x.chi]?.t; const q = $('#quadro');
  dopo(5200 - da, (z) => { q.innerHTML = `<div class="tit verd timbro">La parola del caveau è<span class="w ${x.giusta ? 'si' : ''}">${esc(x.parola)}</span>${x.giusta ? `${N(x.chi)} ha aperto il caveau!` : ''}</div>`; if (x.giusta) apri(z); else { palco.umore('rosso'); palco.inquadra('porta'); if (!z) { effetto('errore'); parla(`La parola era ${x.parola.toLowerCase()}.`, { subito: true }); } } });
  if (!x.giusta) dopo(9200 - da, (z) => { q.innerHTML = x.ladro !== null ? `<div class="tit verd timbro">Colpo di scena!<span class="w si">${N(x.ladro)}</span>dalla tribuna aveva scritto ${esc(x.parola)}: metà tesoro è suo</div>` : `<div class="tit verd timbro"><span class="w no">${esc(x.parola)}</span>Nessuno l'ha trovata: il caveau resta chiuso</div>`; if (x.ladro !== null) { palco.umore('oro'); palco.inquadra('vicino'); apri(z); if (!z) parla(`Colpo di scena! ${P(x.ladro).nome} aveva la parola giusta, e si prende metà del tesoro!`, { subito: true }); } });
  parla(scr ? `${P(x.chi).nome} ha scritto: ${scr}. La parola del caveau è…` : 'Il tempo è scaduto. La parola del caveau è…', { subito: true });
  return `<div class="tit verd entra">${N(x.chi)} ha scritto<span class="w">${esc(scr || '…')}</span></div>`;
  function apri(z) { palco.apriPorta(z); if (!z) { effetto('porta', 1); if (x.giusta) parla(`Sì! ${P(x.chi).nome} ha aperto il caveau!`, { subito: true }); dopo(4200, () => { palco.inquadra('dentro'); palco.monete(0, 4, -6, 80, 1, true); effetto('monete'); sfx.applause(4); musica('vittoria'); }); } }
}
function fine(x) {
  const aperto = x.vince !== null; if (palco.tipo !== 'tesoro') palco.monta('tesoro', { quota: 1 }); if (aperto) { palco.apriPorta(true); palco.inquadra('dentro'); } else palco.inquadra('porta');
  const ord = V.players.map((p, i) => i); const st = [...ord].sort((a, b) => P(b).stelle - P(a).stelle)[0]; const gi = [...ord].sort((a, b) => P(b).giuste - P(a).giuste)[0];
  setTimeout(() => $('[data-nuova]')?.focus(), 300); if (!aperto) musica('attesa');
  return `<div class="fin"><div class="n timbro">${aperto ? N(x.vince) : 'Vince il caveau'}</div><div class="s">${aperto ? `porta a casa ${euro(P(x.vince).soldi)}` : `La parola era ${esc(x.parola)}`}</div><div class="premi">${P(gi).giuste ? `<div><b>La mente</b>${N(gi)} · ${P(gi).giuste} giuste</div>` : ''}${P(st).stelle ? `<div><b>Re della tribuna</b>${N(st)} · ${P(st).stelle} ★</div>` : ''}${x.bravi.filter((i) => i !== x.vince).length ? `<div><b>L'avevano capita anche</b>${x.bravi.filter((i) => i !== x.vince).map(N).join(', ')}</div>` : ''}</div><button class="grosso" data-nuova type="button">Un altro colpo!</button></div>`;
}

// suoni, voce e colpi di scena legati a quello che succede
const AVVISI = {
  via() { palco.chiudiPorta(); }, intro(e) { effetto('sipario', 0.8); parla(GIOCHI[e.gioco].voce, { subito: true }); }, indizio() { sfx.ding(); }, risposto() { sfx.join(); },
  soluzione(e) { if (e.bravi) sfx.prize(); else sfx.thud(); }, portaR(e) { if (e.bravi) { sfx.prize(); } else sfx.thud(); },
  piastra(e) { palco.piastraPresa(e.k, TINTE[P(e.i).colore]); sfx.prize(); }, scossa(e) { palco.piastraScossa(e.k); effetto('fulmine', 1); lampo(); dopo(900, () => parla(`Che scossa, ${P(e.i).nome}!`, { subito: true })); }, nuovePiastre() { sfx.start(); },
  rischio(e) { sfx.suspense(); parla(`${P(e.i).nome}, sei a rischio. Chi vuoi sfidare?`, { subito: true }); }, duello(e) { sfx.start(); parla(`${P(e.a).nome}, contro ${P(e.b).nome}!`, { subito: true }); }, presa() { sfx.ding(); palco.scintille(0, 2.6, 0.5, 30); }, passo() { sfx.pass(); },
  duelloFine(e) { sfx.fanfare(); parla(`${P(e.vince).nome} vince la scalata!`, { subito: true }); }, apri(e) { if (e.val === 'ladro') sfx.mystery(); else effetto('monete'); parla(e.val === 'ladro' ? 'Un grimaldello!' : `${euro(e.val)}!`, { subito: true }); }, sbaglia() { sfx.buzz(); },
  cassettaR(e) { if (e.ok) { sfx.bigPrize(); if (e.da !== undefined) parla(`${P(e.i).nome} svuota le tasche a ${P(e.da).nome}!`, { subito: true }); } else sfx.thud(); }, cassetteFine() { sfx.fanfare(); },
  passa() { sfx.ding(); }, resta() { sfx.buzz(); }, scoppio(e) { palco.scoppio(e.perde === V.g.a ? -1 : 1); effetto('scoppio', 1); lampo('fuoco'); dopo(1700, () => parla(`${P(e.vince).nome}, il caveau ti aspetta!`, { subito: true })); },
  serratura(e) { if (e.ok) { effetto('serratura'); palco.scintille(0, 3.9, -6.6, 50); } else { effetto('errore'); parla('No! Il tesoro si dimezza.', { subito: true }); } }, parola() { effetto('sipario', 0.6); parla('Sessanta secondi. Quale parola li lega tutti?', { subito: true }); },
};
function lampo(c = '') { const l = $('#lampo'); l.className = 'lampo'; void l.offsetWidth; l.className = `lampo su ${c}`; }

function disegna(v) {
  V = v; const x = v.g; const ph = v.fase;
  if (v.scena !== scena) {
    timer.forEach(clearTimeout); timer = []; scena = v.scena; ultimoSec = null;
    $('#lobby').hidden = ph !== 'lobby'; $('#testa').style.visibility = ph === 'lobby' ? 'hidden' : ''; $('#squadra').hidden = ['lobby', 'verita', 'fine'].includes(ph); $('#bPausa').hidden = $('#bAvanti').hidden = ['lobby', 'fine', 'verita'].includes(ph);
    $('#info').textContent = ['lobby', 'fine', 'intro', 'verita'].includes(ph) || v.gioco === 'caveau' ? '' : GIOCHI[['sfida', 'scommesse', 'duello', 'duelloFine'].includes(ph) ? 'duello' : v.gioco].titolo + (x && x.n && x.k !== undefined ? ` · ${x.k + 1} di ${x.n}` : '');
    const m = MUSICHE[ph]; if (m !== null) musica(m === undefined ? 'gioco' : m || null);
    const html = QUADRI[ph](x); $('#quadro').innerHTML = html; faseP = ph;
  }
  // eventi nuovi
  for (const e of v.ev) if (e.n > evVisti) { evVisti = e.n; AVVISI[e.tipo]?.(e); }
  // pedane: in scena quando servono, altrimenti fuori campo
  palco.giocatori(v.players, ph === 'lobby' ? 'sala' : ['sfida', 'duelloFine', 'cassetteFine', 'micciaFine'].includes(ph) ? 'tutti' : ['micciaQ', 'micciaR'].includes(ph) ? [x.a, x.b] : 'nessuno');
  // tempo
  const conta = v.resta !== null && ['indizio', 'porta', 'tocca', 'sfida', 'scegli', 'bersaglio', 'domanda', 'coppia', 'parola'].includes(ph); $('#tempo').hidden = !conta;
  if (conta) { const s = Math.ceil(v.resta / 1000); const el = $('#tempoN'); if (el.textContent !== String(s)) el.textContent = s; $('#arco').style.strokeDasharray = `${Math.max(0, v.resta / v.durata * 100).toFixed(1)} 200`; $('#tempo').className = s <= 5 ? 'tempo urgente' : 'tempo'; if (s !== ultimoSec) { if (s <= 5 && s > 0 && ultimoSec !== null) sfx.clock(s); ultimoSec = s; } }
  const turno = { tocca: x?.tocca, sfida: x?.perde, duello: x?.tocca, scegli: x?.turno, bersaglio: x?.turno, domanda: x?.chi, micciaQ: x?.mano, coppia: x?.chi, parola: x?.chi }[ph]; const fatti = ph === 'parola' ? x.scritto : x?.fatto || [];
  const on = online(); const h = v.players.map((p, i) => `<div class="chip ${i === turno ? 'turno' : ''} ${p.fuori ? 'fuori' : ''} ${on.has(S.players[i].id) ? '' : 'assente'}" style="--c:${TINTE[p.colore]}"><div class="nm">${esc(p.nome)}</div><div class="sl">${p.fuori ? `★ ${p.stelle}` : euro(p.soldi)}</div>${fatti.includes(i) ? '<div class="ok"></div>' : ''}</div>`).join('');
  if ($('#squadra')._h !== h) { $('#squadra')._h = h; $('#squadra').innerHTML = h; }
  scollegati(on);
  if (ph === 'lobby') { const n = v.players.length; const a = $('#avvia'); if (a.disabled !== n < E.MIN_GIOCATORI) { a.disabled = n < E.MIN_GIOCATORI; if (!a.disabled && $('#ingresso').hidden && $('#menu').hidden) a.focus(); } $('#nota').textContent = n === 0 ? 'Si gioca da 2 a 6.' : n === 1 ? 'Ne serve almeno un altro.' : n < 6 ? `Siete in ${n}. Aspettate qualcuno?` : 'Siamo al completo!'; }
  if (ph === 'indizio') { palco.indizi(x.indizi.length); x.indizi.forEach((t, k) => { const e = document.querySelector(`[data-ind="${k}"]`); if (e?.classList.contains('vuoto')) { e.className = 'ind entra'; e.textContent = t; } }); $('#vale').textContent = euro(x.vale); }
  if (ph === 'duello') {
    const l = x.lettere.map((c) => `<i class="${c ? 'c' : ''}">${c}</i>`).join(''); const L = $('#lettere'); if (L && L._h !== l) { L._h = l; L.innerHTML = l; } $('#scr').textContent = (x.scrive || '').toUpperCase();
    for (const k of ['a', 'b']) { const t = x.tempo[x[k]]; const o = $('#o' + k); o.querySelector('.s').textContent = (t / 1000).toFixed(t < 10000 ? 1 : 0).replace('.', ','); o.className = `orol ${k} ${x.tocca === x[k] ? '' : 'fermo'} ${t < 10000 ? 'urg' : ''}`; }
    palco.torri([x.tempo[x.a] / x.tot, x.tempo[x.b] / x.tot], x.tocca === x.a ? 0 : 1); const s = Math.ceil(x.tempo[x.tocca] / 1000); if (s <= 5 && s !== ultimoSec) { ultimoSec = s; sfx.clock(s); }
  }
  if (ph === 'micciaQ' || ph === 'micciaR') { palco.bomba(x.quota, x.mano === x.a ? -1 : 1); palco.evidenzia(x.mano); }
}
function scollegati(on) {
  const b = $('#via'); const l = V.fase === 'lobby' || V.fase === 'fine' ? [] : V.players.filter((p, i) => !on.has(S.players[i].id) && sparito.has(S.players[i].id) && Date.now() - sparito.get(S.players[i].id) > 4000).map((p) => esc(p.nome)); const k = l.join(', '); b.hidden = !k; if (b._k === k) return; b._k = k;
  if (k) b.innerHTML = `<div class="q">${qr(indirizzo)}</div><div><b>${k}: collegamento perso</b><br>Per rientrare inquadra il codice. Stanza <b>${code}</b>. Ritrovi posto e bottino.</div>`;
}

applica();
// le targhe 3D sono scritte con i caratteri del gioco: si aspetta che siano arrivati (al massimo un attimo)
const caratteri = document.fonts && document.fonts.load ? Promise.all(['700 40px "Josefin Sans"', '400 40px "Limelight"'].map((f) => document.fonts.load(f))).catch(() => {}) : Promise.resolve();
Promise.race([caratteri, new Promise((r) => { setTimeout(r, 2500); })]).then(() => { parti(); $('#entra').focus(); });
if (isLocal()) window.__caveau = { get S() { return S; }, palco, E, ora, aggiorna, pausa: mettiPausa };
