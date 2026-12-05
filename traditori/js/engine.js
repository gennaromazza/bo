// Il Castello delle Ombre — motore delle regole.
// Lo stato è un oggetto semplice (serializzabile) che vive sulla TV. Le funzioni ricevono
// "now" (millisecondi) così il motore è deterministico e testabile.

export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 10;
export const QUESTIONS_PER_MISSION = 4;
export const QUESTION_TIME = 20000;
export const ANSWER_SHOW_TIME = 5000;
export const MISSION_END_TIME = 7000;
export const ROLES_TIME = 90000;
export const VOTE_TIME = 75000;
export const FINAL_TIME = 60000;
export const RECRUIT_OFFER_TIME = 25000;
export const PRIZE_PER_ANSWER = 100;

// Durate delle scene animate (le usano sia il motore sia la TV).
export const revealDuration = (nVotes) => 4000 + nVotes * 2600 + 11000;
export const breakfastDuration = (nEntries) => 3000 + nEntries * 1700 + 6500 + 16000;
export const finalRevealDuration = (n) => 3000 + n * 2200 + 4000;

export function traitorsFor(n) { return n <= 5 ? 1 : n <= 8 ? 2 : 3; }
export function finalSizeFor(n) { return n <= 5 ? 3 : 4; }

const rnd = (rng, n) => Math.floor(rng() * n);
function shuffle(a, rng) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = rnd(rng, i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; }

export function createGame(settings = {}) {
  return {
    phase: 'lobby',
    settings: { discussion: 300000, night: 90000, ...settings },
    players: [], // { id, name, alive, role, shield, cause, day, ready, stats }
    day: 0,
    pot: 0,
    nTraitors: 0,
    finalSize: 3,
    deadline: null,
    seq: 0,
    scene: 0, // cambia solo quando inizia una nuova fase (per le animazioni)
    usedQuestions: [],
    mission: null,
    table: null,
    vote: null,
    reveal: null,
    night: null,
    breakfast: null,
    final: null,
    result: null,
    recruitUsed: false,
    traitorBanished: false,
    log: [],
  };
}

// ---------------- giocatori ----------------
export function addPlayer(s, id, name) {
  const ex = s.players.find((p) => p.id === id);
  if (ex) { if (name) ex.name = name.slice(0, 14); return ex; }
  if (s.phase !== 'lobby' || s.players.length >= MAX_PLAYERS) return null;
  const p = { id, name: (name || 'Ospite').slice(0, 14), alive: true, role: null, shield: false, cause: null, day: null, ready: false,
    stats: { quiz: 0, senso: 0, fantasma: 0 } };
  s.players.push(p);
  return p;
}
export function removePlayer(s, id) { if (s.phase === 'lobby') s.players = s.players.filter((p) => p.id !== id); }

const alive = (s) => s.players.filter((p) => p.alive);
const aliveTraitors = (s) => alive(s).filter((p) => p.role === 'traditore');
const aliveLoyal = (s) => alive(s).filter((p) => p.role === 'leale');
const idx = (s, id) => s.players.findIndex((p) => p.id === id);

function go(s, phase, now, dur) {
  s.phase = phase;
  s.deadline = dur ? now + dur : null;
  s.seq++;
  s.scene++;
}

// ---------------- avvio e ruoli ----------------
export function startGame(s, questions, now, rng = Math.random) {
  if (s.players.length < MIN_PLAYERS) return false;
  const n = s.players.length;
  s.nTraitors = traitorsFor(n);
  s.finalSize = finalSizeFor(n);
  const traitors = new Set(shuffle(s.players.map((p) => p.id), rng).slice(0, s.nTraitors));
  s.players.forEach((p) => {
    Object.assign(p, { alive: true, role: traitors.has(p.id) ? 'traditore' : 'leale', shield: false, cause: null, day: null, ready: false, stats: { quiz: 0, senso: 0, fantasma: 0 } });
  });
  s.day = 1;
  s.pot = 0;
  s.recruitUsed = false;
  s.traitorBanished = false;
  s.result = null;
  s.log = [];
  s._questions = questions;
  go(s, 'roles', now, ROLES_TIME);
  return true;
}

