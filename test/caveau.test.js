// Regole e contenuti de Il Caveau: node test/caveau.test.js
import assert from 'node:assert/strict';
import * as E from '../caveau/js/engine.js';
import * as C from '../caveau/js/contenuti.js';

let n = 0;
const prova = (nome, f) => { f(); n++; console.log('  ✓ ' + nome); };
const partita = (g, durata = 'completa') => { const S = E.creaPartita({ durata }); for (let i = 0; i < g; i++) E.entra(S, 'p' + i, 'G' + i); return S; };

prova('contenuti: ogni scheda è ben fatta', () => {
  for (const e of C.ENIGMI) { assert.equal(e.coppie.length, 5, e.parola); e.coppie.forEach((c) => { assert.equal(c.length, 2, e.parola); assert.notEqual(c[0], c[1]); assert.ok(!E.pulito(c[0]).includes(E.pulito(e.parola)), e.parola); }); }
  for (const t of C.TENSIONE) { assert.ok(t.buone.length >= 9 && t.male.length >= 3, t.titolo); assert.equal(new Set([...t.buone, ...t.male]).size, t.buone.length + t.male.length, t.titolo); }
  for (const p of C.PORTE) { assert.equal(p.porte.length, 4); assert.ok(p.voci.length >= 6); p.voci.forEach((v) => assert.ok(v[1] >= 0 && v[1] < 4, v[0])); }
  for (const x of C.INDIZI) { assert.equal(x.indizi.length, 3); assert.equal(new Set([x.ok, ...x.no]).size, 4, x.ok); }
  for (const q of [...C.CASSETTE, ...C.LAMPO]) assert.equal(new Set([q.ok, ...q.no]).size, 4, q.q);
  for (const [w, d] of C.SCALATA) { assert.ok(/^[A-Z]{4,16}$/.test(w), w); assert.ok(d && !E.pulito(d).includes(w), w); }
  assert.ok(new Set(C.CASSETTE.map((c) => c.cat)).size >= 6);
});

// Un giocatore finto: legge solo quello che c'è sul telefono.
function bot(S, id, ora, bravura) {
  const t = E.telefono(S, id, ora); const u = t.u; const i = t.i; const sa = Math.random() < bravura;
  if (u.tipo === 'scelte' && u.scelta === undefined) {
    const l = u.opz.filter((o) => !o.via); let o = l[Math.floor(Math.random() * l.length)].o;
    if (sa) { const g = S.g; if (S.fase === 'indizio') o = g.x.ok; if (S.fase === 'porta') o = g.voci[g.k][1]; if (['domanda', 'micciaQ'].includes(S.fase)) o = g.d.ok; if (S.fase === 'coppia') o = g.coppie[g.k].ok; }
    return E.agisci(S, id, { o, scena: t.scena }, ora);
  }
  if (u.tipo === 'scrivi') return E.agisci(S, id, { t: S.fase === 'duello' ? (sa ? S.g.w.toLowerCase() : 'boh') : sa ? S.g.parola : 'boh' + i }, ora);
  return false;
}
function gioca(S, { bravura = 0.5, pigri = [], assenti = [] } = {}) {
  let ora = 1000; const fasi = new Set(); let giri = 0;
  assert.ok(E.inizia(S, ora));
  while (S.fase !== 'fine') {
    assert.ok(giri++ < 20000, 'partita infinita in ' + S.fase);
    fasi.add(S.fase); ora += 500;
    for (const p of S.players) if (!pigri.includes(p.id) && Math.random() < 0.15) bot(S, p.id, ora, bravura);
    E.tick(S, ora, assenti);
    S.players.forEach((p) => assert.ok(p.soldi >= 0 && Number.isInteger(p.soldi), 'soldi ' + p.soldi));
    const v = E.vista(S, ora); JSON.stringify(v); S.players.forEach((p) => E.telefono(S, p.id, ora));
  }
  return { fasi, minuti: ora / 60000 };
}

prova('partite intere da 2 a 6 giocatori, veloci e complete', () => {
  for (const d of ['veloce', 'completa']) for (let g = 2; g <= 6; g++) {
    let min = 0;
    for (let k = 0; k < 40; k++) { const S = partita(g, d); const r = gioca(S, { bravura: 0.3 + Math.random() * 0.6 }); min += r.minuti / 40; assert.equal(E.attivi(S).length, 1); assert.ok(r.fasi.has('duello') && r.fasi.has('domanda') && r.fasi.has('parola')); }
    console.log(`    ${g} giocatori, ${d}: circa ${Math.round(min)} minuti`);
  }
});
prova('se nessuno tocca niente la partita arriva in fondo da sola', () => { const S = partita(4); gioca(S, { pigri: ['p0', 'p1', 'p2', 'p3'], assenti: [0, 1, 2, 3] }); assert.equal(S.g.vince, null); });

