// Motore delle regole. Lo stato è un oggetto semplice (serializzabile in JSON),
// così la TV può salvarlo e riprendere la partita dopo un ricaricamento.
import { layoutPhrase, baseLetter, isVowel, normalizeAnswer } from './board.js';
import { WHEEL } from './wheel.js';

export const VOWEL_COST = 250;
export const FAST_PRIZE = 1000;
export const MIN_WIN = 500;
export const MYSTERY_PRIZE = 5000;
export const MAX_PLAYERS = 4;
export const ROUNDS = 3;

const rand = (rng, n) => Math.floor(rng() * n);

export function createGame() {
  return {
    phase: 'lobby', // lobby | play | mancheEnd | end
    players: [], // { id, name, manche, game }
    round: 0,
    mancheInRound: 0,
    mancheCount: 0, // manche giocate in totale
    firstStarter: 0,
    turn: 0,
    step: null, // choose | spinning | consonant | mystery | fastPick | fastSolve
    wedge: null,
    spinId: 0,
    pendingCount: 0,
    mysteryActive: false,
    mysteryCards: [],
    puzzle: null, // { text, category, cells, revealed: bool[] }
    called: [],
    failStreak: 0,
    usedPhrases: [],
    message: null, // { text, kind }
    lastWrong: null, // { player, text }
    winner: null, // giocatore che ha indovinato la manche
    typing: false,
    seq: 0,
    level: 2, // difficoltà delle frasi, da 1 a 5 (numero con la virgola)
    adaptive: true, // se true la difficoltà si adatta alla bravura dei giocatori
    levelNote: null, // spiegazione dell'ultimo cambio di difficoltà
  };
}

// Tipo del round corrente. Con il round veloce attivo: veloce, classico, classico.
// Senza: tre round classici. Gli spicchi Mistero valgono sempre nell'ultimo round.
export const roundType = (s) => (s.round === 1 && s.fastRound !== false ? 'fast' : 'classic');

export function addPlayer(s, id, name) {
  const existing = s.players.find((p) => p.id === id);
  if (existing) { existing.name = name || existing.name; return existing; }
  if (s.phase !== 'lobby') return null;
  if (s.players.length >= MAX_PLAYERS) return null;
  const p = { id, name: (name || 'Giocatore').slice(0, 16), manche: 0, game: 0, solved: 0, fracSum: 0 };
  s.players.push(p);
  return p;
}

export function removePlayer(s, id) {
  if (s.phase !== 'lobby') return;
  s.players = s.players.filter((p) => p.id !== id);
}

function msg(s, text, kind = 'info') {
  s.message = { text, kind };
  s.seq++;
}

export const MIN_LEVEL = 1;
export const MAX_LEVEL = 5;

// Sceglie una frase non ancora uscita, del livello più vicino a quello attuale.
function pickPhrase(s, phrases, rng) {
  let pool = phrases.filter((p) => !s.usedPhrases.includes(p.text));
  if (!pool.length) { s.usedPhrases = []; pool = phrases; }
  const target = Math.round(s.level ?? 2);
  for (let d = 0; d <= MAX_LEVEL; d++) {
    const sub = pool.filter((p) => Math.abs((p.level || 3) - target) === d);
    if (sub.length) {
      const p = sub[rand(rng, sub.length)];
      s.usedPhrases.push(p.text);
      return p;
    }
  }
  const p = pool[rand(rng, pool.length)];
  s.usedPhrases.push(p.text);
  return p;
}

// Quota di lettere già scoperte sul tabellone (0..1).
function revealedFraction(s) {
  let tot = 0;
  let rev = 0;
  s.puzzle.cells.forEach((c, i) => {
    if (c.ch && baseLetter(c.ch)) { tot++; if (s.puzzle.revealed[i]) rev++; }
  });
  return tot ? rev / tot : 1;
}

