'use strict';
// Overlay-Anzeige. Bekommt den kompletten Zustand vom Hauptprozess ("state").
const params = new URLSearchParams(location.search);
if (params.get('shot')) document.body.classList.add('shot');
if (params.get('pos') === 'right') document.body.classList.add('right');

const $ = (id) => document.getElementById(id);
const listEl = $('list');
const rows = new Map();          // id -> { el, timer }
const lastTalk = new Map();      // id -> Zeitpunkt (für "nur Sprecher"-Nachleuchten)
const LINGER_MS = 1500;
let state = null;
let lingerTimer = null;

const MIC = '<svg class="ico" viewBox="0 0 24 24"><rect class="f" x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/><path d="M4 4L20 20" style="stroke:#1e1f22;stroke-width:5"/><path d="M4 4L20 20"/></svg>';
const PHONES = '<svg class="ico" viewBox="0 0 24 24"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect class="f" x="3" y="14" width="4" height="7" rx="1.5"/><rect class="f" x="17" y="14" width="4" height="7" rx="1.5"/><path d="M4 4L20 20" style="stroke:#1e1f22;stroke-width:5"/><path d="M4 4L20 20"/></svg>';

function colorFor(name) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  const palette = ['#5865f2', '#eb459e', '#3ba55d', '#faa61a', '#ed4245', '#1abc9c', '#9b59b6', '#e67e22', '#3498db'];
  return palette[h % palette.length];
}

function initialOf(name) {
  const m = [...name.trim()].find((c) => /\p{L}|\p{N}/u.test(c));
  return (m || '?').toUpperCase();
}

function makeRow(u) {
  const el = document.createElement('div');
  el.className = 'row enter';
  el.innerHTML = '<div class="avatar"><span class="ini"></span></div><div class="name"></div><div class="icons"></div>';
  setTimeout(() => el.classList.remove('enter'), 250);
  return el;
}

function updateRow(el, u, s) {
  el.classList.toggle('talking', u.talking);
  el.classList.toggle('away', u.away);
  const av = el.querySelector('.avatar');
  const showAv = s.showAvatars;
  av.style.display = showAv ? '' : 'none';
  av.style.background = colorFor(u.name);
  el.querySelector('.ini').textContent = initialOf(u.name);
  let img = av.querySelector('img');
  if (showAv && u.avatarUrl) {
    if (!img) {
      img = document.createElement('img');
      img.referrerPolicy = 'no-referrer';
      img.onerror = () => { img.remove(); el.dataset.badAvatar = u.avatarUrl; };
      av.appendChild(img);
    }
    if (el.dataset.badAvatar !== u.avatarUrl && img.getAttribute('src') !== u.avatarUrl) img.src = u.avatarUrl;
  } else if (img) img.remove();
  const nameEl = el.querySelector('.name');
  nameEl.style.display = s.showNames ? '' : 'none';
  nameEl.textContent = u.name;
  const icons = el.querySelector('.icons');
  const want = (u.outputMuted ? 'O' : '') + (u.inputMuted && !u.outputMuted ? 'I' : '');
  // Discord: "taub" zeigt nur das Kopfhörer-Symbol (impliziert stumm), "stumm" nur das Mikro-Symbol
  if (icons.dataset.k !== want) {
    icons.dataset.k = want;
    icons.innerHTML = u.outputMuted ? PHONES : (u.inputMuted ? MIC : '');
  }
  // Ohne Namen sitzen die Icons am Avatar -> Container in den Avatar verschieben
  if (!s.showNames && icons.innerHTML) { if (icons.parentNode !== av) av.appendChild(icons); }
  else if (icons.parentNode !== el) el.appendChild(icons);
  if (!s.showNames && !icons.innerHTML && icons.parentNode === av) el.appendChild(icons);
}

function visibleUsers() {
  const s = state.settings; const v = state.view;
  const now = Date.now();
  let users = v.clients.slice();
  if (!s.showSelf) users = users.filter((u) => !u.isSelf);
  for (const u of v.clients) if (u.talking) lastTalk.set(u.id, now);
  if (s.onlySpeakers) {
    users = users.filter((u) => u.talking || (now - (lastTalk.get(u.id) || 0)) < LINGER_MS);
  }
  return users;
}

