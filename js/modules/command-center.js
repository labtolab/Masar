/**
 * AAHL Lab — Command Dark Sidebar & Real Control Center Engine (js/modules/command-center.js)
 * Extracted modular engine registered via AAHL.registerModule('command-center').
 */
(function(root){
  'use strict';
  if(!root.AAHL || typeof root.AAHL.registerModule !== 'function') return;
  root.AAHL.registerModule('command-center', function(ctx){
  const { saveState, renderAll, toast, esc, switchView, runAutoFormulas } = ctx;
/* ==================== COMMAND DARK SIDEBAR & REAL CONTROL CENTER ENGINE ==================== */
(function(){
  const DEFAULT_FORMULAS = [
    { target:'MCV',     name:'Mean Corpuscular Volume (MCV)',    expr:'(HCT * 10) / RBC',                         cond:'RBC > 0',             decimals:1, min:null, enabled:true },
    { target:'MCH',     name:'Mean Corpuscular Hb (MCH)',        expr:'(HB * 10) / RBC',                          cond:'RBC > 0',             decimals:1, min:null, enabled:true },
    { target:'MCHC',    name:'MCHC (%)',                         expr:'(HB * 100) / HCT',                         cond:'HCT > 0',             decimals:1, min:null, enabled:true },
    { target:'EAG',     name:'Estimated Average Glucose (eAG)',  expr:'28.7 * HBA1C - 46.7',                      cond:'',                    decimals:0, min:0,    enabled:true },
    { target:'VLDL',    name:'VLDL Cholesterol',                 expr:'TG / 5',                                   cond:'',                    decimals:1, min:0,    enabled:true },
    { target:'LDL',     name:'LDL Cholesterol (Friedewald)',     expr:'CHOL - HDL - (TG / 5)',                    cond:'TG < 400',            decimals:1, min:0,    enabled:true },
    { target:'NONHDL',  name:'Non-HDL Cholesterol',              expr:'CHOL - HDL',                               cond:'',                    decimals:1, min:0,    enabled:true },
    { target:'CHOLHDL', name:'Cardiac Risk Ratio (Chol / HDL)',  expr:'CHOL / HDL',                               cond:'HDL > 0',             decimals:2, min:0,    enabled:true },
    { target:'IBIL',    name:'Indirect Bilirubin',               expr:'TBIL - DBIL',                              cond:'',                    decimals:2, min:0,    enabled:true },
    { target:'GLOB',    name:'Serum Globulin',                   expr:'TP - ALB',                                 cond:'',                    decimals:2, min:0,    enabled:true },
    { target:'AGR',     name:'Albumin / Globulin Ratio',         expr:'ALB / (TP - ALB)',                         cond:'(TP - ALB) > 0.1',    decimals:2, min:0,    enabled:true },
    { target:'DERITIS', name:'AST / ALT Ratio (De Ritis)',       expr:'AST / ALT',                                cond:'ALT > 0',             decimals:2, min:0,    enabled:true },
    { target:'BUN',     name:'Blood Urea Nitrogen (BUN)',        expr:'UREA / 2.14',                              cond:'',                    decimals:1, min:0,    enabled:true },
    { target:'BUNCR',   name:'BUN / Creatinine Ratio',           expr:'(UREA / 2.14) / CREAT',                    cond:'CREAT > 0',           decimals:1, min:0,    enabled:true },
    { target:'ACR',     name:'Albumin / Creatinine Ratio (ACR)', expr:'(MALB * 100) / UCREAT',                    cond:'UCREAT > 0',          decimals:1, min:0,    enabled:true },
    { target:'UPCR',    name:'Protein / Creatinine Ratio (UPCR)',expr:'(UPROT / UCREAT) * 1000',                  cond:'UCREAT > 0',          decimals:1, min:0,    enabled:true },
    { target:'CACORR',  name:'Corrected Calcium (Payne)',        expr:'CA + 0.8 * (4.0 - ALB)',                   cond:'',                    decimals:2, min:0,    enabled:true },
    { target:'TSAT',    name:'Transferrin Saturation (%)',       expr:'(FE / TIBC) * 100',                        cond:'TIBC > 0',            decimals:1, min:0,    enabled:true },
    { target:'HOMAIR',  name:'HOMA-IR Insulin Resistance',       expr:'(FBS * INS) / 405',                        cond:'',                    decimals:2, min:0,    enabled:true },
    { target:'FPSAR',   name:'Free / Total PSA Ratio (%)',       expr:'(FPSA / PSA) * 100',                       cond:'PSA > 0',             decimals:1, min:0,    enabled:true },
    { target:'MENTZ',   name:'Mentzer Index (MCV / RBC)',        expr:'MCV / RBC',                                cond:'RBC > 0',             decimals:1, min:0,    enabled:true },
    { target:'AGAP',    name:'Anion Gap',                        expr:'NA - (CL + HCO3)',                         cond:'',                    decimals:1, min:null, enabled:true },
    { target:'OSMOL',   name:'Serum Osmolality (Calc)',          expr:'2 * NA + (FBS / 18) + (BUN_VAL / 2.8)',    cond:'NA > 0 && FBS >= 0',  decimals:0, min:0,    enabled:true },
    { target:'EGFR',    name:'eGFR (CKD-EPI 2021)',              expr:'142 * Math.pow(Math.min(CREAT / (IS_FEMALE ? 0.7 : 0.9), 1), (IS_FEMALE ? -0.241 : -0.302)) * Math.pow(Math.max(CREAT / (IS_FEMALE ? 0.7 : 0.9), 1), -1.2) * Math.pow(0.9938, AGE) * (IS_FEMALE ? 1.012 : 1)', cond:'CREAT > 0 && IS_ADULT > 0', decimals:0, min:0, enabled:true },
    { target:'INR',     name:'INR (International Normalized Ratio)', expr:'Math.pow(PT / PT_CTRL, PT_ISI)',       cond:'PT > 0 && PT_CTRL > 0 && PT_ISI > 0', decimals:2, min:0, enabled:true },
    { target:'PTCON',   name:'Prothrombin Concentration (%)',    expr:'Math.min(100, Math.max(5, 100 / Math.pow(PT / PT_CTRL, PT_ISI)))', cond:'PT > 0 && PT_CTRL > 0 && PT_ISI > 0', decimals:0, min:5, enabled:true },
    { target:'LDLHDL',  name:'LDL / HDL Ratio',                  expr:'LDL / HDL',                                cond:'HDL > 0',             decimals:2, min:0,    enabled:true },
    { target:'TGHDL',   name:'TG / HDL Ratio',                   expr:'TG / HDL',                                 cond:'HDL > 0',             decimals:2, min:0,    enabled:true },
    { target:'FAI',     name:'Free Androgen Index (FAI)',        expr:'((TEST * 0.0347) / SHBG) * 100',           cond:'SHBG > 0',            decimals:1, min:0,    enabled:true },
    { target:'NLR',     name:'Neutrophil / Lymphocyte Ratio (NLR)', expr:'NEUT / LYMPH',                          cond:'LYMPH > 0',           decimals:2, min:0,    enabled:true },
    { target:'PLR',     name:'Platelet / Lymphocyte Ratio (PLR)',   expr:'(PLT * 100) / (WBC * LYMPH)',           cond:'WBC > 0 && LYMPH > 0', decimals:1, min:0,   enabled:true },
    { target:'FIB4',    name:'FIB-4 Index (Liver Fibrosis)',        expr:'(AGE * AST) / (PLT * Math.sqrt(ALT))',  cond:'PLT > 0 && ALT > 0 && IS_ADULT > 0', decimals:2, min:0, enabled:true },
    { target:'APRI',    name:'APRI Score (AST / PLT Ratio Index)',  expr:'((AST / AST_ULN) / PLT) * 100',         cond:'PLT > 0 && AST_ULN > 0', decimals:2, min:0, enabled:true },
    { target:'QUICKI',  name:'QUICKI (Insulin Sensitivity Index)',  expr:'1 / (Math.log10(INS) + Math.log10(FBS))', cond:'INS > 0 && FBS > 0', decimals:3, min:0,   enabled:true },
    { target:'CRCL',    name:'Creatinine Clearance (Cockcroft-Gault)', expr:'((140 - AGE) * WEIGHT) / (72 * CREAT) * (IS_FEMALE ? 0.85 : 1)', cond:'CREAT > 0 && WEIGHT > 0 && IS_ADULT > 0', decimals:0, min:0, enabled:true },
    { target:'ANC',     name:'Absolute Neutrophils Count (ANC)',    expr:'(WBC * NEUT) / 100',                     cond:'WBC >= 0 && NEUT >= 0', decimals:2, min:0, enabled:true },
    { target:'ALC',     name:'Absolute Lymphocytes Count (ALC)',    expr:'(WBC * LYMPH) / 100',                    cond:'WBC >= 0 && LYMPH >= 0', decimals:2, min:0, enabled:true },
    { target:'AMC',     name:'Absolute Monocytes Count (AMC)',      expr:'(WBC * MONO) / 100',                     cond:'WBC >= 0 && MONO >= 0', decimals:2, min:0, enabled:true },
    { target:'AEC',     name:'Absolute Eosinophils Count (AEC)',    expr:'(WBC * EOS) / 100',                      cond:'WBC >= 0 && EOS >= 0', decimals:2, min:0, enabled:true },
    { target:'ABC',     name:'Absolute Basophils Count (ABC)',      expr:'(WBC * BASO) / 100',                     cond:'WBC >= 0 && BASO >= 0', decimals:2, min:0, enabled:true },
    { target:'ABAND',   name:'Absolute Staff / Band Neutrophils',   expr:'(WBC * BAND) / 100',                     cond:'WBC >= 0 && BAND >= 0', decimals:2, min:0, enabled:true },
    { target:'ASEG',    name:'Absolute Segmented Neutrophils',      expr:'(WBC * SEG) / 100',                      cond:'WBC >= 0 && SEG >= 0', decimals:2, min:0, enabled:true }
  ];

  const SIDEBAR_MODULES = [
    { key:'fasttext',  label:'⚡ Fast Text Entry',        selector:'button[data-view="fasttext"]' },
    { key:'micro',     label:'🧫 Microbiology Unit',      selector:'#btnMicroAccordion, #microSubMenu' },
    { key:'l2l',       label:'🏥 Lab to Lab',             selector:'#btnL2LAccordion, #l2lSubMenu' },
    { key:'ai',        label:'✨ AI Clinical Assistant',  selector:'button[data-view="ai"]' },
    { key:'homeoutlab',label:'🏠 Home & Outlab',          selector:'button[data-view="homeoutlab"]' },
    { key:'qcinv',     label:'🧪 QC & Inventory',         selector:'button[data-view="qcinv"]' },
    { key:'finance',   label:'💰 Finance & Reports',      selector:'button[data-view="finance"]' },
    { key:'catalog',   label:'📚 Test Catalog View',      selector:'button[data-view="catalog"]' }
  ];

  const MATH_KEYWORDS = new Set(['Math','pow','sqrt','abs','min','max','round','floor','ceil','log','log10','exp','PI','E']);

  function extractFormulaVars(expr){
    if(!expr) return [];
    const tokens = String(expr).match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) || [];
    const out = [];
    tokens.forEach(tk => {
      if(!MATH_KEYWORDS.has(tk) && !out.includes(tk)) out.push(tk);
    });
    return out;
  }

  function safeEvalFormula(expr, varMap){
    if(!expr || !String(expr).trim()) return { ok:false, error:'الصيغة فارغة' };
    const clean = String(expr).trim();
    // Allow only safe arithmetic, comparisons, parens, identifiers, numbers, Math.*
    if(/[^A-Za-z0-9_+\-*/%().,<>=!&|\s:?]/.test(clean) || /\b(constructor|prototype|__proto__|window|document|globalThis|self|top|parent|fetch|eval|Function|localStorage|sessionStorage|alert|import|this)\b/i.test(clean)){
      return { ok:false, error:'تحتوي الصيغة على رموز غير مسموح بها' };
    }
    const vars = extractFormulaVars(clean);
    for(const v of vars){
      if(varMap[v] === undefined || varMap[v] === null || isNaN(Number(varMap[v]))){
        return { ok:false, missing:v, error:'ينقص قيمة المتغير: ' + v };
      }
    }
    try{
      const argNames = ['Math', ...vars];
      const argVals  = [Math, ...vars.map(v => Number(varMap[v]))];
      const fn = new Function(...argNames, '"use strict"; return (' + clean + ');');
      const val = fn(...argVals);
      if(typeof val === 'boolean') return { ok:true, value:val };
      if(typeof val !== 'number' || !isFinite(val)) return { ok:false, error:'ناتج غير رقمي أو قسمة على صفر' };
      return { ok:true, value:val };
    }catch(err){
      return { ok:false, error: err.message };
    }
  }

  function getMergedFormulas(){
    const overrides = (state.customFormulas && typeof state.customFormulas === 'object') ? state.customFormulas : {};
    const map = new Map();
    DEFAULT_FORMULAS.forEach(f => map.set(f.target, Object.assign({ isDefault:true, isEdited:false }, f)));
    Object.keys(overrides).forEach(code => {
      const ov = overrides[code];
      if(!ov) return;
      if(ov._deleted){ map.delete(code); return; }
      const base = map.get(code);
      map.set(code, Object.assign({ isDefault:!!base, isEdited:!!base, isCustom:!base }, base || {}, ov, { target:code }));
    });
    return Array.from(map.values());
  }

  // Expose live formula runner called from runAutoFormulas()
  window.scRunCustomFormulas = function(visit, pat){
    if(!visit || !visit.results || !Array.isArray(visit.tests)) return;
    if(state.settings && state.settings.autoRunFormulas === false) return;
    const formulas = getMergedFormulas();
    const r = visit.results;
    const varMap = {};
    Object.keys(r).forEach(k => {
      const parsed = (window.AAHL && window.AAHL.clinical && typeof window.AAHL.clinical.parseClinicalNumericResult === 'function')
        ? window.AAHL.clinical.parseClinicalNumericResult(r[k])
        : parseFloat(String(r[k] ?? '').replace(/,/g, ''));
      const numVal = (parsed && typeof parsed === 'object') ? (!parsed.op ? parsed.num : NaN) : parsed;
      if(numVal !== null && numVal !== undefined && !Number.isNaN(numVal)) varMap[k] = numVal;
    });
    if(varMap.BUN !== undefined) varMap.BUN_VAL = varMap.BUN;
    else if(varMap.UREA !== undefined) varMap.BUN_VAL = varMap.UREA / 2.14;
    varMap.PT_CTRL = parseFloat(visit.ptControl || (state.settings && state.settings.ptControl) || 12.5) || 12.5;
    varMap.PT_ISI = parseFloat(visit.ptIsi || (state.settings && state.settings.ptIsi) || 1.0) || 1.0;
    if(pat){
      const isPed = (pat.ageUnit === 'Months' || pat.ageUnit === 'Days' || (pat.age !== '' && pat.age !== null && pat.age !== undefined && Number(pat.age) < 18));
      varMap.AGE = (pat.age !== '' && pat.age !== null && pat.age !== undefined && Number(pat.age) >= 18) ? Number(pat.age) : 30;
      varMap.IS_FEMALE = pat.sex === 'Female' ? 1 : 0;
      varMap.IS_ADULT = isPed ? 0 : 1;
      varMap.AST_ULN = varMap.IS_FEMALE ? 32 : 40;
      const wRaw = parseFloat((visit && visit.weight !== undefined && visit.weight !== '') ? visit.weight : pat.weight);
      if(!isNaN(wRaw) && wRaw > 0) varMap.WEIGHT = wRaw;
    } else {
      varMap.AGE = 30;
      varMap.IS_FEMALE = 0;
      varMap.IS_ADULT = 1;
      varMap.AST_ULN = 40;
      const wRaw = parseFloat(visit && visit.weight);
      if(!isNaN(wRaw) && wRaw > 0) varMap.WEIGHT = wRaw;
    }
    // Run 2 passes so chained formulas (e.g. MCV -> MENTZ or LDL -> LDLHDL) resolve cleanly
    for(let pass = 0; pass < 2; pass++){
      formulas.forEach(f => {
        if(!f.enabled) return;
        // Only compute if target test is ordered in visit
        if(!visit.tests.includes(f.target)) return;
        // Only override built-in if customized/edited OR if value not yet computed
        const isUserModified = !!(state.customFormulas && state.customFormulas[f.target]);
        if(!isUserModified && r[f.target] !== undefined && r[f.target] !== '') return;
        if(f.cond && f.cond.trim()){
          const cRes = safeEvalFormula(f.cond, varMap);
          if(!cRes.ok || !cRes.value) return;
        }
        const res = safeEvalFormula(f.expr, varMap);
        if(res.ok && typeof res.value === 'number'){
          let val = res.value;
          if(f.min !== null && f.min !== undefined && f.min !== '' && !isNaN(Number(f.min))){
            val = Math.max(Number(f.min), val);
          }
          const dec = Math.max(0, Math.min(4, Number(f.decimals) || 0));
          r[f.target] = val.toFixed(dec);
          varMap[f.target] = Number(r[f.target]);
        }
      });
    }
  };

  // Apply saved catalogOverrides onto state.catalog
  window.scApplyCatalogOverrides = function(){
    if(!state.catalogOverrides || typeof state.catalogOverrides !== 'object') return;
    if(!Array.isArray(state.catalog)) state.catalog = [];
    const byCode = new Map(state.catalog.map((t, idx) => [t.code, idx]));
    Object.keys(state.catalogOverrides).forEach(code => {
      const ov = state.catalogOverrides[code];
      if(!ov) return;
      if(ov._deleted){
        if(byCode.has(code)){
          state.catalog = state.catalog.filter(t => t.code !== code);
          byCode.clear();
          state.catalog.forEach((t, idx) => byCode.set(t.code, idx));
        }
        return;
      }
      if(byCode.has(code)){
        state.catalog[byCode.get(code)] = Object.assign({}, state.catalog[byCode.get(code)], ov);
      } else {
        state.catalog.push(JSON.parse(JSON.stringify(ov)));
        byCode.set(code, state.catalog.length - 1);
      }
    });
  };

  // ==================== SIDEBAR COMMAND DARK BEHAVIORS ====================
  function applySidebarCollapsed(collapsed){
    document.body.classList.toggle('sb-cmd-collapsed', !!collapsed);
    const btn = document.getElementById('sbCmdCollapseBtn');
    if(btn) btn.textContent = collapsed ? '»' : '⇄';
    const chk = document.getElementById('scToggleCompactSb');
    if(chk) chk.checked = !!collapsed;
  }

  function applySidebarModules(){
    const hidden = (state.settings && state.settings.hiddenModules) || {};
    SIDEBAR_MODULES.forEach(m => {
      document.querySelectorAll(m.selector).forEach(el => {
        el.classList.toggle('sb-mod-hidden', !!hidden[m.key]);
      });
    });
  }

  function initSidebarCommandDark(){
    const colBtn = document.getElementById('sbCmdCollapseBtn');
    if(colBtn && !colBtn._scBound){
      colBtn._scBound = true;
      colBtn.addEventListener('click', () => {
        const next = !document.body.classList.contains('sb-cmd-collapsed');
        if(state.settings) state.settings.sidebarCollapsed = next;
        applySidebarCollapsed(next);
        saveState();
      });
    }
    const qSearch = document.getElementById('sbQuickSearch');
    if(qSearch && !qSearch._scBound){
      qSearch._scBound = true;
      qSearch.addEventListener('input', () => {
        const q = qSearch.value.trim().toLowerCase();
        const items = document.querySelectorAll('#navTabs .sb-item');
        items.forEach(it => {
          const txt = (it.textContent || '') + ' ' + (it.getAttribute('title') || '') + ' ' + (it.dataset.view || '');
          it.style.display = (!q || txt.toLowerCase().includes(q)) ? '' : 'none';
        });
      });
      // Shortcut '/' focuses sidebar search when not typing in an input
      document.addEventListener('keydown', (e) => {
        if(e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName)){
          e.preventDefault();
          if(document.body.classList.contains('sb-cmd-collapsed')) applySidebarCollapsed(false);
          qSearch.focus();
          qSearch.select();
        }
      });
    }
    document.querySelectorAll('.sb-cmd-qbtn[data-cmd-nav]').forEach(btn => {
      if(btn._scBound) return;
      btn._scBound = true;
      btn.addEventListener('click', () => {
        if(typeof switchView === 'function') switchView(btn.dataset.cmdNav);
      });
    });

    applySidebarCollapsed(!!(state.settings && state.settings.sidebarCollapsed));
    applySidebarModules();
  }

  // ==================== CONTROL CENTER UI RENDERING ====================
  function updateControlCenterStats(){
    const testsEl = document.getElementById('scStatTests');
    const formEl = document.getElementById('scStatFormulas');
    const custEl = document.getElementById('scStatCustom');
    if(testsEl) testsEl.textContent = (state.catalog || []).length;
    if(formEl) formEl.textContent = getMergedFormulas().filter(f => f.enabled).length;
    const ovCount = Object.keys(state.catalogOverrides || {}).length + Object.keys(state.customFormulas || {}).length;
    if(custEl) custEl.textContent = ovCount;
  }

  function populateDeptControls(){
    const depts = Array.from(new Set((state.catalog || []).map(t => t.dept || 'General'))).sort();
    const sel = document.getElementById('scTestDeptFilter');
    if(sel){
      const cur = sel.value || 'ALL';
      sel.innerHTML = '<option value="ALL">كل الأقسام (' + depts.length + ')</option>' +
        depts.map(d => '<option value="' + esc(d) + '">' + esc(d) + '</option>').join('');
      sel.value = depts.includes(cur) ? cur : 'ALL';
    }
    const dl = document.getElementById('scDeptList');
    if(dl){
      dl.innerHTML = depts.map(d => '<option value="' + esc(d) + '"></option>').join('');
    }
  }

  function formatRefSummary(t){
    if(t.refText) return esc(t.refText);
    const parts = [];
    if(t.ref && t.ref.M && t.ref.M.length === 2) parts.push('M: ' + t.ref.M[0] + '–' + t.ref.M[1]);
    if(t.ref && t.ref.F && t.ref.F.length === 2) parts.push('F: ' + t.ref.F[0] + '–' + t.ref.F[1]);
    return parts.length ? parts.join(' | ') : '—';
  }

  function renderTestsTable(){
    const tbody = document.getElementById('scTestsTbody');
    if(!tbody) return;
    const q = (document.getElementById('scTestSearch')?.value || '').trim().toLowerCase();
    const dept = document.getElementById('scTestDeptFilter')?.value || 'ALL';
    const st = document.getElementById('scTestFilterStatus')?.value || 'ALL';
    const defCodes = new Set((window.AAHL_DEFAULT_CATALOG || []).map(x => x.code));
    const ovs = state.catalogOverrides || {};

    const list = (state.catalog || []).filter(t => {
      if(!t || !t.code) return false;
      if(dept !== 'ALL' && (t.dept || 'General') !== dept) return false;
      const isMod = !!ovs[t.code] || !defCodes.has(t.code);
      if(st === 'MODIFIED' && !isMod) return false;
      if(q){
        const hay = (t.code + ' ' + (t.name||'') + ' ' + (t.dept||'') + ' ' + (t.panel||'')).toLowerCase();
        if(!hay.includes(q)) return false;
      }
      return true;
    });

    if(!list.length){
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:24px" class="muted">لا توجد تحاليل مطابقة للبحث</td></tr>';
      return;
    }
    tbody.innerHTML = list.slice(0, 350).map(t => {
      const isCustom = !defCodes.has(t.code);
      const isEdited = !isCustom && !!ovs[t.code];
      const badge = isCustom
        ? '<span class="sc-badge-mod sc-badge-custom">مضاف جديد</span>'
        : (isEdited ? '<span class="sc-badge-mod sc-badge-edited">معدّل</span>' : '<span class="sc-badge-mod sc-badge-default">افتراضي</span>');
      return '<tr>' +
        '<td><strong style="font-family:monospace">' + esc(t.code) + '</strong></td>' +
        '<td>' + esc(t.name || '') + '</td>' +
        '<td>' + esc(t.dept || 'General') + (t.panel ? ' <span class="muted">/ ' + esc(t.panel) + '</span>' : '') + '</td>' +
        '<td>' + esc(t.unit || '—') + '</td>' +
        '<td style="font-size:12px">' + formatRefSummary(t) + '</td>' +
        '<td><strong>' + (Number(t.price)||0) + '</strong></td>' +
        '<td>' + badge + '</td>' +
        '<td><button type="button" class="btn-outline btn-sm" data-sc-edit-test="' + esc(t.code) + '">✏️ تعديل</button></td>' +
      '</tr>';
    }).join('');
  }

  function openTestEditor(code){
    const box = document.getElementById('scTestEditorBox');
    if(!box) return;
    box.style.display = 'block';
    const defCodes = new Set((window.AAHL_DEFAULT_CATALOG || []).map(x => x.code));
    const t = code ? (state.catalog || []).find(x => x.code === code) : null;
    const isNew = !t;
    document.getElementById('scTestEditorTitle').textContent = isNew ? '➕ إضافة تحليل جديد للبرنامج' : ('✏️ تعديل التحليل: ' + t.code + ' — ' + t.name);
    document.getElementById('scTestOrigCode').value = isNew ? '' : t.code;
    const codeInp = document.getElementById('scTestCode');
    codeInp.value = isNew ? '' : t.code;
    codeInp.readOnly = !isNew;
    document.getElementById('scTestName').value = isNew ? '' : (t.name || '');
    document.getElementById('scTestDept').value = isNew ? 'Chemistry' : (t.dept || 'General');
    document.getElementById('scTestPanel').value = isNew ? '' : (t.panel || '');
    document.getElementById('scTestSubGroup').value = isNew ? '' : (t.subGroup || '');
    document.getElementById('scTestType').value = isNew ? 'numeric' : (t.type || 'numeric');
    document.getElementById('scTestUnit').value = isNew ? '' : (t.unit || '');
    document.getElementById('scTestPrice').value = isNew ? 0 : (Number(t.price) || 0);
    const ref = (!isNew && t.ref) ? t.ref : {};
    document.getElementById('scTestRefMLow').value  = (ref.M && ref.M[0] !== undefined) ? ref.M[0] : '';
    document.getElementById('scTestRefMHigh').value = (ref.M && ref.M[1] !== undefined) ? ref.M[1] : '';
    document.getElementById('scTestRefFLow').value  = (ref.F && ref.F[0] !== undefined) ? ref.F[0] : '';
    document.getElementById('scTestRefFHigh').value = (ref.F && ref.F[1] !== undefined) ? ref.F[1] : '';
    document.getElementById('scTestRefCLow').value  = (ref.C && ref.C[0] !== undefined) ? ref.C[0] : '';
    document.getElementById('scTestRefCHigh').value = (ref.C && ref.C[1] !== undefined) ? ref.C[1] : '';
    document.getElementById('scTestCritLow').value  = (!isNew && t.crit && t.crit[0] !== undefined) ? t.crit[0] : '';
    document.getElementById('scTestCritHigh').value = (!isNew && t.crit && t.crit[1] !== undefined) ? t.crit[1] : '';
    document.getElementById('scTestRefText').value  = isNew ? '' : (t.refText || '');
    document.getElementById('scTestOptions').value  = (!isNew && Array.isArray(t.options)) ? t.options.join(', ') : '';
    document.getElementById('scTestNote').value     = isNew ? '' : (t.note || '');

    document.getElementById('scTestResetOneBtn').style.display = (!isNew && defCodes.has(t.code)) ? '' : 'none';
    document.getElementById('scTestDeleteBtn').style.display   = (!isNew && !defCodes.has(t.code)) ? '' : 'none';
    box.scrollIntoView({ behavior:'smooth', block:'nearest' });
  }

  function saveTestFromEditor(){
    const code = (document.getElementById('scTestCode').value || '').trim().toUpperCase().replace(/\s+/g, '_');
    const name = (document.getElementById('scTestName').value || '').trim();
    if(!code || !name){ alert('يرجى إدخال كود التحليل واسم التحليل على الأقل.'); return; }
    const origCode = document.getElementById('scTestOrigCode').value;
    if(!origCode && (state.catalog || []).some(x => x.code === code)){
      alert('هذا الكود (' + code + ') موجود بالفعل في الكتالوج! يمكنك تعديله مباشرة من الجدول.');
      return;
    }
    const existing = (state.catalog || []).find(x => x.code === code) || {};
    const numOrNull = id => { const v = document.getElementById(id).value; return v === '' ? null : Number(v); };
    const ref = Object.assign({}, existing.ref || {});
    const mL = numOrNull('scTestRefMLow'), mH = numOrNull('scTestRefMHigh');
    const fL = numOrNull('scTestRefFLow'), fH = numOrNull('scTestRefFHigh');
    const cL = numOrNull('scTestRefCLow'), cH = numOrNull('scTestRefCHigh');
    if(mL !== null && mH !== null) ref.M = [mL, mH]; else if(mL === null && mH === null) delete ref.M;
    if(fL !== null && fH !== null) ref.F = [fL, fH]; else if(fL === null && fH === null) delete ref.F;
    if(cL !== null && cH !== null) ref.C = [cL, cH]; else if(cL === null && cH === null) delete ref.C;

    const crL = numOrNull('scTestCritLow'), crH = numOrNull('scTestCritHigh');
    const optsRaw = (document.getElementById('scTestOptions').value || '').trim();
    const updated = Object.assign({}, existing, {
      code: code,
      name: name,
      dept: (document.getElementById('scTestDept').value || 'General').trim(),
      panel: (document.getElementById('scTestPanel').value || '').trim(),
      subGroup: (document.getElementById('scTestSubGroup').value || '').trim(),
      type: document.getElementById('scTestType').value || 'numeric',
      unit: (document.getElementById('scTestUnit').value || '').trim(),
      price: Number(document.getElementById('scTestPrice').value) || 0,
      ref: ref,
      refText: (document.getElementById('scTestRefText').value || '').trim(),
      note: (document.getElementById('scTestNote').value || '').trim()
    });
    if(crL !== null || crH !== null) updated.crit = [crL, crH]; else delete updated.crit;
    if(optsRaw) updated.options = optsRaw.split(',').map(s => s.trim()).filter(Boolean); else delete updated.options;

    if(!state.catalogOverrides || typeof state.catalogOverrides !== 'object') state.catalogOverrides = {};
    state.catalogOverrides[code] = updated;
    window.scApplyCatalogOverrides();
    saveState();
    populateDeptControls();
    renderTestsTable();
    updateControlCenterStats();
    if(typeof renderAll === 'function') renderAll();
    document.getElementById('scTestEditorBox').style.display = 'none';
    if(typeof toast === 'function') toast('✅ تم حفظ التحليل (' + code + ') وتطبيقه في كامل البرنامج!');
  }

  // ==================== LIVE FORMULA EDITOR & TESTER ====================
  function renderFormulaTester(){
    const expr = document.getElementById('scFormulaExpr')?.value || '';
    const cond = document.getElementById('scFormulaCond')?.value || '';
    const varsBox = document.getElementById('scFormulaTesterVars');
    if(!varsBox) return;
    const vars = Array.from(new Set([...extractFormulaVars(expr), ...extractFormulaVars(cond)]));
    // Keep previous typed values
    const prevVals = {};
    varsBox.querySelectorAll('input[data-fvar]').forEach(inp => { prevVals[inp.dataset.fvar] = inp.value; });
    const sampleDefaults = {
      HB:14, RBC:4.8, HCT:42, MCV:88, PLT:250, WBC:7.5, CHOL:210, HDL:45, LDL:135, TG:150,
      TBIL:1.4, DBIL:0.4, TP:7.2, ALB:4.2, AST:35, AST_ULN:40, ALT:28, UREA:32, BUN_VAL:15,
      CREAT:1.0, HBA1C:6.8, CA:9.2, FE:85, TIBC:320, FBS:110, INS:12,
      NEUT:65, LYMPH:25, NA:140, CL:102, HCO3:24, MALB:25, UPROT:120, UCREAT:100,
      PSA:4.5, FPSA:0.9, TEST:450, SHBG:40, PT:14.0, PT_CTRL:12.5, PT_ISI:1.0,
      AGE:45, WEIGHT:70, IS_FEMALE:0, IS_ADULT:1
    };
    varsBox.innerHTML = vars.length ? vars.map(v => {
      const val = prevVals[v] !== undefined ? prevVals[v] : (sampleDefaults[v] !== undefined ? sampleDefaults[v] : 10);
      return '<div class="field" style="margin:0"><label style="font-size:11px;font-family:monospace">' + esc(v) + '</label><input type="number" step="any" data-fvar="' + esc(v) + '" value="' + esc(val) + '"></div>';
    }).join('') : '<div class="muted" style="font-size:12px">اكتب صيغة رياضية تحتوي على أكواد تحاليل (مثل: CHOL - HDL - (TG / 5)) لاختبارها هنا.</div>';

    varsBox.querySelectorAll('input[data-fvar]').forEach(inp => {
      inp.addEventListener('input', runFormulaTesterEval);
    });
    runFormulaTesterEval();
  }

  function runFormulaTesterEval(){
    const expr = document.getElementById('scFormulaExpr')?.value || '';
    const cond = document.getElementById('scFormulaCond')?.value || '';
    const dec = Math.max(0, Math.min(4, Number(document.getElementById('scFormulaDecimals')?.value) || 0));
    const minStr = document.getElementById('scFormulaMin')?.value;
    const outEl = document.getElementById('scFormulaTesterOut');
    const msgEl = document.getElementById('scFormulaTesterMsg');
    if(!outEl) return;
    const varMap = {};
    document.querySelectorAll('#scFormulaTesterVars input[data-fvar]').forEach(inp => {
      const n = parseFloat(inp.value);
      if(!isNaN(n)) varMap[inp.dataset.fvar] = n;
    });
    if(cond.trim()){
      const cRes = safeEvalFormula(cond, varMap);
      if(!cRes.ok){ outEl.textContent = '⚠️'; msgEl.textContent = 'خطأ بالشرط: ' + cRes.error; return; }
      if(!cRes.value){ outEl.textContent = 'غير مطبّق'; msgEl.textContent = 'الشرط غير متحقق على هذه الأرقام'; return; }
    }
    const res = safeEvalFormula(expr, varMap);
    if(!res.ok){
      outEl.textContent = '⚠️';
      msgEl.textContent = res.error || 'صيغة غير صالحة';
      return;
    }
    let v = res.value;
    if(minStr !== '' && !isNaN(Number(minStr))) v = Math.max(Number(minStr), v);
    outEl.textContent = v.toFixed(dec);
    msgEl.textContent = '✅ المعادلة صحيحة وجاهزة للتطبيق التلقائي';
  }

  function renderFormulasTable(){
    const tbody = document.getElementById('scFormulasTbody');
    if(!tbody) return;
    const q = (document.getElementById('scFormulaSearch')?.value || '').trim().toLowerCase();
    const list = getMergedFormulas().filter(f => {
      if(!q) return true;
      return (f.target + ' ' + f.name + ' ' + f.expr).toLowerCase().includes(q);
    });
    tbody.innerHTML = list.map(f => {
      const stBadge = f.enabled
        ? '<span class="sc-badge-mod sc-badge-custom">مفعّلة</span>'
        : '<span class="sc-badge-mod sc-badge-default">معطّلة</span>';
      return '<tr>' +
        '<td>' + stBadge + '</td>' +
        '<td><strong style="font-family:monospace">' + esc(f.target) + '</strong></td>' +
        '<td>' + esc(f.name) + (f.isCustom ? ' <span class="sc-badge-mod sc-badge-custom">مضافة</span>' : (f.isEdited ? ' <span class="sc-badge-mod sc-badge-edited">معدّلة</span>' : '')) + '</td>' +
        '<td><code style="font-size:12px;direction:ltr;display:inline-block">' + esc(f.expr) + '</code>' + (f.cond ? '<div class="muted" style="font-size:10.5px;direction:ltr">if: ' + esc(f.cond) + '</div>' : '') + '</td>' +
        '<td>' + (Number(f.decimals)||0) + '</td>' +
        '<td><button type="button" class="btn-outline btn-sm" data-sc-edit-formula="' + esc(f.target) + '">✏️ تعديل</button></td>' +
      '</tr>';
    }).join('');
  }

  function loadFormulaIntoEditor(targetCode){
    const f = getMergedFormulas().find(x => x.target === targetCode);
    if(!f) return;
    document.getElementById('scFormulaEditorTitle').textContent = '✏️ تعديل معادلة: ' + f.target + ' — ' + f.name;
    document.getElementById('scFormulaOrigTarget').value = f.target;
    document.getElementById('scFormulaTarget').value = f.target;
    document.getElementById('scFormulaName').value = f.name || '';
    document.getElementById('scFormulaExpr').value = f.expr || '';
    document.getElementById('scFormulaCond').value = f.cond || '';
    document.getElementById('scFormulaDecimals').value = Number(f.decimals) || 0;
    document.getElementById('scFormulaMin').value = (f.min !== null && f.min !== undefined) ? f.min : '';
    document.getElementById('scFormulaEnabled').checked = f.enabled !== false;
    renderFormulaTester();
    document.getElementById('scFormulaEditorBox').scrollIntoView({ behavior:'smooth', block:'nearest' });
  }

  function saveFormulaFromEditor(){
    const target = (document.getElementById('scFormulaTarget').value || '').trim().toUpperCase().replace(/\s+/g, '_');
    const expr = (document.getElementById('scFormulaExpr').value || '').trim();
    if(!target || !expr){ alert('يرجى إدخال كود التحليل الناتج والصيغة الرياضية.'); return; }
    const fObj = {
      target: target,
      name: (document.getElementById('scFormulaName').value || (target + ' Auto Formula')).trim(),
      expr: expr,
      cond: (document.getElementById('scFormulaCond').value || '').trim(),
      decimals: Math.max(0, Math.min(4, Number(document.getElementById('scFormulaDecimals').value) || 0)),
      min: document.getElementById('scFormulaMin').value === '' ? null : Number(document.getElementById('scFormulaMin').value),
      enabled: !!document.getElementById('scFormulaEnabled').checked
    };
    if(!state.customFormulas || typeof state.customFormulas !== 'object') state.customFormulas = {};
    state.customFormulas[target] = fObj;
    saveState();
    renderFormulasTable();
    updateControlCenterStats();
    if(typeof toast === 'function') toast('✅ تم حفظ وتفعيل معادلة (' + target + ') بنجاح!');
  }

  // ==================== SYSTEM CONTROL TAB ====================
  function renderSystemControlTab(){
    const grid = document.getElementById('scModulesToggleGrid');
    if(grid){
      const hidden = (state.settings && state.settings.hiddenModules) || {};
      grid.innerHTML = SIDEBAR_MODULES.map(m =>
        '<div class="sc-toggle-card">' +
          '<div><strong>' + m.label + '</strong><div class="muted" style="font-size:11px">ظهور الوحدة في القائمة الجانبية</div></div>' +
          '<label class="sc-switch"><input type="checkbox" data-sc-mod="' + m.key + '" ' + (!hidden[m.key] ? 'checked' : '') + '><span class="sc-slider"></span></label>' +
        '</div>'
      ).join('');
      grid.querySelectorAll('input[data-sc-mod]').forEach(chk => {
        chk.addEventListener('change', () => {
          if(!state.settings.hiddenModules) state.settings.hiddenModules = {};
          state.settings.hiddenModules[chk.dataset.scMod] = !chk.checked;
          applySidebarModules();
          saveState();
        });
      });
    }
    const ptC = document.getElementById('scPtControl');
    const ptI = document.getElementById('scPtIsi');
    const pm  = document.getElementById('scDefaultPrintMode');
    const af  = document.getElementById('scToggleAutoFormulas');
    const cg  = document.getElementById('scToggleCritGuard');
    const csb = document.getElementById('scToggleCompactSb');
    if(ptC) ptC.value = (state.settings && state.settings.ptControl) || 12.5;
    if(ptI) ptI.value = (state.settings && state.settings.ptIsi) || 1.0;
    if(pm)  pm.value  = (state.settings && state.settings.defaultPrintMode) || 'smart';
    if(af)  af.checked = !(state.settings && state.settings.autoRunFormulas === false);
    if(cg)  cg.checked = !(state.settings && state.settings.criticalValueGuard === false);
    if(csb) csb.checked = !!(state.settings && state.settings.sidebarCollapsed);
  }

  function bindControlCenterEvents(){
    // Tabs switching
    document.querySelectorAll('#scTabsBar .sc-tab-btn').forEach(btn => {
      if(btn._scBound) return;
      btn._scBound = true;
      btn.addEventListener('click', () => {
        const tab = btn.dataset.scTab;
        document.querySelectorAll('#scTabsBar .sc-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
        document.querySelectorAll('#view-settings .sc-pane').forEach(p => p.classList.toggle('active', p.id === 'scPane-' + tab));
        if(tab === 'tests'){ populateDeptControls(); renderTestsTable(); }
        if(tab === 'formulas'){ renderFormulasTable(); renderFormulaTester(); }
        if(tab === 'system'){ renderSystemControlTab(); }
        if(tab === 'cloud'){
          const fn = ctx.updateCloudSizeMeterUI || window.updateCloudSizeMeterUI;
          if(typeof fn === 'function'){ try{ fn(); }catch(_){} }
        }
      });
    });

    // Tests tab events
    const addBtn = document.getElementById('scAddNewTestBtn');
    if(addBtn && !addBtn._scBound){ addBtn._scBound = true; addBtn.addEventListener('click', () => openTestEditor(null)); }
    const cancelBtn = document.getElementById('scTestCancelBtn');
    if(cancelBtn && !cancelBtn._scBound){ cancelBtn._scBound = true; cancelBtn.addEventListener('click', () => { document.getElementById('scTestEditorBox').style.display = 'none'; }); }
    const saveTestBtn = document.getElementById('scTestSaveBtn');
    if(saveTestBtn && !saveTestBtn._scBound){ saveTestBtn._scBound = true; saveTestBtn.addEventListener('click', saveTestFromEditor); }

    const resetOneBtn = document.getElementById('scTestResetOneBtn');
    if(resetOneBtn && !resetOneBtn._scBound){
      resetOneBtn._scBound = true;
      resetOneBtn.addEventListener('click', () => {
        const code = document.getElementById('scTestOrigCode').value;
        if(!code) return;
        const def = (window.AAHL_DEFAULT_CATALOG || []).find(x => x.code === code);
        if(!def) return;
        if(state.catalogOverrides) delete state.catalogOverrides[code];
        const idx = state.catalog.findIndex(x => x.code === code);
        if(idx !== -1) state.catalog[idx] = JSON.parse(JSON.stringify(def));
        saveState();
        renderTestsTable();
        updateControlCenterStats();
        document.getElementById('scTestEditorBox').style.display = 'none';
        if(typeof toast === 'function') toast('↩️ تمت استعادة القيم الافتراضية للتحليل ' + code);
      });
    }

    const delTestBtn = document.getElementById('scTestDeleteBtn');
    if(delTestBtn && !delTestBtn._scBound){
      delTestBtn._scBound = true;
      delTestBtn.addEventListener('click', () => {
        const code = document.getElementById('scTestOrigCode').value;
        if(!code || !confirm('حذف التحليل المضاف (' + code + ') من الكتالوج؟')) return;
        if(!state.catalogOverrides) state.catalogOverrides = {};
        state.catalogOverrides[code] = { _deleted:true };
        window.scApplyCatalogOverrides();
        saveState();
        renderTestsTable();
        updateControlCenterStats();
        document.getElementById('scTestEditorBox').style.display = 'none';
      });
    }

    ['scTestSearch','scTestDeptFilter','scTestFilterStatus'].forEach(id => {
      const el = document.getElementById(id);
      if(el && !el._scBound){
        el._scBound = true;
        el.addEventListener(id === 'scTestSearch' ? 'input' : 'change', renderTestsTable);
      }
    });

    const testsTbody = document.getElementById('scTestsTbody');
    if(testsTbody && !testsTbody._scBound){
      testsTbody._scBound = true;
      testsTbody.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-sc-edit-test]');
        if(btn) openTestEditor(btn.dataset.scEditTest);
      });
    }

    const expCatBtn = document.getElementById('scExportCustomCatBtn');
    if(expCatBtn && !expCatBtn._scBound){
      expCatBtn._scBound = true;
      expCatBtn.addEventListener('click', () => {
        const blob = new Blob([JSON.stringify({ catalogOverrides: state.catalogOverrides||{}, customFormulas: state.customFormulas||{} }, null, 2)], { type:'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'AAHL_Lab_Custom_Tests_and_Formulas.json';
        a.click();
      });
    }

    // Formulas tab events
    ['scFormulaExpr','scFormulaCond','scFormulaDecimals','scFormulaMin'].forEach(id => {
      const el = document.getElementById(id);
      if(el && !el._scBound){
        el._scBound = true;
        el.addEventListener('input', () => {
          if(id === 'scFormulaExpr' || id === 'scFormulaCond') renderFormulaTester();
          else runFormulaTesterEval();
        });
      }
    });
    const fNewBtn = document.getElementById('scFormulaNewBtn');
    if(fNewBtn && !fNewBtn._scBound){
      fNewBtn._scBound = true;
      fNewBtn.addEventListener('click', () => {
        document.getElementById('scFormulaEditorTitle').textContent = '➕ إضافة معادلة حسابية جديدة';
        document.getElementById('scFormulaOrigTarget').value = '';
        document.getElementById('scFormulaTarget').value = '';
        document.getElementById('scFormulaName').value = '';
        document.getElementById('scFormulaExpr').value = '';
        document.getElementById('scFormulaCond').value = '';
        document.getElementById('scFormulaDecimals').value = '1';
        document.getElementById('scFormulaMin').value = '';
        document.getElementById('scFormulaEnabled').checked = true;
        renderFormulaTester();
      });
    }
    const fSaveBtn = document.getElementById('scFormulaSaveBtn');
    if(fSaveBtn && !fSaveBtn._scBound){ fSaveBtn._scBound = true; fSaveBtn.addEventListener('click', saveFormulaFromEditor); }
    const fResetBtn = document.getElementById('scFormulaResetAllBtn');
    if(fResetBtn && !fResetBtn._scBound){
      fResetBtn._scBound = true;
      fResetBtn.addEventListener('click', () => {
        if(!confirm('استعادة كل المعادلات الحسابية إلى الوضع الافتراضي؟')) return;
        state.customFormulas = {};
        saveState();
        renderFormulasTable();
        updateControlCenterStats();
        if(typeof toast === 'function') toast('↩️ تمت استعادة كل المعادلات الافتراضية');
      });
    }
    const fSearch = document.getElementById('scFormulaSearch');
    if(fSearch && !fSearch._scBound){ fSearch._scBound = true; fSearch.addEventListener('input', renderFormulasTable); }
    const fTbody = document.getElementById('scFormulasTbody');
    if(fTbody && !fTbody._scBound){
      fTbody._scBound = true;
      fTbody.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-sc-edit-formula]');
        if(btn) loadFormulaIntoEditor(btn.dataset.scEditFormula);
      });
    }

    // System control events
    const saveSysBtn = document.getElementById('scSaveSysCtrlBtn');
    if(saveSysBtn && !saveSysBtn._scBound){
      saveSysBtn._scBound = true;
      saveSysBtn.addEventListener('click', () => {
        state.settings.ptControl = parseFloat(document.getElementById('scPtControl').value) || 12.5;
        state.settings.ptIsi = parseFloat(document.getElementById('scPtIsi').value) || 1.0;
        state.settings.defaultPrintMode = document.getElementById('scDefaultPrintMode').value || 'smart';
        state.settings.autoRunFormulas = !!document.getElementById('scToggleAutoFormulas').checked;
        state.settings.criticalValueGuard = !!document.getElementById('scToggleCritGuard').checked;
        state.settings.sidebarCollapsed = !!document.getElementById('scToggleCompactSb').checked;
        const _deltaEl = document.getElementById('setShowDelta');
        if(_deltaEl) state.settings.showDeltaOnReport = !!_deltaEl.checked;
        applySidebarCollapsed(state.settings.sidebarCollapsed);
        saveState();
        if(typeof toast === 'function') toast('✅ تم حفظ إعدادات التحكم في البرنامج!');
      });
    }
    const resetModBtn = document.getElementById('scResetModulesBtn');
    if(resetModBtn && !resetModBtn._scBound){
      resetModBtn._scBound = true;
      resetModBtn.addEventListener('click', () => {
        state.settings.hiddenModules = {};
        applySidebarModules();
        renderSystemControlTab();
        saveState();
      });
    }
    const csb = document.getElementById('scToggleCompactSb');
    if(csb && !csb._scBound){
      csb._scBound = true;
      csb.addEventListener('change', () => {
        state.settings.sidebarCollapsed = !!csb.checked;
        applySidebarCollapsed(csb.checked);
        saveState();
      });
    }
  }

  window.scInitControlCenter = function(){
    window.scApplyCatalogOverrides();
    initSidebarCommandDark();
    bindControlCenterEvents();
    populateDeptControls();
    renderTestsTable();
    renderFormulasTable();
    renderSystemControlTab();
    updateControlCenterStats();
    // Preload LDL formula in editor for immediate live preview
    loadFormulaIntoEditor('LDL');
  };

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', () => window.scInitControlCenter());
  } else {
    window.scInitControlCenter();
  }
})();
/* ==================== END COMMAND DARK CONTROL CENTER ==================== */

  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
