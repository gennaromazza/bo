// Piccole cose usate sia dalla TV sia dai telefoni.
export const PREFIX = 'coppie-geniali-v1-';
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pti = (n) => Number(n || 0).toLocaleString('it-IT');

const TINTE = ['#e2445c', '#2f7de1', '#ff9f1c', '#2bb673', '#8e5bd8', '#ff6fae', '#19b5c9', '#9a6a3a'];
export const tinta = (i) => TINTE[i % TINTE.length];

// logo scritto a pennarello, una lettera per colore
export function logo(testo = 'COPPIE GENIALI') {
  const col = ['#e2445c', '#2f7de1', '#ff9f1c', '#2bb673', '#8e5bd8'];
  let k = 0;
  return [...testo].map((ch) => (ch === '\n' ? '<span class="a-capo"></span>' : ch === ' ' ? '<span class="sp"></span>'
    : `<span class="m" style="color:${col[k++ % col.length]};--r:${((k * 37) % 9) - 4}deg">${esc(ch)}</span>`)).join('');
}