function render() {
  if (!state) return;
  const s = state.settings; const v = state.view; const edit = state.editMode;
  document.documentElement.style.setProperty('--opacity', s.opacity);
  document.body.classList.toggle('edit', edit);
  document.body.classList.toggle('nonames', !s.showNames);

  // Kopfzeile mit Kanalname
  const header = $('header');
  const showHeader = s.showChannelName && v.hasServer && v.channelName && !(s.onlySpeakers && !edit && visibleUsers().length === 0);
  header.hidden = !showHeader;
  $('channel').textContent = v.channelName;

  // Bearbeitungsleiste
  const bar = $('editbar');
  bar.hidden = !edit;
  if (edit) bar.textContent = 'Bearbeitungsmodus: Zum Verschieben ziehen · Mausrad = Größe · Umschalt+Mausrad = Deckkraft · ' + prettyKey(s.hotkeyEdit) + ' beendet';

  // Benutzerliste
  const users = visibleUsers();
  const ids = new Set(users.map((u) => u.id));
  for (const [id, r] of rows) {
    if (!ids.has(id) && !r.el.classList.contains('leaving')) {
      r.el.classList.add('leaving');
      r.timer = setTimeout(() => { r.el.remove(); rows.delete(id); }, 220);
    }
  }
  let prev = null;
  for (const u of users) {
    let r = rows.get(u.id);
    if (r && r.el.classList.contains('leaving')) { clearTimeout(r.timer); r.el.classList.remove('leaving'); }
    if (!r) { r = { el: makeRow(u), timer: null }; rows.set(u.id, r); }
    updateRow(r.el, u, s);
    // Reihenfolge einhalten
    const want = prev ? prev.nextSibling : listEl.firstChild;
    if (r.el !== want) listEl.insertBefore(r.el, want);
    prev = r.el;
  }

  // Platzhalter im Bearbeitungsmodus, damit man etwas zum Anfassen hat
  let ph = $('ph');
  if (edit && users.length === 0) {
    if (!ph) { ph = document.createElement('div'); ph.id = 'ph'; ph.className = 'name'; listEl.appendChild(ph); }
    ph.textContent = s.onlySpeakers ? 'Hier erscheinen gerade sprechende Nutzer' : 'Hier erscheinen die Nutzer deines Kanals';
  } else if (ph) ph.remove();

  // Status-Hinweis
  const chip = $('chip');
  let msg = ''; let err = false;
  if (state.status === 'wait-auth') msg = 'TeamSpeak 6: Bitte die Anfrage „TS6 Overlay“ im Client bestätigen (Einstellungen › Remote Apps).';
  else if (state.status === 'rejected') { msg = 'Freigabe in TeamSpeak wurde abgelehnt.'; err = true; }
  else if (edit && state.status === 'wait-ts') msg = 'TeamSpeak 6 nicht erreichbar. Läuft der Client? Ist „Remote Apps“ aktiv?';
  else if (edit && state.status === 'ok' && !v.hasServer) msg = 'TeamSpeak läuft, aber du bist mit keinem Server verbunden.';
  chip.hidden = !msg; chip.textContent = msg; chip.classList.toggle('err', err);

  // Nachleuchten-Timer für "nur Sprecher"
  clearTimeout(lingerTimer);
  if (s.onlySpeakers) {
    const now = Date.now();
    let next = Infinity;
    for (const [id, t] of lastTalk) { const left = LINGER_MS - (now - t); if (left > 0) next = Math.min(next, left); }
    if (next < Infinity) lingerTimer = setTimeout(render, next + 30);
  }
  reportSize();
}

function prettyKey(a) { return String(a || '').replace('Control', 'Strg').replace(/\+/g, '+'); }

let lastW = 0; let lastH = 0;
function reportSize() {
  const w = $('wrap');
  const r = w.getBoundingClientRect();
  const W = Math.ceil(r.width); const H = Math.ceil(r.height);
  if (W !== lastW || H !== lastH) { lastW = W; lastH = H; window.api.size(W, H); }
}
new ResizeObserver(reportSize).observe($('wrap'));

window.api.onState((s) => { state = s; render(); });
window.api.ready();

// Bearbeitungsmodus: ziehen + Mausrad
const wrapEl = $('wrap');
wrapEl.addEventListener('pointerdown', (e) => {
  if (!state || !state.editMode || e.button !== 0) return;
  try { wrapEl.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
  window.api.dragStart();
});
wrapEl.addEventListener('pointerup', () => window.api.dragEnd());
wrapEl.addEventListener('pointercancel', () => window.api.dragEnd());
wrapEl.addEventListener('lostpointercapture', () => window.api.dragEnd());
window.addEventListener('blur', () => window.api.dragEnd());
window.addEventListener('wheel', (e) => {
  if (!state || !state.editMode) return;
  e.preventDefault();
  const d = e.deltaY || e.deltaX; // mit Umschalt kommt der Wert teils als deltaX
  if (!d) return;
  window.api.wheel(d < 0 ? 1 : -1, e.shiftKey);
}, { passive: false });
