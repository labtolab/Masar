#!/usr/bin/env node
/**
 * AAHL Lab — Safe Automated Version Bumper (scripts/bump-version.mjs)
 * Usage: node scripts/bump-version.mjs 4.51
 * Safely bumps APP_VERSION, ?v= query strings, SW CACHE_NAME, and LIS badges
 * without ever corrupting SVG coordinates or clinical numeric literals.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const nextVer = (process.argv[2] || '').trim();

if(!/^\d+\.\d+(?:\.\d+)?$/.test(nextVer)){
  console.error('Usage: node scripts/bump-version.mjs <version>  (e.g. 4.51)');
  process.exit(1);
}

function updateFile(relPath, replacer){
  const full = path.join(ROOT, relPath);
  const before = fs.readFileSync(full, 'utf8');
  const after = replacer(before);
  if(after !== before){
    fs.writeFileSync(full, after, 'utf8');
    console.log(`Updated ${relPath} -> v${nextVer}`);
  }
}

updateFile('js/shared/config.js', s =>
  s.replace(/const APP_VERSION = '[^']+';/, `const APP_VERSION = '${nextVer}';`)
);

updateFile('sw.js', s =>
  s
    .replace(/Service Worker \(v[0-9.]+\)/g, `Service Worker (v${nextVer})`)
    .replace(/aahl-lab-pwa-v[0-9.]+/g, `aahl-lab-pwa-v${nextVer}`)
    .replace(/\?v=[0-9.]+/g, `?v=${nextVer}`)
);

for(const htmlFile of ['index.html', 'b.html', 'r.html', 'p.html', 'v.html', 'micro.html']){
  updateFile(htmlFile, s =>
    s
      .replace(/\(LIS v[0-9.]+\)/g, `(LIS v${nextVer})`)
      .replace(/<span class="badge-lis">LIS v[0-9.]+<\/span>/g, `<span class="badge-lis">LIS v${nextVer}</span>`)
      .replace(/id="diagAppVersionLbl">LIS v[0-9.]+<\/div>/g, `id="diagAppVersionLbl">LIS v${nextVer}</div>`)
      .replace(/\?v=[0-9.]+/g, `?v=${nextVer}`)
  );
}

console.log(`Done! All assets and cache manifests synced to LIS v${nextVer}.`);
