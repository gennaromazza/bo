// Prove del motore di Coppie Geniali: node test/coppie.test.js
import assert from 'node:assert/strict';
import * as E from '../memory/js/engine.js';
import { COPPIE, MAZZI, chiave } from '../memory/js/mazzi.js';

let ok = 0;
const prova = (nome, fn) => { fn(); ok++; console.log('  ✓ ' + nome); };
function rngSeed(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

prova('ogni coppia è ben fatta e ha una curiosità', () => {
  const ids = new Set();
  for (const p of COPPIE) {
    assert.ok(MAZZI[p.deck], p.id);
    assert.ok([1, 2, 3].includes(p.lv), p.id);
    assert.ok(p.a?.k && p.a.v && p.a.say, p.id);
    assert.ok(p.b?.k && p.b.v && p.b.say, p.id);
    assert.ok(p.fatto && p.fatto.length > 15, p.id + ' senza curiosità');
    assert.ok(!ids.has(p.id)); ids.add(p.id);
  }
  for (const d of Object.keys(MAZZI)) for (const lv of [1, 2, 3]) {
    assert.ok(COPPIE.filter((p) => p.deck === d && p.lv === lv).length >= 5, `${d} livello ${lv} ha poche coppie`);
  }
});

prova('il tavolo non ha facce ripetute e rispetta i mazzi', () => {
  for (let s = 1; s < 300; s++) {
    const rng = rngSeed(s);
    const decks = Object.keys(MAZZI).filter(() => rng() < 0.6);
    const set = { mode: s % 2 ? 'turno' : 'lampo', pairs: [8, 12, 18][s % 3], decks: decks.length ? decks : ['numeri'], speciali: true };
    const lv = [1 + (s % 3), 1 + ((s >> 1) % 3)];
    const pp = E.pickPairs(set, lv, rng);
    assert.equal(pp.length, set.pairs);
    const keys = new Set();
    for (const p of pp) {
      if (p.special) continue;
      assert.ok(set.decks.includes(p.deck));
      for (const k of new Set([chiave(p.a), chiave(p.b)])) { assert.ok(!keys.has(k), 'faccia ripetuta ' + k); keys.add(k); }
    }
    assert.equal(pp.filter((p) => p.special).length, set.mode === 'turno' ? (set.pairs >= 12 ? 2 : 1) : 0);
  }
});

prova('i livelli dei giocatori guidano le coppie', () => {
  const pp = E.pickPairs({ mode: 'lampo', pairs: 12, decks: Object.keys(MAZZI), speciali: false }, [1], rngSeed(3));
  assert.ok(pp.every((p) => p.lv === 1));
  const mix = E.pickPairs({ mode: 'lampo', pairs: 12, decks: Object.keys(MAZZI), speciali: false }, [1, 3], rngSeed(4));
  assert.equal(mix.filter((p) => p.lv === 1).length, 6);
  assert.equal(mix.filter((p) => p.lv === 3).length, 6);
});

function partita(mode, nPl, seed, gioca) {
  const rng = rngSeed(seed);
  const S = E.createGame({ mode, pairs: 12 });
  for (let i = 0; i < nPl; i++) E.addPlayer(S, 'p' + i, 'G' + i, 1 + (i % 3));
  let now = 1000;
  assert.ok(E.startGame(S, now, rng));
  for (let step = 0; step < 5000 && S.phase !== 'end'; step++) {
    gioca(S, now, rng);
    now += 300;
    E.tick(S, now, rng);
    E.publicView(S, now); S.players.forEach((p) => E.privateView(S, p.id, now));
  }
  return S;
}

prova('partite a turno arrivano alla fine con tutte le coppie assegnate', () => {
  for (let s = 1; s < 40; s++) {
    const mem = new Map();
    const S = partita('turno', 1 + (s % 4), s, (S, now, rng) => {
      S.cards.forEach((c, i) => { if (E.publicView(S, now).cards[i].f) mem.set(i, c.p); });
      if (S.phase !== 'turn') return;
      const me = S.players[S.turn];
      // altri: a volte fanno i Furbetti
      if (S.picks.length === 1) S.players.forEach((p) => { if (p !== me && rng() < 0.5) E.act(S, p.id, { type: 'guess', pos: Math.floor(rng() * S.cards.length) }, now, rng); });
      if (rng() < 0.15) return; // a volte ci pensa su
      const lib = S.cards.map((c, i) => i).filter((i) => !S.cards[i].gone && !S.picks.includes(i));
      let pos = lib[Math.floor(rng() * lib.length)];
      if (S.picks.length === 1 && rng() < 0.5) { const t = S.cards.findIndex((c, j) => j !== S.picks[0] && c.p === S.cards[S.picks[0]].p); pos = t; }
      const r = E.act(S, me.id, { type: 'flip', pos }, now, rng);
      assert.ok(r.ok, r.error);
    });
    assert.equal(S.phase, 'end');
    assert.ok(S.cards.every((c) => c.gone && c.by >= 0));
    const tot = S.players.reduce((a, p) => a + p.pairs.length, 0);
    assert.equal(tot, S.pairs.length);
    assert.ok(S.learned.length === S.pairs.filter((p) => !p.special).length);
  }
});

prova('il Furbetto ruba la coppia se l\'altro sbaglia', () => {
  const S = E.createGame({ mode: 'turno', pairs: 8, speciali: false });
  E.addPlayer(S, 'a', 'Anna'); E.addPlayer(S, 'b', 'Bruno');
  E.startGame(S, 0, rngSeed(9));
  E.tick(S, 5000);
  const tu = S.players[S.turn]; const altro = S.players[1 - S.turn];
  const partner = (i) => S.cards.findIndex((c, j) => j !== i && c.p === S.cards[i].p);
  assert.ok(E.act(S, tu.id, { type: 'flip', pos: 0 }, 5100).ok);
  const p0 = partner(0);
  assert.ok(E.act(S, altro.id, { type: 'guess', pos: p0 }, 5200).ok);
  assert.ok(E.act(S, altro.id, { type: 'guess', pos: p0 }, 5250).error);
  const sbagliata = S.cards.findIndex((c, i) => i !== 0 && i !== p0);
  E.act(S, tu.id, { type: 'flip', pos: sbagliata }, 5300);
  assert.equal(S.phase, 'steal');
  assert.equal(altro.score, 10);
  E.tick(S, 5300 + E.T.steal);
  assert.ok(S.cards[0].gone && S.cards[p0].gone);
  assert.equal(S.players[S.turn], altro, 'il turno passa');
});

prova('coppia trovata: punti, combo e si continua', () => {
  const S = E.createGame({ mode: 'turno', pairs: 8, speciali: false });
  E.addPlayer(S, 'a', 'Anna'); E.addPlayer(S, 'b', 'Bruno');
  E.startGame(S, 0, rngSeed(2)); E.tick(S, 5000);
  const tu = S.players[S.turn];
  let now = 5000;
  for (let k = 1; k <= 3; k++) {
    const i = S.cards.findIndex((c) => !c.gone);
    const j = S.cards.findIndex((c, x) => x !== i && c.p === S.cards[i].p);
    E.act(S, tu.id, { type: 'flip', pos: i }, now); E.act(S, tu.id, { type: 'flip', pos: j }, now);
    assert.equal(S.phase, 'match');
    now += E.T.match; E.tick(S, now);
    assert.equal(S.players[S.turn], tu);
  }
  assert.equal(tu.score, 10 + 12 + 14);
});

prova('carte speciali: Mescolino scambia, Occhiolino fa sbirciare', () => {
  const S = E.createGame({ mode: 'turno', pairs: 12, speciali: true });
  E.addPlayer(S, 'a', 'Anna'); E.addPlayer(S, 'b', 'Bruno');
  E.startGame(S, 0, rngSeed(5)); E.tick(S, 5000);
  const tu = S.players[S.turn];
  const trova = (sp) => S.cards.map((c, i) => i).filter((i) => S.pairs[S.cards[i].p].special === sp);
  const prima = JSON.stringify(S.cards.map((c) => c.p));
  let [i, j] = trova('mescola');
  E.act(S, tu.id, { type: 'flip', pos: i }, 5000); E.act(S, tu.id, { type: 'flip', pos: j }, 5000);
  assert.equal(S.fx.type, 'mescola');
  assert.notEqual(JSON.stringify(S.cards.map((c) => c.p)), prima);
  E.tick(S, 5000 + E.T.matchSpecial);
  [i, j] = trova('occhio');
  E.act(S, tu.id, { type: 'flip', pos: i }, 20000); E.act(S, tu.id, { type: 'flip', pos: j }, 20000);
  const pv = E.privateView(S, tu.id, 20100);
  assert.equal(pv.peek.cards.length, 2);
  assert.ok(!E.privateView(S, S.players.find((p) => p !== tu).id, 20100).peek);
  assert.ok(!E.privateView(S, tu.id, 20000 + E.T.peek + 1).peek);
  assert.equal(S.learned.length, 0, 'le speciali non vanno nel quaderno');
});

prova('le carte coperte non svelano la faccia ai telefoni', () => {
  const S = E.createGame({ mode: 'turno', pairs: 8 });
  E.addPlayer(S, 'a', 'Anna');
  E.startGame(S, 0, rngSeed(1)); E.tick(S, 5000);
  const v = E.publicView(S, 5000);
  assert.ok(v.cards.every((c) => !c.f && c.pid === undefined));
  E.act(S, 'a', { type: 'flip', pos: 3 }, 5000);
  assert.ok(E.publicView(S, 5000).cards[3].f);
});

prova('lampo: risposte, punti veloci e ripasso', () => {
  for (let s = 1; s < 30; s++) {
    let ripassi = 0;
    const S = partita('lampo', 1 + (s % 5), s, (S, now, rng) => {
      if (S.phase === 'show' && S.ripasso) ripassi++;
      if (S.phase !== 'ask') return;
      S.players.forEach((p) => {
        if (S.q.answers[p.id] || rng() < 0.3) return;
        const pos = rng() < 0.6 ? S.q.partner : S.cards.findIndex((c, i) => !c.gone && i !== S.q.shown);
        assert.ok(E.act(S, p.id, { type: 'answer', pos }, now, rng).ok);
      });
    });
    assert.equal(S.phase, 'end');
    assert.ok(ripassi > 0);
    assert.equal(S.learned.length, 12);
  }
  const S = E.createGame({ mode: 'lampo', pairs: 8 });
  E.addPlayer(S, 'a', 'A'); E.addPlayer(S, 'b', 'B'); E.addPlayer(S, 'c', 'C');
  E.startGame(S, 0, rngSeed(7));
  E.tick(S, E.T.deal); E.tick(S, E.T.deal + E.showMs(16));
  assert.equal(S.phase, 'ask');
  const t0 = S.q.start;
  E.act(S, 'b', { type: 'answer', pos: S.q.partner }, t0 + 1000);
  E.act(S, 'a', { type: 'answer', pos: S.q.partner }, t0 + 2000);
  assert.ok(E.act(S, 'a', { type: 'answer', pos: S.q.partner }, t0 + 2100).error);
  assert.ok(E.act(S, 'c', { type: 'answer', pos: S.q.shown }, t0 + 2100).error, 'non si può scegliere la carta mostrata');
  E.act(S, 'c', { type: 'answer', pos: S.cards.findIndex((c, i) => i !== S.q.shown && i !== S.q.partner) }, t0 + 2200);
  E.tick(S, t0 + 2300);
  assert.equal(S.phase, 'answer', 'tutti hanno risposto: si va avanti');
  assert.deepEqual(S.players.map((p) => p.score), [13, 15, 0]);
});

prova('chi è scollegato salta il turno e non blocca le domande', () => {
  const S = E.createGame({ mode: 'turno', pairs: 8 });
  E.addPlayer(S, 'a', 'A'); E.addPlayer(S, 'b', 'B');
  E.startGame(S, 0, rngSeed(1)); E.tick(S, 5000);
  const assente = S.players[S.turn].id;
  E.setAway(S, [assente]);
  E.tick(S, 5300);
  assert.notEqual(S.players[S.turn].id, assente);
  const L = E.createGame({ mode: 'lampo', pairs: 8 });
  E.addPlayer(L, 'a', 'A'); E.addPlayer(L, 'b', 'B');
  E.startGame(L, 0); E.tick(L, E.T.deal); E.tick(L, 1e6);
  E.setAway(L, ['b']);
  E.act(L, 'a', { type: 'answer', pos: L.q.partner }, 1e6 + 10);
  E.tick(L, 1e6 + 20);
  assert.equal(L.phase, 'answer');
});

prova('rientro: a partita iniziata non entrano estranei, chi c\'era sì', () => {
  const S = E.createGame({});
  E.addPlayer(S, 'a', 'A');
  E.startGame(S, 0);
  assert.equal(E.addPlayer(S, 'z', 'Z'), null);
  assert.ok(E.addPlayer(S, 'a', 'A'));
});

console.log(`Coppie Geniali: ${ok} prove superate`);
