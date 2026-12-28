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

test('catalog.js has 302 unique tests, valid bundles, and valid analyzer code map', () => {
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(read('catalog.js'), ctx);
  const cat = ctx.window.AAHL_DEFAULT_CATALOG;
  assert.equal(cat.length, 302);
  const codeSet = new Set(cat.map(t => t.code));
  assert.equal(codeSet.size, 302, 'Duplicate test codes found in catalog.js');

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
    confirm: () => false, alert: () => {}, prompt: () => null, print: () => {},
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
  assert.equal(Number(elMap.get('scStatTests').textContent), 302, 'Command Center must populate 302 catalog tests');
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

  assert.ok(coreJs.includes('pullCollectionsFromFirebase(!silent || !mainCloudPullDone)'), 'First pull per session must always be a full pull so clock skew cannot hide PC work on mobile');
  assert.ok(coreJs.includes('30 * 60 * 1000'), 'Incremental pull must use 30-minute overlap against device clock skew');
  assert.ok(coreJs.includes('🔒 Auth Required'), 'pullFromFirebase/syncWithFirebase must surface 401/403 Auth Required instead of pretending to be Offline');
});

test('All 35 catalog formula codes are registered in Command Center DEFAULT_FORMULAS and scRunCustomFormulas computes accurately', () => {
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
  assert.equal(catFormulas.length, 35, `Expected 35 catalog formula codes, got ${catFormulas.length}`);
  for(const code of catFormulas){
    assert.ok(ccSrc.includes(`target:'${code}'`), `DEFAULT_FORMULAS missing catalog formula ${code}`);
  }
  assert.equal(Number(elMap.get('scStatFormulas').textContent), 35, 'Command Center formula count must show all 35 formulas');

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

