// Piccolo client MQTT 3.1.1 su WebSocket (solo quello che serve: collegarsi, iscriversi, pubblicare a QoS 0).
// Serve come "via di riserva" tra TV e telefoni: i messaggi passano da un server pubblico di smistamento,
// quindi funziona anche sui browser delle TV che non hanno WebRTC.

const enc = new TextEncoder();
const dec = new TextDecoder();

function lunghezza(n) {
  const out = [];
  do { let b = n % 128; n = Math.floor(n / 128); if (n > 0) b |= 128; out.push(b); } while (n > 0);
  return out;
}
function testo(s) { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; }

// Costruisce un pacchetto: primo byte, poi lunghezza, poi i pezzi (array di numeri o Uint8Array).
export function pacchetto(tipo, ...pezzi) {
  const n = pezzi.reduce((a, p) => a + p.length, 0);
  const testa = [tipo, ...lunghezza(n)];
  const out = new Uint8Array(testa.length + n);
  out.set(testa, 0);
  let o = testa.length;
  for (const p of pezzi) { out.set(p, o); o += p.length; }
  return out;
}

// Estrae i pacchetti completi da un buffer: restituisce [pacchetti, byte avanzati].
export function leggi(buf) {
  const out = [];
  let o = 0;
  for (;;) {
    if (buf.length - o < 2) break;
    let n = 0; let molt = 1; let i = o + 1; let completo = false;
    for (; i < buf.length && i < o + 5; i++) {
      n += (buf[i] & 127) * molt; molt *= 128;
      if (!(buf[i] & 128)) { completo = true; i++; break; }
    }
    if (!completo || buf.length - i < n) break;
    out.push({ tipo: buf[o] >> 4, corpo: buf.subarray(i, i + n) });
    o = i + n;
  }
  return [out, buf.subarray(o)];
}

export class Mqtt {
  // url: wss://...; topics: a cosa iscriversi; onUp/onDown: collegato o no; onMsg(topic, testo)
  constructor(url, { topics, onUp, onDown, onMsg, WS = WebSocket }) {
    Object.assign(this, { url, topics, onUp, onDown, onMsg, WS });
    this.up = false;
    this.attesa = 1500;
    this.resto = new Uint8Array(0);
    this._apri();
  }

  _apri() {
    if (this.chiuso) return;
    clearTimeout(this.riprovaT);
    let ws;
    try { ws = new this.WS(this.url, 'mqtt'); } catch { this._riprova(); return; }
    this.ws = ws;
    ws.binaryType = 'arraybuffer';
    this.resto = new Uint8Array(0);
    // se il server non risponde entro 10 secondi si ricomincia
    const scade = setTimeout(() => { if (!this.up && this.ws === ws) this._chiudi(ws); }, 10000);
    ws.onopen = () => {
      const id = 'sg' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-6);
      ws.send(pacchetto(0x10, testo('MQTT'), [4, 2, 0, 30], testo(id)));
    };
    ws.onmessage = (e) => {
      if (this.ws !== ws) return;
      this.sentito = Date.now();
      const nuovo = new Uint8Array(e.data);
      const tutto = new Uint8Array(this.resto.length + nuovo.length);
      tutto.set(this.resto, 0); tutto.set(nuovo, this.resto.length);
      const [pacchetti, resto] = leggi(tutto);
      this.resto = resto.slice();
      for (const p of pacchetti) this._pacchetto(ws, p);
    };
    ws.onclose = () => { clearTimeout(scade); this._chiudi(ws); };
    ws.onerror = () => { clearTimeout(scade); this._chiudi(ws); };
  }

  _pacchetto(ws, { tipo, corpo }) {
    if (tipo === 2) { // CONNACK
      if (corpo[1] !== 0) { this._chiudi(ws); return; }
      ws.send(pacchetto(0x82, [0, 1], ...this.topics.map((t) => [...testo(t), 0])));
    } else if (tipo === 9) { // SUBACK: da qui i messaggi arrivano
      this.up = true;
      this.attesa = 1500;
      this.sentito = Date.now();
      clearInterval(this.battitoT);
      this.battitoT = setInterval(() => {
        if (Date.now() - this.sentito > 50000) { this._chiudi(ws); return; }
        try { ws.send(pacchetto(0xC0)); } catch { /* ignora */ }
      }, 20000);
      this.onUp();
    } else if (tipo === 3) { // PUBLISH (QoS 0)
      const n = (corpo[0] << 8) | corpo[1];
      this.onMsg(dec.decode(corpo.subarray(2, 2 + n)), dec.decode(corpo.subarray(2 + n)));
    }
  }

  _chiudi(ws) {
    if (this.ws !== ws) return;
    this.ws = null;
    clearInterval(this.battitoT);
    ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
    try { ws.close(); } catch { /* ignora */ }
    const era = this.up;
    this.up = false;
    if (era) this.onDown();
    this._riprova();
  }

  _riprova() {
    if (this.chiuso) return;
    clearTimeout(this.riprovaT);
    this.riprovaT = setTimeout(() => this._apri(), this.attesa);
    this.attesa = Math.min(15000, this.attesa * 1.7);
  }

  // riprova subito (per esempio quando il telefono torna in primo piano)
  sveglia() { if (!this.ws && !this.chiuso) { this.attesa = 1500; this._apri(); } }

  pubblica(topic, msg) {
    if (!this.up) return false;
    try { this.ws.send(pacchetto(0x30, testo(topic), enc.encode(msg))); return true; } catch { return false; }
  }

  chiudi() {
    this.chiuso = true;
    clearTimeout(this.riprovaT);
    const ws = this.ws;
    if (ws) { this._chiudi(ws); clearTimeout(this.riprovaT); }
  }
}
