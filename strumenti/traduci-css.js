// Traduce un foglio di stile moderno in uno che capiscono anche i browser delle vecchie TV
// (Chromium 53 delle LG webOS 4, Chromium 56 delle Samsung Tizen 4): niente griglie, gap, inset,
// aspect-ratio, min()/clamp(), :is(), :has(), unità cqw e dvh, color-mix().
// Le griglie diventano flex: le colonne sono larghezze date ai figli, gli spazi sono margini.
import postcss from 'postcss';

// Divide "a, b(c, d)" alle virgole (o agli spazi) di primo livello.
function dividi(t, sep = ',') {
  const out = ['']; let n = 0;
  for (const c of t) {
    if (c === '(') n++;
    if (c === ')') n--;
    if (!n && (sep === ' ' ? /\s/.test(c) : c === sep)) out.push(''); else out[out.length - 1] += c;
  }
  return out.map((x) => x.trim()).filter((x) => x !== '');
}
const argomenti = (t) => dividi(t, ',');
const funzione = (v, nome) => { const m = v.match(new RegExp(`^${nome}\\((.*)\\)$`)); return m && argomenti(m[1]); };

// Regole scritte a mano per i pochi casi che la traduzione automatica non può indovinare.
// Si aggiungono in coda al foglio: selettore → dichiarazioni.
const A_MANO = {
  'css/style': `
    /* la ruota sta al centro della sua colonna larga 38vw */
    .stage > .wheelarea { flex: none; width: 36vw; max-width: 64vh; margin-left: 1vw; margin-right: 1vw; }
    /* cartellino del giocatore: nome e avviso a tutta larghezza, i due montepremi affiancati */
    .pcard { justify-content: space-between; --pcr: var(--gr); --pcc: var(--gc); }
    .pcard > .pm, .pcard > .pg { width: calc(50% - var(--pcc) / 2); }
    .pcard > :nth-child(n) { margin-left: 0; margin-top: 0; margin-bottom: var(--pcr); }
    .pcard > .pname, .pcard > .turntag { width: 100%; }
    .pcard > .pos { width: auto; margin: 0; }
    /* tabellone: 4 righe da 12, 14, 14 e 12 caselle su 14 colonne (le caselle hanno la riga scritta dal programma, qui non serve) */
    .board { flex-direction: row; flex-wrap: wrap; --tgr: var(--gr); --tgc: var(--gc); --casella: calc((100% - 13 * var(--gc)) / 14 - .1px); }
    .board > :nth-child(n) { flex: none; min-height: auto; width: var(--casella); margin-left: var(--tgc); margin-top: var(--tgr); }
    .board > :nth-child(13), .board > :nth-child(27) { margin-left: 0; }
    .board > :nth-child(1), .board > :nth-child(41) { margin-left: calc(var(--casella) + var(--tgc)); }
    .board > :nth-child(12) { margin-right: calc(var(--casella) + var(--tgc)); }
    .board > :nth-child(-n+12) { margin-top: 0; }
  `,
  'traditori/css/castello': `
    /* le due scelte della sala restano ben staccate */
    .opzioni-sala { --osc: var(--gc); }
    /* risposta: tra la lettera e il testo (che non è un elemento, quindi il margine tra fratelli non lo vede) */
    .risp { --rsc: var(--gc); }
    .risp > b { margin-right: var(--rsc); }
    .opzioni-sala > :nth-child(n) { margin: 0 var(--osc) 0 0; }
    /* misure scritte nella pagina con clamp(): qui si ripetono senza */
    .ingresso > .titolo { font-size: 4vw; }
    .ingresso > .sottotitolo { font-size: 1.4vw; }
    @media (min-width: 1600px) { .ingresso > .titolo { font-size: 64px; } .ingresso > .sottotitolo { font-size: 22px; } }
  `,
  'memory/css/coppie': `
    /* il numero di colonne è una variabile: le carte si spartiscono la riga */
    .tavolo { justify-content: space-between; margin-bottom: calc(-1 * var(--gr)); --tgr: var(--gr); --tgc: var(--gc); }
    .tavolo > :nth-child(n) { flex: none; width: calc((100% - (var(--cols, 4) - 1) * var(--tgc)) / var(--cols, 4) - .1px); margin-left: 0; margin-top: 0; margin-bottom: var(--tgr); }
    /* i mazzi stanno in un contenitore "trasparente" (display: contents): qui diventa una riga che va a capo */
    #mazzi { display: flex; flex-wrap: wrap; flex: 1 1 0%; min-width: 0; --mzr: var(--gr); --mzc: var(--gc); }
    #mazzi > :nth-child(n) { margin: calc(var(--mzr) / 4) calc(var(--mzc) / 3); }
    /* carte "conta quanti sono": il numero di colonne è scritto dal programma sull'elemento */
    .fcnt { flex-direction: row; flex-wrap: wrap; justify-content: center; align-content: center; }
    .fcnt > :nth-child(n) { flex: none; width: 33.33%; margin: 0; text-align: center; }
    .fcnt[style*="repeat(2,"] > :nth-child(n) { width: 50%; }
    .fcnt[style*="repeat(1,"] > :nth-child(n) { width: 100%; }
  `,
};

