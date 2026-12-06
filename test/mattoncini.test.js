// Regole di Mastro Mattoncino: confronto delle costruzioni, gruppi per livello e partite simulate.
import assert from 'node:assert/strict';
import * as E from '../mattoncini/js/engine.js';
import { MODELLI, LETTERE } from '../mattoncini/js/modelli.js';

function mulberry(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- i modelli sono costruibili: ogni mattoncino tocca terra o un altro mattoncino ----
for (const m of MODELLI) {
  const keys = new Set(m.cells.map(([x, y, z]) => `${x},${y},${z}`));
  const ok = new Set();
  const queue = m.cells.filter((c) => c[2] === 0).map(([x, y, z]) => `${x},${y},${z}`);
  queue.forEach((k) => ok.add(k));
  while (queue.length) {
    const [x, y, z] = queue.pop().split(',').map(Number);
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const k = `${x + dx},${y + dy},${z + dz}`;
      if (keys.has(k) && !ok.has(k)) { ok.add(k); queue.push(k); }
    }
  }
  assert.equal(ok.size, keys.size, `il modello ${m.id} ha mattoncini sospesi nel vuoto`);
  assert.ok(m.cells.every((c) => LETTERE.includes(c[3])), `colore sconosciuto in ${m.id}`);
  assert.ok(m.lv >= 1 && m.lv <= 5);
  const pl = E.plateFor(m);
  assert.ok(m.w <= pl.size && m.d <= pl.size && m.h <= pl.height, `${m.id} non sta sulla tavoletta`);
}
assert.equal(new Set(MODELLI.map((m) => m.id)).size, MODELLI.length, 'id dei modelli ripetuti');
for (let lv = 1; lv <= 5; lv++) assert.ok(MODELLI.filter((m) => m.lv === lv).length >= 5, `pochi modelli di livello ${lv}`);

// ---- confronto ----
const razzo = MODELLI.find((m) => m.id === 'razzo').cells;
assert.equal(E.compare(razzo, razzo).acc, 1);
// spostato sulla tavoletta: va bene lo stesso
assert.equal(E.compare(razzo, razzo.map(([x, y, z, c]) => [x + 3, y + 2, z, c])).acc, 1);
// ruotato di 90°: va bene lo stesso
const anatra = MODELLI.find((m) => m.id === 'anatra').cells;
assert.equal(E.compare(anatra, anatra.map(([x, y, z, c]) => [5 - y, x, z, c])).acc, 1);
// specchiato: non è lo stesso
assert.ok(E.compare(anatra, anatra.map(([x, y, z, c]) => [5 - x, y, z, c])).acc < 1);
// un colore sbagliato vale mezzo
const sbagliato = razzo.map((c, i) => (i === 0 ? [c[0], c[1], c[2], 'b'] : c));
assert.equal(E.compare(razzo, sbagliato).acc, Math.round(((razzo.length - 0.5) / razzo.length) * 1000) / 1000);
// mattoncini in più tolgono precisione
assert.ok(E.compare(razzo, [...razzo, [9, 9, 0, 'r']]).acc < 1);
assert.equal(E.compare(razzo, []).acc, 0);
// metà modello: circa metà precisione
const meta = E.compare(razzo, razzo.slice(0, 5));
assert.ok(meta.acc > 0.5 && meta.acc < 0.6);

// ---- punti ----
assert.equal(E.points({ acc: 1, timeFrac: 1, peeks: 0, finale: false }).total, 1750);
assert.equal(E.points({ acc: 1, timeFrac: 1, peeks: 0, finale: true }).total, 3500);
assert.equal(E.points({ acc: 0.5, timeFrac: 1, peeks: 0, finale: false }).speed, 0, 'niente bonus velocità se il lavoro è fatto male');
assert.ok(E.points({ acc: 1, timeFrac: 0, peeks: 2, finale: false }).base < 1000);

// ---- gruppi ----
const pl = (lvs) => lvs.map((lv, i) => ({ id: 'p' + i, lv }));
assert.equal(E.makeGroups(pl([2, 2, 2]), false).length, 1);
assert.equal(E.makeGroups(pl([1, 3, 5]), false).length, 3);
const g4 = E.makeGroups(pl([1, 2, 4, 5]), false);
assert.equal(g4.length, 3);
assert.equal(g4.flatMap((g) => g.ids).length, 4);
const g5 = E.makeGroups(pl([1, 2, 3, 4, 5, 5]), false);
assert.ok(g5.length <= E.MAX_GROUPS);
assert.deepEqual(E.makeGroups(pl([1, 5]), true).map((g) => g.lv), [3]);

// ---- tipi di round ----
const tipi = (n, memory) => { const s = E.createGame({ rounds: n, memory }); return Array.from({ length: n }, (_, i) => E.roundType(s, i + 1)); };
assert.deepEqual(tipi(6, true), ['copia', 'copia', 'memoria', 'copia', 'memoria', 'finale']);
assert.ok(!tipi(8, false).includes('memoria'));

