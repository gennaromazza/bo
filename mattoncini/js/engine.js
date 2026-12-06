// Mastro Mattoncino — motore delle regole.
// Lo stato è un oggetto semplice (serializzabile) che vive sulla TV. Le funzioni ricevono
// "now" (millisecondi) così il motore è deterministico e testabile.

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;
export const MAX_GROUPS = 3;
export const INTRO_TIME = 5000;
export const SCORES_TIME = 9000;
export const PEEK_PENALTY = 0.15;
export const LIVELLI = ['', 'Apprendista', 'Aiutante', 'Muratore', 'Capomastro', 'Architetto'];

export const revealDuration = (nPlayers) => 3500 + nPlayers * 1800 + 5000;
export const memorizeTime = (n) => Math.round(Math.min(20000, 6000 + n * 350));
export const buildTime = (n) => Math.round(Math.max(45000, Math.min(180000, 30000 + n * 3500)));

const rnd = (rng, n) => Math.floor(rng() * n);
const clampLv = (lv) => Math.max(1, Math.min(5, Math.round(Number(lv) || 2)));

export function createGame(settings = {}) {
  return {
    phase: 'lobby',
    settings: { rounds: 6, same: false, memory: true, ...settings },
    players: [], // { id, name, lv, streak, score, build, done, doneAt, peeks, history }
    roundN: 0,
    round: null,
    usedModels: [],
    deadline: null,
    seq: 0,
    scene: 0,
  };
}

// ---------------- giocatori ----------------
export function addPlayer(s, id, name, lv) {
  const ex = s.players.find((p) => p.id === id);
  if (ex) { if (name) ex.name = name.slice(0, 14); return ex; }
  if (s.phase !== 'lobby' || s.players.length >= MAX_PLAYERS) return null;
  const p = { id, name: (name || 'Ospite').slice(0, 14), lv: clampLv(lv ?? 2), streak: 0, score: 0,
    build: [], done: false, doneAt: null, peeks: 0, history: [], prova: 'no' };
  s.players.push(p);
  return p;
}
export function removePlayer(s, id) { if (s.phase === 'lobby') s.players = s.players.filter((p) => p.id !== id); }

function go(s, phase, now, dur) {
  s.phase = phase;
  s.deadline = dur ? now + dur : null;
  s.seq++;
  s.scene++;
}

// ---------------- tipi di round ----------------
// I primi due round sono sempre "copia" per prendere la mano; poi la memoria a round alterni.
// L'ultimo round è la finale: punti doppi.
export function roundType(s, n) {
  if (n === s.settings.rounds) return 'finale';
  if (s.settings.memory && n >= 3 && n % 2 === 1) return 'memoria';
  return 'copia';
}

// ---------------- gruppi per livello ----------------
// Ognuno costruisce un modello del proprio livello. Se i livelli sono troppi, si uniscono quelli vicini
// (il gruppo prende il livello più basso: meglio un modello un po' più facile che uno troppo difficile).
export function makeGroups(players, same) {
  if (!players.length) return [];
  if (same) {
    const avg = players.reduce((a, p) => a + p.lv, 0) / players.length;
    return [{ lv: clampLv(Math.round(avg - 0.01)), ids: players.map((p) => p.id) }];
  }
  const byLv = new Map();
  for (const p of players) { if (!byLv.has(p.lv)) byLv.set(p.lv, []); byLv.get(p.lv).push(p.id); }
  let g = [...byLv.entries()].sort((a, b) => a[0] - b[0]).map(([lv, ids]) => ({ lv, ids, top: lv }));
  while (g.length > MAX_GROUPS) {
    let best = 0;
    for (let i = 1; i < g.length - 1; i++) if (g[i + 1].lv - g[i].top < g[best + 1].lv - g[best].top) best = i;
    const a = g[best]; const b = g[best + 1];
    g.splice(best, 2, { lv: a.lv, ids: [...a.ids, ...b.ids], top: b.top });
  }
  return g.map(({ lv, ids }) => ({ lv, ids }));
}

export function pickModel(models, lv, used, rng = Math.random) {
  for (const d of [0, -1, 1, -2, 2, -3, 3, -4, 4]) {
    const pool = models.filter((m) => m.lv === lv + d && !used.includes(m.id));
    if (pool.length) return pool[rnd(rng, pool.length)];
  }
  // tutti già usati: si ricomincia
  const pool = models.filter((m) => m.lv === lv);
  return (pool.length ? pool : models)[rnd(rng, (pool.length ? pool : models).length)];
}

// tavoletta su cui si costruisce: il modello ci sta con un po' di margine
export function plateFor(model) {
  return { size: Math.min(10, Math.max(6, Math.max(model.w, model.d) + 2)), height: Math.min(10, model.h + 2) };
}

