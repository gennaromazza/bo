// Mastro Mattoncino — i modelli da costruire.
// Ogni modello è fatto di strati (dal basso verso l'alto). In ogni strato le righe vanno dal fondo
// (lontano) verso il davanti, i caratteri da sinistra a destra. Il punto è una casella vuota.
// La difficoltà (da 1 a 5) non si scrive a mano: si calcola da pezzi, colori e altezza.

export const COLORI = {
  r: { nome: 'rosso', hex: '#e0262f' },
  o: { nome: 'arancione', hex: '#ff8a1f' },
  y: { nome: 'giallo', hex: '#ffd21f' },
  l: { nome: 'verde chiaro', hex: '#8fd13f' },
  g: { nome: 'verde', hex: '#1f9e4a' },
  c: { nome: 'azzurro', hex: '#47b8ef' },
  b: { nome: 'blu', hex: '#1f5fd6' },
  v: { nome: 'viola', hex: '#8a4fd8' },
  p: { nome: 'rosa', hex: '#ff7fb5' },
  n: { nome: 'marrone', hex: '#8a5a2b' },
  w: { nome: 'bianco', hex: '#f4f4ef' },
  k: { nome: 'grigio scuro', hex: '#3b3f47' },
};
export const LETTERE = Object.keys(COLORI);

