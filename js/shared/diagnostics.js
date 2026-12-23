/**
 * AAHL Lab — System Diagnostics, Structured Error Logger & Firebase Health Probe (js/shared/diagnostics.js)
 * Replaces silent catch blocks with inspectable telemetry and 1-click Firebase Rules/Auth diagnostics.
 */
(function(root){
  'use strict';
  const AAHL = root.AAHL = root.AAHL || {};

  const MAX_LOGS = 120;
  const logs = [];

  function push(level, source, message, detail){
    const entry = {
      ts: new Date().toISOString(),
      level: level || 'info',
      source: String(source || 'app'),
      message: String(message || ''),
      detail: detail ? (detail instanceof Error ? (detail.message || String(detail)) : String(detail)) : ''
    };
    logs.push(entry);
    if(logs.length > MAX_LOGS) logs.shift();
    if(AAHL.events) AAHL.events.emit('diag:log', entry);
    return entry;
  }

  function info(source, message, detail){ return push('info', source, message, detail); }
  function warn(source, message, detail){ return push('warn', source, message, detail); }
  function error(source, message, detail){ return push('error', source, message, detail); }

  function getLogs(levelFilter){
    if(!levelFilter || levelFilter === 'all') return logs.slice().reverse();
    return logs.filter(l => l.level === levelFilter).reverse();
  }

  function clearLogs(){
    logs.length = 0;
  }

  async function probeEndpoint(label, url){
    const started = Date.now();
    try{
      const res = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' });
      const ms = Date.now() - started;
      return {
        label,
        ok: res.ok || res.status === 404,
        status: res.status,
        ms,
        note: res.ok ? 'متصل ✓' : (res.status === 404 ? 'متاح (فارغ بعد)' : (res.status === 403 ? 'مرفوض — سجّل دخول Firebase Auth' : (res.status === 401 ? 'الجلسة منتهية — أعد تسجيل الدخول' : ('HTTP ' + res.status))))
      };
    }catch(err){
      return {
        label,
        ok: false,
        status: 0,
        ms: Date.now() - started,
        note: 'تعذر الاتصال (' + (err && err.message ? err.message : 'Offline') + ')'
      };
    }
  }

  async function runFirebaseHealthCheck(){
    const cfg = AAHL.config;
    const base = cfg ? cfg.getFirestoreBaseUrl() : 'https://firestore.googleapis.com/v1/projects/aahl-lab/databases/(default)/documents/lis_labs/aahl-lab-v1';
    const authStatus = (root.AAHLAuth && typeof root.AAHLAuth.getStatus === 'function')
      ? root.AAHLAuth.getStatus()
      : { signedIn: false, email: '' };

    const checks = await Promise.all([
      probeEndpoint('App Lock (meta/auth)', base + '/meta/auth'),
      probeEndpoint('Lab Config (meta/config)', base + '/meta/config'),
      probeEndpoint('Blockchain Portal (lab_to_lab/blockchain)', base + '/lab_to_lab/blockchain'),
      probeEndpoint('El-Rahma Portal (lab_to_lab/elrahma)', base + '/lab_to_lab/elrahma')
    ]);

    const summary = {
      checkedAt: new Date().toISOString(),
      online: typeof navigator !== 'undefined' ? !!navigator.onLine : true,
      version: cfg ? cfg.APP_VERSION : 'unknown',
      projectId: cfg ? cfg.getActiveProjectId() : 'aahl-lab',
      namespace: cfg ? cfg.getActiveNamespace() : 'lis_labs/aahl-lab-v1',
      firebaseAuthSignedIn: !!authStatus.signedIn,
      firebaseAuthEmail: authStatus.email || '',
      outboxPending: (AAHL.outbox && typeof AAHL.outbox.count === 'function') ? AAHL.outbox.count() : 0,
      checks,
      allOk: checks.every(c => c.ok)
    };
    info('diagnostics', `Health check: ${checks.filter(c => c.ok).length}/${checks.length} OK`);
    return summary;
  }

  AAHL.diag = Object.freeze({
    info,
    warn,
    error,
    getLogs,
    clearLogs,
    runFirebaseHealthCheck
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