// ---------------- missione (quiz) ----------------
function startMission(s, now, rng) {
  const pool = s._questions || [];
  let fresh = pool.map((_, i) => i).filter((i) => !s.usedQuestions.includes(i));
  if (fresh.length < QUESTIONS_PER_MISSION) { s.usedQuestions = []; fresh = pool.map((_, i) => i); }
  const qs = shuffle(fresh, rng).slice(0, QUESTIONS_PER_MISSION);
  s.usedQuestions.push(...qs);
  s.players.forEach((p) => { p.shield = false; });
  s.mission = { qs, i: 0, answers: {}, showing: false, scores: {}, earned: 0, done: false, shieldTo: null };
  go(s, 'mission', now, QUESTION_TIME);
}

function missionQuestion(s) { return s._questions[s.mission.qs[s.mission.i]]; }

function closeQuestion(s, now) {
  const m = s.mission;
  const q = missionQuestion(s);
  m.showing = true;
  m.lastCorrect = 0;
  for (const [pid, a] of Object.entries(m.answers)) {
    const sc = (m.scores[pid] ||= { correct: 0, time: 0 });
    if (a.choice === q.ok) { sc.correct++; sc.time += a.t; m.lastCorrect++; s.pot += PRIZE_PER_ANSWER; m.earned += PRIZE_PER_ANSWER; const p = s.players[idx(s, pid)]; if (p) p.stats.quiz++; }
    else sc.time += QUESTION_TIME;
  }
  s.deadline = now + ANSWER_SHOW_TIME;
  s.seq++;
  s.scene++;
}

function nextQuestion(s, now) {
  const m = s.mission;
  m.i++;
  m.answers = {};
  m.showing = false;
  if (m.i >= m.qs.length) {
    // scudo segreto al migliore (più risposte giuste, poi più veloce)
    const best = alive(s).map((p) => ({ p, sc: m.scores[p.id] || { correct: 0, time: Infinity } }))
      .filter((x) => x.sc.correct > 0)
      .sort((a, b) => b.sc.correct - a.sc.correct || a.sc.time - b.sc.time)[0];
    if (best) { best.p.shield = true; m.shieldTo = best.p.id; }
    m.done = true;
    m.i = m.qs.length - 1;
    go(s, 'mission', now, MISSION_END_TIME);
    s.mission.done = true;
    return;
  }
  s.deadline = now + QUESTION_TIME;
  s.seq++;
  s.scene++;
}

// ---------------- tavola rotonda e voto ----------------
function startTable(s, now) {
  alive(s).forEach((p) => { p.ready = false; });
  s.table = { final: !!s.final?.active };
  const dur = s.final?.active ? Math.min(s.settings.discussion, 180000) : s.settings.discussion;
  go(s, 'table', now, dur);
}

function startVote(s, now, candidates, round = 1) {
  s.vote = { votes: {}, candidates: candidates || alive(s).map((p) => p.id), round };
  go(s, 'vote', now, VOTE_TIME);
}

function closeVote(s, now, rng) {
  const v = s.vote;
  const voters = alive(s).filter((p) => v.votes[p.id]);
  const order = shuffle(voters.map((p) => [p.id, v.votes[p.id]]), rng);
  const tally = {};
  order.forEach(([, t]) => { tally[t] = (tally[t] || 0) + 1; });
  const max = Math.max(0, ...Object.values(tally));
  let top = Object.keys(tally).filter((k) => tally[k] === max);
  if (!top.length) top = v.candidates.slice();
  if (top.length > 1 && v.round === 1) {
    // pareggio: si rivota solo tra i pari merito
    s.reveal = { order, tally, tie: top, banished: null, role: null };
    go(s, 'reveal', now, revealDuration(order.length) - 9000);
    return;
  }
  const out = top.length > 1 ? top[rnd(rng, top.length)] : top[0];
  const p = s.players[idx(s, out)];
  p.alive = false; p.cause = 'bando'; p.day = s.day;
  if (p.role === 'traditore') s.traitorBanished = true;
  s.reveal = { order, tally, tie: null, sorte: top.length > 1, banished: out, role: p.role };
  s.log.push({ day: s.day, type: 'bando', id: out, role: p.role });
  go(s, 'reveal', now, revealDuration(order.length));
}