// colori a disposizione sul telefono: quelli del modello più qualche colore "esca" ai livelli alti
export function paletteFor(model, lv, allColors, rng = Math.random) {
  const own = [...new Set(model.cells.map((c) => c[3]))];
  const extra = [0, 0, 1, 2, 4, 99][lv] ?? 2;
  const others = allColors.filter((c) => !own.includes(c));
  for (let i = others.length - 1; i > 0; i--) { const j = rnd(rng, i + 1); [others[i], others[j]] = [others[j], others[i]]; }
  const set = new Set([...own, ...others.slice(0, extra)]);
  return allColors.filter((c) => set.has(c));
}

// ---------------- avvio ----------------
export function startGame(s, models, allColors, now, rng = Math.random) {
  if (s.phase !== 'lobby' || s.players.length < MIN_PLAYERS) return false;
  s.models = models; // tenuti nello stato: la partita si riprende anche dopo un ricaricamento
  s.colors = allColors;
  s.roundN = 0;
  s.usedModels = [];
  s.players.forEach((p) => { p.score = 0; p.history = []; p.streak = 0; });
  startRound(s, now, rng);
  return true;
}

function startRound(s, now, rng) {
  s.roundN++;
  const type = roundType(s, s.roundN);
  const groups = makeGroups(s.players, s.settings.same).map((g) => {
    const m = pickModel(s.models, g.lv, s.usedModels, rng);
    s.usedModels.push(m.id);
    return { lv: g.lv, ids: g.ids, model: { id: m.id, nome: m.nome, cells: m.cells, w: m.w, d: m.d, h: m.h, lv: m.lv },
      plate: plateFor(m), palette: paletteFor(m, g.lv, s.colors, rng), time: buildTime(m.cells.length) };
  });
  s.round = { n: s.roundN, type, groups, results: {}, buildStart: null, fastest: null };
  s.players.forEach((p) => { p.build = []; p.done = false; p.doneAt = null; p.peeks = 0; p.timeout = false; });
  go(s, 'intro', now, INTRO_TIME);
}

function startMemorize(s, now) {
  const n = Math.max(...s.round.groups.map((g) => g.model.cells.length));
  go(s, 'memorize', now, memorizeTime(n));
}

function startBuild(s, now) {
  s.round.buildStart = now;
  s.round.groups.forEach((g) => { g.deadline = now + g.time; });
  const last = Math.max(...s.round.groups.map((g) => g.deadline));
  go(s, 'build', now, last - now);
}

export function groupOf(s, id) { return s.round ? s.round.groups.findIndex((g) => g.ids.includes(id)) : -1; }

// ---------------- confronto costruzione / modello ----------------
// Si prova ogni rotazione di 90° e ogni spostamento sulla tavoletta e si tiene il migliore:
// non importa dove hai costruito né da che lato. Colore giusto = 1 punto, colore sbagliato = mezzo,
// i mattoncini in più tolgono precisione.
export function compare(target, build) {
  const T = new Map(target.map(([x, y, z, c]) => [`${x},${y},${z}`, c]));
  if (!build.length || !target.length) return { acc: 0, exact: 0, near: 0, extra: build.length, missing: target.length, rot: 0 };
  let best = null;
  const tx = target.map((c) => c[0]); const ty = target.map((c) => c[1]); const tz = target.map((c) => c[2]);
  const tMinX = Math.min(...tx); const tMaxX = Math.max(...tx); const tMinY = Math.min(...ty); const tMaxY = Math.max(...ty);
  const tMinZ = Math.min(...tz);
  for (let rot = 0; rot < 4; rot++) {
    const B = build.map(([x, y, z, c]) => {
      let a = x; let b = y;
      for (let r = 0; r < rot; r++) { const t = a; a = -b; b = t; }
      return [a, b, z, c];
    });
    const bx = B.map((c) => c[0]); const by = B.map((c) => c[1]);
    const bMinX = Math.min(...bx); const bMaxX = Math.max(...bx); const bMinY = Math.min(...by); const bMaxY = Math.max(...by);
    const dz = tMinZ - Math.min(...B.map((c) => c[2]));
    for (let dx = tMinX - bMaxX; dx <= tMaxX - bMinX; dx++) {
      for (let dy = tMinY - bMaxY; dy <= tMaxY - bMinY; dy++) {
        let exact = 0; let near = 0;
        for (const [x, y, z, c] of B) {
          const tc = T.get(`${x + dx},${y + dy},${z + dz}`);
          if (tc === undefined) continue;
          if (tc === c) exact++; else near++;
        }
        const pts = exact + near * 0.5;
        if (!best || pts > best.pts || (pts === best.pts && exact > best.exact)) best = { pts, exact, near, rot };
      }
    }
  }
  const matched = best.exact + best.near;
  const extra = build.length - matched;
  const acc = best.pts / (target.length + extra);
  return { acc: Math.round(acc * 1000) / 1000, exact: best.exact, near: best.near, extra, missing: target.length - matched, rot: best.rot };
}

