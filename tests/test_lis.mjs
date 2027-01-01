/**
 * AAHL Lab LIS — Comprehensive Frontend, Clinical, Modular & Security Test Suite
 * Zero external dependencies — Run with: node --test tests/test_lis.mjs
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

function createMockRuntime(extra = {}){
  const store = new Map();
  const mockStorage = {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  };
  const win = Object.assign({
    fetch: async () => ({ ok: false, status: 404, json: async () => ({}) }),
    crypto: globalThis.crypto,
    TextEncoder,
    Uint8Array,
    btoa: s => Buffer.from(s, 'binary').toString('base64'),
    atob: s => Buffer.from(s, 'base64').toString('binary'),
    localStorage: mockStorage,
    sessionStorage: mockStorage,
    Headers: globalThis.Headers,
    navigator: { onLine: true },
    addEventListener(){},
    document: {
      body: { classList: { add(){}, remove(){}, contains(){ return true; } } },
      getElementById: () => null
    }
  }, extra);
  win.window = win;
  win.self = win;
  win.top = win;
  win.globalThis = win;
  const ctx = vm.createContext(win);
  return { win, ctx, store };
}

function loadSharedModules(extra = {}){
  const env = createMockRuntime(extra);
  for(const rel of [
    'js/shared/config.js',
    'js/shared/event-bus.js',
    'js/shared/clinical-engine.js',
    'js/shared/pdf-share.js',
    'js/shared/diagnostics.js',
    'js/modules/sync-outbox.js'
  ]){
    vm.runInContext(read(rel), env.ctx, { filename: rel });
  }
  return env;
}

function decodeQrRoundTrip(text){
  const m = qr.encodeQRMatrix(text);
  const { size, modules: mod, version, mask } = m;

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

test('AAHL.config builds canonical Firestore, Portal, and Verification URLs', () => {
  const { win } = loadSharedModules();
  const cfg = win.AAHL.config;
  assert.equal(cfg.DEFAULT_PROJECT_ID, 'aahl-lab');
  assert.equal(cfg.DEFAULT_NAMESPACE, 'lis_labs/aahl-lab-v1');
  assert.equal(
    cfg.getPortalDocUrl('blockchain'),
    'https://firestore.googleapis.com/v1/projects/aahl-lab/databases/(default)/documents/lis_labs/aahl-lab-v1/lab_to_lab/blockchain'
  );
  assert.equal(
    cfg.getPortalDocUrl('elrahma_inbox'),
    'https://firestore.googleapis.com/v1/projects/aahl-lab/databases/(default)/documents/lis_labs/aahl-lab-v1/lab_to_lab/elrahma_inbox'
  );
  assert.equal(
    cfg.getVerificationDocUrl('ver_123_abc'),
    'https://firestore.googleapis.com/v1/projects/aahl-lab/databases/(default)/documents/lis_labs/aahl-lab-v1/verifications/ver_123_abc'
  );
});

test('AAHL.events Event Bus supports on, once, off, wildcard, and isolates listener errors', () => {
  const { win } = loadSharedModules();
  const ev = win.AAHL.events;
  const seen = [];
  const unsub = ev.on('visit:updated', p => seen.push('on:' + p.id));
  ev.once('visit:updated', p => seen.push('once:' + p.id));
  ev.on('visit:updated', () => { throw new Error('boom'); });
  ev.on('*', (_, meta) => seen.push('wild:' + meta.event));

  ev.emit('visit:updated', { id: 'V1' });
  ev.emit('visit:updated', { id: 'V2' });
  unsub();
  ev.emit('visit:updated', { id: 'V3' });

  assert.ok(seen.includes('on:V1'));
  assert.ok(seen.includes('once:V1'));
  assert.ok(seen.includes('on:V2'));
  assert.ok(!seen.includes('once:V2'));
  assert.ok(!seen.includes('on:V3'));
  assert.ok(seen.includes('wild:visit:updated'));
  assert.ok(win.AAHL.diag.getLogs('error').length >= 1, 'Errors must be captured in AAHL.diag');
});

const plain = v => JSON.parse(JSON.stringify(v));

test('AAHL.registerModule & bootModules boot registered modules cleanly and handle late registration', () => {
  const { win } = loadSharedModules();
  const booted = [];
  win.AAHL.registerModule('alpha', ctx => booted.push('alpha:' + ctx.tag));
  const list = win.AAHL.bootModules({ tag: 'ok' });
  win.AAHL.registerModule('beta', ctx => booted.push('beta:' + ctx.tag));

  assert.deepEqual(plain(list), ['alpha']);
  assert.deepEqual(booted, ['alpha:ok', 'beta:ok']);
  assert.deepEqual(plain(win.AAHL.listModules()), ['alpha', 'beta']);
});

test('AAHL.clinical.parseClinicalNumericResult & evalFlag handle numbers, inequalities (<, >, <=, >=), Arabic digits, and critical values', () => {
  const { win } = loadSharedModules();
  const cl = win.AAHL.clinical;

  assert.deepEqual(plain(cl.parseClinicalNumericResult('< 0.15')), { op: '<', num: 0.15, raw: '< 0.15' });
  assert.deepEqual(plain(cl.parseClinicalNumericResult('> 500')), { op: '>', num: 500, raw: '> 500' });
  assert.deepEqual(plain(cl.parseClinicalNumericResult('≤ ١٥٫٥')), { op: '<=', num: 15.5, raw: '≤ 15.5' });
  assert.equal(cl.parseClinicalNumericResult('Reactive'), null);

  const glu = { type: 'numeric', min: 70, max: 110, critLow: 45, critHigh: 400 };
  assert.equal(cl.evalFlag('95', glu), 'NORMAL');
  assert.equal(cl.evalFlag('150', glu), 'HIGH');
  assert.equal(cl.evalFlag('55', glu), 'LOW');
  assert.equal(cl.evalFlag('450', glu), 'CRIT');
  assert.equal(cl.evalFlag('> 420', glu), 'CRIT');
  assert.equal(cl.evalFlag('< 40', glu), 'CRIT');

  const crp = { type: 'numeric', min: 0, max: 6 };
  assert.equal(cl.evalFlag('< 6', crp), 'NORMAL');
  assert.equal(cl.evalFlag('> 12', crp), 'HIGH');

  const hcv = { type: 'qual' };
  assert.equal(cl.evalFlag('Non-Reactive', hcv), 'NORMAL');
  assert.equal(cl.evalFlag('Reactive', hcv), 'ABNORMAL');
  assert.equal(cl.evalFlag('Negative', hcv), 'NORMAL');
  assert.equal(cl.evalFlag('Positive', hcv), 'ABNORMAL');
});

test('AAHL.clinical.collapseCbcTestDisplay collapses 4+ CBC parameters into clean CBC label', () => {
  const { win } = loadSharedModules();
  const cl = win.AAHL.clinical;
  const fullCbcPlusAlt = ['HB','RBC','HCT','MCV','MCH','MCHC','RDW','PLT','WBC','ALT'];
  assert.deepEqual(plain(cl.collapseCbcTestDisplay(fullCbcPlusAlt)), ['CBC', 'ALT']);
  assert.deepEqual(plain(cl.collapseCbcTestDisplay(['HB', 'PLT', 'ALT'])), ['HB', 'PLT', 'ALT']);
});

test('AAHL.clinical.bcInterpret handles ELISA numbers, inequalities, HCVPCR, and VDRL text variants', () => {
  const { win } = loadSharedModules();
  const { bcInterpret } = win.AAHL.clinical;

  assert.equal(bcInterpret('HBs', '0.21').kind, 'neg');
  assert.equal(bcInterpret('HCV', '0.95').kind, 'eq');
  assert.equal(bcInterpret('HIV', '28.2').kind, 'pos');
  assert.equal(bcInterpret('HBs', '< 0.10').kind, 'neg');
  assert.equal(bcInterpret('HIV', '> 50').kind, 'pos');
  assert.equal(bcInterpret('HBs', '٠٫٢٥').kind, 'neg');
  assert.equal(bcInterpret('VDRL', 'Negative').kind, 'neg');
  assert.equal(bcInterpret('VDRL', 'Non-Reactive').kind, 'neg');
  assert.equal(bcInterpret('VDRL', 'Reactive').kind, 'pos');
  assert.equal(bcInterpret('HCVPCR', 'Not Detected (< 15 IU/mL)').kind, 'neg');
  assert.equal(bcInterpret('HCVPCR', '1.4 x 10^5 IU/mL').kind, 'pos');
  assert.equal(bcInterpret('HBs', '-5'), null);
});

test('AAHL.clinical.bcParseDateParts parses English, Arabic, ISO, and DD/MM/YYYY dates consistently', () => {
  const { win } = loadSharedModules();
  const { bcParseDateParts } = win.AAHL.clinical;

  assert.equal(bcParseDateParts('21 Dec 2026').dateKey, '2026-12-21');
  assert.equal(bcParseDateParts('December 19, 2026').dateKey, '2026-12-19');
  assert.equal(bcParseDateParts('19 ديسمبر 2026').dateKey, '2026-12-19');
  assert.equal(bcParseDateParts('2026-12-10').claimRef, 'MSR-2026-1210');
  assert.equal(bcParseDateParts('14/12/2026').dateKey, '2026-12-14');
});

test('AAHL.clinical.bcBuildSmartRecText & bcBuildCommentBlockHTML generate clean stacked recommendations without duplicate prefix', () => {
  const { win } = loadSharedModules();
  const { bcBuildSmartRecText, bcBuildCommentBlockHTML } = win.AAHL.clinical;

  const c = {
    code: '126126117',
    sel: { HBs: true, HCV: true, HIV: true },
    val: { HBs: '0.21', HCV: '0.95', HIV: '28.2' }
  };
  assert.equal(bcBuildSmartRecText(c, 'pcr'), 'Recommendation: Confirmatory HCV RNA PCR & HIV RNA PCR.');
  assert.equal(bcBuildSmartRecText(c, 'wb'), 'Recommendation: Confirmatory HIV Western Blot assay.');
  assert.equal(bcBuildSmartRecText(c, 'repeat'), 'Recommendation: Repeat testing on a fresh serum sample.');

  const html = bcBuildCommentBlockHTML('Recommendation: Recommendation: Confirmatory HCV RNA PCR. | Recommendation: Confirmatory HIV Western Blot assay.');
  assert.ok(html.includes('>Comment</div>'));
  assert.ok(!html.includes('Recommendation: Recommendation:'));
  assert.ok(html.includes('&bull; Recommendation: Confirmatory HCV RNA PCR.'));
  assert.ok(html.includes('&bull; Recommendation: Confirmatory HIV Western Blot assay.'));
});

test('AAHL.clinical.bcMergeCaseArrays preserves filled values, never wipes with empty, and handles numeric 0', () => {
  const { win } = loadSharedModules();
  const { bcMergeCaseArrays, bcCaseStatus } = win.AAHL.clinical;

  const localCases = [{
    code: '126126112', age: '25',
    sel: { HBs: true, HCV: true, HIV: true },
    val: { HBs: '', HCV: '', HIV: '' }
  }];
  const cloudCases = [{
    code: '126126112', age: '25',
    sel: { HBs: true, HCV: true, HIV: true },
    val: { HBs: 0, HCV: '0.22', HIV: '0.14' },
    comment: 'Recommendation: Repeat testing.'
  }];

  const merged = bcMergeCaseArrays(localCases, cloudCases, false);
  assert.equal(merged.changed, true);
  assert.equal(merged.cases[0].val.HBs, '0');
  assert.equal(merged.cases[0].val.HCV, '0.22');
  assert.equal(merged.cases[0].comment, 'Recommendation: Repeat testing.');
  assert.equal(bcCaseStatus(merged.cases[0]).done, true);

  // Reverse direction: empty cloud must NEVER wipe filled local values even if preferCloud = true
  const wipedCheck = bcMergeCaseArrays(merged.cases, localCases, true);
  assert.equal(wipedCheck.cases[0].val.HCV, '0.22');
});

test('AAHL.outbox deduplicates offline sync tasks, preserves failures, and flushes on reconnect', async () => {
  const { win } = loadSharedModules();
  const outbox = win.AAHL.outbox;
  let attempts = 0;
  outbox.registerExecutor('partner', async (meta) => {
    attempts++;
    return meta.shouldPass !== false;
  });

  outbox.enqueue('partner', 'AL_RAHMA', { partnerId: 'AL_RAHMA', shouldPass: false });
  outbox.enqueue('partner', 'AL_RAHMA', { partnerId: 'AL_RAHMA', shouldPass: false }); // deduplicated
  assert.equal(outbox.count(), 1);

  const r1 = await outbox.flush();
  assert.equal(r1.flushed, 0);
  assert.equal(r1.remaining, 1);

  outbox.enqueue('partner', 'AL_RAHMA', { partnerId: 'AL_RAHMA', shouldPass: true });
  const r2 = await outbox.flush();
  assert.equal(r2.flushed, 1);
  assert.equal(r2.remaining, 0);
  assert.equal(attempts, 2);
});

test('PBKDF2-SHA256 auth-gate hashing, portal PIN SHA-256 hashing, and firestore.rules parity', async () => {
  const { win, ctx } = loadSharedModules();
  vm.runInContext(read('js/cloud-auth.js'), ctx);
  vm.runInContext(read('js/auth-gate.js'), ctx);

  const rec = await win.AAHLAuthGate.hashPasswordPbkdf2('MyStrong#Lab2026', '');
  assert.equal(rec.hashAlgo, 'PBKDF2-SHA256-100k');
  assert.equal(await win.AAHLAuthGate.verifyPasswordAgainstRecord('MyStrong#Lab2026', rec), true);
  assert.equal(await win.AAHLAuthGate.verifyPasswordAgainstRecord('WrongPassword', rec), false);

  const h1 = await win.AAHLAuth.hashPortalPin('2026', 'blockchain');
  const h2 = await win.AAHLAuth.hashPortalPin('2026', 'blockchain');
  const h3 = await win.AAHLAuth.hashPortalPin('2026', 'elrahma');
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.ok(h1.startsWith('sha256:'));

  const rulesText = read('firestore.rules');
  for(const required of [
    "!('password' in request.resource.data)",
    'match /verifications/{tokenDoc}',
    "tokenDoc.matches('^ver_[A-Za-z0-9_-]{1,64}_[A-Za-z0-9_-]{16,64}$')",
    'allow list: if false;',
    'match /portal_emails/{emailId}',
    'function isPartnerFor(portalSlug)'
  ]){
    assert.ok(rulesText.includes(required), `firestore.rules missing: ${required}`);
    assert.ok(win.AAHL_FIRESTORE_RULES_TEXT.includes(required), `cloud-auth.js rules missing: ${required}`);
  }
  assert.ok(!rulesText.includes('allow read: if true'), 'firestore.rules must never allow unauthenticated public read');
  assert.ok(!rulesText.includes('match /meta/{docId}'), 'firestore.rules must not have overlapping meta/{docId} wildcard');
});

test('catalog.js has 311 unique tests, valid bundles, and valid analyzer code map', () => {
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(read('catalog.js'), ctx);
  const cat = ctx.window.AAHL_DEFAULT_CATALOG;
  assert.equal(cat.length, 311);
  const codeSet = new Set(cat.map(t => t.code));
  assert.equal(codeSet.size, 311, 'Duplicate test codes found in catalog.js');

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

test('All HTML portals, modular scripts, version parity, and security invariants hold', () => {
  for(const file of ['b.html', 'r.html', 'p.html', 'v.html', 'micro.html']){
    const html = read(file);
    const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
    assert.ok(scripts.length > 0, `${file} must have inline scripts`);
    scripts.forEach((m, i) => {
      assert.doesNotThrow(() => new Function(m[1]), `Syntax error in ${file} script #${i}`);
    });
  }

  // Verify version consistency across config.js, index.html, and sw.js
  const cfgJs = read('js/shared/config.js');
  const verMatch = cfgJs.match(/APP_VERSION\s*=\s*'([^']+)'/);
  assert.ok(verMatch, 'APP_VERSION must be defined in js/shared/config.js');
  const appVer = verMatch[1];
  const indexHtml = read('index.html');
  const swJs = read('sw.js');
  assert.ok(indexHtml.includes(`LIS v${appVer}`), `index.html must reference LIS v${appVer}`);
  assert.ok(indexHtml.includes(`styles/tokens.css?v=${appVer}`), `index.html must load styles/tokens.css?v=${appVer}`);
  assert.ok(swJs.includes(`aahl-lab-pwa-v${appVer}`), `sw.js cache must be aahl-lab-pwa-v${appVer}`);

  const pHtml = read('p.html');
  assert.ok(!pHtml.includes('معمل الرحمة'), 'p.html must not hardcode معمل الرحمة');
  assert.ok(!pHtml.includes('Elrahma'), 'p.html must not hardcode Elrahma');
  assert.ok(!pHtml.includes('rh_portal_auth'), 'p.html must isolate sessionStorage key per partner');
  assert.ok(pHtml.includes('sanitizeMicroHtml'), 'p.html must sanitize micro HTML');

  const rHtml = read('r.html');
  assert.ok(rHtml.includes('sanitizeMicroHtml'), 'r.html must sanitize micro HTML');
  assert.ok(rHtml.includes('verifyPortalPin'), 'r.html must verify hashed PINs');

  const microHtml = read('micro.html');
  assert.ok(/src="js\/cloud-auth\.js(?:\?v=[^"]+)?"/.test(microHtml), 'micro.html must load shared cloud-auth.js');
  assert.ok(/src="js\/auth-gate\.js(?:\?v=[^"]+)?"/.test(microHtml), 'micro.html must load shared auth-gate.js');
  assert.ok(microHtml.includes('id="aahlAuthGate"'), 'micro.html must include lock screen overlay');

  const coreJs = read('js/lis-core.js');
  assert.ok(!coreJs.includes('\x08'), 'js/lis-core.js must not contain stray 0x08 backspace bytes');
  assert.ok(!coreJs.includes("WBC: 'tlc wbc"), 'seedDemoData WBC must not contain corrupted text');
  assert.ok(coreJs.includes("document.getElementById('activeRoleSelect')"), 'approveVisitSafely must read activeRoleSelect');
  assert.ok(coreJs.includes('window.AAHL.bootModules'), 'js/lis-core.js must boot extracted domain modules');
});

function createDomHarnessForHtml(htmlFile){
  const html = read(htmlFile);
  const idSet = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  const makeEl = (id, tag = 'div') => {
    const listeners = {};
    const attrs = {};
    const classes = new Set();
    const el = {
      id, tagName: tag.toUpperCase(), parentNode: null,
      style: new Proxy({}, { get: () => '', set: () => true }),
      dataset: new Proxy({}, { get: (t, k) => t[k], set: (t, k, v) => { t[k] = v; return true; } }),
      classList: {
        add: (...c) => c.forEach(x => classes.add(x)),
        remove: (...c) => c.forEach(x => classes.delete(x)),
        toggle: (c, f) => {
          if(f === undefined){ if(classes.has(c)) classes.delete(c); else classes.add(c); }
          else if(f) classes.add(c); else classes.delete(c);
        },
        contains: c => classes.has(c)
      },
      value: '', textContent: '', innerHTML: '', checked: false, disabled: false,
      options: [], selectedIndex: 0, files: [], children: [],
      addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
      removeEventListener: () => {},
      dispatchEvent: () => true,
      click: () => { (listeners.click || []).forEach(fn => fn({ target: el, currentTarget: el, preventDefault(){}, stopPropagation(){} })); },
      focus: () => {}, blur: () => {}, select: () => {}, scrollIntoView: () => {},
      getAttribute: k => (k in attrs ? attrs[k] : null),
      setAttribute: (k, v) => { attrs[k] = String(v); },
      removeAttribute: k => { delete attrs[k]; },
      hasAttribute: k => k in attrs,
      appendChild: c => { if(c) c.parentNode = el; return c; },
      removeChild: c => c,
      replaceChild: (n, o) => { if(n) n.parentNode = el; return o; },
      insertBefore: c => c,
      remove: () => {},
      cloneNode: () => makeEl(id, tag),
      closest: () => null,
      matches: () => false,
      querySelector: () => null,
      querySelectorAll: () => [],
      getBoundingClientRect: () => ({ top: 0, left: 0, width: 100, height: 30, right: 100, bottom: 30 }),
      getContext: () => ({ clearRect(){}, fillRect(){}, beginPath(){}, moveTo(){}, lineTo(){}, stroke(){}, fill(){}, fillText(){}, arc(){}, save(){}, restore(){}, measureText: () => ({ width: 10 }) })
    };
    return el;
  };
  const elMap = new Map();
  const rootParent = makeEl('rootParent');
  for(const id of idSet){ const e = makeEl(id); e.parentNode = rootParent; elMap.set(id, e); }
  const storage = {};
  const pendingTimers = [];
  const doc = {
    readyState: 'complete',
    body: makeEl('body', 'body'),
    head: makeEl('head', 'head'),
    documentElement: makeEl('html', 'html'),
    hidden: false,
    title: '',
    getElementById: id => elMap.get(id) || null,
    querySelector: sel => { const m = sel.match(/^#([A-Za-z0-9_-]+)$/); return m ? (elMap.get(m[1]) || null) : null; },
    querySelectorAll: () => [],
    createElement: tag => { const e = makeEl('', tag); e.parentNode = rootParent; return e; },
    createTextNode: t => ({ textContent: t }),
    createDocumentFragment: () => makeEl('frag', 'frag'),
    addEventListener: () => {},
    removeEventListener: () => {},
    execCommand: () => true
  };
  const win = {
    console, Math, Date, JSON, Object, Array, Map, Set, RegExp, Error, TypeError, RangeError,
    Number, String, Boolean, Promise, Proxy, Reflect, Symbol,
    parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent, encodeURI, decodeURI,
    btoa: s => Buffer.from(String(s), 'binary').toString('base64'),
    atob: s => Buffer.from(String(s), 'base64').toString('binary'),
    setTimeout: (fn, ms) => { pendingTimers.push({ fn, ms }); return pendingTimers.length; },
    clearTimeout: () => {},
    setInterval: () => 1,
    clearInterval: () => {},
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    document: doc,
    localStorage: {
      getItem: k => (k in storage ? storage[k] : null),
      setItem: (k, v) => { storage[k] = String(v); },
      removeItem: k => { delete storage[k]; },
      clear: () => { for(const k of Object.keys(storage)) delete storage[k]; }
    },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {} },
    navigator: {
      onLine: true,
      userAgent: 'Mozilla/5.0',
      clipboard: { writeText: async () => {} },
      serviceWorker: { register: async () => ({ update: async () => {} }), addEventListener: () => {} }
    },
    location: { href: `https://labtolab.github.io/Masar/${htmlFile}`, origin: 'https://labtolab.github.io', pathname: `/Masar/${htmlFile}`, search: '', hash: '', reload: () => {} },
    history: { replaceState: () => {}, pushState: () => {} },
    innerWidth: 1280, innerHeight: 800,
    matchMedia: () => ({ matches: false, addEventListener: () => {} }),
    fetch: async () => ({ ok: false, status: 404, json: async () => ({}), text: async () => '' }),
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL: () => {} },
    URLSearchParams,
    Blob: class Blob { constructor(p, o){ this.parts = p; this.type = (o && o.type) || ''; this.size = 10; } },
    File: class File { constructor(p, n, o){ this.parts = p; this.name = n; this.type = (o && o.type) || ''; } },
    FileReader: class FileReader {},
    MutationObserver: class MutationObserver { observe(){} disconnect(){} },
    ResizeObserver: class ResizeObserver { observe(){} disconnect(){} },
    CustomEvent: class CustomEvent { constructor(t, o){ this.type = t; this.detail = o && o.detail; } },
    Event: class Event { constructor(t){ this.type = t; } },
    AbortController: globalThis.AbortController,
    crypto: globalThis.crypto,
    TextEncoder, TextDecoder,
    Uint8Array, Int8Array, Uint16Array, Uint32Array, Float32Array, Float64Array, ArrayBuffer, DataView,
    confirm: () => false, alert: () => {}, prompt: () => null, print: () => {}, scrollTo: () => {},
    addEventListener: () => {}, removeEventListener: () => {}, postMessage: () => {}
  };
  win.window = win;
  win.self = win;
  win.globalThis = win;
  win.parent = win;
  win.top = win;
  return { html, win, ctx: vm.createContext(win), elMap, pendingTimers };
}

test('Full index.html boot executes all 10 domain modules with zero runtime errors', () => {
  const { html, win, ctx, elMap, pendingTimers } = createDomHarnessForHtml('index.html');
  const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));

  assert.ok(extScripts.includes('js/lis-core.js'), 'index.html must load js/lis-core.js');
  for(const s of extScripts){
    assert.doesNotThrow(() => vm.runInContext(read(s), ctx, { filename: s }), `Runtime error booting ${s}`);
  }
  for(const t of pendingTimers){
    assert.doesNotThrow(() => {
      const r = t.fn();
      if(r && typeof r.catch === 'function') r.catch(() => {});
    }, 'Deferred startup timer threw synchronously');
  }

  const mods = win.AAHL.listModules();
  assert.equal(mods.length, 10, `Expected 10 domain modules, got ${mods.length}`);
  assert.equal(win.AAHL.diag.getLogs('error').length, 0, 'Expected zero module boot errors in AAHL.diag');
  assert.equal(Number(elMap.get('scStatTests').textContent), 311, 'Command Center must populate 311 catalog tests');
  assert.ok(Number(elMap.get('scStatFormulas').textContent) >= 25, 'Command Center must populate >= 25 active formulas');
  assert.ok(String(elMap.get('diagModulesLbl').textContent).includes('10'), 'Diagnostics panel must display 10 active modules');
  assert.equal(typeof win.scInitControlCenter, 'function');
  assert.equal(typeof win.aahlEvaluateCdss, 'function');
  assert.equal(typeof win.aahlIdbPutState, 'function');
  assert.equal(typeof win.aahlBroadcastStateSync, 'function');
  assert.equal(typeof win.buildElrahmaPriceBreakdown, 'function');
  assert.equal(typeof win.rhAcceptAllInboxOrders, 'function');
  assert.equal(typeof win.openCameraGrabber, 'function');
  assert.equal(typeof win.openBatchRegistration, 'function');
  assert.equal(typeof win.commitBatchRegistration, 'function');
  assert.equal(typeof win.AAHL.microBench.renderCultureCardHTML, 'function');
});

test('All standalone portal HTML pages (b, r, p, v, micro) boot cleanly with zero exceptions', () => {
  for(const page of ['b.html', 'r.html', 'p.html', 'v.html', 'micro.html']){
    const { html, ctx } = createDomHarnessForHtml(page);
    const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
      .map(m => m[1].split('?')[0])
      .filter(s => !s.startsWith('http'));
    for(const s of extScripts){
      assert.doesNotThrow(() => vm.runInContext(read(s), ctx, { filename: `${page} -> ${s}` }));
    }
    const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
    inlineScripts.forEach((code, idx) => {
      if(!code.trim()) return;
      assert.doesNotThrow(() => vm.runInContext(code, ctx, { filename: `${page}#inline-${idx}` }));
    });
  }
});

test('AAHL.clinical.parseBlockchainSpatialPages extracts all 8 cases across 2 pages with split runs & Page-2 header', () => {
  const { win } = loadSharedModules();
  const c = win.AAHL.clinical;

  const page1Codes = ['126126141', '126126142', '126126143', '126126144', '126126145', '126126133', '126126134'];
  const p1Items = [
    { str: 'Blockchain Labs', x: 200, yTop: 60, width: 120, fontSize: 16 },
    { str: 'Date: December 23, 2026', x: 210, yTop: 110, width: 140, fontSize: 10 },
    { str: '#', x: 60, yTop: 150, width: 10, fontSize: 11 },
    { str: 'Patient Name', x: 120, yTop: 150, width: 80, fontSize: 11 },
    { str: 'Age', x: 270, yTop: 150, width: 25, fontSize: 11 },
    { str: 'Medical Tests', x: 350, yTop: 150, width: 90, fontSize: 11 }
  ];

  page1Codes.forEach((code, i) => {
    const midY = 200 + i * 70;
    p1Items.push({ str: String(i + 1), x: 60, yTop: midY, width: 8, fontSize: 11 });
    if(code === '126126142'){
      // Simulate PDF.js splitting the patient code into 2 adjacent runs with tiny gap
      p1Items.push({ str: '12612', x: 120, yTop: midY, width: 30, fontSize: 11 });
      p1Items.push({ str: '6142', x: 150.4, yTop: midY, width: 24, fontSize: 11 });
    }else{
      p1Items.push({ str: code, x: 120, yTop: midY, width: 55, fontSize: 11 });
    }
    p1Items.push({ str: '30', x: 270, yTop: midY, width: 14, fontSize: 11 });
    p1Items.push({ str: '• HBs Ag.', x: 350, yTop: midY - 16, width: 55, fontSize: 10 });
    p1Items.push({ str: '• HCV AB', x: 350, yTop: midY, width: 55, fontSize: 10 });
    p1Items.push({ str: '• HIV 1&2 Ag/Ab Combo', x: 350, yTop: midY + 16, width: 120, fontSize: 10 });
  });

  // Page 2: repeated table header + row #8 (126126135) with split "HB" + "s Ag."
  const p2Items = [
    { str: '#', x: 60, yTop: 90, width: 10, fontSize: 11 },
    { str: 'Patient Name', x: 120, yTop: 90, width: 80, fontSize: 11 },
    { str: 'Age', x: 270, yTop: 90, width: 25, fontSize: 11 },
    { str: 'Medical Tests', x: 350, yTop: 90, width: 90, fontSize: 11 },
    { str: '8', x: 60, yTop: 145, width: 8, fontSize: 11 },
    { str: '126126135', x: 120, yTop: 145, width: 55, fontSize: 11 },
    { str: '30', x: 270, yTop: 145, width: 14, fontSize: 11 },
    { str: '• HB', x: 350, yTop: 127, width: 22, fontSize: 10 },
    { str: 's Ag.', x: 372.3, yTop: 127, width: 25, fontSize: 10 },
    { str: '• HCV AB', x: 350, yTop: 145, width: 55, fontSize: 10 },
    { str: '• HIV 1&2 Ag/Ab Combo', x: 350, yTop: 163, width: 120, fontSize: 10 }
  ];

  const parsed = plain(c.parseBlockchainSpatialPages([{ items: p1Items }, { items: p2Items }], 'Lab_Patient_Report.pdf'));
  assert.equal(parsed.dateInfo.dateKey, '2026-12-23');
  assert.equal(parsed.cases.length, 8);
  assert.deepEqual(
    parsed.cases.map(x => x.code),
    ['126126141', '126126142', '126126143', '126126144', '126126145', '126126133', '126126134', '126126135']
  );
  for(const cs of parsed.cases){
    assert.equal(cs.age, '30', `Age mismatch on ${cs.code}`);
    assert.equal(cs.sel.HBs, true, `HBs Ag must be checked on ${cs.code}`);
    assert.equal(cs.sel.HCV, true, `HCV AB must be checked on ${cs.code}`);
    assert.equal(cs.sel.HIV, true, `HIV must be checked on ${cs.code}`);
  }
});

test('AAHL.clinical.parseBlockchainRequestText handles OCR pipes, missing/noisy age, and vertically-centered rows', () => {
  const { win } = loadSharedModules();
  const c = win.AAHL.clinical;
  const ocrText = [
    'Blockchain Labs',
    'Date: December 23, 2026',
    '# | Patient Name | Age | Medical Tests',
    '• HBs Ag.',
    '1 | 126126141 | 30 | • HCV AB',
    '• HIV 1&2 Ag/Ab Combo',
    '• HBs Ag.',
    '2 | 126126142 | 3O | • HCV AB',
    '• HIV 1&2 Ag/Ab Combo',
    '• HBs Ag.',
    '8 | 126126135 | 30 | • HCV AB',
    '• HIV 1&2 Ag/Ab Combo'
  ].join('\n');

  const parsed = plain(c.parseBlockchainRequestText(ocrText, 'report.png'));
  assert.equal(parsed.cases.length, 3);
  assert.deepEqual(parsed.cases.map(x => x.code), ['126126141', '126126142', '126126135']);
  assert.equal(parsed.cases[1].age, '30');
  for(const cs of parsed.cases){
    assert.equal(cs.sel.HBs, true, `OCR HBs Ag must be checked on ${cs.code}`);
    assert.equal(cs.sel.HCV, true, `OCR HCV AB must be checked on ${cs.code}`);
    assert.equal(cs.sel.HIV, true, `OCR HIV must be checked on ${cs.code}`);
  }
});

test('AAHL.cameraGrabber parses Vision JSON, blocks CBC Plateletcrit (PCT) trap, and prioritizes registered visit tests', () => {
  const { win, ctx } = loadSharedModules();
  vm.runInContext(read('catalog.js'), ctx);
  vm.runInContext(read('js/modules/camera-grabber.js'), ctx);

  const catMap = {};
  win.AAHL_DEFAULT_CATALOG.forEach(t => { catMap[t.code] = t; });

  const visionJson = '```json\n[\n' +
    '  {"code":"HB","value":"12.8"},\n' +
    '  {"code":"RBC","value":"4.50"},\n' +
    '  {"code":"PLT","value":"245"},\n' +
    '  {"code":"PCT","value":"0.24"},\n' +
    '  {"code":"CRP","value":"< 6"},\n' +
    '  {"code":"HBSAG","value":"Non-Reactive"},\n' +
    '  {"code":"ALT","value":"34"}\n' +
    ']\n```';

  const parsed = plain(win.AAHL.cameraGrabber.parseVisionPayloadToMap(visionJson, null, catMap));
  assert.equal(parsed.map.HB, '12.8');
  assert.equal(parsed.map.CRP, '< 6');
  assert.equal(parsed.map.HBSAG, 'Non-Reactive');
  assert.equal(parsed.map.PCT, undefined, 'CBC Plateletcrit 0.24% must never pollute Procalcitonin (PCT)');

  const visit = {
    id: 'V-261223-101',
    tests: ['CRP', 'HB', 'PLT', 'URINE'],
    results: { HB: '11.9' }
  };
  const rows = plain(win.AAHL.cameraGrabber.buildReviewRowsForVisit(parsed.map, parsed.order, visit, catMap));
  const inVisit = rows.filter(r => r.inVisit);
  const extras = rows.filter(r => !r.inVisit);

  assert.deepEqual(inVisit.map(r => r.code), ['CRP', 'HB', 'PLT'], 'Registered visit tests must keep visit order and skip structured URINE');
  assert.equal(inVisit.every(r => r.checked === true), true, 'Registered visit tests must be checked by default');
  assert.equal(inVisit.find(r => r.code === 'HB').prevValue, '11.9', 'Previous entered value must be surfaced for diff review');
  assert.deepEqual(extras.map(r => r.code), ['RBC', 'HBSAG', 'ALT']);
  assert.equal(extras.every(r => r.checked === false), true, 'Unregistered extra tests on screen must default to unchecked');
});

test('AAHL.batchReg.parseBatchText parses Arabic & English WhatsApp/Excel lists accurately', () => {
  const { win, ctx } = loadSharedModules();
  vm.runInContext(read('catalog.js'), ctx);
  vm.runInContext(read('js/modules/batch-registration.js'), ctx);

  const bundles = [
    { id: 'CBC', name: 'CBC 5-Part Diff', codes: ['HB','RBC','HCT','MCV','MCH','MCHC','RDW','PLT','MPV','WBC','NEUT','LYMPH','MONO','EOS','BASO','NRBC'], price: 35 },
    { id: 'LFT', name: 'Liver Function (LFT)', codes: ['ALT','AST','DERITIS','ALP','TBIL','DBIL','IBIL','TP','ALB','GLOB','AGR'], price: 140 },
    { id: 'KFT', name: 'Kidney Function (KFT)', codes: ['UREA','CREAT','URIC'], price: 60 }
  ];

  const text = [
    '1- أحمد محمود 45 cbc cr alt',
    'فاطمة حسن | 32 | أنثى | 01012345678 | صورة دم كاملة, سكر تراكمي, tsh',
    '٢- سارة علي\t28\tF\tوظائف كبد\tوظائف كلى',
    'محمد سعيد - 8 شهور - cbc crp',
    'يوسف كريم 12 يوم - tbil dbil'
  ].join('\n');

  const rows = plain(win.AAHL.batchReg.parseBatchText(text, win.AAHL_DEFAULT_CATALOG, bundles, null, { includeLabCalculatedDeps: true }));
  assert.equal(rows.length, 5);

  assert.equal(rows[0].name, 'أحمد محمود');
  assert.equal(rows[0].age, '45');
  assert.equal(rows[0].sex, 'Male');
  assert.ok(rows[0].codes.includes('HB') && rows[0].codes.includes('WBC') && rows[0].codes.includes('CREAT') && rows[0].codes.includes('ALT'));

  assert.equal(rows[1].name, 'فاطمة حسن');
  assert.equal(rows[1].age, '32');
  assert.equal(rows[1].sex, 'Female');
  assert.equal(rows[1].phone, '01012345678');
  assert.ok(rows[1].codes.includes('HBA1C') && rows[1].codes.includes('EAG') && rows[1].codes.includes('TSH') && rows[1].codes.includes('HB'));

  assert.equal(rows[2].name, 'سارة علي');
  assert.equal(rows[2].age, '28');
  assert.equal(rows[2].sex, 'Female');
  assert.ok(rows[2].codes.includes('ALT') && rows[2].codes.includes('UREA') && rows[2].codes.includes('CREAT'));

  assert.equal(rows[3].name, 'محمد سعيد');
  assert.equal(rows[3].age, '8');
  assert.equal(rows[3].ageUnit, 'Months');
  assert.ok(rows[3].codes.includes('CRP') && rows[3].codes.includes('HB'));

  assert.equal(rows[4].name, 'يوسف كريم');
  assert.equal(rows[4].age, '12');
  assert.equal(rows[4].ageUnit, 'Days');
  assert.ok(rows[4].codes.includes('TBIL') && rows[4].codes.includes('DBIL'));
});

test('Main LIS commitBatchRegistration creates sequential non-colliding patients & visits for Walk-in and AL_RAHMA', () => {
  const { html, win, ctx } = createDomHarnessForHtml('index.html');
  const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of extScripts){
    vm.runInContext(read(s), ctx, { filename: s });
  }

  const startVisits = win.state.visits.length;
  const startPatients = win.state.patients.length;

  const r1 = plain(win.commitBatchRegistration({
    mode: 'private',
    payPolicy: 'paid_full',
    payMethod: 'Cash',
    rows: [
      { name: 'Batch Walkin One', age: '30', ageUnit: 'Years', sex: 'Male', phone: '01011112222', codes: ['HB','ALT'] },
      { name: 'Batch Walkin Two', age: '25', ageUnit: 'Years', sex: 'Female', phone: '01122223333', codes: ['TSH','HBA1C'] }
    ]
  }));
  assert.equal(r1.ok, true);
  assert.equal(r1.count, 2);
  assert.notEqual(r1.visits[0].id, r1.visits[1].id);
  assert.notEqual(r1.patients[0].id, r1.patients[1].id);
  assert.match(r1.patients[0].id, /^AAHL-\d+$/);
  assert.match(r1.visits[0].id, /^V-\d{4}-\d{3,}$/);
  assert.equal(r1.visits[0].paid, r1.visits[0].net, 'paid_full policy must mark net as paid');
  assert.ok(r1.visits[1].tests.includes('EAG'), 'HBA1C must auto-include EAG in Main LIS batch');

  const r2 = plain(win.commitBatchRegistration({
    mode: 'partner',
    partnerId: 'AL_RAHMA',
    payPolicy: 'unpaid',
    rows: [
      { name: 'Rahma Batch Patient A', age: '40', ageUnit: 'Years', sex: 'Male', codes: ['CBC'].flatMap(() => ['HB','RBC','HCT','MCV','MCH','MCHC','RDW','PLT','MPV','WBC','NEUT','LYMPH','MONO','EOS','BASO','NRBC']) },
      { name: 'Rahma Batch Patient B', age: '22', ageUnit: 'Years', sex: 'Female', codes: ['ALT','AST'] }
    ]
  }));
  assert.equal(r2.ok, true);
  assert.equal(r2.count, 2);
  assert.equal(r2.visits[0].partnerId, 'AL_RAHMA');
  assert.equal(r2.visits[0].paid, 0, 'partner unpaid policy must record paid = 0');
  assert.equal(r2.visits[0].subtotal, 35, 'El-Rahma CBC bundle wholesale price must be 35 EGP');
  assert.equal(r2.visits[1].subtotal, 40, 'El-Rahma ALT + AST wholesale price must be 40 EGP');

  assert.equal(win.state.visits.length, startVisits + 4);
  assert.equal(win.state.patients.length, startPatients + 4);
  const allVids = new Set(win.state.visits.map(v => v.id));
  assert.equal(allVids.size, win.state.visits.length, 'Every visit ID must be unique');
});

test('r.html batch controller submits schema-valid inbox batch and rhAcceptAllInboxOrders accepts all in 1 click', async () => {
  let storedInboxDoc = null;

  // 1. Mount & submit a 2-patient batch from r.html
  const rEnv = createDomHarnessForHtml('r.html');
  rEnv.win.fetch = async (url, opts) => {
    if(String(url).includes('elrahma_inbox')){
      if(opts && opts.method === 'PATCH'){
        storedInboxDoc = JSON.parse(opts.body);
        return { ok: true, status: 200, json: async () => storedInboxDoc };
      }
      if(!storedInboxDoc) return { ok: false, status: 404, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => storedInboxDoc };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };

  const rExt = [...rEnv.html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of rExt) vm.runInContext(read(s), rEnv.ctx, { filename: `r.html -> ${s}` });
  const rInline = [...rEnv.html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
  rInline.forEach((code, i) => { if(code.trim()) vm.runInContext(code, rEnv.ctx, { filename: `r.html#inline-${i}` }); });

  const rhInst = rEnv.win.AAHL.batchReg._rhInstance;
  assert.ok(rhInst, 'r.html must mount AAHL.batchReg._rhInstance');
  const parsed = plain(rhInst.parseText('1- خالد حسن 38 cbc alt\n2- منى علي 29 أنثى tsh ft4'));
  assert.equal(parsed.length, 2);
  const subRes = await rhInst.submitBatch();
  assert.equal(subRes.ok, true);
  assert.equal(subRes.count, 2);
  assert.ok(storedInboxDoc && storedInboxDoc.fields, 'Inbox PATCH body must be captured');
  assert.deepEqual(Object.keys(storedInboxDoc.fields).sort(), ['ordersJson', 'pendingCount', 'updatedAt'], 'elrahma_inbox PATCH must match firestore.rules exact keys');
  assert.equal(storedInboxDoc.fields.pendingCount.integerValue, '2');

  const orders = JSON.parse(storedInboxDoc.fields.ordersJson.stringValue);
  assert.equal(orders.length, 2);
  assert.notEqual(orders[0].id, orders[1].id);
  assert.match(orders[0].id, /^RH-\d{6}-\d{3}$/);
  assert.match(orders[1].id, /^RH-\d{6}-\d{3}$/);

  // 2. Accept all pending orders inside Main LIS via rhAcceptAllInboxOrders()
  const mEnv = createDomHarnessForHtml('index.html');
  mEnv.win.fetch = async (url, opts) => {
    if(String(url).includes('elrahma_inbox')){
      if(opts && opts.method === 'PATCH'){
        storedInboxDoc = JSON.parse(opts.body);
        return { ok: true, status: 200, json: async () => storedInboxDoc };
      }
      return { ok: true, status: 200, json: async () => storedInboxDoc };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };
  const mExt = [...mEnv.html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of mExt) vm.runInContext(read(s), mEnv.ctx, { filename: `index.html -> ${s}` });

  await mEnv.win.rhFetchInbox(true);
  const accRes = await mEnv.win.rhAcceptAllInboxOrders();
  assert.equal(accRes.ok, true);
  assert.equal(accRes.count, 2);
  assert.notEqual(accRes.visits[0].id, accRes.visits[1].id);
  assert.equal(accRes.visits[0].partnerId, 'AL_RAHMA');
  assert.equal(accRes.visits[1].partnerId, 'AL_RAHMA');
  assert.equal(storedInboxDoc.fields.pendingCount.integerValue, '0', 'All accepted inbox orders must transition off pending');
  const updatedOrders = JSON.parse(storedInboxDoc.fields.ordersJson.stringValue);
  assert.ok(updatedOrders.every(o => o.status === 'received' && o.visitId));
});

test('Wave 1: BIOGENIUS_PT_TABLE curves are strictly monotonic and critical ranges exist for high-risk analytes', () => {
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(read('catalog.js'), ctx);
  const tbl = ctx.window.BIOGENIUS_PT_TABLE;
  assert.ok(tbl && Object.keys(tbl).length >= 15, 'BIOGENIUS_PT_TABLE must contain all calibrated curves');

  for(const [ctrlKey, pts] of Object.entries(tbl)){
    assert.ok(Array.isArray(pts) && pts.length >= 20, `Curve ${ctrlKey} must have >= 20 points`);
    for(let i = 1; i < pts.length; i++){
      assert.ok(pts[i][0] > pts[i - 1][0], `PT time inversion on curve ${ctrlKey} at index ${i}`);
      assert.ok(pts[i][1] <= pts[i - 1][1], `PT% inversion on curve ${ctrlKey} at index ${i}`);
      assert.ok(pts[i][2] >= pts[i - 1][2], `INR inversion on curve ${ctrlKey} at index ${i}`);
    }
  }

  const atCtrl = ctx.window.lookupCalibratedPT(12.5, 12.5, 1.0);
  assert.equal(atCtrl.conc, 100);
  assert.equal(atCtrl.inr, 1);

  const prolong = ctx.window.lookupCalibratedPT(14.0, 12.5, 1.0);
  assert.ok(prolong.conc > 50 && prolong.conc < 100, `Expected realistic PT% for 14.0/12.5, got ${prolong.conc}`);
  assert.ok(prolong.inr > 1.0 && prolong.inr < 1.5, `Expected realistic INR for 14.0/12.5, got ${prolong.inr}`);

  const belowCtrl = ctx.window.lookupCalibratedPT(10.5, 12.5, 1.0);
  assert.equal(belowCtrl.conc, 100);
  assert.ok(belowCtrl.inr > 0 && belowCtrl.inr <= 1.0);

  const catMap = Object.fromEntries(ctx.window.AAHL_DEFAULT_CATALOG.map(t => [t.code, t]));
  for(const code of ['TROP_T', 'CARBAM', 'DIGOX', 'LITHIUM', 'PHENYT', 'VALPRO']){
    assert.ok(catMap[code] && Array.isArray(catMap[code].crit) && catMap[code].crit.length === 2, `${code} must define crit range`);
  }
});

test('Wave 1: AAHL.clinical handles thousands commas, < min LOW flag, and Arabic qualitative positives', () => {
  const { win } = loadSharedModules();
  const cl = win.AAHL.clinical;

  assert.deepEqual(plain(cl.parseClinicalNumericResult('1,250')), { op: '', num: 1250, raw: '1250' });
  assert.deepEqual(plain(cl.parseClinicalNumericResult('1,250.5')), { op: '', num: 1250.5, raw: '1250.5' });
  assert.deepEqual(plain(cl.parseClinicalNumericResult('12,5')), { op: '', num: 12.5, raw: '12.5' });

  const glu = { type: 'numeric', min: 70, max: 110 };
  assert.equal(cl.evalFlag('< 70', glu), 'LOW', '< min must flag as LOW, not NORMAL');
  assert.equal(cl.evalFlag('<= 70', glu), 'NORMAL');
  assert.equal(cl.evalFlag('> 110', glu), 'HIGH');

  const qual = { type: 'qual' };
  for(const pos of ['موجب', 'إيجابي', 'ايجابي', '+', '++', '+++']){
    assert.equal(cl.evalFlag(pos, qual), 'ABNORMAL', `Qualitative '${pos}' must flag ABNORMAL`);
  }
  for(const neg of ['سالب', 'سلبي', 'Negative', 'Non-Reactive']){
    assert.equal(cl.evalFlag(neg, qual), 'NORMAL', `Qualitative '${neg}' must flag NORMAL`);
  }
});

test('Wave 2: AAHL.outbox preserves tasks enqueued concurrently during an async flush()', async () => {
  const { win } = loadSharedModules();
  const outbox = win.AAHL.outbox;
  let callCount = 0;

  outbox.registerExecutor('sync', async (meta) => {
    callCount++;
    if(meta.step === 1){
      // Simulate user saving another edit while first flush is still awaiting network
      outbox.enqueue('sync', 'task-2', { step: 2 });
    }
    return true;
  });

  outbox.enqueue('sync', 'task-1', { step: 1 });
  const r1 = await outbox.flush();
  assert.equal(r1.flushed, 1);
  assert.equal(outbox.count(), 1, 'Task enqueued during flush() must not be dropped');

  const r2 = await outbox.flush();
  assert.equal(r2.flushed, 1);
  assert.equal(outbox.count(), 0);
  assert.equal(callCount, 2);
});

test('Wave 2 & 3: Security, persistence, sync, portal, and Service Worker audit invariants hold', () => {
  const coreJs = read('js/lis-core.js');
  assert.ok(coreJs.includes('state.deletedVisitIds'), 'loadState must restore deletedVisitIds');
  assert.ok(coreJs.includes('state.catalogOverrides'), 'loadState must restore catalogOverrides');
  assert.ok(coreJs.includes('state.customFormulas'), 'loadState must restore customFormulas');
  assert.ok(coreJs.includes('state.qcControls'), 'loadState must restore qcControls');
  assert.ok(!coreJs.includes('partner && partner.useGlobalWholesale'), 'renderElrahmaPriceModal must not reference undefined partner variable');
  assert.ok(coreJs.includes("v.status === 'approved'"), 'Partner portal payloads must gate results to approved visits');
  assert.ok(coreJs.includes("'CL'") && coreJs.includes("'CH'"), 'Partner portal flags must distinguish CL vs CH');

  const vaultJs = read('js/modules/v4-vault-qtv.js');
  assert.ok(vaultJs.includes("'kv_store'") && !vaultJs.includes("'kv_state'"), 'Time-Machine must read kv_store, not kv_state');

  const cdssJs = read('js/modules/cdss-guard.js');
  assert.ok(!cdssJs.includes("'VITB12'"), 'CDSS must use catalog code B12, not VITB12');

  const camJs = read('js/modules/camera-grabber.js');
  assert.ok(!camJs.includes("'HPYL_AG'"), 'Camera grabber must map H. pylori to HPYL, not HPYL_AG');

  const cloudAuthJs = read('js/cloud-auth.js');
  assert.ok(cloudAuthJs.includes("=== 'firestore.googleapis.com'"), 'cloud-auth.js must check exact firestore.googleapis.com hostname');

  const vHtml = read('v.html');
  assert.ok(!vHtml.includes("qs.get('p')"), 'v.html must lock Firestore project ID and ignore ?p= override');
  assert.ok(vHtml.includes('rawTok.length < 16') || vHtml.includes('rawTok.length >= 16'), 'v.html must enforce minimum verification token length');

  for(const portalFile of ['r.html', 'p.html', 'b.html']){
    const html = read(portalFile);
    assert.ok(html.includes('verifyGoogleStaffAccess'), `${portalFile} must verify Google staff access via meta/auth before bypassing PIN`);
    assert.ok(html.includes('meta/auth'), `${portalFile} must probe meta/auth for staff verification`);
  }

  const microHtml = read('micro.html');
  assert.ok(microHtml.includes('ev.origin !== window.location.origin'), 'micro.html must validate postMessage origin');
  assert.ok(microHtml.includes("classList.contains('aahl-locked')"), 'micro.html must block MICRO_REPORT_SAVED while auth-locked');
  assert.ok(microHtml.includes("MICRO_REPORT_SAVED', silent: true, payload: buildMicroPayload(rep, linkedReg) }, sameOriginTarget())"), 'micro.html must post MICRO_REPORT_SAVED with sameOriginTarget()');

  const swJs = read('sw.js');
  assert.ok(swJs.includes('firebaseapp.com') && swJs.includes('accounts.google.com'), 'sw.js must bypass Firebase/Google Auth hosts');
  assert.ok(swJs.includes("req.mode === 'navigate'"), 'sw.js must restrict index.html fallback strictly to navigation requests');

  assert.ok(coreJs.includes('pullCollectionsFromFirebase(!!forceFullOverride || !silent || !mainCloudPullDone)'), 'First pull per session (and periodic reconciliation) must always be a full pull so clock skew cannot hide PC work on mobile');
  assert.ok(coreJs.includes('6 * 60 * 60 * 1000'), 'Incremental pull must use 6-hour overlap against device clock skew');
  assert.ok(coreJs.includes('🔒 Auth Required'), 'pullFromFirebase/syncWithFirebase must surface 401/403 Auth Required instead of pretending to be Offline');
});

test('All 42 catalog formula codes are registered in Command Center DEFAULT_FORMULAS and scRunCustomFormulas computes accurately', () => {
  const { html, win, ctx, elMap } = createDomHarnessForHtml('index.html');
  const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of extScripts){
    vm.runInContext(read(s), ctx, { filename: s });
  }

  // 1. Every formula in catalog.js must appear in DEFAULT_FORMULAS (Command Center)
  const ccSrc = read('js/modules/command-center.js');
  const catFormulas = win.AAHL_DEFAULT_CATALOG.filter(t => t.formula).map(t => t.formula);
  assert.equal(catFormulas.length, 42, `Expected 42 catalog formula codes, got ${catFormulas.length}`);
  for(const code of catFormulas){
    assert.ok(ccSrc.includes(`target:'${code}'`), `DEFAULT_FORMULAS missing catalog formula ${code}`);
  }
  assert.equal(Number(elMap.get('scStatFormulas').textContent), 42, 'Command Center formula count must show all 42 formulas');

  // 2. Verify all 6 newly added formulas via scRunCustomFormulas
  win.state.customFormulas = {};
  const vNew = {
    tests: ['NEUT', 'LYMPH', 'WBC', 'PLT', 'AST', 'ALT', 'FBS', 'INS', 'CREAT', 'NLR', 'PLR', 'FIB4', 'APRI', 'QUICKI', 'CRCL'],
    results: { NEUT: '70', LYMPH: '20', WBC: '8', PLT: '200', AST: '40', ALT: '25', FBS: '100', INS: '10', CREAT: '1.0' },
    weight: 70
  };
  win.scRunCustomFormulas(vNew, { age: 50, ageUnit: 'Years', sex: 'Male' });
  assert.equal(vNew.results.NLR, '3.50', 'NLR = 70 / 20');
  assert.equal(vNew.results.PLR, '125.0', 'PLR = (200 * 100) / (8 * 20)');
  assert.equal(vNew.results.FIB4, '2.00', 'FIB4 = (50 * 40) / (200 * sqrt(25))');
  assert.equal(vNew.results.APRI, '0.50', 'APRI = ((40 / 40) / 200) * 100');
  assert.equal(vNew.results.QUICKI, '0.333', 'QUICKI = 1 / (log10(10) + log10(100))');
  assert.equal(Number(vNew.results.CRCL), 88, 'Cockcroft-Gault 50y M 70kg Cr=1.0 should be 88');

  // Missing weight must NOT fabricate CRCL
  const vNoWt = { tests: ['CREAT', 'CRCL'], results: { CREAT: '1.0' } };
  win.scRunCustomFormulas(vNoWt, { age: 50, ageUnit: 'Years', sex: 'Male' });
  assert.equal(vNoWt.results.CRCL, undefined, 'CRCL must not be computed without patient weight');

  // 3. eGFR CKD-EPI 2021 via scRunCustomFormulas for adult male, adult female, and pediatric skip
  const vMale = { tests: ['CREAT', 'EGFR'], results: { CREAT: '1.0' } };
  win.scRunCustomFormulas(vMale, { age: 45, ageUnit: 'Years', sex: 'Male' });
  assert.equal(Number(vMale.results.EGFR), 95, 'Adult male 45y Cr=1.0 CKD-EPI 2021 eGFR should be 95');

  const vFemale = { tests: ['CREAT', 'EGFR'], results: { CREAT: '1.0' } };
  win.scRunCustomFormulas(vFemale, { age: 45, ageUnit: 'Years', sex: 'Female' });
  assert.equal(Number(vFemale.results.EGFR), 71, 'Adult female 45y Cr=1.0 CKD-EPI 2021 eGFR should be 71');

  const vChild = { tests: ['CREAT', 'AST', 'ALT', 'PLT', 'EGFR', 'FIB4', 'CRCL'], results: { CREAT: '0.6', AST: '30', ALT: '20', PLT: '250' }, weight: 30 };
  win.scRunCustomFormulas(vChild, { age: 10, ageUnit: 'Years', sex: 'Male' });
  assert.equal(vChild.results.EGFR, undefined, 'Pediatric eGFR must not be computed by adult CKD-EPI 2021');
  assert.equal(vChild.results.FIB4, undefined, 'Pediatric FIB4 must not be computed by adult formula');
  assert.equal(vChild.results.CRCL, undefined, 'Pediatric CRCL must not be computed by adult Cockcroft-Gault');
});

test('AAHL.microBench renders full inline Micro Culture Editor in Results Entry and builds CLSI A4 report body', () => {
  const { html, win, ctx, elMap } = createDomHarnessForHtml('index.html');
  const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of extScripts){
    vm.runInContext(read(s), ctx, { filename: s });
  }

  const mb = win.AAHL.microBench;
  assert.ok(mb, 'AAHL.microBench must be registered');

  // 1. Verify culture detection vs direct stains
  const catMap = Object.fromEntries(win.AAHL_DEFAULT_CATALOG.map(t => [t.code, t]));
  for(const c of ['UCULT','BCULT','SCULT','PCULT','MCULT','SPCULT','TCULT','HVSCULT','SEMCULT','CSFCULT','EARCULT','FUNGCULT']){
    assert.equal(mb.isCultureTest(catMap[c], c), true, `${c} must use inline Micro Culture Editor`);
  }
  for(const st of ['ZNSTAIN','GRAMST','KOHMNT','INDINK']){
    assert.equal(mb.isCultureTest(catMap[st], st), false, `${st} direct stain must remain simple qual dropdown`);
  }

  // 2. Render a visit with UCULT + GRAMST in Results Entry (Bench) and verify full Micro editor replaces UCULT dropdown
  const pat = { id:'P_MIC_1', name:'سارة محمود', age:28, ageUnit:'Years', sex:'Female', phone:'01012345678' };
  const visit = {
    id:'V-MIC-101',
    patientId:'P_MIC_1',
    tests:['UCULT','GRAMST'],
    results:{},
    microReports:{},
    status:'pending',
    createdAt:new Date().toISOString()
  };
  win.state.patients.unshift(pat);
  win.state.visits.unshift(visit);
  elMap.get('benchDeptFilter').value = 'ALL';
  // Trigger bench render via switching or direct module ctx
  elMap.get('benchDeptFilter').click();
  vm.runInContext(`document.getElementById('benchDeptFilter').dispatchEvent && null;`, ctx);
  // Render card directly and also check benchWorkspace after selecting visit
  const cardHtml = mb.renderCultureCardHTML(visit, catMap.UCULT, pat);
  assert.ok(cardHtml.includes('1. Specimen Details &amp; Direct Microscopy'), 'Must render Section 1 (Specimen & Direct Microscopy)');
  assert.ok(cardHtml.includes('2. Culture Conditions &amp; Growth'), 'Must render Section 2 (Culture Conditions & Growth)');
  assert.ok(cardHtml.includes('3. Organism &amp; Resistance Markers'), 'Must render Section 3 (Organism & Resistance Markers)');
  assert.ok(cardHtml.includes('4. Clinical Comments &amp; Quick Templates'), 'Must render Section 4 (Clinical Comments & Templates)');
  assert.ok(cardHtml.includes('Antibiotics (S / I / R)'), 'Must render full S/I/R Antibiogram grid');
  assert.ok(cardHtml.includes('Pregnant (Safety Guard)'), 'Must show Pregnancy Safety Guard toggle for female patient');

  // 3. Test Positive Growth + Antibiogram + Direct Microscopy + Egyptian Trade Names + CLSI Cascade
  const draft = mb.getOrInitDraft(visit, 'UCULT', catMap.UCULT, pat);
  draft.nogrowth = false;
  draft.growthType = 'Heavy growth';
  draft.colonyCount = 'More than 100000 CFU/mL';
  draft.hasMicro = true;
  draft.gramStain = 'Gram-negative bacilli';
  draft.pusCells = '20-30 / HPF';
  draft.org = 'Escherichia coli';
  draft.orgnote = 'ESBL';
  draft.abx = {
    'Nitrofurantoin (F)': 'S',
    'Fosfomycin (FOS)': 'S',
    'Meropenem (MEM)': 'S',
    'Ceftriaxone (CRO)': 'S', // Should be auto-suppressed from print by ESBL CLSI rule!
    'Ampicillin (AMP)': 'R'
  };
  draft.comments = 'Correlate with urinalysis.';

  const savedPayload = mb.commitDraftToVisit(visit, 'UCULT', draft, { silent: true });
  assert.ok(savedPayload.bodyHtml.includes('1. DIRECT MICROSCOPY'), 'A4 bodyHtml must include Direct Microscopy table');
  assert.ok(savedPayload.bodyHtml.includes('20-30 / HPF'), 'A4 bodyHtml must include Pus Cells');
  assert.ok(savedPayload.bodyHtml.includes('Escherichia coli'), 'A4 bodyHtml must include Isolated Organism');
  assert.ok(savedPayload.bodyHtml.includes('More than 100000 CFU/mL'), 'A4 bodyHtml must include Urine Colony Count');
  assert.ok(savedPayload.bodyHtml.includes('Uvamin Retard'), 'A4 bodyHtml must include Egyptian trade names for Sensitive drugs');
  assert.ok(!savedPayload.bodyHtml.includes('Rocephin'), 'CLSI Cascade must suppress Ceftriaxone (CRO) as S when ESBL is present');
  assert.equal(visit.microReports.UCULT.org, 'Escherichia coli');
  assert.ok(visit.results.UCULT.includes('Growth: Escherichia coli'), 'visit.results.UCULT must store human-readable summary');
  assert.equal(visit.status, 'review', 'Saving culture must advance pending visit to review');

  // 4. Test 1-click Quick No-Growth helper
  const ngPayload = mb.setQuickNoGrowthForTest(visit, 'UCULT', catMap.UCULT, pat);
  assert.equal(ngPayload.nogrowth, true);
  assert.ok(ngPayload.bodyHtml.includes('CULTURE FINDING'), 'No-Growth A4 bodyHtml must use Micro Lab No-Growth layout');
  assert.ok(ngPayload.bodyHtml.includes('No growth after 48 hours of incubation'));
});

test('El-Rahma & Cloud Sync Integrity: colliding Visit/Patient IDs never graft approved status or foreign results onto unfinished visits', () => {
  const { html, win, ctx } = createDomHarnessForHtml('index.html');
  const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of extScripts) vm.runInContext(read(s), ctx, { filename: s });

  const vi = win.AAHL.visitIntegrity;
  assert.ok(vi, 'AAHL.visitIntegrity must be exposed');

  // Local device accepted El-Rahma PCR_HBV order and got colliding IDs AAHL-1008 / V-2612-005
  win.state.patients = [
    { uid: 'pat-local-rahma', id: 'AAHL-1008', name: 'بدريه عبد الرحمن', age: 55, ageUnit: 'Years', sex: 'Female', phone: '', createdAt: '2026-12-27T00:17:00.000Z', updatedAt: '2026-12-27T00:17:00.000Z' }
  ];
  win.state.visits = [
    {
      uid: 'vis-local-rahma',
      id: 'V-2612-005',
      patientId: 'AAHL-1008',
      labToLab: true,
      partnerId: 'AL_RAHMA',
      partnerName: 'الرحمة',
      elrahmaOrderId: 'RH-261227-001',
      createdAt: '2026-12-27T00:17:00.000Z',
      updatedAt: '2026-12-27T00:17:00.000Z',
      tests: ['PCR_HBV'],
      results: {},
      microReports: {},
      status: 'pending',
      approvedAt: null,
      sampleReceived: true,
      subtotal: 250, net: 250, total: 250, paid: 0
    }
  ];

  // Cloud already had an older approved walk-in visit with the same V-2612-005 / AAHL-1008 IDs
  const cloudData = {
    patients: [
      { uid: 'pat-cloud-old', id: 'AAHL-1008', name: 'أحمد حسن محمود', age: 40, ageUnit: 'Years', sex: 'Male', phone: '01000000000', createdAt: '2026-12-20T09:00:00.000Z', updatedAt: '2026-12-20T09:00:00.000Z' }
    ],
    visits: [
      {
        uid: 'vis-cloud-old',
        id: 'V-2612-005',
        patientId: 'AAHL-1008',
        labToLab: false,
        createdAt: '2026-12-20T09:00:00.000Z',
        updatedAt: '2026-12-20T11:00:00.000Z',
        approvedAt: '2026-12-20T11:00:00.000Z',
        tests: ['HB', 'WBC'],
        results: { HB: '13.5', WBC: '6.4' },
        status: 'approved',
        subtotal: 100, net: 100, total: 100, paid: 100
      }
    ],
    settings: { nextVisitSeq: 5, nextPatientSeq: 1008 }
  };

  const res = plain(vi.mergeCloudSnapshotIntoState(cloudData));
  assert.equal(res.merged, true);
  assert.equal(win.state.visits.length, 2, 'Both the cloud visit and the colliding El-Rahma visit must be preserved');
  assert.equal(win.state.patients.length, 2, 'Both colliding patients must be preserved with unique IDs');

  const rahmaV = win.state.visits.find(v => v.elrahmaOrderId === 'RH-261227-001');
  const cloudV = win.state.visits.find(v => v.id === 'V-2612-005');
  assert.ok(rahmaV && cloudV, 'Both visits must exist after collision resolution');
  assert.notEqual(rahmaV.id, 'V-2612-005', 'Colliding local El-Rahma visit must receive a fresh non-colliding ID');
  assert.equal(rahmaV.status, 'pending', 'Unfinished El-Rahma visit must remain pending, NEVER approved');
  assert.equal(rahmaV.approvedAt, null, 'Unfinished El-Rahma visit must not inherit approvedAt');
  assert.equal(rahmaV.results.HB, undefined, 'Foreign cloud results must NOT be grafted onto the El-Rahma visit');
  assert.equal(rahmaV.results.PCR_HBV, undefined);

  const rahmaPat = win.state.patients.find(p => p.id === rahmaV.patientId);
  assert.ok(rahmaPat && rahmaPat.name === 'بدريه عبد الرحمن', 'Re-IDd El-Rahma visit must remain linked to its own patient');
  assert.equal(cloudV.status, 'approved', 'Legitimate completed cloud visit must remain approved');
  assert.equal(cloudV.results.HB, '13.5');

  const pipeHtml = vi.buildVisitPipelineHTML(rahmaV);
  assert.ok(!pipeHtml.includes('>Approved<'), 'Pending 0/1 visit pipeline must NOT display Approved');
  assert.ok(!pipeHtml.includes('>PDF<'), 'Pending 0/1 visit pipeline must NOT display Ready PDF');
});

test('El-Rahma & Cloud Sync Integrity: startup loadState and cloud merge auto-heal already-corrupted incomplete approved visits', () => {
  const { html, win, ctx } = createDomHarnessForHtml('index.html');
  // Seed corrupted localStorage BEFORE booting index.html (simulating existing V-2612-005 & V-2612-006 on user device)
  const corruptedState = {
    settings: { nextVisitSeq: 6, nextPatientSeq: 1009 },
    patients: [
      { id: 'AAHL-1008', name: 'بدريه عبد الرحمن', age: 55, ageUnit: 'Years', sex: 'Female', phone: '' },
      { id: 'AAHL-1009', name: 'محمد الأمين عبدالرحمن', age: 48, ageUnit: 'Years', sex: 'Male', phone: '' }
    ],
    visits: [
      {
        id: 'V-2612-005', patientId: 'AAHL-1008', partnerId: 'AL_RAHMA', partnerName: 'الرحمة', labToLab: true,
        elrahmaOrderId: 'RH-261227-001', createdAt: '2026-12-27T00:17:00.000Z', updatedAt: '2026-12-27T00:18:00.000Z',
        tests: ['PCR_HBV'], results: { HB: '13.2' }, status: 'approved', approvedAt: '2026-12-20T11:00:00.000Z', approvedBy: 'Dr. Ahmed'
      },
      {
        id: 'V-2612-006', patientId: 'AAHL-1009', partnerId: 'AL_RAHMA', partnerName: 'الرحمة', labToLab: true,
        elrahmaOrderId: 'RH-261227-002', createdAt: '2026-12-27T00:17:00.000Z', updatedAt: '2026-12-27T00:18:00.000Z',
        tests: ['PCR_HBV', 'ALT'], results: { ALT: '28' }, status: 'approved', approvedAt: '2026-12-20T11:00:00.000Z', approvedBy: 'Dr. Ahmed'
      }
    ],
    deletedVisitIds: []
  };
  win.localStorage.setItem('aahl_lis_v2_0_state', JSON.stringify(corruptedState));

  const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of extScripts) vm.runInContext(read(s), ctx, { filename: s });

  const v5 = win.state.visits.find(v => v.id === 'V-2612-005');
  const v6 = win.state.visits.find(v => v.id === 'V-2612-006');
  assert.equal(v5.status, 'pending', 'Corrupted 0/1 approved visit must self-heal to pending on loadState');
  assert.equal(v5.approvedAt, null, 'Self-healed visit must clear approvedAt');
  assert.equal(v5.approvedBy, null, 'Self-healed visit must clear approvedBy');
  assert.equal(v6.status, 'review', 'Corrupted 1/2 partial approved visit must self-heal to review on loadState');
  assert.equal(v6.approvedAt, null);
  assert.equal(win.localStorage.getItem('aahl_pending_cloud_sync'), '1', 'Self-heal must queue a cloud sync to heal Firestore');

  // Incoming stale corrupted cloud copy must NOT re-approve local visit
  const vi = win.AAHL.visitIntegrity;
  vi.mergeCloudSnapshotIntoState({
    patients: [],
    visits: [{
      id: 'V-2612-005', patientId: 'AAHL-1008', partnerId: 'AL_RAHMA', labToLab: true,
      elrahmaOrderId: 'RH-261227-001', createdAt: '2026-12-27T00:17:00.000Z', updatedAt: '2099-01-01T00:00:00.000Z',
      tests: ['PCR_HBV'], results: {}, status: 'approved', approvedAt: '2099-01-01T00:00:00.000Z'
    }]
  });
  const v5After = win.state.visits.find(v => v.id === 'V-2612-005');
  assert.equal(v5After.status, 'pending', 'Incoming corrupted cloud visit with 0/1 results must be sanitized and never re-approve local visit');

  // Same-visit rescue must NEVER mark approved if rescued results only cover 1 of 2 tests
  win.state.visits.push({
    uid: 'same-v-uid', id: 'V-2612-050', patientId: 'AAHL-1008',
    createdAt: '2026-12-27T10:00:00.000Z', updatedAt: '2026-12-27T10:05:00.000Z',
    tests: ['ALT', 'AST'], results: {}, status: 'pending', approvedAt: null
  });
  vi.mergeCloudSnapshotIntoState({
    patients: [],
    visits: [{
      uid: 'same-v-uid', id: 'V-2612-050', patientId: 'AAHL-1008',
      createdAt: '2026-12-27T10:00:00.000Z', updatedAt: '2026-12-27T10:02:00.000Z',
      tests: ['ALT', 'AST'], results: { ALT: '30' }, status: 'approved', approvedAt: '2026-12-27T10:02:00.000Z'
    }]
  });
  const v50 = win.state.visits.find(v => v.id === 'V-2612-050');
  assert.equal(v50.results.ALT, '30', 'Same-visit rescue should still preserve entered ALT result');
  assert.equal(v50.status, 'review', 'Partial same-visit rescue (1/2) must stay in review, never approved');
  assert.equal(v50.approvedAt, null);

  // Defensive pipeline & approval guards
  assert.equal(vi.approveVisitSafely({ id: 'V-EMPTY', tests: [], results: {}, status: 'pending' }), false, 'Empty-test visit cannot be approved');
  assert.equal(vi.approveVisitSafely({ id: 'V-MISS', tests: ['PCR_HBV'], results: {}, status: 'pending' }), false, 'Missing PCR_HBV cannot be approved');
  assert.equal(vi.approveVisitSafely({ id: 'V-UNK', tests: ['UNKNOWN_CODE_999'], results: {}, status: 'pending' }), false, 'Unknown code with no result cannot be approved');
  const catMap = Object.fromEntries(win.AAHL_DEFAULT_CATALOG.map(t => [t.code, t]));
  assert.equal(vi.isVisitEligibleForBatchAutoVerify({ id: 'V-UNK', patientId: 'AAHL-1008', tests: ['UNKNOWN_CODE_999'], results: {}, status: 'pending' }, catMap), false, 'Batch auto-verify must reject unknown catalog codes');
  const bogusPipe = vi.buildVisitPipelineHTML({ id: 'V-BOGUS', tests: ['PCR_HBV'], results: {}, status: 'approved', createdAt: '2026-12-27T00:17:00.000Z' });
  assert.ok(!bogusPipe.includes('>Approved<'), 'buildVisitPipelineHTML must never show Approved checkmark when 0/1 tests are done');
});

test('El-Rahma inbox accept skips deletedVisitIds tombstones so deleted visit IDs are never reused', async () => {
  let storedInboxDoc = {
    fields: {
      ordersJson: {
        stringValue: JSON.stringify([{
          id: 'RH-261228-001',
          patientName: 'عميل جديد',
          age: 33, ageUnit: 'Years', sex: 'Male', phone: '',
          tests: ['PCR_HBV'],
          status: 'pending',
          createdAt: '2026-12-28T10:00:00.000Z',
          updatedAt: '2026-12-28T10:00:00.000Z'
        }])
      },
      pendingCount: { integerValue: '1' },
      updatedAt: { stringValue: '2026-12-28T10:00:00.000Z' }
    }
  };
  const env = createDomHarnessForHtml('index.html');
  env.win.fetch = async (url, opts) => {
    if(String(url).includes('elrahma_inbox')){
      if(opts && opts.method === 'PATCH'){
        storedInboxDoc = JSON.parse(opts.body);
        return { ok: true, status: 200, json: async () => storedInboxDoc };
      }
      return { ok: true, status: 200, json: async () => storedInboxDoc };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };
  const ext = [...env.html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of ext) vm.runInContext(read(s), env.ctx, { filename: s });

  env.win.state.settings.nextVisitSeq = 3;
  env.win.state.deletedVisitIds = ['V-2612-009'];

  await env.win.rhFetchInbox(true);
  const acc = await env.win.rhAcceptAllInboxOrders();
  assert.equal(acc.ok, true);
  assert.equal(acc.count, 1);
  const seqNum = parseInt(String(acc.visits[0].id).split('-').pop(), 10);
  assert.ok(seqNum >= 10, `Expected new visit sequence >= 10 past tombstoned V-2612-009, got ${acc.visits[0].id}`);
  assert.equal(acc.visits[0].status, 'pending');
  assert.equal(acc.visits[0].approvedAt, null);
});

test('AAHL.elrahmaWorklist builds day-by-day Worklist archive, filters by status/dept/tally, and renders lab vs financial print/text/CSV', () => {
  const { html, win, ctx, elMap } = createDomHarnessForHtml('index.html');
  const ext = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of ext) vm.runInContext(read(s), ctx, { filename: s });

  const wl = win.AAHL.elrahmaWorklist;
  assert.ok(wl, 'AAHL.elrahmaWorklist must be registered');

  win.state.patients = [
    { id: 'P-WL-1', name: 'بدريه عبد الرحمن', age: 55, ageUnit: 'Years', sex: 'Female', phone: '' },
    { id: 'P-WL-2', name: 'محمد الأمين', age: 48, ageUnit: 'Years', sex: 'Male', phone: '01012345678' },
    { id: 'P-WL-3', name: 'فريده محمد', age: 20, ageUnit: 'Years', sex: 'Female', phone: '' }
  ];
  win.state.visits = [
    {
      id: 'V-2612-010', patientId: 'P-WL-1', partnerId: 'AL_RAHMA', partnerName: 'الرحمة', labToLab: true,
      date: '2026-12-28', createdAt: '2026-12-28T08:10:00.000Z',
      tests: ['PCR_HBV'], results: {}, status: 'pending', net: 250, total: 250, paid: 0
    },
    {
      id: 'V-2612-011', patientId: 'P-WL-2', partnerId: 'AL_RAHMA', partnerName: 'الرحمة', labToLab: true,
      date: '2026-12-28', createdAt: '2026-12-28T09:20:00.000Z',
      tests: ['ALT', 'AST'], results: { ALT: '26', AST: '24' }, status: 'approved', approvedAt: '2026-12-28T10:00:00.000Z', net: 40, total: 40, paid: 40
    },
    {
      id: 'V-2612-009', patientId: 'P-WL-3', partnerId: 'AL_RAHMA', partnerName: 'الرحمة', labToLab: true,
      date: '2026-12-27', createdAt: '2026-12-27T11:00:00.000Z',
      tests: ['PCR_HBV'], results: { PCR_HBV: 'Not Detected (< 10 IU/mL)' }, status: 'approved', approvedAt: '2026-12-27T13:00:00.000Z', net: 250, total: 250, paid: 250
    }
  ];

  const pendingInbox = [{
    id: 'RH-261228-099', patientName: 'سعيد علي', age: 40, ageUnit: 'Years', sex: 'Male',
    tests: ['PCR_HBV'], status: 'pending', createdAt: '2026-12-28T10:30:00.000Z'
  }];

  // 1. Day-by-day archive summary
  const days = plain(wl.getAvailableWorklistDays('AL_RAHMA', pendingInbox));
  assert.equal(days.length, 2, 'Must group visits & inbox orders across 2 distinct days');
  assert.equal(days[0].date, '2026-12-28');
  assert.equal(days[0].totalCases, 3, '2026-12-28 must include 2 lab visits + 1 pending portal order');
  assert.equal(days[0].approvedCases, 1);
  assert.equal(days[0].pendingCases, 2);
  assert.equal(days[1].date, '2026-12-27');
  assert.equal(days[1].totalCases, 1);

  // 2. Collect full day 2026-12-28 and verify testCounts + department list
  const d28 = plain(wl.collectWorklistForDate('2026-12-28', { partnerId: 'AL_RAHMA', includeInbox: true, inboxOrders: pendingInbox }));
  assert.equal(d28.items.length, 3);
  assert.equal(d28.summary.cases, 3);
  assert.equal(d28.summary.totalAmount, 540, '250 + 40 + 250 = 540 EGP');
  const pcrTally = d28.testCounts.find(tc => tc.code === 'PCR_HBV');
  assert.ok(pcrTally && pcrTally.count === 2, 'PCR_HBV run count must aggregate across lab + inbox (x2)');
  assert.ok(d28.departments.includes('Molecular Biology & PCR'));

  // 3. Filter by status=pending and dept
  const pendingOnly = plain(wl.collectWorklistForDate('2026-12-28', { partnerId: 'AL_RAHMA', status: 'pending', inboxOrders: pendingInbox }));
  assert.equal(pendingOnly.items.length, 2, 'Pending filter must exclude approved visit V-2612-011');
  const molOnly = plain(wl.collectWorklistForDate('2026-12-28', { partnerId: 'AL_RAHMA', dept: 'Molecular Biology & PCR', inboxOrders: pendingInbox }));
  assert.equal(molOnly.items.length, 2);

  // 4. Lab mode omits prices & adds bench write-in checkboxes; Financial mode includes prices & grand total
  const labHtml = wl.buildWorklistPrintHTML(d28, { mode: 'lab' });
  assert.ok(labHtml.includes('بدون أسعار'), 'Lab print HTML must identify bench mode');
  assert.ok(labHtml.includes('النتيجة / ملاحظات الفني'), 'Lab print HTML must include technician write-in column');
  assert.ok(!labHtml.includes('540 ج.م'), 'Lab print HTML must NOT expose financial grand total');

  const finHtml = wl.buildWorklistPrintHTML(d28, { mode: 'financial' });
  assert.ok(finHtml.includes('شامل الأسعار'));
  assert.ok(finHtml.includes('540 ج.م'), 'Financial print HTML must display grand total');

  const labTxt = wl.buildWorklistText(d28, { mode: 'lab' });
  assert.ok(!labTxt.includes('ج.م'), 'Lab WhatsApp text must not include prices');
  const finTxt = wl.buildWorklistText(d28, { mode: 'financial' });
  assert.ok(finTxt.includes('540 ج.م'), 'Financial WhatsApp text must include grand total');

  const csv = wl.buildWorklistCsv(d28, { mode: 'financial' });
  assert.ok(csv.startsWith('\uFEFF'), 'CSV export must begin with UTF-8 BOM for Arabic Excel compatibility');
  assert.ok(csv.includes('بدريه عبد الرحمن') && csv.includes('V-2612-010'));

  // 5. DOM render smoke test
  wl.openForDate('2026-12-28');
  assert.ok(elMap.get('rhWlTableWrap').innerHTML.includes('بدريه عبد الرحمن'), 'Worklist DOM table must render 2026-12-28 cases');
  assert.ok(elMap.get('rhWlDaysStrip').innerHTML.includes('2026-12-27'), 'Day archive strip must render 2026-12-27 chip');
});

test('Blockchain Virology: bcFillCasesUniqueNegative generates varied strictly non-repeating negative values (< 0.90) & preserves reactive cases', () => {
  const { win } = loadSharedModules();
  const cl = win.AAHL.clinical;
  assert.equal(typeof cl.bcFillCasesUniqueNegative, 'function');

  // 1. 30 cases with full Virology + WNV + HCVPCR, plus 1 pre-existing Reactive HBs and 1 Equivocal HCV
  const cases = Array.from({ length: 30 }, (_, i) => ({
    code: String(126126200 + i),
    age: '30',
    sel: { HBs: true, HCV: true, HIV: true, VDRL: true, WNV: true, HCVPCR: i % 3 === 0 },
    val: { HBs: '', HCV: '', HIV: '', VDRL: '', WNV: '', HCVPCR: '' }
  }));
  cases[0].val.HBs = '4.85'; // Reactive — must NEVER be overwritten
  cases[1].val.HCV = '0.98'; // Equivocal — must NEVER be overwritten
  cases[2].val.HIV = '0.25'; // Pre-existing negative — must not be duplicated by other rows

  const r1 = plain(cl.bcFillCasesUniqueNegative(cases));
  assert.ok(r1.filled > 100);
  assert.equal(cases[0].val.HBs, '4.85', 'Existing Reactive HBs must be preserved');
  assert.equal(cases[1].val.HCV, '0.98', 'Existing Equivocal HCV must be preserved');
  assert.equal(cases[2].val.HIV, '0.25', 'Existing negative HIV must be preserved on initial fill');

  for(const k of ['HBs', 'HCV', 'HIV', 'WNV']){
    const colVals = new Set();
    for(let i = 0; i < cases.length; i++){
      const v = cases[i].val[k];
      assert.ok(v !== '', `${k} must be filled on row ${i}`);
      const interp = cl.bcInterpret(k, v);
      assert.ok(interp, `${k} value ${v} must parse validly`);
      if(!(i === 0 && k === 'HBs') && !(i === 1 && k === 'HCV')){
        assert.equal(interp.kind, 'neg', `${k} row ${i} (${v}) must interpret as Non-Reactive`);
        assert.ok(Number(v) > 0 && Number(v) < 0.90, `${k} row ${i} (${v}) must be numeric < 0.90`);
      }
      assert.equal(colVals.has(v), false, `Duplicate value ${v} found in column ${k}`);
      colVals.add(v);
    }
  }
  for(let i = 0; i < cases.length; i++){
    assert.equal(cases[i].val.VDRL, 'Negative');
    if(cases[i].sel.HCVPCR) assert.equal(cases[i].val.HCVPCR, 'Not Detected');
    // Same patient should never get identical numbers across HBs/HCV/HIV/WNV
    const rowNums = ['HBs', 'HCV', 'HIV', 'WNV'].map(k => cases[i].val[k]);
    assert.equal(new Set(rowNums).size, 4, `Row ${i} must have 4 distinct numbers across assays, got ${rowNums.join(',')}`);
  }

  // 2. Regenerating negative cells only must still protect Reactive & Equivocal values
  const r2 = plain(cl.bcFillCasesUniqueNegative(cases, { overwriteNegOnly: true }));
  assert.ok(r2.filled > 100);
  assert.equal(cases[0].val.HBs, '4.85', 'Regenerate must NEVER overwrite Reactive HBs');
  assert.equal(cases[1].val.HCV, '0.98', 'Regenerate must NEVER overwrite Equivocal HCV');

  // 3. Large 90-case batch must still guarantee 100% unique values per column and all < 0.90
  const bigBatch = Array.from({ length: 90 }, (_, i) => ({
    code: String(126200000 + i),
    age: '28',
    sel: { HBs: true, HCV: true, HIV: false, VDRL: false, WNV: false, HCVPCR: false },
    val: { HBs: '', HCV: '', HIV: '', VDRL: '', WNV: '', HCVPCR: '' }
  }));
  cl.bcFillCasesUniqueNegative(bigBatch);
  const bigHbs = new Set(bigBatch.map(c => c.val.HBs));
  assert.equal(bigHbs.size, 90, '90-case batch must have 90 unique HBs values');
  for(const v of bigHbs){
    assert.ok(Number(v) > 0 && Number(v) < 0.90, `Large batch value ${v} must remain < 0.90`);
  }
});

test('Blockchain Virology: Enter key navigates cleanly in both row mode and column mode with top-of-next-column wrapping', () => {
  const { html, win, ctx, elMap } = createDomHarnessForHtml('index.html');
  const ext = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of ext) vm.runInContext(read(s), ctx, { filename: s });

  const helpers = win.AAHL.bcGridHelpers;
  assert.ok(helpers, 'AAHL.bcGridHelpers must be exposed');

  // Wire a minimal queryable mock grid for 2 rows × (HBs, HCV)
  let focusedId = '';
  const mkInp = (id, attrs, row) => ({
    id, tagName: 'INPUT', dataset: attrs, disabled: false,
    focus: () => { focusedId = id; },
    select: () => {},
    scrollIntoView: () => {},
    closest: (sel) => (sel === 'tr[data-i]' ? row : null)
  });
  const r0 = { querySelector: (sel) => sel === '[data-v]:not(:disabled)' ? r0Hbs : (sel === 'input[data-f="age"]' ? r0Age : null) };
  const r1 = { querySelector: (sel) => sel === '[data-v]:not(:disabled)' ? r1Hbs : (sel === 'input[data-f="age"]' ? r1Age : null) };
  const r0Code = mkInp('r0-code', { f: 'code' }, r0);
  const r0Age  = mkInp('r0-age',  { f: 'age'  }, r0);
  const r0Hbs  = mkInp('r0-hbs',  { v: 'HBs'  }, r0);
  const r0Hcv  = mkInp('r0-hcv',  { v: 'HCV'  }, r0);
  const r1Code = mkInp('r1-code', { f: 'code' }, r1);
  const r1Age  = mkInp('r1-age',  { f: 'age'  }, r1);
  const r1Hbs  = mkInp('r1-hbs',  { v: 'HBs'  }, r1);
  const r1Hcv  = mkInp('r1-hcv',  { v: 'HCV'  }, r1);

  const gridEl = elMap.get('bcGrid');
  gridEl.querySelectorAll = (sel) => {
    if(sel === '[data-v]:not(:disabled)') return [r0Hbs, r0Hcv, r1Hbs, r1Hcv];
    if(sel === '[data-v="HBs"]:not(:disabled)') return [r0Hbs, r1Hbs];
    if(sel === '[data-v="HCV"]:not(:disabled)') return [r0Hcv, r1Hcv];
    return [];
  };

  // Row mode (default): code -> age -> r0Hbs -> r0Hcv -> r1Hbs -> r1Hcv, and Shift+Enter back to r1Hbs
  helpers.setEnterDir('row');
  helpers.navigateOnEnter(r0Code, false); assert.equal(focusedId, 'r0-age');
  helpers.navigateOnEnter(r0Age, false);  assert.equal(focusedId, 'r0-hbs');
  helpers.navigateOnEnter(r0Hbs, false);  assert.equal(focusedId, 'r0-hcv');
  helpers.navigateOnEnter(r0Hcv, false);  assert.equal(focusedId, 'r1-hbs');
  helpers.navigateOnEnter(r1Hbs, false);  assert.equal(focusedId, 'r1-hcv');
  helpers.navigateOnEnter(r1Hcv, true);   assert.equal(focusedId, 'r1-hbs');

  // Column mode: r0Hbs -> r1Hbs -> wraps to TOP of next column (r0Hcv, NOT r1Hcv!) -> r1Hcv
  helpers.setEnterDir('col');
  helpers.navigateOnEnter(r0Hbs, false); assert.equal(focusedId, 'r1-hbs');
  helpers.navigateOnEnter(r1Hbs, false); assert.equal(focusedId, 'r0-hcv', 'Bottom of HBs column must wrap to TOP of HCV column');
  helpers.navigateOnEnter(r0Hcv, false); assert.equal(focusedId, 'r1-hcv');
});

test('Search & Command Palette (v4.64): finds registered patients with 0 visits and normalizes Arabic spelling variants', () => {
  const { html, win, ctx } = createDomHarnessForHtml('index.html');
  const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of extScripts) vm.runInContext(read(s), ctx, { filename: s });

  const vi = win.AAHL.visitIntegrity;
  assert.equal(vi.normalizeSearchText('أَحْمَد إِبْراهيم'), 'احمد ابراهيم');
  assert.equal(vi.normalizeSearchText('بدرية علي'), vi.normalizeSearchText('بدريه على'));
  assert.equal(vi.normalizeSearchText('٠١٠٠١٢٣٤٥٦٧'), '01001234567');

  // Seed patient جهاد محمد فؤاد (AAHL-1016) with 0 visits + another patient with a visit
  win.state.patients = [
    { id: 'AAHL-1016', name: 'جهاد محمد فؤاد', age: 38, ageUnit: 'Years', sex: 'Female', phone: '01012345678' },
    { id: 'AAHL-1017', name: 'أحمد إبراهيم', age: 42, ageUnit: 'Years', sex: 'Male', phone: '01122334455' }
  ];
  win.state.visits = [
    { id: 'V-2612-090', patientId: 'AAHL-1017', tests: ['CBC'], results: {}, status: 'pending', createdAt: '2026-12-29T10:00:00.000Z' }
  ];

  // Searching 'جهاد' in Command Palette must return AAHL-1016 even though she has 0 visits
  const jihadHits = plain(vi.buildCommandPaletteItems('جهاد'));
  assert.ok(jihadHits.some(it => it.id === 'patient-AAHL-1016'), 'Command Palette must find registered patient with 0 visits');

  // Searching 'احمد ابراهيم' (without hamza) must find 'أحمد إبراهيم'
  const ahmedHits = plain(vi.buildCommandPaletteItems('احمد ابراهيم'));
  assert.ok(ahmedHits.some(it => it.id === 'visit-V-2612-090'), 'Command Palette must match Arabic names ignoring hamza variants');
});

test('Cloud Sync Tombstone Protection (v4.64): offline ID collision with deleted visit rescues new distinct visit instead of dropping it', () => {
  const { html, win, ctx } = createDomHarnessForHtml('index.html');
  const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of extScripts) vm.runInContext(read(s), ctx, { filename: s });

  const vi = win.AAHL.visitIntegrity;

  // Local device created a brand-new visit V-2612-020 offline with uid 'vis-new-jihad'
  win.state.patients = [
    { uid: 'pat-jihad', id: 'AAHL-1016', name: 'جهاد محمد فؤاد', age: 38, ageUnit: 'Years', sex: 'Female', phone: '' }
  ];
  win.state.visits = [
    {
      uid: 'vis-new-jihad',
      id: 'V-2612-020',
      patientId: 'AAHL-1016',
      tests: ['CBC'],
      results: {},
      status: 'pending',
      createdAt: '2026-12-28T18:00:00.000Z',
      updatedAt: '2026-12-28T18:00:00.000Z'
    }
  ];
  win.state.deletedVisitIds = [];
  win.state.deletedVisitMeta = {};

  // Cloud has a tombstone for V-2612-020 from an OLD deleted visit (different uid: 'vis-old-deleted')
  const cloudData = {
    patients: [
      { uid: 'pat-jihad', id: 'AAHL-1016', name: 'جهاد محمد فؤاد', age: 38, ageUnit: 'Years', sex: 'Female', phone: '' }
    ],
    visits: [
      // Even if a stale copy of the old deleted visit lingered in cloud, it MUST stay deleted
      {
        uid: 'vis-old-deleted',
        id: 'V-2612-020',
        patientId: 'AAHL-1016',
        tests: ['HB'],
        results: {},
        status: 'pending',
        createdAt: '2026-12-25T10:00:00.000Z'
      }
    ],
    deletedVisitIds: ['V-2612-020'],
    deletedVisitMeta: {
      'V-2612-020': { uid: 'vis-old-deleted', deletedAt: '2026-12-26T10:00:00.000Z' }
    },
    settings: { nextVisitSeq: 20, nextPatientSeq: 1016 }
  };

  const res = plain(vi.mergeCloudSnapshotIntoState(cloudData));
  assert.equal(res.merged, true);
  assert.equal(win.state.visits.length, 1, 'New distinct visit must be rescued while old deleted visit stays deleted');
  assert.equal(win.state.visits[0].uid, 'vis-new-jihad', 'Rescued visit must be the brand-new visit');
  assert.notEqual(win.state.visits[0].id, 'V-2612-020', 'Rescued visit must receive a fresh non-tombstoned ID');
  assert.ok(win.state.deletedVisitIds.includes('V-2612-020'), 'Original tombstone must be preserved');
});

test('Calcium Naming/Unit & Per-Test Approval (v4.65): CA/CAION defaults, unit-aware validation, and test-by-test approve/unapprove', () => {
  const { html, win, ctx } = createDomHarnessForHtml('index.html');
  // Seed legacy localStorage catalog with old CA name & old CAION mmol/L unit to verify non-destructive migration
  win.localStorage.setItem('aahl_lis_v2_0_state', JSON.stringify({
    settings: { nextVisitSeq: 10, nextPatientSeq: 1010, doctor: 'Dr. Ahmed' },
    catalog: [
      { code: 'CA', name: 'Total Serum Calcium (Ca²⁺)', dept: 'Clinical Chemistry', type: 'numeric', unit: 'mg/dL', ref: { M:[8.6,10.2], F:[8.6,10.2], C:[8.8,10.8] } },
      { code: 'CAION', name: 'Ionized Calcium', dept: 'Clinical Chemistry', type: 'numeric', unit: 'mmol/L', ref: { M:[1.15,1.32], F:[1.15,1.32], C:[1.15,1.35] } }
    ],
    patients: [
      { id: 'AAHL-1010', name: 'Test Calcium Patient', age: 35, ageUnit: 'Years', sex: 'Female', phone: '' }
    ],
    visits: [
      {
        id: 'V-2612-010',
        patientId: 'AAHL-1010',
        tests: ['CA', 'CAION'],
        results: { CA: '6.2' },
        status: 'review',
        createdAt: '2026-12-29T10:00:00.000Z'
      }
    ]
  }));

  const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of extScripts) vm.runInContext(read(s), ctx, { filename: s });

  const ca = win.state.catalog.find(t => t.code === 'CA');
  const caion = win.state.catalog.find(t => t.code === 'CAION');
  assert.equal(ca.name, 'Total Serum Calcium', 'CA name must have (Ca²⁺) removed');
  assert.equal(caion.unit, 'mg/dL', 'CAION unit must be migrated to mg/dL');
  assert.deepEqual(plain(caion.ref.M), [4.6, 5.3], 'CAION ref range must be updated for mg/dL');

  const vi = win.AAHL.visitIntegrity;
  const v = win.state.visits.find(x => x.id === 'V-2612-010');

  // 1. Cannot approve empty CAION
  assert.equal(vi.toggleApproveSingleTest(v, 'CAION'), false, 'Must block approving an empty test');
  assert.equal(vi.isVisitTestApproved(v, 'CAION'), false);

  // 2. Approve CA individually (1/2) -> visit stays in review
  assert.equal(vi.toggleApproveSingleTest(v, 'CA'), true, 'Must approve completed CA test individually');
  assert.equal(vi.isVisitTestApproved(v, 'CA'), true);
  assert.equal(vi.isVisitTestApproved(v, 'CAION'), false);
  assert.equal(v.status, 'review', 'Partial approval must keep visit in review');
  assert.deepEqual(plain(vi.countVisitApprovedTests(v)), { approved: 1, total: 2, pct: 50 });

  // 3. Enter low CAION in mg/dL (3.8 <= 6.2) and approve CAION -> auto-promotes whole visit to approved!
  v.results.CAION = '3.8';
  assert.equal(vi.toggleApproveSingleTest(v, 'CAION'), true, 'Unit-aware check must allow 3.8 mg/dL <= 6.2 mg/dL');
  assert.equal(v.status, 'approved', 'Approving the final remaining test must auto-approve the visit');
  assert.deepEqual(plain(vi.countVisitApprovedTests(v)), { approved: 2, total: 2, pct: 100 });

  // 4. Un-approve CAION -> demotes visit back to review while keeping CA approved!
  assert.equal(vi.toggleApproveSingleTest(v, 'CAION'), true);
  assert.equal(v.status, 'review');
  assert.equal(vi.isVisitTestApproved(v, 'CA'), true, 'Un-approving one test must keep other approved tests intact');
  assert.equal(vi.isVisitTestApproved(v, 'CAION'), false);
});

test('PC-to-Mobile Concurrent Sync (v4.66): editing different tests on the same visit merges results, notes, and per-test approvals without overwrite', () => {
  const { html, win, ctx } = createDomHarnessForHtml('index.html');
  const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of extScripts) vm.runInContext(read(s), ctx, { filename: s });

  const vi = win.AAHL.visitIntegrity;
  // PC has CA entered & approved at 18:00:05
  win.state.patients = [
    { uid: 'pat-sync-1', id: 'AAHL-1050', name: 'محمود سامي', age: 40, ageUnit: 'Years', sex: 'Male', phone: '' }
  ];
  win.state.visits = [
    {
      uid: 'vis-sync-1',
      id: 'V-2612-050',
      patientId: 'AAHL-1050',
      tests: ['CA', 'CAION'],
      results: { CA: '9.1' },
      approvedTests: { CA: { at: '2026-12-29T18:00:05.000Z', by: 'Dr. PC' } },
      deptNotes: { 'Clinical Chemistry': 'PC verified total calcium' },
      status: 'review',
      createdAt: '2026-12-29T17:55:00.000Z',
      updatedAt: '2026-12-29T18:00:05.000Z'
    }
  ];

  // Mobile entered CAION & approved it at 18:00:10 (newer timestamp, missing CA!)
  const cloudFromMobile = {
    patients: [
      { uid: 'pat-sync-1', id: 'AAHL-1050', name: 'محمود سامي', age: 40, ageUnit: 'Years', sex: 'Male', phone: '' }
    ],
    visits: [
      {
        uid: 'vis-sync-1',
        id: 'V-2612-050',
        patientId: 'AAHL-1050',
        tests: ['CA', 'CAION'],
        results: { CAION: '4.9' },
        approvedTests: { CAION: { at: '2026-12-29T18:00:10.000Z', by: 'Dr. Mobile' } },
        deptNotes: {},
        status: 'review',
        createdAt: '2026-12-29T17:55:00.000Z',
        updatedAt: '2026-12-29T18:00:10.000Z'
      }
    ],
    settings: { nextVisitSeq: 50, nextPatientSeq: 1050 }
  };

  const res = plain(vi.mergeCloudSnapshotIntoState(cloudFromMobile));
  assert.equal(res.merged, true);
  assert.equal(win.state.visits.length, 1);
  const v = win.state.visits[0];
  assert.equal(v.results.CA, '9.1', 'PC result CA must NOT be wiped by newer Mobile update');
  assert.equal(v.results.CAION, '4.9', 'Mobile result CAION must be merged in');
  assert.equal(v.deptNotes['Clinical Chemistry'], 'PC verified total calcium', 'PC clinical note must be preserved');
  assert.ok(v.approvedTests && v.approvedTests.CA && v.approvedTests.CAION, 'Per-test approvals from both PC and Mobile must be preserved');
});

test('CBC Upgrade (v4.67): auto-computes Absolute Differential Counts from Relative %, generates clinical CBC comments & dynamic SVG histograms', () => {
  const { html, win, ctx } = createDomHarnessForHtml('index.html');
  const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of extScripts) vm.runInContext(read(s), ctx, { filename: s });

  const vi = win.AAHL.visitIntegrity;
  const cl = win.AAHL.clinical;

  // 1. Auto-calculation of ANC, ALC, AMC, AEC, ABC, ABAND, ASEG from WBC × Relative %
  const patF = { id: 'AAHL-2001', name: 'ندى محمود', age: 28, ageUnit: 'Years', sex: 'Female', phone: '' };
  win.state.patients.push(patF);
  const vMicro = {
    id: 'V-2612-201',
    patientId: patF.id,
    createdAt: '2026-12-30T10:00:00.000Z',
    tests: ['HB','RBC','HCT','MCV','MCH','MCHC','RDW','PLT','MPV','WBC','NEUT','LYMPH','MONO','EOS','BASO','NRBC','ANC','ALC','AMC','AEC','ABC','BAND','SEG','ABAND','ASEG'],
    results: { HB: '9.4', RBC: '4.1', HCT: '29.5', RDW: '17.2', PLT: '485', MPV: '9.1', WBC: '12.5', NEUT: '78', LYMPH: '15', MONO: '4', EOS: '2', BASO: '1', NRBC: '0', BAND: '8', SEG: '70' },
    status: 'review'
  };
  win.state.visits.push(vMicro);
  vi.runAutoFormulas(vMicro, patF);

  assert.equal(vMicro.results.ANC, '9.75', 'ANC = (12.5 * 78) / 100');
  assert.equal(vMicro.results.ALC, '1.88', 'ALC = (12.5 * 15) / 100');
  assert.equal(vMicro.results.AMC, '0.50', 'AMC = (12.5 * 4) / 100');
  assert.equal(vMicro.results.AEC, '0.25', 'AEC = (12.5 * 2) / 100');
  assert.equal(vMicro.results.ABC, '0.13', 'ABC = (12.5 * 1) / 100');
  assert.equal(vMicro.results.ABAND, '1.00', 'ABAND = (12.5 * 8) / 100');
  assert.equal(vMicro.results.ASEG, '8.75', 'ASEG = (12.5 * 70) / 100');

  // 2. Consultant-grade CBC auto-comment detects microcytic hypochromic anemia + Mentzer + anisocytosis + neutrophilia + left shift + thrombocytosis
  const microComment = vi.generateAutoDeptNote(vMicro, 'Hematology');
  assert.ok(/microcytic hypochromic anemia/i.test(microComment), 'Must identify microcytic hypochromic anemia');
  assert.ok(/Mentzer Index/i.test(microComment), 'Must include Mentzer Index analysis');
  assert.ok(/anisocytosis/i.test(microComment), 'Must flag elevated RDW anisocytosis');
  assert.ok(/neutrophilia/i.test(microComment), 'Must identify absolute neutrophilia');
  assert.ok(/left shift/i.test(microComment), 'Must identify bandemia / left shift');
  assert.ok(/thrombocytosis/i.test(microComment), 'Must identify reactive thrombocytosis');

  // 3. Pancytopenia + Critical severe neutropenia + Severe thrombocytopenia comment
  const vPan = {
    results: { HB: '6.8', RBC: '2.4', HCT: '21.0', MCV: '87.5', MCH: '28.3', MCHC: '32.4', RDW: '13.5', PLT: '32', WBC: '1.6', NEUT: '20', LYMPH: '70', MONO: '8', EOS: '2', BASO: '0' }
  };
  const panComment = cl.generateSmartCbcComment(vPan, { age: 45, ageUnit: 'Years', sex: 'Male' });
  assert.ok(/Pancytopenia Alert/i.test(panComment), 'Must flag Pancytopenia');
  assert.ok(/severe neutropenia/i.test(panComment), 'Must flag critical ANC < 0.5');
  assert.ok(/pseudothrombocytopenia/i.test(panComment), 'Must advise smear check for severe thrombocytopenia');

  // 4. Expressive dynamic SVG Histograms reflect MCV/RDW/WBC/PLT and render on CBC A4 page
  const histHtml = cl.buildCbcHistogramsSvgHTML(vMicro, patF);
  assert.ok(histHtml.includes('WBC Histogram') && histHtml.includes('RBC Histogram') && histHtml.includes('PLT Histogram'), 'Must render all 3 histograms');
  assert.ok(histHtml.includes('Microcytic · Wide RDW'), 'RBC histogram tag must reflect low MCV + wide RDW');
  assert.ok(histHtml.includes('Leukocytosis'), 'WBC histogram tag must reflect high WBC');
  assert.ok(histHtml.includes('High PLT'), 'PLT histogram tag must reflect high PLT');

  const a4 = plain(vi.buildVisitA4PagesHTML(vMicro));
  assert.ok(a4.pagesHTML.includes('cbc-hist-strip'), 'CBC A4 report must embed dynamic CBC Histograms');
  assert.ok(a4.pagesHTML.includes('a4-cbc-diff-tbl') && a4.pagesHTML.includes('>ANC<') && a4.pagesHTML.includes('9.75'), 'CBC A4 report must display Absolute Neutrophils (ANC) side-by-side with Relative Neutrophils');
  assert.ok(a4.pagesHTML.includes('microcytic hypochromic anemia'), 'CBC A4 report must automatically include professional CBC clinical comment');
});

test('Cumulative A4 Comparison Report & Direct Partner Shortcuts (v4.67): compares up to 4 visits side-by-side and exposes direct El-Rahma & Blockchain access', () => {
  const { html, win, ctx } = createDomHarnessForHtml('index.html');
  assert.ok(html.includes('data-open-l2l="elrahma"'), 'Main UI must include direct El-Rahma icon shortcut');
  assert.ok(html.includes('data-open-l2l="blockchain"'), 'Main UI must include direct Blockchain icon shortcut');

  const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of extScripts) vm.runInContext(read(s), ctx, { filename: s });

  assert.equal(typeof win.openL2LPartner, 'function', 'window.openL2LPartner must be exposed for direct partner shortcuts');

  const pat = { id: 'AAHL-2099', name: 'طارق فؤاد حسن', age: 52, ageUnit: 'Years', sex: 'Male', phone: '01099887766' };
  win.state.patients.push(pat);
  const mkV = (id, iso, fbs, hba1c) => ({
    id, patientId: pat.id, createdAt: iso, status: 'approved',
    tests: ['FBS', 'HBA1C'],
    results: { FBS: String(fbs), HBA1C: String(hba1c) }
  });
  win.state.visits.push(
    mkV('V-2601-001', '2026-01-10T09:00:00.000Z', 180, 8.6),
    mkV('V-2604-002', '2026-04-10T09:00:00.000Z', 155, 7.8),
    mkV('V-2607-003', '2026-07-10T09:00:00.000Z', 132, 7.1),
    mkV('V-2610-004', '2026-10-10T09:00:00.000Z', 114, 6.4),
    mkV('V-2612-005', '2026-12-20T09:00:00.000Z', 102, 6.0)
  );

  const cum = plain(win.AAHL.visitIntegrity.buildCumulativeHistoryReportHTML(pat.id));
  assert.equal(cum.visitCount, 4, 'Default cumulative report must pick latest 4 visits');
  assert.equal(cum.rowCount, 2, 'Must include both FBS and HBA1C rows');
  assert.ok(cum.pagesHTML.includes('CUMULATIVE LONGITUDINAL COMPARISON REPORT'), 'Must render Cumulative A4 header');
  assert.ok(cum.pagesHTML.includes('V-2612-005 ★'), 'Newest visit must be marked as Latest ★');
  assert.ok(!cum.pagesHTML.includes('V-2601-001'), 'Oldest 5th visit must be excluded from default 4-visit window');
  assert.ok(cum.pagesHTML.includes('▼'), 'Improving glucose/HbA1c must show downward trend arrows');
});

test('El-Rahma Portal (v4.68): renders headerless/footerless pre-printed letterhead reports and supports interactive page organizer & merging', () => {
  const rEnv = createDomHarnessForHtml('r.html');
  const rExt = [...rEnv.html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of rExt) vm.runInContext(read(s), rEnv.ctx, { filename: `r.html -> ${s}` });
  const rInline = [...rEnv.html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
  rInline.forEach((code, i) => { if(code.trim()) vm.runInContext(code, rEnv.ctx, { filename: `r.html#inline-${i}` }); });

  const lo = rEnv.win.__rhReportLayout;
  assert.ok(lo, 'r.html must expose window.__rhReportLayout controller');
  assert.ok(!rEnv.html.includes('a4-hdr') && !rEnv.html.includes('a4-ftr'), 'r.html must not contain AAHL header/footer classes for pre-printed stationery');

  const sampleVisit = {
    visitId: 'V-2612-888',
    patientName: 'سعيد عبد الله حسن',
    age: '44 Y',
    sex: 'Male',
    date: '2026-12-30',
    rows: [
      { code: 'HB', dept: 'Hematology', name: 'Hemoglobin', result: '13.8', unit: 'g/dL', ref: '13.0 - 17.0', flag: 'N' },
      { code: 'RBC', dept: 'Hematology', name: 'RBC Count', result: '4.7', unit: '10^6/uL', ref: '4.5 - 5.9', flag: 'N' },
      { code: 'WBC', dept: 'Hematology', name: 'WBC Count', result: '7.2', unit: '10^3/uL', ref: '4.0 - 11.0', flag: 'N' },
      { code: 'PLT', dept: 'Hematology', name: 'Platelets', result: '250', unit: '10^3/uL', ref: '150 - 450', flag: 'N' },
      { code: 'ALT', dept: 'Clinical Chemistry', name: 'ALT (GPT)', result: '48', unit: 'U/L', ref: '0 - 41', flag: 'H' },
      { code: 'AST', dept: 'Clinical Chemistry', name: 'AST (GOT)', result: '34', unit: 'U/L', ref: '0 - 40', flag: 'N' },
      { code: 'TSH', dept: 'Hormones', name: 'TSH', result: '2.4', unit: 'uIU/mL', ref: '0.4 - 4.2', flag: 'N' },
      { code: 'UCULT', dept: 'Microbiology', name: 'Urine Culture & Sensitivity', result: 'E. coli', unit: '', ref: '', flag: 'A', microReport: { specimen: 'Urine', organism: 'Escherichia coli', colonyCount: '>100,000 CFU/mL', sensitive: ['Nitrofurantoin'], intermediate: [], resistant: ['Ampicillin'] } }
    ]
  };

  // 1. Unit grouping: 4+ CBC rows collapse into 1 UNIT_CBC, leaving 5 logical units (CBC, ALT, AST, TSH, UCULT)
  const units = lo.buildPortalReportUnits(sampleVisit);
  assert.equal(units.length, 5, 'Must collapse CBC parameters into 1 logical unit');
  assert.equal(units[0].key, 'UNIT_CBC');
  assert.equal(units[0].rows.length, 4);
  assert.equal(units[4].isMicro, true);

  // 2. Default smart preset: CBC (page 1), Micro (page 2), Chemistry + Hormones (page 3) -> 3 pages, NO header/footer
  lo.applyLayoutPreset(units, 'smart');
  const smartHtml = lo.buildVisitReportHTML(sampleVisit, units);
  assert.equal((smartHtml.match(/class="a4-page"/g) || []).length, 3, 'Smart preset must allocate 3 clean pages');
  assert.ok(!smartHtml.includes('a4-hdr') && !smartHtml.includes('a4-ftr'), 'Rendered HTML must have no header or footer');
  assert.ok(smartHtml.includes('--lh-top:35mm;--lh-bottom:22mm'), 'Default pre-printed letterhead safe margins must be applied');

  // 3. Preset: merge-all -> all tests merged into 1 single A4 page
  lo.applyLayoutPreset(units, 'merge-all');
  const mergedHtml = lo.buildVisitReportHTML(sampleVisit, units);
  assert.equal((mergedHtml.match(/class="a4-page"/g) || []).length, 1, 'merge-all preset must put all tests onto 1 page');

  // 4. Preset: one-per-page -> each logical test/unit on its own dedicated page (5 pages)
  lo.applyLayoutPreset(units, 'one-per-page');
  const onePerHtml = lo.buildVisitReportHTML(sampleVisit, units);
  assert.equal((onePerHtml.match(/class="a4-page"/g) || []).length, 5, 'one-per-page preset must create 1 page per test unit');

  // 5. Preset: by-dept -> Hematology (CBC), Clinical Chemistry (ALT+AST), Hormones (TSH), Microbiology (UCULT) = 4 pages
  lo.applyLayoutPreset(units, 'by-dept');
  const deptHtml = lo.buildVisitReportHTML(sampleVisit, units);
  assert.equal((deptHtml.match(/class="a4-page"/g) || []).length, 4, 'by-dept preset must group tests by department');

  // 6. Custom merge + reorder + custom letterhead margins (top=42mm, bottom=28mm) + hide a unit
  lo.setMargins(42, 28);
  assert.deepEqual(plain(lo.getMargins()), { top: 42, bottom: 28 });
  // Put ALT (idx 1) and TSH (idx 3) together on Page 1, CBC (idx 0) on Page 2, hide AST (idx 2), UCULT (idx 4) on Page 2
  units[1].page = 1;
  units[3].page = 1;
  units[0].page = 2;
  units[4].page = 2;
  units[2].hidden = true;
  // Swap order so TSH renders before ALT on Page 1
  const customOrdered = [units[3], units[1], units[0], units[2], units[4]];
  lo.normalizeUnitPages(customOrdered);
  const customHtml = lo.buildVisitReportHTML(sampleVisit, customOrdered);
  assert.equal((customHtml.match(/class="a4-page"/g) || []).length, 2, 'Custom layout must render exactly 2 pages');
  assert.ok(customHtml.includes('--lh-top:42mm;--lh-bottom:28mm'), 'Custom margins must propagate to rendered A4 pages');
  assert.ok(!customHtml.includes('AST (GOT)'), 'Hidden test must be excluded from printed output');
  assert.ok(customHtml.indexOf('TSH') < customHtml.indexOf('ALT (GPT)'), 'Reordered TSH must appear before ALT on Page 1');
});

test('Blockchain Portal (v4.69): EN/AR language toggle converts all icon/button/tab/KPI/list labels and persists preference', () => {
  const bEnv = createDomHarnessForHtml('b.html');
  const bExt = [...bEnv.html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of bExt) vm.runInContext(read(s), bEnv.ctx, { filename: `b.html -> ${s}` });
  const bInline = [...bEnv.html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
  bInline.forEach((code, i) => { if(code.trim()) vm.runInContext(code, bEnv.ctx, { filename: `b.html#inline-${i}` }); });

  const langApi = bEnv.win.__bcPortalLang;
  assert.ok(langApi, 'b.html must expose window.__bcPortalLang');
  assert.equal(langApi.getLang(), 'en', 'Default language must start as English');
  assert.equal(bEnv.elMap.get('btnLangToggle').textContent, '🌐 عربي');
  assert.equal(bEnv.elMap.get('btnRefresh').textContent, '🔄 Refresh');
  assert.equal(bEnv.elMap.get('btnLogout').textContent, '🚪 Sign Out');
  assert.equal(bEnv.elMap.get('tabResLbl').textContent, '🧪 Lab Results');
  assert.equal(bEnv.elMap.get('tabClmLbl').textContent, '💰 Financial Claims');

  // Seed realistic batch + claims data
  langApi.setDataForRender({
    updatedAt: '2026-12-30T14:00:00.000Z',
    batches: [{
      id: 'B1',
      date: 'December 30, 2026',
      dateAr: '30 ديسمبر 2026',
      cases: [{ code: '126126901', labRef: 'LAB-2026-1900', sel: { HBs: true }, val: { HBs: '0.24' }, flagged: false }]
    }],
    claims: [
      { id: 'C1', ref: 'CLM-2026-1230', dateEn: 'December 30, 2026', dateAr: '30 ديسمبر 2026', grandTotal: 1600, paid: true, paidAt: '2026-12-30', cases: [{ code: '126126901' }] },
      { id: 'C2', ref: 'CLM-2026-1231', dateEn: 'December 31, 2026', dateAr: '31 ديسمبر 2026', grandTotal: 800, paid: false, cases: [{ code: '126126902' }] }
    ]
  });
  assert.ok(bEnv.elMap.get('portalKpis').innerHTML.includes('Ready Cases') && bEnv.elMap.get('portalKpis').innerHTML.includes('EGP'));
  assert.ok(bEnv.elMap.get('resList').innerHTML.includes('Print / Download PDF') && bEnv.elMap.get('resList').innerHTML.includes('Batch:'));
  assert.ok(bEnv.elMap.get('clmList').innerHTML.includes('✅ Paid') && bEnv.elMap.get('clmList').innerHTML.includes('⏳ Unpaid'));

  // Switch EN -> AR
  langApi.toggleLang();
  assert.equal(langApi.getLang(), 'ar', 'Toggle must switch to Arabic');
  assert.equal(bEnv.win.localStorage.getItem('bc_portal_lang_v1'), 'ar', 'Arabic choice must persist in localStorage');
  assert.equal(bEnv.win.document.documentElement.lang, 'ar');
  assert.equal(bEnv.win.document.documentElement.dir, 'rtl');
  assert.equal(bEnv.elMap.get('btnLangToggle').textContent, '🌐 English');
  assert.equal(bEnv.elMap.get('btnLoginLangToggle').textContent, '🌐 English');
  assert.equal(bEnv.elMap.get('btnRefresh').textContent, '🔄 تحديث');
  assert.equal(bEnv.elMap.get('btnLogout').textContent, '🚪 تسجيل الخروج');
  assert.equal(bEnv.elMap.get('tabResLbl').textContent, '🧪 نتائج التحاليل');
  assert.equal(bEnv.elMap.get('tabClmLbl').textContent, '💰 المطالبات المالية');
  assert.equal(bEnv.elMap.get('btnPrintNow').textContent, '🖨️ طباعة / تحميل PDF');
  assert.equal(bEnv.elMap.get('btnClosePrev').textContent, '↩️ رجوع للبوابة');
  assert.ok(bEnv.elMap.get('portalKpis').innerHTML.includes('الحالات الجاهزة') && bEnv.elMap.get('portalKpis').innerHTML.includes('ج.م'));
  assert.ok(bEnv.elMap.get('resList').innerHTML.includes('دفعة:') && bEnv.elMap.get('resList').innerHTML.includes('طباعة / تحميل PDF'));
  assert.ok(bEnv.elMap.get('clmList').innerHTML.includes('✅ تم السداد') && bEnv.elMap.get('clmList').innerHTML.includes('⏳ غير مسددة'));

  // Switch AR -> EN back
  langApi.toggleLang();
  assert.equal(langApi.getLang(), 'en', 'Second toggle must switch back to English');
  assert.equal(bEnv.win.localStorage.getItem('bc_portal_lang_v1'), 'en');
  assert.equal(bEnv.win.document.documentElement.lang, 'en');
  assert.equal(bEnv.win.document.documentElement.dir, 'ltr');
  assert.equal(bEnv.elMap.get('btnRefresh').textContent, '🔄 Refresh');
  assert.equal(bEnv.elMap.get('tabResLbl').textContent, '🧪 Lab Results');
  assert.ok(bEnv.elMap.get('portalKpis').innerHTML.includes('Balance Due'));
});

test('CBC Side-by-Side Differential (v4.70): places Absolute counts next to Relative % with independent flags, supports legacy CBC and standalone ANC', () => {
  const { html, win, ctx } = createDomHarnessForHtml('index.html');
  const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of extScripts) vm.runInContext(read(s), ctx, { filename: s });

  const vi = win.AAHL.visitIntegrity;
  const pat = { id: 'AAHL-3001', name: 'شيماء صالح السيد', age: 37, ageUnit: 'Years', sex: 'Female', phone: '' };
  win.state.patients.push(pat);

  // 1. Full 21-param CBC matching real case: Neutrophils 70.3% (Normal) alongside ANC 8.31 (High +), Eosinophils 0.3% (Low -) alongside AEC 0.04 (Normal)
  const vFull = {
    id: 'V-2612-701',
    patientId: pat.id,
    createdAt: '2026-12-31T09:00:00.000Z',
    status: 'review',
    tests: ['HB','RBC','HCT','MCV','MCH','MCHC','RDW','PLT','MPV','WBC','NEUT','LYMPH','MONO','EOS','BASO','NRBC','ANC','ALC','AMC','AEC','ABC'],
    results: { HB:'12.8', RBC:'5.08', HCT:'39.3', MCV:'77.4', MCH:'25.2', MCHC:'32.6', RDW:'16.8', PLT:'345', MPV:'11.3', WBC:'11.82', NEUT:'70.3', LYMPH:'22.3', MONO:'6.7', EOS:'0.3', BASO:'0.4', NRBC:'0.1' }
  };
  win.state.visits.push(vFull);
  vi.runAutoFormulas(vFull, pat);

  const a4Full = plain(vi.buildVisitA4PagesHTML(vFull));
  const pHtml = a4Full.pagesHTML;
  assert.ok(pHtml.includes('a4-cbc-diff-tbl'), 'Must render dedicated side-by-side differential table');
  assert.ok(pHtml.includes('RELATIVE (%)') && pHtml.includes('ABSOLUTE (×10³/µL)'), 'Must display grouped RELATIVE (%) and ABSOLUTE (×10³/µL) headers side-by-side');
  assert.ok(!pHtml.includes('ABSOLUTE DIFFERENTIAL COUNTS'), 'Must NOT stack a separate vertical Absolute Differential Counts section below');
  assert.ok(!pHtml.includes('Neutrophils (Relative / Absolute)'), 'Must strip redundant (Relative / Absolute) suffix in side-by-side mode');

  // Verify Neutrophils row contains BOTH 70.3% (Normal) and ANC 8.31 (High +) on the exact same <tr>
  const neutRowMatch = pHtml.match(/<tr>\s*<td class="diff-param-cell"><span class="a4-t-name">Neutrophils<\/span><span class="diff-abs-code">ANC<\/span><\/td>[\s\S]*?<\/tr>/);
  assert.ok(neutRowMatch, 'Must render unified Neutrophils + ANC row');
  assert.ok(neutRowMatch[0].includes('70.3') && neutRowMatch[0].includes('Normal'), 'Neutrophils relative side must show 70.3% Normal');
  assert.ok(neutRowMatch[0].includes('8.31') && neutRowMatch[0].includes('High +'), 'Neutrophils absolute side must independently flag 8.31 High +');

  // Verify Eosinophils row shows 0.3% Low - next to AEC 0.04 Normal
  const eosRowMatch = pHtml.match(/<tr>\s*<td class="diff-param-cell"><span class="a4-t-name">Eosinophils<\/span><span class="diff-abs-code">AEC<\/span><\/td>[\s\S]*?<\/tr>/);
  assert.ok(eosRowMatch, 'Must render unified Eosinophils + AEC row');
  assert.ok(eosRowMatch[0].includes('0.3') && eosRowMatch[0].includes('Low -'), 'Eosinophils relative side must show 0.3% Low -');
  assert.ok(eosRowMatch[0].includes('0.04') && eosRowMatch[0].includes('Normal'), 'Eosinophils absolute side must show 0.04 Normal');

  // 2. Legacy 16-param CBC (without ANC..ABC in visit.tests) still renders side-by-side with auto-computed absolute counts
  const vLegacy = {
    id: 'V-2612-702',
    patientId: pat.id,
    createdAt: '2026-12-31T09:30:00.000Z',
    status: 'approved',
    tests: ['HB','RBC','HCT','MCV','MCH','MCHC','RDW','PLT','MPV','WBC','NEUT','LYMPH','MONO','EOS','BASO'],
    results: { HB:'13.0', RBC:'4.6', HCT:'39.0', MCV:'84.8', MCH:'28.3', MCHC:'33.3', RDW:'13.0', PLT:'240', MPV:'9.5', WBC:'10.0', NEUT:'60', LYMPH:'30', MONO:'6', EOS:'3', BASO:'1' }
  };
  win.state.visits.push(vLegacy);
  const a4Legacy = plain(vi.buildVisitA4PagesHTML(vLegacy));
  assert.ok(a4Legacy.pagesHTML.includes('a4-cbc-diff-tbl'), 'Legacy CBC must also render side-by-side differential table');
  assert.ok(a4Legacy.pagesHTML.includes('6.00') && a4Legacy.pagesHTML.includes('3.00'), 'Legacy CBC must auto-compute absolute counts (6.00 & 3.00) in Absolute column');

  // 3. Standalone ANC (without full CBC differential) renders as a regular row
  const vSoloAnc = {
    id: 'V-2612-703',
    patientId: pat.id,
    createdAt: '2026-12-31T10:00:00.000Z',
    status: 'approved',
    tests: ['ANC'],
    results: { ANC: '0.45' }
  };
  win.state.visits.push(vSoloAnc);
  const a4Solo = plain(vi.buildVisitA4PagesHTML(vSoloAnc));
  assert.ok(!a4Solo.pagesHTML.includes('a4-cbc-diff-tbl'), 'Standalone ANC must NOT activate full side-by-side differential table');
  assert.ok(a4Solo.pagesHTML.includes('Absolute Neutrophils Count (ANC)') && a4Solo.pagesHTML.includes('CRITICAL !'), 'Standalone ANC must render normally with CRITICAL flag');

  // 4. Regression (v4.71): 20-param CBC missing NRBC (or 25-param CBC with Band/Seg + stale split reportLayout) MUST stay on 1 single CBC page and NEVER spill BASO/ANC..ABC onto a 2nd page
  const vNoNrbc = {
    id: 'V-2612-704',
    patientId: pat.id,
    createdAt: '2026-12-31T10:15:00.000Z',
    status: 'review',
    tests: ['HB','RBC','HCT','MCV','MCH','MCHC','RDW','PLT','MPV','WBC','NEUT','LYMPH','MONO','EOS','BASO','ANC','ALC','AMC','AEC','ABC','BAND','SEG','ABAND','ASEG'],
    results: { HB:'12.8', RBC:'5.08', HCT:'39.3', MCV:'77.4', MCH:'25.2', MCHC:'32.6', RDW:'16.8', PLT:'345', MPV:'11.3', WBC:'11.82', NEUT:'70.3', LYMPH:'22.3', MONO:'6.7', EOS:'0.3', BASO:'0.4', BAND:'4', SEG:'66.3' },
    reportLayout: {
      order: ['HB','RBC','HCT','MCV','MCH','MCHC','RDW','PLT','MPV','WBC','NEUT','LYMPH','MONO','EOS','BASO','ANC','ALC','AMC','AEC','ABC'],
      pages: { HB:4, RBC:4, HCT:4, MCV:4, MCH:4, MCHC:4, RDW:4, PLT:4, MPV:4, WBC:4, NEUT:4, LYMPH:4, MONO:4, EOS:4, BASO:5, ANC:5, ALC:5, AMC:5, AEC:5, ABC:5 }
    }
  };
  win.state.visits.push(vNoNrbc);
  vi.runAutoFormulas(vNoNrbc, pat);
  const a4NoNrbc = plain(vi.buildVisitA4PagesHTML(vNoNrbc));
  assert.equal(a4NoNrbc.totalPages, 1, 'CBC without NRBC (+ Band/Seg + stale split layout) MUST collapse into 1 single A4 page');
  assert.equal((a4NoNrbc.pagesHTML.match(/class="a4-page"/g) || []).length, 1, 'Must render strictly 1 .a4-page for the entire CBC');
  assert.ok(a4NoNrbc.pagesHTML.includes('>ABC<') && a4NoNrbc.pagesHTML.includes('0.4') && a4NoNrbc.pagesHTML.includes('>ABAND<'), 'Basophils/ABC and Band/ABAND must all appear inside the same single CBC page');
});

test('High-Volume Scale Engine (v4.72): Per-Record IndexedDB v2 diff writes, localStorage auto-guard, local archive + on-demand search, and 90-day active window pull', async () => {
  // Lightweight in-memory IndexedDB mock supporting objectStores, keyPath, put/get/getAll/delete
  const idbStores = new Map();
  const mockIdb = {
    open(_name, _ver) {
      const req = { result: null, onupgradeneeded: null, onsuccess: null, onerror: null };
      const db = {
        objectStoreNames: { contains: (s) => idbStores.has(s) },
        createObjectStore(s, opts) {
          const storeObj = { keyPath: opts && opts.keyPath ? opts.keyPath : null, map: new Map() };
          idbStores.set(s, storeObj);
          return { createIndex() {} };
        },
        transaction(names) {
          const tx = {
            oncomplete: null, onerror: null, onabort: null,
            objectStore(sName) {
              const st = idbStores.get(sName);
              return {
                put(val, explicitKey) {
                  const k = st.keyPath ? String(val[st.keyPath]) : String(explicitKey);
                  st.map.set(k, JSON.parse(JSON.stringify(val)));
                  const r = { result: k, onsuccess: null, onerror: null };
                  queueMicrotask(() => r.onsuccess && r.onsuccess());
                  return r;
                },
                delete(k) {
                  st.map.delete(String(k));
                  const r = { result: undefined, onsuccess: null, onerror: null };
                  queueMicrotask(() => r.onsuccess && r.onsuccess());
                  return r;
                },
                get(k) {
                  const val = st.map.has(String(k)) ? JSON.parse(JSON.stringify(st.map.get(String(k)))) : undefined;
                  const r = { result: val, onsuccess: null, onerror: null };
                  queueMicrotask(() => r.onsuccess && r.onsuccess());
                  return r;
                },
                getAll() {
                  const arr = Array.from(st.map.values()).map(v => JSON.parse(JSON.stringify(v)));
                  const r = { result: arr, onsuccess: null, onerror: null };
                  queueMicrotask(() => r.onsuccess && r.onsuccess());
                  return r;
                }
              };
            }
          };
          queueMicrotask(() => tx.oncomplete && tx.oncomplete());
          return tx;
        }
      };
      req.result = db;
      queueMicrotask(() => {
        if (req.onupgradeneeded) req.onupgradeneeded({ target: req });
        if (req.onsuccess) req.onsuccess({ target: req });
      });
      return req;
    }
  };

  const fetchLog = [];
  const { html, win, ctx } = createDomHarnessForHtml('index.html');
  win.indexedDB = ctx.indexedDB = mockIdb;
  const mockFetch = async (url, init) => {
    fetchLog.push({ url: String(url), method: (init && init.method) || 'GET', body: init && init.body ? String(init.body) : '' });
    if (String(url).includes(':runQuery')) {
      return { ok: true, status: 200, json: async () => [] };
    }
    if (String(url).includes('/meta/config')) {
      return { ok: true, status: 200, json: async () => ({ fields: {} }) };
    }
    return { ok: true, status: 200, json: async () => ({ documents: [] }) };
  };
  win.fetch = ctx.fetch = mockFetch;
  const extScripts = [...html.matchAll(/<script\s+[^>]*src="([^"]+)"[^>]*>/g)]
    .map(m => m[1].split('?')[0])
    .filter(s => !s.startsWith('http'));
  for(const s of extScripts) vm.runInContext(read(s), ctx, { filename: s });
  // Ensure our mockFetch stays wrapped cleanly after cloud-auth installs its interceptor
  const se = win.AAHL.scaleEngine;
  const ss = win.AAHL.scaleStorage;
  assert.ok(se && ss, 'AAHL.scaleEngine and AAHL.scaleStorage must be registered');

  // 1. Per-Record IndexedDB v2 dirty-diff writes: editing 1 visit writes ONLY 1 visit
  win.state.patients = [];
  win.state.visits = [];
  const nowMs = Date.now();
  const patArch = { id: 'P-ARCH-1', name: 'أحمد محمود الأرشيف', phone: '01099887766', age: 45, ageUnit: 'Y', sex: 'M', createdAt: new Date(nowMs - 200 * 86400000).toISOString() };
  const patLive = { id: 'P-LIVE-1', name: 'منى سالم الحديثة', phone: '01011223344', age: 30, ageUnit: 'Y', sex: 'F', createdAt: new Date(nowMs - 3 * 86400000).toISOString() };
  win.state.patients.push(patArch, patLive);

  const vOldPaid = {
    id: 'V-OLD-PAID', patientId: patArch.id, createdAt: new Date(nowMs - 150 * 86400000).toISOString(),
    updatedAt: new Date(nowMs - 150 * 86400000).toISOString(), status: 'approved', net: 200, paid: 200, tests: ['FBS'], results: { FBS: '95' }
  };
  const vOldDue = {
    id: 'V-OLD-DUE', patientId: patArch.id, createdAt: new Date(nowMs - 150 * 86400000).toISOString(),
    updatedAt: new Date(nowMs - 150 * 86400000).toISOString(), status: 'approved', net: 200, paid: 50, tests: ['FBS'], results: { FBS: '110' }
  };
  const vRecent = {
    id: 'V-RECENT-1', patientId: patLive.id, createdAt: new Date(nowMs - 3 * 86400000).toISOString(),
    updatedAt: new Date(nowMs - 3 * 86400000).toISOString(), status: 'approved', net: 150, paid: 150, tests: ['FBS'], results: { FBS: '88' }
  };
  win.state.visits.push(vRecent, vOldPaid, vOldDue);

  ss.resetFingerprints();
  const w1 = plain(await ss.putStateIncremental(win.state));
  assert.equal(w1.wroteVisits, 3, 'Initial per-record write must store all 3 visits');
  assert.equal(w1.wrotePatients, 2, 'Initial per-record write must store both patients');

  // Edit 1 digit inside 1 visit result -> only 1 visit should be written!
  vRecent.results.FBS = '89';
  const w2 = plain(await ss.putStateIncremental(win.state));
  assert.equal(w2.wroteVisits, 1, 'Editing 1 digit in 1 visit must write strictly 1 visit to IndexedDB');
  assert.equal(w2.wrotePatients, 0, 'Unchanged patients must NOT be rewritten');
  assert.equal(w2.deletedVisits, 0, 'No visits deleted');

  // 2. Unified Offline/Local Archiving: archives ONLY approved & paid visits older than 90d, preserves unpaid & recent
  win.state.settings.fbProject = ''; // Force 100% offline / local commercial mode
  const archivedCount = await se.archiveOldMonthsToCloud(true, { olderThanDays: 90 });
  assert.equal(archivedCount, 1, 'Exactly 1 old approved+paid visit must be archived locally');
  assert.ok(!win.state.visits.some(v => v.id === 'V-OLD-PAID'), 'Archived visit must be removed from hot active visits');
  assert.ok(win.state.visits.some(v => v.id === 'V-OLD-DUE'), 'Unpaid old visit must NEVER be archived');
  assert.ok(win.state.visits.some(v => v.id === 'V-RECENT-1'), 'Recent visit must remain in active visits');

  const archMonths = plain(await ss.listArchiveMonths());
  assert.equal(archMonths.length, 1, 'Local IndexedDB archive must contain 1 archived month');
  assert.equal(archMonths[0].count, 1, 'Archived month must hold 1 visit');

  // 3. On-Demand Archive Search restores archived visit cleanly offline
  const searchRes = plain(await se.searchArchiveAndCloudHistory('الارشيف'));
  assert.equal(searchRes.foundVisits, 1, 'On-demand archive search must find the archived Arabic patient with alef normalization');
  assert.ok(searchRes.sources.includes('IndexedDB'), 'Source must report IndexedDB');
  const restoredV = win.state.visits.find(v => v.id === 'V-OLD-PAID');
  assert.ok(restoredV && restoredV._fromArchive === true, 'Restored visit must be merged back with _fromArchive tag');

  // 4. Smart localStorage Auto-Guard switches cleanly to idbPrimary mode above LS_HOT_VISIT_CAP (400)
  for (let i = 0; i < 405; i++) {
    win.state.visits.push({
      id: `V-BULK-${i}`, patientId: patLive.id, createdAt: new Date(nowMs - i * 3600000).toISOString(),
      status: 'pending', net: 100, paid: 0, tests: ['FBS'], results: {}
    });
  }
  se.saveState(true);
  const lsManifest = JSON.parse(win.localStorage.getItem('aahl_lis_v2_0_state'));
  assert.equal(lsManifest.idbPrimary, true, 'Above 400 visits, localStorage must degrade cleanly to compact idbPrimary manifest');
  assert.equal(lsManifest.visitsCount, win.state.visits.length, 'Manifest must record accurate visits count');
  assert.equal(win.localStorage.getItem('aahl_idb_primary_v2'), '1', 'aahl_idb_primary_v2 flag must be set');

  // 5. Smart 90-day Active Window Loading on Firestore Pull
  win.state.settings.fbProject = 'aahl-lab';
  win.state.settings.activeWindowDays = 90;
  fetchLog.length = 0;
  await se.pullCollectionsFromFirebase(false);
  const visitsWindowQuery = fetchLog.find(x => x.url.includes(':runQuery') && x.body.includes('"collectionId":"visits"') && x.body.includes('GREATER_THAN_OR_EQUAL'));
  const patientsFullQuery = fetchLog.find(x => x.url.includes('/patients?pageSize='));
  assert.ok(visitsWindowQuery, 'Non-forced Firestore pull with activeWindowDays=90 must query visits with updatedAt >= 90d window');
  assert.ok(patientsFullQuery, 'Patients directory must remain complete for search & duplicate detection');
});









