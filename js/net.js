// Collegamento TV <-> telefoni.
// Usa insieme PeerJS (WebRTC, collegamento diretto tra dispositivi) e, di riserva, dei server pubblici
// di smistamento (MQTT): nessun server nostro. Con ?local=1 nell'indirizzo usa BroadcastChannel: utile per provare tutto in un solo browser.
/* global Peer */

import { Mqtt } from './mqtt.js';

const PREFIX = 'gira-indovina-v1-';
const HEARTBEAT = 3000;
const HEARTBEAT_TIMEOUT = 12000;
const params = () => new URLSearchParams(location.search);
export const isLocal = () => params().has('local');

// TV e telefoni si parlano per più "vie" insieme, e usano la prima che funziona:
//  - PeerJS (WebRTC): collegamento diretto tra i dispositivi, la via preferita;
//  - server pubblici MQTT di smistamento: la riserva per le TV senza WebRTC
//    e per quando il server di PeerJS non risponde.
// Per le prove: ?mqtt=ws://indirizzo (o ?mqtt=no) e ?peer=host:porta (o ?peer=no).
const SMISTAMENTO = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
function smistamento() {
  const p = params().get('mqtt');
  if (p === 'no' || typeof WebSocket === 'undefined') return [];
  return p ? p.split(',') : SMISTAMENTO;
}
function opzioniPeer() {
  const p = params().get('peer');
  if (p === 'no' || typeof Peer === 'undefined') return null;
  if (!p) return { debug: 0 };
  const [host, port] = p.split(':');
  return { debug: 0, host, port: Number(port), path: '/', secure: false };
}
const argomento = (prefix, code) => `salagiochi/${prefix}${code}`;

export function randomCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let c = '';
  for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)];
  return c;
}

// ---------------- HOST (TV) ----------------
export class Host {
  constructor(code, { onMessage, onClose, onReady, onError, prefix = PREFIX }) {
    this.code = code;
    this.prefix = prefix;
    this.conns = new Map(); // id del telefono -> strada per rispondergli { send }
    this.onMessage = onMessage;
    this.onClose = onClose;
    this.onReady = onReady;
    this.onError = onError;
    this.local = isLocal();
    this.seen = new Map(); // id del telefono -> ultimo messaggio ricevuto
    this.vie = []; // { up }
    this.pronto = null;
    if (this.local) this._startLocal();
    else {
      const o = opzioniPeer();
      if (o) this._startPeer(o, 0);
      smistamento().forEach((url) => this._startMqtt(url));
      // nessuna via aperta dopo un po': si avvisa (e si continua a provare)
      this.erroreT = setTimeout(() => this._stato(true), 12000);
    }
    // Un telefono che non dà segni di vita da 12 secondi è considerato uscito.
    setInterval(() => {
      const now = Date.now();
      for (const [id, t] of this.seen) {
        if (now - t > HEARTBEAT_TIMEOUT) this._drop(id);
      }
    }, 2000);
  }

  // Avvisa la pagina quando si apre la prima via, o quando non ne resta nessuna.
  _stato(scaduto) {
    const su = this.vie.some((v) => v.up);
    if (su && this.pronto !== true) {
      this.pronto = true;
      clearTimeout(this.erroreT);
      this.onReady();
    } else if (!su && (this.pronto === true || scaduto)) {
      const prima = this.pronto;
      this.pronto = false;
      clearTimeout(this.erroreT);
      const avvisa = () => { if (!this.vie.some((v) => v.up)) this.onError?.(this.incompatibile && !this.vie.length ? 'Il browser di questa TV non riesce a collegarsi ai telefoni. Apri il gioco da un computer o da una chiavetta collegata alla TV.' : 'Collegamento a Internet perso, riprovo...', false); };
      // una breve interruzione si aggiusta da sola: si avvisa solo se dura
      if (prima === true) this.erroreT = setTimeout(avvisa, 6000); else avvisa();
    }
  }

