// Musica ed effetti registrati (suoni/*.mp3, composti da strumenti/musica-caveau.py): la TV li suona e basta, senza calcolare niente.
import { audio, uscitaMusica, isMuted } from '../../js/sound.js';

// durata esatta di un giro: il file ha un quarto di secondo in più ai due capi, così il giro non ha scalini
const BRANI = { attesa: 32.5424, gioco: 36.9231, duello: 27.8261, miccia: 25.6, caveau: 43.6364, vittoria: 29.0909 };
const EFFETTI = ['porta', 'fulmine', 'scoppio', 'monete', 'serratura', 'errore', 'sipario'];
const pronti = new Map(); // nome -> promessa del suono decodificato

function carica(nome) {
  if (!pronti.has(nome)) {
    const p = fetch(`suoni/${nome}.mp3`).then((r) => { if (!r.ok) throw new Error(nome); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => { audio().decodeAudioData(b, ok, no); }));
    pronti.set(nome, p); p.catch(() => pronti.delete(nome));
  }
  return pronti.get(nome);
}
// gli effetti si preparano subito, i brani quando servono; in memoria restano al massimo tre brani
export function prepara() { if (audio()) EFFETTI.forEach((n) => carica(n).catch(() => {})); }

let voglio = null; let suona = null; // { nome, src, g }
const recenti = [];
export function musica(nome) {
  voglio = nome; const c = audio(); if (!c || suona?.nome === nome) return;
  if (!nome) { ferma(); return; }
  carica(nome).then((buf) => {
    if (voglio !== nome || suona?.nome === nome) return;
    ferma(); const src = c.createBufferSource(); const g = c.createGain(); src.buffer = buf; src.loop = true; src.loopStart = 0.12; src.loopEnd = 0.12 + BRANI[nome];
    g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.linearRampToValueAtTime(0.8, c.currentTime + 0.5); src.connect(g); g.connect(uscitaMusica()); src.start(0, 0.12); suona = { nome, src, g };
    const i = recenti.indexOf(nome); if (i >= 0) recenti.splice(i, 1); recenti.push(nome); while (recenti.length > 3) pronti.delete(recenti.shift());
  }).catch(() => { /* senza musica si gioca lo stesso */ });
}
function ferma() { const c = audio(); if (!suona || !c) return; const { src, g } = suona; suona = null; g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0.0001, c.currentTime, 0.18); setTimeout(() => { try { src.stop(); g.disconnect(); } catch { /* ignora */ } }, 1200); }
export const riprendi = () => { if (voglio) musica(voglio); };
// su una chiavetta lenta l'audio si sblocca con qualche istante di ritardo: si riprova finché la musica giusta non suona
if (typeof window !== 'undefined') setInterval(() => { if (voglio && suona?.nome !== voglio && audio()) { prepara(); riprendi(); } }, 1200);
export function effetto(nome, vol = 0.9) {
  const c = audio(); if (!c || isMuted()) return;
  carica(nome).then((buf) => { const s = c.createBufferSource(); const g = c.createGain(); g.gain.value = vol; s.buffer = buf; s.connect(g); g.connect(c.destination); s.start(); }).catch(() => {});
}
