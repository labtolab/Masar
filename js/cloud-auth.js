/**
 * AAHL Lab — Cloud Authentication & Firestore Security Interceptor (js/cloud-auth.js)
 * LIS v4.23 · Standalone module loaded before js/lis-core.js
 * Provides:
 *   - window.AAHLAuth (Firebase Identity Toolkit Email/Password signIn, auto-refresh, signOut)
 *   - Transparent window.fetch interceptor attaching Authorization: Bearer <idToken> to firestore.googleapis.com
 *   - window.AAHL_FIRESTORE_RULES_TEXT (production Firestore Security Rules)
 *   - window.sanitizeFirestoreDocId & window.recordSyncSignature helpers
 */
(function(){
  'use strict';

  /* ==================== PHASE 2: FIREBASE AUTH & SCALABLE COLLECTIONS ENGINE (LIS v4.23) ==================== */
  const AAHL_FB_AUTH_LS = 'aahl_fb_auth_v1';
  const AAHL_COL_SYNC_MAP_LS = 'aahl_col_synced_map_v1';

  const AAHL_FIRESTORE_RULES_TEXT = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isLabStaff() {
      return request.auth != null;
    }
    match /lis_labs/{labId} {
      match /meta/auth {
        allow read: if true;
        allow write: if isLabStaff()
          && !('password' in request.resource.data)
          && request.resource.data.keys().hasAll(['passwordHash', 'salt', 'hashAlgo', 'updatedAt'])
          && request.resource.data.passwordHash is string
          && request.resource.data.salt is string;
      }
      match /meta/{docId} {
        allow read, write: if isLabStaff();
      }
      match /patients/{patientId} {
        allow read, write: if isLabStaff();
      }
      match /visits/{visitId} {
        allow read, write: if isLabStaff();
      }
      match /archives/{monthId} {
        allow read, write: if isLabStaff();
      }
      match /lab_to_lab/{portalDoc} {
        allow read: if true;
        allow write: if isLabStaff()
          || (portalDoc == 'elrahma_inbox'
              && request.resource.data.keys().hasOnly(['ordersJson', 'updatedAt', 'pendingCount'])
              && request.resource.data.ordersJson is string
              && request.resource.data.ordersJson.size() >= 2
              && request.resource.data.ordersJson.size() < 400000
              && request.resource.data.updatedAt is string
              && request.resource.data.pendingCount is int
              && request.resource.data.pendingCount >= 0);
      }
      match /verifications/{tokenDoc} {
        allow get: if true;
        allow list: if false;
        allow write: if isLabStaff();
      }
    }
    match /labs/{microLabId}/records/{docId} {
      allow read, write: if isLabStaff();
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}`;

  const _nativeFetch = window.fetch.bind(window);

  async function hashPortalPin(pin, scope){
    const msg = 'aahl-portal-pin-v2:' + String(scope || 'default').trim().toLowerCase() + ':' + String(pin || '').trim();
    if(window.crypto && window.crypto.subtle){
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(msg));
      return 'sha256:' + Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let h1 = 2166136261, h2 = 0x811c9dc5;
    for(let i = 0; i < msg.length; i++){
      h1 ^= msg.charCodeAt(i); h1 = Math.imul(h1, 16777619);
      h2 ^= msg.charCodeAt(msg.length - 1 - i); h2 = Math.imul(h2, 16777619);
    }
    return 'fb:' + (h1 >>> 0).toString(16) + ':' + (h2 >>> 0).toString(16);
  }

  window.AAHLAuth = (function(){
    let _refreshPromise = null;

    function load(){
      try{
        const raw = localStorage.getItem(AAHL_FB_AUTH_LS);
        return raw ? JSON.parse(raw) : null;
      }catch(_){ return null; }
    }
    function save(obj){
      try{
        if(obj) localStorage.setItem(AAHL_FB_AUTH_LS, JSON.stringify(obj));
        else localStorage.removeItem(AAHL_FB_AUTH_LS);
      }catch(_){}
    }
    function extractApiKey(raw){
      const s = String(raw || '').trim();
      const m = s.match(/apiKey\s*[:=]\s*["']([^"']+)["']/i);
      return m ? m[1].trim() : s;
    }
    async function signIn(rawApiKey, email, password){
      const apiKey = extractApiKey(rawApiKey);
      if(!apiKey) throw new Error('أدخل Firebase Web API Key أولاً');
      if(!email || !password) throw new Error('أدخل البريد الإلكتروني وكلمة المرور');
      const res = await _nativeFetch(
        'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + encodeURIComponent(apiKey),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: String(email).trim(), password: String(password), returnSecureToken: true })
        }
      );
      const data = await res.json().catch(() => ({}));
      if(!res.ok || !data.idToken){
        const code = (data && data.error && data.error.message) || ('HTTP ' + res.status);
        throw new Error('فشل تسجيل الدخول: ' + code);
      }
      const sess = {
        apiKey,
        email: data.email || String(email).trim(),
        localId: data.localId || '',
        idToken: data.idToken,
        refreshToken: data.refreshToken || '',
        expiresAt: Date.now() + (Number(data.expiresIn || 3600) * 1000) - 60000
      };
      save(sess);
      return sess;
    }
    async function refreshToken(){
      if(_refreshPromise) return _refreshPromise;
      const cur = load();
      if(!cur || !cur.refreshToken || !cur.apiKey) return null;
      _refreshPromise = (async () => {
        try{
          const res = await _nativeFetch(
            'https://securetoken.googleapis.com/v1/token?key=' + encodeURIComponent(cur.apiKey),
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
              body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(cur.refreshToken)
            }
          );
          const data = await res.json().catch(() => ({}));
          if(!res.ok || !data.id_token) return null;
          const updated = Object.assign({}, cur, {
            idToken: data.id_token,
            refreshToken: data.refresh_token || cur.refreshToken,
            expiresAt: Date.now() + (Number(data.expires_in || 3600) * 1000) - 60000
          });
          save(updated);
          return updated.idToken;
        }catch(_){
          return null;
        }finally{
          _refreshPromise = null;
        }
      })();
      return _refreshPromise;
    }
    async function getValidIdToken(forceRefresh){
      const cur = load();
      if(!cur || !cur.idToken) return '';
      if(!forceRefresh && cur.expiresAt && Date.now() < cur.expiresAt) return cur.idToken;
      const refreshed = await refreshToken();
      return refreshed || cur.idToken || '';
    }
    function signOut(){
      save(null);
    }
    function getStatus(){
      const cur = load();
      return {
        signedIn: !!(cur && cur.idToken),
        email: cur ? (cur.email || '') : '',
        apiKey: cur ? (cur.apiKey || '') : ''
      };
    }
    return { load, save, extractApiKey, signIn, refreshToken, getValidIdToken, signOut, getStatus, hashPortalPin };
  })();

  // Transparent Firestore Auth Interceptor: automatically attaches Bearer token to EVERY Firestore call in index.html & micro.html
  window.fetch = async function(input, init){
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    if(!urlStr || !urlStr.includes('firestore.googleapis.com')){
      return _nativeFetch(input, init);
    }
    const token = await window.AAHLAuth.getValidIdToken(false);
    if(!token){
      return _nativeFetch(input, init);
    }
    const buildOpts = (tok) => {
      const next = Object.assign({}, init || {});
      const hdrs = new Headers((init && init.headers) || (typeof input !== 'string' && input && input.headers) || {});
      if(!hdrs.has('Authorization')) hdrs.set('Authorization', 'Bearer ' + tok);
      next.headers = hdrs;
      return next;
    };
    let res = await _nativeFetch(input, buildOpts(token));
    if(res.status === 401){
      const fresh = await window.AAHLAuth.getValidIdToken(true);
      if(fresh && fresh !== token){
        res = await _nativeFetch(input, buildOpts(fresh));
      }
    }
    return res;
  };


  window.AAHL_FIRESTORE_RULES_TEXT = AAHL_FIRESTORE_RULES_TEXT;

  window.sanitizeFirestoreDocId = function(rawId){
    return String(rawId || '').trim().replace(/[\/#?%\s]+/g, '_') || ('doc_' + Date.now());
  };

  window.recordSyncSignature = function(obj){
    if(!obj || typeof obj !== 'object') return '';
    try{
      const s = JSON.stringify(obj);
      let h = 2166136261;
      for(let i = 0; i < s.length; i++){
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return s.length + '_' + (h >>> 0).toString(36);
    }catch(_){ return String(Date.now()); }
  };
})();
