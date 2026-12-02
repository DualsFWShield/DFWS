/**
 * Builds self-contained dist-store/ bundle for Capacitor Android APK.
 * Copies store/ + DFWS-Core/ and rewrites ../DFWS-Core/ paths to ./DFWS-Core/.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const STORE_DIR = path.join(ROOT, 'store');
const CORE_DIR = path.join(ROOT, 'DFWS-Core');
const OUT_DIR = path.join(ROOT, 'dist-store');

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

if (fs.existsSync(OUT_DIR)) {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
}
fs.mkdirSync(OUT_DIR, { recursive: true });

copyDir(STORE_DIR, OUT_DIR);
copyDir(CORE_DIR, path.join(OUT_DIR, 'DFWS-Core'));

for (const file of ['index.html', 'store.js']) {
  const fp = path.join(OUT_DIR, file);
  if (fs.existsSync(fp)) {
    let txt = fs.readFileSync(fp, 'utf8');
    txt = txt.replace(/\.\.\/DFWS-Core\//g, './DFWS-Core/');
    fs.writeFileSync(fp, txt, 'utf8');
  }
}

console.log('[DFWStore] dist-store/ built successfully.');
