// Voce che conduce Gira & Indovina: la TV dice ad alta voce quello che succede.
// Usa la sintesi vocale del browser (niente file audio). Mentre parla, la musica si abbassa.
import { abbassaMusica } from './sound.js';

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
let attiva = true;
let voce = null;

function scegliVoce() {
  if (!synth) return;
  const tutte = synth.getVoices().filter((v) => /^it/i.test(v.lang));
  const pref = [/google/i, /natural|neural|online/i, /alice|federica|elsa|paola|isabella|giulia|luca|cosimo/i];
  voce = null;
  for (const re of pref) { voce = tutte.find((v) => re.test(v.name)); if (voce) break; }
  voce = voce || tutte[0] || null;
}
if (synth) { scegliVoce(); if (synth.addEventListener) synth.addEventListener('voiceschanged', scegliVoce); }

export const voceDisponibile = () => !!synth;
export function setVoce(on) { attiva = on; if (!on) zitto(); }
export function zitto() { try { if (synth) synth.cancel(); } catch { /* ignora */ } }

// la musica resta bassa finché la voce parla
let inAscolto = null;
function seguiMusica() {
  if (inAscolto) return;
  abbassaMusica(0.3);
  inAscolto = setInterval(() => {
    if (synth.speaking || synth.pending) return;
    clearInterval(inAscolto); inAscolto = null;
    abbassaMusica(1);
  }, 250);
}

// Rende leggibile ad alta voce un messaggio pensato per lo schermo.
export function daLeggere(t) {
  return String(t || '')
    .replace(/[«»"]/g, '')
    .replace(/\s*·\s*/g, ', ')
    .replace(/\+\s*(\d)/g, '$1')
    .replace(/(\d)\.(\d{3})/g, '$1$2')
    .replace(/€/g, 'euro')
    .replace(/\(([^)]*)\)/g, ', $1,')
    .replace(/\.\.\.$/, '.')
    .trim();
}

// testo: una frase o un elenco di frasi. subito: interrompe quello che si stava dicendo.
export function parla(testo, { subito = false } = {}) {
  if (!synth || !attiva) return;
  if (subito) zitto();
  const frasi = (Array.isArray(testo) ? testo : [testo]).map(daLeggere).filter(Boolean);
  if (!frasi.length) return;
  try {
    for (const f of frasi) {
      const u = new SpeechSynthesisUtterance(f);
      u.lang = 'it-IT';
      if (voce) u.voice = voce;
      u.rate = 1.02;
      u.pitch = 1;
      synth.speak(u);
    }
    seguiMusica();
  } catch { /* su questo browser la voce non funziona: si gioca lo stesso */ }
}
