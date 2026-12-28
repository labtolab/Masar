/**
 * AAHL Lab — Batch Registration Engine (js/modules/batch-registration.js)
 * Works seamlessly in BOTH:
 *   1. Main LIS (index.html) as the 9th registered domain module ('batch-registration')
 *   2. El-Rahma Partner Portal (r.html) via window.AAHL.batchReg.mountElrahmaPortalBatch(bridge)
 *
 * Features:
 *   - Multi-patient spreadsheet-style registration grid
 *   - Shared preset panels / tests ("Apply to all rows") & "Copy from row above"
 *   - Instant Arabic & English test/profile typeahead (keeps CBC collapsed to 1 bundle)
 *   - Smart Bulk Paste parser (WhatsApp / Excel / shorthand lists in AR & EN)
 *   - Existing patient matching (Main LIS), live partner/El-Rahma bundle pricing, atomic saves
 */
(function(root){
  'use strict';

  const CBC_HIDDEN_SUBS = new Set([
    'RBC','HCT','MCV','MCH','MCHC','RDW','MPV','NEUT','LYMPH','MONO','EOS','BASO','NRBC','MENTZ'
  ]);

  const FEMALE_FIRST_NAMES_NORM = new Set([
    'فاطمه','ساره','مني','مريم','ايه','هبه','زينب','نورهان','اسماء','دعاء','شيماء',
    'ايمان','حنان','سماح','ندي','هاجر','رقيه','خديجه','عائشه','سلمي','ملك','جني',
    'ياسمين','اميره','رانيا','مروه','نهي','وفاء','صفاء','ولاء','هدي','نجلاء','رحاب',
    'دينا','سمر','نهال','علا','سعاد','كريمه','ناديه','سميره','ليلي','اماني','تهاني',
    'تسنيم','بسمله','روان','حبيبه','فريده','مي','رنا','ريهام','عبير','نوال','سهير',
    'سحر','جهاد','خلود','غاده','الاء','اسراء','زهراء','نجوي','امل','سهام','منال',
    'بسمه','شيرين','هاله','عزه','فايزه','نرمين','نشوي','رشا','امنيه','شروق','يارا',
    'لينا','تالا','كارما','فرح','ريتاج','اروي','ميار','ندين','نادين','سندس','جومانا',
    'ماجده','فتحيه','زينات','نبيله','نعمه','انشراح','سما','ملك','نورين','هند','ريم'
  ]);

  const GENERIC_ALIAS_SKIP = new Set([
    'دم','بول','براز','تحليل','سكر','كبد','كلي','بي','سي','في','دي','ار','ال','اتش','اي',
    'ب','ج','د','مع','من','الي','على','عن','او','ف','و','معدل','صوره','وظائف','اختبار',
    'مزرعه','فيروس','فيتامين','هرمون','هرمونات','املاح','مخزون','معامل','نقص','مناعه',
    'كرات','بيضاء','كامله','بعد','الاكل','الدم','البول','البراز','test','profile','panel'
  ]);

  const ARABIC_DIGIT_MAP = {
    '٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9',
    '۰':'0','۱':'1','۲':'2','۳':'3','۴':'4','۵':'5','۶':'6','۷':'7','۸':'8','۹':'9'
  };

  function normalizeDigits(str){
    return String(str == null ? '' : str).replace(/[٠-٩۰-۹]/g, ch => ARABIC_DIGIT_MAP[ch] || ch);
  }

  function normalizeArabic(str){
    return normalizeDigits(str)
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // diacritics & tatweel
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  // Canonical AR/EN synonyms -> bundle id or test code (all Arabic keys normalized)
  const RAW_BATCH_SYNONYMS = {
    // Bundles / Profiles
    'cbc': 'CBC',
    'complete blood count': 'CBC',
    'صوره دم': 'CBC',
    'صوره دم كامله': 'CBC',
    'تحليل صوره دم': 'CBC',
    'سي بي سي': 'CBC',
    'cbcdiff': 'CBC',
    'lft': 'LFT',
    'liver': 'LFT',
    'liver function': 'LFT',
    'liver functions': 'LFT',
    'وظائف كبد': 'LFT',
    'كبد': 'LFT',
    'kft': 'KFT',
    'rft': 'KFT',
    'renal': 'KFT',
    'kidney': 'KFT',
    'kidney function': 'KFT',
    'renal function': 'KFT',
    'وظائف كلي': 'KFT',
    'كلي': 'KFT',
    'كلى': 'KFT',
    'lipid': 'LIPID',
    'lipids': 'LIPID',
    'lipid profile': 'LIPID',
    'دهون': 'LIPID',
    'دهون كامله': 'LIPID',
    'تحليل دهون': 'LIPID',
    'diab': 'DIAB',
    'diabetes panel': 'DIAB',
    'باقه سكر': 'DIAB',
    'fert': 'FERT',
    'fertility': 'FERT',
    'هرمونات خصوبه': 'FERT',
    'coag': 'COAG',
    'coagulation': 'COAG',
    'سيوله': 'COAG',
    'سيوله دم': 'COAG',
    'iron profile': 'IRON',
    'iron study': 'IRON',
    'باقه حديد': 'IRON',
    'انيميا وحديد': 'IRON',
    'elec': 'ELEC',
    'electrolytes': 'ELEC',
    'املاح': 'ELEC',
    'cardiac': 'CARD',
    'cardiac markers': 'CARD',
    'torch': 'TORCH',
    'تورش': 'TORCH',
    'torch full': 'TORCH_FULL',
    'viral': 'VIRAL_4',
    'viral 4': 'VIRAL_4',
    'فيروسات': 'VIRAL_4',
    'premarital': 'PREMARITAL',
    'فحص ما قبل الزواج': 'PREMARITAL',
    'زواج': 'PREMARITAL',
    'acr profile': 'ACR_P',
    'upcr profile': 'UPCR_P',
    'renal adv': 'RENAL_ADV',
    'thyroid': 'THY',
    'غده درقيه': 'THY',
    'وظائف غده': 'THY',
    'وظائف غده درقيه': 'THY',

    // Hematology singles
    'hb': 'HB', 'hgb': 'HB', 'hemoglobin': 'HB', 'haemoglobin': 'HB', 'هيموجلوبين': 'HB',
    'wbc': 'WBC', 'wbcs': 'WBC', 'tlc': 'WBC', 'كرات دم بيضاء': 'WBC',
    'plt': 'PLT', 'platelet': 'PLT', 'platelets': 'PLT', 'صفائح': 'PLT', 'صفائح دمويه': 'PLT',
    'esr': 'ESR1', 'esr1': 'ESR1', 'سرعه ترسيب': 'ESR1', 'ترسيب': 'ESR1',
    'abo': 'ABO', 'blood group': 'ABO', 'فصيله': 'ABO', 'فصيله دم': 'ABO',
    'retic': 'RETIC', 'retics': 'RETIC', 'reticulocyte': 'RETIC', 'شبكيه': 'RETIC',
    'pt': 'PT', 'prothrombin': 'PT', 'بروثرومبين': 'PT',
    'inr': 'PT',
    'ptt': 'PTT', 'aptt': 'PTT',
    'ddim': 'DDIM', 'ddimer': 'DDIM', 'd-dimer': 'DDIM', 'd dimer': 'DDIM', 'دي دايمر': 'DDIM',

    // Chemistry & Diabetes
    'fbs': 'FBS', 'fbg': 'FBS', 'fasting blood sugar': 'FBS', 'fasting glucose': 'FBS', 'سكر صائم': 'FBS', 'صائم': 'FBS',
    'ppbs': 'PPBS', 'ppbg': 'PPBS', '2hpp': 'PPBS', 'سكر فاطر': 'PPBS', 'فاطر': 'PPBS',
    'rbs': 'RBS', 'rbg': 'RBS', 'random blood sugar': 'RBS', 'سكر عشوائي': 'RBS', 'عشوائي': 'RBS',
    'a1c': 'HBA1C', 'hba1c': 'HBA1C', 'hb a1c': 'HBA1C', 'سكر تراكمي': 'HBA1C', 'تراكمي': 'HBA1C',
    'alt': 'ALT', 'sgpt': 'ALT', 'gpt': 'ALT',
    'ast': 'AST', 'sgot': 'AST', 'got': 'AST',
    'alp': 'ALP', 'alk': 'ALP',
    'ggt': 'GGT',
    'ldh': 'LDH',
    'alb': 'ALB', 'albumin': 'ALB', 'البيومين': 'ALB',
    'tp': 'TP', 'total protein': 'TP',
    'tbil': 'TBIL', 't.bil': 'TBIL', 'bilirubin': 'TBIL', 'total bilirubin': 'TBIL', 'صفراء': 'TBIL', 'صفراء كلي': 'TBIL',
    'dbil': 'DBIL', 'd.bil': 'DBIL', 'direct bilirubin': 'DBIL', 'صفراء مباشر': 'DBIL',
    'urea': 'UREA', 'يوريا': 'UREA', 'بولينا': 'UREA',
    'cr': 'CREAT', 'cre': 'CREAT', 'creat': 'CREAT', 'creatinine': 'CREAT', 'كرياتينين': 'CREAT', 'كريات': 'CREAT',
    'ua': 'URIC', 'uric': 'URIC', 'uric acid': 'URIC', 'يوريك': 'URIC', 'يوريك اسيد': 'URIC', 'نقرس': 'URIC',
    'chol': 'CHOL', 'cholesterol': 'CHOL', 'كوليسترول': 'CHOL',
    'tg': 'TG', 'trig': 'TG', 'triglycerides': 'TG', 'دهون ثلاثيه': 'TG', 'ثلاثيه': 'TG',
    'hdl': 'HDL',
    'ldl': 'LDL',
    'amy': 'AMY', 'amylase': 'AMY',
    'lip': 'LIP', 'lipase': 'LIP',
    'ins': 'INS', 'insulin': 'INS', 'انسولين': 'INS',
    'homair': 'HOMAIR', 'homa': 'HOMAIR', 'homa-ir': 'HOMAIR', 'مقاومه انسولين': 'HOMAIR',

    // Electrolytes & Iron
    'fe': 'FE', 'iron': 'FE', 'حديد': 'FE',
    'tibc': 'TIBC',
    'ferr': 'FERR', 'ferritin': 'FERR', 'مخزون حديد': 'FERR', 'فيريتين': 'FERR',
    'ca': 'CA', 'calcium': 'CA', 'كالسيوم': 'CA', 'كالسيوم كلي': 'CA',
    'caion': 'CAION', 'ica': 'CAION', 'ionized ca': 'CAION', 'كالسيوم متاين': 'CAION',
    'mg': 'MG', 'magnesium': 'MG', 'ماغنيسيوم': 'MG', 'مغنيسيوم': 'MG',
    'na': 'NA', 'sodium': 'NA', 'صوديوم': 'NA',
    'k': 'K', 'potassium': 'K', 'بوتاسيوم': 'K',
    'phos': 'PHOS', 'po4': 'PHOS', 'phosphorus': 'PHOS', 'فوسفور': 'PHOS',
    'zn': 'ZN', 'zinc': 'ZN', 'زنك': 'ZN',

    // Clinical Pathology
    'urine': 'URINE', 'ur': 'URINE', 'u/a': 'URINE', 'urine analysis': 'URINE', 'بول': 'URINE', 'تحليل بول': 'URINE', 'يورن': 'URINE',
    'stool': 'STOOL', 'st': 'STOOL', 'stool analysis': 'STOOL', 'براز': 'STOOL', 'تحليل براز': 'STOOL', 'ستول': 'STOOL',
    'semen': 'SEMEN', 'سائل منوي': 'SEMEN', 'منوي': 'SEMEN',
    'acr': 'ACR', 'malb': 'MALB', 'ميكروالبيومين': 'ACR', 'زلال بول': 'ACR',
    'hpyl': 'HPYL', 'h pylori': 'HPYL', 'h.pylori': 'HPYL', 'hpylori': 'HPYL', 'جرثومه': 'HPYL', 'جرثومه معده': 'HPYL', 'جرثومه المعده': 'HPYL', 'هيليكوباكتر': 'HPYL',
    'hpylab': 'HPYL_AB', 'hpyl ab': 'HPYL_AB', 'hpyl_ab': 'HPYL_AB', 'جرثومه دم': 'HPYL_AB', 'جرثومه معده دم': 'HPYL_AB',
    'occult': 'OCCULT', 'fob': 'OCCULT', 'دم خفي': 'OCCULT',
    'calprot': 'CALPROT', 'calprotectin': 'CALPROT', 'كالبروتكتين': 'CALPROT',

    // Immunology, Serology & Hormones
    'crp': 'CRP', 'سي ار بي': 'CRP',
    'asot': 'ASOT', 'aso': 'ASOT', 'اسوت': 'ASOT', 'ميكروب سبحي': 'ASOT',
    'rf': 'RF', 'rheumatoid': 'RF', 'روماتويد': 'RF', 'معامل روماتويد': 'RF',
    'ana': 'ANA',
    'accp': 'ACCP', 'anti-ccp': 'ACCP',
    'tsh': 'TSH', 'تي اس اتش': 'TSH', 'غده': 'TSH',
    'ft3': 'FT3', 'free t3': 'FT3',
    'ft4': 'FT4', 'free t4': 'FT4',
    'fsh': 'FSH',
    'lh': 'LH',
    'e2': 'E2', 'estradiol': 'E2',
    'prl': 'PRL', 'prolactin': 'PRL', 'برولاكتين': 'PRL',
    'prog': 'PROG', 'progesterone': 'PROG', 'بروجسترون': 'PROG',
    'test': 'TEST', 'testosterone': 'TEST', 'تستوستيرون': 'TEST',
    'amh': 'AMH',
    'bhcg': 'BHCG', 'b-hcg': 'BHCG', 'hcg': 'BHCG', 'حمل رقمي': 'BHCG', 'بيتا': 'BHCG',
    'preg': 'PREG_S', 'preg s': 'PREG_S', 'pregs': 'PREG_S', 'حمل دم': 'PREG_S', 'اختبار حمل دم': 'PREG_S',
    'pregu': 'PREG_U', 'preg u': 'PREG_U', 'حمل بول': 'PREG_U', 'اختبار حمل بول': 'PREG_U', 'حمل': 'PREG_S',
    'vitd': 'VITD', 'vit d': 'VITD', 'vitamin d': 'VITD', 'فيتامين د': 'VITD', 'فيتامين دال': 'VITD',
    'b12': 'B12', 'vit b12': 'B12', 'vitamin b12': 'B12', 'فيتامين ب12': 'B12', 'فيتامين ب 12': 'B12',
    'fol': 'FOL', 'folate': 'FOL', 'folic': 'FOL', 'فوليك': 'FOL',
    'psa': 'PSA', 'بروساتاتا': 'PSA', 'بروستاتا': 'PSA',
    'fpsa': 'FPSA',
    'afp': 'AFP',
    'cea': 'CEA',
    'ca125': 'CA125',
    'ca153': 'CA153',
    'ca199': 'CA199',
    'cort': 'CORT', 'cortisol': 'CORT', 'كورتيزول': 'CORT',
    'pth': 'PTH',
    'trop': 'TROP', 'troponin': 'TROP', 'تروبونين': 'TROP',
    'ckmb': 'CKMB',
    'ck': 'CKTOT', 'cpk': 'CKTOT',
    'hbs': 'HBSAG', 'hbsag': 'HBSAG', 'hbv': 'HBSAG', 'فيروس بي': 'HBSAG', 'فيروس ب': 'HBSAG',
    'hcv': 'HCV', 'فيروس سي': 'HCV', 'فيروس ج': 'HCV',
    'hiv': 'HIV', 'ايدز': 'HIV', 'اتش اي في': 'HIV',
    'vdrl': 'VDRL', 'زهري': 'VDRL',
    'rpr': 'RPR',
    'tpha': 'TPHA',
    'widal': 'WIDAL', 'فيدال': 'WIDAL',
    'bruc': 'BRUC_G', 'brucella': 'BRUC_G', 'بروسيللا': 'BRUC_G',

    // Microbiology
    'ucult': 'UCULT', 'urine culture': 'UCULT', 'مزرعه بول': 'UCULT',
    'scult': 'SCULT', 'stool culture': 'SCULT', 'مزرعه براز': 'SCULT',
    'bcult': 'BCULT', 'blood culture': 'BCULT', 'مزرعه دم': 'BCULT',
    'pcult': 'PCULT', 'pus culture': 'PCULT', 'مزرعه صديد': 'PCULT',
    'spcult': 'SPCULT', 'sputum culture': 'SPCULT', 'مزرعه بلغم': 'SPCULT',
    'tcult': 'TCULT', 'throat culture': 'TCULT', 'مزرعه حلق': 'TCULT',
    'hvscult': 'HVSCULT', 'hvs': 'HVSCULT'
  };

  const BATCH_SYNONYMS = {};
  Object.keys(RAW_BATCH_SYNONYMS).forEach(k => {
    BATCH_SYNONYMS[normalizeArabic(k)] = RAW_BATCH_SYNONYMS[k];
  });

  const SYNONYM_PHRASES_DESC = Object.keys(BATCH_SYNONYMS)
    .filter(k => k.includes(' '))
    .sort((a, b) => b.length - a.length);

  function inferSexFromNameOrHint(name, rawLine){
    const fullNorm = normalizeArabic((rawLine || '') + ' ' + (name || ''));
    // Explicit female markers
    if(/(?:^|[\s|,;/-])(female|f|انثي|انثى|مدام|انسه|حاجه|الحاجه|ام)(?:$|[\s|,;/-])/i.test(fullNorm)){
      return 'Female';
    }
    if(/\b\d{1,3}\s*f\b/i.test(normalizeDigits(rawLine || ''))){
      return 'Female';
    }
    // Explicit male markers
    if(/(?:^|[\s|,;/-])(male|m|ذكر|استاذ|الاستاذ|حاج|الحاج|ابو)(?:$|[\s|,;/-])/i.test(fullNorm)){
      return 'Male';
    }
    if(/\b\d{1,3}\s*m\b/i.test(normalizeDigits(rawLine || ''))){
      return 'Male';
    }
    // First token Arabic female name heuristic
    const cleanName = normalizeArabic(name || '').replace(/^(الاستاذه|استاذه|دكتوره|د\.|أ\/|ا\/|م\/|سيده|السيده|ام\s+)\s*/i, '');
    const firstTok = cleanName.split(/\s+/)[0] || '';
    if(firstTok && FEMALE_FIRST_NAMES_NORM.has(firstTok)) return 'Female';
    return 'Male';
  }

  function makeCatalogLookup(catalogList, bundlesList){
    const catMap = {};
    (catalogList || []).forEach(t => { if(t && t.code) catMap[t.code] = t; });
    const bundleMap = {};
    (bundlesList || []).forEach(b => { if(b && b.id) bundleMap[b.id] = b; });
    return { catMap, bundleMap };
  }

  function resolveCatalogToken(rawToken, catalogList, bundlesList, extraAliases){
    const norm = normalizeArabic(rawToken).replace(/[.:;()]+/g, ' ').replace(/\s+/g, ' ').trim();
    if(!norm) return null;
    const upper = norm.toUpperCase();
    const { catMap, bundleMap } = makeCatalogLookup(catalogList, bundlesList);

    // 1. Canonical synonyms (prefers full CBC bundle when typing "cbc"/"صورة دم")
    const synTarget = BATCH_SYNONYMS[norm];
    if(synTarget){
      if(bundleMap[synTarget] && Array.isArray(bundleMap[synTarget].codes) && bundleMap[synTarget].codes.length){
        const b = bundleMap[synTarget];
        return { kind: 'bundle', id: b.id, name: b.name || b.id, codes: [...b.codes], price: Number(b.price || 0) };
      }
      if(catMap[synTarget] && !CBC_HIDDEN_SUBS.has(synTarget)){
        const t = catMap[synTarget];
        return { kind: 'test', code: t.code, name: t.name || t.code, price: Number(t.price || 0) };
      }
    }

    // 2. Exact bundle id or name
    for(const b of (bundlesList || [])){
      if(!b || !b.id || !Array.isArray(b.codes) || !b.codes.length) continue;
      if(normalizeArabic(b.id) === norm || normalizeArabic(b.name) === norm){
        return { kind: 'bundle', id: b.id, name: b.name || b.id, codes: [...b.codes], price: Number(b.price || 0) };
      }
    }

    // 3. Exact test code (skip scattered CBC sub-parameters) or exact test name
    if(catMap[upper] && !CBC_HIDDEN_SUBS.has(upper)){
      const t = catMap[upper];
      return { kind: 'test', code: t.code, name: t.name || t.code, price: Number(t.price || 0) };
    }
    const strippedCode = upper.replace(/[\s_-]+/g, '');
    if(catMap[strippedCode] && !CBC_HIDDEN_SUBS.has(strippedCode)){
      const t = catMap[strippedCode];
      return { kind: 'test', code: t.code, name: t.name || t.code, price: Number(t.price || 0) };
    }
    for(const t of (catalogList || [])){
      if(!t || !t.code || CBC_HIDDEN_SUBS.has(t.code)) continue;
      if(normalizeArabic(t.name) === norm){
        return { kind: 'test', code: t.code, name: t.name || t.code, price: Number(t.price || 0) };
      }
    }

    // 4. Exact non-generic word match inside extraAliases (e.g. SMART_TEST_ALIASES)
    if(extraAliases && norm.length >= 2 && !GENERIC_ALIAS_SKIP.has(norm)){
      for(const key of Object.keys(extraAliases)){
        const words = normalizeArabic(extraAliases[key]).split(/\s+/).filter(Boolean);
        if(words.includes(norm)){
          if(bundleMap[key] && Array.isArray(bundleMap[key].codes) && bundleMap[key].codes.length){
            const b = bundleMap[key];
            return { kind: 'bundle', id: b.id, name: b.name || b.id, codes: [...b.codes], price: Number(b.price || 0) };
          }
          if(catMap[key] && !CBC_HIDDEN_SUBS.has(key)){
            const t = catMap[key];
            return { kind: 'test', code: t.code, name: t.name || t.code, price: Number(t.price || 0) };
          }
        }
      }
    }

    return null;
  }

  function searchSelectableItems(query, catalogList, bundlesList, extraAliases, priceOpts){
    const q = normalizeArabic(query);
    const items = [];
    const getBPrice = (priceOpts && typeof priceOpts.bundlePrice === 'function')
      ? priceOpts.bundlePrice
      : (b => Number(b.price || 0));
    const getTPrice = (priceOpts && typeof priceOpts.testPrice === 'function')
      ? priceOpts.testPrice
      : (t => Number(t.price || 0));

    (bundlesList || []).forEach(b => {
      if(!b || !b.id || !Array.isArray(b.codes) || !b.codes.length) return;
      items.push({
        kind: 'bundle',
        id: b.id,
        code: b.id,
        codes: [...b.codes],
        name: b.name || b.id,
        dept: 'Profile · ' + b.codes.length + ' تحاليل',
        price: Number(getBPrice(b) || 0),
        alias: normalizeArabic(((extraAliases && extraAliases[b.id]) || '') + ' ' + (b.sub || ''))
      });
    });

    (catalogList || []).forEach(t => {
      if(!t || !t.code || CBC_HIDDEN_SUBS.has(t.code)) return;
      const extra = (t.code === 'WBC' ? 'tlc wbc total leucocytic count كرات دم بيضاء ' : '') +
                    (t.code === 'PLT' ? 'plt platelets صفائح دمويه ' : '') +
                    (t.code === 'HB' ? 'hb hgb hemoglobin هيموجلوبين ' : '');
      items.push({
        kind: 'test',
        code: t.code,
        name: t.code === 'WBC' ? 'Total Leucocytic Count (WBC / TLC)' : (t.name || t.code),
        dept: t.dept || 'General',
        price: Number(getTPrice(t) || 0),
        alias: normalizeArabic(extra + ((extraAliases && extraAliases[t.code]) || ''))
      });
    });

    if(!q){
      return items.slice(0, 25);
    }

    const synTarget = BATCH_SYNONYMS[q] || '';
    const scored = [];
    items.forEach(it => {
      const codeN = normalizeArabic(it.code);
      const nameN = normalizeArabic(it.name);
      const deptN = normalizeArabic(it.dept);
      let score = 99;
      if(synTarget && it.code === synTarget) score = -1;
      else if(codeN === q) score = 0;
      else if(nameN === q) score = 1;
      else if(it.alias && it.alias.split(/\s+/).includes(q)) score = 1.5;
      else if(codeN.startsWith(q)) score = 2;
      else if(nameN.startsWith(q)) score = 3;
      else if((' ' + nameN).includes(' ' + q) || nameN.includes('(' + q)) score = 4;
      else if(it.alias && it.alias.includes(q)) score = 4.5;
      else if(codeN.includes(q) || nameN.includes(q)) score = 5;
      else if(deptN.includes(q)) score = 6;
      if(score < 99) scored.push({ it, score });
    });

    scored.sort((a, b) =>
      a.score - b.score ||
      (a.it.kind === b.it.kind ? 0 : (a.it.kind === 'bundle' ? -1 : 1)) ||
      String(a.it.name || '').localeCompare(String(b.it.name || ''))
    );
    return scored.slice(0, 25).map(x => x.it);
  }

  function addPickedItemToCodes(codesArr, item, catalogMap, opts){
    const next = Array.isArray(codesArr) ? [...codesArr] : [];
    const seen = new Set(next);
    const includeDeps = !opts || opts.includeLabCalculatedDeps !== false;
    const cat = catalogMap || {};
    const pushUnique = c => {
      if(c && !seen.has(c)){
        seen.add(c);
        next.push(c);
      }
    };
    if(!item) return next;
    if((item.kind === 'bundle' || item.isBundle) && Array.isArray(item.codes)){
      item.codes.forEach(c => pushUnique(c));
    }else if(item.code){
      if(includeDeps){
        const tObj = cat[item.code];
        if(tObj && Array.isArray(tObj.requires)){
          tObj.requires.forEach(rc => pushUnique(rc));
        }
      }
      pushUnique(item.code);
      if(includeDeps){
        if(item.code === 'PT'){
          if(!cat.PTCON || cat.PTCON) pushUnique('PTCON');
          if(!cat.INR || cat.INR) pushUnique('INR');
        }
        if(item.code === 'HBA1C' && cat.EAG){
          pushUnique('EAG');
        }
      }
    }
    return next;
  }

  function expandLabCalculatedDeps(codesArr, catalogMap){
    const out = Array.isArray(codesArr) ? [...codesArr] : [];
    if(out.includes('HBA1C') && !out.includes('EAG') && (!catalogMap || catalogMap.EAG)){
      out.splice(out.indexOf('HBA1C') + 1, 0, 'EAG');
    }
    if(out.includes('PT')){
      if(!out.includes('PTCON')) out.push('PTCON');
      if(!out.includes('INR')) out.push('INR');
    }
    return out;
  }

  function collapseCodesToDisplayChips(codesArr, catalogMap, bundlesList, priceFn){
    const cat = catalogMap || {};
    const codeSet = new Set(Array.isArray(codesArr) ? codesArr.filter(Boolean) : []);
    const covered = new Set();
    const chips = [];
    const sorted = [...(bundlesList || [])]
      .filter(b => b && b.id && Array.isArray(b.codes) && b.codes.length > 0)
      .sort((a, b) => b.codes.length - a.codes.length);

    const calcP = (isBundle, obj) => {
      if(typeof priceFn === 'function') return Number(priceFn(isBundle, obj) || 0);
      return Number(obj && obj.price || 0);
    };

    sorted.forEach(b => {
      if(b.codes.every(c => codeSet.has(c) && !covered.has(c))){
        chips.push({
          kind: 'bundle',
          id: b.id,
          code: b.id,
          label: b.id === 'CBC' ? 'CBC (16)' : (b.name || b.id),
          price: calcP(true, b),
          codes: [...b.codes]
        });
        b.codes.forEach(c => covered.add(c));
      }
    });

    (Array.isArray(codesArr) ? codesArr : []).forEach(c => {
      if(!c || covered.has(c)) return;
      covered.add(c);
      const t = cat[c] || { code: c, name: c, price: 0 };
      chips.push({
        kind: 'test',
        id: c,
        code: c,
        label: c,
        fullName: t.name || c,
        price: calcP(false, t),
        codes: [c]
      });
    });

    return chips;
  }

  function tokenizeAndMatchTests(segmentText, catalogList, bundlesList, extraAliases, opts){
    const { catMap } = makeCatalogLookup(catalogList, bundlesList);
    let working = ' ' + normalizeArabic(segmentText).replace(/[+,;/\\|&]+/g, ' , ') + ' ';
    const matchedCodes = [];
    const unmatched = [];
    const includeDeps = !opts || opts.includeLabCalculatedDeps !== false;

    const addMatch = (m) => {
      const updated = addPickedItemToCodes(matchedCodes, m, catMap, { includeLabCalculatedDeps: includeDeps });
      matchedCodes.length = 0;
      updated.forEach(c => matchedCodes.push(c));
    };

    // First pass: greedy multi-word synonym phrases (longest first)
    for(const phrase of SYNONYM_PHRASES_DESC){
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp('(?:^|[\\s,])' + escaped + '(?=[\\s,]|$)', 'g');
      if(re.test(working)){
        const m = resolveCatalogToken(phrase, catalogList, bundlesList, extraAliases);
        if(m){
          addMatch(m);
          working = working.replace(re, ' , ');
        }
      }
    }

    // Second pass: remaining tokens
    const parts = working.split(/[\s,]+/).map(s => s.trim()).filter(Boolean);
    for(let i = 0; i < parts.length; i++){
      const tok = parts[i];
      if(!tok || tok === '-' || tok === '–') continue;
      const m = resolveCatalogToken(tok, catalogList, bundlesList, extraAliases);
      if(m){
        addMatch(m);
      }else{
        unmatched.push(tok);
      }
    }

    return { codes: matchedCodes, unmatched };
  }

  function extractPhoneFromText(str){
    const norm = normalizeDigits(str);
    const m = norm.match(/(?:^|\D)(01[0125]\d{8})(?:\D|$)/);
    if(!m) return { phone: '', text: norm };
    return { phone: m[1], text: norm.replace(m[1], ' ').replace(/\s+/g, ' ').trim() };
  }

  function extractAgeAndUnit(str){
    const raw = normalizeDigits(str);
    // Explicit age + unit (including 28y, 8 شهور, 12 يوم, 45 سنة) — preserve original Arabic spelling
    const expRe = /(?:^|[\s|,;/-])(\d{1,3})\s*(سنة|سنه|سنوات|عام|أعوام|اعوام|yrs?|years?|y|شهر|شهور|أشهر|اشهر|mos?|months?|يوم|أيام|ايام|days?|d)(?=$|[\s|,;/-])/i;
    const em = raw.match(expRe);
    if(em){
      const num = parseInt(em[1], 10);
      if(num >= 0 && num <= 120){
        const u = normalizeArabic(em[2]);
        const ageUnit = /^(شهر|شهور|اشهر|mo|mos|month|months)$/.test(u)
          ? 'Months'
          : (/^(يوم|ايام|d|day|days)$/.test(u) ? 'Days' : 'Years');
        const cleaned = raw.replace(em[0], ' ').replace(/\s+/g, ' ').trim();
        return { age: String(num), ageUnit, text: cleaned };
      }
    }
    // Age glued with sex letter like 28f / 35m
    const sexAgeRe = /(?:^|[\s|,;/-])(\d{1,3})\s*([mf])(?=$|[\s|,;/-])/i;
    const sm = raw.match(sexAgeRe);
    if(sm){
      const num = parseInt(sm[1], 10);
      if(num >= 0 && num <= 120){
        const cleaned = raw.replace(sm[0], ' ').replace(/\s+/g, ' ').trim();
        return { age: String(num), ageUnit: 'Years', sexHint: sm[2].toLowerCase() === 'f' ? 'Female' : 'Male', text: cleaned };
      }
    }
    // Standalone plausible age integer (1..115)
    const numRe = /(?:^|[\s|,;/-])(\d{1,3})(?=$|[\s|,;/-])/;
    const nm = raw.match(numRe);
    if(nm){
      const num = parseInt(nm[1], 10);
      if(num >= 1 && num <= 115){
        const cleaned = raw.replace(nm[0], ' ').replace(/\s+/g, ' ').trim();
        return { age: String(num), ageUnit: 'Years', text: cleaned };
      }
    }
    return { age: '', ageUnit: 'Years', text: raw.trim() };
  }

  function stripSexWordsFromSegment(str){
    return String(str || '')
      .replace(/(?:^|[\s|,;/-])(female|male|أنثى|انثى|أنثي|انثي|ذكر|m|f)(?=$|[\s|,;/-])/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseBatchText(rawText, catalogList, bundlesList, extraAliases, opts){
    const lines = String(rawText || '')
      .split(/\r?\n/)
      .map(l => normalizeDigits(l).trim())
      .filter(l => l.length > 0);
    const out = [];
    const { catMap } = makeCatalogLookup(catalogList, bundlesList);
    const includeDeps = !opts || opts.includeLabCalculatedDeps !== false;

    for(const rawLine of lines){
      // Strip leading list bullet/numbering ("1-", "1.", "2)", "•", "-")
      let line = rawLine.replace(/^\s*(?:[•*▪▸\-–]+|\d{1,3}\s*[.)\-–:]+)\s*/, '').trim();
      if(!line) continue;

      const phoneInfo = extractPhoneFromText(line);
      const phone = phoneInfo.phone;
      line = phoneInfo.text;

      let name = '';
      let age = '';
      let ageUnit = 'Years';
      let sex = '';
      let notes = '';
      let codes = [];
      let unmatched = [];

      const isTabular = line.includes('\t') || line.includes('|');
      const hasDashSep = !isTabular && /\s+[-–]\s+/.test(line);

      if(isTabular || hasDashSep){
        const sepRe = line.includes('\t') ? /\t+/ : (line.includes('|') ? /\|+/ : /\s+[-–]\s+/);
        const cols = line.split(sepRe).map(s => s.trim()).filter(Boolean);
        const testCols = [];

        cols.forEach((col, idx) => {
          const colNorm = normalizeArabic(col);
          if(!colNorm) return;
          if(idx === 0 && !/^\d+$/.test(colNorm)){
            name = col.trim();
            return;
          }
          if(!sex && /^(female|f|انثي|انثى|ذكر|male|m)$/i.test(colNorm)){
            sex = /^(female|f|انثي|انثى)$/i.test(colNorm) ? 'Female' : 'Male';
            return;
          }
          if(!age && /^\d{1,3}(\s*(سنه|سنوات|عام|y|yr|yrs|years?|شهر|شهور|اشهر|mo|mos|months?|يوم|ايام|d|day|days?|[mf]))?$/i.test(colNorm)){
            const ai = extractAgeAndUnit(col);
            age = ai.age;
            ageUnit = ai.ageUnit;
            if(ai.sexHint && !sex) sex = ai.sexHint;
            return;
          }
          testCols.push(col);
        });

        // If first column accidentally had age/tests glued in
        if(name){
          const nameAge = extractAgeAndUnit(name);
          if(!age && nameAge.age && /\d/.test(name) && nameAge.text.length >= 2){
            age = nameAge.age;
            ageUnit = nameAge.ageUnit;
            if(nameAge.sexHint && !sex) sex = nameAge.sexHint;
            name = nameAge.text;
          }
        }
        const joinedTests = testCols.join(' , ');
        if(joinedTests){
          const tm = tokenizeAndMatchTests(joinedTests, catalogList, bundlesList, extraAliases, { includeLabCalculatedDeps: includeDeps });
          codes = tm.codes;
          unmatched = tm.unmatched;
          if(unmatched.length && !age){
            const ua = extractAgeAndUnit(unmatched.join(' '));
            if(ua.age){ age = ua.age; ageUnit = ua.ageUnit; if(ua.sexHint && !sex) sex = ua.sexHint; }
          }
        }
      } else {
        // Free-form line: e.g. "أحمد محمود 45 cbc cr alt" or "منى السيد 29 سنة وظائف كبد وظائف كلى"
        const ai = extractAgeAndUnit(line);
        age = ai.age;
        ageUnit = ai.ageUnit;
        if(ai.sexHint) sex = ai.sexHint;
        let rem = ai.text.replace(/\s+/g, ' ').trim();

        // Check explicit sex words in free-form text
        const remNorm = normalizeArabic(rem);
        if(!sex){
          if(/(?:^|[\s,])(female|انثي|انثى)(?:$|[\s,])/.test(remNorm)) sex = 'Female';
          else if(/(?:^|[\s,])(male|ذكر)(?:$|[\s,])/.test(remNorm)) sex = 'Male';
        }
        rem = stripSexWordsFromSegment(rem);

        // First locate earliest multi-word Arabic/English test phrase
        const workNorm = normalizeArabic(rem).replace(/[،,+;/\\&]+/g, ' , ');
        const tokens = workNorm.split(/\s+/).filter(Boolean);
        let splitIdx = tokens.length;

        for(let i = 0; i < tokens.length; i++){
          const t0 = tokens[i].replace(/^,+|,+$/g, '');
          if(!t0) continue;
          // Try 3-word, 2-word, 1-word match at index i
          let matchedAtI = false;
          for(const span of [3, 2, 1]){
            if(i + span > tokens.length) continue;
            const cand = tokens.slice(i, i + span).map(x => x.replace(/^,+|,+$/g, '')).filter(Boolean).join(' ');
            if(!cand) continue;
            if(i === 0 && span === 1 && tokens.length > 1) continue;
            if(span === 1 && GENERIC_ALIAS_SKIP.has(cand)) continue;
            if(span === 1 && cand.length === 1 && !BATCH_SYNONYMS[cand]) continue;
            const found = resolveCatalogToken(cand, catalogList, bundlesList, extraAliases);
            if(found){
              matchedAtI = true;
              break;
            }
          }
          if(matchedAtI){
            splitIdx = i;
            break;
          }
        }

        // Recover original casing/characters of patient name before splitIdx
        const origWords = rem.replace(/[,،;]+/g, ' , ').split(/\s+/).filter(Boolean);
        name = origWords.slice(0, splitIdx).filter(w => w !== ',' && w !== '-' && w !== '–').join(' ').trim();
        const testPart = origWords.slice(splitIdx).join(' ');
        if(testPart){
          const tm = tokenizeAndMatchTests(testPart, catalogList, bundlesList, extraAliases, { includeLabCalculatedDeps: includeDeps });
          codes = tm.codes;
          unmatched = tm.unmatched;
        }
      }

      if(!name && !codes.length) continue;
      if(!sex) sex = inferSexFromNameOrHint(name, rawLine);

      // Re-run dep check safely
      if(includeDeps) codes = expandLabCalculatedDeps(codes, catMap);

      out.push({
        name: name.replace(/^[-–,\s]+|[-–,\s]+$/g, ''),
        age,
        ageUnit: ageUnit || 'Years',
        sex: sex === 'Female' ? 'Female' : 'Male',
        phone,
        notes,
        codes,
        unmatched,
        sexManual: false
      });
    }

    return out;
  }

  function generateUniquePortalOrderIds(count, existingOrders, nowIso){
    const iso = nowIso || new Date().toISOString();
    const dateKey = iso.slice(2, 10).replace(/-/g, '');
    const prefix = 'RH-' + dateKey + '-';
    let maxSeq = 100;
    (Array.isArray(existingOrders) ? existingOrders : []).forEach(o => {
      const id = String((o && o.id) || '');
      if(id.startsWith(prefix)){
        const m = id.slice(prefix.length).match(/^(\d+)/);
        if(m) maxSeq = Math.max(maxSeq, parseInt(m[1], 10));
      }
    });
    const ids = [];
    for(let i = 1; i <= Math.max(0, count); i++){
      ids.push(prefix + String(maxSeq + i).padStart(3, '0'));
    }
    return ids;
  }

  function safeEsc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    }[c]));
  }

  function makeBlankRow(defaultCodes){
    return {
      name: '',
      age: '',
      ageUnit: 'Years',
      sex: 'Male',
      sexManual: false,
      phone: '',
      notes: '',
      codes: Array.isArray(defaultCodes) ? [...defaultCodes] : [],
      paid: '',
      invalid: false
    };
  }

  /* ==================== SHARED EL-RAHMA PORTAL BATCH CONTROLLER (r.html) ==================== */
  function mountElrahmaPortalBatch(bridge){
    if(!bridge || typeof document === 'undefined') return null;
    const tbody = document.getElementById('rhBatchTbody');
    if(!tbody) return null;

    let rows = [makeBlankRow(), makeBlankRow(), makeBlankRow(), makeBlankRow()];
    let presetCodes = [];
    let activeDd = { kind: '', rowIdx: -1, matches: [], activeIdx: 0 };

    const getCatalog = () => (bridge.getPortalData() || {}).priceList || [];
    const getBundles = () => (bridge.getPortalData() || {}).bundles || [];
    const getCatMap = () => {
      const m = {};
      getCatalog().forEach(t => { if(t && t.code) m[t.code] = t; });
      return m;
    };
    const rowPrice = (codes) => {
      const bd = bridge.calcBreakdown(codes || []);
      return Number(bd.total || 0);
    };
    const chipPrice = (isBundle, obj) => Number((obj && obj.price) || 0);

    function hideAllDropdowns(){
      document.querySelectorAll('#rhPane-batch .br-dd').forEach(el => {
        el.style.display = 'none';
        el.innerHTML = '';
      });
      activeDd = { kind: '', rowIdx: -1, matches: [], activeIdx: 0 };
    }

    function renderPresetBar(){
      const bar = document.getElementById('rhBatchPresetBundles');
      if(bar){
        const bundles = getBundles();
        bar.innerHTML = bundles.slice(0, 10).map(b => {
          const allIn = b.codes && b.codes.length > 0 && b.codes.every(c => presetCodes.includes(c));
          return `<button type="button" class="bundle-chip ${allIn ? 'br-chip-on' : ''}" data-rhb-preset-bundle="${safeEsc(b.id)}">${allIn ? '✓ ' : '➕ '}${safeEsc(b.name)} <b>(${Number(b.price || 0)} ج.م)</b></button>`;
        }).join('');
      }
      const chipsWrap = document.getElementById('rhBatchPresetChips');
      if(chipsWrap){
        const chips = collapseCodesToDisplayChips(presetCodes, getCatMap(), getBundles(), chipPrice);
        chipsWrap.innerHTML = chips.map(ch =>
          `<span class="br-chip ${ch.kind === 'bundle' ? 'is-bundle' : ''}">
            ${ch.kind === 'bundle' ? '📦 ' : ''}${safeEsc(ch.label)}
            <small>${ch.price} ج.م</small>
            <button type="button" data-rhb-preset-rm="${safeEsc(ch.code)}" data-rhb-is-bundle="${ch.kind === 'bundle' ? '1' : '0'}">×</button>
          </span>`
        ).join('');
      }
      const applyBtn = document.getElementById('rhBatchApplyPresetBtn');
      if(applyBtn){
        applyBtn.disabled = presetCodes.length === 0;
        applyBtn.textContent = presetCodes.length > 0
          ? `⚡ تطبيق (${collapseCodesToDisplayChips(presetCodes, getCatMap(), getBundles(), chipPrice).length}) على كل الصفوف`
          : '⚡ تطبيق على كل الصفوف';
      }
    }

    function updateSummary(){
      let ready = 0, totalTests = 0, grand = 0;
      rows.forEach(r => {
        const hasName = !!String(r.name || '').trim();
        const hasCodes = Array.isArray(r.codes) && r.codes.length > 0;
        if(hasName && hasCodes){
          ready++;
          totalTests += r.codes.length;
          grand += rowPrice(r.codes);
        }
      });
      const rEl = document.getElementById('rhBatchReadyCount');
      const tEl = document.getElementById('rhBatchTestsCount');
      const gEl = document.getElementById('rhBatchGrandTotal');
      const bEl = document.getElementById('tabCntBatchRows');
      const subBtn = document.getElementById('btnRhSubmitBatch');
      if(rEl) rEl.textContent = String(ready);
      if(tEl) tEl.textContent = String(totalTests);
      if(gEl) gEl.textContent = grand.toLocaleString('en-US') + ' ج.م';
      if(bEl) bEl.textContent = String(ready);
      if(subBtn){
        subBtn.textContent = ready > 0
          ? `📤 إرسال الدفعة كاملة (${ready} حالات · ${grand.toLocaleString('en-US')} ج.م)`
          : '📤 إرسال الدفعة كاملة إلى AAHL LAB';
      }
    }

    function renderRows(){
      const catMap = getCatMap();
      const bundles = getBundles();
      tbody.innerHTML = rows.map((r, idx) => {
        const chips = collapseCodesToDisplayChips(r.codes, catMap, bundles, chipPrice);
        const total = rowPrice(r.codes);
        const chipsHtml = chips.map(ch =>
          `<span class="br-chip ${ch.kind === 'bundle' ? 'is-bundle' : ''}">
            ${ch.kind === 'bundle' ? '📦 ' : ''}${safeEsc(ch.label)}
            <small>${ch.price}</small>
            <button type="button" data-rhb-rm="${idx}" data-rhb-code="${safeEsc(ch.code)}" data-rhb-is-bundle="${ch.kind === 'bundle' ? '1' : '0'}" title="حذف">×</button>
          </span>`
        ).join('');

        return `<tr class="br-row ${r.invalid ? 'br-row-invalid' : ''}" data-rhb-row="${idx}">
          <td class="br-col-num">${idx + 1}</td>
          <td class="br-col-name">
            <input type="text" class="br-inp" data-rhb-field="name" data-rhb-idx="${idx}" value="${safeEsc(r.name)}" placeholder="اسم المريض *">
          </td>
          <td class="br-col-age">
            <div class="br-age-wrap">
              <input type="number" class="br-inp" min="0" max="120" data-rhb-field="age" data-rhb-idx="${idx}" value="${safeEsc(r.age)}" placeholder="السن">
              <select class="br-inp br-unit-sel" data-rhb-field="ageUnit" data-rhb-idx="${idx}">
                <option value="Years"${r.ageUnit === 'Years' ? ' selected' : ''}>سنة</option>
                <option value="Months"${r.ageUnit === 'Months' ? ' selected' : ''}>شهر</option>
                <option value="Days"${r.ageUnit === 'Days' ? ' selected' : ''}>يوم</option>
              </select>
            </div>
          </td>
          <td class="br-col-sex">
            <button type="button" class="br-sex-btn ${r.sex === 'Female' ? 'is-f' : 'is-m'}" data-rhb-sex="${idx}" title="اضغط للتبديل بين ذكر وأنثى">${r.sex === 'Female' ? '♀ أنثى' : '♂ ذكر'}</button>
          </td>
          <td class="br-col-contact">
            <input type="text" class="br-inp" data-rhb-field="phone" data-rhb-idx="${idx}" value="${safeEsc(r.phone)}" placeholder="موبايل (اختياري)" style="margin-bottom:4px">
            <input type="text" class="br-inp" data-rhb-field="notes" data-rhb-idx="${idx}" value="${safeEsc(r.notes)}" placeholder="ملاحظة (صائم/فاطر...)">
          </td>
          <td class="br-col-tests">
            <div class="br-chips-wrap">${chipsHtml || '<span class="br-chips-empty">لم يتم اختيار تحاليل بعد</span>'}</div>
            <div class="br-test-search-wrap">
              <input type="text" class="br-inp br-test-inp" data-rhb-search="${idx}" placeholder="+ ابحث (CBC, TSH, ALT...) + Enter" autocomplete="off">
              ${idx > 0 ? `<button type="button" class="br-copy-btn" data-rhb-copy="${idx}" title="نسخ تحاليل الصف السابق">📋 نفس الأعلى</button>` : ''}
              <div class="br-dd" data-rhb-dd="${idx}" style="display:none"></div>
            </div>
          </td>
          <td class="br-col-total"><strong class="br-price-pill" data-rhb-total="${idx}">${total} ج.م</strong></td>
          <td class="br-col-del"><button type="button" class="br-del-btn" data-rhb-del="${idx}" title="حذف الصف">×</button></td>
        </tr>`;
      }).join('');
      updateSummary();
    }

    function renderDdFor(kind, rowIdx, ddEl, matches){
      activeDd = { kind, rowIdx, matches, activeIdx: 0 };
      if(!ddEl) return;
      if(!matches.length){
        ddEl.innerHTML = '<div class="br-dd-empty">لا توجد تحاليل مطابقة</div>';
        ddEl.style.display = 'block';
        return;
      }
      ddEl.innerHTML = matches.map((it, i) =>
        `<div class="br-dd-item ${i === 0 ? 'active' : ''}" data-dd-idx="${i}">
          <span><b>${safeEsc(it.name)}</b> ${it.kind === 'bundle' ? '<span class="br-dd-tag">Profile</span>' : `<span class="br-dd-code">${safeEsc(it.code)}</span>`}</span>
          <strong class="br-dd-price">${Number(it.price || 0)} ج.م</strong>
        </div>`
      ).join('');
      ddEl.style.display = 'block';
    }

    function pickDdItem(item){
      if(!item) return;
      if(activeDd.kind === 'preset'){
        presetCodes = addPickedItemToCodes(presetCodes, item, getCatMap(), { includeLabCalculatedDeps: false });
        const inp = document.getElementById('rhBatchPresetSearch');
        if(inp){ inp.value = ''; inp.focus(); }
        hideAllDropdowns();
        renderPresetBar();
      } else if(activeDd.kind === 'row' && rows[activeDd.rowIdx]){
        const rIdx = activeDd.rowIdx;
        rows[rIdx].codes = addPickedItemToCodes(rows[rIdx].codes, item, getCatMap(), { includeLabCalculatedDeps: false });
        rows[rIdx].invalid = false;
        hideAllDropdowns();
        renderRows();
        const nextInp = tbody.querySelector(`[data-rhb-search="${rIdx}"]`);
        if(nextInp) nextInp.focus();
      }
    }

    function getSearchMatches(q){
      return searchSelectableItems(q, getCatalog(), getBundles(), null, {
        bundlePrice: b => Number(b.price || 0),
        testPrice: t => Number(t.price || 0)
      });
    }

    function handlePasteParse(){
      const ta = document.getElementById('rhBatchPasteInput');
      const msg = document.getElementById('rhBatchPasteMsg');
      const raw = (ta && ta.value || '').trim();
      if(!raw){
        if(msg) msg.textContent = 'اكتب أو الصق قائمة المرضى أولاً.';
        return;
      }
      const parsed = parseBatchText(raw, getCatalog(), getBundles(), null, { includeLabCalculatedDeps: false });
      if(!parsed.length){
        if(msg) msg.textContent = 'لم يتم التعرف على أي حالات في النص.';
        return;
      }
      const nonEmpty = rows.filter(r => String(r.name || '').trim() || (r.codes && r.codes.length));
      rows = nonEmpty.concat(parsed.map(p => ({ ...p, paid: '', invalid: false })));
      if(ta) ta.value = '';
      if(msg) msg.textContent = `✅ تم استخراج وإضافة ${parsed.length} حالات للجدول — راجعها واضغط إرسال الدفعة.`;
      renderRows();
    }

    async function submitBatch(){
      const msg = document.getElementById('rhBatchSubmitMsg');
      const btn = document.getElementById('btnRhSubmitBatch');
      rows.forEach(r => { r.invalid = false; });

      const active = [];
      for(let i = 0; i < rows.length; i++){
        const r = rows[i];
        const hasName = !!String(r.name || '').trim();
        const hasCodes = Array.isArray(r.codes) && r.codes.length > 0;
        if(!hasName && !hasCodes) continue;
        if(!hasName || !hasCodes){
          r.invalid = true;
          renderRows();
          const badMsg = !hasName
            ? `يرجى كتابة اسم المريض في الصف رقم ${i + 1}`
            : `يرجى اختيار تحليل واحد على الأقل في الصف رقم ${i + 1}`;
          if(msg) msg.textContent = '⚠️ ' + badMsg;
          alert(badMsg);
          return { ok: false, error: badMsg };
        }
        active.push({
          name: String(r.name).trim(),
          age: r.age !== '' && r.age !== null && r.age !== undefined ? String(r.age).trim() : '',
          ageUnit: r.ageUnit || 'Years',
          sex: r.sex === 'Female' ? 'Female' : 'Male',
          phone: String(r.phone || '').trim(),
          notes: String(r.notes || '').trim(),
          codes: [...r.codes]
        });
      }

      if(!active.length){
        const emptyMsg = 'أضف حالة واحدة على الأقل (الاسم + تحليل واحد) قبل الإرسال.';
        if(msg) msg.textContent = '⚠️ ' + emptyMsg;
        alert(emptyMsg);
        return { ok: false, error: emptyMsg };
      }

      if(btn) btn.disabled = true;
      if(msg) msg.textContent = `⏳ جاري إرسال ${active.length} حالات دفعة واحدة...`;

      try{
        await bridge.fetchInboxOrders();
        const existing = Array.isArray(bridge.getSentOrders()) ? bridge.getSentOrders() : [];
        const nowMs = Date.now();
        const nowIso = new Date(nowMs).toISOString();
        const ids = generateUniquePortalOrderIds(active.length, existing, nowIso);
        const created = [];

        active.forEach((a, idx) => {
          const bd = bridge.calcBreakdown(a.codes);
          const itemIso = new Date(nowMs + idx).toISOString();
          created.push({
            id: ids[idx],
            patientName: a.name,
            age: a.age,
            ageUnit: a.ageUnit,
            sex: a.sex,
            phone: a.phone,
            notes: a.notes,
            tests: [...a.codes],
            priceBreakdown: bd.items,
            total: bd.total,
            status: 'pending',
            createdAt: itemIso
          });
        });

        // Prepend newest batch preserving order
        const nextOrders = created.slice().reverse().concat(existing);
        bridge.setSentOrders(nextOrders);
        await bridge.pushInboxOrders(nextOrders);

        const grand = created.reduce((s, o) => s + Number(o.total || 0), 0);
        rows = [makeBlankRow(), makeBlankRow(), makeBlankRow(), makeBlankRow()];
        presetCodes = [];
        renderPresetBar();
        renderRows();
        bridge.renderSentOrders();
        if(msg) msg.textContent = `✅ تم إرسال ${created.length} حالات بنجاح (الإجمالي: ${grand.toLocaleString('en-US')} ج.م)!`;
        bridge.switchTab('sent');
        return { ok: true, count: created.length, total: grand, orders: created };
      }catch(err){
        const errText = (err && err.message) || String(err);
        if(msg) msg.textContent = '⚠️ فشل إرسال الدفعة: ' + errText;
        alert('تعذر إرسال الدفعة للسحابة: ' + errText);
        return { ok: false, error: errText };
      }finally{
        if(btn) btn.disabled = false;
      }
    }

    // Event Bindings
    tbody.addEventListener('input', e => {
      const inp = e.target.closest('[data-rhb-field]');
      if(inp){
        const idx = parseInt(inp.dataset.rhbIdx, 10);
        const f = inp.dataset.rhbField;
        if(!rows[idx]) return;
        rows[idx][f] = inp.value;
        rows[idx].invalid = false;
        if(f === 'name' && !rows[idx].sexManual){
          const inferred = inferSexFromNameOrHint(rows[idx].name, rows[idx].name);
          if(inferred !== rows[idx].sex){
            rows[idx].sex = inferred;
            const sBtn = tbody.querySelector(`[data-rhb-sex="${idx}"]`);
            if(sBtn){
              sBtn.className = 'br-sex-btn ' + (inferred === 'Female' ? 'is-f' : 'is-m');
              sBtn.textContent = inferred === 'Female' ? '♀ أنثى' : '♂ ذكر';
            }
          }
        }
        updateSummary();
        return;
      }
      const sInp = e.target.closest('[data-rhb-search]');
      if(sInp){
        const idx = parseInt(sInp.dataset.rhbSearch, 10);
        const ddEl = tbody.querySelector(`[data-rhb-dd="${idx}"]`);
        if(!sInp.value.trim()){ hideAllDropdowns(); return; }
        renderDdFor('row', idx, ddEl, getSearchMatches(sInp.value));
      }
    });

    tbody.addEventListener('change', e => {
      const sel = e.target.closest('select[data-rhb-field]');
      if(!sel) return;
      const idx = parseInt(sel.dataset.rhbIdx, 10);
      if(rows[idx]) rows[idx][sel.dataset.rhbField] = sel.value;
    });

    tbody.addEventListener('keydown', e => {
      const sInp = e.target.closest('[data-rhb-search]');
      if(!sInp) return;
      const idx = parseInt(sInp.dataset.rhbSearch, 10);
      const ddEl = tbody.querySelector(`[data-rhb-dd="${idx}"]`);
      if(e.key === 'ArrowDown' && activeDd.kind === 'row' && activeDd.rowIdx === idx && activeDd.matches.length){
        e.preventDefault();
        activeDd.activeIdx = (activeDd.activeIdx + 1) % activeDd.matches.length;
        ddEl?.querySelectorAll('.br-dd-item').forEach((el, i) => el.classList.toggle('active', i === activeDd.activeIdx));
        ddEl?.querySelector('.br-dd-item.active')?.scrollIntoView({ block: 'nearest' });
      } else if(e.key === 'ArrowUp' && activeDd.kind === 'row' && activeDd.rowIdx === idx && activeDd.matches.length){
        e.preventDefault();
        activeDd.activeIdx = (activeDd.activeIdx - 1 + activeDd.matches.length) % activeDd.matches.length;
        ddEl?.querySelectorAll('.br-dd-item').forEach((el, i) => el.classList.toggle('active', i === activeDd.activeIdx));
        ddEl?.querySelector('.br-dd-item.active')?.scrollIntoView({ block: 'nearest' });
      } else if(e.key === 'Enter'){
        e.preventDefault();
        if(activeDd.kind !== 'row' || activeDd.rowIdx !== idx){
          const matches = getSearchMatches(sInp.value);
          if(matches.length){ activeDd = { kind: 'row', rowIdx: idx, matches, activeIdx: 0 }; }
        }
        if(activeDd.matches[activeDd.activeIdx]) pickDdItem(activeDd.matches[activeDd.activeIdx]);
      } else if(e.key === 'Escape'){
        hideAllDropdowns();
      }
    });

    tbody.addEventListener('mousedown', e => {
      const itemEl = e.target.closest('.br-dd-item');
      if(itemEl && activeDd.kind === 'row'){
        e.preventDefault();
        const dIdx = parseInt(itemEl.dataset.ddIdx, 10);
        pickDdItem(activeDd.matches[dIdx]);
      }
    });

    tbody.addEventListener('click', e => {
      const sexBtn = e.target.closest('[data-rhb-sex]');
      if(sexBtn){
        const idx = parseInt(sexBtn.dataset.rhbSex, 10);
        if(rows[idx]){
          rows[idx].sex = rows[idx].sex === 'Female' ? 'Male' : 'Female';
          rows[idx].sexManual = true;
          renderRows();
        }
        return;
      }
      const copyBtn = e.target.closest('[data-rhb-copy]');
      if(copyBtn){
        const idx = parseInt(copyBtn.dataset.rhbCopy, 10);
        if(idx > 0 && rows[idx] && rows[idx - 1]){
          rows[idx].codes = [...(rows[idx - 1].codes || [])];
          rows[idx].invalid = false;
          renderRows();
        }
        return;
      }
      const rmChip = e.target.closest('[data-rhb-rm]');
      if(rmChip){
        const idx = parseInt(rmChip.dataset.rhbRm, 10);
        const code = rmChip.dataset.rhbCode;
        const isBundle = rmChip.dataset.rhbIsBundle === '1';
        if(rows[idx]){
          if(isBundle){
            const b = getBundles().find(x => x.id === code);
            if(b && Array.isArray(b.codes)){
              const rmSet = new Set(b.codes);
              rows[idx].codes = rows[idx].codes.filter(c => !rmSet.has(c));
            }
          } else {
            rows[idx].codes = rows[idx].codes.filter(c => c !== code);
          }
          renderRows();
        }
        return;
      }
      const delBtn = e.target.closest('[data-rhb-del]');
      if(delBtn){
        const idx = parseInt(delBtn.dataset.rhbDel, 10);
        rows.splice(idx, 1);
        if(!rows.length) rows.push(makeBlankRow());
        renderRows();
      }
    });

    // Preset Bar bindings
    document.getElementById('rhBatchPresetBundles')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-rhb-preset-bundle]');
      if(!btn) return;
      const b = getBundles().find(x => x.id === btn.dataset.rhbPresetBundle);
      if(!b || !Array.isArray(b.codes)) return;
      const allIn = b.codes.every(c => presetCodes.includes(c));
      if(allIn){
        const rmSet = new Set(b.codes);
        presetCodes = presetCodes.filter(c => !rmSet.has(c));
      } else {
        presetCodes = addPickedItemToCodes(presetCodes, { kind: 'bundle', codes: b.codes }, getCatMap(), { includeLabCalculatedDeps: false });
      }
      renderPresetBar();
    });

    document.getElementById('rhBatchPresetChips')?.addEventListener('click', e => {
      const rm = e.target.closest('[data-rhb-preset-rm]');
      if(!rm) return;
      const code = rm.dataset.rhbPresetRm;
      if(rm.dataset.rhbIsBundle === '1'){
        const b = getBundles().find(x => x.id === code);
        if(b && Array.isArray(b.codes)){
          const rmSet = new Set(b.codes);
          presetCodes = presetCodes.filter(c => !rmSet.has(c));
        }
      } else {
        presetCodes = presetCodes.filter(c => c !== code);
      }
      renderPresetBar();
    });

    const presetInp = document.getElementById('rhBatchPresetSearch');
    const presetDd = document.getElementById('rhBatchPresetDd');
    presetInp?.addEventListener('input', () => {
      if(!presetInp.value.trim()){ hideAllDropdowns(); return; }
      renderDdFor('preset', -1, presetDd, getSearchMatches(presetInp.value));
    });
    presetInp?.addEventListener('keydown', e => {
      if(e.key === 'ArrowDown' && activeDd.kind === 'preset' && activeDd.matches.length){
        e.preventDefault();
        activeDd.activeIdx = (activeDd.activeIdx + 1) % activeDd.matches.length;
        presetDd?.querySelectorAll('.br-dd-item').forEach((el, i) => el.classList.toggle('active', i === activeDd.activeIdx));
      } else if(e.key === 'ArrowUp' && activeDd.kind === 'preset' && activeDd.matches.length){
        e.preventDefault();
        activeDd.activeIdx = (activeDd.activeIdx - 1 + activeDd.matches.length) % activeDd.matches.length;
        presetDd?.querySelectorAll('.br-dd-item').forEach((el, i) => el.classList.toggle('active', i === activeDd.activeIdx));
      } else if(e.key === 'Enter'){
        e.preventDefault();
        const m = activeDd.kind === 'preset' ? activeDd.matches : getSearchMatches(presetInp.value);
        if(m[activeDd.activeIdx || 0]){
          activeDd = { kind: 'preset', rowIdx: -1, matches: m, activeIdx: activeDd.activeIdx || 0 };
          pickDdItem(m[activeDd.activeIdx || 0]);
        }
      } else if(e.key === 'Escape'){
        hideAllDropdowns();
      }
    });
    presetDd?.addEventListener('mousedown', e => {
      const it = e.target.closest('.br-dd-item');
      if(it && activeDd.kind === 'preset'){
        e.preventDefault();
        pickDdItem(activeDd.matches[parseInt(it.dataset.ddIdx, 10)]);
      }
    });

    document.getElementById('rhBatchApplyPresetBtn')?.addEventListener('click', () => {
      if(!presetCodes.length) return;
      rows.forEach(r => {
        const set = new Set(r.codes || []);
        presetCodes.forEach(c => set.add(c));
        r.codes = Array.from(set);
        r.invalid = false;
      });
      renderRows();
    });

    document.getElementById('rhBatchAddRowBtn')?.addEventListener('click', () => {
      rows.push(makeBlankRow());
      renderRows();
    });
    document.getElementById('rhBatchAdd5Btn')?.addEventListener('click', () => {
      for(let i = 0; i < 5; i++) rows.push(makeBlankRow());
      renderRows();
    });
    document.getElementById('rhBatchClearBtn')?.addEventListener('click', () => {
      if(rows.some(r => r.name || r.codes.length) && !confirm('مسح جميع صفوف الدفعة؟')) return;
      rows = [makeBlankRow(), makeBlankRow(), makeBlankRow(), makeBlankRow()];
      presetCodes = [];
      const msg = document.getElementById('rhBatchSubmitMsg');
      if(msg) msg.textContent = '';
      renderPresetBar();
      renderRows();
    });
    document.getElementById('rhBatchPasteToggleBtn')?.addEventListener('click', () => {
      const wrap = document.getElementById('rhBatchPasteWrap');
      if(wrap) wrap.style.display = wrap.style.display === 'none' ? 'block' : 'none';
    });
    document.getElementById('rhBatchParseBtn')?.addEventListener('click', handlePasteParse);
    document.getElementById('btnRhSubmitBatch')?.addEventListener('click', submitBatch);

    document.addEventListener('click', e => {
      if(!e.target.closest('.br-test-search-wrap') && !e.target.closest('.br-preset-search-wrap')){
        hideAllDropdowns();
      }
    });

    renderPresetBar();
    renderRows();

    const handle = {
      refresh: () => { renderPresetBar(); renderRows(); },
      getRows: () => rows.map(r => ({ ...r, codes: [...(r.codes || [])] })),
      setRows: (next) => { rows = Array.isArray(next) && next.length ? next : [makeBlankRow()]; renderRows(); },
      parseText: (text) => {
        const parsed = parseBatchText(text, getCatalog(), getBundles(), null, { includeLabCalculatedDeps: false });
        if(parsed.length) rows = parsed.map(p => ({ ...p, paid: '', invalid: false }));
        renderRows();
        return parsed;
      },
      submitBatch
    };
    root.AAHL.batchReg._rhInstance = handle;
    return handle;
  }

  // Export pure helpers globally for BOTH index.html & r.html & automated tests
  root.AAHL = root.AAHL || {};
  root.AAHL.batchReg = {
    CBC_HIDDEN_SUBS,
    BATCH_SYNONYMS,
    normalizeArabic,
    normalizeDigits,
    inferSexFromNameOrHint,
    resolveCatalogToken,
    searchSelectableItems,
    addPickedItemToCodes,
    expandLabCalculatedDeps,
    collapseCodesToDisplayChips,
    parseBatchText,
    generateUniquePortalOrderIds,
    mountElrahmaPortalBatch
  };

  /* ==================== MAIN LIS 9TH DOMAIN MODULE (index.html) ==================== */
  if(typeof root.AAHL.registerModule !== 'function') return;

  root.AAHL.registerModule('batch-registration', function(ctx){
    const {
      BUNDLES, saveState, renderAll, getPatient, getCatalogMap,
      getEffectiveTestPrice, getEffectiveBundlePrice, isBundleDisabledForPartner,
      calcVisitSubtotalForPartner, pushVisitCulturesToMicro, SMART_TEST_ALIASES,
      toast, esc, switchView, todayISO
    } = ctx;

    const getSt = () => ctx.state;
    const getUi = () => ctx.ui;

    let brState = {
      mode: 'private',       // 'private' | 'partner'
      partnerId: '',
      payPolicy: 'paid_full', // 'paid_full' | 'unpaid' | 'custom'
      payMethod: 'Cash',
      sharedRefDoc: 'Self',
      presetCodes: [],
      rows: [makeBlankRow(), makeBlankRow(), makeBlankRow(), makeBlankRow()]
    };
    let activeDd = { kind: '', rowIdx: -1, matches: [], activeIdx: 0 };

    const effPartnerId = () => (brState.mode === 'partner' && brState.partnerId) ? brState.partnerId : null;
    const getCatalogList = () => (getSt() && Array.isArray(getSt().catalog)) ? getSt().catalog : [];
    const getBundlesList = () => {
      const pid = effPartnerId();
      return (Array.isArray(BUNDLES) ? BUNDLES : []).filter(b =>
        !(typeof isBundleDisabledForPartner === 'function' && pid && isBundleDisabledForPartner(b.id, pid))
      );
    };
    const getPartnersList = () => (getSt() && Array.isArray(getSt().partners)) ? getSt().partners : [];

    function calcRowSubtotal(codes){
      if(!Array.isArray(codes) || !codes.length) return 0;
      const pid = effPartnerId();
      const expanded = expandLabCalculatedDeps(codes, getCatalogMap());
      if(typeof calcVisitSubtotalForPartner === 'function'){
        return Number(calcVisitSubtotalForPartner(expanded, pid) || 0);
      }
      const map = getCatalogMap();
      return expanded.reduce((a, c) => a + Number((map[c] && map[c].price) || 0), 0);
    }

    function findExistingPatient(row){
      const st = getSt();
      const list = (st && Array.isArray(st.patients)) ? st.patients : [];
      const phoneClean = normalizeDigits(row.phone || '').replace(/\D/g, '');
      const nameNorm = normalizeArabic(row.name || '');
      if(!nameNorm && phoneClean.length < 11) return null;

      if(phoneClean.length >= 11 && nameNorm){
        const byBoth = list.find(p => p && normalizeDigits(p.phone || '').replace(/\D/g, '') === phoneClean && normalizeArabic(p.name) === nameNorm);
        if(byBoth) return byBoth;
      }
      if(nameNorm.length >= 5){
        const byName = list.find(p => p && normalizeArabic(p.name) === nameNorm);
        if(byName) return byName;
      }
      return null;
    }

    function hideAllDropdowns(){
      const modal = document.getElementById('batchRegModal');
      modal?.querySelectorAll('.br-dd').forEach(el => {
        el.style.display = 'none';
        el.innerHTML = '';
      });
      activeDd = { kind: '', rowIdx: -1, matches: [], activeIdx: 0 };
    }

    function syncPartnerSelect(){
      const sel = document.getElementById('brPartnerSelect');
      if(!sel) return;
      const partners = getPartnersList();
      sel.innerHTML = partners.map(p =>
        `<option value="${safeEsc(p.id)}">${safeEsc(p.name || p.id)}</option>`
      ).join('');
      if(!brState.partnerId && partners.length){
        const rh = partners.find(p => p.id === 'AL_RAHMA');
        brState.partnerId = rh ? rh.id : partners[0].id;
      }
      sel.value = brState.partnerId;
      sel.style.display = brState.mode === 'partner' ? '' : 'none';
    }

    function syncControlsUI(){
      document.querySelectorAll('#brModeSeg button').forEach(b => {
        b.classList.toggle('active', b.dataset.brMode === brState.mode);
      });
      syncPartnerSelect();
      const payPol = document.getElementById('brPayPolicy');
      if(payPol) payPol.value = brState.payPolicy;
      const payMeth = document.getElementById('brPayMethod');
      if(payMeth) payMeth.value = brState.payMethod;
      const refInp = document.getElementById('brSharedRefDoc');
      if(refInp && refInp.value !== brState.sharedRefDoc) refInp.value = brState.sharedRefDoc;

      const modal = document.getElementById('batchRegModal');
      modal?.classList.toggle('br-custom-pay', brState.payPolicy === 'custom');
    }

    function renderPresetBar(){
      const pid = effPartnerId();
      const bundles = getBundlesList();
      const bar = document.getElementById('brPresetBundles');
      if(bar){
        bar.innerHTML = bundles.slice(0, 10).map(b => {
          const price = typeof getEffectiveBundlePrice === 'function' ? Number(getEffectiveBundlePrice(b, pid) || 0) : Number(b.price || 0);
          const allIn = b.codes.every(c => brState.presetCodes.includes(c));
          return `<button type="button" class="br-qbundle ${allIn ? 'active' : ''}" data-br-preset-bundle="${safeEsc(b.id)}">${allIn ? '✓ ' : '+ '}${safeEsc(b.id === 'CBC' ? 'CBC' : b.name)} <small>${price}</small></button>`;
        }).join('');
      }
      const chipsWrap = document.getElementById('brPresetChips');
      if(chipsWrap){
        const chips = collapseCodesToDisplayChips(brState.presetCodes, getCatalogMap(), bundles, (isB, obj) =>
          isB
            ? (typeof getEffectiveBundlePrice === 'function' ? getEffectiveBundlePrice(obj, pid) : obj.price)
            : (typeof getEffectiveTestPrice === 'function' ? getEffectiveTestPrice(obj, pid) : obj.price)
        );
        chipsWrap.innerHTML = chips.map(ch =>
          `<span class="br-chip ${ch.kind === 'bundle' ? 'is-bundle' : ''}">
            ${ch.kind === 'bundle' ? '📦 ' : ''}${safeEsc(ch.label)}
            <small>${ch.price}</small>
            <button type="button" data-br-preset-rm="${safeEsc(ch.code)}" data-br-is-bundle="${ch.kind === 'bundle' ? '1' : '0'}">×</button>
          </span>`
        ).join('');
      }
      const applyBtn = document.getElementById('brApplyPresetAllBtn');
      if(applyBtn){
        applyBtn.disabled = brState.presetCodes.length === 0;
        const n = collapseCodesToDisplayChips(brState.presetCodes, getCatalogMap(), bundles).length;
        applyBtn.textContent = n > 0 ? `⚡ إضافة (${n}) لكل الصفوف` : '⚡ إضافة لكل الصفوف';
      }
    }

    function updateSummary(){
      let ready = 0, totalTests = 0, grandTotal = 0;
      brState.rows.forEach(r => {
        if(String(r.name || '').trim() && Array.isArray(r.codes) && r.codes.length){
          ready++;
          totalTests += r.codes.length;
          grandTotal += calcRowSubtotal(r.codes);
        }
      });
      const rEl = document.getElementById('brSummaryCount');
      const tEl = document.getElementById('brSummaryTests');
      const gEl = document.getElementById('brSummaryTotal');
      const saveBtn = document.getElementById('brCommitBtn');
      const saveBenchBtn = document.getElementById('brCommitBenchBtn');
      if(rEl) rEl.textContent = String(ready);
      if(tEl) tEl.textContent = String(totalTests);
      if(gEl) gEl.textContent = grandTotal.toLocaleString('en-US') + ' EGP';
      if(saveBtn) saveBtn.textContent = ready > 0 ? `💾 حفظ الكل (${ready} مرضى · ${grandTotal.toLocaleString('en-US')} ج.م)` : '💾 حفظ الدفعة كاملة';
      if(saveBenchBtn) saveBenchBtn.textContent = ready > 0 ? `🧪 حفظ الكل (${ready}) + البنش` : '🧪 حفظ + البنش';
    }

    function renderRows(){
      const tbody = document.getElementById('brRowsTbody');
      if(!tbody) return;
      const pid = effPartnerId();
      const map = getCatalogMap();
      const bundles = getBundlesList();
      const chipPrice = (isB, obj) => isB
        ? (typeof getEffectiveBundlePrice === 'function' ? getEffectiveBundlePrice(obj, pid) : obj.price)
        : (typeof getEffectiveTestPrice === 'function' ? getEffectiveTestPrice(obj, pid) : obj.price);

      tbody.innerHTML = brState.rows.map((r, idx) => {
        const matchedPat = findExistingPatient(r);
        const chips = collapseCodesToDisplayChips(r.codes, map, bundles, chipPrice);
        const sub = calcRowSubtotal(r.codes);
        const chipsHtml = chips.map(ch =>
          `<span class="br-chip ${ch.kind === 'bundle' ? 'is-bundle' : ''}">
            ${ch.kind === 'bundle' ? '📦 ' : ''}${safeEsc(ch.label)}
            <small>${ch.price}</small>
            <button type="button" data-br-rm="${idx}" data-br-code="${safeEsc(ch.code)}" data-br-is-bundle="${ch.kind === 'bundle' ? '1' : '0'}">×</button>
          </span>`
        ).join('');

        return `<tr class="br-row ${r.invalid ? 'br-row-invalid' : ''}" data-br-row="${idx}">
          <td class="br-col-num">${idx + 1}</td>
          <td class="br-col-name">
            <input type="text" class="br-inp" data-br-field="name" data-br-idx="${idx}" value="${safeEsc(r.name)}" placeholder="اسم المريض *">
            ${matchedPat ? `<div class="br-pat-match" data-br-match="${idx}">✓ ملف سابق: ${safeEsc(matchedPat.id)}</div>` : ''}
          </td>
          <td class="br-col-age">
            <div class="br-age-wrap">
              <input type="number" class="br-inp" min="0" max="120" data-br-field="age" data-br-idx="${idx}" value="${safeEsc(r.age)}" placeholder="السن">
              <select class="br-inp br-unit-sel" data-br-field="ageUnit" data-br-idx="${idx}">
                <option value="Years"${r.ageUnit === 'Years' ? ' selected' : ''}>سنة</option>
                <option value="Months"${r.ageUnit === 'Months' ? ' selected' : ''}>شهر</option>
                <option value="Days"${r.ageUnit === 'Days' ? ' selected' : ''}>يوم</option>
              </select>
            </div>
          </td>
          <td class="br-col-sex">
            <button type="button" class="br-sex-btn ${r.sex === 'Female' ? 'is-f' : 'is-m'}" data-br-sex="${idx}">${r.sex === 'Female' ? '♀ أنثى' : '♂ ذكر'}</button>
          </td>
          <td class="br-col-contact">
            <input type="text" class="br-inp" data-br-field="phone" data-br-idx="${idx}" value="${safeEsc(r.phone)}" placeholder="موبايل" style="margin-bottom:4px">
            <input type="text" class="br-inp" data-br-field="notes" data-br-idx="${idx}" value="${safeEsc(r.notes)}" placeholder="ملاحظة">
          </td>
          <td class="br-col-tests">
            <div class="br-chips-wrap">${chipsHtml || '<span class="br-chips-empty">اختر تحاليل أو انسخ من الأعلى</span>'}</div>
            <div class="br-test-search-wrap">
              <input type="text" class="br-inp br-test-inp" data-br-search="${idx}" placeholder="+ تحليل أو Profile + Enter" autocomplete="off">
              ${idx > 0 ? `<button type="button" class="br-copy-btn" data-br-copy="${idx}" title="نسخ تحاليل الصف السابق">📋 نفس الأعلى</button>` : ''}
              <div class="br-dd" data-br-dd="${idx}" style="display:none"></div>
            </div>
          </td>
          <td class="br-col-total">
            <strong class="br-price-pill">${sub} ج.م</strong>
            <div class="br-paid-custom-wrap">
              <input type="number" class="br-inp br-paid-inp" min="0" data-br-field="paid" data-br-idx="${idx}" value="${safeEsc(r.paid)}" placeholder="مدفوع">
            </div>
          </td>
          <td class="br-col-del"><button type="button" class="br-del-btn" data-br-del="${idx}" title="حذف الصف">×</button></td>
        </tr>`;
      }).join('');
      updateSummary();
    }

    function getMatchesForMain(q){
      const pid = effPartnerId();
      return searchSelectableItems(q, getCatalogList(), getBundlesList(), SMART_TEST_ALIASES, {
        bundlePrice: b => typeof getEffectiveBundlePrice === 'function' ? getEffectiveBundlePrice(b, pid) : b.price,
        testPrice: t => typeof getEffectiveTestPrice === 'function' ? getEffectiveTestPrice(t, pid) : t.price
      });
    }

    function renderDd(kind, rowIdx, ddEl, matches){
      activeDd = { kind, rowIdx, matches, activeIdx: 0 };
      if(!ddEl) return;
      if(!matches.length){
        ddEl.innerHTML = '<div class="br-dd-empty">لا توجد تحاليل مطابقة</div>';
        ddEl.style.display = 'block';
        return;
      }
      ddEl.innerHTML = matches.map((it, i) =>
        `<div class="br-dd-item ${i === 0 ? 'active' : ''}" data-dd-idx="${i}">
          <span><b>${safeEsc(it.name)}</b> ${it.kind === 'bundle' ? '<span class="br-dd-tag">Profile</span>' : `<span class="br-dd-code">${safeEsc(it.code)}</span>`}</span>
          <strong class="br-dd-price">${Number(it.price || 0)} ج.م</strong>
        </div>`
      ).join('');
      ddEl.style.display = 'block';
    }

    function pickDd(item){
      if(!item) return;
      const map = getCatalogMap();
      if(activeDd.kind === 'preset'){
        brState.presetCodes = addPickedItemToCodes(brState.presetCodes, item, map, { includeLabCalculatedDeps: true });
        const inp = document.getElementById('brPresetSearch');
        if(inp){ inp.value = ''; inp.focus(); }
        hideAllDropdowns();
        renderPresetBar();
      } else if(activeDd.kind === 'row' && brState.rows[activeDd.rowIdx]){
        const rIdx = activeDd.rowIdx;
        brState.rows[rIdx].codes = addPickedItemToCodes(brState.rows[rIdx].codes, item, map, { includeLabCalculatedDeps: true });
        brState.rows[rIdx].invalid = false;
        hideAllDropdowns();
        renderRows();
        document.querySelector(`#brRowsTbody [data-br-search="${rIdx}"]`)?.focus();
      }
    }

    function commitBatch(opts){
      const o = opts || {};
      const st = getSt();
      if(!st) return { ok: false, error: 'State unavailable' };

      if(Array.isArray(o.rows)) brState.rows = o.rows.map(r => ({ ...makeBlankRow(), ...r, codes: Array.isArray(r.codes) ? [...r.codes] : [] }));
      if(o.mode) brState.mode = o.mode;
      if(o.partnerId !== undefined) brState.partnerId = o.partnerId || '';
      if(o.payPolicy) brState.payPolicy = o.payPolicy;
      if(o.payMethod) brState.payMethod = o.payMethod;
      if(o.refDoc !== undefined) brState.sharedRefDoc = o.refDoc;

      brState.rows.forEach(r => { r.invalid = false; });

      const active = [];
      for(let i = 0; i < brState.rows.length; i++){
        const r = brState.rows[i];
        const hasName = !!String(r.name || '').trim();
        const hasCodes = Array.isArray(r.codes) && r.codes.length > 0;
        if(!hasName && !hasCodes) continue;
        if(!hasName || !hasCodes){
          r.invalid = true;
          renderRows();
          const msg = `يرجى استكمال اسم المريض والتحاليل في الصف رقم ${i + 1}`;
          if(typeof toast === 'function') toast(msg, 'err');
          const targetSel = !hasName ? `[data-br-field="name"][data-br-idx="${i}"]` : `[data-br-search="${i}"]`;
          document.querySelector('#brRowsTbody ' + targetSel)?.focus();
          return { ok: false, error: msg };
        }
        active.push({ ...r, name: String(r.name).trim() });
      }

      if(!active.length){
        const msg = 'أضف مريضاً واحداً على الأقل (الاسم + تحليل واحد) قبل الحفظ.';
        if(typeof toast === 'function') toast(msg, 'err');
        return { ok: false, error: msg };
      }

      st.settings = st.settings || {};
      st.patients = Array.isArray(st.patients) ? st.patients : [];
      st.visits = Array.isArray(st.visits) ? st.visits : [];

      let maxP = st.patients.reduce((mx, p) => {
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

      const baseMs = Date.now();
      const nowObj = new Date(baseMs);
      const ym = String(nowObj.getFullYear()).slice(-2) + String(nowObj.getMonth() + 1).padStart(2, '0');
      const todayStr = (typeof todayISO === 'function') ? todayISO() : nowObj.toISOString().slice(0, 10);
      const partnerId = effPartnerId();
      const partnerObj = partnerId ? (getPartnersList().find(p => p.id === partnerId) || null) : null;
      const effRefDoc = String(brState.sharedRefDoc || '').trim() || (partnerObj ? partnerObj.name : 'Self');
      const catMap = getCatalogMap();

      const createdVisits = [];
      let grandTotal = 0;

      active.forEach((row, idx) => {
        const rowIso = new Date(baseMs + idx).toISOString();
        let patient = findExistingPatient(row);
        if(!patient){
          maxP += 1;
          const pUid = (root.crypto && root.crypto.randomUUID)
            ? root.crypto.randomUUID()
            : ('p_' + baseMs + '_' + idx + '_' + Math.random().toString(36).slice(2, 7));
          patient = {
            uid: pUid,
            id: 'AAHL-' + maxP,
            name: row.name,
            age: (row.age !== '' && row.age !== null && row.age !== undefined) ? Number(row.age) : '',
            ageUnit: row.ageUnit || 'Years',
            sex: row.sex === 'Female' ? 'Female' : 'Male',
            phone: String(row.phone || '').trim(),
            createdAt: rowIso
          };
          st.patients.unshift(patient);
        } else {
          let patTouched = false;
          if(row.age !== '' && row.age !== null && row.age !== undefined){
            patient.age = Number(row.age);
            if(row.ageUnit) patient.ageUnit = row.ageUnit;
            patTouched = true;
          }
          if(row.sexManual && row.sex){
            patient.sex = row.sex;
            patTouched = true;
          }
          if(row.phone && String(row.phone).trim()){
            patient.phone = String(row.phone).trim();
            patTouched = true;
          }
          if(patTouched) patient.updatedAt = rowIso;
        }

        const tests = expandLabCalculatedDeps(Array.from(new Set(row.codes.filter(Boolean))), catMap);
        const sub = calcRowSubtotal(tests);
        const net = Math.max(0, sub);
        const paid = brState.payPolicy === 'paid_full'
          ? net
          : (brState.payPolicy === 'unpaid' ? 0 : Math.max(0, Number(row.paid) || 0));

        maxV += 1;
        const vid = `V-${ym}-${String(maxV).padStart(3, '0')}`;
        const vUid = (root.crypto && root.crypto.randomUUID)
          ? root.crypto.randomUUID()
          : ('v_' + baseMs + '_' + idx + '_' + Math.random().toString(36).slice(2, 7));

        const visit = {
          uid: vUid,
          id: vid,
          patientId: patient.id,
          labToLab: !!partnerId,
          partnerId: partnerId || null,
          partnerName: partnerObj ? partnerObj.name : null,
          date: todayStr,
          createdAt: rowIso,
          refDoc: effRefDoc,
          branch: 'Main Lab',
          notes: String(row.notes || '').trim(),
          tests,
          results: {},
          customOverrides: {},
          status: 'pending',
          approvedAt: null,
          subtotal: sub,
          discount: 0,
          net,
          total: net,
          paid,
          payMethod: brState.payMethod || 'Cash'
        };
        st.visits.unshift(visit);
        createdVisits.push({ visit, patient });
        grandTotal += net;
      });

      st.settings.nextPatientSeq = maxP;
      st.settings.nextVisitSeq = maxV;

      if(typeof saveState === 'function') saveState();
      if(typeof pushVisitCulturesToMicro === 'function'){
        createdVisits.forEach(pair => {
          try{ pushVisitCulturesToMicro(pair.visit, pair.patient); }catch(_){}
        });
      }
      if(typeof renderAll === 'function') renderAll();
      if(typeof root.rhRenderVisits === 'function') try{ root.rhRenderVisits(); }catch(_){}
      if(typeof root.updateL2LBadges === 'function') try{ root.updateL2LBadges(); }catch(_){}

      const modal = document.getElementById('batchRegModal');
      modal?.classList.remove('open');

      brState.rows = [makeBlankRow(), makeBlankRow(), makeBlankRow(), makeBlankRow()];
      brState.presetCodes = [];
      if(typeof toast === 'function'){
        toast(`✅ تم تسجيل ${createdVisits.length} مرضى بنجاح (إجمالي ${grandTotal.toLocaleString('en-US')} ج.م)`, 'ok');
      }

      if(o.openBenchAfter && createdVisits.length){
        const ui = getUi();
        if(ui) ui.benchVisitId = createdVisits[0].visit.id;
        if(typeof switchView === 'function') switchView('bench');
      }

      return {
        ok: true,
        count: createdVisits.length,
        total: grandTotal,
        visits: createdVisits.map(x => x.visit),
        patients: createdVisits.map(x => x.patient)
      };
    }

    function openModal(opts){
      const o = opts || {};
      if(o.partnerId){
        brState.mode = 'partner';
        brState.partnerId = o.partnerId;
        brState.payPolicy = 'unpaid';
        const pObj = getPartnersList().find(p => p.id === o.partnerId);
        brState.sharedRefDoc = pObj ? pObj.name : '';
      } else if(o.mode === 'private'){
        brState.mode = 'private';
        brState.payPolicy = 'paid_full';
        brState.sharedRefDoc = 'Self';
      } else {
        const ui = getUi();
        if(ui && ui.regPartnerId){
          brState.mode = 'partner';
          brState.partnerId = ui.regPartnerId;
          brState.payPolicy = 'unpaid';
        } else {
          brState.mode = 'private';
          brState.payPolicy = 'paid_full';
          brState.sharedRefDoc = 'Self';
        }
      }
      if(!Array.isArray(brState.rows) || !brState.rows.length){
        brState.rows = [makeBlankRow(), makeBlankRow(), makeBlankRow(), makeBlankRow()];
      }
      syncControlsUI();
      renderPresetBar();
      renderRows();
      document.getElementById('batchRegModal')?.classList.add('open');
      setTimeout(() => {
        document.querySelector('#brRowsTbody [data-br-field="name"][data-br-idx="0"]')?.focus();
      }, 60);
    }

    function bindUI(){
      document.getElementById('btnQuickBatchReg')?.addEventListener('click', () => openModal({ mode: 'private' }));
      document.getElementById('btnOpenBatchRegFromReg')?.addEventListener('click', () => {
        const ui = getUi();
        openModal(ui && ui.regPartnerId ? { partnerId: ui.regPartnerId } : { mode: 'private' });
      });
      document.getElementById('rhBtnOpenBatchReg')?.addEventListener('click', () => {
        const pid = (typeof root.getActiveL2LPartnerId === 'function' ? root.getActiveL2LPartnerId() : '') || 'AL_RAHMA';
        openModal({ partnerId: pid });
      });

      const modal = document.getElementById('batchRegModal');
      modal?.addEventListener('click', e => {
        if(e.target.id === 'batchRegModal') modal.classList.remove('open');
        if(!e.target.closest('.br-test-search-wrap') && !e.target.closest('.br-preset-search-wrap')){
          hideAllDropdowns();
        }
      });

      document.getElementById('brModeSeg')?.addEventListener('click', e => {
        const btn = e.target.closest('[data-br-mode]');
        if(!btn) return;
        brState.mode = btn.dataset.brMode;
        if(brState.mode === 'partner'){
          brState.payPolicy = 'unpaid';
          const partners = getPartnersList();
          if(!brState.partnerId && partners.length){
            const rh = partners.find(p => p.id === 'AL_RAHMA');
            brState.partnerId = rh ? rh.id : partners[0].id;
          }
          const pObj = partners.find(p => p.id === brState.partnerId);
          brState.sharedRefDoc = pObj ? pObj.name : '';
        } else {
          brState.payPolicy = 'paid_full';
          brState.sharedRefDoc = 'Self';
        }
        syncControlsUI();
        renderPresetBar();
        renderRows();
      });

      document.getElementById('brPartnerSelect')?.addEventListener('change', e => {
        brState.partnerId = e.target.value;
        const pObj = getPartnersList().find(p => p.id === brState.partnerId);
        if(pObj) brState.sharedRefDoc = pObj.name;
        syncControlsUI();
        renderPresetBar();
        renderRows();
      });

      document.getElementById('brPayPolicy')?.addEventListener('change', e => {
        brState.payPolicy = e.target.value;
        syncControlsUI();
        updateSummary();
      });

      document.getElementById('brPayMethod')?.addEventListener('change', e => {
        brState.payMethod = e.target.value;
      });

      document.getElementById('brSharedRefDoc')?.addEventListener('input', e => {
        brState.sharedRefDoc = e.target.value;
      });

      // Preset bar
      document.getElementById('brPresetBundles')?.addEventListener('click', e => {
        const btn = e.target.closest('[data-br-preset-bundle]');
        if(!btn) return;
        const b = getBundlesList().find(x => x.id === btn.dataset.brPresetBundle);
        if(!b) return;
        const allIn = b.codes.every(c => brState.presetCodes.includes(c));
        if(allIn){
          const rmSet = new Set(b.codes);
          brState.presetCodes = brState.presetCodes.filter(c => !rmSet.has(c));
        } else {
          brState.presetCodes = addPickedItemToCodes(brState.presetCodes, { kind: 'bundle', codes: b.codes }, getCatalogMap(), { includeLabCalculatedDeps: true });
        }
        renderPresetBar();
      });

      document.getElementById('brPresetChips')?.addEventListener('click', e => {
        const rm = e.target.closest('[data-br-preset-rm]');
        if(!rm) return;
        const code = rm.dataset.brPresetRm;
        if(rm.dataset.brIsBundle === '1'){
          const b = getBundlesList().find(x => x.id === code);
          if(b){
            const rmSet = new Set(b.codes);
            brState.presetCodes = brState.presetCodes.filter(c => !rmSet.has(c));
          }
        } else {
          brState.presetCodes = brState.presetCodes.filter(c => c !== code);
        }
        renderPresetBar();
      });

      const presetInp = document.getElementById('brPresetSearch');
      const presetDd = document.getElementById('brPresetDd');
      presetInp?.addEventListener('input', () => {
        if(!presetInp.value.trim()){ hideAllDropdowns(); return; }
        renderDd('preset', -1, presetDd, getMatchesForMain(presetInp.value));
      });
      presetInp?.addEventListener('keydown', e => {
        if(e.key === 'ArrowDown' && activeDd.kind === 'preset' && activeDd.matches.length){
          e.preventDefault();
          activeDd.activeIdx = (activeDd.activeIdx + 1) % activeDd.matches.length;
          presetDd?.querySelectorAll('.br-dd-item').forEach((el, i) => el.classList.toggle('active', i === activeDd.activeIdx));
        } else if(e.key === 'ArrowUp' && activeDd.kind === 'preset' && activeDd.matches.length){
          e.preventDefault();
          activeDd.activeIdx = (activeDd.activeIdx - 1 + activeDd.matches.length) % activeDd.matches.length;
          presetDd?.querySelectorAll('.br-dd-item').forEach((el, i) => el.classList.toggle('active', i === activeDd.activeIdx));
        } else if(e.key === 'Enter'){
          e.preventDefault();
          const m = activeDd.kind === 'preset' ? activeDd.matches : getMatchesForMain(presetInp.value);
          if(m[activeDd.activeIdx || 0]){
            activeDd = { kind: 'preset', rowIdx: -1, matches: m, activeIdx: activeDd.activeIdx || 0 };
            pickDd(m[activeDd.activeIdx || 0]);
          }
        } else if(e.key === 'Escape'){
          hideAllDropdowns();
        }
      });
      presetDd?.addEventListener('mousedown', e => {
        const it = e.target.closest('.br-dd-item');
        if(it && activeDd.kind === 'preset'){
          e.preventDefault();
          pickDd(activeDd.matches[parseInt(it.dataset.ddIdx, 10)]);
        }
      });

      document.getElementById('brApplyPresetAllBtn')?.addEventListener('click', () => {
        if(!brState.presetCodes.length) return;
        brState.rows.forEach(r => {
          const set = new Set(r.codes || []);
          brState.presetCodes.forEach(c => set.add(c));
          r.codes = Array.from(set);
          r.invalid = false;
        });
        renderRows();
        if(typeof toast === 'function') toast('✅ تم تطبيق التحاليل المثبتة على كل الصفوف', 'ok');
      });

      // Smart paste panel
      document.getElementById('brTogglePasteBtn')?.addEventListener('click', () => {
        const p = document.getElementById('brPastePanel');
        if(p) p.style.display = p.style.display === 'none' ? 'block' : 'none';
      });
      document.getElementById('brParsePasteBtn')?.addEventListener('click', () => {
        const ta = document.getElementById('brPasteInput');
        const raw = (ta && ta.value || '').trim();
        if(!raw){
          if(typeof toast === 'function') toast('الصق قائمة المرضى أولاً', 'err');
          return;
        }
        const parsed = parseBatchText(raw, getCatalogList(), getBundlesList(), SMART_TEST_ALIASES, { includeLabCalculatedDeps: true });
        if(!parsed.length){
          if(typeof toast === 'function') toast('لم يتم العثور على مرضى في النص', 'err');
          return;
        }
        const keep = brState.rows.filter(r => String(r.name || '').trim() || (r.codes && r.codes.length));
        brState.rows = keep.concat(parsed.map(p => ({ ...p, paid: '', invalid: false })));
        if(ta) ta.value = '';
        renderRows();
        if(typeof toast === 'function') toast(`✨ تم استخراج ${parsed.length} مرضى وإضافتهم للجدول`, 'ok');
      });

      // Row table delegation
      const tbody = document.getElementById('brRowsTbody');
      tbody?.addEventListener('input', e => {
        const inp = e.target.closest('[data-br-field]');
        if(inp){
          const idx = parseInt(inp.dataset.brIdx, 10);
          const f = inp.dataset.brField;
          if(!brState.rows[idx]) return;
          brState.rows[idx][f] = inp.value;
          brState.rows[idx].invalid = false;
          if(f === 'name' && !brState.rows[idx].sexManual){
            const inf = inferSexFromNameOrHint(inp.value, inp.value);
            if(inf !== brState.rows[idx].sex){
              brState.rows[idx].sex = inf;
              const sBtn = tbody.querySelector(`[data-br-sex="${idx}"]`);
              if(sBtn){
                sBtn.className = 'br-sex-btn ' + (inf === 'Female' ? 'is-f' : 'is-m');
                sBtn.textContent = inf === 'Female' ? '♀ أنثى' : '♂ ذكر';
              }
            }
          }
          if(f === 'name' || f === 'phone'){
            const matched = findExistingPatient(brState.rows[idx]);
            const rowTr = inp.closest('tr');
            const nameTd = rowTr ? rowTr.querySelector('.br-col-name') : inp.closest('.br-col-name');
            if(nameTd){
              let tag = nameTd.querySelector('.br-pat-match');
              if(matched){
                if(!tag){ tag = document.createElement('div'); tag.className = 'br-pat-match'; nameTd.appendChild(tag); }
                tag.textContent = `✓ ملف سابق: ${matched.id}`;
              } else if(tag){
                tag.remove();
              }
            }
          }
          updateSummary();
          return;
        }
        const sInp = e.target.closest('[data-br-search]');
        if(sInp){
          const idx = parseInt(sInp.dataset.brSearch, 10);
          const ddEl = tbody.querySelector(`[data-br-dd="${idx}"]`);
          if(!sInp.value.trim()){ hideAllDropdowns(); return; }
          renderDd('row', idx, ddEl, getMatchesForMain(sInp.value));
        }
      });

      tbody?.addEventListener('change', e => {
        const sel = e.target.closest('select[data-br-field]');
        if(!sel) return;
        const idx = parseInt(sel.dataset.brIdx, 10);
        if(brState.rows[idx]) brState.rows[idx][sel.dataset.brField] = sel.value;
      });

      tbody?.addEventListener('keydown', e => {
        const sInp = e.target.closest('[data-br-search]');
        if(!sInp) return;
        const idx = parseInt(sInp.dataset.brSearch, 10);
        const ddEl = tbody.querySelector(`[data-br-dd="${idx}"]`);
        if(e.key === 'ArrowDown' && activeDd.kind === 'row' && activeDd.rowIdx === idx && activeDd.matches.length){
          e.preventDefault();
          activeDd.activeIdx = (activeDd.activeIdx + 1) % activeDd.matches.length;
          ddEl?.querySelectorAll('.br-dd-item').forEach((el, i) => el.classList.toggle('active', i === activeDd.activeIdx));
        } else if(e.key === 'ArrowUp' && activeDd.kind === 'row' && activeDd.rowIdx === idx && activeDd.matches.length){
          e.preventDefault();
          activeDd.activeIdx = (activeDd.activeIdx - 1 + activeDd.matches.length) % activeDd.matches.length;
          ddEl?.querySelectorAll('.br-dd-item').forEach((el, i) => el.classList.toggle('active', i === activeDd.activeIdx));
        } else if(e.key === 'Enter'){
          e.preventDefault();
          if(activeDd.kind !== 'row' || activeDd.rowIdx !== idx){
            const matches = getMatchesForMain(sInp.value);
            if(matches.length) activeDd = { kind: 'row', rowIdx: idx, matches, activeIdx: 0 };
          }
          if(activeDd.matches[activeDd.activeIdx]) pickDd(activeDd.matches[activeDd.activeIdx]);
        } else if(e.key === 'Escape'){
          e.stopPropagation();
          hideAllDropdowns();
        }
      });

      tbody?.addEventListener('mousedown', e => {
        const it = e.target.closest('.br-dd-item');
        if(it && activeDd.kind === 'row'){
          e.preventDefault();
          pickDd(activeDd.matches[parseInt(it.dataset.ddIdx, 10)]);
        }
      });

      tbody?.addEventListener('click', e => {
        const sexBtn = e.target.closest('[data-br-sex]');
        if(sexBtn){
          const idx = parseInt(sexBtn.dataset.brSex, 10);
          if(brState.rows[idx]){
            brState.rows[idx].sex = brState.rows[idx].sex === 'Female' ? 'Male' : 'Female';
            brState.rows[idx].sexManual = true;
            renderRows();
          }
          return;
        }
        const copyBtn = e.target.closest('[data-br-copy]');
        if(copyBtn){
          const idx = parseInt(copyBtn.dataset.brCopy, 10);
          if(idx > 0 && brState.rows[idx] && brState.rows[idx - 1]){
            brState.rows[idx].codes = [...(brState.rows[idx - 1].codes || [])];
            brState.rows[idx].invalid = false;
            renderRows();
          }
          return;
        }
        const rmBtn = e.target.closest('[data-br-rm]');
        if(rmBtn){
          const idx = parseInt(rmBtn.dataset.brRm, 10);
          const code = rmBtn.dataset.brCode;
          if(brState.rows[idx]){
            if(rmBtn.dataset.brIsBundle === '1'){
              const b = getBundlesList().find(x => x.id === code);
              if(b){
                const rmSet = new Set(b.codes);
                brState.rows[idx].codes = brState.rows[idx].codes.filter(c => !rmSet.has(c));
              }
            } else {
              brState.rows[idx].codes = brState.rows[idx].codes.filter(c => c !== code);
            }
            renderRows();
          }
          return;
        }
        const delBtn = e.target.closest('[data-br-del]');
        if(delBtn){
          const idx = parseInt(delBtn.dataset.brDel, 10);
          brState.rows.splice(idx, 1);
          if(!brState.rows.length) brState.rows.push(makeBlankRow());
          renderRows();
        }
      });

      document.getElementById('brAddRowBtn')?.addEventListener('click', () => {
        brState.rows.push(makeBlankRow());
        renderRows();
      });
      document.getElementById('brAdd5RowsBtn')?.addEventListener('click', () => {
        for(let i = 0; i < 5; i++) brState.rows.push(makeBlankRow());
        renderRows();
      });
      document.getElementById('brClearRowsBtn')?.addEventListener('click', () => {
        brState.rows = [makeBlankRow(), makeBlankRow(), makeBlankRow(), makeBlankRow()];
        brState.presetCodes = [];
        renderPresetBar();
        renderRows();
      });

      document.getElementById('brCommitBtn')?.addEventListener('click', () => commitBatch({ openBenchAfter: false }));
      document.getElementById('brCommitBenchBtn')?.addEventListener('click', () => commitBatch({ openBenchAfter: true }));

      document.addEventListener('keydown', e => {
        if(e.key === 'Escape' && document.getElementById('batchRegModal')?.classList.contains('open')){
          document.getElementById('batchRegModal').classList.remove('open');
        }
      });
    }

    root.openBatchRegistration = openModal;
    root.commitBatchRegistration = commitBatch;
    bindUI();
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
