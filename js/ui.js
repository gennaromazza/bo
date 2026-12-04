// Componenti grafici condivisi tra TV e telefono.
import { GRID_COLS } from './board.js';

export const euro = (n) => `${Number(n || 0).toLocaleString('it-IT')} €`;

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Disegna il tabellone. Restituisce l'elenco dei numeri di casella appena rivelati
// rispetto al disegno precedente (per le animazioni).
export function renderBoard(el, puzzle, { pickable = false, onPick } = {}) {
  if (!puzzle) { el.innerHTML = ''; el._prev = null; return []; }
  const key = puzzle.cells.map((c) => (c.used ? 1 : 0)).join('') + puzzle.category;
  const fresh = el._key !== key;
  const prev = fresh ? null : el._prev;
  if (fresh) {
    el.innerHTML = '';
    el.style.gridTemplateColumns = `repeat(${GRID_COLS}, 1fr)`;
    el._cells = puzzle.cells.map((c) => {
      const d = document.createElement('div');
      d.className = 'cell';
      d.style.gridRow = c.row + 1;
      d.style.gridColumn = c.col + 1;
      d.innerHTML = '<span class="n"></span><span class="l"></span>';
      d.addEventListener('click', () => { if (el._pickable && d.classList.contains('hidden')) el._onPick?.(c.num); });
      el.appendChild(d);
      return d;
    });
    el._key = key;
  }
  el._pickable = pickable;
  el._onPick = onPick;
  const newly = [];
  puzzle.cells.forEach((c, i) => {
    const d = el._cells[i];
    const shown = !!c.ch;
    const fl = d.classList.contains('flash');
    d.className = 'cell ' + (!c.used ? 'off' : shown ? 'on' : 'hidden') + (pickable && c.used && !shown ? ' pick' : '') + (fl ? ' flash' : '');
    d.querySelector('.n').textContent = c.used && !shown ? c.num : '';
    d.querySelector('.l').textContent = shown ? c.ch : '';
    if (shown && prev && !prev[i]) newly.push(i);
  });
  el._prev = puzzle.cells.map((c) => !!c.ch);
  if (fresh) return [];
  return newly;
}

// Animazione "casella che si accende" in sequenza.
export function flashCells(el, indices, onEach) {
  indices.forEach((i, k) => {
    const d = el._cells[i];
    const l = d.querySelector('.l');
    l.style.visibility = 'hidden';
    setTimeout(() => {
      d.classList.add('flash');
      onEach?.(k);
      setTimeout(() => { d.classList.remove('flash'); l.style.visibility = ''; }, 900);
    }, k * 500);
  });
}
