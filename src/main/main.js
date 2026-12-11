'use strict';
const path = require('path');
const fs = require('fs');
const {
  app, BrowserWindow, Tray, Menu, globalShortcut, ipcMain, screen, nativeImage, safeStorage,
} = require('electron');

const ARGS = process.argv.slice(2);
const SHOTS = ARGS.includes('--screenshots');
const FORCE_DEMO = ARGS.includes('--demo');
const ROOT = path.join(__dirname, '..', '..');

// Im Screenshot-Modus eigene, leere Einstellungen (die echten bleiben unberührt)
if (SHOTS) app.setPath('userData', path.join(require('os').tmpdir(), 'ts6-overlay-shots-' + process.pid));
// Test/Debug: eigenes Datenverzeichnis erzwingen
const dataArg = ARGS.find((a) => a.startsWith('--data-dir='));
if (dataArg) app.setPath('userData', dataArg.slice('--data-dir='.length));

const { Settings } = require('./settings');
const { Ts6Client } = require('./ts6client');
const { Demo } = require('./demo');

if (!SHOTS && !app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

let settings; let ts; let demo;
let overlayWin = null; let settingsWin = null; let tray = null;
let editMode = false;
let overlaySize = { w: 200, h: 60 }; // in CSS-Pixeln (vor Skalierung)
let hotkeyErrors = {};
const uiTargets = new Set();
let dragTimer = null;
let topTimer = null;

// ---------- API-Schlüssel (verschlüsselt, wenn Windows das anbietet) ----------
function getKey() {
  const v = settings.get('apiKey');
  if (!v) return '';
  if (v.startsWith('enc:')) {
    try { return safeStorage.decryptString(Buffer.from(v.slice(4), 'base64')); } catch (e) { return ''; }
  }
  return v.startsWith('plain:') ? v.slice(6) : v;
}
function setKey(k) {
  if (!k) { settings.set({ apiKey: '' }); return; }
  let v;
  try {
    v = safeStorage.isEncryptionAvailable() ? 'enc:' + safeStorage.encryptString(k).toString('base64') : 'plain:' + k;
  } catch (e) { v = 'plain:' + k; }
  settings.set({ apiKey: v });
  broadcast();
}

// ---------- Zustand ----------
function status() { return settings.get('demo') ? 'demo' : ts.status; }
function currentView() { return settings.get('demo') ? demo.view() : ts.state.view(); }

function fullState() {
  return {
    settings: settings.publicData(),
    status: status(),
    view: currentView(),
    editMode,
    hotkeyErrors,
    displays: screen.getAllDisplays().map((d, i) => ({ id: d.id, label: `Monitor ${i + 1} (${d.size.width}×${d.size.height})${d.id === screen.getPrimaryDisplay().id ? ' – Haupt' : ''}` })),
    version: app.getVersion(),
  };
}

function broadcast() {
  const s = fullState();
  for (const wc of [...uiTargets]) {
    if (wc.isDestroyed()) { uiTargets.delete(wc); continue; }
    wc.send('state', s);
  }
  updateTrayMenu();
}

// ---------- Overlay-Fenster ----------
function createOverlay() {
  overlayWin = new BrowserWindow({
    width: 300, height: 100, x: 40, y: 40,
    transparent: true, frame: false, resizable: false, movable: false, minimizable: false, maximizable: false,
    skipTaskbar: true, focusable: false, hasShadow: false, show: false, fullscreenable: false,
    alwaysOnTop: true, backgroundColor: '#00000000',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false, contextIsolation: true, nodeIntegration: false },
  });
  overlayWin.setAlwaysOnTop(true, 'screen-saver');
  overlayWin.setIgnoreMouseEvents(true);
  overlayWin.setMenu(null);
  overlayWin.loadFile(path.join(ROOT, 'src', 'renderer', 'overlay.html'));
  overlayWin.webContents.on('did-finish-load', () => { applyZoom(); applyBounds(); updateOverlayVisibility(); });
  overlayWin.on('closed', () => { overlayWin = null; });
  // Spiele können sich "ganz nach oben" schieben -> regelmäßig wieder nach vorne holen
  topTimer = setInterval(() => {
    if (overlayWin && overlayWin.isVisible() && !editMode) overlayWin.moveTop();
  }, 3000);
}

