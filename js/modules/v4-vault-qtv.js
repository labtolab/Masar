/**
 * AAHL Lab — Dual-Screen Live Sync, Queue TV, Time-Machine & AES-256 Vault (js/modules/v4-vault-qtv.js)
 * Extracted modular engine registered via AAHL.registerModule('v4-vault-qtv').
 */
(function(root){
  'use strict';
  if(!root.AAHL || typeof root.AAHL.registerModule !== 'function') return;
  root.AAHL.registerModule('v4-vault-qtv', function(ctx){
  const { STORAGE_KEY, saveState, renderAll, getPatient, getCatalogMap, countVisitCompletedTests, toast, esc, lsGet, triggerBlobDownload } = ctx;
  /* ==================== LIS v4.0: DUAL-SCREEN LIVE SYNC + QUEUE TV + TIME-MACHINE + AES-256 VAULT ==================== */
  (function initAahlV4Engine(){
    const TAB_ID = 'tab_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now();
    let bcChannel = null;
    let suppressBroadcast = false;
    let qtvOpen = false;
    let qtvVoiceOn = false;
    let qtvPrivacyOn = false;
    let qtvClockTimer = null;
    let qtvKnownApproved = new Set();
    let sharedAudioCtx = null;

    // ---------- A. 0ms Multi-Window Live Sync (BroadcastChannel + storage fallback) ----------
    try{
      if(typeof BroadcastChannel !== 'undefined'){
        bcChannel = new BroadcastChannel('aahl_lab_live_sync_v4');
        bcChannel.onmessage = (ev) => {
          const msg = ev && ev.data;
          if(!msg || msg.sender === TAB_ID) return;
          if(msg.type === 'STATE_SYNC'){
            handleIncomingLiveSync();
          }
        };
      }
    }catch(_bcErr){}

    window.addEventListener('storage', (ev) => {
      if(ev && ev.key === STORAGE_KEY && ev.newValue){
        handleIncomingLiveSync();
      }
    });

    window.aahlBroadcastStateSync = function(){
      if(suppressBroadcast) return;
      try{
        if(bcChannel) bcChannel.postMessage({ type: 'STATE_SYNC', sender: TAB_ID, ts: Date.now() });
      }catch(_e){}
      if(qtvOpen) renderQueueTvBoard(true);
    };

    function handleIncomingLiveSync(){
      try{
        const raw = lsGet(STORAGE_KEY);
        if(!raw) return;
        const fresh = JSON.parse(raw);
        if(!fresh || typeof fresh !== 'object') return;
        suppressBroadcast = true;
        ctx.setState(fresh);
        if(typeof renderAll === 'function') renderAll();
        if(qtvOpen) renderQueueTvBoard(true);
        const dot = document.getElementById('dualSyncDot');
        if(dot){
          dot.classList.add('pulse-now');
          setTimeout(() => dot.classList.remove('pulse-now'), 900);
        }
      }catch(_e){
      }finally{
        suppressBroadcast = false;
      }
    }

    // ---------- B. Waiting-Room Queue TV Display + WebAudio Chime + Arabic Speech ----------
    function playHospitalChime(){
      try{
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if(!AudioCtx) return;
        if(!sharedAudioCtx || sharedAudioCtx.state === 'closed'){
          sharedAudioCtx = new AudioCtx();
        }
        if(sharedAudioCtx.state === 'suspended' && typeof sharedAudioCtx.resume === 'function'){
          sharedAudioCtx.resume().catch(() => {});
        }
        const aCtx = sharedAudioCtx;
        const notes = [523.25, 659.25, 783.99];
        notes.forEach((freq, idx) => {
          const osc = aCtx.createOscillator();
          const gain = aCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, aCtx.currentTime + idx * 0.16);
          gain.gain.setValueAtTime(0.14, aCtx.currentTime + idx * 0.16);
          gain.gain.exponentialRampToValueAtTime(0.001, aCtx.currentTime + idx * 0.16 + 0.45);
          osc.connect(gain);
          gain.connect(aCtx.destination);
          osc.start(aCtx.currentTime + idx * 0.16);
          osc.stop(aCtx.currentTime + idx * 0.16 + 0.46);
        });
      }catch(_e){}
    }

    function speakArabicCallout(patientName, visitId){
      if(!qtvVoiceOn) return;
      playHospitalChime();
      try{
        if(typeof window.speechSynthesis === 'undefined') return;
        const cleanName = qtvPrivacyOn ? maskNameForPrivacy(patientName) : patientName;
        const text = `التقرير جاهز للاستلام. ${cleanName}`;
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ar-EG';
        u.rate = 0.92;
        window.speechSynthesis.cancel();
        setTimeout(() => window.speechSynthesis.speak(u), 520);
      }catch(_e){}
    }

    function maskNameForPrivacy(name){
      const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
      if(parts.length <= 1) return parts[0] || 'مريض';
      return parts[0] + ' ' + parts[1].charAt(0) + '.';
    }

    function getTodayIsoPrefix(){
      const d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
    }

    function computeVisitProgress(v, map){
      if(typeof countVisitCompletedTests === 'function'){
        return countVisitCompletedTests(v, map);
      }
      const tests = Array.isArray(v && v.tests) ? v.tests : [];
      const res = (v && v.results) || {};
      let done = 0;
      tests.forEach(c => {
        const val = res[c];
        if(val && typeof val === 'object'){
          if(Object.values(val).some(x => String(x || '').trim() !== '')) done++;
        } else if(val !== undefined && val !== null && String(val).trim() !== ''){
          done++;
        }
      });
      const total = tests.length;
      return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
    }

    function renderQueueTvBoard(detectNewApproved){
      const overlay = document.getElementById('queueTvOverlay');
      if(!overlay) return;
      const labName = (state && state.settings && state.settings.labName) || 'AAHL LAB';
      const titleEl = document.getElementById('qtvLabTitle');
      if(titleEl) titleEl.textContent = `${labName} — شاشة متابعة النتائج`;

      const todayStr = getTodayIsoPrefix();
      const map = (typeof getCatalogMap === 'function') ? getCatalogMap() : {};
      const visits = ((state && Array.isArray(state.visits)) ? state.visits : [])
        .filter(v => v && !v.demo && String(v.date || v.createdAt || '').startsWith(todayStr));

      const ready = visits.filter(v => v.status === 'approved')
        .sort((a,b) => String(b.approvedAt || b.updatedAt || b.createdAt || '').localeCompare(String(a.approvedAt || a.updatedAt || a.createdAt || '')));
      const inProg = visits.filter(v => v.status !== 'approved')
        .sort((a,b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

      if(detectNewApproved){
        ready.forEach(v => {
          if(!qtvKnownApproved.has(v.id)){
            const pat = (typeof getPatient === 'function' ? getPatient(v.patientId) : null) || { name: v.id };
            speakArabicCallout(pat.name || v.id, v.id);
          }
        });
      }
      qtvKnownApproved = new Set(ready.map(v => v.id));

      const rc = document.getElementById('qtvReadyCount');
      const pc = document.getElementById('qtvProgCount');
      if(rc) rc.textContent = String(ready.length);
      if(pc) pc.textContent = String(inProg.length);

      const readyEl = document.getElementById('qtvReadyList');
      const progEl = document.getElementById('qtvProgList');

      if(readyEl){
        readyEl.innerHTML = ready.length ? ready.map(v => {
          const pat = (typeof getPatient === 'function' ? getPatient(v.patientId) : null) || { name: v.id };
          const dispName = qtvPrivacyOn ? maskNameForPrivacy(pat.name) : (pat.name || v.id);
          const tStr = v.approvedAt ? new Date(v.approvedAt).toLocaleTimeString('ar-EG', { hour:'2-digit', minute:'2-digit' }) : '';
          return `<div class="qtv-card qtv-card-ready">
            <div class="qtv-card-main">
              <div class="qtv-pat-name">${esc(dispName)}</div>
              <div class="qtv-pat-meta">${esc(v.id)}${tStr ? ' · ' + esc(tStr) : ''}</div>
            </div>
            <div class="qtv-pill-ready">✅ جاهز للاستلام</div>
          </div>`;
        }).join('') : '<div class="qtv-empty">لا توجد تقارير جاهزة للاستلام اليوم حتى الآن</div>';
      }

      if(progEl){
        progEl.innerHTML = inProg.length ? inProg.map(v => {
          const pat = (typeof getPatient === 'function' ? getPatient(v.patientId) : null) || { name: v.id };
          const dispName = qtvPrivacyOn ? maskNameForPrivacy(pat.name) : (pat.name || v.id);
          const prog = computeVisitProgress(v, map);
          const stLbl = v.status === 'review' ? '🔍 قيد المراجعة الطبية' : '🔬 جاري التحليل';
          return `<div class="qtv-card qtv-card-prog">
            <div class="qtv-card-main">
              <div class="qtv-pat-name">${esc(dispName)}</div>
              <div class="qtv-pat-meta">${esc(v.id)} · ${stLbl} (${prog.done}/${prog.total})</div>
              <div class="qtv-bar"><div class="qtv-bar-fill" style="width:${prog.pct}%"></div></div>
            </div>
            <div class="qtv-pill-prog">${prog.pct}%</div>
          </div>`;
        }).join('') : '<div class="qtv-empty">لا توجد عينات قيد التحليل حالياً</div>';
      }
    }

    function updateQtvClock(){
      const now = new Date();
      const cEl = document.getElementById('qtvClock');
      const dEl = document.getElementById('qtvDate');
      if(cEl) cEl.textContent = now.toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
      if(dEl) dEl.textContent = now.toLocaleDateString('ar-EG', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
    }

    function openQueueTv(){
      const ov = document.getElementById('queueTvOverlay');
      if(!ov) return;
      qtvOpen = true;
      ov.style.display = 'flex';
      // Seed known approved so we don't announce old visits on open
      const todayStr = getTodayIsoPrefix();
      qtvKnownApproved = new Set(((state && state.visits) || [])
        .filter(v => v && v.status === 'approved' && String(v.date || v.createdAt || '').startsWith(todayStr))
        .map(v => v.id));
      renderQueueTvBoard(false);
      updateQtvClock();
      if(qtvClockTimer) clearInterval(qtvClockTimer);
      qtvClockTimer = setInterval(updateQtvClock, 1000);
    }

    function closeQueueTv(){
      const ov = document.getElementById('queueTvOverlay');
      if(ov) ov.style.display = 'none';
      qtvOpen = false;
      if(qtvClockTimer){ clearInterval(qtvClockTimer); qtvClockTimer = null; }
      try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(_e){}
    }

    document.getElementById('btnOpenQueueTv')?.addEventListener('click', openQueueTv);
    document.getElementById('qtvCloseBtn')?.addEventListener('click', closeQueueTv);
    document.getElementById('qtvFsBtn')?.addEventListener('click', () => {
      const ov = document.getElementById('queueTvOverlay');
      if(!ov) return;
      if(!document.fullscreenElement){
        ov.requestFullscreen?.().catch(()=>{});
      }else{
        document.exitFullscreen?.().catch(()=>{});
      }
    });
    document.getElementById('qtvVoiceBtn')?.addEventListener('click', (e) => {
      qtvVoiceOn = !qtvVoiceOn;
      e.currentTarget.textContent = qtvVoiceOn ? '🔊 الصوت: مفعّل' : '🔇 الصوت: مغلق';
      e.currentTarget.classList.toggle('qtv-btn-on', qtvVoiceOn);
      if(qtvVoiceOn) playHospitalChime();
    });
    document.getElementById('qtvPrivacyBtn')?.addEventListener('click', (e) => {
      qtvPrivacyOn = !qtvPrivacyOn;
      e.currentTarget.textContent = qtvPrivacyOn ? '🙈 الاسم مختصر' : '👁️ الاسم كامل';
      e.currentTarget.classList.toggle('qtv-btn-on', qtvPrivacyOn);
      renderQueueTvBoard(false);
    });
    document.getElementById('qtvPopoutBtn')?.addEventListener('click', () => {
      const url = new URL(window.location.href);
      url.searchParams.set('tv', '1');
      window.open(url.toString(), 'AAHL_Queue_TV', 'width=1280,height=780');
    });

    // Auto-open Queue TV if URL has ?tv=1
    try{
      if(new URLSearchParams(window.location.search).get('tv') === '1'){
        setTimeout(openQueueTv, 450);
      }
    }catch(_e){}

    // ---------- C. Local Time-Machine (Rolling 30 IndexedDB Snapshots) ----------
    const TM_IDB_NAME = 'AAHL_LAB_DB_v1';
    const TM_IDB_STORE = 'kv_store';
    const TM_INDEX_KEY = 'aahl_tm_snapshots_v1';
    const TM_MAX_SNAPS = 30;
    let lastTmHash = '';

    function tmOpenDb(){
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(TM_IDB_NAME, 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if(!db.objectStoreNames.contains(TM_IDB_STORE)) db.createObjectStore(TM_IDB_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }

    function tmGet(key){
      return tmOpenDb().then(db => new Promise((resolve, reject) => {
        const tx = db.transaction(TM_IDB_STORE, 'readonly');
        const req = tx.objectStore(TM_IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }));
    }

    function tmPut(key, val){
      return tmOpenDb().then(db => new Promise((resolve, reject) => {
        const tx = db.transaction(TM_IDB_STORE, 'readwrite');
        tx.objectStore(TM_IDB_STORE).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      }));
    }

    function tmDel(key){
      return tmOpenDb().then(db => new Promise((resolve, reject) => {
        const tx = db.transaction(TM_IDB_STORE, 'readwrite');
        tx.objectStore(TM_IDB_STORE).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      }));
    }

    async function saveTimeMachineSnapshot(reason, force){
      try{
        const json = JSON.stringify(state);
        const quickHash = json.length + '_' + ((state.visits||[]).length) + '_' + ((state.patients||[]).length) + '_' + ((state.visits && state.visits[0] && state.visits[0].updatedAt) || '');
        if(!force && quickHash === lastTmHash) return false;
        lastTmHash = quickHash;

        const id = 'tm_' + Date.now();
        const meta = {
          id,
          createdAt: new Date().toISOString(),
          reason: reason || 'تلقائي',
          visits: (state.visits || []).length,
          patients: (state.patients || []).length,
          kb: Math.max(1, Math.round(json.length / 1024))
        };
        await tmPut(id, json);
        let list = (await tmGet(TM_INDEX_KEY)) || [];
        if(!Array.isArray(list)) list = [];
        list.unshift(meta);
        while(list.length > TM_MAX_SNAPS){
          const old = list.pop();
          if(old && old.id) await tmDel(old.id);
        }
        await tmPut(TM_INDEX_KEY, list);
        renderTimeMachineList();
        return true;
      }catch(_e){
        return false;
      }
    }

    async function renderTimeMachineList(){
      const box = document.getElementById('tmSnapList');
      if(!box) return;
      try{
        const list = (await tmGet(TM_INDEX_KEY)) || [];
        if(!list.length){
          box.innerHTML = '<div class="muted" style="font-size:12px;padding:10px;text-align:center">لا توجد لقطات بعد — اضغط «📸 حفظ لقطة الآن» لحفظ أول نقطة استعادة.</div>';
          return;
        }
        box.innerHTML = list.map(s => {
          const dt = new Date(s.createdAt).toLocaleString('ar-EG', { year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
          return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border:1px solid var(--border);border-radius:9px;background:rgba(15,23,42,0.04);flex-wrap:wrap">
            <div style="min-width:0">
              <div style="font-size:12.5px;font-weight:800;color:var(--navy)">⏱️ ${esc(dt)} <span style="font-size:10.5px;background:rgba(124,58,237,0.12);color:#6d28d9;padding:1px 7px;border-radius:999px;margin-right:4px">${esc(s.reason)}</span></div>
              <div class="muted" style="font-size:11px;margin-top:2px">${s.visits} زيارة · ${s.patients} مريض · ${s.kb} KB</div>
            </div>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn-outline btn-sm" data-tm-restore="${esc(s.id)}" style="font-size:11px;padding:4px 9px">⏪ استرجاع</button>
              <button type="button" class="btn-danger-soft btn-sm" data-tm-del="${esc(s.id)}" style="font-size:11px;padding:4px 8px">🗑️</button>
            </div>
          </div>`;
        }).join('');
      }catch(_e){
        box.innerHTML = '<div class="muted" style="font-size:12px;padding:8px">تعذّر قراءة لقطات IndexedDB</div>';
      }
    }

    document.getElementById('btnTmSnapNow')?.addEventListener('click', async () => {
      const ok = await saveTimeMachineSnapshot('لقطة يدوية', true);
      if(ok && typeof toast === 'function') toast('📸 تم حفظ لقطة جديدة في آلة الزمن بنجاح', 'ok');
    });

    document.getElementById('tmSnapList')?.addEventListener('click', async (e) => {
      const rBtn = e.target.closest('[data-tm-restore]');
      if(rBtn){
        const sid = rBtn.dataset.tmRestore;
        if(!confirm('هل تريد استرجاع حالة البرنامج إلى هذه اللقطة؟ (سيتم حفظ لقطة أمان لحالتك الحالية تلقائياً قبل الاسترجاع)')) return;
        await saveTimeMachineSnapshot('قبل الاسترجاع', true);
        const raw = await tmGet(sid);
        if(!raw){ toast('تعذّر العثور على بيانات اللقطة', 'err'); return; }
        try{
          const parsed = JSON.parse(raw);
          const keepGem = (window.state && window.state.settings && window.state.settings.geminiApiKey) || '';
          if(keepGem && parsed.settings && !parsed.settings.geminiApiKey) parsed.settings.geminiApiKey = keepGem;
          ctx.setState(parsed);
          saveState();
          if(typeof renderAll === 'function') renderAll();
          toast('⏪ تم الاسترجاع بنجاح من آلة الزمن!', 'ok');
        }catch(err){
          toast('خطأ أثناء قراءة اللقطة', 'err');
        }
        return;
      }
      const dBtn = e.target.closest('[data-tm-del]');
      if(dBtn){
        const sid = dBtn.dataset.tmDel;
        await tmDel(sid);
        let list = (await tmGet(TM_INDEX_KEY)) || [];
        list = list.filter(x => x.id !== sid);
        await tmPut(TM_INDEX_KEY, list);
        renderTimeMachineList();
      }
    });

    // ---------- D. AES-256-GCM Encrypted Vault Export / Import (Web Crypto API) ----------
    async function deriveVaultKey(passphrase, saltBytes){
      const enc = new TextEncoder();
      const baseKey = await window.crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
      return window.crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
        baseKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      );
    }

    function u8ToB64(u8){
      let bin = '';
      const chunk = 0x8000;
      for(let i = 0; i < u8.length; i += chunk){
        bin += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
      }
      return btoa(bin);
    }

    function b64ToU8(b64){
      const bin = atob(b64);
      const u8 = new Uint8Array(bin.length);
      for(let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return u8;
    }

    document.getElementById('btnVaultExport')?.addEventListener('click', async () => {
      if(!(window.crypto && window.crypto.subtle)){
        toast('التشفير يتطلب HTTPS أو متصفح حديث', 'err');
        return;
      }
      const pwd = prompt('أدخل كلمة سر لتشفير النسخة الاحتياطية (AES-256):\n(احفظها جيداً لأنها مطلوبة لفك التشفير)');
      if(!pwd || pwd.trim().length < 4){
        if(pwd !== null) toast('كلمة السر يجب أن تكون 4 أحرف على الأقل', 'err');
        return;
      }
      try{
        const salt = window.crypto.getRandomValues(new Uint8Array(16));
        const iv = window.crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveVaultKey(pwd.trim(), salt);
        const plainBytes = new TextEncoder().encode(JSON.stringify(state));
        const cipherBuf = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plainBytes);
        const vaultObj = {
          format: 'AAHL_LAB_ENCRYPTED_VAULT_V1',
          cipher: 'AES-256-GCM',
          kdf: 'PBKDF2-SHA256-100000',
          createdAt: new Date().toISOString(),
          visits: (state.visits || []).length,
          salt: u8ToB64(salt),
          iv: u8ToB64(iv),
          data: u8ToB64(new Uint8Array(cipherBuf))
        };
        const blob = new Blob([JSON.stringify(vaultObj, null, 2)], { type: 'application/json' });
        const fn = `AAHL_Vault_${getTodayIsoPrefix()}.aahl-vault`;
        if(typeof triggerBlobDownload === 'function'){
          triggerBlobDownload(blob, fn);
        }else{
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = fn;
          a.click();
        }
        toast('🔐 تم تصدير الخزنة المشفّرة (AES-256-GCM) بنجاح', 'ok');
      }catch(err){
        toast('فشل التشفير: ' + (err.message || err), 'err');
      }
    });

    document.getElementById('btnVaultImport')?.addEventListener('click', () => {
      document.getElementById('vaultImportFile')?.click();
    });

    document.getElementById('vaultImportFile')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if(!file) return;
      try{
        const txt = await file.text();
        const vault = JSON.parse(txt);
        if(!vault || vault.format !== 'AAHL_LAB_ENCRYPTED_VAULT_V1' || !vault.data){
          toast('هذا الملف ليس خزنة مشفّرة صالحة (.aahl-vault)', 'err');
          return;
        }
        const pwd = prompt('أدخل كلمة سر الخزنة المشفّرة لفك التشفير والاسترجاع:');
        if(!pwd) return;
        const salt = b64ToU8(vault.salt);
        const iv = b64ToU8(vault.iv);
        const cipherBytes = b64ToU8(vault.data);
        const key = await deriveVaultKey(pwd.trim(), salt);
        const plainBuf = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipherBytes);
        const restored = JSON.parse(new TextDecoder().decode(plainBuf));
        await saveTimeMachineSnapshot('قبل استرجاع الخزنة', true);
        const keepGem = (state && state.settings && state.settings.geminiApiKey) || '';
        if(keepGem && restored.settings && !restored.settings.geminiApiKey) restored.settings.geminiApiKey = keepGem;
        ctx.setState(restored);
        saveState();
        if(typeof renderAll === 'function') renderAll();
        toast(`🔓 تم فك تشفير واسترجاع الخزنة بنجاح (${(state.visits||[]).length} زيارة)`, 'ok');
      }catch(err){
        toast('❌ كلمة السر غير صحيحة أو الملف تالف', 'err');
      }
    });

    // Boot Time-Machine list + auto-snapshot every 30 minutes + initial snapshot after 8s
    setTimeout(() => {
      renderTimeMachineList();
      saveTimeMachineSnapshot('تلقائي عند التشغيل', false);
    }, 4000);
    setInterval(() => {
      saveTimeMachineSnapshot('تلقائي (كل 30 دقيقة)', false);
    }, 30 * 60 * 1000);
  })();

  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