prova('i soldi non nascono e non spariscono nella Scalata', () => {
  const S = partita(5); E.inizia(S, 0); S.giro = ['tensione']; S.k = 0;
  let ora = 0; while (S.fase !== 'sfida') { ora += 500; E.tick(S, ora); }
  const somma = () => S.players.reduce((a, p) => a + p.soldi, 0); const prima = somma();
  while (S.fase !== 'duelloFine') { ora += 500; E.tick(S, ora); }
  assert.equal(somma(), prima); assert.ok(S.players[S.g.perde].fuori); assert.equal(S.players[S.g.perde].soldi, 0);
});

const alCaveau = () => { const S = partita(3); E.inizia(S, 0); S.players[1].fuori = S.players[2].fuori = true; S.players[0].soldi = 80000; S.gioco = 'caveau'; S.fase = 'intro'; S.fine = 1; E.tick(S, 2); return S; };
prova('caveau: ogni errore dimezza, la parola giusta vince', () => {
  const S = alCaveau(); let ora = 10;
  for (let k = 0; k < 5; k++) { assert.equal(S.fase, 'coppia'); const c = S.g.coppie[k]; E.agisci(S, 'p0', { o: k < 2 ? 1 - c.ok : c.ok }, ora); ora += 10000; E.tick(S, ora); }
  assert.equal(S.g.pot, 20000); assert.equal(S.fase, 'parola');
  E.agisci(S, 'p0', { t: ' ' + S.g.parola.toLowerCase() }, ora); E.tick(S, ora + 60000);
  assert.ok(S.g.giusta); assert.equal(S.players[0].soldi, 20000); assert.equal(S.g.vince, 0);
});
prova('caveau: se il finalista sbaglia, il più veloce della tribuna prende metà', () => {
  const S = alCaveau(); let ora = 10;
  for (let k = 0; k < 5; k++) { E.agisci(S, 'p0', { o: S.g.coppie[k].ok }, ora); ora += 10000; E.tick(S, ora); }
  E.agisci(S, 'p0', { t: 'sbagliata' }, ora + 1); E.agisci(S, 'p2', { t: S.g.parola }, ora + 2); E.agisci(S, 'p1', { t: S.g.parola }, ora + 3); E.agisci(S, 'p2', { t: S.g.parola }, ora + 9);
  E.tick(S, ora + 60000);
  assert.equal(S.g.ladro, 2); assert.equal(S.players[2].soldi, 40000); assert.equal(S.players[0].soldi, 0);
});

prova('TV e telefoni non ricevono mai le risposte in anticipo', () => {
  for (let k = 0; k < 60; k++) {
    const S = partita(6); let ora = 0; E.inizia(S, ora);
    while (S.fase !== 'fine') {
      ora += 700; for (const p of S.players) if (Math.random() < 0.2) bot(S, p.id, ora, 0.5); E.tick(S, ora);
      const v = E.vista(S, ora); const g = v.g || {}; const f = S.fase;
      if (['indizio', 'porta', 'domanda', 'micciaQ'].includes(f)) assert.equal(g.ok, undefined);
      if (f === 'tocca') { assert.equal(g.scossa, null); assert.ok(!('male' in g)); }
      if (f === 'duello') { assert.ok(!JSON.stringify(v.g).includes(S.g.w)); assert.ok(g.lettere.includes('')); }
      if (g.box) g.box.forEach((b) => assert.ok(b.aperta || b.val === null));
      if (f === 'coppia') assert.equal(g.coppie[g.k].ok, null);
      if (['coppia', 'coppiaR', 'parola'].includes(f)) { assert.equal(g.parola, undefined); assert.equal(g.scritte, undefined); S.players.forEach((p) => assert.ok(!('parola' in E.telefono(S, p.id, ora).u))); }
    }
  }
});

prova('non entra nessuno a partita iniziata, chi c\'era rientra', () => { const S = partita(2); E.inizia(S, 0); assert.equal(E.entra(S, 'x', 'Nuovo'), null); assert.ok(E.entra(S, 'p1', 'G1')); });
prova('chi rientra non prende il nome di un altro', () => { const S = E.creaPartita(); E.entra(S, 'a', 'Anna'); E.entra(S, 'b', 'Anna'); E.entra(S, 'b', 'Anna'); assert.deepEqual(S.players.map((p) => p.nome), ['Anna', 'Anna 2']); });
prova('chi non risponde mai rischia più di chi sbaglia', () => {
  for (const gioco of ['porte', 'indizi']) for (let k = 0; k < 20; k++) {
    const S = partita(3); E.inizia(S, 0); S.gioco = gioco; S.giro = [gioco]; S.k = 1; let ora = 0; E.avanti(S, ora); let fatto = -1;
    while (S.fase !== 'sfida') { ora += 500; if (['porta', 'indizio'].includes(S.fase) && fatto !== S.scena) { fatto = S.scena; const ok = S.fase === 'porta' ? S.g.voci[S.g.k][1] : S.g.x.ok; E.agisci(S, 'p0', { o: ok }, ora); E.agisci(S, 'p1', { o: (ok + 1) % 4 }, ora); } E.tick(S, ora); }
    assert.equal(S.g.perde, 2);
  }
});
prova('massimo sei giocatori', () => { const S = partita(6); assert.equal(E.entra(S, 'x', 'Settimo'), null); });
console.log(`Il Caveau: ${n} prove superate`);
