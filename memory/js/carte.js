// Disegno delle facce delle carte (uguale su TV e telefono).
// Le bandiere sono disegnate qui in SVG: le bandiere-emoji su Windows non si vedono.
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const stella = (cx, cy, r, rot = -90) => {
  const pt = [];
  for (let i = 0; i < 10; i++) {
    const a = ((rot + i * 36) * Math.PI) / 180;
    const rr = i % 2 ? r * 0.4 : r;
    pt.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return pt.join(' ');
};
const vert = (...c) => c.map((x, i) => `<rect x="${(30 / c.length) * i}" width="${30 / c.length + 0.05}" height="20" fill="${x}"/>`).join('');
const oriz = (...c) => c.map((x, i) => `<rect y="${(20 / c.length) * i}" width="30" height="${20 / c.length + 0.05}" fill="${x}"/>`).join('');
// croce nordica: sfondo, croce, (croce interna)
const nordica = (bg, cr, inner) => `<rect width="30" height="20" fill="${bg}"/>
  <rect x="8" width="5" height="20" fill="${cr}"/><rect y="7.5" width="30" height="5" fill="${cr}"/>
  ${inner ? `<rect x="9.25" width="2.5" height="20" fill="${inner}"/><rect y="8.75" width="30" height="2.5" fill="${inner}"/>` : ''}`;

const FOGLIA = 'M15 3.2 l1.2 2.4 1.4-.7-.5 3.3 2-2.1.5 1.2 2.3-.5-.8 2.6 1 .5-3.6 3 .4 1.3-3.4-.6.1 3.4h-1.2l.1-3.4-3.4.6.4-1.3-3.6-3 1-.5-.8-2.6 2.3.5.5-1.2 2 2.1-.5-3.3 1.4.7z';

const BANDIERE = {
  it: vert('#009246', '#fff', '#ce2b37'),
  fr: vert('#0055a4', '#fff', '#ef4135'),
  ie: vert('#169b62', '#fff', '#ff883e'),
  be: vert('#111', '#fdda24', '#ef3340'),
  de: oriz('#111', '#dd0000', '#ffce00'),
  nl: oriz('#ae1c28', '#fff', '#21468b'),
  at: oriz('#ed2939', '#fff', '#ed2939'),
  hu: oriz('#ce2939', '#fff', '#477050'),
  pl: oriz('#fff', '#dc143c'),
  ua: oriz('#0057b7', '#ffd700'),
  es: `<rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/>`,
  jp: `<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>`,
  ch: `<rect width="30" height="20" fill="#da291c"/><rect x="13" y="4" width="4" height="12" fill="#fff"/><rect x="9" y="8" width="12" height="4" fill="#fff"/>`,
  se: nordica('#006aa7', '#fecc00'),
  no: nordica('#ba0c2f', '#fff', '#00205b'),
  dk: nordica('#c8102e', '#fff'),
  fi: nordica('#fff', '#002f6c'),
  us: (() => {
    let s = '';
    for (let i = 0; i < 13; i++) s += `<rect y="${(20 / 13) * i}" width="30" height="${20 / 13 + 0.05}" fill="${i % 2 ? '#fff' : '#b22234'}"/>`;
    s += '<rect width="12" height="10.77" fill="#3c3b6e"/>';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) s += `<circle cx="${1.1 + c * 2 + (r % 2)}" cy="${1.2 + r * 2.1}" r=".45" fill="#fff"/>`;
    return s;
  })(),
  gr: (() => {
    let s = '';
    for (let i = 0; i < 9; i++) s += `<rect y="${(20 / 9) * i}" width="30" height="${20 / 9 + 0.05}" fill="${i % 2 ? '#fff' : '#0d5eaf'}"/>`;
    s += '<rect width="11.1" height="11.1" fill="#0d5eaf"/><rect x="4.44" width="2.22" height="11.1" fill="#fff"/><rect y="4.44" width="11.1" height="2.22" fill="#fff"/>';
    return s;
  })(),
  cn: `<rect width="30" height="20" fill="#de2910"/><polygon fill="#ffde00" points="${stella(5, 5, 3)}"/>
    ${[[10, 2], [12, 4], [12, 7], [10, 9]].map(([x, y]) => `<polygon fill="#ffde00" points="${stella(x, y, 1)}"/>`).join('')}`,
  br: `<rect width="30" height="20" fill="#009c3b"/><polygon points="15,2 28,10 15,18 2,10" fill="#ffdf00"/>
    <circle cx="15" cy="10" r="4.4" fill="#002776"/><path d="M10.8 9.2 Q15 7.9 19.3 10.6 L19 11.5 Q15 8.9 10.7 10.2Z" fill="#fff"/>`,
  in: `${oriz('#ff9933', '#fff', '#138808')}<circle cx="15" cy="10" r="2.5" fill="none" stroke="#000080" stroke-width=".55"/><circle cx="15" cy="10" r=".6" fill="#000080"/>`,
  ca: `<rect width="30" height="20" fill="#fff"/><rect width="7.5" height="20" fill="#d80621"/><rect x="22.5" width="7.5" height="20" fill="#d80621"/><path d="${FOGLIA}" fill="#d80621"/>`,
  eg: `${oriz('#ce1126', '#fff', '#111')}<path d="M15 7.6 l1.6 1.4 -.4 2.6 h-2.4 l-.4-2.6z" fill="#c09300"/>`,
  tr: `<rect width="30" height="20" fill="#e30a17"/><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.3" cy="10" r="4" fill="#e30a17"/>
    <polygon fill="#fff" points="${stella(17.6, 10, 2.2, 180)}"/>`,
};

