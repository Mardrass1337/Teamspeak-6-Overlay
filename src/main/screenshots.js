'use strict';
// Erzeugt Screenshots der Oberfläche im Demo-Modus (läuft mit: npm run screenshots).
const path = require('path');
const fs = require('fs');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function run(ctx) {
  const { BrowserWindow, settings, demo, ROOT, applySettings } = ctx;
  const out = path.join(ROOT, 'screenshots');
  fs.mkdirSync(out, { recursive: true });

  settings.set({ demo: true });
  demo.stop();
  const preload = path.join(__dirname, 'preload.js');

  async function shot(name, query, patch, talking, w = 900, h = 520, extra) {
    demo.freeze(talking);
    applySettings(patch);
    const win = new BrowserWindow({ width: w, height: h, show: false, frame: false, webPreferences: { preload, offscreen: false } });
    await win.loadFile(path.join(ROOT, 'src', 'renderer', 'overlay.html'), { query });
    win.webContents.setZoomFactor(patch.scale || 1);
    await wait(700);
    if (extra) await extra();
    await wait(500);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(out, name), img.toPNG());
    console.log('Screenshot:', name);
    win.destroy();
  }

  const base = { scale: 1, opacity: 1, onlySpeakers: false, showNames: true, showAvatars: true, showChannelName: true, showSelf: true };
  await shot('01-overlay-demo.png', { shot: '1' }, base, [2, 3]);
  await shot('02-nur-sprecher.png', { shot: '1' }, { ...base, onlySpeakers: true }, [2, 5]);
  await shot('03-gross-transparent.png', { shot: '1', pos: 'right' }, { ...base, scale: 1.5, opacity: 0.6 }, [3], 900, 700);
  await shot('04-nur-avatare.png', { shot: '1' }, { ...base, showNames: false }, [4, 8], 500, 420);
  await shot('05-bearbeitungsmodus.png', { shot: '1' }, base, [2], 900, 520, async () => { ctx.getEditSetter()(true); });
  ctx.getEditSetter()(false);
  ctx.setStatusOverride('wait-auth');
  settings.set({ demo: false });
  const empty = { ...base };
  await shot('06-warte-auf-freigabe.png', { shot: '1' }, empty, [], 900, 220);

  // Einstellungsfenster
  settings.set({ demo: true }); applySettings({ ...base, demo: true });
  demo.freeze([2]);
  const sw = ctx.openSettings();
  sw.setSize(560, 880); sw.show();
  await wait(1200);
  fs.writeFileSync(path.join(out, '07-einstellungen.png'), (await sw.webContents.capturePage()).toPNG());
  console.log('Screenshot: 07-einstellungen.png');
}

module.exports = { run };
