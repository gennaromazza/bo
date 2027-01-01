// Musica, canzoni ed effetti registrati (suoni/*.mp3, da strumenti/musica-domino.py): la TV li suona e basta.
import { audio, uscitaMusica, isMuted } from '../../js/sound.js';
const BRANI = { attesa: 30.4762, gioco: 35.5556, intesa: 29.0909, finale: 31.3043, vittoria: 25.2632 }; // durata esatta di un giro
const EFFETTI = ['fila', 'tonfo', 'boing', 'prenota', 'sigla', 'fuochi', 'tessera'];
export const BPM = { martino: 112, jingle: 150, gioia: 120, elisa: 92, primavera: 108, toreador: 112, mobile: 138, astro: 96, saints: 88, auguri: 112, danubio: 84, cancan: 144, fattoria: 132, cucaracha: 126, turca: 120, serenata: 132, tell: 152, ninna: 84 };
const pronti = new Map(); const recenti = [];
function carica(n) { if (!pronti.has(n)) { const p = fetch(`suoni/${n}.mp3`).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => { audio().decodeAudioData(b, ok, no); })); pronti.set(n, p); p.catch(() => pronti.delete(n)); } return pronti.get(n); }
// in memoria restano gli effetti e gli ultimi tre brani
function usato(n) { const i = recenti.indexOf(n); if (i >= 0) recenti.splice(i, 1); recenti.push(n); while (recenti.length > 3) pronti.delete(recenti.shift()); }
let voglio = null; let suona = null; let daCanzone = 0;
function ferma(dolce = 0.15) { const c = audio(); if (!suona || !c) return; const { src, g } = suona; suona = null; g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0.0001, c.currentTime, dolce); setTimeout(() => { try { src.stop(); g.disconnect(); } catch { /* ignora */ } }, 900); }
function parte(nome, chiave, { giro = null, da = 0, vol = 0.8, fuori }) {
  const c = audio(); if (!c) return; const t0 = Date.now();
  carica(nome).then((buf) => { if (voglio !== chiave || suona?.chiave === chiave) return; ferma(); const src = c.createBufferSource(); const g = c.createGain(); src.buffer = buf; let via = da + (giro ? 0 : (Date.now() - t0) / 1000); if (giro) { src.loop = true; src.loopStart = 0.12; src.loopEnd = 0.12 + giro; via = 0.12; } if (via >= buf.duration) return; g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.linearRampToValueAtTime(vol, c.currentTime + (giro ? 0.5 : 0.08)); src.connect(g); g.connect(fuori); src.start(0, via); suona = { chiave, src, g }; usato(nome); }).catch(() => { /* senza musica si gioca lo stesso */ });
}
export function musica(nome) { if (voglio === nome && (suona?.chiave === nome || !nome)) return; voglio = nome; if (!nome) { ferma(); return; } parte(nome, nome, { giro: BRANI[nome], fuori: uscitaMusica() }); }
// la canzone da indovinare: si sente anche con la musica di sottofondo spenta, perché serve per giocare
export function canzone(file, secondi) { const k = 'canzone-' + file; daCanzone = Date.now() - secondi * 1000; if (voglio === k && suona?.chiave === k) return; voglio = k; const c = audio(); if (c) parte(k, k, { da: secondi, vol: 0.6, fuori: c.destination }); }
export function prepara() { if (audio()) EFFETTI.forEach((n) => carica(n).catch(() => {})); }
export function effetto(nome, vol = 0.8) { const c = audio(); if (!c || isMuted()) return; carica(nome).then((buf) => { const s = c.createBufferSource(); const g = c.createGain(); g.gain.value = vol; s.buffer = buf; s.connect(g); g.connect(c.destination); s.start(); }).catch(() => {}); }
// se l'audio si sblocca in ritardo si riprova finché suona la cosa giusta
if (typeof window !== 'undefined') setInterval(() => { if (!voglio || suona?.chiave === voglio || !audio()) return; prepara(); if (BRANI[voglio]) parte(voglio, voglio, { giro: BRANI[voglio], fuori: uscitaMusica() }); else parte(voglio, voglio, { da: (Date.now() - daCanzone) / 1000, vol: 0.6, fuori: audio().destination }); }, 1200);