export function points({ acc, timeFrac, peeks, finale }) {
  const base = Math.round(1000 * acc * Math.max(0.4, 1 - PEEK_PENALTY * peeks));
  const speed = acc >= 0.75 ? Math.round(500 * Math.max(0, Math.min(1, timeFrac))) : 0;
  const perfect = acc >= 1 ? 250 : 0;
  const mult = finale ? 2 : 1;
  return { base, speed, perfect, total: (base + speed + perfect) * mult, mult };
}

const validCell = (c, plate, colors) => Array.isArray(c) && c.length === 4 &&
  [0, 1, 2].every((i) => Number.isInteger(c[i]) && c[i] >= 0) &&
  c[0] < plate.size && c[1] < plate.size && c[2] < plate.height && colors.includes(c[3]);

function scoreRound(s, now) {
  const r = s.round;
  const finale = r.type === 'finale';
  for (const p of s.players) {
    const gi = groupOf(s, p.id);
    if (gi < 0) continue;
    const g = r.groups[gi];
    const cmp = compare(g.model.cells, p.build);
    const end = p.done ? p.doneAt : g.deadline;
    const timeFrac = p.done ? (g.deadline - end) / g.time : 0;
    const pts = points({ acc: cmp.acc, timeFrac, peeks: p.peeks, finale });
    const used = (end - r.buildStart) / g.time;
    // livello che segue la bravura
    const before = p.lv;
    if (cmp.acc >= 0.95 && used <= 0.6) { p.lv = Math.min(5, p.lv + 1); p.streak = 0; }
    else if (cmp.acc >= 0.9) { p.streak++; if (p.streak >= 2) { p.lv = Math.min(5, p.lv + 1); p.streak = 0; } }
    else if (cmp.acc < 0.6) { p.lv = Math.max(1, p.lv - 1); p.streak = 0; }
    else p.streak = 0;
    r.results[p.id] = { ...cmp, ...pts, secs: Math.round((end - r.buildStart) / 1000), done: p.done, timeout: !!p.timeout, peeks: p.peeks,
      group: gi, lvBefore: before, lvAfter: p.lv };
  }
  // bonus al più veloce tra chi ha fatto un lavoro perfetto
  const perfetti = s.players.filter((p) => r.results[p.id]?.acc >= 1 && p.done).sort((a, b) => a.doneAt - b.doneAt);
  if (perfetti.length && s.players.length > 1) {
    const f = perfetti[0];
    r.fastest = f.id;
    r.results[f.id].fastBonus = 100 * (finale ? 2 : 1);
    r.results[f.id].total += r.results[f.id].fastBonus;
  }
  for (const p of s.players) {
    const res = r.results[p.id];
    if (!res) continue;
    p.score += res.total;
    p.history.push({ round: r.n, model: r.groups[res.group].model.id, acc: res.acc, total: res.total, secs: res.secs, lv: res.lvBefore });
  }
  go(s, 'reveal', now, revealDuration(s.players.length));
}

// ---------------- tempo ----------------
export function tick(s, now, rng = Math.random) {
  if (s.phase === 'build') {
    // chi non ha premuto "Fatto" allo scadere del suo tempo consegna quello che ha
    let changed = false;
    s.round.groups.forEach((g) => {
      if (now < g.deadline) return;
      g.ids.forEach((id) => { const p = s.players.find((x) => x.id === id); if (p && !p.done) { p.done = true; p.doneAt = g.deadline; p.timeout = true; changed = true; } });
    });
    if (s.players.every((p) => p.done)) { scoreRound(s, now); return true; }
    if (changed) return true;
  }
  if (s.deadline != null && now >= s.deadline) { advance(s, now, rng); return true; }
  return false;
}

export function advance(s, now, rng = Math.random) {
  switch (s.phase) {
    case 'intro':
      if (s.round.type === 'memoria') startMemorize(s, now); else startBuild(s, now);
      return;
    case 'memorize': startBuild(s, now); return;
    case 'build': scoreRound(s, now); return;
    case 'reveal': go(s, 'scores', now, SCORES_TIME); return;
    case 'scores':
      if (s.roundN >= s.settings.rounds) { go(s, 'end', now, null); return; }
      startRound(s, now, rng);
      return;
    default:
  }
}

