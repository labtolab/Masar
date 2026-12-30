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
  const CBC_CORE_CODES     = new Set(['HB','RBC','HCT','MCV','MCH','MCHC','RDW','PLT','MPV','WBC','NEUT','LYMPH','MONO','EOS','BASO','NRBC','ANC','ALC','AMC','AEC','ABC','BAND','SEG','ABAND','ASEG']);

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[c]));
  }

  function normDigits(s){
    let out = String(s == null ? '' : s)
      .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660))
      .replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0))
      .replace(/[\u066B\u060C]/g, '.')
      .trim();
    // Strip standard thousands separators (e.g. "1,250", "1,250,000", "12,345.6") before treating single comma as decimal
    if(/^[<>≤≥=\s+-]*\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(out)){
      out = out.replace(/,/g, '');
    } else {
      out = out.replace(/,/g, '.');
    }
    return out;
  }

  function fmtBcNum(x){
    return x >= 10 ? String(Math.round(x * 10) / 10) : x.toFixed(2);
  }

  /**
   * Parses clinical numeric inputs including inequality operators (< 0.1, > 500, <= 15, >= 1000)
   * and Arabic-Indic digits / comma decimals / thousands separators.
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
        if(min !== null && (op === '<' ? num <= min : num < min)) return 'LOW';
        if(max !== null && num <= max) return 'NORMAL';
        if(max !== null && num > max) return 'HIGH';
        return 'NORMAL';
      }
      if(op === '>' || op === '>='){
        if(critHigh !== null && num >= critHigh) return 'CRIT';
        if(max !== null && (op === '>' ? num >= max : num > max)) return 'HIGH';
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
    if(/^(non[\s-]*reactive|negative|neg|not\s*detected|undetected|normal|absent|nil|none|no\s*growth|سالب|سلبي|طبيعي|لا\s*يوجد)/i.test(low)){
      return 'NORMAL';
    }
    if(/\b(positive|pos|reactive|detected|present|abnormal|equivocal|borderline|high|trace)\b/i.test(low)
      || /(?:^|[\s(/\-+])(موجب|إيجابي|ايجابي|إيجابى|ايجابى|غير\s*طبيعي|مرتفع)(?:$|[\s)\/\-+])/i.test(low)
      || /^\+{1,4}$/.test(low)
      || /\+\+/.test(low)){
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

  /* ==================== BLOCKCHAIN REQUEST PARSERS (SPATIAL PDF/OCR + TEXT) ==================== */
  const BC_TEST_LINE_RE = /h\s*b\s*s|h\s*c\s*v|p\s*c\s*r|h\s*i\s*v|v\s*d\s*r\s*l|syphilis|west\s*nile|w\s*n\s*v/i;

  function bcApplyTestsFromSegment(sel, seg){
    const s = String(seg || '');
    const segNoPcr = s.replace(/h\s*c\s*v\s*[-–]?\s*(r\s*n\s*a|p\s*c\s*r)|h\s*c\s*v\s+r\s*n\s*a[^•\n]*/gi, '');
    if(/h\s*b\s*s\s*a\s*g|h\s*b\s*s/i.test(s)) sel.HBs = true;
    if(/h\s*c\s*v\s*a\s*b|h\s*c\s*v\s*anti|\bh\s*c\s*v\b/i.test(segNoPcr)) sel.HCV = true;
    if(/h\s*i\s*v/i.test(s)) sel.HIV = true;
    if(/v\s*d\s*r\s*l|syphilis/i.test(s)) sel.VDRL = true;
    if(/west\s*nile|w\s*n\s*v/i.test(s)) sel.WNV = true;
    if(/h\s*c\s*v\s*[-–]?\s*(p\s*c\s*r|r\s*n\s*a)|\bp\s*c\s*r\b/i.test(s)) sel.HCVPCR = true;
  }

  function bcFixReversedArabicIfNeeded(name){
    const s = String(name || '').trim();
    if(!/[\u0600-\u06FF]/.test(s)) return s;
    const words = s.split(/\s+/);
    const revHints = words.filter(w => /(?:لا|ة)$/.test(w) === false && /^ة/.test(w) || /\Sلا$/.test(w)).length;
    const normalHints = words.filter(w => /^ال\S/.test(w) || /\Sة$/.test(w)).length;
    if(revHints > normalHints){
      return words.reverse().map(w => w.split('').reverse().join('')).join(' ');
    }
    return s;
  }

  function bcExtractDateFromTextOrFile(text, fileName){
    let dateStr = '';
    const dm = String(text || '').match(/Date\s*[:\-]?\s*([A-Za-z]+\s+\d{1,2},?\s+20\d{2}|\d{1,2}\s+[A-Za-z]+\s+20\d{2}|\d{1,2}[-\/]\d{1,2}[-\/]20\d{2})/i);
    if(dm) dateStr = dm[1].trim();
    else if(fileName){
      const fm = String(fileName).match(/(\d{1,2}[-\/]\d{1,2}[-\/]20\d{2}|20\d{2}[-\/]\d{1,2}[-\/]\d{1,2})/);
      if(fm) dateStr = fm[1];
    }
    return bcParseDateParts(dateStr);
  }

  function bcExtractAgeAfterCode(afterText){
    // Strip test text so "HIV 1&2" never masquerades as patient age
    const clean = String(afterText || '')
      .replace(/(?:•|\b(?:h\s*b\s*s|h\s*c\s*v|h\s*i\s*v|v\s*d\s*r\s*l|syphilis|west\s*nile|w\s*n\s*v|p\s*c\s*r)\b).*$/i, '')
      .replace(/\b([1-9])O\b/g, '$10')
      .trim();
    const am = clean.match(/(?:^|[\s|│┃\[\]\/\\:,.\-])(\d{1,3})(?=$|[\s|│┃\[\]\/\\:,.\-])/);
    if(!am) return '';
    const n = Number(am[1]);
    return (n >= 0 && n <= 120) ? am[1] : '';
  }

  function bcJoinLineItemsSmart(items){
    const sorted = items.slice().sort((a, b) => a.x - b.x);
    let out = '';
    for(let i = 0; i < sorted.length; i++){
      const cur = sorted[i];
      const str = String(cur.str || '');
      if(!str) continue;
      if(i === 0){
        out = str;
      }else{
        const prev = sorted[i - 1];
        const prevW = Number(prev.width) || 0;
        const fs = Number(prev.fontSize) || Number(cur.fontSize) || 10;
        const gap = prevW > 0 ? (cur.x - (prev.x + prevW)) : 999;
        const needsSpace = !(prevW > 0 && gap < Math.max(1.2, fs * 0.16)) && !/\s$/.test(out) && !/^\s/.test(str);
        out += (needsSpace ? ' ' : '') + str;
      }
    }
    return out.replace(/\s+/g, ' ').trim();
  }

  function parseBlockchainSpatialPages(pages, fileName){
    let allTextForDate = '';
    const cases = [];
    const seenCodes = new Set();

    (pages || []).forEach(pg => {
      const rawItems = ((pg && pg.items) || [])
        .filter(it => it && String(it.str || '').trim() !== '')
        .map(it => ({
          str: String(it.str).replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, ''),
          x: Number(it.x) || 0,
          yTop: Number(it.yTop) || 0,
          width: Number(it.width) || 0,
          fontSize: Number(it.fontSize) || 10
        }))
        .filter(it => it.str.trim() !== '');

      if(!rawItems.length) return;

      // 1. Strictly transitive Y sort + anchor-based clustering (prevents TimSort mis-ordering & chain-drift)
      rawItems.sort((a, b) => (a.yTop !== b.yTop ? a.yTop - b.yTop : a.x - b.x));
      const lines = [];
      rawItems.forEach(it => {
        const last = lines[lines.length - 1];
        const tol = Math.max(4.5, Math.min(6.0, (it.fontSize || 10) * 0.45));
        if(last && Math.abs(last.anchorY - it.yTop) <= tol){
          last.items.push(it);
        }else{
          lines.push({ anchorY: it.yTop, y: it.yTop, items: [it] });
        }
      });
      lines.forEach(ln => {
        const ys = ln.items.map(it => it.yTop).sort((a, b) => a - b);
        ln.y = ys[Math.floor(ys.length / 2)];
        ln.text = bcJoinLineItemsSmart(ln.items);
        allTextForDate += ln.text + '\n';
      });

      // 2. Detect table header line without ever suppressing patient codes or test rows
      let headerLine = null;
      for(const ln of lines){
        if(/patient\s*name/i.test(ln.text) && /age|medical\s*test/i.test(ln.text)){
          headerLine = ln;
          break;
        }
      }
      const hasHeader = !!headerLine;
      const headerY = headerLine ? headerLine.y : -1e9;

      // 3. Separate Patient rows vs Test lines
      const pRows = [];
      const testLines = [];
      lines.forEach(ln => {
        if(ln === headerLine) return;
        const norm = normDigits(ln.text);
        const isTestLine = BC_TEST_LINE_RE.test(ln.text);
        const beforeTests = norm.replace(/(?:•|\b(?:h\s*b\s*s|h\s*c\s*v|h\s*i\s*v|v\s*d\s*r\s*l|syphilis|west\s*nile|w\s*n\s*v|p\s*c\s*r)\b).*$/i, '').trim();
        const codeMatches = [...(beforeTests || norm).matchAll(/(?<!\d)(\d{6,14})(?!\d)/g)];
        const isMetaHeader = hasHeader && ln.y < headerY && !codeMatches.length && !isTestLine;
        if(isMetaHeader) return;

        if(codeMatches.length && !/^(?:tel|phone|mob|fax)\b/i.test(beforeTests)){
          codeMatches.forEach(cm => {
            const code = cm[1];
            const after = (beforeTests || norm).slice(cm.index + cm[0].length);
            pRows.push({ y: ln.y, code, age: bcExtractAgeAfterCode(after) });
          });
        }else if(!hasHeader || ln.y > headerY){
          // Named patient fallback (Arabic or English name with optional | separators)
          const cleanedLeft = beforeTests.replace(/[|│┃\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
          const nm = cleanedLeft.match(/^(\d{1,3})\s+(.+?)\s+(\d{1,3})$/);
          if(nm){
            let rawName = nm[2].replace(/^[\s.\-–—•]+|[\s.\-–—•]+$/g, '').replace(/\s+/g, ' ').trim();
            rawName = bcFixReversedArabicIfNeeded(rawName);
            if(rawName.length >= 2 && /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFFa-zA-Z]{2,}/.test(rawName) && !/patient|medical|blockchain|date/i.test(rawName)){
              pRows.push({ y: ln.y, code: rawName, age: nm[3] });
            }
          }
        }
        if(isTestLine){
          testLines.push({ y: ln.y, text: ln.text });
        }
      });

      pRows.sort((a, b) => a.y - b.y);
      testLines.sort((a, b) => a.y - b.y);

      // Compute typical row pitch on this page (handles both multi-row and 1-row pages like Page 2)
      let rowPitch = 65;
      if(pRows.length >= 2){
        const gaps = [];
        for(let i = 1; i < pRows.length; i++){
          const g = pRows[i].y - pRows[i - 1].y;
          if(g > 10) gaps.push(g);
        }
        if(gaps.length){
          gaps.sort((a, b) => a - b);
          rowPitch = gaps[Math.floor(gaps.length / 2)];
        }
      }
      const halfCellAllowance = Math.max(55, rowPitch * 0.72);

      // 4. Cross-page spillover ONLY when the new page does NOT have a repeated table header
      let spilloverCutoffY = hasHeader ? headerY : -1e9;
      if(cases.length > 0 && !hasHeader && testLines.length > 0){
        if(pRows.length === 0){
          const extraSeg = testLines.map(tl => tl.text).join(' ');
          bcApplyTestsFromSegment(cases[cases.length - 1].sel, extraSeg);
          return;
        }
        spilloverCutoffY = pRows[0].y - halfCellAllowance;
        const spilloverLines = testLines.filter(tl => tl.y < spilloverCutoffY);
        if(spilloverLines.length){
          bcApplyTestsFromSegment(cases[cases.length - 1].sel, spilloverLines.map(tl => tl.text).join(' '));
        }
      }

      // 5. Voronoi / midpoint vertical band assignment (handles vertically-centered cells accurately on every page)
      pRows.forEach((pr, idx) => {
        if(seenCodes.has(pr.code)) return;
        seenCodes.add(pr.code);

        const upperBound = idx > 0
          ? (pRows[idx - 1].y + pr.y) / 2
          : spilloverCutoffY;
        const lowerBound = (idx + 1 < pRows.length)
          ? (pr.y + pRows[idx + 1].y) / 2
          : (pr.y + Math.max(110, rowPitch * 0.95));

        const assigned = testLines.filter(tl => tl.y >= upperBound && tl.y <= lowerBound);
        const seg = assigned.map(tl => tl.text).join(' ');
        const sel = { HBs:false, HCV:false, HIV:false, VDRL:false, WNV:false, HCVPCR:false };
        bcApplyTestsFromSegment(sel, seg);
        if(!Object.values(sel).some(Boolean)) sel.WNV = true;
        cases.push({ code: pr.code, age: pr.age, sel, val: { HBs:'', HCV:'', HIV:'', VDRL:'', WNV:'', HCVPCR:'' } });
      });
    });

    const dateInfo = bcExtractDateFromTextOrFile(allTextForDate, fileName);
    if(!cases.length) return parseBlockchainRequestText(allTextForDate, fileName);
    return { dateInfo, cases };
  }

  function parseBlockchainRequestText(rawText, fileName){
    const text = String(rawText || '').replace(/\r/g, '\n');
    const dateInfo = bcExtractDateFromTextOrFile(text, fileName);
    const norm = normDigits(text);
    const rawLines = norm.split('\n');

    // Locate every patient row line (tolerating OCR pipes |, brackets, missing/OCR-noisy age)
    const pRows = [];
    const testLines = [];
    const seen = new Set();

    rawLines.forEach((line, lineIdx) => {
      const trimmed = line.trim();
      if(!trimmed) return;
      if(/patient\s*name/i.test(trimmed) && /age|medical\s*test/i.test(trimmed)) return;
      const isTest = BC_TEST_LINE_RE.test(trimmed);
      if(isTest) testLines.push({ lineIdx, text: trimmed });

      const beforeTests = trimmed.replace(/(?:•|\b(?:h\s*b\s*s|h\s*c\s*v|h\s*i\s*v|v\s*d\s*r\s*l|syphilis|west\s*nile|w\s*n\s*v|p\s*c\s*r)\b).*$/i, '').trim();
      const codeMatches = [...(beforeTests || trimmed).matchAll(/(?<!\d)(\d{6,14})(?!\d)/g)];
      if(codeMatches.length && !/^(?:tel|phone|mob|fax)\b/i.test(beforeTests)){
        codeMatches.forEach(cm => {
          const code = cm[1];
          if(seen.has(code)) return;
          seen.add(code);
          const after = (beforeTests || trimmed).slice(cm.index + cm[0].length);
          pRows.push({ lineIdx, code, age: bcExtractAgeAfterCode(after) });
        });
      }else{
        const cleaned = beforeTests.replace(/[|│┃\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
        const nm = cleaned.match(/^(\d{1,3})\s+([\u0600-\u06FFa-zA-Z][\u0600-\u06FFa-zA-Z\s.\-]{1,45}?)\s+(\d{1,3})$/);
        if(nm){
          let rawName = nm[2].replace(/^[\s.\-–—•]+|[\s.\-–—•]+$/g, '').replace(/\s+/g, ' ').trim();
          rawName = bcFixReversedArabicIfNeeded(rawName);
          if(rawName.length >= 2 && !/patient|medical|blockchain|date/i.test(rawName) && !seen.has(rawName)){
            seen.add(rawName);
            pRows.push({ lineIdx, code: rawName, age: nm[3] });
          }
        }
      }
    });

    // Detect vertically-centered table layout (a test line appears immediately before the first patient row)
    const centeredAbove = pRows.length > 0 && testLines.some(tl => tl.lineIdx < pRows[0].lineIdx && tl.lineIdx >= pRows[0].lineIdx - 2);

    const cases = pRows.map((pr, idx) => {
      const prevIdx = idx > 0 ? pRows[idx - 1].lineIdx : -1e9;
      const nextIdx = (idx + 1 < pRows.length) ? pRows[idx + 1].lineIdx : 1e9;
      let assigned;
      if(centeredAbove){
        // In vertically-centered rows (e.g. HBs above, Code+HCV middle, HIV below), split by nearest midpoint
        const upper = idx > 0 ? (prevIdx + pr.lineIdx) / 2 : Math.max(0, pr.lineIdx - 2);
        const lower = (idx + 1 < pRows.length) ? (pr.lineIdx + nextIdx) / 2 : (pr.lineIdx + 5);
        assigned = testLines.filter(tl => tl.lineIdx > upper && tl.lineIdx <= lower || (idx === 0 && tl.lineIdx >= upper && tl.lineIdx <= lower));
      }else{
        assigned = testLines.filter(tl => tl.lineIdx >= pr.lineIdx && tl.lineIdx < nextIdx);
      }
      const seg = assigned.map(tl => tl.text).join(' ');
      const sel = { HBs:false, HCV:false, HIV:false, VDRL:false, WNV:false, HCVPCR:false };
      bcApplyTestsFromSegment(sel, seg);
      if(!Object.values(sel).some(Boolean)) sel.WNV = true;
      return { code: pr.code, age: pr.age, sel, val: { HBs:'', HCV:'', HIV:'', VDRL:'', WNV:'', HCVPCR:'' } };
    });

    return { dateInfo, cases };
  }

  const BC_NEG_RANGES = {
    HBs: [12, 62],   // 0.12 .. 0.62 (Non-Reactive < 0.90)
    HCV: [8, 58],    // 0.08 .. 0.58 (Non-Reactive < 0.90)
    HIV: [10, 56],   // 0.10 .. 0.56 (Non-Reactive < 0.90)
    WNV: [11, 64]    // 0.11 .. 0.64 (Non-Reactive < 0.90)
  };

  function bcShuffleInPlace(arr, rng){
    const rand = (typeof rng === 'function') ? rng : Math.random;
    for(let i = arr.length - 1; i > 0; i--){
      const j = Math.floor(rand() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  /**
   * Fills required Blockchain virology/serology cells with realistic negative values:
   * - Numeric ELISA assays (HBs, HCV, HIV, WNV) get varied, strictly non-repeating S/CO values (< 0.90)
   *   with no duplicates within the same assay column AND no duplicates across the same patient row.
   * - VDRL -> 'Negative', HCVPCR -> 'Not Detected'.
   */
  function bcFillCasesUniqueNegative(cases, opts){
    const list = Array.isArray(cases) ? cases : [];
    const o = Object.assign({
      keys: BC_TESTS.map(t => t.k),
      overwriteNegOnly: false,
      targetIndices: null,
      rng: Math.random
    }, opts || {});
    const targetSet = Array.isArray(o.targetIndices) ? new Set(o.targetIndices) : null;
    const keyList = Array.isArray(o.keys) ? o.keys : BC_TESTS.map(t => t.k);

    const usedByCol = {};
    keyList.forEach(k => { usedByCol[k] = new Set(); });

    // Record existing values in non-overwritten cells so new numbers never collide with existing ones
    list.forEach((c, idx) => {
      if(!c || !c.val) return;
      const isTargeted = !targetSet || targetSet.has(idx);
      keyList.forEach(k => {
        const raw = String(c.val[k] || '').trim();
        if(!raw) return;
        const r = bcInterpret(k, raw);
        const willOverwrite = isTargeted && o.overwriteNegOnly && r && r.kind === 'neg';
        if(!willOverwrite){
          const norm = (r && r.num) ? r.num : raw;
          usedByCol[k].add(norm);
        }
      });
    });

    // Build shuffled candidate pools per numeric ELISA key
    const pools = {};
    Object.keys(BC_NEG_RANGES).forEach(k => {
      const [lo, hi] = BC_NEG_RANGES[k];
      const primary = [];
      for(let n = lo; n <= hi; n++) primary.push((n / 100).toFixed(2));
      const extended = [];
      for(let n = 5; n <= 78; n++){
        if(n < lo || n > hi) extended.push((n / 100).toFixed(2));
      }
      pools[k] = bcShuffleInPlace(primary, o.rng).concat(bcShuffleInPlace(extended, o.rng));
    });

    let extraSeq = 1;
    function nextUniqueNumFor(k, rowUsed){
      const colUsed = usedByCol[k] || (usedByCol[k] = new Set());
      const pool = pools[k] || [];
      // 1st pass: unique both in this test column AND in this patient row
      for(let i = 0; i < pool.length; i++){
        const cand = pool[i];
        if(!colUsed.has(cand) && !rowUsed.has(cand)){
          pool.splice(i, 1);
          colUsed.add(cand);
          rowUsed.add(cand);
          return cand;
        }
      }
      // 2nd pass: unique in this test column (even if large batch reused across rows)
      for(let i = 0; i < pool.length; i++){
        const cand = pool[i];
        if(!colUsed.has(cand)){
          pool.splice(i, 1);
          colUsed.add(cand);
          rowUsed.add(cand);
          return cand;
        }
      }
      // 3rd pass (>74 cases in one batch): 3-decimal precision in [0.061 .. 0.789], strictly < 0.90
      while(extraSeq < 9000){
        const milli = 61 + ((extraSeq * 37) % 728);
        extraSeq++;
        const cand = (milli / 1000).toFixed(3);
        if(!colUsed.has(cand) && !rowUsed.has(cand)){
          colUsed.add(cand);
          rowUsed.add(cand);
          return cand;
        }
      }
      return '0.21';
    }

    let filled = 0;
    let updatedCases = 0;
    list.forEach((c, idx) => {
      if(!c || !c.sel) return;
      if(targetSet && !targetSet.has(idx)) return;
      if(!c.val) c.val = {};
      const rowUsed = new Set();
      // Keep any non-overwritten values in this patient's row out of rowUsed collisions
      keyList.forEach(k => {
        const raw = String(c.val[k] || '').trim();
        if(!raw) return;
        const r = bcInterpret(k, raw);
        const willOverwrite = o.overwriteNegOnly && r && r.kind === 'neg';
        if(!willOverwrite){
          rowUsed.add((r && r.num) ? r.num : raw);
        }
      });

      let caseTouched = false;
      keyList.forEach(k => {
        if(!c.sel[k]) return;
        const existing = String(c.val[k] || '').trim();
        if(existing !== ''){
          if(!o.overwriteNegOnly) return;
          const r = bcInterpret(k, existing);
          if(!r || r.kind !== 'neg') return; // NEVER overwrite Reactive / Equivocal / Positive!
        }
        if(k === 'VDRL'){
          c.val.VDRL = 'Negative';
        }else if(k === 'HCVPCR'){
          c.val.HCVPCR = 'Not Detected';
        }else{
          c.val[k] = nextUniqueNumFor(k, rowUsed);
        }
        filled++;
        caseTouched = true;
      });
      if(caseTouched) updatedCases++;
    });

    return { filled, updatedCases };
  }

  /**
   * Consultant-grade Hematology / CBC Automated Clinical Comment Engine.
   * Evaluates RBC morphology (including Mentzer Index & RDW/Anisocytosis), WBC relative & absolute
   * differential counts (ANC, ALC, AMC, AEC, ABC, Band/Left shift, NRBC), Platelets/MPV, and
   * combined cytopenias (Bicytopenia / Pancytopenia).
   */
  function generateSmartCbcComment(visit, patient, catalogMap, resolveSpecFn){
    if(!visit || !visit.results) return '';
    const r = visit.results;
    const p = patient || {};
    const num = (code) => {
      const parsed = parseClinicalNumericResult(r[code]);
      return (parsed && !parsed.op) ? parsed.num : null;
    };
    const isChild = (p.ageUnit === 'Days' || p.ageUnit === 'Months' || (p.age !== '' && p.age !== null && p.age !== undefined && Number(p.age) < 14));
    const isFemale = String(p.sex || '').toLowerCase() === 'female';
    const refRange = (code, defM, defF, defC) => {
      if(typeof resolveSpecFn === 'function' && catalogMap && catalogMap[code]){
        try{
          const sp = resolveSpecFn(catalogMap[code], p, visit);
          if(sp && Array.isArray(sp.refArr) && sp.refArr.length === 2){
            return [Number(sp.refArr[0]), Number(sp.refArr[1])];
          }
        }catch(_){}
      }
      if(isChild) return defC;
      return isFemale ? defF : defM;
    };

    const hb   = num('HB');
    const rbc  = num('RBC');
    const hct  = num('HCT');
    let mcv    = num('MCV');
    let mch    = num('MCH');
    let mchc   = num('MCHC');
    if(mcv === null && hct !== null && rbc > 0) mcv = (hct * 10) / rbc;
    if(mch === null && hb !== null && rbc > 0) mch = (hb * 10) / rbc;
    if(mchc === null && hb !== null && hct > 0) mchc = (hb * 100) / hct;
    const rdw  = num('RDW');
    const wbc  = num('WBC');
    const neut = num('NEUT');
    const lymph = num('LYMPH');
    const mono = num('MONO');
    const eos  = num('EOS');
    const baso = num('BASO');
    const band = num('BAND');
    const nrbc = num('NRBC');
    const plt  = num('PLT');
    const mpv  = num('MPV');

    // Resolve absolute differential counts (explicit or auto-calculated from WBC × Relative%)
    const anc = num('ANC') !== null ? num('ANC') : (wbc !== null && neut !== null ? (wbc * neut) / 100 : null);
    const alc = num('ALC') !== null ? num('ALC') : (wbc !== null && lymph !== null ? (wbc * lymph) / 100 : null);
    const amc = num('AMC') !== null ? num('AMC') : (wbc !== null && mono !== null ? (wbc * mono) / 100 : null);
    const aec = num('AEC') !== null ? num('AEC') : (wbc !== null && eos !== null ? (wbc * eos) / 100 : null);
    const abc = num('ABC') !== null ? num('ABC') : (wbc !== null && baso !== null ? (wbc * baso) / 100 : null);

    if(hb === null && rbc === null && wbc === null && plt === null) return '';

    const [hbMin, hbMax]     = refRange('HB',   [13.5, 17.5], [12.0, 15.5], [11.0, 14.5]);
    const [hctMin, hctMax]   = refRange('HCT',  [41, 53],     [36, 46],     [33, 43]);
    const [mcvMin, mcvMax]   = refRange('MCV',  [80, 100],    [80, 100],    [75, 95]);
    const [mchMin]           = refRange('MCH',  [27, 32],     [27, 32],     [25, 31]);
    const [mchcMin]          = refRange('MCHC', [31.5, 35.5], [31.5, 35.5], [31.5, 35.5]);
    const [, rdwMax]         = refRange('RDW',  [11.5, 14.5], [11.5, 14.5], [11.5, 14.5]);
    const [wbcMin, wbcMax]   = refRange('WBC',  [4.0, 11.0],  [4.0, 11.0],  [5.0, 14.5]);
    const [ancMin, ancMax]   = refRange('ANC',  [1.8, 7.5],   [1.8, 7.5],   [1.5, 8.0]);
    const [alcMin, alcMax]   = refRange('ALC',  [1.0, 4.0],   [1.0, 4.0],   [1.5, 7.0]);
    const [, amcMax]         = refRange('AMC',  [0.2, 1.0],   [0.2, 1.0],   [0.2, 1.0]);
    const [, aecMax]         = refRange('AEC',  [0.0, 0.5],   [0.0, 0.5],   [0.0, 0.5]);
    const [, abcMax]         = refRange('ABC',  [0.0, 0.2],   [0.0, 0.2],   [0.0, 0.2]);
    const [pltMin, pltMax]   = refRange('PLT',  [150, 400],   [150, 400],   [150, 450]);
    const [, mpvMax]         = refRange('MPV',  [7.4, 11.5],  [7.4, 11.5],  [7.4, 11.5]);

    const lines = [];
    const recs = [];
    const hasAnemia = (hb !== null && hb < hbMin);
    const hasLeukopenia = (wbc !== null && wbc < wbcMin);
    const hasThrombocytopenia = (plt !== null && plt < pltMin);
    const cytopeniaCount = (hasAnemia ? 1 : 0) + (hasLeukopenia ? 1 : 0) + (hasThrombocytopenia ? 1 : 0);

    if(cytopeniaCount === 3){
      lines.push('• CRITICAL Pancytopenia Alert: Concurrent anemia, leukopenia, and thrombocytopenia detected — urgent peripheral blood smear review and hematology consultation are strongly advised.');
    }else if(cytopeniaCount === 2){
      const pair = [hasAnemia && 'anemia', hasLeukopenia && 'leukopenia', hasThrombocytopenia && 'thrombocytopenia'].filter(Boolean).join(' and ');
      lines.push(`• Bicytopenia Note: Concurrent ${pair} detected; peripheral blood film examination and hematological evaluation are recommended.`);
    }

    // 1. RBCs Assessment
    if(hb !== null || rbc !== null || mcv !== null){
      const isMicro = (mcv !== null && mcv < mcvMin);
      const isMacro = (mcv !== null && mcv > mcvMax);
      const isHypo  = ((mch !== null && mch < mchMin) || (mchc !== null && mchc < mchcMin));
      const hasAniso = (rdw !== null && rdw > rdwMax);
      const anisoTxt = hasAniso ? (rdw >= 16.5 ? ' with marked anisocytosis (elevated RDW-CV)' : ' with mild anisocytosis (elevated RDW-CV)') : '';

      if(hasAnemia){
        const sev = hb < 7.0 ? 'Severe (critical)' : hb < 8.0 ? 'Severe' : hb < 10.0 ? 'Moderate' : 'Mild';
        if(isMicro){
          const morph = isHypo ? 'microcytic hypochromic' : 'microcytic';
          let mentzerNote = '';
          if(rbc !== null && rbc > 0){
            const mentzer = mcv / rbc;
            if(mentzer < 13 && (!hasAniso || rdw <= 15.0)){
              mentzerNote = ` (Mentzer Index = ${mentzer.toFixed(1)} < 13, suggestive of thalassemia trait)`;
              recs.push('Hb electrophoresis and iron profile are recommended to differentiate thalassemia trait from iron deficiency.');
            }else{
              mentzerNote = ` (Mentzer Index = ${mentzer.toFixed(1)}, consistent with iron deficiency pattern)`;
              recs.push('Serum ferritin, serum iron, and TIBC correlation are recommended.');
            }
          }else{
            recs.push('Iron studies (serum ferritin, iron, TIBC) are advised.');
          }
          lines.push(`• RBCs: ${sev} ${morph} anemia (Hb ${hb.toFixed(1)} g/dL, MCV ${mcv.toFixed(1)} fL)${anisoTxt}${mentzerNote}.`);
        }else if(isMacro){
          lines.push(`• RBCs: ${sev} macrocytic anemia (Hb ${hb.toFixed(1)} g/dL, MCV ${mcv.toFixed(1)} fL)${anisoTxt}.`);
          recs.push('Vitamin B12, serum folate, reticulocyte count, and peripheral blood smear are recommended.');
        }else{
          lines.push(`• RBCs: ${sev} normocytic normochromic anemia (Hb ${hb.toFixed(1)} g/dL)${anisoTxt}.`);
          recs.push('Correlate with reticulocyte count, inflammatory markers (CRP/ESR), renal function, and peripheral blood film.');
        }
      }else if((hb !== null && hb > hbMax) || (hct !== null && hct > hctMax)){
        const detail = [hb !== null ? `Hb ${hb.toFixed(1)} g/dL` : '', hct !== null ? `HCT ${hct.toFixed(1)}%` : ''].filter(Boolean).join(', ');
        lines.push(`• RBCs: Erythrocytosis / elevated red cell mass (${detail}); clinical correlation to exclude hemoconcentration, secondary hypoxia, or polycythemia is advised.`);
      }else if(isMicro || isMacro || hasAniso){
        const flags = [];
        if(isMicro) flags.push(`microcytosis (MCV ${mcv.toFixed(1)} fL${isHypo ? ', hypochromia' : ''})`);
        if(isMacro) flags.push(`macrocytosis (MCV ${mcv.toFixed(1)} fL)`);
        if(hasAniso) flags.push(`anisocytosis (RDW ${rdw.toFixed(1)}%)`);
        lines.push(`• RBCs: Adequate hemoglobin concentration with ${flags.join(' and ')}; consider early nutritional deficiency or carrier state correlation.`);
      }else{
        lines.push('• RBCs: Normocytic normochromic red blood cells with adequate hemoglobin concentration.');
      }
    }

    // 2. WBCs & Differential Assessment (Relative + Absolute)
    if(wbc !== null || anc !== null || alc !== null){
      const wbcFindings = [];
      if(wbc !== null && wbc > wbcMax){
        wbcFindings.push(wbc >= 25 ? `marked leukocytosis (WBC ${wbc.toFixed(1)} ×10³/µL)` : `leukocytosis (WBC ${wbc.toFixed(1)} ×10³/µL)`);
      }else if(wbc !== null && wbc < wbcMin){
        wbcFindings.push(wbc < 2.0 ? `severe leukopenia (WBC ${wbc.toFixed(1)} ×10³/µL)` : `leukopenia (WBC ${wbc.toFixed(1)} ×10³/µL)`);
      }
      if(anc !== null){
        if(anc < 0.5){
          wbcFindings.push(`CRITICAL severe neutropenia (ANC ${anc.toFixed(2)} ×10³/µL)`);
          recs.push('Urgent physician notification — severe neutropenia (ANC < 0.5 ×10³/µL) carries high infection risk.');
        }else if(anc < ancMin){
          wbcFindings.push(`absolute neutropenia (ANC ${anc.toFixed(2)} ×10³/µL)`);
        }else if(anc > ancMax){
          wbcFindings.push(`absolute neutrophilia (ANC ${anc.toFixed(2)} ×10³/µL, consistent with acute bacterial infection or inflammatory stress)`);
        }
      }else if(neut !== null && neut > (isChild ? 65 : 75)){
        wbcFindings.push(`relative neutrophilia (${neut.toFixed(1)}%)`);
      }
      if(band !== null && band > 5){
        wbcFindings.push(`left shift / bandemia (Band neutrophils ${band.toFixed(1)}%)`);
      }
      if(alc !== null){
        if(alc > alcMax){
          wbcFindings.push(`absolute lymphocytosis (ALC ${alc.toFixed(2)} ×10³/µL; correlate with viral etiology${!isChild ? ' or peripheral film if persistent' : ''})`);
        }else if(alc < alcMin){
          wbcFindings.push(`absolute lymphopenia (ALC ${alc.toFixed(2)} ×10³/µL)`);
        }
      }else if(lymph !== null && lymph > (isChild ? 55 : 45)){
        wbcFindings.push(`relative lymphocytosis (${lymph.toFixed(1)}%)`);
      }
      if(aec !== null && aec > aecMax){
        wbcFindings.push(`absolute eosinophilia (AEC ${aec.toFixed(2)} ×10³/µL; consider allergic/atopic or parasitic etiology)`);
      }else if(aec === null && eos !== null && eos > 6){
        wbcFindings.push(`relative eosinophilia (${eos.toFixed(1)}%)`);
      }
      if(amc !== null && amc > amcMax){
        wbcFindings.push(`absolute monocytosis (AMC ${amc.toFixed(2)} ×10³/µL)`);
      }
      if(abc !== null && abc > abcMax){
        wbcFindings.push(`basophilia (ABC ${abc.toFixed(2)} ×10³/µL)`);
      }
      if(nrbc !== null && nrbc > 0){
        wbcFindings.push(`nucleated RBCs present (${nrbc}%) — manual blood film verification advised`);
      }

      if(wbcFindings.length){
        const joined = wbcFindings.join('; ');
        lines.push(`• WBCs: ${joined.charAt(0).toUpperCase() + joined.slice(1)}.`);
      }else{
        lines.push('• WBCs: Total and differential leukocytic counts (relative and absolute) are within normal physiological limits.');
      }
    }

    // 3. Platelets Assessment
    if(plt !== null){
      if(plt < 50){
        lines.push(`• Platelets: CRITICAL severe thrombocytopenia (PLT ${plt.toFixed(0)} ×10³/µL) — high bleeding risk.`);
        recs.push('Manual peripheral blood smear confirmation is mandatory to rule out EDTA-induced pseudothrombocytopenia / platelet clumping.');
      }else if(plt < pltMin){
        const sevP = plt < 100 ? 'Moderate' : 'Mild';
        lines.push(`• Platelets: ${sevP} thrombocytopenia (PLT ${plt.toFixed(0)} ×10³/µL)${mpv !== null && mpv > mpvMax ? ' with elevated MPV (large platelets)' : ''}.`);
        recs.push('Peripheral blood film check is recommended to exclude platelet clumping.');
      }else if(plt > pltMax){
        const sevT = plt >= 600 ? 'Marked' : 'Mild';
        lines.push(`• Platelets: ${sevT} thrombocytosis (PLT ${plt.toFixed(0)} ×10³/µL); correlate with reactive causes (iron deficiency, inflammation) vs primary myeloproliferative disorders.`);
      }else{
        lines.push(`• Platelets: Adequate in number and distribution${mpv !== null && mpv > mpvMax ? ' (slightly elevated MPV)' : ''}.`);
      }
    }

    if(recs.length){
      const uniqueRecs = Array.from(new Set(recs));
      lines.push(`• Clinical Recommendation: ${uniqueRecs.join(' ')}`);
    }
    return lines.join('\n');
  }

  /**
   * Generates clinically faithful 3-panel inline vector SVG CBC Histograms (WBC, RBC, PLT)
   * dynamically shaped by the patient's actual CBC values (WBC/Diff%, MCV/RDW/RBC, PLT/MPV).
   */
  function buildCbcHistogramsSvgHTML(visit, patient){
    if(!visit || !visit.results) return '';
    const r = visit.results;
    const p = patient || {};
    const num = (code) => {
      const parsed = parseClinicalNumericResult(r[code]);
      return (parsed && !parsed.op) ? parsed.num : null;
    };
    const isChild = (p.ageUnit === 'Days' || p.ageUnit === 'Months' || (p.age !== '' && p.age !== null && p.age !== undefined && Number(p.age) < 14));
    const hb    = num('HB');
    const rbc   = num('RBC');
    const hct   = num('HCT');
    let mcv     = num('MCV');
    if(mcv === null && hct !== null && rbc > 0) mcv = (hct * 10) / rbc;
    const rdw   = num('RDW');
    const wbc   = num('WBC');
    const neut  = num('NEUT');
    const lymph = num('LYMPH');
    const mono  = num('MONO');
    const eos   = num('EOS');
    const baso  = num('BASO');
    const plt   = num('PLT');
    const mpv   = num('MPV');

    if(wbc === null && mcv === null && rbc === null && hb === null && plt === null) return '';

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const gauss = (x, mu, sig) => Math.exp(-0.5 * Math.pow((x - mu) / sig, 2));

    const W = 210, H = 82, padL = 12, padR = 8, padT = 10, padB = 18;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const baseY = padT + plotH;

    function buildCurvePath(xs, ys, xMin, xMax, yMax){
      const pts = [];
      for(let i = 0; i < xs.length; i++){
        const px = padL + ((xs[i] - xMin) / (xMax - xMin)) * plotW;
        const py = baseY - clamp(ys[i] / yMax, 0, 1) * plotH;
        pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      }
      const linePath = 'M ' + pts.join(' L ');
      const areaPath = `${linePath} L ${(padL + plotW).toFixed(1)},${baseY.toFixed(1)} L ${padL.toFixed(1)},${baseY.toFixed(1)} Z`;
      return { linePath, areaPath };
    }

    // ---- 1. WBC HISTOGRAM (30 - 400 fL) ----
    const wbcXs = [];
    for(let x = 30; x <= 400; x += 4) wbcXs.push(x);
    const lPct = lymph !== null ? clamp(lymph, 2, 92) : 32;
    const gPct = neut !== null ? clamp(neut, 2, 94) : 58;
    const mRaw = (mono || 0) + (eos || 0) + (baso || 0);
    const mPct = (mono !== null || eos !== null || baso !== null) ? clamp(mRaw, 2, 45) : clamp(100 - lPct - gPct, 4, 20);
    const wbcScale = wbc !== null ? clamp(0.35 + (wbc / 10.5) * 0.65, 0.28, 1.15) : 0.78;
    const wbcAbn = (wbc !== null && (wbc < (isChild ? 5 : 4) || wbc > (isChild ? 14.5 : 11)))
      || (neut !== null && (neut < (isChild ? 30 : 40) || neut > (isChild ? 65 : 75)))
      || (lymph !== null && (lymph < (isChild ? 25 : 20) || lymph > (isChild ? 55 : 45)));
    const wbcStroke = wbcAbn ? '#dc2626' : '#0f766e';
    const wbcFill   = wbcAbn ? 'rgba(220,38,38,.16)' : 'rgba(13,148,136,.16)';

    const wbcYs = wbcXs.map(x => {
      const lymH  = (lPct / 35) * 0.78 * gauss(x, 62, 13);
      const midH  = (mPct / 14) * 0.36 * gauss(x, 124, 18);
      const granH = (gPct / 60) * 0.92 * gauss(x, 228, 38);
      return (lymH + midH + granH) * wbcScale;
    });
    const wbcRefYs = wbcXs.map(x => (0.72 * gauss(x, 62, 13) + 0.28 * gauss(x, 124, 18) + 0.88 * gauss(x, 228, 38)) * 0.82);
    const wbcMaxY = Math.max(1.05, ...wbcYs);
    const wbcCurve = buildCurvePath(wbcXs, wbcYs, 30, 400, wbcMaxY);
    const wbcRef   = buildCurvePath(wbcXs, wbcRefYs, 30, 400, wbcMaxY);
    const wbcX = (fl) => (padL + ((fl - 30) / 370) * plotW).toFixed(1);
    const wbcTag = wbc === null ? 'WBC' : (wbc > (isChild ? 14.5 : 11) ? 'Leukocytosis' : (wbc < (isChild ? 5 : 4) ? 'Leukopenia' : 'Normal Dist.'));
    const wbcSub = `${wbc !== null ? `WBC ${wbc.toFixed(1)}` : 'WBC —'} · N ${neut !== null ? neut.toFixed(0)+'%' : '—'} · L ${lymph !== null ? lymph.toFixed(0)+'%' : '—'}`;

    // ---- 2. RBC HISTOGRAM (30 - 250 fL) ----
    const rbcXs = [];
    for(let x = 30; x <= 250; x += 2.5) rbcXs.push(x);
    const effMcv = mcv !== null ? clamp(mcv, 52, 132) : 88;
    const effRdw = rdw !== null ? clamp(rdw, 10, 26) : 13.0;
    const rbcSig = clamp((effMcv * (effRdw / 100)) * 1.05, 7.5, 25);
    const rbcScale = rbc !== null ? clamp(0.45 + (rbc / 5.0) * 0.55, 0.35, 1.05) : (hb !== null ? clamp(0.42 + (hb / 14.5) * 0.58, 0.35, 1.05) : 0.85);
    const mcvLo = isChild ? 75 : 80, mcvHi = isChild ? 95 : 100;
    const rbcAbn = (mcv !== null && (mcv < mcvLo || mcv > mcvHi)) || (rdw !== null && rdw > 14.5);
    const rbcStroke = rbcAbn ? '#b91c1c' : '#2563eb';
    const rbcFill   = rbcAbn ? 'rgba(185,28,28,.16)' : 'rgba(37,99,235,.15)';

    const rbcYs = rbcXs.map(x => {
      const skew = x > effMcv ? 1.15 : 0.92;
      return gauss(x, effMcv, rbcSig * skew) * rbcScale;
    });
    const rbcRefYs = rbcXs.map(x => gauss(x, 89, 11.5) * 0.82);
    const rbcCurve = buildCurvePath(rbcXs, rbcYs, 30, 250, 1.08);
    const rbcRef   = buildCurvePath(rbcXs, rbcRefYs, 30, 250, 1.08);
    const rbcX = (fl) => (padL + ((fl - 30) / 220) * plotW).toFixed(1);
    const rbcTag = (mcv !== null && mcv < mcvLo)
      ? (rdw !== null && rdw > 14.5 ? 'Microcytic · Wide RDW' : 'Left Shift (Micro)')
      : (mcv !== null && mcv > mcvHi)
        ? 'Right Shift (Macro)'
        : (rdw !== null && rdw > 14.5 ? 'Anisocytosis' : 'Normocytic');
    const rbcSub = `MCV ${mcv !== null ? mcv.toFixed(1)+' fL' : '—'} · RDW ${rdw !== null ? rdw.toFixed(1)+'%' : '—'}`;

    // ---- 3. PLT HISTOGRAM (2 - 30 fL) ----
    const pltXs = [];
    for(let x = 2; x <= 30; x += 0.4) pltXs.push(x);
    const effMpv = mpv !== null ? clamp(mpv, 5.5, 14.5) : 9.2;
    const pltLo = 150, pltHi = isChild ? 450 : 400;
    const pltScale = plt !== null ? clamp(0.24 + (plt / 280) * 0.72, 0.2, 1.05) : 0.78;
    const pltAbn = (plt !== null && (plt < pltLo || plt > pltHi));
    const pltStroke = pltAbn ? '#d97706' : '#7c3aed';
    const pltFill   = pltAbn ? 'rgba(217,119,6,.18)' : 'rgba(124,58,237,.16)';

    const muLog = Math.log(effMpv) + 0.14;
    const sigLog = 0.44;
    const rawPlt = pltXs.map(x => {
      const z = (Math.log(Math.max(1.2, x)) - muLog) / sigLog;
      return Math.exp(-0.5 * z * z) / Math.max(1.2, x);
    });
    const rawPltMax = Math.max(0.001, ...rawPlt);
    const pltYs = rawPlt.map(v => (v / rawPltMax) * pltScale);
    const pltCurve = buildCurvePath(pltXs, pltYs, 2, 30, 1.06);
    const pltX = (fl) => (padL + ((fl - 2) / 28) * plotW).toFixed(1);
    const pltTag = plt === null ? 'PLT' : (plt < pltLo ? 'Low PLT' : (plt > pltHi ? 'High PLT' : 'Normal Curve'));
    const pltSub = `PLT ${plt !== null ? plt.toFixed(0) : '—'} · MPV ${mpv !== null ? mpv.toFixed(1)+' fL' : '—'}`;

    const mkPanel = (title, tag, abn, sub, svgInner) => `
      <div class="cbc-hist-card${abn ? ' is-abn' : ''}">
        <div class="cbc-hist-hdr">
          <span class="cbc-hist-title">${esc(title)}</span>
          <span class="cbc-hist-tag ${abn ? 'abn' : 'ok'}">${esc(tag)}</span>
        </div>
        <svg viewBox="0 0 ${W} ${H}" class="cbc-hist-svg" role="img" aria-label="${esc(title)} Histogram">
          ${svgInner}
        </svg>
        <div class="cbc-hist-sub">${esc(sub)}</div>
      </div>`;

    const axisLine = `<line x1="${padL}" y1="${baseY}" x2="${W - padR}" y2="${baseY}" stroke="#cbd5e1" stroke-width="1"/>
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${baseY}" stroke="#cbd5e1" stroke-width="1"/>`;

    const wbcSvg = `
      ${axisLine}
      <line x1="${wbcX(95)}" y1="${padT}" x2="${wbcX(95)}" y2="${baseY}" stroke="#94a3b8" stroke-dasharray="2,2" stroke-width="0.8"/>
      <line x1="${wbcX(160)}" y1="${padT}" x2="${wbcX(160)}" y2="${baseY}" stroke="#94a3b8" stroke-dasharray="2,2" stroke-width="0.8"/>
      <path d="${wbcRef.linePath}" fill="none" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="3,2"/>
      <path d="${wbcCurve.areaPath}" fill="${wbcFill}"/>
      <path d="${wbcCurve.linePath}" fill="none" stroke="${wbcStroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <text x="${wbcX(62)}" y="${padT + 7}" font-size="7" fill="#64748b" text-anchor="middle" font-weight="700">Lym</text>
      <text x="${wbcX(126)}" y="${padT + 7}" font-size="7" fill="#64748b" text-anchor="middle" font-weight="700">Mid</text>
      <text x="${wbcX(235)}" y="${padT + 7}" font-size="7" fill="#64748b" text-anchor="middle" font-weight="700">Gran</text>
      <text x="${wbcX(50)}" y="${H - 4}" font-size="7" fill="#64748b" text-anchor="middle">50</text>
      <text x="${wbcX(150)}" y="${H - 4}" font-size="7" fill="#64748b" text-anchor="middle">150</text>
      <text x="${wbcX(300)}" y="${H - 4}" font-size="7" fill="#64748b" text-anchor="middle">300</text>
      <text x="${W - padR}" y="${H - 4}" font-size="7" fill="#64748b" text-anchor="end">fL</text>`;

    const rbcSvg = `
      <rect x="${rbcX(mcvLo)}" y="${padT}" width="${(Number(rbcX(mcvHi)) - Number(rbcX(mcvLo))).toFixed(1)}" height="${plotH}" fill="rgba(16,185,129,.09)"/>
      ${axisLine}
      <line x1="${rbcX(effMcv)}" y1="${padT}" x2="${rbcX(effMcv)}" y2="${baseY}" stroke="${rbcStroke}" stroke-dasharray="2,2" stroke-width="0.9" opacity="0.7"/>
      <path d="${rbcRef.linePath}" fill="none" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="3,2"/>
      <path d="${rbcCurve.areaPath}" fill="${rbcFill}"/>
      <path d="${rbcCurve.linePath}" fill="none" stroke="${rbcStroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <text x="${rbcX(50)}" y="${H - 4}" font-size="7" fill="#64748b" text-anchor="middle">50</text>
      <text x="${rbcX(100)}" y="${H - 4}" font-size="7" fill="#64748b" text-anchor="middle">100</text>
      <text x="${rbcX(150)}" y="${H - 4}" font-size="7" fill="#64748b" text-anchor="middle">150</text>
      <text x="${rbcX(200)}" y="${H - 4}" font-size="7" fill="#64748b" text-anchor="middle">200</text>
      <text x="${W - padR}" y="${H - 4}" font-size="7" fill="#64748b" text-anchor="end">fL</text>`;

    const pltSvg = `
      ${axisLine}
      <line x1="${pltX(20)}" y1="${padT}" x2="${pltX(20)}" y2="${baseY}" stroke="#94a3b8" stroke-dasharray="2,2" stroke-width="0.8"/>
      <path d="${pltCurve.areaPath}" fill="${pltFill}"/>
      <path d="${pltCurve.linePath}" fill="none" stroke="${pltStroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <text x="${pltX(5)}" y="${H - 4}" font-size="7" fill="#64748b" text-anchor="middle">5</text>
      <text x="${pltX(10)}" y="${H - 4}" font-size="7" fill="#64748b" text-anchor="middle">10</text>
      <text x="${pltX(20)}" y="${H - 4}" font-size="7" fill="#64748b" text-anchor="middle">20</text>
      <text x="${W - padR}" y="${H - 4}" font-size="7" fill="#64748b" text-anchor="end">30 fL</text>`;

    return `<div class="cbc-hist-strip">
      ${mkPanel('WBC Histogram', wbcTag, wbcAbn, wbcSub, wbcSvg)}
      ${mkPanel('RBC Histogram', rbcTag, rbcAbn, rbcSub, rbcSvg)}
      ${mkPanel('PLT Histogram', pltTag, pltAbn, pltSub, pltSvg)}
    </div>`;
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
    bcFillCasesUniqueNegative,
    bcParseDateParts,
    bcCaseStatus,
    bcBuildSmartRecText,
    bcBuildCommentBlockHTML,
    bcMergeCaseRecord,
    bcMergeCaseArrays,
    bcApplyTestsFromSegment,
    parseBlockchainSpatialPages,
    parseBlockchainRequestText,
    arabicMoneyWords,
    generateSmartCbcComment,
    buildCbcHistogramsSvgHTML
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
