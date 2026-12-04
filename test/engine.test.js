// Simulazioni casuali di partite intere: verifica che il gioco arrivi sempre alla fine
// e che le regole principali siano rispettate.
import assert from 'node:assert/strict';
import { createGame, addPlayer, startGame, act, spinDone, nextManche, publicView, adaptLevel, VOWEL_COST } from '../js/engine.js';
import { DEFAULT_PHRASES } from '../js/phrases.js';
import { CONSONANTS, VOWEL_LIST } from '../js/board.js';

function mulberry(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function play(seed, nPlayers) {
  const rng = mulberry(seed);
  const s = createGame();
  for (let i = 0; i < nPlayers; i++) addPlayer(s, 'p' + i, 'P' + i);
  assert.ok(startGame(s, DEFAULT_PHRASES, rng));
  let guard = 0;
  while (s.phase !== 'end') {
    assert.ok(guard++ < 20000, 'partita bloccata');
    if (s.phase === 'mancheEnd') { nextManche(s, DEFAULT_PHRASES, rng); continue; }
    const v = publicView(s);
    assert.equal(v.puzzle.solution, null, 'la soluzione non deve trapelare');
    const me = s.players[s.turn];
    const r = rng();
    const solveChance = v.puzzle.cells.filter((c) => c.used && !c.ch).length < 4 ? 0.6 : 0.03;
    if (s.step === 'fastPick') {
      const hidden = v.puzzle.cells.filter((c) => c.used && !c.ch);
      if (!hidden.length) { act(s, s.turn, { type: 'solve', text: s.puzzle.text }); continue; }
      const res = act(s, s.turn, { type: 'pick', num: hidden[Math.floor(rng() * hidden.length)].num });
      assert.ok(!res?.error, res?.error);
    } else if (s.step === 'fastSolve') {
      if (r < solveChance) act(s, s.turn, { type: 'solve', text: s.puzzle.text });
      else if (r < 0.5) act(s, s.turn, { type: 'solve', text: 'SBAGLIATO' });
      else act(s, s.turn, { type: 'pass' });
    } else if (s.step === 'choose') {
      const canVowel = me.manche >= VOWEL_COST && v.vowelsLeft;
      if (r < solveChance) act(s, s.turn, { type: 'solve', text: r < solveChance / 2 ? s.puzzle.text.toLowerCase() : 'NO' });
      else if (canVowel && r < 0.4) {
        const before = me.manche;
        act(s, s.turn, { type: 'vowel', letter: VOWEL_LIST.filter((l) => !s.called.includes(l))[0] || 'A' });
        assert.equal(me.manche, before - VOWEL_COST);
      } else if (v.consonantsLeft) {
        const res = act(s, s.turn, { type: 'spin' }, rng);
        assert.ok(!res.error, res.error);
        spinDone(s, res.spinId);
      } else act(s, s.turn, { type: 'solve', text: rng() < 0.3 ? s.puzzle.text : 'NO' });
    } else if (s.step === 'consonant') {
      const left = CONSONANTS.filter((l) => !s.called.includes(l));
      act(s, s.turn, { type: 'consonant', letter: left[Math.floor(rng() * left.length)] });
    } else if (s.step === 'mystery') {
      act(s, s.turn, { type: 'mystery', choice: rng() < 0.5 ? 'take' : 'flip' }, rng);
    } else assert.fail('step inatteso ' + s.step);
    s.players.forEach((p) => assert.ok(p.manche >= 0));
  }
  assert.equal(s.mancheCount, 3 * nPlayers);
  return s;
}

for (let seed = 1; seed <= 300; seed++) play(seed, 2 + (seed % 3));

// Regole puntuali
{
  const s = createGame();
  addPlayer(s, 'a', 'Anna'); addPlayer(s, 'b', 'Bruno'); addPlayer(s, 'c', 'Carla');
  startGame(s, [{ category: 'TEST', text: 'TORTA TATA' }], () => 0);
  assert.equal(s.round, 1); assert.equal(s.step, 'fastPick');
  // round veloce: indovina subito dopo una casella
  const num = s.puzzle.cells.find((c) => c.ch).num;
  act(s, 0, { type: 'pick', num });
  act(s, 0, { type: 'solve', text: 'torta tatà' });
  assert.equal(s.players[0].game, 1000);
  // passo al round classico
  while (s.round === 1) { nextManche(s, [{ category: 'TEST', text: 'TORTA TATA' }], () => 0); if (s.round === 1) { s.phase = 'mancheEnd'; } }
  assert.equal(s.step, 'choose');
  const t = s.turn;
  // gira: forziamo uno spicchio da 300 € (indice 1)
  s.wedge = 1; s.step = 'spinning'; s.spinId++; spinDone(s, s.spinId);
  act(s, t, { type: 'consonant', letter: 'T' });
  assert.equal(s.players[t].manche, 300 * 4);
  act(s, t, { type: 'vowel', letter: 'A' });
  assert.equal(s.players[t].manche, 1200 - 250);
  // lettera già chiamata = errore
  s.step = 'spinning'; s.spinId++; spinDone(s, s.spinId);
  act(s, t, { type: 'consonant', letter: 'T' });
  assert.notEqual(s.turn, t);
  // soluzione con meno di 500 € -> minimo 500
  const u = s.turn;
  act(s, u, { type: 'solve', text: 'TORTA TATA' });
  assert.equal(s.players[u].game, 500 + (u === 0 ? 1000 : 0));
  assert.equal(s.players[t].manche, 0);
}
// Difficoltà adattiva
{
  const s = createGame();
  assert.equal(s.level, 2);
  adaptLevel(s, 0.2, false); // indovinata con pochissime lettere: troppo facile
  assert.equal(s.level, 3);
  assert.equal(s.levelNote.dir, 1);
  adaptLevel(s, 0.6, false); // giusta: resta
  assert.equal(s.level, 3);
  adaptLevel(s, null, false); // nessuno indovina: scende
  assert.equal(s.level, 2);
  for (let i = 0; i < 10; i++) adaptLevel(s, 0.1, false);
  assert.equal(s.level, 5); // non supera il massimo
  s.adaptive = false;
  adaptLevel(s, null, false);
  assert.equal(s.level, 5); // livello fisso se l'adattamento è spento
  // la scelta della frase rispetta il livello
  const pool = [1, 2, 3, 4, 5].flatMap((lv) => [0, 1, 2].map((k) => ({ category: 'T', text: `FRASE ${lv} N${k}`, level: lv })));
  const g = createGame(); addPlayer(g, 'a', 'A'); addPlayer(g, 'b', 'B');
  g.level = 4; startGame(g, pool);
  assert.equal(g.puzzle.level, 4);
  g.level = 1; g.phase = 'mancheEnd'; nextManche(g, pool);
  assert.equal(g.puzzle.level, 1);
}
console.log('Tutti i test superati.');
