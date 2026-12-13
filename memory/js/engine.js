// Coppie Geniali — il motore del gioco (puro: niente DOM, si può provare con Node).
// La TV tiene lo stato, lo fa avanzare con tick() e lo spedisce ai telefoni.
import { COPPIE, SPECIALI, MAZZI, chiave } from './mazzi.js';

export const MIN_PLAYERS = 1;
export const MAX_PLAYERS = 8;
export const LIVELLI = ['', 'Pulcino', 'Volpe', 'Gufo'];
export const LV_ICO = ['', '🐣', '🦊', '🦉'];
export const LV_DESC = ['', 'Figure uguali: perfetto per i piccoli', 'Coppie che vanno insieme', 'Coppie da esperti: capitali, simboli, curiosità'];
export const TAVOLI = { 8: [4, 4], 12: [6, 4], 18: [6, 6] };
export const PUNTI = { coppia: 10, furbetto: 3, combo: 2, lampo: 10, veloce: [5, 3, 1] };
export const T = {
  deal: 3500, flip: 25000, match: 7000, matchSpecial: 4800, miss: 2600, steal: 6500,
  ask: 12000, answer: 6000, peek: 4500,
};
export const showMs = (n) => 5000 + 350 * n; // lampo: tempo per memorizzare il tavolo
export const reviewMs = (n) => 2500 + 150 * n; // lampo: ripasso ogni tanto
export const RIPASSO_OGNI = 4;

const clampLv = (lv) => Math.min(3, Math.max(1, Math.round(Number(lv)) || 1));

export function createGame(settings = {}) {
  const decks = Array.isArray(settings.decks) ? settings.decks.filter((d) => MAZZI[d]) : Object.keys(MAZZI);
  return {
    v: 1,
    phase: 'lobby',
    scene: 0,
    settings: {
      mode: settings.mode === 'lampo' ? 'lampo' : 'turno',
      pairs: TAVOLI[settings.pairs] ? Number(settings.pairs) : 12,
      decks: decks.length ? decks : Object.keys(MAZZI),
      speciali: settings.speciali !== false,
    },
    players: [],
    away: [],
    pairs: [],
    cards: [],
    turn: 0,
    picks: [],
    guesses: [],
    until: null,
    last: null,
    q: null,
    asked: 0,
    fx: null,
    peek: null,
    learned: [],
    tick: 0,
  };
}

export function addPlayer(S, id, name, lv) {
  id = String(id);
  let p = S.players.find((x) => x.id === id);
  if (p) return p;
  if (S.phase !== 'lobby' || S.players.length >= MAX_PLAYERS) return null;
  name = String(name || '').trim().slice(0, 14) || `Giocatore ${S.players.length + 1}`;
  p = { id, name, lv: clampLv(lv ?? 1), score: 0, pairs: [], furbi: 0, rubate: 0, giuste: 0, streak: 0, best: 0, veloce: 0 };
  S.players.push(p);
  return p;
}

export function removePlayer(S, id) {
  const i = S.players.findIndex((p) => p.id === id);
  if (i < 0) return;
  if (S.phase === 'lobby') { S.players.splice(i, 1); return; }
  // a partita iniziata il posto resta (per i punti), ma il giocatore non riceve più turni
  if (!S.away.includes(id)) S.away.push(id);
}

// la TV dice chi è collegato: chi manca salta il turno e non deve rispondere
export function setAway(S, ids) { S.away = [...ids]; }
const isAway = (S, i) => S.away.includes(S.players[i]?.id);