  _drop(id) {
    this.seen.delete(id);
    const c = this.conns.get(id);
    this.conns.delete(id);
    if (c?.conn) { try { c.conn.close(); } catch { /* ignora */ } }
    this.onClose(id);
  }

  // Ogni messaggio in arrivo passa di qui: aggiorna il "visto" e filtra i messaggi di servizio.
  // strada: come rispondere a quel telefono (cambia se il telefono cambia via).
  _incoming(id, data, strada) {
    const tipo = data?.type;
    if (tipo === '_cerca') { strada.send({ type: '_qui' }); return; }
    if (tipo === '_bye') { if (this.conns.has(id) || this.seen.has(id)) this._drop(id); return; }
    const nuovo = !this.conns.has(id);
    this.conns.set(id, strada);
    this.seen.set(id, Date.now());
    // un telefono che la TV non conosce (dato per uscito, o la TV è stata ricaricata): gli chiedo di ripresentarsi
    if (nuovo && tipo !== 'join' && tipo !== 'watch') strada.send({ type: '_hello' });
    if (tipo === '_ping') { strada.send({ type: '_pong' }); return; }
    this.onMessage(id, data);
  }

  _startLocal() {
    const via = { up: true };
    this.vie.push(via);
    this.bc = new BroadcastChannel(this.prefix + this.code);
    this.bc.onmessage = (e) => {
      const { from, to, data } = e.data;
      if (to !== 'host') return;
      this._incoming(from, data, { send: (d) => this.bc.postMessage({ from: 'host', to: from, data: d }) });
    };
    setTimeout(() => this._stato(), 0);
  }

  _startMqtt(url) {
    const base = argomento(this.prefix, this.code);
    const via = { up: false };
    this.vie.push(via);
    const strade = new Map();
    const mq = new Mqtt(url, {
      topics: [base + '/tv'],
      onUp: () => { via.up = true; this._stato(); },
      onDown: () => { via.up = false; this._stato(); },
      onMsg: (topic, testo) => {
        let m;
        try { m = JSON.parse(testo); } catch { return; }
        const id = String(m?.c || '');
        if (!/^[a-z0-9]{6,20}$/.test(id)) return;
        if (!strade.has(id)) strade.set(id, { send: (d) => mq.pubblica(`${base}/t/${id}`, JSON.stringify(d)) });
        this._incoming(id, m.d, strade.get(id));
      },
    });
  }

  _startPeer(opzioni, attempt) {
    let via = this.viaPeer;
    if (!via) { via = this.viaPeer = { up: false }; this.vie.push(via); }
    let peer;
    try { peer = new Peer(this.prefix + this.code, opzioni); } catch { this.vie.splice(this.vie.indexOf(via), 1); this.incompatibile = true; return; }
    this.peer = peer;
    peer.on('open', () => { via.up = true; this._stato(); });
    peer.on('connection', (conn) => {
      const id = /^[a-z0-9]{6,20}$/.test(conn.metadata?.c || '') ? conn.metadata.c : conn.connectionId;
      const strada = { conn, send: (d) => { try { if (conn.open) conn.send(d); } catch { /* ignora */ } } };
      conn.on('data', (data) => this._incoming(id, data, strada));
      // la via diretta si è chiusa: se il telefono c'è ancora si rifà vivo da un'altra via
      const chiudi = () => { if (this.conns.get(id) === strada) this._drop(id); };
      conn.on('close', chiudi);
      conn.on('error', chiudi);
    });
    peer.on('disconnected', () => {
      via.up = false; this._stato();
      setTimeout(() => { try { if (peer.disconnected && !peer.destroyed) peer.reconnect(); } catch { /* ignora */ } }, 1000);
    });
    peer.on('error', (err) => {
      // Dopo un ricaricamento della pagina il codice può risultare ancora occupato per qualche secondo.
      if (err.type === 'unavailable-id') {
        peer.destroy();
        via.up = false; this._stato();
        setTimeout(() => this._startPeer(opzioni, attempt + 1), attempt < 8 ? 2000 : 30000);
        return;
      }
      if (err.type === 'browser-incompatible') {
        // questa TV non ha WebRTC: restano le vie di riserva
        this.vie.splice(this.vie.indexOf(via), 1);
        this.incompatibile = true;
        this._stato(this.pronto === false);
        return;
      }
      if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) {
        setTimeout(() => { try { if (peer.disconnected && !peer.destroyed) peer.reconnect(); } catch { /* ignora */ } }, 3000);
      }
    });
  }

  send(connId, data) { this.conns.get(connId)?.send(data); }
}

