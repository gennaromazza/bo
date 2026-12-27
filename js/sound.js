// Effetti sonori sintetizzati (nessun file audio da scaricare).
let ctx = null;
let muted = false;

export function unlockAudio() {
  // su un browser senza audio (qualche TV) si gioca lo stesso, in silenzio
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', vol = 0.2, when = 0, slide = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  tick: () => tone(1800, 0.03, { type: 'square', vol: 0.05 }),
  ding: (when = 0) => { tone(1318, 0.5, { vol: 0.18, when }); tone(1975, 0.4, { vol: 0.08, when }); },
  buzz: () => tone(110, 0.6, { type: 'sawtooth', vol: 0.15 }),
  bankrupt: () => { tone(300, 0.9, { type: 'sawtooth', vol: 0.15, slide: -250 }); },
  pass: () => { tone(500, 0.15, { type: 'triangle', vol: 0.15 }); tone(350, 0.3, { type: 'triangle', vol: 0.15, when: 0.15 }); },
  win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.18, when: i * 0.12 })),
  start: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.15, when: i * 0.1 })),
  join: () => tone(880, 0.15, { type: 'triangle', vol: 0.15 }),
  mystery: () => [300, 400, 300, 400, 600].forEach((f, i) => tone(f, 0.15, { type: 'square', vol: 0.06, when: i * 0.12 })),
  timer: () => tone(660, 0.08, { type: 'square', vol: 0.05 }),
};
