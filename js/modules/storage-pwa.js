/**
 * AAHL Lab — PWA & IndexedDB Massive Storage Engine (js/modules/storage-pwa.js)
 * Extracted modular engine registered via AAHL.registerModule('storage-pwa').
 */
(function(root){
  'use strict';
  if(!root.AAHL || typeof root.AAHL.registerModule !== 'function') return;
  root.AAHL.registerModule('storage-pwa', function(ctx){
  const { renderAll, toast, syncWithFirebase } = ctx;
/* ==================== PWA & INDEXEDDB MASSIVE STORAGE ENGINE ==================== */
(function(){
  const IDB_NAME = 'AAHL_LAB_DB_v1';
  const IDB_STORE = 'kv_store';
  const IDB_KEY = 'lis_main_state';
  let idbConn = null;
  let deferredInstallPrompt = null;

  function openIdb(){
    if(idbConn) return Promise.resolve(idbConn);
    return new Promise((resolve, reject) => {
      if(typeof indexedDB === 'undefined'){ reject(new Error('IndexedDB unsupported')); return; }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if(!db.objectStoreNames.contains(IDB_STORE)){
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = (e) => { idbConn = e.target.result; resolve(idbConn); };
      req.onerror = (e) => reject(e.target.error || new Error('IDB open failed'));
    });
  }

  window.aahlIdbPutState = function(serializedJson){
    openIdb().then(db => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({
        json: serializedJson,
        updatedAt: Date.now(),
        bytes: serializedJson.length
      }, IDB_KEY);
      tx.oncomplete = () => updateIdbStatusUi(serializedJson.length);
    }).catch(() => {});
  };

  window.aahlIdbGetState = function(){
    return openIdb().then(db => new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    })).catch(() => null);
  };

  function updateIdbStatusUi(bytes){
    const stEl = document.getElementById('idbStatusLbl');
    const szEl = document.getElementById('idbSizeLbl');
    if(stEl) stEl.textContent = '✅ نشط ومستقر (سعة ضخمة)';
    if(szEl && bytes != null){
      const kb = (bytes / 1024).toFixed(1);
      const mb = (bytes / (1024 * 1024)).toFixed(2);
      szEl.textContent = bytes > 1024 * 1024 ? `${mb} MB` : `${kb} KB`;
    }
  }

  function updateOnlineUi(){
    const on = navigator.onLine !== false;
    const pill = document.getElementById('pwaNetPill');
    const lbl = document.getElementById('netOnlineLbl');
    if(pill){
      pill.textContent = on ? '⚡ Online · Offline Ready' : '📴 وضع بدون إنترنت (شغال)';
      pill.style.color = on ? '#5eead4' : '#fde68a';
      pill.style.borderColor = on ? 'rgba(20,184,166,.35)' : 'rgba(245,158,11,.5)';
      pill.style.background = on ? 'rgba(20,184,166,.12)' : 'rgba(245,158,11,.18)';
    }
    if(lbl){
      lbl.textContent = on ? '🟢 متصل بالإنترنت' : '🟡 Offline (الحفظ المحلي شغال)';
    }
    // Auto-sync queued changes when connection returns!
    if(on && typeof syncWithFirebase === 'function'){
      setTimeout(() => { try{ syncWithFirebase(true, false); }catch(_){} }, 1500);
    }
  }

  async function initIdbRecoveryAndMirror(){
    try{
      const saved = await window.aahlIdbGetState();
      const curVisits = (state && Array.isArray(state.visits)) ? state.visits.filter(v => !v.demo).length : 0;
      if(saved && saved.json){
        const parsed = JSON.parse(saved.json);
        const idbVisits = (parsed && Array.isArray(parsed.visits)) ? parsed.visits.filter(v => !v.demo).length : 0;
        // If IndexedDB has MORE real visits than localStorage (e.g. localStorage was full/cleared), restore from IndexedDB!
        if(idbVisits > curVisits){
          if(Array.isArray(parsed.visits)) state.visits = parsed.visits;
          if(Array.isArray(parsed.patients)) state.patients = parsed.patients;
          if(Array.isArray(parsed.catalog) && parsed.catalog.length) state.catalog = parsed.catalog;
          if(parsed.catalogOverrides) state.catalogOverrides = parsed.catalogOverrides;
          if(parsed.customFormulas) state.customFormulas = parsed.customFormulas;
          if(parsed.settings) state.settings = Object.assign({}, state.settings, parsed.settings);
          if(typeof window.scApplyCatalogOverrides === 'function') window.scApplyCatalogOverrides();
          if(typeof renderAll === 'function') renderAll();
          if(typeof toast === 'function') toast(`⚡ تم استرجاع ${idbVisits} زيارة من محرك IndexedDB بنجاح`);
        } else {
          // Mirror current state into IndexedDB right away
          window.aahlIdbPutState(JSON.stringify(state));
        }
        updateIdbStatusUi(saved.bytes || saved.json.length);
      } else {
        const s = JSON.stringify(state);
        window.aahlIdbPutState(s);
        updateIdbStatusUi(s.length);
      }
    }catch(_e){
      const stEl = document.getElementById('idbStatusLbl');
      if(stEl) stEl.textContent = '⚠️ غير مدعوم في هذا الوضع';
    }
  }

  function registerPwaServiceWorker(){
    const swLbl = document.getElementById('swStatusLbl');
    if('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')){
      let reloadedForSw = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if(reloadedForSw) return;
        reloadedForSw = true;
        window.location.reload();
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
        if(swLbl) swLbl.textContent = '✅ جاهز للعمل Offline (v4.29)';
        try{ reg.update(); }catch(_){}
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if(nw) nw.addEventListener('statechange', () => {
            if(nw.state === 'installed' && navigator.serviceWorker.controller){
              nw.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      }).catch(() => {
        if(swLbl) swLbl.textContent = '⚠️ يعمل محلياً';
      });
    } else {
      if(swLbl) swLbl.textContent = 'ℹ️ يُفعّل تلقائياً على HTTPS / GitHub';
    }
  }

  function triggerInstallPrompt(){
    if(deferredInstallPrompt){
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(choice => {
        if(choice.outcome === 'accepted'){
          if(typeof toast === 'function') toast('🎉 تم تثبيت AAHL Lab كتطبيق مستقل على جهازك!');
        }
        deferredInstallPrompt = null;
        const b1 = document.getElementById('btnPwaInstall');
        if(b1) b1.style.display = 'none';
      });
    } else {
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
      if(isStandalone){
        alert('✅ التطبيق مثبت بالفعل ويعمل في وضع التطبيق المستقل!');
      } else {
        alert('📲 لتثبيت التطبيق على جهازك:\n• في Chrome/Edge على الكمبيوتر: اضغط أيقونة التثبيت (⊕) في شريط العنوان بالأعلى.\n• على الموبايل: افتح القائمة (⋮) ثم اختر «إضافة إلى الشاشة الرئيسية / Install App».');
      }
    }
  }

  async function forceUpdatePwaCache(){
    try{
      if('caches' in window){
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
      if('serviceWorker' in navigator){
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(r => r.unregister()));
      }
      if(typeof toast === 'function') toast('🔄 تم مسح الكاش القديم — جاري تحميل أحدث نسخة...');
      setTimeout(() => location.reload(true), 600);
    }catch(_e){
      location.reload();
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const b1 = document.getElementById('btnPwaInstall');
    if(b1) b1.style.display = '';
  });

  window.addEventListener('online', updateOnlineUi);
  window.addEventListener('offline', updateOnlineUi);

  function bootPwaEngine(){
    document.getElementById('btnPwaInstall')?.addEventListener('click', triggerInstallPrompt);
    document.getElementById('btnPwaInstallSettings')?.addEventListener('click', triggerInstallPrompt);
    document.getElementById('btnPwaForceUpdate')?.addEventListener('click', forceUpdatePwaCache);
    const _isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    if(_isStandalone){
      const _bi = document.getElementById('btnPwaInstall');
      if(_bi) _bi.style.display = 'none';
    }
    updateOnlineUi();
    registerPwaServiceWorker();
    setTimeout(initIdbRecoveryAndMirror, 350);
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootPwaEngine);
  else bootPwaEngine();
})();
/* ==================== END PWA & INDEXEDDB ENGINE ==================== */

  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