// ---- partite simulate ----
function play(seed, n, settings) {
  const rng = mulberry(seed);
  const s = E.createGame(settings);
  for (let i = 0; i < n; i++) E.addPlayer(s, 'p' + i, 'P' + i, 1 + (i % 5));
  assert.equal(E.addPlayer(s, 'tardi', 'Tardi') === null, n >= E.MAX_PLAYERS);
  let now = 1_000_000;
  assert.ok(E.startGame(s, MODELLI, LETTERE, now, rng));
  assert.equal(E.addPlayer(s, 'xx', 'Ritardatario'), null, 'a partita iniziata non si entra');
  let guard = 0;
  const phases = new Set();
  const used = [];
  while (s.phase !== 'end') {
    assert.ok(guard++ < 5000, 'partita bloccata in ' + s.phase);
    phases.add(s.phase);
    const pub = E.publicView(s, now);
    JSON.stringify(pub);
    if (s.phase === 'build') {
      if (!used.includes(s.round.n)) { used.push(s.round.n); assert.ok(s.round.groups.length <= E.MAX_GROUPS); }
      s.players.forEach((p, i) => {
        const me = E.privateView(s, p.id, now);
        assert.ok(me.plate && me.palette.length);
        if (p.done || rng() < 0.5) return;
        const target = s.round.groups[me.group].model.cells;
        // alcuni copiano bene, altri a metà, altri a caso
        const kind = (i + s.round.n) % 3;
        let cells = kind === 0 ? target.map(([x, y, z, c]) => [x + 1, y + 1, z, c])
          : kind === 1 ? target.slice(0, Math.ceil(target.length / 2)).map(([x, y, z]) => [x, y, z, me.palette[0]])
            : [[0, 0, 0, me.palette[0]], [99, 0, 0, 'r'], [0, 0, 0, me.palette[0]]];
        cells = cells.filter((c) => c[0] < me.plate.size && c[1] < me.plate.size);
        if (s.round.type === 'memoria' && rng() < 0.3) E.act(s, p.id, { type: 'peek' }, now);
        assert.equal(E.act(s, p.id, { type: rng() < 0.6 ? 'done' : 'build', cells }, now), null);
      });
    }
    now += 1000 + Math.floor(rng() * 4000);
    E.tick(s, now, rng);
  }
  assert.equal(s.roundN, s.settings.rounds);
  ['intro', 'build', 'reveal', 'scores'].forEach((ph) => assert.ok(phases.has(ph), 'fase mai vista: ' + ph));
  if (s.settings.memory && s.settings.rounds >= 3) assert.ok(phases.has('memorize'));
  s.players.forEach((p) => {
    assert.equal(p.history.length, s.settings.rounds);
    assert.equal(p.score, p.history.reduce((a, h) => a + h.total, 0));
    assert.ok(p.lv >= 1 && p.lv <= 5);
  });
  // chi copia perfettamente tende a salire di livello, chi sbaglia a scendere
  return s;
}
for (let seed = 1; seed <= 40; seed++) play(seed, 2 + (seed % 7), { rounds: 3 + (seed % 6), same: seed % 4 === 0, memory: seed % 3 !== 0 });

// ---- fine anticipata e livello adattivo ----
{
  const s = E.createGame({ rounds: 2, memory: false });
  E.addPlayer(s, 'a', 'Anna', 2); E.addPlayer(s, 'b', 'Bruno', 2);
  let now = 0;
  E.startGame(s, MODELLI, LETTERE, now, mulberry(5));
  now += E.INTRO_TIME; E.tick(s, now);
  assert.equal(s.phase, 'build');
  const t = s.round.groups[0].model.cells;
  // nel livello si costruisce subito e perfetto: si sale
  assert.equal(E.act(s, 'a', { type: 'done', cells: t }, now + 2000), null);
  assert.ok(E.act(s, 'a', { type: 'build', cells: [] }, now + 2500).error, 'dopo "Fatto" non si cambia');
  assert.equal(s.phase, 'build');
  E.act(s, 'b', { type: 'done', cells: [[0, 0, 0, t[0][3]]] }, now + 3000);
  assert.equal(s.phase, 'reveal', 'quando tutti hanno finito il round si chiude subito');
  assert.equal(s.players[0].lv, 3);
  assert.equal(s.players[1].lv, 1);
  assert.equal(s.round.fastest, 'a');
  assert.equal(s.round.results.a.acc, 1);
  assert.ok(s.round.results.a.total > s.round.results.b.total);
}

// ---- prova guidata ----
{
  const s = E.createGame({});
  E.addPlayer(s, 'a', 'Anna'); E.addPlayer(s, 'b', 'Bruno');
  assert.equal(E.publicView(s, 0).players[0].prova, 'no');
  E.act(s, 'a', { type: 'prova', stato: 'in' }, 0);
  assert.equal(E.publicView(s, 0).players[0].prova, 'in');
  E.act(s, 'a', { type: 'prova', stato: 'pronto' }, 0);
  E.act(s, 'a', { type: 'prova', stato: 'no' }, 0);
  assert.equal(E.publicView(s, 0).players[0].prova, 'pronto', 'chi ha finito la prova resta pronto');
  E.act(s, 'a', { type: 'prova', stato: 'boh' }, 0);
  assert.equal(s.players[0].prova, 'pronto');
  // il modellino della prova si riconosce anche spostato
  assert.equal(E.compare([[1, 1, 0, 'r'], [2, 1, 0, 'r'], [2, 1, 1, 'y']], [[3, 0, 0, 'r'], [4, 0, 0, 'r'], [4, 0, 1, 'y']]).acc, 1);
}

console.log('mattoncini: tutti i test superati');
