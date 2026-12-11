'use strict';
// Einfache Log-Datei: <userData>/ts6-overlay.log (wird bei > 1 MB rotiert).
const fs = require('fs');
const path = require('path');

let file = null;
const MAX = 1024 * 1024;

function stamp() {
  const d = new Date();
  const p = (n, l = 2) => String(n).padStart(l, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
}

function init(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    file = path.join(dir, 'ts6-overlay.log');
    try {
      if (fs.statSync(file).size > MAX) fs.renameSync(file, path.join(dir, 'ts6-overlay.old.log'));
    } catch (e) { /* noch keine Datei */ }
  } catch (e) { file = null; }
  return file;
}

function write(level, parts) {
  const msg = parts.map((p) => {
    if (p instanceof Error) return p.stack || p.message;
    if (typeof p === 'string') return p;
    try { return JSON.stringify(p); } catch (e) { return String(p); }
  }).join(' ');
  const line = `${stamp()} [${level}] ${msg}`;
  try { console.log(line); } catch (e) { /* kein Terminal */ }
  if (file) { try { fs.appendFileSync(file, line + '\n'); } catch (e) { /* egal */ } }
}

module.exports = {
  init,
  path: () => file,
  info: (...a) => write('INFO', a),
  warn: (...a) => write('WARN', a),
  error: (...a) => write('ERROR', a),
};