// Adatta la difficoltà: se si indovina con poche lettere scoperte la frase era
// troppo facile e il livello sale; se serve quasi tutto (o nessuno indovina) scende.
// frac = lettere scoperte al momento della soluzione; null = nessuno ha indovinato.
export function adaptLevel(s, frac, fast) {
  s.levelNote = null;
  if (s.adaptive === false) return 0;
  let delta;
  if (frac === null) delta = -1;
  else if (fast) delta = frac < 0.2 ? 1 : frac < 0.35 ? 0.5 : frac <= 0.6 ? 0 : frac <= 0.8 ? -0.5 : -1;
  else delta = frac < 0.35 ? 1 : frac < 0.5 ? 0.5 : frac <= 0.75 ? 0 : frac <= 0.9 ? -0.5 : -1;
  const before = Math.round(s.level);
  s.level = Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, s.level + delta));
  const after = Math.round(s.level);
  if (after > before) s.levelNote = { dir: 1, text: `Troppo facile per voi! La difficoltà sale al livello ${after}.` };
  else if (after < before) s.levelNote = { dir: -1, text: `Questa era tosta: la difficoltà scende al livello ${after}.` };
  return delta;
}

export function startGame(s, phrases, rng = Math.random, { fastRound = true } = {}) {
  if (s.players.length < 2) return false;
  s.fastRound = fastRound;
  s.players.forEach((p) => { p.manche = 0; p.game = 0; p.solved = 0; p.fracSum = 0; });
  s.round = 1;
  s.mancheInRound = 0;
  s.mancheCount = 0;
  s.firstStarter = rand(rng, s.players.length);
  startManche(s, phrases, rng);
  return true;
}

function startManche(s, phrases, rng) {
  const p = pickPhrase(s, phrases, rng);
  const cells = layoutPhrase(p.text);
  s.puzzle = {
    text: p.text.toUpperCase(),
    category: p.category,
    level: p.level || 3,
    cells,
    // la punteggiatura (apostrofi, ecc.) è visibile da subito
    revealed: cells.map((c) => c.ch !== null && baseLetter(c.ch) === null),
  };
  s.called = [];
  s.failStreak = 0;
  s.wedge = null;
  s.winner = null;
  s.lastWrong = null;
  s.typing = false;
  s.phase = 'play';
  if (s.round === ROUNDS && s.mancheInRound === 0) {
    s.mysteryActive = true;
    s.mysteryCards = rng() < 0.5 ? ['5000', 'BANCAROTTA'] : ['BANCAROTTA', '5000'];
  }
  if (s.round !== ROUNDS) s.mysteryActive = false;
  s.players.forEach((pl) => { pl.manche = 0; });
  s.turn = (s.firstStarter + s.mancheCount) % s.players.length;
  s.step = roundType(s) === 'fast' ? 'fastPick' : 'choose';
  const n = s.players.length;
  const label = roundType(s) === 'fast' ? 'ROUND VELOCE' : 'ROUND CLASSICO';
  msg(s, `Round ${s.round} · ${label} · Manche ${s.mancheInRound + 1} di ${n}. Tocca a ${s.players[s.turn].name}!`, 'big');
}

// Prossima manche (chiamata dalla TV dopo aver mostrato la soluzione).
export function nextManche(s, phrases, rng = Math.random) {
  if (s.phase !== 'mancheEnd') return;
  s.mancheCount++;
  s.mancheInRound++;
  if (s.mancheInRound >= s.players.length) {
    s.round++;
    s.mancheInRound = 0;
  }
  if (s.round > ROUNDS) {
    s.phase = 'end';
    s.step = null;
    const best = Math.max(...s.players.map((p) => p.game));
    const w = s.players.filter((p) => p.game === best).map((p) => p.name);
    msg(s, w.length > 1 ? `Pareggio tra ${w.join(' e ')}!` : `Vince ${w[0]}!`, 'win');
    return;
  }
  startManche(s, phrases, rng);
}