const M = [
  { id: 'semaforo', nome: 'un semaforo', strati: [['k'], ['g'], ['y'], ['r']] },
  { id: 'fungo', nome: 'un fungo', strati: [['...', '.w.', '...'], ['...', '.w.', '...'], ['.r.', 'rrr', '.r.']] },
  { id: 'tavolino', nome: 'un tavolino', strati: [['n.n'], ['nnn']] },
  { id: 'cuore', nome: 'un cuore', strati: [['r.r', 'rrr', '.r.']] },
  { id: 'cubo', nome: 'un cubo', strati: [['bb', 'bb'], ['bb', 'bb']] },
  { id: 'candela', nome: 'una candela', strati: [['w'], ['w'], ['w'], ['o']] },
  { id: 'mela', nome: 'una mela', strati: [['.r.', 'rrr', '.r.'], ['.r.', 'rrr', '.r.'], ['...', '.n.', '...']] },
  { id: 'scala', nome: 'una scaletta', strati: [['bbb'], ['.bb'], ['..b']] },
  { id: 'fiore', nome: 'un fiore', strati: [['...', '.g.', '...'], ['...', '.g.', '...'], ['.p.', 'pyp', '.p.']] },
  { id: 'ape', nome: "un'ape", strati: [['ykyk'], ['.ww.']] },
  { id: 'pesce', nome: 'un pesciolino', strati: [['o.oo.', '.oooo', 'o.oo.']] },
  { id: 'albero', nome: 'un alberello', strati: [['...', '.n.', '...'], ['...', '.n.', '...'], ['.g.', 'ggg', '.g.'], ['...', '.g.', '...']] },
  { id: 'bandiera', nome: 'una bandiera', strati: [['k...'], ['kgwr'], ['kgwr'], ['k...']] },
  { id: 'casetta', nome: 'una casetta', strati: [['ww', 'nw'], ['ww', 'ww'], ['rr', 'rr']] },
  { id: 'pupazzo', nome: 'un pupazzo di neve', strati: [['.w.', 'www', '.w.'], ['...', '.w.', '...'], ['...', '.w.', '.o.'], ['...', '.k.', '...']] },
  { id: 'razzo', nome: 'un razzo', strati: [['r.r', '.w.', 'r.r'], ['...', '.w.', '...'], ['...', '.c.', '...'], ['...', '.w.', '...'], ['...', '.r.', '...']] },
  { id: 'anatra', nome: "un'anatra", strati: [['yyy.', 'yyy.'], ['..y.', '..yo'], ['..y.', '..y.']] },
  { id: 'ponte', nome: 'un ponte', strati: [['k...k'], ['k...k'], ['nnnnn']] },
  { id: 'lecca', nome: 'un lecca-lecca', strati: [['...', '.w.', '...'], ['...', '.w.', '...'], ['...', '.w.', '...'], ['.p.', 'prp', '.p.'], ['...', '.p.', '...']] },
  { id: 'gelato', nome: 'un gelato', strati: [['...', '.o.', '...'], ['...', '.o.', '...'], ['.p.', 'ppp', '.p.'], ['.w.', 'www', '.w.'], ['...', '.r.', '...']] },
  { id: 'panino', nome: 'un panino', strati: [['oo', 'oo'], ['pp', 'pp'], ['gg', 'gg'], ['oo', 'oo']] },
  { id: 'sedia', nome: 'una sedia', strati: [['n.n', '...', 'n.n'], ['rrr', 'rrr', 'rrr'], ['nnn', '...', '...'], ['nnn', '...', '...']] },
  { id: 'torta', nome: 'una torta', strati: [['ppp', 'ppp', 'ppp'], ['www', 'www', 'www'], ['...', '.r.', '...']] },
  { id: 'aereo', nome: 'un aereo', strati: [
    ['.....', '..k..', '.....', '..k..', '.....'],
    ['..r..', 'wwrww', '..r..', '..r..', '.rrr.'],
    ['.....', '..c..', '.....', '.....', '..r..']] },
  { id: 'robot', nome: 'un robot', strati: [['.k.k.'], ['.k.k.'], ['.ccc.'], ['kccck'], ['..c..'], ['.ccc.'], ['..r..']] },
  { id: 'cane', nome: 'un cagnolino', strati: [['nn', '..', '..', 'nn'], ['nn', 'nn', 'nn', 'nn'], ['nn', '..', '..', '.n'], ['kk', '..', '..', '..']] },
  { id: 'faro', nome: 'un faro', strati: [['rr', 'rr'], ['ww', 'ww'], ['rr', 'rr'], ['ww', 'ww'], ['yy', 'yy'], ['kk', 'kk']] },
  { id: 'barca', nome: 'una barca a vela', strati: [['.nnn.', '.nnn.'], ['nnnnn', 'nnnnn'], ['..nww', '.....'], ['..nw.', '.....'], ['..n..', '.....']] },
  { id: 'arcobaleno', nome: 'un arcobaleno', strati: [['roy.yor'], ['roy.yor'], ['royyyor'], ['.rooor.'], ['..rrr..']] },
  { id: 'macchina', nome: 'una macchinina', strati: [['k..k', '....', 'k..k'], ['rrrr', 'rrry', 'rrrr'], ['.cc.', '.cc.', '.cc.'], ['.rr.', '.rr.', '.rr.']] },
  { id: 'treno', nome: 'un trenino', strati: [['k.k.k', 'k.k.k'], ['rrrrr', 'rrrrr'], ['bb..k', 'bb...'], ['rr...', 'rr...']] },
  { id: 'pinguino', nome: 'un pinguino', strati: [['kkk', 'kwk', 'o.o'], ['kkk', 'kwk', '...'], ['kkk', 'kwk', '...'], ['kkk', 'kkk', '.o.']] },
  { id: 'piramide', nome: 'una piramide', strati: [['ooooo', 'ooooo', 'ooooo', 'ooooo', 'ooooo'], ['.....', '.yyy.', '.yyy.', '.yyy.', '.....'], ['.....', '.....', '..r..', '.....', '.....']] },
  { id: 'castello', nome: 'un castello', strati: [
    ['kkkkk', 'k...k', 'k...k', 'k...k', 'kk.kk'],
    ['kkkkk', 'k...k', 'k...k', 'k...k', 'kkkkk'],
    ['k.k.k', '.....', 'k...k', '.....', 'k.k.k'],
    ['r...r', '.....', '.....', '.....', 'r...r']] },
  { id: 'natale', nome: 'un albero di Natale', strati: [
    ['.....', '.....', '..n..', '.....', '.....'],
    ['.grg.', 'ggggc', 'rgggg', 'ggggg', '.gcg.'],
    ['.....', '.ggg.', '.ggg.', '.ggg.', '.....'],
    ['.....', '.....', '..g..', '.....', '.....'],
    ['.....', '.....', '..y..', '.....', '.....']] },
  { id: 'tartaruga', nome: 'una tartaruga', strati: [
    ['l...l', '.....', '.....', 'l...l', '.....'],
    ['lgggl', 'ggggg', 'ggggg', 'lgggl', '..l..'],
    ['.....', '.glg.', '.lgl.', '.....', '.....']] },
  { id: 'gatto', nome: 'un gattino', strati: [
    ['o.o', '...', 'o.o'],
    ['ooo', 'ooo', 'ooo'],
    ['ooo', '...', '.o.'],
    ['o.o', '...', '.o.'],
    ['...', '...', '.o.']] },
  // ---- dinosauri ----
  { id: 'dino-cucciolo', nome: 'un dinosauro cucciolo', strati: [['.g.g.'], ['gggg.'], ['...g.'], ['...gg']] },
  { id: 'pterodattilo', nome: 'uno pterodattilo', strati: [
    ['.....', '..k..', '.....'],
    ['.....', '..n..', '.....'],
    ['.....', 'nnnnn', '.....'],
    ['..n..', '..n..', '..y..']] },
  { id: 'tirannosauro', nome: 'un tirannosauro', strati: [['..g.g.'], ['..g.g.'], ['ggggg.'], ['..gggg'], ['...ggw'], ['..ggkg']] },
  { id: 'stegosauro', nome: 'uno stegosauro', strati: [
    ['.g..g.', '......', '.g..g.'],
    ['.gggg.', 'gggggg', '.gggg.'],
    ['......', 'wrrrr.', '......'],
    ['......', '.r..r.', '......']] },
  { id: 'brontosauro', nome: 'un brontosauro', strati: [
    ['..l..l..', '..l..l..'],
    ['llllll..', '.lllll..'],
    ['..lllll.', '..lll...'],
    ['......l.', '........'],
    ['......ll', '........']] },
  { id: 'triceratopo', nome: 'un triceratopo', strati: [
    ['.o..o..', '.o..o..'],
    ['ooooooo', 'ooooooo'],
    ['.ooooyw', '.ooooyw'],
    ['.....y.', '.....y.']] },
  // ---- animali ----
  { id: 'coccinella', nome: 'una coccinella', strati: [['rkr', 'rkr', '.k.'], ['k..', '..k', '...']] },
  { id: 'rana', nome: 'una ranocchia', strati: [['g.g', 'ggg', 'g.g'], ['...', 'ggg', 'w.w']] },
  { id: 'maialino', nome: 'un maialino', strati: [['pp', '..', 'pp', '..', '..'], ['pp', 'pp', 'pp', 'pp', 'rr'], ['..', '..', '..', 'pp', '..'], ['..', '..', '..', 'p.', '..']] },
  { id: 'serpente', nome: 'un serpente', strati: [
    ['gggg.', '...g.', 'gggg.', 'g....', 'ggggr'],
    ['.....', '.....', '.....', '.....', '...g.']] },
  { id: 'granchio', nome: 'un granchio', strati: [['r...r', 'rrrrr', '.rrr.', 'rr.rr'], ['.....', '.....', '.k.k.', '.....']] },
  { id: 'coniglio', nome: 'un coniglietto', strati: [['ww', 'ww'], ['ww', 'ww'], ['..', 'ww'], ['..', 'ww'], ['..', 'pp']] },
  { id: 'lumaca', nome: 'una lumaca', strati: [['yyyyy'], ['.nnny'], ['.nnny'], ['..n..']] },
  { id: 'farfalla', nome: 'una farfalla', strati: [['oo.oo', 'oykyo', '..k..', 'oykyo', 'oo.oo']] },
  { id: 'balena', nome: 'una balena', strati: [['.bbbbb'], ['bbbbbb'], ['b.bbb.'], ['...c..'], ['...c..']] },
  { id: 'polpo', nome: 'un polpo', strati: [
    ['..v..', '.vvv.', 'vvvvv', '.vvv.', '..v..'],
    ['.....', '.vvv.', '.vvv.', '.wvw.', '.....'],
    ['.....', '..v..', '.vvv.', '..v..', '.....']] },
  { id: 'mucca', nome: 'una mucca', strati: [
    ['kw', '..', '..', 'wk', '..'],
    ['ww', 'wk', 'kw', 'ww', 'pp'],
    ['ww', 'kw', 'ww', 'ww', 'ww'],
    ['..', '..', '..', '..', 'kk']] },
  { id: 'giraffa', nome: 'una giraffa', strati: [
    ['y..y.', 'y..y.'],
    ['y..y.', 'y..y.'],
    ['yyyy.', 'ynyy.'],
    ['...y.', '...n.'],
    ['...y.', '...y.'],
    ['...yy', '...yy'],
    ['...n.', '...n.']] },
  { id: 'elefante', nome: 'un elefantino', strati: [
    ['c..c.', '.....', 'c..c.'],
    ['c..c.', '....c', 'c..c.'],
    ['cccc.', 'ccccc', 'cccc.'],
    ['cccp.', 'ccccc', 'cccp.'],
    ['...p.', '...c.', '...p.']] },
];

