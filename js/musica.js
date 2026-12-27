// Musica di sottofondo, composta qui e suonata dal browser nota per nota (nessun file da scaricare).
// Tre atmosfere: 'attesa' (sala d'attesa, allegra), 'gioco' (tappeto leggero mentre si gioca),
// 'finale' (ultimo round, più incalzante). suona(null) la ferma.
import { audio, uscitaMusica, rumore } from './sound.js';

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
// accordi: nota di base (midi) e intervalli
const acc = (base, ...note) => ({ base, note });
const MAGG = [0, 4, 7]; const MIN = [0, 3, 7];

const BRANI = {
  attesa: {
    bpm: 116,
    accordi: [acc(48, ...MAGG), acc(48, ...MAGG), acc(45, ...MIN), acc(45, ...MIN), acc(41, ...MAGG), acc(43, ...MAGG), acc(48, ...MAGG), acc(43, ...MAGG)],
    // melodia: per ogni battuta, [passo, nota, durata in passi]
    melodia: [
      [[0, 76, 2], [2, 79, 2], [4, 84, 4], [10, 79, 2], [12, 76, 4]],
      [[0, 74, 2], [2, 76, 2], [4, 79, 6], [12, 72, 4]],
      [[0, 72, 2], [2, 76, 2], [4, 81, 4], [10, 76, 2], [12, 72, 4]],
      [[0, 71, 2], [2, 72, 2], [4, 76, 8]],
      [[0, 77, 2], [2, 81, 2], [4, 84, 4], [10, 81, 2], [12, 77, 4]],
      [[0, 79, 2], [2, 83, 2], [4, 86, 4], [10, 83, 2], [12, 79, 4]],
      [[0, 84, 3], [4, 79, 2], [6, 76, 2], [8, 72, 6]],
      [[0, 74, 2], [4, 79, 2], [8, 83, 2], [12, 86, 4]],
    ],
    passo(m, p, a, b) {
      if (p === 0 || p === 6 || p === 8 || p === 14) m.nota(a.base + (p === 8 ? 7 : 0), 2.2, { tipo: 'triangle', vol: 0.2 });
      if (p === 4 || p === 12) { a.note.forEach((n) => m.nota(a.base + 12 + n, 1.4, { tipo: 'square', vol: 0.035 })); m.colpo('rullante', 0.05); }
      if (p === 0 || p === 8) m.colpo('cassa', 0.22);
      if (p % 2 === 0) m.colpo('piatto', p % 4 === 2 ? 0.035 : 0.018);
      for (const [quando, nota, dur] of this.melodia[b]) if (quando === p) m.nota(nota, dur * 0.95, { tipo: 'triangle', vol: 0.085 });
    },
  },
  gioco: {
    bpm: 92,
    accordi: [acc(50, 0, 3, 7, 10), acc(43, 0, 4, 7, 10), acc(48, 0, 4, 7, 11), acc(45, 0, 4, 7, 10)],
    passo(m, p, a) {
      // basso che cammina, un colpo ogni quarto
      if (p % 4 === 0) m.nota(a.base - 12 + [0, a.note[1], 7, a.note[1]][p / 4], 3.6, { tipo: 'triangle', vol: 0.17 });
      // accordo tenuto, appena accennato
      if (p === 0) a.note.forEach((n) => m.nota(a.base + 12 + n, 15, { tipo: 'sine', vol: 0.03, attacco: 0.25 }));
      if (p % 4 === 2) m.colpo('piatto', 0.022);
      if (p === 4 || p === 12) m.colpo('spazzola', 0.03);
      // qualche nota di vibrafono, ogni volta diversa
      if ((p === 0 || p === 6 || p === 10) && Math.random() < 0.4) m.nota(a.base + 24 + a.note[Math.floor(Math.random() * a.note.length)], 5, { tipo: 'sine', vol: 0.06 });
    },
  },
  finale: {
    bpm: 128,
    accordi: [acc(45, ...MIN), acc(41, ...MAGG), acc(48, ...MAGG), acc(40, ...MAGG)],
    passo(m, p, a) {
      if (p % 2 === 0) m.nota(a.base - 12 + (p % 8 === 6 ? 12 : 0), 1.6, { tipo: 'sawtooth', vol: 0.09 });
      if (p % 4 === 0) m.colpo('cassa', 0.24);
      if (p === 4 || p === 12) m.colpo('rullante', 0.07);
      m.colpo('piatto', p % 2 ? 0.012 : 0.028);
      if (p === 0 || p === 3 || p === 6 || p === 10) a.note.forEach((n) => m.nota(a.base + 12 + n, 1.2, { tipo: 'square', vol: 0.03 }));
      // arpeggio che sale e scende
      const giro = [0, 1, 2, 1];
      m.nota(a.base + 24 + a.note[giro[p % 4]] + (p % 8 >= 4 ? 12 : 0), 0.9, { tipo: 'triangle', vol: 0.045 });
    },
  },
};