function applyZoom() {
  if (overlayWin) overlayWin.webContents.setZoomFactor(settings.get('scale'));
}

function currentDisplay() {
  const id = settings.get('displayId');
  return screen.getAllDisplays().find((d) => d.id === id) || screen.getPrimaryDisplay();
}

function computeBounds(w, h) {
  const d = currentDisplay().bounds;
  const m = settings.get('margin');
  switch (settings.get('anchor')) {
    case 'top-right': return { x: d.x + d.width - w - m, y: d.y + m };
    case 'bottom-left': return { x: d.x + m, y: d.y + d.height - h - m };
    case 'bottom-right': return { x: d.x + d.width - w - m, y: d.y + d.height - h - m };
    case 'custom': {
      const x = Math.min(Math.max(d.x + settings.get('customX'), d.x - w + 40), d.x + d.width - 40);
      const y = Math.min(Math.max(d.y + settings.get('customY'), d.y - h + 40), d.y + d.height - 40);
      return { x, y };
    }
    default: return { x: d.x + m, y: d.y + m };
  }
}

function applyBounds() {
  if (!overlayWin) return;
  const z = settings.get('scale');
  const w = Math.max(1, Math.ceil(overlaySize.w * z));
  const h = Math.max(1, Math.ceil(overlaySize.h * z));
  const p = computeBounds(w, h);
  overlayWin.setBounds({ x: Math.round(p.x), y: Math.round(p.y), width: w, height: h });
}

function updateOverlayVisibility() {
  if (!overlayWin) return;
  const show = settings.get('overlayVisible') || editMode;
  if (show && !overlayWin.isVisible()) { overlayWin.showInactive(); overlayWin.setAlwaysOnTop(true, 'screen-saver'); }
  if (!show && overlayWin.isVisible()) overlayWin.hide();
}

function setEditMode(on) {
  editMode = !!on;
  if (overlayWin) {
    overlayWin.setIgnoreMouseEvents(!editMode);
    if (editMode) overlayWin.setAlwaysOnTop(true, 'screen-saver');
  }
  updateOverlayVisibility();
  applyBounds();
  broadcast();
}

// ---------- Ziehen (Bearbeitungsmodus) ----------
function startDrag() {
  if (!overlayWin || !editMode || dragTimer) return;
  const start = screen.getCursorScreenPoint();
  const b = overlayWin.getBounds();
  const t0 = Date.now();
  dragTimer = setInterval(() => {
    if (Date.now() - t0 > 120000) { endDrag(); return; }
    const c = screen.getCursorScreenPoint();
    overlayWin.setBounds({ x: b.x + c.x - start.x, y: b.y + c.y - start.y, width: b.width, height: b.height });
  }, 8);
}
function endDrag() {
  if (!dragTimer) return;
  clearInterval(dragTimer); dragTimer = null;
  if (!overlayWin) return;
  const b = overlayWin.getBounds();
  const disp = screen.getDisplayMatching(b);
  settings.set({ anchor: 'custom', displayId: disp.id, customX: b.x - disp.bounds.x, customY: b.y - disp.bounds.y });
  broadcast();
}