function afterReveal(s, now, rng) {
  if (s.reveal.tie) { startVote(s, now, s.reveal.tie, 2); return; }
  if (checkWin(s, now)) return;
  if (s.final?.active || alive(s).length <= s.finalSize) { startFinal(s, now); return; }
  startNight(s, now);
}

// ---------------- notte ----------------
function startNight(s, now) {
  const recruit = s.traitorBanished && !s.recruitUsed && aliveTraitors(s).length > 0 && aliveLoyal(s).length >= 3;
  s.night = { picks: {}, chat: [], suspicions: {}, accusations: {}, presentiments: {}, ghostBets: {}, recruit, offer: null };
  go(s, 'night', now, s.settings.night);
}

function traitorChoice(s, rng) {
  const n = s.night;
  const valid = new Set(aliveLoyal(s).map((p) => p.id));
  const picks = aliveTraitors(s).map((p) => n.picks[p.id]).filter((t) => valid.has(t));
  if (!picks.length) { const pool = [...valid]; return pool.length ? pool[rnd(rng, pool.length)] : null; }
  const c = {};
  picks.forEach((t) => { c[t] = (c[t] || 0) + 1; });
  const max = Math.max(...Object.values(c));
  const top = Object.keys(c).filter((k) => c[k] === max);
  return top[rnd(rng, top.length)];
}

function openRecruitOffer(s, now, rng) {
  const target = traitorChoice(s, rng);
  s.night.offer = { target, answer: null, deadline: now + RECRUIT_OFFER_TIME };
  s.recruitUsed = true;
  s.seq++;
}

function endNight(s, now, rng) {
  const n = s.night;
  let victim = null; let saved = false; let recruited = null;
  if (n.recruit && n.offer) {
    const t = s.players[idx(s, n.offer.target)];
    if (n.offer.answer === 'si') { t.role = 'traditore'; recruited = t.id; s.log.push({ day: s.day, type: 'reclutato', id: t.id }); }
    else if (t.shield) saved = true;
    else victim = t.id;
  } else {
    const target = traitorChoice(s, rng);
    if (target) {
      const t = s.players[idx(s, target)];
      if (t.shield) saved = true; else victim = target;
    }
  }
  if (victim) {
    const v = s.players[idx(s, victim)];
    v.alive = false; v.cause = 'notte'; v.day = s.day;
    s.log.push({ day: s.day, type: 'omicidio', id: victim });
  }
  // presentimenti: punti "sesto senso" a chi ha indovinato la vittima
  for (const [pid, t] of Object.entries(n.presentiments)) if (victim && t === victim) s.players[idx(s, pid)].stats.senso++;
  // scommesse dei fantasmi: punto se indicano un Traditore
  for (const [pid, t] of Object.entries(n.ghostBets)) { const tp = s.players[idx(s, t)]; if (tp?.role === 'traditore') s.players[idx(s, pid)].stats.fantasma++; }
  // sospetti e accuse anonime
  const susp = {};
  Object.values(n.suspicions).forEach((t) => { if (s.players[idx(s, t)]?.alive) susp[t] = (susp[t] || 0) + 1; });
  const accusations = shuffle(Object.values(n.accusations).map((a) => a.trim()).filter(Boolean), rng).slice(0, 4);
  const entries = shuffle(alive(s).map((p) => p.id), rng);
  s.breakfast = { victim, saved, recruited, entries, susp, accusations, presentimentOk: Object.keys(n.presentiments).filter((pid) => victim && n.presentiments[pid] === victim) };
  s.players.forEach((p) => { p.shield = false; });
  go(s, 'breakfast', now, breakfastDuration(entries.length));
}