// cella: [x, y, z, colore]
export function celle(m) {
  const out = [];
  m.strati.forEach((strato, z) => strato.forEach((riga, y) => [...riga].forEach((ch, x) => { if (ch !== '.') out.push([x, y, z, ch]); })));
  return out;
}

export function misure(cells) {
  let w = 0; let d = 0; let h = 0;
  for (const [x, y, z] of cells) { w = Math.max(w, x + 1); d = Math.max(d, y + 1); h = Math.max(h, z + 1); }
  return { w, d, h };
}

// quanto è impegnativo: pezzi, colori diversi, strati e "buchi" da contare
export function complessita(cells) {
  const { h } = misure(cells);
  const colori = new Set(cells.map((c) => c[3])).size;
  return cells.length + 3 * (colori - 1) + 1.5 * (h - 1);
}

function prepara(lista) {
  const out = lista.map((m) => ({ id: m.id, nome: m.nome, cells: celle(m) }));
  out.forEach((m) => { m.score = complessita(m.cells); Object.assign(m, misure(m.cells)); });
  // livello per fasce di complessità
  out.forEach((m) => { m.lv = m.score < 14 ? 1 : m.score < 21 ? 2 : m.score < 28 ? 3 : m.score < 38 ? 4 : 5; });
  return out;
}

export const MODELLI = prepara(M);
