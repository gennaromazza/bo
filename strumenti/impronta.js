// Impronta dei sorgenti: serve ad accorgersi se i file per le vecchie TV non sono aggiornati.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const radice = new URL('../', import.meta.url);
export const GIOCHI = ['', 'traditori/', 'mattoncini/', 'memory/', 'caveau/', 'domino/'];
export const CSS = { '': 'css/style', 'traditori/': 'traditori/css/castello', 'mattoncini/': 'mattoncini/css/mattoncini', 'memory/': 'memory/css/coppie', 'caveau/': 'caveau/css/caveau', 'domino/': 'domino/css/domino' };

export function impronta() {
  const file = ['strumenti/build-tv.js', 'strumenti/traduci-css.js', 'vendor/peerjs.min.js', 'vendor/three.module.min.js'];
  for (const g of GIOCHI) {
    file.push(CSS[g] + '.css');
    for (const f of readdirSync(new URL(g + 'js/', radice))) if (/^(?!.*vecchie-tv).*\.js$/.test(f) && f !== 'phone.js' && f !== 'avvio-tv.js') file.push(g + 'js/' + f);
  }
  const h = createHash('sha256');
  for (const f of file.sort()) h.update(f + '\n' + readFileSync(new URL(f, radice), 'utf8').replace(/\r\n/g, '\n'));
  return h.digest('hex').slice(0, 16);
}
