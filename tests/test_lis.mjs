/**
 * AAHL Lab LIS — Automated Frontend & Security Test Suite (Zero dependencies)
 * Run with: node --test tests/test_lis.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const qr = require(path.join(ROOT, 'js/qr-code.js'));

function read(rel){
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function decodeQrRoundTrip(text){
  const m = qr.encodeQRMatrix(text);
  const { size, modules: mod, version, mask } = m;

  // Verify both format info copies match and pass BCH(15,5)
  let fmt1 = 0;
  for(let i = 0; i <= 5; i++) fmt1 = (fmt1 << 1) | mod[8][i];
  fmt1 = (fmt1 << 1) | mod[8][7];
  fmt1 = (fmt1 << 1) | mod[8][8];
  fmt1 = (fmt1 << 1) | mod[7][8];
  for(let i = 5; i >= 0; i--) fmt1 = (fmt1 << 1) | mod[i][8];

  let fmt2 = 0;
  for(let i = 0; i < 7; i++) fmt2 = (fmt2 << 1) | mod[size - 1 - i][8];
  for(let i = 7; i >= 0; i--) fmt2 = (fmt2 << 1) | mod[8][size - 1 - i];

  assert.equal(fmt1, fmt2, 'QR format copies must match');
  const unmaskedFmt = fmt1 ^ 0x5412;
  let rem = unmaskedFmt;
  for(let bit = 14; bit >= 10; bit--){
    if((rem >>> bit) & 1) rem ^= (0x537 << (bit - 10));
  }
  assert.equal(rem, 0, 'QR format BCH(15,5) checksum must be 0');
  assert.equal((unmaskedFmt >>> 10) & 7, mask);

  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
  const mark = (r, c) => { if(r >= 0 && r < size && c >= 0 && c < size) isFunc[r][c] = 1; };
  for(let r = 0; r < 9; r++) for(let c = 0; c < 9; c++) mark(r, c);
  for(let r = 0; r < 9; r++) for(let c = size - 8; c < size; c++) mark(r, c);
  for(let r = size - 8; r < size; r++) for(let c = 0; c < 9; c++) mark(r, c);
  for(let i = 0; i < size; i++){ mark(6, i); mark(i, 6); }
  const alignTbl = [null,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58]];
  const pos = alignTbl[version];
  for(let i = 0; i < pos.length; i++) for(let j = 0; j < pos.length; j++){
    if((i===0&&j===0)||(i===0&&j===pos.length-1)||(i===pos.length-1&&j===0)) continue;
    for(let dr = -2; dr <= 2; dr++) for(let dc = -2; dc <= 2; dc++) mark(pos[i] + dr, pos[j] + dc);
  }
  if(version >= 7){
    for(let i = 0; i < 6; i++) for(let j = 0; j < 3; j++){ mark(size - 11 + j, i); mark(i, size - 11 + j); }
  }
  const maskFn = (r, c) => [
    (r+c)%2===0, r%2===0, c%3===0, (r+c)%3===0,
    (Math.floor(r/2)+Math.floor(c/3))%2===0, ((r*c)%2)+((r*c)%3)===0,
    (((r*c)%2)+((r*c)%3))%2===0, (((r+c)%2)+((r*c)%3))%2===0
  ][mask];

  const bits = [];
  let upward = true;
  for(let right = size - 1; right >= 1; right -= 2){
    if(right === 6) right = 5;
    for(let vert = 0; vert < size; vert++){
      const r = upward ? (size - 1 - vert) : vert;
      for(let j = 0; j < 2; j++){
        const c = right - j;
        if(isFunc[r][c]) continue;
        bits.push(mod[r][c] ^ (maskFn(r, c) ? 1 : 0));
      }
    }
    upward = !upward;
  }
  const codewords = [];
  for(let i = 0; i + 8 <= bits.length; i += 8){
    let b = 0;
    for(let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    codewords.push(b);
  }
  const VER_M = [null,[16,10,1,16,0,0],[28,16,1,28,0,0],[44,26,1,44,0,0],[64,18,2,32,0,0],[86,24,2,43,0,0],[108,16,4,27,0,0],[124,18,4,31,0,0],[154,22,2,38,2,39],[182,22,3,36,2,37],[216,26,4,43,1,44],[254,30,1,50,4,51],[290,22,6,36,2,37]];
  const [, , g1B, g1D, g2B, g2D] = VER_M[version];
  const blocks = [];
  for(let i = 0; i < g1B; i++) blocks.push(new Array(g1D));
  for(let i = 0; i < g2B; i++) blocks.push(new Array(g2D));
  let idx = 0;
  for(let i = 0; i < Math.max(g1D, g2D); i++){
    for(let b = 0; b < blocks.length; b++){
      if(i < blocks[b].length) blocks[b][i] = codewords[idx++];
    }
  }
  const dataBytes = blocks.flat();
  const dataBits = [];
  for(const b of dataBytes) for(let i = 7; i >= 0; i--) dataBits.push((b >>> i) & 1);
  const readBits = (p, n) => { let v = 0; for(let i = 0; i < n; i++) v = (v << 1) | dataBits[p + i]; return v; };
  assert.equal(readBits(0, 4), 4, 'Byte mode expected');
  const countBits = version <= 9 ? 8 : 16;
  const len = readBits(4, countBits);
  const outBytes = [];
  for(let i = 0; i < len; i++) outBytes.push(readBits(4 + countBits + i * 8, 8));
  return new TextDecoder().decode(new Uint8Array(outBytes));
}

test('ISO/IEC 18004 QR Code encoder round-trips ASCII, URLs, and Arabic UTF-8 across versions', () => {
  const cases = [
    'AAHL-LAB',
    'https://labtolab.github.io/Masar/v.html?id=V-2612-01&t=abcdef1234567890abcdef12',
    'AAHL Lab|V-2612-02|سارة عبد الرحمن علي|21 Dec 2026|APPROVED',
    'AAHL|' + 'A'.repeat(140)
  ];
  for(const c of cases){
    assert.equal(decodeQrRoundTrip(c), c);
    const svg = qr.renderQRSvg(c);
    assert.ok(svg.startsWith('<svg ') && svg.includes('<path d="M'));
  }
});

test('PBKDF2-SHA256 auth-gate hashing and portal PIN SHA-256 hashing', async () => {
  const store = new Map();
  const mockStorage = {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  };
  const win = {
    fetch: async () => ({ ok: false, status: 404, json: async () => ({}) }),
    crypto: globalThis.crypto,
    TextEncoder,
    Uint8Array,
    btoa: s => Buffer.from(s, 'binary').toString('base64'),
    atob: s => Buffer.from(s, 'base64').toString('binary'),
    localStorage: mockStorage,
    sessionStorage: mockStorage,
    Headers: globalThis.Headers,
    document: {
      body: { classList: { add(){}, remove(){}, contains(){ return true; } } },
      getElementById: () => null
    }
  };
  win.window = win; win.self = win; win.top = win;
  const ctx = vm.createContext(win);
  vm.runInContext(read('js/cloud-auth.js'), ctx);
  vm.runInContext(read('js/auth-gate.js'), ctx);

  const rec = await win.AAHLAuthGate.hashPasswordPbkdf2('MyStrong#Lab2026', '');
  assert.equal(rec.hashAlgo, 'PBKDF2-SHA256-100k');
  assert.equal(await win.AAHLAuthGate.verifyPasswordAgainstRecord('MyStrong#Lab2026', rec), true);
  assert.equal(await win.AAHLAuthGate.verifyPasswordAgainstRecord('WrongPassword', rec), false);

  // Scoped portal PIN hashes must be deterministic per scope and distinct across scopes
  const h1 = await win.AAHLAuth.hashPortalPin('2026', 'blockchain');
  const h2 = await win.AAHLAuth.hashPortalPin('2026', 'blockchain');
  const h3 = await win.AAHLAuth.hashPortalPin('2026', 'elrahma');
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.ok(h1.startsWith('sha256:'));

  // Verify firestore.rules parity with cloud-auth.js
  const rulesText = read('firestore.rules');
  for(const required of [
    "!('password' in request.resource.data)",
    'match /verifications/{tokenDoc}',
    'allow get: if true;',
    'allow list: if false;'
  ]){
    assert.ok(rulesText.includes(required), `firestore.rules missing: ${required}`);
    assert.ok(win.AAHL_FIRESTORE_RULES_TEXT.includes(required), `cloud-auth.js rules missing: ${required}`);
  }
});

test('catalog.js has 296 unique tests, valid bundles, and valid analyzer code map', () => {
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(read('catalog.js'), ctx);
  const cat = ctx.window.AAHL_DEFAULT_CATALOG;
  assert.equal(cat.length, 296);
  const codeSet = new Set(cat.map(t => t.code));
  assert.equal(codeSet.size, 296, 'Duplicate test codes found in catalog.js');

  const core = read('js/lis-core.js');
  const bm = core.match(/const BUNDLES = \[([\s\S]*?)\];/);
  assert.ok(bm, 'BUNDLES definition not found');
  const bundles = vm.runInNewContext('[' + bm[1] + ']');
  assert.ok(bundles.length >= 27);
  for(const b of bundles){
    for(const c of b.codes){
      assert.ok(codeSet.has(c), `Bundle ${b.id} references missing test code ${c}`);
    }
  }

  const pyCfg = read('aahl_bridge/config.py');
  const cm = pyCfg.match(/ANALYZER_CODE_MAP\s*=\s*(\{[\s\S]*?\})/);
  assert.ok(cm, 'ANALYZER_CODE_MAP not found');
  for(const [, raw, target] of cm[1].matchAll(/"([^"]+)"\s*:\s*"([^"]+)"/g)){
    assert.ok(codeSet.has(target), `Analyzer map ${raw} -> ${target} not found in catalog.js`);
  }
});

test('All HTML portal inline scripts parse cleanly and security invariants hold', () => {
  for(const file of ['b.html', 'r.html', 'p.html', 'v.html', 'micro.html']){
    const html = read(file);
    const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
    assert.ok(scripts.length > 0, `${file} must have inline scripts`);
    scripts.forEach((m, i) => {
      assert.doesNotThrow(() => new Function(m[1]), `Syntax error in ${file} script #${i}`);
    });
  }

  const pHtml = read('p.html');
  assert.ok(!pHtml.includes('معمل الرحمة'), 'p.html must not hardcode معمل الرحمة');
  assert.ok(!pHtml.includes('Elrahma'), 'p.html must not hardcode Elrahma');
  assert.ok(!pHtml.includes('rh_portal_auth'), 'p.html must isolate sessionStorage key per partner');
  assert.ok(pHtml.includes('sanitizeMicroHtml'), 'p.html must sanitize micro HTML');

  const rHtml = read('r.html');
  assert.ok(rHtml.includes('sanitizeMicroHtml'), 'r.html must sanitize micro HTML');
  assert.ok(rHtml.includes('verifyPortalPin'), 'r.html must verify hashed PINs');

  const microHtml = read('micro.html');
  assert.ok(microHtml.includes('src="js/cloud-auth.js"'), 'micro.html must load shared cloud-auth.js');
  assert.ok(microHtml.includes('src="js/auth-gate.js"'), 'micro.html must load shared auth-gate.js');
  assert.ok(microHtml.includes('id="aahlAuthGate"'), 'micro.html must include lock screen overlay');

  const coreJs = read('js/lis-core.js');
  assert.ok(!coreJs.includes('\x08'), 'js/lis-core.js must not contain stray 0x08 backspace bytes');
  assert.ok(!coreJs.includes("WBC: 'tlc wbc"), 'seedDemoData WBC must not contain corrupted text');
  assert.ok(coreJs.includes("document.getElementById('activeRoleSelect')"), 'approveVisitSafely must read activeRoleSelect');
});
