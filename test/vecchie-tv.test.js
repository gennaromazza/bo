// I file per le vecchie TV devono corrispondere ai sorgenti: node test/vecchie-tv.test.js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GIOCHI, CSS, impronta } from '../strumenti/impronta.js';

const attesa = `Sorgenti: ${impronta()} `;
for (const g of GIOCHI) for (const f of [`${g}js/tv.vecchie-tv.js`, `${CSS[g]}.vecchie-tv.css`]) {
  const testo = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  assert.ok(testo.slice(0, 200).includes(attesa), `${f} non è aggiornato: esegui "npm install" e "npm run build:tv"`);
}
console.log('Versione per le vecchie TV: aggiornata');

// Nei fogli di stile per le vecchie TV non deve restare niente che Chromium 53 (LG webOS 4) non capisce.
const VIETATO = {
  'griglie': /display:\s*(inline-)?grid|[;{\s]grid-[a-z-]+\s*:/,
  'gap': /[;{\s](row-|column-)?gap\s*:/,
  'inset': /[;{\s]inset\s*:/,
  'aspect-ratio': /aspect-ratio/,
  'unità cqw, dvh, svh, lvh': /\d(cqw|cqh|[dsl]vh)\b/,
  'min(), max(), clamp()': /[\s:,(](min|max|clamp)\(/,
  ':is(), :has(), :where()': /:(is|has|where)\(/,
  'color-mix()': /color-mix\(/,
  'conic-gradient()': /conic-gradient\(/,
  'place-*, justify-items, justify-self': /place-(items|content|self)|justify-(items|self)/,
  'backdrop-filter': /backdrop-filter/,
  'display: contents': /display:\s*contents/,
  'container-type': /container-type|@container/,
  'translate, rotate, scale come proprietà': /[;{\s](translate|rotate|scale)\s*:/,
  'colori con spazi o con trasparenza in esadecimale': /rgba?\(\s*[\d.]+%?\s+[\d.]|#[0-9a-f]{8}\b|#[0-9a-f]{4}\b/i,
  'position: sticky': /position:\s*sticky/,
  'env()': /env\(/,
  'start, end, space-evenly negli allineamenti': /(align-items|align-self|align-content|justify-content):\s*(start|end|space-evenly)\b/,
  ':focus-visible': /:focus-visible/,
};
for (const g of GIOCHI) {
  const f = `${CSS[g]}.vecchie-tv.css`;
  const testo = readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [nome, re] of Object.entries(VIETATO)) {
    const trovato = testo.match(re);
    assert.ok(!trovato, `${f}: resta "${nome}" (${trovato && testo.slice(Math.max(0, trovato.index - 60), trovato.index + 40).replace(/\s+/g, ' ')})`);
  }
}
console.log('Fogli di stile per le vecchie TV: niente che Chromium 53 non capisca');