// Griglie a colonne uguali che stanno di sicuro su una riga sola: lì i figli possono allargarsi se il contenuto non ci sta,
// come fa "1fr". Le altre vanno a capo ogni N figli e hanno larghezze rigide.
const UNA_RIGA = ['#sLobby .opzioni'];

const INIZIO = { start: 'flex-start', end: 'flex-end', left: 'flex-start', right: 'flex-end', 'space-evenly': 'space-around', normal: 'stretch' };
const SOLO_SCHERMI_STRETTI = /orientation:\s*portrait|max-height|max-width/;

// "repeat(3, 1fr) 2vw" → ['1fr', '1fr', '1fr', '2vw']; null se il numero di colonne non è scritto
function tracce(v) {
  const out = [];
  for (const t of dividi(v, ' ')) {
    const rip = funzione(t, 'repeat');
    if (!rip) { out.push(t); continue; }
    const n = Number(rip[0]);
    if (!Number.isInteger(n)) return null;
    for (let i = 0; i < n; i++) out.push(...dividi(rip[1], ' '));
  }
  return out;
}
const fr = (t) => (/^[\d.]+fr$/.test(t) ? parseFloat(t) : 0);

export function traduci(css, nome = '') {
  const root = postcss.parse(css);

  // le varianti per schermi verticali o molto bassi servono ai telefoni: sulle TV non scattano
  root.walkAtRules('media', (m) => { if (SOLO_SCHERMI_STRETTI.test(m.params)) m.remove(); });

  root.walkRules((r) => {
    if (r.parent.type === 'atrule' && /keyframes$/.test(r.parent.name)) return;
    if (/:has\(|:where\(/.test(r.selector)) { r.remove(); return; } // solo ritocchi per schermi verticali e telefoni
    const is = r.selector.match(/^(.*):is\((.*)\)(.*)$/s);
    if (is) r.selector = argomenti(is[2]).map((x) => is[1] + x + is[3]).join(', ');
  });

  root.walkDecls((d) => {
    // strisce "colore da a" → "colore da, colore a"
    if (d.value.includes('repeating-linear-gradient')) d.value = d.value.replace(/(#[0-9a-f]+) (\S+) ([^\s,)]+)/g, '$1 $2, $1 $3');
    d.value = d.value.replace(/(\d*\.?\d+)cqw/g, 'calc(var(--cq) * $1)').replace(/(\d)[dsl]vh/g, '$1vh').replace(/color-mix\(.*white\)/, '#fff')
      .replace(/max\(([^(),]+), env\([^()]*\)\)/g, '$1'); // i margini per la tacca dei telefoni
    if (d.prop === 'inset') {
      const [t, r = t, b = t, l = r] = d.value.split(/\s+/);
      d.replaceWith(...[['top', t], ['right', r], ['bottom', b], ['left', l]].map(([prop, value]) => d.clone({ prop, value })));
      return;
    }
    if (d.prop === 'user-select') d.before(d.clone({ prop: '-webkit-user-select' }));
    if (d.prop === 'container-type' || (d.prop === 'display' && d.value === 'contents')) { d.remove(); return; } // per "contents" vedi A_MANO
    const min = funzione(d.value, 'min'); const clamp = funzione(d.value, 'clamp');
    if (clamp) {
      // clamp(minimo, misura in vw, massimo): si tiene la misura e i due limiti scattano con la larghezza dello schermo
      const px = (v) => (/^[\d.]+px$/.test(v) ? parseFloat(v) : /^[\d.]+rem$/.test(v) ? parseFloat(v) * 16 : null);
      const vw = /^[\d.]+vw$/.test(clamp[1]) ? parseFloat(clamp[1]) : null;
      const regola = d.parent;
      if (vw && px(clamp[0]) !== null && px(clamp[2]) !== null && regola.type === 'rule' && regola.parent.type === 'root') {
        const limite = (quale, soglia, valore) => regola.after(postcss.atRule({ name: 'media', params: `(${quale}-width: ${Math.round(soglia)}px)`, nodes: [postcss.rule({ selector: regola.selector, nodes: [postcss.decl({ prop: d.prop, value: valore })] })] }));
        limite('min', px(clamp[2]) / vw * 100, clamp[2]);
        limite('max', px(clamp[0]) / vw * 100, clamp[0]);
      }
      d.value = clamp[1];
    }
    if (min) {
      d.value = min[0];
      if (d.prop === 'width') d.after(d.clone({ prop: 'max-width', value: min[1] }));
    }
  });

  // "translate" da solo non esiste: si unisce a "transform" (stessa regola o regola di base con lo stesso selettore)
  const trasf = new Map();
  root.walkDecls('transform', (d) => { if (d.parent.type === 'rule') trasf.set(d.parent.selector, d.value); });
  root.walkDecls('translate', (d) => {
    const r = d.parent;
    const proprio = r.nodes.find((n) => n.prop === 'transform');
    const base = [...trasf.keys()].find((s) => r.selector.startsWith(s));
    const resto = proprio ? proprio.value : base ? trasf.get(base) : '';
    const valore = `translate(${dividi(d.value, ' ').join(', ')}) ${resto}`.trim();
    if (proprio) { proprio.value = valore; d.remove(); } else d.replaceWith(d.clone({ prop: 'transform', value: valore }));
  });
  root.walkDecls(/^transition/, (d) => { d.value = d.value.replace(/\btranslate\b/g, 'transform'); });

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

  // ---- griglie e spazi ----
  // Gli spazi (gap) diventano margini dei figli. Il valore sta in due variabili del contenitore, --gr (tra le righe)
  // e --gc (tra le colonne), così una regola che cambia solo il gap funziona da sé. I figli però le leggono
  // attraverso una copia con un nome tutto loro (--g1r, --g1c…): un figlio che fa a sua volta da contenitore
  // ha le sue --gr e --gc, e non deve usare quelle per il proprio margine.
  let conta = 0;
  root.walkRules((r) => {
    if (r.parent.type === 'atrule' && /keyframes$/.test(r.parent.name)) return;
    if (r._figlia) return;
    const trova = (p) => r.nodes.find((n) => n.type === 'decl' && n.prop === p);
    const val = (p) => trova(p)?.value;
    const togli = (...pp) => pp.forEach((p) => trova(p)?.remove());
    const dopo = [];
    let mio = 0;
    const figli = (s, decl) => {
      // ":nth-child(n)" non cambia chi viene scelto ma dà più peso: il margine vince su un "margin: 0" del figlio
      // "* + *" diventa "chi viene dopo un fratello non nascosto": i pulsanti con [hidden] non contano, come per gap
      const forte = s.replace(/ > \* \+ \*$/, ' > :not([hidden]) ~ :nth-child(n)').replace(/ \*$/, ' :nth-child(n)');
      const nuova = postcss.rule({ selector: r.selectors.map((x) => x + forte).join(', ') });
      nuova._figlia = true;
      for (const [prop, value] of Object.entries(decl)) {
        if (/var\(--g[rc]\)/.test(value) && !mio) { mio = ++conta; r.append({ prop: `--g${mio}r`, value: 'var(--gr)' }); r.append({ prop: `--g${mio}c`, value: 'var(--gc)' }); }
        nuova.append({ prop, value: value.replace(/var\(--g([rc])\)/g, (_, x) => `var(--g${mio}${x})`) });
      }
      dopo.push(nuova);
    };

    // gli spazi diventano due variabili: --gr tra le righe, --gc tra le colonne
    const gap = trova('gap') || trova('grid-gap');
    let haGap = false;
    if (gap) {
      const [gr, gc = gr] = dividi(gap.value, ' ');
      gap.before({ prop: '--gr', value: gr }); gap.before({ prop: '--gc', value: gc });
      gap.remove(); haGap = true;
    }

    const display = val('display') || '';
    // ogni contenitore ha le sue variabili, così non eredita gli spazi di chi lo contiene
    if (/flex$|grid$/.test(display) && !haGap) { r.prepend({ prop: '--gc', value: '0px' }); r.prepend({ prop: '--gr', value: '0px' }); }
    const colonne = val('grid-template-columns');
    const righe = val('grid-template-rows');
    const righeAuto = val('grid-auto-rows');
    const griglia = /grid$/.test(display);

    if (griglia || colonne || righe || righeAuto) {
      if (griglia) {
        trova('display').value = display.replace('grid', 'flex');
      }
      const centro = val('place-items');
      const ai = val('align-items'); const ji = val('justify-items'); const ac = val('align-content');
      togli('place-items', 'justify-items', 'align-content', 'grid-template-columns', 'grid-template-rows', 'grid-auto-rows');
      const [pv, po = pv] = centro ? dividi(centro, ' ') : [ai, ji];

      if (!colonne) {
        // una colonna sola: i figli uno sotto l'altro
        if (griglia) {
          togli('align-items');
          r.append({ prop: 'flex-direction', value: 'column' });
          if (po && po !== 'stretch') r.append({ prop: 'align-items', value: INIZIO[po] || po });
          const vert = ac || pv;
          if (vert && vert !== 'stretch') r.append({ prop: 'justify-content', value: INIZIO[vert] || vert });
          figli(' > * + *', { 'margin-top': 'var(--gr)' });
        }
        const tr = righe ? tracce(righe) : null;
        if (righeAuto === '1fr' || (tr && tr.every((t) => t === tr[0]) && fr(tr[0]))) figli(' > *', { flex: '1 1 0%', 'min-height': '0' });
        else if (tr) tr.forEach((t, i) => figli(` > :nth-child(${i + 1})`, fr(t) ? { flex: `${fr(t)} 1 0%`, 'min-height': '0' } : { flex: 'none', ...(t === 'auto' ? {} : { height: t }) }));
      } else {
        // più colonne: i figli in riga, con la larghezza della loro colonna
        if (ai) trova('align-items').value = INIZIO[ai] || ai;
        if (!griglia) { r.append({ prop: 'flex-direction', value: 'row' }); figli(' > :nth-child(n)', { 'margin-left': '0', 'margin-top': '0', width: 'auto', flex: '0 1 auto' }); }
        const adatta = colonne.match(/^repeat\(auto-fi(?:t|ll),\s*minmax\(([^,]+),/);
        const tr = tracce(colonne);
        if (adatta) {
          r.append({ prop: 'flex-wrap', value: 'wrap' });
          figli(' > *', { flex: `1 1 ${adatta[1]}`, margin: 'calc(var(--gr) / 2) calc(var(--gc) / 2)' });
        } else if (!tr) {
          r.append({ prop: 'flex-wrap', value: 'wrap' }); // il numero di colonne è una variabile: vedi A_MANO
        } else {
          const n = tr.length;
          const tuttiFr = tr.every(fr) && !UNA_RIGA.includes(r.selector);
          const elastiche = tr.some((t) => !fr(t) && !/^[\d.]+[a-z%]+$|^calc\(/.test(t)); // auto, min-content…
          const totFr = tr.reduce((a, t) => a + fr(t), 0);
          const fisse = tr.filter((t) => !fr(t));
          const libero = `(100% - ${[...fisse, `${n - 1} * var(--gc)`].join(' - ')})`;
          // con colonne tutte uguali i figli possono andare a capo su più righe; altrimenti stanno su una riga sola
          if (tuttiFr) r.append({ prop: 'flex-wrap', value: 'wrap' });
          tr.forEach((t, i) => {
            const d = {};
            if (tuttiFr) { d.flex = 'none'; d.width = n === 1 ? '100%' : `calc(${libero} * ${fr(t) / totFr} - .1px)`; }
            else if (fr(t)) { d.flex = `${fr(t)} 1 0%`; if (!tr.every(fr)) d['min-width'] = '0'; }
            else { d.flex = 'none'; if (!elastiche || /^[\d.]+[a-z%]+$|^calc\(/.test(t)) d.width = t; }
            d['margin-left'] = i ? 'var(--gc)' : '0';
            figli(n === 1 ? ' > *' : ` > :nth-child(${n}n+${i + 1})`, d);
          });
          if (tuttiFr) figli(` > :nth-child(n+${n + 1})`, { 'margin-top': 'var(--gr)' });
        }
      }
    } else if (haGap && /flex$/.test(display)) {
      // "gap" tra elementi flex: diventa un margine tra i figli
      // se vanno a capo: un margine tutto intorno, un po' meno dello spazio pieno (tre figli in riga occupano quanto con gap)
      if (val('flex-wrap') === 'wrap') figli(' > *', { margin: 'calc(var(--gr) / 4) calc(var(--gc) / 3)' });
      else figli(' > * + *', val('flex-direction') === 'column' ? { 'margin-top': 'var(--gr)' } : { 'margin-left': 'var(--gc)' });
    } else if (!display && val('flex-direction') && val('flex-wrap') !== 'wrap') {
      // una variante che cambia solo il verso: i margini dei figli cambiano lato
      figli(' > *', { 'margin-left': '0', 'margin-top': '0' });
      figli(' > * + *', val('flex-direction') === 'column' ? { 'margin-top': 'var(--gr)' } : { 'margin-left': 'var(--gc)' });
    }

    // dentro una griglia tradotta: l'elemento che prende tutta la riga, o che si allinea da solo
    const gc = trova('grid-column');
    if (gc) { if (/^1\s*\/\s*-1$/.test(gc.value)) gc.replaceWith(gc.clone({ prop: 'width', value: '100%' })); else gc.remove(); }
    togli('justify-self', 'grid-row', 'grid-area');
    for (const p of ['align-items', 'justify-content', 'align-self', 'align-content']) { const d = trova(p); if (d && INIZIO[d.value]) d.value = INIZIO[d.value]; }

    dopo.reverse().forEach((n) => r.after(n));
  });

  if (A_MANO[nome]) root.append(postcss.parse(A_MANO[nome].replace(/^ {4}/gm, '')));
  return root.toString();
}