// ---------------- finale ----------------
function startFinal(s, now) {
  s.final = { active: true, choices: {}, revealed: null };
  go(s, 'final', now, FINAL_TIME);
}
function closeFinal(s, now) {
  const f = s.final;
  const list = alive(s).map((p) => [p.id, f.choices[p.id] || 'bandisci']);
  f.revealed = list;
  f.ending = list.every(([, c]) => c === 'fine');
  go(s, 'finalReveal', now, finalRevealDuration(list.length));
}

// ---------------- vittoria ----------------
function endGame(s, now, side) {
  const winners = (side === 'leali' ? aliveLoyal(s) : aliveTraitors(s)).map((p) => p.id);
  s.result = { side, winners, share: winners.length ? Math.floor(s.pot / winners.length) : 0 };
  go(s, 'end', now, null);
}
function checkWin(s, now) {
  const t = aliveTraitors(s).length;
  const l = aliveLoyal(s).length;
  if (t === 0) { endGame(s, now, 'leali'); return true; }
  if (t >= l) { endGame(s, now, 'traditori'); return true; }
  return false;
}

// ---------------- avanzamento a tempo ----------------
export function tick(s, now, rng = Math.random) {
  if (s.phase === 'night' && s.night.recruit && !s.night.offer && now >= s.deadline - RECRUIT_OFFER_TIME - 2000) {
    openRecruitOffer(s, now, rng);
    return true;
  }
  if (!s.deadline || now < s.deadline) return false;
  advance(s, now, rng);
  return true;
}

// Passa alla fase successiva (scaduto il tempo, oppure tutti hanno già risposto).
export function advance(s, now, rng = Math.random) {
  switch (s.phase) {
    case 'roles': startMission(s, now, rng); break;
    case 'mission':
      if (s.mission.done) startTable(s, now);
      else if (!s.mission.showing) closeQuestion(s, now);
      else nextQuestion(s, now);
      break;
    case 'table': startVote(s, now); break;
    case 'vote': closeVote(s, now, rng); break;
    case 'reveal': afterReveal(s, now, rng); break;
    case 'night':
      if (s.night.recruit && !s.night.offer) openRecruitOffer(s, now, rng);
      endNight(s, now, rng);
      break;
    case 'breakfast':
      if (checkWin(s, now)) break;
      s.day++;
      if (alive(s).length <= s.finalSize) startFinal(s, now); else startMission(s, now, rng);
      break;
    case 'final': closeFinal(s, now); break;
    case 'finalReveal':
      if (s.final.ending) { endGame(s, now, aliveTraitors(s).length ? 'traditori' : 'leali'); break; }
      if (alive(s).length <= 2) { endGame(s, now, aliveTraitors(s).length ? 'traditori' : 'leali'); break; }
      startTable(s, now);
      break;
    default: break;
  }
}

