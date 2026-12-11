'use strict';
const $ = (id) => document.getElementById(id);
let state = null;
let editingKey = null;

const CHECKS = ['onlySpeakers', 'showNames', 'showAvatars', 'showChannelName', 'showSelf', 'overlayVisible', 'startWithWindows', 'demo', 'compatMode'];

function pretty(a) { return (a || '—').replace('Control', 'Strg'); }

function render() {
  const s = state.settings;
  $('ver').textContent = 'v' + state.version;
  const set = (id, v) => { const el = $(id); if (document.activeElement !== el) el.value = v; };
  set('scale', Math.round(s.scale * 100)); $('scaleOut').textContent = Math.round(s.scale * 100) + ' %';
  set('opacity', Math.round(s.opacity * 100)); $('opacityOut').textContent = Math.round(s.opacity * 100) + ' %';
  set('margin', s.margin); $('marginOut').textContent = s.margin + ' px';
  for (const id of CHECKS) $(id).checked = !!s[id];
  set('port', s.port);
  for (const b of document.querySelectorAll('[data-preset]')) b.classList.toggle('active', s.anchor === b.dataset.preset);
  $('posInfo').textContent = s.anchor === 'custom' ? 'Position: frei verschoben (Ecken-Buttons setzen sie zurück).' : '';
  $('editBtn').textContent = state.editMode ? 'Bearbeitungsmodus beenden' : 'Bearbeitungsmodus: Overlay mit der Maus verschieben';

  const sel = $('displayId');
  if (sel.options.length !== state.displays.length || document.activeElement !== sel) {
    sel.innerHTML = '';
    for (const d of state.displays) { const o = document.createElement('option'); o.value = d.id; o.textContent = d.label; sel.appendChild(o); }
    const primary = state.displays.find((d) => d.label.includes('Haupt'));
    sel.value = state.displays.some((d) => d.id === s.displayId) ? s.displayId : (primary ? primary.id : '');
  }
  for (const id of ['hotkeyEdit', 'hotkeyToggle', 'hotkeyOnlySpeakers']) {
    const el = $(id);
    if (editingKey !== id) el.value = pretty(s[id]);
    el.classList.toggle('err', !!state.hotkeyErrors[id]);
  }

  const dot = $('dot'); dot.className = 'dot';
  const v = state.view;
  const map = {
    demo: ['ok', 'Demo-Modus aktiv', 'Es werden erfundene Nutzer angezeigt.'],
    ok: v.hasServer
      ? ['ok', 'Mit TeamSpeak 6 verbunden', v.channelName ? `Kanal: ${v.channelName} · ${v.clients.length} Nutzer` : 'Lade Kanal …']
      : ['warn', 'TeamSpeak läuft, aber kein Server', 'Verbinde dich in TeamSpeak mit einem Server.'],
    'wait-auth': ['warn', 'Warte auf Freigabe', 'Bestätige in TeamSpeak 6 die Anfrage „TS6 Overlay“ (Fenster/Benachrichtigung im Client).'],
    rejected: ['err', 'Freigabe abgelehnt', 'In TS6 unter Einstellungen › Remote Apps die Anfrage zulassen. Es wird alle 20 s erneut gefragt.'],
    'wait-ts': ['err', 'TeamSpeak 6 nicht erreichbar', 'Läuft der Client? In TS6: Einstellungen › Remote Apps › aktivieren (Port ' + s.port + ').'],
  };
  const m = map[state.status] || map['wait-ts'];
  dot.classList.add(m[0]); $('stTitle').textContent = m[1]; $('stText').textContent = m[2];
}

window.api.onState((s) => { state = s; render(); });
window.api.ready();

for (const id of CHECKS) $(id).addEventListener('change', (e) => window.api.set({ [id]: e.target.checked }));
$('scale').addEventListener('input', (e) => window.api.set({ scale: e.target.value / 100 }));
$('opacity').addEventListener('input', (e) => window.api.set({ opacity: e.target.value / 100 }));
$('margin').addEventListener('input', (e) => window.api.set({ margin: Number(e.target.value) }));
$('port').addEventListener('change', (e) => window.api.set({ port: Number(e.target.value) }));
$('displayId').addEventListener('change', (e) => window.api.set({ displayId: Number(e.target.value), anchor: state.settings.anchor }));
for (const b of document.querySelectorAll('[data-preset]')) b.addEventListener('click', () => window.api.action('preset', b.dataset.preset));
$('editBtn').addEventListener('click', () => window.api.action('edit-toggle'));
$('openLog').addEventListener('click', () => window.api.action('open-log'));
$('forgetKey').addEventListener('click', () => window.api.action('forget-key'));
$('quit').addEventListener('click', () => window.api.action('quit'));

// Tastenkürzel aufnehmen
const MODS = ['Control', 'Shift', 'Alt', 'Meta'];
function keyName(e) {
  if (/^F\d{1,2}$/.test(e.key)) return e.key;
  if (e.code.startsWith('Key')) return e.code.slice(3);
  if (e.code.startsWith('Digit')) return e.code.slice(5);
  const m = { Space: 'Space', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Insert: 'Insert', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', Enter: 'Return', Tab: 'Tab' };
  if (m[e.key]) return m[e.key];
  if (e.code.startsWith('Numpad')) return 'num' + e.code.slice(6).toLowerCase().replace('add', 'add');
  return null;
}
for (const id of ['hotkeyEdit', 'hotkeyToggle', 'hotkeyOnlySpeakers']) {
  const el = $(id);
  el.addEventListener('focus', () => { editingKey = id; el.value = 'Tasten drücken …'; });
  el.addEventListener('blur', () => { editingKey = null; render(); });
  el.addEventListener('keydown', (e) => {
    e.preventDefault();
    if (e.key === 'Escape') { el.blur(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { window.api.set({ [id]: '' }); el.blur(); return; }
    if (MODS.includes(e.key)) return;
    const k = keyName(e);
    if (!k) return;
    const mods = [];
    if (e.ctrlKey) mods.push('Control'); if (e.altKey) mods.push('Alt'); if (e.shiftKey) mods.push('Shift'); if (e.metaKey) mods.push('Super');
    window.api.set({ [id]: [...mods, k].join('+') });
    el.blur();
  });
}
