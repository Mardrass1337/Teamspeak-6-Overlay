'use strict';
// Einfache Tests ohne Test-Framework:  npm test
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Ts6State, parseAvatar } = require('../src/main/ts6state');
const { Ts6Client } = require('../src/main/ts6client');
const { Settings } = require('../src/main/settings');
const { MockTs6 } = require('./mock-ts6-server');

let pass = 0; const fails = [];
async function t(name, fn) {
  try { await fn(); pass++; console.log('  ok   ' + name); } catch (e) { fails.push(name); console.log('  FAIL ' + name + '\n       ' + e.message); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 4000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(25); } return false; }

(async () => {
  console.log('Zustandsmodell');
  const snap = () => new MockTs6(0)._makeConn(1);
  await t('Schnappschuss: Nutzer im eigenen Kanal', () => {
    const s = new Ts6State(); s.applyAuth({ connections: [snap()], currentConnectionId: 1 });
    const v = s.view();
    assert.strictEqual(v.channelName, 'Lobby');
    assert.deepStrictEqual(v.clients.map((c) => c.name), ['Dominik', 'Lena', 'Max']);
    assert.strictEqual(v.clients[0].isSelf, true);
    assert.strictEqual(v.clients[1].inputMuted, true);
  });
  await t('talkStatusChanged 1/0/2', () => {
    const s = new Ts6State(); s.applyAuth({ connections: [snap()] });
    s.applyEvent({ type: 'talkStatusChanged', payload: { connectionId: 1, clientId: 2, status: 1 } });
    assert.strictEqual(s.view().clients.find((c) => c.id === 2).talking, true);
    s.applyEvent({ type: 'talkStatusChanged', payload: { connectionId: 1, clientId: 2, status: 0 } });
    assert.strictEqual(s.view().clients.find((c) => c.id === 2).talking, false);
    s.applyEvent({ type: 'talkStatusChanged', payload: { connectionId: 1, clientId: 2, status: 2 } });
    assert.strictEqual(s.view().clients.find((c) => c.id === 2).talking, false);
  });
  await t('Mute/Deafen über clientPropertiesUpdated', () => {
    const s = new Ts6State(); s.applyAuth({ connections: [snap()] });
    s.applyEvent({ type: 'clientPropertiesUpdated', payload: { connectionId: 1, clientId: 2, properties: { outputMuted: true } } });
    assert.strictEqual(s.view().clients.find((c) => c.id === 2).outputMuted, true);
  });
  await t('Anderer betritt/verlässt unseren Kanal', () => {
    const s = new Ts6State(); s.applyAuth({ connections: [snap()] });
    s.applyEvent({ type: 'clientMoved', payload: { connectionId: 1, clientId: 4, oldChannelId: '20', newChannelId: '10', visibility: 1, properties: {} } });
    assert.strictEqual(s.view().clients.length, 4);
    s.applyEvent({ type: 'clientMoved', payload: { connectionId: 1, clientId: 4, oldChannelId: '10', newChannelId: '21', visibility: 1, properties: {} } });
    assert.strictEqual(s.view().clients.length, 3);
  });
  await t('Wir wechseln den Kanal -> Liste und Name wechseln', () => {
    const s = new Ts6State(); s.applyAuth({ connections: [snap()] });
    s.applyEvent({ type: 'clientMoved', payload: { connectionId: 1, clientId: 1, oldChannelId: '10', newChannelId: '20', visibility: 1, properties: {} } });
    const v = s.view();
    assert.strictEqual(v.channelName, 'Zocken');
    assert.deepStrictEqual(v.clients.map((c) => c.name), ['Dominik', 'Anderer']);
  });
  await t('Nutzer verlässt den Server (newChannelId 0)', () => {
    const s = new Ts6State(); s.applyAuth({ connections: [snap()] });
    s.applyEvent({ type: 'clientMoved', payload: { connectionId: 1, clientId: 2, oldChannelId: '10', newChannelId: '0', visibility: 2, properties: {} } });
    assert.strictEqual(s.view().clients.some((c) => c.id === 2), false);
  });
  await t('Ohne Schnappschuss: Aufbau aus Einzel-Events (Beitritt nach Anmeldung)', () => {
    const s = new Ts6State(); s.applyAuth({ connections: [] });
    assert.strictEqual(s.view().hasServer, false);
    s.applyEvent({ type: 'connectStatusChanged', payload: { connectionId: 7, status: 4, info: { clientId: 5 } } });
    s.applyEvent({ type: 'clientMoved', payload: { connectionId: 7, clientId: 5, oldChannelId: '0', newChannelId: '30', visibility: 0, properties: { nickname: 'Ich' } } });
    s.applyEvent({ type: 'clientMoved', payload: { connectionId: 7, clientId: 6, oldChannelId: '0', newChannelId: '30', visibility: 0, properties: { nickname: 'Du' } } });
    s.applyEvent({ type: 'channels', payload: { connectionId: 7, info: { rootChannels: [{ id: 30, properties: { name: 'Spät' } }], subChannels: {} } } });
    const v = s.view();
    assert.strictEqual(v.channelName, 'Spät');
    assert.strictEqual(v.clients.length, 2);
    s.applyEvent({ type: 'connectStatusChanged', payload: { connectionId: 7, status: 0 } });
    assert.strictEqual(s.view().hasServer, false);
  });
  await t('Mehrere Server: aktive Verbindung wechselt über clientSelfPropertyUpdated', () => {
    const s = new Ts6State(); const c2 = snap(); c2.id = 2; c2.properties.name = 'B'; c2.channelInfos.rootChannels[0].properties.name = 'B-Lobby';
    s.applyAuth({ connections: [snap(), c2], currentConnectionId: 1 });
    assert.strictEqual(s.view().channelName, 'Lobby');
    s.applyEvent({ type: 'clientSelfPropertyUpdated', payload: { connectionId: 2, flag: 'inputHardware', newValue: false, oldValue: true } });
    assert.strictEqual(s.view().channelName, 'B-Lobby');
  });
  await t('Viele Nutzer (200)', () => {
    const c = snap();
    for (let i = 10; i < 210; i++) c.clientInfos.push({ id: i, channelId: '10', properties: { nickname: 'U' + i } });
    const s = new Ts6State(); s.applyAuth({ connections: [c] });
    assert.strictEqual(s.view().clients.length, 203);
  });
  await t('Avatar-URL-Format "2,https://…"', () => {
    assert.strictEqual(parseAvatar('2,https://x.y/a.png'), 'https://x.y/a.png');
    assert.strictEqual(parseAvatar('http://unsicher'), '');
    assert.strictEqual(parseAvatar(''), '');
  });

  console.log('Einstellungen');
  await t('Speichern, Laden, Begrenzen', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ts6set-'));
    const a = new Settings(dir); a.set({ scale: 9, opacity: 0.01, anchor: 'custom', customX: 123, port: 7000 });
    const b = new Settings(dir);
    assert.strictEqual(b.get('scale'), 3); assert.strictEqual(b.get('opacity'), 0.1);
    assert.strictEqual(b.get('anchor'), 'custom'); assert.strictEqual(b.get('customX'), 123); assert.strictEqual(b.get('port'), 7000);
    assert.strictEqual('apiKey' in b.publicData(), false);
  });
  await t('Kaputte Einstellungsdatei -> Standardwerte', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ts6set-'));
    fs.writeFileSync(path.join(dir, 'settings.json'), '{kaputt');
    assert.strictEqual(new Settings(dir).get('scale'), 1);
  });

  console.log('Leer-Erkennung / Pfade');
  await t('Einfarbiges Bild = leer, Bild mit Inhalt = ok', () => {
    const { isBlank } = require('../src/main/blank');
    const w = 200; const h = 100;
    const solid = Buffer.alloc(w * h * 4, 0x22);
    assert.strictEqual(isBlank(solid, w, h).blank, true);
    const busy = Buffer.alloc(w * h * 4, 0x22);
    for (let i = 0; i < w * h; i++) { const v = (i * 37) % 256; busy[i * 4] = v; busy[i * 4 + 1] = 255 - v; busy[i * 4 + 2] = (v * 3) % 256; }
    assert.strictEqual(isBlank(busy, w, h).blank, false);
    assert.strictEqual(isBlank(Buffer.alloc(0), 0, 0).blank, true);
  });
  await t('file://-URL mit Umlauten, #, % und Leerzeichen im Pfad', () => {
    const { pathToFileURL, fileURLToPath } = require('url');
    const p = 'C:\\Users\\Müller #1\\100% Test\\app.asar\\src\\renderer\\settings.html';
    const u = pathToFileURL(path.posix.join('/tmp/Müller #1/100% Test', 'settings.html')).href;
    assert.ok(!u.includes('#') && !/ /.test(u) && u.includes('%23') && u.includes('%25'), u);
    assert.strictEqual(fileURLToPath(u), '/tmp/Müller #1/100% Test/settings.html');
  });
  await t('Log-Datei schreibt Zeilen', () => {
    const log = require('../src/main/log');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ts6log-'));
    log.init(dir); log.info('hallo'); log.error('fehler', new Error('x'));
    const txt = fs.readFileSync(path.join(dir, 'ts6-overlay.log'), 'utf8');
    assert.ok(/\[INFO\] hallo/.test(txt) && /\[ERROR\] fehler Error: x/.test(txt));
  });

  console.log('Client gegen Mock-Server');
  const PORT = 15899;
  let key = '';
  const mkClient = () => new Ts6Client({ port: PORT, getKey: () => key, setKey: (k) => { key = k; } });

  await t('Erststart: Freigabe, Key wird gespeichert, Liste kommt an', async () => {
    const m = new MockTs6(PORT); await m.start();
    const c = mkClient(); c.start();
    assert.ok(await until(() => c.status === 'ok'), 'Status ok erwartet, ist ' + c.status);
    assert.strictEqual(key, 'test-key-1234');
    assert.strictEqual(c.state.view().clients.length, 3);
    // Live-Events
    m.emit('talkStatusChanged', { connectionId: 1, clientId: 2, isWhisper: false, status: 1 });
    assert.ok(await until(() => c.state.view().clients.find((x) => x.id === 2).talking));
    c.stop(); await m.stop();
    assert.deepStrictEqual(m.authAttempts, ['']);
  });
  await t('Zweiter Start: gespeicherter Key wird benutzt (keine neue Freigabe)', async () => {
    const m = new MockTs6(PORT); await m.start();
    const c = mkClient(); c.start();
    assert.ok(await until(() => c.status === 'ok'));
    assert.deepStrictEqual(m.authAttempts, ['test-key-1234']);
    c.stop(); await m.stop();
  });
  await t('TeamSpeak wird neu gestartet -> automatisch wieder verbunden', async () => {
    let m = new MockTs6(PORT); await m.start();
    const c = mkClient(); c.start();
    assert.ok(await until(() => c.status === 'ok'));
    await m.stop();
    assert.ok(await until(() => c.status === 'wait-ts'));
    assert.strictEqual(c.state.view().hasServer, false);
    m = new MockTs6(PORT); await m.start();
    assert.ok(await until(() => c.status === 'ok', 8000), 'Reconnect erwartet');
    assert.strictEqual(c.state.view().clients.length, 3);
    c.stop(); await m.stop();
  });
  await t('Ungültiger gespeicherter Key wird verworfen und neu angefragt', async () => {
    key = 'alt-und-ungueltig';
    const m = new MockTs6(PORT); await m.start();
    const c = mkClient(); c.start();
    assert.ok(await until(() => c.status === 'ok', 8000), 'status ' + c.status);
    assert.strictEqual(key, 'test-key-1234');
    c.stop(); await m.stop();
  });
  await t('Ablehnung wird erkannt', async () => {
    key = '';
    const m = new MockTs6(PORT); m.approve = false; await m.start();
    const c = mkClient(); c.start();
    assert.ok(await until(() => c.status === 'rejected'));
    c.stop(); await m.stop();
  });
  await t('Server-Beitritt NACH Anmeldung (leerer Schnappschuss -> Einzel-Events)', async () => {
    key = '';
    const m = new MockTs6(PORT); m.conns = []; m.currentConnectionId = 0; await m.start();
    const c = mkClient(); c.start();
    assert.ok(await until(() => c.status === 'ok'));
    assert.strictEqual(c.state.view().hasServer, false);
    m.emit('connectStatusChanged', { connectionId: 3, status: 4, error: 0, info: { clientId: 9 } });
    m.emit('channels', { connectionId: 3, info: { rootChannels: [{ id: '1', properties: { name: 'Eingang' } }], subChannels: {} } });
    m.emit('clientMoved', { connectionId: 3, clientId: 9, oldChannelId: '0', newChannelId: '1', visibility: 0, type: 0, properties: { nickname: 'Dominik' } });
    m.emit('clientMoved', { connectionId: 3, clientId: 11, oldChannelId: '0', newChannelId: '1', visibility: 0, type: 0, properties: { nickname: 'Max' } });
    assert.ok(await until(() => c.state.view().clients.length === 2));
    assert.strictEqual(c.state.view().channelName, 'Eingang');
    c.stop(); await m.stop();
  });

  console.log(`\n${pass} bestanden, ${fails.length} fehlgeschlagen`);
  process.exit(fails.length ? 1 : 0);
})();
