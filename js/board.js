// Tabellone: 52 caselle su 4 righe (12, 14, 14, 12), numerate da 1 a 52.
export const ROW_WIDTHS = [12, 14, 14, 12];
export const GRID_COLS = 14;

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

// Lettera "base" (senza accento), oppure null se il carattere non è una lettera.
export function baseLetter(ch) {
  const b = ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  return /^[A-Z]$/.test(b) ? b : null;
}

export const isVowel = (l) => VOWELS.has(l);
export const CONSONANTS = 'BCDFGHJKLMNPQRSTVWXYZ'.split('');
export const VOWEL_LIST = ['A', 'E', 'I', 'O', 'U'];

// Ordine di preferenza delle righe da usare in base al numero di righe necessarie.
const CANDIDATES = [[1], [2], [1, 2], [0, 1, 2], [1, 2, 3], [0, 1, 2, 3]];

function greedy(words, rows) {
  const lines = rows.map(() => []);
  let r = 0;
  for (const w of words) {
    while (r < rows.length) {
      const cur = lines[r].join(' ');
      const len = cur ? cur.length + 1 + w.length : w.length;
      if (len <= ROW_WIDTHS[rows[r]]) { lines[r].push(w); break; }
      if (!cur) return null; // la parola da sola non entra nella riga
      r++;
    }
    if (r >= rows.length) return null;
  }
  if (lines.some((l) => l.length === 0)) return null;
  return lines.map((l) => l.join(' '));
}

// Restituisce le 52 caselle: { num, row, col, ch } dove ch è il carattere della
// frase (null = casella vuota/annerita). Restituisce null se la frase non entra.
export function layoutPhrase(text) {
  const words = text.toUpperCase().trim().split(/\s+/).filter(Boolean);
  for (const rows of CANDIDATES) {
    const lines = greedy(words, rows);
    if (!lines) continue;
    const cells = [];
    let num = 1;
    ROW_WIDTHS.forEach((w, row) => {
      const offset = (GRID_COLS - w) / 2;
      const li = rows.indexOf(row);
      const line = li >= 0 ? lines[li] : '';
      const start = Math.floor((w - line.length) / 2);
      for (let i = 0; i < w; i++) {
        const c = i - start;
        let ch = c >= 0 && c < line.length ? line[c] : null;
        if (ch === ' ') ch = null;
        cells.push({ num: num++, row, col: offset + i, ch });
      }
    });
    return cells;
  }
  return null;
}

// Confronto soluzioni: ignora accenti, maiuscole, spazi e punteggiatura.
export function normalizeAnswer(s) {
  return (s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toUpperCase().replace(/[^A-Z0-9]/g, '');
}
