// Suoni d'atmosfera sintetizzati: vento, campane, passi, cuore, porte, rivelazioni.
let ctx = null;
let master = null;
let vento = null;

export function avviaAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

function rumore(sec = 2) {
  const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function inviluppo(g, t, att, dur, vol) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

// Vento continuo: rumore filtrato con raffiche lente.
export function ventoOn(vol = 0.12) {
  if (!ctx || vento) return;
  const src = ctx.createBufferSource();
  src.buffer = rumore(4);
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.8;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08;
  const lfoG = ctx.createGain(); lfoG.gain.value = 350;
  lfo.connect(lfoG).connect(f.frequency);
  const g = ctx.createGain(); g.gain.value = 0;
  g.gain.linearRampToValueAtTime(vol, ctx.currentTime + 3);
  src.connect(f).connect(g).connect(master);
  src.start(); lfo.start();
  vento = { src, lfo, g };
}
export function ventoOff() {
  if (!vento) return;
  const v = vento; vento = null;
  v.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 2);
  setTimeout(() => { v.src.stop(); v.lfo.stop(); }, 2200);
}

// Campana: parziali inarmoniche con lunga coda.
export function campana(freq = 196, vol = 0.25, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  [[1, 1], [2.01, .5], [2.43, .35], [3.0, .25], [4.17, .15], [5.4, .08]].forEach(([m, a]) => {
    const o = ctx.createOscillator(); o.frequency.value = freq * m;
    const g = ctx.createGain(); inviluppo(g, t, 0.005, 5 / Math.sqrt(m), vol * a);
    o.connect(g).connect(master); o.start(t); o.stop(t + 6);
  });
}
export function rintocchi(n = 3) { for (let i = 0; i < n; i++) campana(146.8, 0.22, i * 2.2); }

// Battito del cuore.
export function cuore(battiti = 4, intervallo = 0.85) {
  if (!ctx) return;
  for (let i = 0; i < battiti; i++) {
    [0, 0.22].forEach((off, k) => {
      const t = ctx.currentTime + i * intervallo + off;
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
      const g = ctx.createGain(); inviluppo(g, t, 0.01, 0.25, k ? 0.35 : 0.5);
      o.connect(g).connect(master); o.start(t); o.stop(t + 0.3);
    });
  }
}

// Passi lontani nel corridoio.
export function passi(n = 6) {
  if (!ctx) return;
  for (let i = 0; i < n; i++) {
    const t = ctx.currentTime + i * 0.55 + Math.random() * 0.05;
    const s = ctx.createBufferSource(); s.buffer = rumore(0.2);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    const g = ctx.createGain(); inviluppo(g, t, 0.005, 0.12, 0.25 * (0.5 + i / n));
    s.connect(f).connect(g).connect(master); s.start(t);
  }
}

// Porta che cigola.
export function porta() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'sawtooth';
  o.frequency.setValueAtTime(140, t);
  for (let k = 1; k <= 12; k++) o.frequency.linearRampToValueAtTime(130 + Math.random() * 90, t + k * 0.12);
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 6;
  const g = ctx.createGain(); inviluppo(g, t, 0.1, 1.6, 0.08);
  o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + 1.7);
}

// Accordo lungo: cupo per il Traditore, luminoso per il Leale.
function accordo(freqs, dur, vol, tipo = 'sawtooth') {
  const t = ctx.currentTime;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(2200, t + dur * 0.4);
  f.connect(master);
  freqs.forEach((fr) => {
    [-4, 4].forEach((det) => {
      const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = fr; o.detune.value = det;
      const g = ctx.createGain(); inviluppo(g, t, 0.6, dur, vol);
      o.connect(g).connect(f); o.start(t); o.stop(t + dur + 0.1);
    });
  });
}
export function rivelaTraditore() { if (!ctx) return; accordo([55, 82.4, 116.5, 155.6], 5, 0.06); colpo(); }
export function rivelaLeale() { if (!ctx) return; accordo([220, 277.2, 329.6, 440], 4.5, 0.04, 'triangle'); campana(523, 0.12, 0.2); }

// Colpo di tamburo profondo.
export function colpo(when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.8);
  const g = ctx.createGain(); inviluppo(g, t, 0.005, 1.2, 0.7);
  o.connect(g).connect(master); o.start(t); o.stop(t + 1.3);
  const s = ctx.createBufferSource(); s.buffer = rumore(1);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
  const g2 = ctx.createGain(); inviluppo(g2, t, 0.005, 0.6, 0.25);
  s.connect(f).connect(g2).connect(master); s.start(t);
}

// Crescendo di tensione (prima di una rivelazione).
export function tensione(sec = 4) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(55, t); o.frequency.linearRampToValueAtTime(110, t + sec);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(200, t); f.frequency.linearRampToValueAtTime(1500, t + sec);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + sec); g.gain.exponentialRampToValueAtTime(0.0001, t + sec + 0.1);
  o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + sec + 0.2);
}
