// Piccole cose usate sia dalla TV sia dai telefoni.
export const PREFIX = 'mastro-mattoncino-v1-';
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export const pti = (n) => Number(n || 0).toLocaleString('it-IT');
export const perc = (a) => Math.round((a || 0) * 100) + '%';

const TINTE = ['#e0262f', '#1f5fd6', '#ff8a1f', '#1f9e4a', '#8a4fd8', '#ff7fb5', '#47b8ef', '#8a5a2b'];
export const tinta = (i) => TINTE[i % TINTE.length];

export function logo(testo = 'MASTRO MATTONCINO') {
  const col = ['#e0262f', '#ffb000', '#1f9e4a', '#1f5fd6', '#ff8a1f', '#8a4fd8'];
  let k = 0;
  return [...testo].map((ch) => (ch === '\n' ? '<span class="a-capo"></span>' : ch === ' ' ? '<span class="sp"></span>' : `<span class="m" style="background:${col[k++ % col.length]}">${esc(ch)}</span>`)).join('');
}

export const stelle = (lv) => `<span class="stelle">${'★'.repeat(lv)}<span class="off">${'★'.repeat(5 - lv)}</span></span>`;

export const TIPI = {
  copia: { titolo: 'Copia!', spiega: 'Il modello resta sulla TV: rifallo uguale, più in fretta che puoi.' },
  memoria: { titolo: 'A memoria!', spiega: 'Guardalo bene: tra poco sparisce e dovrai ricostruirlo a memoria.' },
  finale: { titolo: 'Finale!', spiega: "Ultimo round: punti doppi per tutti!" },
};
