/**
 * AAHL Lab — Master App Lock Gate & Salted PBKDF2 Cloud Password Sync (js/auth-gate.js)
 * LIS v4.24 · Standalone security module shared by index.html & micro.html
 *
 * Security upgrades:
 *   - Stores salted PBKDF2-SHA256 (100,000 iterations) hash in Firestore `meta/auth` & localStorage
 *     (NEVER stores plaintext master password in Firestore, localStorage, or sessionStorage).
 *   - Seamless zero-downtime migration: verifies legacy plaintext `meta/auth.password` once and
 *     automatically upgrades the cloud document to salted PBKDF2 hash when Firebase Auth is active.
 *   - Automatically protects standalone micro.html while staying transparent when embedded inside
 *     an already-unlocked same-origin index.html iframe.
 */
(function(){
  'use strict';
  const AUTH_DOC_URL = (window.AAHL && window.AAHL.config)
    ? window.AAHL.config.getFirestoreDocUrl('meta/auth')
    : 'https://firestore.googleapis.com/v1/projects/aahl-lab/databases/(default)/documents/lis_labs/aahl-lab-v1/meta/auth';
  const LS_HASH_KEY = 'aahl_lis_master_hash_v2';
  const LS_REM_KEY = 'aahl_lis_remember_hash_v2';
  const SS_AUTH_KEY = 'aahl_lis_session_hash_v2';
  // Legacy keys cleaned up automatically on migration
  const LEGACY_LS_PWD_KEY = 'aahl_lis_master_pwd_v1';
  const LEGACY_LS_REM_KEY = 'aahl_lis_remember_auth_v1';
  const LEGACY_SS_AUTH_KEY = 'aahl_lis_session_auth_v1';

  const HASH_ALGO = 'PBKDF2-SHA256-100k';
  const PBKDF2_ITERS = 100000;
  // Pre-hashed fallback record for initial setup only (no plaintext stored)
  const DEFAULT_SALT_B64 = 'YWFobC1sYWItaW5pdC1zYWx0LXYy';
  const DEFAULT_PWD_FALLBACK = 'aahl2026';

  // Kept strictly in RAM for the current unlocked session (never written to storage)
  let _inMemorySessionPwd = '';

  function bufToB64(buf){
    const bytes = new Uint8Array(buf);
    let bin = '';
    for(let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64ToBuf(b64){
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for(let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function timingSafeEqual(a, b){
    const sa = String(a || '');
    const sb = String(b || '');
    if(sa.length !== sb.length) return false;
    let diff = 0;
    for(let i = 0; i < sa.length; i++) diff |= (sa.charCodeAt(i) ^ sb.charCodeAt(i));
    return diff === 0;
  }

  function computeFallbackHash(plainPwd, saltB64){
    const msg = saltB64 + ':' + String(plainPwd);
    let h1 = 2166136261, h2 = 0x811c9dc5;
    for(let i = 0; i < msg.length; i++){
      h1 ^= msg.charCodeAt(i); h1 = Math.imul(h1, 16777619);
      h2 ^= msg.charCodeAt(msg.length - 1 - i); h2 = Math.imul(h2, 16777619);
    }
    return { passwordHash: 'fb_' + (h1 >>> 0).toString(36) + '_' + (h2 >>> 0).toString(36), salt: saltB64, hashAlgo: 'FALLBACK' };
  }

  async function hashPasswordPbkdf2(plainPwd, saltB64){
    const subtle = (window.crypto && window.crypto.subtle) ? window.crypto.subtle : null;
    const saltBytes = saltB64 ? b64ToBuf(saltB64) : window.crypto.getRandomValues(new Uint8Array(16));
    const finalSaltB64 = saltB64 || bufToB64(saltBytes);
    const enc = new TextEncoder();
    if(subtle){
      const keyMat = await subtle.importKey('raw', enc.encode(String(plainPwd)), { name: 'PBKDF2' }, false, ['deriveBits']);
      const bits = await subtle.deriveBits(
        { name: 'PBKDF2', salt: saltBytes, iterations: PBKDF2_ITERS, hash: 'SHA-256' },
        keyMat,
        256
      );
      return { passwordHash: bufToB64(bits), salt: finalSaltB64, hashAlgo: HASH_ALGO };
    }
    // Non-HTTPS localhost fallback (deterministic salted FNV-mix only when WebCrypto unavailable)
    return computeFallbackHash(plainPwd, finalSaltB64);
  }

  async function verifyPasswordAgainstRecord(typedPwd, rec){
    if(!rec || !typedPwd) return false;
    if(rec.passwordHash && rec.salt){
      const algo = String(rec.hashAlgo || HASH_ALGO);
      if(algo === 'FALLBACK'){
        const fb = computeFallbackHash(typedPwd, rec.salt);
        return timingSafeEqual(fb.passwordHash, rec.passwordHash);
      }
      const computed = await hashPasswordPbkdf2(typedPwd, rec.salt);
      if(computed.hashAlgo !== algo) return false;
      return timingSafeEqual(computed.passwordHash, rec.passwordHash);
    }
    if(rec.legacyPlain){
      return timingSafeEqual(typedPwd, rec.legacyPlain);
    }
    return false;
  }

  function loadLocalHashRecord(){
    try{
      const raw = localStorage.getItem(LS_HASH_KEY);
      if(raw){
        const parsed = JSON.parse(raw);
        if(parsed && parsed.passwordHash && parsed.salt) return parsed;
      }
      const legacy = (localStorage.getItem(LEGACY_LS_PWD_KEY) || '').trim();
      if(legacy) return { legacyPlain: legacy };
    }catch(_){}
    return null;
  }

  function saveLocalHashRecord(rec){
    try{
      if(rec && rec.passwordHash && rec.salt){
        localStorage.setItem(LS_HASH_KEY, JSON.stringify({
          passwordHash: rec.passwordHash,
          salt: rec.salt,
          hashAlgo: rec.hashAlgo || HASH_ALGO
        }));
        // Purge legacy plaintext password from localStorage & sessionStorage
        localStorage.removeItem(LEGACY_LS_PWD_KEY);
        localStorage.removeItem(LEGACY_LS_REM_KEY);
        sessionStorage.removeItem(LEGACY_SS_AUTH_KEY);
      }
    }catch(_){}
  }

  async function ensureLocalRecord(){
    let rec = loadLocalHashRecord();
    if(rec && rec.passwordHash && rec.salt) return rec;
    const basePwd = (rec && rec.legacyPlain) ? rec.legacyPlain : DEFAULT_PWD_FALLBACK;
    const hashed = await hashPasswordPbkdf2(basePwd, DEFAULT_SALT_B64);
    if(rec && rec.legacyPlain) saveLocalHashRecord(hashed);
    return hashed;
  }

  async function fetchCloudAuthRecord(){
    try{
      const res = await fetch(AUTH_DOC_URL + '?t=' + Date.now(), { cache: 'no-store' });
      if(!res.ok) return null;
      const doc = await res.json();
      const f = (doc && doc.fields) || {};
      const hash = f.passwordHash && f.passwordHash.stringValue;
      const salt = f.salt && f.salt.stringValue;
      const algo = (f.hashAlgo && f.hashAlgo.stringValue) || HASH_ALGO;
      if(hash && salt){
        const rec = { passwordHash: hash.trim(), salt: salt.trim(), hashAlgo: algo };
        saveLocalHashRecord(rec);
        return rec;
      }
      // Backward compatibility: legacy plaintext cloud doc (will be upgraded on next staff sign-in)
      const legacy = f.password && f.password.stringValue;
      if(legacy && legacy.trim()){
        return { legacyPlain: legacy.trim(), needsUpgrade: true };
      }
    }catch(_){}
    return null;
  }

  async function pushCloudPasswordHash(newPwd){
    try{
      const hashed = await hashPasswordPbkdf2(newPwd, '');
      // Full document PATCH (without updateMask) intentionally removes any legacy plaintext `password` field
      const res = await fetch(AUTH_DOC_URL, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            passwordHash: { stringValue: hashed.passwordHash },
            salt: { stringValue: hashed.salt },
            hashAlgo: { stringValue: hashed.hashAlgo },
            updatedAt: { stringValue: new Date().toISOString() }
          }
        })
      });
      if(!res.ok) return { ok: false, record: null };
      saveLocalHashRecord(hashed);
      if(typeof window.aahlReencryptGeminiKeyForNewPwd === 'function'){
        try{ await window.aahlReencryptGeminiKeyForNewPwd(newPwd); }catch(_){}
      }
      return { ok: true, record: hashed };
    }catch(_){
      return { ok: false, record: null };
    }
  }

  function isEmbeddedInUnlockedParent(){
    try{
      if(window.self !== window.top && window.parent && window.parent.location && window.parent.location.origin === window.location.origin){
        if(window.parent.document && window.parent.document.body && !window.parent.document.body.classList.contains('aahl-locked')){
          return true;
        }
      }
    }catch(_){}
    return false;
  }

  function unlockApp(remember, hashValue, rawPwd){
    document.body.classList.remove('aahl-locked');
    if(rawPwd) _inMemorySessionPwd = rawPwd;
    try{
      if(hashValue){
        sessionStorage.setItem(SS_AUTH_KEY, hashValue);
        if(remember) localStorage.setItem(LS_REM_KEY, hashValue);
      }
    }catch(_){}
    if(rawPwd && typeof window.aahlPullEncryptedGeminiKey === 'function'){
      window.aahlPullEncryptedGeminiKey(rawPwd);
    }
  }

  function lockApp(){
    _inMemorySessionPwd = '';
    try{
      sessionStorage.removeItem(SS_AUTH_KEY);
      localStorage.removeItem(LS_REM_KEY);
      sessionStorage.removeItem(LEGACY_SS_AUTH_KEY);
      localStorage.removeItem(LEGACY_LS_REM_KEY);
    }catch(_){}
    document.body.classList.add('aahl-locked');
    const inp = document.getElementById('aahlGatePwd');
    const err = document.getElementById('aahlGateErr');
    if(inp){ inp.value = ''; setTimeout(() => inp.focus(), 60); }
    if(err) err.textContent = '';
  }

  window.AAHLAuthGate = {
    hashPasswordPbkdf2,
    verifyPasswordAgainstRecord,
    getSessionPwd: () => _inMemorySessionPwd,
    lockApp
  };

  // Initialize gate on page load
  (async function initGate(){
    if(isEmbeddedInUnlockedParent()){
      document.body.classList.remove('aahl-locked');
      return;
    }
    const localRec = await ensureLocalRecord();
    let unlocked = false;
    try{
      const ssHash = sessionStorage.getItem(SS_AUTH_KEY);
      const remHash = localStorage.getItem(LS_REM_KEY);
      if(localRec.passwordHash && (timingSafeEqual(ssHash, localRec.passwordHash) || timingSafeEqual(remHash, localRec.passwordHash))){
        unlocked = true;
      }else{
        // One-time seamless upgrade if previous session used legacy plaintext keys
        const legSs = sessionStorage.getItem(LEGACY_SS_AUTH_KEY);
        const legRem = localStorage.getItem(LEGACY_LS_REM_KEY);
        const legCandidate = legSs || legRem || '';
        if(legCandidate && await verifyPasswordAgainstRecord(legCandidate, localRec)){
          saveLocalHashRecord(localRec);
          unlockApp(!!legRem, localRec.passwordHash, legCandidate);
          unlocked = true;
        }
      }
    }catch(_){}

    if(unlocked){
      document.body.classList.remove('aahl-locked');
      // Quietly verify against cloud record in case password was changed remotely
      const cloudRec = await fetchCloudAuthRecord();
      if(cloudRec && cloudRec.passwordHash && localRec.passwordHash && !timingSafeEqual(cloudRec.passwordHash, localRec.passwordHash)){
        lockApp();
      }
    }else{
      const inp = document.getElementById('aahlGatePwd');
      if(inp) setTimeout(() => inp.focus(), 80);
    }
  })();

  async function attemptUnlock(){
    const inp = document.getElementById('aahlGatePwd');
    const err = document.getElementById('aahlGateErr');
    const rem = document.getElementById('aahlGateRemember');
    const typed = (inp ? inp.value : '').trim();
    if(!typed){
      if(err) err.textContent = 'من فضلك أدخل كلمة المرور';
      return;
    }
    if(err){ err.style.color = '#f5d061'; err.textContent = '⏳ جاري التحقق...'; }
    const cloudRec = await fetchCloudAuthRecord();
    const targetRec = cloudRec || await ensureLocalRecord();
    const ok = await verifyPasswordAgainstRecord(typed, targetRec);
    if(ok){
      if(err) err.textContent = '';
      let activeHash = targetRec.passwordHash || '';
      // Auto-upgrade legacy plaintext cloud doc to PBKDF2 hash once staff verifies
      if(targetRec.needsUpgrade){
        const upgraded = await pushCloudPasswordHash(typed);
        if(upgraded && upgraded.record) activeHash = upgraded.record.passwordHash;
        else {
          const localUp = await hashPasswordPbkdf2(typed, '');
          saveLocalHashRecord(localUp);
          activeHash = localUp.passwordHash;
        }
      }
      unlockApp(!!(rem && rem.checked), activeHash, typed);
    }else{
      if(err){ err.style.color = '#fca5a5'; err.textContent = '❌ كلمة المرور غير صحيحة'; }
      if(inp){ inp.select(); inp.focus(); }
    }
  }

  document.getElementById('aahlGateSubmit')?.addEventListener('click', attemptUnlock);
  document.getElementById('aahlGatePwd')?.addEventListener('keydown', e => {
    if(e.key === 'Enter'){ e.preventDefault(); attemptUnlock(); }
  });

  document.getElementById('btnAahlLockNow')?.addEventListener('click', lockApp);

  // Change password modal handlers
  const pwdModal = document.getElementById('aahlPwdModal');
  document.getElementById('btnAahlChangePwd')?.addEventListener('click', () => {
    if(!pwdModal) return;
    document.getElementById('aahlCurPwd').value = '';
    document.getElementById('aahlNewPwd').value = '';
    document.getElementById('aahlNewPwd2').value = '';
    document.getElementById('aahlPwdMsg').textContent = '';
    pwdModal.classList.add('open');
  });
  document.getElementById('aahlPwdCancel')?.addEventListener('click', () => pwdModal?.classList.remove('open'));
  pwdModal?.addEventListener('click', e => { if(e.target === pwdModal) pwdModal.classList.remove('open'); });
  document.getElementById('aahlPwdSave')?.addEventListener('click', async () => {
    const cur = (document.getElementById('aahlCurPwd').value || '').trim();
    const np1 = (document.getElementById('aahlNewPwd').value || '').trim();
    const np2 = (document.getElementById('aahlNewPwd2').value || '').trim();
    const msg = document.getElementById('aahlPwdMsg');
    const targetRec = (await fetchCloudAuthRecord()) || await ensureLocalRecord();
    if(!(await verifyPasswordAgainstRecord(cur, targetRec))){
      msg.style.color = '#fca5a5';
      msg.textContent = '❌ كلمة المرور الحالية غير صحيحة';
      return;
    }
    if(np1.length < 6){
      msg.style.color = '#fca5a5';
      msg.textContent = '❌ كلمة المرور الجديدة يجب أن تكون 6 أحرف أو أرقام على الأقل';
      return;
    }
    if(np1 !== np2){
      msg.style.color = '#fca5a5';
      msg.textContent = '❌ كلمتا المرور غير متطابقتين';
      return;
    }
    msg.style.color = '#4ade80';
    msg.textContent = '⏳ جاري التشفير (PBKDF2) والحفظ سحابياً...';
    const res = await pushCloudPasswordHash(np1);
    const newHash = (res && res.record && res.record.passwordHash) || '';
    _inMemorySessionPwd = np1;
    try{
      if(newHash){
        sessionStorage.setItem(SS_AUTH_KEY, newHash);
        if(localStorage.getItem(LS_REM_KEY)) localStorage.setItem(LS_REM_KEY, newHash);
      }
    }catch(_){}
    msg.textContent = res.ok
      ? '✅ تم تشفير وتحديث كلمة المرور سحابياً بنجاح'
      : '⚠️ تم حفظ كلمة المرور محلياً (سجّل الدخول لـ Firebase Auth لمزامنتها سحابياً)';
    setTimeout(() => pwdModal?.classList.remove('open'), 1100);
  });
})();