// ---------- Einstellungsfenster ----------
function openSettings() {
  if (settingsWin && !settingsWin.isDestroyed()) { settingsWin.show(); settingsWin.focus(); return; }
  settingsWin = new BrowserWindow({
    width: 560, height: 860, minWidth: 480, minHeight: 500, title: 'TS6 Overlay – Einstellungen',
    backgroundColor: '#1e1f22', autoHideMenuBar: true, show: false,
    icon: path.join(ROOT, 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  settingsWin.setMenu(null);
  settingsWin.loadFile(path.join(ROOT, 'src', 'renderer', 'settings.html'));
  settingsWin.once('ready-to-show', () => settingsWin.show());
  settingsWin.on('close', (e) => { if (!app.isQuitting) { e.preventDefault(); settingsWin.hide(); } });
}

// ---------- Tastenkürzel ----------
function registerHotkeys() {
  globalShortcut.unregisterAll();
  hotkeyErrors = {};
  const list = [
    ['hotkeyEdit', () => setEditMode(!editMode)],
    ['hotkeyToggle', () => { settings.set({ overlayVisible: !settings.get('overlayVisible') }); updateOverlayVisibility(); broadcast(); }],
    ['hotkeyOnlySpeakers', () => { settings.set({ onlySpeakers: !settings.get('onlySpeakers') }); broadcast(); }],
  ];
  for (const [key, fn] of list) {
    const acc = settings.get(key);
    if (!acc) continue;
    try { if (!globalShortcut.register(acc, fn)) hotkeyErrors[key] = true; } catch (e) { hotkeyErrors[key] = true; }
  }
}

// ---------- Tray ----------
function updateTrayMenu() {
  if (!tray) return;
  const set = (patch) => { settings.set(patch); updateOverlayVisibility(); applyBounds(); broadcast(); };
  const posItem = (label, anchor) => ({ label, type: 'radio', checked: settings.get('anchor') === anchor, click: () => set({ anchor }) });
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'TS6 Overlay', enabled: false },
    { type: 'separator' },
    { label: 'Overlay anzeigen', type: 'checkbox', checked: settings.get('overlayVisible'), click: (i) => set({ overlayVisible: i.checked }) },
    { label: 'Bearbeitungsmodus (verschieben)', type: 'checkbox', checked: editMode, click: (i) => setEditMode(i.checked) },
    { label: 'Nur Sprecher anzeigen', type: 'checkbox', checked: settings.get('onlySpeakers'), click: (i) => set({ onlySpeakers: i.checked }) },
    { label: 'Position', submenu: [
      posItem('Oben links', 'top-left'), posItem('Oben rechts', 'top-right'),
      posItem('Unten links', 'bottom-left'), posItem('Unten rechts', 'bottom-right'),
      { label: 'Frei (verschoben)', type: 'radio', checked: settings.get('anchor') === 'custom', enabled: false },
    ] },
    { type: 'separator' },
    { label: 'Einstellungen …', click: openSettings },
    { label: 'Demo-Modus', type: 'checkbox', checked: settings.get('demo'), click: (i) => applySettings({ demo: i.checked }) },
    { type: 'separator' },
    { label: 'Beenden', click: () => { app.isQuitting = true; app.quit(); } },
  ]));
  tray.setToolTip('TS6 Overlay – ' + statusText());
}

function statusText() {
  switch (status()) {
    case 'demo': return 'Demo-Modus';
    case 'ok': return currentView().hasServer ? 'verbunden' : 'TeamSpeak läuft, kein Server';
    case 'wait-auth': return 'wartet auf Freigabe in TeamSpeak';
    case 'rejected': return 'Freigabe abgelehnt';
    default: return 'TeamSpeak nicht erreichbar';
  }
}

function createTray() {
  const img = nativeImage.createFromPath(path.join(ROOT, 'assets', 'tray.png'));
  tray = new Tray(img);
  tray.on('click', openSettings);
  updateTrayMenu();
}

// ---------- Einstellungen anwenden ----------
function applySettings(patch) {
  const old = { ...settings.data };
  settings.set(patch);
  const n = settings.data;
  if ('demo' in patch && n.demo !== old.demo) {
    if (n.demo) { ts.stop(); demo.start(); } else { demo.stop(); ts.start(); }
  }
  if ('port' in patch && n.port !== old.port) ts.setPort(n.port);
  if (['hotkeyEdit', 'hotkeyToggle', 'hotkeyOnlySpeakers'].some((k) => k in patch)) registerHotkeys();
  if ('startWithWindows' in patch) setAutostart(n.startWithWindows);
  if ('scale' in patch) applyZoom();
  applyBounds();
  updateOverlayVisibility();
  broadcast();
}

