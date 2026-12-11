'use strict';
const fs = require('fs');
const path = require('path');

const DEFAULTS = {
  scale: 1,              // Größe (0.5 – 3)
  opacity: 0.95,         // Deckkraft (0.1 – 1)
  anchor: 'top-left',    // top-left | top-right | bottom-left | bottom-right | custom
  margin: 24,            // Abstand zum Bildschirmrand (bei Ecken-Positionen)
  customX: 40,           // nur bei anchor = custom (relativ zum Monitor)
  customY: 40,
  displayId: 0,          // 0 = Hauptmonitor
  onlySpeakers: false,   // nur Sprecher anzeigen
  showNames: true,
  showAvatars: true,
  showChannelName: true,
  showSelf: true,
  overlayVisible: true,
  port: 5899,
  hotkeyEdit: 'Control+Shift+F9',
  hotkeyToggle: 'Control+Shift+F10',
  hotkeyOnlySpeakers: 'Control+Shift+F11',
  startWithWindows: false,
  demo: false,
  compatMode: false,     // Grafik-Kompatibilitätsmodus (Software-Rendering)
  compatAutoTried: false, // automatische Umschaltung wurde schon einmal versucht
  apiKey: '',
};

class Settings {
  constructor(dir) {
    this.file = path.join(dir, 'settings.json');
    this.data = { ...DEFAULTS };
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      this.data = { ...DEFAULTS, ...raw };
    } catch (e) { /* erster Start */ }
    this.clamp();
  }

  clamp() {
    const d = this.data;
    d.scale = Math.min(3, Math.max(0.5, Number(d.scale) || 1));
    d.opacity = Math.min(1, Math.max(0.1, Number(d.opacity) || 1));
    d.port = Math.min(65535, Math.max(1, parseInt(d.port, 10) || 5899));
    d.margin = Math.min(400, Math.max(0, Number(d.margin) || 0));
  }

  get(k) { return this.data[k]; }

  set(patch) {
    Object.assign(this.data, patch);
    this.clamp();
    this.save();
  }

  // Ohne geheime Werte für die Oberfläche
  publicData() {
    const { apiKey, ...rest } = this.data;
    return { ...rest, hasKey: !!apiKey };
  }

  save() {
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file, JSON.stringify(this.data, null, 2));
    } catch (e) { console.error('Einstellungen konnten nicht gespeichert werden:', e.message); }
  }
}

module.exports = { Settings, DEFAULTS };
