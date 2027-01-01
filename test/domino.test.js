// Regole e contenuti di Effetto Domino: node test/domino.test.js
import assert from 'node:assert/strict';
import * as E from '../domino/js/engine.js';
import * as C from '../domino/js/contenuti.js';
let n = 0; const prova = (nome, f) => { f(); n++; console.log('  ✓ ' + nome); };
const partita = (g, durata = 'completa') => { const S = E.creaPartita({ durata }); for (let i = 0; i < g; i++) E.entra(S, 'p' + i, 'G' + i); return S; };

prova('contenuti: ogni scheda è ben fatta', () => {
  for (const [w, t] of C.CACCIA) assert.ok(/^[A-Z]{5,13}$/.test(w) && t, w);
  for (const c of C.CATENE) { assert.equal(c.length, 7, c.join()); assert.equal(new Set(c).size, 7, c.join()); c.slice(1, 6).forEach((w) => assert.ok(w.length >= 3, w)); }
  for (const x of C.QUATTRO) { assert.equal(x.length, 5, x[0]); x.slice(1).forEach((d) => assert.ok(!E.pulito(d).includes(E.pulito(x[0])), x[0])); }
  for (const x of [...C.ANELLI, ...C.ULTIME]) { assert.equal(x.length, 3, x.join()); assert.ok(x.every(Boolean)); }
  for (const x of C.INTESA) assert.ok(/^[A-Z]{3,15}$/.test(x.parola) && [0, 3].includes(x.aiuti.length), x.parola);
  for (const l of [C.CACCIA, C.QUATTRO, C.INTESA.map((x) => [x.parola]), C.ANELLI.map((x) => [x.join()])]) assert.equal(new Set(l.map((x) => x[0])).size, l.length);
});
prova('errori di battitura: accettati solo nelle parole lunghe', () => {
  assert.ok(E.uguale('caffe', 'CAFFÈ')); assert.ok(E.uguale('sfogliatela', 'SFOGLIATELLA')); assert.ok(E.uguale('fotografp', 'FOTOGRAFO')); assert.ok(E.uguale('coocmero', 'COCOMERO'));
  assert.ok(!E.uguale('cane', 'PANE')); assert.ok(!E.uguale('mare', 'MARTE')); assert.ok(!E.uguale('', 'PANE')); assert.ok(!E.uguale('cocomeri rossi', 'COCOMERO'));
});
function bot(S, p, ora, bravo) {
  const t = E.telefono(S, p.id, ora); const u = t.u; const ok = Math.random() < bravo; const s = { scena: t.scena }; const g = S.g;
  if (u.tipo === 'prenota') return Math.random() < 0.06 && E.agisci(S, p.id, { tipo: 'prenota', ...s }, ora);
  if (u.tipo === 'scelte') return E.agisci(S, p.id, { o: ok ? g.opz.indexOf(g.w) : 0, ...s }, ora);
  if (u.tipo === 'lati') return E.agisci(S, p.id, { lato: Math.random() < 0.5 ? 'su' : 'giu', ...s }, ora);
  if (u.tipo === 'prepara') return E.agisci(S, p.id, { tipo: 'pronti', ...s }, ora);
  if (u.tipo === 'stop') return Math.random() < 0.3 && E.agisci(S, p.id, { tipo: Math.random() < 0.9 ? 'stop' : 'passo', ...s }, ora);
  if (u.tipo === 'giudice' && u.puo) return E.agisci(S, p.id, { tipo: ok ? 'giusta' : 'errore', ...s }, ora);
  if (u.tipo === 'scrivi') { const w = S.fase === 'catena' ? g.parole[g.pos] : S.fase === 'legame' ? g.x[1] : S.fase === 'ultima' ? g.u[1] : g.w; return E.agisci(S, p.id, { t: ok ? w.toLowerCase() : 'boh', ...s }, ora); }
  return false;
}
function gioca(S, { bravo = 0.6, fermi = false, assenti = [] } = {}) {
  let ora = 0; let giri = 0; const fasi = new Set(); assert.ok(E.inizia(S, ora));
  while (S.fase !== 'fine') {
    assert.ok(giri++ < 9000, 'bloccata in ' + S.fase); fasi.add(S.fase); ora += 500; if (!fermi) S.players.forEach((p) => { if (Math.random() < 0.14) bot(S, p, ora, bravo); }); E.tick(S, ora, assenti);
    S.squadre.forEach((q) => assert.ok(q.soldi >= 0 && Number.isInteger(q.soldi))); const v = E.vista(S, ora); const testo = JSON.stringify({ ...v, ev: 0 });
    if (S.fase === 'caccia') assert.ok(v.g.lettere.includes(''));
    if (S.fase === 'quattro' || S.fase === 'musica') assert.equal(v.g.w, undefined);
    if (['intesa', 'giudizio'].includes(S.fase)) { assert.ok(!testo.includes(`"${S.g.w}"`) || S.g.ultima?.w === S.g.w || S.g.aiuti?.includes(S.g.w), 'parola sulla TV'); assert.ok(!('parola' in E.telefono(S, S.players[S.g.chi].id, ora).u)); }
    if (S.fase === 'ultima') { assert.equal(v.g.w, undefined); assert.ok(v.g.b.includes('')); }
    S.players.forEach((p) => E.telefono(S, p.id, ora));
  }
  return { ora, fasi };
}
prova('partite intere da 2 a 12 giocatori', () => { for (const d of ['veloce', 'completa']) { let m = 0; let k = 0; for (let g = 2; g <= 12; g++) for (let j = 0; j < 12; j++) { const S = partita(g, d); const r = gioca(S, { bravo: 0.3 + Math.random() * 0.6 }); m += r.ora / 60000; k++; for (const f of ['caccia', 'catena', 'musica', 'intesa', 'legame', 'ultima', 'verita']) assert.ok(r.fasi.has(f), f); } console.log(`    ${d}: circa ${Math.round(m / k)} minuti`); } });
prova('se nessuno tocca niente la partita arriva in fondo', () => { const S = partita(4); gioca(S, { fermi: true, assenti: [0, 1, 2, 3] }); assert.equal(S.g.vince, null); });
prova('squadre: equilibrate all\'ingresso, si cambia e si mescola', () => { const S = partita(5); assert.deepEqual([0, 1].map((q) => E.membri(S, q).length), [3, 2]); E.agisci(S, 'p0', { tipo: 'squadra' }, 0); assert.deepEqual([0, 1].map((q) => E.membri(S, q).length), [2, 3]); S.players.forEach((p) => { p.q = 0; }); assert.ok(!E.inizia(S, 0)); E.mescolaSquadre(S); assert.ok(E.pronti(S)); });
prova('chi sbaglia la prenotazione esclude la sua squadra, l\'altra può rispondere', () => {
  const S = partita(4); E.inizia(S, 0); E.avanti(S, 0); E.agisci(S, 'p0', { tipo: 'prenota' }, 100); assert.ok(!E.agisci(S, 'p1', { tipo: 'prenota' }, 110)); E.agisci(S, 'p0', { t: 'boh' }, 200);
  assert.ok(!E.agisci(S, 'p2', { tipo: 'prenota' }, 300)); assert.ok(E.agisci(S, 'p1', { tipo: 'prenota' }, 300)); E.agisci(S, 'p1', { t: S.g.w }, 400); assert.equal(S.fase, 'cacciaR'); assert.deepEqual(S.squadre.map((q) => q.soldi), [0, 2000]);
});
prova('mentre uno risponde il tempo del gioco è fermo', () => { const S = partita(2); E.inizia(S, 0); E.avanti(S, 0); E.tick(S, 2500); E.agisci(S, 'p0', { tipo: 'prenota' }, 2500); const a = E.vista(S, 2600).g.lettere.join(); const b = E.vista(S, 9000).g.lettere.join(); assert.equal(a, b); });
prova('finale: dimezza, terzo elemento, voti della squadra e furto', () => {
  const S = partita(6); E.inizia(S, 0); S.finalista = 0; S.squadre[0].soldi = 40000; S.gioco = 'finale'; S.giro = ['finale']; S.k = 0; S.fase = 'intro'; E.avanti(S, 0);
  for (let k = 0; k < 5; k++) { E.agisci(S, 'p0', { t: k ? S.g.x[1] : 'boh' }, k); E.avanti(S, k); } assert.equal(S.g.pot, 20000); E.agisci(S, 'p2', { tipo: 'terzo' }, 9); assert.equal(S.g.pot, 10000); assert.ok(!E.agisci(S, 'p1', { tipo: 'terzo' }, 9));
  const w = S.g.u[1]; E.agisci(S, 'p0', { t: 'x' }, 10); E.agisci(S, 'p2', { t: 'x' }, 11); E.agisci(S, 'p4', { t: w }, 12); E.agisci(S, 'p1', { t: w }, 13); E.tick(S, 99999); assert.equal(S.g.giusta, false); assert.equal(S.g.ruba, true); assert.equal(S.squadre[1].finale, 5000);
});
console.log(`Effetto Domino: ${n} prove superate`);

// Risposte scritte dal telefono: l'articolo davanti non conta, ma una parola diversa resta sbagliata.
{
  const { indovinata } = await import('../domino/js/engine.js'); const { default: a } = await import('node:assert/strict');
  a.ok(indovinata('il fenicottero', 'FENICOTTERO')); a.ok(indovinata("l'albero", 'ALBERO')); a.ok(indovinata('LANA', 'LANA')); a.ok(!indovinata('la na', 'NEVE')); a.ok(!indovinata('il', 'NEVE'));
  console.log('  ✓ domino: l\'articolo davanti alla parola non conta');
}
