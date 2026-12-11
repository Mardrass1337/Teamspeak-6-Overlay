'use strict';
const WebSocket = require('ws');
const { EventEmitter } = require('events');
const { Ts6State } = require('./ts6state');

// Verbindet sich mit der TS6 "Remote Apps"-Schnittstelle (ws://127.0.0.1:5899).
// Status-Werte: 'wait-ts' | 'wait-auth' | 'rejected' | 'ok'
class Ts6Client extends EventEmitter {
  constructor({ port = 5899, getKey, setKey, identifier = 'de.wuttke.tsoverlay' }) {
    super();
    this.port = port;
    this.getKey = getKey;
    this.setKey = setKey;
    this.identifier = identifier;
    this.state = new Ts6State();
    this.status = 'wait-ts';
    this.ws = null;
    this.timer = null;
    this.stopped = true;
    this.resyncDone = new Set();
  }

  start() {
    this.stopped = false;
    this._connect();
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.timer);
    if (this.ws) { try { this.ws.close(); } catch (e) { /* egal */ } }
    this.ws = null;
  }

  setPort(port) {
    if (port === this.port) return;
    this.port = port;
    if (!this.stopped) this._restart(0);
  }

  _setStatus(s) {
    this.status = s;
    this.emit('status', s);
  }

  _restart(delay) {
    if (this.ws) { try { this.ws.terminate(); } catch (e) { /* egal */ } this.ws = null; }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this._connect(), delay);
  }

  _connect() {
    if (this.stopped) return;
    const ws = new WebSocket(`ws://127.0.0.1:${this.port}`);
    this.ws = ws;
    this.state.reset();
    let rejected = false;
    ws.on('open', () => {
      this._setStatus('wait-auth');
      ws.send(JSON.stringify({
        type: 'auth',
        payload: {
          identifier: this.identifier,
          version: '1.0.0',
          name: 'TS6 Overlay',
          description: 'Voice-Overlay für Spiele',
          content: { apiKey: this.getKey() || '' },
        },
      }));
    });
    ws.on('message', (data) => {
      let msg;
      try { msg = JSON.parse(data.toString()); } catch (e) { return; }
      if (msg.type === 'auth') {
        const code = msg.status && msg.status.code;
        if (code != null && code !== 0) {
          rejected = true;
          if (this.getKey()) this.setKey(''); // alter Schlüssel ungültig -> neu anfragen
          this._setStatus('rejected');
          try { ws.close(); } catch (e) { /* egal */ }
          return;
        }
        const key = msg.payload && msg.payload.apiKey;
        if (key && key !== this.getKey()) this.setKey(key);
        this.state.applyAuth(msg.payload || {});
        for (const [id, c] of this.state.connections) if (c.clients.has(c.clientId)) this.resyncDone.delete(id);
        this._setStatus('ok');
        this.emit('update');
        return;
      }
      const changed = this.state.applyEvent(msg);
      if (msg.type === 'connectStatusChanged' && Number(msg.payload && msg.payload.status) === 4) {
        this._scheduleResync(Number(msg.payload.connectionId));
      }
      if (changed) this.emit('update');
    });
    ws.on('error', () => { /* 'close' folgt */ });
    ws.on('close', () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.state.reset();
      if (this.status !== 'rejected') this._setStatus('wait-ts');
      this.emit('update');
      if (!this.stopped) {
        this.timer = setTimeout(() => this._connect(), rejected ? 20000 : 3000);
      }
    });
  }

  // Tritt man einem Server NACH der Anmeldung bei, kommen die Daten nur in Einzel-Events.
  // Fehlt dann nach kurzer Zeit der eigene Client, holen wir einmal den kompletten Schnappschuss neu.
  _scheduleResync(connId) {
    if (this.resyncDone.has(connId)) return;
    setTimeout(() => {
      const c = this.state.connections.get(connId);
      if (!c || c.clients.has(c.clientId)) return;
      this.resyncDone.add(connId);
      this._restart(200);
    }, 3000);
  }
}

module.exports = { Ts6Client };