// ---------------- azioni dei telefoni ----------------
export function act(s, id, a, now) {
  const p = s.players.find((x) => x.id === id);
  if (!p) return { error: 'Non sei in questa partita.' };
  switch (a.type) {
    case 'prova':
      // prova guidata sul telefono prima della partita: 'in' = sta provando, 'pronto' = l'ha finita
      if (s.phase !== 'lobby') return null;
      if (['no', 'in', 'pronto'].includes(a.stato)) p.prova = p.prova === 'pronto' && a.stato === 'no' ? 'pronto' : a.stato;
      return null;
    case 'level':
      if (s.phase !== 'lobby') return { error: 'Il livello si sceglie prima di iniziare.' };
      p.lv = clampLv(a.lv);
      return null;
    case 'build': case 'done': {
      if (s.phase !== 'build') return { error: 'Adesso non si costruisce.' };
      if (p.done) return { error: 'Hai già consegnato.' };
      const g = s.round.groups[groupOf(s, id)];
      if (!g) return { error: 'Non sei in questo round.' };
      if (!Array.isArray(a.cells) || a.cells.length > 400) return { error: 'Costruzione non valida.' };
      const seen = new Set();
      p.build = a.cells.filter((c) => {
        if (!validCell(c, g.plate, g.palette)) return false;
        const k = `${c[0]},${c[1]},${c[2]}`;
        if (seen.has(k)) return false;
        seen.add(k); return true;
      });
      if (a.type === 'done') { p.done = true; p.doneAt = Math.min(now, g.deadline); }
      if (a.type === 'done' && s.players.every((x) => x.done)) scoreRound(s, now);
      return null;
    }
    case 'peek':
      if (s.phase !== 'build' || s.round.type !== 'memoria') return { error: 'Puoi sbirciare solo nei round a memoria.' };
      if (p.done) return null;
      p.peeks = Math.min(3, p.peeks + 1);
      return null;
    default:
      return { error: 'Azione sconosciuta.' };
  }
}

// comandi dalla TV
export function hostControl(s, cmd, now, rng = Math.random) {
  if (cmd === 'skip') {
    if (['intro', 'memorize', 'reveal', 'scores'].includes(s.phase)) { advance(s, now, rng); return true; }
    if (s.phase === 'build') { s.players.forEach((p) => { if (!p.done) { p.done = true; p.doneAt = now; } }); scoreRound(s, now); return true; }
  }
  if (cmd === 'plus' && s.phase === 'build') {
    s.round.groups.forEach((g) => { g.deadline += 30000; g.time += 30000; });
    s.deadline += 30000;
    return true;
  }
  return false;
}

// ---------------- viste ----------------
const left = (s, now) => (s.deadline == null ? null : Math.max(0, Math.ceil((s.deadline - now) / 1000)));

export function publicView(s, now) {
  const r = s.round;
  const showModel = s.phase !== 'lobby';
  return {
    phase: s.phase, scene: s.scene, seq: s.seq, left: left(s, now),
    settings: s.settings, roundN: s.roundN,
    round: r ? {
      n: r.n, type: r.type, fastest: r.fastest,
      groups: r.groups.map((g) => ({ lv: g.lv, ids: g.ids.map((id) => s.players.findIndex((p) => p.id === id)),
        model: showModel ? g.model : null, left: s.phase === 'build' ? Math.max(0, Math.ceil((g.deadline - now) / 1000)) : null, time: g.time })),
    } : null,
    players: s.players.map((p) => ({
      name: p.name, lv: p.lv, score: p.score, done: p.done, prova: p.prova || 'no', placed: p.build.length, peeks: p.peeks,
      build: ['reveal', 'scores', 'end'].includes(s.phase) ? p.build : null,
      result: r && ['reveal', 'scores', 'end'].includes(s.phase) ? r.results[p.id] || null : null,
      history: s.phase === 'end' ? p.history : null,
    })),
  };
}

export function privateView(s, id, now) {
  const i = s.players.findIndex((p) => p.id === id);
  if (i < 0) return { i: -1 };
  const p = s.players[i];
  const gi = groupOf(s, id);
  const g = gi >= 0 ? s.round.groups[gi] : null;
  return {
    i, lv: p.lv, done: p.done, peeks: p.peeks, group: gi,
    roundKey: s.round ? s.round.n : 0,
    plate: g?.plate || null, palette: g?.palette || null,
    left: g && s.phase === 'build' ? Math.max(0, Math.ceil((g.deadline - now) / 1000)) : null,
    build: p.build,
    target: g && (s.phase === 'build' && s.round.type === 'memoria') ? g.model.cells : null,
    result: s.round?.results[id] || null,
  };
}