function setAutostart(on) {
  try {
    app.setLoginItemSettings({ openAtLogin: !!on, path: process.env.PORTABLE_EXECUTABLE_FILE || process.execPath });
  } catch (e) { /* nicht kritisch */ }
}

// ---------- IPC ----------
function setupIpc() {
  ipcMain.on('ui:ready', (e) => {
    uiTargets.add(e.sender);
    e.sender.once('destroyed', () => uiTargets.delete(e.sender));
    e.sender.send('state', fullState());
  });
  ipcMain.on('overlay:size', (e, s) => {
    if (!overlayWin || e.sender !== overlayWin.webContents) return;
    const w = Math.min(4000, Math.max(1, Math.round(s.w))); const h = Math.min(4000, Math.max(1, Math.round(s.h)));
    if (w === overlaySize.w && h === overlaySize.h) return;
    overlaySize = { w, h };
    applyBounds();
  });
  ipcMain.on('overlay:drag-start', startDrag);
  ipcMain.on('overlay:drag-end', endDrag);
  ipcMain.on('overlay:wheel', (_e, { dir, shift }) => {
    if (!editMode) return;
    if (shift) applySettings({ opacity: Math.round((settings.get('opacity') + dir * 0.05) * 100) / 100 });
    else applySettings({ scale: Math.round((settings.get('scale') + dir * 0.05) * 100) / 100 });
  });
  ipcMain.handle('settings:set', (_e, patch) => {
    const allowed = Object.keys(settings.publicData());
    const clean = {};
    for (const k of Object.keys(patch || {})) if (allowed.includes(k) && k !== 'hasKey') clean[k] = patch[k];
    applySettings(clean);
    return true;
  });
  ipcMain.handle('action', (_e, name, arg) => {
    switch (name) {
      case 'edit-toggle': setEditMode(!editMode); break;
      case 'edit-off': setEditMode(false); break;
      case 'forget-key': setKey(''); if (!settings.get('demo')) ts._restart(0); broadcast(); break;
      case 'preset': applySettings({ anchor: arg }); break;
      case 'quit': app.isQuitting = true; app.quit(); break;
      default: break;
    }
    return true;
  });
}

// ---------- Start ----------
app.on('window-all-closed', () => { /* Tray-App: läuft weiter */ });
app.on('before-quit', () => { app.isQuitting = true; });
app.on('will-quit', () => { globalShortcut.unregisterAll(); });

app.whenReady().then(async () => {
  settings = new Settings(app.getPath('userData'));
  if (FORCE_DEMO) settings.set({ demo: true });
  demo = new Demo();
  ts = new Ts6Client({ port: settings.get('port'), getKey, setKey });
  ts.on('update', broadcast);
  ts.on('status', broadcast);
  demo.on('update', broadcast);
  setupIpc();

  if (SHOTS) {
    await require('./screenshots').run({ app, BrowserWindow, settings, demo, ts, applySettings, broadcast, ROOT, openSettings: () => { openSettings(); return settingsWin; }, getEditSetter: () => setEditMode, setStatusOverride: (s) => { ts.status = s; } });
    app.isQuitting = true; app.quit();
    return;
  }

  createOverlay();
  createTray();
  registerHotkeys();
  setAutostart(settings.get('startWithWindows'));
  screen.on('display-metrics-changed', applyBounds);
  screen.on('display-added', () => { applyBounds(); broadcast(); });
  screen.on('display-removed', () => { applyBounds(); broadcast(); });

  if (settings.get('demo')) demo.start();
  else ts.start();
  if (!settings.get('demo') && !settings.get('apiKey')) openSettings();
  if (FORCE_DEMO) openSettings();
});

app.on('second-instance', () => { if (app.isReady()) openSettings(); });