// ---- utilità sulla frase ----
function hiddenLetters(s) {
  const set = new Set();
  s.puzzle.cells.forEach((c, i) => {
    if (c.ch && !s.puzzle.revealed[i]) { const b = baseLetter(c.ch); if (b) set.add(b); }
  });
  return set;
}
export function consonantsLeft(s) { return [...hiddenLetters(s)].some((l) => !isVowel(l)); }
export function vowelsLeft(s) { return [...hiddenLetters(s)].some((l) => isVowel(l)); }

function revealLetter(s, letter) {
  let n = 0;
  s.puzzle.cells.forEach((c, i) => {
    if (c.ch && baseLetter(c.ch) === letter && !s.puzzle.revealed[i]) { s.puzzle.revealed[i] = true; n++; }
  });
  return n;
}

function passHand(s, why) {
  s.turn = (s.turn + 1) % s.players.length;
  s.step = roundType(s) === 'fast' ? 'fastPick' : 'choose';
  s.wedge = s.step === 'choose' ? s.wedge : null;
  s.typing = false;
  msg(s, `${why} Tocca a ${s.players[s.turn].name}.`, 'bad');
}

function endMancheWon(s, idx) {
  const p = s.players[idx];
  let won;
  if (roundType(s) === 'fast') {
    won = FAST_PRIZE;
    p.game += won;
  } else {
    won = Math.max(p.manche, MIN_WIN);
    p.game += won;
  }
  const frac = revealedFraction(s);
  p.solved = (p.solved || 0) + 1;
  p.fracSum = (p.fracSum || 0) + frac;
  adaptLevel(s, frac, roundType(s) === 'fast');
  s.players.forEach((pl) => { pl.manche = 0; });
  s.puzzle.revealed = s.puzzle.revealed.map((_, i) => s.puzzle.cells[i].ch !== null);
  s.phase = 'mancheEnd';
  s.step = null;
  s.winner = idx;
  s.typing = false;
  s.lastWrong = null;
  msg(s, `${p.name} indovina e guadagna ${won.toLocaleString('it-IT')} €!`, 'win');
}

// La TV può accettare una soluzione segnata come sbagliata (es. errore di battitura).
export function acceptLastWrong(s) {
  if (!s.lastWrong || s.phase !== 'play') return;
  endMancheWon(s, s.lastWrong.player);
}

function mustSolve(s, idx) {
  const p = s.players[idx];
  return roundType(s) === 'classic' && !consonantsLeft(s) && (p.manche < VOWEL_COST || !vowelsLeft(s));
}

