// Crea la versione per i browser delle vecchie TV: npm install && npm run build:tv
// Scrive js/tv.vecchie-tv.js e css/*.vecchie-tv.css accanto agli originali.
import { build } from 'esbuild';
import postcss from 'postcss';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GIOCHI, CSS, impronta } from './impronta.js';

const radice = fileURLToPath(new URL('../', import.meta.url));
const testa = `/* Generato da "npm run build:tv": non modificare a mano. Sorgenti: ${impronta()} */`;

const POLYFILL = `
if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', { configurable: true, writable: true, value: function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; } });
if (!Array.prototype.flatMap) Object.defineProperty(Array.prototype, 'flatMap', { configurable: true, writable: true, value: function (f, t) { return [].concat.apply([], this.map(f, t)); } });
`;

for (const g of GIOCHI) {
  await build({
    stdin: { contents: `import './strumenti-polyfill';\nimport './vendor/peerjs.min.js';\nimport './${g}js/tv.js';`, resolveDir: radice },
    plugins: [{ name: 'polyfill', setup(b) {
      b.onResolve({ filter: /^\.\/strumenti-polyfill$/ }, () => ({ path: 'polyfill', namespace: 'polyfill' }));
      b.onLoad({ filter: /.*/, namespace: 'polyfill' }, () => ({ contents: POLYFILL }));
    } }],
    bundle: true, minify: true, format: 'iife', target: 'chrome57', legalComments: 'inline',
    banner: { js: testa }, outfile: `${radice}${g}js/tv.vecchie-tv.js`,
  });
}

// Divide "a, b(c, d)" alle virgole di primo livello.
function argomenti(t) {
  const out = ['']; let n = 0;
  for (const c of t) {
    if (c === '(') n++;
    if (c === ')') n--;
    if (c === ',' && !n) out.push(''); else out[out.length - 1] += c;
  }
  return out.map((x) => x.trim());
}
const funzione = (v, nome) => { const m = v.match(new RegExp(`^${nome}\\((.*)\\)$`)); return m && argomenti(m[1]); };

function traduci(css) {
  const root = postcss.parse(css);
  root.walkRules((r) => {
    if (r.parent.type === 'atrule' && /keyframes$/.test(r.parent.name)) return;
    if (r.selector.includes(':has(')) { r.remove(); return; } // solo ritocchi per schermi verticali e telefoni
    const is = r.selector.match(/^(.*):is\((.*)\)(.*)$/s);
    if (is) r.selector = argomenti(is[2]).map((x) => is[1] + x + is[3]).join(', ');
  });
  root.walkDecls((d) => {
    // strisce "colore da a" → "colore da, colore a"
    if (d.value.includes('repeating-linear-gradient')) d.value = d.value.replace(/(#[0-9a-f]+) (\S+) ([^\s,)]+)/g, '$1 $2, $1 $3');
    d.value = d.value.replace(/(\d*\.?\d+)cqw/g, 'calc(var(--cq) * $1)').replace(/(\d)dvh/g, '$1vh').replace(/color-mix\(.*white\)/, '#fff');
    if (d.prop === 'inset') {
      const [t, r = t, b = t, l = r] = d.value.split(/\s+/);
      d.replaceWith(...[['top', t], ['right', r], ['bottom', b], ['left', l]].map(([prop, value]) => d.clone({ prop, value })));
      return;
    }
    const min = funzione(d.value, 'min'); const clamp = funzione(d.value, 'clamp');
    if (clamp) d.value = clamp[2]; // sulle TV si arriva sempre al massimo
    if (min) {
      d.value = min[0];
      if (d.prop === 'width') d.after(d.clone({ prop: 'max-width', value: min[1] }));
    }
  });
  root.walkDecls('aspect-ratio', (d) => {
    const [w, h = 1] = d.value.split('/').map(Number);
    const larg = d.parent.nodes.find((n) => n.prop === 'width');
    if (larg && /vw$/.test(larg.value)) d.replaceWith(d.clone({ prop: 'height', value: `${parseFloat(larg.value) * h / w}vw` }));
    else {
      d.parent.after(postcss.rule({ selector: d.parent.selectors.map((s) => s + '::before').join(', '), nodes: [
        postcss.decl({ prop: 'content', value: "''" }), postcss.decl({ prop: 'display', value: 'block' }), postcss.decl({ prop: 'padding-top', value: `${100 * h / w}%` })] }));
      d.remove();
    }
  });
  // "gap" tra elementi flex: diventa un margine tra i figli
  root.walkDecls('gap', (d) => {
    const r = d.parent;
    const val = (p) => r.nodes.find((n) => n.prop === p)?.value;
    if (!/flex$/.test(val('display') || '')) { d.before(d.clone({ prop: 'grid-gap' })); return; }
    const figli = (s, m) => r.after(postcss.rule({ selector: r.selectors.map((x) => x + s).join(', '), nodes: [postcss.decl(m)] }));
    if (val('flex-wrap') === 'wrap') figli(' > *', { prop: 'margin', value: `calc(${d.value} / 4) calc(${d.value} / 3)` });
    else figli(' > * + *', { prop: val('flex-direction') === 'column' ? 'margin-top' : 'margin-left', value: d.value });
    d.remove();
  });
  return root.toString();
}

for (const g of GIOCHI) writeFileSync(`${radice}${CSS[g]}.vecchie-tv.css`, `${testa}\n${traduci(readFileSync(`${radice}${CSS[g]}.css`, 'utf8'))}`);
console.log('Versione per le vecchie TV aggiornata.');