// ---------------- CLIENT (telefono) ----------------
export class Client {
  constructor(code, { onMessage, onStatus, prefix = PREFIX }) {
    this.code = code.toUpperCase();
    this.prefix = prefix;
    this.onMessage = onMessage;
    this.onStatus = onStatus;
    this.local = isLocal();
    this.queue = [];
    this.connected = false;
    this.id = 'c' + Math.random().toString(36).slice(2, 12);
    this.vie = []; // in ordine di preferenza: { up, send, sveglia }
    this.attiva = null; // la via su cui la TV ha risposto
    this.sentito = 0;
    this.onStatus('connecting');
    if (this.local) this._startLocal();
    else {
      const o = opzioniPeer();
      if (o) this._startPeer(o);
      smistamento().forEach((url) => this._startMqtt(url));
    }
    this._cercaDa();
    // battito: la TV capisce che il telefono è ancora sulla pagina, e il telefono che la TV risponde
    setInterval(() => this._battito(), HEARTBEAT);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      this.vie.forEach((v) => v.sveglia?.());
      this._battito();
    });
    // chiudendo la pagina avvisa subito la TV
    window.addEventListener('pagehide', () => this._raw({ type: '_bye' }));
  }

  _cercaDa() { this.cercoDa = Date.now(); this.avvisato = false; }

  _battito() {
    if (this.attiva) {
      if (Date.now() - this.sentito > HEARTBEAT_TIMEOUT - 2000) { this._persa(); return; }
      this._raw({ type: '_ping' });
    }
    // si continua a cercare la TV sulle altre vie: se se ne apre una migliore, ci si sposta
    const i = this.attiva ? this.vie.indexOf(this.attiva) : this.vie.length;
    this.vie.forEach((v, k) => { if (k < i && v.up) v.send({ type: '_cerca' }); });
    if (!this.attiva && !this.avvisato && Date.now() - this.cercoDa > 7000) {
      this.avvisato = true;
      this.onStatus(this.vie.some((v) => v.up) ? 'notfound' : 'error');
    }
  }

  _persa() {
    if (!this.attiva) return;
    this.attiva = null;
    this.connected = false;
    this._cercaDa();
    this.onStatus('lost');
    this.vie.forEach((v) => { if (v.up) v.send({ type: '_cerca' }); });
  }

  // una via si è aperta (su = true) o chiusa
  _via(via, su) {
    via.up = su;
    if (su) via.send({ type: '_cerca' });
    else if (this.attiva === via) this._persa();
  }

  _startLocal() {
    this.bc = new BroadcastChannel(this.prefix + this.code);
    const via = { up: true, send: (data) => this.bc.postMessage({ from: this.id, to: 'host', data }) };
    this.vie.push(via);
    this.bc.onmessage = (e) => { if (e.data.to === this.id) this._msg(via, e.data.data); };
    setTimeout(() => this._via(via, true), 0);
  }

  _startMqtt(url) {
    const base = argomento(this.prefix, this.code);
    const via = { up: false };
    const mq = new Mqtt(url, {
      topics: [`${base}/t/${this.id}`],
      onUp: () => this._via(via, true),
      onDown: () => this._via(via, false),
      onMsg: (topic, testo) => { let d; try { d = JSON.parse(testo); } catch { return; } this._msg(via, d); },
    });
    via.send = (d) => mq.pubblica(base + '/tv', JSON.stringify({ c: this.id, d }));
    via.sveglia = () => mq.sveglia();
    this.vie.push(via);
  }

  _startPeer(opzioni) {
    const via = { up: false, send: (d) => { try { if (via.conn?.open) via.conn.send(d); } catch { /* ignora */ } } };
    this.vie.push(via);
    let peer = null;
    let riprovaT = null;
    const riprova = (ms) => { clearTimeout(riprovaT); riprovaT = setTimeout(collega, ms); };
    const collega = () => {
      clearTimeout(riprovaT);
      if (via.up) return;
      if (!peer || peer.destroyed) { avvia(); return; }
      if (peer.disconnected) { try { peer.reconnect(); } catch { /* ignora */ } riprova(4000); return; }
      if (!peer.open) { riprova(4000); return; }
      if (via.conn) { const v = via.conn; via.conn = null; try { v.close(); } catch { /* ignora */ } }
      const conn = peer.connect(this.prefix + this.code, { reliable: true, metadata: { c: this.id } });
      via.conn = conn;
      const giu = () => { if (via.conn !== conn) return; via.conn = null; this._via(via, false); riprova(3000); };
      conn.on('open', () => { if (via.conn === conn) this._via(via, true); });
      conn.on('data', (d) => { if (via.conn === conn) this._msg(via, d); });
      conn.on('close', giu);
      conn.on('error', giu);
      // la TV non risponde su questa via: si riprova più tardi
      riprova(12000);
    };
    const avvia = () => {
      try { peer = new Peer(opzioni); } catch { return; }
      peer.on('open', collega);
      peer.on('error', (err) => { if (err.type !== 'browser-incompatible') riprova(err.type === 'peer-unavailable' ? 5000 : 4000); });
      peer.on('disconnected', () => riprova(1500));
    };
    via.sveglia = () => { if (!via.up) collega(); };
    avvia();
  }

  _opened() {
    this.onStatus('open');
    const q = this.queue; this.queue = [];
    q.forEach((d) => this.send(d));
  }

  _msg(via, d) {
    const tipo = d?.type;
    if (tipo === '_qui') {
      const i = this.vie.indexOf(via);
      if (!this.attiva) { this.attiva = via; this.connected = true; this.sentito = Date.now(); this._opened(); }
      // una via migliore (più diretta) di quella in uso: ci si sposta, e la TV risponderà di lì
      else if (i < this.vie.indexOf(this.attiva)) { this.attiva = via; this.sentito = Date.now(); this._raw({ type: '_ping' }); }
      return;
    }
    if (via !== this.attiva) return;
    this.sentito = Date.now();
    if (tipo === '_pong') return;
    if (tipo === '_hello') { this.onStatus('open'); return; }
    this.onMessage(d);
  }

  _raw(data) { try { this.attiva?.send(data); } catch { /* ignora */ } }

  send(data) {
    if (this.connected && this.attiva) this._raw(data);
    else this.queue.push(data);
  }
}

// Un giocatore rientra da un altro browser (nuovo id) con lo stesso nome:
// gli ridiamo il suo posto sostituendo il vecchio id ovunque nello stato della partita.
export function swapId(state, oldId, newId) {
  const q = (x) => JSON.stringify(String(x));
  return JSON.parse(JSON.stringify(state).split(q(oldId)).join(q(newId)));
}
export const sameName = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

// Il telefono ricorda l'ultima partita, così dalla sala giochi si rientra con un tocco.
export function rememberGame(game, room, name) {
  try { localStorage.setItem('ultima-partita', JSON.stringify({ game, room, name, t: Date.now() })); } catch { /* ignora */ }
}
export function forgetGame() { try { localStorage.removeItem('ultima-partita'); } catch { /* ignora */ } }
