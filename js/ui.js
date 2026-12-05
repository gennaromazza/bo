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

// Classifica in tempo reale: ordina per montepremi gioco, poi per montepremi manche.
// Restituisce [{ i, pos }] dove i è l'indice del giocatore e pos la posizione (1 = primo; pari merito = stessa posizione).
export function ranking(players) {
  const order = players.map((p, i) => ({ i, g: p.game || 0, m: p.manche || 0 }))
    .sort((a, b) => b.g - a.g || b.m - a.m || a.i - b.i);
  let pos = 0;
  return order.map((o, k) => {
    if (k === 0 || o.g !== order[k - 1].g || o.m !== order[k - 1].m) pos = k + 1;
    return { i: o.i, pos };
  });
}

// Animazione "FLIP": gli elementi con data-key scivolano nella nuova posizione.
export function flipRender(container, html) {
  const before = new Map();
  container.querySelectorAll('[data-key]').forEach((el) => before.set(el.dataset.key, el.getBoundingClientRect()));
  container.innerHTML = html;
  container.querySelectorAll('[data-key]').forEach((el) => {
    const old = before.get(el.dataset.key);
    if (!old) return;
    const now = el.getBoundingClientRect();
    const dx = old.left - now.left;
    const dy = old.top - now.top;
    if (!dx && !dy) return;
    el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
}
