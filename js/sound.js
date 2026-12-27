// Effetti sonori sintetizzati (nessun file audio da scaricare).
// Due uscite separate: gli effetti e la musica (js/musica.js), ognuna col suo volume.
let ctx = null;
let muted = false;
let fx = null; // uscita degli effetti
let musica = null; // uscita della musica
let volMusica = 0.6;
let rumoreBuf = null;

export function unlockAudio() {
  // su un browser senza audio (qualche TV) si gioca lo stesso, in silenzio
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      fx = ctx.createGain(); fx.connect(ctx.destination);
      musica = ctx.createGain(); musica.gain.value = volMusica; musica.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
// per js/musica.js: il contesto audio (null finché nessuno ha toccato la pagina) e l'uscita della musica
export const audio = () => (ctx && ctx.state === 'running' ? ctx : null);
export const uscitaMusica = () => musica;
export function setVolumeMusica(v) {
  volMusica = v;
  if (musica) musica.gain.setTargetAtTime(v, ctx.currentTime, 0.15);
}
// abbassa un momento la musica (mentre parla la voce): k = quanto resta, da 0 a 1
export function abbassaMusica(k) { if (musica) musica.gain.setTargetAtTime(volMusica * k, ctx.currentTime, 0.12); }

function tone(freq, dur, { type = 'sine', vol = 0.2, when = 0, slide = 0, attack = 0.01 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(fx);
  o.start(t);
  o.stop(t + dur + 0.05);
}

// Un soffio di rumore filtrato: serve per applausi, colpi e scatti.
export function rumore(c, uscita, t, dur, { freq = 2000, q = 1, vol = 0.2, tipo = 'bandpass' } = {}) {
  if (!rumoreBuf) {
    rumoreBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = rumoreBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = rumoreBuf;
  src.loop = true;
  const f = c.createBiquadFilter();
  f.type = tipo; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(uscita);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}
function soffio(dur, opts = {}) { if (ctx && !muted) rumore(ctx, fx, ctx.currentTime + (opts.when || 0), dur, opts); }

// applauso: tanti battimani brevi, fitti all'inizio e poi più radi
function applauso(dur = 2.6, when = 0) {
  if (!ctx || muted) return;
  const n = Math.round(dur * 55);
  for (let i = 0; i < n; i++) {
    const x = Math.random();
    const t = when + x * x * dur + Math.random() * 0.05;
    soffio(0.07, { when: t, freq: 900 + Math.random() * 1600, q: 0.8, vol: 0.05 * (1 - (t - when) / (dur + 0.3)) + 0.01 });
  }
}
const SCALA = [523, 587, 659, 784, 880, 1046, 1175, 1318, 1568, 1760];

export const sfx = {
  // scatto della ruota: un colpetto di legno
  tick: () => { soffio(0.03, { freq: 2600, q: 3, vol: 0.16 }); tone(1500, 0.03, { type: 'triangle', vol: 0.05 }); },
  ding: (when = 0) => { tone(1318, 0.5, { vol: 0.18, when }); tone(1975, 0.4, { vol: 0.08, when }); },
  // lettera che si gira sul tabellone: ogni lettera un po' più acuta della precedente
  letter: (k = 0) => { const f = SCALA[Math.min(k, SCALA.length - 1)]; tone(f, 0.55, { vol: 0.18 }); tone(f * 2, 0.35, { vol: 0.06 }); tone(f * 3, 0.2, { vol: 0.03 }); },
  buzz: () => tone(110, 0.6, { type: 'sawtooth', vol: 0.15 }),
  // lettera che non c'è: un tonfo sordo
  thud: () => { tone(150, 0.35, { type: 'sine', vol: 0.3, slide: -90 }); soffio(0.12, { freq: 300, q: 0.7, vol: 0.12 }); },
  bankrupt: () => {
    [392, 370, 349, 262].forEach((f, i) => tone(f, i === 3 ? 0.9 : 0.28, { type: 'sawtooth', vol: 0.13, when: i * 0.26, slide: i === 3 ? -120 : -12 }));
    tone(70, 0.7, { vol: 0.3, when: 0.8, slide: -30 });
    soffio(0.5, { when: 0.8, freq: 200, q: 0.5, vol: 0.15 });
  },
  pass: () => { tone(500, 0.15, { type: 'triangle', vol: 0.15 }); tone(350, 0.3, { type: 'triangle', vol: 0.15, when: 0.15 }); },
  win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.18, when: i * 0.12 })),
  start: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.15, when: i * 0.1 })),
  join: () => tone(880, 0.15, { type: 'triangle', vol: 0.15 }),
  mystery: () => [300, 400, 300, 400, 600].forEach((f, i) => tone(f, 0.15, { type: 'square', vol: 0.06, when: i * 0.12 })),
  timer: () => tone(660, 0.08, { type: 'square', vol: 0.05 }),
  // ---- ruota: dove si ferma ----
  prize: () => { soffio(0.05, { freq: 1800, q: 2, vol: 0.2 }); tone(784, 0.25, { type: 'triangle', vol: 0.14 }); tone(1046, 0.4, { type: 'triangle', vol: 0.14, when: 0.1 }); },
  bigPrize: () => { [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => tone(f, 0.35, { type: 'triangle', vol: 0.13, when: i * 0.07 })); applauso(1.2, 0.2); },
  // spicchio MISTERO: tremolio in attesa della scelta
  suspense: () => { for (let i = 0; i < 14; i++) tone(i % 2 ? 233 : 220, 0.13, { type: 'triangle', vol: 0.09, when: i * 0.12 }); tone(110, 1.7, { type: 'sine', vol: 0.12 }); },
  // ---- conto alla rovescia: più urgente man mano che il tempo finisce ----
  clock: (left) => {
    const f = left <= 3 ? 1100 : left <= 5 ? 900 : 700;
    tone(f, 0.07, { type: 'square', vol: left <= 5 ? 0.08 : 0.04 });
    if (left <= 5) tone(f, 0.07, { type: 'square', vol: 0.06, when: 0.5 });
    if (left <= 3) { tone(f, 0.06, { type: 'square', vol: 0.06, when: 0.25 }); tone(f, 0.06, { type: 'square', vol: 0.06, when: 0.75 }); }
  },
  // ---- momenti forti ----
  // frase indovinata: fanfara e applauso
  fanfare: () => {
    const ottoni = (f, when, dur) => { tone(f, dur, { type: 'sawtooth', vol: 0.07, when, attack: 0.03 }); tone(f * 1.005, dur, { type: 'square', vol: 0.03, when, attack: 0.03 }); };
    [[523, 0, 0.16], [523, 0.17, 0.16], [523, 0.34, 0.16], [659, 0.51, 0.3], [587, 0.83, 0.16], [659, 1.0, 0.16], [784, 1.17, 0.9]].forEach(([f, w, d]) => { ottoni(f, w, d); ottoni(f * 1.5, w, d); });
    ottoni(1046, 1.17, 0.9);
    applauso(3, 0.4);
  },
  // fine partita: la sigla del vincitore
  champion: () => {
    const n = [[523, 0], [659, 0.15], [784, 0.3], [1046, 0.45], [784, 0.75], [1046, 0.9], [1318, 1.05], [1175, 1.5], [1318, 1.65], [1568, 1.8]];
    n.forEach(([f, w], i) => { const d = i === n.length - 1 ? 1.4 : 0.3; tone(f, d, { type: 'sawtooth', vol: 0.07, when: w, attack: 0.02 }); tone(f / 2, d, { type: 'triangle', vol: 0.1, when: w }); });
    [0, 0.45, 1.05, 1.8].forEach((w) => { tone(65, 0.3, { vol: 0.3, when: w, slide: -25 }); soffio(0.25, { when: w, freq: 5000, q: 0.5, vol: 0.08, tipo: 'highpass' }); });
    applauso(5, 0.6);
  },
  applause: (dur) => applauso(dur),
  // sul telefono: tocca a te
  turn: () => { tone(784, 0.14, { type: 'triangle', vol: 0.2 }); tone(1046, 0.14, { type: 'triangle', vol: 0.2, when: 0.14 }); tone(1318, 0.3, { type: 'triangle', vol: 0.2, when: 0.28 }); },
};
