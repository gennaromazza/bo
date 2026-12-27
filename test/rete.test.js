// Via di riserva TV <-> telefoni: il piccolo client MQTT. node test/rete.test.js
import assert from 'node:assert/strict';
import { Mqtt, pacchetto, leggi } from '../js/mqtt.js';

let n = 0;
const prova = (nome, f) => { f(); n++; console.log('  ✓ ' + nome); };
const testo = (s) => { const b = new TextEncoder().encode(s); return [b.length >> 8, b.length & 255, ...b]; };

prova('pacchetti: lunghezze piccole e grandi, anche spezzati in più arrivi', () => {
  const grande = new Uint8Array(70000).fill(65);
  const a = pacchetto(0x30, testo('x/y'), grande);
  const b = pacchetto(0xC0);
  const tutto = new Uint8Array([...a, ...b]);
  const [p, resto] = leggi(tutto);
  assert.equal(p.length, 2);
  assert.equal(p[0].tipo, 3);
  assert.equal(p[0].corpo.length, 5 + 70000);
  assert.equal(p[1].tipo, 12);
  assert.equal(resto.length, 0);
  // arriva a pezzi: finché non è completo non esce niente
  const [p1, r1] = leggi(tutto.subarray(0, 3));
  assert.equal(p1.length, 0); assert.equal(r1.length, 3);
  const [p2, r2] = leggi(tutto.subarray(0, a.length + 1));
  assert.equal(p2.length, 1); assert.equal(r2.length, 1);
});

// Un finto server: risponde come un vero smistatore MQTT.
class FintoWS {
  constructor(url, proto) { this.url = url; this.proto = proto; this.inviati = []; FintoWS.ultimo = this; setTimeout(() => this.onopen?.(), 0); }
  send(b) {
    this.inviati.push(b);
    const tipo = b[0] >> 4;
    if (tipo === 1) this.arriva(pacchetto(0x20, [0, 0]));
    if (tipo === 8) this.arriva(pacchetto(0x90, [0, 1, 0]));
  }
  arriva(b) { setTimeout(() => this.onmessage?.({ data: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }), 0); }
  close() {}
}

const eventi = [];
const mq = new Mqtt('wss://finto', { topics: ['stanza/t/abc'], WS: FintoWS, onUp: () => eventi.push('su'), onDown: () => eventi.push('giù'), onMsg: (t, m) => eventi.push([t, m]) });
assert.equal(mq.pubblica('stanza/tv', 'presto'), false, 'prima del collegamento non si pubblica');
await new Promise((r) => setTimeout(r, 30));
const ws = FintoWS.ultimo;

prova('collegamento: CONNECT, poi iscrizione, poi pronto', () => {
  assert.equal(ws.proto, 'mqtt');
  assert.equal(ws.inviati[0][0], 0x10);
  assert.equal(ws.inviati[1][0], 0x82);
  assert.ok(new TextDecoder().decode(ws.inviati[1]).includes('stanza/t/abc'));
  assert.deepEqual(eventi, ['su']);
});

prova('pubblica e riceve (accenti compresi)', () => {
  assert.equal(mq.pubblica('stanza/tv', '{"c":"abc","d":"più"}'), true);
  const [p] = leggi(ws.inviati.at(-1))[0];
  assert.equal(p.tipo, 3);
  assert.ok(new TextDecoder().decode(p.corpo).endsWith('{"c":"abc","d":"più"}'));
});
// messaggio in arrivo spezzato in due
const msg = pacchetto(0x30, testo('stanza/t/abc'), new TextEncoder().encode('{"type":"_qui","città":"sì"}'));
ws.arriva(msg.slice(0, 7)); ws.arriva(msg.slice(7));
await new Promise((r) => setTimeout(r, 30));
prova('un messaggio arrivato in due pezzi viene ricomposto', () => {
  assert.deepEqual(eventi.at(-1), ['stanza/t/abc', '{"type":"_qui","città":"sì"}']);
});

ws.onclose();
prova('se il server cade lo si segnala, e si riprova da soli', () => {
  assert.equal(eventi.at(-1), 'giù');
  assert.equal(mq.up, false);
  assert.ok(mq.riprovaT);
});
mq.chiudi();
console.log(`Collegamento di riserva: ${n} prove superate`);
