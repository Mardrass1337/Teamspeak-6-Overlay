'use strict';
// Packt dist/win-unpacked zu einer ZIP mit Unterordner (entpacken -> Ordner "TS6-Overlay-<version>" -> TS6 Overlay.exe)
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const v = require('../package.json').version;
const dist = path.join(__dirname, '..', 'dist');
const stage = path.join(dist, '_zip');
const folder = `TS6-Overlay-${v}`;
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
fs.renameSync(path.join(dist, 'win-unpacked'), path.join(stage, folder)); // (nur umbenennen, danach zurück)
const out = path.join(dist, `TS6-Overlay-${v}-win-x64.zip`);
fs.rmSync(out, { force: true });
try {
  execFileSync('python3', ['-c', `
import zipfile, os, sys
src, out = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for root, _, files in os.walk(src):
        for f in files:
            full = os.path.join(root, f)
            z.write(full, os.path.relpath(full, os.path.dirname(src)))
`, path.join(stage, folder), out], { stdio: 'inherit' });
} finally {
  fs.renameSync(path.join(stage, folder), path.join(dist, 'win-unpacked'));
  fs.rmSync(stage, { recursive: true, force: true });
}
console.log('ZIP:', out, (fs.statSync(out).size / 1048576).toFixed(1) + ' MB');