let attuale = null; // { nome, brano, bus, passo, quando }
let orologio = null;

// Gli strumenti: suonano al tempo "t" del passo in corso.
function strumenti(c, bus, t, durPasso) {
  return {
    nota(midi, passi, { tipo = 'sine', vol = 0.1, attacco = 0.012 } = {}) {
      const o = c.createOscillator(); const g = c.createGain();
      const dur = passi * durPasso;
      o.type = tipo; o.frequency.value = hz(midi);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attacco);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(bus);
      o.start(t); o.stop(t + dur + 0.03);
    },
    colpo(quale, vol) {
      if (quale === 'cassa') {
        const o = c.createOscillator(); const g = c.createGain();
        o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.2);
      } else if (quale === 'rullante') rumore(c, bus, t, 0.11, { freq: 1800, q: 0.7, vol });
      else if (quale === 'spazzola') rumore(c, bus, t, 0.18, { freq: 3500, q: 0.5, vol });
      else rumore(c, bus, t, 0.04, { freq: 7000, q: 1, vol, tipo: 'highpass' });
    },
  };
}

function avanti() {
  const c = audio();
  if (!c || !attuale) return;
  const a = attuale;
  const durPasso = 60 / a.brano.bpm / 4;
  // la scheda era in secondo piano: si riparte da adesso, senza rincorrere le note perse
  if (a.quando < c.currentTime - 0.3) a.quando = c.currentTime + 0.05;
  while (a.quando < c.currentTime + 0.4) {
    const battuta = Math.floor(a.passo / 16) % a.brano.accordi.length;
    a.brano.passo(strumenti(c, a.bus, a.quando, durPasso), a.passo % 16, a.brano.accordi[battuta], battuta);
    a.passo++;
    a.quando += durPasso;
  }
}

// Cambia atmosfera (o ferma la musica con null). Si può chiamare a ogni ridisegno: se è già quella, non fa niente.
export function suona(nome) {
  const c = audio();
  if (!c) { attuale = nome && BRANI[nome] ? { nome, inAttesa: true } : null; return; }
  if (attuale && attuale.nome === nome && !attuale.inAttesa) return;
  if (attuale && attuale.bus) {
    // la musica di prima sfuma
    const v = attuale.bus;
    v.gain.setTargetAtTime(0.0001, c.currentTime, 0.25);
    setTimeout(() => { try { v.disconnect(); } catch { /* ignora */ } }, 1500);
  }
  if (!nome || !BRANI[nome]) { attuale = null; return; }
  const bus = c.createGain();
  bus.gain.setValueAtTime(0.0001, c.currentTime);
  bus.gain.setTargetAtTime(1, c.currentTime + 0.2, 0.3);
  // un filtro toglie le punte troppo acute: deve restare un sottofondo
  const filtro = c.createBiquadFilter();
  filtro.type = 'lowpass'; filtro.frequency.value = 4200;
  bus.connect(filtro); filtro.connect(uscitaMusica());
  attuale = { nome, brano: BRANI[nome], bus, passo: 0, quando: c.currentTime + 0.3 };
  if (!orologio) orologio = setInterval(avanti, 100);
  avanti();
}
// Da chiamare quando l'audio si sblocca (primo tocco): parte la musica che era stata chiesta prima.
export function riprendi() { if (attuale && attuale.inAttesa) suona(attuale.nome); }
export const inMusica = () => (attuale ? attuale.nome : null);
