// Il Caveau: le regole. Nessun accesso alla pagina: la TV lo usa come arbitro, i test lo provano da solo.
// Il tempo arriva sempre da fuori ("ora", in millisecondi): così la TV può metterlo in pausa.
import { ENIGMI, TENSIONE, PORTE, INDIZI, CASSETTE, LAMPO, SCALATA } from './contenuti.js';

export const MAX_GIOCATORI = 6;
export const MIN_GIOCATORI = 2;
export const PARTENZA = 10000;
const VALORI = [20000, 30000, 30000, 50000, 'ladro', 'ladro'];
// quanto dura ogni momento, in millisecondi
export const T = {
  intro: 11000, indizio: 5500, indiziR: 5000, porta: 10000, portaR: 4200, tocca: 20000, toccaR: 2200, toccaShock: 5000,
  sfida: 20000, scommesse: 9000, duelloFine: 6000, scegli: 20000, apri: 3600, domanda: 15000, bersaglio: 20000, cassettaR: 4800, cassetteFine: 7000,
  micciaQ: 8000, micciaR: 1500, micciaFine: 6500, coppia: 30000, coppiaR: 4200, parola: 60000, verita: 15000,
};

// ---------- utilità ----------
let caso = Math.random;
export const usaCaso = (f) => { caso = f; };
const intero = (n) => Math.floor(caso() * n);
export function mescola(a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = intero(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; }
export const pulito = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// pesca un elemento mai uscito; quando sono finiti si ricomincia (S.usati resta salvato sulla TV)
function pesca(S, mazzo, lista, filtro = () => true) {
  const usati = (S.usati[mazzo] = S.usati[mazzo] || []);
  let liberi = lista.map((x, i) => i).filter((i) => !usati.includes(i) && filtro(lista[i]));
  if (!liberi.length) {
    S.usati[mazzo] = usati.filter((i) => !lista[i] || !filtro(lista[i]));
    liberi = lista.map((x, i) => i).filter((i) => filtro(lista[i]));
  }
  const i = liberi[intero(liberi.length)];
  S.usati[mazzo].push(i);
  return lista[i];
}
function conOpzioni({ q, ok, no, cat }) { const opz = mescola([ok, ...no]); return { q, cat, opz, ok: opz.indexOf(ok) }; }

// ---------- partita ----------
export function creaPartita(settings = {}, usati = {}) {
  return { fase: 'lobby', scena: 0, players: [], settings: { durata: settings.durata === 'veloce' ? 'veloce' : 'completa' }, usati, g: null, fine: null, ev: [], evN: 0, dopo: null };
}
function evento(S, tipo, dati = {}) { S.ev.push({ n: ++S.evN, tipo, ...dati }); if (S.ev.length > 14) S.ev.shift(); }
function fase(S, nome, ora, ms) { S.fase = nome; S.scena++; S.da = ora; S.fine = ms ? ora + ms : null; }

export function entra(S, id, nome) {
  const c = S.players.find((p) => p.id === id);
  // chi rientra tiene il suo nome, a meno che ne abbia scelto uno nuovo e libero
  if (c) { if (nome && S.fase === 'lobby' && !S.players.some((p) => p !== c && p.nome.toLowerCase() === nome.slice(0, 12).toLowerCase())) c.nome = nome.slice(0, 12); return c; }
  if (S.fase !== 'lobby' || S.players.length >= MAX_GIOCATORI) return null;
  let n = (nome || 'Giocatore').slice(0, 12); let k = 2;
  while (S.players.some((p) => p.nome.toLowerCase() === n.toLowerCase())) n = `${(nome || 'Giocatore').slice(0, 10)} ${k++}`;
  const colori = S.players.map((p) => p.colore);
  const p = { id, nome: n, colore: [0, 1, 2, 3, 4, 5].find((x) => !colori.includes(x)), soldi: 0, fuori: false, stelle: 0, giuste: 0 };
  S.players.push(p);
  return p;
}
export function esce(S, id) { if (S.fase === 'lobby') S.players = S.players.filter((p) => p.id !== id); }
export const attivi = (S) => S.players.map((p, i) => i).filter((i) => !S.players[i].fuori);

export function inizia(S, ora) {
  if (S.fase !== 'lobby' || S.players.length < MIN_GIOCATORI) return false;
  S.players.forEach((p) => { Object.assign(p, { soldi: PARTENZA, fuori: false, stelle: 0, giuste: 0 }); });
  const n = S.players.length;
  const manche = S.settings.durata === 'completa' ? 3 : Math.max(1, n - 3);
  const prime = mescola(['indizi', 'porte']);
  S.giro = manche === 1 ? ['tensione'] : manche === 2 ? [prime[0], 'tensione'] : [...prime, 'tensione'];
  S.k = 0;
  S.nuovo = n; // da quale numero di giocatori si parte
  evento(S, 'via');
  prossimo(S, ora);
  return true;
}

// Dopo ogni gioco: la prossima manche, oppure la parte finale.
function prossimo(S, ora) {
  const nome = S.giro[S.k];
  if (nome) { S.k++; intro(S, nome, ora); return; }
  const a = attivi(S);
  if (S.ultimo === 'cassette' || a.length < 2) { if (a.length > 1) intro(S, 'miccia', ora); else intro(S, 'caveau', ora); return; }
  intro(S, 'cassette', ora);
}
function intro(S, gioco, ora) { S.gioco = gioco; S.ultimo = gioco; S.g = null; fase(S, 'intro', ora, T.intro); evento(S, 'intro', { gioco }); }
// si elimina solo se dopo questa manche restano almeno tre giocatori
const siElimina = (S) => attivi(S).length > 3;

const AVVIO = {
  indizi(S, ora) { S.g = { k: -1, n: 4, punti: {}, tempi: {} }; indizioNuovo(S, ora); },
  porte(S, ora) {
    const p = pesca(S, 'porte', PORTE);
    S.g = { titolo: p.titolo, porte: p.porte, voci: mescola(p.voci).slice(0, 6), k: -1, punti: {}, tempi: {} };
    portaNuova(S, ora);
  },
  tensione(S, ora) { S.g = { ordine: mescola(attivi(S)), t: 0 }; piastre(S); fase(S, 'tocca', ora, T.tocca); },
  cassette(S, ora) {
    const categorie = mescola([...new Set(CASSETTE.map((c) => c.cat))]).slice(0, 6);
    const val = mescola(VALORI);
    // comincia chi ha meno soldi
    const ordine = mescola(attivi(S)).sort((a, b) => S.players[a].soldi - S.players[b].soldi);
    S.g = { box: categorie.map((cat, i) => ({ cat, val: val[i], di: null, aperta: false })), ordine, turno: ordine[0], errori: {}, prese: {} };
    fase(S, 'scegli', ora, T.scegli);
  },
  miccia(S, ora) {
    const [a, b] = mescola(attivi(S)).sort((x, y) => S.players[x].soldi - S.players[y].soldi);
    const tot = S.settings.durata === 'veloce' ? 40000 : 55000;
    S.g = { a, b, mano: b, tot, resta: tot + intero(6000), n: 0 }; // parte chi ha più soldi
    micciaDomanda(S, ora);
  },
  caveau(S, ora) {
    const chi = attivi(S)[0];
    const e = pesca(S, 'enigmi', ENIGMI);
    S.g = { chi, parola: e.parola, coppie: mescola(e.coppie).map(([ok, no]) => { const due = mescola([ok, no]); return { due, ok: due.indexOf(ok), scelta: null }; }), k: 0, pot: S.players[chi].soldi, partenza: S.players[chi].soldi, scritte: {} };
    fase(S, 'coppia', ora, T.coppia);
  },
};

// ---------- Tre Indizi ----------
function indizioNuovo(S, ora) {
  const g = S.g; g.k++;
  const x = pesca(S, 'indizi', INDIZI);
  const o = conOpzioni({ q: '', ok: x.ok, no: x.no });
  g.x = { indizi: x.indizi, opz: o.opz, ok: o.ok }; g.visti = 1; g.ans = {};
  fase(S, 'indizio', ora, T.indizio * 3);
}
// ---------- Quattro Porte ----------
function portaNuova(S, ora) { const g = S.g; g.k++; g.ans = {}; fase(S, 'porta', ora, T.porta); }

const tutti = (S, ans, chi = S.players.map((p, i) => i)) => chi.every((i) => ans[i] || S.assenti?.includes(i));
function premia(S, i, soldi) {
  const p = S.players[i];
  if (p.fuori) { p.stelle++; return 0; }
  p.soldi += soldi; p.giuste++;
  S.g.punti[i] = (S.g.punti[i] || 0) + 1;
  return soldi;
}
// Chi non risponde vale come il più lento di tutti.
function segnaTempi(S, durata) { const g = S.g; attivi(S).forEach((i) => { g.tempi[i] = (g.tempi[i] || 0) + (g.ans[i] ? g.ans[i].ms : durata); }); }
// Chi ha fatto peggio (meno giuste, poi più lento) rischia.
function peggiore(S) {
  const g = S.g;
  return mescola(attivi(S)).sort((a, b) => (g.punti[a] || 0) - (g.punti[b] || 0) || (g.tempi[b] || 0) - (g.tempi[a] || 0))[0];
}
function aRischio(S, i, ora) {
  const altri = attivi(S).filter((x) => x !== i);
  S.g = { perde: i, possibili: altri, elimina: siElimina(S) };
  if (altri.length === 1) { preparaDuello(S, i, altri[0], ora); return; }
  fase(S, 'sfida', ora, T.sfida);
  evento(S, 'rischio', { i });
}

// ---------- Alta Tensione ----------
function piastre(S) {
  const t = pesca(S, 'tensione', TENSIONE);
  const n = Math.min(10, Math.max(7, S.g.ordine.length * 2 + 1));
  const male = t.male[intero(t.male.length)];
  const voci = mescola([male, ...mescola(t.buone).slice(0, n - 1)]);
  Object.assign(S.g, { titolo: t.titolo, voci: voci.map((v) => ({ t: v, di: null })), male: voci.indexOf(male), ultima: null });
}

// ---------- La Scalata ----------
function preparaDuello(S, a, b, ora) {
  const secondi = S.settings.durata === 'veloce' ? 28 : 35;
  S.g = { a, b, elimina: siElimina(S), tempo: { [a]: secondi * 1000, [b]: secondi * 1000 }, tot: secondi * 1000, tocca: a, scommesse: {}, fatte: 0 };
  fase(S, 'scommesse', ora, T.scommesse);
  evento(S, 'duello', { a, b });
}
function parolaNuova(S, ora) {
  const [w, def] = pesca(S, 'scalata', SCALATA);
  S.g.w = w; S.g.def = def; S.g.ordineL = mescola([...w].map((c, i) => i).slice(1)); S.g.wDa = ora; S.g.scrive = '';
}
const LETTERA_OGNI = 2600;
const svelate = (g, ora) => Math.min(g.w.length - 2, Math.max(0, Math.floor((ora - g.wDa) / LETTERA_OGNI)));
const mascheraDi = (g, ora) => { const n = svelate(g, ora); const s = new Set([0, ...g.ordineL.slice(0, n)]); return [...g.w].map((c, i) => (s.has(i) ? c : '')); };
function fineDuello(S, perde, ora) {
  const g = S.g; const vince = perde === g.a ? g.b : g.a;
  const P = S.players;
  const bottino = g.elimina ? P[perde].soldi : Math.min(5000, P[perde].soldi);
  P[vince].soldi += bottino; P[perde].soldi -= bottino;
  if (g.elimina) P[perde].fuori = true;
  Object.entries(g.scommesse).forEach(([i, su]) => { if (su === vince) P[i].stelle++; });
  Object.assign(g, { vince, perde, bottino });
  fase(S, 'duelloFine', ora, T.duelloFine);
  evento(S, 'duelloFine', { vince, perde, bottino, elimina: g.elimina });
}

// ---------- Le Sei Cassette ----------
function apriCassetta(S, k, ora) {
  const g = S.g; const b = g.box[k];
  b.aperta = true; g.k = k;
  g.d = conOpzioni(pesca(S, 'cassette', CASSETTE, (c) => c.cat === b.cat));
  g.via = []; g.primo = g.turno; g.bersaglio = null; g.esito = null; g.pubblico = {};
  fase(S, 'apri', ora, T.apri);
  evento(S, 'apri', { k, val: b.val, i: g.turno });
}
const ricchi = (S) => S.g.ordine.filter((i) => i !== S.g.turno && S.players[i].soldi > 0);
const dopoDi = (S, i) => { const o = S.g.ordine; return o[(o.indexOf(i) + 1) % o.length]; };
function domandaCassetta(S, ora) { S.g.chi = S.g.chi ?? S.g.turno; fase(S, 'domanda', ora, T.domanda); }
function chiudiCassetta(S, ora, esito) {
  const g = S.g; g.esito = esito;
  Object.entries(g.pubblico).forEach(([i, o]) => { if (o === g.d.ok) S.players[i].stelle++; });
  fase(S, 'cassettaR', ora, T.cassettaR);
  evento(S, 'cassettaR', { k: g.k, ...esito });
}
function rispostaCassetta(S, o, ora) {
  const g = S.g; const i = g.chi; const val = g.box[g.k].val; const P = S.players;
  if (o === g.d.ok) {
    P[i].giuste++;
    g.prese[i] = (g.prese[i] || 0) + (i === g.primo && !g.via.length ? 1 : 0);
    g.box[g.k].di = i;
    let soldi = val;
    if (val === 'ladro') {
      const da = i === g.turno ? g.bersaglio : g.turno;
      soldi = i === g.turno ? P[da].soldi : Math.floor(P[da].soldi / 2);
      P[da].soldi -= soldi;
      P[i].soldi += soldi;
      g.turno = i;
      chiudiCassetta(S, ora, { ok: true, i, soldi, da });
      return;
    }
    P[i].soldi += soldi; g.turno = i;
    chiudiCassetta(S, ora, { ok: true, i, soldi });
    return;
  }
  g.errori[i] = (g.errori[i] || 0) + 1;
  // l'opzione sbagliata sparisce; se il tempo è scaduto ne sparisce una sbagliata a caso
  const via = o === null ? mescola([0, 1, 2, 3].filter((x) => x !== g.d.ok && !g.via.includes(x)))[0] : o;
  g.via.push(via);
  evento(S, 'sbaglia', { i });
  const prossima = val === 'ladro' ? (i === g.turno ? g.bersaglio : null) : dopoDi(S, i);
  if (prossima === null || prossima === g.primo || g.via.length >= 3) { g.turno = dopoDi(S, g.primo); chiudiCassetta(S, ora, { ok: false }); return; }
  g.chi = prossima;
  fase(S, 'domanda', ora, 10000);
}
function dopoCassetta(S, ora) {
  const g = S.g; g.chi = null;
  if (g.box.some((b) => !b.aperta)) { fase(S, 'scegli', ora, T.scegli); return; }
  // sei su sei al primo colpo: filotto, dritti al caveau
  const filotto = g.ordine.find((i) => g.prese[i] === 6);
  const ord = mescola(g.ordine).sort((a, b) => S.players[b].soldi - S.players[a].soldi || (g.errori[a] || 0) - (g.errori[b] || 0));
  let fuori = [];
  if (filotto !== undefined) fuori = ord.filter((i) => i !== filotto);
  else if (ord.length > 2) fuori = ord.slice(2);
  g.fuori = fuori; g.filotto = filotto ?? null;
  // con il filotto si porta nel caveau anche il bottino del secondo, come dopo la Miccia
  if (filotto !== undefined) { const s = ord.find((i) => i !== filotto); S.players[filotto].soldi += S.players[s].soldi; S.players[s].soldi = 0; }
  fuori.forEach((i) => { S.players[i].fuori = true; });
  fase(S, 'cassetteFine', ora, T.cassetteFine);
  evento(S, 'cassetteFine', { fuori, filotto: g.filotto });
}

// ---------- La Miccia ----------
function micciaDomanda(S, ora) {
  const g = S.g;
  g.d = conOpzioni(pesca(S, 'lampo', LAMPO)); g.n++; g.pubblico = {}; g.esito = null;
  fase(S, 'micciaQ', ora, T.micciaQ);
}
function micciaRisposta(S, o, ora) {
  const g = S.g; const ok = o === g.d.ok;
  g.esito = { i: g.mano, o, ok };
  Object.entries(g.pubblico).forEach(([i, x]) => { if (x === g.d.ok) S.players[i].stelle++; });
  if (ok) { S.players[g.mano].giuste++; g.mano = g.mano === g.a ? g.b : g.a; }
  fase(S, 'micciaR', ora, T.micciaR);
  evento(S, ok ? 'passa' : 'resta', { i: g.esito.i, a: g.mano });
}
function scoppio(S, ora) {
  const g = S.g; const perde = g.mano; const vince = perde === g.a ? g.b : g.a; const P = S.players;
  Object.assign(g, { perde, vince, resta: 0 });
  P[vince].soldi += P[perde].soldi; P[perde].soldi = 0; P[perde].fuori = true;
  fase(S, 'micciaFine', ora, T.micciaFine);
  evento(S, 'scoppio', { perde, vince });
}

// ---------- Il Caveau ----------
function scegliTermine(S, o, ora) {
  const g = S.g; const c = g.coppie[g.k];
  c.scelta = o;
  const ok = o === c.ok;
  if (!ok) { g.pot = Math.floor(g.pot / 2); S.players[g.chi].soldi = g.pot; }
  fase(S, 'coppiaR', ora, T.coppiaR);
  evento(S, 'serratura', { k: g.k, ok, pot: g.pot });
}
function verita(S, ora) {
  const g = S.g; const w = pulito(g.parola); const P = S.players;
  const risp = (i) => pulito(g.scritte[i]?.t);
  g.giusta = risp(g.chi) === w;
  // chi è fuori ha giocato lo stesso: il più veloce può fare il colpo di scena
  const bravi = P.map((p, i) => i).filter((i) => i !== g.chi && g.scritte[i] && risp(i) === w).sort((a, b) => g.scritte[a].ms - g.scritte[b].ms);
  g.bravi = bravi; g.ladro = null;
  P.forEach((p) => { p.soldi = 0; });
  if (g.giusta) { P[g.chi].soldi = g.pot; g.vince = g.chi; } else if (bravi.length) { g.ladro = bravi[0]; P[bravi[0]].soldi = Math.floor(g.pot / 2); g.vince = bravi[0]; } else g.vince = null;
  bravi.forEach((i) => { P[i].stelle += 3; });
  fase(S, 'verita', ora, T.verita);
  evento(S, 'verita', { giusta: g.giusta, ladro: g.ladro });
}

// =====================================================================
//  IL TEMPO
// =====================================================================
const SCADE = {
  intro(S, ora) { AVVIO[S.gioco](S, ora); },
  indizio(S, ora) {
    const g = S.g; g.premi = {};
    Object.entries(g.ans).forEach(([i, a]) => { if (a.o === g.x.ok) g.premi[i] = premia(S, i, 4000 - a.visti * 1000); });
    segnaTempi(S, T.indizio * 3);
    fase(S, 'indiziR', ora, T.indiziR); evento(S, 'soluzione', { bravi: Object.keys(g.premi).length });
  },
  indiziR(S, ora) { if (S.g.k + 1 < S.g.n) indizioNuovo(S, ora); else aRischio(S, peggiore(S), ora); },
  porta(S, ora) {
    const g = S.g; g.premi = {};
    const ok = g.voci[g.k][1];
    const giusti = Object.entries(g.ans).filter(([, a]) => a.o === ok).sort((a, b) => a[1].ms - b[1].ms);
    const primo = giusti.find(([i]) => !S.players[i].fuori);
    giusti.forEach(([i]) => { g.premi[i] = premia(S, i, primo && i === primo[0] ? 1500 : 1000); });
    segnaTempi(S, T.porta);
    fase(S, 'portaR', ora, T.portaR); evento(S, 'portaR', { ok, bravi: giusti.length });
  },
  portaR(S, ora) { if (S.g.k + 1 < S.g.voci.length) portaNuova(S, ora); else aRischio(S, peggiore(S), ora); },
  tocca(S, ora) { const l = S.g.voci.map((v, i) => i).filter((i) => S.g.voci[i].di === null); toccaPiastra(S, l[intero(l.length)], ora); },
  toccaR(S, ora) {
    const g = S.g;
    if (g.ultima === g.male) { aRischio(S, g.scossa, ora); return; }
    g.t++;
    // è rimasta solo quella elettrica: tutti salvi, nuove piastre
    if (g.voci.filter((v) => v.di === null).length === 1) { piastre(S); evento(S, 'nuovePiastre'); }
    fase(S, 'tocca', ora, T.tocca);
  },
  sfida(S, ora) { const l = S.g.possibili; preparaDuello(S, S.g.perde, l[intero(l.length)], ora); },
  scommesse(S, ora) { S.g.ultimoTick = ora; parolaNuova(S, ora); fase(S, 'duello', ora); },
  duelloFine(S, ora) { prossimo(S, ora); },
  scegli(S, ora) { const l = S.g.box.map((b, i) => i).filter((i) => !S.g.box[i].aperta); apriCassetta(S, l[intero(l.length)], ora); },
  apri(S, ora) {
    const g = S.g; g.chi = g.turno;
    if (g.box[g.k].val !== 'ladro') { domandaCassetta(S, ora); return; }
    const r = ricchi(S);
    if (!r.length) { g.turno = dopoDi(S, g.primo); chiudiCassetta(S, ora, { ok: false, vuoto: true }); return; }
    if (r.length === 1) { g.bersaglio = r[0]; domandaCassetta(S, ora); return; }
    fase(S, 'bersaglio', ora, T.bersaglio);
  },
  bersaglio(S, ora) { const r = ricchi(S).sort((a, b) => S.players[b].soldi - S.players[a].soldi); S.g.bersaglio = r[0]; domandaCassetta(S, ora); },
  domanda(S, ora) { rispostaCassetta(S, null, ora); },
  cassettaR(S, ora) { dopoCassetta(S, ora); },
  cassetteFine(S, ora) { prossimo(S, ora); },
  micciaQ(S, ora) { micciaRisposta(S, null, ora); },
  micciaR(S, ora) { S.g.ultimoTick = ora; micciaDomanda(S, ora); },
  micciaFine(S, ora) { prossimo(S, ora); },
  coppia(S, ora) { scegliTermine(S, 1 - S.g.coppie[S.g.k].ok, ora); }, // tempo scaduto: vale come errore
  coppiaR(S, ora) { const g = S.g; if (g.k < 4) { g.k++; fase(S, 'coppia', ora, T.coppia); } else { fase(S, 'parola', ora, T.parola); evento(S, 'parola'); } },
  parola(S, ora) { verita(S, ora); },
  verita(S, ora) { fase(S, 'fine', ora); evento(S, 'fine'); },
};

function toccaPiastra(S, k, ora) {
  const g = S.g; const i = g.ordine[g.t % g.ordine.length];
  g.voci[k].di = i; g.ultima = k;
  if (k === g.male) { g.scossa = i; fase(S, 'toccaR', ora, T.toccaShock); evento(S, 'scossa', { k, i }); return; }
  S.players[i].soldi += 1000; S.players[i].giuste++;
  fase(S, 'toccaR', ora, T.toccaR); evento(S, 'piastra', { k, i });
}

// Da chiamare spesso. Ritorna true se è cambiato qualcosa di importante.
// assenti: indici dei giocatori scollegati (non si aspettano le loro risposte).
export function tick(S, ora, assenti = []) {
  S.assenti = assenti;
  const g = S.g;
  if (S.fase === 'duello') {
    const dt = Math.max(0, ora - g.ultimoTick); g.ultimoTick = ora;
    g.tempo[g.tocca] = Math.max(0, g.tempo[g.tocca] - dt);
    if (g.tempo[g.tocca] <= 0) { fineDuello(S, g.tocca, ora); return true; }
    return false;
  }
  if (S.fase === 'micciaQ') {
    const dt = Math.max(0, ora - (g.ultimoTick ?? S.da)); g.ultimoTick = ora;
    g.resta -= dt;
    if (g.resta <= 0) { scoppio(S, ora); return true; }
  }
  if (S.fase === 'indizio') {
    const visti = Math.min(3, 1 + Math.floor((ora - S.da) / T.indizio));
    if (visti > g.visti) { g.visti = visti; evento(S, 'indizio'); return true; }
    if (tutti(S, g.ans)) { SCADE.indizio(S, ora); return true; }
  }
  if (S.fase === 'porta' && tutti(S, g.ans)) { SCADE.porta(S, ora); return true; }
  // chi è scollegato non tiene fermi gli altri
  const aspetto = S.fase === 'tocca' ? g.ordine[g.t % g.ordine.length] : S.fase === 'scegli' || S.fase === 'bersaglio' ? g.turno : S.fase === 'sfida' ? g.perde : null;
  if (aspetto !== null && assenti.includes(aspetto) && ora - S.da > 7000) { SCADE[S.fase](S, ora); return true; }
  if (S.fine !== null && ora >= S.fine && SCADE[S.fase]) { SCADE[S.fase](S, ora); return true; }
  return false;
}
// «Avanti» dal telecomando: chiude il momento in corso (non il duello e la parola finale, che hanno il loro tempo)
export function avanti(S, ora) {
  if (['lobby', 'fine', 'duello', 'parola'].includes(S.fase)) return false;
  SCADE[S.fase](S, ora); return true;
}

// =====================================================================
//  LE MOSSE DEI TELEFONI
// =====================================================================
export function agisci(S, id, a, ora) {
  const i = S.players.findIndex((p) => p.id === id);
  if (i < 0 || !a) return false;
  const g = S.g; const o = Number(a.o);
  const opz = (n) => Number.isInteger(o) && o >= 0 && o < n;
  // una mossa arrivata tardi, per una scena già passata, non vale
  if (a.scena !== undefined && a.scena !== S.scena) return false;
  switch (S.fase) {
    case 'indizio': if (!opz(4) || g.ans[i]) return false; g.ans[i] = { o, visti: g.visti, ms: ora - S.da }; evento(S, 'risposto', { i }); return true;
    case 'porta': if (!opz(4) || g.ans[i]) return false; g.ans[i] = { o, ms: ora - S.da }; evento(S, 'risposto', { i }); return true;
    case 'tocca': if (i !== g.ordine[g.t % g.ordine.length] || !opz(g.voci.length) || g.voci[o].di !== null) return false; toccaPiastra(S, o, ora); return true;
    case 'sfida': if (i !== g.perde || !g.possibili.includes(o)) return false; preparaDuello(S, i, o, ora); return true;
    case 'scommesse': if (i === g.a || i === g.b || (o !== g.a && o !== g.b)) return false; g.scommesse[i] = o; return true;
    case 'duello': {
      if (i !== g.tocca) return false;
      if (a.passo) { if (ora - g.wDa < 1500) return false; g.tempo[i] = Math.max(1, g.tempo[i] - 3000); parolaNuova(S, ora); S.scena++; evento(S, 'passo', { i }); return true; }
      g.scrive = String(a.t || '').slice(0, 24);
      if (pulito(g.scrive) !== g.w) return false;
      S.players[i].giuste++; g.fatte++; g.presa = { w: g.w, i };
      g.tocca = i === g.a ? g.b : g.a; g.ultimoTick = ora;
      parolaNuova(S, ora); S.scena++; evento(S, 'presa', { i });
      return true;
    }
    case 'scegli': if (i !== g.turno || !opz(6) || g.box[o].aperta) return false; apriCassetta(S, o, ora); return true;
    case 'bersaglio': if (i !== g.turno || !ricchi(S).includes(o)) return false; g.bersaglio = o; domandaCassetta(S, ora); return true;
    case 'domanda':
      if (!opz(4) || g.via.includes(o)) return false;
      if (i === g.chi) { rispostaCassetta(S, o, ora); return true; }
      if (!S.players[i].fuori || g.pubblico[i] !== undefined) return false;
      g.pubblico[i] = o; return true;
    case 'micciaQ':
      if (!opz(4)) return false;
      if (i === g.mano) { micciaRisposta(S, o, ora); return true; }
      if (!S.players[i].fuori || g.pubblico[i] !== undefined) return false;
      g.pubblico[i] = o; return true;
    case 'coppia': if (i !== g.chi || !opz(2)) return false; scegliTermine(S, o, ora); return true;
    case 'parola': {
      const t = String(a.t || '').trim().slice(0, 24);
      if (!t) return false;
      // se si riscrive la stessa parola conta il primo momento
      if (pulito(t) !== pulito(g.scritte[i]?.t)) g.scritte[i] = { t, ms: ora - S.da };
      evento(S, 'scritto', { i }); return true;
    }
    default: return false;
  }
}

// =====================================================================
//  COSA SI VEDE
// =====================================================================
// La TV è pubblica: qui non deve mai finire una risposta prima del tempo.
export function vista(S, ora) {
  const g = S.g;
  const v = { fase: S.fase, scena: S.scena, gioco: S.gioco, settings: S.settings, resta: S.fine === null ? null : Math.max(0, S.fine - ora), durata: S.fine === null ? null : S.fine - S.da,
    players: S.players.map(({ nome, colore, soldi, fuori, stelle, giuste }) => ({ nome, colore, soldi, fuori, stelle, giuste })), ev: S.ev };
  if (!g) return v;
  const f = S.fase; let x = null;
  if (f === 'indizio' || f === 'indiziR') x = { k: g.k, n: g.n, indizi: g.x.indizi.slice(0, f === 'indiziR' ? 3 : g.visti), opz: g.x.opz, fatto: Object.keys(g.ans).map(Number), vale: 4000 - g.visti * 1000, ...(f === 'indiziR' ? { ok: g.x.ok, ans: g.ans, premi: g.premi } : {}) };
  if (f === 'porta' || f === 'portaR') x = { k: g.k, n: g.voci.length, titolo: g.titolo, porte: g.porte, voce: g.voci[g.k][0], fatto: Object.keys(g.ans).map(Number), ...(f === 'portaR' ? { ok: g.voci[g.k][1], ans: g.ans, premi: g.premi } : {}) };
  if (f === 'tocca' || f === 'toccaR') x = { titolo: g.titolo, voci: g.voci, tocca: g.ordine[g.t % g.ordine.length], ultima: g.ultima, scossa: f === 'toccaR' && g.ultima === g.male ? g.male : null };
  if (f === 'sfida') x = { perde: g.perde, possibili: g.possibili, elimina: g.elimina };
  if (f === 'scommesse') x = { a: g.a, b: g.b, elimina: g.elimina, scommesse: g.scommesse, tempo: g.tempo, tot: g.tot };
  if (f === 'duello') x = { a: g.a, b: g.b, tocca: g.tocca, tempo: g.tempo, tot: g.tot, def: g.def, lettere: mascheraDi(g, ora), scrive: g.scrive, presa: g.presa || null };
  if (f === 'duelloFine') x = { a: g.a, b: g.b, vince: g.vince, perde: g.perde, bottino: g.bottino, elimina: g.elimina, era: g.w, scommesse: g.scommesse };
  if (['scegli', 'apri', 'bersaglio', 'domanda', 'cassettaR', 'cassetteFine'].includes(f)) {
    x = { box: g.box.map((b) => ({ cat: b.cat, aperta: b.aperta, di: b.di, val: b.aperta ? b.val : null })), turno: g.turno, k: f === 'scegli' ? null : g.k, ricchi: f === 'bersaglio' ? ricchi(S) : null, bersaglio: f === 'scegli' ? null : g.bersaglio };
    if (f === 'domanda') Object.assign(x, { q: g.d.q, cat: g.d.cat, opz: g.d.opz, via: g.via, chi: g.chi });
    if (f === 'cassettaR') Object.assign(x, { q: g.d.q, cat: g.d.cat, opz: g.d.opz, via: g.via, ok: g.d.ok, esito: g.esito });
    if (f === 'cassetteFine') Object.assign(x, { fuori: g.fuori, filotto: g.filotto });
  }
  if (f === 'micciaQ' || f === 'micciaR') x = { a: g.a, b: g.b, mano: g.mano, q: g.d.q, opz: g.d.opz, quota: Math.max(0, Math.min(1, g.resta / g.tot)), ...(f === 'micciaR' ? { ok: g.d.ok, esito: g.esito } : {}) };
  if (f === 'micciaFine') x = { a: g.a, b: g.b, perde: g.perde, vince: g.vince };
  if (['coppia', 'coppiaR', 'parola', 'verita', 'fine'].includes(f)) {
    x = { chi: g.chi, k: g.k, pot: g.pot, partenza: g.partenza, coppie: g.coppie.map((c, j) => (j > g.k ? null : { due: c.due, scelta: c.scelta, ok: c.scelta === null ? null : c.ok })), scritto: Object.keys(g.scritte).map(Number) };
    if (f === 'verita' || f === 'fine') Object.assign(x, { parola: g.parola, scritte: g.scritte, giusta: g.giusta, ladro: g.ladro, bravi: g.bravi, vince: g.vince });
  }
  v.g = x;
  return v;
}

// Quello che deve mostrare un telefono: u descrive i comandi, uguale per tutti i giochi.
//  { tipo: 'scelte', titolo, sotto, opz: [{ t, o, colore, via, ok }], scelta }  { tipo: 'scrivi', … }  { tipo: 'guarda', … }
export function telefono(S, id, ora) {
  const i = S.players.findIndex((p) => p.id === id);
  if (i < 0) return null;
  const g = S.g; const P = S.players; const me = P[i]; const f = S.fase;
  const guarda = (ico, titolo, sotto = '') => ({ tipo: 'guarda', ico, titolo, sotto });
  const scelte = (titolo, sotto, opz, extra = {}) => ({ tipo: 'scelte', titolo, sotto, opz, ...extra });
  const opzioni = (l, via = []) => l.map((t, o) => ({ t, o, via: via.includes(o) }));
  const gente = (l) => l.map((j) => ({ t: P[j].nome, o: j, colore: P[j].colore, soldi: P[j].soldi }));
  const pubblico = me.fuori ? 'Dalla tribuna: se indovini prendi una stella ★' : '';
  let u = guarda('📺', 'Guarda la TV');
  switch (f) {
    case 'lobby': u = { tipo: 'lobby' }; break;
    case 'intro': u = { tipo: 'intro', gioco: S.gioco }; break;
    case 'indizio': u = scelte(g.x.indizi[g.visti - 1], pubblico || `Se rispondi adesso vale ${4 - g.visti}.000 €`, opzioni(g.x.opz), { scelta: g.ans[i]?.o }); break;
    case 'indiziR': u = g.premi[i] !== undefined ? guarda('✅', 'Giusto!', me.fuori ? '+1 ★' : `+${g.premi[i]} €`) : guarda(g.ans[i] ? '❌' : '⌛', g.ans[i] ? 'Sbagliato' : 'Tempo scaduto', `Era: ${g.x.opz[g.x.ok]}`); break;
    case 'porta': u = scelte(g.voci[g.k][0], pubblico || g.titolo, opzioni(g.porte), { scelta: g.ans[i]?.o, porte: true }); break;
    case 'portaR': u = g.premi[i] !== undefined ? guarda('✅', 'Giusto!', me.fuori ? '+1 ★' : `+${g.premi[i]} €`) : guarda(g.ans[i] ? '❌' : '⌛', g.ans[i] ? 'Sbagliato' : 'Tempo scaduto', `Era: ${g.porte[g.voci[g.k][1]]}`); break;
    case 'tocca': { const t = g.ordine[g.t % g.ordine.length]; u = t === i ? scelte(g.titolo, 'Tocca a te! Una piastra è elettrica.', g.voci.map((x, o) => ({ t: x.t, o, via: x.di !== null })), { mio: true, fitte: true }) : guarda('⚡', `Tocca a ${P[t].nome}`, g.titolo); break; }
    case 'toccaR': if (g.ultima === g.male && g.scossa === i) u = guarda('⚡', 'Che scossa!', 'Adesso ti tocca la Scalata.'); break;
    case 'sfida': u = g.perde === i ? scelte('Chi sfidi alla Scalata?', g.elimina ? 'Chi perde è fuori, chi vince prende il suo bottino.' : 'Chi vince ruba 5.000 € all\'altro.', gente(g.possibili), { mio: true }) : guarda('😬', `${P[g.perde].nome} è a rischio`, 'Sta scegliendo chi sfidare…'); break;
    case 'scommesse': u = i === g.a || i === g.b ? { tipo: 'scrivi', duello: true, mio: false, titolo: 'Preparati a scrivere!', sotto: 'Tocca il riquadro per aprire la tastiera. Appena la parola è giusta passa da sola.' } : scelte('Chi vince la Scalata?', 'Se indovini prendi una stella ★', gente([g.a, g.b]), { scelta: g.scommesse[i], cambia: true }); break;
    case 'duello': u = i === g.tocca ? { tipo: 'scrivi', titolo: g.def, lettere: mascheraDi(g, ora), duello: true, mio: true } : i === g.a || i === g.b ? { tipo: 'scrivi', duello: true, mio: false, titolo: `Scrive ${P[g.tocca].nome}`, sotto: 'Tieniti pronto: tra poco tocca a te.' } : guarda('👀', 'Guarda la sfida', g.scommesse[i] !== undefined ? `Hai puntato su ${P[g.scommesse[i]].nome}` : ''); break;
    case 'duelloFine': u = i === g.vince ? guarda('🏆', 'Hai vinto la Scalata!', `+${g.bottino} €`) : i === g.perde ? guarda(g.elimina ? '🚪' : '💸', g.elimina ? 'Sei fuori dal colpo' : 'Hai perso la Scalata', g.elimina ? 'Ma non hai finito: dalla tribuna raccogli stelle, e alla fine puoi soffiare metà del tesoro!' : `−${g.bottino} €`) : g.scommesse[i] === g.vince ? guarda('★', 'Scommessa vinta!', '+1 ★') : u; break;
    case 'scegli': u = g.turno === i ? scelte('Scegli una cassetta', 'Il contenuto si scopre solo dopo.', g.box.map((b, o) => ({ t: `${o + 1} · ${b.cat}`, o, via: b.aperta })), { mio: true }) : guarda('🗄️', `Sceglie ${P[g.turno].nome}`); break;
    case 'bersaglio': u = g.turno === i ? scelte('A chi svuoti le tasche?', 'Se rispondi bene gli prendi tutto.', gente(ricchi(S)), { mio: true }) : guarda('🗝️', `${P[g.turno].nome} ha il grimaldello`, 'Speriamo non scelga te…'); break;
    case 'domanda': u = g.chi === i ? scelte(g.d.q, 'Tocca a te!', opzioni(g.d.opz, g.via), { mio: true }) : me.fuori ? scelte(g.d.q, pubblico, opzioni(g.d.opz, g.via), { scelta: g.pubblico[i] }) : guarda('🤔', `Risponde ${P[g.chi].nome}`, g.d.q); break;
    case 'cassetteFine': u = g.fuori.includes(i) ? guarda('🚪', 'Sei fuori dal colpo', 'Resta in tribuna: alla fine puoi ancora soffiare metà del tesoro!') : guarda('💰', 'Ci sei ancora!', ''); break;
    case 'micciaQ': u = g.mano === i ? scelte(g.d.q, '💣 La bomba è in mano tua!', opzioni(g.d.opz), { mio: true }) : me.fuori ? scelte(g.d.q, pubblico, opzioni(g.d.opz), { scelta: g.pubblico[i] }) : guarda('😮‍💨', `La bomba ce l'ha ${P[g.mano].nome}`, 'Tieniti pronto.'); break;
    case 'micciaFine': u = i === g.vince ? guarda('🔓', 'Il caveau ti aspetta', '') : i === g.perde ? guarda('💥', 'BUM!', 'Ma alla fine puoi ancora soffiare metà del tesoro.') : u; break;
    case 'coppia': u = g.chi === i ? scelte('Quale porta alla parola misteriosa?', `Serratura ${g.k + 1} di 5. Se sbagli il tesoro si dimezza.`, opzioni(g.coppie[g.k].due), { mio: true, grandi: true }) : guarda('🔐', `${P[g.chi].nome} è davanti al caveau`, 'Segui gli indizi: dopo giochi anche tu!'); break;
    case 'parola': u = { tipo: 'scrivi', titolo: g.chi === i ? 'Qual è la parola?' : 'Scrivila anche tu!', sotto: g.chi === i ? 'Lega tutti e cinque gli indizi.' : `Se ${P[g.chi].nome} sbaglia, il più veloce prende metà tesoro.`, indizi: g.coppie.map((c) => c.due[c.ok]), scritto: g.scritte[i]?.t || '', mio: g.chi === i }; break;
    case 'verita': u = guarda('🤫', 'Guarda la TV…', `Hai scritto: ${g.scritte[i]?.t || '(niente)'}`); break;
    case 'fine': u = { tipo: 'fine', vince: g.vince === i, ladro: g.ladro === i, parola: g.parola }; break;
    default:
  }
  return { i, nome: me.nome, colore: me.colore, soldi: me.soldi, fuori: me.fuori, stelle: me.stelle, scena: S.scena, fase: f, resta: f === 'duello' ? (i === g.a || i === g.b ? g.tempo[g.tocca] : null) : S.fine === null || ['verita', 'fine'].includes(f) ? null : Math.max(0, S.fine - ora), u };
}