// ---- azioni dei giocatori ----
// action: { type: 'spin' | 'consonant' | 'vowel' | 'solve' | 'pick' | 'pass' | 'mystery' | 'typing', ... }
// Restituisce un evento per la TV (es. { spin: wedgeIndex }) oppure null/{error}.
export function act(s, idx, action, rng = Math.random) {
  if (s.phase !== 'play') return { error: 'La manche non è in corso' };
  if (idx !== s.turn) return { error: 'Non è il tuo turno' };
  const p = s.players[idx];
  const t = action.type;

  if (t === 'typing') { s.typing = !!action.on; s.seq++; return null; }

  if (t === 'solve') {
    if (!['choose', 'fastSolve', 'fastPick'].includes(s.step)) return { error: 'Non puoi dare la soluzione adesso' };
    if (s.step === 'fastPick' && hiddenLetters(s).size) return { error: 'Prima scegli una casella' };
    const ok = normalizeAnswer(action.text) === normalizeAnswer(s.puzzle.text);
    if (ok) { endMancheWon(s, idx); return { solved: true }; }
    s.lastWrong = { player: idx, text: (action.text || '').toUpperCase().slice(0, 80) };
    if (roundType(s) === 'classic' && mustSolve(s, idx)) {
      s.failStreak++;
      if (s.failStreak >= s.players.length) {
        adaptLevel(s, null, false);
        s.players.forEach((pl) => { pl.manche = 0; });
        s.puzzle.revealed = s.puzzle.revealed.map((_, i) => s.puzzle.cells[i].ch !== null);
        s.phase = 'mancheEnd';
        s.step = null;
        s.winner = null;
        s.lastWrong = null;
        msg(s, 'Nessuno ha indovinato: la manche finisce e tutti perdono il montepremi manche.', 'bad');
        return { solved: false };
      }
    }
    passHand(s, `«${s.lastWrong.text}» è sbagliata.`);
    return { solved: false };
  }

  // ---------- ROUND VELOCE ----------
  if (roundType(s) === 'fast') {
    if (t === 'pick') {
      if (s.step !== 'fastPick') return { error: 'Hai già scelto la casella' };
      const i = s.puzzle.cells.findIndex((c) => c.num === Number(action.num));
      if (i < 0 || !s.puzzle.cells[i].ch || s.puzzle.revealed[i]) return { error: 'Casella non valida' };
      s.puzzle.revealed[i] = true;
      s.step = 'fastSolve';
      s.lastWrong = null;
      msg(s, `Casella ${action.num}: «${s.puzzle.cells[i].ch}». ${p.name}, vuoi dare la soluzione?`);
      return { reveal: [i] };
    }
    if (t === 'pass') {
      if (s.step !== 'fastSolve' && !(s.step === 'fastPick' && !hiddenLetters(s).size)) return { error: 'Prima scegli una casella' };
      passHand(s, `${p.name} passa.`);
      return null;
    }
    return { error: 'Azione non valida nel round veloce' };
  }

  // ---------- ROUND CLASSICO ----------
  if (t === 'spin') {
    if (s.step !== 'choose') return { error: 'Non puoi girare adesso' };
    if (!consonantsLeft(s)) return { error: 'Le consonanti sono finite: compra una vocale o dai la soluzione' };
    s.wedge = rand(rng, 24);
    s.step = 'spinning';
    s.spinId++;
    s.failStreak = 0;
    s.lastWrong = null;
    msg(s, `${p.name} gira la ruota...`);
    return { spin: s.wedge, spinId: s.spinId };
  }

  if (t === 'vowel') {
    if (s.step !== 'choose') return { error: 'Non puoi comprare una vocale adesso' };
    const L = String(action.letter || '').toUpperCase();
    if (!isVowel(L)) return { error: 'Non è una vocale' };
    if (p.manche < VOWEL_COST) return { error: `Servono almeno ${VOWEL_COST} € nel montepremi manche` };
    if (!vowelsLeft(s)) return { error: 'Non ci sono più vocali da scoprire' };
    p.manche -= VOWEL_COST;
    s.failStreak = 0;
    s.lastWrong = null;
    if (s.called.includes(L)) { passHand(s, `La ${L} era già stata chiamata!`); return null; }
    s.called.push(L);
    const n = revealLetter(s, L);
    if (n === 0) { passHand(s, `Nessuna ${L}.`); return { letter: L, count: 0 }; }
    msg(s, n === 1 ? `C'è una ${L}!` : `Ci sono ${n} ${L}!`, 'good');
    return { letter: L, count: n };
  }

  if (t === 'consonant') {
    if (s.step !== 'consonant') return { error: 'Prima gira la ruota' };
    const L = String(action.letter || '').toUpperCase();
    if (!/^[A-Z]$/.test(L) || isVowel(L)) return { error: 'Non è una consonante' };
    if (s.called.includes(L)) { s.step = 'choose'; passHand(s, `La ${L} era già stata chiamata!`); return null; }
    s.called.push(L);
    const n = revealLetter(s, L);
    if (n === 0) { s.step = 'choose'; passHand(s, `Nessuna ${L}.`); return { letter: L, count: 0 }; }
    const w = WHEEL[s.wedge];
    if (w.mystery && s.mysteryActive) {
      s.step = 'mystery';
      s.pendingCount = n;
      msg(s, `${n === 1 ? "C'è una" : `Ci sono ${n}`} ${L}! Spicchio MISTERO: ${n * w.v} € oppure scopri la carta?`, 'good');
      return { letter: L, count: n };
    }
    p.manche += w.v * n;
    s.step = 'choose';
    msg(s, `${n === 1 ? "C'è una" : `Ci sono ${n}`} ${L}! +${(w.v * n).toLocaleString('it-IT')} €`, 'good');
    return { letter: L, count: n };
  }

  if (t === 'mystery') {
    if (s.step !== 'mystery') return { error: 'Non ora' };
    const w = WHEEL[s.wedge];
    if (action.choice === 'take') {
      const g = w.v * s.pendingCount;
      p.manche += g;
      s.step = 'choose';
      msg(s, `${p.name} prende ${g} €.`, 'good');
      return null;
    }
    const card = s.mysteryCards[rand(rng, 2)];
    s.mysteryActive = false;
    if (card === '5000') {
      p.manche += MYSTERY_PRIZE;
      s.step = 'choose';
      msg(s, `MISTERO: ${MYSTERY_PRIZE.toLocaleString('it-IT')} €! Fantastico!`, 'win');
      return { mystery: '5000' };
    }
    p.manche = 0;
    s.step = 'choose';
    passHand(s, 'MISTERO: BANCAROTTA!');
    return { mystery: 'BANCAROTTA' };
  }

  return { error: 'Azione non valida' };
}

