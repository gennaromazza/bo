// Effetto Domino: le regole. Nessun accesso alla pagina; il tempo ("ora", in millisecondi) arriva da fuori.
import { CACCIA, CATENE, QUATTRO, CANZONI, INTESA, ANELLI, ULTIME, NOMI_SQUADRE } from './contenuti.js';

export const MAX_GIOCATORI = 12;
export const MIN_GIOCATORI = 2;
export const T = { intro: 10000, lettera: 2000, cacciaCoda: 6000, rispondi: 15000, cacciaR: 4500, lato: 12000, anello: 25000, catenaR: 2800, catenaFine: 5500, indizio: 7000, quattroR: 5000, strato: 6000, musicaCoda: 8000, scegliBrano: 10000, musicaR: 7000,
  prepara: 25000, intesa: 60000, giudizio: 12000, intesaFine: 6000, esito: 8000, legame: 25000, legameR: 4500, ultima: 60000, verita: 13000 };

let caso = Math.random;
const intero = (n) => Math.floor(caso() * n);
export function mescola(a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = intero(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; }
export const pulito = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
// Giusta anche con un errore di battitura, ma solo nelle parole lunghe.
export function uguale(a, b) {
  a = pulito(a); b = pulito(b); if (a === b) return true;
  if (b.length < 7 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i); const y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
// Dal telefono viene spesso «il fenicottero»: l'articolo davanti non conta.
export const indovinata = (testo, w) => uguale(testo, w) || uguale(String(testo || '').trim().replace(/^(?:(?:il|lo|la|i|gli|le|un|uno|una)\s+|(?:l|un)['’]\s*)/i, ''), w);
const soldi = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function pesca(S, mazzo, lista, filtro = () => true) {
  const usati = (S.usati[mazzo] = S.usati[mazzo] || []); const indici = lista.map((x, i) => i).filter((i) => filtro(lista[i]));
  let liberi = indici.filter((i) => !usati.includes(i));
  if (!liberi.length) { S.usati[mazzo] = usati.filter((i) => !indici.includes(i)); liberi = indici; }
  const i = liberi[intero(liberi.length)]; S.usati[mazzo].push(i); return lista[i];
}
const maschera = (w, n) => [...w].map((c, i) => (i < n ? c : ''));

// ---------- partita, giocatori, squadre ----------
export function creaPartita(settings = {}, usati = {}) {
  const n = mescola(NOMI_SQUADRE);
  return { fase: 'lobby', scena: 0, players: [], squadre: [{ nome: n[0], soldi: 0 }, { nome: n[1], soldi: 0 }], settings: { durata: settings.durata === 'veloce' ? 'veloce' : 'completa' }, usati, g: null, da: 0, fine: null, ev: [], evN: 0 };
}
function evento(S, tipo, dati = {}) { S.ev.push({ n: ++S.evN, tipo, ...dati }); if (S.ev.length > 14) S.ev.shift(); }
function fase(S, nome, ora, ms) { S.fase = nome; S.scena++; S.da = ora; S.fine = ms ? ora + ms : null; }
export const membri = (S, q) => S.players.map((p, i) => i).filter((i) => S.players[i].q === q);
const presenti = (S, q) => { const m = membri(S, q); const p = m.filter((i) => !S.assenti?.includes(i)); return p.length ? p : m; };

export function entra(S, id, nome) {
  const libero = (n, io) => !S.players.some((p) => p !== io && p.nome.toLowerCase() === n.toLowerCase());
  const c = S.players.find((p) => p.id === id); nome = String(nome || '').trim().slice(0, 12);
  if (c) { if (nome && S.fase === 'lobby' && libero(nome, c)) c.nome = nome; return c; }
  if (S.players.length >= MAX_GIOCATORI || ['verita', 'fine'].includes(S.fase)) return null;
  let n = nome || 'Giocatore'; let k = 2; while (!libero(n)) n = `${(nome || 'Giocatore').slice(0, 10)} ${k++}`;
  // a partita iniziata si può ancora entrare: si finisce nella squadra meno numerosa
  const p = { id, nome: n, q: membri(S, 0).length <= membri(S, 1).length ? 0 : 1, giuste: 0 }; S.players.push(p); return p;
}
export function esce(S, id) { if (S.fase === 'lobby') S.players = S.players.filter((p) => p.id !== id); }
export function mescolaSquadre(S) { if (S.fase !== 'lobby') return; mescola(S.players).forEach((p, i) => { p.q = i % 2; }); }
export const pronti = (S) => membri(S, 0).length > 0 && membri(S, 1).length > 0;

export function inizia(S, ora) {
  if (S.fase !== 'lobby' || !pronti(S)) return false;
  S.squadre.forEach((q) => { q.soldi = 0; }); S.players.forEach((p) => { p.giuste = 0; });
  S.giro = S.settings.durata === 'completa' ? ['caccia', 'catena', 'quattro', 'musica', 'catena', 'intesa', 'finale'] : ['caccia', 'catena', 'musica', 'intesa', 'finale'];
  S.k = -1; S.mano = intero(2); S.cateneFatte = 0; S.indovini = [[], []]; evento(S, 'via'); prossimo(S, ora); return true;
}
function prossimo(S, ora) { S.k++; S.gioco = S.giro[S.k]; S.g = null; fase(S, 'intro', ora, T.intro); evento(S, 'intro', { gioco: S.gioco }); }
function premia(S, q, soldi, i) { S.squadre[q].soldi += soldi; if (i !== undefined && S.players[i]) S.players[i].giuste++; }

const AVVIO = {
  caccia(S, ora) { S.g = { k: -1, n: S.settings.durata === 'completa' ? 5 : 4 }; parolaCaccia(S, ora); },
  catena(S, ora) { const p = pesca(S, 'catene', CATENE); S.cateneFatte++; S.g = { parole: p, su: 0, giu: 6, lettere: p.map(() => 1), vale: S.cateneFatte > 1 ? 3000 : 2000, di: p.map(() => null), fila: [0, 0] }; turnoCatena(S, ora); },
  quattro(S, ora) { S.g = { k: -1, n: 4 }; parolaQuattro(S, ora); },
  musica(S, ora) { S.g = { k: -1, n: S.settings.durata === 'completa' ? 4 : 3 }; branoNuovo(S, ora); },
  intesa(S, ora) { const prima = S.squadre[0].soldi <= S.squadre[1].soldi ? 0 : 1; S.g = { ordine: [prima, 1 - prima], turno: 0, punti: [0, 0], vantaggio: S.squadre[0].soldi === S.squadre[1].soldi ? null : 1 - prima }; preparaIntesa(S, ora); },
  finale(S, ora) { const q = S.finalista; S.g = { q, k: -1, n: 5, pot: S.squadre[q].soldi, partenza: S.squadre[q].soldi, proposte: [{}, {}] }; legameNuovo(S, ora); },
};

// ---------- prenotazione: uguale per lettere, indizi e musica ----------
function riparti(S, f, ora) { S.g.fuori = [false, false]; S.g.pren = null; S.g.passato = 0; S.fase = f; S.scena++; S.da = ora; S.fine = null; }
const trascorso = (S, ora) => S.g.passato + (S.g.pren ? 0 : ora - S.da);
function prenota(S, i, ora, ms) {
  const g = S.g; const q = S.players[i].q; if (g.pren || g.fuori[q]) return false;
  g.passato = trascorso(S, ora); g.pren = { i, q }; g.torna = S.fase; S.scena++; S.da = ora; S.fine = ora + ms; evento(S, 'prenota', { i, q }); return true;
}
function sbagliaPren(S, ora, testo) {
  const g = S.g; g.fuori[g.pren.q] = true; evento(S, 'sbaglia', { q: g.pren.q, testo }); g.pren = null; S.scena++; S.da = ora; S.fine = null;
  return g.fuori[0] && g.fuori[1];
}

// Lettere in caduta
function parolaCaccia(S, ora) { const g = S.g; g.k++; const [w, tema] = pesca(S, 'caccia', CACCIA); g.w = w; g.tema = tema; g.ordine = mescola([...w].map((c, i) => i)); riparti(S, 'caccia', ora); }
const cadute = (g, t) => Math.min(g.w.length - 1, 1 + Math.floor(t / T.lettera));
function fineCaccia(S, ora, q, i) { const g = S.g; g.vince = q; if (q !== null) premia(S, q, 2000, i); g.premio = q === null ? 0 : 2000; fase(S, 'cacciaR', ora, T.cacciaR); evento(S, q === null ? 'persa' : 'presa', { q }); }

// Quando, dove, come, perché
function parolaQuattro(S, ora) { const g = S.g; g.k++; const [w, ...ind] = pesca(S, 'quattro', QUATTRO); g.w = w; g.ind = ind; riparti(S, 'quattro', ora); }
const indiziVisti = (t) => Math.min(4, 1 + Math.floor(t / T.indizio));
function fineQuattro(S, ora, q, i) { const g = S.g; g.visti = indiziVisti(g.passato); g.vince = q; g.premio = q === null ? 0 : (5 - g.visti) * 1000; if (q !== null) premia(S, q, g.premio, i); fase(S, 'quattroR', ora, T.quattroR); evento(S, q === null ? 'persa' : 'presa', { q }); }

// La banda misteriosa
function branoNuovo(S, ora) { const g = S.g; g.k++; const b = pesca(S, 'canzoni', CANZONI); g.file = b[0]; g.w = b[1]; g.opz = mescola([b[1], ...mescola(CANZONI.filter((x) => x !== b)).slice(0, 3).map((x) => x[1])]); riparti(S, 'musica', ora); evento(S, 'brano'); }
const strati = (t) => Math.min(5, 1 + Math.floor(t / T.strato));
function fineMusica(S, ora, q, i) { const g = S.g; g.strato = strati(g.passato); g.vince = q; g.premio = q === null ? 0 : (6 - g.strato) * 1000; if (q !== null) premia(S, q, g.premio, i); fase(S, 'musicaR', ora, T.musicaR); evento(S, q === null ? 'persa' : 'presa', { q }); }

// ---------- Una tira l'altra ----------
function turnoCatena(S, ora) {
  const g = S.g; g.bozza = '';
  if (g.giu - g.su === 2) { scegliLato(S, 'su', ora); return; } // ne manca una: non c'è da scegliere
  fase(S, 'lato', ora, T.lato);
}
function scegliLato(S, lato, ora) { const g = S.g; g.lato = lato; g.pos = lato === 'su' ? g.su + 1 : g.giu - 1; fase(S, 'catena', ora, T.anello); evento(S, 'lato', { pos: g.pos }); }
function rispostaCatena(S, testo, ora, i) {
  const g = S.g; const w = g.parole[g.pos]; const ok = testo !== null && indovinata(testo, w); const q = S.mano; g.esito = { ok, testo, q, pos: g.pos };
  if (ok) { premia(S, q, g.vale, i); g.di[g.pos] = q; if (g.lato === 'su') g.su++; else g.giu--; } else {
    S.mano = 1 - S.mano; g.lettere[g.pos]++;
    // quasi tutta scoperta: la parola cade da sola, senza premio
    if (g.lettere[g.pos] >= w.length) { g.di[g.pos] = 2; g.esito.persa = true; if (g.lato === 'su') g.su++; else g.giu--; }
  }
  g.finita = g.giu - g.su <= 1; fase(S, 'catenaR', ora, T.catenaR); evento(S, ok ? 'anello' : 'sbaglia', { q, pos: g.pos, persa: g.esito.persa });
}

// ---------- L'Intesa ----------
function preparaIntesa(S, ora) { const g = S.g; const q = g.ordine[g.turno]; g.q = q; const m = presenti(S, q); g.solo = membri(S, q).length < 2; g.chi = m[intero(m.length)]; const avv = presenti(S, 1 - q); g.giudice = avv[intero(avv.length)]; g.tempo = T.intesa + (g.vantaggio === q ? 5000 : 0); g.passi = 3; g.ultima = null; fase(S, 'prepara', ora, T.prepara); evento(S, 'prepara', { q }); }
function parolaIntesa(S, ora) { const g = S.g; const x = pesca(S, g.solo ? 'intesaSolo' : 'intesa', INTESA, g.solo ? (p) => p.aiuti.length === 3 : undefined); g.w = x.parola; g.aiuti = x.aiuti; g.wDa = ora; S.fase = 'intesa'; S.scena++; S.da = ora; S.fine = null; g.tick = ora; }
function giudica(S, esito, ora) {
  const g = S.g; const q = g.q; g.ultima = { w: g.w, esito };
  if (esito === 'giusta') { g.punti[q]++; premia(S, q, 2000, g.chi); } else if (esito === 'errore') g.punti[q] = Math.max(0, g.punti[q] - 1);
  evento(S, esito === 'giusta' ? 'intesaSi' : 'intesaNo', { q }); if (g.tempo <= 0) fineIntesa(S, ora); else parolaIntesa(S, ora);
}
function fineIntesa(S, ora) { const g = S.g; fase(S, 'intesaFine', ora, T.intesaFine); evento(S, 'tempo', { q: g.q }); }

// ---------- L'ultima tessera ----------
function legameNuovo(S, ora) { const g = S.g; g.k++; g.x = pesca(S, 'anelli', ANELLI); g.esito = null; fase(S, 'legame', ora, T.legame); }
function rispostaLegame(S, testo, ora, i) { const g = S.g; const ok = testo !== null && indovinata(testo, g.x[1]); g.esito = { ok, testo }; if (ok) { if (i !== undefined) S.players[i].giuste++; } else g.pot = Math.floor(g.pot / 2); S.squadre[g.q].soldi = g.pot; fase(S, 'legameR', ora, T.legameR); evento(S, ok ? 'legameSi' : 'legameNo', { pot: g.pot }); }
function ultimaParola(S, ora) { const g = S.g; g.u = pesca(S, 'ultime', ULTIME); g.terzo = false; g.proposte = [{}, {}]; fase(S, 'ultima', ora, T.ultima); evento(S, 'ultima'); }
// La risposta di una squadra è la parola più sostenuta; a parità, quella scritta per ultima.
export function scelta(prop) {
  const voti = {}; Object.values(prop).forEach((p) => { const k = pulito(p.t); voti[k] = voti[k] || { t: p.t, n: 0, q: 0 }; voti[k].n++; voti[k].q = Math.max(voti[k].q, p.ms); });
  return Object.values(voti).sort((a, b) => b.n - a.n || b.q - a.q)[0]?.t || null;
}
function verita(S, ora) {
  const g = S.g; const w = g.u[1]; const sq = S.squadre; g.scritte = [scelta(g.proposte[0]), scelta(g.proposte[1])]; g.giusta = indovinata(g.scritte[g.q], w); g.ruba = !g.giusta && indovinata(g.scritte[1 - g.q], w);
  sq.forEach((x) => { x.finale = 0; }); if (g.giusta) { sq[g.q].finale = g.pot; g.vince = g.q; } else if (g.ruba) { sq[1 - g.q].finale = Math.floor(g.pot / 2); g.vince = 1 - g.q; } else g.vince = null;
  fase(S, 'verita', ora, T.verita); evento(S, 'verita', { giusta: g.giusta, ruba: g.ruba });
}

// =====================================================================
//  IL TEMPO
// =====================================================================
const SCADE = {
  intro(S, ora) { AVVIO[S.gioco](S, ora); },
  cacciaR(S, ora) { if (S.g.k + 1 < S.g.n) parolaCaccia(S, ora); else prossimo(S, ora); },
  quattroR(S, ora) { if (S.g.k + 1 < S.g.n) parolaQuattro(S, ora); else prossimo(S, ora); },
  musicaR(S, ora) { if (S.g.k + 1 < S.g.n) branoNuovo(S, ora); else prossimo(S, ora); },
  lato(S, ora) { scegliLato(S, 'su', ora); },
  catena(S, ora) { rispostaCatena(S, null, ora); },
  catenaR(S, ora) { if (S.g.finita) { fase(S, 'catenaFine', ora, T.catenaFine); evento(S, 'catenaFine'); } else turnoCatena(S, ora); },
  catenaFine(S, ora) { prossimo(S, ora); },
  prepara(S, ora) { parolaIntesa(S, ora); evento(S, 'viaIntesa'); },
  giudizio(S, ora) { giudica(S, 'errore', ora); },
  intesaFine(S, ora) {
    const g = S.g; if (g.turno === 0) { g.turno = 1; preparaIntesa(S, ora); return; }
    const [a, b] = g.punti; const s = S.squadre; S.finalista = a !== b ? (a > b ? 0 : 1) : s[0].soldi !== s[1].soldi ? (s[0].soldi > s[1].soldi ? 0 : 1) : intero(2);
    fase(S, 'esito', ora, T.esito); evento(S, 'esito', { q: S.finalista });
  },
  esito(S, ora) { prossimo(S, ora); },
  legame(S, ora) { rispostaLegame(S, null, ora); },
  legameR(S, ora) { if (S.g.k + 1 < S.g.n) legameNuovo(S, ora); else ultimaParola(S, ora); },
  ultima(S, ora) { verita(S, ora); },
  verita(S, ora) { fase(S, 'fine', ora); evento(S, 'fine'); },
};
const FINE = { caccia: fineCaccia, quattro: fineQuattro, musica: fineMusica };

export function tick(S, ora, assenti = []) {
  S.assenti = assenti; const g = S.g; const f = S.fase;
  if (FINE[f]) {
    if (g.pren) { if (ora >= S.fine && sbagliaPren(S, ora, null)) FINE[f](S, ora, null); return ora >= (S.fine ?? Infinity) || !g.pren; }
    const t = trascorso(S, ora); const max = f === 'caccia' ? (g.w.length - 1) * T.lettera + T.cacciaCoda : f === 'quattro' ? 4 * T.indizio + 4000 : 5 * T.strato + T.musicaCoda;
    if (t >= max) { g.passato = t; FINE[f](S, ora, null); return true; }
    const passo = f === 'caccia' ? cadute(g, t) : f === 'quattro' ? indiziVisti(t) : strati(t);
    if (passo !== g.passo) { const cambio = g.passo !== undefined && passo > g.passo; g.passo = passo; if (cambio) { evento(S, 'passo', { f, passo }); return true; } }
    return false;
  }
  if (f === 'intesa') {
    g.tempo = Math.max(0, g.tempo - Math.max(0, ora - g.tick)); g.tick = ora;
    if (g.tempo <= 0) { g.ultima = { w: g.w, esito: 'tempo' }; fineIntesa(S, ora); return true; }
    return false;
  }
  if (S.fine !== null && ora >= S.fine && SCADE[f]) { SCADE[f](S, ora); return true; }
  return false;
}
// «Avanti» dal telecomando
export function avanti(S, ora) {
  const f = S.fase; if (['lobby', 'fine', 'intesa', 'giudizio', 'ultima', 'verita'].includes(f)) return false;
  if (FINE[f]) { S.g.passato = trascorso(S, ora); S.g.pren = null; FINE[f](S, ora, null); return true; }
  SCADE[f](S, ora); return true;
}

// =====================================================================
//  LE MOSSE DEI TELEFONI
// =====================================================================
export function agisci(S, id, a, ora) {
  const i = S.players.findIndex((p) => p.id === id); if (i < 0 || !a) return false;
  const p = S.players[i]; const q = p.q; const g = S.g; const testo = String(a.t || '').trim().slice(0, 30);
  if (a.tipo === 'squadra' && S.fase === 'lobby') { p.q = 1 - p.q; return true; }
  if (a.tipo === 'nomeSquadra' && S.fase === 'lobby') { const n = testo.slice(0, 20); if (!n) return false; S.squadre[q].nome = n; return true; }
  if (a.scena !== undefined && a.scena !== S.scena) return false;
  switch (S.fase) {
    case 'caccia': case 'quattro': case 'musica':
      if (a.tipo === 'prenota') return prenota(S, i, ora, S.fase === 'musica' ? T.scegliBrano : T.rispondi);
      if (!g.pren || g.pren.i !== i) return false;
      if (S.fase === 'musica') { const o = Number(a.o); if (!(o >= 0 && o < 4)) return false; if (g.opz[o] === g.w) FINE.musica(S, ora, q, i); else if (sbagliaPren(S, ora, g.opz[o])) FINE.musica(S, ora, null); return true; }
      if (!testo) return false;
      if (indovinata(testo, g.w)) FINE[S.fase](S, ora, q, i); else if (sbagliaPren(S, ora, testo)) FINE[S.fase](S, ora, null);
      return true;
    case 'lato': if (q !== S.mano || !['su', 'giu'].includes(a.lato)) return false; scegliLato(S, a.lato, ora); return true;
    case 'catena': if (q !== S.mano || !testo) return false; rispostaCatena(S, testo, ora, i); return true;
    case 'prepara':
      if (q !== g.q) return false;
      if (a.tipo === 'indovino') { g.chi = i; return true; }
      if (a.tipo === 'pronti') { parolaIntesa(S, ora); evento(S, 'viaIntesa'); return true; }
      return false;
    case 'intesa':
      if (g.solo) { if (i !== g.chi) return false; if (a.tipo === 'passo') return passo(S, ora); if (!testo) return false; if (indovinata(testo, g.w)) { giudica(S, 'giusta', ora); return true; } return false; }
      if (i === g.chi && a.tipo === 'stop') { S.fase = 'giudizio'; S.scena++; S.da = ora; S.fine = ora + T.giudizio; evento(S, 'stop'); return true; }
      if (i === g.chi && a.tipo === 'passo') return passo(S, ora);
      // chi controlla può fischiare un fallo mentre si gioca
      if (i === g.giudice && a.tipo === 'errore') { giudica(S, 'errore', ora); return true; }
      return false;
    case 'giudizio': if (i !== g.giudice || !['giusta', 'errore'].includes(a.tipo)) return false; giudica(S, a.tipo, ora); return true;
    case 'legame': if (q !== g.q || !testo) return false; rispostaLegame(S, testo, ora, i); return true;
    case 'ultima':
      if (a.tipo === 'terzo') { if (q !== g.q || g.terzo) return false; g.terzo = true; g.pot = Math.floor(g.pot / 2); S.squadre[g.q].soldi = g.pot; evento(S, 'terzo', { pot: g.pot }); return true; }
      if (!testo) return false; g.proposte[q][i] = { t: testo.toUpperCase(), ms: ora - S.da }; evento(S, 'scritto'); return true;
    default: return false;
  }
}
function passo(S, ora) { const g = S.g; if (g.passi < 1) return false; g.passi--; g.ultima = { w: g.w, esito: 'passo' }; evento(S, 'passa'); parolaIntesa(S, ora); return true; }

// =====================================================================
//  COSA SI VEDE
// =====================================================================
export const indizioUltima = (w) => [...w].map((c, i) => (i < 2 || i === w.length - 1 ? c : ''));
export function vista(S, ora) {
  const g = S.g; const f = S.fase;
  const v = { fase: f, scena: S.scena, gioco: S.gioco, settings: S.settings, mano: S.mano, resta: S.fine === null ? null : Math.max(0, S.fine - ora), durata: S.fine === null ? null : S.fine - S.da,
    players: S.players.map(({ nome, q, giuste }) => ({ nome, q, giuste })), squadre: S.squadre.map((x) => ({ ...x })), ev: S.ev, pronti: pronti(S), g: null };
  if (!g) return v; let x = null;
  const buzz = () => ({ k: g.k, n: g.n, pren: g.pren, fuori: g.fuori });
  const t = FINE[f] ? trascorso(S, ora) : 0;
  if (f === 'caccia') { const s = new Set(g.ordine.slice(0, cadute(g, t))); x = { ...buzz(), tema: g.tema, lettere: [...g.w].map((c, i) => (s.has(i) ? c : '')) }; }
  if (f === 'cacciaR') x = { ...buzz(), tema: g.tema, lettere: [...g.w], vince: g.vince, premio: g.premio, finita: true };
  if (f === 'quattro' || f === 'quattroR') { const n = f === 'quattroR' ? 4 : indiziVisti(t); x = { ...buzz(), ind: g.ind.map((c, i) => (i < n ? c : '')), vale: (5 - n) * 1000, ...(f === 'quattroR' ? { w: g.w, vince: g.vince, premio: g.premio } : {}) }; }
  if (f === 'musica' || f === 'musicaR') { const n = f === 'musicaR' ? 5 : strati(t); x = { ...buzz(), file: g.file, t, strati: n, vale: (6 - n) * 1000, opz: g.pren ? g.opz : null, ...(f === 'musicaR' ? { w: g.w, vince: g.vince, premio: g.premio } : {}) }; if (f === 'musica') x.brano = `${g.k}`; }
  if (['lato', 'catena', 'catenaR', 'catenaFine'].includes(f)) x = { su: g.su, giu: g.giu, di: g.di, vale: g.vale, pos: f === 'lato' ? null : g.pos, parole: g.parole.map((w, i) => (i <= g.su || i >= g.giu || f === 'catenaFine' ? [...w] : maschera(w, f !== 'lato' && i === g.pos ? g.lettere[i] : g.lettere[i] > 1 ? g.lettere[i] : 0))), esito: f === 'catenaR' ? g.esito : null };
  if (['prepara', 'intesa', 'giudizio', 'intesaFine', 'esito'].includes(f)) x = { q: g.q, chi: g.chi, giudice: g.giudice, tempo: g.tempo, tot: T.intesa + (g.vantaggio === g.q ? 5000 : 0), punti: g.punti, passi: g.passi, ultima: g.ultima, solo: g.solo, turno: g.turno, aiuti: g.solo && f === 'intesa' ? g.aiuti.slice(0, 1 + Math.floor((ora - g.wDa) / 3500)) : null, ...(f === 'esito' ? { vince: S.finalista } : {}) };
  if (f === 'legame' || f === 'legameR') x = { q: g.q, k: g.k, n: g.n, pot: g.pot, partenza: g.partenza, a: g.x[0], c: g.x[2], b: f === 'legameR' ? [...g.x[1]] : maschera(g.x[1], 1), esito: g.esito };
  if (['ultima', 'verita', 'fine'].includes(f)) x = { q: g.q, pot: g.pot, partenza: g.partenza, a: g.u[0], b: indizioUltima(g.u[1]), c: g.terzo || f !== 'ultima' ? g.u[2] : null, scritto: g.proposte.map((p) => Object.keys(p).length), ...(f !== 'ultima' ? { w: g.u[1], scritte: g.scritte, giusta: g.giusta, ruba: g.ruba, vince: g.vince } : {}) };
  v.g = x; return v;
}

// u: cosa mostra il telefono. tipi: guarda, prenota, scrivi, scelte, lobby, intro, intesa…, fine
export function telefono(S, id, ora) {
  const i = S.players.findIndex((p) => p.id === id); if (i < 0) return null;
  const P = S.players; const me = P[i]; const q = me.q; const g = S.g; const f = S.fase; const sq = S.squadre; const noi = sq[q].nome; const loro = sq[1 - q].nome;
  const guarda = (ico, titolo, sotto = '') => ({ tipo: 'guarda', ico, titolo, sotto }); const scrivi = (titolo, sotto, extra = {}) => ({ tipo: 'scrivi', titolo, sotto, mio: true, ...extra });
  let u = guarda('📺', 'Guarda la TV'); let resta = S.fine === null ? null : Math.max(0, S.fine - ora);
  if (FINE[f]) {
    if (g.pren) u = g.pren.i === i ? (f === 'musica' ? { tipo: 'scelte', titolo: 'Che musica è?', sotto: `Hai ${T.scegliBrano / 1000} secondi`, opz: g.opz.map((t, o) => ({ t, o })), mio: true } : scrivi('Scrivi la parola', `Hai ${T.rispondi / 1000} secondi`)) : guarda(g.pren.q === q ? '🤞' : '😬', `Risponde ${P[g.pren.i].nome}`, g.pren.q === q ? 'Aiutalo a voce!' : 'Speriamo che sbagli…');
    else if (g.fuori[q]) u = guarda('🙊', 'Avete già provato', `Adesso può rispondere solo ${loro}`);
    else u = { tipo: 'prenota', titolo: f === 'caccia' ? g.tema : f === 'quattro' ? 'Hai capito la parola?' : 'Hai riconosciuto la musica?' };
  } else switch (f) {
    case 'lobby': u = { tipo: 'lobby', noi, compagni: membri(S, q).filter((j) => j !== i).map((j) => P[j].nome), loro }; break;
    case 'intro': u = { tipo: 'intro', gioco: S.gioco }; break;
    case 'cacciaR': case 'quattroR': case 'musicaR': u = g.vince === null ? guarda('🤷', 'Nessuno l\'ha presa', `Era: ${g.w}`) : g.vince === q ? guarda('🎉', `+${soldi(g.premio)} € per voi!`, `Era: ${g.w}`) : guarda('😤', `La prende ${loro}`, `Era: ${g.w}`); break;
    case 'lato': u = S.mano === q ? { tipo: 'lati', titolo: 'Da che parte tirate?', sotto: 'Basta che uno di voi scelga.', su: g.parole[g.su], giu: g.parole[g.giu], mio: true } : guarda('⛓️', `Sceglie ${loro}`, 'Se sbagliano tocca a voi.'); break;
    case 'catena': u = S.mano === q ? scrivi(`Si lega a ${g.parole[g.lato === 'su' ? g.su : g.giu]}`, 'Mettetevi d\'accordo: vale la prima risposta inviata.', { lettere: maschera(g.parole[g.pos], g.lettere[g.pos]) }) : guarda('⛓️', `Tocca a ${loro}`, 'Se sbagliano si scopre una lettera e tocca a voi.'); break;
    case 'catenaR': u = g.esito.ok ? (g.esito.q === q ? guarda('🎉', `+${soldi(g.vale)} €`, 'Continuate voi!') : guarda('😤', 'Presa!', 'Continuano loro.')) : guarda(g.esito.q === q ? '❌' : '😏', g.esito.testo ? `«${g.esito.testo}»: no` : 'Tempo scaduto', g.esito.q === q ? 'La mano passa.' : 'Adesso tocca a voi!'); break;
    case 'prepara': u = q === g.q ? { tipo: 'prepara', chi: g.chi === i, nomeChi: P[g.chi].nome, solo: g.solo, mio: true } : guarda('👮', g.solo ? `Gioca ${noi === loro ? '' : loro}` : g.giudice === i ? 'Farai l\'arbitro!' : 'Ora giocano loro', g.solo ? '' : g.giudice === i ? 'Vedrai la parola: quando rispondono tocca GIUSTA o ERRORE.' : `L'arbitro è ${P[g.giudice].nome}.`); break;
    case 'intesa': case 'giudizio': resta = f === 'intesa' ? g.tempo : resta;
      if (g.solo) u = i === g.chi ? scrivi('Che parola è?', `Passi rimasti: ${g.passi}`, { aiuti: g.aiuti.slice(0, 1 + Math.floor((ora - g.wDa) / 3500)), subito: true, passi: g.passi }) : guarda('👀', `Gioca ${P[g.chi].nome}`);
      else if (i === g.chi) u = f === 'intesa' ? { tipo: 'stop', passi: g.passi, mio: true } : guarda('🗣️', 'Dai la risposta!', `L'arbitro è ${P[g.giudice].nome}`);
      else if (i === g.giudice) u = { tipo: 'giudice', parola: g.w, puo: f === 'giudizio', mio: f === 'giudizio' };
      else u = { tipo: 'parola', parola: g.w, mia: q === g.q }; break;
    case 'intesaFine': u = guarda(q === g.q ? '⏱️' : '👏', `${g.punti[g.q]} ${g.punti[g.q] === 1 ? 'parola' : 'parole'}`, sq[g.q].nome); break;
    case 'esito': u = S.finalista === q ? guarda('🏁', 'Siete in finale!', 'Il montepremi ve lo giocate voi.') : guarda('🦊', 'Finale agli altri', 'Ma all\'ultima parola potete rubare metà del montepremi!'); break;
    case 'legame': u = q === g.q ? scrivi(`${g.x[0]} … ${g.x[2]}`, 'La parola che le unisce. Vale la prima risposta inviata.', { lettere: maschera(g.x[1], 1) }) : guarda('👀', `${g.x[0]} … ${g.x[2]}`, 'Loro rispondono. Se sbagliano, il montepremi si dimezza.'); break;
    case 'legameR': u = g.esito.ok ? guarda('✅', g.x[1], '') : guarda('✂️', `Era ${g.x[1]}`, 'Montepremi dimezzato'); break;
    case 'ultima': u = scrivi(g.terzo ? `${g.u[0]} … ${g.u[2]}` : g.u[0], q === g.q ? 'Vale la parola con più voti nella squadra.' : 'Se loro sbagliano e voi no, rubate metà montepremi.', { lettere: indizioUltima(g.u[1]), ultima: true, mia: g.proposte[q][i]?.t || '', altri: [...new Set(Object.values(g.proposte[q]).map((p) => p.t))].map((t) => ({ t, n: Object.values(g.proposte[q]).filter((p) => pulito(p.t) === pulito(t)).length })), terzo: q === g.q && !g.terzo }); break;
    case 'verita': u = guarda('🤫', 'Guarda la TV…', `La vostra parola: ${g.scritte[q] || '(niente)'}`); resta = null; break;
    case 'fine': u = { tipo: 'fine', vince: g.vince === q, parola: g.u[1], soldi: sq[q].finale }; break;
    default:
  }
  return { i, nome: me.nome, q, squadra: noi, soldi: sq[q].soldi, scena: S.scena, fase: f, resta, u };
}
