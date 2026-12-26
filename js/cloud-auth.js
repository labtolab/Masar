/**
 * AAHL Lab — Cloud Authentication & Firestore Security Interceptor (js/cloud-auth.js)
 * LIS v4.53 · Standalone module shared across index.html, micro.html, b.html, r.html, and p.html
 * Provides:
 *   - window.AAHLAuth (Firebase Google Sign-In + Email/Password signIn, auto-refresh, signOut)
 *   - Transparent window.fetch interceptor attaching Authorization: Bearer <idToken> to firestore.googleapis.com
 *   - window.AAHL_FIRESTORE_RULES_TEXT (production Score-5 Firestore Security Rules)
 *   - window.sanitizeFirestoreDocId & window.recordSyncSignature helpers
 */
(function(){
  'use strict';

  const AAHL_FB_AUTH_LS = 'aahl_fb_auth_v1';

  const AAHL_FIRESTORE_RULES_TEXT = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isVerifiedUser() {
      return request.auth != null && request.auth.token.email_verified == true;
    }
    function isLabStaff() {
      return isVerifiedUser() && (
        (request.auth.token.email is string && request.auth.token.email.lower() == 'dr.a7med22h@gmail.com')
        || exists(/databases/$(database)/documents/lis_labs/aahl-lab-v1/staff_acl/$(request.auth.uid))
      );
    }
    function isPartnerFor(portalSlug) {
      return isVerifiedUser() && (
        (exists(/databases/$(database)/documents/lis_labs/aahl-lab-v1/portal_acl/$(request.auth.uid))
          && get(/databases/$(database)/documents/lis_labs/aahl-lab-v1/portal_acl/$(request.auth.uid)).data.get('portal', '') == portalSlug)
        || (request.auth.token.email is string
          && exists(/databases/$(database)/documents/lis_labs/aahl-lab-v1/portal_emails/$(request.auth.token.email.lower()))
          && get(/databases/$(database)/documents/lis_labs/aahl-lab-v1/portal_emails/$(request.auth.token.email.lower())).data.get('portal', '') == portalSlug)
      );
    }
    function isIsoDateStr(val) { return val is string && val.size() <= 64; }
    match /lis_labs/aahl-lab-v1 {
      match /staff_acl/{uid} { allow read, write: if false; }
      match /portal_acl/{uid} { allow get, list: if isLabStaff(); allow create, update, delete: if false; }
      match /portal_emails/{emailId} {
        allow get, list: if isLabStaff();
        allow create, update: if isLabStaff()
          && emailId == emailId.lower()
          && emailId.size() >= 5 && emailId.size() <= 160
          && emailId.matches('^[^/ @]+@[^/ @]+[.][^/ @]+$')
          && request.resource.data.keys().hasOnly(['portal', 'updatedAt'])
          && request.resource.data.portal is string
          && request.resource.data.portal.matches('^(blockchain|elrahma|partner_[a-zA-Z0-9_-]{1,64})$')
          && isIsoDateStr(request.resource.data.updatedAt);
        allow delete: if isLabStaff();
      }
      match /meta/auth {
        allow get: if isLabStaff();
        allow list: if false;
        allow create, update: if isLabStaff()
          && !('password' in request.resource.data)
          && request.resource.data.keys().hasOnly(['passwordHash', 'salt', 'hashAlgo', 'updatedAt'])
          && request.resource.data.keys().hasAll(['passwordHash', 'salt', 'hashAlgo', 'updatedAt'])
          && request.resource.data.passwordHash is string && request.resource.data.passwordHash.size() >= 16 && request.resource.data.passwordHash.size() <= 128
          && request.resource.data.salt is string && request.resource.data.salt.size() >= 8 && request.resource.data.salt.size() <= 64
          && request.resource.data.hashAlgo is string && request.resource.data.hashAlgo in ['PBKDF2-SHA256-100k', 'FALLBACK']
          && isIsoDateStr(request.resource.data.updatedAt);
        allow delete: if false;
      }
      match /meta/config {
        allow get: if isLabStaff(); allow list: if false;
        allow create, update: if isLabStaff()
          && request.resource.data.keys().hasOnly(['updatedAt', 'app', 'realVisitCount', 'dataJson'])
          && isIsoDateStr(request.resource.data.updatedAt)
          && request.resource.data.app is string && request.resource.data.app.size() <= 64
          && request.resource.data.realVisitCount is int && request.resource.data.realVisitCount >= 0
          && request.resource.data.dataJson is string && request.resource.data.dataJson.size() <= 950000;
        allow delete: if false;
      }
      match /meta/snapshot {
        allow get: if isLabStaff(); allow list: if false;
        allow create, update: if isLabStaff()
          && request.resource.data.keys().hasOnly(['updatedAt', 'app', 'realVisitCount', 'dataJson'])
          && isIsoDateStr(request.resource.data.updatedAt)
          && request.resource.data.app is string && request.resource.data.app.size() <= 64
          && request.resource.data.realVisitCount is int && request.resource.data.realVisitCount >= 0
          && request.resource.data.dataJson is string && request.resource.data.dataJson.size() <= 950000;
        allow delete: if false;
      }
      match /meta/archive_index {
        allow get: if isLabStaff(); allow list: if false;
        allow create, update: if isLabStaff()
          && request.resource.data.keys().hasOnly(['updatedAt', 'monthsJson'])
          && isIsoDateStr(request.resource.data.updatedAt)
          && request.resource.data.monthsJson is string && request.resource.data.monthsJson.size() <= 200000;
        allow delete: if false;
      }
      match /meta/ai_vault {
        allow get: if isLabStaff(); allow list: if false;
        allow create, update: if isLabStaff()
          && request.resource.data.keys().hasOnly(['encryptedKey', 'updatedAt'])
          && request.resource.data.encryptedKey is string && request.resource.data.encryptedKey.size() <= 4096
          && isIsoDateStr(request.resource.data.updatedAt);
        allow delete: if false;
      }
      match /patients/{patientId} {
        allow get, list: if isLabStaff();
        allow create, update: if isLabStaff()
          && patientId.size() <= 128
          && request.resource.data.keys().hasOnly(['id', 'name', 'updatedAt', 'dataJson'])
          && request.resource.data.id is string && request.resource.data.id.size() >= 1 && request.resource.data.id.size() <= 128
          && request.resource.data.name is string && request.resource.data.name.size() <= 200
          && isIsoDateStr(request.resource.data.updatedAt)
          && request.resource.data.dataJson is string && request.resource.data.dataJson.size() <= 200000;
        allow delete: if isLabStaff();
      }
      match /visits/{visitId} {
        allow get, list: if isLabStaff();
        allow create, update: if isLabStaff()
          && visitId.size() <= 128
          && request.resource.data.keys().hasOnly(['id', 'patientId', 'status', 'createdAt', 'updatedAt', 'dataJson'])
          && request.resource.data.id is string && request.resource.data.id.size() >= 1 && request.resource.data.id.size() <= 128
          && request.resource.data.patientId is string && request.resource.data.patientId.size() <= 128
          && request.resource.data.status is string && request.resource.data.status.size() <= 32
          && isIsoDateStr(request.resource.data.createdAt)
          && isIsoDateStr(request.resource.data.updatedAt)
          && request.resource.data.dataJson is string && request.resource.data.dataJson.size() <= 500000;
        allow delete: if isLabStaff();
      }
      match /archives/{monthId} {
        allow get, list: if isLabStaff();
        allow create, update: if isLabStaff()
          && monthId.matches('^([0-9]{4}-[0-9]{2}|older)$')
          && request.resource.data.keys().hasOnly(['month', 'updatedAt', 'visitCount', 'dataJson'])
          && request.resource.data.month == monthId
          && isIsoDateStr(request.resource.data.updatedAt)
          && request.resource.data.visitCount is int && request.resource.data.visitCount >= 0
          && request.resource.data.dataJson is string && request.resource.data.dataJson.size() <= 950000;
        allow delete: if false;
      }
      match /lab_to_lab/{portalDoc} {
        allow list: if isLabStaff();
        allow get: if isLabStaff() || portalDoc.matches('^(blockchain|elrahma|elrahma_inbox|partner_[a-zA-Z0-9_-]{1,64})$');
        allow create, update: if isLabStaff()
          && portalDoc != 'elrahma_inbox'
          && portalDoc.matches('^(blockchain|elrahma|partner_[a-zA-Z0-9_-]{1,64})$')
          && request.resource.data.keys().hasOnly(['partnerName', 'dataJson', 'portalPinHash', 'updatedAt', 'readyCount'])
          && request.resource.data.keys().hasAll(['dataJson', 'portalPinHash', 'updatedAt'])
          && request.resource.data.dataJson is string && request.resource.data.dataJson.size() <= 950000
          && request.resource.data.portalPinHash is string && request.resource.data.portalPinHash.size() <= 128
          && isIsoDateStr(request.resource.data.updatedAt)
          && (!('partnerName' in request.resource.data) || (request.resource.data.partnerName is string && request.resource.data.partnerName.size() <= 128))
          && (!('readyCount' in request.resource.data) || (request.resource.data.readyCount is int && request.resource.data.readyCount >= 0));
        allow create, update: if portalDoc == 'elrahma_inbox'
          && request.resource.data.keys().hasOnly(['ordersJson', 'updatedAt', 'pendingCount'])
          && request.resource.data.ordersJson is string && request.resource.data.ordersJson.size() >= 2 && request.resource.data.ordersJson.size() < 400000
          && isIsoDateStr(request.resource.data.updatedAt)
          && request.resource.data.pendingCount is int && request.resource.data.pendingCount >= 0 && request.resource.data.pendingCount <= 5000;
        allow delete: if false;
      }
      match /verifications/{tokenDoc} {
        allow get: if tokenDoc.matches('^ver_[A-Za-z0-9_-]{1,64}_[A-Za-z0-9_-]{16,64}$');
        allow list: if false;
        allow create, update: if isLabStaff()
          && tokenDoc.matches('^ver_[A-Za-z0-9_-]{1,64}_[A-Za-z0-9_-]{16,64}$')
          && request.resource.data.keys().hasOnly(['visitId', 'updatedAt', 'dataJson'])
          && request.resource.data.visitId is string && request.resource.data.visitId.size() >= 1 && request.resource.data.visitId.size() <= 128
          && isIsoDateStr(request.resource.data.updatedAt)
          && request.resource.data.dataJson is string && request.resource.data.dataJson.size() >= 2 && request.resource.data.dataJson.size() <= 500000;
        allow delete: if isLabStaff();
      }
    }
    match /labs/{microLabId}/records/{docId} {
      allow get, list: if isLabStaff() && microLabId.matches('^[a-zA-Z0-9_-]{3,64}$');
      allow create, update: if isLabStaff()
        && microLabId.matches('^[a-zA-Z0-9_-]{3,64}$')
        && docId.matches('^(reg|rep)_[a-zA-Z0-9_-]{1,96}$')
        && request.resource.data.keys().hasOnly(['id', 'kind', 'updatedAt', 'deletedAt', 'deviceId', 'payload'])
        && request.resource.data.id is string && request.resource.data.id.size() >= 1 && request.resource.data.id.size() <= 128
        && request.resource.data.kind in ['reg', 'rep']
        && request.resource.data.updatedAt is int && request.resource.data.updatedAt >= 0
        && request.resource.data.deletedAt is int && request.resource.data.deletedAt >= 0
        && request.resource.data.deviceId is string && request.resource.data.deviceId.size() <= 128
        && request.resource.data.payload is string && request.resource.data.payload.size() <= 500000;
      allow delete: if false;
    }
    match /{document=**} { allow read, write: if false; }
  }
}`;

  const _nativeFetch = window.fetch.bind(window);

  function getDefaultFirebaseConfig(){
    if(window.AAHL && window.AAHL.config && window.AAHL.config.FIREBASE_WEB_CONFIG){
      return window.AAHL.config.FIREBASE_WEB_CONFIG;
    }
    return {
      apiKey: 'AIzaSyBAkqor3IrtVNo2NRqXNN9SgNx5BAjB7gU',
      authDomain: 'aahl-lab.firebaseapp.com',
      projectId: 'aahl-lab',
      storageBucket: 'aahl-lab.firebasestorage.app',
      messagingSenderId: '615426735650',
      appId: '1:615426735650:web:5b07491363b78263c5947b'
    };
  }

  function loadScriptOnce(url, checkFn){
    return new Promise((resolve, reject) => {
      if(checkFn()) return resolve();
      const s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('تعذّر تحميل مكتبة Firebase Auth من الإنترنت'));
      document.head.appendChild(s);
    });
  }

  let _fbAppReady = null;
  async function ensureFirebaseAuthSdk(){
    if(_fbAppReady) return _fbAppReady;
    _fbAppReady = (async () => {
      await loadScriptOnce('https://www.gstatic.com/firebasejs/10.12.5/firebase-app-compat.js', () => !!(window.firebase && window.firebase.apps));
      await loadScriptOnce('https://www.gstatic.com/firebasejs/10.12.5/firebase-auth-compat.js', () => !!(window.firebase && typeof window.firebase.auth === 'function'));
      const cfg = getDefaultFirebaseConfig();
      if(!window.firebase.apps.length){
        window.firebase.initializeApp(cfg);
      }
      return window.firebase.auth();
    })().catch(err => {
      _fbAppReady = null;
      throw err;
    });
    return _fbAppReady;
  }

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
      if(!s) return getDefaultFirebaseConfig().apiKey;
      const m = s.match(/apiKey\s*[:=]\s*["']([^"']+)["']/i);
      return m ? m[1].trim() : s;
    }

    async function persistFirebaseSdkUser(user){
      if(!user) return null;
      const idToken = await user.getIdToken(true);
      const cfg = getDefaultFirebaseConfig();
      const sess = {
        apiKey: cfg.apiKey,
        email: user.email || '',
        localId: user.uid || '',
        idToken,
        refreshToken: user.refreshToken || '',
        provider: 'google.com',
        expiresAt: Date.now() + (55 * 60 * 1000)
      };
      save(sess);
      return sess;
    }

    async function signInWithGoogle(){
      const auth = await ensureFirebaseAuthSdk();
      const provider = new window.firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try{
        const cred = await auth.signInWithPopup(provider);
        return await persistFirebaseSdkUser(cred && cred.user);
      }catch(err){
        const code = err && err.code ? String(err.code) : '';
        if(code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment'){
          try{ sessionStorage.setItem('aahl_google_redirect_pending', '1'); }catch(_){}
          await auth.signInWithRedirect(provider);
          return null;
        }
        throw err;
      }
    }

    async function completeRedirectSignIn(){
      try{
        const existing = load();
        if(!window.firebase || typeof window.firebase.auth !== 'function'){
          // Only load SDK on startup if user has not signed in yet and URL or session hints a redirect return
          if(existing && existing.idToken) return existing;
          if(!sessionStorage.getItem('aahl_google_redirect_pending')) return null;
        }
        const auth = await ensureFirebaseAuthSdk();
        const res = await auth.getRedirectResult();
        sessionStorage.removeItem('aahl_google_redirect_pending');
        if(res && res.user){
          return await persistFirebaseSdkUser(res.user);
        }
        if(auth.currentUser){
          return await persistFirebaseSdkUser(auth.currentUser);
        }
      }catch(_){}
      return null;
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
        provider: 'password',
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
      const isExpired = !!(cur.expiresAt && Date.now() >= cur.expiresAt);
      if(!forceRefresh && !isExpired) return cur.idToken;
      const refreshed = await refreshToken();
      if(refreshed) return refreshed;
      return isExpired ? '' : (cur.idToken || '');
    }
    function signOut(){
      save(null);
      try{
        if(window.firebase && typeof window.firebase.auth === 'function' && window.firebase.apps && window.firebase.apps.length){
          window.firebase.auth().signOut().catch(() => {});
        }
      }catch(_){}
    }
    function getStatus(){
      const cur = load();
      const defCfg = getDefaultFirebaseConfig();
      const hasValidSession = !!(cur && cur.idToken && (!cur.expiresAt || Date.now() < cur.expiresAt || cur.refreshToken));
      return {
        signedIn: hasValidSession,
        email: cur ? (cur.email || '') : '',
        apiKey: (cur && cur.apiKey) || defCfg.apiKey || '',
        provider: cur ? (cur.provider || 'password') : ''
      };
    }
    return {
      load, save, extractApiKey, getDefaultFirebaseConfig,
      signIn, signInWithGoogle, completeRedirectSignIn,
      refreshToken, getValidIdToken, signOut, getStatus, hashPortalPin
    };
  })();

  function isOfficialFirestoreHost(urlStr){
    try{
      const base = (typeof location !== 'undefined' && location && location.origin && location.origin !== 'null') ? location.origin : 'https://localhost';
      const parsed = new URL(urlStr, base);
      return parsed.protocol === 'https:' && parsed.hostname === 'firestore.googleapis.com';
    }catch(_){
      return false;
    }
  }

  // Transparent Firestore Auth Interceptor: attaches Bearer token strictly to official firestore.googleapis.com calls
  window.fetch = async function(input, init){
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    if(!urlStr || !isOfficialFirestoreHost(urlStr)){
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
    const isReqObj = (typeof Request !== 'undefined' && input instanceof Request);
    const retryInput = isReqObj ? input.clone() : input;
    let res = await _nativeFetch(input, buildOpts(token));
    if(res.status === 401){
      const fresh = await window.AAHLAuth.getValidIdToken(true);
      if(fresh && fresh !== token){
        res = await _nativeFetch(retryInput, buildOpts(fresh));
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