export function bandiera(code) {
  const b = BANDIERE[code] || '<rect width="30" height="20" fill="#ccc"/>';
  return `<svg class="bandiera" viewBox="0 0 30 20" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${b}<rect width="30" height="20" fill="none" stroke="rgba(0,0,0,.18)" stroke-width=".4"/></svg>`;
}

// grandezza del testo in base alla lunghezza (le carte usano unità del contenitore)
const taglia = (t) => {
  const n = [...String(t)].length;
  const w = Math.max(...String(t).split(/\s+/).map((x) => [...x].length));
  if (n <= 2) return 'xl';
  const perParola = w <= 4 ? 1 : w <= 6 ? 2 : w <= 8 ? 3 : w <= 11 ? 4 : 5;
  const perTotale = n <= 4 ? 1 : n <= 9 ? 2 : n <= 16 ? 3 : n <= 24 ? 4 : 5;
  return ['', 'l', 'm', 's', 'xs', 'xxs'][Math.max(perParola, perTotale)];
};

export function faccia(f) {
  if (!f) return '';
  switch (f.k) {
    case 'e':
      return `<div class="fc fe">${esc(f.v)}</div>${f.lang === 'en' ? '<span class="lingua">EN</span>' : ''}`;
    case 'f':
      return `<div class="fc ff">${bandiera(f.v)}</div>`;
    case 'n':
      return `<div class="fc fn ${taglia(f.v)}">${esc(f.v)}</div>`;
    case 'x':
      return `<div class="fc fx ${taglia(f.v)}">${esc(f.v)}</div>`;
    case 'en':
      return `<div class="fc fen ${taglia(f.v)}">${esc(f.v)}</div><span class="lingua">EN</span>`;
    case 'c': {
      const col = f.n === 1 ? 1 : f.n <= 4 ? 2 : 3;
      return `<div class="fc fcnt" style="grid-template-columns:repeat(${col},1fr);font-size:calc(var(--cq, 1cqw) * ${f.n === 1 ? 52 : f.n <= 4 ? 28 : 21})">${Array.from({ length: f.n }, () => `<span>${esc(f.v)}</span>`).join('')}</div>`;
    }
    default:
      return `<div class="fc ft ${taglia(f.v)}">${esc(f.v)}</div>`;
  }
}

// colore del bordo per mazzo
export const COLORE_MAZZO = { animali: '#2bb673', bandiere: '#2f7de1', inglese: '#e2445c', numeri: '#ff9f1c', scienza: '#8e5bd8', speciali: '#ffbf00' };
