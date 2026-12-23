/**
 * AAHL Lab — System Health, Outbox & Firebase Diagnostics UI Controller (js/modules/diagnostics-panel.js)
 * Registered cleanly via AAHL.registerModule('diagnostics-panel').
 */
(function(root){
  'use strict';
  if(!root.AAHL || typeof root.AAHL.registerModule !== 'function') return;

  root.AAHL.registerModule('diagnostics-panel', function(ctx){
    const { toast, esc } = ctx;

    function refreshSummary(){
      const verEl = document.getElementById('diagAppVersionLbl');
      const modEl = document.getElementById('diagModulesLbl');
      const outEl = document.getElementById('diagOutboxLbl');
      const errEl = document.getElementById('diagErrorsLbl');
      const logBox = document.getElementById('diagLogsBox');

      if(verEl && root.AAHL.config){
        verEl.textContent = `LIS v${root.AAHL.config.APP_VERSION} · ${root.AAHL.config.getActiveProjectId()}`;
      }
      if(modEl && typeof root.AAHL.listModules === 'function'){
        const mods = root.AAHL.listModules();
        modEl.textContent = `${mods.length} وحدات نشطة ✓`;
        modEl.title = mods.join(', ');
      }
      if(outEl && root.AAHL.outbox){
        const cnt = root.AAHL.outbox.count();
        outEl.textContent = cnt > 0 ? `⏳ ${cnt} عملية بالانتظار` : '✅ فارغ (متزامن)';
        outEl.style.color = cnt > 0 ? 'var(--status-warn)' : 'var(--status-ok)';
      }
      if(errEl && root.AAHL.diag){
        const errs = root.AAHL.diag.getLogs('error').length + root.AAHL.diag.getLogs('warn').length;
        errEl.textContent = errs > 0 ? `⚠️ ${errs} تنبيه` : '✅ 0 أخطاء';
        errEl.style.color = errs > 0 ? 'var(--status-warn)' : 'var(--status-ok)';
      }
      if(logBox && root.AAHL.diag){
        const entries = root.AAHL.diag.getLogs('all').slice(0, 15);
        if(!entries.length){
          logBox.innerHTML = '<div style="opacity:.7">لا توجد سجلات أخطاء أو تنبيهات حتى الآن — النظام يعمل بسلاسة ✓</div>';
        }else{
          logBox.innerHTML = entries.map(e => {
            const icon = e.level === 'error' ? '🔴' : (e.level === 'warn' ? '🟡' : '🟢');
            const t = String(e.ts || '').slice(11, 19);
            return `<div>${icon} [${esc(t)}] <b>${esc(e.source)}</b>: ${esc(e.message)}${e.detail ? ' — ' + esc(e.detail) : ''}</div>`;
          }).join('');
        }
      }
    }

    const probeBtn = document.getElementById('btnRunFirebaseDiag');
    if(probeBtn){
      probeBtn.addEventListener('click', async () => {
        const resBox = document.getElementById('diagProbeResults');
        probeBtn.disabled = true;
        probeBtn.textContent = '⏳ جاري فحص Firebase...';
        if(resBox) resBox.innerHTML = '<div class="muted" style="font-size:12px">جاري اختبار المسارات الأربعة وحالة التوثيق...</div>';
        try{
          const report = await root.AAHL.diag.runFirebaseHealthCheck();
          const authBadge = report.firebaseAuthSignedIn
            ? `🔒 Firebase Auth مسجّل (${esc(report.firebaseAuthEmail || 'Staff')})`
            : '🔓 وضع مفتوح (Firebase Auth غير مسجّل بعد)';
          if(resBox){
            resBox.innerHTML =
              `<div class="diag-probe-row ${report.firebaseAuthSignedIn ? 'ok' : ''}"><span>حالة التوثيق (Firebase Auth)</span><span>${authBadge}</span></div>` +
              report.checks.map(c =>
                `<div class="diag-probe-row ${c.ok ? 'ok' : 'bad'}">` +
                  `<span>${c.ok ? '✅' : '❌'} ${esc(c.label)}</span>` +
                  `<span>${esc(c.note)} · ${c.ms}ms (HTTP ${c.status || 'ERR'})</span>` +
                `</div>`
              ).join('');
          }
          toast(report.allOk ? '✅ جميع مسارات Firebase متصلة وتعمل بنجاح!' : '⚠️ بعض مسارات Firebase تحتاج تسجيل دخول أو مراجعة القواعد', report.allOk ? 'ok' : 'err');
        }catch(err){
          toast('تعذر إتمام الفحص: ' + (err && err.message ? err.message : ''), 'err');
        }finally{
          probeBtn.disabled = false;
          probeBtn.textContent = '🧪 فحص اتصال وصلاحيات Firebase';
          refreshSummary();
        }
      });
    }

    const flushBtn = document.getElementById('btnFlushSyncOutbox');
    if(flushBtn){
      flushBtn.addEventListener('click', async () => {
        if(!root.AAHL.outbox) return;
        flushBtn.disabled = true;
        try{
          const r = await root.AAHL.outbox.flush();
          toast(r.offline ? '⚠️ لا يوجد اتصال بالإنترنت حالياً' : `✅ تم تفريغ ${r.flushed} عملية (المتبقي: ${r.remaining})`, r.remaining === 0 ? 'ok' : '');
        }finally{
          flushBtn.disabled = false;
          refreshSummary();
        }
      });
    }

    const clearLogsBtn = document.getElementById('btnClearDiagLogs');
    if(clearLogsBtn){
      clearLogsBtn.addEventListener('click', () => {
        if(root.AAHL.diag) root.AAHL.diag.clearLogs();
        refreshSummary();
      });
    }

    if(root.AAHL.events){
      root.AAHL.events.on('outbox:changed', refreshSummary);
      root.AAHL.events.on('diag:log', refreshSummary);
      root.AAHL.events.on('module:booted', refreshSummary);
      root.AAHL.events.on('view:changed', (ev) => {
        if(ev && ev.view === 'settings') refreshSummary();
      });
    }
    refreshSummary();
    setTimeout(refreshSummary, 400);
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
