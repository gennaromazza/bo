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
