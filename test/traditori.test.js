// Simulazioni di partite intere del Castello delle Ombre.
import assert from 'node:assert/strict';
import * as E from '../traditori/js/engine.js';
import { DOMANDE } from '../traditori/js/domande.js';

function mulberry(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (rng, a) => a[Math.floor(rng() * a.length)];

function play(seed, n) {
  const rng = mulberry(seed);
  const s = E.createGame({ discussion: 60000, night: 60000 });
  for (let i = 0; i < n; i++) E.addPlayer(s, 'p' + i, 'P' + i);
  let now = 1_000_000;
  assert.ok(E.startGame(s, DOMANDE, now, rng));
  assert.equal(s.players.filter((p) => p.role === 'traditore').length, E.traitorsFor(n));
  let guard = 0;
  const phases = new Set();
  while (s.phase !== 'end') {
    assert.ok(guard++ < 5000, 'partita bloccata in ' + s.phase);
    phases.add(s.phase);
    const pub = E.publicView(s, now);
    // la vista pubblica non rivela i ruoli dei vivi
    pub.players.forEach((p, i) => { if (s.players[i].alive) assert.equal(p.role, null); });
    const al = s.players.filter((p) => p.alive);
    const r = rng();
    if (s.phase === 'roles') { if (r < 0.5) al.forEach((p) => E.act(s, p.id, { type: 'ready' }, now, rng)); }
    else if (s.phase === 'mission' && !s.mission.showing && !s.mission.done) al.forEach((p) => { if (rng() < 0.8) E.act(s, p.id, { type: 'answer', choice: Math.floor(rng() * 4) }, now + 1000, rng); });
    else if (s.phase === 'table' && r < 0.5) al.forEach((p) => E.act(s, p.id, { type: 'ready' }, now, rng));
    else if (s.phase === 'vote') al.forEach((p) => { if (rng() < 0.9) { const t = pick(rng, s.vote.candidates.filter((c) => c !== p.id)); if (t) E.act(s, p.id, { type: 'vote', target: t }, now, rng); } });
    else if (s.phase === 'night') {
      al.forEach((p) => {
        const others = al.filter((x) => x.id !== p.id);
        E.act(s, p.id, { type: 'suspect', target: pick(rng, others).id }, now, rng);
        E.act(s, p.id, { type: 'accuse', text: 'Sospetto di ' + pick(rng, others).name }, now, rng);
        if (p.role === 'traditore') {
          const loyal = al.filter((x) => x.role === 'leale');
          if (loyal.length && !s.night.offer) assert.equal(E.act(s, p.id, { type: 'pick', target: pick(rng, loyal).id }, now, rng), null);
          // non può scegliere un Traditore
          const tr = al.find((x) => x.role === 'traditore');
          assert.ok(E.act(s, p.id, { type: 'pick', target: tr.id }, now, rng)?.error);
        } else E.act(s, p.id, { type: 'presentiment', target: pick(rng, others).id }, now, rng);
      });
      // a metà notte: tick per eventuale offerta di reclutamento
      E.tick(s, s.deadline - E.RECRUIT_OFFER_TIME - 1000, rng);
      if (s.night.offer) { const t = s.night.offer.target; E.act(s, t, { type: 'recruitAnswer', answer: rng() < 0.5 ? 'si' : 'no' }, now, rng); }
    } else if (s.phase === 'final') al.forEach((p) => E.act(s, p.id, { type: 'finalChoice', choice: rng() < 0.6 ? 'fine' : 'bandisci' }, now, rng));
    phases.add(s.phase);
    // avanza il tempo fino alla scadenza
    if (s.phase !== 'end' && s.deadline) { now = Math.max(now, s.deadline); E.tick(s, now, rng); }
    // invarianti
    const t = s.players.filter((p) => p.alive && p.role === 'traditore').length;
    if (!['end', 'reveal'].includes(s.phase)) assert.ok(t > 0, 'nessun Traditore ma partita non finita in ' + s.phase);
    s.players.filter((p) => !p.alive && p.cause === 'notte').forEach((p) => assert.equal(p.role, 'leale'));
  }
  const res = s.result;
  const tAlive = s.players.filter((p) => p.alive && p.role === 'traditore').length;
  assert.equal(res.side, tAlive ? 'traditori' : 'leali');
  res.winners.forEach((id) => assert.ok(s.players.find((p) => p.id === id).alive));
  return phases;
}

const seen = new Set();
for (let seed = 1; seed <= 400; seed++) play(seed, 4 + (seed % 7)).forEach((p) => seen.add(p));
for (const ph of ['roles', 'mission', 'table', 'vote', 'reveal', 'night', 'breakfast', 'final', 'finalReveal']) assert.ok(seen.has(ph), 'fase mai raggiunta: ' + ph);

// Scudo: la vittima scelta con lo scudo si salva
{
  const s = E.createGame();
  for (let i = 0; i < 6; i++) E.addPlayer(s, 'p' + i, 'P' + i);
  E.startGame(s, DOMANDE, 0, () => 0.1);
  const tr = s.players.find((p) => p.role === 'traditore');
  const victim = s.players.find((p) => p.role === 'leale');
  victim.shield = true;
  s.phase = 'night'; s.night = { picks: { [tr.id]: victim.id }, chat: [], suspicions: {}, accusations: {}, presentiments: {}, ghostBets: {}, recruit: false, offer: null };
  s.deadline = 10; E.tick(s, 10);
  assert.equal(s.phase, 'breakfast');
  assert.equal(s.breakfast.saved, true);
  assert.equal(victim.alive, true);
}
// Voto: il più votato viene bandito e rivela il ruolo
{
  const s = E.createGame();
  for (let i = 0; i < 6; i++) E.addPlayer(s, 'p' + i, 'P' + i);
  E.startGame(s, DOMANDE, 0, () => 0.3);
  s.phase = 'vote'; s.vote = { votes: {}, candidates: s.players.map((p) => p.id), round: 1 }; s.deadline = 999;
  ['p1', 'p2', 'p3', 'p4', 'p5'].forEach((id) => E.act(s, id, { type: 'vote', target: 'p0' }, 0));
  E.act(s, 'p0', { type: 'vote', target: 'p1' }, 0);
  assert.equal(s.phase, 'reveal');
  assert.equal(s.reveal.banished, 'p0');
  assert.equal(s.players[0].alive, false);
  assert.equal(E.publicView(s, 0).players[0].role, s.players[0].role);
}
console.log('Castello: tutti i test superati.');