// ---------------- azioni dai telefoni ----------------
export function act(s, id, a, now, rng = Math.random) {
  const i = idx(s, id);
  if (i < 0) return { error: 'Giocatore sconosciuto' };
  const p = s.players[i];
  const t = a?.type;
  const target = a?.target;
  const isAlive = (pid) => s.players[idx(s, pid)]?.alive;

  if (s.phase === 'roles' && t === 'ready') {
    p.ready = true;
    if (s.players.every((x) => x.ready)) advance(s, now, rng); else s.seq++;
    return null;
  }

  if (s.phase === 'mission' && t === 'answer' && p.alive && !s.mission.showing && !s.mission.done) {
    if (s.mission.answers[id]) return null;
    s.mission.answers[id] = { choice: Number(a.choice), t: Math.max(0, QUESTION_TIME - (s.deadline - now)) };
    if (alive(s).every((x) => s.mission.answers[x.id])) closeQuestion(s, now); else s.seq++;
    return null;
  }

  if (s.phase === 'table' && t === 'ready' && p.alive) {
    p.ready = !p.ready;
    const al = alive(s);
    if (al.filter((x) => x.ready).length > al.length / 2) startVote(s, now); else s.seq++;
    return null;
  }

  if (s.phase === 'vote' && t === 'vote' && p.alive) {
    if (target === id) return { error: 'Non puoi votare te stesso' };
    if (!s.vote.candidates.includes(target) || !isAlive(target)) return { error: 'Voto non valido' };
    s.vote.votes[id] = target;
    if (alive(s).every((x) => s.vote.votes[x.id])) closeVote(s, now, rng); else s.seq++;
    return null;
  }

  if (s.phase === 'night') {
    const n = s.night;
    if (!p.alive) {
      if (t === 'ghostBet' && isAlive(target)) { n.ghostBets[id] = target; return null; }
      return null;
    }
    if (t === 'suspect' && isAlive(target) && target !== id) { n.suspicions[id] = target; return null; }
    if (t === 'accuse') { n.accusations[id] = String(a.text || '').slice(0, 120); return null; }
    if (t === 'presentiment' && isAlive(target) && target !== id) { n.presentiments[id] = target; return null; }
    if (t === 'pick' && p.role === 'traditore') {
      const tp = s.players[idx(s, target)];
      if (!tp || !tp.alive || tp.role === 'traditore') return { error: 'Scelta non valida' };
      if (n.offer) return { error: 'La scelta è già stata fatta' };
      n.picks[id] = target; s.seq++; return null;
    }
    if (t === 'chat' && p.role === 'traditore') {
      const text = String(a.text || '').trim().slice(0, 140);
      if (text) { n.chat.push({ from: id, text }); s.seq++; }
      return null;
    }
    if (t === 'recruitAnswer' && n.offer && n.offer.target === id && !n.offer.answer) {
      n.offer.answer = a.answer === 'si' ? 'si' : 'no'; s.seq++; return null;
    }
    return null;
  }

  if (s.phase === 'final' && t === 'finalChoice' && p.alive) {
    s.final.choices[id] = a.choice === 'fine' ? 'fine' : 'bandisci';
    if (alive(s).every((x) => s.final.choices[x.id])) closeFinal(s, now); else s.seq++;
    return null;
  }
  return { error: 'Non ora' };
}

// La TV può allungare o accorciare la discussione.
export function hostControl(s, cmd, now, rng = Math.random) {
  if (s.phase === 'table' && cmd === 'plus') { s.deadline += 60000; s.seq++; }
  if (s.phase === 'table' && cmd === 'vote') startVote(s, now);
  if (s.phase === 'roles' && cmd === 'skip') advance(s, now, rng);
}

// ---------------- viste ----------------
const left = (s, now) => (s.deadline ? Math.max(0, Math.ceil((s.deadline - now) / 1000)) : null);

