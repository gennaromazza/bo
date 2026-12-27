// Crea la versione per i browser delle vecchie TV: npm install && npm run build:tv
// Scrive js/tv.vecchie-tv.js e css/*.vecchie-tv.css accanto agli originali.
import { build, transform } from 'esbuild';
import { traduci } from './traduci-css.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GIOCHI, CSS, impronta } from './impronta.js';

const radice = fileURLToPath(new URL('../', import.meta.url));
const testa = `/* Generato da "npm run build:tv": non modificare a mano. Sorgenti: ${impronta()} */`;

// Quello che manca ai browser delle TV fino a Chromium 53 (LG webOS 4, Samsung Tizen 4).
const POLYFILL = `
(function () {
  function metti(o, nome, f) { if (o && !o[nome]) Object.defineProperty(o, nome, { configurable: true, writable: true, value: f }); }
  var A = Array.prototype, S = String.prototype, E = window.Element && Element.prototype;
  metti(A, 'at', function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; });
  metti(S, 'at', A.at);
  metti(A, 'flat', function (d) { d = d === undefined ? 1 : d; return this.reduce(function (a, x) { return a.concat(Array.isArray(x) && d > 0 ? x.flat(d - 1) : [x]); }, []); });
  metti(A, 'flatMap', function (f, t) { return [].concat.apply([], this.map(f, t)); });
  metti(A, 'findLast', function (f, t) { for (var i = this.length - 1; i >= 0; i--) if (f.call(t, this[i], i, this)) return this[i]; });
  metti(A, 'findLastIndex', function (f, t) { for (var i = this.length - 1; i >= 0; i--) if (f.call(t, this[i], i, this)) return i; return -1; });
  metti(Object, 'entries', function (o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }); });
  metti(Object, 'values', function (o) { return Object.keys(o).map(function (k) { return o[k]; }); });
  metti(Object, 'fromEntries', function (l) { var o = {}; Array.from(l).forEach(function (p) { o[p[0]] = p[1]; }); return o; });
  metti(Object, 'getOwnPropertyDescriptors', function (o) { var r = {}; Reflect.ownKeys(o).forEach(function (k) { r[k] = Object.getOwnPropertyDescriptor(o, k); }); return r; });
  function riempi(s, n, c, inizio) { s = String(s); c = c === undefined ? ' ' : String(c); if (s.length >= n || !c) return s; var p = c.repeat(Math.ceil((n - s.length) / c.length)).slice(0, n - s.length); return inizio ? p + s : s + p; }
  metti(S, 'padStart', function (n, c) { return riempi(this, n, c, true); });
  metti(S, 'padEnd', function (n, c) { return riempi(this, n, c, false); });
  metti(S, 'trimStart', function () { return this.replace(/^\\s+/, ''); });
  metti(S, 'trimEnd', function () { return this.replace(/\\s+$/, ''); });
  metti(S, 'replaceAll', function (a, b) { return typeof a === 'string' ? this.split(a).join(typeof b === 'function' ? b(a) : b) : this.replace(a, b); });
  metti(Promise.prototype, 'finally', function (f) { return this.then(function (v) { return Promise.resolve(f()).then(function () { return v; }); }, function (e) { return Promise.resolve(f()).then(function () { throw e; }); }); });
  metti(Promise, 'allSettled', function (l) { return Promise.all(Array.from(l).map(function (p) { return Promise.resolve(p).then(function (value) { return { status: 'fulfilled', value: value }; }, function (reason) { return { status: 'rejected', reason: reason }; }); })); });
  metti(window, 'globalThis', window);
  metti(window, 'queueMicrotask', function (f) { Promise.resolve().then(f); });
  metti(window, 'structuredClone', function (o) { return JSON.parse(JSON.stringify(o)); });
  function nodi(l) { var f = document.createDocumentFragment(); [].forEach.call(l, function (n) { f.appendChild(typeof n === 'string' ? document.createTextNode(n) : n); }); return f; }
  metti(E, 'append', function () { this.appendChild(nodi(arguments)); });
  metti(E, 'prepend', function () { this.insertBefore(nodi(arguments), this.firstChild); });
  metti(E, 'before', function () { if (this.parentNode) this.parentNode.insertBefore(nodi(arguments), this); });
  metti(E, 'after', function () { if (this.parentNode) this.parentNode.insertBefore(nodi(arguments), this.nextSibling); });
  metti(E, 'replaceWith', function () { if (this.parentNode) this.parentNode.replaceChild(nodi(arguments), this); });
  metti(E, 'replaceChildren', function () { while (this.firstChild) this.removeChild(this.firstChild); this.appendChild(nodi(arguments)); });
  metti(E, 'toggleAttribute', function (n, f) { var c = this.hasAttribute(n); if (f === undefined) f = !c; if (f) this.setAttribute(n, ''); else this.removeAttribute(n); return !!f; });
  metti(E, 'getAnimations', function () { return []; });
  if (window.NodeList) metti(NodeList.prototype, 'forEach', A.forEach);
  // schermo intero: sui browser vecchi ha un altro nome
  if (E && !E.requestFullscreen && E.webkitRequestFullscreen) E.requestFullscreen = function () { this.webkitRequestFullscreen(); return Promise.resolve(); };
  if (!document.exitFullscreen && document.webkitExitFullscreen) {
    document.exitFullscreen = function () { document.webkitExitFullscreen(); return Promise.resolve(); };
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: function () { return document.webkitFullscreenElement; } });
  }
})();
`;

// Le aggiunte vanno in cima al file, prima di tutto il resto: servono anche al codice di servizio del traduttore.
const aggiunte = (await transform(POLYFILL, { minify: true, target: 'es2015' })).code.trim();
for (const g of GIOCHI) {
  await build({
    stdin: { contents: `import './vendor/peerjs.min.js';\nimport './${g}js/tv.js';`, resolveDir: radice },
    bundle: true, minify: true, format: 'iife', target: 'chrome53', legalComments: 'inline',
    banner: { js: `${testa}\n${aggiunte}` }, outfile: `${radice}${g}js/tv.vecchie-tv.js`,
  });
}

for (const g of GIOCHI) writeFileSync(`${radice}${CSS[g]}.vecchie-tv.css`, `${testa}\n${traduci(readFileSync(`${radice}${CSS[g]}.css`, 'utf8'), CSS[g])}`);
console.log('Versione per le vecchie TV aggiornata.');
