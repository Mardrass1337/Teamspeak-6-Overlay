'use strict';
// Zustandsmodell für die TS6-Remote-Apps-Daten (ohne Netzwerk, damit testbar).
// Protokoll-Quellen: siehe docs/PROTOKOLL.md

class Ts6State {
  constructor() { this.reset(); }

  reset() {
    this.connections = new Map(); // connId -> { id, clientId, serverName, channels: Map, clients: Map }
    this.activeId = 0;
  }

  _conn(id, create = true) {
    id = Number(id);
    let c = this.connections.get(id);
    if (!c && create) {
      c = { id, clientId: 0, serverName: '', channels: new Map(), clients: new Map() };
      this.connections.set(id, c);
    }
    return c;
  }

  // Vollständiger Schnappschuss (Antwort auf "auth")
  applyAuth(payload) {
    this.reset();
    const conns = Array.isArray(payload && payload.connections) ? payload.connections : [];
    for (const raw of conns) {
      const c = this._conn(raw.id);
      c.clientId = Number(raw.clientId) || 0;
      c.serverName = (raw.properties && raw.properties.name) || '';
      if (raw.channelInfos) this._applyChannelInfos(c, raw.channelInfos);
      for (const ci of raw.clientInfos || []) {
        const props = ci.properties || {};
        c.clients.set(Number(ci.id), {
          id: Number(ci.id),
          channelId: String(ci.channelId),
          props,
          talking: false,
        });
      }
    }
    const cur = Number(payload && payload.currentConnectionId);
    if (cur && this.connections.has(cur)) this.activeId = cur;
    else if (this.connections.size) this.activeId = [...this.connections.keys()][0];
  }

  _applyChannelInfos(c, info) {
    const add = (ch) => {
      const name = (ch.properties && ch.properties.name) || '';
      c.channels.set(String(ch.id), name);
    };
    for (const ch of info.rootChannels || []) add(ch);
    for (const k of Object.keys(info.subChannels || {})) for (const ch of info.subChannels[k] || []) add(ch);
  }

  applyEvent(msg) {
    const p = msg.payload || {};
    switch (msg.type) {
      case 'connectStatusChanged': {
        const st = Number(p.status);
        if (st === 4) {
          const c = this._conn(p.connectionId);
          if (p.info && p.info.clientId != null) c.clientId = Number(p.info.clientId);
          if (!this.activeId) this.activeId = c.id;
        } else if (st === 0) {
          this.connections.delete(Number(p.connectionId));
          if (this.activeId === Number(p.connectionId)) {
            this.activeId = this.connections.size ? [...this.connections.keys()][0] : 0;
          }
        }
        return true;
      }
      case 'channels': {
        const c = this._conn(p.connectionId);
        if (p.info) this._applyChannelInfos(c, p.info);
        return true;
      }
      case 'channelCreated': {
        const c = this._conn(p.connectionId);
        c.channels.set(String(p.channelId), (p.properties && p.properties.name) || '');
        return true;
      }
      case 'serverPropertiesUpdated': {
        const c = this._conn(p.connectionId, false);
        if (c && p.properties && p.properties.name) c.serverName = p.properties.name;
        return true;
      }
      case 'clientMoved': {
        const c = this._conn(p.connectionId);
        const id = Number(p.clientId);
        const newCh = String(p.newChannelId);
        const left = newCh === '0' || Number(p.visibility) === 2;
        if (left && id !== c.clientId) { c.clients.delete(id); return true; }
        if (left) return true;
        let cl = c.clients.get(id);
        if (!cl) { cl = { id, channelId: newCh, props: {}, talking: false }; c.clients.set(id, cl); }
        cl.channelId = newCh;
        if (p.properties) Object.assign(cl.props, p.properties);
        return true;
      }
      case 'clientPropertiesUpdated': {
        const c = this._conn(p.connectionId, false);
        const cl = c && c.clients.get(Number(p.clientId));
        if (cl && p.properties) Object.assign(cl.props, p.properties);
        return true;
      }
      case 'talkStatusChanged': {
        const c = this._conn(p.connectionId, false);
        if (!c) return false;
        const cl = c.clients.get(Number(p.clientId));
        // 0 = still, 1 = spricht, 2 = spricht bei deaktiviertem Mikro (wird nicht angezeigt)
        if (cl) cl.talking = Number(p.status) === 1;
        if (Number(p.clientId) === c.clientId && Number(p.status) === 1) this.activeId = c.id;
        return true;
      }
      case 'clientSelfPropertyUpdated': {
        // "inputHardware" ändert sich beim Wechsel des Server-Tabs -> aktive Verbindung
        if (p.flag === 'inputHardware' && this.connections.has(Number(p.connectionId))) {
          this.activeId = Number(p.connectionId);
        }
        return true;
      }
      default:
        return false;
    }
  }

  // Ansicht für das Overlay: Nutzer im aktuellen Kanal
  view() {
    const c = this.connections.get(this.activeId);
    if (!c) return { hasServer: false, channelName: '', serverName: '', selfId: 0, clients: [] };
    const me = c.clients.get(c.clientId);
    if (!me) return { hasServer: true, channelName: '', serverName: c.serverName, selfId: c.clientId, clients: [], loading: true };
    const clients = [];
    for (const cl of c.clients.values()) {
      if (cl.channelId !== me.channelId) continue;
      const pr = cl.props || {};
      // Query-Clients (type 1) sind keine echten Nutzer
      if (Number(pr.type) === 1) continue;
      clients.push({
        id: cl.id,
        name: pr.nickname || ('Client ' + cl.id),
        talking: !!cl.talking,
        inputMuted: !!pr.inputMuted,
        outputMuted: !!pr.outputMuted,
        away: !!pr.away,
        avatarUrl: parseAvatar(pr.myteamspeakAvatar),
        isSelf: cl.id === c.clientId,
      });
    }
    clients.sort((a, b) => (b.isSelf - a.isSelf) || a.name.localeCompare(b.name, 'de'));
    return {
      hasServer: true,
      channelName: c.channels.get(me.channelId) || '',
      serverName: c.serverName,
      selfId: c.clientId,
      clients,
    };
  }
}

// Format laut Quellen: "2,https://..." (Version,URL) oder nur URL
function parseAvatar(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const i = raw.indexOf(',');
  const url = i >= 0 ? raw.slice(i + 1) : raw;
  return /^https:\/\//i.test(url) ? url : '';
}

module.exports = { Ts6State, parseAvatar };
