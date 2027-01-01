/**
 * AAHL Lab — PWA & High-Volume IndexedDB Per-Record Storage Engine v2 (js/modules/storage-pwa.js)
 * Registered via AAHL.registerModule('storage-pwa').
 *
 * High-Volume Scale Architecture (v4.72):
 *  - Upgrades IndexedDB cleanly to v2 with per-record stores (`visits`, `patients`, `meta`, `local_archives`)
 *    while preserving legacy `kv_store` fallback for zero-data-loss seamless upgrades.
 *  - Tracks fast 32-bit FNV-1a record fingerprints so saving after editing 1 visit writes ONLY that 1 record
 *    to IndexedDB (no full-DB JSON.stringify lag even at 50,000+ visits).
 *  - Provides offline + online monthly archiving (`local_archives`) and fast offline archive search.
 */
(function(root){
  'use strict';
  if(!root.AAHL || typeof root.AAHL.registerModule !== 'function') return;
  root.AAHL.registerModule('storage-pwa', function(ctx){
  const { renderAll, toast, STORAGE_KEY } = ctx;
/* ==================== PWA & INDEXEDDB PER-RECORD ENGINE v2 ==================== */
(function(){
  const IS_COMMERCIAL = String(STORAGE_KEY || '').includes('commercial');
  const IDB_NAME = IS_COMMERCIAL ? 'MEDLAB_COMM_DB_v2' : 'AAHL_LAB_DB_v1';
  const IDB_VERSION = 2;
  const IDB_LEGACY_STORE = 'kv_store';
  const IDB_LEGACY_KEY = 'lis_main_state';
  const STORE_VISITS = 'visits';
  const STORE_PATIENTS = 'patients';
  const STORE_META = 'meta';
  const STORE_ARCHIVES = 'local_archives';

  const META_KEYS = [
    'settings', 'catalog', 'partners', 'expenses', 'doctorRates',
    'homeVisits', 'outlabs', 'qcLogs', 'qcControls', 'reagents',
    'auditLog', 'deletedVisitIds', 'deletedVisitMeta',
    'catalogOverrides', 'customFormulas'
  ];

  let idbConn = null;
  let deferredInstallPrompt = null;
  const lastVisitFp = new Map();
  const lastPatientFp = new Map();
  const lastMetaFp = new Map();
  let pendingWriteTimer = null;
  let pendingStateRef = null;
  let lastWriteStats = {
    engine: 'IndexedDB Per-Record v2',
    wroteVisits: 0,
    deletedVisits: 0,
    wrotePatients: 0,
    deletedPatients: 0,
    wroteMeta: 0,
    lastWriteMs: 0,
    archiveMonths: 0,
    archiveVisits: 0
  };

  // Fast 32-bit FNV-1a integer hash (zero giant string allocations on unchanged records)
  function fnvUpdateStr(h, str){
    const s = String(str == null ? '' : str);
    for(let i = 0; i < s.length; i++){
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h;
  }

  function fnvHashAny(val, h){
    if(val === null || val === undefined) return fnvUpdateStr(h, '\x00');
    const t = typeof val;
    if(t === 'string') return fnvUpdateStr(h, 's:' + val + ';');
    if(t === 'number' || t === 'boolean') return fnvUpdateStr(h, t[0] + ':' + val + ';');
    if(Array.isArray(val)){
      h = fnvUpdateStr(h, '[' + val.length + ':');
      for(let i = 0; i < val.length; i++) h = fnvHashAny(val[i], h);
      return fnvUpdateStr(h, ']');
    }
    if(t === 'object'){
      const keys = Object.keys(val);
      h = fnvUpdateStr(h, '{' + keys.length + ':');
      for(let i = 0; i < keys.length; i++){
        const k = keys[i];
        h = fnvUpdateStr(h, k + '=');
        h = fnvHashAny(val[k], h);
      }
      return fnvUpdateStr(h, '}');
    }
    return h;
  }

  function fingerprintRecord(rec){
    if(!rec || typeof rec !== 'object') return '0';
    const h = fnvHashAny(rec, 2166136261);
    return (rec.updatedAt || '') + '#' + h.toString(36);
  }

  function openIdb(){
    if(idbConn) return Promise.resolve(idbConn);
    return new Promise((resolve, reject) => {
      if(typeof indexedDB === 'undefined'){ reject(new Error('IndexedDB unsupported')); return; }
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if(!db.objectStoreNames.contains(IDB_LEGACY_STORE)){
          db.createObjectStore(IDB_LEGACY_STORE);
        }
        if(!db.objectStoreNames.contains(STORE_VISITS)){
          const vs = db.createObjectStore(STORE_VISITS, { keyPath: 'id' });
          try{ vs.createIndex('updatedAt', 'updatedAt', { unique: false }); }catch(_){}
          try{ vs.createIndex('createdAt', 'createdAt', { unique: false }); }catch(_){}
          try{ vs.createIndex('patientId', 'patientId', { unique: false }); }catch(_){}
        }
        if(!db.objectStoreNames.contains(STORE_PATIENTS)){
          const ps = db.createObjectStore(STORE_PATIENTS, { keyPath: 'id' });
          try{ ps.createIndex('updatedAt', 'updatedAt', { unique: false }); }catch(_){}
        }
        if(!db.objectStoreNames.contains(STORE_META)){
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
        if(!db.objectStoreNames.contains(STORE_ARCHIVES)){
          db.createObjectStore(STORE_ARCHIVES, { keyPath: 'month' });
        }
      };
      req.onsuccess = (e) => { idbConn = e.target.result; resolve(idbConn); };
      req.onerror = (e) => reject(e.target.error || new Error('IDB open failed'));
    });
  }

  function reqToPromise(req){
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IDB request failed'));
    });
  }

  function seedFingerprintsFromState(st){
    lastVisitFp.clear();
    lastPatientFp.clear();
    lastMetaFp.clear();
    if(!st || typeof st !== 'object') return;
    if(Array.isArray(st.visits)){
      for(const v of st.visits){
        if(v && v.id) lastVisitFp.set(String(v.id), fingerprintRecord(v));
      }
    }
    if(Array.isArray(st.patients)){
      for(const p of st.patients){
        if(p && p.id) lastPatientFp.set(String(p.id), fingerprintRecord(p));
      }
    }
    for(const k of META_KEYS){
      if(st[k] !== undefined) lastMetaFp.set(k, fingerprintRecord({ v: st[k] }));
    }
  }

  async function putStateIncremental(stateObj, opts){
    const o = opts || {};
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const st = stateObj || (typeof root.state !== 'undefined' ? root.state : null);
    if(!st || typeof st !== 'object') return Object.assign({}, lastWriteStats);

    const db = await openIdb();
    const visits = Array.isArray(st.visits) ? st.visits : [];
    const patients = Array.isArray(st.patients) ? st.patients : [];

    const dirtyVisits = [];
    const seenVisitIds = new Set();
    for(let i = 0; i < visits.length; i++){
      const v = visits[i];
      if(!v || !v.id) continue;
      const vid = String(v.id);
      seenVisitIds.add(vid);
      const fp = fingerprintRecord(v);
      if(o.forceAll || lastVisitFp.get(vid) !== fp){
        dirtyVisits.push({ rec: v, id: vid, fp });
      }
    }
    const deletedVisitIds = [];
    for(const prevId of lastVisitFp.keys()){
      if(!seenVisitIds.has(prevId)) deletedVisitIds.push(prevId);
    }

    const dirtyPatients = [];
    const seenPatIds = new Set();
    for(let i = 0; i < patients.length; i++){
      const p = patients[i];
      if(!p || !p.id) continue;
      const pid = String(p.id);
      seenPatIds.add(pid);
      const fp = fingerprintRecord(p);
      if(o.forceAll || lastPatientFp.get(pid) !== fp){
        dirtyPatients.push({ rec: p, id: pid, fp });
      }
    }
    const deletedPatientIds = [];
    for(const prevId of lastPatientFp.keys()){
      if(!seenPatIds.has(prevId)) deletedPatientIds.push(prevId);
    }

    const dirtyMeta = [];
    for(let i = 0; i < META_KEYS.length; i++){
      const k = META_KEYS[i];
      const val = st[k];
      const fp = fingerprintRecord({ v: val });
      if(o.forceAll || lastMetaFp.get(k) !== fp){
        dirtyMeta.push({ key: k, value: val, fp });
      }
    }

    if(!dirtyVisits.length && !deletedVisitIds.length && !dirtyPatients.length && !deletedPatientIds.length && !dirtyMeta.length){
      return Object.assign({}, lastWriteStats, { wroteVisits: 0, deletedVisits: 0, wrotePatients: 0, deletedPatients: 0, wroteMeta: 0 });
    }

    await new Promise((resolve, reject) => {
      const stores = [STORE_VISITS, STORE_PATIENTS, STORE_META];
      const tx = db.transaction(stores, 'readwrite');
      const vStore = tx.objectStore(STORE_VISITS);
      const pStore = tx.objectStore(STORE_PATIENTS);
      const mStore = tx.objectStore(STORE_META);

      for(const item of dirtyVisits) vStore.put(item.rec);
      for(const id of deletedVisitIds) vStore.delete(id);
      for(const item of dirtyPatients) pStore.put(item.rec);
      for(const id of deletedPatientIds) pStore.delete(id);
      const nowTs = Date.now();
      for(const item of dirtyMeta) mStore.put({ key: item.key, value: item.value, updatedAt: nowTs });
      mStore.put({
        key: '__summary__',
        value: { visitsCount: visits.length, patientsCount: patients.length, updatedAt: nowTs, schemaVersion: IDB_VERSION },
        updatedAt: nowTs
      });

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IDB incremental write failed'));
      tx.onabort = () => reject(tx.error || new Error('IDB incremental write aborted'));
    });

    for(const item of dirtyVisits) lastVisitFp.set(item.id, item.fp);
    for(const id of deletedVisitIds) lastVisitFp.delete(id);
    for(const item of dirtyPatients) lastPatientFp.set(item.id, item.fp);
    for(const id of deletedPatientIds) lastPatientFp.delete(id);
    for(const item of dirtyMeta) lastMetaFp.set(item.key, item.fp);

    const elapsed = Math.round((((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0) * 10) / 10;
    lastWriteStats = Object.assign({}, lastWriteStats, {
      wroteVisits: dirtyVisits.length,
      deletedVisits: deletedVisitIds.length,
      wrotePatients: dirtyPatients.length,
      deletedPatients: deletedPatientIds.length,
      wroteMeta: dirtyMeta.length,
      lastWriteMs: elapsed
    });
    updateIdbStatusUi(null, visits.length, patients.length);
    return Object.assign({}, lastWriteStats);
  }

  function scheduleIncrementalWrite(stateObj, immediate){
    pendingStateRef = stateObj || root.state;
    if(pendingWriteTimer){ clearTimeout(pendingWriteTimer); pendingWriteTimer = null; }
    if(immediate){
      const ref = pendingStateRef;
      pendingStateRef = null;
      return putStateIncremental(ref).catch(() => null);
    }
    pendingWriteTimer = setTimeout(() => {
      pendingWriteTimer = null;
      const ref = pendingStateRef;
      pendingStateRef = null;
      if(ref) putStateIncremental(ref).catch(() => {});
    }, 120);
    return Promise.resolve(null);
  }

  async function loadFullStateFromV2(){
    const db = await openIdb();
    const tx = db.transaction([STORE_VISITS, STORE_PATIENTS, STORE_META, IDB_LEGACY_STORE], 'readonly');
    const [visits, patients, metaRows, legacyRow] = await Promise.all([
      reqToPromise(tx.objectStore(STORE_VISITS).getAll()),
      reqToPromise(tx.objectStore(STORE_PATIENTS).getAll()),
      reqToPromise(tx.objectStore(STORE_META).getAll()),
      reqToPromise(tx.objectStore(IDB_LEGACY_STORE).get(IDB_LEGACY_KEY))
    ]);

    const hasV2 = (Array.isArray(metaRows) && metaRows.length > 0) || (Array.isArray(visits) && visits.length > 0);
    if(hasV2){
      const out = { visits: Array.isArray(visits) ? visits : [], patients: Array.isArray(patients) ? patients : [] };
      let updatedAt = 0;
      for(const row of (metaRows || [])){
        if(!row || !row.key) continue;
        if(row.key === '__summary__'){
          updatedAt = Math.max(updatedAt, Number(row.updatedAt || (row.value && row.value.updatedAt) || 0));
        }else{
          out[row.key] = row.value;
          updatedAt = Math.max(updatedAt, Number(row.updatedAt || 0));
        }
      }
      // Sort visits newest-first matching runtime convention
      out.visits.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      return { source: 'per-record-v2', data: out, updatedAt };
    }

    if(legacyRow && legacyRow.json){
      try{
        const parsed = JSON.parse(legacyRow.json);
        return { source: 'legacy-blob-v1', data: parsed, updatedAt: Number(legacyRow.updatedAt || 0), bytes: legacyRow.bytes || legacyRow.json.length };
      }catch(_){}
    }
    return null;
  }

  // ==================== LOCAL ARCHIVE ENGINE (OFFLINE + ONLINE) ====================
  async function saveArchiveMonth(month, visitsArr, patientsArr){
    const mKey = String(month || '').trim();
    if(!mKey) throw new Error('Invalid archive month');
    const db = await openIdb();
    let existing = null;
    try{
      const rtx = db.transaction(STORE_ARCHIVES, 'readonly');
      existing = await reqToPromise(rtx.objectStore(STORE_ARCHIVES).get(mKey));
    }catch(_){}

    const vMap = new Map(((existing && existing.visits) || []).filter(v => v && v.id).map(v => [String(v.id), v]));
    (visitsArr || []).forEach(v => { if(v && v.id) vMap.set(String(v.id), v); });
    const pMap = new Map(((existing && existing.patients) || []).filter(p => p && p.id).map(p => [String(p.id), p]));
    (patientsArr || []).forEach(p => { if(p && p.id) pMap.set(String(p.id), p); });

    const mergedV = Array.from(vMap.values()).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const mergedP = Array.from(pMap.values());
    const rec = {
      month: mKey,
      updatedAt: new Date().toISOString(),
      visitCount: mergedV.length,
      visits: mergedV,
      patients: mergedP
    };

    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_ARCHIVES, 'readwrite');
      tx.objectStore(STORE_ARCHIVES).put(rec);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Archive save failed'));
    });
    refreshArchiveStats().catch(() => {});
    return rec;
  }

  async function listArchiveMonths(){
    try{
      const db = await openIdb();
      const tx = db.transaction(STORE_ARCHIVES, 'readonly');
      const all = await reqToPromise(tx.objectStore(STORE_ARCHIVES).getAll());
      const list = (all || []).map(r => ({
        month: r.month,
        count: Number(r.visitCount || (r.visits || []).length || 0),
        updatedAt: r.updatedAt || '',
        source: 'local'
      })).sort((a, b) => String(b.month).localeCompare(String(a.month)));
      lastWriteStats.archiveMonths = list.length;
      lastWriteStats.archiveVisits = list.reduce((s, x) => s + x.count, 0);
      return list;
    }catch(_){
      return [];
    }
  }

  async function getArchiveMonth(month){
    try{
      const db = await openIdb();
      const tx = db.transaction(STORE_ARCHIVES, 'readonly');
      return (await reqToPromise(tx.objectStore(STORE_ARCHIVES).get(String(month || '').trim()))) || null;
    }catch(_){
      return null;
    }
  }

  async function searchLocalArchives(rawQuery, normalizeFn, limit){
    const norm = typeof normalizeFn === 'function'
      ? normalizeFn
      : (s => String(s || '').trim().toLowerCase());
    const q = norm(rawQuery);
    if(!q) return { visits: [], patients: [], monthsMatched: [] };
    const maxHits = Math.max(10, Number(limit) || 120);
    const db = await openIdb();
    const tx = db.transaction(STORE_ARCHIVES, 'readonly');
    const months = await reqToPromise(tx.objectStore(STORE_ARCHIVES).getAll());
    const matchedVisits = [];
    const matchedPatMap = new Map();
    const monthsMatched = new Set();

    const sortedMonths = (months || []).sort((a, b) => String(b.month || '').localeCompare(String(a.month || '')));
    for(const m of sortedMonths){
      const pById = new Map(((m && m.patients) || []).map(p => [String(p.id), p]));
      for(const v of ((m && m.visits) || [])){
        if(!v || !v.id) continue;
        const p = pById.get(String(v.patientId)) || {};
        const hay = norm(`${p.name || ''} ${p.id || ''} ${p.phone || ''} ${v.id || ''} ${v.refDoc || ''} ${v.branch || ''}`);
        if(hay.includes(q)){
          matchedVisits.push(Object.assign({}, v, { _fromArchive: true, _archiveMonth: m.month }));
          if(p && p.id) matchedPatMap.set(String(p.id), p);
          monthsMatched.add(m.month);
          if(matchedVisits.length >= maxHits) break;
        }
      }
      if(matchedVisits.length >= maxHits) break;
    }
    return {
      visits: matchedVisits,
      patients: Array.from(matchedPatMap.values()),
      monthsMatched: Array.from(monthsMatched)
    };
  }

  async function refreshArchiveStats(){
    const list = await listArchiveMonths();
    const archLbl = document.getElementById('idbArchiveCountLbl');
    if(archLbl){
      archLbl.textContent = list.length
        ? `${list.length} شهر (${lastWriteStats.archiveVisits.toLocaleString('en-US')} زيارة مؤرشفة)`
        : '0 شهر (الكل نشط)';
    }
    return list;
  }

  // Backwards-compatible legacy setter (used by older callers) + new incremental smart setter
  window.aahlIdbPutState = function(serializedJson){
    if(typeof root.state === 'object' && root.state){
      scheduleIncrementalWrite(root.state, false);
    }
    if(typeof serializedJson === 'string' && serializedJson.length <= 3500000){
      openIdb().then(db => {
        const tx = db.transaction(IDB_LEGACY_STORE, 'readwrite');
        tx.objectStore(IDB_LEGACY_STORE).put({
          json: serializedJson,
          updatedAt: Date.now(),
          bytes: serializedJson.length
        }, IDB_LEGACY_KEY);
        tx.oncomplete = () => updateIdbStatusUi(serializedJson.length);
      }).catch(() => {});
    }
  };

  window.aahlIdbPutStateSmart = function(stateObj, opts){
    return scheduleIncrementalWrite(stateObj || root.state, !!(opts && opts.immediate));
  };

  window.aahlIdbGetState = function(){
    return loadFullStateFromV2().then(res => {
      if(!res) return null;
      if(res.source === 'legacy-blob-v1') return { json: JSON.stringify(res.data), updatedAt: res.updatedAt, bytes: res.bytes };
      return { data: res.data, updatedAt: res.updatedAt, source: res.source };
    }).catch(() => null);
  };

  // Export clean high-volume API on window.AAHL.scaleStorage
  root.AAHL.scaleStorage = {
    IDB_NAME,
    IDB_VERSION,
    putStateIncremental,
    scheduleIncrementalWrite,
    loadFullState: loadFullStateFromV2,
    saveArchiveMonth,
    listArchiveMonths,
    getArchiveMonth,
    searchLocalArchives,
    refreshArchiveStats,
    fingerprintRecord,
    resetFingerprints: () => { lastVisitFp.clear(); lastPatientFp.clear(); lastMetaFp.clear(); },
    flush: () => scheduleIncrementalWrite(pendingStateRef || root.state, true),
    getStats: () => Object.assign({}, lastWriteStats, {
      idbPrimaryMode: (function(){ try{ return localStorage.getItem('aahl_idb_primary_v2') === '1'; }catch(_){ return false; } })()
    })
  };

  function updateIdbStatusUi(bytes, vCount, pCount){
    const stEl = document.getElementById('idbStatusLbl');
    const szEl = document.getElementById('idbSizeLbl');
    const isPrimary = (function(){ try{ return localStorage.getItem('aahl_idb_primary_v2') === '1'; }catch(_){ return false; } })();
    if(stEl){
      stEl.textContent = isPrimary
        ? '🚀 Per-Record v2 (Primary — سعة غير محدودة)'
        : '✅ Per-Record v2 (حفظ تفاضلي سريع)';
    }
    if(szEl){
      if(vCount != null){
        const parts = [`${vCount} زيارة · ${pCount || 0} مريض`];
        if(lastWriteStats.lastWriteMs) parts.push(`${lastWriteStats.lastWriteMs}ms`);
        szEl.textContent = parts.join(' · ');
      }else if(bytes != null){
        const kb = (bytes / 1024).toFixed(1);
        const mb = (bytes / (1024 * 1024)).toFixed(2);
        szEl.textContent = bytes > 1024 * 1024 ? `${mb} MB` : `${kb} KB`;
      }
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
  }

  function applyHydratedState(parsed){
    if(!parsed || typeof parsed !== 'object') return;
    if(Array.isArray(parsed.visits)) state.visits = parsed.visits;
    if(Array.isArray(parsed.patients)) state.patients = parsed.patients;
    if(Array.isArray(parsed.catalog) && parsed.catalog.length) state.catalog = parsed.catalog;
    if(Array.isArray(parsed.partners) && parsed.partners.length) state.partners = parsed.partners;
    if(Array.isArray(parsed.expenses)) state.expenses = parsed.expenses;
    if(parsed.doctorRates && typeof parsed.doctorRates === 'object') state.doctorRates = parsed.doctorRates;
    if(Array.isArray(parsed.homeVisits)) state.homeVisits = parsed.homeVisits;
    if(Array.isArray(parsed.outlabs)) state.outlabs = parsed.outlabs;
    if(Array.isArray(parsed.qcLogs)) state.qcLogs = parsed.qcLogs;
    if(Array.isArray(parsed.qcControls)) state.qcControls = parsed.qcControls;
    if(Array.isArray(parsed.reagents)) state.reagents = parsed.reagents;
    if(Array.isArray(parsed.auditLog)) state.auditLog = parsed.auditLog;
    if(Array.isArray(parsed.deletedVisitIds)) state.deletedVisitIds = parsed.deletedVisitIds;
    if(parsed.deletedVisitMeta && typeof parsed.deletedVisitMeta === 'object') state.deletedVisitMeta = parsed.deletedVisitMeta;
    if(parsed.catalogOverrides) state.catalogOverrides = parsed.catalogOverrides;
    if(parsed.customFormulas) state.customFormulas = parsed.customFormulas;
    if(parsed.settings) state.settings = Object.assign({}, state.settings, parsed.settings);
    if(typeof window.scApplyCatalogOverrides === 'function') window.scApplyCatalogOverrides();
  }

  async function initIdbRecoveryAndMirror(){
    try{
      const loaded = await loadFullStateFromV2();
      const curVisits = (state && Array.isArray(state.visits)) ? state.visits.filter(v => !v.demo).length : 0;
      const forceHydrate = !!root._aahlPendingIdbRehydrate;

      if(loaded && loaded.data){
        const parsed = loaded.data;
        const idbVisits = (parsed && Array.isArray(parsed.visits)) ? parsed.visits.filter(v => !v.demo).length : 0;
        // Restore when in IndexedDB Primary Mode OR when localStorage was cleared/empty (0 real visits)
        if(forceHydrate || (curVisits === 0 && idbVisits > 0)){
          applyHydratedState(parsed);
          root._aahlPendingIdbRehydrate = false;
          seedFingerprintsFromState(state);
          // If restored from legacy blob v1, immediately promote to per-record v2 stores
          if(loaded.source === 'legacy-blob-v1'){
            putStateIncremental(state, { forceAll: true }).catch(() => {});
          }
          if(typeof renderAll === 'function') renderAll();
          if(typeof toast === 'function' && idbVisits > 0 && !forceHydrate){
            toast(`⚡ تم استرجاع ${idbVisits} زيارة من محرك IndexedDB Per-Record v2 بنجاح`);
          }
        } else {
          // Mirror current state into per-record v2 stores cleanly
          await putStateIncremental(state, { forceAll: loaded.source !== 'per-record-v2' });
        }
        updateIdbStatusUi(loaded.bytes || null, (state.visits || []).length, (state.patients || []).length);
      } else {
        await putStateIncremental(state, { forceAll: true });
        updateIdbStatusUi(null, (state.visits || []).length, (state.patients || []).length);
      }
      await refreshArchiveStats();
      if(typeof window.refreshCloudArchiveIndexUI === 'function'){
        window.refreshCloudArchiveIndexUI().catch(() => {});
      }
    }catch(_e){
      const stEl = document.getElementById('idbStatusLbl');
      if(stEl) stEl.textContent = '⚠️ غير مدعوم في هذا الوضع';
    }
  }

  function registerPwaServiceWorker(){
    const swLbl = document.getElementById('swStatusLbl');
    if('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')){
      let notifiedUpdate = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if(notifiedUpdate) return;
        notifiedUpdate = true;
        if(typeof toast === 'function') toast('✨ تم تثبيت تحديث جديد في الخلفية — أعد تحميل الصفحة في أي وقت مناسب لتفعيله', 'ok');
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
        const ver = (root.AAHL && root.AAHL.config && root.AAHL.config.APP_VERSION) ? ('v' + root.AAHL.config.APP_VERSION) : 'v4';
        if(swLbl) swLbl.textContent = `✅ جاهز للعمل Offline (${ver})`;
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
          if(typeof toast === 'function') toast('🎉 تم تثبيت التطبيق بنجاح على جهازك!');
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
  // Flush any pending incremental IndexedDB writes before tab close / mobile app switch
  document.addEventListener('visibilitychange', () => {
    if(document.visibilityState === 'hidden' && pendingStateRef){
      scheduleIncrementalWrite(pendingStateRef, true);
    }
  });
  window.addEventListener('pagehide', () => {
    if(pendingStateRef) scheduleIncrementalWrite(pendingStateRef, true);
  });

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
    if(root._aahlPendingIdbRehydrate){
      initIdbRecoveryAndMirror();
    }else{
      setTimeout(initIdbRecoveryAndMirror, 250);
    }
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootPwaEngine);
  else bootPwaEngine();
})();
/* ==================== END PWA & INDEXEDDB PER-RECORD ENGINE v2 ==================== */

  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
