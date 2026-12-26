/**
 * AAHL Lab — Live Hard-Disk Auto-Backup Engine (File System Access API) (js/modules/hdd-backup.js)
 * Extracted modular engine registered via AAHL.registerModule('hdd-backup').
 */
(function(root){
  'use strict';
  if(!root.AAHL || typeof root.AAHL.registerModule !== 'function') return;
  root.AAHL.registerModule('hdd-backup', function(ctx){
  const { saveState, getPatient, toast } = ctx;
/* ==================== LIVE HARD-DISK AUTO-BACKUP ENGINE (FILE SYSTEM ACCESS API) ==================== */
(function(){
  const IDB_NAME = 'AAHL_LAB_DB_v1';
  const IDB_STORE = 'kv_store';
  const HDD_HANDLE_KEY = 'hdd_backup_dir_handle';
  let hddDirHandle = null;
  let hddTimer = null;
  let hddBackupCount = 0;

  function openHddIdb(){
    return new Promise((resolve, reject) => {
      if(typeof indexedDB === 'undefined'){ reject(new Error('No IDB')); return; }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if(!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function saveDirHandle(handle){
    try{
      const db = await openHddIdb();
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(handle, HDD_HANDLE_KEY);
    }catch(_e){}
  }

  async function loadDirHandle(){
    try{
      const db = await openHddIdb();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(HDD_HANDLE_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    }catch(_e){ return null; }
  }

  async function clearDirHandle(){
    hddDirHandle = null;
    try{
      const db = await openHddIdb();
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(HDD_HANDLE_KEY);
    }catch(_e){}
  }

  async function ensurePermission(handle, askUser){
    if(!handle) return false;
    const opts = { mode: 'readwrite' };
    try{
      if((await handle.queryPermission(opts)) === 'granted') return true;
      if(askUser && (await handle.requestPermission(opts)) === 'granted') return true;
    }catch(_e){}
    return false;
  }

  async function writeFileToDir(dirHandle, filename, content){
    const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
  }

  function updateHddUi(statusText){
    const nameEl = document.getElementById('hddFolderNameLbl');
    const unlinkBtn = document.getElementById('btnHddUnlink');
    const stEl = document.getElementById('hddStatusMsg');
    if(nameEl){
      nameEl.textContent = hddDirHandle ? ('📁 ' + hddDirHandle.name) : 'غير محدد بعد';
      nameEl.style.color = hddDirHandle ? '#0d9488' : '#64748b';
    }
    if(unlinkBtn) unlinkBtn.style.display = hddDirHandle ? '' : 'none';
    if(statusText && stEl) stEl.textContent = statusText;
  }

  function downloadFallbackFile(filename, content, mime){
    const blob = new Blob([content], { type: mime || 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  function localDateISO(){
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function buildBackupPayloadString(){
    const st = (ctx && ctx.state) || (typeof state !== 'undefined' ? state : window.state) || {};
    const safeSettings = Object.assign({}, st.settings || {}, { geminiKey: '', geminiApiKey: '', fbApiKey: '' });
    return JSON.stringify({
      exportedAt: new Date().toISOString(),
      app: 'AAHL Lab LIS v' + ((root.AAHL && root.AAHL.config && root.AAHL.config.APP_VERSION) || '4'),
      visits: st.visits || [],
      patients: st.patients || [],
      deletedVisitIds: st.deletedVisitIds || [],
      partners: st.partners || [],
      doctorRates: st.doctorRates || {},
      homeVisits: st.homeVisits || [],
      outlabs: st.outlabs || [],
      catalog: st.catalog || [],
      catalogOverrides: st.catalogOverrides || {},
      customFormulas: st.customFormulas || {},
      qcControls: st.qcControls || [],
      qcLogs: st.qcLogs || [],
      expenses: st.expenses || [],
      reagents: st.reagents || [],
      auditLog: st.auditLog || [],
      settings: safeSettings
    }, null, 2);
  }

  window.aahlRunHddBackup = async function(silent, askPermission){
    const todayStr = localDateISO();
    const payload = buildBackupPayloadString();
    const kb = (payload.length / 1024).toFixed(1);

    if(!hddDirHandle){
      if(!silent){
        // Graceful fallback download if browser doesn't support File System Access API or no folder picked yet
        downloadFallbackFile(`AAHL_Lab_Backup_${todayStr}.json`, payload, 'application/json');
        const lastEl = document.getElementById('hddLastBackupLbl');
        if(lastEl) lastEl.textContent = `${new Date().toLocaleTimeString('ar-EG')} (${kb} KB - تنزيل)`;
        if(typeof toast === 'function') toast(`💾 تم تنزيل النسخة الاحتياطية (${kb} KB)`);
      }
      return false;
    }

    const ok = await ensurePermission(hddDirHandle, !!askPermission);
    if(!ok){
      if(!silent){
        updateHddUi('⚠️ يرجى الضغط على «📂 اختيار مجلد على الهارد» أو «💾 حفظ نسخة الآن» لتجديد إذن الكتابة في المجلد.');
        if(typeof toast === 'function') toast('يرجى السماح بالكتابة في مجلد النسخ الاحتياطي');
      }
      return false;
    }

    try{
      await writeFileToDir(hddDirHandle, 'AAHL_Lab_Latest_Backup.json', payload);
      await writeFileToDir(hddDirHandle, `AAHL_Lab_Backup_${todayStr}.json`, payload);
      hddBackupCount++;
      const timeStr = new Date().toLocaleTimeString('ar-EG');
      const lastEl = document.getElementById('hddLastBackupLbl');
      if(lastEl) lastEl.textContent = `✅ ${timeStr} (${kb} KB)`;
      updateHddUi(`✅ تم الحفظ التلقائي بنجاح في مجلد «${hddDirHandle.name}» (أحدث نسخة + أرشيف ${todayStr} · ${kb} KB).`);
      if(!silent && typeof toast === 'function'){
        toast(`💽 تم حفظ النسخة الاحتياطية مباشرة على الهارد في «${hddDirHandle.name}» (${kb} KB)`);
      }
      return true;
    }catch(err){
      if(!silent){
        updateHddUi('⚠️ تعذر الكتابة في المجلد: ' + (err.message || err));
        if(typeof toast === 'function') toast('تعذر الحفظ على الهارد: ' + (err.message || err));
      }
      return false;
    }
  };

  async function exportDailyCsvToHdd(){
    const st = (ctx && ctx.state) || (typeof state !== 'undefined' ? state : window.state) || {};
    const todayStr = localDateISO();
    const visits = (st.visits || []).filter(v => String(v.date || v.createdAt || '').slice(0, 10) === todayStr);
    const rows = [['Visit ID', 'Date', 'Patient Name', 'Partner', 'Tests Count', 'Total (EGP)', 'Paid (EGP)', 'Status']];
    visits.forEach(v => {
      const p = (typeof getPatient === 'function') ? (getPatient(v.patientId) || {}) : {};
      rows.push([
        v.id || '', todayStr, p.name || '', v.partnerName || 'Walk-in',
        (v.tests || []).length, Number(v.net ?? v.total ?? v.subtotal ?? 0), Number(v.paid || 0), v.status || ''
      ]);
    });
    const csv = '\uFEFF' + rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
    const fname = `AAHL_Daily_Visits_${todayStr}.csv`;

    if(hddDirHandle && await ensurePermission(hddDirHandle, true)){
      await writeFileToDir(hddDirHandle, fname, csv);
      if(typeof toast === 'function') toast(`📊 تم حفظ ${fname} مباشرة داخل «${hddDirHandle.name}»!`);
    } else {
      downloadFallbackFile(fname, csv, 'text/csv;charset=utf-8');
      if(typeof toast === 'function') toast(`📊 تم تنزيل ${fname} (${visits.length} زيارة اليوم)`);
    }
  }

  function scheduleHddTimer(){
    if(hddTimer) clearInterval(hddTimer);
    const mins = Number(document.getElementById('hddAutoIntervalSel')?.value ?? (state.settings && state.settings.hddBackupMins) ?? 15);
    if(mins > 0){
      hddTimer = setInterval(() => {
        if(hddDirHandle) window.aahlRunHddBackup(true, false);
      }, mins * 60 * 1000);
    }
  }

  async function pickHddFolder(){
    if(typeof window.showDirectoryPicker !== 'function'){
      alert('متصفح هذا الجهاز لا يدعم الربط المباشر بالمجلدات (الميزة مدعومة في Chrome / Edge على الكمبيوتر). سيتم تنزيل النسخة الاحتياطية مباشرة الآن.');
      window.aahlRunHddBackup(false, false);
      return;
    }
    try{
      const handle = await window.showDirectoryPicker({ id: 'aahl-lab-backups', mode: 'readwrite' });
      hddDirHandle = handle;
      await saveDirHandle(handle);
      updateHddUi(`✅ تم ربط مجلد «${handle.name}» بنجاح — جاري حفظ أول نسخة احتياطية...`);
      await window.aahlRunHddBackup(false, true);
      scheduleHddTimer();
    }catch(err){
      if(err && err.name !== 'AbortError'){
        updateHddUi('⚠️ لم يتم اختيار مجلد: ' + (err.message || err));
      }
    }
  }

  async function bootHddBackupEngine(){
    document.getElementById('btnHddPickDir')?.addEventListener('click', pickHddFolder);
    document.getElementById('btnHddBackupNow')?.addEventListener('click', () => window.aahlRunHddBackup(false, true));
    document.getElementById('btnHddExportCsv')?.addEventListener('click', exportDailyCsvToHdd);
    document.getElementById('btnHddUnlink')?.addEventListener('click', async () => {
      await clearDirHandle();
      updateHddUi('تم فك ربط مجلد الهارد.');
      if(typeof toast === 'function') toast('تم فك ربط مجلد النسخ الاحتياطي');
    });
    const sel = document.getElementById('hddAutoIntervalSel');
    if(sel){
      if(state.settings && state.settings.hddBackupMins !== undefined) sel.value = String(state.settings.hddBackupMins);
      sel.addEventListener('change', () => {
        if(state.settings) state.settings.hddBackupMins = Number(sel.value);
        if(typeof saveState === 'function') saveState();
        scheduleHddTimer();
      });
    }

    const savedHandle = await loadDirHandle();
    if(savedHandle){
      hddDirHandle = savedHandle;
      const hasPerm = await ensurePermission(savedHandle, false);
      updateHddUi(hasPerm
        ? `✅ مجلد «${savedHandle.name}» جاهز للحفظ التلقائي المباشر.`
        : `📁 المجلد «${savedHandle.name}» محفوظ — اضغط «💾 حفظ نسخة الآن» لتفعيل إذن الكتابة لهذه الجلسة.`);
      scheduleHddTimer();
    }
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(bootHddBackupEngine, 500));
  else setTimeout(bootHddBackupEngine, 500);
})();
/* ==================== END LIVE HARD-DISK AUTO-BACKUP ENGINE ==================== */

  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
