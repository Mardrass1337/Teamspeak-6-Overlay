'use strict';
// Startet den Mock-TS6-Server auf Port 5899 (für manuelle Tests der App ohne TeamSpeak).
// Steuerung per HTTP (Port 15900), z. B.:
//   curl 'localhost:15900/talk?id=2&s=1'      Max beginnt zu sprechen
//   curl 'localhost:15900/mute?id=3&in=1&out=0'
//   curl 'localhost:15900/join?id=9&name=Neu'  curl 'localhost:15900/leave?id=9'
//   curl 'localhost:15900/switch?ch=20'        (wir wechseln den Kanal)
const http = require('http');
const { MockTs6 } = require('./mock-ts6-server');
const port = Number(process.env.MOCK_PORT || 5899);
const m = new MockTs6(port);
m.start().then(() => console.log('Mock-TS6 läuft auf', port));
const conn = () => m.conns[0];
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); const q = u.searchParams; const id = Number(q.get('id'));
  switch (u.pathname) {
    case '/talk': m.emit('talkStatusChanged', { connectionId: 1, clientId: id, isWhisper: false, status: Number(q.get('s')) }); break;
    case '/mute': {
      const c = conn().clientInfos.find((x) => x.id === id); c.properties.inputMuted = q.get('in') === '1'; c.properties.outputMuted = q.get('out') === '1';
      m.emit('clientPropertiesUpdated', { connectionId: 1, clientId: id, properties: c.properties }); break;
    }
    case '/join': {
      const props = { nickname: q.get('name') || 'Neu', inputMuted: false, outputMuted: false, away: false, type: 0, myteamspeakAvatar: q.get('avatar') || '' };
      conn().clientInfos.push({ id, channelId: '10', properties: props });
      m.emit('clientMoved', { connectionId: 1, clientId: id, oldChannelId: '0', newChannelId: '10', visibility: 0, type: 0, properties: props }); break;
    }
    case '/leave': {
      conn().clientInfos = conn().clientInfos.filter((x) => x.id !== id);
      m.emit('clientMoved', { connectionId: 1, clientId: id, oldChannelId: '10', newChannelId: '0', visibility: 2, type: 0, properties: {} }); break;
    }
    case '/switch': {
      const me = conn().clientInfos.find((x) => x.id === 1); const old = me.channelId; me.channelId = q.get('ch');
      m.emit('clientMoved', { connectionId: 1, clientId: 1, oldChannelId: old, newChannelId: me.channelId, visibility: 1, type: 0, properties: me.properties }); break;
    }
    default: res.statusCode = 404;
  }
  res.end('ok\n');
}).listen(15900, '127.0.0.1');