function shuffle(a, rng = Math.random) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Sceglie le coppie del tavolo: i livelli seguono quelli dei giocatori (un po' per uno),
// e nessuna faccia compare due volte (altrimenti ci sarebbero coppie ambigue).
export function pickPairs(settings, levels, rng = Math.random) {
  const n = settings.pairs;
  const nSpec = settings.mode === 'turno' && settings.speciali ? (n >= 12 ? 2 : 1) : 0;
  const pool = COPPIE.filter((p) => settings.decks.includes(p.deck));
  const lvs = shuffle(levels.length ? levels.map(clampLv) : [1], rng);
  const used = new Set();
  const out = [];
  const libera = (p) => !out.includes(p) && !used.has(chiave(p.a)) && !used.has(chiave(p.b));
  for (let i = 0; out.length < n - nSpec; i++) {
    const lv = lvs[i % lvs.length];
    // prima il livello giusto, poi quelli vicini, poi qualunque mazzo
    let cand = [];
    for (const d of [0, -1, 1, -2, 2]) {
      cand = pool.filter((p) => p.lv === lv + d && libera(p));
      if (cand.length) break;
    }
    if (!cand.length) cand = COPPIE.filter(libera);
    if (!cand.length) break;
    const p = cand[Math.floor(rng() * cand.length)];
    out.push(p);
    used.add(chiave(p.a)); used.add(chiave(p.b));
  }
  return [...out, ...SPECIALI.slice(0, nSpec)];
}

export function startGame(S, now, rng = Math.random) {
  if (S.phase !== 'lobby' || S.players.length < MIN_PLAYERS) return false;
  S.players.forEach((p) => Object.assign(p, { score: 0, pairs: [], furbi: 0, rubate: 0, giuste: 0, streak: 0, best: 0, veloce: 0 }));
  S.pairs = pickPairs(S.settings, S.players.map((p) => p.lv), rng).map((p) => ({ ...p }));
  S.cards = shuffle(S.pairs.flatMap((p, i) => [{ p: i, s: 0, gone: false, by: -1 }, { p: i, s: 1, gone: false, by: -1 }]), rng);
  const [cols, rows] = TAVOLI[S.settings.pairs];
  S.cols = cols; S.rows = rows;
  S.turn = Math.floor(rng() * S.players.length);
  S.picks = []; S.guesses = []; S.last = null; S.q = null; S.asked = 0; S.fx = null; S.peek = null; S.learned = [];
  S.phase = 'deal';
  S.until = now + T.deal;
  S.scene++;
  return true;
}

const coperta = (S, i) => {
  const c = S.cards[i];
  if (!c || c.gone || S.picks.includes(i)) return false;
  if (S.phase === 'ask' && S.q && i === S.q.shown) return false;
  return true;
};
const coperte = (S) => S.cards.map((c, i) => i).filter((i) => coperta(S, i));
const compagna = (S, i) => S.cards.findIndex((c, j) => j !== i && c.p === S.cards[i].p);
const rimaste = (S) => S.cards.filter((c) => !c.gone).length;

function nextTurn(S, now) {
  const n = S.players.length;
  for (let k = 1; k <= n; k++) {
    const i = (S.turn + k) % n;
    if (!isAway(S, i)) { S.turn = i; break; }
  }
  startTurn(S, now);
}
function startTurn(S, now) {
  S.phase = 'turn';
  S.picks = []; S.guesses = [];
  S.until = now + T.flip;
}

function fine(S) {
  S.phase = 'end';
  S.until = null;
  S.scene++;
}

// assegna una coppia: punti, quaderno ed eventuali effetti delle carte speciali
function vinci(S, pi, pid, now, rng) {
  const p = S.players[pi];
  const pair = S.pairs[pid];
  p.pairs.push(pid);
  if (pair.special) {
    const lib = coperte(S).filter((i) => S.cards[i].p !== pid);
    if (pair.special === 'mescola' && lib.length >= 2) {
      shuffle(lib, rng);
      const [a, b] = lib;
      const ca = S.cards[a]; const cb = S.cards[b];
      S.cards[a] = cb; S.cards[b] = ca;
      S.fx = { type: 'mescola', a, b, n: (S.fx?.n || 0) + 1 };
    }
    if (pair.special === 'occhio' && lib.length) {
      shuffle(lib, rng);
      S.peek = { id: p.id, cards: lib.slice(0, 2), until: now + T.peek };
    }
  } else if (!S.learned.includes(pid)) S.learned.push(pid);
}

// ---------- modalità a turno ----------
function flip(S, pos, now, rng) {
  S.picks.push(pos);
  if (S.picks.length < 2) { S.until = now + T.flip; return; }
  const [c1, c2] = S.picks;
  const pid = S.cards[c1].p;
  const partner = compagna(S, c1);
  const me = S.players[S.turn];
  const match = S.cards[c2].p === pid;
  const last = { type: match ? 'match' : 'miss', who: S.turn, picks: [c1, c2], pid, partner, furbi: [], thief: -1, pts: 0 };
  // i Furbetti che avevano indovinato dove stava la compagna
  const giusti = S.guesses.filter((g) => g.pos === partner).sort((a, b) => a.t - b.t);
  if (match) {
    me.streak++;
    me.best = Math.max(me.best, me.streak);
    last.pts = PUNTI.coppia + PUNTI.combo * (me.streak - 1);
    me.score += last.pts;
    last.combo = me.streak;
    for (const g of giusti) { const f = S.players[g.i]; f.score += PUNTI.furbetto; f.furbi++; last.furbi.push(g.i); }
    vinci(S, S.turn, pid, now, rng);
    S.phase = 'match';
    S.until = now + (S.pairs[pid].special ? T.matchSpecial : T.match);
  } else if (giusti.length) {
    // coppia rubata: il Furbetto più veloce se la prende
    me.streak = 0;
    const g = giusti[0];
    const f = S.players[g.i];
    f.score += PUNTI.coppia; f.rubate++;
    last.type = 'steal'; last.thief = g.i; last.pts = PUNTI.coppia;
    for (const h of giusti.slice(1)) { const o = S.players[h.i]; o.score += PUNTI.furbetto; o.furbi++; last.furbi.push(h.i); }
    vinci(S, g.i, pid, now, rng);
    S.phase = 'steal';
    S.until = now + (S.pairs[pid].special ? T.matchSpecial : T.steal);
  } else {
    me.streak = 0;
    S.phase = 'miss';
    S.until = now + T.miss;
  }
  S.last = last;
}

function chiudiMossa(S, now) {
  const L = S.last;
  if (L.type === 'match') {
    L.picks.forEach((i) => { S.cards[i].gone = true; S.cards[i].by = L.who; });
  } else if (L.type === 'steal') {
    [L.picks[0], L.partner].forEach((i) => { S.cards[i].gone = true; S.cards[i].by = L.thief; });
  }
  S.picks = []; S.guesses = [];
  if (!rimaste(S)) { fine(S); return; }
  if (L.type === 'match') startTurn(S, now);
  else nextTurn(S, now);
}

// ---------- modalità lampo ----------
function chiedi(S, now, rng) {
  const vive = [...new Set(S.cards.filter((c) => !c.gone).map((c) => c.p))];
  const pid = vive[Math.floor(rng() * vive.length)];
  const lati = S.cards.map((c, i) => i).filter((i) => S.cards[i].p === pid);
  // si mostra di solito la figura (lato A) e si cerca l'altra
  const a = lati.find((i) => S.cards[i].s === 0);
  const shown = S.pairs[pid].a === S.pairs[pid].b || rng() < 0.8 ? a : lati.find((i) => i !== a);
  S.q = { pid, shown, partner: lati.find((i) => i !== shown), answers: {}, start: now };
  S.asked++;
  S.phase = 'ask';
  S.until = now + T.ask;
}

function risolviDomanda(S, now) {
  const q = S.q;
  const giusti = Object.entries(q.answers).filter(([, a]) => a.pos === q.partner).sort((x, y) => x[1].t - y[1].t);
  const res = [];
  giusti.forEach(([id], k) => {
    const i = S.players.findIndex((p) => p.id === id);
    const p = S.players[i];
    const pts = PUNTI.lampo + (PUNTI.veloce[k] || 0);
    p.score += pts; p.giuste++;
    if (k === 0) p.veloce++;
    p.streak++; p.best = Math.max(p.best, p.streak);
    res.push({ i, ok: true, pts, rank: k + 1 });
  });
  S.players.forEach((p, i) => {
    if (res.some((r) => r.i === i)) return;
    p.streak = 0;
    const a = q.answers[p.id];
    if (a) res.push({ i, ok: false, pts: 0, pos: a.pos });
  });
  if (giusti.length) {
    const first = S.players.findIndex((p) => p.id === giusti[0][0]);
    S.players[first].pairs.push(q.pid);
  }
  if (!S.learned.includes(q.pid)) S.learned.push(q.pid);
  S.last = { type: 'answer', pid: q.pid, shown: q.shown, partner: q.partner, res, first: res.find((r) => r.rank === 1)?.i ?? -1 };
  S.phase = 'answer';
  S.until = now + T.answer;
}

// ---------- tempo ----------
export function tick(S, now, rng = Math.random) {
  if (S.peek && now >= S.peek.until) S.peek = null;
  switch (S.phase) {
    case 'deal':
      if (now < S.until) return false;
      if (S.settings.mode === 'lampo') { S.phase = 'show'; S.until = now + showMs(rimaste(S)); S.scene++; return true; }
      if (isAway(S, S.turn)) { nextTurn(S, now); return true; }
      startTurn(S, now);
      return true;
    case 'turn': {
      if (isAway(S, S.turn) && S.away.length < S.players.length) {
        // chi non c'è passa il turno (le carte già girate tornano coperte)
        nextTurn(S, now);
        return true;
      }
      if (now < S.until) return false;
      // tempo scaduto: la carta la sceglie il caso
      const lib = coperte(S);
      if (!lib.length) { fine(S); return true; }
      flip(S, lib[Math.floor(rng() * lib.length)], now, rng);
      return true;
    }
    case 'match': case 'miss': case 'steal':
      if (now < S.until) return false;
      chiudiMossa(S, now);
      return true;
    case 'show':
      if (now < S.until) return false;
      chiedi(S, now, rng);
      return true;
    case 'ask': {
      const attivi = S.players.filter((p, i) => !isAway(S, i));
      const tutti = attivi.length > 0 && attivi.every((p) => q(S).answers[p.id]);
      if (!tutti && now < S.until) return false;
      risolviDomanda(S, now);
      return true;
    }
    case 'answer': {
      if (now < S.until) return false;
      const L = S.last;
      [L.shown, L.partner].forEach((i) => { S.cards[i].gone = true; S.cards[i].by = L.first; });
      S.q = null;
      const n = rimaste(S);
      if (!n) { fine(S); return true; }
      if (n >= 4 && S.asked % RIPASSO_OGNI === 0) { S.phase = 'show'; S.ripasso = true; S.until = now + reviewMs(n); return true; }
      S.ripasso = false;
      chiedi(S, now, rng);
      return true;
    }
    default:
      return false;
  }
}
const q = (S) => S.q;

export function act(S, id, a, now, rng = Math.random) {
  const i = S.players.findIndex((p) => p.id === id);
  if (i < 0 || !a) return { error: 'Non sei in partita.' };
  const p = S.players[i];
  const pos = Number(a.pos);
  switch (a.type) {
    case 'level':
      if (S.phase !== 'lobby') return { error: 'La partita è già iniziata.' };
      p.lv = clampLv(a.lv);
      return { ok: true };
    case 'flip':
      if (S.phase !== 'turn') return { error: 'Aspetta un attimo…' };
      if (S.turn !== i) return { error: 'Non è il tuo turno.' };
      if (!coperta(S, pos)) return { error: 'Scegli una carta coperta.' };
      flip(S, pos, now, rng);
      return { ok: true };
    case 'guess':
      if (S.phase !== 'turn' || S.picks.length !== 1) return { error: 'Puoi indovinare solo dopo la prima carta.' };
      if (S.turn === i) return { error: 'Tocca a te: gira la seconda carta!' };
      if (S.guesses.some((g) => g.i === i)) return { error: 'Hai già scelto!' };
      if (!coperta(S, pos)) return { error: 'Scegli una carta coperta.' };
      S.guesses.push({ i, pos, t: now });
      return { ok: true };
    case 'answer':
      if (S.phase !== 'ask') return { error: 'Aspetta la domanda!' };
      if (S.q.answers[id]) return { error: 'Hai già risposto!' };
      if (!coperta(S, pos)) return { error: 'Scegli una carta coperta.' };
      S.q.answers[id] = { pos, t: now - S.q.start };
      return { ok: true };
    default:
      return { error: 'Mossa sconosciuta.' };
  }
}

export function hostControl(S, what, now, rng = Math.random) {
  if (what === 'skip') {
    if (['deal', 'match', 'miss', 'steal', 'show', 'answer', 'ask'].includes(S.phase)) { S.until = now; tick(S, now, rng); return true; }
    if (S.phase === 'turn') { S.picks = []; nextTurn(S, now); return true; }
  }
  if (what === 'end' && S.phase !== 'lobby') { fine(S); return true; }
  return false;
}

// ---------- viste ----------
// cosa si vede di una carta: la faccia solo se è scoperta
function visibile(S, i) {
  const c = S.cards[i];
  if (c.gone) return true;
  if (S.picks.includes(i)) return true;
  const ph = S.phase;
  if (ph === 'show') return true;
  if (ph === 'steal' && S.last && i === S.last.partner) return true;
  if ((ph === 'ask' || ph === 'answer') && S.q && i === S.q.shown) return true;
  if (ph === 'answer' && S.last && i === S.last.partner) return true;
  return false;
}
const faccia = (S, c) => (c.s === 0 ? S.pairs[c.p].a : S.pairs[c.p].b);
export const coppiaPubblica = (S, pid) => {
  const p = S.pairs[pid];
  return p && { a: p.a, b: p.b, fatto: p.fatto, deck: p.deck, special: p.special || null, lv: p.lv };
};

export function publicView(S, now) {
  const left = S.until ? Math.max(0, Math.ceil((S.until - now) / 1000)) : null;
  const v = {
    phase: S.phase,
    scene: S.scene,
    settings: S.settings,
    players: S.players.map((p, i) => ({
      name: p.name, lv: p.lv, score: p.score, pairs: p.pairs.length, streak: p.streak, best: p.best,
      furbi: p.furbi, rubate: p.rubate, giuste: p.giuste, veloce: p.veloce, away: isAway(S, i),
    })),
    left,
  };
  if (S.phase === 'lobby') return v;
  Object.assign(v, {
    cols: S.cols, rows: S.rows,
    cards: S.cards.map((c, i) => (visibile(S, i) ? { gone: c.gone, by: c.by, f: faccia(S, c), pid: c.p, d: S.pairs[c.p].deck } : { gone: false, by: -1 })),
    turn: S.turn,
    picks: [...S.picks],
    guessers: S.guesses.map((g) => g.i),
    last: S.last ? { ...S.last, pair: coppiaPubblica(S, S.last.pid) } : null,
    q: S.q ? { shown: S.q.shown, answered: Object.keys(S.q.answers).map((id) => S.players.findIndex((p) => p.id === id)), n: S.asked } : null,
    ripasso: !!S.ripasso,
    fx: S.fx,
    peekWho: S.peek ? S.players.findIndex((p) => p.id === S.peek.id) : -1,
    remaining: rimaste(S) / 2,
    total: S.pairs.length,
    learned: S.phase === 'end' ? S.learned.map((pid) => coppiaPubblica(S, pid)) : S.learned.length,
  });
  return v;
}

export function privateView(S, id, now) {
  const i = S.players.findIndex((p) => p.id === id);
  if (i < 0) return { i: -1 };
  const p = S.players[i];
  const me = { i, lv: p.lv };
  if (S.phase === 'turn') {
    me.myTurn = S.turn === i;
    const g = S.guesses.find((x) => x.i === i);
    me.guess = g ? g.pos : -1;
  }
  if (S.phase === 'ask' && S.q) me.answer = S.q.answers[id]?.pos ?? -1;
  if (S.peek && S.peek.id === id && now < S.peek.until) {
    me.peek = { cards: S.peek.cards.map((pos) => ({ pos, f: faccia(S, S.cards[pos]) })), left: S.peek.until - now };
  }
  return me;
}
