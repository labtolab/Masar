/**
 * AAHL Lab — El-Rahma Two-Way Portal Inbox & Pricing Engine (js/modules/elrahma-inbox.js)
 * Extracted modular engine registered via AAHL.registerModule('elrahma-inbox').
 */
(function(root){
  'use strict';
  if(!root.AAHL || typeof root.AAHL.registerModule !== 'function') return;
  root.AAHL.registerModule('elrahma-inbox', function(ctx){
  const { BUNDLES, saveState, renderAll, getPatient, getCatalogMap, getEffectiveTestPrice, getEffectiveBundlePrice, isBundleDisabledForPartner, pushVisitCulturesToMicro, toast, esc, isElrahmaVisit } = ctx;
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
    const maxV = st.visits.reduce((mx, v) => {
      const m = String((v && v.id) || '').match(/^V-\d{4}-(\d+)$/);
      return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
    }, Number(st.settings.nextVisitSeq || 0));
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

  // ==================== DAILY WORKLIST GENERATOR (LAB SIDE: PRINT A4 + WHATSAPP) ====================
  function collectElrahmaWorklistForDate(dateStr){
    const st = getSt();
    const items = [];
    const seenOrderIds = new Set();

    // 1. Received/Lab visits for AL_RAHMA on dateStr
    (st && Array.isArray(st.visits) ? st.visits : []).forEach(v => {
      if(!v || !isElrahmaVisit(v)) return;
      const vDate = String(v.date || v.createdAt || '').slice(0, 10);
      if(dateStr && vDate !== dateStr) return;
      const pat = (typeof getPatient === 'function') ? (getPatient(v.patientId) || {}) : {};
      const bd = window.buildElrahmaPriceBreakdown(v.tests || []);
      if(v.elrahmaOrderId) seenOrderIds.add(String(v.elrahmaOrderId));
      items.push({
        refId: v.id || v.elrahmaOrderId || '—',
        patientName: pat.name || '—',
        ageSex: `${pat.age || ''} ${pat.ageUnit || ''} · ${pat.sex === 'Female' ? 'أنثى' : 'ذكر'}`.trim(),
        breakdown: bd.items,
        total: Number(v.total || bd.total || 0),
        statusLbl: v.status === 'approved' ? 'معتمد' : 'مستلم - قيد العمل'
      });
    });

    // 2. Pending portal orders on dateStr not yet received
    (rhInboxOrders || []).forEach(o => {
      if(!o || o.status === 'rejected' || o.status === 'cancelled_by_portal' || o.status === 'deleted_by_lab') return;
      if(seenOrderIds.has(String(o.id))) return;
      const oDate = String(o.createdAt || '').slice(0, 10);
      if(dateStr && oDate !== dateStr) return;
      const bd = window.buildElrahmaPriceBreakdown(o.tests || []);
      items.push({
        refId: o.id || '—',
        patientName: o.patientName || '—',
        ageSex: `${o.age || ''} ${o.ageUnit || ''} · ${o.sex === 'Female' ? 'أنثى' : 'ذكر'}`.trim(),
        breakdown: bd.items.length ? bd.items : (o.priceBreakdown || []),
        total: Number(bd.total || o.total || 0),
        statusLbl: 'بانتظار الاستلام'
      });
    });
    return items;
  }

  function openElrahmaWorklistPrint(){
    const dateStr = document.getElementById('rhDayDate')?.value || localDateISO();
    const list = collectElrahmaWorklistForDate(dateStr);
    if(!list.length){
      if(typeof toast === 'function') toast(`لا توجد حالات للرحمة بتاريخ ${dateStr} لإنشاء Worklist`);
      return;
    }
    const grandTotal = list.reduce((a, b) => a + Number(b.total || 0), 0);
    const totalTests = list.reduce((a, b) => a + (b.breakdown || []).length, 0);
    const rowsHtml = list.map((it, i) => {
      const testsTxt = (it.breakdown || []).map(b =>
        `<span style="display:inline-block;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:5px;padding:2px 6px;margin:2px;font-size:11.5px"><b>${esc(b.name || b.code)}</b> (${Number(b.price||0)} ج.م)</span>`
      ).join('');
      return `<tr>
        <td style="text-align:center;font-weight:800">${i+1}</td>
        <td style="font-family:monospace;font-size:11.5px">${esc(it.refId)}</td>
        <td><b>${esc(it.patientName)}</b><div style="font-size:11px;color:#64748b">${esc(it.ageSex)}</div></td>
        <td>${testsTxt || '—'}</td>
        <td style="text-align:center;font-weight:900;color:#0f766e">${it.total} ج.م</td>
        <td style="text-align:center;font-size:11.5px">${esc(it.statusLbl)}</td>
      </tr>`;
    }).join('');

    const w = window.open('', '_blank', 'width=960,height=780');
    if(!w){ alert('يرجى السماح بفتح النوافذ المنبثقة لطباعة الـ Worklist'); return; }
    w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
      <title>Worklist معمل الرحمة — ${dateStr}</title>
      <style>
        body{font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;margin:0;padding:18px;background:#fff;color:#0f172a}
        .hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0f2342;padding-bottom:10px;margin-bottom:14px}
        .hdr h1{margin:0;font-size:20px;color:#0f2342}
        .kpis{display:flex;gap:12px;margin-bottom:14px}
        .kpi{flex:1;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:10px;text-align:center}
        .kpi b{display:block;font-size:18px;color:#0f2342}
        table{width:100%;border-collapse:collapse;font-size:12.5px}
        th,td{border:1px solid #cbd5e1;padding:7px 8px;text-align:right;vertical-align:top}
        th{background:#0f2342;color:#fff}
        .tot-row td{background:#fef3c7;font-weight:900;font-size:14px}
        .noprint{margin-bottom:12px;display:flex;gap:8px}
        .btn{background:#0f2342;color:#fff;border:none;padding:8px 16px;border-radius:8px;font:inherit;font-weight:800;cursor:pointer}
        @media print{.noprint{display:none}}
      </style></head><body>
      <div class="noprint"><button class="btn" onclick="window.print()">🖨️ طباعة / حفظ PDF</button><button class="btn" style="background:#475569" onclick="window.close()">إغلاق</button></div>
      <div class="hdr">
        <div><h1>AAHL LAB × معمل الرحمة — Daily Worklist</h1><div style="font-size:12.5px;color:#475569">كشف التشغيل اليومي بالحالات والتحاليل المطلوبة وتسعير الرحمة</div></div>
        <div style="text-align:left;font-size:12.5px"><b>التاريخ:</b> ${dateStr}<br><b>Powered by Dr. Ahmed Saleh · 01150045554</b></div>
      </div>
      <div class="kpis">
        <div class="kpi"><span>عدد الحالات</span><b>${list.length}</b></div>
        <div class="kpi"><span>إجمالي التحاليل / الباقات</span><b>${totalTests}</b></div>
        <div class="kpi"><span>الإجمالي المالي (تسعير الرحمة)</span><b style="color:#0f766e">${grandTotal} ج.م</b></div>
      </div>
      <table>
        <thead><tr><th>#</th><th>رقم الزيارة / الطلب</th><th>اسم المريض</th><th>التحاليل المطلوبة والأسعار</th><th>الإجمالي</th><th>الحالة</th></tr></thead>
        <tbody>${rowsHtml}<tr class="tot-row"><td colspan="4">الإجمالي الكلي لليوم (${list.length} حالة)</td><td style="text-align:center">${grandTotal} ج.م</td><td></td></tr></tbody>
      </table></body></html>`);
    w.document.close();
  }

  function sendElrahmaWorklistWhatsApp(){
    const dateStr = document.getElementById('rhDayDate')?.value || localDateISO();
    const list = collectElrahmaWorklistForDate(dateStr);
    if(!list.length){
      if(typeof toast === 'function') toast(`لا توجد حالات للرحمة بتاريخ ${dateStr} لإرسال Worklist`);
      return;
    }
    const grandTotal = list.reduce((a, b) => a + Number(b.total || 0), 0);
    const lines = [
      `📋 *AAHL LAB × معمل الرحمة — Daily Worklist*`,
      `📅 التاريخ: ${dateStr}`,
      `👥 عدد الحالات: ${list.length}`,
      `━━━━━━━━━━━━━━`
    ];
    list.forEach((it, i) => {
      lines.push(`*${i+1}. ${it.patientName}* (${it.refId}) — *${it.total} ج.م*`);
      (it.breakdown || []).forEach(b => {
        lines.push(`   • ${b.name || b.code}: ${Number(b.price||0)} ج.م`);
      });
    });
    lines.push(`━━━━━━━━━━━━━━`);
    lines.push(`💰 *الإجمالي الكلي لليوم: ${grandTotal} ج.م*`);
    lines.push(`_Powered by AAHL LAB · Dr. Ahmed Saleh_`);
    const text = lines.join('\n');
    try{ navigator.clipboard.writeText(text); }catch(_){}
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
    if(typeof toast === 'function') toast('✅ تم تجهيز ونسخ Worklist اليوم وفتح واتساب!');
  }

  function bindRhInboxEvents(){
    document.getElementById('rhBtnRefreshInbox')?.addEventListener('click', () => window.rhFetchInbox(false));
    document.getElementById('rhBtnAcceptAllInbox')?.addEventListener('click', () => window.rhAcceptAllInboxOrders());
    document.getElementById('rhBtnPushPricesNow')?.addEventListener('click', () => {
      if(typeof window.rhPushToFirebase === 'function') window.rhPushToFirebase(false, true);
    });
    document.getElementById('rhBtnWorklistPrint')?.addEventListener('click', openElrahmaWorklistPrint);
    document.getElementById('rhBtnWorklistWa')?.addEventListener('click', sendElrahmaWorklistWhatsApp);
    document.getElementById('rhInboxListWrap')?.addEventListener('click', (e) => {
      const acc = e.target.closest('[data-rh-accept]');
      if(acc){ window.rhAcceptInboxOrder(acc.dataset.rhAccept); return; }
      const rej = e.target.closest('[data-rh-reject]');
      if(rej){ window.rhRejectInboxOrder(rej.dataset.rhReject); return; }
    });
    document.addEventListener('click', (e) => {
      if(e.target.closest('[data-l2l-switch="elrahma"]') || e.target.closest('[data-l2l-partner="elrahma"]')){
        setTimeout(() => window.rhFetchInbox(true), 200);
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
