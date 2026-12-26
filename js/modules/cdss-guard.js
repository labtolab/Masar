/**
 * AAHL Lab — AAHL CDSS & Analytical Error Guard Engine (js/modules/cdss-guard.js)
 * Extracted modular engine registered via AAHL.registerModule('cdss-guard').
 */
(function(root){
  'use strict';
  if(!root.AAHL || typeof root.AAHL.registerModule !== 'function') return;
  root.AAHL.registerModule('cdss-guard', function(ctx){
  const { saveState, renderBench, getPatient, getCatalogMap, getEffectiveTestPrice, toast, esc, ui } = ctx;
/* ==================== AAHL CDSS & ANALYTICAL ERROR GUARD ENGINE ==================== */
(function(){
  function getNum(r, code){
    if(!r || r[code] === undefined || r[code] === null || r[code] === '') return null;
    if(root.AAHL && root.AAHL.clinical && typeof root.AAHL.clinical.parseClinicalNumericResult === 'function'){
      const p = root.AAHL.clinical.parseClinicalNumericResult(r[code]);
      return p ? p.num : null;
    }
    const s = String(r[code]).replace(/^[<>≤≥=\s]+/, '').replace(/,/g, '');
    const x = parseFloat(s);
    return isNaN(x) ? null : x;
  }

  function findPreviousVisitForPatient(visit){
    if(!visit || !visit.patientId || !Array.isArray(state.visits)) return null;
    const curTime = String(visit.createdAt || visit.date || '');
    const prevs = state.visits.filter(v =>
      v && v.id !== visit.id && v.patientId === visit.patientId &&
      v.results && Object.keys(v.results).length > 0 &&
      String(v.createdAt || v.date || '') <= curTime
    ).sort((a, b) => String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || '')));
    return prevs[0] || null;
  }

  window.aahlEvaluateCdss = function(visit){
    const findings = []; // { level: 'err'|'warn'|'info', code, title, detail, reflexCode?, reflexLabel? }
    if(!visit || !visit.results) return { findings, summaryText: '' };

    const r = visit.results;
    const tests = Array.isArray(visit.tests) ? visit.tests : [];
    const pat = (typeof getPatient === 'function' && visit.patientId) ? getPatient(visit.patientId) : null;
    const isFemale = pat && pat.sex === 'Female';
    const n = (c) => getNum(r, c);

    // ==================== 1. ANALYTICAL / PRE-ANALYTICAL ERROR CHECKS ====================
    // 1.1 Direct Bilirubin > Total Bilirubin
    if(n('DBIL') !== null && n('TBIL') !== null && n('DBIL') > n('TBIL') + 0.05){
      findings.push({
        level: 'err', code: 'BIL_INV',
        title: 'تعارض معملي في البيليروبين (DBIL > TBIL)',
        detail: `البيليروبين المباشر (${n('DBIL')}) أكبر من الكلي (${n('TBIL')}) — مستحيل علمياً، يُرجى مراجعة التخفيف أو إعادة القياس.`
      });
    }

    // 1.2 Rule of Three: HGB * 3 ≈ HCT (±4.5)
    if(n('HB') !== null && n('HCT') !== null && n('HB') > 0 && n('HCT') > 0){
      const expectedHct = n('HB') * 3;
      const diff = Math.abs(n('HCT') - expectedHct);
      if(diff > 4.5){
        findings.push({
          level: 'err', code: 'CBC_RULE3',
          title: 'عدم تطابق قاعدة الثلاثة (HGB × 3 ≠ HCT)',
          detail: `الهيموجلوبين (${n('HB')}) يتوقع HCT ≈ ${expectedHct.toFixed(1)}% بينما المسجّل ${n('HCT')}% — راجع العلامة العشرية أو Lipemia / Hemolysis.`
        });
      }
    }

    // 1.3 MCHC > 37.5 g/dL (Hemolysis / Lipemia / Cold Agglutinins)
    if(n('MCHC') !== null && n('MCHC') > 37.5){
      findings.push({
        level: 'err', code: 'MCHC_HIGH',
        title: 'ارتفاع غير طبيعي في MCHC (> 37.5 g/dL)',
        detail: `قيمة MCHC (${n('MCHC')}) تشير بقوة إلى Hemolysis أو Lipemia أو Cold Agglutinins — يُنصح بتدفئة العينة 37°C وفحص البلازما.`
      });
    }

    // 1.4 WBC Differential Sum ≠ 100%
    const diffCodes = ['NEUT', 'LYMPH', 'MONO', 'EOS', 'BASO'];
    const diffVals = diffCodes.map(c => n(c)).filter(v => v !== null);
    if(diffVals.length >= 4){
      const sum = diffVals.reduce((a, b) => a + b, 0);
      if(sum < 95 || sum > 105){
        findings.push({
          level: 'err', code: 'DIFF_SUM',
          title: `مجموع الـ Differential لا يساوي 100% (المجموع = ${sum.toFixed(1)}%)`,
          detail: 'تأكد من نسب Neutrophils / Lymphocytes / Monocytes / Eosinophils / Basophils قبل الاعتماد.'
        });
      }
    }

    // 1.5 Albumin > Total Protein
    if(n('ALB') !== null && n('TP') !== null && n('ALB') > n('TP') + 0.1){
      findings.push({
        level: 'err', code: 'PROT_INV',
        title: 'تعارض معملي (Albumin > Total Protein)',
        detail: `الألبومين (${n('ALB')}) أكبر من البروتين الكلي (${n('TP')}) — يُرجى مراجعة النتيجتين قبل الطباعة.`
      });
    }

    // 1.6 HDL + LDL > Total Cholesterol + 15
    if(n('CHOL') !== null && n('HDL') !== null && n('LDL') !== null && (n('HDL') + n('LDL')) > (n('CHOL') + 15)){
      findings.push({
        level: 'err', code: 'LIPID_INV',
        title: 'تعارض حسابي في دهون الدم (HDL + LDL > Total Chol)',
        detail: `مجموع HDL (${n('HDL')}) + LDL (${n('LDL')}) يتجاوز الكوليسترول الكلي (${n('CHOL')}) — راجع النتائج.`
      });
    }

    // 1.7 Free PSA > Total PSA
    if(n('FPSA') !== null && n('PSA') !== null && n('FPSA') > n('PSA') + 0.05){
      findings.push({
        level: 'err', code: 'PSA_INV',
        title: 'تعارض معملي (Free PSA > Total PSA)',
        detail: `الـ Free PSA (${n('FPSA')}) أكبر من Total PSA (${n('PSA')}) — راجع القيمتين.`
      });
    }

    // 1.8 Friedewald LDL invalid when TG >= 400
    if(n('TG') !== null && n('TG') >= 400 && tests.includes('LDL')){
      findings.push({
        level: 'warn', code: 'TG_FRIEDEWALD',
        title: 'الدهون الثلاثية ≥ 400 mg/dL (Friedewald غير دقيق)',
        detail: `عند TG = ${n('TG')} mg/dL تصبح معادلة Friedewald غير دقيقة؛ يُنصح بقياس Direct LDL.`
      });
    }

    // 1.9 Pseudohyperkalemia / Hemolysis Check (High K+ with normal Creatinine)
    if(n('K') !== null && n('K') >= 6.0 && (n('CREAT') === null || n('CREAT') <= 1.3)){
      findings.push({
        level: 'warn', code: 'K_HEMOLYSIS',
        title: 'ارتفاع حرج في البوتاسيوم (اشتباه Hemolysis)',
        detail: `البوتاسيوم (${n('K')} mmol/L) مرتفع جداً مع كرياتينين طبيعي — تأكد من عدم تحلل العينة أو تأخر فصل السيرم قبل التبليغ.`
      });
    }

    // 1.10 HbA1c vs FBS Discordance
    if(n('HBA1C') !== null && n('FBS') !== null){
      if((n('HBA1C') >= 9.0 && n('FBS') < 75) || (n('HBA1C') <= 5.0 && n('FBS') >= 220)){
        findings.push({
          level: 'warn', code: 'GLYC_DISC',
          title: 'تباين ملحوظ بين HbA1c وسكر الصائم (FBS)',
          detail: `HbA1c = ${n('HBA1C')}% مقابل FBS = ${n('FBS')} mg/dL — راجع تاريخ الصيام أو احتمالية أنيميا/اعتلال هيموجلوبين.`
        });
      }
    }

    // ==================== 2. CLINICAL PATTERN RECOGNITION & REFLEX TESTING ====================
    // 2.1 Anemia Classification + Mentzer Index
    const hbLow = n('HB') !== null && n('HB') < (isFemale ? 11.8 : 13.0);
    if(hbLow && n('MCV') !== null){
      if(n('MCV') < 80){
        const mentzer = (n('RBC') && n('RBC') > 0) ? (n('MCV') / n('RBC')) : null;
        if(mentzer !== null && mentzer < 13){
          findings.push({
            level: 'info', code: 'ANEMIA_THAL',
            title: `نمط أنيميا ميكروسيتيك — Mentzer Index = ${mentzer.toFixed(1)} (< 13)`,
            detail: 'يشير لاحتمالية سمة الثلاسيميا (Thalassemia Trait)؛ يُنصح بمقارنته مع Ferritin أو عمل Hb Electrophoresis.',
            reflexCode: !tests.includes('FERR') ? 'FERR' : null,
            reflexLabel: '+ إضافة Ferritin'
          });
        } else {
          findings.push({
            level: 'info', code: 'ANEMIA_IDA',
            title: `نمط أنيميا ميكروسيتيك (MCV = ${n('MCV')}) — اشتباه نقص حديد`,
            detail: mentzer ? `Mentzer Index = ${mentzer.toFixed(1)} (≥ 13) متوافق مع أنيميا نقص الحديد (IDA).` : 'يُنصح بتقييم مخزون الحديد (Serum Ferritin / Iron / TIBC).',
            reflexCode: !tests.includes('FERR') ? 'FERR' : null,
            reflexLabel: '+ إضافة Ferritin'
          });
        }
      } else if(n('MCV') > 100){
        findings.push({
          level: 'info', code: 'ANEMIA_MACRO',
          title: `نمط أنيميا ماكروسيتيك (MCV = ${n('MCV')} fL)`,
          detail: 'يُنصح بتقييم Vitamin B12 و Folic Acid ووظائف الغدة الدرقية.',
          reflexCode: !tests.includes('B12') ? 'B12' : null,
          reflexLabel: '+ إضافة Vitamin B12'
        });
      }
    }

    // 2.2 Pancytopenia Alert
    if(n('HB') !== null && n('HB') < 10 && n('WBC') !== null && n('WBC') < 3.5 && n('PLT') !== null && n('PLT') < 100){
      findings.push({
        level: 'warn', code: 'PANCYTOPENIA',
        title: 'تنبيه سريري: نمط Pancytopenia (انخفاض الثلاث خطوط)',
        detail: `HB=${n('HB')}, WBC=${n('WBC')}, PLT=${n('PLT')} — يُنصح بفحص فيلم دم طرفي (Blood Film) ومراجعة الطبيب.`
      });
    }

    // 2.3 Liver Pattern (De Ritis > 2 or Cholestatic)
    if(n('AST') !== null && n('ALT') !== null && n('AST') > 45 && n('ALT') > 0 && (n('AST') / n('ALT')) >= 2.0){
      findings.push({
        level: 'info', code: 'LIVER_DERITIS',
        title: `ارتفاع إنزيمات الكبد مع De Ritis Ratio = ${(n('AST')/n('ALT')).toFixed(2)}`,
        detail: 'نسبة AST/ALT ≥ 2 تستدعي الربط الإكلينيكي لتقييم الكبد والـ GGT.'
      });
    }
    if(n('ALP') !== null && n('ALP') > 150 && ((n('GGT') !== null && n('GGT') > 65) || (n('DBIL') !== null && n('DBIL') > 0.5))){
      findings.push({
        level: 'info', code: 'LIVER_CHOLESTATIC',
        title: 'نمط ركود صفراوي (Cholestatic Pattern)',
        detail: `ارتفاع متزامن في ALP (${n('ALP')}) مع ${n('GGT') ? 'GGT (' + n('GGT') + ')' : 'DBIL (' + n('DBIL') + ')'}.`
      });
    }

    // 2.4 Thyroid Reflex (Abnormal TSH without Free T4)
    if(n('TSH') !== null && (n('TSH') > 4.5 || n('TSH') < 0.35) && !tests.includes('FT4')){
      findings.push({
        level: 'info', code: 'REFLEX_FT4',
        title: `TSH خارج المدى الطبيعي (${n('TSH')} µIU/mL) — اقتراح Reflex Test`,
        detail: 'يُنصح بإضافة Free T4 لتحديد حالة الغدة الدرقية بدقة (Subclinical vs Overt).',
        reflexCode: 'FT4',
        reflexLabel: '+ إضافة Free T4 للزيارة'
      });
    }

    // 2.5 Prostate Reflex (PSA > 4 without Free PSA)
    if(n('PSA') !== null && n('PSA') > 4.0 && !tests.includes('FPSA')){
      findings.push({
        level: 'info', code: 'REFLEX_FPSA',
        title: `PSA مرتفع (${n('PSA')} ng/mL) — اقتراح Reflex Test`,
        detail: 'يُنصح بإضافة Free PSA لحساب نسبة Free/Total PSA.',
        reflexCode: 'FPSA',
        reflexLabel: '+ إضافة Free PSA'
      });
    }

    // 2.6 Metabolic Syndrome Pattern
    const highTg = n('TG') !== null && n('TG') >= 150;
    const lowHdl = n('HDL') !== null && n('HDL') < (isFemale ? 50 : 40);
    const highGlyc = (n('FBS') !== null && n('FBS') >= 100) || (n('HBA1C') !== null && n('HBA1C') >= 5.7);
    if(highTg && lowHdl && highGlyc){
      findings.push({
        level: 'info', code: 'METABOLIC',
        title: 'نمط متلازمة التمثيل الغذائي (Metabolic Syndrome Pattern)',
        detail: 'اجتماع ارتفاع الدهون الثلاثية مع انخفاض HDL وارتفاع مؤشرات السكر — يُنصح بالمتابعة الطبية.'
      });
    }

    // 2.7 Acute Bacterial Inflammatory Pattern
    if(n('WBC') !== null && n('WBC') > 13.5 && n('NEUT') !== null && n('NEUT') >= 75){
      findings.push({
        level: 'info', code: 'BACT_INFLAM',
        title: 'نمط التهاب/عدوى بكتيرية حادة (Neutrophilic Leukocytosis)',
        detail: `WBC = ${n('WBC')} مع Neutrophils = ${n('NEUT')}%${n('CRP') !== null ? ' و CRP = ' + n('CRP') : ''}.`
      });
    }

    // 2.8 Smart Delta Check against Patient's Previous Visit
    const prevV = findPreviousVisitForPatient(visit);
    if(prevV && prevV.results){
      const deltaTargets = [
        { code: 'HB',    label: 'Haemoglobin', pct: 25 },
        { code: 'CREAT', label: 'Creatinine',  pct: 40 },
        { code: 'K',     label: 'Potassium',   pct: 25 },
        { code: 'PLT',   label: 'Platelets',   pct: 45 }
      ];
      deltaTargets.forEach(dt => {
        const cur = n(dt.code);
        const old = getNum(prevV.results, dt.code);
        if(cur !== null && old !== null && old > 0){
          const pctChg = Math.abs((cur - old) / old) * 100;
          if(pctChg >= dt.pct){
            findings.push({
              level: 'warn', code: 'DELTA_' + dt.code,
              title: `تنبيه دلتا (Delta Check): تغيّر حاد في ${dt.label} (${pctChg.toFixed(0)}%)`,
              detail: `النتيجة السابقة (${String(prevV.date || prevV.createdAt || '').slice(0,10)}): ${old} ← الحالية: ${cur} — تأكد من هوية العينة.`
            });
          }
        }
      });
    }

    const summaryText = findings
      .filter(f => f.level === 'info')
      .map(f => '• ' + f.title + ': ' + f.detail)
      .join('\n');

    return { findings, summaryText };
  };

  window.aahlRenderBenchCdss = function(){
    const ws = document.getElementById('benchWorkspace');
    if(!ws || !ui || !ui.benchVisitId) return;
    const visit = (state && Array.isArray(state.visits)) ? state.visits.find(v => v.id === ui.benchVisitId) : null;
    if(!visit) return;

    let box = document.getElementById('aahlCdssLiveBox');
    if(!box){
      box = document.createElement('div');
      box.id = 'aahlCdssLiveBox';
      ws.insertBefore(box, ws.firstChild);
    }

    const res = window.aahlEvaluateCdss(visit);
    const errs = res.findings.filter(f => f.level === 'err');
    const warns = res.findings.filter(f => f.level === 'warn');
    const infos = res.findings.filter(f => f.level === 'info');

    const badgesHtml = (!res.findings.length)
      ? '<span class="cdss-pill ok">✅ التناسق المعملي والسريري سليم 100%</span>'
      : [
          errs.length  ? `<span class="cdss-pill err">🚨 ${errs.length} خطأ معملي</span>` : '',
          warns.length ? `<span class="cdss-pill warn">⚠️ ${warns.length} تنبيه دلتا/جودة</span>` : '',
          infos.length ? `<span class="cdss-pill info">🧠 ${infos.length} ربط سريري</span>` : ''
        ].join('');

    const itemsHtml = res.findings.map(f => {
      const ico = f.level === 'err' ? '🚨' : (f.level === 'warn' ? '⚠️' : '💡');
      const reflexBtn = (f.reflexCode && f.reflexLabel)
        ? `<button type="button" class="cdss-reflex-btn" data-cdss-reflex="${esc(f.reflexCode)}">${esc(f.reflexLabel)}</button>`
        : '';
      return `<div class="cdss-item ${f.level}">
        <div><strong>${ico} ${esc(f.title)}</strong><div style="opacity:.88;font-size:11.5px;margin-top:2px">${esc(f.detail)}</div></div>
        ${reflexBtn}
      </div>`;
    }).join('');

    box.className = 'cdss-card' + (errs.length ? ' has-errors' : '');
    box.innerHTML = `
      <div class="cdss-hdr">
        <div class="cdss-title">🧠 المراجع السريري وكاشف الأخطاء الذكي (AAHL CDSS)</div>
        <div class="cdss-badges">
          ${badgesHtml}
          ${infos.length ? '<button type="button" class="cdss-reflex-btn" id="btnCdssCopyNote" style="background:rgba(20,184,166,.22);border:1px solid rgba(94,234,212,.45);color:#ccfbf1">📋 إدراج في ملاحظات الزيارة</button>' : ''}
        </div>
      </div>
      ${res.findings.length ? `<div class="cdss-list">${itemsHtml}</div>` : ''}`;

    box.querySelectorAll('[data-cdss-reflex]').forEach(btn => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.cdssReflex;
        const map = getCatalogMap();
        if(!code || !map[code]){
          if(typeof toast === 'function') toast(`⚠️ كود التحليل (${code}) غير موجود في الكتالوج`, 'err');
          return;
        }
        if(!visit.tests.includes(code)){
          visit.tests.push(code);
          const addP = (typeof getEffectiveTestPrice === 'function') ? Number(getEffectiveTestPrice(map[code], visit.partnerId) || 0) : Number(map[code].price || 0);
          const baseSub = Number(visit.subtotal ?? visit.net ?? visit.total ?? 0);
          visit.subtotal = baseSub + addP;
          visit.net = Math.max(0, visit.subtotal - Number(visit.discount || 0));
          visit.total = visit.net;
          visit.updatedAt = new Date().toISOString();
          saveState();
          if(typeof renderBench === 'function') renderBench();
          if(typeof toast === 'function') toast(`✅ تم إضافة التحليل الانعكاسي (${code}) للزيارة بنجاح`);
        }
      });
    });

    const cpBtn = document.getElementById('btnCdssCopyNote');
    if(cpBtn){
      cpBtn.addEventListener('click', () => {
        if(!res.summaryText) return;
        visit.notes = visit.notes ? (visit.notes + '\n' + res.summaryText) : res.summaryText;
        saveState();
        if(typeof toast === 'function') toast('📋 تم إدراج الملخص السريري في ملاحظات الزيارة!');
      });
    }
  };

  function bootCdssObserver(){
    const ws = document.getElementById('benchWorkspace');
    if(!ws) return;
    // Live re-evaluate on every keystroke/change inside Bench!
    ws.addEventListener('input', () => setTimeout(window.aahlRenderBenchCdss, 60));
    ws.addEventListener('change', () => setTimeout(window.aahlRenderBenchCdss, 60));
    // Re-attach whenever renderBench redraws #benchWorkspace
    const obs = new MutationObserver(() => {
      if(!document.getElementById('aahlCdssLiveBox') && ws.children.length > 0){
        setTimeout(window.aahlRenderBenchCdss, 30);
      }
    });
    obs.observe(ws, { childList: true });
    setTimeout(window.aahlRenderBenchCdss, 400);
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootCdssObserver);
  else bootCdssObserver();
})();
/* ==================== END AAHL CDSS ENGINE ==================== */

  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