// Vista pubblica: quello che vede la TV (e chi guarda da lontano). Niente segreti.
export function publicView(s, now) {
  const P = (id) => idx(s, id);
  const v = {
    phase: s.phase, day: s.day, pot: s.pot, seq: s.seq, scene: s.scene, left: left(s, now), nTraitors: s.nTraitors,
    settings: s.settings, finalActive: !!s.final?.active,
    players: s.players.map((p) => ({ id: p.id, name: p.name, alive: p.alive, cause: p.cause, ready: p.ready,
      role: !p.alive || s.phase === 'end' ? p.role : null })),
  };
  if (s.phase === 'mission' && s.mission) {
    const m = s.mission; const q = missionQuestion(s);
    v.mission = { n: m.i + 1, tot: m.qs.length, q: q.q, opts: q.opts, showing: m.showing, ok: m.showing ? q.ok : null,
      answered: Object.keys(m.answers).length, lastCorrect: m.lastCorrect || 0, earned: m.earned, done: m.done, shield: m.done && !!m.shieldTo };
  }
  if (s.phase === 'table') v.table = { readyCount: alive(s).filter((p) => p.ready).length, need: Math.floor(alive(s).length / 2) + 1, final: s.table?.final };
  if (s.phase === 'vote') v.vote = { voted: Object.keys(s.vote.votes).map(P), candidates: s.vote.candidates.map(P), round: s.vote.round };
  if (s.phase === 'reveal') {
    const r = s.reveal;
    v.reveal = { order: r.order.map(([a, b]) => [P(a), P(b)]), tie: r.tie && r.tie.map(P), banished: r.banished ? P(r.banished) : null, role: r.role, sorte: !!r.sorte };
  }
  if (s.phase === 'breakfast') {
    const b = s.breakfast;
    v.breakfast = { entries: b.entries.map(P), victim: b.victim ? P(b.victim) : null, saved: b.saved, recruited: !!b.recruited,
      susp: Object.entries(b.susp).map(([id, c]) => [P(id), c]).sort((x, y) => y[1] - x[1]), accusations: b.accusations };
  }
  if (s.phase === 'final') v.final = { chosen: Object.keys(s.final.choices).length };
  if (s.phase === 'finalReveal') v.finalReveal = { list: s.final.revealed.map(([id, c]) => [P(id), c]), ending: s.final.ending };
  if (s.phase === 'end') {
    v.result = { side: s.result.side, winners: s.result.winners.map(P), share: s.result.share,
      stats: s.players.map((p) => p.stats), log: s.log.map((l) => ({ ...l, i: P(l.id) })) };
  }
  return v;
}

// Vista privata per il telefono di un giocatore.
export function privateView(s, id, now) {
  const i = idx(s, id);
  const p = s.players[i];
  if (!p) return null;
  const P = (pid) => idx(s, pid);
  const me = { i, role: p.role, alive: p.alive, shield: p.shield, ready: p.ready };
  if (p.role === 'traditore') me.allies = s.players.filter((x) => x.role === 'traditore' && x.id !== id).map((x) => ({ i: P(x.id), alive: x.alive }));
  if (s.phase === 'mission' && s.mission) me.answer = s.mission.answers[id]?.choice ?? null;
  if (s.phase === 'mission' && s.mission?.done) me.gotShield = s.mission.shieldTo === id;
  if (s.phase === 'vote') me.vote = s.vote.votes[id] ? P(s.vote.votes[id]) : null;
  if (s.phase === 'final') me.finalChoice = s.final.choices[id] || null;
  if (s.phase === 'night') {
    const n = s.night;
    me.night = {
      suspect: n.suspicions[id] ? P(n.suspicions[id]) : null,
      presentiment: n.presentiments[id] ? P(n.presentiments[id]) : null,
      accusation: n.accusations[id] || '',
      ghostBet: n.ghostBets[id] ? P(n.ghostBets[id]) : null,
      recruitMode: p.role === 'traditore' ? n.recruit : false,
    };
    if (p.role === 'traditore') {
      me.night.pick = n.picks[id] ? P(n.picks[id]) : null;
      me.night.allyPicks = Object.entries(n.picks).filter(([pid]) => pid !== id).map(([pid, t]) => [P(pid), P(t)]);
      me.night.chat = n.chat.map((c) => [P(c.from), c.text]);
      me.night.offerSent = !!n.offer;
      if (n.offer) me.night.offerTo = P(n.offer.target);
    }
    if (n.offer && n.offer.target === id) me.night.offer = { answer: n.offer.answer, left: Math.max(0, Math.ceil((n.offer.deadline - now) / 1000)) };
  }
  if (s.phase === 'breakfast') me.presentimentOk = s.breakfast.presentimentOk.includes(id);
  return me;
}
