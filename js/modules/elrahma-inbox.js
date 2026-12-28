/**
 * AAHL Lab — El-Rahma Two-Way Portal Inbox & Pricing Engine (js/modules/elrahma-inbox.js)
 * Extracted modular engine registered via AAHL.registerModule('elrahma-inbox').
 */
(function(root){
  'use strict';
  if(!root.AAHL || typeof root.AAHL.registerModule !== 'function') return;
  root.AAHL.registerModule('elrahma-inbox', function(ctx){
  const { BUNDLES, saveState, renderAll, getPatient, getCatalogMap, getEffectiveTestPrice, getEffectiveBundlePrice, isBundleDisabledForPartner, pushVisitCulturesToMicro, enforceVisitApprovalIntegrity, isVisitTestCompleted, countVisitCompletedTests, openReportModal, switchView, triggerBlobDownload, toast, esc, isElrahmaVisit } = ctx;
/* ==================== ELRAHMA TWO-WAY PORTAL INBOX & PRICING ENGINE ==================== */
(function(){
  const RH_INBOX_URL = (window.AAHL && window.AAHL.config) ? window.AAHL.config.getPortalDocUrl('elrahma_inbox') : 'https://firestore.googleapis.com/v1/projects/aahl-lab/databases/(default)/documents/lis_labs/aahl-lab-v1/lab_to_lab/elrahma_inbox';
  let rhInboxOrders = [];
  let rhInboxBusy = false;

  function getSt(){ return (ctx && ctx.state) ? ctx.state : (typeof state !== 'undefined' ? state : window.state); }

  // Compute exact Elrahma per-test/bundle breakdown matching calcVisitSubtotalForPartner
  window.buildElrahmaPriceBreakdown = function(testCodes){
    const map = (typeof getCatalogMap === 'function') ? getCatalogMap() : {};
    const codeSet = new Set(testCodes || []);
    const covered = new Set();
    const items = [];
    let total = 0;

    if(typeof BUNDLES !== 'undefined' && Array.isArray(BUNDLES)){
      const sortedBundles = BUNDLES.filter(b => !(typeof isBundleDisabledForPartner === 'function' && isBundleDisabledForPartner(b.id, 'AL_RAHMA'))).sort((a,b) => (b.codes||[]).length - (a.codes||[]).length);
      sortedBundles.forEach(b => {
        if(b.codes && b.codes.length > 0 && b.codes.every(c => codeSet.has(c) && !covered.has(c))){
          const p = (typeof getEffectiveBundlePrice === 'function') ? Number(getEffectiveBundlePrice(b, 'AL_RAHMA') || 0) : Number(b.price || 0);
          items.push({ code: b.id, name: b.name + ' (باقة)', price: p, isBundle: true, codes: b.codes });
          total += p;
          b.codes.forEach(c => covered.add(c));
        }
      });
    }
    codeSet.forEach(c => {
      if(!covered.has(c) && map[c]){
        const t = map[c];
        const p = (typeof getEffectiveTestPrice === 'function') ? Number(getEffectiveTestPrice(t, 'AL_RAHMA') || 0) : Number(t.price || 0);
        items.push({ code: c, name: t.name || c, price: p, isBundle: false });
        total += p;
      }
    });
    return { items, total };
  };

  async function rhSaveInboxToCloud(orders){
    const body = {
      fields: {
        ordersJson: { stringValue: JSON.stringify(orders) },
        updatedAt: { stringValue: new Date().toISOString() },
        pendingCount: { integerValue: String(orders.filter(o => o.status === 'pending').length) }
      }
    };
    const res = await fetch(RH_INBOX_URL, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if(!res.ok) throw new Error('HTTP ' + res.status);
    return true;
  }

  // Push lab-side test deletion/edit or visit deletion back to Elrahma Portal Inbox & Ready Portal
  window.rhSyncVisitToPortalInbox = async function(visit, isDeleted){
    if(!visit) return;
    const isRh = (typeof isElrahmaVisit === 'function' && isElrahmaVisit(visit)) || visit.partnerId === 'AL_RAHMA' || !!visit.elrahmaOrderId;
    if(!isRh) return;
    try{
      // Refresh latest inbox first
      const res = await fetch(RH_INBOX_URL + '?t=' + Date.now(), { cache: 'no-store' });
      let orders = [];
      if(res.ok){
        const doc = await res.json();
        const raw = doc && doc.fields && doc.fields.ordersJson && doc.fields.ordersJson.stringValue;
        orders = raw ? JSON.parse(raw) : [];
        if(!Array.isArray(orders)) orders = [];
      }
      const match = orders.find(o =>
        (visit.elrahmaOrderId && String(o.id) === String(visit.elrahmaOrderId)) ||
        (visit.id && o.visitId && String(o.visitId) === String(visit.id))
      );
      if(match){
        const nowIso = new Date().toISOString();
        if(isDeleted){
          match.status = 'deleted_by_lab';
          match.tests = [];
          match.priceBreakdown = [];
          match.total = 0;
          match.updatedAt = nowIso;
          match.lastEditedBy = 'lab';
        } else {
          const bd = window.buildElrahmaPriceBreakdown(visit.tests || []);
          match.tests = Array.isArray(visit.tests) ? [...visit.tests] : [];
          match.priceBreakdown = bd.items;
          match.total = bd.total;
          match.updatedAt = nowIso;
          match.lastEditedBy = 'lab';
        }
        rhInboxOrders = orders;
        await rhSaveInboxToCloud(orders);
      }
      if(typeof window.rhPushToFirebase === 'function') await window.rhPushToFirebase(true, true);
    }catch(_e){}
  };

  function localDateISO(ms){
    const d = ms ? new Date(ms) : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  async function fetchLatestInboxOrdersRaw(){
    const res = await fetch(RH_INBOX_URL + '?t=' + Date.now(), { cache: 'no-store' });
    if(res.status === 404) return [];
    if(!res.ok) throw new Error('HTTP ' + res.status);
    const doc = await res.json();
    const raw = doc && doc.fields && doc.fields.ordersJson && doc.fields.ordersJson.stringValue;
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  }

  window.rhFetchInbox = async function(silent){
    if(rhInboxBusy) return rhInboxOrders;
    rhInboxBusy = true;
    const stEl = document.getElementById('rhInboxStatusLine');
    if(!silent && stEl) stEl.textContent = '⏳ جاري فحص الحالات الواردة والتعديلات من بوابة الرحمة...';
    try{
      rhInboxOrders = await fetchLatestInboxOrdersRaw();
      const st = getSt();
      const visitsArr = (st && Array.isArray(st.visits)) ? st.visits : [];
      const visitByOrderId = new Map();
      visitsArr.forEach(v => {
        if(v && v.elrahmaOrderId) visitByOrderId.set(String(v.elrahmaOrderId), v);
      });

      let localSyncedChanges = 0;
      rhInboxOrders.forEach(o => {
        const v = visitByOrderId.get(String(o.id));
        if(v){
          if(o.status === 'pending') o.status = 'received';
          // Apply post-receipt edits/test-deletions made from the Portal (never delete already-approved visits)
          if(o.lastEditedBy === 'portal' && o.updatedAt && String(o.updatedAt) > String(v.portalSyncedAt || '')){
            if(o.status === 'cancelled_by_portal'){
              if(v.status !== 'approved'){
                // Record tombstone so cloud sync never resurrects cancelled visit
                st.deletedVisitIds = Array.isArray(st.deletedVisitIds) ? st.deletedVisitIds : [];
                if(!st.deletedVisitIds.includes(v.id)){
                  st.deletedVisitIds.push(v.id);
                  if(st.deletedVisitIds.length > 500) st.deletedVisitIds = st.deletedVisitIds.slice(-500);
                }
                st.visits = st.visits.filter(x => x.id !== v.id);
                if(typeof ctx.deleteVisitFromFirebaseCloud === 'function'){
                  try{ ctx.deleteVisitFromFirebaseCloud(v.id); }catch(_){}
                }
                localSyncedChanges++;
              }
            } else if(Array.isArray(o.tests)){
              v.tests = [...o.tests];
              const bd = window.buildElrahmaPriceBreakdown(v.tests);
              v.subtotal = bd.total;
              v.net = Math.max(0, bd.total - Number(v.discount || 0));
              v.total = v.net;
              v.portalSyncedAt = o.updatedAt;
              v.updatedAt = o.updatedAt;
              if(typeof enforceVisitApprovalIntegrity === 'function'){
                enforceVisitApprovalIntegrity(v, getCatalogMap(), { touchTimestamp: false });
              }
              localSyncedChanges++;
            }
          }
        }
      });

      if(localSyncedChanges > 0){
        if(typeof saveState === 'function') saveState();
        if(typeof window.rhRenderVisits === 'function') try{ window.rhRenderVisits(); }catch(_){}
        if(typeof renderAll === 'function') try{ renderAll(); }catch(_){}
        if(typeof toast === 'function') toast(`🔄 تم تحديث ${localSyncedChanges} حالة بناءً على تعديلات بوابة الرحمة`);
      }

      renderRhInbox();
      if(typeof renderWorklist === 'function') try{ renderWorklist(); }catch(_){}
      if(!silent && stEl){
        const pend = rhInboxOrders.filter(o => o.status === 'pending').length;
        stEl.textContent = pend > 0
          ? `✅ تم التحديث — يوجد ${pend} حالة جديدة بانتظار استلام العينة.`
          : '✅ تم التحديث — لا توجد حالات معلّقة حالياً من بوابة الرحمة.';
      }
    }catch(err){
      if(!silent && stEl) stEl.textContent = '⚠️ تعذر فحص صندوق الوارد: ' + (err.message || err);
    }finally{
      rhInboxBusy = false;
    }
    return rhInboxOrders;
  };

  function renderRhInbox(){
    const wrap = document.getElementById('rhInboxListWrap');
    const badge = document.getElementById('rhInboxCountBadge');
    const acceptAllBtn = document.getElementById('rhBtnAcceptAllInbox');
    const pending = rhInboxOrders.filter(o => o.status === 'pending');
    if(badge){
      badge.textContent = pending.length + ' معلّقة';
      badge.style.background = pending.length > 0 ? 'rgba(245,158,11,0.2)' : 'rgba(13,148,136,0.14)';
      badge.style.color = pending.length > 0 ? '#b45309' : 'var(--teal-dark,#0f766e)';
      badge.style.border = pending.length > 0 ? '1px solid rgba(245,158,11,0.45)' : '1px solid rgba(13,148,136,0.3)';
    }
    if(acceptAllBtn){
      if(pending.length >= 2){
        const pendingTotal = pending.reduce((sum, o) => {
          const bd = window.buildElrahmaPriceBreakdown(o.tests || []);
          return sum + Number(bd.total || o.total || 0);
        }, 0);
        acceptAllBtn.style.display = '';
        acceptAllBtn.textContent = `✅ استلام الكل دفعة واحدة (${pending.length} حالات · ${pendingTotal.toLocaleString('en-US')} ج.م)`;
      } else {
        acceptAllBtn.style.display = 'none';
      }
    }
    if(!wrap) return;
    if(!pending.length){
      wrap.innerHTML = '<div class="rh-inbox-empty" style="padding:11px 14px;border-radius:10px;background:var(--bg,#f1f5f9);border:1px dashed var(--border,#cbd5e1);color:var(--muted,#475569);font-size:12.5px;font-weight:600">لا توجد حالات جديدة بانتظار الاستلام من بوابة الرحمة حالياً.</div>';
      return;
    }
    wrap.innerHTML = pending.map(o => {
      const bd = window.buildElrahmaPriceBreakdown(o.tests || []);
      const totalEgp = bd.total || Number(o.total || 0);
      const breakdownHtml = (bd.items.length ? bd.items : (o.priceBreakdown || [])).map(it =>
        `<span style="display:inline-flex;align-items:center;gap:5px;background:rgba(20,184,166,0.14);border:1px solid rgba(45,212,191,0.3);color:#ccfbf1;padding:3px 8px;border-radius:7px;font-size:11.5px;margin:2px">
          <b>${esc(it.name || it.code)}</b>
          <span style="color:#fbbf24;font-weight:800">${Number(it.price||0)} ج.م</span>
        </span>`
      ).join('');
      const createdLbl = o.createdAt ? new Date(o.createdAt).toLocaleString('ar-EG') : '';
      return `<div style="background:rgba(2,6,23,0.55);border:1px solid rgba(251,191,36,0.35);border-radius:12px;padding:12px 14px;margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px">
          <div>
            <div style="font-size:15px;font-weight:800;color:#f8fafc">
              👤 ${esc(o.patientName || '—')}
              <span style="font-size:12px;color:#94a3b8;font-weight:600;margin-right:8px">${esc(o.age || '')} ${esc(o.ageUnit || 'سنة')} · ${o.sex === 'Female' ? 'أنثى' : 'ذكر'}${o.phone ? ' · 📞 ' + esc(o.phone) : ''}</span>
            </div>
            <div style="font-size:11.5px;color:#94a3b8;margin-top:3px">رقم الطلب: <code style="color:#5eead4">${esc(o.id)}</code> · أُرسلت: ${esc(createdLbl)}${o.notes ? ' · 📝 ' + esc(o.notes) : ''}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <div style="background:rgba(251,191,36,0.15);border:1px solid rgba(251,191,36,0.45);color:#fde68a;padding:5px 12px;border-radius:9px;font-weight:900;font-size:13.5px">الإجمالي: ${totalEgp} ج.م</div>
            <button type="button" class="bc-btn mini" style="background:linear-gradient(135deg,#059669,#10b981);color:#fff;font-weight:800" data-rh-accept="${esc(o.id)}">✅ استلام العينة وإدخالها للشغل</button>
            <button type="button" class="bc-btn mini sec" style="color:#fca5a5;border-color:rgba(239,68,68,0.4)" data-rh-reject="${esc(o.id)}">✕ رفض</button>
          </div>
        </div>
        <div style="margin-top:9px;padding-top:8px;border-top:1px dashed rgba(148,163,184,0.2)">${breakdownHtml || '<span class="muted">لا توجد تحاليل محددة</span>'}</div>
      </div>`;
    }).join('');
  }

  function initSeqTracker(st){
    st.settings = st.settings || {};
    st.patients = Array.isArray(st.patients) ? st.patients : [];
    st.visits = Array.isArray(st.visits) ? st.visits : [];
    const maxP = st.patients.reduce((mx, p) => {
      const m = String((p && p.id) || '').match(/AAHL-(\d+)/);
      return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
    }, Math.max(1000, Number(st.settings.nextPatientSeq || 1000)));
    let maxV = st.visits.reduce((mx, v) => {
      const m = String((v && v.id) || '').match(/^V-\d{4}-(\d+)$/);
      return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
    }, Number(st.settings.nextVisitSeq || 0));
    (Array.isArray(st.deletedVisitIds) ? st.deletedVisitIds : []).forEach(did => {
      const m = String(did || '').match(/^V-\d{4}-(\d+)$/);
      if(m) maxV = Math.max(maxV, parseInt(m[1], 10));
    });
    return { maxP, maxV };
  }

  function acceptOrderIntoState(order, seqTracker, nowMs){
    const st = getSt();
    if(!st || !order) return null;
    if((st.visits || []).some(v => v && String(v.elrahmaOrderId) === String(order.id))){
      return null;
    }
    const catMap = (typeof getCatalogMap === 'function') ? getCatalogMap() : {};
    const nowObj = new Date(nowMs);
    const nowIso = nowObj.toISOString();
    const todayStr = localDateISO(nowMs);
    const ym = String(nowObj.getFullYear()).slice(-2) + String(nowObj.getMonth() + 1).padStart(2, '0');

    seqTracker.maxP += 1;
    const pid = 'AAHL-' + seqTracker.maxP;
    const pUid = (root.crypto && root.crypto.randomUUID)
      ? root.crypto.randomUUID()
      : ('p_' + nowMs + '_' + Math.random().toString(36).slice(2, 7));
    const newPat = {
      uid: pUid,
      id: pid,
      name: String(order.patientName || 'مريض الرحمة').trim(),
      age: (order.age !== '' && order.age !== null && order.age !== undefined) ? Number(order.age) : '',
      ageUnit: order.ageUnit || 'Years',
      sex: order.sex || 'Male',
      phone: order.phone || '',
      createdAt: nowIso,
      updatedAt: nowIso
    };
    st.patients.unshift(newPat);

    const testCodes = Array.isArray(order.tests) ? order.tests.filter(Boolean) : [];
    if(testCodes.includes('HBA1C') && !testCodes.includes('EAG') && catMap.EAG){
      testCodes.splice(testCodes.indexOf('HBA1C') + 1, 0, 'EAG');
    }
    if(testCodes.includes('PT')){
      if(!testCodes.includes('PTCON')) testCodes.push('PTCON');
      if(!testCodes.includes('INR')) testCodes.push('INR');
    }
    const bd = window.buildElrahmaPriceBreakdown(testCodes);
    const totalPrice = bd.total || Number(order.total || 0);

    seqTracker.maxV += 1;
    const vid = `V-${ym}-${String(seqTracker.maxV).padStart(3, '0')}`;
    const vUid = (root.crypto && root.crypto.randomUUID)
      ? root.crypto.randomUUID()
      : ('v_' + nowMs + '_' + Math.random().toString(36).slice(2, 7));

    const newVisit = {
      uid: vUid,
      id: vid,
      patientId: pid,
      labToLab: true,
      partnerId: 'AL_RAHMA',
      partnerName: 'الرحمة',
      elrahmaOrderId: String(order.id),
      portalSyncedAt: order.updatedAt || nowIso,
      date: todayStr,
      createdAt: nowIso,
      updatedAt: nowIso,
      refDoc: 'معمل الرحمة',
      branch: 'Main Lab',
      notes: order.notes || 'واردة من بوابة معمل الرحمة',
      tests: testCodes,
      results: {},
      microReports: {},
      status: 'pending',
      approvedAt: null,
      approvedBy: null,
      sampleReceived: true,
      sampleReceivedAt: nowIso,
      subtotal: totalPrice,
      total: totalPrice,
      net: totalPrice,
      paid: 0,
      discount: 0,
      payMethod: 'Cash',
      customOverrides: {}
    };
    st.visits.unshift(newVisit);

    st.settings.nextPatientSeq = seqTracker.maxP;
    st.settings.nextVisitSeq = seqTracker.maxV;

    order.status = 'received';
    order.receivedAt = nowIso;
    order.visitId = vid;
    order.total = totalPrice;
    order.priceBreakdown = bd.items;

    if(typeof pushVisitCulturesToMicro === 'function'){
      try{ pushVisitCulturesToMicro(newVisit, newPat); }catch(_){}
    }
    return { visit: newVisit, patient: newPat, totalPrice };
  }

  window.rhAcceptInboxOrder = async function(orderId){
    const st = getSt();
    // Refresh latest inbox first so concurrent partner submissions are never clobbered
    try{ rhInboxOrders = await fetchLatestInboxOrdersRaw(); }catch(_){}
    const order = rhInboxOrders.find(o => String(o.id) === String(orderId));
    if(!order) return;
    if((st.visits || []).some(v => v && String(v.elrahmaOrderId) === String(orderId))){
      if(typeof toast === 'function') toast('هذه الحالة تم استلامها بالفعل!');
      return;
    }
    const seqTracker = initSeqTracker(st);
    const created = acceptOrderIntoState(order, seqTracker, Date.now());
    if(!created) return;

    saveState();
    renderRhInbox();
    if(typeof window.rhRenderVisits === 'function') try{ window.rhRenderVisits(); }catch(_){}
    if(typeof renderAll === 'function') try{ renderAll(); }catch(_){}

    try{
      await rhSaveInboxToCloud(rhInboxOrders);
      if(typeof window.rhPushToFirebase === 'function') await window.rhPushToFirebase(true, true);
      if(typeof toast === 'function') toast(`✅ تم استلام عينة «${created.patient.name}» (${created.visit.id}) وإدخالها للشغل بقيمة ${created.totalPrice} ج.م`);
    }catch(err){
      if(typeof toast === 'function') toast('تم إدخال الحالة للبرنامج محلياً، تعذر تحديث حالة البوابة: ' + (err.message || err));
    }
  };

  window.rhAcceptAllInboxOrders = async function(){
    const st = getSt();
    try{ rhInboxOrders = await fetchLatestInboxOrdersRaw(); }catch(_){}
    const pending = rhInboxOrders.filter(o => o && o.status === 'pending');
    if(!pending.length){
      if(typeof toast === 'function') toast('لا توجد حالات معلّقة للاستلام حالياً.');
      return { ok: false, count: 0 };
    }
    const seqTracker = initSeqTracker(st);
    const baseMs = Date.now();
    const accepted = [];
    let grandTotal = 0;

    pending.forEach((order, idx) => {
      const res = acceptOrderIntoState(order, seqTracker, baseMs + idx);
      if(res){
        accepted.push(res);
        grandTotal += res.totalPrice;
      }
    });

    if(!accepted.length){
      if(typeof toast === 'function') toast('جميع الحالات المعلّقة تم استلامها بالفعل.');
      return { ok: false, count: 0 };
    }

    saveState();
    renderRhInbox();
    if(typeof window.rhRenderVisits === 'function') try{ window.rhRenderVisits(); }catch(_){}
    if(typeof renderAll === 'function') try{ renderAll(); }catch(_){}

    try{
      await rhSaveInboxToCloud(rhInboxOrders);
      if(typeof window.rhPushToFirebase === 'function') await window.rhPushToFirebase(true, true);
      if(typeof toast === 'function') toast(`✅ تم استلام ${accepted.length} حالات دفعة واحدة وإدخالها للشغل (إجمالي ${grandTotal.toLocaleString('en-US')} ج.م)`, 'ok');
    }catch(err){
      if(typeof toast === 'function') toast(`تم استلام ${accepted.length} حالات محلياً، تعذر تحديث حالة البوابة: ` + (err.message || err));
    }
    return { ok: true, count: accepted.length, total: grandTotal, visits: accepted.map(a => a.visit) };
  };

  window.rhRejectInboxOrder = async function(orderId){
    try{ rhInboxOrders = await fetchLatestInboxOrdersRaw(); }catch(_){}
    const order = rhInboxOrders.find(o => String(o.id) === String(orderId));
    if(!order) return;
    if(!confirm(`رفض/إلغاء الطلب الوارد للمريض «${order.patientName}»؟`)) return;
    order.status = 'rejected';
    order.rejectedAt = new Date().toISOString();
    renderRhInbox();
    try{
      await rhSaveInboxToCloud(rhInboxOrders);
      if(typeof toast === 'function') toast('تم رفض الطلب وتحديث حالة البوابة');
    }catch(err){
      if(typeof toast === 'function') toast('تعذر تحديث البوابة: ' + (err.message || err));
    }
  };

  // ==================== DAY-BY-DAY WORKLIST ENGINE (اليوم بيومه — LAB & FINANCIAL) ====================
  const wlState = {
    date: localDateISO(),
    mode: 'lab',          // 'lab' (no prices, bench checkboxes) | 'financial' (with El-Rahma prices)
    status: 'all',        // 'all' | 'pending' | 'approved' | 'inbox'
    dept: 'ALL',
    search: '',
    tallyFilter: '',      // optional test/bundle name filter toggled from tally chips
    includeInbox: true,
    selectedKeys: new Set()
  };

  function getActivePartnerMeta(){
    const st = getSt();
    const pid = (typeof window.getActiveL2LPartnerId === 'function') ? window.getActiveL2LPartnerId() : 'AL_RAHMA';
    const list = (st && Array.isArray(st.partners)) ? st.partners : [];
    const found = list.find(p => p && p.id === pid) || list.find(p => p && p.id === 'AL_RAHMA') || null;
    return {
      id: (found && found.id) || pid || 'AL_RAHMA',
      name: (found && found.name) || 'الرحمة'
    };
  }

  function matchesPartnerVisit(v, partnerId){
    if(!v || v.demo) return false;
    const pid = partnerId || 'AL_RAHMA';
    if(pid === 'AL_RAHMA'){
      return (typeof isElrahmaVisit === 'function') ? isElrahmaVisit(v) : (v.partnerId === 'AL_RAHMA' || /رحم|rahma/i.test(String(v.partnerName || v.refDoc || '')));
    }
    return v.partnerId === pid;
  }

  function recordLocalDateISO(rec){
    if(!rec) return '';
    if(rec.date && /^\d{4}-\d{2}-\d{2}$/.test(String(rec.date).trim())){
      return String(rec.date).trim();
    }
    const ts = Date.parse(rec.createdAt || rec.date || '');
    if(!Number.isNaN(ts) && ts > 0) return localDateISO(ts);
    return String(rec.date || rec.createdAt || '').slice(0, 10);
  }

  function shiftDateISO(dateStr, deltaDays){
    const m = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
    d.setDate(d.getDate() + deltaDays);
    return localDateISO(d.getTime());
  }

  function buildPartnerPriceBreakdown(testCodes, partnerId){
    const pid = partnerId || 'AL_RAHMA';
    if(pid === 'AL_RAHMA') return window.buildElrahmaPriceBreakdown(testCodes);
    const map = (typeof getCatalogMap === 'function') ? getCatalogMap() : {};
    const codeSet = new Set(testCodes || []);
    const covered = new Set();
    const items = [];
    let total = 0;
    if(typeof BUNDLES !== 'undefined' && Array.isArray(BUNDLES)){
      const sortedBundles = BUNDLES
        .filter(b => !(typeof isBundleDisabledForPartner === 'function' && isBundleDisabledForPartner(b.id, pid)))
        .sort((a, b) => (b.codes || []).length - (a.codes || []).length);
      sortedBundles.forEach(b => {
        if(b.codes && b.codes.length > 0 && b.codes.every(c => codeSet.has(c) && !covered.has(c))){
          const p = (typeof getEffectiveBundlePrice === 'function') ? Number(getEffectiveBundlePrice(b, pid) || 0) : Number(b.price || 0);
          items.push({ code: b.id, name: b.name + ' (باقة)', price: p, isBundle: true, codes: b.codes });
          total += p;
          b.codes.forEach(c => covered.add(c));
        }
      });
    }
    codeSet.forEach(c => {
      if(!covered.has(c) && map[c]){
        const t = map[c];
        const p = (typeof getEffectiveTestPrice === 'function') ? Number(getEffectiveTestPrice(t, pid) || 0) : Number(t.price || 0);
        items.push({ code: c, name: t.name || c, price: p, isBundle: false });
        total += p;
      }
    });
    return { items, total };
  }

  function getItemDeptsAndProgress(item, visit, catMap){
    const codes = item.isBundle && Array.isArray(item.codes) ? item.codes : [item.code];
    const depts = new Set();
    let done = 0;
    let total = 0;
    let valPreview = '';
    codes.forEach(c => {
      const t = catMap[c];
      if(t && t.dept) depts.add(t.dept);
      total++;
      if(visit){
        const ok = (typeof isVisitTestCompleted === 'function')
          ? isVisitTestCompleted(visit, c, catMap)
          : (visit.results && visit.results[c] !== undefined && visit.results[c] !== null && String(visit.results[c]).trim() !== '');
        if(ok){
          done++;
          if(!item.isBundle && !valPreview && visit.results && visit.results[c] !== undefined){
            const rv = visit.results[c];
            valPreview = (typeof rv === 'object') ? 'مكتمل' : String(rv).trim().slice(0, 22);
          }
        }
      }
    });
    return {
      depts: depts.size ? Array.from(depts) : ['General'],
      done,
      total: Math.max(1, total),
      completed: total > 0 && done >= total,
      valPreview
    };
  }

  function getAvailableWorklistDays(partnerId, inboxOverride){
    const st = getSt();
    const pid = partnerId || getActivePartnerMeta().id;
    const catMap = (typeof getCatalogMap === 'function') ? getCatalogMap() : {};
    const dayMap = new Map();
    const seenOrderIds = new Set();
    const ensureDay = (d) => {
      if(!dayMap.has(d)){
        dayMap.set(d, {
          date: d, totalCases: 0, receivedCases: 0, inboxCases: 0,
          approvedCases: 0, pendingCases: 0, totalTests: 0, doneTests: 0, totalAmount: 0
        });
      }
      return dayMap.get(d);
    };

    (st && Array.isArray(st.visits) ? st.visits : []).forEach(v => {
      if(!matchesPartnerVisit(v, pid)) return;
      const d = recordLocalDateISO(v);
      if(!d) return;
      if(v.elrahmaOrderId) seenOrderIds.add(String(v.elrahmaOrderId));
      const g = ensureDay(d);
      const prog = (typeof countVisitCompletedTests === 'function')
        ? countVisitCompletedTests(v, catMap)
        : { done: 0, total: (v.tests || []).length, pct: 0 };
      const isApp = (v.status === 'approved' && prog.total > 0 && prog.done >= prog.total);
      g.totalCases++;
      g.receivedCases++;
      if(isApp) g.approvedCases++;
      else g.pendingCases++;
      g.totalTests += prog.total;
      g.doneTests += prog.done;
      g.totalAmount += Number(v.net ?? v.total ?? v.subtotal ?? 0);
    });

    if(pid === 'AL_RAHMA'){
      const inboxArr = Array.isArray(inboxOverride) ? inboxOverride : (rhInboxOrders || []);
      inboxArr.forEach(o => {
        if(!o || o.status === 'rejected' || o.status === 'cancelled_by_portal' || o.status === 'deleted_by_lab') return;
        if(seenOrderIds.has(String(o.id))) return;
        const d = recordLocalDateISO(o);
        if(!d) return;
        const g = ensureDay(d);
        const bd = buildPartnerPriceBreakdown(o.tests || [], 'AL_RAHMA');
        g.totalCases++;
        g.inboxCases++;
        g.pendingCases++;
        g.totalTests += Array.isArray(o.tests) ? o.tests.length : (bd.items.length || 0);
        g.totalAmount += Number(bd.total || o.total || 0);
      });
    }

    return Array.from(dayMap.values()).sort((a, b) => b.date.localeCompare(a.date));
  }

  function collectWorklistForDate(dateStr, opts){
    const o = Object.assign({
      partnerId: '',
      status: 'all',
      dept: 'ALL',
      search: '',
      tallyFilter: '',
      includeInbox: true,
      inboxOrders: null
    }, opts || {});
    const st = getSt();
    const pMeta = o.partnerId
      ? { id: o.partnerId, name: ((st && Array.isArray(st.partners) ? st.partners.find(p => p && p.id === o.partnerId) : null)?.name) || 'الرحمة' }
      : getActivePartnerMeta();
    const pid = pMeta.id;
    const catMap = (typeof getCatalogMap === 'function') ? getCatalogMap() : {};
    const rawItems = [];
    const seenOrderIds = new Set();

    // 1. Lab visits for partner on dateStr
    (st && Array.isArray(st.visits) ? st.visits : []).forEach(v => {
      if(!matchesPartnerVisit(v, pid)) return;
      const vDate = recordLocalDateISO(v);
      if(dateStr && vDate !== dateStr) return;
      const pat = (typeof getPatient === 'function') ? (getPatient(v.patientId) || {}) : {};
      const bd = buildPartnerPriceBreakdown(v.tests || [], pid);
      if(v.elrahmaOrderId) seenOrderIds.add(String(v.elrahmaOrderId));
      const prog = (typeof countVisitCompletedTests === 'function')
        ? countVisitCompletedTests(v, catMap)
        : { done: 0, total: (v.tests || []).length, pct: 0 };
      const isApp = (v.status === 'approved' && prog.total > 0 && prog.done >= prog.total);
      const stKey = isApp ? 'approved' : (prog.done > 0 || v.status === 'review' ? 'review' : 'pending');
      const statusLbl = isApp ? 'معتمد وجاهز' : (stKey === 'review' ? `مراجعة (${prog.done}/${prog.total})` : `قيد العمل (${prog.done}/${prog.total})`);
      const deptsSet = new Set();
      const enrichedBreakdown = (bd.items || []).map(it => {
        const meta = getItemDeptsAndProgress(it, v, catMap);
        meta.depts.forEach(dp => deptsSet.add(dp));
        return Object.assign({}, it, meta);
      });
      const netVal = Number(v.net ?? v.netTotal ?? v.total ?? bd.total ?? 0);
      const paidVal = Math.min(netVal, Number(v.paid ?? 0));
      const createdTime = v.createdAt ? new Date(v.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
      rawItems.push({
        key: 'v:' + (v.id || v.uid || ''),
        source: 'visit',
        visitId: v.id || '',
        orderId: v.elrahmaOrderId || '',
        refId: v.id || v.elrahmaOrderId || '—',
        time: createdTime,
        createdAt: v.createdAt || v.date || '',
        patientId: v.patientId || '',
        patientName: pat.name || '—',
        phone: pat.phone || '',
        ageSex: `${pat.age || ''} ${pat.ageUnit || ''} · ${pat.sex === 'Female' ? 'أنثى' : 'ذكر'}`.trim(),
        notes: v.notes || '',
        tests: Array.isArray(v.tests) ? v.tests.slice() : [],
        breakdown: enrichedBreakdown,
        departments: Array.from(deptsSet),
        doneTests: prog.done,
        totalTests: prog.total,
        pct: prog.pct,
        total: netVal,
        paid: paidVal,
        due: Math.max(0, netVal - paidVal),
        statusKey: stKey,
        isApproved: isApp,
        statusLbl
      });
    });

    // 2. Pending portal inbox orders (for AL_RAHMA)
    if(pid === 'AL_RAHMA' && o.includeInbox){
      const inboxArr = Array.isArray(o.inboxOrders) ? o.inboxOrders : (rhInboxOrders || []);
      inboxArr.forEach(ord => {
        if(!ord || ord.status === 'rejected' || ord.status === 'cancelled_by_portal' || ord.status === 'deleted_by_lab') return;
        if(seenOrderIds.has(String(ord.id))) return;
        const oDate = recordLocalDateISO(ord);
        if(dateStr && oDate !== dateStr) return;
        const bd = buildPartnerPriceBreakdown(ord.tests || [], 'AL_RAHMA');
        const baseList = bd.items.length ? bd.items : (ord.priceBreakdown || []);
        const deptsSet = new Set();
        const enrichedBreakdown = baseList.map(it => {
          const meta = getItemDeptsAndProgress(it, null, catMap);
          meta.depts.forEach(dp => deptsSet.add(dp));
          return Object.assign({}, it, meta);
        });
        const totalVal = Number(bd.total || ord.total || 0);
        const createdTime = ord.createdAt ? new Date(ord.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
        rawItems.push({
          key: 'o:' + String(ord.id),
          source: 'inbox',
          visitId: '',
          orderId: String(ord.id),
          refId: String(ord.id),
          time: createdTime,
          createdAt: ord.createdAt || '',
          patientId: '',
          patientName: ord.patientName || '—',
          phone: ord.phone || '',
          ageSex: `${ord.age || ''} ${ord.ageUnit || ''} · ${ord.sex === 'Female' ? 'أنثى' : 'ذكر'}`.trim(),
          notes: ord.notes || 'وارد من البوابة (لم يُستلم بعد)',
          tests: Array.isArray(ord.tests) ? ord.tests.slice() : [],
          breakdown: enrichedBreakdown,
          departments: Array.from(deptsSet),
          doneTests: 0,
          totalTests: Array.isArray(ord.tests) ? ord.tests.length : enrichedBreakdown.length,
          pct: 0,
          total: totalVal,
          paid: 0,
          due: totalVal,
          statusKey: 'inbox',
          isApproved: false,
          statusLbl: 'بانتظار الاستلام (البوابة)'
        });
      });
    }

    // Sort chronologically (oldest first = lab bench worklist order)
    rawItems.sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));

    // Gather available departments across the entire day BEFORE filtering by dept
    const allDeptsSet = new Set();
    rawItems.forEach(it => (it.departments || []).forEach(dp => allDeptsSet.add(dp)));
    const departments = Array.from(allDeptsSet).sort();

    // Apply filters
    const q = String(o.search || '').trim().toLowerCase();
    const tf = String(o.tallyFilter || '').trim().toLowerCase();
    const filtered = rawItems.filter(it => {
      if(o.status === 'pending' && it.isApproved) return false;
      if(o.status === 'approved' && !it.isApproved) return false;
      if(o.status === 'inbox' && it.source !== 'inbox') return false;
      if(o.dept && o.dept !== 'ALL' && !(it.departments || []).includes(o.dept)) return false;
      if(tf){
        const hasMatch = (it.breakdown || []).some(b => String(b.name || b.code || '').toLowerCase() === tf || String(b.code || '').toLowerCase() === tf);
        if(!hasMatch) return false;
      }
      if(q){
        const hay = [
          it.patientName, it.refId, it.visitId, it.orderId, it.phone, it.notes,
          ...(it.breakdown || []).map(b => `${b.name || ''} ${b.code || ''}`)
        ].join(' ').toLowerCase();
        if(!hay.includes(q)) return false;
      }
      return true;
    });

    // Aggregate per-test / bundle run counts on the day's filtered items (ignoring tallyFilter so user can toggle freely)
    const tallyMap = new Map();
    const tallyBase = rawItems.filter(it => {
      if(o.status === 'pending' && it.isApproved) return false;
      if(o.status === 'approved' && !it.isApproved) return false;
      if(o.status === 'inbox' && it.source !== 'inbox') return false;
      if(o.dept && o.dept !== 'ALL' && !(it.departments || []).includes(o.dept)) return false;
      return true;
    });
    tallyBase.forEach(it => {
      (it.breakdown || []).forEach(b => {
        if(o.dept && o.dept !== 'ALL' && !(b.depts || []).includes(o.dept)) return;
        const label = b.name || b.code;
        if(!label) return;
        const prev = tallyMap.get(label) || { name: label, code: b.code || label, count: 0, remaining: 0 };
        prev.count += 1;
        if(!b.completed) prev.remaining += 1;
        tallyMap.set(label, prev);
      });
    });
    const testCounts = Array.from(tallyMap.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    const summary = filtered.reduce((acc, it) => {
      acc.cases++;
      if(it.source === 'inbox') acc.inboxCases++;
      else if(it.isApproved) acc.approvedCases++;
      else acc.pendingCases++;
      acc.breakdownItems += (it.breakdown || []).length;
      acc.totalTests += Number(it.totalTests || 0);
      acc.doneTests += Number(it.doneTests || 0);
      acc.totalAmount += Number(it.total || 0);
      acc.paidAmount += Number(it.paid || 0);
      acc.dueAmount += Number(it.due || 0);
      return acc;
    }, { cases: 0, approvedCases: 0, pendingCases: 0, inboxCases: 0, breakdownItems: 0, totalTests: 0, doneTests: 0, totalAmount: 0, paidAmount: 0, dueAmount: 0 });

    return {
      date: dateStr || localDateISO(),
      partnerId: pid,
      partnerName: pMeta.name,
      allDayCount: rawItems.length,
      items: filtered,
      testCounts,
      departments,
      summary
    };
  }

  function collectElrahmaWorklistForDate(dateStr){
    return collectWorklistForDate(dateStr, { partnerId: 'AL_RAHMA', includeInbox: true }).items;
  }

  function buildWorklistPrintHTML(data, opts){
    const mode = (opts && opts.mode) || 'lab';
    const isFin = (mode === 'financial');
    const items = (opts && Array.isArray(opts.selectedItems) && opts.selectedItems.length) ? opts.selectedItems : (data.items || []);
    const partnerName = data.partnerName || 'الرحمة';
    const dateStr = data.date || localDateISO();
    const deptLabel = (opts && opts.dept && opts.dept !== 'ALL') ? ` · قسم: ${opts.dept}` : '';
    const grandTotal = items.reduce((a, b) => a + Number(b.total || 0), 0);
    const totalPaid = items.reduce((a, b) => a + Number(b.paid || 0), 0);
    const totalDue = items.reduce((a, b) => a + Number(b.due || 0), 0);
    const totalItems = items.reduce((a, b) => a + (b.breakdown || []).length, 0);
    const printedAt = new Date().toLocaleString('en-GB', { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });

    const tallyHtml = (data.testCounts || []).slice(0, 18).map(tc =>
      `<span style="display:inline-block;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:2px 8px;margin:2px;font-size:11px;font-weight:700">${esc(tc.name)} <b style="color:#0f766e">×${tc.count}</b></span>`
    ).join('');

    const rowsHtml = items.map((it, i) => {
      const testsHtml = (it.breakdown || []).map(b => {
        const mark = b.completed ? '☑' : '☐';
        const pricePart = isFin ? ` <span style="color:#b45309">(${Number(b.price || 0)} ج.م)</span>` : '';
        const valPart = (!isFin && b.valPreview) ? ` <span style="color:#0f766e">[${esc(b.valPreview)}]</span>` : '';
        return `<span style="display:inline-block;background:${b.completed ? '#f0fdf4' : '#f8fafc'};border:1px solid ${b.completed ? '#86efac' : '#cbd5e1'};border-radius:5px;padding:2px 6px;margin:2px;font-size:11.5px">${mark} <b>${esc(b.name || b.code)}</b>${pricePart}${valPart}</span>`;
      }).join('');
      const notesLine = it.notes && it.notes !== 'واردة من بوابة معمل الرحمة'
        ? `<div style="font-size:10.5px;color:#b45309;margin-top:2px">📝 ${esc(it.notes)}</div>` : '';
      if(isFin){
        return `<tr>
          <td style="text-align:center;font-weight:800">${i + 1}</td>
          <td style="font-family:monospace;font-size:11px;white-space:nowrap">${esc(it.refId)}${it.time ? `<div style="color:#64748b;font-size:10px">${esc(it.time)}</div>` : ''}</td>
          <td><b>${esc(it.patientName)}</b><div style="font-size:10.5px;color:#64748b">${esc(it.ageSex)}</div>${notesLine}</td>
          <td>${testsHtml || '—'}</td>
          <td style="text-align:center;font-weight:900;color:#0f766e;white-space:nowrap">${Number(it.total || 0)} ج.م</td>
          <td style="text-align:center;font-size:11px;white-space:nowrap">${esc(it.statusLbl)}</td>
        </tr>`;
      }
      return `<tr>
        <td style="text-align:center;font-weight:800">${i + 1}</td>
        <td style="font-family:monospace;font-size:11px;white-space:nowrap">${esc(it.refId)}${it.time ? `<div style="color:#64748b;font-size:10px">${esc(it.time)}</div>` : ''}</td>
        <td><b>${esc(it.patientName)}</b><div style="font-size:10.5px;color:#64748b">${esc(it.ageSex)}</div>${notesLine}</td>
        <td>${testsHtml || '—'}</td>
        <td style="min-width:115px;font-size:11px;color:#475569">${it.isApproved ? '✅ معتمد' : '☐ ................................'}</td>
        <td style="text-align:center;font-size:11px;white-space:nowrap">${esc(it.statusLbl)}</td>
      </tr>`;
    }).join('');

    return `<div class="a4-page" dir="rtl" style="font-family:Cairo,Tahoma,Arial,sans-serif;padding:12mm 13mm;color:#0f172a;background:#fff">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0f2342;padding-bottom:9px;margin-bottom:11px">
        <div>
          <div style="font-size:19px;font-weight:900;color:#0f2342">AAHL LAB × ${esc(partnerName)} — Daily Worklist</div>
          <div style="font-size:12px;color:#0f766e;font-weight:700">${isFin ? 'كشف التشغيل اليومي المالي (شامل الأسعار)' : 'كشف التشغيل اليومي الفني للمعمل (بدون أسعار)'}${esc(deptLabel)}</div>
        </div>
        <div style="text-align:left;font-size:11.5px;line-height:1.5">
          <div><b>التاريخ:</b> ${esc(dateStr)}</div>
          <div><b>عدد الحالات:</b> ${items.length} حالة · <b>التحاليل:</b> ${totalItems}</div>
          <div style="color:#64748b;font-size:10.5px">طُبع: ${esc(printedAt)}</div>
        </div>
      </div>

      ${tallyHtml ? `<div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:7px 9px;margin-bottom:10px"><div style="font-size:11px;font-weight:800;color:#0f2342;margin-bottom:4px">📊 ملخص أعداد التحاليل المطلوبة للتشغيل:</div>${tallyHtml}</div>` : ''}

      <table style="width:100%;border-collapse:collapse;font-size:12px" border="1" bordercolor="#cbd5e1">
        <thead>
          <tr style="background:#0f2342;color:#fff">
            <th style="padding:7px 6px;width:30px">#</th>
            <th style="padding:7px 6px">رقم الزيارة</th>
            <th style="padding:7px 6px">اسم المريض</th>
            <th style="padding:7px 6px">${isFin ? 'التحاليل المطلوبة والأسعار' : 'التحاليل المطلوبة (☐ للتشطيب)'}</th>
            <th style="padding:7px 6px">${isFin ? 'الإجمالي' : 'النتيجة / ملاحظات الفني'}</th>
            <th style="padding:7px 6px">الحالة</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          ${isFin ? `<tr style="background:#fef3c7;font-weight:900;font-size:13px">
            <td colspan="4" style="padding:8px">الإجمالي الكلي ليوم ${esc(dateStr)} (${items.length} حالة) — مدفوع: ${totalPaid.toLocaleString('en-US')} ج.م · متبقي: ${totalDue.toLocaleString('en-US')} ج.م</td>
            <td style="text-align:center;padding:8px;color:#0f2342">${grandTotal.toLocaleString('en-US')} ج.م</td>
            <td></td>
          </tr>` : ''}
        </tbody>
      </table>

      <div style="margin-top:16px;padding-top:10px;border-top:1px dashed #cbd5e1;display:flex;justify-content:space-between;font-size:11px;color:#475569">
        <span>Powered &amp; Supervised by Dr. Ahmed Saleh · 📞 01150045554</span>
        <span>توقيع الكيميائي المسؤول: _____________________</span>
      </div>
    </div>`;
  }

  function buildWorklistText(data, opts){
    const mode = (opts && opts.mode) || 'lab';
    const isFin = (mode === 'financial');
    const items = (opts && Array.isArray(opts.selectedItems) && opts.selectedItems.length) ? opts.selectedItems : (data.items || []);
    const partnerName = data.partnerName || 'الرحمة';
    const dateStr = data.date || localDateISO();
    const grandTotal = items.reduce((a, b) => a + Number(b.total || 0), 0);
    const lines = [
      `📋 *AAHL LAB × ${partnerName} — Daily Worklist*`,
      `📅 التاريخ: ${dateStr}`,
      `👥 عدد الحالات: ${items.length}`,
      `━━━━━━━━━━━━━━`
    ];
    items.forEach((it, i) => {
      const headPrice = isFin ? ` — *${Number(it.total || 0)} ج.م*` : '';
      lines.push(`*${i + 1}. ${it.patientName}* (${it.refId})${headPrice} [${it.statusLbl}]`);
      (it.breakdown || []).forEach(b => {
        const mark = b.completed ? '✅' : '▫️';
        const pricePart = isFin ? `: ${Number(b.price || 0)} ج.م` : (b.valPreview ? ` (${b.valPreview})` : '');
        lines.push(`   ${mark} ${b.name || b.code}${pricePart}`);
      });
    });
    if(data.testCounts && data.testCounts.length){
      lines.push(`━━━━━━━━━━━━━━`);
      lines.push(`🧪 *ملخص الأعداد:* ` + data.testCounts.slice(0, 12).map(tc => `${tc.name} (×${tc.count})`).join(' · '));
    }
    if(isFin){
      lines.push(`━━━━━━━━━━━━━━`);
      lines.push(`💰 *الإجمالي الكلي ليوم ${dateStr}: ${grandTotal.toLocaleString('en-US')} ج.م*`);
    }
    lines.push(`_Powered by AAHL LAB · Dr. Ahmed Saleh_`);
    return lines.join('\n');
  }

  function csvCell(v){
    const s = String(v == null ? '' : v).replace(/\r?\n/g, ' ');
    return /[",]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function buildWorklistCsv(data, opts){
    const mode = (opts && opts.mode) || 'lab';
    const isFin = (mode === 'financial');
    const items = (opts && Array.isArray(opts.selectedItems) && opts.selectedItems.length) ? opts.selectedItems : (data.items || []);
    const header = isFin
      ? ['#', 'التاريخ', 'رقم الزيارة', 'اسم المريض', 'السن/النوع', 'التحاليل المطلوبة', 'الحالة', 'الإجمالي (ج.م)', 'المدفوع', 'المتبقي', 'ملاحظات']
      : ['#', 'التاريخ', 'رقم الزيارة', 'اسم المريض', 'السن/النوع', 'التحاليل المطلوبة', 'التقدم', 'الحالة', 'ملاحظات'];
    const rows = [header.map(csvCell).join(',')];
    items.forEach((it, i) => {
      const testsTxt = (it.breakdown || []).map(b => isFin ? `${b.name || b.code} (${Number(b.price || 0)})` : (b.name || b.code)).join(' + ');
      const row = isFin
        ? [i + 1, data.date, it.refId, it.patientName, it.ageSex, testsTxt, it.statusLbl, it.total, it.paid, it.due, it.notes]
        : [i + 1, data.date, it.refId, it.patientName, it.ageSex, testsTxt, `${it.doneTests}/${it.totalTests}`, it.statusLbl, it.notes];
      rows.push(row.map(csvCell).join(','));
    });
    return '\uFEFF' + rows.join('\r\n');
  }

  function getActiveWorklistData(){
    const dateInp = document.getElementById('rhWlDateInput');
    if(dateInp && dateInp.value) wlState.date = dateInp.value;
    if(!wlState.date) wlState.date = localDateISO();
    return collectWorklistForDate(wlState.date, {
      status: wlState.status,
      dept: wlState.dept,
      search: wlState.search,
      tallyFilter: wlState.tallyFilter,
      includeInbox: wlState.includeInbox
    });
  }

  function getSelectedWorklistItems(data){
    if(!wlState.selectedKeys.size) return data.items;
    const picked = (data.items || []).filter(it => wlState.selectedKeys.has(it.key));
    return picked.length ? picked : data.items;
  }

  function renderWorklist(){
    const tableWrap = document.getElementById('rhWlTableWrap');
    if(!tableWrap) return;
    const dateInp = document.getElementById('rhWlDateInput');
    if(dateInp && !dateInp.value) dateInp.value = wlState.date || localDateISO();
    if(dateInp && dateInp.value !== wlState.date) dateInp.value = wlState.date;

    const pMeta = getActivePartnerMeta();
    const ttlEl = document.getElementById('rhWlTitle');
    if(ttlEl) ttlEl.textContent = `📋 قائمة التشغيل اليومية (Worklist) — ${pMeta.name} (${wlState.date})`;

    // Sync mode buttons
    document.querySelectorAll('#rhWlModeSeg [data-rh-wl-mode]').forEach(btn => {
      const act = btn.dataset.rhWlMode === wlState.mode;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', act ? 'true' : 'false');
    });

    // Render available day-by-day archive chips
    const days = getAvailableWorklistDays(pMeta.id);
    const stripEl = document.getElementById('rhWlDaysStrip');
    if(stripEl){
      const todayStr = localDateISO();
      const yestStr = shiftDateISO(todayStr, -1);
      if(!days.length){
        stripEl.innerHTML = `<span style="font-size:12px;color:var(--muted,#64748b)">لا توجد أيام مسجلة بعد — اختر تاريخاً أو استقبل حالات جديدة.</span>`;
      }else{
        stripEl.innerHTML = days.slice(0, 30).map(d => {
          const isAct = d.date === wlState.date;
          const lbl = d.date === todayStr ? `اليوم (${d.date})` : (d.date === yestStr ? `أمس (${d.date})` : d.date);
          const allDone = d.totalCases > 0 && d.pendingCases === 0;
          return `<button type="button" class="rh-wl-day-chip${isAct ? ' active' : ''}" data-rh-wl-day="${esc(d.date)}" title="${d.totalCases} حالة · ${d.approvedCases} معتمدة · ${d.pendingCases} قيد العمل">
            <span class="wl-dot ${allDone ? 'done' : 'pend'}" aria-hidden="true"></span>
            <span>${esc(lbl)}</span>
            <span class="wl-cnt">${d.totalCases}</span>
          </button>`;
        }).join('');
      }
    }

    const data = getActiveWorklistData();

    // Sync department filter dropdown options
    const deptSel = document.getElementById('rhWlDeptFilter');
    if(deptSel){
      const prevVal = wlState.dept || 'ALL';
      const optsHtml = '<option value="ALL">كل الأقسام</option>' +
        (data.departments || []).map(dp => `<option value="${esc(dp)}">${esc(dp)}</option>`).join('');
      deptSel.innerHTML = optsHtml;
      if(prevVal !== 'ALL' && (data.departments || []).includes(prevVal)){
        deptSel.value = prevVal;
      }else{
        wlState.dept = 'ALL';
        deptSel.value = 'ALL';
      }
    }

    // Prune stale selections not in current day's items
    const validKeys = new Set((data.items || []).map(it => it.key));
    Array.from(wlState.selectedKeys).forEach(k => { if(!validKeys.has(k)) wlState.selectedKeys.delete(k); });

    // KPIs Strip
    const kpiRow = document.getElementById('rhWlKpiRow');
    const s = data.summary;
    const isFin = wlState.mode === 'financial';
    if(kpiRow){
      kpiRow.innerHTML =
        `<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px"><div style="font-size:11.5px;color:#94a3b8;font-weight:700">حالات اليوم (${esc(data.date)})</div><div style="font-size:21px;font-weight:900;color:#2dd4bf">${s.cases} <span style="font-size:12px;color:#4ade80;font-weight:700">(${s.approvedCases} معتمد)</span></div></div>` +
        `<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px"><div style="font-size:11.5px;color:#94a3b8;font-weight:700">التحاليل والباقات</div><div style="font-size:21px;font-weight:900;color:#f8fafc">${s.breakdownItems} <span style="font-size:12px;color:#94a3b8;font-weight:700">(${s.doneTests}/${s.totalTests} نتيجة)</span></div></div>` +
        `<div style="background:#0f172a;border:1px solid ${s.pendingCases + s.inboxCases > 0 ? '#f59e0b' : '#10b981'};border-radius:12px;padding:12px"><div style="font-size:11.5px;color:#94a3b8;font-weight:700">قيد العمل / البوابة</div><div style="font-size:21px;font-weight:900;color:${s.pendingCases + s.inboxCases > 0 ? '#fbbf24' : '#4ade80'}">${s.pendingCases + s.inboxCases}${s.inboxCases > 0 ? ` <span style="font-size:11.5px;color:#c4b5fd">(${s.inboxCases} بوابة)</span>` : ''}</div></div>` +
        `<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px"><div style="font-size:11.5px;color:#94a3b8;font-weight:700">${isFin ? 'إجمالي اليوم (ج.م)' : 'نسبة الإنجاز'}</div><div style="font-size:21px;font-weight:900;color:${isFin ? '#fde68a' : '#4ade80'}">${isFin ? (s.totalAmount.toLocaleString('en-US') + ' <span style="font-size:12px">ج.م</span>') : ((s.totalTests > 0 ? Math.round((s.doneTests / s.totalTests) * 100) : 0) + '%')}</div></div>`;
    }

    // Per-test tally chips
    const tallyWrap = document.getElementById('rhWlTestCountsWrap');
    if(tallyWrap){
      if(data.testCounts && data.testCounts.length){
        tallyWrap.style.display = 'flex';
        tallyWrap.innerHTML = `<span class="rh-wl-tally-lbl">🧪 أعداد التشغيل:</span>` +
          data.testCounts.map(tc => {
            const act = wlState.tallyFilter && wlState.tallyFilter.toLowerCase() === tc.name.toLowerCase();
            return `<button type="button" class="rh-wl-tally-chip${act ? ' active' : ''}" data-rh-wl-tally="${esc(tc.name)}" title="اضغط للفلترة على هذا التحليل (${tc.remaining} متبقي من ${tc.count})">${esc(tc.name)} <b>×${tc.count}</b></button>`;
          }).join('') +
          (wlState.tallyFilter ? `<button type="button" class="bc-btn mini sec" data-rh-wl-tally="" style="padding:3px 8px;min-height:26px">✕ إلغاء الفلتر</button>` : '');
      }else{
        tallyWrap.style.display = 'none';
        tallyWrap.innerHTML = '';
      }
    }

    // Selection bar
    const selBar = document.getElementById('rhWlSelectionBar');
    if(selBar){
      if(wlState.selectedKeys.size > 0){
        selBar.style.display = 'flex';
        selBar.innerHTML = `<span>☑️ محدد ${wlState.selectedKeys.size} من ${data.items.length} حالة — الطباعة والواتساب والتصدير ستشمل المحدد فقط.</span>
          <button type="button" class="bc-btn mini sec" id="rhWlClearSelBtn">إلغاء التحديد</button>`;
      }else{
        selBar.style.display = 'none';
        selBar.innerHTML = '';
      }
    }

    // Table body
    if(!data.items.length){
      const hint = data.allDayCount > 0
        ? 'لا توجد حالات مطابقة للفلاتر الحالية — جرّب مسح البحث أو اختيار «كل الحالات».'
        : `لا توجد حالات مسجلة لـ «${esc(pMeta.name)}» بتاريخ <b>${esc(data.date)}</b>.<br><small>اختر يوماً آخر من شريط الأيام بالأعلى أو استخدم الأسهم ◀ / ▶ للتنقل بين الأيام.</small>`;
      tableWrap.innerHTML = `<div class="rh-wl-empty">${hint}</div>`;
      return;
    }

    const allChecked = data.items.length > 0 && data.items.every(it => wlState.selectedKeys.has(it.key));
    const rowsHtml = data.items.map((it, idx) => {
      const checked = wlState.selectedKeys.has(it.key);
      const badgeCls = it.source === 'inbox' ? 'inbox' : (it.isApproved ? 'ok' : (it.statusKey === 'review' ? 'rev' : 'pend'));
      const testsHtml = (it.breakdown || []).map(b => {
        const priceSpan = isFin ? `<span class="wl-p-price">${Number(b.price || 0)} ج.م</span>` : '';
        const valSpan = (!isFin && b.valPreview) ? `<span class="wl-p-val">= ${esc(b.valPreview)}</span>` : '';
        return `<span class="rh-wl-test-pill${b.completed ? ' done' : ''}"><span>${b.completed ? '✓' : '○'}</span><span>${esc(b.name || b.code)}</span>${priceSpan}${valSpan}</span>`;
      }).join('');
      const actionHtml = it.source === 'inbox'
        ? `<button type="button" class="bc-btn mini" style="background:#059669;color:#fff" data-rh-wl-accept="${esc(it.orderId)}">✅ استلام</button>`
        : `<button type="button" class="bc-btn mini teal" data-rh-bench="${esc(it.visitId)}" style="margin-inline-end:4px">🧪 نتائج</button><button type="button" class="bc-btn mini sec" data-rh-rep="${esc(it.visitId)}">📄 تقرير</button>`;
      const notesBit = it.notes && it.notes !== 'واردة من بوابة معمل الرحمة'
        ? `<div style="font-size:11px;color:#d97706;margin-top:2px">📝 ${esc(it.notes)}</div>` : '';

      return `<tr class="${it.source === 'inbox' ? 'is-inbox' : ''}">
        <td data-col-label="تحديد" style="width:42px;text-align:center">
          <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;font-weight:800">
            <input type="checkbox" data-rh-wl-sel="${esc(it.key)}" ${checked ? 'checked' : ''} style="width:16px !important;height:16px !important;min-height:16px !important;padding:0 !important;accent-color:#0d9488">
            <span>${idx + 1}</span>
          </label>
        </td>
        <th scope="row">
          <div>${esc(it.patientName)}</div>
          <div style="font-size:11px;color:var(--muted,#64748b);font-weight:600">${esc(it.ageSex)}${it.phone ? ' · 📞 ' + esc(it.phone) : ''}</div>
          ${notesBit}
        </th>
        <td data-col-label="رقم الزيارة" style="font-family:var(--font-mono,monospace);font-size:11.5px;white-space:nowrap">
          <div>${esc(it.refId)}</div>
          ${it.time ? `<div style="font-size:10.5px;color:var(--muted,#64748b)">🕒 ${esc(it.time)}</div>` : ''}
        </td>
        <td data-col-label="التحاليل المطلوبة">${testsHtml || '<span style="color:var(--muted,#64748b)">—</span>'}</td>
        <td data-col-label="الحالة" style="text-align:center"><span class="rh-wl-badge ${badgeCls}">${esc(it.statusLbl)}</span></td>
        ${isFin ? `<td data-col-label="الإجمالي" style="text-align:center;font-weight:900;color:#0f766e;white-space:nowrap">${Number(it.total || 0).toLocaleString('en-US')} ج.م</td>` : ''}
        <td data-col-label="إجراء" style="text-align:center;white-space:nowrap">${actionHtml}</td>
      </tr>`;
    }).join('');

    tableWrap.innerHTML = `<table class="rh-wl-tbl">
      <thead>
        <tr>
          <th style="width:42px;text-align:center"><input type="checkbox" id="rhWlSelAll" ${allChecked ? 'checked' : ''} aria-label="تحديد الكل" style="width:16px !important;height:16px !important;min-height:16px !important;padding:0 !important;accent-color:#14b8a6"></th>
          <th>المريض</th>
          <th>رقم الزيارة / الوقت</th>
          <th>التحاليل المطلوبة</th>
          <th style="text-align:center">الحالة</th>
          ${isFin ? '<th style="text-align:center">الإجمالي</th>' : ''}
          <th style="text-align:center">إجراءات</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>`;
  }

  function openElrahmaWorklistPrint(customOpts){
    const opts = Object.assign({ mode: wlState.mode, dept: wlState.dept }, customOpts || {});
    const dateStr = (opts.date) || wlState.date || document.getElementById('rhDayDate')?.value || localDateISO();
    const data = collectWorklistForDate(dateStr, {
      status: opts.useRawDate ? 'all' : wlState.status,
      dept: opts.useRawDate ? 'ALL' : wlState.dept,
      search: opts.useRawDate ? '' : wlState.search,
      tallyFilter: opts.useRawDate ? '' : wlState.tallyFilter,
      includeInbox: wlState.includeInbox
    });
    const items = opts.useRawDate ? data.items : getSelectedWorklistItems(data);
    if(!items.length){
      if(typeof toast === 'function') toast(`لا توجد حالات لـ «${data.partnerName}» بتاريخ ${dateStr} لإنشاء Worklist`, 'warn');
      return false;
    }
    const html = buildWorklistPrintHTML(data, { mode: opts.mode, dept: opts.useRawDate ? 'ALL' : wlState.dept, selectedItems: items });
    const title = `Worklist ${data.partnerName} — ${dateStr}`;
    const msg = `📋 ${title} (${items.length} حالة · ${opts.mode === 'financial' ? 'مالي بالأسعار' : 'تشغيلي للمعمل'})`;
    if(typeof window.aahlOpenPrintPreview === 'function'){
      window.aahlOpenPrintPreview(html, title, msg);
      return true;
    }
    // Fallback if overlay is unavailable
    const w = window.open('', '_blank', 'width=960,height=780');
    if(!w){ alert('يرجى السماح بفتح النوافذ المنبثقة لطباعة الـ Worklist'); return false; }
    w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(title)}</title></head><body>${html}</body></html>`);
    w.document.close();
    return true;
  }

  function sendElrahmaWorklistWhatsApp(customOpts){
    const opts = Object.assign({ mode: wlState.mode }, customOpts || {});
    const dateStr = (opts.date) || wlState.date || document.getElementById('rhDayDate')?.value || localDateISO();
    const data = collectWorklistForDate(dateStr, {
      status: opts.useRawDate ? 'all' : wlState.status,
      dept: opts.useRawDate ? 'ALL' : wlState.dept,
      search: opts.useRawDate ? '' : wlState.search,
      tallyFilter: opts.useRawDate ? '' : wlState.tallyFilter,
      includeInbox: wlState.includeInbox
    });
    const items = opts.useRawDate ? data.items : getSelectedWorklistItems(data);
    if(!items.length){
      if(typeof toast === 'function') toast(`لا توجد حالات لـ «${data.partnerName}» بتاريخ ${dateStr} لإرسال Worklist`, 'warn');
      return false;
    }
    const text = buildWorklistText(data, { mode: opts.mode, selectedItems: items });
    try{ navigator.clipboard.writeText(text); }catch(_){}
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
    if(typeof toast === 'function') toast('✅ تم تجهيز ونسخ Worklist اليوم وفتح واتساب!', 'ok');
    return true;
  }

  function copyWorklistText(){
    const data = getActiveWorklistData();
    const items = getSelectedWorklistItems(data);
    if(!items.length){
      if(typeof toast === 'function') toast(`لا توجد حالات بتاريخ ${data.date} للنسخ`, 'warn');
      return false;
    }
    const text = buildWorklistText(data, { mode: wlState.mode, selectedItems: items });
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(() => {
        if(typeof toast === 'function') toast(`✅ تم نسخ Worklist يوم ${data.date} (${items.length} حالة)`, 'ok');
      }).catch(() => {});
    }
    return true;
  }

  function downloadWorklistCsv(){
    const data = getActiveWorklistData();
    const items = getSelectedWorklistItems(data);
    if(!items.length){
      if(typeof toast === 'function') toast(`لا توجد حالات بتاريخ ${data.date} للتصدير`, 'warn');
      return false;
    }
    const csv = buildWorklistCsv(data, { mode: wlState.mode, selectedItems: items });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const filename = `Worklist_${data.partnerId}_${data.date}.csv`;
    if(typeof triggerBlobDownload === 'function'){
      triggerBlobDownload(blob, filename);
    }else{
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
    }
    if(typeof toast === 'function') toast(`⬇️ تم تصدير ${filename} (${items.length} حالة)`, 'ok');
    return true;
  }

  window.rhRenderWorklist = renderWorklist;
  window.rhOpenWorklistForDate = function(dateStr){
    wlState.date = (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) ? dateStr : localDateISO();
    wlState.tallyFilter = '';
    wlState.selectedKeys.clear();
    const inp = document.getElementById('rhWlDateInput');
    if(inp) inp.value = wlState.date;
    renderWorklist();
  };

  if(root.AAHL){
    root.AAHL.elrahmaWorklist = {
      state: wlState,
      recordLocalDateISO,
      shiftDateISO,
      getAvailableWorklistDays,
      collectWorklistForDate,
      buildWorklistPrintHTML,
      buildWorklistText,
      buildWorklistCsv,
      renderWorklist,
      openForDate: window.rhOpenWorklistForDate
    };
  }

  function bindRhInboxEvents(){
    document.getElementById('rhBtnRefreshInbox')?.addEventListener('click', () => window.rhFetchInbox(false));
    document.getElementById('rhBtnAcceptAllInbox')?.addEventListener('click', () => window.rhAcceptAllInboxOrders());
    document.getElementById('rhBtnPushPricesNow')?.addEventListener('click', () => {
      if(typeof window.rhPushToFirebase === 'function') window.rhPushToFirebase(false, true);
    });
    document.getElementById('rhBtnWorklistPrint')?.addEventListener('click', () => {
      const d = document.getElementById('rhDayDate')?.value || localDateISO();
      openElrahmaWorklistPrint({ date: d, mode: 'financial', useRawDate: true });
    });
    document.getElementById('rhBtnWorklistWa')?.addEventListener('click', () => {
      const d = document.getElementById('rhDayDate')?.value || localDateISO();
      sendElrahmaWorklistWhatsApp({ date: d, mode: 'financial', useRawDate: true });
    });

    // Day-by-Day Worklist tab controls
    const wlDateInp = document.getElementById('rhWlDateInput');
    if(wlDateInp && !wlDateInp.value) wlDateInp.value = wlState.date;
    wlDateInp?.addEventListener('change', (e) => {
      if(e.target.value){
        wlState.date = e.target.value;
        wlState.tallyFilter = '';
        wlState.selectedKeys.clear();
        renderWorklist();
      }
    });
    document.getElementById('rhWlPrevDay')?.addEventListener('click', () => {
      wlState.date = shiftDateISO(wlState.date, -1);
      wlState.tallyFilter = '';
      wlState.selectedKeys.clear();
      renderWorklist();
    });
    document.getElementById('rhWlNextDay')?.addEventListener('click', () => {
      wlState.date = shiftDateISO(wlState.date, 1);
      wlState.tallyFilter = '';
      wlState.selectedKeys.clear();
      renderWorklist();
    });
    document.getElementById('rhWlBtnToday')?.addEventListener('click', () => window.rhOpenWorklistForDate(localDateISO()));
    document.getElementById('rhWlBtnYesterday')?.addEventListener('click', () => window.rhOpenWorklistForDate(shiftDateISO(localDateISO(), -1)));
    document.getElementById('rhWlBtnRefresh')?.addEventListener('click', async () => {
      await window.rhFetchInbox(false);
      renderWorklist();
    });
    document.getElementById('rhWlModeSeg')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-rh-wl-mode]');
      if(!btn) return;
      wlState.mode = btn.dataset.rhWlMode === 'financial' ? 'financial' : 'lab';
      renderWorklist();
    });
    document.getElementById('rhWlDaysStrip')?.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-rh-wl-day]');
      if(chip) window.rhOpenWorklistForDate(chip.dataset.rhWlDay);
    });
    document.getElementById('rhWlSearch')?.addEventListener('input', (e) => {
      wlState.search = e.target.value || '';
      renderWorklist();
    });
    document.getElementById('rhWlStatusFilter')?.addEventListener('change', (e) => {
      wlState.status = e.target.value || 'all';
      renderWorklist();
    });
    document.getElementById('rhWlDeptFilter')?.addEventListener('change', (e) => {
      wlState.dept = e.target.value || 'ALL';
      wlState.tallyFilter = '';
      renderWorklist();
    });
    document.getElementById('rhWlIncludeInbox')?.addEventListener('change', (e) => {
      wlState.includeInbox = !!e.target.checked;
      renderWorklist();
    });
    document.getElementById('rhWlTestCountsWrap')?.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-rh-wl-tally]');
      if(!chip) return;
      const val = chip.dataset.rhWlTally || '';
      wlState.tallyFilter = (wlState.tallyFilter === val) ? '' : val;
      renderWorklist();
    });
    document.getElementById('rhWlSelectionBar')?.addEventListener('click', (e) => {
      if(e.target.closest('#rhWlClearSelBtn')){
        wlState.selectedKeys.clear();
        renderWorklist();
      }
    });
    document.getElementById('rhWlTableWrap')?.addEventListener('change', (e) => {
      if(e.target && e.target.id === 'rhWlSelAll'){
        const data = getActiveWorklistData();
        if(e.target.checked) (data.items || []).forEach(it => wlState.selectedKeys.add(it.key));
        else wlState.selectedKeys.clear();
        renderWorklist();
        return;
      }
      const rowChk = e.target.closest('[data-rh-wl-sel]');
      if(rowChk){
        const k = rowChk.dataset.rhWlSel;
        if(rowChk.checked) wlState.selectedKeys.add(k);
        else wlState.selectedKeys.delete(k);
        renderWorklist();
      }
    });
    document.getElementById('rhWlTableWrap')?.addEventListener('click', async (e) => {
      const accBtn = e.target.closest('[data-rh-wl-accept]');
      if(accBtn){
        await window.rhAcceptInboxOrder(accBtn.dataset.rhWlAccept);
        renderWorklist();
      }
    });
    document.getElementById('rhWlBtnPrint')?.addEventListener('click', () => openElrahmaWorklistPrint());
    document.getElementById('rhWlBtnWa')?.addEventListener('click', () => sendElrahmaWorklistWhatsApp());
    document.getElementById('rhWlBtnCopy')?.addEventListener('click', copyWorklistText);
    document.getElementById('rhWlBtnCsv')?.addEventListener('click', downloadWorklistCsv);

    document.getElementById('rhInboxListWrap')?.addEventListener('click', (e) => {
      const acc = e.target.closest('[data-rh-accept]');
      if(acc){ window.rhAcceptInboxOrder(acc.dataset.rhAccept); return; }
      const rej = e.target.closest('[data-rh-reject]');
      if(rej){ window.rhRejectInboxOrder(rej.dataset.rhReject); return; }
    });
    document.addEventListener('click', (e) => {
      if(e.target.closest('[data-l2l-switch="elrahma"]') || e.target.closest('[data-l2l-partner="elrahma"]')){
        setTimeout(() => { window.rhFetchInbox(true).then(() => renderWorklist()); }, 200);
      }
    });
    setTimeout(() => window.rhFetchInbox(true), 1800);
    setInterval(() => {
      if(document.visibilityState === 'visible') window.rhFetchInbox(true);
    }, 45000);
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', bindRhInboxEvents);
  } else {
    bindRhInboxEvents();
  }
})();
/* ==================== END ELRAHMA TWO-WAY PORTAL INBOX ==================== */

  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