// Chiamata dalla TV quando l'animazione della ruota è finita.
export function spinDone(s, spinId) {
  if (s.phase !== 'play' || s.step !== 'spinning' || spinId !== s.spinId) return;
  const w = WHEEL[s.wedge];
  const p = s.players[s.turn];
  if (w.t === 'PASSA') { s.step = 'choose'; passHand(s, 'PASSA!'); return; }
  if (w.t === 'BANCAROTTA') { p.manche = 0; s.step = 'choose'; passHand(s, 'BANCAROTTA!'); return; }
  s.step = 'consonant';
  const label = w.mystery && s.mysteryActive ? `MISTERO (${w.v} €)` : `${w.v.toLocaleString('it-IT')} €`;
  msg(s, `${label}! ${p.name}, scegli una consonante.`);
}

// Vista pubblica (senza la soluzione) da inviare ai telefoni.
export function publicView(s) {
  const pz = s.puzzle;
  const showAll = s.phase === 'mancheEnd' || s.phase === 'end';
  return {
    phase: s.phase,
    players: s.players.map((p) => ({ id: p.id, name: p.name, manche: p.manche, game: p.game })),
    round: s.round,
    roundType: s.round ? roundType(s) : null,
    fastRound: s.fastRound !== false,
    level: Math.round(s.level ?? 2),
    adaptive: s.adaptive !== false,
    levelNote: s.phase === 'mancheEnd' ? s.levelNote : null,
    stats: s.players.map((p) => ({ solved: p.solved || 0, avg: p.solved ? Math.round((100 * p.fracSum) / p.solved) : null })),
    mancheInRound: s.mancheInRound,
    turn: s.turn,
    step: s.step,
    wedge: s.wedge,
    mysteryActive: s.mysteryActive,
    message: s.message,
    called: s.called,
    typing: s.typing,
    winner: s.winner,
    lastWrong: s.lastWrong,
    consonantsLeft: pz && s.phase === 'play' ? consonantsLeft(s) : false,
    vowelsLeft: pz && s.phase === 'play' ? vowelsLeft(s) : false,
    pendingCount: s.pendingCount,
    puzzle: pz && {
      category: pz.category,
      cells: pz.cells.map((c, i) => ({
        num: c.num, row: c.row, col: c.col,
        used: c.ch !== null,
        ch: c.ch !== null && (pz.revealed[i] || showAll) ? c.ch : null,
      })),
      solution: showAll ? pz.text : null,
    },
    seq: s.seq,
  };
}
