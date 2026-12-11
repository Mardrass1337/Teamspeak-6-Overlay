'use strict';
// Kleiner TS6-Remote-Apps-Nachbau (Protokoll laut docs/PROTOKOLL.md) für Tests ohne TeamSpeak.
const { WebSocketServer } = require('ws');

class MockTs6 {
  constructor(port) {
    this.port = port;
    this.apiKey = 'test-key-1234';
    this.approve = true;           // false = Nutzer lehnt ab
    this.autoApproveDelay = 50;
    this.sockets = new Set();
    this.authAttempts = [];        // gesendete apiKeys
    this.conns = [this._makeConn(1)];
    this.currentConnectionId = 1;
  }

  _makeConn(id) {
    const user = (uid, nick, extra = {}) => ({ id: uid, channelId: '10', properties: { nickname: nick, inputMuted: false, outputMuted: false, away: false, type: 0, myteamspeakAvatar: '', ...extra } });
    return {
      id, clientId: 1,
      properties: { name: 'Mock-Server ' + id },
      channelInfos: {
        rootChannels: [{ id: '10', properties: { name: 'Lobby' } }, { id: '20', properties: { name: 'Zocken' } }],
        subChannels: { 20: [{ id: '21', properties: { name: 'Raid' } }] },
      },
      clientInfos: [user(1, 'Dominik'), user(2, 'Max'), user(3, 'Lena', { inputMuted: true }), { ...user(4, 'Anderer'), channelId: '20' }],
    };
  }

  start() {
    return new Promise((resolve) => {
      this.wss = new WebSocketServer({ host: '127.0.0.1', port: this.port }, resolve);
      this.wss.on('connection', (ws) => {
        this.sockets.add(ws);
        ws.on('close', () => this.sockets.delete(ws));
        ws.on('message', (d) => this._onMsg(ws, JSON.parse(d.toString())));
      });
    });
  }

  _onMsg(ws, m) {
    if (m.type !== 'auth') return;
    const key = m.payload.content.apiKey;
    this.authAttempts.push(key);
    const ok = key === this.apiKey;
    const reply = () => {
      if (ws.readyState !== 1) return;
      if (!ok && !this.approve) {
        ws.send(JSON.stringify({ type: 'auth', payload: {}, status: { code: 1, message: 'denied' } }));
        return;
      }
      ws.send(JSON.stringify({ type: 'auth', payload: { apiKey: this.apiKey, connections: this.conns, currentConnectionId: this.currentConnectionId }, status: { code: 0, message: 'ok' } }));
    };
    if (ok) reply(); else setTimeout(reply, this.autoApproveDelay);
  }

  emit(type, payload) {
    const s = JSON.stringify({ type, payload, status: { code: 0, message: 'ok' } });
    for (const ws of this.sockets) ws.send(s);
  }

  stop() {
    return new Promise((resolve) => {
      for (const ws of this.sockets) ws.terminate();
      this.wss.close(() => resolve());
    });
  }
}

module.exports = { MockTs6 };
