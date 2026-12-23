/**
 * AAHL Lab — Shared Clinical, Virology & Financial Pure Engine (js/shared/clinical-engine.js)
 * Zero-DOM pure clinical logic shared across index.html, b.html, r.html, p.html, v.html, micro.html,
 * and directly tested in Node.js unit tests (tests/test_lis.mjs).
 */
(function(root){
  'use strict';
  const AAHL = root.AAHL = root.AAHL || {};

  const BC_TESTS = [
    { k:'HBs',    name:'HBs Ag', desc:'Hepatitis B Surface Antigen', h:'HBs Ag' },
    { k:'HCV',    name:'HCV AB', desc:'Hepatitis C Antibody',        h:'HCV Ab' },
    { k:'HIV',    name:'HIV 1&amp;2 Ag/Ab Combo', desc:'',           h:'HIV 1&amp;2' },
    { k:'VDRL',   name:'VDRL',   desc:'Syphilis',                    h:'VDRL' },
    { k:'WNV',    name:'West Nile Virus (WNV) IgM Antibodies', desc:'', h:'West Nile IgM' },
    { k:'HCVPCR', name:'HCV PCR', desc:'Hepatitis C Virus RNA - RT-PCR', h:'HCV PCR' }
  ];
  const BC_VIRSET = ['HBs', 'HCV', 'HIV', 'VDRL'];
  const BC_EN_MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const BC_EN_MONTHS_FULL  = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const BC_AR_MONTHS       = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  const CBC_CORE_CODES     = new Set(['HB','RBC','HCT','MCV','MCH','MCHC','RDW','PLT','MPV','WBC','NEUT','LYMPH','MONO','EOS','BASO','NRBC']);

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[c]));
  }

  function normDigits(s){
    return String(s == null ? '' : s)
      .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660))
      .replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0))
      .replace(/[\u066B\u060C,]/g, '.')
      .trim();
  }

  function fmtBcNum(x){
    return x >= 10 ? String(Math.round(x * 10) / 10) : x.toFixed(2);
  }

  /**
   * Parses clinical numeric inputs including inequality operators (< 0.1, > 500, <= 15, >= 1000)
   * and Arabic-Indic digits / comma decimals.
   */
  function parseClinicalNumericResult(rawVal){
    if(rawVal === undefined || rawVal === null) return null;
    const s = normDigits(rawVal).replace(/\s+/g, ' ');
    if(!s) return null;
    const m = s.match(/^([<>]=?|[≤≥])?\s*([+-]?\d+(?:\.\d+)?)$/);
    if(!m) return null;
    const num = Number(m[2]);
    if(!Number.isFinite(num)) return null;
    let op = m[1] || '';
    if(op === '≤') op = '<=';
    if(op === '≥') op = '>=';
    return { op, num, raw: s };
  }

  /**
   * Evaluates a clinical test flag (NORMAL / HIGH / LOW / CRIT / ABNORMAL) for numeric & qualitative tests.
   */
  function evalFlag(rawVal, test, specOverride){
    if(!test || rawVal === undefined || rawVal === null) return '';
    const str = String(rawVal).trim();
    if(!str) return '';

    const spec = specOverride || test;
    if(test.type === 'numeric'){
      const parsed = parseClinicalNumericResult(str);
      if(!parsed) return '';
      const { op, num } = parsed;
      const min = (spec.min !== undefined && spec.min !== null && spec.min !== '') ? Number(spec.min) : null;
      const max = (spec.max !== undefined && spec.max !== null && spec.max !== '') ? Number(spec.max) : null;
      const critLow = (spec.critLow !== undefined && spec.critLow !== null && spec.critLow !== '') ? Number(spec.critLow) : null;
      const critHigh = (spec.critHigh !== undefined && spec.critHigh !== null && spec.critHigh !== '') ? Number(spec.critHigh) : null;

      if(op === '<' || op === '<='){
        if(critLow !== null && num <= critLow) return 'CRIT';
        if(min !== null && num < min) return 'LOW';
        if(max !== null && num <= max) return 'NORMAL';
        if(max !== null && num > max) return 'HIGH';
        return 'NORMAL';
      }
      if(op === '>' || op === '>='){
        if(critHigh !== null && num >= critHigh) return 'CRIT';
        if(max !== null && num >= max) return 'HIGH';
        if(min !== null && num < min) return 'LOW';
        return 'NORMAL';
      }
      if(critLow !== null && num <= critLow) return 'CRIT';
      if(critHigh !== null && num >= critHigh) return 'CRIT';
      if(min !== null && num < min) return 'LOW';
      if(max !== null && num > max) return 'HIGH';
      return 'NORMAL';
    }

    const low = str.toLowerCase();
    if(/^(non[\s-]*reactive|negative|neg|not\s*detected|undetected|normal|absent|nil|سالب|طبيعي)/i.test(low)){
      return 'NORMAL';
    }
    if(/\b(positive|pos|reactive|detected|present|abnormal|equivocal|borderline|موجب|إيجابي)\b/i.test(low)){
      return 'ABNORMAL';
    }
    return 'NORMAL';
  }

  /**
   * Collapses 4+ CBC sub-parameter codes into a clean single "CBC" label for cards, receipts, and ledgers.
   */
  function collapseCbcTestDisplay(codes, nameResolver){
    const arr = Array.isArray(codes) ? codes.filter(Boolean) : [];
    const cbcHits = arr.filter(c => CBC_CORE_CODES.has(String(c).toUpperCase()));
    if(cbcHits.length < 4){
      return arr.map(c => (typeof nameResolver === 'function' ? nameResolver(c) : c));
    }
    const out = ['CBC'];
    arr.forEach(c => {
      if(!CBC_CORE_CODES.has(String(c).toUpperCase())){
        out.push(typeof nameResolver === 'function' ? nameResolver(c) : c);
      }
    });
    return out;
  }

  /**
   * Blockchain Virology & Serology result interpreter (single source of truth for index.html & b.html).
   */
  function bcInterpret(key, raw){
    if(key === 'HCVPCR'){
      const s = String(raw == null ? '' : raw).trim();
      if(!s) return null;
      const low = s.toLowerCase();
      if(/^(not\s*detected|undetected|negative|neg|nil|0|<\s*15(\s*iu\/ml)?)$/i.test(low) || low.includes('not detected') || low.includes('undetected')){
        return { label:'Not Detected', num:(low.includes('15') ? '< 15 IU/mL' : ''), color:'#16794C', kind:'neg' };
      }
      return { label:'Detected', num:s, color:'#C0392B', kind:'pos' };
    }
    if(key === 'VDRL'){
      const s = String(raw == null ? '' : raw).trim().toLowerCase();
      if(/^(negative|neg|non[\s-]*reactive|nr|not\s*detected|nil)$/i.test(s)) return { label:'Negative', num:'', color:'#16794C', kind:'neg' };
      if(/^(positive|pos|reactive|detected)$/i.test(s)) return { label:'Reactive', num:'', color:'#C0392B', kind:'pos' };
      return null;
    }
    const lowTxt = String(raw == null ? '' : raw).trim().toLowerCase();
    if(/^(non[\s-]*reactive|negative|neg|nr|not\s*detected|undetected)$/i.test(lowTxt)){
      return { label:'Non-Reactive', num:'', color:'#16794C', kind:'neg' };
    }
    if(/^(equivocal|borderline|eq)$/i.test(lowTxt)){
      return { label:'Equivocal', num:'', color:'#B7791F', kind:'eq' };
    }
    if(/^(reactive|positive|pos|detected)$/i.test(lowTxt)){
      return { label:'Reactive', num:'', color:'#C0392B', kind:'pos' };
    }
    const t = normDigits(raw);
    if(!t) return null;
    const ineq = t.match(/^([<>]=?|[≤≥])\s*([0-9]+(?:\.[0-9]+)?)$/);
    if(ineq){
      const op = ineq[1];
      const x = Number(ineq[2]);
      if(isNaN(x) || x < 0) return null;
      const numStr = `${op} ${fmtBcNum(x)}`;
      if(op.startsWith('<') || op === '≤'){
        if(x <= 0.90) return { label:'Non-Reactive', num:numStr, color:'#16794C', kind:'neg' };
        if(x <= 1.10) return { label:'Equivocal', num:numStr, color:'#B7791F', kind:'eq' };
        return { label:'Reactive', num:numStr, color:'#C0392B', kind:'pos' };
      }else{
        if(x >= 1.10) return { label:'Reactive', num:numStr, color:'#C0392B', kind:'pos' };
        if(x >= 0.90) return { label:'Equivocal', num:numStr, color:'#B7791F', kind:'eq' };
        return { label:'Non-Reactive', num:numStr, color:'#16794C', kind:'neg' };
      }
    }
    if(isNaN(Number(t))) return null;
    const x = Number(t);
    if(x < 0) return null;
    if(x < 0.90) return { label:'Non-Reactive', num:fmtBcNum(x), color:'#16794C', kind:'neg' };
    if(x <= 1.10) return { label:'Equivocal', num:fmtBcNum(x), color:'#B7791F', kind:'eq' };
    return { label:'Reactive', num:fmtBcNum(x), color:'#C0392B', kind:'pos' };
  }

  function bcBuildDateObj(y, mIdx, d){
    const mm = String(mIdx + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    return {
      dateKey: `${y}-${mm}-${dd}`,
      reportDate: `${dd} ${BC_EN_MONTHS_SHORT[mIdx]} ${y}`,
      dateAr: `${d} ${BC_AR_MONTHS[mIdx]} ${y}`,
      dateEn: `${BC_EN_MONTHS_FULL[mIdx]} ${d}, ${y}`,
      claimRef: `MSR-${y}-${mm}${dd}`
    };
  }

  function bcParseDateParts(dateStr){
    const s = String(dateStr || '').trim();
    let m = s.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(20\d{2})/);
    if(m){
      const mIdx = BC_EN_MONTHS_SHORT.findIndex(x => m[1].toLowerCase().startsWith(x.toLowerCase()));
      if(mIdx >= 0) return bcBuildDateObj(parseInt(m[3], 10), mIdx, parseInt(m[2], 10));
    }
    m = s.match(/(\d{1,2})\s+([A-Za-z]+)\s+(20\d{2})/);
    if(m){
      const mIdx = BC_EN_MONTHS_SHORT.findIndex(x => m[2].toLowerCase().startsWith(x.toLowerCase()));
      if(mIdx >= 0) return bcBuildDateObj(parseInt(m[3], 10), mIdx, parseInt(m[1], 10));
    }
    const normS = normDigits(s);
    for(let mi = 0; mi < BC_AR_MONTHS.length; mi++){
      const rx = new RegExp('(\\d{1,2})\\s+' + BC_AR_MONTHS[mi] + '\\s+(20\\d{2})');
      const am = normS.match(rx);
      if(am) return bcBuildDateObj(parseInt(am[2], 10), mi, parseInt(am[1], 10));
    }
    m = normS.match(/(20\d{2})[-\/](\d{1,2})[-\/](\d{1,2})/);
    if(m) return bcBuildDateObj(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
    m = normS.match(/(\d{1,2})[-\/](\d{1,2})[-\/](20\d{2})/);
    if(m) return bcBuildDateObj(parseInt(m[3], 10), parseInt(m[2], 10) - 1, parseInt(m[1], 10));
    const now = new Date();
    return bcBuildDateObj(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function bcCaseStatus(c){
    let req = 0, filled = 0, flagged = false, invalid = false;
    BC_TESTS.forEach(t => {
      if(!c || !c.sel || !c.sel[t.k]) return;
      req++;
      const raw = (c.val && c.val[t.k] !== undefined && c.val[t.k] !== null) ? String(c.val[t.k]) : '';
      if(raw.trim() !== ''){
        filled++;
        const r = bcInterpret(t.k, raw);
        if(!r) invalid = true;
        else if(r.kind !== 'neg') flagged = true;
      }
    });
    const done = req > 0 && filled === req && !invalid && String((c && c.code) || '').trim() !== '';
    return { req, filled, done, flagged, invalid };
  }

  function bcBuildSmartRecText(c, kind){
    const flaggedTests = [];
    ['HBs','HCV','HIV','VDRL','WNV'].forEach(k => {
      if(c && c.sel && c.sel[k] && c.val && c.val[k]){
        const r = bcInterpret(k, c.val[k]);
        if(r && r.kind !== 'neg') flaggedTests.push(k);
      }
    });
    if(kind === 'pcr'){
      const pcrTargets = [];
      if(flaggedTests.includes('HCV')) pcrTargets.push('HCV RNA PCR');
      if(flaggedTests.includes('HBs')) pcrTargets.push('HBV DNA PCR');
      if(flaggedTests.includes('HIV')) pcrTargets.push('HIV RNA PCR');
      if(flaggedTests.includes('WNV')) pcrTargets.push('WNV RT-PCR');
      return pcrTargets.length
        ? `Recommendation: Confirmatory ${pcrTargets.join(' & ')}.`
        : 'Recommendation: Confirmatory PCR testing.';
    }
    if(kind === 'wb'){
      return flaggedTests.includes('HIV')
        ? 'Recommendation: Confirmatory HIV Western Blot assay.'
        : 'Recommendation: Confirmatory Western Blot assay.';
    }
    if(kind === 'repeat'){
      return 'Recommendation: Repeat testing on a fresh serum sample.';
    }
    return '';
  }

  function bcBuildCommentBlockHTML(commentText){
    const lines = String(commentText || '')
      .split(/\s*\|\s*|\r?\n/)
      .map(s => s.trim().replace(/^(?:Recommendation\s*:\s*){2,}/i, 'Recommendation: '))
      .filter(Boolean);
    if(!lines.length) return '';
    return `<div style="margin-top:7px;padding:7px 11px;background:#fffbeb;border-left:3.5px solid #d97706;border-radius:4px;color:#78350f">` +
      `<div style="font-size:8.5pt;font-weight:800;letter-spacing:.4px;text-transform:uppercase;color:#92400e;margin-bottom:3px">Comment</div>` +
      lines.map(ln => `<div style="font-size:8.8pt;font-weight:700;line-height:1.45;margin-top:2px">${lines.length > 1 ? '&bull; ' : ''}${esc(ln)}</div>`).join('') +
    `</div>`;
  }

  function bcMergeCaseRecord(localC, cloudC, preferCloud){
    if(!localC) return { record: JSON.parse(JSON.stringify(cloudC)), changed: !!cloudC };
    if(!cloudC) return { record: JSON.parse(JSON.stringify(localC)), changed: false };
    const out = JSON.parse(JSON.stringify(localC));
    out.sel = Object.assign({}, out.sel || {});
    out.val = Object.assign({}, out.val || {});
    if(!String(out.age || '').trim() && String(cloudC.age || '').trim()) out.age = cloudC.age;
    if(!String(out.labRef || '').trim() && String(cloudC.labRef || '').trim()) out.labRef = cloudC.labRef;

    let changed = false;
    BC_TESTS.forEach(t => {
      const k = t.k;
      const lv = (out.val[k] === undefined || out.val[k] === null) ? '' : String(out.val[k]).trim();
      const cv = (cloudC.val && cloudC.val[k] !== undefined && cloudC.val[k] !== null) ? String(cloudC.val[k]).trim() : '';
      const cSel = !!(cloudC.sel && cloudC.sel[k]);
      if(cSel && (!out.sel[k] && (cv !== '' || out.sel[k] === undefined))){
        out.sel[k] = true;
        changed = true;
      }
      if(lv === '' && cv !== ''){
        out.val[k] = cv;
        if(cSel) out.sel[k] = true;
        changed = true;
      }else if(lv !== '' && cv !== '' && preferCloud && lv !== cv){
        out.val[k] = cv;
        changed = true;
      }
    });

    const lCmt = String(out.comment || '').trim();
    const cCmt = String(cloudC.comment || '').trim();
    if((!lCmt && cCmt) || (cCmt && preferCloud && lCmt !== cCmt)){
      out.comment = cCmt;
      changed = true;
    }

    const st = bcCaseStatus(out);
    const resFlags = [];
    BC_TESTS.forEach(t => {
      if(out.sel[t.k] && out.val[t.k] !== undefined && String(out.val[t.k]).trim() !== ''){
        const r = bcInterpret(t.k, out.val[t.k]);
        if(r && r.kind !== 'neg') resFlags.push(t.k + ':' + r.label);
      }
    });
    if(Boolean(out.completed) !== st.done) changed = true;
    out.completed = st.done;
    out.flagged = resFlags.length > 0;
    out.flags = resFlags;
    return { record: out, changed };
  }

  function bcMergeCaseArrays(localCases, cloudCases, preferCloud){
    const lArr = Array.isArray(localCases) ? localCases : [];
    const cArr = Array.isArray(cloudCases) ? cloudCases : [];
    if(!lArr.length) return { cases: JSON.parse(JSON.stringify(cArr)), changed: cArr.length > 0 };
    if(!cArr.length) return { cases: JSON.parse(JSON.stringify(lArr)), changed: false };

    let changed = false;
    const out = JSON.parse(JSON.stringify(lArr));
    const idxByCode = new Map();
    out.forEach((c, idx) => {
      const key = String((c && c.code) || '').trim().toLowerCase();
      if(key) idxByCode.set(key, idx);
    });

    cArr.forEach(cc => {
      if(!cc) return;
      const key = String(cc.code || '').trim().toLowerCase();
      if(key && idxByCode.has(key)){
        const idx = idxByCode.get(key);
        const merged = bcMergeCaseRecord(out[idx], cc, preferCloud);
        out[idx] = merged.record;
        if(merged.changed) changed = true;
      }else if(key){
        idxByCode.set(key, out.length);
        out.push(JSON.parse(JSON.stringify(cc)));
        changed = true;
      }
    });
    return { cases: out, changed };
  }

  function arabicMoneyWords(num){
    const n = Math.round(Number(num) || 0);
    if(n === 0) return 'صفر جنيه مصري لا غير';
    const ones = ['','واحد','اثنان','ثلاثة','أربعة','خمسة','ستة','سبعة','ثمانية','تسعة'];
    const teens = ['عشرة','أحد عشر','اثنا عشر','ثلاثة عشر','أربعة عشر','خمسة عشر','ستة عشر','سبعة عشر','ثمانية عشر','تسعة عشر'];
    const tens = ['','','عشرون','ثلاثون','أربعون','خمسون','ستون','سبعون','ثمانون','تسعون'];
    const hunds = ['','مائة','مائتان','ثلاثمائة','أربعمائة','خمسمائة','ستمائة','سبعمائة','ثمانمائة','تسعمائة'];
    function u1000(x){
      const p = [], h = Math.floor(x / 100), r = x % 100;
      if(h) p.push(hunds[h]);
      if(r >= 10 && r <= 19) p.push(teens[r - 10]);
      else { if(r % 10) p.push(ones[r % 10]); if(Math.floor(r / 10)) p.push(tens[Math.floor(r / 10)]); }
      return p.join(' و');
    }
    const ch = [], mil = Math.floor(n / 1000000), th = Math.floor((n % 1000000) / 1000), rs = n % 1000;
    if(mil) ch.push(mil === 1 ? 'مليون' : mil === 2 ? 'مليونان' : u1000(mil) + (mil <= 10 ? ' ملايين' : ' مليوناً'));
    if(th)  ch.push(th === 1 ? 'ألف' : th === 2 ? 'ألفان' : u1000(th) + (th <= 10 ? ' آلاف' : ' ألفاً'));
    if(rs)  ch.push(u1000(rs));
    return ch.join(' و') + ' جنيه مصري لا غير';
  }

  AAHL.clinical = Object.freeze({
    BC_TESTS,
    BC_VIRSET,
    BC_EN_MONTHS_SHORT,
    BC_EN_MONTHS_FULL,
    BC_AR_MONTHS,
    CBC_CORE_CODES,
    esc,
    normDigits,
    fmtBcNum,
    parseClinicalNumericResult,
    evalFlag,
    collapseCbcTestDisplay,
    bcInterpret,
    bcParseDateParts,
    bcCaseStatus,
    bcBuildSmartRecText,
    bcBuildCommentBlockHTML,
    bcMergeCaseRecord,
    bcMergeCaseArrays,
    arabicMoneyWords
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
