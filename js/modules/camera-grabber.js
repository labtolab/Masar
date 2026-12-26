/**
 * AAHL Lab — Camera Result Grabber (AI Vision + Smart Local OCR for Analyzer Screens & Bench Sheets)
 * Registered via AAHL.registerModule('camera-grabber').
 * Lets a solo doctor snap 1+ photos of any CBC/Chemistry/Hormone/Serology analyzer LCD or printout
 * directly inside Results Entry (Bench), review/edit detected values with live clinical flags,
 * and populate + auto-calculate + optionally Approve in one tap.
 */
(function(root){
  'use strict';
  if(!root.AAHL || typeof root.AAHL.registerModule !== 'function') return;

  const TESSERACT_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';

  // Pure helper: parse structured JSON OR shorthand text returned by Gemini Vision / Local OCR
  function parseVisionPayloadToMap(rawOutput, fallbackParser, catalogMap){
    const out = {};
    const order = [];
    if(!rawOutput) return { map: out, order };
    const text = String(rawOutput).trim();
    const cat = catalogMap || {};

    const recordPair = (rawCode, rawVal) => {
      if(!rawCode || rawVal === undefined || rawVal === null) return;
      const code = String(rawCode).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      const val = String(rawVal).trim();
      if(!code || !val) return;
      // Guard against CBC Plateletcrit (PCT) masquerading as Procalcitonin
      if(code === 'PCT' && (out.HB !== undefined || out.WBC !== undefined || out.PLT !== undefined || /PLT|HGB|WBC|RBC|MCV/i.test(text))){
        const n = parseFloat(val);
        if(!isNaN(n) && n < 2 && /PLT|RBC|MCV/i.test(text) && !/procalcitonin/i.test(text)) return;
      }
      if(cat[code]){
        if(out[code] === undefined) order.push(code);
        out[code] = val;
      }
    };

    // 1. Try JSON array/object extraction first (highest accuracy for inequalities, titers & qual values)
    const stripped = text.replace(/```(?:json)?\s*/gi, '').replace(/```/g, '').trim();
    const jsonMatch = stripped.match(/(\[[\s\S]*\]|\{[\s\S]*\})/);
    if(jsonMatch){
      try{
        const parsed = JSON.parse(jsonMatch[1]);
        if(Array.isArray(parsed)){
          parsed.forEach(item => {
            if(item && typeof item === 'object'){
              recordPair(item.code || item.test || item.id, item.value !== undefined ? item.value : item.result);
            }
          });
        }else if(parsed && typeof parsed === 'object'){
          const list = Array.isArray(parsed.results) ? parsed.results : null;
          if(list){
            list.forEach(item => {
              if(item && typeof item === 'object'){
                recordPair(item.code || item.test, item.value !== undefined ? item.value : item.result);
              }
            });
          }else{
            Object.keys(parsed).forEach(k => {
              if(typeof parsed[k] === 'string' || typeof parsed[k] === 'number'){
                recordPair(k, parsed[k]);
              }
            });
          }
        }
      }catch(_){}
    }

    // 2. Merge with shorthand / catalog text parser so hybrid responses never lose a parameter
    if(typeof fallbackParser === 'function'){
      try{
        const fb = fallbackParser(stripped);
        const fbMap = (fb && fb.map) || {};
        const fbOrd = (fb && fb.order) || Object.keys(fbMap);
        fbOrd.forEach(code => {
          if(out[code] === undefined && fbMap[code] !== undefined && String(fbMap[code]).trim() !== ''){
            order.push(code);
            out[code] = String(fbMap[code]).trim();
          }
        });
      }catch(_){}
    }

    return { map: out, order };
  }

  // Pure helper: classify extracted { code -> value } against a patient's registered visit.tests
  function buildReviewRowsForVisit(extractedMap, extractedOrder, visit, catalogMap){
    const map = catalogMap || {};
    const visitTests = new Set((visit && Array.isArray(visit.tests)) ? visit.tests : []);
    const existingResults = (visit && visit.results) || {};
    const codes = Array.isArray(extractedOrder) && extractedOrder.length
      ? extractedOrder.filter(c => extractedMap[c] !== undefined)
      : Object.keys(extractedMap || {});

    const inVisitRows = [];
    const extraRows = [];

    // Keep visit-registered tests in the visit's natural order first
    (visit && Array.isArray(visit.tests) ? visit.tests : []).forEach(code => {
      if(extractedMap[code] === undefined || !map[code]) return;
      const t = map[code];
      if(t.type === 'structured') return;
      const prevVal = existingResults[code] !== undefined && existingResults[code] !== null ? String(existingResults[code]).trim() : '';
      inVisitRows.push({
        code,
        value: String(extractedMap[code]).trim(),
        inVisit: true,
        checked: true,
        isFormula: !!t.formula,
        prevValue: prevVal
      });
    });

    // Collect any extra catalog tests found on the screen that aren't in visit.tests
    codes.forEach(code => {
      if(visitTests.has(code) || !map[code]) return;
      const t = map[code];
      if(t.type === 'structured') return;
      extraRows.push({
        code,
        value: String(extractedMap[code]).trim(),
        inVisit: false,
        checked: false,
        isFormula: !!t.formula,
        prevValue: ''
      });
    });

    return inVisitRows.concat(extraRows);
  }

  root.AAHL.cameraGrabber = Object.freeze({
    parseVisionPayloadToMap,
    buildReviewRowsForVisit
  });

  root.AAHL.registerModule('camera-grabber', function(ctx){
    const {
      saveState, renderAll, renderBench, getPatient, getCatalogMap,
      getEffectiveTestPrice, toast, esc, switchView, runAutoFormulas,
      evalFlag, resolveTestSpec, approveVisitSafely,
      resizeImageToBase64, preprocessForOcr, extractOcrMap,
      parseShorthandToMap, validateAndCorrectClinicalOcr, discoverGeminiFlashModels
    } = ctx;

    let cgPhotos = []; // [{ id, file, dataUrl, base64, status, count, extractedMap, extractedOrder, fixes, engine }]
    let cgRows = [];   // [{ code, value, inVisit, checked, isFormula, prevValue }]
    let cgFixes = [];
    let cgBusy = false;

    function getSt(){ return ctx.state || root.state; }
    function getActiveVisit(){
      const st = getSt();
      const vid = ctx.ui && ctx.ui.benchVisitId;
      if(!st || !Array.isArray(st.visits) || !vid) return null;
      return st.visits.find(v => v && v.id === vid) || null;
    }

    function getGeminiKey(){
      const st = getSt();
      let k = (st && st.settings && st.settings.geminiApiKey) ? String(st.settings.geminiApiKey).trim() : '';
      if(!k){
        try{ k = String(localStorage.getItem('aahl_gemini_key_local') || '').trim(); }catch(_){}
      }
      return k;
    }

    function ensureTesseractLoaded(){
      if(root.Tesseract) return Promise.resolve(root.Tesseract);
      return new Promise((resolve, reject) => {
        const existing = Array.from(document.querySelectorAll('script')).find(s => s.src && s.src.includes('tesseract'));
        if(existing && root.Tesseract) return resolve(root.Tesseract);
        const s = document.createElement('script');
        s.src = TESSERACT_CDN;
        s.onload = () => root.Tesseract ? resolve(root.Tesseract) : reject(new Error('تعذّر تشغيل محرك OCR المحلي'));
        s.onerror = () => reject(new Error('تعذّر تحميل محرك OCR من الإنترنت'));
        document.head.appendChild(s);
      });
    }

    async function runVisitAwareGeminiVision(photos, visit, apiKey){
      const map = getCatalogMap();
      const visitCodes = (visit && Array.isArray(visit.tests) ? visit.tests : []).filter(c => map[c] && map[c].type !== 'structured');
      const visitSpecLines = visitCodes.map(c => {
        const t = map[c];
        return `${c} (${t.name}${t.unit ? ', ' + t.unit : ''})`;
      }).join('; ');
      const allCodes = Object.keys(map).filter(c => map[c] && map[c].type !== 'structured').join(', ');

      const prompt = [
        'You are an expert clinical laboratory analyzer & worksheet reader.',
        'Read ALL visible laboratory test results from the attached analyzer LCD photo(s) or printed/handwritten lab worksheet.',
        'Return ONLY a JSON array of objects: [{"code":"CODE","value":"VALUE"}, ...] with NO markdown commentary.',
        visitSpecLines ? ('PRIORITY TESTS REGISTERED FOR THIS PATIENT: ' + visitSpecLines) : '',
        'FULL SUPPORTED CATALOG CODES: ' + allCodes,
        'COMMON ANALYZER ALIASES: HGB/Hemoglobin->HB, TLC/WBC->WBC, PCV/HCT->HCT, RDW-CV->RDW, NEU%/GRA%/SEG%->NEUT, LYM%->LYMPH, MON%/MID%->MONO, EOS%/EO%->EOS, BAS%/BA%->BASO, SGPT/GPT->ALT, SGOT/GOT->AST, CREA/CR->CREAT, Blood Urea->UREA, GLU/FBG->FBS, Total Bilirubin->TBIL, Direct Bilirubin->DBIL, Total Cholesterol->CHOL, Triglycerides/TRIG->TG, Free T3->FT3, Free T4->FT4, Vitamin D/25-OH Vit D->VITD, Vitamin B12->B12, Ferritin->FERR, Serum Iron->FE, Beta-hCG->BHCG, D-Dimer->DDIM, HBsAg->HBSAG, HCV Ab->HCV, HIV->HIV, H. pylori Ag->HPYL.',
        'STRICT CLINICAL RULES:',
        '1. WBC Differential: output ONLY percentage (%) values into NEUT, LYMPH, MONO, EOS, BASO — NEVER absolute (#) counts.',
        '2. RDW: output ONLY RDW-CV (%) into RDW — NEVER RDW-SD (fL).',
        '3. CBC Plateletcrit trap: on CBC screens "PCT" means Plateletcrit — NEVER output PCT or MENTZ from a CBC screen (PCT in this catalog is Procalcitonin only).',
        '4. Preserve inequality signs (< 0.5, > 200), titers (1/160), and qualitative results (Negative, Positive, Non-Reactive, Reactive, Detected, Not Detected, Borderline).',
        '5. Verify CBC Wintrobe consistency against the visible pixels: MCV ≈ (HCT*10)/RBC, MCH ≈ (HB*10)/RBC, MCHC ≈ (HB*100)/HCT.'
      ].filter(Boolean).join('\n');

      const parts = [{ text: prompt }].concat(photos.map(p => ({
        inline_data: { mime_type: 'image/jpeg', data: p.base64 }
      })));
      const reqBody = JSON.stringify({
        contents: [{ parts }],
        generationConfig: { temperature: 0.05 }
      });

      let cachedModel = '';
      try{ cachedModel = String(localStorage.getItem('aahl_gemini_model_cache') || '').trim(); }catch(_){}
      const candidates = [];
      if(cachedModel && !/image|tts|audio|live/i.test(cachedModel)) candidates.push(cachedModel);
      ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-flash-latest'].forEach(m => {
        if(!candidates.includes(m)) candidates.push(m);
      });

      const tryModel = async (modelName) => {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: reqBody });
        if(res.ok){
          try{ localStorage.setItem('aahl_gemini_model_cache', modelName); }catch(_){}
          const data = await res.json();
          const txt = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts
            ? data.candidates[0].content.parts.map(pt => pt.text || '').join(' ').trim()
            : '';
          return { ok: true, txt };
        }
        let msg = 'HTTP ' + res.status;
        try{
          const ej = await res.json();
          if(ej && ej.error && ej.error.message) msg = ej.error.message;
        }catch(_){}
        return { ok: false, status: res.status, msg };
      };

      let lastErr = 'تعذّر الاتصال بـ Gemini AI';
      for(const mName of candidates){
        const r = await tryModel(mName);
        if(r.ok && r.txt) return r.txt;
        if(!r.ok) lastErr = r.msg;
        if(r.status === 401 || r.status === 403) break;
      }
      if(typeof discoverGeminiFlashModels === 'function'){
        const live = await discoverGeminiFlashModels(apiKey);
        for(const mName of (live || [])){
          if(candidates.includes(mName)) continue;
          const r = await tryModel(mName);
          if(r.ok && r.txt) return r.txt;
          if(!r.ok) lastErr = r.msg;
          if(r.status === 401 || r.status === 403) break;
        }
      }
      throw new Error(lastErr);
    }

    function updateEnginePillUI(){
      const pill = document.getElementById('cgEnginePill');
      if(!pill) return;
      const hasKey = !!getGeminiKey();
      if(hasKey){
        pill.className = 'cg-engine-pill ai-on';
        pill.innerHTML = '✨ محرك Gemini AI Vision مفعّل (أعلى دقة للشاشات والورق)';
      }else{
        pill.className = 'cg-engine-pill ocr-only';
        pill.innerHTML = '🔍 محرك OCR الذكي المحلي (اضغط هنا لإضافة مفتاح Gemini AI المجاني)';
      }
    }

    function setStatusBanner(kind, html){
      const box = document.getElementById('cgStatusBanner');
      if(!box) return;
      box.style.display = html ? 'block' : 'none';
      box.className = 'cg-status-banner ' + (kind || 'info');
      box.innerHTML = html || '';
    }

    function renderPhotoStrip(){
      const strip = document.getElementById('cgPhotoStrip');
      if(!strip) return;
      if(!cgPhotos.length){
        strip.style.display = 'none';
        strip.innerHTML = '';
        return;
      }
      strip.style.display = 'flex';
      strip.innerHTML = cgPhotos.map((p, i) => {
        const bTxt = p.status === 'busy' ? '⏳ جاري...' : (p.count > 0 ? `✓ ${p.count}` : '⚠ 0');
        return `<div class="cg-thumb ${p.status}">
          <img src="${p.dataUrl}" alt="Photo ${i + 1}">
          <span class="cg-thumb-badge">${bTxt}</span>
          <button type="button" class="cg-thumb-rm" data-cg-rm="${esc(p.id)}" title="حذف الصورة">&times;</button>
        </div>`;
      }).join('');
    }

    function rebuildMergedRows(){
      const visit = getActiveVisit();
      const map = getCatalogMap();
      const merged = {};
      const order = [];
      const fixes = [];

      cgPhotos.forEach(p => {
        if(Array.isArray(p.fixes)) fixes.push(...p.fixes);
        const em = p.extractedMap || {};
        (p.extractedOrder || Object.keys(em)).forEach(k => {
          if(em[k] !== undefined && String(em[k]).trim() !== ''){
            if(merged[k] === undefined) order.push(k);
            merged[k] = String(em[k]).trim();
          }
        });
      });

      if(typeof validateAndCorrectClinicalOcr === 'function' && Object.keys(merged).length){
        const crossFixes = validateAndCorrectClinicalOcr(merged);
        if(Array.isArray(crossFixes) && crossFixes.length) fixes.push(...crossFixes);
      }

      // Preserve any manual edits or checkbox states the doctor already made for matching codes
      const prevByCode = new Map(cgRows.map(r => [r.code, r]));
      cgRows = buildReviewRowsForVisit(merged, order, visit, map).map(r => {
        const old = prevByCode.get(r.code);
        if(old && old.manualEdited){
          r.value = old.value;
          r.manualEdited = true;
        }
        if(old && typeof old.checked === 'boolean'){
          r.checked = old.checked;
        }
        return r;
      });
      cgFixes = Array.from(new Set(fixes));
      renderReviewTable();
    }

    function buildFlagBadgeHTML(val, testObj, patient, visit){
      if(!testObj || typeof evalFlag !== 'function') return '—';
      const fl = evalFlag(val, testObj, patient, visit);
      if(fl === 'CRIT') return '<span class="flag-badge fb-crit">⚠ CRITICAL</span>';
      if(fl === 'HIGH') return '<span class="flag-badge fb-high">↑ HIGH</span>';
      if(fl === 'LOW') return '<span class="flag-badge fb-low">↓ LOW</span>';
      if(fl === 'ABNORMAL') return '<span class="flag-badge fb-high">⚠ ABNORMAL</span>';
      if(fl === 'BORDERLINE') return '<span class="flag-badge fb-low">Borderline</span>';
      if(fl === 'OK') return '<span class="flag-badge fb-ok">Normal</span>';
      return '<span style="color:var(--muted)">—</span>';
    }

    function renderReviewTable(){
      const wrap = document.getElementById('cgReviewWrap');
      const foot = document.getElementById('cgModalFoot');
      const countBadge = document.getElementById('cgSelectedCountLbl');
      if(!wrap) return;

      const visit = getActiveVisit();
      if(!visit){
        wrap.innerHTML = '<div class="cg-empty-hint">اختر زيارة مريض أولاً من شاشة النتائج.</div>';
        if(foot) foot.style.display = 'none';
        return;
      }

      if(!cgRows.length){
        wrap.innerHTML = `
          <div class="cg-empty-hint">
            <div style="font-size:32px;margin-bottom:6px">📸</div>
            <div style="font-weight:800;font-size:14px;color:var(--text-primary)">صوّر شاشة جهاز الـ CBC أو الكيمياء أو الهرمونات أو شيت الورق</div>
            <div style="font-size:12.5px;color:var(--text-muted);margin-top:4px;line-height:1.6">
              تقدر تصوّر أكتر من شاشة لنفس المريض (مثلاً شاشة CBC + شاشة كيمياء) وهيتجمعوا مع بعض تلقائياً، أو تضغط <b>Ctrl+V</b> للصق لقطة شاشة.
            </div>
          </div>`;
        if(foot) foot.style.display = 'none';
        return;
      }

      const patient = getPatient(visit.patientId);
      const map = getCatalogMap();
      const inVisit = cgRows.filter(r => r.inVisit);
      const extras = cgRows.filter(r => !r.inVisit);
      const checkedCount = cgRows.filter(r => r.checked && String(r.value).trim() !== '').length;

      if(foot) foot.style.display = 'flex';
      if(countBadge) countBadge.textContent = `${checkedCount} نتيجة جاهزة للرصّ`;

      const renderRow = (r, idx) => {
        const t = map[r.code];
        if(!t) return '';
        const spec = (typeof resolveTestSpec === 'function') ? resolveTestSpec(t, patient, visit) : { name: t.name, unit: t.unit || '', refText: '' };
        const flagHtml = buildFlagBadgeHTML(r.value, t, patient, visit);
        const prevDiff = (r.prevValue && r.prevValue !== r.value)
          ? `<div style="font-size:11px;color:var(--status-warn)">كان مسجّل: ${esc(r.prevValue)}</div>`
          : '';
        return `
          <tr class="${r.checked ? '' : 'cg-row-muted'}" data-cg-row-idx="${idx}">
            <td style="width:36px;text-align:center">
              <input type="checkbox" class="cg-row-chk" data-cg-chk="${idx}" ${r.checked ? 'checked' : ''} style="width:18px;height:18px;cursor:pointer">
            </td>
            <td>
              <div style="font-weight:800;font-size:13.5px;color:var(--text-primary)">${esc(spec.name || t.name)} <code style="font-size:11px;opacity:.75">${esc(r.code)}</code></div>
              <div style="font-size:11px;color:var(--text-muted)">${spec.refText ? `المعدل: ${esc(spec.refText)}` : ''}${spec.unit ? ` (${esc(spec.unit)})` : ''}</div>
              ${prevDiff}
            </td>
            <td style="min-width:118px">
              <input type="text" dir="ltr" class="res-input cg-val-input" data-cg-val="${idx}" value="${esc(r.value)}" style="width:100%;font-weight:800;font-size:14.5px;text-align:center">
            </td>
            <td class="cg-flag-cell" data-cg-flag="${idx}" style="white-space:nowrap;text-align:center">${flagHtml}</td>
          </tr>`;
      };

      const fixesBanner = cgFixes.length
        ? `<div class="cg-fixes-bar">⚡ فحص حسابي وتصحيح ذكي: <b>${esc(cgFixes.join(' · '))}</b></div>`
        : '';

      const allExtrasChecked = extras.length > 0 && extras.every(r => r.checked);

      wrap.innerHTML = `
        ${fixesBanner}
        ${inVisit.length ? `
          <div class="cg-sec-hdr ok">
            <span>✅ تحاليل مطلوبة في زيارة المريض (${inVisit.length} من ${(visit.tests || []).length})</span>
            <button type="button" class="btn-outline btn-sm" id="cgToggleAllInVisitBtn" style="padding:2px 8px;font-size:11.5px">تحديد / إلغاء الكل</button>
          </div>
          <div class="table-wrap" style="margin-bottom:10px">
            <table class="res-table cg-table">
              <thead><tr><th>✓</th><th>التحليل والمعدل الطبيعي</th><th>النتيجة المستخرجة</th><th>الحالة</th></tr></thead>
              <tbody>${cgRows.map((r, idx) => r.inVisit ? renderRow(r, idx) : '').join('')}</tbody>
            </table>
          </div>
        ` : `
          <div class="cg-status-banner warn" style="margin-bottom:10px">
            ⚠️ لم تتطابق التحاليل الظاهرة في الصورة مع التحاليل المسجلة للمريض حالياً (${(visit.tests || []).join(', ')}) — يمكنك تحديد أي تحليل بالأسفل لإضافته للزيارة ورصّ نتيجته.
          </div>
        `}
        ${extras.length ? `
          <div class="cg-sec-hdr extra">
            <span>➕ تحاليل إضافية ظهرت على الشاشة وغير مسجلة بالزيارة (${extras.length})</span>
            <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;font-size:12px">
              <input type="checkbox" id="cgCheckAllExtras" ${allExtrasChecked ? 'checked' : ''}>
              <span>إضافة ورصّ الإضافي</span>
            </label>
          </div>
          <div class="table-wrap">
            <table class="res-table cg-table">
              <thead><tr><th>+</th><th>التحليل</th><th>النتيجة</th><th>الحالة</th></tr></thead>
              <tbody>${cgRows.map((r, idx) => !r.inVisit ? renderRow(r, idx) : '').join('')}</tbody>
            </table>
          </div>
        ` : ''}
      `;
    }

    async function processCapturedFiles(fileList){
      const files = Array.from(fileList || []).filter(f => f && (/^image\//i.test(f.type || '') || /\.(jpe?g|png|webp|bmp|heic)$/i.test(f.name || '')));
      if(!files.length || cgBusy) return;
      const visit = getActiveVisit();
      if(!visit){ toast('اختر زيارة مريض أولاً', 'err'); return; }

      cgBusy = true;
      const newItems = [];
      try{
        setStatusBanner('info', `⏳ جاري تجهيز ${files.length} صورة للقراءة...`);
        for(const f of files){
          const { dataUrl, base64 } = await resizeImageToBase64(f, 1500);
          const item = {
            id: 'cg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            file: f,
            dataUrl,
            base64,
            status: 'busy',
            count: 0,
            extractedMap: {},
            extractedOrder: [],
            fixes: []
          };
          cgPhotos.push(item);
          newItems.push(item);
        }
        renderPhotoStrip();

        const apiKey = getGeminiKey();
        const catalogMap = getCatalogMap();
        let usedAi = false;

        if(apiKey){
          try{
            setStatusBanner('info', `✨ جاري قراءة ${newItems.length} صورة بالذكاء الاصطناعي (Gemini AI Vision)...`);
            const rawResp = await runVisitAwareGeminiVision(newItems, visit, apiKey);
            const parsed = parseVisionPayloadToMap(rawResp, parseShorthandToMap, catalogMap);
            if(parsed.order.length > 0){
              const fixes = (typeof validateAndCorrectClinicalOcr === 'function') ? validateAndCorrectClinicalOcr(parsed.map) : [];
              const batchId = 'b_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
              const holder = newItems[newItems.length - 1];
              holder.extractedMap = parsed.map;
              holder.extractedOrder = parsed.order;
              holder.fixes = fixes;
              newItems.forEach(it => {
                it.batchId = batchId;
                it.status = 'done';
                it.count = parsed.order.length;
              });
              usedAi = true;
              renderPhotoStrip();
              rebuildMergedRows();
              const matchedInVisit = cgRows.filter(r => r.inVisit).length;
              setStatusBanner('ok', `✅ تم استخراج <b>${cgRows.length}</b> تحليل عبر Gemini AI Vision (${matchedInVisit} مطابقة لتحاليل المريض) — راجع الأرقام واضغط رصّ النتائج.`);
            }
          }catch(aiErr){
            setStatusBanner('warn', `⚠️ تعذّر Gemini AI (${esc(aiErr.message || 'Quota/Network')}) — جاري التحويل تلقائياً لمحرك OCR الذكي المحلي...`);
          }
        }

        if(!usedAi){
          const Tess = await ensureTesseractLoaded();
          for(let i = 0; i < newItems.length; i++){
            const item = newItems[i];
            const lbl = `صورة ${i + 1}/${newItems.length}`;
            setStatusBanner('info', `🔍 تحسين إضاءة الشاشة وقراءة ${lbl} (0%)...`);
            const cleanImg = (typeof preprocessForOcr === 'function') ? await preprocessForOcr(item.file) : item.dataUrl;
            const r1 = await Tess.recognize(cleanImg, 'eng', {
              tessedit_pageseg_mode: '6',
              logger: m => {
                if(m && m.status === 'recognizing text'){
                  setStatusBanner('info', `🔍 جاري قراءة الأرقام من ${lbl} (${Math.round((m.progress || 0) * 100)}%)...`);
                }
              }
            });
            let bestParsed = extractOcrMap((r1 && r1.data && r1.data.text) || '');
            if(bestParsed.order.length < 3){
              setStatusBanner('info', `🔍 إعادة المسح بوضع أعمدة الأجهزة لـ ${lbl}...`);
              const r2 = await Tess.recognize(cleanImg, 'eng', { tessedit_pageseg_mode: '4' });
              const p2 = extractOcrMap((r2 && r2.data && r2.data.text) || '');
              if(p2.order.length > bestParsed.order.length) bestParsed = p2;
            }
            item.extractedMap = bestParsed.found;
            item.extractedOrder = bestParsed.order;
            item.fixes = bestParsed.fixes || [];
            item.count = bestParsed.order.length;
            item.status = item.count > 0 ? 'done' : 'warn';
            renderPhotoStrip();
            rebuildMergedRows();
          }

          if(cgRows.length > 0){
            const matchedInVisit = cgRows.filter(r => r.inVisit).length;
            setStatusBanner('ok', `✅ تم استخراج <b>${cgRows.length}</b> تحليل بمحرك OCR الذكي (${matchedInVisit} مطابقة لتحاليل المريض) — راجع الأرقام واضغط رصّ النتائج.`);
          }else{
            setStatusBanner('warn', '⚠️ لم تظهر أرقام واضحة في الصورة — قرّب الكاميرا من عمود الأرقام بدون فلاش، أو فعّل مفتاح Gemini AI المجاني من الشريط بالأعلى لقراءة الشاشات الصعبة بدقة ١٠٠٪.');
          }
        }
      }catch(err){
        newItems.forEach(it => { it.status = 'warn'; });
        renderPhotoStrip();
        setStatusBanner('err', '❌ تعذّر قراءة الصورة: ' + esc((err && err.message) || String(err)));
      }finally{
        cgBusy = false;
      }
    }

    function commitGrabbedResults(andApprove){
      const visit = getActiveVisit();
      if(!visit){ toast('لا توجد زيارة محددة', 'err'); return; }
      const selected = cgRows.filter(r => r.checked && String(r.value || '').trim() !== '');
      if(!selected.length){
        toast('حدّد نتيجة واحدة على الأقل لرصّها', 'err');
        return;
      }

      const map = getCatalogMap();
      if(!visit.results) visit.results = {};
      let filledCount = 0;
      let addedTestsCount = 0;
      const touchedCodes = [];

      selected.forEach(r => {
        const code = r.code;
        const val = String(r.value).trim();
        if(!map[code] || !val) return;
        if(!visit.tests.includes(code)){
          visit.tests.push(code);
          delete visit.reportLayout;
          const price = (typeof getEffectiveTestPrice === 'function')
            ? Number(getEffectiveTestPrice(map[code], visit.partnerId) || 0)
            : Number(map[code].price || 0);
          if(price > 0){
            const baseSub = Number(visit.subtotal ?? visit.net ?? visit.total ?? 0);
            const disc = Number(visit.discount || 0);
            visit.subtotal = baseSub + price;
            visit.net = Math.max(0, visit.subtotal - disc);
            visit.total = visit.net;
          }
          addedTestsCount++;
        }
        visit.results[code] = val;
        touchedCodes.push(code);
        filledCount++;
      });

      if(typeof runAutoFormulas === 'function'){
        runAutoFormulas(visit, getPatient(visit.patientId));
      }
      if(visit.status === 'pending') visit.status = 'review';
      visit.updatedAt = new Date().toISOString();
      saveState();
      renderBench();
      renderAll();
      closeCameraGrabber();

      // Flash green highlight on newly populated bench inputs so doctor sees them immediately
      setTimeout(() => {
        touchedCodes.forEach(c => {
          const inp = document.querySelector(`#benchWorkspace [data-res-code="${c}"]`);
          if(inp){
            inp.classList.add('cg-just-filled');
            setTimeout(() => inp.classList.remove('cg-just-filled'), 2200);
          }
        });
      }, 60);

      if(andApprove && typeof approveVisitSafely === 'function'){
        const ok = approveVisitSafely(visit, 'Camera Grabber Approve');
        if(!ok){
          toast(`📸 تم رصّ ${filledCount} نتيجة وحفظها — راجع الخانات المتبقية قبل الاعتماد النهائي`, '');
        }
      }else{
        const extraNote = addedTestsCount > 0 ? ` (+ إضافة ${addedTestsCount} تحليل للزيارة)` : '';
        toast(`📸 تم رصّ ${filledCount} نتيجة وحساب المعادلات التلقائية بنجاح${extraNote}!`, 'ok');
      }
    }

    function openCameraGrabber(visitId, autoTriggerCamera){
      const st = getSt();
      if(visitId && st && Array.isArray(st.visits) && st.visits.some(v => v && v.id === visitId)){
        if(ctx.ui) ctx.ui.benchVisitId = visitId;
        if(ctx.ui && ctx.ui.view !== 'bench') switchView('bench');
      }
      const visit = getActiveVisit();
      if(!visit){
        toast('اختر مريضاً أولاً من قائمة النتائج لتصوير تحاليله', 'err');
        return;
      }

      const patient = getPatient(visit.patientId);
      const subEl = document.getElementById('cgPatientSub');
      if(subEl){
        subEl.innerHTML = `👤 <b>${esc(patient.name)}</b> &bull; <code>${esc(visit.id)}</code> &bull; ${esc(patient.age)} ${esc(patient.ageUnit)} (${esc(patient.sex)}) &bull; <b>${(visit.tests || []).length} تحليل مسجل</b>`;
      }

      cgPhotos = [];
      cgRows = [];
      cgFixes = [];
      setStatusBanner('', '');
      updateEnginePillUI();
      renderPhotoStrip();
      renderReviewTable();

      const keyBox = document.getElementById('cgInlineKeyBox');
      if(keyBox) keyBox.style.display = 'none';

      const modal = document.getElementById('cameraGrabberModal');
      if(modal) modal.classList.add('open');

      if(autoTriggerCamera){
        setTimeout(() => document.getElementById('cgCameraInput')?.click(), 120);
      }
    }

    function closeCameraGrabber(){
      document.getElementById('cameraGrabberModal')?.classList.remove('open');
    }

    root.openCameraGrabber = openCameraGrabber;

    // Event bindings (delegated so dynamically rendered Bench buttons work immediately)
    document.addEventListener('click', (e) => {
      const openBtn = e.target.closest('#benchCameraGrabBtn, #bsbCameraBtn');
      if(openBtn){
        e.preventDefault();
        openCameraGrabber(ctx.ui && ctx.ui.benchVisitId, false);
        return;
      }
      const vasBtn = e.target.closest('[data-action="camera-grab"]');
      if(vasBtn){
        e.preventDefault();
        openCameraGrabber(vasBtn.dataset.id, false);
        return;
      }
      if(e.target.closest('#cgSnapCameraBtn')){
        const inp = document.getElementById('cgCameraInput');
        if(inp){ inp.value = ''; inp.click(); }
        return;
      }
      if(e.target.closest('#cgPickGalleryBtn')){
        const inp = document.getElementById('cgGalleryInput');
        if(inp){ inp.value = ''; inp.click(); }
        return;
      }
      if(e.target.closest('#cgClearAllBtn')){
        cgPhotos = [];
        cgRows = [];
        cgFixes = [];
        setStatusBanner('', '');
        renderPhotoStrip();
        renderReviewTable();
        return;
      }
      if(e.target.closest('#cgEnginePill')){
        const box = document.getElementById('cgInlineKeyBox');
        const inp = document.getElementById('cgInlineKeyInput');
        if(box){
          const show = box.style.display === 'none';
          box.style.display = show ? 'flex' : 'none';
          if(show && inp){ inp.value = getGeminiKey(); inp.focus(); }
        }
        return;
      }
      if(e.target.closest('#cgSaveInlineKeyBtn')){
        const inp = document.getElementById('cgInlineKeyInput');
        const key = String((inp && inp.value) || '').trim();
        const st = getSt();
        if(st && st.settings) st.settings.geminiApiKey = key;
        try{
          if(key) localStorage.setItem('aahl_gemini_key_local', key);
          else localStorage.removeItem('aahl_gemini_key_local');
        }catch(_){}
        saveState();
        updateEnginePillUI();
        const box = document.getElementById('cgInlineKeyBox');
        if(box) box.style.display = 'none';
        toast(key ? '✨ تم تفعيل مفتاح Gemini AI Vision بنجاح!' : 'تم مسح مفتاح Gemini AI والعودة لـ OCR المحلي', 'ok');
        return;
      }
      const rmBtn = e.target.closest('[data-cg-rm]');
      if(rmBtn){
        const id = rmBtn.getAttribute('data-cg-rm');
        const removed = cgPhotos.find(p => p.id === id);
        cgPhotos = cgPhotos.filter(p => p.id !== id);
        if(removed && removed.batchId && removed.extractedMap && Object.keys(removed.extractedMap).length){
          const sibling = cgPhotos.find(p => p.batchId === removed.batchId);
          if(sibling){
            sibling.extractedMap = removed.extractedMap;
            sibling.extractedOrder = removed.extractedOrder || [];
            sibling.fixes = removed.fixes || [];
          }
        }
        renderPhotoStrip();
        rebuildMergedRows();
        if(!cgPhotos.length) setStatusBanner('', '');
        return;
      }
      if(e.target.closest('#cgToggleAllInVisitBtn')){
        const inV = cgRows.filter(r => r.inVisit);
        const next = !inV.every(r => r.checked);
        inV.forEach(r => { r.checked = next; });
        renderReviewTable();
        return;
      }
      if(e.target.closest('#cgApplyOnlyBtn')){
        commitGrabbedResults(false);
        return;
      }
      if(e.target.closest('#cgApplyAndApproveBtn')){
        commitGrabbedResults(true);
        return;
      }
      if(e.target.id === 'cameraGrabberModal'){
        closeCameraGrabber();
      }
    });

    document.getElementById('cgCameraInput')?.addEventListener('change', (e) => {
      if(e.target.files && e.target.files.length) processCapturedFiles(e.target.files);
    });
    document.getElementById('cgGalleryInput')?.addEventListener('change', (e) => {
      if(e.target.files && e.target.files.length) processCapturedFiles(e.target.files);
    });

    // Live checkbox & editable value listeners inside review table
    document.getElementById('cgReviewWrap')?.addEventListener('change', (e) => {
      const chk = e.target.closest('[data-cg-chk]');
      if(chk){
        const idx = Number(chk.getAttribute('data-cg-chk'));
        if(cgRows[idx]){
          cgRows[idx].checked = !!chk.checked;
          const tr = chk.closest('tr');
          if(tr) tr.classList.toggle('cg-row-muted', !chk.checked);
          const countBadge = document.getElementById('cgSelectedCountLbl');
          const cnt = cgRows.filter(r => r.checked && String(r.value).trim() !== '').length;
          if(countBadge) countBadge.textContent = `${cnt} نتيجة جاهزة للرصّ`;
        }
        return;
      }
      if(e.target.id === 'cgCheckAllExtras'){
        const on = !!e.target.checked;
        cgRows.forEach(r => { if(!r.inVisit) r.checked = on; });
        renderReviewTable();
      }
    });

    document.getElementById('cgReviewWrap')?.addEventListener('input', (e) => {
      const inp = e.target.closest('[data-cg-val]');
      if(!inp) return;
      const idx = Number(inp.getAttribute('data-cg-val'));
      const row = cgRows[idx];
      if(!row) return;
      row.value = inp.value;
      row.manualEdited = true;
      const visit = getActiveVisit();
      const map = getCatalogMap();
      const patient = visit ? getPatient(visit.patientId) : null;
      const flagCell = document.querySelector(`#cgReviewWrap [data-cg-flag="${idx}"]`);
      if(flagCell && visit && map[row.code]){
        flagCell.innerHTML = buildFlagBadgeHTML(row.value, map[row.code], patient, visit);
      }
      const countBadge = document.getElementById('cgSelectedCountLbl');
      const cnt = cgRows.filter(r => r.checked && String(r.value).trim() !== '').length;
      if(countBadge) countBadge.textContent = `${cnt} نتيجة جاهزة للرصّ`;
    });

    // Support Ctrl+V clipboard screenshot paste while modal is open
    document.addEventListener('paste', (e) => {
      const modal = document.getElementById('cameraGrabberModal');
      if(!modal || !modal.classList.contains('open')) return;
      const items = (e.clipboardData && e.clipboardData.items) ? Array.from(e.clipboardData.items) : [];
      const files = items.filter(it => it.kind === 'file' && /^image\//i.test(it.type)).map(it => it.getAsFile()).filter(Boolean);
      if(files.length){
        e.preventDefault();
        processCapturedFiles(files);
      }
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
