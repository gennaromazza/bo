// Collegamento TV <-> telefoni.
// Di default usa PeerJS (WebRTC, collegamento diretto tra dispositivi, nessun server nostro).
// Con ?local=1 nell'indirizzo usa BroadcastChannel: utile per provare tutto in un solo browser.
/* global Peer */

const PREFIX = 'gira-indovina-v1-';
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
    this.local ? this._startLocal() : this._startPeer(0);
  }

  _startLocal() {
    this.bc = new BroadcastChannel(this.prefix + this.code);
    this.bc.onmessage = (e) => {
      const { from, to, data } = e.data;
      if (to !== 'host') return;
      if (!this.conns.has(from)) this.conns.set(from, { local: true });
      if (data.type === '_bye') { this.conns.delete(from); this.onClose(from); return; }
      this.onMessage(from, data);
    };
    setTimeout(() => this.onReady(), 0);
  }

  _startPeer(attempt) {
    this.peer = new Peer(this.prefix + this.code, { debug: 0 });
    this.peer.on('open', () => this.onReady());
    this.peer.on('connection', (conn) => {
      const id = conn.connectionId;
      conn.on('open', () => this.conns.set(id, conn));
      conn.on('data', (data) => this.onMessage(id, data));
      conn.on('close', () => { this.conns.delete(id); this.onClose(id); });
      conn.on('error', () => { this.conns.delete(id); this.onClose(id); });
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
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && !this.connected && !this.local) this._reconnect();
    });
  }

  _startLocal() {
    this.id = 'c' + Math.random().toString(36).slice(2);
    this.bc = new BroadcastChannel(this.prefix + this.code);
    this.bc.onmessage = (e) => { if (e.data.to === this.id) this.onMessage(e.data.data); };
    window.addEventListener('beforeunload', () => this.bc.postMessage({ from: this.id, to: 'host', data: { type: '_bye' } }));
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
    conn.on('data', (d) => this.onMessage(d));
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

  send(data) {
    if (this.local) { this.bc.postMessage({ from: this.id, to: 'host', data }); return; }
    if (this.connected && this.conn?.open) this.conn.send(data);
    else this.queue.push(data);
  }
}
