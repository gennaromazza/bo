// Collegamento TV <-> telefoni.
// Di default usa PeerJS (WebRTC, collegamento diretto tra dispositivi, nessun server nostro).
// Con ?local=1 nell'indirizzo usa BroadcastChannel: utile per provare tutto in un solo browser.
/* global Peer */

const PREFIX = 'gira-indovina-v1-';
const HEARTBEAT = 3000;
const HEARTBEAT_TIMEOUT = 12000;
export const isLocal = () => new URLSearchParams(location.search).has('local');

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
    this.conns = new Map(); // connId -> conn
    this.onMessage = onMessage;
    this.onClose = onClose;
    this.onReady = onReady;
    this.onError = onError;
    this.local = isLocal();
    this.seen = new Map(); // connId -> ultimo messaggio ricevuto
    this.dropped = new Set(); // telefoni dati per usciti
    this.local ? this._startLocal() : this._startPeer(0);
    // Un telefono che non dà segni di vita da 12 secondi è considerato uscito.
    setInterval(() => {
      const now = Date.now();
      for (const [id, t] of this.seen) {
        if (now - t > HEARTBEAT_TIMEOUT) this._drop(id);
      }
    }, 2000);
  }

  _drop(id) {
    this.seen.delete(id);
    this.dropped.add(id);
    const c = this.conns.get(id);
    this.conns.delete(id);
    if (c && !c.local) { try { c.close(); } catch { /* ignora */ } }
    this.onClose(id);
  }

  // Ogni messaggio in arrivo passa di qui: aggiorna il "visto" e filtra i messaggi di servizio.
  _incoming(id, data) {
    if (data?.type === '_bye') { if (this.conns.has(id) || this.seen.has(id)) this._drop(id); return; }
    this.seen.set(id, Date.now());
    // un telefono dato per uscito si rifà vivo: gli chiedo di ripresentarsi
    if (this.dropped.delete(id) && data?.type !== 'join' && data?.type !== 'watch') this.send(id, { type: '_hello' });
    if (data?.type === '_ping') return;
    this.onMessage(id, data);
  }

  _startLocal() {
    this.bc = new BroadcastChannel(this.prefix + this.code);
    this.bc.onmessage = (e) => {
      const { from, to, data } = e.data;
      if (to !== 'host') return;
      if (!this.conns.has(from) && data.type !== '_bye') this.conns.set(from, { local: true });
      this._incoming(from, data);
    };
    setTimeout(() => this.onReady(), 0);
  }

  _startPeer(attempt) {
    this.peer = new Peer(this.prefix + this.code, { debug: 0 });
    this.peer.on('open', () => this.onReady());
    this.peer.on('connection', (conn) => {
      const id = conn.connectionId;
      conn.on('open', () => { this.conns.set(id, conn); this.seen.set(id, Date.now()); });
      conn.on('data', (data) => { if (!this.conns.has(id)) this.conns.set(id, conn); this._incoming(id, data); });
      const chiudi = () => { if (this.conns.has(id) || this.seen.has(id)) this._drop(id); };
      conn.on('close', chiudi);
      conn.on('error', chiudi);
    });
    this.peer.on('disconnected', () => { try { this.peer.reconnect(); } catch { /* ignora */ } });
    this.peer.on('error', (err) => {
      // Dopo un ricaricamento della pagina il codice può risultare ancora occupato per qualche secondo.
      if (err.type === 'unavailable-id' && attempt < 8) {
        this.peer.destroy();
        setTimeout(() => this._startPeer(attempt + 1), 2000);
        return;
      }
      if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) {
        this.onError?.('Connessione al server di collegamento persa, riprovo...');
        setTimeout(() => { if (this.peer.disconnected && !this.peer.destroyed) this.peer.reconnect(); }, 3000);
        return;
      }
      if (err.type === 'browser-incompatible') this.onError?.('Il browser di questa TV non riesce a collegarsi ai telefoni. Apri il gioco da un computer o da una chiavetta collegata alla TV.', true);
      if (err.type === 'unavailable-id') this.onError?.('Codice stanza occupato. Ricarica la pagina per crearne uno nuovo.', true);
    });
  }

  send(connId, data) {
    if (this.local) { this.bc.postMessage({ from: 'host', to: connId, data }); return; }
    const c = this.conns.get(connId);
    if (c && c.open) c.send(data);
  }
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
    this.local ? this._startLocal() : this._startPeer();
    // battito: la TV capisce che il telefono è ancora sulla pagina
    setInterval(() => { if (this.connected) this._raw({ type: '_ping' }); }, HEARTBEAT);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      if (this.connected) this._raw({ type: '_ping' });
      if (!this.local && (!this.connected || !this.conn?.open)) { this.connected = false; this._reconnect(); }
    });
    // chiudendo la pagina avvisa subito la TV
    window.addEventListener('pagehide', () => this._raw({ type: '_bye' }));
  }

  _startLocal() {
    this.id = 'c' + Math.random().toString(36).slice(2);
    this.bc = new BroadcastChannel(this.prefix + this.code);
    this.bc.onmessage = (e) => { if (e.data.to === this.id) this._msg(e.data.data); };
    this.connected = true;
    setTimeout(() => this._opened(), 0);
  }

  _startPeer() {
    this.onStatus('connecting');
    this.peer = new Peer({ debug: 0 });
    this.peer.on('open', () => this._connect());
    this.peer.on('error', (err) => {
      if (err.type === 'peer-unavailable') this.onStatus('notfound');
      else this.onStatus('error');
      this._scheduleRetry();
    });
    this.peer.on('disconnected', () => { try { this.peer.reconnect(); } catch { /* ignora */ } });
  }

  _connect() {
    if (this.conn) { try { this.conn.close(); } catch { /* ignora */ } }
    const conn = this.peer.connect(this.prefix + this.code, { reliable: true });
    this.conn = conn;
    conn.on('open', () => { this.connected = true; this._opened(); });
    conn.on('data', (d) => this._msg(d));
    conn.on('close', () => { if (this.conn === conn) { this.connected = false; this.onStatus('lost'); this._scheduleRetry(); } });
    conn.on('error', () => { this.connected = false; this._scheduleRetry(); });
  }

  _scheduleRetry() {
    clearTimeout(this.retryT);
    this.retryT = setTimeout(() => this._reconnect(), 2500);
  }

  _reconnect() {
    if (this.connected) return;
    if (!this.peer || this.peer.destroyed) { this._startPeer(); return; }
    if (this.peer.disconnected) { try { this.peer.reconnect(); } catch { /* ignora */ } this._scheduleRetry(); return; }
    this._connect();
  }

  _opened() {
    this.onStatus('open');
    const q = this.queue; this.queue = [];
    q.forEach((d) => this.send(d));
  }

  _msg(d) {
    if (d?.type === '_hello') { this.onStatus('open'); return; }
    this.onMessage(d);
  }

  _raw(data) {
    try {
      if (this.local) this.bc.postMessage({ from: this.id, to: 'host', data });
      else if (this.conn?.open) this.conn.send(data);
    } catch { /* ignora */ }
  }

  send(data) {
    if (this.local) { this.bc.postMessage({ from: this.id, to: 'host', data }); return; }
    if (this.connected && this.conn?.open) this.conn.send(data);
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
