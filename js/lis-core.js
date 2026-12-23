/**
 * AAHL Lab — Main Laboratory Information System Engine (js/lis-core.js)
 * LIS v4.23 · Modular Architecture
 *
 * Sections:
 *   1. Default Master Catalog & Bundles
 *   2. State Management & Clinical Helpers
 *   3. Scalable Firestore Collections Sync Engine & Recovery
 *   4. Sidebar, Visits Queue, Reception & Lab Bench
 *   5. A4 Reports, Receipts, Tube Barcodes & Gemini AI / OCR Scanner
 *   6. Lab-to-Lab Workspace (Blockchain Labs & El-Rahma) + Dynamic Partners
 *   7. Command Control Center, CDSS Error Guard, PWA/IndexedDB & HDD Auto-Backup
 *   8. Dual-Screen Live Sync, Waiting-Room Queue TV, Time-Machine & AES-256 Vault
 */
(function(){
  'use strict';

  /* ==================== DEFAULT MASTER TEST CATALOG ==================== */
  const DEFAULT_CATALOG = Array.isArray(window.AAHL_DEFAULT_CATALOG) ? window.AAHL_DEFAULT_CATALOG : [];

  const BUNDLES = [
    {id:'CBC', name:'CBC 5-Part Diff', sub:'16 parameters + Abs.', price:150, codes:['HB','RBC','HCT','MCV','MCH','MCHC','RDW','PLT','MPV','WBC','NEUT','LYMPH','MONO','EOS','BASO','NRBC']},
    {id:'LFT', name:'Liver Function (LFT)', sub:'ALT, AST, ALP, Bil, Alb, Glob, Ratios', price:360, codes:['ALT','AST','DERITIS','ALP','TBIL','DBIL','IBIL','TP','ALB','GLOB','AGR']},
    {id:'KFT', name:'Kidney Function (KFT)', sub:'Urea, Creat, Uric', price:190, codes:['UREA','CREAT','URIC']},
    {id:'LIPID', name:'Lipid Profile', sub:'Chol, TG, HDL, LDL, VLDL, Non-HDL & Ratios', price:240, codes:['CHOL','TG','HDL','LDL','VLDL','NONHDL','CHOLHDL','LDLHDL','TGHDL']},
    {id:'DIAB', name:'Diabetes Panel', sub:'FBS, PPBS, HbA1c', price:310, codes:['FBS','PPBS','HBA1C']},
    {id:'THY', name:'Thyroid Profile', sub:'TSH, Free T3, Free T4', price:520, codes:['TSH','FT3','FT4']},
    {id:'FERT', name:'Fertility Hormones', sub:'FSH, LH, Estradiol E2', price:600, codes:['FSH','LH','E2']},
    {id:'URINE', name:'Urine Analysis', sub:'Physical + Micro', price:90, codes:['URINE']},
    {id:'STOOL', name:'Stool Analysis', sub:'Macro + Parasites', price:90, codes:['STOOL']},
    {id:'COAG', name:'Coagulation (PT/INR)', sub:'PT, Conc, INR, aPTT', price:210, codes:['PT','PTCON','INR','PTT']},
    {id:'IRON', name:'Iron Profile', sub:'Iron, TIBC, Sat%, Ferritin', price:420, codes:['FE','TIBC','TSAT','FERR']},
    {id:'ELEC', name:'Electrolytes', sub:'Na, K, Ca, IonCa, Mg', price:390, codes:['NA','K','CA','CAION','MG']},
    {id:'CARD', name:'Cardiac Markers', sub:'hs-Troponin I, CK-MB, CK Total', price:500, codes:['TROP','CKMB','CKTOT']},
    {id:'SEMEN', name:'Semen Analysis', sub:'WHO 6th Edition', price:220, codes:['SEMEN']},
    {id:'RENAL_ADV', name:'Renal + eGFR', sub:'Urea, BUN, Creat, eGFR, Uric', price:210, codes:['UREA','BUN','CREAT','BUNCR','EGFR','URIC']},
    {id:'PANCR', name:'Pancreatic Enzymes', sub:'Amylase + Lipase', price:270, codes:['AMY','LIP']},
    {id:'IR', name:'Insulin Resistance', sub:'FBS, Insulin, HOMA-IR', price:300, codes:['FBS','INS','HOMAIR']},
    {id:'PSA_P', name:'Prostate Profile (PSA)', sub:'Total, Free PSA & Ratio', price:420, codes:['PSA','FPSA','FPSAR']},
    {id:'TORCH', name:'TORCH IgG + IgM', sub:'Toxo, Rubella, CMV IgG & IgM', price:950, codes:['TOXO_G','TOXO_M','RUB_G','RUB_M','CMV_G','CMV_M']},
    {id:'ACR_P', name:'Albumin / Creatinine Ratio (ACR)', sub:'Urine Albumin + Urine Creat + ACR (mg Alb/g Creat)', price:220, codes:['MALB','UCREAT','ACR']},
    {id:'UPCR_P', name:'Protein / Creatinine Ratio (UPCR)', sub:'Urine Protein + Urine Creat + UPCR (mg Prot/g Creat)', price:160, codes:['UPROT','UCREAT','UPCR']}
  ,
    {"id": "PREMARITAL", "name": "Pre-Marital & Viral Screen", "sub": "CBC, ABO, HBsAg, HCV, HIV, VDRL, RBS", "codes": ["HB", "RBC", "HCT", "MCV", "MCH", "MCHC", "RDW", "PLT", "MPV", "WBC", "NEUT", "LYMPH", "MONO", "EOS", "BASO", "NRBC", "ABO", "HBSAG", "HCV", "HIV", "VDRL", "RBS"], "price": 650},
    {"id": "HEP_B_P", "name": "Hepatitis B Complete Profile", "sub": "HBsAg, HBeAg, Anti-HBe, Anti-HBc IgM/Total, Anti-HBs", "codes": ["HBSAG", "HBEAG", "HBEAB", "HBC_M", "HBC_T", "HBSAB"], "price": 1150},
    {"id": "ANTIPHOS", "name": "Antiphospholipid Profile", "sub": "Lupus Anticoagulant, ACLA IgG/IgM, B2GP IgG/IgM", "codes": ["LUPUS", "ACLA_G", "ACLA_M", "B2GP_G", "B2GP_M"], "price": 1350},
    {"id": "CELIAC_P", "name": "Celiac Disease Profile", "sub": "Anti-tTG IgA, Anti-tTG IgG, Total IgA", "codes": ["TTG_A", "TTG_G", "IGA_TOT"], "price": 780},
    {"id": "TORCH_FULL", "name": "TORCH Full (+ HSV 1 & 2)", "sub": "Toxo, Rubella, CMV, HSV-1, HSV-2 (IgG & IgM)", "codes": ["TOXO_G", "TOXO_M", "RUB_G", "RUB_M", "CMV_G", "CMV_M", "HSV1_G", "HSV1_M", "HSV2_G", "HSV2_M"], "price": 1600},
    {"id": "VIRAL_4", "name": "Viral & Syphilis 4-Panel", "sub": "HBsAg, HCV, HIV Combo, VDRL", "codes": ["HBSAG", "HCV", "HIV", "VDRL"], "price": 480}
  ];

  const DEPT_REPORT_META = {
    'Hematology': {
      deptTitle: 'HEMATOLOGY DEPARTMENT',
      sub: 'Automated Sysmex 5-Part Differential Hematology • ISO 15189 Quality Standards',
      specimen: 'EDTA Whole Blood',
      secBar: 'COMPLETE BLOOD COUNT (CBC) & 5-PART DIFFERENTIAL',
      notesTitle: 'HEMATOLOGY CLINICAL NOTES',
      unitSig: 'Hematology Unit'
    },
    'Clinical Chemistry': {
      deptTitle: 'CLINICAL CHEMISTRY DEPARTMENT',
      sub: 'Automated Photometry & Enzymatic Kinetic Assays • ISO 15189 Quality Standards',
      specimen: 'Serum',
      secBar: 'CLINICAL CHEMISTRY & METABOLIC PROFILE',
      notesTitle: 'CLINICAL CHEMISTRY NOTES',
      unitSig: 'Clinical Chemistry Unit'
    },
    'Immunology & Hormones': {
      deptTitle: 'ENDOCRINOLOGY & SEROLOGY DEPARTMENT',
      sub: 'Automated Electrochemiluminescence Immunoassay (ECLIA) & Immunoturbidimetry • ISO 15189 Quality Standards',
      specimen: 'Serum',
      secBar: 'HORMONE & SEROLOGY PROFILE',
      notesTitle: 'ENDOCRINOLOGY & SEROLOGY CLINICAL NOTES',
      unitSig: 'Endocrinology & Serology Unit'
    },
    'Clinical Pathology': {
      deptTitle: 'CLINICAL PATHOLOGY DEPARTMENT',
      sub: 'Automated Urinalysis & Microscopic Parasitology • ISO 15189 Quality Standards',
      specimen: 'Urine / Stool',
      secBar: 'CLINICAL PATHOLOGY EXAMINATION',
      notesTitle: 'CLINICAL PATHOLOGY NOTES',
      unitSig: 'Clinical Pathology Unit'
    },
    'Molecular Biology & PCR': {
      deptTitle: 'MOLECULAR BIOLOGY & PCR DEPARTMENT',
      sub: 'Automated Real-Time PCR Amplification & Nucleic Acid Quantification • ISO 15189',
      specimen: 'EDTA Plasma / Swab',
      secBar: 'MOLECULAR BIOLOGY & REAL-TIME PCR',
      notesTitle: 'MOLECULAR BIOLOGY CLINICAL NOTES',
      unitSig: 'Molecular Biology Unit'
    },
    'Microbiology': {
      deptTitle: 'CLINICAL MICROBIOLOGY DEPARTMENT',
      sub: 'Culture, Identification & CLSI Antimicrobial Susceptibility • ISO 15189 Quality Standards',
      specimen: 'Clinical Specimen',
      secBar: 'MICROBIOLOGY CULTURE SUMMARY',
      notesTitle: 'MICROBIOLOGY CLINICAL NOTES',
      unitSig: 'Microbiology Unit'
    }
  };

  const VIEW_META = {
    visits:   {title:'Visits & Queue', sub:'Track daily lab visits, balances, and ready reports'},
    register: {title:'New Visit / Reception', sub:'Register patients, order test panels, and issue pickup receipts'},
    bench:    {title:'Results Entry', sub:'Enter results, customize normal ranges inline or globally, and approve reports'},
    fasttext: {title:'Fast Text Entry', sub:'Paste CBC / Chemistry / Hormone results to auto-fill, calculate, and generate A4 reports in seconds'},
    finance:  {title:'Daily Close & Finance', sub:'Shift collections by payment method, department workload, and balances'},
    micro:    {title:'Microbiology Unit', sub:'Sample Reception, 48h Culture Tracker, 117-Antibiotic AST Editor, Gram Stain & CLSI M100'},
    lab2lab:  {title:'Lab to Lab — Blockchain', sub:'Partner laboratory workflows, custom serological reports & financial claims'},
    ai:       {title:'AI Clinical Assistant', sub:'Smart lab result interpretation & symptom-based test suggestions'},
    homeoutlab:{title:'Home Visits & Outlab', sub:'Manage home blood collection schedules and reference lab outsourcing'},
    qcinv:    {title:'Westgard QC & Inventory', sub:'Daily Levey-Jennings quality control and reagent stock/expiry tracking'},
    patients: {title:'Patients Directory', sub:'Permanent patient profiles and longitudinal lab history'},
    catalog:  {title:'Test Catalog & Ranges', sub:'Add new tests, edit test names, prices, and Male / Female / Child reference ranges'},
    settings: {title:'Settings & Backup', sub:'Lab branding, isolated Firebase cloud path, and JSON backup'}
  };

  const STORAGE_KEY = 'aahl_lis_v2_0_state';
  const DEFAULT_SETTINGS = {
    labName: 'AAHL Lab',
    doctor: 'Dr. Ahmed Saleh',
    phone: '01150045554',
    address: 'Cairo, Egypt • Clinical Pathology & Microbiology Laboratory',
    fbProject: 'aahl-lab',
    fbNamespace: 'lis_labs/aahl-lab-v1',
    cloudSyncMode: 'collections',
    fbApiKey: '',
    ptControl: 12.5,
    ptIsi: 1.0,
    geminiApiKey: ''
  };

  /* ==================== STATE ==================== */
  const DEFAULT_PARTNERS = [
    {"id": "AL_RAHMA", "name": "الرحمة", "priceListName": "PRICE 2026", "phone": "", "prices": {"HB": 0, "RBC": 0, "HCT": 0, "MCV": 0, "MCH": 0, "MCHC": 0, "RDW": 0, "PLT": 0, "MPV": 0, "WBC": 0, "NEUT": 0, "LYMPH": 0, "MONO": 0, "EOS": 0, "BASO": 0, "NRBC": 0, "ESR1": 30, "ABO": 35, "ALT": 20, "AST": 20, "ALP": 20, "TBIL": 20, "DBIL": 20, "IBIL": 0, "TP": 25, "ALB": 20, "AGR": 0, "UREA": 20, "CREAT": 20, "URIC": 20, "FBS": 20, "PPBS": 20, "HBA1C": 40, "CHOL": 20, "TG": 20, "HDL": 35, "LDL": 35, "VLDL": 20, "ASOT": 50, "CRP": 55, "TSH": 40, "FT3": 40, "FT4": 40, "FSH": 50, "LH": 50, "E2": 80, "VITD": 240, "HBSAG": 70, "HCV": 70, "URINE": 20, "STOOL": 25, "PT": 35, "PTCON": 0, "INR": 0, "PTT": 35, "FE": 30, "TIBC": 80, "TSAT": 0, "FERR": 65, "NA": 25, "K": 25, "CA": 20, "CAION": 35, "MG": 30, "TROP": 240, "CKMB": 70, "SEMEN": 60, "GGT": 20, "LDH": 20, "AMY": 45, "LIP": 45, "GLOB": 0, "DERITIS": 0, "BUN": 0, "BUNCR": 0, "EGFR": 70, "MALB": 70, "UCREAT": 20, "ACR": 80, "CACORR": 0, "PHOS": 20, "NONHDL": 0, "CHOLHDL": 0, "INS": 110, "HOMAIR": 130, "DDIM": 130, "ESR2": 30, "RETIC": 50, "PRL": 50, "TEST": 75, "PROG": 50, "BHCG": 120, "AMH": 330, "CORT": 110, "PSA": 100, "FPSA": 100, "FPSAR": 0, "RF": 50, "B12": 200, "ANA": 170, "HPYL": 100, "HIV": 120, "MENTZ": 0, "FIBR": 110, "CL": 35, "HCO3": 100, "AGAP": 270, "OSMOL": 90, "LDLHDL": 0, "TGHDL": 0, "AFP": 100, "CEA": 90, "CA125": 115, "CA153": 115, "CA199": 115, "ATPO": 260, "ATG": 280, "PTH": 135, "DHEAS": 220, "SHBG": 590, "FAI": 270, "FOL": 350, "ZN": 110, "PCT": 600, "ACCP": 240, "CKTOT": 40, "CU": 90, "FTEST": 90, "GH": 120, "OHP17": 250, "CPEP": 120, "C3": 80, "C4": 80, "TOXO_G": 80, "TOXO_M": 80, "RUB_G": 95, "RUB_M": 95, "CMV_G": 90, "CMV_M": 90, "BRUC_G": 220, "BRUC_M": 220, "WIDAL": 60, "G6PD": 120, "MALARIA": 70, "LUPUS": 150, "PROTC": 350, "PROTS": 350, "ATIII": 250, "OCCULT": 50, "UCULT": 100, "BCULT": 220, "SCULT": 120, "PCULT": 130, "MCULT": 105, "SPCULT": 130, "TCULT": 120, "HVSCULT": 120, "SEMCULT": 120, "CSFCULT": 130, "EARCULT": 120, "FUNGCULT": 160, "ZNSTAIN": 40, "GRAMST": 70, "KOHMNT": 80, "INDINK": 60, "UPROT": 55, "UPCR": 70, "PCR_HCV": 250, "PCR_HBV": 250, "PCR_HIV": 650, "PCR_CMV": 800, "PCR_EBV": 600, "PCR_TB": 1800, "PCR_HPV": 2000, "PCR_COVID": 250, "PCR_HPYL": 200, "PCR_CHLAM": 280, "PCR_MTB": 1800, "PCR_JAK2": 650, "PCR_BCR": 4255, "VDRL": 90, "RPR": 70, "TPHA": 175, "HBEAG": 90, "HBEAB": 90, "HBC_M": 90, "HBC_T": 90, "HBSAB": 90, "HAV_M": 85, "HAV_G": 85, "HEV_M": 630, "HSV1_G": 100, "HSV1_M": 100, "HSV2_G": 100, "HSV2_M": 100, "EBV_M": 165, "EBV_G": 165, "WNV_M": 800, "HPYL_AB": 100, "TYPH_M": 390, "TYPH_G": 390, "CHLAM_G": 450, "CHLAM_M": 450, "BILH_AB": 120, "AMOEBA_AB": 250, "FASCIOLA": 275, "HYDATID": 150, "MONOSPOT": 80, "IGE_TOT": 130, "IGG_TOT": 100, "IGM_TOT": 120, "IGA_TOT": 90, "ADS_DNA": 170, "ACLA_G": 190, "ACLA_M": 190, "B2GP_G": 350, "B2GP_M": 350, "CANCA": 300, "PANCA": 300, "AMA": 260, "ASMA": 280, "LKM1": 350, "TTG_A": 300, "TTG_G": 390, "ENA": 2100, "ROSE_W": 60, "TT3": 40, "TT4": 40, "CORT_PM": 110, "ACTH": 150, "IGF1": 550, "CALCIT": 600, "ALDO": 350, "RENIN": 800, "PREG_U": 25, "PREG_S": 45, "INS_PP": 110, "CA724": 575, "HE4": 400, "TG_TM": 220, "BNP": 600, "TROP_T": 250, "BT": 20, "CT": 17, "COOMBS_D": 40, "COOMBS_I": 50, "HB_ELEC": 250, "SICKLE": 90, "OSM_FR": 90, "BLOOD_F": 70, "LE_CELL": 120, "FDP": 200, "FAC8": 500, "FAC9": 500, "HOMOCYS": 350, "RBS": 20, "OGTT_1H": 20, "OGTT_2H": 20, "FRUCT": 90, "AMMONIA": 150, "LACTATE": 110, "URINE_P24": 17, "URINE_CR24": 20, "CR_CLEAR": 40, "URINE_CA24": 20, "URINE_UA24": 30, "URINE_OX24": 630, "URINE_VMA": 380, "PROT_ELEC": 350, "CERULO": 100, "TRANSF": 130, "ADA": 250, "DIGOX": 250, "VALPRO": 150, "CARBAM": 95, "PHENYT": 200, "LITHIUM": 70, "DRUG_SCR": 350, "CANNABIS": 70, "TRAMADOL": 60, "CALPROT": 650, "ROTAVIR": 170, "ADENOV": 80, "RED_SUB": 110, "STONE": 50, "CSF_EX": 120, "ASCITIC": 120, "PLEURAL": 140, "SYNOV": 140, "CRP_HS": 55, "HSV_G": 100, "HSV_M": 100, "PCR_HSV": 1000, "TYPHIDOT": 390}, "bundlePrices": {"CBC": 35, "LFT": 140, "KFT": 60, "LIPID": 120, "DIAB": 80, "FERT": 180, "URINE": 20, "STOOL": 25, "COAG": 70, "IRON": 175, "ELEC": 135, "CARD": 350, "SEMEN": 60, "RENAL_ADV": 130, "PANCR": 90, "IR": 130, "PSA_P": 200, "TORCH": 650, "ACR_P": 80, "UPCR_P": 70, "PREMARITAL": 350, "HEP_B_P": 520, "ANTIPHOS": 1230, "CELIAC_P": 780, "TORCH_FULL": 930, "VIRAL_4": 350}, "priceListVersion": "PRICE_2026_AUDIT_V2", "disabledBundles": ["THY"]}
  ];

  let state = {
    settings: Object.assign({}, DEFAULT_SETTINGS),
    catalog: JSON.parse(JSON.stringify(DEFAULT_CATALOG)),
    patients: [],
    visits: [],
    partners: JSON.parse(JSON.stringify(DEFAULT_PARTNERS)),
    expenses: [],
    doctorRates: {},
    homeVisits: [],
    outlabs: [],
    qcLogs: [],
    reagents: [],
    auditLog: []
  };
  window.state = state;

  let ui = {
    view: 'visits',
    visitFilter: 'all',
    visitSearch: '',
    regEditVisitId: null,
    regPatientId: null,
    regPartnerId: null,
    selectedCodes: new Set(),
    selectedBundles: new Set(),
    benchVisitId: null,
    benchDept: 'ALL',
    editingTestCode: null,
    addCreatedTestToVisitId: null,
    inlineEdit: null, // {visitId, code}
    activeReportVisitId: null,
    kpiExpanded: (function(){ try{ const v=localStorage.getItem('aahl_lis_kpi_expanded'); if(v!==null) return v==='1'; return window.innerWidth >= 768; }catch(e){ return false; } })(),
    hideMoney: (function(){ try{ return localStorage.getItem('aahl_lis_hide_money')==='1'; }catch(e){ return false; } })(),
    visitViewMode: (function(){ try{ return localStorage.getItem('aahl_lis_view_mode') || 'cards'; }catch(e){ return 'cards'; } })(),
    darkMode: (function(){ try{ return localStorage.getItem('aahl_lis_dark')==='1'; }catch(e){ return false; } })(),
    accent: (function(){ try{ return localStorage.getItem('aahl_lis_accent') || 'teal'; }catch(e){ return 'teal'; } })(),
    lang: (function(){ try{ return localStorage.getItem('aahl_lis_lang') || 'en'; }catch(e){ return 'en'; } })(),
    compactMode: (function(){ try{ return localStorage.getItem('aahl_lis_density')==='compact'; }catch(e){ return false; } })(),
    benchZenMode: false,
    activeRole: (function(){ try{ return localStorage.getItem('aahl_lis_role') || 'Admin'; }catch(e){ return 'Admin'; } })(),
    aiTab: 'interpret',
    hoTab: 'home',
    qcTab: 'qc'
  };

  /* ==================== HELPERS ==================== */
  function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function lsSet(k,v){
    try{ localStorage.setItem(k,v); return true; }
    catch(e){
      if(typeof toast === 'function') toast('⚠️ تعذر الحفظ المحلي (مساحة المتصفح ممتلئة) — يرجى تصدير نسخة احتياطية JSON فوراً!', 'err');
      return false;
    }
  }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
  function fmtDate(iso){
    if(!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}) + ', ' + d.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});
  }
  function fmtShortDate(iso){
    if(!iso) return '—';
    return new Date(iso).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});
  }
  function isToday(iso){
    if(!iso) return false;
    const d = new Date(iso), n = new Date();
    return d.getFullYear()===n.getFullYear() && d.getMonth()===n.getMonth() && d.getDate()===n.getDate();
  }
  function toast(msg, type){
    const w = document.getElementById('toastWrap');
    const el = document.createElement('div');
    el.className = 'toast ' + (type||'');
    el.textContent = msg;
    w.appendChild(el);
    setTimeout(()=>{ el.style.opacity='0'; setTimeout(()=>el.remove(), 220); }, 2900);
  }
  function parseRangeStr(s){
    const m = (s||'').split(/[-–]/).map(x=>parseFloat(x.trim()));
    return (m.length===2 && !isNaN(m[0]) && !isNaN(m[1])) ? m : null;
  }

  function getAgeGroup(age, unit){
    const a = Number(age)||0;
    if(unit==='Days' || unit==='Months' || a < 14) return 'C';
    return 'A';
  }
  function getRefKeyForPatient(patient){
    if(getAgeGroup(patient.age, patient.ageUnit)==='C') return 'C';
    return patient.sex==='Female' ? 'F' : 'M';
  }

  // Resolves effective Test Name, Unit, Numeric Ref Array, and Display Ref Text (honoring per-visit override if present!)
  function resolveTestSpec(test, patient, visit){
    const ov = (visit && visit.customOverrides && visit.customOverrides[test.code]) ? visit.customOverrides[test.code] : null;
    const name = (ov && ov.name) ? ov.name : test.name;
    const unit = (ov && ov.unit !== undefined) ? ov.unit : (test.unit || '');
    let refArr = null;
    if(ov && Array.isArray(ov.ref) && ov.ref.length===2){
      refArr = ov.ref;
    }else if(test.ref){
      const k = getRefKeyForPatient(patient);
      refArr = test.ref[k] || test.ref.M || test.ref.F || null;
    }
    const refText = (ov && ov.refText)
      ? ov.refText
      : (test.type==='numeric'
          ? (test.normalText || fmtRef(refArr))
          : (test.normalText || test.normal || '—'));
    const options = (ov && Array.isArray(ov.options) && ov.options.length) ? ov.options : (Array.isArray(test.options) ? test.options : null);
    return { name, unit, refArr, refText, options, isCustom: !!ov };
  }

  function fmtRef(ref){
    if(!ref || ref.length<2) return '—';
    return ref[0] + ' – ' + ref[1];
  }

  function parseClinicalNumericResult(val){
    if(val === undefined || val === null) return null;
    const raw = String(val).trim();
    if(!raw) return null;
    const norm = raw
      .replace(/،/g, ',')
      .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
      .replace(/≤/g, '<=')
      .replace(/≥/g, '>=');
    const m = norm.match(/^\s*(<=|>=|<|>)?\s*([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*$/);
    if(!m) return null;
    const num = parseFloat(m[2].replace(/,/g, ''));
    if(!Number.isFinite(num)) return null;
    return { op: m[1] || '', num };
  }

  const CBC_COLLAPSE_CODES = new Set(['HB','RBC','HCT','MCV','MCH','MCHC','RDW','PLT','MPV','WBC','NEUT','LYMPH','MONO','EOS','BASO','NRBC','MENTZ']);
  function collapseCbcTestDisplay(testCodes, map, opts){
    const codes = Array.isArray(testCodes) ? testCodes : [];
    const useName = !!(opts && opts.useName);
    const maxItems = (opts && opts.maxItems) ? opts.maxItems : 0;
    const sep = (opts && opts.sep !== undefined) ? opts.sep : ', ';
    const cbcBundle = (typeof BUNDLES !== 'undefined' && Array.isArray(BUNDLES)) ? BUNDLES.find(b => b.id === 'CBC') : null;
    const cbcSet = new Set(cbcBundle ? cbcBundle.codes : Array.from(CBC_COLLAPSE_CODES));
    CBC_COLLAPSE_CODES.forEach(c => cbcSet.add(c));
    const cbcHits = codes.filter(c => cbcSet.has(c));
    const hasFullCbc = (cbcBundle && cbcBundle.codes.every(c => codes.includes(c))) || cbcHits.length >= 5;
    const labels = [];
    let cbcInserted = false;
    codes.forEach(c => {
      if(hasFullCbc && cbcSet.has(c)){
        if(!cbcInserted){
          labels.push('CBC');
          cbcInserted = true;
        }
        return;
      }
      const t = map && map[c];
      labels.push(useName ? ((t && t.name) || c) : ((t && t.code) || c));
    });
    if(maxItems > 0 && labels.length > maxItems){
      return labels.slice(0, maxItems).join(sep) + ` (+${labels.length - maxItems})`;
    }
    return labels.join(sep);
  }

  function evalFlag(val, test, patient, visit){
    if(val==='' || val==null || !test) return '';
    if(test.type !== 'numeric'){
      const s = String(val).trim().toLowerCase();
      if(!s || s === 'pending') return '';
      const norm = test.normal ? String(test.normal).trim().toLowerCase() : '';
      if(norm && s === norm) return 'OK';
      // Explicit normal/negative clinical strings (including 'less than 15', '< 15', etc.)
      if(/^(less\s*than\s*15|<\s*15\b|less\s*than\s*10|<\s*10\b|not detected|undetected|negative|non[-\s]?reactive|normal|absent|nil|none|no growth|no pathogenic|سالب|سلبي|طبيعي)/.test(s)){
        return 'OK';
      }
      // Numeric viral load / quantitative value typed inside a PCR / allowFreeInput test
      if(test.allowFreeInput || /^PCR_/.test(test.code||'')){
        const numClean = s.replace(/,/g, '').match(/^([0-9]+(?:\.[0-9]+)?)(?:\s*(?:iu\/ml|copies\/ml|%))?$/i);
        if(numClean){
          const nv = parseFloat(numClean[1]);
          if(!isNaN(nv)) return nv < 15 ? 'OK' : 'HIGH';
        }
      }
      // Borderline / Equivocal / Trace / Weakly Reactive
      if(/(borderline|equivocal|indeterminate|weakly\s*reactive|trace|intermediate|حدي|متوسط)/.test(s)){
        return 'BORDERLINE';
      }
      // Explicit positive / detected / reactive / abnormal / growth
      if(/(detected|positive|reactive|present|abnormal|growth:|high[-\s]?risk|mutant|موجب|إيجابي|ايجابي)/.test(s)){
        return 'ABNORMAL';
      }
      if(norm && s !== norm) return 'ABNORMAL';
      return 'OK';
    }
    const parsed = parseClinicalNumericResult(val);
    if(!parsed) return '';
    const { op, num } = parsed;
    const spec = resolveTestSpec(test, patient, visit);
    if(op === '<' || op === '<='){
      if(test.crit && num <= test.crit[0]) return 'CRIT';
      if(!spec.refArr) return 'OK';
      if(op === '<' ? (num <= spec.refArr[0] && spec.refArr[0] > 0) : (num < spec.refArr[0])) return 'LOW';
      if(num > spec.refArr[1]) return 'OK';
      return 'OK';
    }
    if(op === '>' || op === '>='){
      if(test.crit && num >= test.crit[1]) return 'CRIT';
      if(!spec.refArr) return 'OK';
      if(op === '>' ? num >= spec.refArr[1] : num > spec.refArr[1]) return 'HIGH';
      return 'OK';
    }
    if(test.crit && (num <= test.crit[0] || num >= test.crit[1])) return 'CRIT';
    if(!spec.refArr) return 'OK';
    if(num > spec.refArr[1]) return 'HIGH';
    if(num < spec.refArr[0]) return 'LOW';
    return 'OK';
  }

  function getCatalogMap(){
    const m = {};
    state.catalog.forEach(t => m[t.code]=t);
    return m;
  }

  function getActivePartner(partnerId){
    const pid = partnerId !== undefined ? partnerId : ui.regPartnerId;
    if(!pid) return null;
    return (state.partners||[]).find(p=>p.id===pid) || null;
  }
  function getEffectiveTestPrice(test, partnerId){
    if(!test) return 0;
    const p = getActivePartner(partnerId);
    if(p && p.prices && p.prices[test.code] !== undefined) return Number(p.prices[test.code])||0;
    return Number(test.price)||0;
  }
  function isBundleDisabledForPartner(bundleId, partnerId){
    const p = getActivePartner(partnerId);
    return !!(p && Array.isArray(p.disabledBundles) && p.disabledBundles.includes(bundleId));
  }
  function getEffectiveBundlePrice(bundle, partnerId){
    if(!bundle) return 0;
    const p = getActivePartner(partnerId);
    if(p && p.bundlePrices && p.bundlePrices[bundle.id] !== undefined) return Number(p.bundlePrices[bundle.id])||0;
    return Number(bundle.price)||0;
  }
  function calcVisitSubtotalForPartner(testCodes, partnerId){
    const map = getCatalogMap();
    const codeSet = new Set(testCodes || []);
    const covered = new Set();
    let total = 0;
    // Match multi-test bundles largest-first so panels like CBC/LFT/LIPID use bundle pricing
    const sortedBundles = BUNDLES.filter(b => !isBundleDisabledForPartner(b.id, partnerId)).sort((a,b)=>b.codes.length - a.codes.length);
    sortedBundles.forEach(b=>{
      if(b.codes.length > 0 && b.codes.every(c=>codeSet.has(c) && !covered.has(c))){
        total += getEffectiveBundlePrice(b, partnerId);
        b.codes.forEach(c=>covered.add(c));
      }
    });
    codeSet.forEach(c=>{
      if(!covered.has(c) && map[c]){
        total += getEffectiveTestPrice(map[c], partnerId);
      }
    });
    return total;
  }
  function calcSelectedSubtotal(){
    const map = getCatalogMap();
    const coveredByBundle = new Set();
    let total = 0;
    ui.selectedBundles.forEach(bid=>{
      const b = BUNDLES.find(x=>x.id===bid);
      if(b && b.codes.every(c=>ui.selectedCodes.has(c))){
        total += getEffectiveBundlePrice(b);
        b.codes.forEach(c=>coveredByBundle.add(c));
      }
    });
    ui.selectedCodes.forEach(code=>{
      if(!coveredByBundle.has(code)){
        const t = map[code];
        if(t) total += getEffectiveTestPrice(t);
      }
    });
    return total;
  }

  /* ==================== SEED DEMO DATA ==================== */
  function seedDemoData(){
    const now = Date.now();
    const p1 = {id:'AAHL-1001', name:'أحمد محمود السيد', age:46, ageUnit:'Years', sex:'Male', phone:'01012345678', createdAt:new Date(now-86400000*12).toISOString()};
    const p2 = {id:'AAHL-1002', name:'سارة عبد الرحمن علي', age:29, ageUnit:'Years', sex:'Female', phone:'01198765432', createdAt:new Date(now-86400000*4).toISOString()};
    const p3 = {id:'AAHL-1003', name:'يوسف كريم حسن', age:8, ageUnit:'Years', sex:'Male', phone:'01234567890', createdAt:new Date(now-3600000*3).toISOString()};

    const vPrev = {
      id:'V-2611-01', demo:true, patientId:p1.id, createdAt:new Date(now-86400000*12).toISOString(),
      refDoc:'Dr. Tarek Mansour', branch:'Main Lab', notes:'',
      tests:['FBS','HBA1C','CHOL','TG','HDL','LDL','VLDL'],
      results:{FBS:'148', HBA1C:'7.4', CHOL:'235', TG:'195', HDL:'38', LDL:'158', VLDL:'39'},
      customOverrides:{},
      status:'approved', approvedAt:new Date(now-86400000*11).toISOString(),
      subtotal:550, discount:50, net:500, paid:500, payMethod:'Cash'
    };
    const v1 = {
      id:'V-2612-01', demo:true, patientId:p1.id, createdAt:new Date(now-3600000*5).toISOString(),
      refDoc:'Dr. Tarek Mansour', branch:'Main Lab', notes:'Send PDF via WhatsApp',
      tests:['FBS','PPBS','HBA1C','CHOL','TG','HDL','LDL','VLDL'],
      results:{FBS:'124', PPBS:'162', HBA1C:'6.8', CHOL:'210', TG:'160', HDL:'42', LDL:'136', VLDL:'32'},
      customOverrides:{},
      status:'approved', approvedAt:new Date(now-3600000*2).toISOString(),
      subtotal:550, discount:0, net:550, paid:550, payMethod:'InstaPay'
    };
    const v2 = {
      id:'V-2612-02', demo:true, patientId:p2.id, createdAt:new Date(now-3600000*2).toISOString(),
      refDoc:'Dr. Mona El-Shazly', branch:'Main Lab', notes:'Balance on pickup',
      tests:['HB','RBC','HCT','MCV','MCH','MCHC','RDW','PLT','MPV','WBC','NEUT','LYMPH','MONO','EOS','BASO','NRBC','FSH','LH','E2'],
      results:{
        HB:'12.70', RBC:'4.27', HCT:'36.50', MCV:'85.48', MCH:'29.74', MCHC:'34.79', RDW:'13.1',
        PLT:'164', MPV:'12.5', WBC:'2.80', NEUT:'55.0', LYMPH:'39.0', MONO:'5.0', EOS:'1.0', BASO:'0.0', NRBC:'0.0',
        FSH:'13.60', LH:'15.40', E2:'88.0'
      },
      deptNotes:{
        'Hematology':'• WBC Differential: Leukopenia (WBC: 2.80 × 10³/µL) with mild absolute neutropenia (1.54 × 10³/µL) and mild absolute monocytopenia (0.14 × 10³/µL); clinical correlation is advised.\n• RBC & Platelets: Normal Haemoglobin (12.70 g/dL) and normocytic normochromic red cell indices with mildly elevated MPV (12.5 fL).',
        'Immunology & Hormones':'• Hormonal Profile Assessment: Serum FSH (13.60 mIU/mL), LH (15.40 mIU/mL), and Estradiol E2 (88.0 pg/mL) fall within pre-ovulatory / ovulatory transition reference intervals; correlate with menstrual cycle day.'
      },
      customOverrides:{},
      status:'approved', approvedAt:new Date(now-3600000*1).toISOString(),
      subtotal:750, discount:50, net:700, paid:500, payMethod:'Cash'
    };
    const v3 = {
      id:'V-2612-03', demo:true, patientId:p3.id, createdAt:new Date(now-3600000*1).toISOString(),
      refDoc:'Dr. Khaled Nabil', branch:'Main Lab', notes:'',
      tests:['HB','RBC','HCT','MCV','MCH','MCHC','RDW','PLT','MPV','WBC','NEUT','LYMPH','MONO','EOS','BASO','NRBC','ASOT','ALT'],
      results:{HB:'13.2', RBC:'4.6', HCT:'39.5', MCV:'85.9', MCH:'28.7', MCHC:'33.4', RDW:'12.8', PLT:'310', MPV:'8.8', WBC:'6.4', NEUT:'52', LYMPH:'40', MONO:'5', EOS:'2.5', BASO:'0.5', NRBC:'0.0', ASOT:'59', ALT:'21'},
      deptNotes:{},
      customOverrides:{},
      status:'review', approvedAt:null,
      subtotal:355, discount:0, net:355, paid:355, payMethod:'Cash'
    };

    state.patients = [p1, p2, p3];
    state.visits = [v3, v2, v1, vPrev];
  }


  function approveVisitSafely(v, sourceLabel){
    if(!v) return false;
    const roleSel = document.getElementById('activeRoleSelect') || document.getElementById('userRoleSelect') || document.getElementById('roleSelect');
    const curRole = (roleSel && roleSel.value) || ui.activeRole || (state.settings && state.settings.currentRole) || 'Admin';
    if(String(curRole).toLowerCase() === 'reception'){
      toast('⛔ صلاحية الاستقبال (Reception) لا تسمح باعتماد التقارير — يلزم مراجعة الطبيب/الكيميائي', 'err');
      logAudit('Blocked Approval Attempt (Reception)', v.id);
      return false;
    }
    const map = getCatalogMap();
    const missing = (v.tests || []).filter(c => {
      const t = map[c];
      if(!t) return false;
      const val = v.results && v.results[c];
      if(t.type === 'structured'){
        const hasObj = val && typeof val === 'object' && Object.values(val).some(x => String(x || '').trim() !== '');
        const hasFlat = Array.isArray(t.fields) && t.fields.some(f => String((v.results || {})[c + '__' + f.key] || '').trim() !== '');
        return !hasObj && !hasFlat;
      }
      const extra = v.results && v.results[c + '__num'];
      return (val === undefined || val === null || String(val).trim() === '') && (!extra || String(extra).trim() === '');
    });
    if(missing.length){
      const names = missing.slice(0, 3).map(c => (map[c] && map[c].code) || c).join(', ') + (missing.length > 3 ? ` (+${missing.length - 3})` : '');
      toast(`⛔ لا يمكن الاعتماد — توجد ${missing.length} نتيجة ناقصة (${names})`, 'err');
      ui.benchVisitId = v.id;
      switchView('bench');
      return false;
    }
    const chk = validateClinicalLogic(v);
    if(chk.errors.length){
      toast(`⛔ Blocked (${v.id}): ${chk.errors[0].msg}`, 'err');
      ui.benchVisitId = v.id;
      switchView('bench');
      return false;
    }
    v.status = 'approved';
    v.approvedAt = new Date().toISOString();
    v.updatedAt = v.approvedAt;
    v.approvedBy = (state.settings && state.settings.doctor) || curRole || 'Doctor';
    v.reportVersion = (Number(v.reportVersion) || 0) + 1;
    if(typeof ensureVisitVerifyToken === 'function') ensureVisitVerifyToken(v);
    if(typeof deductReagentsForVisit === 'function') deductReagentsForVisit(v);
    saveState();
    logAudit(sourceLabel || 'Report Approved', `${v.id} (v${v.reportVersion} by ${v.approvedBy})`);
    if(typeof publishVisitVerificationToCloud === 'function') publishVisitVerificationToCloud(v);
    if(v.partnerId || (typeof window.isElrahmaVisit === 'function' && window.isElrahmaVisit(v))){
      const pid = v.partnerId || 'AL_RAHMA';
      if(typeof window.partnerPushToFirebase === 'function') window.partnerPushToFirebase(pid, true, true);
      else if(typeof window.rhPushToFirebase === 'function') window.rhPushToFirebase(true, true);
    }
    renderAll();
    toast(`✅ تم اعتماد التقرير ${v.id} (إصدار v${v.reportVersion}) بنجاح!`, 'ok');
    return true;
  }

  /* ==================== LIS v4.36: BATCH AUTO-VERIFY (#4), DEPT 1-CLICK NORMAL (#5), CLINICAL NOTE SNIPPETS (#7) ==================== */
  function isVisitEligibleForBatchAutoVerify(v, map){
    if(!v || v.status === 'approved' || !Array.isArray(v.tests) || !v.tests.length) return false;
    const p = getPatient(v.patientId);
    for(const c of v.tests){
      const t = map[c];
      if(!t) continue;
      const val = v.results && v.results[c];
      if(t.type === 'structured'){
        const hasObj = val && typeof val === 'object' && Object.values(val).some(x => String(x || '').trim() !== '');
        if(!hasObj) return false;
        // Check structured fields for any obvious abnormal flag
        if(Array.isArray(t.fields)){
          for(const f of t.fields){
            if(f.isComment) continue;
            const fv = val[f.k];
            if(!fv || fv === 'Not Done') continue;
            const s = String(fv).trim();
            if(f.def && s === String(f.def).trim()) continue;
            const low = s.toLowerCase();
            if(/(positive|present|\+|\+\+|\+\+\+|high|abnormal|bacteria|yeast|trichomonas|ova|cyst|trophozoite|blood|mucus|ketone|glucose|protein|nitrite|leukocyte|bilirubin|casts|crystals|pus|rbc)/i.test(low) && !/^(nil|absent|negative|normal|none|0-1|0-2|0-3|few|rare|trace)/i.test(low)){
              return false;
            }
          }
        }
        continue;
      }
      const extra = v.results && v.results[c + '__num'];
      if((val === undefined || val === null || String(val).trim() === '') && (!extra || String(extra).trim() === '')) return false;
      const fl = evalFlag(val, t, p, v);
      if(fl !== 'OK') return false;
    }
    const chk = validateClinicalLogic(v);
    if(chk.errors.length || chk.warnings.length) return false;
    return true;
  }

  function getEligibleNormalVisitsForAutoVerify(map){
    const m = map || getCatalogMap();
    return (state.visits || []).filter(v => isVisitEligibleForBatchAutoVerify(v, m));
  }

  function updateBatchApproveNormalButton(map){
    const btn = document.getElementById('btnBatchApproveNormal');
    if(!btn) return;
    const roleSel = document.getElementById('activeRoleSelect');
    const curRole = (roleSel && roleSel.value) || ui.activeRole || 'Admin';
    if(String(curRole).toLowerCase() === 'reception'){
      btn.style.display = 'none';
      return;
    }
    const eligible = getEligibleNormalVisitsForAutoVerify(map);
    const cntEl = document.getElementById('batchNormalCnt');
    const lblEl = btn.querySelector('.bv-lbl');
    if(cntEl) cntEl.textContent = eligible.length;
    if(lblEl) lblEl.textContent = tUI('Auto-Verify Normal', 'اعتماد السليم');
    btn.style.display = eligible.length > 0 ? 'inline-flex' : 'none';
  }

  function batchApproveNormalVisits(){
    const roleSel = document.getElementById('activeRoleSelect');
    const curRole = (roleSel && roleSel.value) || ui.activeRole || (state.settings && state.settings.currentRole) || 'Admin';
    if(String(curRole).toLowerCase() === 'reception'){
      toast('⛔ صلاحية الاستقبال (Reception) لا تسمح باعتماد التقارير — يلزم مراجعة الطبيب/الكيميائي', 'err');
      logAudit('Blocked Batch Approval (Reception)', '');
      return;
    }
    const map = getCatalogMap();
    const eligible = getEligibleNormalVisitsForAutoVerify(map);
    if(!eligible.length){
      toast(tUI('No unapproved 100%-complete & normal visits right now', 'لا توجد حالات غير معتمدة مكتملة وسليمة 100% حالياً'), 'warn');
      return;
    }
    const previewNames = eligible.slice(0, 8).map(v => `• ${getPatient(v.patientId).name} (${v.id})`).join('\n')
      + (eligible.length > 8 ? `\n... +${eligible.length - 8} أخرى` : '');
    if(!confirm(`✅ تأكيد الاعتماد الجماعي لـ ${eligible.length} حالة مكتملة وسليمة 100% (بدون أي نتائج غير طبيعية أو حرجة)؟\n\n${previewNames}`)) return;

    const nowIso = new Date().toISOString();
    const approver = (state.settings && state.settings.doctor) || curRole || 'Doctor';
    const partnerIdsToSync = new Set();
    eligible.forEach(v => {
      v.status = 'approved';
      v.approvedAt = nowIso;
      v.updatedAt = nowIso;
      v.approvedBy = approver;
      v.reportVersion = (Number(v.reportVersion) || 0) + 1;
      if(typeof ensureVisitVerifyToken === 'function') ensureVisitVerifyToken(v);
      if(typeof deductReagentsForVisit === 'function') deductReagentsForVisit(v);
      if(typeof publishVisitVerificationToCloud === 'function') publishVisitVerificationToCloud(v);
      if(v.partnerId || (typeof window.isElrahmaVisit === 'function' && window.isElrahmaVisit(v))){
        partnerIdsToSync.add(v.partnerId || 'AL_RAHMA');
      }
    });
    saveState();
    logAudit('Batch Auto-Verify Normal', `${eligible.length} visits approved by ${approver}`);
    partnerIdsToSync.forEach(pid => {
      if(typeof window.partnerPushToFirebase === 'function') window.partnerPushToFirebase(pid, true, true);
      else if(pid === 'AL_RAHMA' && typeof window.rhPushToFirebase === 'function') window.rhPushToFirebase(true, true);
    });
    renderAll();
    toast(`✅ تم اعتماد ${eligible.length} حالة مكتملة وسليمة بنجاح!`, 'ok');
  }

  function getDefaultNormalForQualTest(t, spec){
    if(!t || t.type === 'numeric' || t.type === 'structured') return '';
    if(t.normal && String(t.normal).trim()) return String(t.normal).trim();
    const opts = (spec && Array.isArray(spec.options) && spec.options.length) ? spec.options : (Array.isArray(t.options) ? t.options : []);
    const hit = opts.find(o => /^(negative|non[-\s]?reactive|not\s*detected|undetected|normal|absent|nil|none|no\s*growth|no\s*pathogenic|سالب|سلبي|طبيعي)/i.test(String(o || '').trim()));
    return hit ? String(hit).trim() : '';
  }

  function fillDepartmentNormalTests(visit, dept){
    if(!visit) return;
    const patient = getPatient(visit.patientId);
    const map = getCatalogMap();
    const deptTests = (visit.tests || []).map(c => map[c]).filter(t => t && t.dept === dept);
    const fillable = [];
    deptTests.forEach(t => {
      if(t.type === 'structured' && Array.isArray(t.fields)){
        const cur = visit.results && visit.results[t.code];
        const isEmpty = !(cur && typeof cur === 'object' && Object.values(cur).some(x => String(x || '').trim() !== ''));
        fillable.push({ t, kind: 'structured', isEmpty });
      }else if(t.type !== 'numeric'){
        const spec = resolveTestSpec(t, patient, visit);
        const defVal = getDefaultNormalForQualTest(t, spec);
        if(defVal){
          const cur = visit.results && visit.results[t.code];
          const isEmpty = (cur === undefined || cur === null || String(cur).trim() === '');
          fillable.push({ t, kind: 'qual', defVal, isEmpty });
        }
      }
    });
    if(!fillable.length) return;
    const emptyItems = fillable.filter(x => x.isEmpty);
    let targets = emptyItems;
    if(!targets.length){
      if(!confirm(`جميع تحاليل قسم «${dept}» مملوءة بالفعل (${fillable.length}) — هل تريد إعادة تعيينها كلها إلى سلبي / طبيعي؟`)) return;
      targets = fillable;
    }
    targets.forEach(item => {
      if(item.kind === 'structured'){
        const obj = {};
        item.t.fields.forEach(f => { obj[f.k] = f.def || ''; });
        visit.results[item.t.code] = obj;
      }else{
        visit.results[item.t.code] = item.defVal;
      }
    });
    if(visit.status === 'pending') visit.status = 'review';
    visit.updatedAt = new Date().toISOString();
    saveState();
    renderBench();
    scheduleBenchLivePreview();
    toast(`⚡ تم تعبئة ${targets.length} تحليل في «${dept}» بالقيمة الطبيعية/السلبية`, 'ok');
  }

  const DEFAULT_CLINICAL_NOTE_SNIPPETS = [
    { lbl: 'Correlate clinically', txt: 'Please correlate clinically with patient history and physical findings.' },
    { lbl: 'Follow-up 3m', txt: 'Follow-up testing is recommended after 3 months.' },
    { lbl: 'Fasting confirmed', txt: 'Fasting sample confirmed.' },
    { lbl: 'Repeat verified', txt: 'Result verified by repeat analysis.' },
    { lbl: 'Hemolyzed', txt: 'Slightly hemolyzed sample — interpret with clinical caution.' },
    { lbl: 'Lipemic', txt: 'Slightly lipemic sample — repeat fasting if clinically indicated.' }
  ];

  function getCustomClinicalNoteSnippets(){
    const arr = (state.settings && Array.isArray(state.settings.customNoteSnippets)) ? state.settings.customNoteSnippets : [];
    return arr.filter(s => typeof s === 'string' && s.trim());
  }

  function buildNoteSnippetsBarHTML(dept){
    const custom = getCustomClinicalNoteSnippets();
    const builtInHtml = DEFAULT_CLINICAL_NOTE_SNIPPETS.map(s =>
      `<button type="button" class="note-snip-chip" data-note-snippet="${esc(s.txt)}" data-snippet-dept="${esc(dept)}" title="${esc(s.txt)}">+ ${esc(s.lbl)}</button>`
    ).join('');
    const customHtml = custom.map((txt, idx) => {
      const shortLbl = txt.length > 26 ? (txt.slice(0, 26) + '…') : txt;
      return `<span class="note-snip-custom-wrap">
        <button type="button" class="note-snip-chip custom" data-note-snippet="${esc(txt)}" data-snippet-dept="${esc(dept)}" title="${esc(txt)}">★ ${esc(shortLbl)}</button>
        <button type="button" class="note-snip-del" data-del-snippet-idx="${idx}" title="حذف الجملة المحفوظة">&times;</button>
      </span>`;
    }).join('');
    return `<div class="note-snippets-bar no-print">
      <span class="note-snip-title">📝 ${tUI('Quick Notes:','جُمل جاهزة:')}</span>
      ${builtInHtml}
      ${customHtml}
      <button type="button" class="note-snip-add" data-add-snippet="1" title="${tUI('Save your own recurring clinical note','احفظ جملة طبية خاصة بك لتظهر دائماً')}">+ ${tUI('New Macro','جملة جديدة')}</button>
    </div>`;
  }

  function loadState(){
    let loadedFromStorage = false;
    const raw = lsGet(STORAGE_KEY);
    if(raw){
      try{
        const parsed = JSON.parse(raw);
        if(parsed && Array.isArray(parsed.visits)){
          state.settings = Object.assign({}, DEFAULT_SETTINGS, parsed.settings||{});
          state.catalog = (parsed.catalog && parsed.catalog.length) ? parsed.catalog : JSON.parse(JSON.stringify(DEFAULT_CATALOG));
          const existingCodes = new Set(state.catalog.map(t=>t.code));
          DEFAULT_CATALOG.forEach(dt=>{ if(!existingCodes.has(dt.code)) state.catalog.push(JSON.parse(JSON.stringify(dt))); });
          let needSaveAfterLoad = false;
          if(state.settings.priceListVersion !== 'RETAIL_PLUS_L2L_2026'){
            const defPriceMap = {};
            DEFAULT_CATALOG.forEach(dt=>{ defPriceMap[dt.code] = dt.price; });
            state.catalog.forEach(t=>{ if(defPriceMap[t.code] !== undefined) t.price = defPriceMap[t.code]; });
            state.settings.priceListVersion = 'RETAIL_PLUS_L2L_2026';
            needSaveAfterLoad = true;
          }
          // Sync updated URINE structured options & PT formulas into saved catalog
          const defUrine = DEFAULT_CATALOG.find(x=>x.code==='URINE');
          const curUrine = state.catalog.find(x=>x.code==='URINE');
          if(defUrine && curUrine) curUrine.fields = JSON.parse(JSON.stringify(defUrine.fields));
          const curPtcon = state.catalog.find(x=>x.code==='PTCON');
          if(curPtcon) curPtcon.formula = 'PTCON';
          const curInr = state.catalog.find(x=>x.code==='INR');
          if(curInr) curInr.formula = 'INR';
          state.patients = parsed.patients || [];
          state.visits = parsed.visits || [];
          state.partners = (parsed.partners && parsed.partners.length) ? parsed.partners : JSON.parse(JSON.stringify(DEFAULT_PARTNERS));
          state.expenses = parsed.expenses || [];
          state.doctorRates = parsed.doctorRates || {};
          state.homeVisits = parsed.homeVisits || [];
          state.outlabs = parsed.outlabs || [];
          state.qcLogs = parsed.qcLogs || [];
          state.reagents = parsed.reagents || [];
          state.auditLog = parsed.auditLog || [];
          loadedFromStorage = true;
          if(!state.settings.geminiApiKey){ try{ const lk = localStorage.getItem('aahl_gemini_key_local'); if(lk) state.settings.geminiApiKey = lk; }catch(e){} }
          if(needSaveAfterLoad) lsSet(STORAGE_KEY, JSON.stringify(state));
        }
      }catch(e){}
    }
    if(!loadedFromStorage){
      seedDemoData();
      saveState();
    }
    if(state && Array.isArray(state.visits)){
      state.visits.forEach(v => {
        if(!v || typeof v !== 'object') return;
        const resolvedNet = Number(v.net ?? v.netTotal ?? v.total ?? v.subtotal ?? 0) || 0;
        if(v.net === undefined || v.net === null || Number.isNaN(Number(v.net))) v.net = resolvedNet;
        if(v.subtotal === undefined || v.subtotal === null) v.subtotal = resolvedNet;
        if(v.paid === undefined || v.paid === null || Number.isNaN(Number(v.paid))) v.paid = 0;
      });
    }

    // Sync newly added DEFAULT_CATALOG items (Cultures, Stains, PCR, UPCR) & ACR formula metadata into saved catalog
    if(state && Array.isArray(state.catalog)){
      const _seenCat = new Set();
      state.catalog = state.catalog.filter(t => {
        if(!t || !t.code || _seenCat.has(t.code)) return false;
        _seenCat.add(t.code);
        return true;
      });
      const byC = new Map(state.catalog.map(t => [t.code, t]));
      DEFAULT_CATALOG.forEach(dt => {
        if(!byC.has(dt.code)){
          state.catalog.push(JSON.parse(JSON.stringify(dt)));
        }else{
          const ex = byC.get(dt.code);
          if(dt.formula) ex.formula = dt.formula;
          if(dt.requires) ex.requires = dt.requires.slice();
          if(dt.code === 'ACR'){ ex.unit = dt.unit; ex.method = dt.method; ex.normalText = dt.normalText; }
          if(dt.code === 'MALB' || dt.code === 'UCREAT'){ ex.name = dt.name; ex.unit = dt.unit; }
        }
      });
    }

    // Unify AL_RAHMA partner display name to "الرحمة" and merge missing PRICE 2026 defaults without overwriting user edits
    if(state && Array.isArray(state.partners)){
      const defRh = DEFAULT_PARTNERS.find(p => p.id === 'AL_RAHMA');
      let curRh = state.partners.find(p => p.id === 'AL_RAHMA');
      if(!curRh && defRh){
        state.partners.unshift(JSON.parse(JSON.stringify(defRh)));
      }else if(curRh && defRh){
        curRh.name = 'الرحمة';
        curRh.priceListName = 'PRICE 2026';
        if(curRh.priceListVersion !== 'PRICE_2026_AUDIT_V2'){
          curRh.prices = Object.assign({}, curRh.prices || {}, defRh.prices || {});
          curRh.bundlePrices = Object.assign({}, curRh.bundlePrices || {}, defRh.bundlePrices || {});
          delete curRh.bundlePrices.THY;
          curRh.disabledBundles = ['THY'];
          curRh.priceListVersion = 'PRICE_2026_AUDIT_V2';
        }else{
          curRh.prices = Object.assign({}, defRh.prices || {}, curRh.prices || {});
          curRh.bundlePrices = Object.assign({}, defRh.bundlePrices || {}, curRh.bundlePrices || {});
          if(!Array.isArray(curRh.disabledBundles)) curRh.disabledBundles = ['THY'];
        }
      }
    }
    if(state && Array.isArray(state.visits)){
      state.visits.forEach(v => {
        if(v && v.partnerId === 'AL_RAHMA' && v.partnerName && /معمل الرحمة|Al-Rahma/i.test(v.partnerName)){
          v.partnerName = 'الرحمة';
        }
      });
    }
  }

  let mainCloudSyncTimer = null;
  let mainCloudPullDone = false;

  function saveState(skipCloudPush){
    const _serialized = JSON.stringify(state);
    try{ lsSet(STORAGE_KEY, _serialized); }catch(_lsErr){}
    if(typeof window.aahlIdbPutState === 'function'){
      window.aahlIdbPutState(_serialized);
    }
    if(typeof window.aahlBroadcastStateSync === 'function'){
      window.aahlBroadcastStateSync();
    }
    if(typeof window.updateL2LBadges === 'function') try{ window.updateL2LBadges(); }catch(e){}
    if(typeof window.rhScheduleAutoSync === 'function') try{ window.rhScheduleAutoSync(); }catch(e){}
    if(!skipCloudPush && mainCloudPullDone){
      if(!navigator.onLine){
        try{ lsSet('aahl_pending_cloud_sync', '1'); }catch(_){}
        const _lbl = document.getElementById('cloudLabel');
        if(_lbl) _lbl.textContent = 'Offline · Pending Sync';
      }else{
        scheduleMainCloudSync();
      }
    }
  }

  function scheduleMainCloudSync(){
    if(mainCloudSyncTimer) clearTimeout(mainCloudSyncTimer);
    mainCloudSyncTimer = setTimeout(()=>{
      syncWithFirebase(true, false);
    }, 2500);
  }

  /* ==================== PHASE 2: SCALABLE COLLECTIONS SYNC ENGINE (Auth loaded via js/cloud-auth.js) ==================== */
  const AAHL_COL_SYNC_MAP_LS = 'aahl_col_synced_map_v1';
  const AAHL_COL_LAST_PULL_LS = 'aahl_col_last_pull_ts_v1';
  const AAHL_FIRESTORE_RULES_TEXT = window.AAHL_FIRESTORE_RULES_TEXT || '';

  function getCloudBaseDocUrl(){
    const proj = (state.settings && state.settings.fbProject ? state.settings.fbProject : 'aahl-lab').trim() || 'aahl-lab';
    const ns = (state.settings && state.settings.fbNamespace ? state.settings.fbNamespace : 'lis_labs/aahl-lab-v1').trim().replace(/^\/+|\/+$/g,'') || 'lis_labs/aahl-lab-v1';
    return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(proj)}/databases/(default)/documents/${ns}`;
  }

  function isCollectionsModeEnabled(){
    return !state.settings || state.settings.cloudSyncMode !== 'legacy';
  }

  const sanitizeFirestoreDocId = window.sanitizeFirestoreDocId;
  const recordSyncSignature = window.recordSyncSignature;

  function loadColSyncedMap(){
    try{ return JSON.parse(localStorage.getItem(AAHL_COL_SYNC_MAP_LS) || '{}') || {}; }catch(_){ return {}; }
  }
  function saveColSyncedMap(m){
    try{ localStorage.setItem(AAHL_COL_SYNC_MAP_LS, JSON.stringify(m || {})); }catch(_){}
  }
  function getLastColPullTs(){
    try{ return (localStorage.getItem(AAHL_COL_LAST_PULL_LS) || '').trim(); }catch(_){ return ''; }
  }
  function setLastColPullTs(iso){
    try{
      if(iso) localStorage.setItem(AAHL_COL_LAST_PULL_LS, iso);
      else localStorage.removeItem(AAHL_COL_LAST_PULL_LS);
    }catch(_){}
  }

  async function deleteVisitFromFirebaseCloud(visitId){
    if(!visitId || !isCollectionsModeEnabled()) return false;
    try{
      const docId = sanitizeFirestoreDocId(visitId);
      const url = getCloudBaseDocUrl() + '/visits/' + encodeURIComponent(docId);
      const res = await fetch(url, { method: 'DELETE' });
      const syncMap = loadColSyncedMap();
      delete syncMap['v:' + visitId];
      saveColSyncedMap(syncMap);
      return res.ok || res.status === 404;
    }catch(_){ return false; }
  }

  async function fetchFirestoreCollectionSince(colName, sinceIso){
    const url = getCloudBaseDocUrl() + ':runQuery';
    const body = {
      structuredQuery: {
        from: [{ collectionId: colName }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'updatedAt' },
            op: 'GREATER_THAN_OR_EQUAL',
            value: { stringValue: sinceIso }
          }
        },
        limit: 500
      }
    };
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if(!res.ok) return { ok: false, status: res.status, items: [] };
    const rows = await res.json();
    const out = [];
    if(Array.isArray(rows)){
      for(const row of rows){
        const d = row && row.document;
        const raw = d && d.fields && d.fields.dataJson && d.fields.dataJson.stringValue;
        if(raw){
          try{ out.push(JSON.parse(raw)); }catch(_){}
        }
      }
    }
    return { ok: true, items: out, incremental: true, capped: out.length >= 500 };
  }

  async function fetchFirestoreCollectionAll(colName){
    const base = getCloudBaseDocUrl() + '/' + colName;
    const out = [];
    let pageToken = '';
    let pages = 0;
    do{
      const url = `${base}?pageSize=300${pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''}&t=${Date.now()}`;
      const res = await fetch(url, { cache: 'no-store' });
      if(!res.ok){
        if(res.status === 404) return { ok: true, items: [] };
        return { ok: false, status: res.status, items: out };
      }
      const data = await res.json();
      const docs = Array.isArray(data.documents) ? data.documents : [];
      for(const d of docs){
        const raw = d && d.fields && d.fields.dataJson && d.fields.dataJson.stringValue;
        if(raw){
          try{ out.push(JSON.parse(raw)); }catch(_){}
        }
      }
      pageToken = data.nextPageToken || '';
      pages++;
    }while(pageToken && pages < 50);
    return { ok: true, items: out, incremental: false };
  }

  async function pullCollectionsFromFirebase(forceFull){
    const base = getCloudBaseDocUrl();
    const lastPull = getLastColPullTs();
    const canIncremental = !forceFull && !!lastPull && (countRealVisits(state.visits) > 0 || (state.patients || []).length > 3);
    const sinceIso = canIncremental ? new Date(Math.max(0, (Date.parse(lastPull) || Date.now()) - 90000)).toISOString() : '';

    async function fetchSmart(colName){
      if(canIncremental && sinceIso){
        const inc = await fetchFirestoreCollectionSince(colName, sinceIso).catch(() => ({ ok: false, items: [] }));
        if(inc.ok && !inc.capped) return inc;
      }
      return fetchFirestoreCollectionAll(colName).catch(() => ({ ok: false, items: [] }));
    }

    const pullStartedAt = new Date().toISOString();
    const [cfgRes, patRes, visRes] = await Promise.all([
      fetch(base + '/meta/config?t=' + Date.now(), { cache: 'no-store' }).catch(() => null),
      fetchSmart('patients'),
      fetchSmart('visits')
    ]);
    let cfgData = {};
    let cfgReached = false;
    if(cfgRes && cfgRes.ok){
      cfgReached = true;
      try{
        const doc = await cfgRes.json();
        const raw = doc && doc.fields && doc.fields.dataJson && doc.fields.dataJson.stringValue;
        if(raw) cfgData = JSON.parse(raw) || {};
      }catch(_){}
    }
    const hasCollectionData = (visRes.ok && visRes.items.length > 0) || (patRes.ok && patRes.items.length > 0) || cfgReached;
    if(!hasCollectionData) return { reached: false, hasData: false, cloudData: null };
    if(patRes.ok && visRes.ok){
      setLastColPullTs(pullStartedAt);
    }
    const cloudData = Object.assign({}, cfgData, {
      patients: patRes.ok ? patRes.items : [],
      visits: visRes.ok ? visRes.items : []
    });
    // Seed synced map with pulled records so we don't immediately re-upload unchanged docs
    const syncMap = loadColSyncedMap();
    cloudData.patients.forEach(p => { if(p && p.id) syncMap['p:' + p.id] = recordSyncSignature(p); });
    cloudData.visits.forEach(v => { if(v && v.id) syncMap['v:' + v.id] = recordSyncSignature(v); });
    saveColSyncedMap(syncMap);
    return {
      reached: true,
      hasData: (cloudData.visits.length > 0 || cloudData.patients.length > 0 || cfgReached),
      incremental: !!(patRes.incremental && visRes.incremental),
      fullyMigrated: Boolean(cfgData && cfgData.collectionsMigratedAt),
      cloudData
    };
  }

  function getCustomCatalogTests(){
    const defCodes = new Set((DEFAULT_CATALOG || []).map(t => t && t.code).filter(Boolean));
    return (state.catalog || []).filter(t => t && t.code && !defCodes.has(t.code));
  }

  async function patchDocBatch(tasks, concurrency, onProgress){
    let done = 0;
    let failed = 0;
    const total = tasks.length;
    let idx = 0;
    async function worker(){
      while(idx < total){
        const cur = tasks[idx++];
        try{
          const r = await fetch(cur.url, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: cur.body
          });
          if(!r.ok) failed++;
          else if(cur.onOk) cur.onOk();
        }catch(_){
          failed++;
        }
        done++;
        if(onProgress) onProgress(done, total, failed);
      }
    }
    const workers = [];
    for(let i = 0; i < Math.min(concurrency, total || 1); i++) workers.push(worker());
    await Promise.all(workers);
    return { total, done, failed };
  }

  async function pushCollectionsToFirebase(forceAll, onProgress){
    const base = getCloudBaseDocUrl();
    const syncMap = forceAll ? {} : loadColSyncedMap();
    const tasks = [];

    // 1. Lightweight meta/config document (no visits/patients bloat!)
    const cfgPayload = {
      deletedVisitIds: Array.isArray(state.deletedVisitIds) ? state.deletedVisitIds.slice(-500) : [],
      partners: state.partners,
      expenses: state.expenses,
      doctorRates: state.doctorRates,
      homeVisits: state.homeVisits,
      outlabs: state.outlabs,
      qcLogs: state.qcLogs,
      qcControls: state.qcControls || [],
      catalogOverrides: state.catalogOverrides || {},
      customCatalogTests: getCustomCatalogTests(),
      customFormulas: state.customFormulas || {},
      reagents: state.reagents,
      auditLog: Array.isArray(state.auditLog) ? state.auditLog.slice(-500) : [],
      settings: Object.assign({}, state.settings, { geminiKey: '', geminiApiKey: '', fbApiKey: '' }),
      collectionsMigratedAt: forceAll ? new Date().toISOString() : ((state.settings && state.settings.collectionsMigratedAt) || '')
    };
    const cfgSig = recordSyncSignature(cfgPayload);
    if(forceAll || syncMap['meta:config'] !== cfgSig){
      tasks.push({
        url: base + '/meta/config',
        body: JSON.stringify({
          fields: {
            updatedAt: { stringValue: new Date().toISOString() },
            app: { stringValue: 'AAHL_LIS_v4_21' },
            realVisitCount: { integerValue: String(countRealVisits(state.visits)) },
            dataJson: { stringValue: JSON.stringify(cfgPayload) }
          }
        }),
        onOk: () => { syncMap['meta:config'] = cfgSig; }
      });
    }

    // 2. Delta Patients
    (state.patients || []).forEach(p => {
      if(!p || !p.id) return;
      const sig = recordSyncSignature(p);
      if(!forceAll && syncMap['p:' + p.id] === sig) return;
      const docId = sanitizeFirestoreDocId(p.id);
      tasks.push({
        url: base + '/patients/' + encodeURIComponent(docId),
        body: JSON.stringify({
          fields: {
            id: { stringValue: String(p.id) },
            name: { stringValue: String(p.name || '') },
            updatedAt: { stringValue: String(p.updatedAt || new Date().toISOString()) },
            dataJson: { stringValue: JSON.stringify(p) }
          }
        }),
        onOk: () => { syncMap['p:' + p.id] = sig; }
      });
    });

    // 3. Delta Visits (skip demo visits if real visits exist)
    const hasReal = countRealVisits(state.visits) > 0;
    (state.visits || []).forEach(v => {
      if(!v || !v.id) return;
      if(hasReal && v.demo) return;
      const sig = recordSyncSignature(v);
      if(!forceAll && syncMap['v:' + v.id] === sig) return;
      const docId = sanitizeFirestoreDocId(v.id);
      tasks.push({
        url: base + '/visits/' + encodeURIComponent(docId),
        body: JSON.stringify({
          fields: {
            id: { stringValue: String(v.id) },
            patientId: { stringValue: String(v.patientId || '') },
            status: { stringValue: String(v.status || 'pending') },
            createdAt: { stringValue: String(v.createdAt || '') },
            updatedAt: { stringValue: String(v.updatedAt || v.approvedAt || new Date().toISOString()) },
            dataJson: { stringValue: JSON.stringify(v) }
          }
        }),
        onOk: () => { syncMap['v:' + v.id] = sig; }
      });
    });

    if(!tasks.length){
      return { total: 0, done: 0, failed: 0 };
    }
    const res = await patchDocBatch(tasks, 8, onProgress);
    saveColSyncedMap(syncMap);
    return res;
  }

  function refreshPhase2SecurityUI(){
    const st = window.AAHLAuth.getStatus();
    const badge = document.getElementById('fbAuthStatusBadge');
    const outBtn = document.getElementById('btnFbAuthSignOut');
    const inBtn = document.getElementById('btnFbAuthSignIn');
    const apiEl = document.getElementById('setFbApiKey');
    const emEl = document.getElementById('setFbAuthEmail');
    const modeEl = document.getElementById('setCloudSyncMode');
    if(apiEl && !apiEl.value && (st.apiKey || state.settings.fbApiKey)){
      apiEl.value = st.apiKey || state.settings.fbApiKey || '';
    }
    if(emEl && !emEl.value && st.email){
      emEl.value = st.email;
    }
    if(modeEl){
      modeEl.value = isCollectionsModeEnabled() ? 'collections' : 'legacy';
    }
    if(badge){
      if(st.signedIn){
        badge.textContent = `🔒 مؤمّن بـ Firebase Auth (${st.email || 'Staff'})`;
        badge.style.background = 'rgba(16,185,129,0.16)';
        badge.style.color = '#047857';
      }else{
        badge.textContent = '🔓 وضع مفتوح (قبل تفعيل القواعد)';
        badge.style.background = 'rgba(245,158,11,0.14)';
        badge.style.color = '#b45309';
      }
    }
    if(outBtn) outBtn.style.display = st.signedIn ? '' : 'none';
    if(inBtn) inBtn.textContent = st.signedIn ? '🔄 تحديث جلسة Firebase Auth' : '🔐 تسجيل الدخول لـ Firebase';
  }

  /* ==================== FIREBASE ISOLATED 2-WAY CLOUD SYNC & RECOVERY ==================== */
  function getMainSnapshotUrl(){
    const proj = (state.settings && state.settings.fbProject ? state.settings.fbProject : 'aahl-lab').trim() || 'aahl-lab';
    const ns = (state.settings && state.settings.fbNamespace ? state.settings.fbNamespace : 'lis_labs/aahl-lab-v1').trim() || 'lis_labs/aahl-lab-v1';
    return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(proj)}/databases/(default)/documents/${ns}/meta/snapshot`;
  }

  function countRealVisits(arr){
    return (Array.isArray(arr) ? arr : []).filter(v => v && !v.demo).length;
  }

  function visitResultCount(v){
    if(!v) return 0;
    let cnt = 0;
    if(v.results && typeof v.results === 'object'){
      Object.keys(v.results).forEach(k => {
        const val = v.results[k];
        if(val && typeof val === 'object'){
          if(Object.values(val).some(x => x !== undefined && x !== null && String(x).trim() !== '')) cnt++;
        }else if(val !== undefined && val !== null && String(val).trim() !== ''){
          cnt++;
        }
      });
    }
    if(v.microReports && typeof v.microReports === 'object') cnt += Object.keys(v.microReports).length;
    return cnt;
  }

  function visitEffectiveTs(v){
    if(!v) return 0;
    return Math.max(
      Date.parse(v.updatedAt || '') || 0,
      Date.parse(v.approvedAt || '') || 0
    );
  }

  function visitFreshnessScore(v){
    if(!v) return 0;
    const resCnt = visitResultCount(v);
    const mrCnt = v.microReports ? Object.keys(v.microReports).length : 0;
    const stScore = v.status === 'approved' ? 300 : v.status === 'review' ? 200 : 100;
    const ts = Math.max(visitEffectiveTs(v), Date.parse(v.createdAt || '') || 0);
    return stScore + resCnt * 10 + mrCnt * 25 + (ts / 1e13);
  }

  function mergeCloudSnapshotIntoState(cloudData){
    if(!cloudData || typeof cloudData !== 'object') return { merged: false, restoredVisits: 0, updatedVisits: 0, totalChanges: 0 };
    const localReal = countRealVisits(state.visits);
    const cloudReal = countRealVisits(cloudData.visits);

    // Merge deletedVisitIds tombstones so deleted visits are NEVER resurrected from cloud
    const delSet = new Set([
      ...(Array.isArray(state.deletedVisitIds) ? state.deletedVisitIds : []),
      ...(Array.isArray(cloudData.deletedVisitIds) ? cloudData.deletedVisitIds : [])
    ]);
    state.deletedVisitIds = Array.from(delSet).slice(-500);

    // Merge Patients (preserve all unique real patients; newer updatedAt wins so phone/name fixes sync!)
    const pMap = new Map();
    const localPatients = (localReal === 0 && cloudReal > 0)
      ? (state.patients || []).filter(p => p && !/^AAHL-100[123]$/.test(p.id))
      : (state.patients || []);
    localPatients.forEach(p => { if(p && p.id) pMap.set(p.id, p); });
    let updatedPatients = 0;
    (cloudData.patients || []).forEach(p => {
      if(p && p.id){
        const ex = pMap.get(p.id);
        if(!ex){
          pMap.set(p.id, p);
          updatedPatients++;
        }else{
          const exTs = Date.parse(ex.updatedAt || '') || 0;
          const clTs = Date.parse(p.updatedAt || '') || 0;
          if(clTs > exTs){
            pMap.set(p.id, Object.assign({}, ex, p));
            updatedPatients++;
          }else if(exTs === 0 && clTs === 0 && ((!ex.phone && p.phone) || (!ex.age && p.age))){
            pMap.set(p.id, Object.assign({}, ex, p));
            updatedPatients++;
          }
        }
      }
    });

    // Merge Visits (respect tombstones; newer updatedAt/approvedAt wins; tie-break by freshness; never overwrite filled cloud results with empty local visit!)
    const hasAnyReal = (localReal > 0 || cloudReal > 0);
    const vMap = new Map();
    (state.visits || []).forEach(v => {
      if(!v || !v.id) return;
      if(delSet.has(v.id)) return;
      if(hasAnyReal && v.demo) return;
      vMap.set(v.id, v);
    });
    let restoredVisits = 0;
    let updatedVisits = 0;
    (cloudData.visits || []).forEach(cv => {
      if(!cv || !cv.id) return;
      if(delSet.has(cv.id)) return;
      if(hasAnyReal && cv.demo) return;
      const lv = vMap.get(cv.id);
      if(!lv){
        vMap.set(cv.id, cv);
        restoredVisits++;
      }else{
        const lvTs = visitEffectiveTs(lv);
        const cvTs = visitEffectiveTs(cv);
        const lvRes = visitResultCount(lv);
        const cvRes = visitResultCount(cv);
        const lvScore = visitFreshnessScore(lv);
        const cvScore = visitFreshnessScore(cv);
        if(cvTs > lvTs){
          vMap.set(cv.id, Object.assign({}, lv, cv));
          updatedVisits++;
        }else if(cvTs === lvTs && cvScore > lvScore){
          vMap.set(cv.id, Object.assign({}, lv, cv));
          updatedVisits++;
        }else if(lvRes === 0 && cvRes > 0){
          // Rescue finished results from another device even if local had a slightly newer metadata-only timestamp
          const mergedV = Object.assign({}, lv, {
            results: Object.assign({}, lv.results || {}, cv.results || {}),
            microReports: Object.assign({}, lv.microReports || {}, cv.microReports || {}),
            deptNotes: Object.assign({}, lv.deptNotes || {}, cv.deptNotes || {}),
            status: (cv.status === 'approved' || (lv.status === 'pending' && cv.status === 'review')) ? cv.status : lv.status,
            approvedAt: cv.approvedAt || lv.approvedAt || null,
            approvedBy: cv.approvedBy || lv.approvedBy || null,
            reportVersion: Math.max(Number(lv.reportVersion || 0), Number(cv.reportVersion || 0)) || undefined,
            updatedAt: new Date().toISOString()
          });
          vMap.set(cv.id, mergedV);
          updatedVisits++;
        }
      }
    });

    const mergedVisits = Array.from(vMap.values()).sort((a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0));
    state.patients = Array.from(pMap.values());
    state.visits = mergedVisits;

    // Merge Partners (preserve custom partners & prices without losing defaults)
    if(Array.isArray(cloudData.partners) && cloudData.partners.length){
      const partMap = new Map((state.partners || []).map(p => [p.id, p]));
      cloudData.partners.forEach(cp => {
        if(!cp || !cp.id) return;
        const lp = partMap.get(cp.id);
        if(!lp){
          partMap.set(cp.id, cp);
        }else{
          lp.prices = Object.assign({}, cp.prices || {}, lp.prices || {});
          lp.bundlePrices = Object.assign({}, cp.bundlePrices || {}, lp.bundlePrices || {});
          if(cp.portalPin && !lp.portalPin) lp.portalPin = cp.portalPin;
        }
      });
      state.partners = Array.from(partMap.values());
    }

    // Smart ID/timestamp-based merge for auxiliary collections so concurrent devices never lose entries
    function mergeAuxArrayByKey(localArr, cloudArr, maxItems){
      const lArr = Array.isArray(localArr) ? localArr : [];
      const cArr = Array.isArray(cloudArr) ? cloudArr : [];
      if(!cArr.length) return { items: lArr, changed: 0 };
      const keyOf = (it) => {
        if(!it || typeof it !== 'object') return '';
        if(it.id) return 'id:' + String(it.id);
        if(it.code) return 'c:' + String(it.code);
        return 'fp:' + String(it.ts || it.createdAt || it.date || '') + '|' + String(it.action || it.title || it.name || it.analyte || it.patientName || '') + '|' + String(it.amount || it.val || it.detail || '');
      };
      const tsOf = (it) => Math.max(
        Date.parse(it && it.updatedAt || '') || 0,
        Date.parse(it && it.ts || '') || 0,
        Date.parse(it && it.createdAt || '') || 0
      );
      const map = new Map();
      lArr.forEach(item => { const k = keyOf(item); if(k) map.set(k, item); });
      let changed = 0;
      cArr.forEach(item => {
        const k = keyOf(item);
        if(!k) return;
        const ex = map.get(k);
        if(!ex){
          map.set(k, item);
          changed++;
        }else if(tsOf(item) > tsOf(ex)){
          map.set(k, Object.assign({}, ex, item));
          changed++;
        }
      });
      let merged = Array.from(map.values());
      if(maxItems && merged.length > maxItems){
        merged = merged.sort((a, b) => tsOf(a) - tsOf(b)).slice(-maxItems);
      }
      return { items: merged, changed };
    }

    let auxChanges = 0;
    ['expenses', 'homeVisits', 'outlabs', 'qcLogs', 'qcControls', 'reagents'].forEach(k => {
      if(Array.isArray(cloudData[k]) && cloudData[k].length){
        const res = mergeAuxArrayByKey(state[k], cloudData[k], 0);
        state[k] = res.items;
        auxChanges += res.changed;
      }
    });
    if(Array.isArray(cloudData.auditLog) && cloudData.auditLog.length){
      const res = mergeAuxArrayByKey(state.auditLog, cloudData.auditLog, 500);
      state.auditLog = res.items;
    }
    if(Array.isArray(cloudData.customCatalogTests) && cloudData.customCatalogTests.length){
      const catCodes = new Set((state.catalog || []).map(t => t && t.code));
      cloudData.customCatalogTests.forEach(ct => {
        if(ct && ct.code && !catCodes.has(ct.code)){
          state.catalog.push(ct);
          catCodes.add(ct.code);
          auxChanges++;
        }
      });
    }
    if(cloudData.catalogOverrides && typeof cloudData.catalogOverrides === 'object'){
      state.catalogOverrides = Object.assign({}, cloudData.catalogOverrides, state.catalogOverrides || {});
      if(typeof window.scApplyCatalogOverrides === 'function') window.scApplyCatalogOverrides();
    }
    if(cloudData.customFormulas && typeof cloudData.customFormulas === 'object'){
      state.customFormulas = Object.assign({}, cloudData.customFormulas, state.customFormulas || {});
    }
    if(cloudData.doctorRates && Object.keys(cloudData.doctorRates).length){
      state.doctorRates = Object.assign({}, cloudData.doctorRates, state.doctorRates || {});
    }
    return { merged: true, restoredVisits, updatedVisits, totalChanges: restoredVisits + updatedVisits + updatedPatients + auxChanges };
  }

  // Fallback recovery: if Elrahma visits are missing locally, recover published Elrahma visits from lab_to_lab/elrahma
  async function recoverElrahmaFromPortalIfMissing(){
    try{
      const hasRh = (state.visits || []).some(v => v && !v.demo && (v.partnerId === 'AL_RAHMA' || /الرحمة|rahma/i.test(v.partnerName || '')));
      if(hasRh) return 0;
      const proj = (state.settings && state.settings.fbProject ? state.settings.fbProject : 'aahl-lab').trim() || 'aahl-lab';
      const ns = (state.settings && state.settings.fbNamespace ? state.settings.fbNamespace : 'lis_labs/aahl-lab-v1').trim() || 'lis_labs/aahl-lab-v1';
      const rhUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(proj)}/databases/(default)/documents/${ns}/lab_to_lab/elrahma?t=${Date.now()}`;
      const r = await fetch(rhUrl, { cache: 'no-store' });
      if(!r.ok) return 0;
      const doc = await r.json();
      const raw = doc && doc.fields && doc.fields.dataJson && doc.fields.dataJson.stringValue;
      if(!raw) return 0;
      const parsed = JSON.parse(raw);
      const pVisits = Array.isArray(parsed && parsed.visits) ? parsed.visits : [];
      if(!pVisits.length) return 0;
      const catByName = new Map((state.catalog || []).map(t => [String(t.name || '').toLowerCase(), t.code]));
      const existingIds = new Set((state.visits || []).map(v => v.id));
      let recovered = 0;
      pVisits.forEach((pv, idx) => {
        const vid = pv.id || ('RH-REC-' + (idx + 1));
        if(existingIds.has(vid)) return;
        const pid = pv.patientId || ('AAHL-RH-' + (idx + 1));
        if(!state.patients.some(p => p.id === pid)){
          state.patients.push({
            id: pid,
            name: pv.patientName || pv.name || 'مريض الرحمة',
            age: pv.age || '',
            ageUnit: pv.ageUnit || 'Years',
            sex: pv.sex || 'Male',
            phone: pv.phone || '',
            createdAt: pv.createdAt || pv.date || new Date().toISOString()
          });
        }
        const tests = [];
        const results = {};
        const microReports = {};
        (pv.rows || []).forEach(row => {
          const code = row.code || catByName.get(String(row.name || '').toLowerCase()) || String(row.name || 'TEST').replace(/[^A-Za-z0-9]/g,'').toUpperCase().slice(0,10);
          if(code && !tests.includes(code)) tests.push(code);
          if(code && row.result !== undefined) results[code] = row.result;
          if(code && row.microReport) microReports[code] = row.microReport;
        });
        state.visits.unshift({
          id: vid,
          patientId: pid,
          partnerId: 'AL_RAHMA',
          partnerName: 'الرحمة',
          createdAt: pv.createdAt || pv.date || new Date().toISOString(),
          approvedAt: pv.approvedAt || pv.createdAt || new Date().toISOString(),
          refDoc: pv.refDoc || 'الرحمة',
          branch: 'Main Lab',
          tests,
          results,
          microReports,
          status: 'approved',
          labToLab: true,
          subtotal: Number(pv.net != null ? pv.net : (pv.total || 0)),
          net: Number(pv.net != null ? pv.net : (pv.total || 0)),
          total: Number(pv.net != null ? pv.net : (pv.total || 0)),
          paid: Number(pv.paid || 0),
          discount: 0,
          customOverrides: {}
        });
        existingIds.add(vid);
        recovered++;
      });
      if(recovered > 0){
        // Drop demo visits once real Elrahma visits are recovered
        state.visits = state.visits.filter(v => !v.demo);
      }
      return recovered;
    }catch(_e){ return 0; }
  }

  async function pullFromFirebase(silent){
    const btn = document.getElementById('cloudBtn');
    const lbl = document.getElementById('cloudLabel');
    if(btn) btn.classList.add('syncing');
    if(lbl && !silent) lbl.textContent = 'Loading...';
    let restored = 0;
    let updated = 0;
    let totalChanges = 0;
    let cloudReached = false;
    let colFullyMigrated = false;
    if(isCollectionsModeEnabled()){
      try{
        const colRes = await pullCollectionsFromFirebase(!silent);
        if(colRes && colRes.reached) cloudReached = true;
        if(colRes && colRes.fullyMigrated){
          colFullyMigrated = true;
          if(state.settings) state.settings.collectionsMigratedAt = (colRes.cloudData && colRes.cloudData.collectionsMigratedAt) || state.settings.collectionsMigratedAt || new Date().toISOString();
        }
        if(colRes && colRes.hasData && colRes.cloudData){
          const m = mergeCloudSnapshotIntoState(colRes.cloudData);
          restored += (m.restoredVisits || 0);
          updated += (m.updatedVisits || 0);
          totalChanges += (m.totalChanges || 0);
        }
      }catch(_e){}
    }
    // Merge legacy meta/snapshot too until a full Collections migration is confirmed (prevents missing older visits during transition!)
    if(!colFullyMigrated){
      try{
        const res = await fetch(getMainSnapshotUrl() + '?t=' + Date.now(), { cache: 'no-store' });
        if(res.ok){
          cloudReached = true;
          const doc = await res.json();
          const raw = doc && doc.fields && doc.fields.dataJson && doc.fields.dataJson.stringValue;
          if(raw){
            const cloudData = JSON.parse(raw);
            const m = mergeCloudSnapshotIntoState(cloudData);
            restored += (m.restoredVisits || 0);
            updated += (m.updatedVisits || 0);
            totalChanges += (m.totalChanges || 0);
          }
        }
      }catch(_e){}
    }
    // Also recover Elrahma visits from lab_to_lab/elrahma if still missing locally
    const rhRec = await recoverElrahmaFromPortalIfMissing();
    restored += rhRec;
    totalChanges += rhRec;
    mainCloudPullDone = true;
    if(totalChanges > 0){
      const _ser = JSON.stringify(state);
      try{ lsSet(STORAGE_KEY, _ser); }catch(_){}
      if(typeof window.aahlIdbPutState === 'function'){ try{ window.aahlIdbPutState(_ser); }catch(_){} }
      if(typeof renderAll === 'function') renderAll();
      if(typeof toast === 'function'){
        if(restored > 0 && updated > 0) toast(`☁️ تم تحديث ${updated} حالة واسترجاع ${restored} حالة من السحابة!`, 'ok');
        else if(updated > 0) toast(`☁️ تم تحديث نتائج ${updated} حالة من السحابة بنجاح!`, 'ok');
        else if(restored > 0) toast(`☁️ تم استرجاع ${restored} حالة من السحابة بنجاح!`, 'ok');
      }
    }
    if(btn){
      btn.classList.remove('syncing');
      if(cloudReached) btn.classList.remove('offline');
    }
    if(lbl) lbl.textContent = `Cloud: Synced (${countRealVisits(state.visits) || state.visits.length})`;
    return { cloudReached, restored, updated, totalChanges };
  }

  let _syncInFlight = false;
  let _lastSizeWarnAt = 0;

  async function syncWithFirebase(silent, force){
    if(_syncInFlight && silent) return;
    const btn = document.getElementById('cloudBtn');
    const lbl = document.getElementById('cloudLabel');
    const proj = (state.settings.fbProject||'').trim();
    const ns = (state.settings.fbNamespace||'lis_labs/aahl-lab-v1').trim();
    if(!proj){ if(!silent) toast('Set Firebase Project ID in Settings first', 'err'); return; }
    _syncInFlight = true;
    try{
      // Always pull & merge first (incremental on silent auto-sync, full on manual sync) so concurrent devices never overwrite each other!
      await pullFromFirebase(!!silent);
      if(!silent && typeof window.__aahlSyncBlockchain === 'function'){
        window.__aahlSyncBlockchain(true);
      }
      if(!silent && typeof window.rhPushToFirebase === 'function'){
        window.rhPushToFirebase(true, false);
      }
    }catch(_){}
    // EMPTY-OVERWRITE GUARD: never push 0 real visits over an existing cloud snapshot!
    const realCnt = countRealVisits(state.visits);
    if(!force && realCnt === 0){
      if(btn) btn.classList.remove('syncing');
      if(lbl) lbl.textContent = `Cloud: Ready (${state.visits.length})`;
      if(!silent) toast('تم التحقق من السحابة — لا توجد حالات جديدة للرفع', '');
      _syncInFlight = false;
      return;
    }
    if(btn) btn.classList.add('syncing');
    if(lbl) lbl.textContent = 'Syncing...';
    const docUrl = getMainSnapshotUrl();
    try{
      const payload = {
        fields: {
          updatedAt: { stringValue: new Date().toISOString() },
          app: { stringValue: 'AAHL_LIS_v1_2' },
          realVisitCount: { integerValue: String(realCnt) },
          dataJson: { stringValue: JSON.stringify({
            patients: state.patients,
            visits: state.visits,
            deletedVisitIds: Array.isArray(state.deletedVisitIds) ? state.deletedVisitIds.slice(-500) : [],
            partners: state.partners,
            expenses: state.expenses,
            doctorRates: state.doctorRates,
            homeVisits: state.homeVisits,
            outlabs: state.outlabs,
            qcLogs: state.qcLogs,
            qcControls: state.qcControls || [],
            catalogOverrides: state.catalogOverrides || {},
            customCatalogTests: getCustomCatalogTests(),
            customFormulas: state.customFormulas || {},
            reagents: state.reagents,
            auditLog: Array.isArray(state.auditLog) ? state.auditLog.slice(-500) : [],
            settings: Object.assign({}, state.settings, { geminiKey: '', geminiApiKey: '', fbApiKey: '' })
          }) }
        }
      };
      const payloadStr = JSON.stringify(payload);
      const byteSize = new Blob([payloadStr]).size;
      const kbSize = Math.round(byteSize / 1024);
      if(btn) btn.title = `Firebase Cloud Sync (${kbSize} KB / 1024 KB)`;
      updateCloudSizeMeterUI(kbSize);
      if(byteSize >= 750 * 1024 && typeof archiveOldMonthsToCloud === 'function' && !window._autoArchiveRanThisSession){
        window._autoArchiveRanThisSession = true;
        try{ await archiveOldMonthsToCloud(true); }catch(_){}
      }
      let colUploaded = 0;
      if(isCollectionsModeEnabled()){
        const colRes = await pushCollectionsToFirebase(false);
        if(colRes.failed > 0 && colRes.failed === colRes.total){
          throw new Error('Collections push failed (' + colRes.failed + ')');
        }
        colUploaded = colRes.done - colRes.failed;
        // Maintain backward-compatible legacy snapshot mirror ONLY while safely under 850 KB
        if(byteSize < 850 * 1024){
          try{
            await fetch(docUrl, {
              method:'PATCH',
              headers:{'Content-Type':'application/json'},
              body: payloadStr
            });
          }catch(_){}
        }
      }else{
        if(byteSize >= 980 * 1024){
          _syncInFlight = false;
          if(btn) btn.classList.remove('syncing');
          toast(`⚠️ حجم البيانات (${kbSize} KB) وصل للحد الأقصى 1MB — فعّل محرك Collections غير المحدود من الإعدادات!`, 'err');
          return;
        }
        if(byteSize >= 750 * 1024 && (Date.now() - _lastSizeWarnAt > 300000)){
          _lastSizeWarnAt = Date.now();
          toast(`⚠️ تنبيه: حجم السحابة وصل ${kbSize} KB من 1024 KB — يُنصح بتفعيل محرك Collections`, '');
        }
        const res = await fetch(docUrl, {
          method:'PATCH',
          headers:{'Content-Type':'application/json'},
          body: payloadStr
        });
        if(!res.ok) throw new Error('HTTP ' + res.status);
      }
      try{ lsSet('aahl_pending_cloud_sync', ''); }catch(_){}
      if(btn) btn.classList.remove('syncing','offline');
      const authMark = window.AAHLAuth.getStatus().signedIn ? '🔒 ' : '';
      if(lbl) lbl.textContent = `${authMark}Cloud: Synced (${realCnt})`;
      if(!silent) toast(
        isCollectionsModeEnabled()
          ? `✅ تمت المزامنة عبر Collections بنجاح (${realCnt} حالة · ${colUploaded ? 'تم رفع ' + colUploaded + ' تحديث' : 'محدّث بالكامل'})`
          : `✅ تمت المزامنة السحابية بنجاح (${realCnt} حالة محفوظة)`,
        'ok'
      );
    }catch(err){
      try{ lsSet('aahl_pending_cloud_sync', '1'); }catch(_){}
      if(btn){ btn.classList.remove('syncing'); btn.classList.add('offline'); }
      if(lbl) lbl.textContent = `Offline · Pending (${state.visits.length})`;
      if(!silent) toast('Saved locally (Cloud sync works on live site)', '');
    }finally{
      _syncInFlight = false;
      if(btn) btn.classList.remove('syncing');
    }
  }

  /* ==================== SIDEBAR & NAVIGATION ==================== */
  function closeMobileSidebar(){
    document.getElementById('sidebar').classList.remove('mobile-open');
    document.getElementById('sbBackdrop').classList.remove('open');
  }

  function getArchiveBaseUrl(){
    const proj = (state.settings.fbProject||'aahl-lab').trim();
    const ns = (state.settings.fbNamespace||'lis_labs/aahl-lab-v1').trim().replace(/^\/+|\/+$/g,'');
    return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(proj)}/databases/(default)/documents/${ns}`;
  }

  function estimateCurrentSnapshotKb(){
    try{
      const str = JSON.stringify({
        patients: state.patients,
        visits: state.visits,
        deletedVisitIds: Array.isArray(state.deletedVisitIds) ? state.deletedVisitIds.slice(-500) : [],
        partners: state.partners,
        expenses: state.expenses,
        doctorRates: state.doctorRates,
        homeVisits: state.homeVisits,
        outlabs: state.outlabs,
        qcLogs: state.qcLogs,
        reagents: state.reagents
      });
      return Math.round(new Blob([str]).size / 1024);
    }catch(_){ return 0; }
  }

  function updateCloudSizeMeterUI(kbOverride){
    const kb = (typeof kbOverride === 'number') ? kbOverride : estimateCurrentSnapshotKb();
    const pct = Math.min(100, Math.round((kb / 1024) * 100));
    const lbl = document.getElementById('cloudSizeLabel');
    const pctEl = document.getElementById('cloudSizePct');
    const bar = document.getElementById('cloudSizeBar');
    if(lbl) lbl.textContent = isCollectionsModeEnabled()
      ? `محرك المجموعات (Collections) نشط — سعة غير محدودة ♾️ (${state.visits.length} زيارة · حجم النسخة الاحتياطية: ${kb.toLocaleString('en-US')} KB)`
      : `الحجم الحالي للملف السحابي: ${kb.toLocaleString('en-US')} KB / 1,024 KB (${state.visits.length} زيارة نشطة)`;
    if(pctEl){
      pctEl.textContent = `${pct}%`;
      pctEl.style.color = pct >= 80 ? '#dc2626' : (pct >= 60 ? '#d97706' : '#0f766e');
    }
    if(bar){
      bar.style.width = `${pct}%`;
      bar.style.background = pct >= 80 ? 'linear-gradient(90deg,#ef4444,#dc2626)' : (pct >= 60 ? 'linear-gradient(90deg,#f59e0b,#d97706)' : 'linear-gradient(90deg,#0d9488,#059669)');
    }
  }

  async function refreshCloudArchiveIndexUI(){
    updateCloudSizeMeterUI();
    const sel = document.getElementById('cloudArchiveMonthSel');
    const st = document.getElementById('cloudArchiveStatus');
    if(!sel) return;
    try{
      const res = await fetch(getArchiveBaseUrl() + '/meta/archive_index?t=' + Date.now(), { cache: 'no-store' });
      if(!res.ok){
        if(st) st.textContent = 'لا توجد شهور مؤرشفة سحابياً بعد (كل زياراتك موجودة حالياً في القاعدة النشطة).';
        return;
      }
      const doc = await res.json();
      const raw = doc && doc.fields && doc.fields.monthsJson && doc.fields.monthsJson.stringValue;
      const list = raw ? JSON.parse(raw) : [];
      let opts = '<option value="">-- اختر شهراً مؤرشفاً --</option>';
      list.forEach(item => {
        opts += `<option value="${esc(item.month)}">${esc(item.month)} (${item.count || 0} زيارة)</option>`;
      });
      sel.innerHTML = opts;
      if(st) st.textContent = list.length ? `✅ يوجد ${list.length} شهر محفوظ في الأرشيف السحابي ويمكنك استرجاع أي شهر للعرض في أي وقت.` : 'لا توجد شهور مؤرشفة بعد.';
    }catch(_){}
  }

  async function archiveOldMonthsToCloud(silent){
    const cutoff = Date.now() - (30 * 86400000);
    const oldVisits = (state.visits || []).filter(v => {
      if(!v || v.demo) return false;
      const ts = Date.parse(v.createdAt || '') || 0;
      const due = Math.max(0, (Number(v.net)||0) - (Number(v.paid)||0));
      return ts > 0 && ts < cutoff && v.status === 'approved' && due <= 0;
    });
    if(!oldVisits.length){
      if(!silent) toast('لا توجد حالات معتمدة ومسدد حسابها أقدم من 30 يوماً للأرشفة حالياً', 'info');
      return 0;
    }
    const byMonth = {};
    oldVisits.forEach(v => {
      const m = (v.createdAt || '').slice(0, 7) || 'older';
      if(!byMonth[m]) byMonth[m] = [];
      byMonth[m].push(v);
    });
    const base = getArchiveBaseUrl();
    const archivedIds = new Set();
    const indexUpdates = {};
    for(const month of Object.keys(byMonth)){
      const monthVisits = byMonth[month];
      const pIds = new Set(monthVisits.map(v => v.patientId));
      const monthPatients = (state.patients || []).filter(p => p && pIds.has(p.id));
      const docUrl = `${base}/archives/${encodeURIComponent(month)}`;
      let existingV = [], existingP = [];
      try{
        const r0 = await fetch(docUrl + '?t=' + Date.now(), { cache: 'no-store' });
        if(r0.ok){
          const d0 = await r0.json();
          const raw0 = d0 && d0.fields && d0.fields.dataJson && d0.fields.dataJson.stringValue;
          if(raw0){
            const parsed0 = JSON.parse(raw0);
            existingV = Array.isArray(parsed0.visits) ? parsed0.visits : [];
            existingP = Array.isArray(parsed0.patients) ? parsed0.patients : [];
          }
        }
      }catch(_){}
      const vMap = new Map(existingV.map(v => [v.id, v]));
      monthVisits.forEach(v => vMap.set(v.id, v));
      const pMap = new Map(existingP.map(p => [p.id, p]));
      monthPatients.forEach(p => pMap.set(p.id, p));
      const mergedV = Array.from(vMap.values());
      const mergedP = Array.from(pMap.values());
      const res = await fetch(docUrl, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            month: { stringValue: month },
            updatedAt: { stringValue: new Date().toISOString() },
            visitCount: { integerValue: String(mergedV.length) },
            dataJson: { stringValue: JSON.stringify({ visits: mergedV, patients: mergedP }) }
          }
        })
      });
      if(res.ok){
        monthVisits.forEach(v => archivedIds.add(v.id));
        indexUpdates[month] = mergedV.length;
      }
    }
    if(!archivedIds.size){
      if(!silent) toast('⚠️ تعذر الوصول للأرشيف السحابي — لم يتم نقل أي حالات', 'err');
      return 0;
    }
    // Update archive_index
    try{
      const idxUrl = `${base}/meta/archive_index`;
      let curIdx = [];
      const ri = await fetch(idxUrl + '?t=' + Date.now(), { cache: 'no-store' });
      if(ri.ok){
        const di = await ri.json();
        const rawi = di && di.fields && di.fields.monthsJson && di.fields.monthsJson.stringValue;
        if(rawi) curIdx = JSON.parse(rawi);
      }
      const mMap = new Map(curIdx.map(x => [x.month, x.count]));
      Object.keys(indexUpdates).forEach(m => mMap.set(m, indexUpdates[m]));
      const nextIdx = Array.from(mMap.entries()).map(([month, count]) => ({ month, count })).sort((a,b) => b.month.localeCompare(a.month));
      await fetch(idxUrl, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { updatedAt: { stringValue: new Date().toISOString() }, monthsJson: { stringValue: JSON.stringify(nextIdx) } } })
      });
    }catch(_){}
    // Safely remove ONLY verified-archived visits from live active snapshot
    state.visits = (state.visits || []).filter(v => !archivedIds.has(v.id));
    saveState();
    renderAll();
    refreshCloudArchiveIndexUI();
    if(!silent) toast(`📦 تم أرشفة ${archivedIds.size} زيارة قديمة بأمان إلى الأرشيف السحابي وتخفيف حجم القاعدة!`, 'ok');
    return archivedIds.size;
  }

  async function loadArchivedMonthFromCloud(month){
    if(!month){ toast('اختر شهراً من القائمة أولاً', 'warn'); return; }
    try{
      const res = await fetch(`${getArchiveBaseUrl()}/archives/${encodeURIComponent(month)}?t=${Date.now()}`, { cache: 'no-store' });
      if(!res.ok){ toast(`تعذر تحميل أرشيف شهر ${month}`, 'err'); return; }
      const doc = await res.json();
      const raw = doc && doc.fields && doc.fields.dataJson && doc.fields.dataJson.stringValue;
      if(!raw){ toast('الأرشيف فارغ', 'warn'); return; }
      const data = JSON.parse(raw);
      const m = mergeCloudSnapshotIntoState(data);
      saveState();
      renderAll();
      updateCloudSizeMeterUI();
      toast(`☁️ تم استرجاع ${m.restoredVisits || (data.visits||[]).length} زيارة من أرشيف شهر ${month}`, 'ok');
    }catch(err){
      toast('خطأ أثناء استرجاع الأرشيف: ' + (err.message || err), 'err');
    }
  }

  function applyBranding(){
    if(state.settings && state.settings.fbProject === 'culture-manager-lab'){ state.settings.fbProject = 'aahl-lab'; saveState(); }
    document.getElementById('hdrLabName').textContent = state.settings.labName || 'AAHL Lab';
    document.getElementById('hdrDoctor').textContent = state.settings.doctor || 'Dr. Ahmed Saleh';
    document.getElementById('hdrPhone').textContent = state.settings.phone || '01150045554';
    document.getElementById('cloudLabel').textContent = `Cloud: Ready (${state.visits.length})`;
  }

  function switchView(viewName){
    ui.view = viewName;
    document.querySelectorAll('.sb-item').forEach(t=>t.classList.toggle('active', t.dataset.view===viewName));
    document.querySelectorAll('.mbn-item').forEach(b=>b.classList.toggle('active', b.dataset.mbnView===viewName));
    document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active', v.id==='view-'+viewName));
    document.body.classList.toggle('in-bench-view', viewName === 'bench');
    document.body.classList.toggle('bench-zen-mode', viewName === 'bench' && !!ui.benchZenMode);
    const meta = VIEW_META[viewName] || VIEW_META.visits;
    document.getElementById('topbarTitle').textContent = meta.title;
    document.getElementById('topbarSub').textContent = meta.sub;
    closeMobileSidebar();
    try{ window.scrollTo({ top: 0, behavior: 'instant' }); }catch(_){ window.scrollTo(0, 0); }
    renderAll();
    if(viewName==='lab2lab' && typeof window.rhRefreshLab2Lab==='function') try{ window.rhRefreshLab2Lab(); }catch(_){}
  }

  /* ==================== RENDER: VISITS & KPIs ==================== */
  function getPatient(id){ return state.patients.find(p=>p.id===id) || {id:'—',name:'Unknown',age:'',ageUnit:'Years',sex:'Male',phone:''}; }

  function isVisitAwaitingSample(v){
    if(v.sampleReceived || v.status==='review' || v.status==='approved') return false;
    let filled = 0;
    (v.tests||[]).forEach(c=>{
      const val = v.results && v.results[c];
      if(val && typeof val==='object'){ if(Object.keys(val).length>0) filled++; }
      else if(val!==undefined && val!=='') filled++;
    });
    return filled===0;
  }

  function hasVisitCritical(v, map){
    const p = getPatient(v.patientId);
    return (v.tests||[]).some(c=>{
      const val = v.results && v.results[c];
      return evalFlag(val, map[c], p, v)==='CRIT';
    });
  }

  function setVisitFilter(st){
    ui.visitFilter = (ui.visitFilter===st && st!=='all') ? 'all' : st;
    document.querySelectorAll('#visitStatusPills .pill').forEach(x=>{
      x.classList.toggle('active', x.dataset.st===ui.visitFilter);
    });
    renderKPIs();
    renderVisits();
  }

  function renderKPIs(){
    const map = getCatalogMap();
    const todayV = state.visits.filter(v=>isToday(v.createdAt));
    const pending = state.visits.filter(v=>v.status==='pending').length;
    const review = state.visits.filter(v=>v.status==='review').length;
    const approved = state.visits.filter(v=>v.status==='approved').length;
    const revenue = todayV.reduce((s,v)=>s+(Number(v.paid)||0),0);
    const due = state.visits.reduce((s,v)=>s+Math.max(0,(Number(v.net)||0)-(Number(v.paid)||0)),0);

    const todayL2L = todayV.filter(v=>!!(v.labToLab||v.partnerId));
    const todayL2LAmt = todayL2L.reduce((s,v)=>s+(Number(v.net)||0),0);
    const allL2LCount = state.visits.filter(v=>!!(v.labToLab||v.partnerId)).length;
    const awaitingSample = state.visits.filter(v=>isVisitAwaitingSample(v)).length;
    const criticalCount = state.visits.filter(v=>hasVisitCritical(v, map)).length;

    const todayApproved = todayV.filter(v=>v.status==='approved').length;
    const pct = todayV.length ? Math.round((todayApproved/todayV.length)*100) : 0;

    const moneyTxt = (n)=> ui.hideMoney ? '••••' : Number(n||0).toLocaleString();
    const moneyBlurHtml = (n)=> `<span class="bento-money-blur ${ui.hideMoney?'is-masked':''}">${Number(n||0).toLocaleString()}</span>`;

    document.getElementById('cntVisits').textContent = state.visits.length;
    document.getElementById('cntPending').textContent = pending + review;
    document.getElementById('cntPatients').textContent = state.patients.length;
    document.getElementById('cntCatalog').textContent = state.catalog.length;

    // Sync Mobile Floating Dock live badges (#8)
    const mbnVis = document.getElementById('mbnVisitsBadge');
    if(mbnVis){
      mbnVis.textContent = todayV.length > 99 ? '99+' : String(todayV.length);
      mbnVis.classList.toggle('show', todayV.length > 0);
    }
    const mbnPend = document.getElementById('mbnPendingBadge');
    if(mbnPend){
      const pTot = pending + review;
      mbnPend.textContent = pTot > 99 ? '99+' : String(pTot);
      mbnPend.classList.toggle('show', pTot > 0);
    }

    const f = ui.visitFilter;
    const act = (k)=> f===k ? 'active' : '';
    const isAr = ui.lang === 'ar';

    // Compute live Bento metrics: Today Avg TAT, Priority SLA Watchlist, Payment Mix
    const tatToday = (typeof computeTatMetrics === 'function') ? computeTatMetrics(todayV, map) : { avgMins: null, pendingOverdue: 0 };
    const tatLbl = (typeof fmtTatMins === 'function') ? fmtTatMins(tatToday.avgMins) : '—';
    const ringR = 34;
    const ringCirc = 2 * Math.PI * ringR;
    const ringOffset = ringCirc * (1 - Math.max(0, Math.min(100, pct)) / 100);

    const nowMs = Date.now();
    const activeWatch = state.visits
      .filter(v => v && v.status !== 'approved')
      .map(v => {
        const isCrit = hasVisitCritical(v, map);
        const cMs = Date.parse(v.createdAt || '') || nowMs;
        const mins = Math.max(0, Math.round((nowMs - cMs) / 60000));
        const depts = (v.tests || []).map(c => (map[c] && map[c].dept) || 'General');
        const maxSla = depts.length ? Math.max(...depts.map(d => (typeof TAT_SLA_MINS !== 'undefined' && TAT_SLA_MINS[d]) || 180)) : 180;
        const overdue = mins > maxSla;
        const score = (isCrit ? 100000 : 0) + (overdue ? 10000 : 0) + mins;
        return { v, isCrit, overdue, mins, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    const payMix = { Cash: 0, InstaPay: 0, Card: 0, Contract: 0 };
    todayV.forEach(v => {
      const m = v.payMethod || 'Cash';
      payMix[m] = (payMix[m] || 0) + (Number(v.paid) || 0);
    });
    const payTot = Math.max(1, Object.values(payMix).reduce((a, b) => a + b, 0));
    const payColors = { Cash: '#10b981', InstaPay: '#6366f1', Card: '#0ea5e9', Contract: '#f59e0b' };
    const paySegsHtml = Object.keys(payMix).map(k => {
      const w = Math.round((payMix[k] / payTot) * 100);
      return w > 0 ? `<div class="bento-pay-seg" style="width:${w}%;background:${payColors[k]}" title="${k}: ${payMix[k].toLocaleString()} EGP (${w}%)"></div>` : '';
    }).join('');
    const payLegendHtml = Object.keys(payMix).filter(k => payMix[k] > 0).map(k => {
      const w = Math.round((payMix[k] / payTot) * 100);
      return `<span><i class="bento-pay-dot" style="background:${payColors[k]}"></i>${k} ${w}%</span>`;
    }).join('') || `<span>${isAr ? 'لا توجد تحصيلات مسجلة اليوم بعد' : 'No collections recorded today yet'}</span>`;

    document.getElementById('kpiGrid').innerHTML = `
      <div class="kpi-bar">
        <div class="kpi-bar-pills">
          <button type="button" class="kpi-mini-pill ${act('today')}" data-kpi-filter="today">🧪 Today: <strong>${todayV.length}</strong></button>
          <button type="button" class="kpi-mini-pill warn ${act('pending')}" data-kpi-filter="pending">⏳ Pend: <strong>${pending+review}</strong></button>
          <button type="button" class="kpi-mini-pill" data-kpi-goto="finance" title="Open Daily Close &amp; Finance">💳 ${moneyTxt(revenue)} <span style="font-weight:600;opacity:.75">EGP</span></button>
          ${due>0 ? `<button type="button" class="kpi-mini-pill danger ${act('due')}" data-kpi-filter="due">🧾 Due: ${moneyTxt(due)}</button>` : ''}
          ${todayL2L.length>0 || allL2LCount>0 ? `<button type="button" class="kpi-mini-pill l2l ${act('lab2lab')}" data-kpi-filter="lab2lab">🏥 L2L: ${todayL2L.length}</button>` : ''}
          ${criticalCount>0 ? `<button type="button" class="kpi-mini-pill danger ${act('critical')}" data-kpi-filter="critical">⚠️ Crit: ${criticalCount}</button>` : ''}
          ${awaitingSample>0 ? `<button type="button" class="kpi-mini-pill warn ${act('awaiting_sample')}" data-kpi-filter="awaiting_sample">🩸 Sample: ${awaitingSample}</button>` : ''}
        </div>
        <div class="kpi-bar-actions">
          <button type="button" class="kpi-eye-btn ${ui.hideMoney?'masked':''}" id="btnToggleMoney" title="${ui.hideMoney?'Show financial amounts':'Hide financial amounts'}">${ui.hideMoney?'🙈':'👁️'}</button>
          <button type="button" class="kpi-toggle-btn" id="btnToggleKpiDrawer">${ui.kpiExpanded ? (isAr?'▴ إخفاء':'▴ Hide') : (isAr?'▾ لوحة Bento':'▾ Dashboard')}</button>
        </div>
      </div>
      <div class="kpi-progress-track" title="Today's Completion: ${todayApproved}/${todayV.length} Approved (${pct}%)">
        <div class="kpi-progress-fill" style="width:${pct}%"></div>
      </div>
      ${ui.kpiExpanded ? `
      <div class="bento-grid">
        <!-- Bento Card 1: Today's Lab Pulse -->
        <div class="bento-card bento-pulse">
          <div class="bento-hdr">
            <div class="bento-title">⚡ ${isAr ? 'نبض المعمل اليوم' : "Today's Lab Pulse"}</div>
            <span class="bento-badge">⏱ TAT ${tatLbl}</span>
          </div>
          <div class="bento-pulse-body">
            <div class="bento-ring-wrap" title="${todayApproved}/${todayV.length} Approved Today">
              <svg class="bento-ring-svg" viewBox="0 0 84 84">
                <defs>
                  <linearGradient id="bentoPulseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#14b8a6"/>
                    <stop offset="100%" stop-color="#10b981"/>
                  </linearGradient>
                </defs>
                <circle class="bento-ring-bg" cx="42" cy="42" r="${ringR}"/>
                <circle class="bento-ring-fg" cx="42" cy="42" r="${ringR}" stroke-dasharray="${ringCirc.toFixed(1)}" stroke-dashoffset="${ringOffset.toFixed(1)}"/>
              </svg>
              <div class="bento-ring-center">
                <span class="bento-ring-pct">${pct}%</span>
                <span class="bento-ring-sub">${todayApproved}/${todayV.length}</span>
              </div>
            </div>
            <div class="bento-pulse-stats">
              <button type="button" class="bento-stat-btn ${act('today')}" data-kpi-filter="today">
                <div class="bento-stat-lbl">${isAr ? 'حالات اليوم' : 'Today'}</div>
                <div class="bento-stat-val">${todayV.length}</div>
              </button>
              <button type="button" class="bento-stat-btn ${act('pending')}" data-kpi-filter="pending">
                <div class="bento-stat-lbl">${isAr ? 'قيد العمل' : 'Pending'}</div>
                <div class="bento-stat-val" style="color:var(--amber)">${pending + review}</div>
              </button>
              <button type="button" class="bento-stat-btn ${act('approved')}" data-kpi-filter="approved">
                <div class="bento-stat-lbl">${isAr ? 'معتمد وجاهز' : 'Approved'}</div>
                <div class="bento-stat-val" style="color:var(--green)">${approved}</div>
              </button>
              <button type="button" class="bento-stat-btn ${act('awaiting_sample')}" data-kpi-filter="awaiting_sample">
                <div class="bento-stat-lbl">${isAr ? 'بانتظار السحب' : 'Awaiting'}</div>
                <div class="bento-stat-val" style="color:${awaitingSample>0?'#d97706':'var(--muted)'}">${awaitingSample}</div>
              </button>
            </div>
          </div>
        </div>

        <!-- Bento Card 2: Live Queue & SLA Watchlist -->
        <div class="bento-card bento-watch">
          <div class="bento-hdr">
            <div class="bento-title">🎯 ${isAr ? 'رادار الانتظار والأولويات' : 'Live Queue &amp; SLA Watch'}</div>
            <span class="bento-badge ${criticalCount>0 ? 'crit' : (tatToday.pendingOverdue>0 ? 'warn' : '')}">
              ${criticalCount>0 ? `⚠️ ${criticalCount} Crit` : (tatToday.pendingOverdue>0 ? `🚨 ${tatToday.pendingOverdue} SLA` : `${pending+review} Active`)}
            </span>
          </div>
          <div class="bento-watch-list">
            ${activeWatch.length ? activeWatch.map(item => {
              const p = getPatient(item.v.patientId);
              const ageStr = (typeof fmtTatMins === 'function') ? fmtTatMins(item.mins) : (item.mins + 'm');
              const cls = item.isCrit ? 'is-crit' : (item.overdue ? 'is-overdue' : '');
              const tag = item.isCrit ? '🚨 CRITICAL' : (item.overdue ? `⏳ ${ageStr} (SLA)` : `⏱ ${ageStr}`);
              return `<div class="bento-watch-row ${cls}">
                <div class="bento-watch-info">
                  <div class="bento-watch-name" dir="auto">${esc(p.name)}</div>
                  <div class="bento-watch-meta"><span>${esc(item.v.id)}</span><span>•</span><span>${tag}</span></div>
                </div>
                <button type="button" class="bento-watch-go" data-bento-open-bench="${esc(item.v.id)}">${isAr ? 'نتائج ←' : 'Bench →'}</button>
              </div>`;
            }).join('') : `
              <div class="bento-watch-empty">
                <div style="font-size:20px">✨</div>
                <div>${isAr ? 'كل الحالات تحت السيطرة — لا توجد حالات متأخرة' : 'All cases on track — zero overdue visits'}</div>
              </div>
            `}
          </div>
        </div>

        <!-- Bento Card 3: Smart Collections & Privacy Blur -->
        <div class="bento-card bento-collections">
          <div class="bento-hdr">
            <div class="bento-title">💳 ${isAr ? 'ملخص التحصيل الذكي' : 'Smart Collections'}</div>
            <button type="button" class="bento-badge" data-kpi-goto="finance" style="cursor:pointer">${isAr ? 'التقفيل ↗' : 'Daily Close ↗'}</button>
          </div>
          <div class="bento-fin-hero" data-kpi-goto="finance" title="Open Daily Close &amp; Finance">
            <div>
              <div class="bento-fin-hero-lbl">${isAr ? 'تحصيل اليوم' : 'Collected Today'}</div>
              <div class="bento-fin-hero-val">${moneyBlurHtml(revenue)}<small>EGP</small></div>
            </div>
            <div style="text-align:end">
              <div class="bento-fin-hero-lbl">${isAr ? 'شركاء اليوم' : 'L2L Today'}</div>
              <div style="font-size:14px;font-weight:800;color:#fcd34d">${todayL2L.length} <span style="font-size:11px;opacity:.85">(${moneyBlurHtml(todayL2LAmt)})</span></div>
            </div>
          </div>
          <div class="bento-fin-subgrid">
            <button type="button" class="bento-stat-btn ${act('due')}" data-kpi-filter="due">
              <div class="bento-stat-lbl">${isAr ? 'إجمالي المتبقي' : 'Total Due'}</div>
              <div class="bento-stat-val" style="color:${due>0?'var(--red)':'var(--green)'}">${moneyBlurHtml(due)}</div>
            </button>
            <button type="button" class="bento-stat-btn ${act('lab2lab')}" data-kpi-filter="lab2lab">
              <div class="bento-stat-lbl">${isAr ? 'كل حالات الشركاء' : 'All L2L Visits'}</div>
              <div class="bento-stat-val" style="color:#4338ca">${allL2LCount}</div>
            </button>
          </div>
          <div class="bento-pay-bar">${paySegsHtml}</div>
          <div class="bento-pay-legend">${payLegendHtml}</div>
        </div>
      </div>` : ''}
    `;
  }

  function buildVisitPipelineHTML(v){
    const total = (v.tests||[]).length;
    let filled = 0;
    (v.tests||[]).forEach(c=>{
      const val = v.results && v.results[c];
      if(val && typeof val==='object'){ if(Object.keys(val).length>0) filled++; }
      else if(val!==undefined && val!=='') filled++;
    });

    const s1Sub = fmtShortDate(v.createdAt);
    const s2Done = !!(v.sampleReceived || v.status==='review' || v.status==='approved' || filled>0);
    const s2Cls = s2Done ? 'done' : 'active amber';
    const s2Sub = s2Done
      ? (v.receivedAt ? new Date(v.receivedAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}) : 'In Lab')
      : 'Tap';

    const s3Done = (filled > 0 && (v.status==='review' || v.status==='approved')) || (filled >= total && total > 0);
    const s3Cls = s3Done ? 'done' : (s2Done ? 'active' : '');
    const s3Lbl = s3Done ? 'Bench' : (s2Done ? 'In Lab' : 'Bench');
    const s3Sub = s3Done ? `${filled}/${total}` : (s2Done ? (filled>0?`${filled}/${total}`:'Enter') : 'Wait');

    const s4Done = v.status==='approved';
    const s4Cls = s4Done ? 'done' : ((v.status==='review' || filled>0) ? 'active' : '');
    const s4Lbl = s4Done ? 'Approved' : 'Review';
    const s4Sub = s4Done ? 'OK' : ((v.status==='review' || filled>0) ? 'Approve' : 'Wait');

    const s5Done = v.status==='approved';
    const s5Cls = s5Done ? 'done teal' : '';
    const s5Lbl = 'Ready';
    const s5Sub = s5Done ? 'PDF' : 'Wait';

    return `
      <div class="case-pipe" aria-label="Visit Progress Pipeline">
        <div class="cp-step done static" title="Registered: ${esc(s1Sub)}">
          <span class="cp-dot">&#10003;</span>
          <span class="cp-lbl">Reg</span>
          <span class="cp-sub">${esc(s1Sub)}</span>
        </div>
        <button type="button" class="cp-step ${s2Cls}" data-action="toggle-received" data-id="${v.id}" title="Toggle Sample Received at Lab">
          <span class="cp-dot">${s2Done?'&#10003;':'2'}</span>
          <span class="cp-lbl">Sample</span>
          <span class="cp-sub">${esc(s2Sub)}</span>
        </button>
        <button type="button" class="cp-step ${s3Cls}" data-action="open-bench" data-id="${v.id}" title="Open Results Entry">
          <span class="cp-dot">${s3Done?'&#10003;':'3'}</span>
          <span class="cp-lbl">${esc(s3Lbl)}</span>
          <span class="cp-sub">${esc(s3Sub)}</span>
        </button>
        <button type="button" class="cp-step ${s4Cls}" data-action="${s4Done?'open-report':'quick-approve'}" data-id="${v.id}" title="${s4Done?'Report Approved':'Approve Visit Results'}">
          <span class="cp-dot">${s4Done?'&#10003;':'4'}</span>
          <span class="cp-lbl">${esc(s4Lbl)}</span>
          <span class="cp-sub">${esc(s4Sub)}</span>
        </button>
        <button type="button" class="cp-step ${s5Cls}" data-action="open-report" data-id="${v.id}" title="Open Official A4 Report / PDF">
          <span class="cp-dot">${s5Done?'&#10003;':'5'}</span>
          <span class="cp-lbl">${esc(s5Lbl)}</span>
          <span class="cp-sub">${esc(s5Sub)}</span>
        </button>
      </div>
    `;
  }

  const expandedVisitCards = new Set();
  function isArUI(){ return ui.lang === 'ar'; }
  function tUI(en, ar){ return ui.lang === 'ar' ? ar : en; }

  function updateVisitFilterCounts(){
    const pillsWrap = document.getElementById('visitStatusPills');
    if(!pillsWrap) return;
    const all = state.visits.length;
    let today=0, pending=0, review=0, approved=0, dueCnt=0, l2l=0;
    state.visits.forEach(v=>{
      if(isToday(v.createdAt)) today++;
      if(v.status==='pending') pending++;
      else if(v.status==='review') review++;
      else if(v.status==='approved') approved++;
      if(Math.max(0,(Number(v.net)||0)-(Number(v.paid)||0)) > 0) dueCnt++;
      if(v.labToLab || v.partnerId) l2l++;
    });
    const labels = {
      all: [tUI('All Visits','الكل'), all],
      today: [tUI('Today','اليوم'), today],
      pending: [tUI('Pending','تحت العمل'), pending],
      review: [tUI('In Review','للمراجعة'), review],
      approved: [tUI('Approved','معتمد'), approved],
      due: [tUI('Balance Due','عليه باقي'), dueCnt],
      lab2lab: [tUI('🏥 Lab-to-Lab','🏥 الشركاء'), l2l]
    };
    pillsWrap.querySelectorAll('.pill[data-st]').forEach(btn=>{
      const k = btn.dataset.st;
      if(labels[k]){
        btn.innerHTML = `${labels[k][0]}<span class="pill-cnt">${labels[k][1]}</span>`;
      }
    });
  }

  function countVisitCompletedTests(v, map){
    const total = (v.tests||[]).length;
    if(!total) return { done: 0, total: 0, pct: 0 };
    let done = 0;
    v.tests.forEach(c=>{
      const t = map[c];
      if(!t) return;
      if(t.type==='structured' || t.structured){
        const obj = v.results && v.results[c];
        if(obj && typeof obj === 'object' && Object.values(obj).some(x=>x!==undefined && x!==null && String(x).trim()!=='')) done++;
        else if(typeof obj === 'string' && obj.trim()!=='') done++;
      }else{
        const val = v.results && v.results[c];
        if(val!==undefined && val!==null && String(val).trim()!=='') done++;
      }
    });
    return { done, total, pct: Math.round((done / total) * 100) };
  }

  function renderVisits(){
    updateVisitFilterCounts();
    const clrBtn = document.getElementById('visitSearchClear');
    if(clrBtn) clrBtn.classList.toggle('show', !!ui.visitSearch.trim());
    const q = ui.visitSearch.trim().toLowerCase();
    const map = getCatalogMap();
    updateBatchApproveNormalButton(map);
    const list = state.visits.filter(v=>{
      const p = getPatient(v.patientId);
      const due = Math.max(0,(Number(v.net)||0)-(Number(v.paid)||0));
      if(ui.visitFilter==='today' && !isToday(v.createdAt)) return false;
      if(ui.visitFilter==='pending' && v.status!=='pending') return false;
      if(ui.visitFilter==='review' && v.status!=='review') return false;
      if(ui.visitFilter==='approved' && v.status!=='approved') return false;
      if(ui.visitFilter==='due' && due<=0) return false;
      if(ui.visitFilter==='lab2lab' && !(v.labToLab||v.partnerId)) return false;
      if(ui.visitFilter==='awaiting_sample' && !isVisitAwaitingSample(v)) return false;
      if(ui.visitFilter==='critical' && !hasVisitCritical(v, map)) return false;
      if(q){
        const hay = `${p.name} ${p.id} ${p.phone} ${v.id} ${v.refDoc||''} ${v.branch||''}`.toLowerCase();
        if(!hay.includes(q)) return false;
      }
      return true;
    });

    const wrap = document.getElementById('visitList');
    if(!list.length){
      wrap.innerHTML = `<div style="text-align:center;padding:34px;color:var(--muted)">No matching visits found. Click <strong>+ New Visit</strong> to register a patient.</div>`;
      return;
    }

    if(ui.visitViewMode === 'table'){
      wrap.innerHTML = `<div class="visits-tbl-wrap"><table class="visits-tbl">
        <thead><tr><th>Visit #</th><th>Patient</th><th>Tests</th><th>Status</th><th>Net / Due</th><th style="text-align:end">Actions</th></tr></thead>
        <tbody>${list.map(v=>{
          const p = getPatient(v.patientId);
          const netVal = Number(v.net != null ? v.net : (v.total != null ? v.total : 0)) || 0;
          const paidVal = Number(v.paid) || 0;
          const due = Math.max(0, netVal - paidVal);
          const total = (v.tests||[]).length;
          let filled = 0;
          (v.tests||[]).forEach(c=>{ const val = v.results && v.results[c]; if(val && typeof val==='object'){ if(Object.keys(val).length>0) filled++; } else if(val!==undefined && val!=='') filled++; });
          const stChip = v.status==='approved' ? '<span class="chip chip-green">Approved</span>' : (v.status==='review' ? '<span class="chip chip-blue">Review</span>' : '<span class="chip chip-amber">Pending</span>');
          const netTxt = ui.hideMoney ? '••••' : netVal.toLocaleString();
          const dueTxt = ui.hideMoney ? '••' : due.toLocaleString();
          const ageTxt = p.age ? `${esc(p.age)}${esc((p.ageUnit||'Y')[0])}` : '';
          const metaBits = [ageTxt, esc(p.sex||'')].filter(Boolean).join(' • ');
          return `<tr class="vt-row st-${esc(v.status||'pending')}">
            <td class="vt-col-id"><strong class="vt-id">${esc(v.id)}</strong><span class="vt-date">${fmtShortDate(v.createdAt)}</span></td>
            <td class="vt-col-pt"><strong class="vt-pt-name" dir="auto">${esc(p.name)}</strong><div class="vt-pt-meta">${metaBits}${v.labToLab ? ` <span class="vt-l2l-tag">🏥 ${esc(v.partnerName||'L2L')}</span>` : ''}</div></td>
            <td class="vt-col-tests"><span class="vt-tests-pill ${filled>=total && total>0 ? 'done' : ''}"><strong>${filled}/${total}</strong> ${tUI('done','مكتمل')}</span></td>
            <td class="vt-col-status">${stChip}</td>
            <td class="vt-col-money"><strong class="vt-net">${netTxt} <small>EGP</small></strong> ${due>0 ? `<span class="vt-due">(${tUI('Due','متبقي')} ${dueTxt})</span>` : `<span class="vt-paid">(${tUI('Paid','مدفوع')})</span>`}</td>
            <td class="vt-col-actions"><div class="vt-acts">
              <button type="button" class="btn-teal btn-sm" data-action="open-bench" data-id="${v.id}">${tUI('🧪 Results','🧪 نتائج')}</button>
              ${v.status==='approved'?`<button type="button" class="btn-primary btn-sm" data-action="open-report" data-id="${v.id}">${tUI('📄 Report','📄 تقرير')}</button>`:`<button type="button" class="btn-green btn-sm" data-action="quick-approve" data-id="${v.id}">${tUI('✅ Approve','✅ اعتماد')}</button>`}
              <button type="button" class="btn-preview btn-sm" data-action="print-preview" data-id="${v.id}" title="${tUI('Print Preview','معاينة التقرير')}">👁️</button>
              <button type="button" class="btn-wa-pdf btn-sm" data-action="send-wa-pdf" data-id="${v.id}" title="${tUI('Send PDF via WhatsApp','إرسال التقرير PDF واتساب')}"><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-2px"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.29-1.65a11.86 11.86 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.47-8.42zm-8.46 18.33h-.01a9.89 9.89 0 0 1-5.04-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.87 9.87 0 0 1-1.52-5.27c0-5.46 4.44-9.9 9.91-9.9 2.64 0 5.13 1.03 7 2.9a9.85 9.85 0 0 1 2.9 7.01c0 5.46-4.45 9.88-9.91 9.88zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z"/></svg></button>
              <button type="button" class="btn-edit-pt btn-sm" data-action="edit-patient" data-id="${v.id}" title="${tUI('Patient Info','بيانات المريض')}">👤</button>
              <button type="button" class="btn-outline btn-sm" data-action="edit-visit" data-id="${v.id}" title="${tUI('Edit Visit','تعديل الحالة')}">✏️</button>
              <button type="button" class="btn-danger-soft btn-sm" data-action="delete-visit" data-id="${v.id}" title="${tUI('Delete Visit','حذف الحالة بالكامل')}">🗑️</button>
            </div></td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>`;
      return;
    }
    wrap.innerHTML = list.map(v=>{
      const p = getPatient(v.patientId);
      const netVal = Number(v.net ?? v.netTotal ?? v.total ?? 0) || 0;
      const paidVal = Number(v.paid) || 0;
      const due = Math.max(0, netVal - paidVal);
      const stBadge = v.status==='approved'
        ? `<span class="chip chip-green">${tUI('✓ Approved &amp; Ready','✓ معتمد وجاهز')}</span>`
        : v.status==='review'
          ? `<span class="chip chip-blue">${tUI('● In Review','● قيد المراجعة')}</span>`
          : `<span class="chip chip-amber">${tUI('⏳ Pending','⏳ تحت العمل')}</span>`;

      const shownTags = [];
      const usedCodes = new Set();
      BUNDLES.forEach(b=>{
        const isCbcPartial = b.id === 'CBC' && b.codes.filter(c=>v.tests.includes(c)).length >= 5;
        const matchedCodes = (b.codes.length > 1 && b.codes.every(c=>v.tests.includes(c)))
          ? b.codes
          : (isCbcPartial ? b.codes.filter(c=>v.tests.includes(c)) : null);
        if(matchedCodes){
          let filled = 0, abn = false;
          matchedCodes.forEach(c=>{
            usedCodes.add(c);
            const val = v.results && v.results[c];
            if(val!==undefined && val!==''){ filled++; }
            const fl = evalFlag(val, map[c], p, v);
            if(fl==='HIGH'||fl==='LOW'||fl==='CRIT'||fl==='ABNORMAL'||fl==='BORDERLINE') abn = true;
          });
          shownTags.push(`<span class="test-tag ${filled===matchedCodes.length?'done':''} ${abn?'abn':''}"><span class="dot"></span>${esc(b.id==='CBC'?'CBC':b.name)} (${filled}/${matchedCodes.length})</span>`);
        }
      });
      v.tests.forEach(c=>{
        if(usedCodes.has(c)) return;
        const t = map[c]; if(!t) return;
        const spec = resolveTestSpec(t, p, v);
        const val = v.results && v.results[c];
        const hasVal = t.type==='structured' ? (val && Object.keys(val).length>0) : (val!==undefined && val!=='');
        const fl = evalFlag(val, t, p, v);
        const abn = fl==='HIGH'||fl==='LOW'||fl==='CRIT'||fl==='ABNORMAL'||fl==='BORDERLINE';
        shownTags.push(`<span class="test-tag ${hasVal?'done':''} ${abn?'abn':''}"><span class="dot"></span>${esc(spec.name)}</span>`);
      });

      return `
        <div class="visit-card st-${v.status}">
          <div class="vc-top">
            <div class="vc-patient">
              <span class="vc-name" dir="auto">${esc(p.name)}</span>
              <span class="chip chip-slate">${esc(p.age)}${esc((p.ageUnit||'Y')[0])} &bull; ${esc((p.sex||'')[0]||'')}</span>
            </div>
            <div>${stBadge}</div>
          </div>
          <div class="vc-meta">
            <span class="chip chip-teal">${esc(p.id)}</span>
            <span class="chip chip-purple">${esc(v.id)}</span>
            ${v.labToLab ? `<span class="chip chip-l2l">🏥 ${esc(v.partnerName||"L2L")}</span>` : ""}
            <span>📅 ${fmtDate(v.createdAt)}</span>
            <span>🩺 ${esc(v.refDoc||'Self')}</span>
            <button type="button" class="phone-pill ${p.phone?'':'missing'}" data-action="edit-patient" data-id="${v.id}" title="${tUI('Edit patient info & phone','تعديل بيانات المريض ورقم التليفون')}">${p.phone ? `📞 ${esc(p.phone)}` : tUI('➕ Add Phone','➕ إضافة تليفون')}</button>
            ${v.notes ? `<span style="color:var(--amber);font-weight:700">📝 ${esc(v.notes)}</span>` : ''}
          </div>
          ${buildVisitPipelineHTML(v)}
          ${(()=>{
            const prog = countVisitCompletedTests(v, map);
            const cls = prog.pct===100 ? 'done' : (prog.pct>0 ? 'mid' : '');
            return `<div class="vc-progress-wrap">
              <div class="vc-progress-track"><div class="vc-progress-fill ${cls}" style="width:${prog.pct}%"></div></div>
              <span class="vc-progress-lbl">${prog.done}/${prog.total} ${tUI('done','مكتمل')} (${prog.pct}%)</span>
            </div>`;
          })()}
          <div class="vc-tests">${(()=>{
            const MAX_T = 6;
            const isExp = expandedVisitCards.has(v.id);
            if(shownTags.length <= MAX_T) return shownTags.join('');
            const vis = isExp ? shownTags : shownTags.slice(0, MAX_T);
            const rem = shownTags.length - MAX_T;
            const btnTxt = isExp ? tUI('Show less ▲','إخفاء ▲') : tUI(`+${rem} more ▾`, `+${rem} تحليل ▾`);
            return vis.join('') + `<button type="button" class="vc-more-tags-btn" data-action="toggle-visit-tags" data-id="${v.id}">${btnTxt}</button>`;
          })()}</div>
          <div class="vc-foot">
            <div class="vc-finance">
              <span>Net: <strong>${netVal}</strong></span>
              <span>Paid: <strong style="color:var(--green)">${paidVal}</strong></span>
              ${due>0
                ? `<span class="chip chip-red">Due: ${due} EGP</span> <button type="button" class="btn-soft btn-sm" data-action="pay-due" data-id="${v.id}">Pay</button>`
                : `<span class="chip chip-green">✓ Paid</span>`}
            </div>
            <div class="vc-actions">
              <button type="button" class="btn-teal btn-sm" data-action="open-bench" data-id="${v.id}">${tUI('🧪 Results','🧪 النتائج')}</button>
              ${v.status!=='approved'
                ? `<button type="button" class="btn-green btn-sm" data-action="quick-approve" data-id="${v.id}">${tUI('✅ Approve','✅ اعتماد')}</button>`
                : `<button type="button" class="btn-primary btn-sm" data-action="open-report" data-id="${v.id}">${tUI('📄 Report','📄 التقرير')}</button>`}
              ${visitHasCulture(v) ? `<button type="button" class="btn-outline btn-sm" style="border-color:#c4b5fd;color:#6d28d9;background:#f5f3ff" data-action="open-in-micro" data-id="${v.id}">${tUI('🧫 Culture','🧫 مزرعة')}</button>` : ""}
              <button type="button" class="btn-outline btn-sm vc-more-btn" data-visit-sheet="${v.id}" title="${tUI('More actions: WhatsApp, Preview, Receipt, Barcode, Edit, History','المزيد: واتساب، معاينة، إيصال، باركود، تعديل، سجل')}" aria-label="More actions">⋯</button>
              <button type="button" class="btn-danger-soft btn-sm vc-del-btn" data-action="delete-visit" data-id="${v.id}" title="${tUI('Delete Visit','حذف الحالة بالكامل')}" aria-label="Delete Visit">🗑️</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  /* ==================== RENDER: REGISTRATION / RECEPTION ==================== */
  function syncPartnerPickerUI(){
    const sel = document.getElementById('regPartnerId');
    if(sel){
      const cur = ui.regPartnerId || (state.partners[0]?.id || '');
      sel.innerHTML = (state.partners||[]).map(p=>`<option value="${esc(p.id)}">${esc(p.name)} — ${esc(p.priceListName||'L2L')}</option>`).join('');
      if(cur && (state.partners||[]).some(p=>p.id===cur)) sel.value = cur;
    }
    const isPartner = !!ui.regPartnerId;
    document.querySelectorAll('#regLabModeSeg button').forEach(b=>{
      const m = b.dataset.l2lMode;
      b.classList.toggle('active', (m==='partner') === isPartner);
      b.classList.toggle('partner', isPartner && m==='partner');
    });
    const pw = document.getElementById('regPartnerWrap');
    const ph = document.getElementById('regL2LHint');
    if(pw) pw.style.display = isPartner ? 'flex' : 'none';
    if(ph){
      const pt = getActivePartner();
      ph.style.display = isPartner ? 'block' : 'none';
      if(pt) ph.textContent = `✓ Lab-to-Lab active: ${pt.name} (${pt.priceListName||'Custom'}) — all test & panel prices updated automatically.`;
    }
  }

  function getBundleCatClass(b, map){
    const first = (b && b.codes && b.codes[0] && map[b.codes[0]]) ? map[b.codes[0]] : null;
    const dept = String((first && first.dept) || '').toLowerCase();
    const id = String((b && b.id) || '').toUpperCase();
    if(dept.includes('hematology') || id==='CBC' || id==='COAG') return 'bcat-hem';
    if(dept.includes('hormone') || dept.includes('immun') || id.includes('THYR') || id.includes('FERT')) return 'bcat-horm';
    if(dept.includes('pathology') || id==='URINE' || id==='STOOL') return 'bcat-path';
    if(dept.includes('micro') || dept.includes('molec')) return 'bcat-micro';
    return 'bcat-chem';
  }

  function renderBundlesAndCatalogPicker(){
    syncPartnerPickerUI();
    const catMap = getCatalogMap();
    const bGrid = document.getElementById('bundleGrid');
    bGrid.innerHTML = BUNDLES.filter(b => !isBundleDisabledForPartner(b.id)).map(b=>{
      const allOn = b.codes.every(c=>ui.selectedCodes.has(c));
      const effBPrice = getEffectiveBundlePrice(b);
      const catCls = getBundleCatClass(b, catMap);
      return `
        <button type="button" class="bundle-btn ${catCls} ${allOn?'selected':''}" data-bundle="${b.id}">
          <div class="bundle-name">${esc(b.name)}</div>
          <div class="bundle-sub">${esc(b.sub)}</div>
          <div class="bundle-price">${effBPrice} EGP</div>
        </button>
      `;
    }).join('');

    const q = (document.getElementById('catPickSearch').value||'').trim().toLowerCase();
    const dept = document.getElementById('catPickDept').value;
    // Consolidate CBC: ONLY CBC (full panel), HB, PLT, and WBC/TLC are selectable in Reception.
    const CBC_HIDDEN_SUBS = new Set(['RBC','HCT','MCV','MCH','MCHC','RDW','MPV','NEUT','LYMPH','MONO','EOS','BASO','NRBC','MENTZ']);
    const activeBundles = BUNDLES.filter(b => !isBundleDisabledForPartner(b.id));
    const matchingBundles = activeBundles.filter(b => {
      if(!q){
        // Always show unified CBC panel at top of All / Hematology
        return b.id === 'CBC' && (dept === 'ALL' || dept === 'Hematology');
      }
      const alias = (typeof SMART_TEST_ALIASES !== 'undefined' && SMART_TEST_ALIASES[b.id] ? SMART_TEST_ALIASES[b.id] : '').toLowerCase();
      const hay = `${b.id} ${b.name} ${b.sub || ''} ${alias}`.toLowerCase();
      return hay.includes(q);
    });
    const bundlesRowsHtml = matchingBundles.map(b => {
      const picked = b.codes.every(c => ui.selectedCodes.has(c));
      const bPrice = getEffectiveBundlePrice(b);
      const isCbc = b.id === 'CBC';
      return `
      <div class="cat-pick-row ${picked?'picked':''}" data-bundle="${b.id}" style="background:${picked?'var(--teal-soft)':'rgba(14,159,142,.06)'};border-left:3px solid var(--teal)">
        <div class="cat-pick-left">
          <input type="checkbox" ${picked?'checked':''} tabindex="-1">
          <div>
            <div style="font-weight:800;font-size:13.5px;color:var(--navy)">${isCbc ? '🩸 Complete Blood Count (CBC — 16 Parameters)' : '⚡ ' + esc(b.name)} <span style="font-size:10.5px;background:rgba(14,159,142,.15);color:var(--teal-dark);padding:1px 6px;border-radius:999px;font-weight:800">Profile · ${b.codes.length} تحاليل</span></div>
            <div style="font-size:11.5px;color:var(--muted)">${esc(b.sub || '')}</div>
          </div>
        </div>
        <strong style="color:var(--teal-dark)">${bPrice} EGP</strong>
      </div>`;
    }).join('');

    const rows = state.catalog.filter(t=>{
      if(dept!=='ALL' && t.dept!==dept) return false;
      // Never show scattered CBC sub-parameters in Reception (only CBC panel, HB, PLT, WBC/TLC)
      if(CBC_HIDDEN_SUBS.has(t.code)) return false;
      if(q){
        const tlcAlias = (t.code === 'WBC') ? ' tlc total leucocytic count' : '';
        const alias = (typeof SMART_TEST_ALIASES !== 'undefined' && SMART_TEST_ALIASES[t.code] ? ' ' + SMART_TEST_ALIASES[t.code] : '');
        if(!(`${t.name} ${t.code} ${t.dept}${tlcAlias}${alias}`.toLowerCase().includes(q))) return false;
      }
      return true;
    });
    document.getElementById('catPickList').innerHTML = bundlesRowsHtml + rows.map(t=>{
      const picked = ui.selectedCodes.has(t.code);
      return `
        <div class="cat-pick-row ${picked?'picked':''}" data-pick-code="${t.code}">
          <div class="cat-pick-left">
            <input type="checkbox" ${picked?'checked':''} tabindex="-1">
            <div>
              <div style="font-weight:700;font-size:13px;color:var(--navy)">${esc(t.name)} <span style="font-size:11px;color:var(--muted)">(${esc(t.code)})</span></div>
              <div style="font-size:11px;color:var(--muted)">${esc(t.dept)}${t.panel?' &bull; Part of '+t.panel:''}</div>
            </div>
          </div>
          <strong style="font-size:12.5px;color:var(--teal-dark)">${(()=>{ const ep=getEffectiveTestPrice(t); return ep ? ep+' EGP' : 'Panel'; })()}</strong>
        </div>
      `;
    }).join('');

    updateBillingSummary();
    if(typeof renderSelectedTestChips === 'function') renderSelectedTestChips();
  }

  function updateBillingSummary(){
    const sub = calcSelectedSubtotal();
    const disc = Math.max(0, Number(document.getElementById('regDiscount').value)||0);
    const net = Math.max(0, sub - disc);
    const paid = Math.max(0, Number(document.getElementById('regPaid').value)||0);
    const due = Math.max(0, net - paid);
    document.getElementById('billTestCount').textContent = ui.selectedCodes.size;
    document.getElementById('billSubtotal').textContent = sub + ' EGP';
    document.getElementById('billDiscShow').textContent = '-' + disc + ' EGP';
    document.getElementById('billNet').textContent = net + ' EGP';
    document.getElementById('billDue').textContent = due + ' EGP';
    document.getElementById('billDue').style.color = due>0 ? 'var(--red)' : 'var(--green)';
    const sb = document.getElementById('regStickyBar');
    if(sb){
      sb.style.display = ui.selectedCodes.size > 0 ? 'flex' : 'none';
      const sc = document.getElementById('regStickyCount');
      const sn = document.getElementById('regStickyNet');
      const sd = document.getElementById('regStickyDue');
      if(sc) sc.textContent = ui.selectedCodes.size;
      if(sn) sn.textContent = net + ' EGP';
      if(sd){
        sd.textContent = due + ' EGP';
        sd.style.color = due > 0 ? 'var(--red)' : 'var(--green)';
      }
    }
  }

  function resetRegForm(keepPartner){
    const prevPartner = keepPartner ? ui.regPartnerId : null;
    ui.regEditVisitId = null;
    ui.regPatientId = null;
    ui.regPartnerId = prevPartner || null;
    ui.selectedCodes.clear();
    ui.selectedBundles.clear();
    ['regName','regAge','regPhone','regRefDoc','regNotes','regPatientIdView'].forEach(id=>document.getElementById(id).value='');
    document.getElementById('regAgeUnit').value = 'Years';
    document.getElementById('regSex').value = 'Male';
    document.getElementById('regBranch').value = 'Main Lab';
    document.getElementById('regDiscount').value = '0';
    document.getElementById('regPaid').value = '0';
    document.getElementById('patientSuggest').style.display = 'none';
    renderBundlesAndCatalogPicker();
  }

  function saveVisit(openBenchAfter){
    const name = document.getElementById('regName').value.trim();
    const age = document.getElementById('regAge').value.trim();
    const ageUnit = document.getElementById('regAgeUnit').value;
    const sex = document.getElementById('regSex').value;
    const phone = document.getElementById('regPhone').value.trim();
    const refDoc = document.getElementById('regRefDoc').value.trim() || 'Self';
    const branch = document.getElementById('regBranch').value.trim() || 'Main Lab';
    const notes = document.getElementById('regNotes').value.trim();

    if(!name){ toast('Please enter Patient Full Name', 'err'); return; }
    if(!age){ toast('Please enter Patient Age', 'err'); return; }
    if(ui.selectedCodes.size === 0){ toast('Please select at least 1 test or panel', 'err'); return; }

    let patient = ui.regPatientId ? state.patients.find(p=>p.id===ui.regPatientId) : null;
    if(!patient){
      const maxP = (state.patients || []).reduce((mx, p) => {
        const m = String(p.id || '').match(/AAHL-(\d+)/);
        return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
      }, Math.max(1000, Number(state.settings.nextPatientSeq || 1000)));
      const nextNum = maxP + 1;
      state.settings.nextPatientSeq = nextNum;
      const pUid = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : ('p_' + Date.now() + '_' + Math.random().toString(36).slice(2,8));
      patient = { uid: pUid, id: 'AAHL-' + nextNum, name, age: Number(age), ageUnit, sex, phone, createdAt: new Date().toISOString() };
      state.patients.unshift(patient);
    }else{
      patient.name = name; patient.age = Number(age); patient.ageUnit = ageUnit; patient.sex = sex; patient.phone = phone;
    }

    const sub = calcSelectedSubtotal();
    const discount = Math.max(0, Number(document.getElementById('regDiscount').value)||0);
    const net = Math.max(0, sub - discount);
    const paid = Math.max(0, Number(document.getElementById('regPaid').value)||0);
    const payMethod = document.getElementById('regPayMethod').value;

    const now = new Date();
    const ym = String(now.getFullYear()).slice(-2) + String(now.getMonth()+1).padStart(2,'0');
    const visit = {
      uid: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : ('v_' + Date.now() + '_' + Math.random().toString(36).slice(2,8)),
      id: (function(){
        const maxV = (state.visits || []).reduce((mx, vx) => {
          const m = String(vx.id || '').match(/^V-\d{4}-(\d+)$/);
          return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
        }, Number(state.settings.nextVisitSeq || 0));
        const nxt = maxV + 1;
        state.settings.nextVisitSeq = nxt;
        return `V-${ym}-${String(nxt).padStart(3,'0')}`;
      })(),
      patientId: patient.id,
      labToLab: !!ui.regPartnerId,
      partnerId: ui.regPartnerId || null,
      partnerName: (getActivePartner()?.name) || null,
      createdAt: now.toISOString(),
      refDoc, branch, notes,
      tests: Array.from(ui.selectedCodes),
      results: {},
      customOverrides: {},
      status: 'pending',
      approvedAt: null,
      subtotal: sub, discount, net, paid, payMethod
    };
    if(visit.tests.includes('HBA1C') && !visit.tests.includes('EAG')){
      visit.tests.splice(visit.tests.indexOf('HBA1C')+1, 0, 'EAG');
    }
    if(visit.tests.includes('PT')){
      if(!visit.tests.includes('PTCON')) visit.tests.push('PTCON');
      if(!visit.tests.includes('INR')) visit.tests.push('INR');
    }
    state.visits.unshift(visit);
    saveState();
    pushVisitCulturesToMicro(visit, patient);
    const mode = openBenchAfter === 'next' ? 'next' : (openBenchAfter ? 'bench' : 'receipt');
    resetRegForm(mode === 'next');
    if(typeof syncPartnerPickerUI === 'function') syncPartnerPickerUI();
    if(typeof renderSelectedTestChips === 'function') renderSelectedTestChips();

    if(mode === 'next'){
      toast(`✅ تم حفظ حالة ${patient.name} (${visit.id}) — جاهز لتسجيل الحالة التالية`, 'ok');
      const nameEl = document.getElementById('regName');
      if(nameEl){ nameEl.focus(); nameEl.scrollIntoView({ behavior:'smooth', block:'center' }); }
    }else if(mode === 'bench'){
      toast(`✅ تم حفظ الحالة ${visit.id} للمريض ${patient.name}`, 'ok');
      ui.benchVisitId = visit.id;
      switchView('bench');
    }else{
      toast(`✅ تم حفظ الحالة ${visit.id} للمريض ${patient.name}`, 'ok');
      switchView('visits');
      openReceiptModal(visit.id);
    }
  }

  /* ==================== RENDER: LAB BENCH & AUTO-CALCULATIONS ==================== */
  function findPreviousResult(patientId, currentVisitId, code){
    const cur = state.visits.find(v=>v.id===currentVisitId);
    const curTime = cur ? new Date(cur.createdAt).getTime() : Date.now();
    const candidates = state.visits.filter(v=>
      v.patientId===patientId && v.id!==currentVisitId &&
      v.results && v.results[code]!==undefined && v.results[code]!=='' && typeof v.results[code]!=='object'
    ).sort((a,b)=>new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const older = candidates.find(v=>new Date(v.createdAt).getTime() <= curTime) || candidates[0];
    if(!older) return null;
    return {val: older.results[code], date: fmtShortDate(older.createdAt), visitId: older.id};
  }

  function calcDeltaInfo(curVal, prevVal){
    const cp = parseClinicalNumericResult(curVal), pp = parseClinicalNumericResult(prevVal);
    if(!cp || !pp || cp.op || pp.op || pp.num === 0) return null;
    const c = cp.num, p = pp.num;
    const diff = c - p;
    const pct = Math.round((diff / Math.abs(p)) * 100);
    const dir = diff > 0 ? 'up' : diff < 0 ? 'down' : 'eq';
    const arrow = diff > 0 ? '▲' : diff < 0 ? '▼' : '=';
    const sign = pct > 0 ? '+' : '';
    return { diff, pct, dir, arrow, significant: Math.abs(pct) >= 20, label: `${arrow} ${sign}${pct}%` };
  }

  function runAutoFormulas(visit, optPatient){
    if(state.settings && state.settings.autoRunFormulas === false) return;
    const r = visit.results;
    const num = c => { const p = parseClinicalNumericResult(r[c]); return (p && !p.op) ? p.num : null; };
    const pat = optPatient || (visit.patientId ? getPatient(visit.patientId) : null);
    // Hematology CBC indices
    if(visit.tests.includes('MCV') && num('HCT')!==null && num('RBC')>0) r.MCV = ((num('HCT')*10)/num('RBC')).toFixed(1);
    if(visit.tests.includes('MCH') && num('HB')!==null && num('RBC')>0) r.MCH = ((num('HB')*10)/num('RBC')).toFixed(1);
    if(visit.tests.includes('MCHC') && num('HB')!==null && num('HCT')>0) r.MCHC = ((num('HB')*100)/num('HCT')).toFixed(1);
    // Lipids
    // Coagulation: PT (sec) + Control + ISI -> Calibrated PT/INR/Conc% Lookup (Bio Genius 582-row curve + ISI fallback)
    if(visit.tests.includes('PT') && num('PT')!==null && num('PT')>0){
      const ctrl = parseFloat(visit.ptControl || state.settings.ptControl || 12.5);
      const isi = parseFloat(visit.ptIsi || state.settings.ptIsi || 1.0);
      if(ctrl > 0 && isi > 0){
        if(!visit.tests.includes('INR')) visit.tests.push('INR');
        if(!visit.tests.includes('PTCON')) visit.tests.push('PTCON');
        const cal = (typeof window.lookupCalibratedPT === 'function') ? window.lookupCalibratedPT(num('PT'), ctrl, isi) : null;
        if(cal && Math.abs(isi - 1.097) <= 0.15){
          r.INR = Number(cal.inr).toFixed(2);
          r.PTCON = Math.min(100, Math.max(5, Math.round(cal.conc))).toString();
        }else{
          const inrVal = Math.pow(num('PT') / ctrl, isi);
          r.INR = inrVal.toFixed(2);
          r.PTCON = cal ? Math.min(100, Math.max(5, Math.round(cal.conc))).toString() : Math.min(100, Math.max(5, Math.round(100 / inrVal))).toString();
        }
      }
    }
    // Glycemic: HbA1c -> eAG (always paired)
    if(visit.tests.includes('HBA1C') && !visit.tests.includes('EAG')){
      const idxH = visit.tests.indexOf('HBA1C');
      visit.tests.splice(idxH + 1, 0, 'EAG');
    }
    if((visit.tests.includes('EAG') || visit.tests.includes('HBA1C')) && num('HBA1C')!==null){ if(!visit.tests.includes('EAG')) visit.tests.push('EAG'); r.EAG = Math.max(0, (28.7 * num('HBA1C') - 46.7)).toFixed(0); }
    if(visit.tests.includes('VLDL') && num('TG')!==null) r.VLDL = (num('TG')/5).toFixed(1);
    if(visit.tests.includes('LDL') && num('CHOL')!==null && num('HDL')!==null && num('TG')!==null && num('TG')<400) r.LDL = Math.max(0, num('CHOL') - num('HDL') - (num('TG')/5)).toFixed(1);
    if(visit.tests.includes('NONHDL') && num('CHOL')!==null && num('HDL')!==null) r.NONHDL = Math.max(0, num('CHOL') - num('HDL')).toFixed(1);
    if(visit.tests.includes('CHOLHDL') && num('CHOL')!==null && num('HDL')>0) r.CHOLHDL = (num('CHOL') / num('HDL')).toFixed(2);
    // Liver & Proteins
    if(visit.tests.includes('IBIL') && num('TBIL')!==null && num('DBIL')!==null) r.IBIL = Math.max(0, num('TBIL') - num('DBIL')).toFixed(2);
    if(visit.tests.includes('GLOB') && num('TP')!==null && num('ALB')!==null) r.GLOB = Math.max(0, num('TP') - num('ALB')).toFixed(2);
    if(visit.tests.includes('AGR') && num('TP')!==null && num('ALB')!==null){ const glob = num('TP') - num('ALB'); if(glob > 0.1) r.AGR = (num('ALB') / glob).toFixed(2); }
    if(visit.tests.includes('DERITIS') && num('AST')!==null && num('ALT')>0) r.DERITIS = (num('AST') / num('ALT')).toFixed(2);
    // Renal & CKD-EPI 2021 eGFR
    if(visit.tests.includes('BUN') && num('UREA')!==null) r.BUN = (num('UREA') / 2.14).toFixed(1);
    if(visit.tests.includes('BUNCR') && num('CREAT')>0){
      const bunVal = num('BUN')!==null ? num('BUN') : (num('UREA')!==null ? num('UREA')/2.14 : null);
      if(bunVal!==null) r.BUNCR = (bunVal / num('CREAT')).toFixed(1);
    }
    if(visit.tests.includes('EGFR') && num('CREAT')>0 && pat){
      const scr = num('CREAT');
      const ageY = pat.ageUnit==='Months' ? Math.max(1, (Number(pat.age)||18)/12) : (pat.ageUnit==='Days' ? 1 : Math.max(18, Number(pat.age)||30));
      const isF = pat.sex === 'Female';
      const k = isF ? 0.7 : 0.9;
      const a = isF ? -0.241 : -0.302;
      const ratio = scr / k;
      const egfr = 142 * Math.pow(Math.min(ratio, 1), a) * Math.pow(Math.max(ratio, 1), -1.200) * Math.pow(0.9938, ageY) * (isF ? 1.012 : 1.0);
      r.EGFR = Math.round(egfr).toString();
    }
    // Auto-ensure prerequisite component tests exist whenever a calculated ratio (ACR, UPCR, etc.) is ordered
    const RATIO_DEPS = {
      ACR:  ['MALB', 'UCREAT'],
      UPCR: ['UPROT', 'UCREAT'],
      AGR:  ['TP', 'ALB', 'GLOB'],
      FPSAR:['PSA', 'FPSA'],
      TSAT: ['FE', 'TIBC'],
      HOMAIR:['FBS', 'INS']
    };
    Object.keys(RATIO_DEPS).forEach(rc => {
      if(visit.tests.includes(rc)){
        let insertAt = visit.tests.indexOf(rc);
        RATIO_DEPS[rc].forEach(dep => {
          if(!visit.tests.includes(dep)){
            visit.tests.splice(insertAt, 0, dep);
            insertAt++;
          }
        });
      }
    });
    if(visit.tests.includes('ACR') && num('MALB')!==null && num('UCREAT')>0) r.ACR = ((num('MALB') * 100) / num('UCREAT')).toFixed(1);
    if(visit.tests.includes('UPCR') && num('UPROT')!==null && num('UCREAT')>0) r.UPCR = ((num('UPROT') / num('UCREAT')) * 1000).toFixed(1);
    // Electrolytes, Iron, Insulin Resistance, Prostate
    if(visit.tests.includes('CACORR') && num('CA')!==null && num('ALB')!==null) r.CACORR = (num('CA') + 0.8 * (4.0 - num('ALB'))).toFixed(2);
    if(visit.tests.includes('TSAT') && num('FE')!==null && num('TIBC')>0) r.TSAT = ((num('FE')/num('TIBC'))*100).toFixed(1);
    if(visit.tests.includes('HOMAIR')){
      if(num('FBS')!==null && num('INS')!==null) r.HOMAIR = ((num('FBS') * num('INS')) / 405).toFixed(2);
      else if(r.HOMAIR!==undefined && (String(r.FBS??'').trim()==='' || String(r.INS??'').trim()==='')) delete r.HOMAIR;
    }
    if(visit.tests.includes('FPSAR') && num('FPSA')!==null && num('PSA')>0) r.FPSAR = ((num('FPSA') / num('PSA')) * 100).toFixed(1);
    if(visit.tests.includes('MENTZ') && num('MCV')!==null && num('RBC')>0) r.MENTZ = (num('MCV') / num('RBC')).toFixed(1);
    if(visit.tests.includes('AGAP') && num('NA')!==null && num('CL')!==null && num('HCO3')!==null) r.AGAP = (num('NA') - (num('CL') + num('HCO3'))).toFixed(1);
    if(visit.tests.includes('OSMOL') && num('NA')!==null && num('FBS')!==null){
      const bunVal = num('BUN')!==null ? num('BUN') : (num('UREA')!==null ? num('UREA')/2.14 : 15);
      r.OSMOL = Math.round(2 * num('NA') + (num('FBS') / 18) + (bunVal / 2.8)).toString();
    }
    if(visit.tests.includes('LDLHDL') && num('LDL')!==null && num('HDL')>0) r.LDLHDL = (num('LDL') / num('HDL')).toFixed(2);
    if(visit.tests.includes('TGHDL') && num('TG')!==null && num('HDL')>0) r.TGHDL = (num('TG') / num('HDL')).toFixed(2);
    if(visit.tests.includes('FAI') && num('TEST')!==null && num('SHBG')>0){
      // TEST in ng/dL -> nmol/L = ng/dL * 0.0347
      r.FAI = (((num('TEST') * 0.0347) / num('SHBG')) * 100).toFixed(1);
    }
    // Dynamic User-Editable & Custom Formula Engine (Control Center)
    if(typeof window.scRunCustomFormulas === 'function'){
      try{ window.scRunCustomFormulas(visit, pat); }catch(_e){}
    }
  }

  function renderBench(){
    const map = getCatalogMap();
    const deptFilter = document.getElementById('benchDeptFilter').value;
    const qVisits = state.visits.filter(v=>{
      if(deptFilter==='ALL') return true;
      return v.tests.some(c => map[c] && map[c].dept===deptFilter);
    });

    if(!ui.benchVisitId && qVisits.length) ui.benchVisitId = qVisits[0].id;
    const queueEl = document.getElementById('benchQueue');
    if(!qVisits.length){
      queueEl.innerHTML = `<div style="padding:18px;color:var(--muted);font-size:13px;text-align:center">No visits in this department.</div>`;
    }else{
      const mobSel = document.getElementById('benchMobileSelect');
      if(mobSel){
        mobSel.innerHTML = qVisits.map(v=>{
          const p = getPatient(v.patientId);
          const stIcon = v.status==='approved'?'✅':v.status==='review'?'🔵':'⏳';
          return `<option value="${v.id}" ${v.id===ui.benchVisitId?'selected':''}>${stIcon} ${esc(p.name)} — ${esc(v.id)} (${v.tests.length})</option>`;
        }).join('');
      }
      queueEl.innerHTML = qVisits.map(v=>{
        const p = getPatient(v.patientId);
        const stColor = v.status==='approved'?'var(--green)':v.status==='review'?'var(--blue)':'var(--amber)';
        return `
          <button type="button" class="q-item ${v.id===ui.benchVisitId?'active':''}" data-bench-select="${v.id}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <strong style="color:var(--navy);font-size:13.5px" dir="auto">${esc(p.name)}</strong>
              <span style="width:9px;height:9px;border-radius:50%;background:${stColor};flex-shrink:0"></span>
            </div>
            <div style="font-size:11.5px;color:var(--muted);margin-top:3px">${esc(v.id)} &bull; ${esc(p.age)}${p.ageUnit[0]} ${p.sex[0]} &bull; ${v.tests.length} tests</div>
          </button>
        `;
      }).join('');
    }

    const ws = document.getElementById('benchWorkspace');
    const visit = state.visits.find(v=>v.id===ui.benchVisitId);
    if(visit){
      let changed = false;
      if(visit.tests.includes('HBA1C') && !visit.tests.includes('EAG')){ visit.tests.splice(visit.tests.indexOf('HBA1C')+1, 0, 'EAG'); changed = true; }
      if(visit.tests.includes('PT')){
        if(!visit.tests.includes('PTCON')){ visit.tests.push('PTCON'); changed = true; }
        if(!visit.tests.includes('INR')){ visit.tests.push('INR'); changed = true; }
      }
      if(visit.tests.includes('HOMAIR')){
        let hIdx = visit.tests.indexOf('HOMAIR');
        if(!visit.tests.includes('FBS')){ visit.tests.splice(hIdx, 0, 'FBS'); hIdx++; changed = true; }
        if(!visit.tests.includes('INS')){ visit.tests.splice(hIdx, 0, 'INS'); changed = true; }
      }
      if(changed){ runAutoFormulas(visit); saveState(); }
    }
    if(!visit){
      ws.innerHTML = `<div class="card" style="text-align:center;padding:40px;color:var(--muted)">Select a visit from the worklist to enter or review results.</div>`;
      return;
    }

    const patient = getPatient(visit.patientId);
    const byDept = {};
    const hasHomaPanel = visit.tests.includes('HOMAIR');
    const groupHomaTogether = hasHomaPanel && (deptFilter==='ALL' || deptFilter==='Immunology & Hormones');
    visit.tests.forEach(c=>{
      const t = map[c]; if(!t) return;
      if(groupHomaTogether && (c==='FBS' || c==='INS' || c==='HOMAIR')) return;
      if(deptFilter!=='ALL' && t.dept!==deptFilter) return;
      if(!byDept[t.dept]) byDept[t.dept] = [];
      byDept[t.dept].push(t);
    });
    if(groupHomaTogether){
      const homaDept = 'Immunology & Hormones';
      if(!byDept[homaDept]) byDept[homaDept] = [];
      ['FBS', 'INS', 'HOMAIR'].forEach(hc => {
        if(visit.tests.includes(hc) && map[hc]) byDept[homaDept].push(map[hc]);
      });
    }

    const deptHTML = Object.keys(byDept).map(dept=>{
      const tests = byDept[dept];
      const numericAndQual = tests.filter(t=>t.type!=='structured');
      const structured = tests.filter(t=>t.type==='structured');

      let body = '';
      if(numericAndQual.length){
        body += `
          <div class="table-wrap">
            <table class="res-table">
              <thead><tr>
                <th>Test Name</th>
                <th>Result</th>
                <th>Flag</th>
                <th>Unit</th>
                <th>Normal Range <span style="font-weight:500;text-transform:none">(click ✎ to edit)</span></th>
              </tr></thead>
              <tbody>
                ${numericAndQual.map(t=>{
                  const spec = resolveTestSpec(t, patient, visit);
                  const val = visit.results[t.code] ?? '';
                  const fl = evalFlag(val, t, patient, visit);
                  const inpCls = fl==='CRIT'?'flag-crit':(fl==='HIGH'||fl==='ABNORMAL')?'flag-high':(fl==='LOW'||fl==='BORDERLINE')?'flag-low':fl==='OK'?'flag-ok':'';
                  const badge = fl==='CRIT'?`<span class="flag-badge fb-crit">⚠ CRITICAL</span>`
                              : fl==='HIGH'?`<span class="flag-badge fb-high">↑ HIGH</span>`
                              : fl==='LOW'?`<span class="flag-badge fb-low">↓ LOW</span>`
                              : fl==='ABNORMAL'?`<span class="flag-badge fb-high">⚠ ABNORMAL</span>`
                              : fl==='BORDERLINE'?`<span class="flag-badge fb-low">Borderline</span>`
                              : fl==='OK'?`<span class="flag-badge fb-ok">Normal</span>`:'—';
                  const prev = findPreviousResult(patient.id, visit.id, t.code);

                  let inputControl = '';
                  const effOpts = spec.options || t.options;
                  if(t.allowFreeInput && effOpts){
                    inputControl = `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                      <input type="text" class="res-input ${inpCls}" data-res-code="${t.code}" list="dl_${t.code}" value="${esc(val)}" placeholder="اكتب رقم أو اختر..." style="min-width:140px;max-width:190px;font-weight:700">
                      <datalist id="dl_${t.code}">${effOpts.map(o=>`<option value="${esc(o)}"></option>`).join('')}</datalist>
                      <select class="res-input res-quick-pick" data-quick-pick-for="${t.code}" style="max-width:160px;font-size:12px" title="اختر من القيم الجاهزة">
                        <option value="">▾ اختيارات جاهزة</option>
                        ${effOpts.map(o=>`<option value="${esc(o)}" ${val===o?'selected':''}>${esc(o)}</option>`).join('')}
                      </select>
                    </div>`;
                  }else if(t.type==='qual' && effOpts){
                    const numExtra = (visit.results && visit.results[t.code + '__num']) ? visit.results[t.code + '__num'] : '';
                    inputControl = `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                      <select class="res-input" data-res-code="${t.code}" style="max-width:210px">
                        <option value="">-- Select --</option>
                        ${effOpts.map(o=>`<option value="${esc(o)}" ${val===o?'selected':''}>${esc(o)}</option>`).join('')}
                      </select>
                      <input type="text" class="res-input res-num-extra" data-res-num="${t.code}" value="${esc(numExtra)}" placeholder="الرقم / التتر (اختياري)" title="أدخل القيمة الرقمية أو التتر إن وجد (مثل 1/160 أو 2.45)" style="width:128px;font-size:12px">
                    </div>`;
                  }else if(t.type==='numeric'){
                    const rawStr = String(val || '').trim();
                    const isLt = /^<\s*/.test(rawStr) || /^≤/.test(rawStr);
                    const isGt = /^>\s*/.test(rawStr) || /^≥/.test(rawStr);
                    inputControl = `<div class="res-num-wrap">
                      <button type="button" class="res-ineq-btn ${isLt?'active':''}" data-ineq-op="<" data-ineq-for="${t.code}" title="أقل من (<) — مثال: < 0.5">&lt;</button>
                      <button type="button" class="res-ineq-btn ${isGt?'active':''}" data-ineq-op=">" data-ineq-for="${t.code}" title="أكبر من (>) — مثال: > 100">&gt;</button>
                      <input type="text" inputmode="decimal" autocomplete="off" dir="ltr" class="res-input ${inpCls}" data-res-code="${t.code}" value="${esc(val)}" placeholder="Enter or < / >">
                    </div>`;
                  }else{
                    inputControl = `<input type="text" class="res-input ${inpCls}" data-res-code="${t.code}" value="${esc(val)}" placeholder="Enter...">`;
                  }
                  const isHiddenTest = !!(visit.hiddenTests && visit.hiddenTests[t.code]);
                  const gaugeHTML = (t.type === 'numeric' && Array.isArray(spec.refArr) && spec.refArr.length === 2)
                    ? `<div class="bench-gauge-slot" data-gauge-for="${t.code}">${buildBenchRangeGaugeHTML(val, spec, t, patient, visit)}</div>`
                    : '';
                  return `
                    <tr class="${isHiddenTest?'bench-row-hidden':''}">
                      <td>
                        <div class="bench-t-row">
                          <button type="button" class="bench-del-test" data-del-test="${t.code}" title="حذف التحليل من الزيارة">&times;</button>
                          <button type="button" class="bench-eye-btn ${isHiddenTest?'is-hidden':''}" data-toggle-hide-test="${t.code}" title="${isHiddenTest?'مخفي من تقرير المريض — اضغط لإظهاره':'ظاهر في التقرير — اضغط لإخفائه من تقرير المريض'}">${isHiddenTest?'🙈':'👁️'}</button>
                          <strong>${esc(spec.name)}</strong>${isHiddenTest?'<span class="hidden-pill-tag">مخفي</span>':''}
                          ${t.formula ? `<span class="calc-tag">Auto</span>` : ''}
                          ${spec.isCustom ? `<span class="custom-tag">Custom</span>` : ''}
                        </div>
                        ${(()=>{
                          if(!prev) return '';
                          const di = (val!=='' && val!==undefined) ? calcDeltaInfo(val, prev.val) : null;
                          const pillCls = di ? (di.significant ? 'sig' : di.dir) : '';
                          return `<div class="delta-hint">Prev: <strong>${esc(prev.val)}</strong> (${prev.date})${di ? ` <span class="delta-pill ${pillCls}" title="Delta change from previous visit">${di.label}${di.significant?' ⚠':''}</span>` : ''}</div>`;
                        })()}
                      </td>
                      <td>${inputControl}${gaugeHTML}</td>
                      <td data-flag-cell="${t.code}">${badge}</td>
                      <td style="color:var(--muted)">${esc(spec.unit||'')}</td>
                      <td>
                        <button type="button" class="ref-edit-btn" data-inline-edit="${t.code}" title="Edit Test Name or Normal Range (this result only or globally)">
                          <span style="white-space:pre-line;text-align:left;line-height:1.35">${esc(spec.refText)}</span>
                          <span style="opacity:.7">✎</span>
                        </button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `;
      }

      structured.forEach(t=>{
        const spec = resolveTestSpec(t, patient, visit);
        const curObj = (visit.results[t.code] && typeof visit.results[t.code]==='object') ? visit.results[t.code] : {};
        body += `
          <div style="border-top:1px solid var(--border);padding:10px 14px;background:#fcfdff;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div class="bench-t-row">
              <button type="button" class="bench-del-test" data-del-test="${t.code}" title="حذف التحليل من الزيارة">&times;</button>
              ${(()=>{
                const isH = !!(visit.hiddenTests && visit.hiddenTests[t.code]);
                return `<button type="button" class="bench-eye-btn ${isH?'is-hidden':''}" data-toggle-hide-test="${t.code}" title="${isH?'التحليل مخفي من التقرير — اضغط لإظهاره':'إخفاء التحليل بالكامل من التقرير'}">${isH?'🙈':'👁️'}</button>`;
              })()}
              <strong style="color:var(--navy);font-size:13.5px;${(visit.hiddenTests && visit.hiddenTests[t.code])?'text-decoration:line-through;opacity:.5':''}">${esc(spec.name)}</strong>
            </div>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn-outline btn-sm" data-inline-edit="${t.code}">✎ Rename</button>
              <button type="button" class="btn-soft btn-sm" data-fill-normal="${t.code}">⚡ Fill All Normal</button>
            </div>
          </div>
                    <div class="struct-grid">
            ${(()=>{
              let lastSec = '';
              return t.fields.map((f,fi)=>{
                let secHdr = '';
                if(f.sec && f.sec !== lastSec){
                  lastSec = f.sec;
                  secHdr = `<div style="grid-column:1/-1;background:linear-gradient(90deg,rgba(11,31,58,.08),transparent);border-inline-start:3px solid #0d9488;padding:6px 10px;border-radius:6px;font-weight:900;font-size:12.5px;color:var(--navy);margin-top:${fi>0?'6px':'0'}">${esc(f.sec)}</div>`;
                }
                const dlId = `dl_${t.code}_${fi}`;
                const unitBadge = f.unit ? ` <span style="font-size:11px;color:var(--teal);font-weight:800">(${esc(f.unit)})</span>` : '';
                const isFieldHidden = !!(visit.hiddenStructFields && visit.hiddenStructFields[t.code] && visit.hiddenStructFields[t.code][f.k]);
                const fEyeBtn = `<button type="button" class="struct-eye-btn ${isFieldHidden?'is-hidden':''}" data-toggle-hide-field="${t.code}" data-field-key="${esc(f.k)}" title="${isFieldHidden?'الخانة مخفية من التقرير — اضغط لإظهارها':'إخفاء هذه الخانة من تقرير المريض'}">${isFieldHidden?'🙈':'👁️'}</button>`;
                if(f.isComment){
                  return secHdr + `<div class="field ${isFieldHidden?'bench-row-hidden':''}" style="grid-column:1/-1">
                    <label><span>${esc(f.k)}</span>${fEyeBtn}</label>
                    <input type="text" list="${dlId}" value="${esc(curObj[f.k]||'')}" placeholder="Optional clinical comment..." data-struct-code="${t.code}" data-struct-field="${esc(f.k)}">
                    <datalist id="${dlId}">${f.opts.filter(Boolean).map(o=>`<option value="${esc(o)}"></option>`).join('')}</datalist>
                  </div>`;
                }
                if(f.freeText){
                  return secHdr + `<div class="field ${isFieldHidden?'bench-row-hidden':''}">
                    <label><span>${esc(f.k)}${unitBadge}</span>${fEyeBtn}</label>
                    <input type="text" list="${dlId}" value="${esc(curObj[f.k]||'')}" placeholder="Select or type..." data-struct-code="${t.code}" data-struct-field="${esc(f.k)}">
                    <datalist id="${dlId}">${f.opts.map(o=>`<option value="${esc(o)}"></option>`).join('')}</datalist>
                  </div>`;
                }
                return secHdr + `<div class="field ${isFieldHidden?'bench-row-hidden':''}">
                  <label><span>${esc(f.k)}${unitBadge}</span>${fEyeBtn}</label>
                  <select data-struct-code="${t.code}" data-struct-field="${esc(f.k)}">
                    <option value="">-- Select --</option>
                    ${f.opts.map(o=>`<option value="${esc(o)}" ${curObj[f.k]===o?'selected':''}>${esc(o)}</option>`).join('')}
                  </select>
                </div>`;
              }).join('');
            })()}
          </div>
        `;
      });

      const curNote = (visit.deptNotes && visit.deptNotes[dept]) ? visit.deptNotes[dept] : '';
      const fillableNormalCnt = tests.filter(t => {
        if(t.type === 'structured' && Array.isArray(t.fields)) return true;
        if(t.type !== 'numeric'){
          const sp = resolveTestSpec(t, patient, visit);
          return !!getDefaultNormalForQualTest(t, sp);
        }
        return false;
      }).length;
      return `
        <div class="dept-block">
          <div class="dept-hdr">
            <h3>${esc(dept)}</h3>
            <div class="dept-hdr-right">
              ${fillableNormalCnt > 0 ? `<button type="button" class="btn-soft btn-sm bench-dept-normal-btn" data-fill-dept-normal="${esc(dept)}" title="تعبئة كل التحاليل السلبية/الطبيعية في هذا القسم بنقرة واحدة">${tUI('⚡ All Negative / Normal','⚡ الكل سلبي / طبيعي')} (${fillableNormalCnt})</button>` : ''}
              <span class="chip chip-slate">${tests.length} test(s)</span>
            </div>
          </div>
          ${body}
          <div class="bench-note-box">
            <div class="bench-note-hdr">
              <label>Clinical Notes (prints in green box on A4 report)</label>
              <button type="button" class="btn-soft btn-sm" data-auto-note="${esc(dept)}">⚡ Auto-Generate Clinical Note</button>
            </div>
            <textarea rows="2" data-dept-note="${esc(dept)}" placeholder="Optional clinical assessment / comment for ${esc(dept)}...">${esc(curNote)}</textarea>
            ${buildNoteSnippetsBarHTML(dept)}
          </div>
        </div>
      `;
    }).join('');

    ws.innerHTML = `
      <div class="card">
        <div class="card-hdr">
          <div>
            <div class="card-title" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span dir="auto">${esc(patient.name)}</span>
              <span class="chip chip-teal">${esc(visit.id)}</span>
              <button type="button" class="phone-pill ${patient.phone?'':'missing'}" data-action="edit-patient" data-id="${visit.id}">${patient.phone ? `📞 ${esc(patient.phone)}` : tUI('➕ Add Phone','➕ إضافة تليفون')}</button>
            </div>
            <div style="font-size:12.5px;color:var(--muted);margin-top:3px">
              ${esc(patient.age)} ${esc(patient.ageUnit)} &bull; ${esc(patient.sex)} &bull; ${tUI('Ref:','الطبيب:')} ${esc(visit.refDoc||'Self')} &bull; ${tUI('Status:','الحالة:')} <strong>${visit.status.toUpperCase()}</strong>
            </div>
          </div>
          <div style="display:flex;gap:7px;flex-wrap:wrap">
            <button type="button" class="btn-outline btn-sm bench-zen-btn ${ui.benchZenMode?'active':''}" id="benchZenToggleBtn" title="وضع التركيز (Zen Split-View): معاينة التقرير A4 الحية أثناء الإدخال">${ui.benchZenMode ? tUI('🧘 Exit Zen','🧘 إنهاء التركيز') : tUI('🧘 Zen Split','🧘 تركيز + معاينة')}</button>
            <button type="button" class="btn-edit-pt btn-sm" data-action="edit-patient" data-id="${visit.id}">${tUI('✏️ Edit Patient','✏️ تعديل المريض')}</button>
            <button type="button" class="btn-wa-pdf btn-sm" data-action="send-wa-pdf" data-id="${visit.id}">${tUI('📲 WhatsApp PDF','📲 واتس PDF')}</button>
            <button type="button" class="btn-amber-soft btn-sm" id="toggleQuickPasteBtn">${tUI('⚡ Quick Paste','⚡ لصق سريع')}</button>
            <button type="button" class="btn-soft btn-sm" id="benchAddTestBtn">${tUI('+ Add Test','+ إضافة تحليل')}</button>
            <button type="button" class="btn-outline btn-sm" id="benchSaveDraftBtn">${tUI('Save In Review','حفظ للمراجعة')}</button>
            <button type="button" class="btn-green btn-sm" id="benchApproveBtn">${tUI('✓ Approve','✓ اعتماد نهائي')}</button>
            <button type="button" class="btn-preview btn-sm" id="benchPreviewBtn" title="معاينة التقرير قبل الطباعة أو الإرسال">${tUI('👁️ Print Preview','👁️ معاينة التقرير')}</button>
            <button type="button" class="btn-primary btn-sm" id="benchPrintBtn">${tUI('📄 A4 Report','📄 تقرير A4')}</button>
          </div>
        </div>
        ${visit.tests.includes('PT') ? `
        <div class="pt-calc-bar">
          <strong>🩸 PT / INR Auto-Calculator:</strong>
          <label>Control (sec): <input type="number" step="0.1" id="benchPtCtrl" value="${esc(visit.ptControl || state.settings.ptControl || 12.5)}"></label>
          <label>ISI: <input type="number" step="0.01" id="benchPtIsi" value="${esc(visit.ptIsi || state.settings.ptIsi || 1.0)}"></label>
          <span style="color:var(--muted)">INR = (PT / Control)<sup>ISI</sup> &bull; Conc % auto-calculated on typing PT</span>
        </div>` : ''}
        <div id="benchLogicAlert"></div>
        <div class="qp-drawer" id="quickPasteDrawer">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong style="color:#5eead4;font-size:13.5px">⚡ Smart Analyzer Import (CBC / Chemistry / Hormones — Paste أو ملف CSV / TXT / HL7)</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <input type="file" id="analyzerFileInput" accept=".csv,.txt,.hl7,.tsv,.log" style="display:none">
              <button type="button" class="btn-outline btn-sm" id="analyzerUploadBtn" style="background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.3)">📂 رفع ملف جهاز</button>
              <button type="button" class="btn-outline btn-sm" id="previewAnalyzerBtn" style="background:rgba(255,255,255,.12);color:#fde68a;border-color:#f59e0b">🔍 معاينة وفحص الحرجة</button>
              <button type="button" class="btn-teal btn-sm" id="applyQuickPasteBtn">✅ تطبيق وحفظ</button>
            </div>
          </div>
          <textarea id="quickPasteInput" rows="3" placeholder="الصق مخرجات الجهاز أو ارفع ملف CSV/TXT/HL7 — مثال: HGB 12.7, RBC 4.27, WBC 6.4, PLT 245, NEU% 58, LYM% 34, ALT 24, CREAT 0.9, TSH 2.1"></textarea>
          <div id="analyzerPreviewBox" style="display:none;margin-top:10px;background:#fff;color:#0f172a;border-radius:10px;padding:10px;border:1.5px solid #0d9488"></div>
          <div class="qp-hint">Supports commas, colons, tabs, or analyzer lines (HB/HGB, WBC/TLC, SGPT/ALT, SGOT/AST, CR/CREAT, NA, K, CA, INR, FSH, LH, E2...). Auto-calculates MCV, MCH, MCHC, LDL, VLDL, A/G &amp; TSAT.</div>
        </div>
        ${deptHTML || '<div style="padding:20px;color:var(--muted)">No tests in this department filter.</div>'}
      </div>
    `;
    updateBenchLogicGuard(visit);
    if(ui.benchZenMode) renderBenchLivePreview();
  }

  /* Live Visual Range Gauge Bar (#3) */
  function buildBenchRangeGaugeHTML(val, spec, test, patient, visit){
    if(!spec || !Array.isArray(spec.refArr) || spec.refArr.length !== 2) return '';
    const lo = Number(spec.refArr[0]);
    const hi = Number(spec.refArr[1]);
    if(!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return '';
    const raw = (val === undefined || val === null) ? '' : String(val).trim();
    const parsed = parseClinicalNumericResult(raw);
    const hasNum = !!parsed;
    let pct = 50;
    let stateCls = 'empty';
    if(hasNum){
      const fl = evalFlag(raw, test, patient, visit);
      const span = hi - lo;
      const pad = span * 0.65;
      let num = parsed.num;
      if(parsed.op === '<') num = num - span * 0.04;
      else if(parsed.op === '>') num = num + span * 0.04;
      if(num < lo){
        const ratio = Math.max(0, Math.min(1, (lo - num) / Math.max(pad, 0.0001)));
        pct = 22 - ratio * 19; // 3%..22%
      }else if(num > hi){
        const ratio = Math.max(0, Math.min(1, (num - hi) / Math.max(pad, 0.0001)));
        pct = 78 + ratio * 19; // 78%..97%
      }else{
        pct = 22 + ((num - lo) / span) * 56; // 22%..78%
      }
      pct = Math.max(3, Math.min(97, pct));
      stateCls = fl === 'CRIT' ? 'crit' : (fl === 'HIGH' || fl === 'ABNORMAL') ? 'high' : (fl === 'LOW' || fl === 'BORDERLINE') ? 'low' : 'ok';
    }
    const title = `Normal: ${lo} – ${hi}${spec.unit ? ' ' + spec.unit : ''}`;
    return `<div class="rg-track ${stateCls}" title="${esc(title)}">
      <span class="rg-seg rg-low"></span>
      <span class="rg-seg rg-norm"></span>
      <span class="rg-seg rg-high"></span>
      <span class="rg-seg rg-crit"></span>
      ${hasNum ? `<span class="rg-dot ${stateCls}" style="left:${pct.toFixed(1)}%"></span>` : ''}
    </div>`;
  }

  let _benchLivePrevTimer = null;
  function scheduleBenchLivePreview(){
    if(!ui.benchZenMode || ui.view !== 'bench') return;
    clearTimeout(_benchLivePrevTimer);
    _benchLivePrevTimer = setTimeout(renderBenchLivePreview, 220);
  }
  function renderBenchLivePreview(){
    const host = document.getElementById('benchLivePreviewHost');
    if(!host) return;
    const visit = state.visits.find(v=>v.id===ui.benchVisitId);
    if(!visit){
      host.innerHTML = `<div style="padding:30px;text-align:center;color:var(--muted);font-size:13px">Select a visit to preview A4 report live</div>`;
      return;
    }
    try{
      const built = buildVisitA4PagesHTML(visit);
      host.innerHTML = `<div class="blp-scale-wrap">${built.pagesHTML}</div>`;
    }catch(err){
      host.innerHTML = `<div style="padding:20px;color:var(--red);font-size:12px">Preview error: ${esc(err.message||err)}</div>`;
    }
  }
  function toggleBenchZenMode(forceVal){
    const next = (typeof forceVal === 'boolean') ? forceVal : !ui.benchZenMode;
    if(next && window.innerWidth < 1024){
      toast(tUI('Zen Split-View requires a wider desktop screen (≥1024px)', 'وضع التركيز المقسم يحتاج شاشة كمبيوتر أو تابلت أفقي (≥1024px)'), 'warn');
      return;
    }
    ui.benchZenMode = next;
    document.body.classList.toggle('bench-zen-mode', !!ui.benchZenMode);
    const btn = document.getElementById('benchZenToggleBtn');
    if(btn){
      btn.classList.toggle('active', !!ui.benchZenMode);
      btn.textContent = ui.benchZenMode ? tUI('🧘 Exit Zen','🧘 إنهاء التركيز') : tUI('🧘 Zen Split','🧘 تركيز + معاينة');
    }
    if(ui.benchZenMode) renderBenchLivePreview();
  }

  /* ==================== INLINE DUAL-SCOPE TEST / RANGE EDITOR ==================== */
  function openInlineRangeModal(visitId, code){
    const visit = state.visits.find(v=>v.id===visitId);
    const test = state.catalog.find(t=>t.code===code);
    if(!visit || !test) return;
    const patient = getPatient(visit.patientId);
    const spec = resolveTestSpec(test, patient, visit);
    const refKey = getRefKeyForPatient(patient);
    const grpName = refKey==='C' ? 'Child' : (refKey==='F' ? 'Female' : 'Male');

    ui.inlineEdit = { visitId, code, refKey };
    document.getElementById('irModalTitle').textContent = `Edit "${spec.name}" (${code})`;
    document.getElementById('irName').value = spec.name;
    document.getElementById('irUnit').value = spec.unit || '';
    document.getElementById('irRangeLbl').textContent = `Normal Range for ${grpName} (min - max)`;
    document.getElementById('irRangeMinMax').value = spec.refArr ? spec.refArr.join(' - ') : '';
    document.getElementById('irRangeText').value = (visit.customOverrides && visit.customOverrides[code] && visit.customOverrides[code].refText)
      ? visit.customOverrides[code].refText
      : (test.normalText || '');

    const isNum = test.type==='numeric';
    document.getElementById('irRangeNumWrap').style.display = isNum ? '' : 'none';
    const optWrap = document.getElementById('irOptionsWrap');
    const optEl = document.getElementById('irOptions');
    if(optWrap && optEl){
      const curOpts = spec.options || test.options || [];
      optWrap.style.display = !isNum ? '' : 'none';
      optEl.value = Array.isArray(curOpts) ? curOpts.join('\n') : '';
    }
    document.getElementById('irGlobalSubFields').style.display = isNum ? '' : 'none';
    if(isNum){
      document.getElementById('irGlobM').value = (test.ref && test.ref.M) ? test.ref.M.join('-') : '';
      document.getElementById('irGlobF').value = (test.ref && test.ref.F) ? test.ref.F.join('-') : '';
      document.getElementById('irGlobC').value = (test.ref && test.ref.C) ? test.ref.C.join('-') : '';
    }
    document.getElementById('irResetOverrideBtn').style.display = spec.isCustom ? '' : 'none';
    openModal('inlineRangeModal');
  }

  function renderAddVisitTestList(){
    const visit = state.visits.find(v=>v.id===ui.benchVisitId);
    if(!visit) return;
    const q = (document.getElementById('avtSearch').value||'').trim().toLowerCase();
    const list = state.catalog.filter(t=>!q || `${t.name} ${t.code} ${t.dept}`.toLowerCase().includes(q));
    document.getElementById('avtList').innerHTML = list.map(t=>{
      const already = visit.tests.includes(t.code);
      return `
        <div class="cat-pick-row ${already?'picked':''}" data-avt-code="${t.code}">
          <div>
            <div style="font-weight:700;font-size:13px;color:var(--navy)">${esc(t.name)} <span style="font-size:11px;color:var(--muted)">(${esc(t.code)})</span></div>
            <div style="font-size:11px;color:var(--muted)">${esc(t.dept)} &bull; ${t.price||0} EGP</div>
          </div>
          <span class="chip ${already?'chip-green':'chip-teal'}">${already?'Added ✓':'+ Add'}</span>
        </div>
      `;
    }).join('');
  }

  /* ==================== RENDER: PATIENTS DIRECTORY ==================== */
  function renderPatientsDir(){
    const q = (document.getElementById('patientDirSearch').value||'').trim().toLowerCase();
    const list = state.patients.filter(p=>{
      if(!q) return true;
      return `${p.name} ${p.id} ${p.phone}`.toLowerCase().includes(q);
    });
    document.getElementById('patientDirBody').innerHTML = list.map(p=>{
      const pVisits = state.visits.filter(v=>v.patientId===p.id);
      const last = pVisits[0];
      return `
        <tr>
          <td><span class="chip chip-teal">${esc(p.id)}</span></td>
          <td><strong dir="auto">${esc(p.name)}</strong></td>
          <td>${esc(p.age)} ${esc(p.ageUnit)} &bull; ${esc(p.sex)}</td>
          <td>${esc(p.phone||'—')}</td>
          <td><strong>${pVisits.length}</strong></td>
          <td>${last ? fmtShortDate(last.createdAt) : '—'}</td>
          <td style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn-soft btn-sm" data-action="open-history" data-pid="${p.id}">View History</button>
            <button type="button" class="btn-outline btn-sm" data-action="new-visit-for" data-pid="${p.id}">+ New Visit</button>
          </td>
        </tr>
      `;
    }).join('') || `<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:24px">No patients found.</td></tr>`;
  }

  /* ==================== RENDER: CATALOG & SETTINGS ==================== */
  function renderCatalog(){
    const q = (document.getElementById('catMgrSearch').value||'').trim().toLowerCase();
    const dept = document.getElementById('catMgrDept').value;
    const rows = state.catalog.filter(t=>{
      if(dept!=='ALL' && t.dept!==dept) return false;
      if(q && !`${t.code} ${t.name} ${t.dept}`.toLowerCase().includes(q)) return false;
      return true;
    });
    document.getElementById('catMgrBody').innerHTML = rows.map(t=>{
      const refTxt = t.normalText
        ? esc(t.normalText)
        : (t.type==='numeric' && t.ref
            ? `M: ${fmtRef(t.ref.M)} | F: ${fmtRef(t.ref.F)}${t.ref.C?' | C: '+fmtRef(t.ref.C):''}`
            : (t.type==='structured' ? 'Structured Form' : esc(t.normal||'Qualitative')));
      return `
        <tr>
          <td><code>${esc(t.code)}</code></td>
          <td><strong>${esc(t.name)}</strong></td>
          <td>${esc(t.dept)}</td>
          <td><span class="chip chip-slate">${esc(t.type)}</span></td>
          <td>${esc(t.unit||'—')}</td>
          <td style="font-size:12px;color:var(--muted)">${refTxt}</td>
          <td><strong>${t.price} EGP</strong></td>
          <td><button type="button" class="btn-outline btn-sm" data-edit-test="${t.code}">✎ Edit</button></td>
        </tr>
      `;
    }).join('');
  }

  function renderBrandPreviews(){
    const lp = document.getElementById('setLogoPreview');
    const sp = document.getElementById('setStampPreview');
    if(lp) lp.innerHTML = (state.settings.logoDataUrl || window.AAHL_OFFICIAL_LOGO_URL) ? `<img src="${state.settings.logoDataUrl || window.AAHL_OFFICIAL_LOGO_URL}" alt="AAHL LAB Logo" style="border-radius:50%">` : 'No logo uploaded';
    if(sp) sp.innerHTML = state.settings.stampDataUrl ? `<img src="${state.settings.stampDataUrl}" alt="Stamp">` : 'No stamp / signature uploaded';
  }

  function renderSettings(){
    document.getElementById('setLabName').value = state.settings.labName||'';
    document.getElementById('setDoctor').value = state.settings.doctor||'';
    document.getElementById('setPhone').value = state.settings.phone||'';
    document.getElementById('setAddress').value = state.settings.address||'';
    document.getElementById('setFbProject').value = state.settings.fbProject||'';
    if(typeof refreshPhase2SecurityUI === 'function') refreshPhase2SecurityUI();
    document.getElementById('setFbNamespace').value = state.settings.fbNamespace||'';
    if(!state.settings.geminiApiKey){ try{ const lk = localStorage.getItem('aahl_gemini_key_local'); if(lk) state.settings.geminiApiKey = lk; }catch(e){} }
    document.getElementById('setGeminiKey').value = state.settings.geminiApiKey||'';
    const _aiInpFill = document.getElementById('setGeminiKeyAi');
    if(_aiInpFill) _aiInpFill.value = state.settings.geminiApiKey||'';
    const dChk = document.getElementById('setShowDelta');
    if(dChk) dChk.checked = state.settings.showDeltaOnReport !== false;
    renderBrandPreviews();
  }

  /* ==================== MODALS: A4 REPORT, RECEIPT, HISTORY ==================== */
  function generateAutoDeptNote(visit, dept){
    const patient = getPatient(visit.patientId);
    const map = getCatalogMap();
    const tests = visit.tests.map(c=>map[c]).filter(t=>t && t.dept===dept);
    const highs = [], lows = [], norms = [];
    tests.forEach(t=>{
      if(t.type!=='numeric') return;
      const val = visit.results[t.code];
      if(val==='' || val==null) return;
      const spec = resolveTestSpec(t, patient, visit);
      const fl = evalFlag(val, t, patient, visit);
      if(t.cycleDependent && patient.sex==='Female'){
        norms.push(`${spec.name} (${val} ${spec.unit})`);
      }else if(fl==='HIGH' || fl==='CRIT'){
        highs.push(`${spec.name} (${val} ${spec.unit})`);
      }else if(fl==='LOW'){
        lows.push(`${spec.name} (${val} ${spec.unit})`);
      }else{
        norms.push(`${spec.name} (${val} ${spec.unit})`);
      }
    });
    if(!highs.length && !lows.length && !norms.length) return '';
    const lines = [];
    if(dept==='Hematology'){
      if(highs.length || lows.length){
        const parts = [];
        if(lows.length) parts.push(`decreased ${lows.join(', ')}`);
        if(highs.length) parts.push(`elevated ${highs.join(', ')}`);
        lines.push(`• Complete Blood Count Assessment: Notable findings include ${parts.join(' and ')}; clinical correlation is advised.`);
      }else{
        lines.push(`• Complete Blood Count Assessment: Haemoglobin, red cell indices, platelet count, and total/differential leucocytic counts are all within normal reference intervals.`);
      }
    }else if(dept==='Immunology & Hormones' && tests.some(t=>t.cycleDependent)){
      lines.push(`• Hormonal Profile Assessment: Results (${norms.concat(highs,lows).join(', ')}) should be correlated with the exact menstrual cycle day and clinical evaluation.`);
    }else{
      if(highs.length || lows.length){
        const parts = [];
        if(highs.length) parts.push(`elevated ${highs.join(', ')}`);
        if(lows.length) parts.push(`reduced ${lows.join(', ')}`);
        lines.push(`• Clinical Assessment: Findings show ${parts.join(' and ')}; clinical correlation and physician follow-up are recommended.`);
      }else{
        lines.push(`• Clinical Assessment: All tested ${dept.toLowerCase()} parameters (${norms.slice(0,5).join(', ')}) are within normal reference limits.`);
      }
    }
    return lines.join('\n');
  }

  let rlPanelOpen = true;
  let rlSelectedKeys = new Set();

  // Build logical display units for a visit (keeps CBC panel together as 1 unit, others individual)
  const SMART_CLINICAL_PANELS = [
    { id:'LIVER',  prio:10, label:'Liver Function',          codes:['ALT','AST','DERITIS','ALP','GGT','TBIL','DBIL','IBIL','TP','ALB','GLOB','AGR'] },
    { id:'KIDNEY', prio:20, label:'Kidney & Renal',          codes:['UREA','BUN','CREAT','BUNCR','EGFR','URIC','MALB','UCREAT','ACR','UPCR'] },
    { id:'LIPID',  prio:30, label:'Lipid Profile',           codes:['CHOL','TG','HDL','LDL','VLDL','NONHDL','CHOLHDL','LDLHDL','TGHDL'] },
    { id:'DIAB',   prio:40, label:'Diabetes & Glucose',      codes:['FBS','PPBS','RBS','HBA1C','INS','HOMAIR','CPEP'] },
    { id:'ELEC',   prio:50, label:'Electrolytes & Minerals', codes:['NA','K','CL','HCO3','AGAP','OSMOL','CA','CAI','CACORR','PHOS','MG','ZN'] },
    { id:'IRON',   prio:60, label:'Iron & Anemia',           codes:['FE','TIBC','TSAT','FERR','B12','FOL','RETIC','MENTZ','ESR'] },
    { id:'CARD',   prio:70, label:'Cardiac & Pancreatic',    codes:['CK','CKMB','TROP','LDH','AMY','LIP'] },
    { id:'COAG',   prio:80, label:'Coagulation Profile',     codes:['PT','PTCON','INR','PTT','DDIM','FIBR','BT','CT'] },
    { id:'THYR',   prio:90, label:'Thyroid Profile',         codes:['TSH','FT3','FT4','T3','T4','ATPO','ATG'] },
    { id:'HORM',   prio:100,label:'Fertility & Hormones',    codes:['FSH','LH','PRL','E2','PROG','TEST','SHBG','FAI','AMH','BHCG','CORT','PTH','DHEAS'] },
    { id:'VIT',    prio:110,label:'Vitamins',                codes:['VITD','B12','FOL'] },
    { id:'INFLAM', prio:120,label:'Inflammatory & Autoimmune',codes:['CRP','ASOT','RF','ACCP','ANA','DSDNA','C3','C4'] },
    { id:'VIROL',  prio:130,label:'Virology & Serology',     codes:['HBSAG','HCV','HIV','VDRL','RPR','TPHA','HPYL_AG','HPYL_AB','WIDAL','BRUC'] },
    { id:'TUMOR',  prio:140,label:'Tumor Markers',           codes:['PSA','FPSA','FPSAR','CEA','AFP','CA125','CA199','CA153'] }
  ];

  function getSmartPanelInfo(unit, visit, map){
    if(unit.key === 'UNIT_CBC') return { id:'CBC', prio:1, standalone:true, rows:18 };
    const c0 = unit.codes && unit.codes[0];
    const t0 = c0 ? map[c0] : null;
    if(t0 && t0.type === 'structured') return { id:'STRUCT_' + c0, prio:200, standalone:true, rows:20 };
    if((visit.microReports && c0 && visit.microReports[c0]) || (t0 && t0.dept === 'Microbiology')){
      return { id:'MICRO_' + c0, prio:190, standalone:true, rows:20 };
    }
    for(let i=0; i<SMART_CLINICAL_PANELS.length; i++){
      const p = SMART_CLINICAL_PANELS[i];
      if(c0 && p.codes.includes(c0)) return { id:p.id, prio:p.prio, standalone:false, rows:unit.codes.length || 1 };
    }
    return { id:'DEPT_' + (unit.dept || 'OTHER'), prio:150, standalone:false, rows:unit.codes.length || 1 };
  }

  function unitHasEnteredResult(unit, visit){
    if(!visit || !unit || !unit.codes) return false;
    return unit.codes.some(c => {
      if(visit.microReports && visit.microReports[c]) return true;
      const v = visit.results ? visit.results[c] : undefined;
      if(v && typeof v === 'object') return Object.values(v).some(x => x !== undefined && x !== null && String(x).trim() !== '');
      if(v !== undefined && v !== null && String(v).trim() !== '') return true;
      const extra = visit.results ? visit.results[c + '__num'] : undefined;
      return extra !== undefined && extra !== null && String(extra).trim() !== '';
    });
  }

  function computeSmartPrintLayout(rawUnits, visit, map, maxPerPage, mode){
    const cap = Math.max(6, Math.min(20, Number(maxPerPage || state.settings.maxTestsPerPage || 12)));
    const compactMode = (mode === 'compact');
    // Group units into clinical panels
    const panelGroups = new Map();
    rawUnits.forEach(u => {
      const info = getSmartPanelInfo(u, visit, map);
      u._panelInfo = info;
      if(!panelGroups.has(info.id)) panelGroups.set(info.id, { info, units: [] });
      panelGroups.get(info.id).units.push(u);
    });

    // Order panels clinically (CBC -> Liver -> Kidney -> Lipid -> Diabetes -> Electrolytes -> Iron -> Cardiac -> Coag -> Thyroid -> Hormones -> Vitamins -> Inflam -> Virology -> Tumor -> Other -> Micro -> Urine/Stool)
    const sortedPanels = Array.from(panelGroups.values()).sort((a, b) => a.info.prio - b.info.prio);

    const orderedUnits = [];
    const pageMap = {};
    let nextPage = 1;
    const packablePages = [];

    sortedPanels.forEach(pg => {
      if(pg.info.standalone){
        const pNum = nextPage++;
        pg.units.forEach(u => {
          orderedUnits.push(u);
          pageMap[u.key] = pNum;
        });
        return;
      }

      const pDef = SMART_CLINICAL_PANELS.find(x => x.id === pg.info.id);
      const panelUnits = pDef
        ? [...pg.units].sort((a, b) => {
            const ia = pDef.codes.indexOf(a.codes && a.codes[0]);
            const ib = pDef.codes.indexOf(b.codes && b.codes[0]);
            return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
          })
        : pg.units;
      if(!compactMode){
        // PANEL-PER-PAGE MODE (Default Smart Grouping):
        // Keep EVERY clinical panel cleanly together on its own dedicated A4 page!
        // Never mix unrelated panels (e.g. Liver + Tumor Markers + Kidney).
        for(let i=0; i<panelUnits.length; i += cap){
          const chunk = panelUnits.slice(i, i + cap);
          const pNum = nextPage++;
          chunk.forEach(u => {
            orderedUnits.push(u);
            pageMap[u.key] = pNum;
          });
        }
        return;
      }

      // COMPACT MODE: pack whole panels without splitting any single panel across pages
      const panelCost = panelUnits.length + 1;
      if(panelUnits.length <= cap){
        let target = packablePages.find(p => (p.usedRows + panelCost) <= (cap + 1));
        if(!target){
          target = { pageNum: nextPage++, usedRows: 0 };
          packablePages.push(target);
        }
        panelUnits.forEach(u => {
          orderedUnits.push(u);
          pageMap[u.key] = target.pageNum;
        });
        target.usedRows += panelCost;
      }else{
        for(let i=0; i<panelUnits.length; i += cap){
          const chunk = panelUnits.slice(i, i + cap);
          const pNum = nextPage++;
          chunk.forEach(u => {
            orderedUnits.push(u);
            pageMap[u.key] = pNum;
          });
        }
      }
    });

    // Renumber pages densely 1..N in display order
    const seenP = [];
    orderedUnits.forEach(u => {
      const p = pageMap[u.key];
      if(!seenP.includes(p)) seenP.push(p);
    });
    const denseMap = {};
    seenP.forEach((oldP, i) => { denseMap[oldP] = i + 1; });
    const finalPages = {};
    orderedUnits.forEach(u => { finalPages[u.key] = denseMap[pageMap[u.key]] || 1; });

    return { orderedUnits, order: orderedUnits.map(u => u.key), pages: finalPages };
  }

  function getVisitReportUnits(visit){
    const map = getCatalogMap();
    const used = new Set();

    const cbcBundle = BUNDLES.find(b=>b.id==='CBC');
    const hasFullCbc = cbcBundle && cbcBundle.codes.every(c=>visit.tests.includes(c));

    // Build base unit list
    let rawUnits = [];
    const hiddenMap = visit.hiddenTests || {};
    if(hasFullCbc){
      cbcBundle.codes.forEach(c=>used.add(c));
      const visCbc = cbcBundle.codes.filter(c=>visit.tests.includes(c) && !hiddenMap[c]);
      if(visCbc.length) rawUnits.push({ key:'UNIT_CBC', label:'CBC 5-Part Differential (Panel)', dept:'Hematology', codes:visCbc });
    }
    visit.tests.forEach(c=>{
      if(used.has(c) || hiddenMap[c]) return;
      const t = map[c]; if(!t) return;
      rawUnits.push({ key:c, label:t.name, dept:t.dept, codes:[c] });
    });

    // Optional Hide Empty Tests filter (only if at least 1 test has a result, so empty preview still shows all)
    if(state.settings && state.settings.hideEmptyOnReport){
      const nonEmpty = rawUnits.filter(u => unitHasEnteredResult(u, visit));
      if(nonEmpty.length > 0) rawUnits = nonEmpty;
    }

    // If user hasn't saved a custom manual layout, automatically apply Smart A4 Clinical Organizer!
    if(!(visit.reportLayout && Array.isArray(visit.reportLayout.order) && visit.reportLayout.pages)){
      const smart = computeSmartPrintLayout(rawUnits, visit, map, state.settings.maxTestsPerPage || 14);
      smart.orderedUnits.forEach(u => { u.page = smart.pages[u.key] || 1; });
      return smart.orderedUnits;
    }

    const units = [];
    const byKey = {};
    rawUnits.forEach(u=>byKey[u.key]=u);
    visit.reportLayout.order.forEach(k=>{
      if(byKey[k]){ units.push(byKey[k]); delete byKey[k]; }
    });
    rawUnits.forEach(u=>{ if(byKey[u.key]) units.push(u); });

    const smartFallback = computeSmartPrintLayout(units, visit, map, state.settings.maxTestsPerPage || 14);
    const pagesMap = visit.reportLayout.pages || {};
    units.forEach(u=>{
      u.page = pagesMap[u.key] || smartFallback.pages[u.key] || 1;
    });
    return units;
  }

  function ensureReportLayout(visit){
    const units = getVisitReportUnits(visit);
    if(!visit.reportLayout){
      const pages = {};
      units.forEach(u=>pages[u.key]=u.page);
      visit.reportLayout = { order: units.map(u=>u.key), pages };
    }else{
      visit.reportLayout.order = units.map(u=>u.key);
      if(!visit.reportLayout.pages) visit.reportLayout.pages = {};
      units.forEach(u=>{ if(!visit.reportLayout.pages[u.key]) visit.reportLayout.pages[u.key]=u.page; });
    }
    return units;
  }

  
    function renderUnifiedMicroReportBody(mr, fallbackName){
      if(!mr) return '';
      if(mr.bodyHtml && String(mr.bodyHtml).trim()){
        return `<div class="a4-micro-body">${mr.bodyHtml}</div>`;
      }
      // Fallback for previously saved reports before bodyHtml capture (reproduces exact Micro Lab body)
      const tn = String(mr.ttype || mr.tcustom || fallbackName || 'Culture & Sensitivity').trim();
      const shortTest = tn.replace(/\s*&\s*Sensitivity/i, '').trim() || 'Culture';
      let media = String(mr.media || '').trim();
      let incub = String(mr.incub || '').trim();
      const cond = String(mr.cond || '').trim();
      if(!media || !incub){
        const mOn = cond.match(/^(.+?)\s+on\s+(.+?)\s+at\s+(.+)$/i);
        if(mOn){
          if(!media) media = mOn[2].trim();
          if(!incub) incub = (mOn[1].trim() + ' at ' + mOn[3].trim()).replace(/\s+/g, ' ');
        }else{
          if(!media) media = /urine/i.test(tn) ? 'CLED Agar & MacConkey Agar' : /stool/i.test(tn) ? 'MacConkey, XLD & SS Agar' : 'Blood Agar, Chocolate Agar & MacConkey Agar';
          if(!incub) incub = cond || 'Aerobic incubation at 37°C for 24–48 Hours';
        }
      }
      const sArr = Array.isArray(mr.sensitive) ? mr.sensitive : [];
      const iArr = Array.isArray(mr.intermediate) ? mr.intermediate : [];
      const rArr = Array.isArray(mr.resistant) ? mr.resistant : [];
      const abRows = Array.isArray(mr.antibiogram) && mr.antibiogram.length ? mr.antibiogram : [];
      if(!sArr.length && !iArr.length && !rArr.length && abRows.length){
        abRows.forEach(a => {
          if(a.res==='S') sArr.push(a.ab);
          else if(a.res==='I') iArr.push(a.ab);
          else if(a.res==='R') rArr.push(a.ab);
        });
      }
      const hasAnyAbx = sArr.length || iArr.length || rArr.length;
      const microTbl = mr.gram ? `<div class="ng-sec">1. DIRECT MICROSCOPY</div><table class="micro-tbl"><tr><td class="mk">Direct Gram Stain</td><td class="mv" colspan="3">${esc(mr.gram)}</td></tr></table>` : '';
      const secNum = mr.gram ? 2 : 1;

      if(mr.nogrowth || !hasAnyAbx){
        const finding = String(mr.finding || mr.ngtext || (mr.nogrowth ? 'NO PATHOGENIC GROWTH' : (mr.org || mr.summary || 'NO PATHOGENIC GROWTH'))).trim();
        let notesHtml = '';
        const rawNote = String(mr.comments || mr.comment || '').trim();
        if(rawNote){
          notesHtml = rawNote.split(/\r?\n/).filter(Boolean).map(line => {
            const l = line.trim();
            const noDash = (l.indexOf('-') === 0 || /^\d+[\.)]\s*/.test(l));
            return `<p>${noDash ? esc(l) : '- ' + esc(l)}</p>`;
          }).join('');
        }else{
          const isUrine = /urine/i.test(tn);
          const isBlood = /blood/i.test(tn);
          const isWound = /wound|pus|abscess/i.test(tn + ' ' + (mr.stype || ''));
          if(isBlood && mr.nogrowth){
            notesHtml = `<p>- <b>Blood Culture:</b> Culture yielded ${esc(finding.toLowerCase())} of aerobic &amp; anaerobic incubation at 37°C.</p>` +
              `<p>- <b>Clinical Correlation:</b> A negative blood culture does not completely exclude bacteremia, especially with prior antimicrobial therapy or fastidious organisms. Clinical correlation is advised.</p>`;
          }else if(isWound && mr.nogrowth){
            notesHtml = `<p>- <b>${esc(shortTest)}:</b> Culture yielded ${esc(finding.toLowerCase())} after incubation at 37°C.</p>` +
              `<p>- <b>Clinical Note:</b> A &ldquo;No Growth&rdquo; result from a wound or pus swab may occur if prior antibiotic therapy was taken or superficial swabbing was performed.</p>` +
              `<p>- <b>Recommendation:</b> Clinical correlation is advised; if signs of infection persist, consider a repeat deep-wound swab or aspirate prior to antimicrobial therapy.</p>`;
          }else{
            notesHtml = `<p>- <b>${esc(shortTest)}:</b> Culture yielded ${esc(finding.toLowerCase())}${isUrine && mr.nogrowth ? ' (&lt; 1,000 CFU/mL)' : ''} after incubation at 37°C.</p>` +
              `<p>- <b>Clinical Correlation:</b> A negative culture may occur due to prior antimicrobial therapy, fastidious organisms, or non-bacterial etiology. Correlation with ${isUrine ? 'urinalysis and ' : ''}clinical findings is advised.</p>`;
          }
        }
        return `<div class="a4-micro-body">
          ${microTbl}
          <div class="ng-sec">${secNum}. ${esc(tn.toUpperCase())}</div>
          <table class="ng-tbl">
            <tr><th style="width:30%">INVESTIGATION NAME</th><th style="width:36%">CULTURE MEDIA USED</th><th style="width:34%">INCUBATION PARAMETERS</th></tr>
            <tr><td>${esc(tn)}</td><td>${esc(media)}</td><td>${esc(incub)}</td></tr>
          </table>
          <div class="ng-finding">
            <div class="ng-flbl">CULTURE FINDING</div>
            <div class="ng-fval">${esc(finding)}</div>
          </div>
          <div class="ng-sec">CLINICAL NOTE / INTERPRETATION</div>
          <div class="ng-notes">${notesHtml}</div>
        </div>`;
      }

      // Positive Growth fallback (exact Micro Lab layout)
      const listCol = arr => arr.length ? arr.map(x => `<div>&bull; ${esc(x)}</div>`).join('') : '<span style="color:#94A3B8">—</span>';
      let cultRows = '';
      if(cond) cultRows += `<tr><td class="ck">Culture Conditions</td><td class="cv">${esc(cond)}</td></tr>`;
      cultRows += `<tr><td class="ck">Growth</td><td class="cv"><span class="c-pill-g">Positive Growth</span></td></tr>`;
      if(mr.colonyCount) cultRows += `<tr><td class="ck">Colony Count</td><td class="cv"><span class="c-pill-c">${esc(mr.colonyCount)}</span></td></tr>`;
      const isDual = !!(mr.org2 && String(mr.org2).trim());
      cultRows += `<tr class="org-row"><td class="ck">${isDual ? 'Isolated Organism (1)' : 'Isolated Organism'}</td><td class="cv"><span class="c-org">${esc(mr.org || 'Positive Growth')}</span></td></tr>`;
      if(isDual){
        cultRows += `<tr class="org-row"><td class="ck" style="background:#F5F3FF;color:#6D28D9">Isolated Organism (2)</td><td class="cv" style="background:#FAF5FF"><span class="c-org" style="color:#6D28D9">${esc(mr.org2)}</span></td></tr>`;
      }
      const rawNote = String(mr.comments || mr.comment || '').trim();
      return `<div class="a4-micro-body">
        ${microTbl}
        <h2>${secNum}. CULTURE &amp; ISOLATION RESULTS</h2>
        <table class="cult-tbl">${cultRows}</table>
        <h2>${secNum + 1}. ANTIMICROBIAL SUSCEPTIBILITY TESTING</h2>
        <table class="ab">
          <tr><th class="s">Sensitive (S)</th><th class="i">Intermediate (I)</th><th class="r">Resistant (R)</th></tr>
          <tr><td>${listCol(sArr)}</td><td>${listCol(iArr)}</td><td>${listCol(rArr)}</td></tr>
        </table>
        ${rawNote ? `<div class="comm"><b>Comments &amp; Recommendations:</b>${esc(rawNote)}</div>` : ''}
      </div>`;
    }

  function buildVisitA4PagesHTML(visit){
    const patient = getPatient(visit.patientId);
    const map = getCatalogMap();
    const units = getVisitReportUnits(visit);

    // Group units by page number (sorted ascending), preserving unit order within each page!
    const pageNums = Array.from(new Set(units.map(u=>u.page))).sort((a,b)=>a-b);
    const maxPage = Math.max(3, ...pageNums);
    const totalPages = pageNums.length || 1;
    const wbcVal = parseFloat(visit.results.WBC);
    const refGrpLabel = getAgeGroup(patient.age,patient.ageUnit)==='C'
      ? 'PEDIATRIC REFERENCE'
      : (patient.sex==='Female' ? 'ADULT FEMALE REFERENCE' : 'ADULT MALE REFERENCE');

    // Render each custom page
    const pagesHTML = pageNums.map((pNum, pIdx)=>{
      const pageUnits = units.filter(u=>u.page===pNum);
      const pageDepts = Array.from(new Set(pageUnits.map(u=>u.dept)));
      const primaryDept = pageDepts[0] || 'Clinical Chemistry';
      const isMixed = pageDepts.length > 1;
      const meta = isMixed ? {
        deptTitle: pageDepts.map(d=>d.toUpperCase()).join(' & ') + ' DEPARTMENT',
        sub: 'Automated Clinical Diagnostics • ISO 15189 Quality Standards',
        specimen: pageDepts.includes('Hematology') && pageDepts.includes('Clinical Chemistry') ? 'EDTA Blood / Serum' : (DEPT_REPORT_META[primaryDept]?.specimen || 'Serum / Whole Blood'),
        secBar: 'COMBINED LABORATORY INVESTIGATION PROFILE',
        notesTitle: 'CLINICAL ASSESSMENT NOTES',
        unitSig: 'Laboratory Diagnostics Unit'
      } : (DEPT_REPORT_META[primaryDept] || {
        deptTitle: primaryDept.toUpperCase() + ' DEPARTMENT',
        sub: 'Automated Clinical Diagnostics • ISO 15189 Quality Standards',
        specimen: 'Serum / Whole Blood',
        secBar: primaryDept.toUpperCase() + ' PROFILE',
        notesTitle: primaryDept.toUpperCase() + ' CLINICAL NOTES',
        unitSig: primaryDept + ' Unit'
      });

      const orderedCodes = [];
      pageUnits.forEach(u=>u.codes.forEach(c=>orderedCodes.push(c)));
      const tests = orderedCodes.map(c=>map[c]).filter(Boolean);
      const regTests = tests.filter(t=>t.type!=='structured');
      const structTests = tests.filter(t=>t.type==='structured');
      const isFertility = !isMixed && primaryDept==='Immunology & Hormones' && regTests.some(t=>t.cycleDependent);
      const secTitle = isFertility ? 'REPRODUCTIVE & FERTILITY HORMONE PROFILE' : meta.secBar;
      const flagColTitle = isFertility ? 'INTERPRETATION' : 'FLAG';

      const microReportTests = regTests.filter(t => visit.microReports && visit.microReports[t.code]);
      const stdRegTests = regTests.filter(t => !(visit.microReports && visit.microReports[t.code]));
      let microBodyHTML = '';
      microReportTests.forEach(t => {
        const spec = resolveTestSpec(t, patient, visit);
        microBodyHTML += renderUnifiedMicroReportBody(visit.microReports[t.code], spec.name);
      });
      let tableRows = '';
      if(stdRegTests.length){
        let lastGrp = null;
        const pageHasHomair = stdRegTests.some(x => x.code === 'HOMAIR');
        stdRegTests.forEach(t=>{
          const spec = resolveTestSpec(t, patient, visit);
          const grp = (pageHasHomair && (t.code==='FBS' || t.code==='INS' || t.code==='HOMAIR'))
            ? 'INSULIN RESISTANCE PROFILE (HOMA-IR)'
            : (t.subGroup
                ? (t.subGroup==='RED BLOOD CELL INDICES' ? `${t.subGroup} (${refGrpLabel})` : t.subGroup)
                : (isMixed ? t.dept.toUpperCase() : null));
          if(grp && grp !== lastGrp){
            tableRows += `<tr class="a4-subgrp"><td colspan="5">${esc(grp)}</td></tr>`;
            lastGrp = grp;
          }
          const rawVal = visit.results[t.code];
          const rawNumExtra = (t.type === 'qual' && visit.results[t.code + '__num']) ? String(visit.results[t.code + '__num']).trim() : '';
          const hasVal = (rawVal !== undefined && rawVal !== '') || rawNumExtra !== '';
          const fl = evalFlag(rawVal, t, patient, visit);

          let resDisplay = hasVal
            ? (rawVal && rawNumExtra ? `${esc(rawVal)} (${esc(rawNumExtra)})` : esc(rawVal || rawNumExtra))
            : 'Pending';
          let unitDisplay = esc(spec.unit || '');
          let refDisplay = esc(spec.refText).replace(/\n/g, '<br>');
          let flagHTML = `<span class="a4-flag-norm">Normal</span>`;
          let resCellCls = '';

          if(t.absRef && hasVal && !isNaN(wbcVal) && !isNaN(parseFloat(rawVal))){
            const pct = parseFloat(rawVal);
            const abs = ((pct / 100) * wbcVal);
            resDisplay = `${pct.toFixed(1)}% &nbsp;|&nbsp; ${abs.toFixed(2)}`;
            unitDisplay = `% &nbsp;|&nbsp; 10³/µL`;
            refDisplay = `${spec.refText}% &nbsp;|&nbsp; ${t.absRef[0].toFixed(2)}-${t.absRef[1].toFixed(2)}`;
            if(abs < t.absRef[0]){
              resCellCls = 'lo';
              const shortN = t.code==='NEUT'?'Abs. Neut -':t.code==='MONO'?'Abs. Mono -':'Abs. Low -';
              flagHTML = `<span class="a4-flag-low">${shortN}</span>`;
            }else if(abs > t.absRef[1]){
              resCellCls = 'hi';
              flagHTML = `<span class="a4-flag-high">Abs. High +</span>`;
            }
          }else if(t.cycleDependent && patient.sex==='Female'){
            flagHTML = `<span class="a4-flag-norm">Cycle-Dependent</span>`;
          }else if(!hasVal){
            flagHTML = `<span style="color:#94a3b8;font-size:11px">Pending</span>`;
          }else if(fl==='CRIT'){
            resCellCls = 'hi';
            flagHTML = `<span class="a4-flag-crit">CRITICAL !</span>`;
          }else if(fl==='HIGH'){
            resCellCls = 'hi';
            flagHTML = `<span class="a4-flag-high">High +</span>`;
          }else if(fl==='LOW'){
            resCellCls = 'lo';
            const lowTxt = t.code==='WBC' ? 'Leukopenia -' : 'Low -';
            flagHTML = `<span class="a4-flag-low">${lowTxt}</span>`;
          }else if(fl==='ABNORMAL'){
            resCellCls = 'hi';
            const rLow = String(rawVal || '').toLowerCase();
            const abnLbl = rLow.includes('detected') ? 'Detected !' : rLow.includes('reactive') ? 'Reactive !' : rLow.includes('positive') ? 'Positive !' : 'Abnormal !';
            flagHTML = `<span class="a4-flag-high">${abnLbl}</span>`;
          }else if(fl==='BORDERLINE'){
            resCellCls = 'lo';
            flagHTML = `<span class="a4-flag-low" style="background:#fef3c7;color:#b45309;border-color:#f59e0b">Borderline</span>`;
          }

          const mr = (visit.microReports && visit.microReports[t.code]) ? visit.microReports[t.code] : null;
          if(mr){
            const abRows = Array.isArray(mr.antibiogram) && mr.antibiogram.length
              ? mr.antibiogram
              : [
                  ...(mr.sensitive || []).map(a => ({ ab: a, res: 'S', zone: '' })),
                  ...(mr.intermediate || []).map(a => ({ ab: a, res: 'I', zone: '' })),
                  ...(mr.resistant || []).map(a => ({ ab: a, res: 'R', zone: '' }))
                ];
            const resBox = mr.nogrowth
              ? `<div style="background:#f0fdf4;border:1.5px solid #16a34a;border-radius:8px;padding:9px 12px;margin:8px 0;color:#15803d;font-weight:800;font-size:13px">✅ NO PATHOGENIC GROWTH — ${esc(mr.ngtext || mr.summary || 'No pathogenic growth after incubation')}</div>`
              : `<div style="background:#fef2f2;border:1.5px solid #dc2626;border-radius:8px;padding:9px 12px;margin:8px 0">
                   <div style="font-size:13px;font-weight:900;color:#991b1b">🦠 Isolated Organism: ${esc(mr.org || 'Positive Growth')}${mr.colonyCount ? ` &nbsp;|&nbsp; Colony Count: <span style="color:#0f2342">${esc(mr.colonyCount)}</span>` : ''}</div>
                   ${mr.org2 ? `<div style="font-size:12px;font-weight:700;color:#b91c1c;margin-top:3px">+ Co-Isolated Organism: ${esc(mr.org2)}</div>` : ''}
                 </div>`;
            const abTable = (!mr.nogrowth && abRows.length) ? `
              <div style="font-size:11.5px;font-weight:800;color:#0f2342;margin:8px 0 4px;letter-spacing:.3px">ANTIMICROBIAL SUSCEPTIBILITY TESTING (CLSI ANTIBIOGRAM)</div>
              <table style="width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:6px">
                <thead><tr style="background:#0f2342;color:#fff"><th style="padding:5px 8px;text-align:left">Antibiotic Agent</th><th style="padding:5px 8px;text-align:center;width:90px">Zone / MIC</th><th style="padding:5px 8px;text-align:center;width:130px">Interpretation</th></tr></thead>
                <tbody>` + abRows.map(a => {
                  const st = a.res === 'S'
                    ? '<span style="background:#dcfce7;color:#15803d;padding:2px 9px;border-radius:999px;font-weight:800">S — Sensitive</span>'
                    : a.res === 'I'
                      ? '<span style="background:#fef3c7;color:#b45309;padding:2px 9px;border-radius:999px;font-weight:800">I — Intermediate</span>'
                      : '<span style="background:#fee2e2;color:#b91c1c;padding:2px 9px;border-radius:999px;font-weight:800">R — Resistant</span>';
                  return `<tr style="border-bottom:1px solid #e2e8f0"><td style="padding:4px 8px;font-weight:700;color:#0f172a">${esc(a.ab)}</td><td style="padding:4px 8px;text-align:center;color:#475569">${esc(a.zone || '—')}</td><td style="padding:4px 8px;text-align:center">${st}</td></tr>`;
                }).join('') + `</tbody></table>` : '';
            tableRows += `<tr><td colspan="5" style="padding:8px 4px">
              <div style="border:1.5px solid #cbd5e1;border-radius:10px;padding:10px 12px;background:#ffffff">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-bottom:6px">
                  <div style="font-weight:900;color:#0f2342;font-size:13.5px">🧫 ${esc(mr.ttype || spec.name)}</div>
                  <div style="font-size:11.5px;color:#475569"><b>Specimen:</b> ${esc(mr.stype || 'Clinical Specimen')}${mr.labRef ? ` &nbsp;|&nbsp; <b>Lab Ref:</b> ${esc(mr.labRef)}` : ''}${mr.cond ? ` &nbsp;|&nbsp; <b>Incubation:</b> ${esc(mr.cond)}` : ''}</div>
                </div>
                ${mr.gram ? `<div style="font-size:11.5px;color:#334155;margin-bottom:4px"><b>Direct Gram Stain:</b> ${esc(mr.gram)}</div>` : ''}
                ${resBox}
                ${abTable}
                ${mr.comment ? `<div style="font-size:11.5px;color:#334155;background:#f8fafc;border-right:3px solid #0e9f8e;padding:6px 10px;border-radius:6px;margin-top:6px"><b>Clinical Comment:</b> ${esc(mr.comment)}</div>` : ''}
              </div>
            </td></tr>`;
            return;
          }

          tableRows += `
            <tr>
              <td>
                <div class="a4-t-name">${esc(spec.name)}</div>
                ${t.method ? `<div class="a4-t-method">${esc(t.method)}</div>` : ''}
              </td>
              <td class="a4-res-cell ${resCellCls}">${resDisplay}${(()=>{
                if(state.settings.showDeltaOnReport===false || !hasVal) return '';
                const prev = findPreviousResult(patient.id, visit.id, t.code);
                if(!prev) return '';
                const di = calcDeltaInfo(rawVal, prev.val);
                return `<div class="a4-delta-sub ${di&&di.significant?'sig':''}">Prev: ${esc(prev.val)} (${prev.date})${di?' '+di.arrow:''}</div>`;
              })()}</td>
              <td style="white-space:nowrap">${unitDisplay}</td>
              <td class="a4-ref-cell">${refDisplay}</td>
              <td>${flagHTML}</td>
            </tr>
          `;
        });
      }

      let structHTML = '';
      function isStructuredValAbnormal(f, rawVal){
        const s = String(rawVal || '').trim().toLowerCase();
        if(!s || s === '—' || s === 'not done' || s === 'absent' || s === 'negative' || s === 'nil' || s === 'none' || s.startsWith('no ') || s === '0-2' || s === '2-4' || s === 'few' || s === 'few (+)' || s === 'formed' || s === 'semi-formed' || s === 'soft' || s === 'brown' || s === 'yellowish brown' || s === 'light brown' || s === 'characteristic' || s === 'offensive' || s === 'acidic' || s === 'alkaline' || s === 'neutral' || s === 'yellow' || s === 'pale yellow' || s === 'amber yellow' || s === 'straw' || s === 'clear' || s === 'normal trace' || s === 'normal') return false;
        if(/(present|positive|over |\+\+|\+\+\+|cyst|trophozoite|ova|larva|melena|reddish|watery|loose|putrid|offensive|foul|entamoeba|giardia|ascaris|hymenolepis|ancylostoma|enterobius|schistosoma|fasciola|taenia|blastocystis|cryptosporidium|strongyloides|turbid|cloudy|smoky|oxalate|uric acid|urates|phosphates|casts|trichomonas)/i.test(s)) return true;
        const mNum = s.match(/^(\d+)/);
        if(mNum && (f.k.includes('Pus') || f.k.includes('RBC')) && parseInt(mNum[1], 10) >= 5) return true;
        return false;
      }
      structTests.forEach(t=>{
        const spec = resolveTestSpec(t, patient, visit);
        const obj = (visit.results[t.code] && typeof visit.results[t.code]==='object') ? visit.results[t.code] : {};
        const hasSecs = t.fields.some(f=>f.sec);
        if(hasSecs){
          let lastSec = '';
          const rows = [];
          const hiddenFieldsMap = (visit.hiddenStructFields && visit.hiddenStructFields[t.code]) ? visit.hiddenStructFields[t.code] : {};
          let commentTxt = '';
          t.fields.forEach(f=>{
            if(hiddenFieldsMap[f.k]) return;
            if(f.isComment){
              commentTxt = (obj[f.k] || '').trim();
              return;
            }
            const rawVal = obj[f.k] !== undefined && obj[f.k] !== '' ? obj[f.k] : (f.def || '—');
            if(rawVal === 'Not Done') return;
            if(f.sec && f.sec !== lastSec){
              lastSec = f.sec;
              rows.push(`<tr style="background:#eef4fb"><td colspan="3" style="font-weight:900;font-size:10.5px;color:#0b1f3a;letter-spacing:.5px;padding:5px 8px;border-top:1.5px solid #cbd5e1">${esc(f.sec.toUpperCase())}</td></tr>`);
            }
            const abn = isStructuredValAbnormal(f, rawVal);
            const valWithUnit = f.unit && rawVal !== '—' && !String(rawVal).includes('/HPF') ? `${rawVal} ${f.unit}` : rawVal;
            rows.push(`<tr>
              <td class="a4-t-name" style="padding:4px 8px">${esc(f.k)}</td>
              <td style="text-align:left;padding:4px 8px;font-weight:${abn?'900':'700'};color:${abn?'#b91c1c':'#0f172a'}">${esc(valWithUnit)}${abn?' <span style="font-size:9.5px;background:#fee2e2;color:#991b1b;padding:1px 5px;border-radius:4px;margin-left:4px">ABNORMAL</span>':''}</td>
              <td style="text-align:left;padding:4px 8px;color:#64748b;font-size:11px">${esc(f.ref || '—')}</td>
            </tr>`);
          });
          if(commentTxt){
            rows.push(`<tr style="background:#f8fafc"><td class="a4-t-name" style="padding:5px 8px;font-weight:800">Comment</td><td colspan="2" style="text-align:left;padding:5px 8px;font-weight:700;color:#0f172a">${esc(commentTxt)}</td></tr>`);
          }
          structHTML += `
            <div class="a4-sec-bar" style="margin-top:8px">${esc(spec.name.toUpperCase())}</div>
            <table class="a4-tbl">
              <thead><tr><th style="width:36%">Parameter</th><th style="width:38%;text-align:left">Result</th><th style="width:26%;text-align:left">Reference / Normal</th></tr></thead>
              <tbody>${rows.join('')}</tbody>
            </table>
          `;
        }else{
          structHTML += `
            <div class="a4-sec-bar" style="margin-top:8px">${esc(spec.name.toUpperCase())}</div>
            <table class="a4-tbl">
              <thead><tr><th style="width:42%">Parameter</th><th style="width:58%;text-align:left">Result</th></tr></thead>
              <tbody>
                ${t.fields.filter(f=>!(visit.hiddenStructFields && visit.hiddenStructFields[t.code] && visit.hiddenStructFields[t.code][f.k])).map(f=>`<tr><td class="a4-t-name">${esc(f.k)}</td><td style="text-align:left;font-weight:700">${esc(obj[f.k]||'—')}</td></tr>`).join('')}
              </tbody>
            </table>
          `;
        }
      });

      const combinedNotes = pageDepts.map(d=>{
        const saved = (visit.deptNotes && visit.deptNotes[d]) ? visit.deptNotes[d].trim() : '';
        return saved || generateAutoDeptNote(visit, d);
      }).filter(Boolean).join('\n');
      const repDate = new Date(visit.approvedAt || visit.createdAt).toLocaleDateString('en-GB');

      return `
        <div class="a4-page">
          <div class="a4-banner">
            <div class="a4-brand-row">
              ${(state.settings.logoDataUrl || window.AAHL_OFFICIAL_LOGO_URL) ? `<img src="${state.settings.logoDataUrl || window.AAHL_OFFICIAL_LOGO_URL}" class="a4-logo-img" alt="AAHL LAB Logo">` : ''}
              <div class="a4-b-left">
                <h2>${esc((state.settings.labName||'AAHL LAB').toUpperCase())} &mdash; CLINICAL DIAGNOSTIC LABORATORY</h2>
                <div class="a4-b-dept">${esc(meta.deptTitle)}</div>
                <div class="a4-b-sub">${esc(meta.sub)}</div>
              </div>
            </div>
            <div class="a4-badge-final ${visit.status==='approved'?'':'a4-badge-prelim'}">
              ${visit.status==='approved' ? 'FINAL VERIFIED<br>REPORT' : 'PRELIMINARY<br>REPORT'}
            </div>
          </div>

          <div class="a4-demo-card">
            <div class="a4-demo-item"><div class="lbl">PATIENT NAME</div><div class="val" dir="auto">${esc(patient.name)}</div></div>
            <div class="a4-demo-item"><div class="lbl">AGE / GENDER</div><div class="val">${esc(patient.age)} ${esc(patient.ageUnit)} ${esc(patient.sex)}</div></div>
            <div class="a4-demo-item"><div class="lbl">REPORT DATE</div><div class="val">${esc(repDate)}</div></div>
            <div class="a4-demo-item"><div class="lbl">SPECIMEN TYPE</div><div class="val">${esc(meta.specimen)}</div></div>
            <div class="a4-demo-item"><div class="lbl">DEPARTMENT</div><div class="val">${esc(pageDepts.join(' & '))}</div></div>
            <div class="a4-demo-item"><div class="lbl">STATUS</div><div class="val ${visit.status==='approved'?'valid':'pending'}">${visit.status==='approved'?'Validated':'In Review'}</div></div>
          </div>

          ${microBodyHTML}

          ${stdRegTests.length ? `
            <div class="a4-sec-bar">${esc(secTitle)}</div>
            <table class="a4-tbl">
              <thead>
                <tr>
                  <th style="width:33%">${primaryDept==='Hematology' && !isMixed ? 'PARAMETER' : 'TEST NAME'}</th>
                  <th style="width:16%">RESULT</th>
                  <th style="width:12%">UNIT</th>
                  <th style="width:25%">REFERENCE RANGE</th>
                  <th style="width:14%">${flagColTitle}</th>
                </tr>
              </thead>
              <tbody>${tableRows}</tbody>
            </table>
          ` : ''}

          ${structHTML}

          ${combinedNotes ? `
            <div class="a4-notes-box">
              <div class="a4-notes-title">${esc(meta.notesTitle)}</div>
              <div class="a4-notes-body">${esc(combinedNotes)}</div>
            </div>
          ` : ''}

          <div class="a4-spacer"></div>

          <div class="a4-sigs">
            <div class="a4-sig-col">
              <div class="a4-sig-line"></div>
              <div class="a4-sig-name">Chemist / Medical Analyst</div>
              <div class="a4-sig-role">${esc(meta.unitSig)}</div>
            </div>
            <div class="a4-qr-box" title="Scan to Verify Official Digital Report">
              ${buildVerificationQRSvg(getVisitQrPayload(visit, patient))}
              <div class="a4-qr-lbl">SCAN TO VERIFY • ${esc(visit.id)}</div>
            </div>
            <div class="a4-sig-col">
              ${state.settings.stampDataUrl ? `<img src="${state.settings.stampDataUrl}" class="a4-stamp-img" alt="Stamp &amp; Signature">` : ''}
              <div class="a4-sig-line"></div>
              <div class="a4-sig-name">${esc(state.settings.doctor)}</div>
              <div class="a4-sig-role">Laboratory Director &amp; Quality Review &bull; ${esc(state.settings.phone)}</div>
            </div>
          </div>

          <div class="a4-bottom-bar">
            <span>Confidential Medical Record &bull; Results relate only to the specimen tested and should be interpreted in clinical context.</span>
            <strong>Page ${pIdx+1} of ${totalPages}</strong>
          </div>
        </div>
      `;
    }).join('');
    return { pagesHTML, totalPages, units, pageNums, maxPage };
  }

  function openReportModal(visitId, keepOpen){
    const visit = state.visits.find(v=>v.id===visitId);
    if(!visit) return;
    ui.activeReportVisitId = visitId;
    if(!keepOpen){ rlPanelOpen = true; rlSelectedKeys.clear(); }

    const { pagesHTML, totalPages, units, maxPage } = buildVisitA4PagesHTML(visit);

    // Build Design 3 + ↑/↓ Reorder Designer HTML
    let pageBtns = '';
    for(let p=1; p<=maxPage; p++){
      pageBtns += `<button type="button" class="btn-primary btn-sm" data-rl-assign="${p}">Put in P${p}</button>`;
    }
    pageBtns += `<button type="button" class="btn-teal btn-sm" data-rl-assign="${maxPage+1}">+ New P${maxPage+1}</button>`;

    const designerHTML = `
      <div class="rl-bar no-print">
        <div>
          <strong style="font-size:13px;color:var(--navy)">📐 Report Pages: ${totalPages} page(s)</strong>
          <span style="font-size:12px;color:var(--muted);margin-left:6px">Combine tests on the same page or reorder with ↑ ↓</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          <button type="button" class="btn-teal btn-sm" id="rlSmartAutoBtn" title="كل مجموعة تحاليل في ورقة A4 مستقلة (CBC، كبد، كلى، دهون، أورام...)">✨ ترتيب ذكي (مجموعة/ورقة)</button>
          <button type="button" class="btn-outline btn-sm" id="rlSmartCompactBtn" title="تجميع ذكي لأقل عدد أوراق بدون فصل أي مجموعة">📦 دمج ذكي</button>
          <select id="rlMaxPerPageSel" class="rl-max-sel" title="الحد الأقصى للتحاليل في كل ورقة A4">
            ${[10,12,14,16,18].map(n => `<option value="${n}" ${(Number(state.settings.maxTestsPerPage||14)===n)?'selected':''}>${n} تحليل/ورقة${n===14?' (مثالي)':''}</option>`).join('')}
          </select>
          <button type="button" class="btn-outline btn-sm" id="rlHideEmptyBtn" title="إخفاء التحاليل التي لم تُدخل نتيجتها بعد عند الطباعة">إخفاء الفارغ: ${state.settings.hideEmptyOnReport?'ON':'OFF'}</button>
          <button type="button" class="btn-soft btn-sm" id="rlMergeAllBtn">دمج في ورقة 1</button>
          <button type="button" class="btn-outline btn-sm" id="rlAutoDeptBtn">حسب القسم</button>
          <button type="button" class="btn-outline btn-sm" id="rlToggleDeltaBtn" title="Toggle previous result comparison on report">Δ Prev: ${state.settings.showDeltaOnReport!==false?'ON':'OFF'}</button>
          <button type="button" class="btn-amber-soft btn-sm" id="rlToggleBtn">${rlPanelOpen ? 'إخفاء المنظم ▲' : 'تخصيص الورق ▾'}</button>
        </div>
      </div>
      <div class="rl-panel no-print ${rlPanelOpen?'open':''}" id="rlPanel">
        <div class="rl-assign-bar">
          <span style="font-size:12.5px;font-weight:800;color:#92400e"><span id="rlSelCount">${rlSelectedKeys.size}</span> selected — check tests then assign page, or use ↑ ↓ to reorder:</span>
          <div style="display:flex;gap:5px;flex-wrap:wrap">${pageBtns}</div>
        </div>
        <div class="rl-grid">
          ${units.map((u,idx)=>{
            const checked = rlSelectedKeys.has(u.key);
            return `
              <div class="rl-item ${checked?'sel':''}" data-rl-toggle="${esc(u.key)}">
                <div class="rl-left">
                  <input type="checkbox" ${checked?'checked':''} tabindex="-1">
                  <div style="min-width:0">
                    <div class="rl-name">${esc(u.label)}</div>
                    <div class="rl-sub">${esc(u.dept)}</div>
                  </div>
                </div>
                <div class="rl-controls">
                  <button type="button" class="rl-ord-btn" data-rl-move="-1" data-rl-idx="${idx}" title="Move Up" ${idx===0?'disabled':''}>↑</button>
                  <button type="button" class="rl-ord-btn" data-rl-move="1" data-rl-idx="${idx}" title="Move Down" ${idx===units.length-1?'disabled':''}>↓</button>
                  <span class="rl-pg-pill">P${u.page}</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    const previewBannerHTML = `<div class="preview-banner-bar no-print">
      <span>👁️ <strong>Print Preview</strong> — معاينة مطابقة 100% لشكل الطباعة وملف الـ PDF (${totalPages} صفحة)</span>
      <button type="button" class="btn-outline btn-sm" style="background:rgba(255,255,255,.14);color:#fff;border-color:rgba(255,255,255,.3)" id="exitCleanPreviewInlineBtn">⚙️ تعديل ترتيب الصفحات</button>
    </div>`;
    document.getElementById('reportModalBody').innerHTML = `${previewBannerHTML}${designerHTML}<div class="a4-stack">${pagesHTML}</div>`;
    openModal('reportModal');
  }

  function openReceiptModal(visitId){
    const visit = state.visits.find(v=>v.id===visitId);
    if(!visit) return;
    const patient = getPatient(visit.patientId);
    const due = Math.max(0,(Number(visit.net)||0)-(Number(visit.paid)||0));
    const map = getCatalogMap();

    document.getElementById('receiptModalBody').innerHTML = `
      <div class="receipt-box">
        <h3>${esc(state.settings.labName)}</h3>
        <div class="receipt-sub">${esc(state.settings.doctor)} &bull; ${esc(state.settings.phone)}</div>
        <div class="receipt-line"><span>Visit #:</span><strong>${esc(visit.id)}</strong></div>
        <div class="receipt-line"><span>Date:</span><span>${fmtDate(visit.createdAt)}</span></div>
        <div class="receipt-line"><span>Patient:</span><strong dir="auto">${esc(patient.name)}</strong></div>
        <div class="receipt-line"><span>Patient ID:</span><span>${esc(patient.id)}</span></div>
        <div style="margin:10px 0 6px;font-weight:800;color:var(--navy)">Ordered Tests (${collapseCbcTestDisplay(visit.tests, map, { useName: false }).split(', ').filter(Boolean).length}):</div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:10px;line-height:1.6">
          ${esc(collapseCbcTestDisplay(visit.tests, map, { useName: true }))}
        </div>
        <div class="receipt-line"><span>Total:</span><strong>${visit.subtotal} EGP</strong></div>
        ${visit.discount>0?`<div class="receipt-line"><span>Discount:</span><span>-${visit.discount} EGP</span></div>`:''}
        <div class="receipt-line"><span>Net Amount:</span><strong>${visit.net} EGP</strong></div>
        <div class="receipt-line"><span>Paid (${esc(visit.payMethod)}):</span><strong style="color:var(--green)">${visit.paid} EGP</strong></div>
        <div class="receipt-line" style="font-size:14.5px;border-bottom:none;padding-top:8px">
          <span>Balance Due:</span><strong style="color:${due>0?'var(--red)':'var(--green)'}">${due} EGP</strong>
        </div>
      </div>
    `;
    openModal('receiptModal');
  }

  /* ==================== SAMPLE TUBE BARCODE LABELS (CODE 39 SVG) ==================== */
  const CODE39 = {
    '0':'nnnwwnwnn','1':'wnnwnnnnw','2':'nnwwnnnnw','3':'wnwwnnnnn','4':'nnnwwnnnw',
    '5':'wnnwwnnnn','6':'nnwwwnnnn','7':'nnnwnnwnw','8':'wnnwnnwnn','9':'nnwwnnwnn',
    'A':'wnnnnwnnw','B':'nnwnnwnnw','C':'wnwnnwnnn','D':'nnnnwwnnw','E':'wnnnwwnnn',
    'F':'nnwnwwnnn','G':'nnnnnwwnw','H':'wnnnnwwnn','I':'nnwnnwwnn','J':'nnnnwwwnn',
    'K':'wnnnnnnww','L':'nnwnnnnww','M':'wnwnnnnwn','N':'nnnnwnnww','O':'wnnnwnnwn',
    'P':'nnwnwnnwn','Q':'nnnnnnwww','R':'wnnnnnwwn','S':'nnwnnnwwn','T':'nnnnwnwwn',
    'U':'wwnnnnnnw','V':'nwwnnnnnw','W':'wwwnnnnnn','X':'nwnnwnnnw','Y':'wwnnwnnnn',
    'Z':'nwwnwnnnn','-':'nwnnnnwnw','.':'wwnnnnwnn',' ':'nwwnnnwnn','*':'nwnnwnwnn'
  };
  function buildBarcodeSVG(text){
    const clean = '*' + String(text||'').toUpperCase().replace(/[^0-9A-Z\-. ]/g,'-') + '*';
    let x = 4;
    const rects = [];
    for(let i=0;i<clean.length;i++){
      const pat = CODE39[clean[i]] || CODE39['-'];
      for(let j=0;j<9;j++){
        const w = pat[j]==='w' ? 3 : 1;
        if(j%2===0) rects.push(`<rect x="${x}" y="0" width="${w}" height="36" fill="#0f172a"/>`);
        x += w;
      }
      x += 1;
    }
    return `<svg viewBox="0 0 ${x+4} 36" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">${rects.join('')}</svg>`;
  }

  function classifyTube(test){
    if(!test) return {id:'serum', name:'Serum Gold Top', cls:'serum'};
    if(['PT','PTCON','INR','PTT','DDIM','FIBR','LUPUS','PROTC','PROTS','ATIII'].includes(test.code) || test.dept==='Coagulation') return {id:'citrate', name:'Citrate Blue Top', cls:'citrate'};
    if(test.dept==='Hematology' || test.code==='HBA1C' || test.code==='ESR' || test.code==='ACTH' || test.code==='PTH') return {id:'edta', name:'EDTA Purple Top', cls:'edta'};
    if(['FBS','PPBS','RBS','OGTT','LACT'].includes(test.code)) return {id:'fluoride', name:'Fluoride Gray Top', cls:'edta'};
    if(['URINE','STOOL','SEMEN','MALB','UCREAT','ACR','HPYL','MCULT','UCULT','SCULT','PCULT','OCCULT'].includes(test.code) || test.dept==='Clinical Pathology') return {id:'cup', name:'Sterile Cup', cls:'cup'};
    const bgTube = window.BIOGENIUS_TUBE_MAP && window.BIOGENIUS_TUBE_MAP[String(test.code||'').toUpperCase()];
    if(bgTube){
      const low = bgTube.toLowerCase();
      if(low.includes('edta')) return {id:'edta', name:'EDTA Purple Top', cls:'edta'};
      if(low.includes('citrat')) return {id:'citrate', name:'Citrate Blue Top', cls:'citrate'};
      if(low.includes('fluor')) return {id:'fluoride', name:'Fluoride Gray Top', cls:'edta'};
      if(low.includes('urine') || low.includes('stool') || low.includes('cup')) return {id:'cup', name:'Sterile Cup', cls:'cup'};
    }
    return {id:'serum', name:'Serum Gold Top', cls:'serum'};
  }

  let labelMode = 'tubes';
  let activeLabelVisitId = null;

  function openLabelModal(visitId){
    const visit = state.visits.find(v=>v.id===visitId);
    if(!visit) return;
    activeLabelVisitId = visitId;
    const patient = getPatient(visit.patientId);
    const map = getCatalogMap();
    const dateStr = fmtShortDate(visit.createdAt);

    // Compact test codes (collapse full CBC into "CBC")
    const cbcB = BUNDLES.find(b=>b.id==='CBC');
    const hasCbc = cbcB && cbcB.codes.every(c=>visit.tests.includes(c));
    const cbcSet = new Set(hasCbc ? cbcB.codes : []);

    let stickers = [];
    if(labelMode === 'single'){
      const names = [];
      if(hasCbc) names.push('CBC');
      visit.tests.forEach(c=>{ if(!cbcSet.has(c)) names.push(c); });
      stickers.push({ tube:{name:'All Samples', cls:'all'}, codes:names, suffix:'' });
    }else{
      const groups = {};
      if(hasCbc){
        groups.edta = { tube:{name:'EDTA Purple Top', cls:'edta'}, codes:['CBC'] };
      }
      visit.tests.forEach(c=>{
        if(cbcSet.has(c)) return;
        const t = map[c];
        const tb = classifyTube(t);
        if(!groups[tb.id]) groups[tb.id] = { tube:tb, codes:[] };
        groups[tb.id].codes.push(c);
      });
      stickers = Object.values(groups).map((g,i)=>({ tube:g.tube, codes:g.codes, suffix: Object.keys(groups).length>1 ? `-${i+1}` : '' }));
    }

    document.getElementById('labelModalTitle').textContent = `Sample Labels — ${visit.id} (${stickers.length})`;
    document.getElementById('labelModalBody').innerHTML = `
      <div class="label-toolbar no-print">
        <span style="font-size:12px;font-weight:700;color:var(--navy)">Sticker Mode:</span>
        <div style="display:flex;gap:6px">
          <button type="button" class="${labelMode==='tubes'?'btn-primary':'btn-outline'} btn-sm" id="lblModeTubes">Per Tube (${labelMode==='tubes'?stickers.length:'Auto'})</button>
          <button type="button" class="${labelMode==='single'?'btn-primary':'btn-outline'} btn-sm" id="lblModeSingle">Single Label</button>
        </div>
      </div>
      <div class="label-stack">
        ${stickers.map(s=>`
          <div class="tube-label">
            <div class="tl-head">
              <span>${esc((state.settings.labName||'AAHL LAB').toUpperCase())}</span>
              <span class="tl-tube ${s.tube.cls}">${esc(s.tube.name)}</span>
            </div>
            <div class="tl-pat">
              <span dir="auto">${esc(patient.name)}</span>
              <span style="font-size:10.5px;color:#475569;font-weight:700;white-space:nowrap">${esc(patient.age)}${esc(patient.ageUnit[0])} / ${esc(patient.sex[0])}</span>
            </div>
            <div class="tl-meta">${esc(visit.id)}${s.suffix} &bull; ${esc(patient.id)} &bull; ${esc(dateStr)}</div>
            <div class="tl-barcode">
              ${buildBarcodeSVG(visit.id + s.suffix)}
              <div class="tl-code">${esc(visit.id + s.suffix)}</div>
            </div>
            <div class="tl-tests"><strong>Tests:</strong> ${esc(s.codes.join(', '))}</div>
          </div>
        `).join('')}
      </div>
    `;
    openModal('labelModal');
  }

  function openHistoryModal(patientId){
    const p = getPatient(patientId);
    const pVisits = state.visits.filter(v=>v.patientId===patientId);
    const map = getCatalogMap();
    document.getElementById('historyModalTitle').textContent = `History: ${p.name} (${p.id})`;
    const trendSection = buildPatientTrendSectionHTML(patientId, pVisits, map);
    document.getElementById('historyModalBody').innerHTML = trendSection + (pVisits.length ? pVisits.map(v=>`
      <div style="border:1.5px solid var(--border);border-radius:11px;padding:12px;margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px">
          <div><strong>${esc(v.id)}</strong> &bull; <span style="color:var(--muted);font-size:12.5px">${fmtDate(v.createdAt)}</span></div>
          <div style="display:flex;gap:6px">
            <span class="chip ${v.status==='approved'?'chip-green':'chip-amber'}">${v.status.toUpperCase()}</span>
            <button type="button" class="btn-primary btn-sm" data-action="open-report" data-id="${v.id}">Open Report</button>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${v.tests.map(c=>{
            const t = map[c]; if(!t) return '';
            const val = v.results[c];
            const disp = (val && typeof val==='object') ? 'Done' : (val!==undefined && val!=='' ? `${val} ${t.unit||''}` : 'Pending');
            return `<span class="chip chip-slate">${esc(t.code)}: <strong>${esc(disp)}</strong></span>`;
          }).join('')}
        </div>
      </div>
    `).join('') : '<div style="padding:20px;color:var(--muted)">No visits recorded yet.</div>');
    initPatientTrendChart(patientId);
    openModal('historyModal');
  }

  function openTestEditModal(code, addToVisitId){
    ui.editingTestCode = code || null;
    ui.addCreatedTestToVisitId = addToVisitId || null;
    const t = code ? state.catalog.find(x=>x.code===code) : null;
    document.getElementById('testEditTitle').textContent = t ? `Edit Test: ${t.code}` : 'Add New Catalog Test';
    document.getElementById('teCode').value = t ? t.code : '';
    document.getElementById('teCode').readOnly = !!t;
    document.getElementById('teName').value = t ? t.name : '';
    document.getElementById('teDept').value = t ? t.dept : 'Clinical Chemistry';
    document.getElementById('teType').value = t ? (t.type==='structured'?'qual':t.type) : 'numeric';
    document.getElementById('teUnit').value = t ? (t.unit||'') : '';
    document.getElementById('tePrice').value = t ? (t.price||0) : 120;
    document.getElementById('teMale').value = (t && t.ref && t.ref.M) ? t.ref.M.join('-') : '';
    document.getElementById('teFemale').value = (t && t.ref && t.ref.F) ? t.ref.F.join('-') : '';
    document.getElementById('teChild').value = (t && t.ref && t.ref.C) ? t.ref.C.join('-') : '';
    document.getElementById('teNormalText').value = t ? (t.normalText || t.normal || '') : '';
    document.getElementById('deleteCatalogTestBtn').style.display = t ? '' : 'none';
    openModal('testEditModal');
  }

  function openModal(id){ document.getElementById(id).classList.add('open'); }
  function closeModal(id){ document.getElementById(id).classList.remove('open','print-active'); }

  function renderAll(){
    applyBranding();
    renderKPIs();
    if(ui.view==='visits') renderVisits();
    if(ui.view==='register') renderBundlesAndCatalogPicker();
    if(ui.view==='bench') renderBench();
    if(ui.view==='fasttext') renderFastTextView();
    if(ui.view==='finance') renderFinance();
    if(ui.view==='patients') renderPatientsDir();
    if(ui.view==='catalog') renderCatalog();
    if(ui.view==='settings'){ renderSettings(); renderAuditTrail(); refreshCloudArchiveIndexUI(); }
    if(ui.view==='ai') renderAiAssistant();
    if(ui.view==='homeoutlab') renderHomeOutlab();
    if(ui.view==='qcinv') renderQcAndInventory();
    if(ui.view==='finance') renderFinanceV3Addons();
    updateV3SidebarBadges();
  }

  /* ==================== PHASE 2: QUICK PASTE, EDIT VISIT, DAILY CLOSE, HD PNG ==================== */
  const QP_ALIASES = {
    HGB:'HB', HEMOGLOBIN:'HB', HAEMOGLOBIN:'HB', PCV:'HCT', HEMATOCRIT:'HCT', HAEMATOCRIT:'HCT',
    TLC:'WBC', PLATELET:'PLT', PLATELETS:'PLT', RDWCV:'RDW', 'RDW-CV':'RDW',
    NEUTROPHILS:'NEUT', NEUT:'NEUT', NEU:'NEUT', GRA:'NEUT', GRAN:'NEUT', SEG:'NEUT', LYMPHOCYTES:'LYMPH', LYM:'LYMPH', MONOCYTES:'MONO', MON:'MONO', MID:'MONO', EOSINOPHILS:'EOS', EO:'EOS', BASOPHILS:'BASO', BA:'BASO', BAS:'BASO', INEUT:'NEUT', NEUT1:'NEUT', ILYMPH:'LYMPH', LYMP:'LYMPH', IMONO:'MONO', IEOS:'EOS', IBASO:'BASO', ROW:'RDW', ROWCV:'RDW', RDWSD:'RDW', MEHE:'MCHC', MCHE:'MCHC', MCNC:'MCHC', HGT:'HCT', HC:'HCT', WEC:'WBC', W8C:'WBC', REC:'RBC', R8C:'RBC', HG8:'HB', PL7:'PLT',
    SGPT:'ALT', GPT:'ALT', SGOT:'AST', GOT:'AST', ALKP:'ALP',
    TBILIRUBIN:'TBIL', DBILIRUBIN:'DBIL', CREATININE:'CREAT', CR:'CREAT',
    GLUCOSE:'FBS', FBG:'FBS', PPBG:'PPBS', A1C:'HBA1C',
    CHOLESTEROL:'CHOL', TC:'CHOL', TRIGLYCERIDES:'TG',
    IRON:'FE', FERRITIN:'FERR', SODIUM:'NA', POTASSIUM:'K', CALCIUM:'CA', MAGNESIUM:'MG',
    APTT:'PTT', TROPONIN:'TROP', ESTRADIOL:'E2', ASO:'ASOT',
    GAMMAGT:'GGT', AMYLASE:'AMY', LIPASE:'LIP', DDIMER:'DDIM', PROLACTIN:'PRL', TESTOSTERONE:'TEST', PROGESTERONE:'PROG', HCG:'BHCG', BETAHCG:'BHCG', VITB12:'B12', INSULIN:'INS', PHOSPHORUS:'PHOS', PO4:'PHOS', MICROALBUMIN:'MALB', CORTISOL:'CORT', RETICS:'RETIC', FREEPSA:'FPSA', CHLORIDE:'CL', BICARB:'HCO3', FIBRINOGEN:'FIBR', PROCALCITONIN:'PCT', FOLATE:'FOL', ZINC:'ZN', ANTICCP:'ACCP', ANTITPO:'ATPO', ANTITG:'ATG'
  };

  const EXTRA_ANALYZER_ALIASES = {
    'NEU%':'NEUT', 'NEUT%':'NEUT', 'LYM%':'LYMPH', 'LYMPH%':'LYMPH', 'MON%':'MONO', 'MONO%':'MONO',
    'EOS%':'EOS', 'EO%':'EOS', 'BAS%':'BASO', 'BASO%':'BASO', 'RDW-SD':'RDW', 'RDW_CV':'RDW',
    'GLU':'FBS', 'GLUC':'FBS', 'CREA':'CREAT', 'CRE':'CREAT', 'UA':'URIC', 'TCHO':'CHOL', 'TC':'CHOL',
    'TRIG':'TG', 'TRG':'TG', 'HDLC':'HDL', 'HDL-C':'HDL', 'LDLC':'LDL', 'LDL-C':'LDL',
    'TPROT':'TP', 'ALBU':'ALB', 'TBILI':'TBIL', 'DBILI':'DBIL', 'GGT':'GGT', 'GGTP':'GGT',
    'CA2+':'CA', 'PHOS':'PHOS', 'PO4':'PHOS', 'IRON':'FE', 'FERRITIN':'FERR', 'HSCRP':'CRP', 'HS-CRP':'CRP',
    'CK-MB':'CKMB', 'TROPONIN':'TROP', 'VIT-D':'VITD', '25OHD':'VITD', 'VITB12':'B12',
    'APTT':'PTT', 'DDIMER':'DDIM', 'D-DIMER':'DDIM', 'SODIUM':'NA', 'POTASSIUM':'K'
  };

  function resolveAnalyzerKey(rawKey){
    let k = String(rawKey || '').trim().toUpperCase().replace(/^["']|["']$/g, '');
    if(EXTRA_ANALYZER_ALIASES[k]) return EXTRA_ANALYZER_ALIASES[k];
    if(QP_ALIASES[k]) return QP_ALIASES[k];
    const clean = k.replace(/[^A-Z0-9\-]/g, '');
    if(EXTRA_ANALYZER_ALIASES[clean]) return EXTRA_ANALYZER_ALIASES[clean];
    if(QP_ALIASES[clean]) return QP_ALIASES[clean];
    const noDash = clean.replace(/-/g, '');
    if(EXTRA_ANALYZER_ALIASES[noDash]) return EXTRA_ANALYZER_ALIASES[noDash];
    if(QP_ALIASES[noDash]) return QP_ALIASES[noDash];
    return noDash;
  }

  function isCbcPlateletcritContext(rawText){
    const up = String(rawText || '').toUpperCase();
    // If Procalcitonin is explicitly named, allow PCT
    if(/\bPROCALCITONIN\b/.test(up)) return false;
    // Detect CBC analyzer context (>= 3 core CBC parameters present)
    const cbcMarkers = ['WBC','TLC','RBC','HGB','HB','HCT','PCV','MCV','MCH','MCHC','PLT','MPV','RDW','NEUT','LYMPH','PDW'];
    let hits = 0;
    for(const m of cbcMarkers){
      if(new RegExp('\\b' + m + '\\b').test(up)) hits++;
    }
    return hits >= 3;
  }

  function parseAnalyzerPayload(visitId, rawText){
    const visit = state.visits.find(v=>v.id===visitId);
    if(!visit || !String(rawText||'').trim()) return { items: [], criticals: [] };
    const patient = getPatient(visit.patientId);
    const map = getCatalogMap();
    const validSet = new Set(visit.tests || []);
    const found = new Map();
    const text = String(rawText || '').replace(/\r/g, '\n');
    const skipCbcPct = isCbcPlateletcritContext(text);

    // 1. HL7 OBX lines (e.g. OBX|1|NM|HGB^Hemoglobin||12.8|g/dL|...)
    text.split('\n').forEach(line => {
      const trimmed = line.trim();
      if(/^OBX\|/i.test(trimmed)){
        const cols = trimmed.split('|');
        const codePart = (cols[3] || '').split('^')[0];
        const valPart = (cols[5] || '').trim();
        if(codePart && /^-?\d+(?:\.\d+)?$/.test(valPart)){
          const key = resolveAnalyzerKey(codePart);
          if(skipCbcPct && (key === 'PCT' || key === 'MENTZ')) return;
          if(validSet.has(key)) found.set(key, valPart);
        }
      }else if(trimmed.includes(',') || trimmed.includes('\t') || trimmed.includes(';')){
        // 2. CSV / TSV / Semicolon rows (e.g. "ALT,24,U/L" or "HGB\t12.4")
        const cols = trimmed.split(/[,\t;]+/).map(s => s.trim());
        if(cols.length >= 2){
          const key = resolveAnalyzerKey(cols[0]);
          if(skipCbcPct && (key === 'PCT' || key === 'MENTZ')) return;
          const numMatch = cols[1].match(/^(-?\d+(?:\.\d+)?)/);
          if(validSet.has(key) && numMatch) found.set(key, numMatch[1]);
        }
      }
    });

    // 3. Free-text Key: Value / Key = Value / Key Value pairs (e.g. "HB 12.7, NEU% 55, ALT: 24")
    const re = /([A-Za-z][A-Za-z0-9\-%+]{0,15})\s*[:=\s]+\s*(-?\d+(?:\.\d+)?)/g;
    let m;
    while((m = re.exec(text)) !== null){
      const key = resolveAnalyzerKey(m[1]);
      if(skipCbcPct && (key === 'PCT' || key === 'MENTZ')) continue;
      if(validSet.has(key) && !found.has(key)) found.set(key, m[2]);
    }

    const items = [];
    const criticals = [];
    found.forEach((val, code) => {
      const t = map[code];
      if(!t) return;
      const spec = resolveTestSpec(t, patient, visit);
      const fl = evalFlag(val, spec);
      const item = { code, name: t.name, val, unit: spec.unit || t.unit || '', refText: formatRefText(spec), flag: fl };
      items.push(item);
      if(fl && fl.critical) criticals.push(item);
    });
    return { items, criticals };
  }

  function renderAnalyzerPreview(visitId, rawText){
    const box = document.getElementById('analyzerPreviewBox');
    if(!box) return null;
    const parsed = parseAnalyzerPayload(visitId, rawText);
    if(!parsed.items.length){
      box.style.display = 'block';
      box.innerHTML = '<div style="font-size:12.5px;color:#b45309;font-weight:700">⚠️ لم يتم العثور على باراميترات مطابقة لتحاليل هذه الزيارة. تأكد أن التحاليل مضافة للزيارة أولاً.</div>';
      return parsed;
    }
    const critBanner = parsed.criticals.length
      ? `<div style="background:#fef2f2;border:1.5px solid #dc2626;color:#991b1b;border-radius:8px;padding:8px 10px;margin-bottom:8px;font-size:12.5px;font-weight:800">` +
        `🚨 تنبيه قيم حرجة (${parsed.criticals.length}): ` +
        parsed.criticals.map(c => `${esc(c.name)} = ${esc(c.val)} ${esc(c.unit)}`).join(' · ') +
        `<div style="font-weight:600;font-size:11.5px;margin-top:3px">راجع القيم الحرجة جيداً قبل الضغط على «تأكيد وحفظ».</div></div>`
      : '';
    const rows = parsed.items.map(it => {
      const f = it.flag || {};
      const badgeBg = f.critical ? '#dc2626' : (f.cls==='flag-h'||f.cls==='flag-l' ? '#d97706' : '#059669');
      const badgeTxt = f.critical ? '🚨 CRITICAL' : (f.text || 'NORMAL');
      return `<tr style="${f.critical?'background:#fef2f2':''}"><td style="padding:4px 6px;font-weight:700">${esc(it.name)} <span style="color:#64748b;font-size:11px">(${esc(it.code)})</span></td>` +
        `<td style="padding:4px 6px;font-weight:800;text-align:center">${esc(it.val)} ${esc(it.unit)}</td>` +
        `<td style="padding:4px 6px;font-size:11px;color:#475569;text-align:center">${esc(it.refText)}</td>` +
        `<td style="padding:4px 6px;text-align:center"><span style="background:${badgeBg};color:#fff;padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:800">${esc(badgeTxt)}</span></td></tr>`;
    }).join('');
    box.style.display = 'block';
    box.innerHTML = critBanner +
      `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px">` +
        `<span style="font-size:12.5px;font-weight:800;color:#0f2942">✅ تم التعرف على ${parsed.items.length} تحليل من مخرجات الجهاز:</span>` +
        `<button type="button" class="btn-sm" id="confirmAnalyzerCommitBtn" style="background:${parsed.criticals.length?'#dc2626':'#0d9488'};color:#fff;border:none;border-radius:7px;padding:5px 11px;font-weight:800;cursor:pointer">${parsed.criticals.length ? '⚠️ تأكيد وحفظ القيم الحرجة' : '💾 حفظ كل القيم الآن'}</button>` +
      `</div>` +
      `<div style="max-height:190px;overflow-y:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="background:#f1f5f9"><th style="padding:5px 6px;text-align:left">Test</th><th>Value</th><th>Ref</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    return parsed;
  }

  function applyQuickPaste(visitId, rawText, skipCriticalPrompt){
    const visit = state.visits.find(v=>v.id===visitId);
    if(!visit || !String(rawText||'').trim()) return 0;
    const parsed = parseAnalyzerPayload(visitId, rawText);
    if(!parsed.items.length) return 0;
    if(!skipCriticalPrompt && parsed.criticals.length > 0){
      renderAnalyzerPreview(visitId, rawText);
      toast(`🚨 تم اكتشاف ${parsed.criticals.length} قيمة حرجة — راجعها ثم اضغط «تأكيد وحفظ القيم الحرجة»`, 'err');
      return -1;
    }
    parsed.items.forEach(it => { visit.results[it.code] = it.val; });
    runAutoFormulas(visit);
    if(visit.status==='pending') visit.status = 'review';
    visit.updatedAt = new Date().toISOString();
    saveState();
    renderBench();
    return parsed.items.length;
  }

  const FT_SAMPLES = {
    cbc: "HB 12.7, RBC 4.27, HCT 36.5, RDW 13.1\nPLT 164, MPV 12.5, WBC 2.80\nNEUT 55.0, LYMPH 39.0, MONO 5.0, EOS 1.0, BASO 0.0, NRBC 0.0",
    chem: "ALT 28, AST 24, ALP 86, TBIL 0.9, DBIL 0.2, TP 7.2, ALB 4.3\nUREA 31, CREAT 0.9, URIC 5.2",
    lipid: "FBS 112, PPBS 148, HBA1C 6.4\nCHOL 215, TG 165, HDL 44",
    fert: "FSH 13.60, LH 15.40, E2 88.0"
  };

  function normalizeQualVal(v){
    const s = String(v || '').trim();
    const low = s.toLowerCase().replace(/\s+/g, ' ');
    if(/^non[\s\-]?reactive$/.test(low)) return 'Non-Reactive';
    if(/^reactive$/.test(low)) return 'Reactive';
    if(/^not\s*detected$/.test(low) || /^undetected$/.test(low)) return 'Not Detected';
    if(/^detected$/.test(low)) return 'Detected';
    if(/^negative$/.test(low) || /^neg$/.test(low)) return 'Negative';
    if(/^positive$/.test(low) || /^pos$/.test(low)) return 'Positive';
    if(/^borderline$/.test(low) || /^equivocal$/.test(low)) return 'Borderline';
    return s;
  }

  function parseAnyCatalogText(rawText){
    const map = getCatalogMap();
    const parsed = {};
    const order = [];
    const skipCbcPct = isCbcPlateletcritContext(rawText);
    // Matches CODE followed by numeric value (incl. <10, >200, 1/160) OR qualitative value (Non-Reactive, Positive, Not Detected, etc.)
    const re = /(?:^|[,;\n\r])\s*([A-Za-z][A-Za-z0-9\-]{1,15})\s*[:=\s]+\s*(Non[\s\-]?Reactive|Not\s+Detected|Undetected|Reactive|Detected|Negative|Positive|Borderline|Equivocal|(?:[<>]\s*)?-?\d+(?:\.\d+)?(?:\/\d+)?)/gi;
    let m;
    while((m = re.exec(rawText||'')) !== null){
      let key = m[1].toUpperCase().replace(/[^A-Z0-9\-]/g,'');
      if(QP_ALIASES[key]) key = QP_ALIASES[key];
      else key = key.replace(/-/g,'');
      if(QP_ALIASES[key]) key = QP_ALIASES[key];
      if(skipCbcPct && (key === 'PCT' || key === 'MENTZ')) continue;
      if(map[key]){
        parsed[key] = normalizeQualVal(m[2]);
        if(!order.includes(key)) order.push(key);
      }
    }
    // Also fallback to space-separated numeric pairs on the same line (e.g. "HB 12.7 RBC 4.27")
    const reNum = /([A-Za-z][A-Za-z0-9\-]{1,14})\s*[:=\s]+\s*(-?\d+(?:\.\d+)?)/g;
    while((m = reNum.exec(rawText||'')) !== null){
      let key = m[1].toUpperCase().replace(/[^A-Z0-9\-]/g,'');
      if(QP_ALIASES[key]) key = QP_ALIASES[key];
      else key = key.replace(/-/g,'');
      if(QP_ALIASES[key]) key = QP_ALIASES[key];
      if(skipCbcPct && (key === 'PCT' || key === 'MENTZ')) continue;
      if(map[key] && parsed[key] === undefined){
        parsed[key] = m[2];
        if(!order.includes(key)) order.push(key);
      }
    }
    // Include dependent auto-calculated tests automatically if their inputs exist
    const dummy = { tests: [...order], results: Object.assign({}, parsed) };
    const maybeAdd = (code, deps) => {
      if(!dummy.tests.includes(code) && deps.every(d=>dummy.results[d]!==undefined)){
        dummy.tests.push(code);
      }
    };
    maybeAdd('MCV', ['HCT','RBC']);
    maybeAdd('MCH', ['HB','RBC']);
    maybeAdd('MCHC', ['HB','HCT']);
    maybeAdd('VLDL', ['TG']);
    maybeAdd('LDL', ['CHOL','HDL','TG']);
    maybeAdd('IBIL', ['TBIL','DBIL']);
    maybeAdd('AGR', ['TP','ALB']);
    maybeAdd('TSAT', ['FE','TIBC']);
    maybeAdd('NONHDL', ['CHOL','HDL']);
    maybeAdd('CHOLHDL', ['CHOL','HDL']);
    maybeAdd('GLOB', ['TP','ALB']);
    maybeAdd('DERITIS', ['AST','ALT']);
    maybeAdd('BUN', ['UREA']);
    maybeAdd('BUNCR', ['UREA','CREAT']);
    maybeAdd('EGFR', ['CREAT']);
    maybeAdd('ACR', ['MALB','UCREAT']);
    maybeAdd('CACORR', ['CA','ALB']);
    maybeAdd('HOMAIR', ['FBS','INS']);
    maybeAdd('FPSAR', ['FPSA','PSA']);
    maybeAdd('AGAP', ['NA','CL','HCO3']);
    maybeAdd('OSMOL', ['NA','FBS']);
    if(!dummy.tests.includes('LDLHDL') && (dummy.tests.includes('LDL') || (dummy.results.CHOL!==undefined && dummy.results.TG!==undefined)) && dummy.results.HDL!==undefined) dummy.tests.push('LDLHDL');
    maybeAdd('TGHDL', ['TG','HDL']);
    maybeAdd('FAI', ['TEST','SHBG']);
    const ftPat = { age: document.getElementById('ftAge')?.value || 30, ageUnit: document.getElementById('ftAgeUnit')?.value || 'Years', sex: document.getElementById('ftSex')?.value || 'Male' };
    runAutoFormulas(dummy, ftPat);
    return { tests: dummy.tests, results: dummy.results };
  }

  function renderFastTextView(){
    const sel = document.getElementById('ftTargetVisit');
    const prevVal = sel.value || '__NEW__';
    sel.innerHTML = `<option value="__NEW__">+ Create New Express Visit (enter name below)</option>` +
      state.visits.slice(0,25).map(v=>{
        const p = getPatient(v.patientId);
        return `<option value="${v.id}">${esc(v.id)} — ${esc(p.name)} (${p.age}${p.ageUnit[0]}, ${p.sex}) [${v.status.toUpperCase()}]</option>`;
      }).join('');
    sel.value = (prevVal==='__NEW__' || state.visits.some(v=>v.id===prevVal)) ? prevVal : '__NEW__';
    document.getElementById('ftNewPatientBox').style.display = sel.value==='__NEW__' ? '' : 'none';
    updateScanBadge();
    updateFastTextPreview();
  }

  function updateFastTextPreview(){
    const raw = document.getElementById('ftRawInput').value;
    const {tests, results} = parseAnyCatalogText(raw);
    document.getElementById('ftMatchedCount').textContent = `${tests.length} detected`;
    const area = document.getElementById('ftPreviewArea');
    if(!tests.length){
      area.innerHTML = `<div style="color:var(--muted);font-size:13px;padding:18px;text-align:center">Start typing or pasting results on the left (or click a Quick Template) to see live parsed values, auto-calculations, and flags here.</div>`;
      return;
    }
    const selId = document.getElementById('ftTargetVisit').value;
    const linkedVisit = selId!=='__NEW__' ? state.visits.find(v=>v.id===selId) : null;
    const patient = linkedVisit ? getPatient(linkedVisit.patientId) : {
      name: document.getElementById('ftName').value.trim() || 'Preview Patient',
      age: Number(document.getElementById('ftAge').value)||35,
      ageUnit: document.getElementById('ftAgeUnit').value,
      sex: document.getElementById('ftSex').value
    };
    const map = getCatalogMap();
    const wbc = parseFloat(results.WBC);

    area.innerHTML = `
      <div class="table-wrap">
        <table class="res-table">
          <thead><tr><th>Test</th><th>Value</th><th>Flag</th><th>Normal (${patient.sex})</th></tr></thead>
          <tbody>
            ${tests.map(c=>{
              const t = map[c]; if(!t) return '';
              const spec = resolveTestSpec(t, patient, linkedVisit);
              const val = results[c];
              const fl = evalFlag(val, t, patient, linkedVisit);
              let valDisp = esc(val) + (spec.unit ? ` <span style="color:var(--muted);font-size:11px">${esc(spec.unit)}</span>` : '');
              if(t.absRef && !isNaN(wbc) && !isNaN(parseFloat(val))){
                valDisp = `${parseFloat(val).toFixed(1)}% <span style="color:var(--muted)">|</span> ${((parseFloat(val)/100)*wbc).toFixed(2)}`;
              }
              const badge = fl==='CRIT'?`<span class="flag-badge fb-crit">CRITICAL</span>`
                          : fl==='HIGH'?`<span class="flag-badge fb-high">↑ HIGH</span>`
                          : fl==='LOW'?`<span class="flag-badge fb-low">↓ LOW</span>`
                          : fl==='ABNORMAL'?`<span class="flag-badge fb-high">⚠ ABNORMAL</span>`
                          : fl==='BORDERLINE'?`<span class="flag-badge fb-low">Borderline</span>`
                          : `<span class="flag-badge fb-ok">Normal</span>`;
              return `
                <tr>
                  <td><strong>${esc(spec.name)}</strong>${t.formula?'<span class="calc-tag">Auto</span>':''}</td>
                  <td><strong>${valDisp}</strong></td>
                  <td>${badge}</td>
                  <td style="font-size:12px;color:var(--muted)">${esc(spec.refText)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function commitFastText(approveAndPrint){
    const raw = document.getElementById('ftRawInput').value;
    const {tests, results} = parseAnyCatalogText(raw);
    if(!tests.length){ toast('No valid lab values detected to save', 'err'); return; }
    const selId = document.getElementById('ftTargetVisit').value;
    let visit = selId!=='__NEW__' ? state.visits.find(v=>v.id===selId) : null;

    if(!visit){
      const name = document.getElementById('ftName').value.trim();
      const age = document.getElementById('ftAge').value.trim();
      if(!name){ toast('Enter Patient Name or select an existing visit', 'err'); return; }
      const sex = document.getElementById('ftSex').value;
      const ageUnit = document.getElementById('ftAgeUnit').value;
      const phone = document.getElementById('ftPhone').value.trim();
      const refDoc = document.getElementById('ftRefDoc').value.trim() || 'Self';
      const patient = { id:'AAHL-'+(1001+state.patients.length), name, age:Number(age)||35, ageUnit, sex, phone, createdAt:new Date().toISOString() };
      state.patients.unshift(patient);

      const map = getCatalogMap();
      const sub = tests.reduce((s,c)=>s+(Number(map[c]&&map[c].price)||0), 0) || 150;
      const now = new Date();
      const ym = String(now.getFullYear()).slice(-2) + String(now.getMonth()+1).padStart(2,'0');
      visit = {
        id:`V-${ym}-${String(state.visits.length+1).padStart(2,'0')}`,
        patientId:patient.id, createdAt:now.toISOString(),
        refDoc, branch:'Main Lab', notes:'Express Fast Text Entry',
        tests:[...tests], results:{}, customOverrides:{}, deptNotes:{},
        status:'review', approvedAt:null, subtotal:sub, discount:0, net:sub, paid:sub, payMethod:'Cash'
      };
      state.visits.unshift(visit);
    }else{
      tests.forEach(c=>{ if(!visit.tests.includes(c)) visit.tests.push(c); });
    }

    Object.assign(visit.results, results);
    runAutoFormulas(visit);
    if(approveAndPrint){
      const ftChk = validateClinicalLogic(visit);
      if(ftChk.errors.length){
        visit.status = 'review';
        saveState();
        toast(`⛔ Clinical Logic Error: ${ftChk.errors[0].msg} — Fix in Results Entry before approving.`, 'err');
        ui.benchVisitId = visit.id;
        switchView('bench');
        return;
      }
      visit.status = 'approved';
      visit.approvedAt = new Date().toISOString();
      visit.updatedAt = visit.approvedAt;
    }else if(visit.status==='pending'){
      visit.status = 'review';
    }
    saveState();
    toast(`Saved ${tests.length} parameters to ${visit.id}`, 'ok');
    if(approveAndPrint){
      switchView('visits');
      openReportModal(visit.id);
    }else{
      ui.benchVisitId = visit.id;
      switchView('bench');
    }
  }

  let editingVisitId = null;
  let evDeleteConfirm = false;
  let evPartnerIdState = null;

  function syncEditVisitPartnerUI(v){
    const sel = document.getElementById('evPartnerId');
    if(sel){
      sel.innerHTML = (state.partners||[]).map(p=>`<option value="${esc(p.id)}">${esc(p.name)} — ${esc(p.priceListName||'L2L')}</option>`).join('');
      if(evPartnerIdState && (state.partners||[]).some(p=>p.id===evPartnerIdState)) sel.value = evPartnerIdState;
    }
    const isP = !!evPartnerIdState;
    document.querySelectorAll('#evLabModeSeg button').forEach(b=>{
      const m = b.dataset.evL2l;
      b.classList.toggle('active', (m==='partner') === isP);
      b.classList.toggle('partner', isP && m==='partner');
    });
    const pw = document.getElementById('evPartnerWrap');
    if(pw) pw.style.display = isP ? 'block' : 'none';
    const prevEl = document.getElementById('evPricePreview');
    if(prevEl && v){
      const newSub = calcVisitSubtotalForPartner(v.tests, evPartnerIdState);
      prevEl.textContent = (newSub !== Number(v.subtotal))
        ? `Subtotal: ${v.subtotal} → ${newSub} EGP`
        : `Subtotal: ${newSub} EGP`;
    }
  }

  function openEditVisitModal(visitId){
    const v = state.visits.find(x=>x.id===visitId);
    if(!v) return;
    editingVisitId = visitId;
    evDeleteConfirm = false;
    evPartnerIdState = v.labToLab ? (v.partnerId || (state.partners[0]?.id || 'AL_RAHMA')) : null;
    const p = getPatient(v.patientId);
    document.getElementById('evModalTitle').textContent = `Edit Visit ${v.id} — ${p.name}`;
    document.getElementById('evRefDoc').value = v.refDoc || '';
    document.getElementById('evBranch').value = v.branch || '';
    document.getElementById('evDiscount').value = v.discount || 0;
    document.getElementById('evPaid').value = v.paid || 0;
    document.getElementById('evPayMethod').value = v.payMethod || 'Cash';
    document.getElementById('evNotes').value = v.notes || '';
    document.getElementById('evRecalcPrice').checked = true;
    document.getElementById('evDeleteBtn').textContent = 'Delete Visit';
    const addIn = document.getElementById('evAddTestSearch');
    const addRes = document.getElementById('evAddTestResults');
    if(addIn) addIn.value = '';
    if(addRes){ addRes.innerHTML = ''; addRes.style.display = 'none'; }
    syncEditVisitPartnerUI(v);
    renderEditVisitTests(v);
    openModal('editVisitModal');
  }

  function renderEditVisitTests(v){
    const map = getCatalogMap();
    document.getElementById('evTestsWrap').innerHTML = v.tests.map(c=>`
      <span class="chip chip-slate" style="gap:6px">
        ${esc(map[c]?map[c].name:c)}
        <button type="button" data-ev-rm="${c}" style="color:var(--red);font-weight:900;font-size:13px" title="Remove test">&times;</button>
      </span>
    `).join('') || '<span style="color:var(--muted);font-size:12px">No tests in visit</span>';
  }

  function renderEditVisitAddResults(){
    const inp = document.getElementById('evAddTestSearch');
    const box = document.getElementById('evAddTestResults');
    if(!inp || !box || !editingVisitId) return;
    const v = state.visits.find(x=>x.id===editingVisitId);
    if(!v) return;
    const q = inp.value.trim().toLowerCase();
    if(!q){ box.style.display = 'none'; box.innerHTML = ''; return; }
    const matchingBundles = (typeof BUNDLES !== 'undefined' ? BUNDLES : []).filter(b =>
      b.name.toLowerCase().includes(q) || b.id.toLowerCase().includes(q)
    ).slice(0, 6);
    const matchingTests = (state.catalog || []).filter(t =>
      t && t.code && (
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        (t.dept || '').toLowerCase().includes(q) ||
        (t.subGroup || '').toLowerCase().includes(q)
      )
    ).slice(0, 25);
    let rowsHtml = '';
    matchingBundles.forEach(b => {
      const rem = (b.codes || []).filter(c => !v.tests.includes(c)).length;
      rowsHtml += `<div data-ev-add-bundle="${esc(b.id)}" style="padding:8px 10px;border-bottom:1px solid #f1f5f9;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;background:#f0fdfa">` +
        `<div><b style="color:#0f766e;font-size:12.5px">📦 ${esc(b.name)}</b> <span style="font-size:11px;color:#64748b">(${(b.codes||[]).length} tests)</span></div>` +
        `<span style="font-size:11.5px;font-weight:800;color:${rem?'#0d9488':'#64748b'}">${rem ? '+ أضف المجموعة' : '✓ مضافة'}</span></div>`;
    });
    matchingTests.forEach(t => {
      const exists = v.tests.includes(t.code);
      rowsHtml += `<div data-ev-add-code="${esc(t.code)}" style="padding:7px 10px;border-bottom:1px solid #f1f5f9;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;${exists?'opacity:.55':''}">` +
        `<div style="min-width:0"><div style="font-weight:700;font-size:12.5px;color:#0f172a">${esc(t.name)}</div><div style="font-size:11px;color:#64748b">${esc(t.code)} · ${esc(t.dept||'')} ${t.price ? '· ' + t.price + ' EGP' : ''}</div></div>` +
        `<span style="font-size:11.5px;font-weight:800;color:${exists?'#64748b':'#2563eb'};white-space:nowrap">${exists ? '✓ مضاف' : '+ إضافة'}</span></div>`;
    });
    if(!rowsHtml){
      rowsHtml = '<div style="padding:10px;text-align:center;font-size:12px;color:#64748b">لا توجد تحاليل مطابقة للبحث</div>';
    }
    box.innerHTML = rowsHtml;
    box.style.display = 'block';
  }
  document.getElementById('evAddTestSearch')?.addEventListener('input', renderEditVisitAddResults);

  function renderFinance(){
    const dateInp = document.getElementById('finDate');
    if(!dateInp.value) dateInp.value = new Date().toISOString().slice(0,10);
    const scope = document.getElementById('finScope').value;
    const selDay = dateInp.value;

    const rows = state.visits.filter(v=>{
      if(scope==='all') return true;
      return (v.createdAt||'').slice(0,10) === selDay;
    });

    const gross = rows.reduce((s,v)=>s+(Number(v.subtotal)||0),0);
    const disc = rows.reduce((s,v)=>s+(Number(v.discount)||0),0);
    const net = rows.reduce((s,v)=>s+(Number(v.net)||0),0);
    const paid = rows.reduce((s,v)=>s+(Number(v.paid)||0),0);
    const due = rows.reduce((s,v)=>s+Math.max(0,(Number(v.net)||0)-(Number(v.paid)||0)),0);

    document.getElementById('finKpiGrid').innerHTML = `
      <div class="kpi-card"><div><div class="kpi-label">Visits Count</div><div class="kpi-val">${rows.length}</div></div><div class="kpi-icon" style="background:var(--teal-soft)">📋</div></div>
      <div class="kpi-card"><div><div class="kpi-label">Gross / Discounts</div><div class="kpi-val">${gross.toLocaleString()} <span style="font-size:11px;color:var(--red)">(-${disc})</span></div></div><div class="kpi-icon" style="background:var(--amber-soft)">🏷</div></div>
      <div class="kpi-card"><div><div class="kpi-label">Net Billed</div><div class="kpi-val">${net.toLocaleString()} <span style="font-size:11px;color:var(--muted)">EGP</span></div></div><div class="kpi-icon" style="background:var(--blue-soft)">💼</div></div>
      <div class="kpi-card"><div><div class="kpi-label">Collected Cash/Bank</div><div class="kpi-val" style="color:var(--green)">${paid.toLocaleString()} <span style="font-size:11px;color:var(--muted)">EGP</span></div></div><div class="kpi-icon" style="background:var(--green-soft)">✅</div></div>
      <div class="kpi-card"><div><div class="kpi-label">Outstanding Due</div><div class="kpi-val" style="color:${due>0?'var(--red)':'var(--navy)'}">${due.toLocaleString()} <span style="font-size:11px;color:var(--muted)">EGP</span></div></div><div class="kpi-icon" style="background:var(--red-soft)">⏳</div></div>
    `;

    const payMap = {Cash:0, InstaPay:0, Card:0, Contract:0};
    rows.forEach(v=>{ const m = v.payMethod||'Cash'; payMap[m] = (payMap[m]||0) + (Number(v.paid)||0); });
    const maxPay = Math.max(1, ...Object.values(payMap));
    document.getElementById('finPayBreakdown').innerHTML = Object.keys(payMap).map(k=>{
      const pct = Math.round((payMap[k]/maxPay)*100);
      return `
        <div class="bar-row">
          <div class="bar-meta"><span>${esc(k)}</span><span>${payMap[k].toLocaleString()} EGP</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    }).join('');

    const map = getCatalogMap();
    const deptCounts = {};
    rows.forEach(v=>v.tests.forEach(c=>{
      const d = (map[c] && map[c].dept) || 'Other';
      deptCounts[d] = (deptCounts[d]||0) + 1;
    }));
    const dKeys = Object.keys(deptCounts);
    const maxD = Math.max(1, ...Object.values(deptCounts));
    document.getElementById('finDeptBreakdown').innerHTML = dKeys.length ? dKeys.map(d=>{
      const pct = Math.round((deptCounts[d]/maxD)*100);
      return `
        <div class="bar-row">
          <div class="bar-meta"><span>${esc(d)}</span><span>${deptCounts[d]} test(s)</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    }).join('') : '<div style="color:var(--muted);font-size:13px">No tests recorded for this period.</div>';

    document.getElementById('finLedgerBody').innerHTML = rows.map(v=>{
      const p = getPatient(v.patientId);
      const vNet = Number(v.net ?? v.netTotal ?? v.total ?? 0) || 0;
      const vPaid = Number(v.paid) || 0;
      const vDue = Math.max(0, vNet - vPaid);
      return `
        <tr>
          <td><strong>${esc(v.id)}</strong></td>
          <td dir="auto">${esc(p.name)}</td>
          <td>${esc(v.refDoc||'Self')}</td>
          <td><span class="chip chip-slate">${esc(v.payMethod||v.paymentMethod||'Cash')}</span></td>
          <td><strong>${vNet}</strong></td>
          <td style="color:var(--green);font-weight:700">${vPaid}</td>
          <td style="color:${vDue>0?'var(--red)':'var(--muted)'};font-weight:700">${vDue}</td>
          <td><span class="chip ${v.status==='approved'?'chip-green':'chip-amber'}">${v.status.toUpperCase()}</span></td>
        </tr>
      `;
    }).join('') || '<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:20px">No visits in selected period.</td></tr>';
    renderFinanceTatCard(rows);
    renderLabToLabFinance();
  }

  /* ==================== ISO 15189 TURNAROUND TIME (TAT) & EXCEL CSV EXPORTS ==================== */
  const TAT_SLA_MINS = {
    'Hematology': 120,
    'Clinical Pathology': 120,
    'Clinical Chemistry': 180,
    'Immunology & Hormones': 360,
    'Molecular Biology & PCR': 1440,
    'Microbiology': 2880
  };

  function fmtTatMins(mins){
    if(mins == null || isNaN(mins) || mins < 0) return '—';
    const m = Math.round(mins);
    if(m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem ? `${h}h ${rem}m` : `${h}h`;
  }

  function computeTatMetrics(visits, catalogMap){
    const map = catalogMap || getCatalogMap();
    const allMins = [];
    const byDept = {};
    let pendingOverdue = 0;
    const nowMs = Date.now();

    (visits || []).forEach(v => {
      if(!v || v.demo) return;
      const cMs = Date.parse(v.createdAt || '');
      if(!cMs || isNaN(cMs)) return;
      const depts = new Set((v.tests || []).map(c => (map[c] && map[c].dept) || 'General'));
      if(!depts.size) depts.add('General');

      if(v.status === 'approved' && v.approvedAt){
        const aMs = Date.parse(v.approvedAt);
        if(!aMs || isNaN(aMs) || aMs < cMs) return;
        const mins = (aMs - cMs) / 60000;
        allMins.push(mins);
        depts.forEach(d => {
          if(!byDept[d]) byDept[d] = { dept: d, mins: [], sla: TAT_SLA_MINS[d] || 180 };
          byDept[d].mins.push(mins);
        });
      }else if(v.status !== 'approved'){
        const elapsed = (nowMs - cMs) / 60000;
        const maxSla = Math.max(...Array.from(depts).map(d => TAT_SLA_MINS[d] || 180));
        if(elapsed > maxSla) pendingOverdue++;
      }
    });

    const calcAvg = arr => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length) : null;
    const calcMedian = arr => {
      if(!arr.length) return null;
      const s = arr.slice().sort((a, b) => a - b);
      const mid = Math.floor(s.length / 2);
      return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
    };

    const deptRows = Object.values(byDept).map(g => {
      const within = g.mins.filter(m => m <= g.sla).length;
      return {
        dept: g.dept,
        count: g.mins.length,
        avgMins: calcAvg(g.mins),
        medianMins: calcMedian(g.mins),
        slaMins: g.sla,
        slaPct: g.mins.length ? Math.round((within / g.mins.length) * 100) : 100
      };
    }).sort((a, b) => b.count - a.count);

    const overallWithin = deptRows.reduce((s, r) => s + Math.round((r.slaPct / 100) * r.count), 0);
    const overallTotal = deptRows.reduce((s, r) => s + r.count, 0);
    return {
      approvedCount: allMins.length,
      avgMins: calcAvg(allMins),
      medianMins: calcMedian(allMins),
      overallSlaPct: overallTotal ? Math.round((overallWithin / overallTotal) * 100) : null,
      pendingOverdue,
      deptRows
    };
  }
  window.aahlComputeTatMetrics = computeTatMetrics;

  function downloadCsvExcel(filename, headerRow, dataRows){
    const csvCell = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const lines = [headerRow.map(csvCell).join(','), ...dataRows.map(r => r.map(csvCell).join(','))];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 250);
  }

  function renderFinanceTatCard(rows){
    const kpiEl = document.getElementById('finTatKpiGrid');
    const tbEl = document.getElementById('finTatDeptBody');
    if(!kpiEl || !tbEl) return;
    const m = computeTatMetrics(rows, getCatalogMap());
    const slaCol = m.overallSlaPct == null ? 'var(--navy)' : (m.overallSlaPct >= 90 ? 'var(--green)' : (m.overallSlaPct >= 75 ? '#d97706' : 'var(--red)'));
    kpiEl.innerHTML = `
      <div class="kpi-card"><div><div class="kpi-label">Approved Cases</div><div class="kpi-val">${m.approvedCount}</div></div><div class="kpi-icon" style="background:var(--teal-soft)">✅</div></div>
      <div class="kpi-card"><div><div class="kpi-label">Average TAT</div><div class="kpi-val">${fmtTatMins(m.avgMins)}</div></div><div class="kpi-icon" style="background:var(--blue-soft)">⏱</div></div>
      <div class="kpi-card"><div><div class="kpi-label">Median TAT</div><div class="kpi-val">${fmtTatMins(m.medianMins)}</div></div><div class="kpi-icon" style="background:var(--amber-soft)">📊</div></div>
      <div class="kpi-card"><div><div class="kpi-label">Within SLA %</div><div class="kpi-val" style="color:${slaCol}">${m.overallSlaPct == null ? '—' : m.overallSlaPct + '%'}</div></div><div class="kpi-icon" style="background:var(--green-soft)">🎯</div></div>
      <div class="kpi-card"><div><div class="kpi-label">Overdue Pending</div><div class="kpi-val" style="color:${m.pendingOverdue > 0 ? 'var(--red)' : 'var(--green)'}">${m.pendingOverdue}</div></div><div class="kpi-icon" style="background:var(--red-soft)">🚨</div></div>
    `;
    tbEl.innerHTML = m.deptRows.length ? m.deptRows.map(r => {
      const cls = r.slaPct >= 90 ? 'chip-green' : (r.slaPct >= 75 ? 'chip-amber' : 'chip-red');
      return `<tr>
        <td><strong>${esc(r.dept)}</strong></td>
        <td>${r.count}</td>
        <td><strong>${fmtTatMins(r.avgMins)}</strong></td>
        <td>${fmtTatMins(r.medianMins)}</td>
        <td>${fmtTatMins(r.slaMins)}</td>
        <td><span class="chip ${cls}">${r.slaPct}%</span></td>
      </tr>`;
    }).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:16px">No approved visits with timestamps in selected period.</td></tr>';
  }

  document.getElementById('exportFinCsvBtn')?.addEventListener('click', () => {
    const scope = document.getElementById('finScope')?.value || 'day';
    const selDay = document.getElementById('finDate')?.value || new Date().toISOString().slice(0,10);
    const rows = (state.visits || []).filter(v => scope === 'all' || (v.createdAt || '').slice(0,10) === selDay);
    if(!rows.length){ toast('No visits to export for selected period', 'warn'); return; }
    const data = rows.map(v => {
      const p = getPatient(v.patientId);
      const due = Math.max(0, (Number(v.net) || 0) - (Number(v.paid) || 0));
      return [
        v.id, (v.createdAt || '').slice(0,16).replace('T',' '), p.name || '', p.phone || '',
        v.refDoc || 'Self', v.partnerName || 'Walk-in', (v.tests || []).join(' '),
        v.payMethod || 'Cash', v.subtotal || 0, v.discount || 0, v.net || 0, v.paid || 0, due,
        v.status || '', (v.approvedAt || '').slice(0,16).replace('T',' ')
      ];
    });
    downloadCsvExcel(
      `AAHL_Finance_${scope === 'all' ? 'AllTime' : selDay}.csv`,
      ['Visit ID','Date','Patient','Phone','Ref Doctor','Channel','Tests','Pay Method','Subtotal','Discount','Net (EGP)','Paid (EGP)','Due (EGP)','Status','Approved At'],
      data
    );
    toast('✅ Exported Financial Ledger CSV (Excel ready)', 'ok');
  });

  document.getElementById('exportTatCsvBtn')?.addEventListener('click', () => {
    const scope = document.getElementById('finScope')?.value || 'day';
    const selDay = document.getElementById('finDate')?.value || new Date().toISOString().slice(0,10);
    const rows = (state.visits || []).filter(v => !v.demo && (scope === 'all' || (v.createdAt || '').slice(0,10) === selDay));
    const map = getCatalogMap();
    const data = rows.filter(v => v.status === 'approved' && v.approvedAt && v.createdAt).map(v => {
      const p = getPatient(v.patientId);
      const mins = Math.max(0, Math.round((Date.parse(v.approvedAt) - Date.parse(v.createdAt)) / 60000));
      const depts = Array.from(new Set((v.tests || []).map(c => (map[c] && map[c].dept) || 'General')));
      const sla = Math.max(...depts.map(d => TAT_SLA_MINS[d] || 180));
      return [
        v.id, p.name || '', depts.join(' / '), (v.createdAt || '').slice(0,16).replace('T',' '),
        (v.approvedAt || '').slice(0,16).replace('T',' '), mins, fmtTatMins(mins), sla, mins <= sla ? 'PASS' : 'OVERDUE'
      ];
    });
    if(!data.length){ toast('No approved cases with TAT timestamps to export', 'warn'); return; }
    downloadCsvExcel(
      `AAHL_ISO15189_TAT_${scope === 'all' ? 'AllTime' : selDay}.csv`,
      ['Visit ID','Patient','Department(s)','Registered At','Approved At','TAT (Minutes)','TAT (Formatted)','Target SLA (Min)','SLA Status'],
      data
    );
    toast('✅ Exported ISO 15189 TAT Audit CSV', 'ok');
  });

  function renderLabToLabFinance(){
    const mInp = document.getElementById('finL2LMonth');
    const pSel = document.getElementById('finL2LPartner');
    if(!mInp || !pSel) return;
    if(!mInp.value) mInp.value = new Date().toISOString().slice(0,7);

    const prevPartner = pSel.value || 'ALL';
    pSel.innerHTML = `<option value="ALL">All Lab-to-Lab Partners</option>` +
      (state.partners||[]).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
    pSel.value = (prevPartner==='ALL' || (state.partners||[]).some(p=>p.id===prevPartner)) ? prevPartner : 'ALL';

    const selMonth = mInp.value;
    const selPid = pSel.value;

    const allL2L = state.visits.filter(v=>v.labToLab && (selPid==='ALL' || v.partnerId===selPid));
    const monthL2L = allL2L.filter(v=>(v.createdAt||'').slice(0,7) === selMonth);

    const mNet = monthL2L.reduce((s,v)=>s+(Number(v.net)||0),0);
    const mPaid = monthL2L.reduce((s,v)=>s+(Number(v.paid)||0),0);
    const mDue = monthL2L.reduce((s,v)=>s+Math.max(0,(Number(v.net)||0)-(Number(v.paid)||0)),0);

    document.getElementById('finL2LKpiGrid').innerHTML = `
      <div class="kpi-card"><div><div class="kpi-label">Lab-to-Lab Visits (${esc(selMonth)})</div><div class="kpi-val">${monthL2L.length}</div></div><div class="kpi-icon" style="background:var(--teal-soft)">🏥</div></div>
      <div class="kpi-card"><div><div class="kpi-label">Monthly Billed Total</div><div class="kpi-val">${mNet.toLocaleString()} <span style="font-size:11px;color:var(--muted)">EGP</span></div></div><div class="kpi-icon" style="background:var(--blue-soft)">💼</div></div>
      <div class="kpi-card"><div><div class="kpi-label">Collected / Settled</div><div class="kpi-val" style="color:var(--green)">${mPaid.toLocaleString()} <span style="font-size:11px;color:var(--muted)">EGP</span></div></div><div class="kpi-icon" style="background:var(--green-soft)">✅</div></div>
      <div class="kpi-card"><div><div class="kpi-label">Balance Due from Lab</div><div class="kpi-val" style="color:${mDue>0?'var(--red)':'var(--navy)'}">${mDue.toLocaleString()} <span style="font-size:11px;color:var(--muted)">EGP</span></div></div><div class="kpi-icon" style="background:var(--red-soft)">⏳</div></div>
    `;

    // Group all L2L visits by Month + Partner
    const byMonth = {};
    allL2L.forEach(v=>{
      const ym = (v.createdAt||'').slice(0,7) || 'Unknown';
      const pName = v.partnerName || 'Partner Lab';
      const k = ym + '||' + pName;
      if(!byMonth[k]) byMonth[k] = { ym, pName, count:0, net:0, paid:0, due:0 };
      byMonth[k].count++;
      byMonth[k].net += Number(v.net)||0;
      byMonth[k].paid += Number(v.paid)||0;
      byMonth[k].due += Math.max(0,(Number(v.net)||0)-(Number(v.paid)||0));
    });
    const mRows = Object.values(byMonth).sort((a,b)=>b.ym.localeCompare(a.ym));
    document.getElementById('finL2LMonthlyBody').innerHTML = mRows.length ? mRows.map(r=>`
      <tr style="${r.ym===selMonth?'background:#f0fdfa':''}">
        <td><strong>${esc(r.ym)}</strong></td>
        <td dir="auto">${esc(r.pName)}</td>
        <td>${r.count}</td>
        <td><strong>${r.net.toLocaleString()}</strong></td>
        <td style="color:var(--green);font-weight:700">${r.paid.toLocaleString()}</td>
        <td style="color:${r.due>0?'var(--red)':'var(--muted)'};font-weight:700">${r.due.toLocaleString()}</td>
      </tr>
    `).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:16px">No Lab-to-Lab visits recorded yet. Select "Lab-to-Lab Partner" in New Visit to start tracking.</td></tr>';

    document.getElementById('finL2LDetailTitle').textContent = `Visits in ${selMonth} (${monthL2L.length})`;
    document.getElementById('finL2LDetailBody').innerHTML = monthL2L.length ? monthL2L.map(v=>{
      const p = getPatient(v.patientId);
      const vNet = Number(v.net ?? v.netTotal ?? v.total ?? 0) || 0;
      const vPaid = Number(v.paid) || 0;
      const due = Math.max(0, vNet - vPaid);
      return `
        <tr>
          <td><strong>${esc(v.id)}</strong></td>
          <td>${fmtShortDate(v.createdAt)}</td>
          <td dir="auto">${esc(p.name)}</td>
          <td><strong>${vNet}</strong></td>
          <td style="color:var(--green);font-weight:700">${vPaid}</td>
          <td style="color:${due>0?'var(--red)':'var(--muted)'};font-weight:700">${due}</td>
        </tr>
      `;
    }).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:16px">No Lab-to-Lab visits in this month.</td></tr>';
  }

  async function downloadReportHD_PNG(){
    const pages = document.querySelectorAll('#reportModalBody .a4-page');
    if(!pages.length) return;
    if(typeof window.html2canvas !== 'function'){
      toast('PNG engine loading — please check internet or use Print / Save PDF', 'err');
      return;
    }
    const v = state.visits.find(x=>x.id===ui.activeReportVisitId);
    const p = v ? getPatient(v.patientId) : {name:'Report'};
    const safeName = (p.name||'AAHL_Report').replace(/[^\w\u0600-\u06FF]+/g,'_');
    toast(`Rendering ${pages.length} HD PNG page(s)...`, '');
    for(let i=0; i<pages.length; i++){
      const canvas = await window.html2canvas(pages[i], {scale:2, useCORS:true, backgroundColor:'#ffffff'});
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `${safeName}_${v?v.id:'AAHL'}_Page${i+1}.png`;
      a.click();
    }
    toast(`Downloaded ${pages.length} HD PNG image(s)!`, 'ok');
  }

  /* ==================== ANALYZER PHOTO SCANNER (MULTI-PHOTO + SMART OCR + GEMINI AI) ==================== */
  const scanQueue = []; // [{ id, dataUrl, status: 'busy'|'done'|'warn', count, rawText, extractedMap }]

  /* ==================== ENCRYPTED GEMINI KEY CLOUD VAULT (AES-GCM + PBKDF2) ==================== */
  function getAiVaultUrl(){
    const proj = (state.settings && state.settings.fbProject ? state.settings.fbProject : 'aahl-lab').trim() || 'aahl-lab';
    const ns = (state.settings && state.settings.fbNamespace ? state.settings.fbNamespace : 'lis_labs/aahl-lab-v1').trim() || 'lis_labs/aahl-lab-v1';
    return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(proj)}/databases/(default)/documents/${ns}/meta/ai_vault`;
  }
  function getMasterLabPwd(){
    try{
      if(window.AAHLAuthGate && typeof window.AAHLAuthGate.getSessionPwd === 'function'){
        const mem = (window.AAHLAuthGate.getSessionPwd() || '').trim();
        if(mem) return mem;
      }
      return (localStorage.getItem('aahl_lis_master_pwd_v1') || 'aahl2026').trim() || 'aahl2026';
    }catch(e){ return 'aahl2026'; }
  }
  function bufToB64(buf){
    const bytes = new Uint8Array(buf);
    let bin = '';
    for(let i=0; i<bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64ToBuf(b64){
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for(let i=0; i<bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  async function deriveVaultAesKey(pwd, saltBytes){
    const subtle = (window.crypto && window.crypto.subtle) ? window.crypto.subtle : null;
    if(!subtle) throw new Error('WebCrypto unavailable');
    const enc = new TextEncoder();
    const baseKey = await subtle.importKey('raw', enc.encode(pwd), { name: 'PBKDF2' }, false, ['deriveKey']);
    return subtle.deriveKey(
      { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }
  async function encryptGeminiKeyWithPwd(plainKey, pwd){
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const aesKey = await deriveVaultAesKey(pwd, salt);
    const ct = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, new TextEncoder().encode(plainKey));
    return 'v1:' + bufToB64(salt) + ':' + bufToB64(iv) + ':' + bufToB64(ct);
  }
  async function decryptGeminiKeyWithPwd(blob, pwd){
    if(!blob || typeof blob !== 'string' || !blob.startsWith('v1:')) return null;
    const parts = blob.split(':');
    if(parts.length !== 4) return null;
    try{
      const salt = b64ToBuf(parts[1]);
      const iv = b64ToBuf(parts[2]);
      const ct = b64ToBuf(parts[3]);
      const aesKey = await deriveVaultAesKey(pwd, salt);
      const pt = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ct);
      return new TextDecoder().decode(pt).trim();
    }catch(_e){ return null; }
  }
  async function pushEncryptedGeminiKey(plainKey, customPwd){
    try{
      const k = String(plainKey || '').trim();
      const pwd = (customPwd || getMasterLabPwd()).trim();
      const encBlob = k ? await encryptGeminiKeyWithPwd(k, pwd) : '';
      const res = await fetch(getAiVaultUrl(), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            encryptedKey: { stringValue: encBlob },
            updatedAt: { stringValue: new Date().toISOString() }
          }
        })
      });
      return res.ok;
    }catch(_e){ return false; }
  }
  async function pullEncryptedGeminiKey(customPwd){
    try{
      const res = await fetch(getAiVaultUrl() + '?t=' + Date.now(), { cache: 'no-store' });
      if(!res.ok) return false;
      const doc = await res.json();
      const blob = doc && doc.fields && doc.fields.encryptedKey && doc.fields.encryptedKey.stringValue;
      if(!blob) return false;
      const pwd = (customPwd || getMasterLabPwd()).trim();
      const plain = await decryptGeminiKeyWithPwd(blob, pwd);
      if(plain){
        state.settings.geminiApiKey = plain;
        try{ localStorage.setItem('aahl_gemini_key_local', plain); }catch(e){}
        const s1 = document.getElementById('setGeminiKey');
        const s2 = document.getElementById('setGeminiKeyAi');
        if(s1) s1.value = plain;
        if(s2) s2.value = plain;
        lsSet(STORAGE_KEY, JSON.stringify(state));
        if(typeof updateScanBadge === 'function') updateScanBadge();
        return true;
      }
    }catch(_e){}
    return false;
  }
  window.aahlPullEncryptedGeminiKey = pullEncryptedGeminiKey;
  window.aahlReencryptGeminiKeyForNewPwd = async function(newPwd){
    const cur = (state.settings && state.settings.geminiApiKey ? state.settings.geminiApiKey : '').trim();
    if(cur) await pushEncryptedGeminiKey(cur, newPwd);
  };

  function updateScanBadge(){
    const b = document.getElementById('scanModeBadgeBtn');
    const h = document.getElementById('scanEngineHint');
    if(!b) return;
    if((state.settings.geminiApiKey||'').trim()){
      b.textContent = '✨ Gemini AI Vision';
      b.style.borderColor = '#10b981';
      b.style.color = '#065f46';
      b.style.background = '#ecfdf5';
      if(h) h.textContent = 'High-accuracy AI reading for multiple analyzer screens & printouts';
    }else{
      b.textContent = 'Local OCR (Set AI Key ⚙)';
      b.style.borderColor = '';
      b.style.color = '';
      b.style.background = '';
      if(h) h.textContent = 'Smart Local OCR + CBC auto-check (upload 1 or more photos — merges automatically)';
    }
  }

  function renderScanGallery(){
    const gal = document.getElementById('scanGallery');
    const addBtn = document.getElementById('scanAddMoreBtn');
    if(!gal) return;
    if(addBtn) addBtn.style.display = scanQueue.length ? '' : 'none';
    gal.innerHTML = scanQueue.map((item, idx) => {
      const badge = item.status === 'busy' ? '⏳' : (item.count > 0 ? `✓ ${item.count}` : '⚠ 0');
      return `<div class="scan-g-item ${item.status}" title="Photo #${idx+1}">
        <img src="${item.dataUrl}" alt="Photo ${idx+1}">
        <span class="scan-g-badge">${badge}</span>
        <button type="button" class="scan-g-rm" data-scan-rm="${item.id}" title="Remove photo">&times;</button>
      </div>`;
    }).join('');
    gal.querySelectorAll('[data-scan-rm]').forEach(btn => {
      btn.addEventListener('click', ()=>{
        const rid = btn.getAttribute('data-scan-rm');
        const i = scanQueue.findIndex(x => x.id === rid);
        if(i !== -1) scanQueue.splice(i, 1);
        rebuildMergedScanOutput();
        renderScanGallery();
        if(!scanQueue.length){
          document.getElementById('scanPreviewStrip').classList.remove('open');
        }
      });
    });
  }

  function resizeImageToBase64(file, maxDim){
    return new Promise((resolve, reject)=>{
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = ()=>{
        const img = new Image();
        img.onerror = reject;
        img.onload = ()=>{
          let w = img.width, h = img.height;
          if(w > maxDim || h > maxDim){
            if(w >= h){ h = Math.round(h * (maxDim / w)); w = maxDim; }
            else{ w = Math.round(w * (maxDim / h)); h = maxDim; }
          }
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          const dataUrl = c.toDataURL('image/jpeg', 0.90);
          resolve({ dataUrl, base64: dataUrl.split(',')[1] });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function discoverGeminiFlashModels(apiKey){
    try{
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
      if(!r.ok) return [];
      const data = await r.json();
      const list = Array.isArray(data && data.models) ? data.models : [];
      const usable = list
        .filter(m => m && m.name && Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map(m => String(m.name).replace(/^models\//, ''))
        .filter(n => /^gemini-/i.test(n) && !/embedding|aqa|imagen|image|veo|tts|audio|live|robotics|computer|exp|thinking/i.test(n));
      // Prefer newest flash models first, then pro
      usable.sort((a, b) => {
        const score = x => (/flash/i.test(x) ? 100 : 0) + (/2\.5|3\.0|3-/.test(x) ? 40 : /2\.0/.test(x) ? 20 : 0) + (/lite|preview|exp/i.test(x) ? -5 : 5);
        return score(b) - score(a);
      });
      return usable;
    }catch(_e){ return []; }
  }

  async function scanWithGemini(base64List, apiKey){
    const catCodes = (state.catalog || []).map(t => t.code).join(', ');
    const prompt = [
      'You are an expert clinical laboratory data extractor reading ANY lab analyzer screen or printed lab report (Hematology/CBC, Chemistry, Liver, Kidney, Lipid, Diabetes, Hormones, Thyroid, Fertility, Vitamins, Iron, Coagulation, Electrolytes, Cardiac, Tumor Markers, Autoimmune, Serology, Virology, PCR).',
      'Extract ALL visible test results in exact CODE VALUE format, comma-separated, with NO extra explanation or markdown.',
      'Supported catalog codes include: ' + catCodes,
      'Common mappings: HGB/Hemoglobin->HB, SGPT->ALT, SGOT->AST, Creatinine->CREAT, Blood Urea->UREA, Fasting Glucose->FBS, Postprandial->PPBS, Random Glucose->RBS, Total Bilirubin->TBIL, Direct Bilirubin->DBIL, Total Cholesterol->CHOL, Triglycerides->TG, Free T3->FT3, Free T4->FT4, Vitamin D->VITD, Vitamin B12->B12, Beta hCG->BHCG, D-Dimer->DDIM, Ferritin->FERR, Serum Iron->FE, HBsAg->HBSAG, HCV Ab->HCV, HIV Ab->HIV, H. pylori Ag->HPYL_AG, VDRL->VDRL.',
      'CRITICAL RULES:',
      '1. For WBC differential, extract ONLY PERCENTAGE (%) values (NEUT, LYMPH, MONO, EOS, BASO), NOT absolute # counts.',
      '2. For RDW, extract ONLY RDW-CV (%) — NEVER put RDW-SD (fL) into RDW.',
      '3. For qualitative/serology/virology tests, output the exact status: Positive, Negative, Reactive, Non-Reactive, Detected, Not Detected, or Borderline (e.g., HBSAG Non-Reactive, HCV Negative, CRP 14.2).',
      '4. Double-check CBC math: MCHC ≈ (HB/HCT)*100, MCH ≈ (HB/RBC)*10, MCV ≈ (HCT/RBC)*10.',
      '5. If multiple photos are provided, merge ALL tests from ALL photos into one comma-separated line.',
      '6. CRITICAL CBC RULE: On CBC / Hematology analyzer printouts, PCT means Plateletcrit (%) — NEVER output PCT, MENTZ (Mentzer Index), PDW, P-LCR, or P-LCC from a CBC slip! In this catalog, PCT is EXCLUSIVELY Procalcitonin (serum sepsis marker in ng/mL) and should ONLY be extracted if the report explicitly writes "Procalcitonin". Do NOT calculate or output MENTZ.',
      'Example: ALT 28, AST 24, CREAT 0.92, UREA 30, TSH 2.15, FT4 1.24, VITD 24.5, HBSAG Non-Reactive, HCV Negative'
    ].join('\n');

    const imgs = Array.isArray(base64List) ? base64List : [base64List];
    const parts = [{ text: prompt }].concat(imgs.map(b64 => ({ inline_data: { mime_type: 'image/jpeg', data: b64 } })));
    const reqBody = JSON.stringify({ contents: [{ parts }] });

    let cachedModel = '';
    try{ cachedModel = (localStorage.getItem('aahl_gemini_model_cache') || '').trim(); }catch(e){}
    const candidates = [];
    if(cachedModel && !/image|tts|audio|live/i.test(cachedModel)) candidates.push(cachedModel);
    ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-flash-latest'].forEach(m => {
      if(!candidates.includes(m)) candidates.push(m);
    });

    const tryModel = async (modelName) => {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, { method: 'POST', headers: {'Content-Type':'application/json'}, body: reqBody });
      if(res.ok){
        try{ localStorage.setItem('aahl_gemini_model_cache', modelName); }catch(e){}
        const data = await res.json();
        const txt = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts
          ? data.candidates[0].content.parts.map(p=>p.text||'').join(' ').trim()
          : '';
        return { ok: true, txt };
      }
      let msg = 'HTTP ' + res.status;
      try{
        const ej = await res.json();
        if(ej && ej.error && ej.error.message) msg = ej.error.message;
      }catch(_e){}
      return { ok: false, status: res.status, msg };
    };

    let lastErr = 'Gemini API error';
    for(const mName of candidates){
      const r = await tryModel(mName);
      if(r.ok) return r.txt;
      lastErr = r.msg;
      if(r.status === 401 || r.status === 403) break; // invalid key won't be fixed by another model; keep trying on 404/429!
    }

    // Dynamic auto-discovery from /v1beta/models if all static names returned 404!
    const liveModels = await discoverGeminiFlashModels(apiKey);
    for(const mName of liveModels){
      if(candidates.includes(mName)) continue;
      const r = await tryModel(mName);
      if(r.ok) return r.txt;
      lastErr = r.msg;
      if(r.status === 401 || r.status === 403) break;
    }

    throw new Error(lastErr);
  }

  // Enhanced Preprocessing: 2200px upscale + Percentile Histogram Contrast Stretch + Dark-LCD Auto-Inversion + Unsharp Mask
  function preprocessForOcr(file){
    return new Promise((resolve, reject)=>{
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = ()=>{
        const img = new Image();
        img.onerror = reject;
        img.onload = ()=>{
          const maxSide = Math.max(img.width, img.height);
          const scale = Math.min(2.6, Math.max(1.3, 2100 / Math.max(1, maxSide)));
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const ctx = c.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, w, h);
          const im = ctx.getImageData(0, 0, w, h);
          const d = im.data;
          const nPix = w * h;
          const gray = new Uint8Array(nPix);
          const hist = new Uint32Array(256);
          let sum = 0;
          for(let p=0, i=0; p<nPix; p++, i+=4){
            const g = Math.round(0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2]);
            gray[p] = g;
            hist[g]++;
            sum += g;
          }
          const avg = sum / Math.max(1, nPix);
          const isDarkScreen = avg < 118;

          // Compute 2nd and 98th percentile for robust glare/backlight normalization
          const loCut = Math.floor(nPix * 0.02);
          const hiCut = Math.floor(nPix * 0.98);
          let acc = 0, pLo = 0, pHi = 255;
          for(let b=0; b<256; b++){
            acc += hist[b];
            if(acc >= loCut){ pLo = b; break; }
          }
          acc = 0;
          for(let b=0; b<256; b++){
            acc += hist[b];
            if(acc >= hiCut){ pHi = b; break; }
          }
          const span = Math.max(25, pHi - pLo);

          // Normalize + auto-invert dark analyzer LCDs
          const norm = new Uint8Array(nPix);
          for(let p=0; p<nPix; p++){
            let v = Math.round(((gray[p] - pLo) * 255) / span);
            v = Math.max(0, Math.min(255, v));
            if(isDarkScreen) v = 255 - v;
            norm[p] = v;
          }

          // Mild 3x3 Unsharp Mask (sharpens thin digits 3, 8, 9 & decimal dots without breaking strokes)
          for(let y=1; y<h-1; y++){
            const row = y * w;
            for(let x=1; x<w-1; x++){
              const idxP = row + x;
              const blur = (norm[idxP-w] + norm[idxP+w] + norm[idxP-1] + norm[idxP+1] + norm[idxP]*2) / 6;
              let sharp = Math.round(norm[idxP] + (norm[idxP] - blur) * 0.65);
              sharp = Math.max(0, Math.min(255, sharp));
              const o = idxP * 4;
              d[o] = d[o+1] = d[o+2] = sharp;
            }
          }
          ctx.putImageData(im, 0, 0);
          resolve(c.toDataURL('image/png'));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  const EXTRA_OCR_ALIASES = {
    HGB:'HB', H6B:'HB', HG8:'HB', HEMOGLOBIN:'HB',
    W8C:'WBC', WBG:'WBC',
    R8C:'RBC', RBG:'RBC',
    HGT:'HCT', PCV:'HCT',
    MCH0:'MCHC', MCH6:'MCHC', MEHE:'MCHC',
    RDWCV:'RDW',
    NEU:'NEUT', NEUTRO:'NEUT', GRA:'NEUT', GRAN:'NEUT', SEG:'NEUT',
    LYM:'LYMPH',
    MON:'MONO', MID:'MONO',
    EO:'EOS',
    BA:'BASO', BAS:'BASO',
    GOT:'AST', SGOT:'AST',
    GPT:'ALT', SGPT:'ALT',
    CREA:'CREAT', CR:'CREAT',
    BUN:'UREA',
    GLU:'FBS', FBG:'FBS',
    TBILI:'TBIL', DBILI:'DBIL',
    TCHOL:'CHOL', TRIG:'TG', UA:'URIC',
    FERRITIN:'FERR', VITAMIN:'VITD'
  };

  function resolveOcrAlias(rawToken, map){
    let clean = String(rawToken || '').toUpperCase().trim();
    // Explicitly skip RDW-SD (fL) so it never overwrites RDW-CV (%)
    if(/^RDW[\s\-_]*SD$/.test(clean)) return null;
    // Skip absolute differential counts (#)
    if(/#$/.test(clean)) return null;
    let key = clean.replace(/[%#\.]/g,'').replace(/[^A-Z0-9\-]/g,'');
    if(!key || key.length < 2) return null;
    let noDash = key.replace(/-/g,'');
    if(EXTRA_OCR_ALIASES[noDash]) return EXTRA_OCR_ALIASES[noDash];
    if(QP_ALIASES[key]) return QP_ALIASES[key];
    if(QP_ALIASES[noDash]) return QP_ALIASES[noDash];
    if(map[noDash]) return noDash;
    // Strip leading OCR pipe/I/l/1 noise like INEUT -> NEUT, IMCHC -> MCHC
    if(noDash.length >= 5 && /^[I1]/.test(noDash)){
      const trimmed = noDash.slice(1);
      if(EXTRA_OCR_ALIASES[trimmed]) return EXTRA_OCR_ALIASES[trimmed];
      if(QP_ALIASES[trimmed]) return QP_ALIASES[trimmed];
      if(map[trimmed]) return trimmed;
    }
    return null;
  }

  // Physiological Sanity & CBC Wintrobe Mathematical Cross-Check
  function validateAndCorrectClinicalOcr(foundMap){
    const fixes = [];
    const num = k => {
      if(foundMap[k] === undefined) return NaN;
      const v = parseFloat(String(foundMap[k]).replace(',', '.'));
      return Number.isFinite(v) ? v : NaN;
    };

    // 1. Missing-decimal recovery on common CBC indices (e.g. HB 114 -> 11.4, MCV 891 -> 89.1)
    const decRules = [
      { k:'HB',   min:3,   max:24,  div10:[35, 240] },
      { k:'RBC',  min:1.0, max:9.5, div100:[150, 950], div10:[12, 95] },
      { k:'HCT',  min:10,  max:70,  div10:[120, 700] },
      { k:'MCV',  min:45,  max:135, div10:[450, 1350] },
      { k:'MCH',  min:14,  max:45,  div10:[140, 450] },
      { k:'MCHC', min:24,  max:41,  div10:[240, 410] },
      { k:'MPV',  min:4,   max:18,  div10:[45, 180] }
    ];
    decRules.forEach(r => {
      const v = num(r.k);
      if(!Number.isFinite(v)) return;
      if(r.div100 && v >= r.div100[0] && v <= r.div100[1]){
        foundMap[r.k] = (v / 100).toFixed(2);
        fixes.push(`${r.k}→${foundMap[r.k]}`);
      }else if(r.div10 && v >= r.div10[0] && v <= r.div10[1]){
        foundMap[r.k] = (v / 10).toFixed(1);
        fixes.push(`${r.k}→${foundMap[r.k]}`);
      }
    });

    // 2. Drop RDW-SD fL values (> 29) accidentally parsed into RDW (RDW-CV %)
    const rdwVal = num('RDW');
    if(Number.isFinite(rdwVal) && rdwVal > 29){
      delete foundMap['RDW'];
      fixes.push('تجاهل RDW-SD');
    }

    // 3. CBC Wintrobe Mathematical Cross-Check (HB, RBC, HCT -> MCV, MCH, MCHC)
    const hb = num('HB'), rbc = num('RBC'), hct = num('HCT');
    if(Number.isFinite(hb) && hb >= 3 && hb <= 24 && Number.isFinite(hct) && hct >= 10 && hct <= 70){
      const expMchc = (hb / hct) * 100;
      const curMchc = num('MCHC');
      if(expMchc >= 25 && expMchc <= 40 && Number.isFinite(curMchc) && (curMchc < 24 || curMchc > 41 || Math.abs(curMchc - expMchc) > 2.8)){
        foundMap['MCHC'] = expMchc.toFixed(1);
        fixes.push(`MCHC→${foundMap['MCHC']}`);
      }
    }
    if(Number.isFinite(hb) && hb >= 3 && hb <= 24 && Number.isFinite(rbc) && rbc >= 1 && rbc <= 9.5){
      const expMch = (hb / rbc) * 10;
      const curMch = num('MCH');
      if(expMch >= 15 && expMch <= 45 && Number.isFinite(curMch) && (curMch < 14 || curMch > 46 || Math.abs(curMch - expMch) > 3.5)){
        foundMap['MCH'] = expMch.toFixed(1);
        fixes.push(`MCH→${foundMap['MCH']}`);
      }
    }
    if(Number.isFinite(hct) && hct >= 10 && hct <= 70 && Number.isFinite(rbc) && rbc >= 1 && rbc <= 9.5){
      const expMcv = (hct / rbc) * 10;
      const curMcv = num('MCV');
      if(expMcv >= 48 && expMcv <= 135 && Number.isFinite(curMcv) && (curMcv < 45 || curMcv > 138 || Math.abs(curMcv - expMcv) > 5.0)){
        foundMap['MCV'] = expMcv.toFixed(1);
        fixes.push(`MCV→${foundMap['MCV']}`);
      }
    }
    return fixes;
  }

  // Multi-word clinical phrase aliases covering Chemistry, Hormones, Vitamins, Serology, Coagulation, Cardiac, Tumor Markers & Autoimmune
  const MULTI_WORD_OCR_PHRASES = [
    ['FASTING BLOOD SUGAR', 'FBS'], ['FASTING BLOOD GLUCOSE', 'FBS'], ['FASTING GLUCOSE', 'FBS'],
    ['POST PRANDIAL', 'PPBS'], ['POSTPRANDIAL', 'PPBS'], ['2H POST PRANDIAL', 'PPBS'],
    ['RANDOM BLOOD SUGAR', 'RBS'], ['RANDOM BLOOD GLUCOSE', 'RBS'], ['RANDOM GLUCOSE', 'RBS'],
    ['GLYCATED HEMOGLOBIN', 'HBA1C'], ['GLYCOSYLATED HEMOGLOBIN', 'HBA1C'], ['HB A1C', 'HBA1C'],
    ['SERUM CREATININE', 'CREAT'], ['S. CREATININE', 'CREAT'], ['S CREATININE', 'CREAT'],
    ['BLOOD UREA NITROGEN', 'BUN'], ['BLOOD UREA', 'UREA'], ['SERUM UREA', 'UREA'],
    ['URIC ACID', 'URIC'], ['SERUM URIC ACID', 'URIC'],
    ['TOTAL BILIRUBIN', 'TBIL'], ['BILIRUBIN TOTAL', 'TBIL'], ['T. BILIRUBIN', 'TBIL'],
    ['DIRECT BILIRUBIN', 'DBIL'], ['BILIRUBIN DIRECT', 'DBIL'], ['D. BILIRUBIN', 'DBIL'],
    ['INDIRECT BILIRUBIN', 'IBIL'], ['BILIRUBIN INDIRECT', 'IBIL'],
    ['ALKALINE PHOSPHATASE', 'ALP'], ['ALK PHOSPHATASE', 'ALP'],
    ['GAMMA GT', 'GGT'], ['GAMMA GLUTAMYL', 'GGT'],
    ['TOTAL PROTEIN', 'TP'], ['SERUM ALBUMIN', 'ALB'],
    ['TOTAL CHOLESTEROL', 'CHOL'], ['HDL CHOLESTEROL', 'HDL'], ['LDL CHOLESTEROL', 'LDL'], ['VLDL CHOLESTEROL', 'VLDL'],
    ['FREE T3', 'FT3'], ['FREE TRIIODOTHYRONINE', 'FT3'],
    ['FREE T4', 'FT4'], ['FREE THYROXINE', 'FT4'],
    ['TOTAL T3', 'T3'], ['TOTAL T4', 'T4'],
    ['THYROID STIMULATING', 'TSH'],
    ['VITAMIN D', 'VITD'], ['25-OH VITAMIN D', 'VITD'], ['25 OH VITAMIN D', 'VITD'], ['VIT D', 'VITD'],
    ['VITAMIN B12', 'B12'], ['VIT B12', 'B12'], ['VITAMIN B 12', 'B12'],
    ['FOLIC ACID', 'FOL'],
    ['C-REACTIVE PROTEIN', 'CRP'], ['C REACTIVE PROTEIN', 'CRP'],
    ['RHEUMATOID FACTOR', 'RF'], ['ANTI STREPTOLYSIN', 'ASOT'], ['ASO TITER', 'ASOT'],
    ['SERUM IRON', 'FE'], ['TOTAL IRON BINDING', 'TIBC'], ['SERUM FERRITIN', 'FERR'],
    ['BETA HCG', 'BHCG'], ['B-HCG', 'BHCG'], ['B HCG', 'BHCG'], ['PREGNANCY TEST', 'BHCG'],
    ['FREE PSA', 'FPSA'], ['TOTAL PSA', 'PSA'], ['PSA TOTAL', 'PSA'],
    ['CA 125', 'CA125'], ['CA 19-9', 'CA199'], ['CA 15-3', 'CA153'],
    ['ALPHA FETOPROTEIN', 'AFP'], ['CARCINOEMBRYONIC', 'CEA'],
    ['D-DIMER', 'DDIM'], ['D DIMER', 'DDIM'],
    ['PROTHROMBIN TIME', 'PT'], ['PROTHROMBIN ACTIVITY', 'PTCON'], ['PROTHROMBIN CONC', 'PTCON'],
    ['PARTIAL THROMBOPLASTIN', 'PTT'],
    ['IONIZED CALCIUM', 'CAI'], ['TOTAL CALCIUM', 'CA'], ['SERUM CALCIUM', 'CA'],
    ['SERUM SODIUM', 'NA'], ['SERUM POTASSIUM', 'K'], ['SERUM MAGNESIUM', 'MG'],
    ['SERUM PHOSPHORUS', 'PHOS'], ['INORGANIC PHOSPHORUS', 'PHOS'], ['SERUM CHLORIDE', 'CL'],
    ['FASTING INSULIN', 'INS'], ['SERUM INSULIN', 'INS'],
    ['URINE MICROALBUMIN', 'MALB'], ['URINE CREATININE', 'UCREAT'],
    ['PARATHYROID HORMONE', 'PTH'], ['ANTI TPO', 'ATPO'], ['ANTI CCP', 'ACCP'],
    ['HBS AG', 'HBSAG'], ['HEPATITIS B SURFACE', 'HBSAG'],
    ['HCV AB', 'HCV'], ['HCV ANTIBODY', 'HCV'], ['HEPATITIS C', 'HCV'],
    ['HIV AB', 'HIV'], ['HIV ANTIBODY', 'HIV'], ['HIV 1/2', 'HIV'],
    ['H. PYLORI AG', 'HPYL_AG'], ['H PYLORI AG', 'HPYL_AG'], ['H. PYLORI ANTIGEN', 'HPYL_AG'], ['HELICOBACTER PYLORI AG', 'HPYL_AG'],
    ['H. PYLORI AB', 'HPYL_AB'], ['H PYLORI AB', 'HPYL_AB'],
    ['SYPHILIS', 'VDRL'], ['RPR', 'RPR'], ['TPHA', 'TPHA'],
    ['CK MB', 'CKMB'], ['CK-MB', 'CKMB'], ['TROPONIN I', 'TROP'], ['TROPONIN T', 'TROP']
  ];

  function extractOcrMap(ocrText){
    const map = getCatalogMap();
    const found = {};
    const order = [];
    const lines = String(ocrText || '').split(/\r?\n/);

    // Value pattern: numeric (incl. <10, >200, 1/160) OR qualitative (Non-Reactive, Positive, Not Detected, etc.)
    const valReSrc = '(Non[\\s\\-]?Reactive|Not\\s+Detected|Undetected|Reactive|Detected|Negative|Positive|Borderline|Equivocal|(?:[<>]\\s*)?\\d+(?:[.,]\\d+)?(?:\\/\\d+)?)';
    const tokenRe = new RegExp('(?:^|[\\s|,;:\\[\\(])([A-Za-z][A-Za-z0-9\\-\\.%#]{1,13})(?:\\s+(CV|SD))?(?:\\s*\\([^)]{1,18}\\))?\\s*(?:[.:=~|><\\[\\]\\*!+\\-_\\s]{1,40}?|(?:\\s+[LHlh\\*+\\-!]\\s+))' + valReSrc, 'gi');

    // Build dynamic phrase lookup combining curated multi-word aliases + all 290 catalog test names
    const phraseList = MULTI_WORD_OCR_PHRASES.slice();
    Object.keys(map).forEach(code => {
      const nm = String((map[code] && map[code].name) || '').trim();
      const baseNm = nm.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
      if(baseNm.length >= 4 && baseNm.includes(' ')){
        phraseList.push([baseNm, code]);
      }
    });
    // Sort longest phrase first so "FREE T4" matches before "T4" and "DIRECT BILIRUBIN" before "BILIRUBIN"
    phraseList.sort((a, b) => b[0].length - a[0].length);

    lines.forEach(rawLine => {
      let line = rawLine
        .replace(/(\d)\s*[.,]\s*(\d)/g, '$1.$2')
        .replace(/(\d)[oO](\d)/g, '$10$2');
      const upperLine = line.toUpperCase();

      // Pass A: Multi-word clinical test names (Chemistry, Hormones, Vitamins, Serology, etc.)
      for(let i=0; i<phraseList.length; i++){
        const [phrase, code] = phraseList[i];
        if(!map[code] || found[code] !== undefined) continue;
        const idxPos = upperLine.indexOf(phrase);
        if(idxPos !== -1){
          const after = line.slice(idxPos + phrase.length);
          const vm = after.match(new RegExp('^\\s*(?:\\([^)]{1,24}\\))?\\s*(?:[:=~|._\\-\\*!+\\s]{1,40})?' + valReSrc, 'i'));
          if(vm && vm[1]){
            const rawV = vm[1].replace(',', '.');
            found[code] = normalizeQualVal(rawV);
            order.push(code);
            break; // one phrase match per line to avoid double-matching substrings
          }
        }
      }

      // Pass B: Single-word codes & abbreviations (CBC, Chemistry, Hormones, Electrolytes, Serology)
      let m;
      tokenRe.lastIndex = 0;
      while((m = tokenRe.exec(line)) !== null){
        const rawKey = (m[1] + (m[2] ? '-' + m[2] : '')).toUpperCase();
        if(rawKey.endsWith('#')) continue;
        if(/RDW[\-_]?SD/i.test(rawKey)) continue;
        const resolved = resolveOcrAlias(rawKey, map);
        const val = normalizeQualVal(m[3].replace(',', '.'));
        if(resolved && map[resolved]){
          if(found[resolved] === undefined){
            found[resolved] = val;
            order.push(resolved);
          }
        }
      }
    });

    const fixes = validateAndCorrectClinicalOcr(found);
    const cleanOrder = order.filter(k => found[k] !== undefined);
    return { found, order: cleanOrder, fixes };
  }

  function cleanOcrToShorthand(ocrText){
    const { found, order } = extractOcrMap(ocrText);
    if(!order.length) return String(ocrText || '').trim();
    return order.map(k => `${k} ${found[k]}`).join(', ');
  }

  function parseShorthandToMap(text){
    const out = {};
    const ord = [];
    const cleanTxt = String(text || '').replace(/```[a-z]*\s*/gi, '').replace(/```/g, '').trim();
    const parsed = parseAnyCatalogText(cleanTxt);
    const resObj = (parsed && parsed.results) ? parsed.results : {};
    (parsed && parsed.tests ? parsed.tests : []).forEach(t => {
      const code = (typeof t === 'string') ? t : (t && t.code);
      const val = (typeof t === 'string') ? resObj[t] : (t && t.val);
      if(code && val !== undefined && val !== null && String(val).trim() !== ''){
        if(out[code] === undefined) ord.push(code);
        out[code] = String(val).trim();
      }
    });
    // Also merge any multi-word or line-based pairs recognized by extractOcrMap
    const extra = extractOcrMap(cleanTxt);
    (extra.order || []).forEach(code => {
      if(out[code] === undefined && extra.found[code] !== undefined){
        ord.push(code);
        out[code] = String(extra.found[code]).trim();
      }
    });
    return { map: out, order: ord };
  }

  function rebuildMergedScanOutput(){
    const merged = {};
    const order = [];
    const allRaw = [];
    const allFixes = [];
    scanQueue.forEach((item, idx) => {
      if(item.rawText) allRaw.push(`=== Photo #${idx+1} ===\n${item.rawText}`);
      if(item.fixes && item.fixes.length) allFixes.push(...item.fixes);
      const em = item.extractedMap || {};
      (item.extractedOrder || Object.keys(em)).forEach(k => {
        if(em[k] !== undefined && em[k] !== ''){
          if(merged[k] === undefined) order.push(k);
          merged[k] = em[k];
        }
      });
    });
    // Run cross-check on the combined set too (e.g. if HB is in photo 1 & MCHC in photo 2!)
    const crossFixes = validateAndCorrectClinicalOcr(merged);
    if(crossFixes.length) allFixes.push(...crossFixes);
    const finalOrder = order.filter(k => merged[k] !== undefined);
    const combinedText = finalOrder.map(k => `${k} ${merged[k]}`).join(', ');

    const inp = document.getElementById('ftRawInput');
    if(combinedText){
      inp.value = combinedText;
      updateFastTextPreview();
    }
    const rawBox = document.getElementById('scanRawBox');
    const rawBtn = document.getElementById('scanRawToggleBtn');
    if(rawBox) rawBox.value = allRaw.join('\n\n');
    if(rawBtn) rawBtn.style.display = allRaw.length ? '' : 'none';
    return { count: finalOrder.length, fixes: Array.from(new Set(allFixes)) };
  }

  async function scanLabPhotos(fileList){
    const files = Array.from(fileList || []).filter(f => f && /^image\//i.test(f.type || 'image/jpeg'));
    if(!files.length) return;
    const strip = document.getElementById('scanPreviewStrip');
    const st = document.getElementById('scanStatusText');
    strip.classList.add('open');

    const apiKey = (state.settings.geminiApiKey||'').trim();
    // Drop any previous failed (warn) thumbnails before adding new photos
    for(let k=scanQueue.length-1; k>=0; k--){ if(scanQueue[k].status==='warn') scanQueue.splice(k, 1); }
    const newItems = [];

    for(let i=0; i<files.length; i++){
      const f = files[i];
      const { dataUrl, base64 } = await resizeImageToBase64(f, 1400);
      const item = {
        id: 'ph_' + Date.now() + '_' + Math.random().toString(36).slice(2,6),
        file: f,
        dataUrl,
        base64,
        status: 'busy',
        count: 0,
        rawText: '',
        extractedMap: {},
        extractedOrder: [],
        fixes: []
      };
      scanQueue.push(item);
      newItems.push(item);
    }
    renderScanGallery();

    try{
      if(apiKey){
        st.textContent = `✨ جاري قراءة ${newItems.length} صورة بالذكاء الاصطناعي (Gemini AI Vision)...`;
        const extracted = await scanWithGemini(newItems.map(x => x.base64), apiKey);
        if(!extracted) throw new Error('No values returned');
        const pm = parseShorthandToMap(extracted);
        const fixes = validateAndCorrectClinicalOcr(pm.map);
        const last = newItems[newItems.length - 1];
        last.extractedMap = pm.map;
        last.extractedOrder = pm.order;
        last.rawText = extracted;
        last.fixes = fixes;
        newItems.forEach(it => {
          it.status = pm.order.length ? 'done' : 'warn';
          it.count = pm.order.length;
        });
        renderScanGallery();
        const res = rebuildMergedScanOutput();
        st.innerHTML = `✓ تم استخراج <b>${res.count}</b> تحليل من ${scanQueue.length} صورة عبر Gemini AI` +
          (res.fixes.length ? ` <span class="scan-fix-pill">تصحيح تلقائي: ${esc(res.fixes.join(' · '))}</span>` : '');
        toast(`تم استخراج ${res.count} تحليل بنجاح!`, 'ok');
      }else{
        if(!window.Tesseract){
          st.textContent = 'Local OCR library still loading — retry in 2 seconds or set Gemini AI Key in Settings.';
          toast('OCR engine still loading, please retry', 'err');
          newItems.forEach(it => { it.status = 'warn'; });
          renderScanGallery();
          return;
        }
        for(let idxP=0; idxP<newItems.length; idxP++){
          const item = newItems[idxP];
          const label = `صورة ${idxP+1}/${newItems.length}`;
          st.textContent = `🔍 تحسين التباين وقراءة ${label} (0%)...`;
          const ocrImg = await preprocessForOcr(item.file);
          const res1 = await window.Tesseract.recognize(ocrImg, 'eng', {
            tessedit_pageseg_mode: '6',
            logger: info => {
              if(info && info.status==='recognizing text'){
                st.textContent = `🔍 جاري قراءة ${label} (${Math.round((info.progress||0)*100)}%)...`;
              }
            }
          });
          let bestRaw = (res1 && res1.data && res1.data.text) ? res1.data.text : '';
          let bestParsed = extractOcrMap(bestRaw);

          // Dual-pass fallback: if fewer than 3 clinical parameters found, retry PSM 4 (columnar lab table)
          if(bestParsed.order.length < 3){
            st.textContent = `🔍 إعادة المسح بوضع الجداول لـ ${label}...`;
            const res2 = await window.Tesseract.recognize(ocrImg, 'eng', { tessedit_pageseg_mode: '4' });
            const raw2 = (res2 && res2.data && res2.data.text) ? res2.data.text : '';
            const p2 = extractOcrMap(raw2);
            if(p2.order.length > bestParsed.order.length){
              bestRaw = raw2;
              bestParsed = p2;
            }
          }

          item.rawText = bestRaw;
          item.extractedMap = bestParsed.found;
          item.extractedOrder = bestParsed.order;
          item.fixes = bestParsed.fixes;
          item.count = bestParsed.order.length;
          item.status = item.count > 0 ? 'done' : 'warn';
          renderScanGallery();
          rebuildMergedScanOutput();
        }
        const total = rebuildMergedScanOutput();
        st.innerHTML = total.count > 0
          ? `✓ تم استخراج <b>${total.count}</b> تحليل من ${scanQueue.length} صورة — راجع الأرقام قبل الحفظ` +
            (total.fixes.length ? `<br><span class="scan-fix-pill">⚡ تصحيح حسابي تلقائي: ${esc(total.fixes.join(' · '))}</span>` : '')
          : '⚠ لم يتم التعرف على أرقام كافية — اضغط Raw Text أو أضف مفتاح Gemini AI المجاني من الإعدادات.';
        toast(total.count > 0 ? `تم استخراج ${total.count} تحليل من ${scanQueue.length} صورة!` : 'اكتمل المسح — راجع النص الخام', total.count > 0 ? 'ok' : '');
      }
    }catch(err){
      const _em = (err && err.message) ? String(err.message) : 'Could not read image';
      // Automatic fallback to Local Smart OCR if Gemini quota/network fails and Tesseract is ready!
      if(apiKey && window.Tesseract && newItems.length){
        st.textContent = '⚡ تعذر اتصال Gemini AI مؤقتاً — جاري التحويل تلقائياً للقارئ المحلي الذكي...';
        try{
          for(let idxP=0; idxP<newItems.length; idxP++){
            const item = newItems[idxP];
            const ocrImg = await preprocessForOcr(item.file);
            const r1 = await window.Tesseract.recognize(ocrImg, 'eng', { tessedit_pageseg_mode: '6' });
            let bestRaw = (r1 && r1.data && r1.data.text) ? r1.data.text : '';
            let bestParsed = extractOcrMap(bestRaw);
            if(bestParsed.order.length < 3){
              const r2 = await window.Tesseract.recognize(ocrImg, 'eng', { tessedit_pageseg_mode: '4' });
              const raw2 = (r2 && r2.data && r2.data.text) ? r2.data.text : '';
              const p2 = extractOcrMap(raw2);
              if(p2.order.length > bestParsed.order.length){ bestRaw = raw2; bestParsed = p2; }
            }
            item.rawText = bestRaw;
            item.extractedMap = bestParsed.found;
            item.extractedOrder = bestParsed.order;
            item.fixes = bestParsed.fixes;
            item.count = bestParsed.order.length;
            item.status = item.count > 0 ? 'done' : 'warn';
            renderScanGallery();
            rebuildMergedScanOutput();
          }
          const tot = rebuildMergedScanOutput();
          st.innerHTML = `⚡ تم التحويل تلقائياً للقارئ المحلي واستخراج <b>${tot.count}</b> تحليل` +
            (tot.fixes.length ? ` <span class="scan-fix-pill">تصحيح تلقائي: ${esc(tot.fixes.join(' · '))}</span>` : '');
          toast(`تم استخراج ${tot.count} تحليل بالقارئ المحلي الاحتياطي!`, tot.count > 0 ? 'ok' : '');
          return;
        }catch(_fbErr){}
      }
      newItems.forEach(it => { if(it.status==='busy') it.status='warn'; });
      renderScanGallery();
      st.textContent = /quota|limit|429/i.test(_em) ? '⚠ انتهت حصة Gemini المجانية مؤقتاً — حاول بعد دقيقة.' : ('⚠ تعذر القراءة: ' + _em.slice(0, 140));
      toast('تعذر قراءة الصورة — تأكد من وضوح الإضاءة أو مفتاح AI', 'err');
    }
  }

  // Backward-compatible wrapper
  async function scanLabPhoto(file){ return scanLabPhotos(file ? [file] : []); }

  /* ==================== EVENTS ==================== */
  document.getElementById('sbToggleBtn').addEventListener('click', ()=>{
    const sb = document.getElementById('sidebar');
    if(window.innerWidth <= 900){
      sb.classList.toggle('mobile-open');
      document.getElementById('sbBackdrop').classList.toggle('open', sb.classList.contains('mobile-open'));
    }else{
      sb.classList.toggle('collapsed');
    }
  });
  document.getElementById('sbBackdrop').addEventListener('click', closeMobileSidebar);

  document.getElementById('navTabs').addEventListener('click', e=>{
    const tab = e.target.closest('.sb-item');
    if(tab && tab.dataset.view) switchView(tab.dataset.view);
  });
  document.getElementById('quickNewVisitBtn').addEventListener('click', ()=>{ resetRegForm(); switchView('register'); });
  document.getElementById('visitsQuickActions')?.addEventListener('click', e=>{
    const b = e.target.closest('[data-qview]');
    if(!b) return;
    const v = b.getAttribute('data-qview');
    if(v === 'register') resetRegForm();
    switchView(v);
  });
  document.addEventListener('click', e=>{
    const bentoBench = e.target.closest('[data-bento-open-bench]');
    if(bentoBench){
      const vid = bentoBench.getAttribute('data-bento-open-bench');
      if(vid){
        ui.benchVisitId = vid;
        switchView('bench');
        try{ window.scrollTo({top:0, behavior:'smooth'}); }catch(_){}
      }
      return;
    }
    const goHomeEl = e.target.closest('[data-go-home], .sb-brand-left');
    if(goHomeEl){
      e.preventDefault();
      switchView('visits');
      closeMobileSidebar();
      try{ window.scrollTo({top:0, behavior:'smooth'}); }catch(_){}
      return;
    }
    const moreBtn = e.target.closest('#mobileBottomNav [data-mbn-more]');
    if(moreBtn){
      e.preventDefault();
      const sb = document.getElementById('sidebar');
      const bd = document.getElementById('sbBackdrop');
      if(sb){
        if(window.innerWidth <= 900 || document.body.classList.contains('mobile-mode')){
          const willOpen = !sb.classList.contains('mobile-open');
          sb.classList.toggle('mobile-open', willOpen);
          if(bd) bd.classList.toggle('open', willOpen);
        }else{
          sb.classList.toggle('collapsed');
        }
      }
      return;
    }
    const b = e.target.closest('#mobileBottomNav [data-mbn-view]');
    if(!b) return;
    e.preventDefault();
    const v = b.getAttribute('data-mbn-view');
    if(v === 'register') resetRegForm();
    switchView(v);
    try{ window.scrollTo({top:0, behavior:'smooth'}); }catch(_){}
  });
  document.getElementById('cloudBtn').addEventListener('click', ()=>syncWithFirebase(false, false));

  document.getElementById('visitSearchClear')?.addEventListener('click', ()=>{ const el=document.getElementById('visitSearch'); if(el){ el.value=''; ui.visitSearch=''; el.focus(); renderVisits(); } });
  document.getElementById('visitSearch').addEventListener('input', e=>{ ui.visitSearch = e.target.value; renderVisits(); });
  document.getElementById('visitStatusPills').addEventListener('click', e=>{
    const p = e.target.closest('.pill'); if(!p) return;
    ui.visitFilter = p.dataset.st;
    document.querySelectorAll('#visitStatusPills .pill').forEach(x=>x.classList.toggle('active', x===p));
    renderKPIs();
    renderVisits();
  });

  document.getElementById('kpiGrid').addEventListener('click', e=>{
    const toggleBtn = e.target.closest('#btnToggleKpiDrawer');
    if(toggleBtn){
      ui.kpiExpanded = !ui.kpiExpanded;
      lsSet('aahl_lis_kpi_expanded', ui.kpiExpanded ? '1' : '0');
      renderKPIs();
      return;
    }
    const eyeBtn = e.target.closest('#btnToggleMoney');
    if(eyeBtn){
      ui.hideMoney = !ui.hideMoney;
      lsSet('aahl_lis_hide_money', ui.hideMoney ? '1' : '0');
      renderKPIs();
      return;
    }
    const fBtn = e.target.closest('[data-kpi-filter]');
    if(fBtn){
      setVisitFilter(fBtn.dataset.kpiFilter);
      return;
    }
    const gBtn = e.target.closest('[data-kpi-goto]');
    if(gBtn){
      switchView(gBtn.dataset.kpiGoto);
      return;
    }
  });

  // Global delegated actions
  document.addEventListener('click', e=>{
    const closeBtn = e.target.closest('[data-close-modal]');
    if(closeBtn){ closeModal(closeBtn.dataset.closeModal); return; }

    const actBtn = e.target.closest('[data-action]');
    if(actBtn){
      const act = actBtn.dataset.action, id = actBtn.dataset.id, pid = actBtn.dataset.pid;
      if(act==='open-bench'){ ui.benchVisitId = id; switchView('bench'); }
      else if(act==='open-report'){ closeModal('historyModal'); openReportModal(id); }
      else if(act==='open-receipt'){ openReceiptModal(id); }
    else if(act==='open-label'){ openLabelModal(id); }
    else if(act==='toggle-received'){
      const v = state.visits.find(x=>x.id===id);
      if(v){
        v.sampleReceived = !v.sampleReceived;
        v.receivedAt = v.sampleReceived ? new Date().toISOString() : null;
        saveState(); renderAll();
        toast(v.sampleReceived ? `Sample received for ${v.id}` : `Marked ${v.id} as awaiting sample`, v.sampleReceived?'ok':'');
      }
    }
      else if(act==='open-history'){ openHistoryModal(pid); }
      else if(act==='edit-visit'){ openEditVisitModal(id); }
      else if(act==='delete-visit'){ deleteVisitCompletely(id, false); }
      else if(act==='quick-approve'){
        const v = state.visits.find(x=>x.id===id);
        if(v) approveVisitSafely(v, 'Quick Approved');
      }
      else if(act==='pay-due'){
        const v = state.visits.find(x=>x.id===id);
        if(v){
          const fullNet = Number(v.net ?? v.netTotal ?? v.total ?? 0);
          v.net = fullNet;
          v.netTotal = fullNet;
          v.paid = fullNet;
          v.paidAt = new Date().toISOString();
          v.updatedAt = new Date().toISOString();
          saveState();
          renderAll();
          if(typeof window.rhRefreshLab2Lab === 'function') try{ window.rhRefreshLab2Lab(); }catch(_){}
          toast(`✅ تم تسديد الحساب بالكامل للحالة ${v.id} ومزامنة Lab-to-Lab`, 'ok');
        }
      }
      else if(act==='new-visit-for'){
        const p = state.patients.find(x=>x.id===pid);
        if(p){
          resetRegForm();
          ui.regPatientId = p.id;
          document.getElementById('regName').value = p.name;
          document.getElementById('regAge').value = p.age;
          document.getElementById('regAgeUnit').value = p.ageUnit;
          document.getElementById('regSex').value = p.sex;
          document.getElementById('regPhone').value = p.phone||'';
          document.getElementById('regPatientIdView').value = p.id;
          switchView('register');
        }
      }
      return;
    }

    const bBtn = e.target.closest('[data-bundle]');
    if(bBtn){
      const b = BUNDLES.find(x=>x.id===bBtn.dataset.bundle);
      if(b){
        const allOn = b.codes.every(c=>ui.selectedCodes.has(c));
        if(allOn){ b.codes.forEach(c=>ui.selectedCodes.delete(c)); ui.selectedBundles.delete(b.id); }
        else{ b.codes.forEach(c=>ui.selectedCodes.add(c)); ui.selectedBundles.add(b.id); }
        renderBundlesAndCatalogPicker();
      }
      return;
    }

    const pickRow = e.target.closest('[data-pick-code]');
    if(pickRow){
      const c = pickRow.dataset.pickCode;
      if(ui.selectedCodes.has(c)){
        ui.selectedCodes.delete(c);
      }else{
        const tObj = getCatalogMap()[c];
        if(tObj && Array.isArray(tObj.requires)){
          tObj.requires.forEach(reqCode => ui.selectedCodes.add(reqCode));
        }
        ui.selectedCodes.add(c);
        if(c === 'PT'){ ui.selectedCodes.add('PTCON'); ui.selectedCodes.add('INR'); }
        if(c === 'HBA1C'){ ui.selectedCodes.add('EAG'); }
      }
      renderBundlesAndCatalogPicker();
      renderSelectedTestChips();
      return;
    }

    const qBtn = e.target.closest('[data-bench-select]');
    if(qBtn){ ui.benchVisitId = qBtn.dataset.benchSelect; renderBench(); return; }

    // Inline test name / normal range edit button inside Lab Bench
    const inlBtn = e.target.closest('[data-inline-edit]');
    if(inlBtn && ui.benchVisitId){
      openInlineRangeModal(ui.benchVisitId, inlBtn.dataset.inlineEdit);
      return;
    }

        const delTestBtn = e.target.closest('[data-del-test]');
    if(delTestBtn && ui.benchVisitId){
      const code = delTestBtn.getAttribute('data-del-test');
      const v = state.visits.find(x => x.id === ui.benchVisitId);
      if(v && code){
        v.tests = (v.tests || []).filter(c => c !== code);
        if(v.results){
          delete v.results[code];
          delete v.results[code + '__num'];
        }
        if(v.microReports) delete v.microReports[code];
        if(v.customOverrides) delete v.customOverrides[code];
        if(v.reportLayout){
          if(Array.isArray(v.reportLayout.order)) v.reportLayout.order = v.reportLayout.order.filter(k => k !== code);
          if(v.reportLayout.pages) delete v.reportLayout.pages[code];
        }
        // Recalculate visit total cleanly
        const catMap = getCatalogMap();
        const partner = v.partnerId ? (state.partners || []).find(p => p.id === v.partnerId) : null;
        let newSub = 0;
        (v.tests || []).forEach(c => {
          const pPrice = (partner && partner.prices && partner.prices[c] !== undefined) ? Number(partner.prices[c]) : null;
          const rPrice = (catMap[c] && catMap[c].price !== undefined) ? Number(catMap[c].price) : 0;
          newSub += (pPrice !== null && Number.isFinite(pPrice)) ? pPrice : rPrice;
        });
        const disc = Number(v.discount || 0);
        v.subtotal = newSub;
        v.total = Math.max(0, newSub - disc);
        runAutoFormulas(v);
        saveState();
        renderBench();
        if(typeof renderVisits === 'function') renderVisits();
        if(typeof rhRenderVisits === 'function') rhRenderVisits();
        const tName = (catMap[code] && catMap[code].name) ? catMap[code].name : code;
        toast(`تم حذف «${tName}» من الزيارة`, 'ok');
      }
      return;
    }
    const fnBtn = e.target.closest('[data-fill-normal]');
    if(fnBtn){
      const visit = state.visits.find(v=>v.id===ui.benchVisitId);
      const t = state.catalog.find(x=>x.code===fnBtn.dataset.fillNormal);
      if(visit && t && t.fields){
        const obj = {};
        t.fields.forEach(f=>obj[f.k]=f.def);
        visit.results[t.code] = obj;
        if(visit.status==='pending') visit.status='review';
        visit.updatedAt = new Date().toISOString();
        saveState(); renderBench(); toast(`${t.name} filled with normal defaults`, 'ok');
      }
      return;
    }

    // Auto-generate department clinical note
    const anBtn = e.target.closest('[data-auto-note]');
    if(anBtn && ui.benchVisitId){
      const visit = state.visits.find(v=>v.id===ui.benchVisitId);
      const dept = anBtn.dataset.autoNote;
      if(visit){
        if(!visit.deptNotes) visit.deptNotes = {};
        visit.deptNotes[dept] = generateAutoDeptNote(visit, dept);
        visit.updatedAt = new Date().toISOString();
        saveState();
        renderBench();
        scheduleBenchLivePreview();
        toast('Clinical note generated for ' + dept, 'ok');
      }
      return;
    }

    // 1-Click All Negative / Normal for entire department (#5)
    const deptNormBtn = e.target.closest('[data-fill-dept-normal]');
    if(deptNormBtn && ui.benchVisitId){
      const visit = state.visits.find(v=>v.id===ui.benchVisitId);
      if(visit) fillDepartmentNormalTests(visit, deptNormBtn.dataset.fillDeptNormal);
      return;
    }

    // Quick Clinical Note Snippets / Macros (#7)
    const snipBtn = e.target.closest('[data-note-snippet]');
    if(snipBtn && ui.benchVisitId){
      const visit = state.visits.find(v=>v.id===ui.benchVisitId);
      const dept = snipBtn.dataset.snippetDept;
      const snippet = snipBtn.dataset.noteSnippet || '';
      if(visit && dept && snippet){
        if(!visit.deptNotes) visit.deptNotes = {};
        const cur = String(visit.deptNotes[dept] || '').trim();
        if(!cur.includes(snippet)){
          visit.deptNotes[dept] = cur ? (cur + '\n' + snippet) : snippet;
          visit.updatedAt = new Date().toISOString();
          saveState();
          const ta = document.querySelector(`#benchWorkspace textarea[data-dept-note="${CSS.escape(dept)}"]`);
          if(ta) ta.value = visit.deptNotes[dept];
          scheduleBenchLivePreview();
          toast(tUI('Snippet added to clinical notes', '✅ تمت إضافة الجملة للملاحظات'), 'ok');
        }else{
          toast(tUI('Snippet already included', 'الجملة مضافة بالفعل'), 'warn');
        }
      }
      return;
    }

    const addSnipBtn = e.target.closest('[data-add-snippet]');
    if(addSnipBtn){
      const typed = window.prompt(tUI('Enter a recurring clinical note macro to save:', 'اكتب الجملة الطبية المتكررة لحفظها كاختصار دائم:'));
      if(typed && typed.trim()){
        if(!state.settings) state.settings = {};
        if(!Array.isArray(state.settings.customNoteSnippets)) state.settings.customNoteSnippets = [];
        const clean = typed.trim();
        if(!state.settings.customNoteSnippets.includes(clean)){
          state.settings.customNoteSnippets.push(clean);
          saveState();
          renderBench();
          toast(tUI('Custom note macro saved!', '✅ تم حفظ الجملة المخصصة'), 'ok');
        }
      }
      return;
    }

    const delSnipBtn = e.target.closest('[data-del-snippet-idx]');
    if(delSnipBtn){
      const idx = Number(delSnipBtn.dataset.delSnippetIdx);
      if(state.settings && Array.isArray(state.settings.customNoteSnippets) && idx >= 0 && idx < state.settings.customNoteSnippets.length){
        state.settings.customNoteSnippets.splice(idx, 1);
        saveState();
        renderBench();
        toast(tUI('Custom macro removed', 'تم حذف الجملة المخصصة'), 'ok');
      }
      return;
    }

    // Bench header buttons
    if(e.target.id==='benchAddTestBtn' && ui.benchVisitId){
      document.getElementById('avtSearch').value = '';
      renderAddVisitTestList();
      openModal('addVisitTestModal');
      return;
    }
    if(e.target.id==='benchSaveDraftBtn'){
      const v = state.visits.find(x=>x.id===ui.benchVisitId);
      if(v){ v.status='review'; v.updatedAt = new Date().toISOString(); saveState(); renderAll(); toast('Saved as In Doctor Review', 'ok'); }
    }
    if(e.target.id==='benchApproveBtn'){
      const v = state.visits.find(x=>x.id===ui.benchVisitId);
      if(v){
        const chk = validateClinicalLogic(v);
        if(chk.errors.length){
          updateBenchLogicGuard(v);
          toast(`⛔ Cannot Approve: ${chk.errors[0].msg}`, 'err');
          const box = document.getElementById('benchLogicAlert');
          if(box) box.scrollIntoView({behavior:'smooth', block:'center'});
          return;
        }
        approveVisitSafely(v, 'Bench Approved');
      }
    }
    if(e.target.id==='benchPrintBtn' && ui.benchVisitId){ setCleanPreviewMode(false); openReportModal(ui.benchVisitId); }
    if(e.target.id==='toggleQuickPasteBtn'){
      const d = document.getElementById('quickPasteDrawer');
      if(d){ d.classList.toggle('open'); const ta = document.getElementById('quickPasteInput'); if(d.classList.contains('open') && ta) ta.focus(); }
      return;
    }
    if(e.target.closest('#analyzerUploadBtn')){
      document.getElementById('analyzerFileInput')?.click();
      return;
    }
    if(e.target.closest('#previewAnalyzerBtn') && ui.benchVisitId){
      const ta = document.getElementById('quickPasteInput');
      renderAnalyzerPreview(ui.benchVisitId, ta ? ta.value : '');
      return;
    }
    if(e.target.closest('#confirmAnalyzerCommitBtn') && ui.benchVisitId){
      const ta = document.getElementById('quickPasteInput');
      const n = applyQuickPaste(ui.benchVisitId, ta ? ta.value : '', true);
      if(n > 0) toast(`✅ تم حفظ ${n} تحليل + حساب المعادلات التلقائية بنجاح!`, 'ok');
      return;
    }
    if(e.target.closest('#applyQuickPasteBtn') && ui.benchVisitId){
      const ta = document.getElementById('quickPasteInput');
      const n = applyQuickPaste(ui.benchVisitId, ta ? ta.value : '', false);
      if(n > 0) toast(`✅ تم تعبئة ${n} تحليل + حساب المعادلات التلقائية!`, 'ok');
      else if(n === 0) toast('لم يتم العثور على تحاليل مطابقة في هذه الزيارة', 'err');
      return;
    }
    const rmTestBtn = e.target.closest('[data-ev-rm]');
    if(rmTestBtn && editingVisitId){
      const v = state.visits.find(x=>x.id===editingVisitId);
      if(v && v.tests.length > 1){
        v.tests = v.tests.filter(c=>c!==rmTestBtn.dataset.evRm);
        delete v.reportLayout;
        renderEditVisitTests(v);
        syncEditVisitPartnerUI(v);
        renderEditVisitAddResults();
      }else{
        toast('A visit must keep at least 1 test', 'err');
      }
      return;
    }
    const addSingleBtn = e.target.closest('[data-ev-add-code]');
    if(addSingleBtn && editingVisitId){
      const v = state.visits.find(x=>x.id===editingVisitId);
      const code = addSingleBtn.dataset.evAddCode;
      if(v && code){
        if(!v.tests.includes(code)){
          v.tests.push(code);
          delete v.reportLayout;
          renderEditVisitTests(v);
          syncEditVisitPartnerUI(v);
          renderEditVisitAddResults();
          const t = getCatalogMap()[code];
          toast(`✅ تمت إضافة ${t ? t.name : code} للزيارة`, 'ok');
        }else{
          toast('التحليل مضاف بالفعل في هذه الزيارة', 'info');
        }
      }
      return;
    }
    const addBundleBtn = e.target.closest('[data-ev-add-bundle]');
    if(addBundleBtn && editingVisitId){
      const v = state.visits.find(x=>x.id===editingVisitId);
      const b = (typeof BUNDLES !== 'undefined' ? BUNDLES : []).find(x=>x.id===addBundleBtn.dataset.evAddBundle);
      if(v && b){
        let added = 0;
        (b.codes || []).forEach(c=>{
          if(!v.tests.includes(c)){ v.tests.push(c); added++; }
        });
        if(added > 0){
          delete v.reportLayout;
          renderEditVisitTests(v);
          syncEditVisitPartnerUI(v);
          renderEditVisitAddResults();
          toast(`✅ تمت إضافة مجموعة ${b.name} (${added} تحليل)`, 'ok');
        }else{
          toast(`كل تحاليل ${b.name} مضافة بالفعل`, 'info');
        }
      }
      return;
    }

    // Add catalog test into active visit
    const avtRow = e.target.closest('[data-avt-code]');
    if(avtRow && ui.benchVisitId){
      const visit = state.visits.find(v=>v.id===ui.benchVisitId);
      const c = avtRow.dataset.avtCode;
      if(visit){
        if(!visit.tests.includes(c)){
          visit.tests.push(c);
          const t = state.catalog.find(x=>x.code===c);
          if(t && t.price){ visit.subtotal += Number(t.price); visit.net += Number(t.price); }
          saveState(); renderAll(); renderAddVisitTestList();
          toast(`Added ${c} to visit ${visit.id}`, 'ok');
        }else{
          toast(`${c} is already in this visit`, '');
        }
      }
      return;
    }

    // Report Layout & Order Designer (Design 3 + ↑/↓ Reorder)
    if(e.target.id==='rlToggleBtn'){
      rlPanelOpen = !rlPanelOpen;
      const pan = document.getElementById('rlPanel');
      if(pan) pan.classList.toggle('open', rlPanelOpen);
      e.target.textContent = rlPanelOpen ? 'Hide Organizer ▲' : 'Customize Pages & Order ▾';
      return;
    }
    if(e.target.id==='rlMergeAllBtn' && ui.activeReportVisitId){
      const v = state.visits.find(x=>x.id===ui.activeReportVisitId);
      if(v){
        const units = ensureReportLayout(v);
        units.forEach(u=>v.reportLayout.pages[u.key]=1);
        saveState(); openReportModal(v.id, true);
        toast('Merged all tests into 1 page', 'ok');
      }
      return;
    }
    if(e.target.closest('#rlSmartAutoBtn') && ui.activeReportVisitId){
      const v = state.visits.find(x=>x.id===ui.activeReportVisitId);
      if(v){
        delete v.reportLayout;
        const units = getVisitReportUnits(v);
        v.reportLayout = { order: units.map(u=>u.key), pages: {} };
        units.forEach(u => { v.reportLayout.pages[u.key] = u.page; });
        const totalP = new Set(units.map(u=>u.page)).size;
        saveState(); openReportModal(v.id, true);
        toast(`✨ تم ترتيب كل مجموعة تحاليل في ورقة مستقلة (${totalP} ورقة A4)`, 'ok');
      }
      return;
    }
    if(e.target.closest('#rlSmartCompactBtn') && ui.activeReportVisitId){
      const v = state.visits.find(x=>x.id===ui.activeReportVisitId);
      if(v){
        delete v.reportLayout;
        const baseUnits = getVisitReportUnits(v);
        const smart = computeSmartPrintLayout(baseUnits, v, getCatalogMap(), state.settings.maxTestsPerPage || 14, 'compact');
        v.reportLayout = { order: smart.order, pages: smart.pages };
        const totalP = new Set(Object.values(smart.pages)).size;
        saveState(); openReportModal(v.id, true);
        toast(`📦 تم الدمج الذكي على ${totalP} ورقة A4 (${state.settings.maxTestsPerPage||14} تحليل/ورقة)`, 'ok');
      }
      return;
    }
    if(e.target.id==='rlHideEmptyBtn' && ui.activeReportVisitId){
      state.settings.hideEmptyOnReport = !state.settings.hideEmptyOnReport;
      const v = state.visits.find(x=>x.id===ui.activeReportVisitId);
      if(v) delete v.reportLayout;
      saveState(); openReportModal(ui.activeReportVisitId, true);
      toast(state.settings.hideEmptyOnReport ? '✅ تم إخفاء التحاليل الفارغة من الطباعة' : 'تم إظهار جميع التحاليل في الطباعة', 'ok');
      return;
    }
    if(e.target.id==='rlAutoDeptBtn' && ui.activeReportVisitId){
      const v = state.visits.find(x=>x.id===ui.activeReportVisitId);
      if(v){
        const map = getCatalogMap();
        const units = ensureReportLayout(v);
        const deptP = {}; let np = 1;
        units.forEach(u => { if(!deptP[u.dept]) deptP[u.dept] = np++; v.reportLayout.pages[u.key] = deptP[u.dept]; });
        saveState(); openReportModal(v.id, true);
        toast('تم تقسيم الورق حسب القسم', 'ok');
      }
      return;
    }
    const moveBtn = e.target.closest('[data-rl-move]');
    if(moveBtn && ui.activeReportVisitId){
      e.stopPropagation();
      const v = state.visits.find(x=>x.id===ui.activeReportVisitId);
      if(v){
        ensureReportLayout(v);
        const idx = Number(moveBtn.dataset.rlIdx);
        const dir = Number(moveBtn.dataset.rlMove);
        const arr = v.reportLayout.order;
        const swap = idx + dir;
        if(swap >= 0 && swap < arr.length){
          const tmp = arr[idx]; arr[idx] = arr[swap]; arr[swap] = tmp;
          saveState(); openReportModal(v.id, true);
        }
      }
      return;
    }
    const assignBtn = e.target.closest('[data-rl-assign]');
    if(assignBtn && ui.activeReportVisitId){
      const pNum = Number(assignBtn.dataset.rlAssign);
      if(rlSelectedKeys.size === 0){
        toast('Select one or more tests with checkboxes first', 'err');
        return;
      }
      const v = state.visits.find(x=>x.id===ui.activeReportVisitId);
      if(v){
        ensureReportLayout(v);
        rlSelectedKeys.forEach(k=>v.reportLayout.pages[k]=pNum);
        rlSelectedKeys.clear();
        saveState(); openReportModal(v.id, true);
        toast(`Moved selected test(s) to Page ${pNum}`, 'ok');
      }
      return;
    }
    const togItem = e.target.closest('[data-rl-toggle]');
    if(togItem){
      const k = togItem.dataset.rlToggle;
      if(rlSelectedKeys.has(k)) rlSelectedKeys.delete(k);
      else rlSelectedKeys.add(k);
      togItem.classList.toggle('sel', rlSelectedKeys.has(k));
      const cb = togItem.querySelector('input[type="checkbox"]');
      if(cb) cb.checked = rlSelectedKeys.has(k);
      const cntEl = document.getElementById('rlSelCount');
      if(cntEl) cntEl.textContent = rlSelectedKeys.size;
      return;
    }

    const etBtn = e.target.closest('[data-edit-test]');
    if(etBtn){ openTestEditModal(etBtn.dataset.editTest, null); }
  });

  // Inline Dual-Scope Save Buttons
  document.getElementById('irSaveLocalBtn').addEventListener('click', ()=>{
    if(!ui.inlineEdit) return;
    const {visitId, code} = ui.inlineEdit;
    const visit = state.visits.find(v=>v.id===visitId);
    if(!visit) return;
    if(!visit.customOverrides) visit.customOverrides = {};
    const name = document.getElementById('irName').value.trim();
    const unit = document.getElementById('irUnit').value.trim();
    const refArr = parseRangeStr(document.getElementById('irRangeMinMax').value);
    const refText = document.getElementById('irRangeText').value.trim();
    const rawOpts = (document.getElementById('irOptions')?.value || '').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    visit.customOverrides[code] = { name, unit, ref: refArr, refText, options: rawOpts.length ? rawOpts : undefined };
    visit.updatedAt = new Date().toISOString();
    saveState();
    closeModal('inlineRangeModal');
    renderBench();
    toast(`Updated "${name||code}" for THIS result only`, 'ok');
  });

  document.getElementById('irSaveGlobalBtn').addEventListener('click', ()=>{
    if(!ui.inlineEdit) return;
    const {visitId, code, refKey} = ui.inlineEdit;
    const test = state.catalog.find(t=>t.code===code);
    const visit = state.visits.find(v=>v.id===visitId);
    if(!test) return;
    const name = document.getElementById('irName').value.trim();
    const unit = document.getElementById('irUnit').value.trim();
    const refText = document.getElementById('irRangeText').value.trim();
    if(name) test.name = name;
    test.unit = unit;
    test.normalText = refText || '';
    const rawOptsGlob = (document.getElementById('irOptions')?.value || '').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    if(test.type !== 'numeric' && rawOptsGlob.length){
      test.options = rawOptsGlob;
      test.normal = rawOptsGlob[0];
    }
    if(test.type==='numeric'){
      if(!test.ref) test.ref = {};
      const mR = parseRangeStr(document.getElementById('irGlobM').value);
      const fR = parseRangeStr(document.getElementById('irGlobF').value);
      const cR = parseRangeStr(document.getElementById('irGlobC').value);
      const curR = parseRangeStr(document.getElementById('irRangeMinMax').value);
      if(mR) test.ref.M = mR;
      if(fR) test.ref.F = fR;
      if(cR) test.ref.C = cR;
      // If user edited the main box directly, sync it to the active patient's sex/age slot too
      if(curR) test.ref[refKey] = curR;
    }else{
      if(refText) test.normal = refText;
    }
    if(visit && visit.customOverrides && visit.customOverrides[code]){
      delete visit.customOverrides[code];
    }
    saveState();
    closeModal('inlineRangeModal');
    renderAll();
    toast(`Saved "${test.name}" globally for all future tests`, 'ok');
  });

  document.getElementById('irResetOverrideBtn').addEventListener('click', ()=>{
    if(!ui.inlineEdit) return;
    const visit = state.visits.find(v=>v.id===ui.inlineEdit.visitId);
    if(visit && visit.customOverrides){
      delete visit.customOverrides[ui.inlineEdit.code];
      saveState();
      closeModal('inlineRangeModal');
      renderBench();
      toast('Reset to global catalog range', 'ok');
    }
  });

  document.getElementById('avtSearch').addEventListener('input', renderAddVisitTestList);
  document.getElementById('avtCreateNewBtn').addEventListener('click', ()=>{
    closeModal('addVisitTestModal');
    openTestEditModal(null, ui.benchVisitId);
  });

  // Registration inputs
  document.getElementById('regName').addEventListener('input', e=>{
    const q = e.target.value.trim().toLowerCase();
    const box = document.getElementById('patientSuggest');
    if(!q){ ui.regPatientId=null; document.getElementById('regPatientIdView').value=''; box.style.display='none'; return; }
    const hits = state.patients.filter(p=>p.name.toLowerCase().includes(q) || (p.phone||'').includes(q)).slice(0,5);
    if(!hits.length){ box.style.display='none'; return; }
    box.innerHTML = hits.map(p=>`
      <div class="suggest-item" data-pick-patient="${p.id}">
        <span><strong dir="auto">${esc(p.name)}</strong> (${p.age}${p.ageUnit[0]}, ${p.sex})</span>
        <span class="chip chip-teal">${esc(p.id)}</span>
      </div>
    `).join('');
    box.style.display = 'block';
  });
  document.getElementById('patientSuggest').addEventListener('click', e=>{
    const item = e.target.closest('[data-pick-patient]'); if(!item) return;
    const p = state.patients.find(x=>x.id===item.dataset.pickPatient); if(!p) return;
    ui.regPatientId = p.id;
    document.getElementById('regName').value = p.name;
    document.getElementById('regAge').value = p.age;
    document.getElementById('regAgeUnit').value = p.ageUnit;
    document.getElementById('regSex').value = p.sex;
    document.getElementById('regPhone').value = p.phone||'';
    document.getElementById('regPatientIdView').value = p.id;
    document.getElementById('patientSuggest').style.display = 'none';
  });
  /* ==================== SMART TEST TYPEAHEAD (1-LETTER INSTANT + ENTER TO ADD) ==================== */
  const SMART_TEST_ALIASES = {
    CBC: 'صورة دم كاملة سي بي سي انيميا',
    URINE: 'بول تحليل بول يورن',
    STOOL: 'براز تحليل براز ستول',
    SEMEN: 'سائل منوي مني خصوبة',
    VDRL: 'زهري زهرى في دي ار ال syphilis',
    RPR: 'زهري syphilis',
    TPHA: 'زهري syphilis',
    HBSAG: 'فيروس بي التهاب كبدي ب',
    HCV: 'فيروس سي التهاب كبدي ج',
    HIV: 'ايدز اتش اي في نقص مناعة',
    PCR_HCV: 'بي سي ار فيروس سي',
    PCR_HBV: 'بي سي ار فيروس بي',
    TSH: 'غدة درقية تي اس اتش',
    THY: 'غدة درقية وظائف غدة',
    LFT: 'وظائف كبد كبد',
    KFT: 'وظائف كلى كلي كلى',
    LIPID: 'دهون كوليسترول ثلاثية',
    FBS: 'سكر صائم صايم',
    PPBS: 'سكر فاطر بعد الاكل',
    RBS: 'سكر عشوائي',
    HBA1C: 'سكر تراكمي تراكمى',
    VITD: 'فيتامين د دال',
    B12: 'فيتامين ب 12',
    FERR: 'مخزون حديد فيريتين',
    FE: 'حديد في الدم',
    CA: 'كالسيوم كلي',
    CAION: 'كالسيوم متأين',
    URIC: 'نقرس يوريك اسيد املاح',
    BHCG: 'حمل رقمي بيتا',
    PREG_U: 'اختبار حمل بول',
    PREG_S: 'اختبار حمل دم',
    HPYL: 'جرثومة معدة براز هيليكوباكتر',
    HPYL_AB: 'جرثومة معدة دم',
    RF: 'روماتويد معامل روماتويد',
    ASOT: 'ميكروب سبحي اسوت',
    CRP: 'التهاب سي ار بي',
    ESR1: 'سرعة ترسيب',
    ABO: 'فصيلة دم',
    PT: 'سيولة بروثرومبين',
    DDIM: 'دي دايمر جلطة تجلط',
    UCULT: 'مزرعة بول',
    SPCULT: 'مزرعة بلغم',
    SCULT: 'مزرعة براز',
    BCULT: 'مزرعة دم',
    PCULT: 'مزرعة صديد',
    ZNSTAIN: 'صبغة درن سل zn afb',
    GRAMST: 'صبغة جرام',
    ACR: 'زلال بول كرياتينين ميكروالبيومين',
    CALPROT: 'كالبروتكتين التهاب قولون',
    DRUG_SCR: 'مخدرات تحليل مخدرات',
    CANNABIS: 'حشيش مخدرات',
    TRAMADOL: 'ترامادول مخدرات'
  };
  let smartSuggestItems = [];
  let smartSuggestIdx = 0;

  function renderSelectedTestChips(){
    const wrap = document.getElementById('selectedTestsChips');
    if(!wrap) return;
    const map = getCatalogMap();
    const cbcB = BUNDLES.find(b => b.id === 'CBC');
    const cbcSet = new Set(cbcB ? cbcB.codes : []);
    const hasFullCbc = cbcB && cbcB.codes.every(c => ui.selectedCodes.has(c));
    const chips = [];
    if(hasFullCbc){
      chips.push(`<span style="display:inline-flex;align-items:center;gap:6px;background:rgba(14,159,142,.14);color:var(--teal-dark,#0f766e);border:1px solid rgba(14,159,142,.35);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700">🩸 CBC (16) <button type="button" data-rm-bundle="CBC" style="border:none;background:none;color:inherit;cursor:pointer;font-weight:900;padding:0;line-height:1">×</button></span>`);
    }
    Array.from(ui.selectedCodes).forEach(code => {
      if(hasFullCbc && cbcSet.has(code)) return;
      const t = map[code];
      if(!t) return;
      chips.push(`<span style="display:inline-flex;align-items:center;gap:6px;background:rgba(15,35,66,.08);color:var(--navy,#0f2342);border:1px solid rgba(15,35,66,.18);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700">${esc(t.code)} <span style="font-weight:500;opacity:.8">${esc(t.name.split('(')[0].trim().slice(0,22))}</span> <button type="button" data-rm-code="${esc(code)}" style="border:none;background:none;color:#dc2626;cursor:pointer;font-weight:900;padding:0;line-height:1">×</button></span>`);
    });
    wrap.innerHTML = chips.join('');
  }

  document.getElementById('selectedTestsChips')?.addEventListener('click', e => {
    const rb = e.target.closest('[data-rm-bundle]');
    if(rb){
      const b = BUNDLES.find(x => x.id === rb.dataset.rmBundle);
      if(b){ b.codes.forEach(c => ui.selectedCodes.delete(c)); ui.selectedBundles.delete(b.id); }
      renderBundlesAndCatalogPicker();
      renderSelectedTestChips();
      return;
    }
    const rc = e.target.closest('[data-rm-code]');
    if(rc){
      ui.selectedCodes.delete(rc.dataset.rmCode);
      renderBundlesAndCatalogPicker();
      renderSelectedTestChips();
    }
  });

  function buildSmartSuggestions(rawQ){
    const q = (rawQ || '').trim().toLowerCase();
    if(!q) return [];
    const dept = document.getElementById('catPickDept')?.value || 'ALL';
    const scored = [];

    // 1. Score Bundles / Profiles (including CBC, Lipid Profile, LFT, KFT, etc.)
    (BUNDLES || []).filter(b => !isBundleDisabledForPartner(b.id)).forEach(b => {
      const alias = (SMART_TEST_ALIASES[b.id] || '').toLowerCase();
      const idL = b.id.toLowerCase();
      const nameL = (b.name || '').toLowerCase();
      const subL = (b.sub || '').toLowerCase();
      let score = 0;
      if(idL === q || nameL === q) score = 120;
      else if(idL.startsWith(q) || nameL.startsWith(q)) score = 95;
      else if(alias.includes(q)) score = 88;
      else if(nameL.includes(q) || subL.includes(q)) score = 60;
      if(score > 0){
        const picked = b.codes.every(c => ui.selectedCodes.has(c));
        scored.push({
          kind: 'bundle',
          id: b.id,
          label: `📦 ${b.name} (${b.id})`,
          sub: b.sub || '',
          price: getEffectiveBundlePrice(b),
          picked,
          score
        });
      }
    });

    // 2. Score Individual Catalog Tests (Hide scattered CBC sub-parameters; keep only CBC panel, HB, PLT, WBC/TLC)
    const CBC_HIDDEN_SUBS = new Set(['RBC','HCT','MCV','MCH','MCHC','RDW','MPV','NEUT','LYMPH','MONO','EOS','BASO','NRBC','MENTZ']);
    const cbcB = BUNDLES.find(b => b.id === 'CBC');
    const cbcSet = new Set(cbcB ? cbcB.codes : []);
    (state.catalog || []).forEach(t => {
      if(dept !== 'ALL' && t.dept !== dept) return;
      if(CBC_HIDDEN_SUBS.has(t.code)) return;
      const alias = ((SMART_TEST_ALIASES[t.code] || '') + (t.code === 'WBC' ? ' tlc total leucocytic count' : '')).toLowerCase();
      const codeL = (t.code || '').toLowerCase();
      const nameL = (t.name || '').toLowerCase();
      const deptL = (t.dept || '').toLowerCase();
      let score = 0;
      if(codeL === q || nameL === q) score = 115;
      else if(codeL.startsWith(q)) score = 92;
      else if(nameL.startsWith(q)) score = 86;
      else if(alias.includes(q)) score = 82;
      else if(nameL.includes(q) || codeL.includes(q)) score = 55;
      else if(deptL.includes(q)) score = 30;
      if(score > 0){
        if(cbcSet.has(t.code) && q.length < 2) score -= 25;
        scored.push({
          kind: 'test',
          code: t.code,
          label: `${t.name}`,
          codeTag: t.code,
          sub: t.dept || '',
          price: getEffectiveTestPrice(t),
          picked: ui.selectedCodes.has(t.code),
          score
        });
      }
    });

    scored.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
    return scored.slice(0, 10);
  }

  function renderSmartSuggestDropdown(){
    const box = document.getElementById('catSmartSuggest');
    const inp = document.getElementById('catPickSearch');
    if(!box || !inp) return;
    smartSuggestItems = buildSmartSuggestions(inp.value);
    if(!smartSuggestItems.length){
      box.style.display = 'none';
      box.innerHTML = '';
      return;
    }
    if(smartSuggestIdx >= smartSuggestItems.length) smartSuggestIdx = 0;
    if(smartSuggestIdx < 0) smartSuggestIdx = smartSuggestItems.length - 1;
    box.innerHTML = smartSuggestItems.map((it, i) => {
      const active = i === smartSuggestIdx;
      return `<div data-smart-idx="${i}" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 12px;cursor:pointer;border-bottom:1px solid rgba(148,163,184,.15);background:${active ? 'rgba(14,159,142,.14)' : 'transparent'}">
        <div style="min-width:0">
          <div style="font-weight:800;font-size:13px;color:var(--navy,#0f2342)">${esc(it.label)} ${it.codeTag ? `<span style="font-size:11px;color:var(--muted);font-family:monospace">(${esc(it.codeTag)})</span>` : ''} ${it.picked ? '<span style="font-size:10.5px;background:#dcfce7;color:#15803d;padding:1px 6px;border-radius:999px;margin-right:4px">✓ مضاف</span>' : ''}</div>
          <div style="font-size:11px;color:var(--muted)">${esc(it.sub)} ${active ? ' · <b style="color:#0e9f8e">Enter للإضافة</b>' : ''}</div>
        </div>
        <strong style="font-size:12.5px;color:var(--teal-dark,#0f766e);white-space:nowrap">${it.price ? it.price + ' EGP' : 'Panel'}</strong>
      </div>`;
    }).join('');
    box.style.display = 'block';
  }

  function applySmartSuggestItem(item){
    if(!item) return;
    if(item.kind === 'bundle'){
      const b = BUNDLES.find(x => x.id === item.id);
      if(b){
        b.codes.forEach(c => ui.selectedCodes.add(c));
        ui.selectedBundles.add(b.id);
      }
      if(typeof toast === 'function') toast(`تمت إضافة باقة: ${item.id}`);
    }else{
      const tObj = getCatalogMap()[item.code];
      if(tObj && Array.isArray(tObj.requires)){
        tObj.requires.forEach(reqCode => ui.selectedCodes.add(reqCode));
      }
      ui.selectedCodes.add(item.code);
      if(item.code === 'PT'){ ui.selectedCodes.add('PTCON'); ui.selectedCodes.add('INR'); }
      if(item.code === 'HBA1C'){ ui.selectedCodes.add('EAG'); }
      if(typeof toast === 'function') toast(`تمت إضافة: ${item.label}`);
    }
    const inp = document.getElementById('catPickSearch');
    if(inp){ inp.value = ''; inp.focus(); }
    const box = document.getElementById('catSmartSuggest');
    if(box) box.style.display = 'none';
    smartSuggestItems = [];
    smartSuggestIdx = 0;
    renderBundlesAndCatalogPicker();
    renderSelectedTestChips();
  }

  const _catSearchEl = document.getElementById('catPickSearch');
  _catSearchEl.addEventListener('input', () => {
    smartSuggestIdx = 0;
    renderBundlesAndCatalogPicker();
    renderSmartSuggestDropdown();
  });
  _catSearchEl.addEventListener('keydown', e => {
    if(!smartSuggestItems.length && _catSearchEl.value.trim()){
      smartSuggestItems = buildSmartSuggestions(_catSearchEl.value);
    }
    if(e.key === 'ArrowDown'){
      if(!smartSuggestItems.length) return;
      e.preventDefault();
      smartSuggestIdx = (smartSuggestIdx + 1) % smartSuggestItems.length;
      renderSmartSuggestDropdown();
    }else if(e.key === 'ArrowUp'){
      if(!smartSuggestItems.length) return;
      e.preventDefault();
      smartSuggestIdx = (smartSuggestIdx - 1 + smartSuggestItems.length) % smartSuggestItems.length;
      renderSmartSuggestDropdown();
    }else if(e.key === 'Enter'){
      if(smartSuggestItems.length){
        e.preventDefault();
        applySmartSuggestItem(smartSuggestItems[smartSuggestIdx] || smartSuggestItems[0]);
      }
    }else if(e.key === 'Escape'){
      const box = document.getElementById('catSmartSuggest');
      if(box) box.style.display = 'none';
    }
  });
  document.getElementById('catSmartSuggest')?.addEventListener('mousedown', e => {
    const row = e.target.closest('[data-smart-idx]');
    if(!row) return;
    e.preventDefault();
    const idx = parseInt(row.dataset.smartIdx, 10);
    applySmartSuggestItem(smartSuggestItems[idx]);
  });
  document.addEventListener('click', e => {
    if(!e.target.closest('#catPickSearch') && !e.target.closest('#catSmartSuggest')){
      const box = document.getElementById('catSmartSuggest');
      if(box) box.style.display = 'none';
    }
  });
  document.getElementById('catPickDept').addEventListener('change', renderBundlesAndCatalogPicker);
  document.getElementById('regDiscount').addEventListener('input', updateBillingSummary);
  document.getElementById('regPaid').addEventListener('input', updateBillingSummary);
  document.getElementById('resetRegBtn').addEventListener('click', resetRegForm);
  document.getElementById('clearSelectedTestsBtn').addEventListener('click', ()=>{ ui.selectedCodes.clear(); ui.selectedBundles.clear(); renderBundlesAndCatalogPicker(); });
  document.getElementById('regAddNewTestBtn').addEventListener('click', ()=>openTestEditModal(null, null));
  document.getElementById('saveAndNextBtn')?.addEventListener('click', ()=>saveVisit('next'));
  document.getElementById('saveVisitBtn').addEventListener('click', ()=>saveVisit('receipt'));
  document.getElementById('saveAndBenchBtn').addEventListener('click', ()=>saveVisit('bench'));
  document.getElementById('view-register')?.addEventListener('keydown', e => {
    if((e.ctrlKey || e.metaKey) && e.key === 'Enter'){
      e.preventDefault();
      saveVisit('next');
    }
  });

  // Bench result entry live calculation & flagging
  document.getElementById('benchDeptFilter').addEventListener('change', renderBench);
  document.getElementById('benchWorkspace').addEventListener('input', e=>{
    const noteTa = e.target.closest('[data-dept-note]');
    if(noteTa){
      const visit = state.visits.find(v=>v.id===ui.benchVisitId);
      if(visit){
        if(!visit.deptNotes) visit.deptNotes = {};
        visit.deptNotes[noteTa.dataset.deptNote] = noteTa.value;
        visit.updatedAt = new Date().toISOString();
        saveState();
      }
      return;
    }
    const numInp = e.target.closest('[data-res-num]');
    if(numInp){
      const visit = state.visits.find(v=>v.id===ui.benchVisitId);
      if(visit){
        visit.results[numInp.dataset.resNum + '__num'] = numInp.value.trim();
        if(visit.status==='pending' && numInp.value.trim()) visit.status='review';
        visit.updatedAt = new Date().toISOString();
        saveState();
      }
      return;
    }
    const inp = e.target.closest('[data-res-code]');
    if(!inp) return;
    const visit = state.visits.find(v=>v.id===ui.benchVisitId);
    if(!visit) return;
    visit.results[inp.dataset.resCode] = inp.value;
    if(visit.status==='pending') visit.status='review';
    visit.updatedAt = new Date().toISOString();
    runAutoFormulas(visit);
    saveState();
    updateBenchLogicGuard(visit);

    const patient = getPatient(visit.patientId);
    const map = getCatalogMap();
    visit.tests.forEach(c=>{
      const t = map[c]; if(!t || t.type==='structured') return;
      const el = document.querySelector(`[data-res-code="${c}"]`);
      const flagCell = document.querySelector(`[data-flag-cell="${c}"]`);
      if(el && t.formula && document.activeElement!==el){ el.value = visit.results[c] ?? ''; }
      if(el && t.type==='numeric'){
        const fl = evalFlag(visit.results[c], t, patient, visit);
        el.classList.remove('flag-crit','flag-high','flag-low','flag-ok');
        if(fl==='CRIT') el.classList.add('flag-crit');
        else if(fl==='HIGH'||fl==='ABNORMAL') el.classList.add('flag-high');
        else if(fl==='LOW'||fl==='BORDERLINE') el.classList.add('flag-low');
        else if(fl==='OK') el.classList.add('flag-ok');
        if(flagCell){
          flagCell.innerHTML = fl==='CRIT'?`<span class="flag-badge fb-crit">⚠ CRITICAL</span>`
            : fl==='HIGH'?`<span class="flag-badge fb-high">↑ HIGH</span>`
            : fl==='LOW'?`<span class="flag-badge fb-low">↓ LOW</span>`
            : fl==='ABNORMAL'?`<span class="flag-badge fb-high">⚠ ABNORMAL</span>`
            : fl==='BORDERLINE'?`<span class="flag-badge fb-low">Borderline</span>`
            : fl==='OK'?`<span class="flag-badge fb-ok">Normal</span>`:'—';
        }
        const gaugeEl = document.querySelector(`[data-gauge-for="${c}"]`);
        if(gaugeEl){
          const spec = resolveTestSpec(t, patient, visit);
          gaugeEl.innerHTML = buildBenchRangeGaugeHTML(visit.results[c], spec, t, patient, visit);
        }
        const curStr = String(visit.results[c] || '').trim();
        document.querySelectorAll(`[data-ineq-for="${c}"]`).forEach(b=>{
          const op = b.dataset.ineqOp;
          b.classList.toggle('active', op === '<' ? (/^<\s*/.test(curStr) || /^≤/.test(curStr)) : (/^>\s*/.test(curStr) || /^≥/.test(curStr)));
        });
      }
    });
    scheduleBenchLivePreview();
  });
  document.getElementById('benchWorkspace').addEventListener('click', e=>{
    const ib = e.target.closest('[data-ineq-op]');
    if(!ib) return;
    e.preventDefault();
    const code = ib.dataset.ineqFor;
    const op = ib.dataset.ineqOp;
    const inp = document.querySelector(`#benchWorkspace [data-res-code="${code}"]`);
    if(!inp) return;
    const cur = String(inp.value || '').trim();
    const stripped = cur.replace(/^(<=|>=|<|>|≤|≥)\s*/, '');
    const sameActive = (op === '<' && (/^<\s*/.test(cur) || /^≤/.test(cur))) || (op === '>' && (/^>\s*/.test(cur) || /^≥/.test(cur)));
    inp.value = sameActive ? stripped : `${op} ${stripped}`;
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.focus();
    const len = inp.value.length;
    try{ inp.setSelectionRange(len, len); }catch(_){}
  });
  document.getElementById('benchWorkspace').addEventListener('keydown', e=>{
    if(e.key !== 'Enter') return;
    const cur = e.target.closest('input[data-res-code], select[data-res-code]');
    if(!cur) return;
    e.preventDefault();
    const all = Array.from(document.querySelectorAll('#benchWorkspace [data-res-code]')).filter(el => el.offsetParent !== null && !el.disabled);
    const idx = all.indexOf(cur);
    if(idx >= 0 && idx + 1 < all.length){
      all[idx + 1].focus();
      if(typeof all[idx + 1].select === 'function') all[idx + 1].select();
    }
  });
  document.getElementById('benchWorkspace').addEventListener('change', e=>{
    const sel = e.target.closest('[data-struct-code]');
    if(sel){
      const visit = state.visits.find(v=>v.id===ui.benchVisitId); if(!visit) return;
      const c = sel.dataset.structCode, f = sel.dataset.structField;
      if(!visit.results[c] || typeof visit.results[c]!=='object') visit.results[c]={};
      visit.results[c][f] = sel.value;
      if(visit.status==='pending') visit.status='review';
      visit.updatedAt = new Date().toISOString();
      saveState();
      scheduleBenchLivePreview();
      return;
    }
    const qSel = e.target.closest('select[data-res-code]');
    if(qSel){
      const visit = state.visits.find(v=>v.id===ui.benchVisitId); if(!visit) return;
      visit.results[qSel.dataset.resCode] = qSel.value;
      if(visit.status==='pending') visit.status='review';
      visit.updatedAt = new Date().toISOString();
      saveState();
      scheduleBenchLivePreview();
    }
  });

  // Patients & Catalog search
  document.getElementById('patientDirSearch').addEventListener('input', renderPatientsDir);
  document.getElementById('catMgrSearch').addEventListener('input', renderCatalog);
  document.getElementById('catMgrDept').addEventListener('change', renderCatalog);
  document.getElementById('addCustomTestBtn').addEventListener('click', ()=>openTestEditModal(null, null));

  // Save catalog test edit / creation
  document.getElementById('saveTestEditBtn').addEventListener('click', ()=>{
    const code = document.getElementById('teCode').value.trim().toUpperCase().replace(/[^A-Z0-9_]/g,'');
    const name = document.getElementById('teName').value.trim();
    if(!code || !name){ toast('Code and Test Name are required', 'err'); return; }
    const mR = parseRangeStr(document.getElementById('teMale').value);
    const fR = parseRangeStr(document.getElementById('teFemale').value);
    const cR = parseRangeStr(document.getElementById('teChild').value);
    const normTxt = document.getElementById('teNormalText').value.trim();

    const existing = state.catalog.find(t=>t.code===code);
    const obj = existing || {code};
    obj.name = name;
    obj.dept = document.getElementById('teDept').value;
    if(obj.type !== 'structured') obj.type = document.getElementById('teType').value;
    obj.unit = document.getElementById('teUnit').value.trim();
    obj.price = Math.max(0, Number(document.getElementById('tePrice').value)||0);
    obj.normalText = normTxt || '';
    if(obj.type==='numeric'){
      obj.ref = {};
      if(mR) obj.ref.M = mR;
      if(fR) obj.ref.F = fR;
      if(cR) obj.ref.C = cR;
    }else{
      obj.normal = normTxt || '—';
    }
    if(!existing) state.catalog.push(obj);

    // If created from inside Lab Bench or Registration, attach it immediately
    if(ui.addCreatedTestToVisitId){
      const v = state.visits.find(x=>x.id===ui.addCreatedTestToVisitId);
      if(v && !v.tests.includes(code)){
        v.tests.push(code);
        if(obj.price){ v.subtotal += obj.price; v.net += obj.price; }
      }
      ui.addCreatedTestToVisitId = null;
    }else if(ui.view==='register' && !existing){
      ui.selectedCodes.add(code);
    }

    saveState();
    closeModal('testEditModal');
    renderAll();
    toast(`Saved test "${name}" (${code})`, 'ok');
  });

  document.getElementById('deleteCatalogTestBtn').addEventListener('click', ()=>{
    if(!ui.editingTestCode) return;
    state.catalog = state.catalog.filter(t=>t.code!==ui.editingTestCode);
    saveState();
    closeModal('testEditModal');
    renderAll();
    toast(`Removed ${ui.editingTestCode} from catalog`, 'ok');
  });

  // Settings & Backup
  document.getElementById('saveSettingsBtn').addEventListener('click', ()=>{
    state.settings.labName = document.getElementById('setLabName').value.trim() || 'AAHL Lab';
    state.settings.doctor = document.getElementById('setDoctor').value.trim() || 'Dr. Ahmed Saleh';
    state.settings.phone = document.getElementById('setPhone').value.trim() || '01150045554';
    state.settings.address = document.getElementById('setAddress').value.trim();
    state.settings.fbProject = document.getElementById('setFbProject').value.trim();
    const _smEl = document.getElementById('setCloudSyncMode'); if(_smEl) state.settings.cloudSyncMode = _smEl.value || 'collections';
    state.settings.fbNamespace = document.getElementById('setFbNamespace').value.trim() || 'lis_labs/aahl-lab-v1';
    const _gk = document.getElementById('setGeminiKey').value.trim();
    state.settings.geminiApiKey = _gk;
    const _aiInp = document.getElementById('setGeminiKeyAi');
    if(_aiInp) _aiInp.value = _gk;
    try{ if(_gk) localStorage.setItem('aahl_gemini_key_local', _gk); else localStorage.removeItem('aahl_gemini_key_local'); }catch(e){}
    if(typeof updateScanBadge === 'function') updateScanBadge();
    pushEncryptedGeminiKey(_gk);
    const dChk = document.getElementById('setShowDelta');
    state.settings.showDeltaOnReport = dChk ? dChk.checked : true;
    saveState();
    applyBranding();
    toast('Settings saved', 'ok');
  });
  document.getElementById('exportJsonBtn').addEventListener('click', ()=>{
    const safeCopy = JSON.parse(JSON.stringify(state));
    if(safeCopy.settings){
      delete safeCopy.settings.geminiKey;
      delete safeCopy.settings.geminiApiKey;
      delete safeCopy.settings.masterPassword;
    }
    safeCopy._backupSchema = 'AAHL_LIS_v2';
    safeCopy._exportedAt = new Date().toISOString();
    const blob = new Blob([JSON.stringify(safeCopy, null, 2)], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `AAHL_Lab_Backup_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    toast('✅ تم تصدير النسخة الاحتياطية بأمان (بدون مفاتيح API)', 'ok');
  });
  document.getElementById('importJsonBtn').addEventListener('click', ()=>document.getElementById('importJsonFile').click());
  document.getElementById('importJsonFile').addEventListener('change', e=>{
    const f = e.target.files[0]; if(!f) return;
    const rd = new FileReader();
    rd.onload = ()=>{
      try{
        const d = JSON.parse(rd.result);
        if(!d || !Array.isArray(d.visits) || !Array.isArray(d.patients)){
          toast('⛔ ملف النسخة الاحتياطية غير صالح أو تالف', 'err');
          return;
        }
        if(!confirm(`استعادة النسخة الاحتياطية (${d.patients.length} مريض و ${d.visits.length} زيارة)؟ سيتم استبدال البيانات الحالية على هذا الجهاز.`)) return;
        const keepGem = state.settings && (state.settings.geminiKey || state.settings.geminiApiKey);
        state = Object.assign({}, state, d);
        if(keepGem && state.settings && !state.settings.geminiKey) state.settings.geminiKey = keepGem;
        saveState(); renderAll(); toast(`✅ تمت الاستعادة بنجاح (${d.visits.length} زيارة)`, 'ok');
      }catch(err){ toast('Could not parse JSON file', 'err'); }
    };
    rd.readAsText(f);
  });
  document.getElementById('refreshCloudSizeBtn')?.addEventListener('click', refreshCloudArchiveIndexUI);
  document.getElementById('archiveOldMonthsBtn')?.addEventListener('click', async ()=>{
    if(!confirm('سيتم نقل الحالات المعتمدة والمسددة الأقدم من 30 يوماً إلى الأرشيف الشهري السحابي بأمان (يمكنك استرجاعها في أي وقت). متابعة؟')) return;
    await archiveOldMonthsToCloud(false);
  });
  document.getElementById('loadCloudArchiveMonthBtn')?.addEventListener('click', async ()=>{
    const m = document.getElementById('cloudArchiveMonthSel')?.value || '';
    await loadArchivedMonthFromCloud(m);
  });
  document.getElementById('clearDemoBtn').addEventListener('click', ()=>{
    const demoVisits = (state.visits || []).filter(v => v && v.demo === true);
    if(!demoVisits.length){ toast('لا توجد حالات تجريبية (Demo) للحذف', 'ok'); return; }
    if(!confirm(`سيتم حذف ${demoVisits.length} حالة تجريبية فقط ولن تُمس أي بيانات حقيقية. متابعة؟`)) return;
    const demoPids = new Set(demoVisits.map(v => v.patientId));
    state.visits = state.visits.filter(v => !(v && v.demo === true));
    const activePids = new Set(state.visits.map(v => v.patientId));
    state.patients = state.patients.filter(p => activePids.has(p.id) || !(p && (p.demo === true || demoPids.has(p.id))));
    saveState(); renderAll(); toast(`تم حذف ${demoVisits.length} حالة تجريبية بأمان`, 'ok');
  });

  // Print & WhatsApp copy
  document.getElementById('printReportBtn').addEventListener('click', ()=>{
    const prevTitle = document.title;
    const v = state.visits.find(x=>x.id===ui.activeReportVisitId);
    const p = v ? getPatient(v.patientId) : null;
    if(p && p.name){
      document.title = getCleanPatientPdfBaseName(p, v);
    }
    document.getElementById('reportModal').classList.add('print-active');
    window.print();
    document.getElementById('reportModal').classList.remove('print-active');
    setTimeout(()=>{ document.title = prevTitle; }, 1200);
  });
  document.getElementById('printReceiptBtn').addEventListener('click', ()=>{
    document.getElementById('receiptModal').classList.add('print-active');
    window.print();
    document.getElementById('receiptModal').classList.remove('print-active');
  });

  // Print Sample Labels
  document.getElementById('printLabelBtn').addEventListener('click', ()=>{
    document.body.classList.add('printing-label');
    document.getElementById('labelModal').classList.add('print-active');
    window.print();
    document.getElementById('labelModal').classList.remove('print-active');
    document.body.classList.remove('printing-label');
  });
  document.getElementById('labelModalBody').addEventListener('click', e=>{
    if(e.target.closest('#lblModeTubes')){ labelMode='tubes'; if(activeLabelVisitId) openLabelModal(activeLabelVisitId); }
    else if(e.target.closest('#lblModeSingle')){ labelMode='single'; if(activeLabelVisitId) openLabelModal(activeLabelVisitId); }
  });

  // Toggle Delta Check directly from Report Bar
  document.getElementById('reportModalBody').addEventListener('click', e=>{
    if(e.target.closest('#rlToggleDeltaBtn')){
      state.settings.showDeltaOnReport = state.settings.showDeltaOnReport === false ? true : false;
      saveState();
      if(ui.activeReportVisitId) openReportModal(ui.activeReportVisitId, true);
      toast(`Previous Result (Delta) on report: ${state.settings.showDeltaOnReport?'ON':'OFF'}`, 'ok');
    }
  });

  // Logo & Stamp Image Uploaders (client-side resize keeping transparency)
  function handleBrandImageUpload(file, maxW, maxH, settingKey, label){
    if(!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        state.settings[settingKey] = cv.toDataURL('image/png');
        saveState();
        renderBrandPreviews();
        toast(`${label} saved and will appear on all A4 reports`, 'ok');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }
  document.getElementById('uploadLogoBtn').addEventListener('click', ()=>document.getElementById('setLogoFile').click());
  document.getElementById('setLogoFile').addEventListener('change', e=>{ handleBrandImageUpload(e.target.files[0], 260, 140, 'logoDataUrl', 'Lab Logo'); e.target.value=''; });
  document.getElementById('removeLogoBtn').addEventListener('click', ()=>{ state.settings.logoDataUrl=''; saveState(); renderBrandPreviews(); toast('Lab logo removed','ok'); });
  document.getElementById('uploadStampBtn').addEventListener('click', ()=>document.getElementById('setStampFile').click());
  document.getElementById('setStampFile').addEventListener('change', e=>{ handleBrandImageUpload(e.target.files[0], 320, 160, 'stampDataUrl', 'Stamp & Signature'); e.target.value=''; });
  document.getElementById('removeStampBtn').addEventListener('click', ()=>{ state.settings.stampDataUrl=''; saveState(); renderBrandPreviews(); toast('Stamp removed','ok'); });
  document.getElementById('copyWhatsAppBtn').addEventListener('click', ()=>{
    const v = state.visits.find(x=>x.id===ui.activeReportVisitId); if(!v) return;
    const p = getPatient(v.patientId);
    const msg = `مرحباً أستاذ/ة ${p.name}،\nنتيجة تحاليلك في معمل *${state.settings.labName}* (زيارة رقم ${v.id}) جاهزة للاستلام.\nللاستفسار: ${state.settings.phone}`;
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(msg).then(()=>toast('WhatsApp message copied!', 'ok')).catch(()=>fallbackCopy(msg));
    }else fallbackCopy(msg);
  });
  function fallbackCopy(txt){
    const ta = document.createElement('textarea');
    ta.value = txt; document.body.appendChild(ta); ta.select();
    try{ document.execCommand('copy'); toast('WhatsApp message copied!', 'ok'); }catch(e){}
    ta.remove();
  }

  // Phase 2 Listeners (Edit Visit, Finance, HD PNG)
  document.getElementById('evLabModeSeg').addEventListener('click', e=>{
    const btn = e.target.closest('[data-ev-l2l]');
    if(!btn) return;
    const v = state.visits.find(x=>x.id===editingVisitId);
    if(btn.dataset.evL2l === 'partner'){
      evPartnerIdState = document.getElementById('evPartnerId').value || (state.partners[0]?.id || 'AL_RAHMA');
      document.getElementById('evPayMethod').value = 'Contract';
    }else{
      evPartnerIdState = null;
      if(document.getElementById('evPayMethod').value === 'Contract') document.getElementById('evPayMethod').value = 'Cash';
    }
    syncEditVisitPartnerUI(v);
  });
  document.getElementById('evPartnerId').addEventListener('change', e=>{
    evPartnerIdState = e.target.value;
    const v = state.visits.find(x=>x.id===editingVisitId);
    syncEditVisitPartnerUI(v);
  });
  document.getElementById('evSaveBtn').addEventListener('click', ()=>{
    const v = state.visits.find(x=>x.id===editingVisitId);
    if(!v) return;
    const prevL2L = !!v.labToLab;
    const prevPid = v.partnerId || null;
    v.labToLab = !!evPartnerIdState;
    v.partnerId = evPartnerIdState || null;
    v.partnerName = evPartnerIdState ? (getActivePartner(evPartnerIdState)?.name || 'Partner Lab') : null;
    const recalc = document.getElementById('evRecalcPrice')?.checked;
    if(recalc && (prevL2L !== v.labToLab || prevPid !== v.partnerId)){
      v.subtotal = calcVisitSubtotalForPartner(v.tests, v.partnerId);
    }
    v.refDoc = document.getElementById('evRefDoc').value.trim() || 'Self';
    v.branch = document.getElementById('evBranch').value.trim() || 'Main Lab';
    v.discount = Math.max(0, Number(document.getElementById('evDiscount').value)||0);
    v.net = Math.max(0, (Number(v.subtotal)||0) - v.discount);
    v.paid = Math.max(0, Number(document.getElementById('evPaid').value)||0);
    if(recalc && v.paid > v.net && v.labToLab && prevL2L !== v.labToLab){ v.paid = 0; }
    v.payMethod = document.getElementById('evPayMethod').value;
    v.notes = document.getElementById('evNotes').value.trim();
    saveState();
    if(typeof isElrahmaVisit === 'function' && isElrahmaVisit(v)){
      const rhSub = calcVisitSubtotalForPartner(v.tests, 'AL_RAHMA');
      v.subtotal = rhSub;
      v.total = Math.max(0, rhSub - Number(v.discount || 0));
      if(typeof window.rhSyncVisitToPortalInbox === 'function') window.rhSyncVisitToPortalInbox(v, false);
    }
    closeModal('editVisitModal');
    renderAll();
    toast(v.labToLab ? `Converted ${v.id} to Lab-to-Lab (${v.partnerName}) — ${v.net} EGP` : `Updated visit ${v.id}`, 'ok');
  });
  function deleteVisitCompletely(delId, skipConfirm){
    if(!delId) return false;
    const vRef = state.visits.find(x=>x.id===delId);
    if(!vRef) return false;
    if(!skipConfirm){
      const pt = getPatient(vRef.patientId);
      const ptName = (pt && pt.name) ? pt.name : delId;
      if(!confirm(`⚠️ هل أنت متأكد من حذف الحالة بالكامل؟\n\nالمريض: ${ptName}\nرقم الزيارة: ${delId}\n\nسيتم حذفها نهائياً من الجهاز والسحابة.`)) return false;
    }
    state.deletedVisitIds = Array.isArray(state.deletedVisitIds) ? state.deletedVisitIds : [];
    if(!state.deletedVisitIds.includes(delId)){
      state.deletedVisitIds.push(delId);
      if(state.deletedVisitIds.length > 500) state.deletedVisitIds = state.deletedVisitIds.slice(-500);
    }
    state.visits = state.visits.filter(x=>x.id!==delId);
    if(typeof window.rhSyncVisitToPortalInbox === 'function') window.rhSyncVisitToPortalInbox(vRef, true);
    if(ui.benchVisitId===delId) ui.benchVisitId = null;
    if(editingVisitId===delId) editingVisitId = null;
    deleteVisitFromFirebaseCloud(delId);
    saveState();
    logAudit('Visit Deleted', delId);
    renderAll();
    if(typeof window.rhRefreshLab2Lab === 'function') try{ window.rhRefreshLab2Lab(); }catch(_){}
    toast(`🗑️ تم حذف الحالة ${delId} بالكامل`, 'ok');
    return true;
  }

  document.getElementById('evDeleteBtn').addEventListener('click', ()=>{
    if(!editingVisitId) return;
    if(!evDeleteConfirm){
      evDeleteConfirm = true;
      document.getElementById('evDeleteBtn').textContent = 'Click again to Confirm Delete';
      return;
    }
    const delId = editingVisitId;
    deleteVisitCompletely(delId, true);
    closeModal('editVisitModal');
  });
  document.getElementById('finDate').addEventListener('change', renderFinance);
  document.getElementById('finScope').addEventListener('change', renderFinance);
  document.getElementById('finL2LMonth').addEventListener('change', renderLabToLabFinance);
  document.getElementById('finL2LPartner').addEventListener('change', renderLabToLabFinance);
  document.getElementById('exportL2LCsvBtn').addEventListener('click', ()=>{
    const selMonth = document.getElementById('finL2LMonth').value;
    const selPid = document.getElementById('finL2LPartner').value;
    const rows = state.visits.filter(v=>v.labToLab && (selPid==='ALL'||v.partnerId===selPid) && (v.createdAt||'').slice(0,7)===selMonth);
    if(!rows.length){ toast('No Lab-to-Lab visits in selected month to export', 'err'); return; }
    const lines = ['Visit ID,Date,Partner Lab,Patient,Tests Count,Net EGP,Paid EGP,Due EGP'];
    rows.forEach(v=>{
      const p = getPatient(v.patientId);
      const due = Math.max(0,(Number(v.net)||0)-(Number(v.paid)||0));
      lines.push(`"${v.id}","${fmtShortDate(v.createdAt)}","${(v.partnerName||'').replace(/"/g,'""')}","${(p.name||'').replace(/"/g,'""')}",${v.tests.length},${v.net},${v.paid},${due}`);
    });
    const blob = new Blob(['\uFEFF'+lines.join('\n')], {type:'text/csv;charset=utf-8;'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `LabToLab_Statement_${selMonth}.csv`;
    a.click();
    toast('Monthly Lab-to-Lab statement exported!', 'ok');
  });

  // Lab-to-Lab mode toggle in Reception
  document.getElementById('regLabModeSeg').addEventListener('click', e=>{
    const btn = e.target.closest('[data-l2l-mode]');
    if(!btn) return;
    if(btn.dataset.l2lMode === 'partner'){
      ui.regPartnerId = document.getElementById('regPartnerId').value || (state.partners[0]?.id || 'AL_RAHMA');
      document.getElementById('regPayMethod').value = 'Contract';
    }else{
      ui.regPartnerId = null;
      document.getElementById('regPayMethod').value = 'Cash';
    }
    renderBundlesAndCatalogPicker();
  });
  document.getElementById('regPartnerId').addEventListener('change', e=>{
    ui.regPartnerId = e.target.value;
    renderBundlesAndCatalogPicker();
  });
  document.getElementById('printDailyCloseBtn').addEventListener('click', ()=>{
    document.body.classList.add('print-daily');
    window.print();
    document.body.classList.remove('print-daily');
  });
  document.getElementById('downloadPngBtn').addEventListener('click', downloadReportHD_PNG);

  // Dedicated Fast Text Sidebar View Listeners
  document.getElementById('ftTargetVisit').addEventListener('change', ()=>{
    document.getElementById('ftNewPatientBox').style.display = document.getElementById('ftTargetVisit').value==='__NEW__' ? '' : 'none';
    updateFastTextPreview();
  });
  ['ftRawInput','ftName','ftAge','ftAgeUnit','ftSex'].forEach(id=>{
    document.getElementById(id).addEventListener('input', updateFastTextPreview);
    document.getElementById(id).addEventListener('change', updateFastTextPreview);
  });
  document.getElementById('ftClearBtn').addEventListener('click', ()=>{
    document.getElementById('ftRawInput').value = '';
    updateFastTextPreview();
  });
  document.querySelectorAll('[data-ft-sample]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      document.getElementById('ftRawInput').value = FT_SAMPLES[btn.dataset.ftSample] || '';
      updateFastTextPreview();
    });
  });
  document.getElementById('ftSaveBenchBtn').addEventListener('click', ()=>commitFastText(false));
  document.getElementById('ftSaveApproveBtn').addEventListener('click', ()=>commitFastText(true));

  // Analyzer Photo Scan Listeners
  document.getElementById('scanPhotoBtn').addEventListener('click', ()=>{
    const inp = document.getElementById('scanPhotoInput');
    inp.value = '';
    inp.click();
  });
  document.getElementById('scanAddMoreBtn').addEventListener('click', ()=>{
    const inp = document.getElementById('scanPhotoInput');
    inp.value = '';
    inp.click();
  });
  document.getElementById('scanPhotoInput').addEventListener('change', e=>{
    if(e.target.files && e.target.files.length) scanLabPhotos(e.target.files);
  });
  document.getElementById('scanRawToggleBtn').addEventListener('click', ()=>{
    const b = document.getElementById('scanRawBox');
    b.style.display = b.style.display==='none' ? 'block' : 'none';
  });
  document.addEventListener('change', e=>{
    if(e.target && e.target.id==='analyzerFileInput' && ui.benchVisitId){
      const f = e.target.files && e.target.files[0];
      if(!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        const txt = String(rd.result || '');
        const ta = document.getElementById('quickPasteInput');
        if(ta) ta.value = txt;
        renderAnalyzerPreview(ui.benchVisitId, txt);
        toast(`📂 تم قراءة الملف ${f.name} — راجع القيم واضغط حفظ`, 'ok');
      };
      rd.readAsText(f);
      e.target.value = '';
      return;
    }
    if(e.target && e.target.id==='rlMaxPerPageSel' && ui.activeReportVisitId){
      state.settings.maxTestsPerPage = Number(e.target.value) || 14;
      const v = state.visits.find(x=>x.id===ui.activeReportVisitId);
      if(v) delete v.reportLayout;
      saveState(); openReportModal(ui.activeReportVisitId, true);
      toast(`تم ضبط سعة الورقة على ${state.settings.maxTestsPerPage} تحليل/ورقة`, 'ok');
    }
  });
  document.getElementById('scanHidePreviewBtn').addEventListener('click', ()=>{
    scanQueue.length = 0;
    renderScanGallery();
    document.getElementById('scanRawBox').value = '';
    document.getElementById('scanRawBox').style.display = 'none';
    document.getElementById('scanPreviewStrip').classList.remove('open');
  });
  // Drag & Drop multiple analyzer photos directly onto the scan bar
  const dropZone = document.getElementById('scanDropZone');
  if(dropZone){
    ['dragenter','dragover'].forEach(ev => dropZone.addEventListener(ev, e=>{ e.preventDefault(); dropZone.classList.add('drag-over'); }));
    ['dragleave','drop'].forEach(ev => dropZone.addEventListener(ev, e=>{ e.preventDefault(); dropZone.classList.remove('drag-over'); }));
    dropZone.addEventListener('drop', e=>{
      if(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length){
        scanLabPhotos(e.dataTransfer.files);
      }
    });
  }
  document.getElementById('scanModeBadgeBtn').addEventListener('click', ()=>{
    switchView('settings');
    setTimeout(()=>document.getElementById('setGeminiKey').focus(), 120);
  });
  document.getElementById('toggleGeminiKeyBtn').addEventListener('click', ()=>{
    const inp = document.getElementById('setGeminiKey');
    const btn = document.getElementById('toggleGeminiKeyBtn');
    if(inp.type==='password'){ inp.type='text'; btn.textContent='Hide'; }
    else{ inp.type='password'; btn.textContent='Show'; }
  });

  /* ==================== INIT ==================== */
  loadState();

  // Auto-upgrade PCR_HCV in saved catalog if it still lacks the 4-line normalText or allowFreeInput
  (function upgradePcrCatalogOnce(){
    if(!state || !Array.isArray(state.catalog)) return;
    const hcv = state.catalog.find(t=>t && t.code==='PCR_HCV');
    if(hcv){
      hcv.allowFreeInput = true;
      if(!hcv.normalText){
        hcv.name = 'HCV-RNA Quantitative by PCR';
        hcv.normal = 'less than 15';
        hcv.normalText = 'Limit of detection 15 IU/ml\n15 to 200000 low viraemia\n200001 to 1000000 moderate viraemia\n> 1000000 High viraemia';
        hcv.options = ['less than 15','Not Detected (< 15 IU/mL)','Detected (Low Viraemia)','Detected (Moderate Viraemia)','Detected (High Viraemia)'];
      }
    }
    ['PCR_HBV','PCR_HIV','PCR_CMV','PCR_EBV','PCR_BCR'].forEach(c=>{
      const it = state.catalog.find(t=>t && t.code===c);
      if(it) it.allowFreeInput = true;
    });
    // Auto-merge newly added catalog tests & upgraded STOOL 4-section template into saved state.catalog
    if(typeof DEFAULT_CATALOG !== 'undefined' && Array.isArray(DEFAULT_CATALOG)){
      const existingCodes = new Set(state.catalog.map(t=>t && t.code));
      let addedNew = 0;
      DEFAULT_CATALOG.forEach(dt=>{
        if(dt && dt.code && !existingCodes.has(dt.code)){
          state.catalog.push(JSON.parse(JSON.stringify(dt)));
          existingCodes.add(dt.code);
          addedNew++;
        }
      });
      // Upgrade STOOL fields to full 18-field 4-section clinical report
      const defStool = DEFAULT_CATALOG.find(t=>t.code==='STOOL');
      const curStool = state.catalog.find(t=>t.code==='STOOL');
      if(defStool && curStool && (!curStool.fields || !curStool.fields.some(f=>f && f.k==='Muscle fibers'))){
        curStool.fields = JSON.parse(JSON.stringify(defStool.fields));
      }
      const defUrine = DEFAULT_CATALOG.find(t=>t.code==='URINE');
      const curUrine = state.catalog.find(t=>t.code==='URINE');
      if(defUrine && curUrine && (!curUrine.fields || !curUrine.fields.some(f=>f && f.k==='Urine Hb'))){
        curUrine.name = defUrine.name;
        curUrine.fields = JSON.parse(JSON.stringify(defUrine.fields));
      }
      // Update HPYL & OCCULT display names for easy search
      const curHpyl = state.catalog.find(t=>t.code==='HPYL');
      if(curHpyl && curHpyl.name === 'H. pylori Antigen (Stool)') curHpyl.name = 'H. pylori Ag in Stool (Antigen)';
      const curOcc = state.catalog.find(t=>t.code==='OCCULT');
      if(curOcc && curOcc.name === 'Occult Blood in Stool') curOcc.name = 'Occult Blood in Stool (FOBT)';
    }
  })();

  renderAll();
  // Auto-pull & merge Main Lab + Elrahma cases from Firebase on startup (matches Blockchain auto-sync)
  setTimeout(()=>{ pullFromFirebase(true); }, 350);
  (function bindPhase2SecurityControls(){
    const signInBtn = document.getElementById('btnFbAuthSignIn');
    const signOutBtn = document.getElementById('btnFbAuthSignOut');
    const migBtn = document.getElementById('btnMigrateCollections');
    const copyRulesBtn = document.getElementById('btnCopyFirestoreRules');
    const modeSel = document.getElementById('setCloudSyncMode');
    const msgEl = document.getElementById('phase2StatusMsg');

    if(modeSel){
      modeSel.addEventListener('change', () => {
        state.settings.cloudSyncMode = modeSel.value || 'collections';
        saveState();
        updateCloudSizeMeterUI();
        toast(state.settings.cloudSyncMode === 'collections' ? '✅ تم تفعيل محرك Collections غير المحدود' : 'تم التحويل لوضع Legacy Snapshot', 'ok');
      });
    }
    if(signInBtn){
      signInBtn.addEventListener('click', async () => {
        const apiKeyRaw = (document.getElementById('setFbApiKey')?.value || '').trim();
        const email = (document.getElementById('setFbAuthEmail')?.value || '').trim();
        const pass = (document.getElementById('setFbAuthPass')?.value || '');
        signInBtn.disabled = true;
        if(msgEl) msgEl.textContent = '⏳ جاري التحقق وتسجيل الدخول عبر Firebase Auth...';
        try{
          const sess = await window.AAHLAuth.signIn(apiKeyRaw, email, pass);
          state.settings.fbApiKey = sess.apiKey;
          const apiInput = document.getElementById('setFbApiKey');
          if(apiInput) apiInput.value = sess.apiKey;
          const passInput = document.getElementById('setFbAuthPass');
          if(passInput) passInput.value = '';
          saveState();
          refreshPhase2SecurityUI();
          if(msgEl) msgEl.textContent = `✅ تم تسجيل الدخول بنجاح (${sess.email}). جميع طلبات السحابة وميكرو لاب مؤمّنة الآن بـ Bearer Token!`;
          toast('🔒 تم تسجيل الدخول إلى Firebase Auth بنجاح!', 'ok');
          pullFromFirebase(true);
        }catch(err){
          if(msgEl) msgEl.textContent = '⚠️ ' + (err && err.message ? err.message : 'تعذر تسجيل الدخول');
          toast(err && err.message ? err.message : 'فشل تسجيل الدخول', 'err');
        }finally{
          signInBtn.disabled = false;
        }
      });
    }
    if(signOutBtn){
      signOutBtn.addEventListener('click', () => {
        window.AAHLAuth.signOut();
        refreshPhase2SecurityUI();
        if(msgEl) msgEl.textContent = 'تم تسجيل الخروج من Firebase Auth.';
        toast('تم تسجيل الخروج من Firebase Auth', '');
      });
    }
    if(migBtn){
      migBtn.addEventListener('click', async () => {
        migBtn.disabled = true;
        state.settings.cloudSyncMode = 'collections';
        if(modeSel) modeSel.value = 'collections';
        if(msgEl) msgEl.textContent = '⏳ جاري ترحيل جميع المرضى والزيارات والإعدادات إلى Collections...';
        try{
          const res = await pushCollectionsToFirebase(true, (done, total, failed) => {
            if(msgEl) msgEl.textContent = `⏳ جاري الترحيل إلى Collections: ${done} / ${total} مستند${failed ? ' (فشل: ' + failed + ')' : ''}...`;
          });
          if(res.failed === 0 && state.settings){ state.settings.collectionsMigratedAt = new Date().toISOString(); saveState(); }
          if(res.failed > 0){
            if(msgEl) msgEl.textContent = `⚠️ تم ترحيل ${res.done - res.failed} من ${res.total} مستند (فشل ${res.failed} — تأكد من تسجيل الدخول أو قواعد Firestore).`;
            toast(`تم ترحيل ${res.done - res.failed} مستند مع ${res.failed} خطأ`, 'err');
          }else{
            if(msgEl) msgEl.textContent = `✅ اكتمل الترحيل بنجاح! تم حفظ ${res.done} مستند مستقل في Collections (سعة غير محدودة ♾️).`;
            toast(`🚀 اكتمل ترحيل ${res.done} مستند إلى Collections بنجاح!`, 'ok');
          }
          updateCloudSizeMeterUI();
        }catch(err){
          if(msgEl) msgEl.textContent = '⚠️ تعذر الترحيل: ' + (err && err.message ? err.message : '');
          toast('تعذر إتمام الترحيل', 'err');
        }finally{
          migBtn.disabled = false;
        }
      });
    }
    if(copyRulesBtn){
      copyRulesBtn.addEventListener('click', async () => {
        try{
          await navigator.clipboard.writeText(AAHL_FIRESTORE_RULES_TEXT);
          toast('📋 تم نسخ قواعد الأمان (firestore.rules) — الصقها في Firebase Console → Firestore → Rules', 'ok');
          if(msgEl) msgEl.textContent = '📋 تم نسخ firestore.rules للحافظة! افتح Firebase Console → Firestore Database → Rules واضغط Publish.';
        }catch(_){
          prompt('انسخ قواعد الأمان (firestore.rules):', AAHL_FIRESTORE_RULES_TEXT);
        }
      });
    }
    refreshPhase2SecurityUI();
  })();

  (function setupAutoCloudPull(){
    let _lastAutoPull = 0;
    function triggerAutoPull(){
      if(document.hidden || _syncInFlight || !navigator.onLine) return;
      const ae = document.activeElement;
      if(ae && ae.closest && ae.closest('#benchWorkspace') && (ae.tagName==='INPUT' || ae.tagName==='TEXTAREA' || ae.tagName==='SELECT')) return;
      const now = Date.now();
      if(now - _lastAutoPull < 10000) return;
      _lastAutoPull = now;
      pullFromFirebase(true);
    }
    document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) triggerAutoPull(); });
    window.addEventListener('focus', triggerAutoPull);
    setInterval(triggerAutoPull, 45000);
    window.addEventListener('online', () => {
      const hasMainPending = lsGet('aahl_pending_cloud_sync') === '1';
      if(hasMainPending && typeof syncWithFirebase === 'function'){
        syncWithFirebase(true, false).then(() => {
          if(typeof toast === 'function') toast('☁️ عاد الإنترنت — تم رفع التعديلات المعلقة للسحابة تلقائياً!', 'ok');
        }).catch(() => {});
      }else{
        triggerAutoPull();
      }
      if(lsGet('aahl_pending_bc_sync') === '1' && typeof window.bcPushPendingOnline === 'function'){
        window.bcPushPendingOnline();
      }
    });
    if(navigator.onLine && lsGet('aahl_pending_cloud_sync') === '1'){
      setTimeout(() => { try{ syncWithFirebase(true, false); }catch(_){} }, 2500);
    }
  })();

  /* ==================== LIS v3.0: THEME, LANG, BARCODE SCAN, AI, WHATSAPP, QR, TREND, EXPENSES, COMMISSIONS, HOME/OUTLAB, WESTGARD QC, INVENTORY, AUDIT & ROLES ==================== */

  function logAudit(action, details){
    if(!Array.isArray(state.auditLog)) state.auditLog = [];
    state.auditLog.unshift({
      ts: new Date().toISOString(),
      role: ui.activeRole || 'Admin',
      action: action,
      details: details || ''
    });
    if(state.auditLog.length > 200) state.auditLog = state.auditLog.slice(0, 200);
    saveState();
  }

  function applyThemeAndLang(){
    const isAr = ui.lang === 'ar';
    document.body.classList.toggle('dark-mode', !!ui.darkMode);
    document.body.classList.toggle('compact-mode', !!ui.compactMode);
    document.body.classList.remove('theme-purple','theme-blue');
    if(ui.accent === 'purple') document.body.classList.add('theme-purple');
    if(ui.accent === 'blue') document.body.classList.add('theme-blue');
    const dmBtn = document.getElementById('btnDarkMode');
    if(dmBtn) dmBtn.innerHTML = ui.darkMode ? '<svg class="aahl-ico" width="16" height="16" aria-hidden="true"><use href="#ico-sun"/></svg>' : '<svg class="aahl-ico" width="16" height="16" aria-hidden="true"><use href="#ico-moon"/></svg>';
    document.querySelectorAll('.t-dot').forEach(d=>d.classList.toggle('active', d.dataset.accent===ui.accent));
    const langBtn = document.getElementById('btnLangToggle');
    if(langBtn) langBtn.textContent = isAr ? 'EN' : 'AR';
    const densBtn = document.getElementById('btnDensityToggle');
    if(densBtn){
      densBtn.classList.toggle('active', !!ui.compactMode);
      densBtn.textContent = ui.compactMode ? (isAr ? 'مضغوط ✓' : 'Compact ✓') : (isAr ? 'مريح' : 'Comfy');
    }
    const cmdLbl = document.querySelector('#btnOpenCmdPalette .tb-cmd-lbl');
    if(cmdLbl) cmdLbl.textContent = isAr ? 'بحث سريع' : 'Quick';
    document.querySelectorAll('[data-i18n-pop="appearance"]').forEach(el=>el.textContent = isAr ? 'المظهر والعرض' : 'Appearance & Display');
    document.querySelectorAll('[data-i18n-pop="security"]').forEach(el=>el.textContent = isAr ? 'الأمان والجلسة' : 'Security & Session');
    document.querySelectorAll('[data-i18n-rs="tests"]').forEach(el=>el.textContent = isAr ? 'تحليل' : 'Tests');
    document.querySelectorAll('[data-i18n-rs="net"]').forEach(el=>el.textContent = isAr ? 'الصافي' : 'Net');
    document.querySelectorAll('[data-i18n-rs="due"]').forEach(el=>el.textContent = isAr ? 'المتبقي' : 'Due');
    document.documentElement.lang = isAr ? 'ar' : 'en';
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    const arLabels = {
      visits:'قائمة الحالات', register:'حجز جديد (الاستقبال)', bench:'إدخال النتائج',
      fasttext:'الإدخال السريع', ai:'المساعد الطبي الذكي', homeoutlab:'السحب المنزلي والخارجي',
      qcinv:'مراقبة الجودة والمخزون', finance:'الخزنة والمالية', patients:'سجل المرضى',
      catalog:'كتالوج التحاليل', settings:'الإعدادات والأمان'
    };
    const enLabels = {
      visits:'Visits & Queue', register:'New Visit / Reception', bench:'Results Entry',
      fasttext:'Fast Text Entry', ai:'AI Clinical Assistant', homeoutlab:'Home & Outlab',
      qcinv:'QC & Inventory', finance:'Daily Close & Finance', patients:'Patients Directory',
      catalog:'Test Catalog', settings:'Settings & Backup'
    };
    document.querySelectorAll('.sb-item[data-view]').forEach(btn=>{
      const v = btn.dataset.view;
      const sp = btn.querySelector('.sb-text');
      if(sp && arLabels[v]) sp.textContent = ui.lang === 'ar' ? arLabels[v] : enLabels[v];
    });
    // Quick Action Strip
    const qMap = {
      register: isAr ? '➕ زيارة جديدة' : '➕ New Visit',
      fasttext: isAr ? '📷 قراءة صور AI' : '📷 AI Photo Scan',
      micro: isAr ? '🧫 المزارع' : '🧫 Microbiology',
      lab2lab: isAr ? '🤝 الشركاء والرحمة' : '🤝 Partners / الرحمة'
    };
    document.querySelectorAll('#visitsQuickActions [data-qview]').forEach(b=>{
      const k = b.getAttribute('data-qview');
      if(qMap[k]) b.textContent = qMap[k];
    });
    // Mobile Bottom Floating Dock (#8)
    const mbnMap = {
      visits: isAr ? 'الزيارات' : 'Visits',
      bench: isAr ? 'النتائج' : 'Results',
      register: isAr ? 'جديد' : 'New',
      finance: isAr ? 'الماليات' : 'Finance',
      fasttext: isAr ? 'قراءة صور' : 'AI Scan',
      lab2lab: isAr ? 'الشركاء' : 'Partners'
    };
    document.querySelectorAll('#mobileBottomNav [data-mbn-view]').forEach(b=>{
      const k = b.getAttribute('data-mbn-view');
      const lbl = b.querySelector('.mbn-lbl') || b.querySelectorAll('span')[1];
      if(lbl && mbnMap[k]) lbl.textContent = mbnMap[k];
    });
    const moreLbl = document.querySelector('#mbnMoreBtn .mbn-lbl');
    if(moreLbl) moreLbl.textContent = isAr ? 'المزيد' : 'More';
    // Visits Search & View Mode
    const vs = document.getElementById('visitSearch');
    if(vs) vs.placeholder = isAr ? 'ابحث باسم المريض، التليفون، رقم الزيارة، أو الطبيب...' : 'Search patient name, phone, Visit #, Patient ID, or doctor...';
    const vt = document.getElementById('visitViewToggle');
    if(vt){
      const bCards = vt.querySelector('[data-vmode="cards"]');
      const bTable = vt.querySelector('[data-vmode="table"]');
      if(bCards) bCards.textContent = isAr ? '▦ كروت' : '▦ Cards';
      if(bTable) bTable.textContent = isAr ? '☰ جدول' : '☰ Table';
    }
    if(typeof renderVisits === 'function') renderVisits();
    if(typeof renderBench === 'function' && ui.view === 'bench') renderBench();
    const roleSel = document.getElementById('activeRoleSelect');
    if(roleSel) roleSel.value = ui.activeRole || 'Admin';
    document.querySelectorAll('#visitViewToggle button').forEach(b=>b.classList.toggle('active', b.dataset.vmode===ui.visitViewMode));
  }

  function updateV3SidebarBadges(){
    const hoCnt = (state.homeVisits||[]).filter(h=>h.status!=='Completed').length + (state.outlabs||[]).filter(o=>o.status!=='Reported').length;
    const elHo = document.getElementById('cntHomeOut');
    if(elHo) elHo.textContent = hoCnt;
    const now = Date.now();
    const invAlerts = (state.reagents||[]).filter(r=>{
      const low = Number(r.qty) <= Number(r.minQty||2);
      const expSoon = r.expiry && ((new Date(r.expiry).getTime() - now) / 86400000 <= 30);
      return low || expSoon;
    }).length;
    const elQc = document.getElementById('cntQcAlerts');
    if(elQc) elQc.textContent = invAlerts;
  }

  // Real Offline ISO/IEC 18004 Scannable Verification QR Code SVG (powered by js/qr-code.js)
  function buildVerificationQRSvg(payload){
    const text = String(payload || '').trim() || 'AAHL-LAB';
    if(window.AAHLQR && typeof window.AAHLQR.renderQRSvg === 'function'){
      try{
        return window.AAHLQR.renderQRSvg(text, { sizePx: 64, quietZone: 2, fg: '#0f2942', bg: '#ffffff' });
      }catch(_){}
    }
    return `<svg width="64" height="64" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" style="background:#fff;border:1px solid #cbd5e1;border-radius:4px"><rect width="100%" height="100%" fill="#fff"/><text x="32" y="35" text-anchor="middle" font-size="9" fill="#0f2942">QR</text></svg>`;
  }

  function ensureVisitVerifyToken(visit){
    if(!visit) return '';
    if(visit.verifyToken && String(visit.verifyToken).length >= 16) return visit.verifyToken;
    let tok = '';
    try{
      const bytes = new Uint8Array(12);
      window.crypto.getRandomValues(bytes);
      tok = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
    }catch(_){
      tok = (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 24);
    }
    visit.verifyToken = tok;
    return tok;
  }

  function getVisitVerifyUrl(visit){
    if(!visit || !visit.id) return '';
    const tok = ensureVisitVerifyToken(visit);
    if(!tok) return '';
    let base = '';
    try{
      if(location.protocol === 'http:' || location.protocol === 'https:'){
        base = location.origin + location.pathname.replace(/[^/]*$/, '');
      }
    }catch(_){}
    if(!base) return '';
    const safeId = String(visit.id).replace(/[^a-zA-Z0-9_-]/g, '');
    const proj = (state.settings && state.settings.fbProject && state.settings.fbProject !== 'aahl-lab')
      ? ('&p=' + encodeURIComponent(state.settings.fbProject)) : '';
    return `${base}v.html?id=${encodeURIComponent(safeId)}&t=${encodeURIComponent(tok)}${proj}`;
  }

  function getVisitQrPayload(visit, patient){
    if(visit && visit.status === 'approved'){
      const url = getVisitVerifyUrl(visit);
      if(url) return url;
    }
    const pName = (patient && patient.name) || '';
    return `${state.settings.labName}|${visit ? visit.id : ''}|${pName}|${fmtShortDate(visit && visit.createdAt)}|${String((visit && visit.status) || '').toUpperCase()}`;
  }

  async function publishVisitVerificationToCloud(visit){
    if(!visit || !visit.id || visit.status !== 'approved') return false;
    try{
      const tok = ensureVisitVerifyToken(visit);
      const safeId = String(visit.id).replace(/[^a-zA-Z0-9_-]/g, '');
      const docId = 'ver_' + safeId + '_' + tok;
      const patient = getPatient(visit.patientId) || {};
      const map = getCatalogMap();
      const rows = [];
      (visit.tests || []).forEach(code => {
        const t = map[code];
        if(!t) return;
        const mr = visit.microReports && visit.microReports[code];
        if(mr && mr.bodyHtml){
          rows.push({ code, name: t.name, dept: t.dept || 'Microbiology', microBodyHtml: mr.bodyHtml });
          return;
        }
        const rawVal = visit.results ? visit.results[code] : '';
        if(rawVal === undefined || rawVal === null || rawVal === '') return;
        if(t.type === 'structured' && typeof rawVal === 'object'){
          const summary = Object.entries(rawVal).filter(([, v]) => String(v || '').trim() !== '').map(([k, v]) => `${k}: ${v}`).join(' · ');
          if(summary) rows.push({ code, name: t.name, dept: t.dept || 'Clinical Pathology', result: summary, unit: '', ref: t.normalText || '', flag: '' });
          return;
        }
        const spec = resolveTestSpec(t, patient, visit);
        const flag = evalFlag(rawVal, t, patient, visit);
        rows.push({
          code,
          name: spec.name || t.name,
          dept: t.dept || 'Laboratory Results',
          result: String(rawVal),
          unit: spec.unit || '',
          ref: spec.refText || '',
          flag: flag || ''
        });
      });
      const verPayload = {
        visitId: visit.id,
        patientName: patient.name || 'Patient',
        age: `${patient.age || ''} ${patient.ageUnit || ''}`.trim(),
        sex: patient.sex || '',
        refDoc: visit.refDoc || '',
        date: String(visit.createdAt || '').slice(0, 10),
        approvedAt: visit.approvedAt || new Date().toISOString(),
        approvedBy: visit.approvedBy || (state.settings && state.settings.doctor) || 'Dr. Ahmed Saleh',
        reportVersion: Number(visit.reportVersion) || 1,
        labName: (state.settings && state.settings.labName) || 'AAHL Lab',
        doctor: (state.settings && state.settings.doctor) || 'Dr. Ahmed Saleh',
        phone: (state.settings && state.settings.phone) || '01150045554',
        address: (state.settings && state.settings.address) || '',
        deptNotes: visit.deptNotes || {},
        rows
      };
      const url = getCloudBaseDocUrl() + '/verifications/' + encodeURIComponent(docId);
      const res = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            visitId: { stringValue: String(visit.id) },
            updatedAt: { stringValue: new Date().toISOString() },
            dataJson: { stringValue: JSON.stringify(verPayload) }
          }
        })
      });
      return res.ok;
    }catch(_){ return false; }
  }
  window.aahlPublishVerifyLink = publishVisitVerificationToCloud;

  // Auto-deduct matching reagent stock once per visit upon approval (ISO 15189 Inventory Tracking)
  function deductReagentsForVisit(visit){
    if(!visit || visit.reagentsDeducted || !Array.isArray(state.reagents) || !state.reagents.length) return 0;
    const visitCodes = new Set((visit.tests || []).map(c => String(c || '').toUpperCase()));
    if(!visitCodes.size) return 0;
    let deducted = 0;
    const lowAlerts = [];
    state.reagents.forEach(r => {
      if(!r) return;
      const linked = Array.isArray(r.testCodes)
        ? r.testCodes.map(c => String(c || '').trim().toUpperCase()).filter(Boolean)
        : String(r.testCodes || '').split(/[\s,;]+/).map(c => c.trim().toUpperCase()).filter(Boolean);
      const matched = linked.some(c => visitCodes.has(c));
      if(!matched) return;
      const curQty = Number(r.qty) || 0;
      if(curQty > 0){
        r.qty = Math.max(0, curQty - 1);
        r.updatedAt = new Date().toISOString();
        deducted++;
        if(r.qty <= Number(r.minQty || 2)) lowAlerts.push(`${r.name} (${r.qty})`);
      }
    });
    if(deducted > 0){
      visit.reagentsDeducted = true;
      logAudit('Reagent Auto-Deducted', `${visit.id} — deducted ${deducted} item(s)`);
      if(typeof updateV3SidebarBadges === 'function') updateV3SidebarBadges();
      if(lowAlerts.length && typeof toast === 'function'){
        toast(`⚠️ تنبيه انخفاض رصيد خامات: ${lowAlerts.join(' · ')}`, 'warn');
      }
    }
    return deducted;
  }

  // Direct WhatsApp Sender (Normalizes Egyptian mobile numbers 01xxxxxxxxx -> 201xxxxxxxxx)
  function sendWhatsAppForVisit(visitId){
    const v = state.visits.find(x=>x.id===visitId);
    if(!v) return;
    const p = getPatient(v.patientId);
    let ph = String(p.phone||'').replace(/\D/g,'');
    if(ph.startsWith('01') && ph.length===11) ph = '2' + ph;
    else if(ph.startsWith('00')) ph = ph.slice(2);
    const due = Math.max(0,(Number(v.net)||0)-(Number(v.paid)||0));
    const stTxt = v.status==='approved' ? 'نتيجة تحاليلك جاهزة الآن ومعتمدة ✅' : 'تحاليلك قيد العمل بالمعمل حالياً ⏳';
    let verLine = '';
    if(v.status === 'approved'){
      const vUrl = getVisitVerifyUrl(v);
      if(vUrl){
        publishVisitVerificationToCloud(v);
        verLine = `رابط عرض والتحقق من التقرير:\n${vUrl}\n`;
      }
    }
    const msg = `مرحباً أ/ ${p.name}\nمعمل ${state.settings.labName}\nكود الزيارة: ${v.id}\n${stTxt}\n${verLine}${due>0 ? `المتبقي عند الاستلام: ${due} ج.م\n` : ''}للاستفسار: ${state.settings.phone}`;
    const url = ph ? `https://wa.me/${ph}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    logAudit('WhatsApp Sent', `${v.id} — ${p.name}`);
    window.open(url, '_blank', 'noopener');
  }

  // Patient Trend Chart inside History Modal
  function buildPatientTrendSectionHTML(patientId, pVisits, map){
    const numericCodes = new Set();
    pVisits.forEach(v=>{
      (v.tests||[]).forEach(c=>{
        const t = map[c];
        const val = v.results && v.results[c];
        if(t && t.type==='numeric' && val!==undefined && val!=='' && !isNaN(parseFloat(val))){
          numericCodes.add(c);
        }
      });
    });
    if(!numericCodes.size) return '';
    const opts = Array.from(numericCodes).map(c=>`<option value="${esc(c)}">${esc(map[c].name)} (${esc(c)})</option>`).join('');
    return `
      <div class="v3-subcard" style="margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <strong style="font-size:13px">📈 Result Trend Over Time (منحنى تطور النتيجة)</strong>
          <select id="histTrendTestSelect" data-pid="${esc(patientId)}" style="width:auto;min-width:190px;padding:4px 8px;font-size:12px">${opts}</select>
        </div>
        <div id="histTrendSvgBox" style="background:var(--card);border:1px solid var(--border);border-radius:10px;padding:8px;overflow-x:auto"></div>
      </div>
    `;
  }

  function initPatientTrendChart(patientId){
    const sel = document.getElementById('histTrendTestSelect');
    if(!sel) return;
    const renderChart = ()=>{
      const code = sel.value;
      const map = getCatalogMap();
      const t = map[code];
      const p = getPatient(patientId);
      const pts = state.visits
        .filter(v=>v.patientId===patientId && v.results && v.results[code]!==undefined && v.results[code]!=='' && !isNaN(parseFloat(v.results[code])))
        .sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt))
        .map(v=>({ date: fmtShortDate(v.createdAt), val: parseFloat(v.results[code]), flag: evalFlag(v.results[code], t, p, v) }));
      const box = document.getElementById('histTrendSvgBox');
      if(!box || !pts.length){ if(box) box.innerHTML='<div style="font-size:12px;color:var(--muted)">No numeric data.</div>'; return; }
      const spec = resolveTestSpec(t, p, state.visits.find(v=>v.patientId===patientId));
      const ref = spec.refArr || null;
      const allVals = pts.map(x=>x.val).concat(ref ? [ref[0], ref[1]] : []);
      let minV = Math.min(...allVals), maxV = Math.max(...allVals);
      const pad = (maxV - minV) * 0.2 || 1;
      minV = Math.max(0, minV - pad); maxV = maxV + pad;
      const W = 480, H = 150, pl = 42, pr = 18, pt = 18, pb = 26;
      const xAt = i => pts.length===1 ? (pl + (W-pl-pr)/2) : (pl + (i/(pts.length-1))*(W-pl-pr));
      const yAt = v => pt + (1 - (v - minV)/(maxV - minV))*(H - pt - pb);
      const refBand = ref ? `<rect x="${pl}" y="${yAt(ref[1]).toFixed(1)}" width="${W-pl-pr}" height="${Math.max(2, yAt(ref[0])-yAt(ref[1])).toFixed(1)}" fill="rgba(22,163,74,0.12)"/>` : '';
      const poly = pts.map((pt0,i)=>`${xAt(i).toFixed(1)},${yAt(pt0.val).toFixed(1)}`).join(' ');
      const dots = pts.map((pt0,i)=>{
        const cx = xAt(i).toFixed(1), cy = yAt(pt0.val).toFixed(1);
        const col = (pt0.flag==='HIGH'||pt0.flag==='LOW'||pt0.flag==='CRIT') ? '#dc2626' : '#0d9488';
        return `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${col}" stroke="#fff" stroke-width="1.5"/>
                <text x="${cx}" y="${(parseFloat(cy)-8).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor">${pt0.val}</text>
                <text x="${cx}" y="${H-8}" text-anchor="middle" font-size="9.5" fill="#64748b">${esc(pt0.date)}</text>`;
      }).join('');
      box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:165px;display:block">
        ${refBand}
        <line x1="${pl}" y1="${pt}" x2="${pl}" y2="${H-pb}" stroke="#cbd5e1"/>
        <line x1="${pl}" y1="${H-pb}" x2="${W-pr}" y2="${H-pb}" stroke="#cbd5e1"/>
        <text x="${pl-5}" y="${pt+6}" text-anchor="end" font-size="9.5" fill="#64748b">${maxV.toFixed(1)}</text>
        <text x="${pl-5}" y="${H-pb}" text-anchor="end" font-size="9.5" fill="#64748b">${minV.toFixed(1)}</text>
        ${pts.length>1 ? `<polyline fill="none" stroke="#0d9488" stroke-width="2.2" points="${poly}"/>` : ''}
        ${dots}
      </svg>`;
    };
    sel.onchange = renderChart;
    renderChart();
  }

  // AI Clinical Assistant
  const SYMPTOM_MAP = [
    {id:'anemia', label:'😴 إرهاق وشحوب (Fatigue/Pallor)', tests:['CBC','FERR','IRON','TIBC','VITB12']},
    {id:'diabetes', label:'💧 عطش وتبول متكرر (Thirst/Polyuria)', tests:['FBS','PPBS','HBA1C','EAG']},
    {id:'thyroid', label:'🦋 تغير وزن / خمول (Thyroid)', tests:['TSH','FT3','FT4']},
    {id:'liver', label:'🟡 صفراء / ألم يمين البطن (Liver)', tests:['ALT','AST','ALP','TBIL','DBIL','ALB']},
    {id:'kidney', label:'🫘 تورم / حرقان بول (Kidney/UTI)', tests:['CREAT','UREA','URIC','URINE']},
    {id:'lipid', label:'❤️ كوليسترول وقلب (Heart/Lipid)', tests:['CHOL','TG','HDL','LDL','VLDL']},
    {id:'hair', label:'💇 تساقط شعر (Hair Loss)', tests:['CBC','FERR','VITD','TSH','ZINC']},
    {id:'checkup', label:'🩺 فحص شامل (General Checkup)', tests:['CBC','FBS','HBA1C','ALT','CREAT','CHOL','TSH','URINE']}
  ];
  let selectedSymps = new Set();

  function renderAiAssistant(){
    const sel = document.getElementById('aiVisitSelect');
    if(sel){
      const cur = sel.value;
      sel.innerHTML = state.visits.map(v=>{
        const p = getPatient(v.patientId);
        return `<option value="${esc(v.id)}">${esc(v.id)} — ${esc(p.name)} (${(v.tests||[]).length} tests)</option>`;
      }).join('');
      if(cur) sel.value = cur;
    }
    const chipWrap = document.getElementById('aiSymptomChips');
    if(chipWrap){
      chipWrap.innerHTML = SYMPTOM_MAP.map(s=>`<button type="button" class="symp-chip ${selectedSymps.has(s.id)?'active':''}" data-symp="${s.id}">${s.label}</button>`).join('');
    }
    document.getElementById('aiTabInterpret').style.display = ui.aiTab==='interpret' ? 'block' : 'none';
    document.getElementById('aiTabSymptoms').style.display = ui.aiTab==='symptoms' ? 'block' : 'none';
    document.querySelectorAll('#aiTabs .v3-tab').forEach(b=>b.classList.toggle('active', b.dataset.aitab===ui.aiTab));
  }

  function runOfflineAiInterpretation(v, mode){
    const p = getPatient(v.patientId);
    const map = getCatalogMap();
    const abn = [], crit = [], normalCnt = {n:0};
    (v.tests||[]).forEach(c=>{
      const t = map[c]; if(!t) return;
      const val = v.results && v.results[c];
      if(val===undefined || val==='' || typeof val==='object') return;
      const fl = evalFlag(val, t, p, v);
      if(fl==='CRIT') crit.push({t, val, fl});
      else if(fl==='HIGH' || fl==='LOW') abn.push({t, val, fl});
      else normalCnt.n++;
    });
    const enLines = [];
    enLines.push(`CLINICAL SUMMARY — ${p.name} (${p.age} ${p.ageUnit}, ${p.sex}) | Visit ${v.id}`);
    if(crit.length) enLines.push(`⚠️ CRITICAL ALERTS: ` + crit.map(x=>`${x.t.name} = ${x.val} ${x.t.unit||''}`).join('; ') + ' — Immediate physician correlation recommended.');
    if(abn.length) enLines.push(`• Abnormal Findings (${abn.length}): ` + abn.map(x=>`${x.t.name} (${x.val} ${x.t.unit||''} — ${x.fl})`).join(', ') + '.');
    else enLines.push(`• All ${normalCnt.n} evaluated numeric parameters are within age/sex-adjusted reference intervals.`);
    if(v.results.HBA1C){
      const h = parseFloat(v.results.HBA1C);
      const eag = Math.round(28.7*h - 46.7);
      enLines.push(`• Glycemic Control: HbA1c ${h}% corresponds to Estimated Average Glucose (eAG) ≈ ${eag} mg/dL.`);
    }
    if(v.results.HB && parseFloat(v.results.HB) < (p.sex==='Female'?12:13)){
      const mcv = parseFloat(v.results.MCV||0);
      enLines.push(`• Hematology Note: Reduced Hemoglobin (${v.results.HB} g/dL)` + (mcv ? (mcv<80 ? ' with microcytosis (consider Iron Studies/Ferritin).' : mcv>100 ? ' with macrocytosis (consider B12/Folate).' : ' (normocytic).') : '.'));
    }

    const arLines = [];
    arLines.push(`ملخص مبسط للمريض (${p.name}):`);
    if(crit.length) arLines.push(`⚠️ تنبيه هام: توجد قيم تحتاج لمراجعة الطبيب المعالج فوراً (${crit.map(x=>x.t.name).join('، ')}).`);
    if(abn.length) arLines.push(`• توجد بعض القيم خارج المدى الطبيعي (${abn.map(x=>`${x.t.name}: ${x.val} ${x.t.unit||''}`).join(' | ')}) — يُنصح بعرض التقرير على الطبيب المختص للتقييم والمتابعة.`);
    else arLines.push(`• الحمد لله، جميع النتائج المقاسة ضمن المعدلات الطبيعية المناسبة للسن والنوع.`);
    arLines.push(`• ملحوظة: هذا التفسير استرشادي ولا يغني عن استشارة الطبيب المعالج.`);

    if(mode==='doctor') return enLines.join('\n');
    if(mode==='patient') return arLines.join('\n');
    return enLines.join('\n') + '\n\n────────────────────────\n' + arLines.join('\n');
  }

  // Finance v3 Addons: Expenses & Doctor Commissions
  function renderFinanceV3Addons(){
    const exps = state.expenses || [];
    const totalExp = exps.reduce((s,e)=>s+(Number(e.amount)||0), 0);
    const totalColl = state.visits.reduce((s,v)=>s+(Number(v.paid)||0), 0);
    const netProfit = totalColl - totalExp;
    const chip = document.getElementById('finNetProfitChip');
    if(chip) chip.textContent = `Net Profit: ${netProfit.toLocaleString()} EGP (Exp: ${totalExp.toLocaleString()})`;

    const expTb = document.getElementById('finExpensesTbody');
    if(expTb){
      expTb.innerHTML = exps.length ? exps.map(e=>`<tr>
        <td>${esc(e.date)}</td><td><strong>${esc(e.title)}</strong></td><td><span class="chip chip-slate">${esc(e.cat)}</span></td>
        <td style="color:var(--red);font-weight:700">${Number(e.amount).toLocaleString()} EGP</td>
        <td><button type="button" class="btn-outline btn-sm" data-del-exp="${esc(e.id)}">✕</button></td>
      </tr>`).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--muted)">No expenses logged yet.</td></tr>';
    }

    const defPct = parseFloat(document.getElementById('defaultDocCommPct')?.value) || 10;
    const byDoc = {};
    state.visits.forEach(v=>{
      const d = (v.refDoc||'').trim();
      if(!d || d.toLowerCase()==='self') return;
      if(!byDoc[d]) byDoc[d] = {name:d, count:0, net:0};
      byDoc[d].count++;
      byDoc[d].net += Number(v.net)||0;
    });
    const docRows = Object.values(byDoc).sort((a,b)=>b.net-a.net);
    const docTb = document.getElementById('finDocCommTbody');
    if(docTb){
      docTb.innerHTML = docRows.length ? docRows.map(d=>{
        const pct = (state.doctorRates && state.doctorRates[d.name]!==undefined) ? state.doctorRates[d.name] : defPct;
        const comm = Math.round(d.net * pct / 100);
        return `<tr>
          <td><strong>${esc(d.name)}</strong></td><td>${d.count}</td><td>${d.net.toLocaleString()} EGP</td>
          <td><input type="number" class="doc-pct-inp" data-doc="${esc(d.name)}" value="${pct}" min="0" max="50" style="width:56px;padding:3px 5px;font-size:12px"></td>
          <td style="color:var(--teal-dark);font-weight:800">${comm.toLocaleString()} EGP</td>
        </tr>`;
      }).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--muted)">No referring doctors recorded yet.</td></tr>';
    }
  }

  // Home Visits & Outlab
  function renderHomeOutlab(){
    document.getElementById('hoTabHome').style.display = ui.hoTab==='home' ? 'block' : 'none';
    document.getElementById('hoTabOutlab').style.display = ui.hoTab==='outlab' ? 'block' : 'none';
    document.querySelectorAll('#hoTabs .v3-tab').forEach(b=>b.classList.toggle('active', b.dataset.hotab===ui.hoTab));
    const hvTb = document.getElementById('homeVisitsTbody');
    if(hvTb){
      const list = state.homeVisits || [];
      hvTb.innerHTML = list.length ? list.map(h=>`<tr>
        <td><strong>${esc(h.name)}</strong></td>
        <td>${esc(h.phone)}<div style="font-size:11px;color:var(--muted)">${esc(h.address||'—')}</div></td>
        <td>${esc(h.time||'Today')}</td><td>${esc(h.tech||'Unassigned')}</td>
        <td><strong>${Number(h.fee||0)} EGP</strong></td>
        <td><span class="chip ${h.status==='Completed'?'chip-green':h.status==='Collected'?'chip-blue':'chip-amber'}">${esc(h.status)}</span></td>
        <td><div style="display:flex;gap:4px">
          <button type="button" class="btn-outline btn-sm" data-hv-next="${esc(h.id)}">Next Step</button>
          <button type="button" class="btn-teal btn-sm" data-hv-convert="${esc(h.id)}">→ Lab Visit</button>
          <button type="button" class="btn-outline btn-sm" data-hv-del="${esc(h.id)}">✕</button>
        </div></td>
      </tr>`).join('') : '<tr><td colspan="7" style="text-align:center;color:var(--muted)">No home visits scheduled.</td></tr>';
    }
    const olTb = document.getElementById('outlabTbody');
    if(olTb){
      const list = state.outlabs || [];
      olTb.innerHTML = list.length ? list.map(o=>`<tr>
        <td>${esc(o.date)}</td><td><strong>${esc(o.patient)}</strong></td><td>${esc(o.test)}</td>
        <td>${esc(o.lab)}</td><td><strong>${Number(o.cost||0)} EGP</strong></td>
        <td><span class="chip ${o.status==='Reported'?'chip-green':o.status==='Received'?'chip-blue':'chip-amber'}">${esc(o.status)}</span></td>
        <td><div style="display:flex;gap:4px">
          <button type="button" class="btn-outline btn-sm" data-ol-next="${esc(o.id)}">Next Step</button>
          <button type="button" class="btn-outline btn-sm" data-ol-del="${esc(o.id)}">✕</button>
        </div></td>
      </tr>`).join('') : '<tr><td colspan="7" style="text-align:center;color:var(--muted)">No outlab samples logged.</td></tr>';
    }
  }

  // ==================== ISO 15189 WESTGARD QC STUDIO & REAGENT INVENTORY ====================
  const DEFAULT_QC_CONTROLS = [
    { id:'GLU_L1',   name:'Glucose',           level:'L1', mean:100,  sd:3.5,  unit:'mg/dL',  tea:10, lot:'CL-2601', exp:'' },
    { id:'GLU_L2',   name:'Glucose',           level:'L2', mean:260,  sd:8.0,  unit:'mg/dL',  tea:10, lot:'CL-2602', exp:'' },
    { id:'CREAT_L1', name:'Creatinine',        level:'L1', mean:1.10, sd:0.06, unit:'mg/dL',  tea:15, lot:'CL-2601', exp:'' },
    { id:'CREAT_L2', name:'Creatinine',        level:'L2', mean:4.20, sd:0.18, unit:'mg/dL',  tea:15, lot:'CL-2602', exp:'' },
    { id:'UREA_L1',  name:'Serum Urea',        level:'L1', mean:34.0, sd:1.8,  unit:'mg/dL',  tea:9,  lot:'CL-2601', exp:'' },
    { id:'ALT_L1',   name:'ALT (GPT)',         level:'L1', mean:38.0, sd:2.4,  unit:'U/L',    tea:20, lot:'CL-2601', exp:'' },
    { id:'AST_L1',   name:'AST (GOT)',         level:'L1', mean:40.0, sd:2.5,  unit:'U/L',    tea:20, lot:'CL-2601', exp:'' },
    { id:'CHOL_L1',  name:'Total Cholesterol', level:'L1', mean:180,  sd:6.0,  unit:'mg/dL',  tea:10, lot:'CL-2601', exp:'' },
    { id:'TG_L1',    name:'Triglycerides',     level:'L1', mean:115,  sd:5.0,  unit:'mg/dL',  tea:25, lot:'CL-2601', exp:'' },
    { id:'TBIL_L1',  name:'Total Bilirubin',   level:'L1', mean:1.05, sd:0.08, unit:'mg/dL',  tea:20, lot:'CL-2601', exp:'' },
    { id:'ALB_L1',   name:'Serum Albumin',     level:'L1', mean:4.20, sd:0.15, unit:'g/dL',   tea:10, lot:'CL-2601', exp:'' },
    { id:'HB_L1',    name:'Hemoglobin (CBC)',  level:'L1', mean:13.5, sd:0.35, unit:'g/dL',   tea:7,  lot:'HM-2601', exp:'' },
    { id:'HB_L2',    name:'Hemoglobin (CBC)',  level:'L2', mean:7.8,  sd:0.25, unit:'g/dL',   tea:7,  lot:'HM-2602', exp:'' },
    { id:'WBC_L1',   name:'WBC Count (CBC)',   level:'L1', mean:7.20, sd:0.35, unit:'10³/µL', tea:15, lot:'HM-2601', exp:'' },
    { id:'PLT_L1',   name:'Platelets (CBC)',   level:'L1', mean:240,  sd:14.0, unit:'10³/µL', tea:25, lot:'HM-2601', exp:'' },
    { id:'TSH_L1',   name:'TSH Control',       level:'L1', mean:2.20, sd:0.15, unit:'µIU/mL', tea:20, lot:'IM-2601', exp:'' },
    { id:'TSH_L2',   name:'TSH Control',       level:'L2', mean:12.5, sd:0.85, unit:'µIU/mL', tea:20, lot:'IM-2602', exp:'' },
    { id:'PT_L1',    name:'PT / INR Control',  level:'L1', mean:12.4, sd:0.50, unit:'sec',    tea:15, lot:'CG-2601', exp:'' }
  ];

  function getQcControlsList(){
    if(!Array.isArray(state.qcControls) || !state.qcControls.length){
      state.qcControls = JSON.parse(JSON.stringify(DEFAULT_QC_CONTROLS));
    }
    return state.qcControls;
  }

  function evaluateWestgard(runs){
    const zList = runs.map(r => (r.sd > 0 ? (r.val - r.mean) / r.sd : 0));
    return runs.map((r, i)=>{
      const z = zList[i];
      const prevZ = i > 0 ? zList[i-1] : null;
      let status = 'PASS', cls = 'qc-rule-pass', ruleReason = 'In-Control';
      if(Math.abs(z) >= 3){
        status = '1-3s REJECT'; cls = 'qc-rule-rej'; ruleReason = 'Random error (≥ 3 SD)';
      }else if(prevZ !== null && ((z >= 2 && prevZ >= 2) || (z <= -2 && prevZ <= -2))){
        status = '2-2s REJECT'; cls = 'qc-rule-rej'; ruleReason = 'Systematic error (2 consecutive ≥ 2 SD same side)';
      }else if(prevZ !== null && Math.abs(z - prevZ) >= 4){
        status = 'R-4s REJECT'; cls = 'qc-rule-rej'; ruleReason = 'Random error (jump ≥ 4 SD)';
      }else if(i >= 3 && (zList.slice(i-3, i+1).every(v => v >= 1) || zList.slice(i-3, i+1).every(v => v <= -1))){
        status = '4-1s REJECT'; cls = 'qc-rule-rej'; ruleReason = 'Systematic shift (4 consecutive ≥ 1 SD same side)';
      }else if(i >= 9 && (zList.slice(i-9, i+1).every(v => v > 0) || zList.slice(i-9, i+1).every(v => v < 0))){
        status = '10x REJECT'; cls = 'qc-rule-rej'; ruleReason = 'Systematic shift (10 consecutive on same side of Mean)';
      }else if(Math.abs(z) >= 2){
        status = '1-2s WARN'; cls = 'qc-rule-warn'; ruleReason = 'Warning trigger (≥ 2 SD)';
      }
      return Object.assign({}, r, { z, status, cls, ruleReason });
    });
  }

  function computeQcMonthlyStats(evalRuns, ctrl){
    const n = evalRuns.length;
    if(!n) return { n:0, obsMean:null, obsSd:null, cv:null, bias:null, sigma:null, passRate:100, rejCount:0, warnCount:0 };
    const vals = evalRuns.map(r => Number(r.val));
    const obsMean = vals.reduce((a,b)=>a+b, 0) / n;
    const variance = n > 1 ? vals.reduce((a,b)=>a + Math.pow(b - obsMean, 2), 0) / (n - 1) : 0;
    const obsSd = Math.sqrt(variance);
    const cv = obsMean ? (obsSd / Math.abs(obsMean)) * 100 : 0;
    const targetMean = ctrl ? Number(ctrl.mean) : Number(evalRuns[n-1].mean || obsMean);
    const bias = targetMean ? ((obsMean - targetMean) / targetMean) * 100 : 0;
    const tea = ctrl && ctrl.tea ? Number(ctrl.tea) : 10;
    const sigma = cv > 0 ? (tea - Math.abs(bias)) / cv : null;
    const rejCount = evalRuns.filter(r => r.cls === 'qc-rule-rej').length;
    const warnCount = evalRuns.filter(r => r.cls === 'qc-rule-warn').length;
    const passRate = Math.round(((n - rejCount) / n) * 100);
    return { n, obsMean, obsSd, cv, bias, sigma, tea, passRate, rejCount, warnCount };
  }

  function buildLeveyJenningsSvg(evalRuns, ctrl){
    const W = 680, H = 200, pl = 48, pr = 18, pt = 16, pb = 28;
    const yZ = z => pt + ((3.5 - Math.max(-3.5, Math.min(3.5, z))) / 7) * (H - pt - pb);
    const band = (zTop, zBot, fill) => `<rect x="${pl}" y="${yZ(zTop).toFixed(1)}" width="${W-pl-pr}" height="${(yZ(zBot)-yZ(zTop)).toFixed(1)}" fill="${fill}"/>`;
    const bands =
      band(3.5, 2, 'rgba(239,68,68,.06)') +
      band(2, 1, 'rgba(245,158,11,.06)') +
      band(1, -1, 'rgba(13,148,136,.06)') +
      band(-1, -2, 'rgba(245,158,11,.06)') +
      band(-2, -3.5, 'rgba(239,68,68,.06)');
    const gridLines = [3,2,1,0,-1,-2,-3].map(z=>{
      const y = yZ(z).toFixed(1);
      const col = Math.abs(z)===3 ? '#ef4444' : Math.abs(z)===2 ? '#d97706' : z===0 ? '#0d9488' : '#94a3b8';
      const dash = z===0 ? '' : 'stroke-dasharray="4,3"';
      return `<line x1="${pl}" y1="${y}" x2="${W-pr}" y2="${y}" stroke="${col}" stroke-width="${z===0?1.8:1}" ${dash}/>` +
             `<text x="${pl-6}" y="${parseFloat(y)+3}" text-anchor="end" font-size="9.5" fill="${col}" font-weight="700">${z>0?'+'+z+'SD':z===0?'Mean':z+'SD'}</text>`;
    }).join('');
    const pts = evalRuns.slice(-30);
    const xAt = i => pts.length<=1 ? (pl + (W-pl-pr)/2) : (pl + (i/(pts.length-1))*(W-pl-pr));
    const poly = pts.map((p,i)=>`${xAt(i).toFixed(1)},${yZ(p.z).toFixed(1)}`).join(' ');
    const stepLbl = Math.max(1, Math.ceil(pts.length / 8));
    const dots = pts.map((p,i)=>{
      const cx = xAt(i).toFixed(1), cy = yZ(p.z).toFixed(1);
      const col = p.cls==='qc-rule-rej' ? '#dc2626' : p.cls==='qc-rule-warn' ? '#d97706' : '#16a34a';
      const dStr = (p.ts || '').slice(5, 10);
      const xLbl = (i % stepLbl === 0 || i === pts.length - 1)
        ? `<text x="${cx}" y="${H-8}" text-anchor="middle" font-size="9" fill="#64748b">${dStr}</text>` : '';
      return `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${col}" stroke="#fff" stroke-width="1.5"><title>${p.ts.slice(0,16).replace('T',' ')} | ${p.val} (${p.z>=0?'+':''}${p.z.toFixed(2)} SD) — ${p.status}${p.note ? ' | ' + p.note : ''}</title></circle>${xLbl}`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:215px;display:block">${bands}${gridLines}${pts.length>1?`<polyline fill="none" stroke="#2563eb" stroke-width="2" points="${poly}"/>`:''}${dots}</svg>`;
  }

  function printMonthlyQcReport(ctrl, evalRuns, stats, monthLabel){
    const svg = buildLeveyJenningsSvg(evalRuns, ctrl);
    const rows = evalRuns.map((r, idx) => `<tr>
      <td>${idx+1}</td><td>${fmtDate(r.ts)}</td><td><b>${r.val}</b> ${esc(ctrl?.unit||'')}</td>
      <td>${r.z>=0?'+':''}${r.z.toFixed(2)} SD</td>
      <td style="font-weight:800;color:${r.cls==='qc-rule-rej'?'#dc2626':(r.cls==='qc-rule-warn'?'#d97706':'#059669')}">${esc(r.status)}</td>
      <td>${esc(r.note || '—')}</td><td>${esc(r.by || 'Admin')}</td>
    </tr>`).join('');
    const w = window.open('', '_blank', 'width=860,height=980');
    if(!w){ toast('Allow pop-ups to print QC report', 'warn'); return; }
    w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>QC Report — ${esc(ctrl?.name||'QC')}</title>
      <style>
        body{font-family:Segoe UI,Tahoma,Arial,sans-serif;margin:0;padding:18mm 14mm;color:#0f172a;font-size:12px}
        .hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0d9488;padding-bottom:10px;margin-bottom:12px}
        .hdr h1{margin:0;font-size:18px;color:#0f2942}
        .meta{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px}
        .kpis{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-bottom:12px}
        .kpi{border:1px solid #cbd5e1;border-radius:8px;padding:6px;text-align:center}
        .kpi .l{font-size:10px;color:#64748b;font-weight:700}.kpi .v{font-size:14px;font-weight:800;color:#0f2942;margin-top:2px}
        .chart{border:1px solid #cbd5e1;border-radius:8px;padding:8px;margin-bottom:12px}
        table{width:100%;border-collapse:collapse;font-size:11px;margin-bottom:16px}
        th,td{border:1px solid #cbd5e1;padding:5px 6px;text-align:center}
        th{background:#0f2942;color:#fff}
        .sigs{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:24px;text-align:center}
        .sig-line{border-top:1px dashed #64748b;margin-top:34px;padding-top:4px;font-weight:700;color:#334155}
        @media print{@page{size:A4;margin:10mm}}
      </style></head><body>
      <div class="hdr">
        <div><h1>${esc(state.settings.labName || 'AAHL LAB')} — تقرير ضبط الجودة (Internal QC)</h1>
        <div style="color:#475569;margin-top:3px">ISO 15189 Westgard Multi-Rule &amp; Levey-Jennings Report</div></div>
        <div style="text-align:left;direction:ltr"><b>Period:</b> ${esc(monthLabel)}<br><b>Printed:</b> ${new Date().toLocaleDateString('en-GB')}</div>
      </div>
      <div class="meta">
        <div><b>Analyte:</b> ${esc(ctrl?.name||'')} (${esc(ctrl?.level||'L1')})</div>
        <div><b>Target Mean ± SD:</b> ${ctrl?.mean} ± ${ctrl?.sd} ${esc(ctrl?.unit||'')}</div>
        <div><b>Control Lot:</b> ${esc(ctrl?.lot||'—')}</div>
        <div><b>TEa (CLIA):</b> ${ctrl?.tea||10}%</div>
      </div>
      <div class="kpis">
        <div class="kpi"><div class="l">Runs (N)</div><div class="v">${stats.n}</div></div>
        <div class="kpi"><div class="l">Obs Mean</div><div class="v">${stats.obsMean!=null?stats.obsMean.toFixed(2):'—'}</div></div>
        <div class="kpi"><div class="l">Obs SD</div><div class="v">${stats.obsSd!=null?stats.obsSd.toFixed(2):'—'}</div></div>
        <div class="kpi"><div class="l">CV %</div><div class="v">${stats.cv!=null?stats.cv.toFixed(2)+'%':'—'}</div></div>
        <div class="kpi"><div class="l">Bias %</div><div class="v">${stats.bias!=null?(stats.bias>=0?'+':'')+stats.bias.toFixed(2)+'%':'—'}</div></div>
        <div class="kpi"><div class="l">Sigma (σ)</div><div class="v">${stats.sigma!=null?stats.sigma.toFixed(2)+'σ':'—'}</div></div>
      </div>
      <div class="chart">${svg}</div>
      <table><thead><tr><th>#</th><th>Date/Time</th><th>Value</th><th>Z-Score</th><th>Westgard Status</th><th>Corrective Action / Note</th><th>Operator</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="sigs">
        <div class="sig-line">مسؤول الجودة (QC Officer)</div>
        <div class="sig-line">مدير المعمل — ${esc(state.settings.doctor || 'Dr. Ahmed Saleh')}</div>
      </div>
      <script>window.onload=function(){window.print();};<\/script>
<!-- ==================== LIS v4.0 WAITING-ROOM QUEUE TV DISPLAY ==================== -->
<div id="queueTvOverlay" class="qtv-overlay" style="display:none" dir="rtl" aria-label="شاشة انتظار المرضى">
  <header class="qtv-header">
    <div class="qtv-brand">
      <div class="qtv-logo">🧪</div>
      <div>
        <div class="qtv-title" id="qtvLabTitle">AAHL LAB — شاشة متابعة النتائج</div>
        <div class="qtv-sub">Live Patient Queue &amp; Results Board · تحديث لحظي تلقائي</div>
      </div>
    </div>
    <div class="qtv-clock-wrap">
      <div class="qtv-clock" id="qtvClock">--:--:--</div>
      <div class="qtv-date" id="qtvDate">--</div>
    </div>
    <div class="qtv-actions">
      <button type="button" class="qtv-btn" id="qtvPopoutBtn" title="فتح في نافذة مستقلة للشاشة الثانية">🪟 شاشة ثانية</button>
      <button type="button" class="qtv-btn" id="qtvVoiceBtn" title="تفعيل / إيقاف النداء الصوتي بالعربية">🔇 الصوت: مغلق</button>
      <button type="button" class="qtv-btn" id="qtvPrivacyBtn" title="إخفاء أو إظهار الاسم الكامل للخصوصية">👁️ الاسم كامل</button>
      <button type="button" class="qtv-btn qtv-btn-accent" id="qtvFsBtn" title="ملء الشاشة">⛶ ملء الشاشة</button>
      <button type="button" class="qtv-btn qtv-btn-close" id="qtvCloseBtn" title="إغلاق شاشة الانتظار">✕</button>
    </div>
  </header>

  <main class="qtv-grid">
    <section class="qtv-col qtv-col-ready">
      <div class="qtv-col-hdr">
        <span class="qtv-dot qtv-dot-green"></span>
        <h2>جاهز للاستلام (Ready)</h2>
        <span class="qtv-count" id="qtvReadyCount">0</span>
      </div>
      <div class="qtv-list" id="qtvReadyList"></div>
    </section>

    <section class="qtv-col qtv-col-prog">
      <div class="qtv-col-hdr">
        <span class="qtv-dot qtv-dot-amber"></span>
        <h2>جاري التحليل بالمختبر (In Progress)</h2>
        <span class="qtv-count" id="qtvProgCount">0</span>
      </div>
      <div class="qtv-list" id="qtvProgList"></div>
    </section>
  </main>

  <footer class="qtv-footer">
    <span>🏥 AAHL LAB · Powered &amp; Supervised by Dr. Ahmed Saleh · 01150045554</span>
    <span id="qtvSyncBadge">⚡ Dual-Screen Live Sync Active (0ms)</span>
  </footer>
</div>

</body></html>`);
    w.document.close();
  }

  function renderQcAndInventory(){
    document.getElementById('qcTabQc').style.display = ui.qcTab==='qc' ? 'block' : 'none';
    document.getElementById('qcTabInv').style.display = ui.qcTab==='inv' ? 'block' : 'none';
    document.querySelectorAll('#qcTabs .v3-tab').forEach(b=>b.classList.toggle('active', b.dataset.qctab===ui.qcTab));

    const controls = getQcControlsList();
    const sel = document.getElementById('qcAnalyte');
    const prevSel = sel ? sel.value : '';
    if(sel){
      sel.innerHTML = controls.map(c =>
        `<option value="${esc(c.id)}" data-mean="${c.mean}" data-sd="${c.sd}">${esc(c.name)} ${esc(c.level)} (Mean ${c.mean}, SD ${c.sd}${c.unit ? ' ' + esc(c.unit) : ''}${c.lot ? ' · Lot ' + esc(c.lot) : ''})</option>`
      ).join('');
      if(prevSel && controls.some(c => c.id === prevSel)) sel.value = prevSel;
      else if(controls.length) sel.value = controls[0].id;
    }

    const analyte = sel?.value || (controls[0] && controls[0].id) || 'GLU_L1';
    const curCtrl = controls.find(c => c.id === analyte) || controls[0];
    if(curCtrl && document.activeElement !== document.getElementById('qcMean') && document.activeElement !== document.getElementById('qcSd')){
      const mIn = document.getElementById('qcMean');
      const sIn = document.getElementById('qcSd');
      if(mIn && !mIn.dataset.userEdited) mIn.value = curCtrl.mean;
      if(sIn && !sIn.dataset.userEdited) sIn.value = curCtrl.sd;
    }

    // Populate Month Filter
    const mSel = document.getElementById('qcMonthFilter');
    const monthsSet = new Set((state.qcLogs || []).map(r => (r.ts || '').slice(0, 7)).filter(Boolean));
    monthsSet.add(new Date().toISOString().slice(0, 7));
    const curMonthVal = mSel ? mSel.value : 'ALL';
    if(mSel){
      const sortedM = Array.from(monthsSet).sort((a,b)=>b.localeCompare(a));
      mSel.innerHTML = '<option value="ALL">📅 كل الشهور</option>' + sortedM.map(m => `<option value="${m}">${m}</option>`).join('');
      mSel.value = (curMonthVal && (curMonthVal === 'ALL' || monthsSet.has(curMonthVal))) ? curMonthVal : 'ALL';
    }
    const activeMonth = mSel ? mSel.value : 'ALL';

    const metaEl = document.getElementById('qcCtrlMetaLine');
    if(metaEl && curCtrl){
      metaEl.innerHTML =
        `<span>🧪 <b>${esc(curCtrl.name)} (${esc(curCtrl.level)})</b></span>` +
        `<span>🏷️ Lot: <b>${esc(curCtrl.lot || '—')}</b></span>` +
        `<span>🎯 TEa (CLIA): <b>${curCtrl.tea || 10}%</b></span>` +
        (curCtrl.exp ? `<span>⏳ الصلاحية: <b>${esc(curCtrl.exp)}</b></span>` : '') +
        `<span>🛡️ القواعد المفعّلة: <b>1-3s · 2-2s · R-4s · 4-1s · 10x · 1-2s</b></span>`;
    }

    const runsRaw = (state.qcLogs||[]).filter(r =>
      r.analyte === analyte && (activeMonth === 'ALL' || (r.ts || '').slice(0, 7) === activeMonth)
    );
    const evalRuns = evaluateWestgard(runsRaw);
    const stats = computeQcMonthlyStats(evalRuns, curCtrl);

    // Render ISO 15189 KPI Bar
    const kpiBar = document.getElementById('qcStatsKpiBar');
    if(kpiBar){
      const sigColor = stats.sigma == null ? '#64748b' : (stats.sigma >= 6 ? '#059669' : (stats.sigma >= 4 ? '#0d9488' : (stats.sigma >= 3 ? '#d97706' : '#dc2626')));
      const sigTag = stats.sigma == null ? '—' : (stats.sigma >= 6 ? 'World Class' : (stats.sigma >= 4 ? 'Good' : (stats.sigma >= 3 ? 'Marginal' : 'Action Needed')));
      kpiBar.innerHTML =
        `<div class="v3-subcard" style="padding:8px 10px;text-align:center"><div style="font-size:11px;color:var(--muted);font-weight:700">القراءات (N)</div><div style="font-size:16px;font-weight:800;color:var(--navy)">${stats.n}</div><div style="font-size:10.5px;color:${stats.rejCount?'#dc2626':'#059669'};font-weight:700">Pass ${stats.passRate}%</div></div>` +
        `<div class="v3-subcard" style="padding:8px 10px;text-align:center"><div style="font-size:11px;color:var(--muted);font-weight:700">Observed Mean</div><div style="font-size:16px;font-weight:800;color:var(--navy)">${stats.obsMean!=null?stats.obsMean.toFixed(2):'—'}</div><div style="font-size:10.5px;color:var(--muted)">Target: ${curCtrl?curCtrl.mean:'—'}</div></div>` +
        `<div class="v3-subcard" style="padding:8px 10px;text-align:center"><div style="font-size:11px;color:var(--muted);font-weight:700">Observed SD</div><div style="font-size:16px;font-weight:800;color:var(--navy)">${stats.obsSd!=null?stats.obsSd.toFixed(2):'—'}</div><div style="font-size:10.5px;color:var(--muted)">Target: ${curCtrl?curCtrl.sd:'—'}</div></div>` +
        `<div class="v3-subcard" style="padding:8px 10px;text-align:center"><div style="font-size:11px;color:var(--muted);font-weight:700">CV % (Precision)</div><div style="font-size:16px;font-weight:800;color:var(--navy)">${stats.cv!=null?stats.cv.toFixed(2)+'%':'—'}</div><div style="font-size:10.5px;color:var(--muted)">Imprecision</div></div>` +
        `<div class="v3-subcard" style="padding:8px 10px;text-align:center"><div style="font-size:11px;color:var(--muted);font-weight:700">Bias % (Accuracy)</div><div style="font-size:16px;font-weight:800;color:var(--navy)">${stats.bias!=null?(stats.bias>=0?'+':'')+stats.bias.toFixed(2)+'%':'—'}</div><div style="font-size:10.5px;color:var(--muted)">Shift vs Target</div></div>` +
        `<div class="v3-subcard" style="padding:8px 10px;text-align:center;border-color:${sigColor}"><div style="font-size:11px;color:var(--muted);font-weight:700">Six Sigma (σ)</div><div style="font-size:16px;font-weight:900;color:${sigColor}">${stats.sigma!=null?stats.sigma.toFixed(2)+'σ':'—'}</div><div style="font-size:10.5px;font-weight:800;color:${sigColor}">${sigTag}</div></div>`;
    }

    const chartBox = document.getElementById('ljChartBox');
    if(chartBox){
      chartBox.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px">
        <div style="font-size:12.5px;font-weight:800;color:var(--navy)">📈 Levey-Jennings Chart — ${esc(curCtrl ? curCtrl.name + ' (' + curCtrl.level + ')' : analyte)} (${Math.min(30, evalRuns.length)} runs)</div>
        <div style="font-size:11px;color:var(--muted)">🟢 PASS · 🟡 1-2s WARN · 🔴 REJECT (1-3s / 2-2s / R-4s / 4-1s / 10x)</div>
      </div>` + buildLeveyJenningsSvg(evalRuns, curCtrl);
    }

    const qcTb = document.getElementById('qcLogTbody');
    if(qcTb){
      qcTb.innerHTML = evalRuns.length ? evalRuns.slice().reverse().map(r=>`<tr style="${r.cls==='qc-rule-rej'?'background:rgba(239,68,68,.06)':''}">
        <td>${fmtDate(r.ts)}</td><td><strong>${esc(curCtrl?curCtrl.name+' '+curCtrl.level:r.analyte)}</strong></td>
        <td><b>${r.val}</b> ${esc(curCtrl?.unit||'')}</td>
        <td>${r.z>=0?'+':''}${r.z.toFixed(2)} SD</td>
        <td><span class="${r.cls}" title="${esc(r.ruleReason||'')}">${r.status}</span></td>
        <td style="max-width:200px">
          ${r.note ? `<span style="font-size:12px">${esc(r.note)}</span> ` : ''}
          ${r.cls==='qc-rule-rej' ? `<button type="button" class="btn-outline btn-sm" data-qc-ca="${esc(r.id)}" style="font-size:11px;padding:2px 6px">📝 ${r.note?'تعديل الإجراء':'تسجيل إجراء تصحيحي'}</button>` : (!r.note ? '<span style="color:var(--muted)">—</span>' : '')}
        </td>
        <td>${esc(r.by||'Admin')}</td>
        <td><button type="button" class="btn-outline btn-sm" data-qc-del="${esc(r.id)}">✕</button></td>
      </tr>`).join('') : '<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:16px">سجّل قراءة الـ QC اليومية من الأعلى لرسم مخطط Levey-Jennings وحساب CV% و Six Sigma تلقائياً.</td></tr>';
    }

    const invTb = document.getElementById('invTbody');
    if(invTb){
      const list = state.reagents || [];
      const now = Date.now();
      invTb.innerHTML = list.length ? list.map(r=>{
        const days = r.expiry ? Math.ceil((new Date(r.expiry).getTime() - now)/86400000) : 999;
        let badge = '<span class="chip chip-green">OK</span>';
        if(days <= 0) badge = '<span class="chip chip-red">Expired</span>';
        else if(days <= 30) badge = `<span class="chip chip-amber">Exp in ${days}d</span>`;
        else if(Number(r.qty) <= Number(r.minQty||2)) badge = '<span class="chip chip-red">Low Stock</span>';
        const linkedCodes = Array.isArray(r.testCodes) ? r.testCodes : String(r.testCodes||'').split(/[\s,;]+/).filter(Boolean);
        return `<tr>
          <td><strong>${esc(r.name)}</strong>${linkedCodes.length ? `<div style="font-size:10.5px;color:var(--teal);margin-top:2px">🔗 Auto-deduct: ${esc(linkedCodes.join(', '))}</div>` : ''}</td><td>${esc(r.lot||'—')}</td>
          <td><strong>${r.qty}</strong> <span style="font-size:11px;color:var(--muted)">(min ${r.minQty||2})</span></td>
          <td>${esc(r.expiry||'—')}</td><td>${badge}</td>
          <td><div style="display:flex;gap:4px">
            <button type="button" class="btn-outline btn-sm" data-inv-adj="${esc(r.id)}" data-delta="-1">−1</button>
            <button type="button" class="btn-outline btn-sm" data-inv-adj="${esc(r.id)}" data-delta="1">+1</button>
            <button type="button" class="btn-outline btn-sm" data-inv-del="${esc(r.id)}">✕</button>
          </div></td>
        </tr>`;
      }).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--muted)">No reagents added yet.</td></tr>';
    }
  }

  function renderAuditTrail(){
    const tb = document.getElementById('auditLogTbody');
    if(!tb) return;
    const keyInp = document.getElementById('setGeminiKey');
    if(keyInp) keyInp.value = state.settings.geminiApiKey || '';
    const keyInpAi = document.getElementById('setGeminiKeyAi');
    if(keyInpAi) keyInpAi.value = state.settings.geminiApiKey || '';
    const logs = state.auditLog || [];
    tb.innerHTML = logs.length ? logs.slice(0,80).map(a=>`<tr>
      <td style="white-space:nowrap">${fmtDate(a.ts)}</td>
      <td><span class="chip chip-slate">${esc(a.role)}</span></td>
      <td><strong>${esc(a.action)}</strong></td>
      <td>${esc(a.details)}</td>
    </tr>`).join('') : '<tr><td colspan="4" style="text-align:center;color:var(--muted)">No audit events recorded yet.</td></tr>';
  }

  // Event Listeners for v3.0
  
  /* ==================== TOGGLEABLE MOBILE VIEW MODE (📱 / 🖥️) ==================== */
  function initMobileMode(){
    const saved = lsGet('aahl_mobile_mode_pref', '');
    let isMob;
    if(saved === 'mobile') isMob = true;
    else if(saved === 'desktop') isMob = false;
    else isMob = window.innerWidth <= 900;
    applyMobileMode(isMob, false);
  }
  function applyMobileMode(on, showMsg){
    document.body.classList.toggle('mobile-mode', !!on);
    const btn = document.getElementById('btnMobileMode');
    if(btn){
      btn.classList.toggle('active-mob', !!on);
      btn.innerHTML = on ? '<svg class="aahl-ico" width="16" height="16" aria-hidden="true"><use href="#ico-phone"/></svg>' : '<svg class="aahl-ico" width="16" height="16" aria-hidden="true"><use href="#ico-desktop"/></svg>';
      btn.title = on ? 'وضع الموبايل مفعّل — اضغط للتحويل لوضع الديسكتوب' : 'وضع الديسكتوب مفعّل — اضغط للتحويل لوضع الموبايل';
    }
    if(showMsg){
      toast(on ? '📱 تم التحويل إلى شاشة الموبايل' : '🖥️ تم التحويل إلى شاشة الديسكتوب', 'ok');
    }
  }
  document.getElementById('btnMobileMode')?.addEventListener('click', ()=>{
    const next = !document.body.classList.contains('mobile-mode');
    lsSet('aahl_mobile_mode_pref', next ? 'mobile' : 'desktop');
    applyMobileMode(next, true);
  });
  document.getElementById('benchMobileSelect')?.addEventListener('change', e=>{
    if(e.target.value){
      ui.benchVisitId = e.target.value;
      renderBench();
    }
  });
  document.getElementById('bsbApproveBtn')?.addEventListener('click', ()=>{
    document.getElementById('benchApproveBtn')?.click();
  });
  
  /* ==================== EYE HIDE/SHOW HANDLERS & PRINT PREVIEW MODE ==================== */
  function setCleanPreviewMode(on){
    const m = document.getElementById('reportModal');
    if(!m) return;
    m.classList.toggle('clean-preview', !!on);
    const btn = document.getElementById('toggleCleanPreviewBtn');
    if(btn) btn.textContent = on ? '⚙️ Edit Layout' : '👁️ Print Preview';
  }
  function openPrintPreview(visitId){
    openReportModal(visitId);
    setCleanPreviewMode(true);
  }
  document.getElementById('toggleCleanPreviewBtn')?.addEventListener('click', ()=>{
    const m = document.getElementById('reportModal');
    setCleanPreviewMode(!m?.classList.contains('clean-preview'));
  });
  document.getElementById('bsbPreviewBtn')?.addEventListener('click', ()=>{
    if(ui.benchVisitId) openPrintPreview(ui.benchVisitId);
  });
  document.addEventListener('click', e=>{
    if(e.target.id === 'benchPreviewBtn' && ui.benchVisitId){
      openPrintPreview(ui.benchVisitId);
      return;
    }
    if(e.target.id === 'exitCleanPreviewInlineBtn'){
      setCleanPreviewMode(false);
      return;
    }
    const prevAct = e.target.closest('[data-action="print-preview"]');
    if(prevAct){
      e.preventDefault(); e.stopPropagation();
      openPrintPreview(prevAct.dataset.id);
      return;
    }
    // Toggle Hide/Show whole test on patient report
    const eyeTest = e.target.closest('[data-toggle-hide-test]');
    if(eyeTest && ui.benchVisitId){
      e.preventDefault(); e.stopPropagation();
      const code = eyeTest.getAttribute('data-toggle-hide-test');
      const v = state.visits.find(x=>x.id===ui.benchVisitId);
      if(v && code){
        if(!v.hiddenTests) v.hiddenTests = {};
        v.hiddenTests[code] = !v.hiddenTests[code];
        if(!v.hiddenTests[code]) delete v.hiddenTests[code];
        v.updatedAt = new Date().toISOString();
        saveState();
        renderBench();
        toast(v.hiddenTests[code] ? `🙈 تم إخفاء (${code}) من تقرير المريض` : `👁️ تم إظهار (${code}) في تقرير المريض`, 'ok');
      }
      return;
    }
    // Toggle Hide/Show individual field in Urine / Stool / Semen on patient report
    const eyeField = e.target.closest('[data-toggle-hide-field]');
    if(eyeField && ui.benchVisitId){
      e.preventDefault(); e.stopPropagation();
      const code = eyeField.getAttribute('data-toggle-hide-field');
      const fk = eyeField.getAttribute('data-field-key');
      const v = state.visits.find(x=>x.id===ui.benchVisitId);
      if(v && code && fk){
        if(!v.hiddenStructFields) v.hiddenStructFields = {};
        if(!v.hiddenStructFields[code]) v.hiddenStructFields[code] = {};
        v.hiddenStructFields[code][fk] = !v.hiddenStructFields[code][fk];
        if(!v.hiddenStructFields[code][fk]) delete v.hiddenStructFields[code][fk];
        v.updatedAt = new Date().toISOString();
        saveState();
        renderBench();
        toast(v.hiddenStructFields[code][fk] ? `🙈 تم إخفاء خانة "${fk}" من التقرير` : `👁️ تم إظهار خانة "${fk}" في التقرير`, 'ok');
      }
      return;
    }
  });

  document.getElementById('bsbReportBtn')?.addEventListener('click', ()=>{
    if(ui.benchVisitId) openReportModal(ui.benchVisitId);
  });
  document.getElementById('bsbWaPdfBtn')?.addEventListener('click', ()=>{
    if(ui.benchVisitId) openWhatsAppPdfFlow(ui.benchVisitId, false);
  });
  // Flash Saved badge on bench input edits
  
  document.getElementById('benchWorkspace')?.addEventListener('change', e=>{
    const qp = e.target.closest('[data-quick-pick-for]');
    if(!qp || !qp.value) return;
    const code = qp.getAttribute('data-quick-pick-for');
    const inp = document.querySelector(`#benchWorkspace input[data-res-code="${code}"]`);
    if(inp){
      inp.value = qp.value;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });

  document.getElementById('benchWorkspace')?.addEventListener('input', ()=>{
    const av = state.visits.find(x=>x.id===ui.benchVisitId);
    if(av) av.updatedAt = new Date().toISOString();
    const b = document.getElementById('bsbSavedBadge');
    if(b){
      b.textContent = '⏳ Saving...';
      clearTimeout(window._bsbTimer);
      window._bsbTimer = setTimeout(()=>{ b.textContent = '✓ Saved'; }, 700);
    }
  });
  initMobileMode();

  document.getElementById('btnDarkMode')?.addEventListener('click', ()=>{
    ui.darkMode = !ui.darkMode;
    lsSet('aahl_lis_dark', ui.darkMode ? '1' : '0');
    applyThemeAndLang();
  });
  document.getElementById('btnLangToggle')?.addEventListener('click', ()=>{
    ui.lang = ui.lang === 'ar' ? 'en' : 'ar';
    lsSet('aahl_lis_lang', ui.lang);
    applyThemeAndLang();
    if(typeof closeTopbarMenuPopover === 'function') closeTopbarMenuPopover();
  });
  document.querySelectorAll('.t-dot').forEach(btn=>btn.addEventListener('click', ()=>{
    ui.accent = btn.dataset.accent;
    lsSet('aahl_lis_accent', ui.accent);
    applyThemeAndLang();
  }));
  document.getElementById('visitViewToggle')?.addEventListener('click', e=>{
    const b = e.target.closest('button[data-vmode]'); if(!b) return;
    ui.visitViewMode = b.dataset.vmode;
    lsSet('aahl_lis_view_mode', ui.visitViewMode);
    applyThemeAndLang();
    renderVisits();
  });
  document.getElementById('activeRoleSelect')?.addEventListener('change', async e=>{
    const prevRole = ui.activeRole || 'Admin';
    const nextRole = e.target.value;
    if(String(prevRole).toLowerCase() === 'reception' && String(nextRole).toLowerCase() !== 'reception'){
      const typed = window.prompt('🔐 أدخل كلمة مرور المعمل الرئيسية للترقية من صلاحية الاستقبال (Reception):');
      if(!typed || !typed.trim()){
        e.target.value = prevRole;
        toast('⛔ تم إلغاء تغيير الصلاحية', 'warn');
        return;
      }
      let verified = false;
      try{
        if(window.AAHLAuthGate && typeof window.AAHLAuthGate.verifyPasswordAgainstRecord === 'function'){
          const rawRec = localStorage.getItem('aahl_lis_master_hash_v2');
          const rec = rawRec ? JSON.parse(rawRec) : { legacyPlain: (localStorage.getItem('aahl_lis_master_pwd_v1') || 'aahl2026') };
          verified = await window.AAHLAuthGate.verifyPasswordAgainstRecord(typed.trim(), rec);
        }
      }catch(_){}
      if(!verified){
        e.target.value = prevRole;
        logAudit('Blocked Role Escalation', `Failed attempt ${prevRole} -> ${nextRole}`);
        toast('⛔ كلمة المرور غير صحيحة — تم منع تصعيد الصلاحية', 'err');
        return;
      }
    }
    ui.activeRole = nextRole;
    if(state && state.settings) state.settings.currentRole = ui.activeRole;
    lsSet('aahl_lis_role', ui.activeRole);
    logAudit('Role Changed', `Switched ${prevRole} -> ${ui.activeRole}`);
    updateBatchApproveNormalButton();
    toast(`Active role: ${ui.activeRole}`);
  });
  document.getElementById('btnBatchApproveNormal')?.addEventListener('click', batchApproveNormalVisits);

  // Global Keyboard Shortcuts (F2 = New Visit, F3 = Barcode/Search Focus, Ctrl+K = Command Palette)
  document.addEventListener('keydown', e=>{
    if((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k'){
      e.preventDefault();
      toggleCommandPalette();
      return;
    }
    if(e.key === 'F2'){ e.preventDefault(); switchView('register'); }
    if(e.key === 'F3'){ e.preventDefault(); const inp = document.getElementById('topBarcodeInput') || document.getElementById('visitSearch'); if(inp){ inp.focus(); inp.select(); } }
    if(e.key === 'Escape'){
      closeTopbarMenuPopover();
      closeVisitActionSheet();
      closeCommandPalette();
    }
  });

  /* ==================== LIS v4.31: TOPBAR POPOVER, DENSITY, STICKY REG BAR, ZEN SPLIT, ACTION SHEET & COMMAND PALETTE ==================== */
  function closeTopbarMenuPopover(){
    const pop = document.getElementById('tbMenuPopover');
    const btn = document.getElementById('tbMenuBtn');
    if(pop) pop.classList.remove('open');
    if(btn) btn.setAttribute('aria-expanded', 'false');
  }
  document.getElementById('tbMenuBtn')?.addEventListener('click', e=>{
    e.stopPropagation();
    const pop = document.getElementById('tbMenuPopover');
    const btn = document.getElementById('tbMenuBtn');
    if(!pop) return;
    const willOpen = !pop.classList.contains('open');
    pop.classList.toggle('open', willOpen);
    if(btn) btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  });
  document.addEventListener('click', e=>{
    if(!e.target.closest('#tbMenuWrap')) closeTopbarMenuPopover();
  });

  // Density Switch (#8)
  function toggleDensityMode(){
    ui.compactMode = !ui.compactMode;
    lsSet('aahl_lis_density', ui.compactMode ? 'compact' : 'comfortable');
    applyThemeAndLang();
    toast(ui.compactMode ? tUI('Compact Density ON', 'تم تفعيل الوضع المضغوط (Compact)') : tUI('Comfortable Density ON', 'تم تفعيل الوضع المريح (Comfortable)'));
  }
  document.getElementById('btnDensityToggle')?.addEventListener('click', toggleDensityMode);

  // Reception Sticky Bar Forwarding (#5)
  document.getElementById('regStickySaveNext')?.addEventListener('click', ()=>document.getElementById('saveAndNextBtn')?.click());
  document.getElementById('regStickySaveBench')?.addEventListener('click', ()=>document.getElementById('saveAndBenchBtn')?.click());
  document.getElementById('regStickySaveReceipt')?.addEventListener('click', ()=>document.getElementById('saveVisitBtn')?.click());

  // Bench Zen Split-View Controls (#4)
  document.addEventListener('click', e=>{
    if(e.target.closest('#benchZenToggleBtn')){ toggleBenchZenMode(); return; }
  });
  document.getElementById('blpRefreshBtn')?.addEventListener('click', renderBenchLivePreview);
  document.getElementById('blpExitZenBtn')?.addEventListener('click', ()=>toggleBenchZenMode(false));
  document.getElementById('blpFullReportBtn')?.addEventListener('click', ()=>{
    if(ui.benchVisitId) openReportModal(ui.benchVisitId);
  });

  // Visit Card Overflow Action Sheet (#2)
  function closeVisitActionSheet(){
    document.getElementById('visitActionSheetBackdrop')?.classList.remove('open');
    document.getElementById('visitActionSheet')?.classList.remove('open');
  }
  function openVisitActionSheet(visitId){
    const v = state.visits.find(x=>x.id===visitId);
    if(!v) return;
    const p = getPatient(v.patientId);
    const titleEl = document.getElementById('visitActionSheetTitle');
    const subEl = document.getElementById('visitActionSheetSub');
    const gridEl = document.getElementById('visitActionSheetGrid');
    if(!gridEl) return;
    if(titleEl) titleEl.textContent = p.name || v.id;
    if(subEl) subEl.textContent = `${v.id} • ${p.id}${p.phone ? ' • ' + p.phone : ''} • ${v.tests.length} ${tUI('tests','تحليل')}`;
    const items = [
      { act:'send-wa-pdf', cls:'vas-wa', icon:'📲', label:tUI('WhatsApp PDF','إرسال PDF واتساب'), id:v.id },
      { act:'print-preview', cls:'vas-prev', icon:'👁️', label:tUI('Print Preview','معاينة التقرير'), id:v.id },
      { act:'open-report', cls:'vas-rep', icon:'📄', label:tUI('A4 Report / Layout','التقرير A4 والترتيب'), id:v.id },
      { act:'open-receipt', cls:'', icon:'🧾', label:tUI('Print Receipt','إيصال الاستلام'), id:v.id },
      { act:'open-label', cls:'', icon:'🏷️', label:tUI('Tube Barcode','باركود الأنبوبة'), id:v.id },
      { act:'edit-patient', cls:'', icon:'👤', label:tUI('Patient Info','بيانات المريض'), id:v.id },
      { act:'edit-visit', cls:'', icon:'✏️', label:tUI('Edit Visit / Tests','تعديل الحالة والتحاليل'), id:v.id },
      { act:'open-history', cls:'', icon:'📈', label:tUI('Patient History','سجل التحاليل السابقة'), pid:p.id },
      { act:'delete-visit', cls:'vas-danger', icon:'🗑️', label:tUI('Delete Visit','حذف الحالة بالكامل'), id:v.id }
    ];
    if(visitHasCulture(v)){
      items.splice(3, 0, { act:'open-in-micro', cls:'vas-micro', icon:'🧫', label:tUI('Microbiology Culture','المزرعة (Micro)'), id:v.id });
    }
    gridEl.innerHTML = items.map(it => `
      <button type="button" class="vas-item ${it.cls}" data-action="${it.act}" ${it.id?`data-id="${esc(it.id)}"`:''} ${it.pid?`data-pid="${esc(it.pid)}"`:''}>
        <span class="vas-ic">${it.icon}</span>
        <span class="vas-lbl">${esc(it.label)}</span>
      </button>
    `).join('');
    document.getElementById('visitActionSheetBackdrop')?.classList.add('open');
    document.getElementById('visitActionSheet')?.classList.add('open');
  }
  document.addEventListener('click', e=>{
    const sheetBtn = e.target.closest('[data-visit-sheet]');
    if(sheetBtn){
      e.preventDefault();
      e.stopPropagation();
      openVisitActionSheet(sheetBtn.dataset.visitSheet);
      return;
    }
    if(e.target.closest('#visitActionSheetGrid [data-action]')){
      // Let global data-action listener run, then close sheet cleanly
      setTimeout(closeVisitActionSheet, 10);
    }
  });
  document.getElementById('visitActionSheetBackdrop')?.addEventListener('click', closeVisitActionSheet);
  document.getElementById('visitActionSheetClose')?.addEventListener('click', closeVisitActionSheet);

  // Floating Command Palette (Ctrl+K) (#1)
  let _cmdIdx = 0;
  let _cmdCurrentItems = [];
  function openCommandPalette(){
    const ov = document.getElementById('cmdPaletteOverlay');
    const inp = document.getElementById('cmdPaletteInput');
    if(!ov || !inp) return;
    closeTopbarMenuPopover();
    ov.classList.add('open');
    inp.value = '';
    _cmdIdx = 0;
    renderCommandPaletteResults('');
    setTimeout(()=>{ inp.focus(); }, 20);
  }
  function closeCommandPalette(){
    document.getElementById('cmdPaletteOverlay')?.classList.remove('open');
  }
  function toggleCommandPalette(){
    const ov = document.getElementById('cmdPaletteOverlay');
    if(ov && ov.classList.contains('open')) closeCommandPalette();
    else openCommandPalette();
  }
  function buildCommandPaletteItems(query){
    const q = String(query || '').trim().toLowerCase();
    const isAr = ui.lang === 'ar';
    const items = [];
    const views = [
      { id:'v-visits', group:isAr?'الشاشات':'Views', icon:'🏠', title:isAr?'قائمة الحالات (الرئيسية)':'Visits & Queue (Home)', sub:'visits queue dashboard', run:()=>switchView('visits') },
      { id:'v-register', group:isAr?'الشاشات':'Views', icon:'➕', title:isAr?'حجز زيارة جديدة (الاستقبال)':'New Visit / Reception', sub:'register new patient F2', run:()=>switchView('register') },
      { id:'v-bench', group:isAr?'الشاشات':'Views', icon:'🧪', title:isAr?'إدخال النتائج (Lab Bench)':'Results Entry (Lab Bench)', sub:'bench results entry', run:()=>switchView('bench') },
      { id:'v-fasttext', group:isAr?'الشاشات':'Views', icon:'📷', title:isAr?'الإدخال السريع وقراءة الصور AI':'Fast Text & AI Photo Scan', sub:'fasttext ocr ai scan', run:()=>switchView('fasttext') },
      { id:'v-micro', group:isAr?'الشاشات':'Views', icon:'🧫', title:isAr?'قسم الميكروبيولوجي والمزارع':'Microbiology & Cultures', sub:'micro culture antibiogram', run:()=>switchView('micro') },
      { id:'v-lab2lab', group:isAr?'الشاشات':'Views', icon:'🤝', title:isAr?'الشركاء والرحمة (Lab-to-Lab)':'Lab-to-Lab Partners', sub:'lab2lab partners elrahma blockchain', run:()=>switchView('lab2lab') },
      { id:'v-finance', group:isAr?'الشاشات':'Views', icon:'💰', title:isAr?'الخزنة والمالية':'Daily Close & Finance', sub:'finance revenue expenses cash', run:()=>switchView('finance') },
      { id:'v-patients', group:isAr?'الشاشات':'Views', icon:'👥', title:isAr?'سجل المرضى':'Patients Directory', sub:'patients directory history', run:()=>switchView('patients') },
      { id:'v-catalog', group:isAr?'الشاشات':'Views', icon:'📋', title:isAr?'كتالوج التحاليل والأسعار':'Test Catalog & Pricing', sub:'catalog tests ranges prices', run:()=>switchView('catalog') },
      { id:'v-qcinv', group:isAr?'الشاشات':'Views', icon:'📦', title:isAr?'مراقبة الجودة والمخزون':'QC & Reagent Inventory', sub:'qc westgard inventory reagents', run:()=>switchView('qcinv') },
      { id:'v-homeoutlab', group:isAr?'الشاشات':'Views', icon:'🚑', title:isAr?'السحب المنزلي والخارجي':'Home Visits & Outlab', sub:'homeoutlab home visit outlab', run:()=>switchView('homeoutlab') },
      { id:'v-settings', group:isAr?'الشاشات':'Views', icon:'⚙️', title:isAr?'الإعدادات والنسخ الاحتياطي':'Settings & Backup', sub:'settings backup firebase security', run:()=>switchView('settings') }
    ];
    const actions = [
      { id:'a-batch-verify', group:isAr?'إجراءات سريعة':'Quick Actions', icon:'✅', title:isAr?'اعتماد كل الحالات المكتملة والطبيعية دفعة واحدة':'Batch Auto-Verify Complete Normal Visits', sub:'approve verify batch normal auto', run:()=>batchApproveNormalVisits() },
      { id:'a-dark', group:isAr?'إجراءات سريعة':'Quick Actions', icon:ui.darkMode?'☀️':'🌙', title:isAr?'تبديل الوضع الليلي / النهاري':'Toggle Dark / Light Mode', sub:'theme dark light mode', run:()=>document.getElementById('btnDarkMode')?.click() },
      { id:'a-lang', group:isAr?'إجراءات سريعة':'Quick Actions', icon:'🌐', title:isAr?'التبديل للإنجليزية (EN)':'Switch to Arabic RTL (AR)', sub:'language arabic english rtl', run:()=>document.getElementById('btnLangToggle')?.click() },
      { id:'a-dens', group:isAr?'إجراءات سريعة':'Quick Actions', icon:'📐', title:isAr?'تبديل الكثافة (مضغوط / مريح)':'Toggle Density (Compact / Comfortable)', sub:'density compact comfortable', run:()=>toggleDensityMode() },
      { id:'a-zen', group:isAr?'إجراءات سريعة':'Quick Actions', icon:'🧘', title:isAr?'وضع التركيز في النتائج (Zen Split-View)':'Bench Zen Split-View (Live A4 Preview)', sub:'zen split preview bench', run:()=>{ switchView('bench'); toggleBenchZenMode(true); } },
      { id:'a-sync', group:isAr?'إجراءات سريعة':'Quick Actions', icon:'☁️', title:isAr?'مزامنة السحابة الآن':'Sync Cloud Now', sub:'cloud sync firebase', run:()=>document.getElementById('cloudBtn')?.click() },
      { id:'a-lock', group:isAr?'إجراءات سريعة':'Quick Actions', icon:'🔒', title:isAr?'قفل شاشة المعمل':'Lock Lab Session', sub:'lock security password', run:()=>document.getElementById('btnAahlLockNow')?.click() }
    ];

    // Live visits / patients search
    const visitMatches = [];
    const sortedV = [...(state.visits || [])].sort((a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0));
    for(const v of sortedV){
      const p = getPatient(v.patientId);
      const hay = `${p.name||''} ${p.phone||''} ${p.id||''} ${v.id||''} ${v.refDoc||''}`.toLowerCase();
      if(!q || hay.includes(q)){
        visitMatches.push({
          id: 'visit-' + v.id,
          group: isAr ? 'الزيارات والمرضى' : 'Visits & Patients',
          icon: v.status === 'approved' ? '✅' : (v.status === 'review' ? '🔵' : '⏳'),
          title: `${p.name || 'Patient'} — ${v.id}`,
          sub: `${p.phone || p.id} • ${v.tests.length} ${isAr?'تحليل':'tests'} • ${v.status.toUpperCase()}`,
          run: ()=>{ ui.benchVisitId = v.id; switchView('bench'); }
        });
        if(visitMatches.length >= (q ? 8 : 4)) break;
      }
    }

    const filterFn = (x)=> !q || `${x.title} ${x.sub} ${x.group}`.toLowerCase().includes(q);
    if(q){
      items.push(...visitMatches, ...views.filter(filterFn), ...actions.filter(filterFn));
    }else{
      items.push(...views.slice(0, 6), ...actions.slice(0, 4), ...visitMatches);
    }
    return items.slice(0, 16);
  }
  function renderCommandPaletteResults(query){
    const listEl = document.getElementById('cmdPaletteList');
    if(!listEl) return;
    _cmdCurrentItems = buildCommandPaletteItems(query);
    if(_cmdIdx >= _cmdCurrentItems.length) _cmdIdx = 0;
    if(!_cmdCurrentItems.length){
      listEl.innerHTML = `<div class="cmd-empty">${tUI('No matching commands or patients','لا توجد نتائج مطابقة')}</div>`;
      return;
    }
    let lastGrp = '';
    listEl.innerHTML = _cmdCurrentItems.map((it, idx)=>{
      let hdr = '';
      if(it.group !== lastGrp){
        lastGrp = it.group;
        hdr = `<div class="cmd-grp">${esc(it.group)}</div>`;
      }
      return `${hdr}<button type="button" class="cmd-item ${idx===_cmdIdx?'active':''}" data-cmd-idx="${idx}">
        <span class="cmd-item-ic">${it.icon}</span>
        <span class="cmd-item-txt">
          <strong>${esc(it.title)}</strong>
          <small>${esc(it.sub)}</small>
        </span>
      </button>`;
    }).join('');
  }
  document.getElementById('btnOpenCmdPalette')?.addEventListener('click', openCommandPalette);
  document.getElementById('cmdPaletteOverlay')?.addEventListener('click', e=>{
    if(e.target.id === 'cmdPaletteOverlay') closeCommandPalette();
  });
  document.getElementById('cmdPaletteInput')?.addEventListener('input', e=>{
    _cmdIdx = 0;
    renderCommandPaletteResults(e.target.value);
  });
  document.getElementById('cmdPaletteInput')?.addEventListener('keydown', e=>{
    if(!_cmdCurrentItems.length) return;
    if(e.key === 'ArrowDown'){
      e.preventDefault();
      _cmdIdx = (_cmdIdx + 1) % _cmdCurrentItems.length;
      renderCommandPaletteResults(e.target.value);
      document.querySelector('#cmdPaletteList .cmd-item.active')?.scrollIntoView({ block:'nearest' });
    }else if(e.key === 'ArrowUp'){
      e.preventDefault();
      _cmdIdx = (_cmdIdx - 1 + _cmdCurrentItems.length) % _cmdCurrentItems.length;
      renderCommandPaletteResults(e.target.value);
      document.querySelector('#cmdPaletteList .cmd-item.active')?.scrollIntoView({ block:'nearest' });
    }else if(e.key === 'Enter'){
      e.preventDefault();
      const sel = _cmdCurrentItems[_cmdIdx];
      closeCommandPalette();
      if(sel && typeof sel.run === 'function') sel.run();
    }
  });
  document.getElementById('cmdPaletteList')?.addEventListener('click', e=>{
    const btn = e.target.closest('[data-cmd-idx]');
    if(!btn) return;
    const sel = _cmdCurrentItems[Number(btn.dataset.cmdIdx)];
    closeCommandPalette();
    if(sel && typeof sel.run === 'function') sel.run();
  });
  document.getElementById('topBarcodeInput')?.addEventListener('keydown', e=>{
    if(e.key !== 'Enter') return;
    const q = e.target.value.trim().toLowerCase();
    if(!q) return;
    const match = state.visits.find(v=>v.id.toLowerCase()===q || getPatient(v.patientId).id.toLowerCase()===q);
    if(match){
      ui.benchVisitId = match.id;
      switchView('bench');
      toast(`Opened ${match.id} in Results Entry`);
      e.target.value = '';
    } else {
      ui.visitSearch = q;
      const vs = document.getElementById('visitSearch'); if(vs) vs.value = q;
      switchView('visits');
    }
  });

  // WhatsApp direct send inside Report Modal & Visit Card
  document.getElementById('sendWhatsAppDirectBtn')?.addEventListener('click', ()=>{
    if(ui.activeReportVisitId) openWhatsAppPdfFlow(ui.activeReportVisitId, true);
  });
  document.getElementById('downloadPdfNamedBtn')?.addEventListener('click', ()=>{
    if(ui.activeReportVisitId) downloadNamedPdfOnly(ui.activeReportVisitId);
  });

  /* ==================== QUICK EDIT PATIENT & WHATSAPP PDF ENGINE ==================== */
  let _waPdfState = { visitId: null, blob: null, file: null, filename: '' };

  function getCleanPatientPdfBaseName(patient, visit){
    const rawName = (patient && patient.name ? String(patient.name) : (visit ? visit.id : 'AAHL_Report')).trim();
    // Preserve Arabic & English letters, numbers, spaces, hyphens; strip illegal filename chars
    const cleaned = rawName.replace(/[\\/:*?"<>|\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
    return cleaned || (visit ? visit.id : 'AAHL_Report');
  }

  function formatEgyptWaPhone(rawPhone){
    let ph = String(rawPhone || '').replace(/[^\d]/g, '');
    if(!ph) return '';
    if(ph.startsWith('00')) ph = ph.slice(2);
    if(ph.startsWith('01') && ph.length === 11) ph = '2' + ph;
    else if(ph.startsWith('1') && ph.length === 10) ph = '20' + ph;
    return ph;
  }

  function openEditPatientModal(visitId){
    const v = state.visits.find(x=>x.id===visitId);
    if(!v) return;
    const p = getPatient(v.patientId);
    if(!p) return;
    document.getElementById('epPatientId').value = p.id;
    document.getElementById('epVisitId').value = v.id;
    document.getElementById('epName').value = p.name || '';
    document.getElementById('epPhone').value = p.phone || '';
    document.getElementById('epAge').value = p.age || '';
    document.getElementById('epAgeUnit').value = p.ageUnit || 'Years';
    document.getElementById('epSex').value = p.sex || 'Male';
    document.getElementById('epRefDoc').value = v.refDoc || '';
    document.getElementById('epNotes').value = v.notes || '';
    openModal('editPatientModal');
    setTimeout(()=>{ document.getElementById('epPhone')?.focus(); }, 120);
  }

  document.getElementById('saveEditPatientBtn')?.addEventListener('click', ()=>{
    const pid = document.getElementById('epPatientId').value;
    const vid = document.getElementById('epVisitId').value;
    const p = state.patients.find(x=>x.id===pid);
    const v = state.visits.find(x=>x.id===vid);
    if(!p){ closeModal('editPatientModal'); return; }
    const newName = document.getElementById('epName').value.trim();
    if(!newName){ toast('من فضلك أدخل اسم المريض', 'err'); return; }
    p.name = newName;
    p.phone = document.getElementById('epPhone').value.trim();
    const ageVal = document.getElementById('epAge').value.trim();
    if(ageVal !== '') p.age = ageVal;
    p.ageUnit = document.getElementById('epAgeUnit').value || 'Years';
    p.sex = document.getElementById('epSex').value || 'Male';
    p.updatedAt = new Date().toISOString();
    if(v){
      v.refDoc = document.getElementById('epRefDoc').value.trim() || 'Self';
      v.notes = document.getElementById('epNotes').value.trim();
      v.updatedAt = new Date().toISOString();
    }
    saveState();
    closeModal('editPatientModal');
    renderVisits();
    if(ui.view === 'bench') renderBench();
    toast('✅ تم حفظ بيانات المريض بنجاح', 'ok');
  });

  function collectInlineReportCss(){
    let cssText = '';
    try{
      const sheets = Array.from(document.styleSheets || []);
      for(const sheet of sheets){
        try{
          const rules = sheet.cssRules || sheet.rules;
          if(!rules) continue;
          for(const r of Array.from(rules)){
            cssText += r.cssText + '\n';
          }
        }catch(_corsErr){}
      }
    }catch(_e){}
    return cssText;
  }

  async function buildReportPdfForVisit(visitId, reportAlreadyOpen){
    const v = state.visits.find(x=>x.id===visitId);
    if(!v) throw new Error('Visit not found');
    const p = getPatient(v.patientId) || { name: v.id, phone: '' };
    const baseName = getCleanPatientPdfBaseName(p, v);
    const filename = baseName + '.pdf';

    // Ensure report DOM is rendered in #reportModalBody
    const wasOpen = document.getElementById('reportModal')?.classList.contains('open');
    if(!reportAlreadyOpen || ui.activeReportVisitId !== visitId){
      openReportModal(visitId, true);
    }
    await new Promise(r=>setTimeout(r, 200));
    // Wait for fonts (capped at 600ms so offline never hangs)
    if(document.fonts && document.fonts.ready){
      await Promise.race([document.fonts.ready, new Promise(r=>setTimeout(r, 600))]);
    }

    const pages = document.querySelectorAll('#reportModalBody .a4-page');
    if(!pages.length) throw new Error('No report pages to export');

    if(typeof window.html2canvas !== 'function' || !(window.jspdf && window.jspdf.jsPDF)){
      throw new Error('PDF_ENGINE_UNAVAILABLE');
    }

    // Snapshot all active CSS synchronously so html2canvas NEVER renders Page 1 unstyled on mobile/SW!
    const inlineCssText = collectInlineReportCss();

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true });
    const pageW = pdf.internal.pageSize.getWidth();   // 210mm
    const pageH = pdf.internal.pageSize.getHeight();  // 297mm
    const A4_PX_W = 794;
    const A4_PX_H = 1122; // 794 * (297 / 210)

    // Off-screen exact-A4 capture stage (794px = 210mm @ 96dpi)
    const stage = document.createElement('div');
    stage.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;min-width:794px;max-width:794px;background:#ffffff;color:#0f172a;font-family:"Segoe UI",Tahoma,Arial,sans-serif;z-index:-1;pointer-events:none;';
    document.body.appendChild(stage);
    let pdfPageIdx = 0;

    try{
      for(let i = 0; i < pages.length; i++){
        const clone = pages[i].cloneNode(true);
        clone.classList.add('pdf-capture-exact');
        clone.style.height = 'auto';
        stage.innerHTML = '';
        stage.appendChild(clone);

        // Allow mobile browser to compute layout cleanly before measuring scrollHeight
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

        // Step 1: Smart progressive vertical tightening so dense pages (CBC + Clinical Notes + Footer + QR)
        // fit naturally inside ONE exact 794x1122 A4 page WITHOUT slicing the QR code or creating blank footer pages!
        if(clone.scrollHeight > A4_PX_H){
          clone.classList.add('pdf-fit-1');
        }
        if(clone.scrollHeight > A4_PX_H){
          clone.classList.add('pdf-fit-2');
        }
        if(clone.scrollHeight > A4_PX_H){
          clone.classList.add('pdf-fit-3');
        }

        // If it fits cleanly inside A4 height, lock height to exact 1122px so footer sits crisply at bottom
        if(clone.scrollHeight <= A4_PX_H){
          clone.style.height = A4_PX_H + 'px';
        }

        const captureH = Math.max(A4_PX_H, clone.scrollHeight);
        const canvas = await window.html2canvas(clone, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
          width: A4_PX_W,
          height: captureH,
          windowWidth: A4_PX_W,
          onclone: (clonedDoc) => {
            try{
              if(clonedDoc.body){
                clonedDoc.body.classList.remove('dark-mode');
                clonedDoc.body.style.background = '#ffffff';
                clonedDoc.body.style.color = '#0f172a';
              }
              if(inlineCssText && clonedDoc.head){
                const st = clonedDoc.createElement('style');
                st.setAttribute('data-aahl-pdf-inline', '1');
                st.textContent = inlineCssText;
                clonedDoc.head.appendChild(st);
              }
            }catch(_ce){}
          }
        });

        const fullWHeightMm = (canvas.height * pageW) / canvas.width;

        if(fullWHeightMm <= pageH * 1.02){
          // Perfect 1:1 full-width A4 page!
          if(pdfPageIdx > 0) pdf.addPage();
          pdfPageIdx++;
          pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, pageW, Math.min(fullWHeightMm, pageH), undefined, 'FAST');
        }else if(fullWHeightMm <= pageH * 1.48){
          // Slightly taller than A4 even after level-3 tightening:
          // Fit cleanly onto ONE A4 page (full height, proportionally centered) so QR & Footer NEVER get cut in half!
          if(pdfPageIdx > 0) pdf.addPage();
          pdfPageIdx++;
          const scaleRatio = pageH / fullWHeightMm;
          const drawW = pageW * scaleRatio;
          const drawH = pageH;
          const xOffset = (pageW - drawW) / 2;
          pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', xOffset, 0, drawW, drawH, undefined, 'FAST');
        }else{
          // Only for genuinely ultra-tall pages (>1.48x A4): slice cleanly
          const slicePxH = Math.floor((canvas.width * pageH) / pageW);
          let yOff = 0;
          while(yOff < canvas.height){
            if(pdfPageIdx > 0) pdf.addPage();
            pdfPageIdx++;
            const curH = Math.min(slicePxH, canvas.height - yOff);
            const sliceCanvas = document.createElement('canvas');
            sliceCanvas.width = canvas.width;
            sliceCanvas.height = curH;
            const sctx = sliceCanvas.getContext('2d');
            sctx.fillStyle = '#ffffff';
            sctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
            sctx.drawImage(canvas, 0, yOff, canvas.width, curH, 0, 0, canvas.width, curH);
            const sliceMmH = (curH * pageW) / canvas.width;
            pdf.addImage(sliceCanvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, pageW, sliceMmH, undefined, 'FAST');
            yOff += curH;
          }
        }
      }
    }finally{
      stage.remove();
    }

    const blob = pdf.output('blob');
    const file = new File([blob], filename, { type: 'application/pdf' });
    if(!wasOpen && !reportAlreadyOpen){
      closeModal('reportModal');
    }
    return { blob, file, filename, patient: p, visit: v };
  }

  function triggerBlobDownload(blob, filename){
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(()=>{ URL.revokeObjectURL(url); a.remove(); }, 2500);
  }

  async function downloadNamedPdfOnly(visitId){
    toast('⏳ جاري تجهيز ملف الـ PDF باسم المريض...', '');
    try{
      const res = await buildReportPdfForVisit(visitId, true);
      triggerBlobDownload(res.blob, res.filename);
      toast(`✅ تم تحميل: ${res.filename}`, 'ok');
    }catch(err){
      if(err && err.message === 'PDF_ENGINE_UNAVAILABLE'){
        toast('جاري فتح الطباعة — اختر Save as PDF', '');
        document.getElementById('printReportBtn')?.click();
      }else{
        toast('تعذر إنشاء الـ PDF: ' + (err.message || err), 'err');
      }
    }
  }

  async function openWhatsAppPdfFlow(visitId, reportAlreadyOpen){
    const v = state.visits.find(x=>x.id===visitId);
    if(!v) return;
    const p = getPatient(v.patientId) || { name: v.id, phone: '' };
    const filename = getCleanPatientPdfBaseName(p, v) + '.pdf';

    _waPdfState = { visitId, blob: null, file: null, filename };
    document.getElementById('waPdfFileName').textContent = filename;
    document.getElementById('waPdfPhoneInput').value = p.phone || '';
    const statusBox = document.getElementById('waPdfStatusBox');
    const actionsBox = document.getElementById('waPdfActions');
    statusBox.style.background = '#eff6ff';
    statusBox.style.color = '#1e40af';
    statusBox.textContent = '⏳ جاري تجهيز ملف الـ PDF بجودة عالية باسم المريض...';
    actionsBox.style.display = 'none';
    openModal('waPdfModal');

    try{
      const res = await buildReportPdfForVisit(visitId, !!reportAlreadyOpen);
      _waPdfState.blob = res.blob;
      _waPdfState.file = res.file;
      _waPdfState.filename = res.filename;
      statusBox.style.background = '#ecfdf5';
      statusBox.style.color = '#065f46';
      statusBox.textContent = `✅ جاهز للإرسال: ${res.filename} (${Math.max(1, Math.round(res.blob.size/1024))} KB)`;
      actionsBox.style.display = 'flex';
      // Show native share button if supported by browser/mobile
      const canNativeShare = !!(navigator.canShare && navigator.canShare({ files: [res.file] }));
      const shareBtn = document.getElementById('waPdfNativeShareBtn');
      if(shareBtn) shareBtn.style.display = canNativeShare ? 'inline-flex' : 'none';
    }catch(err){
      statusBox.style.background = '#fef2f2';
      statusBox.style.color = '#991b1b';
      statusBox.textContent = err && err.message === 'PDF_ENGINE_UNAVAILABLE'
        ? '⚠️ مكتبة الـ PDF لم تتحمّل (تأكد من الإنترنت) — يمكنك استخدام زر الطباعة وحفظه PDF باسم المريض.'
        : ('⚠️ تعذر تجهيز الـ PDF: ' + (err.message || err));
      actionsBox.style.display = 'none';
    }
  }

  document.getElementById('waPdfSavePhoneBtn')?.addEventListener('click', ()=>{
    const v = state.visits.find(x=>x.id===_waPdfState.visitId);
    if(!v) return;
    const p = state.patients.find(x=>x.id===v.patientId);
    if(!p) return;
    p.phone = document.getElementById('waPdfPhoneInput').value.trim();
    p.updatedAt = new Date().toISOString();
    saveState();
    renderVisits();
    if(ui.view === 'bench') renderBench();
    toast('✅ تم حفظ رقم التليفون في بيانات المريض', 'ok');
  });

  function buildWaReportMessage(patient, visit){
    const due = Math.max(0,(Number(visit.net)||0)-(Number(visit.paid)||0));
    const labName = (state.settings && state.settings.labName) ? state.settings.labName : 'AAHL LAB';
    const labPhone = (state.settings && state.settings.phone) ? state.settings.phone : '';
    return `السلام عليكم أ/ ${patient.name}\nمرفق لحضرتك تقرير نتائج التحاليل الطبية (PDF) من ${labName}\nكود الزيارة: ${visit.id}${due>0 ? `\nالمتبقي: ${due} ج.م` : ''}${labPhone ? `\nللاستفسار: ${labPhone}` : ''}`;
  }

  document.getElementById('waPdfNativeShareBtn')?.addEventListener('click', async ()=>{
    if(!_waPdfState.file && !_waPdfState.blob) return;
    const v = state.visits.find(x=>x.id===_waPdfState.visitId);
    const p = v ? getPatient(v.patientId) : { name: 'Patient' };
    // Auto-save phone if edited
    const typedPh = document.getElementById('waPdfPhoneInput')?.value.trim();
    if(p && typedPh && p.phone !== typedPh){
      const realP = state.patients.find(x=>x.id===v.patientId);
      if(realP){ realP.phone = typedPh; saveState(); }
    }
    const shareFile = _waPdfState.blob
      ? new File([_waPdfState.blob], _waPdfState.filename, { type: 'application/pdf', lastModified: Date.now() })
      : _waPdfState.file;
    // Copy greeting text silently to clipboard (fire-and-forget so user gesture is preserved)
    // Passing `text` alongside `files` in navigator.share causes Android Chrome/WhatsApp to switch to "Sharing text" and drop the PDF!
    const captionMsg = buildWaReportMessage(p, v);
    try{ if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(captionMsg).catch(()=>{}); }catch(_){}
    try{
      await navigator.share({ files: [shareFile] });
      logAudit('WhatsApp PDF Shared', `${v.id} — ${p.name}`);
      toast('✅ تم إرفاق ملف الـ PDF للمشاركة (ورسالة الترحيب منسوخة لو حابب تلصقها كتعليق)', 'ok');
    }catch(err){
      if(err && err.name !== 'AbortError'){
        toast('تعذرت المشاركة المباشرة — استخدم زر فتح شات المريض + تحميل الـ PDF', 'err');
      }
    }
  });

  document.getElementById('waPdfChatAndDownloadBtn')?.addEventListener('click', ()=>{
    if(!_waPdfState.blob) return;
    const v = state.visits.find(x=>x.id===_waPdfState.visitId);
    const p = v ? getPatient(v.patientId) : { name: 'Patient', phone: '' };
    const typedPh = document.getElementById('waPdfPhoneInput')?.value.trim() || (p ? p.phone : '');
    if(v && typedPh){
      const realP = state.patients.find(x=>x.id===v.patientId);
      if(realP && realP.phone !== typedPh){ realP.phone = typedPh; saveState(); renderVisits(); if(ui.view==='bench') renderBench(); }
    }
    const ph = formatEgyptWaPhone(typedPh);
    if(!ph){
      toast('أدخل رقم تليفون المريض أولاً لفتح شات الواتساب مباشرة', 'err');
      document.getElementById('waPdfPhoneInput')?.focus();
      return;
    }
    triggerBlobDownload(_waPdfState.blob, _waPdfState.filename);
    const msg = buildWaReportMessage(p, v);
    const url = `https://wa.me/${ph}?text=${encodeURIComponent(msg)}`;
    logAudit('WhatsApp PDF Sent', `${v.id} — ${p.name} (${ph})`);
    toast(`⬇️ تم تحميل ${_waPdfState.filename} — جاري فتح واتساب المريض`, 'ok');
    setTimeout(()=>{ window.open(url, '_blank', 'noopener'); }, 350);
  });

  document.getElementById('waPdfDownloadOnlyBtn')?.addEventListener('click', ()=>{
    if(!_waPdfState.blob) return;
    triggerBlobDownload(_waPdfState.blob, _waPdfState.filename);
    toast(`✅ تم تحميل: ${_waPdfState.filename}`, 'ok');
  });

  document.addEventListener('click', e=>{
    const epBtn = e.target.closest('[data-action="edit-patient"]');
    if(epBtn){ e.preventDefault(); e.stopPropagation(); openEditPatientModal(epBtn.dataset.id); return; }
    const moreTagsBtn = e.target.closest('[data-action="toggle-visit-tags"]');
    if(moreTagsBtn){
      e.preventDefault(); e.stopPropagation();
      const vid = moreTagsBtn.dataset.id;
      if(expandedVisitCards.has(vid)) expandedVisitCards.delete(vid);
      else expandedVisitCards.add(vid);
      renderVisits();
      return;
    }
    const waPdfBtn = e.target.closest('[data-action="send-wa-pdf"]');
    if(waPdfBtn){ e.preventDefault(); e.stopPropagation(); openWhatsAppPdfFlow(waPdfBtn.dataset.id, false); return; }
  });

  document.addEventListener('click', e=>{
    const waBtn = e.target.closest('[data-action="send-whatsapp"]');
    if(waBtn){ sendWhatsAppForVisit(waBtn.dataset.id); return; }

    // Role Guard on Approve
    const appBtn = e.target.closest('[data-action="quick-approve"]');
    if(appBtn && ui.activeRole === 'Reception'){
      e.stopImmediatePropagation();
      toast('Reception role cannot approve reports. Switch to Doctor/Admin.');
      return;
    }

    // AI Tabs & Symptom Chips
    const aiT = e.target.closest('#aiTabs .v3-tab');
    if(aiT){ ui.aiTab = aiT.dataset.aitab; renderAiAssistant(); return; }
    const sc = e.target.closest('.symp-chip');
    if(sc){
      const id = sc.dataset.symp;
      if(selectedSymps.has(id)) selectedSymps.delete(id); else selectedSymps.add(id);
      renderAiAssistant();
      return;
    }
    const useSugg = e.target.closest('#btnStartVisitFromAi');
    if(useSugg){
      const codes = (useSugg.dataset.codes||'').split(',').filter(Boolean);
      ui.selectedCodes = new Set(codes);
      switchView('register');
      toast(`Loaded ${codes.length} suggested tests into New Visit`);
      return;
    }

    // Home/Outlab Tabs & Actions
    const hoT = e.target.closest('#hoTabs .v3-tab');
    if(hoT){ ui.hoTab = hoT.dataset.hotab; renderHomeOutlab(); return; }
    const hvNext = e.target.closest('[data-hv-next]');
    if(hvNext){
      const h = (state.homeVisits||[]).find(x=>x.id===hvNext.dataset.hvNext);
      if(h){ h.status = h.status==='Scheduled'?'Collected':'Completed'; saveState(); logAudit('Home Visit Status', `${h.name} → ${h.status}`); renderHomeOutlab(); updateV3SidebarBadges(); }
      return;
    }
    const hvConv = e.target.closest('[data-hv-convert]');
    if(hvConv){
      const h = (state.homeVisits||[]).find(x=>x.id===hvConv.dataset.hvConvert);
      if(h){
        switchView('register');
        setTimeout(()=>{
          const n = document.getElementById('regName'), ph = document.getElementById('regPhone');
          if(n) n.value = h.name; if(ph) ph.value = h.phone;
        }, 50);
        toast(`Prefilled ${h.name} in Reception`);
      }
      return;
    }
    const hvDel = e.target.closest('[data-hv-del]');
    if(hvDel){ state.homeVisits = (state.homeVisits||[]).filter(x=>x.id!==hvDel.dataset.hvDel); saveState(); renderHomeOutlab(); updateV3SidebarBadges(); return; }

    const olNext = e.target.closest('[data-ol-next]');
    if(olNext){
      const o = (state.outlabs||[]).find(x=>x.id===olNext.dataset.olNext);
      if(o){ o.status = o.status==='Sent'?'Received':'Reported'; saveState(); logAudit('Outlab Status', `${o.patient} (${o.test}) → ${o.status}`); renderHomeOutlab(); updateV3SidebarBadges(); }
      return;
    }
    const olDel = e.target.closest('[data-ol-del]');
    if(olDel){ state.outlabs = (state.outlabs||[]).filter(x=>x.id!==olDel.dataset.olDel); saveState(); renderHomeOutlab(); updateV3SidebarBadges(); return; }

    // QC & Inventory Tabs & Actions
    const qcT = e.target.closest('#qcTabs .v3-tab');
    if(qcT){ ui.qcTab = qcT.dataset.qctab; renderQcAndInventory(); return; }
    const qcDel = e.target.closest('[data-qc-del]');
    if(qcDel){ state.qcLogs = (state.qcLogs||[]).filter(x=>x.id!==qcDel.dataset.qcDel); saveState(); renderQcAndInventory(); return; }
    const invAdj = e.target.closest('[data-inv-adj]');
    if(invAdj){
      const r = (state.reagents||[]).find(x=>x.id===invAdj.dataset.invAdj);
      if(r){ r.qty = Math.max(0, Number(r.qty||0) + Number(invAdj.dataset.delta)); saveState(); renderQcAndInventory(); updateV3SidebarBadges(); }
      return;
    }
    const invDel = e.target.closest('[data-inv-del]');
    if(invDel){ state.reagents = (state.reagents||[]).filter(x=>x.id!==invDel.dataset.invDel); saveState(); renderQcAndInventory(); updateV3SidebarBadges(); return; }

    // Delete Expense
    const delExp = e.target.closest('[data-del-exp]');
    if(delExp){ state.expenses = (state.expenses||[]).filter(x=>x.id!==delExp.dataset.delExp); saveState(); renderFinanceV3Addons(); return; }
  }, true);

  // AI Interpret Button
  document.getElementById('btnRunAiInterpret')?.addEventListener('click', ()=>{
    const vid = document.getElementById('aiVisitSelect')?.value;
    const mode = document.getElementById('aiAudience')?.value || 'both';
    const v = state.visits.find(x=>x.id===vid);
    if(!v) return;
    const txt = runOfflineAiInterpretation(v, mode);
    const box = document.getElementById('aiInterpretOutput');
    box.textContent = txt;
    box.style.display = 'block';
    document.getElementById('aiInterpretActions').style.display = 'flex';
    logAudit('AI Interpretation', `Analyzed ${v.id}`);
  });
  document.getElementById('btnSaveAiToReport')?.addEventListener('click', ()=>{
    const vid = document.getElementById('aiVisitSelect')?.value;
    const v = state.visits.find(x=>x.id===vid);
    const txt = document.getElementById('aiInterpretOutput')?.textContent || '';
    if(!v || !txt) return;
    v.notes = (v.notes ? v.notes + '\n' : '') + txt.split('────────────────────────')[0].trim();
    saveState();
    logAudit('AI Note Saved', `Added clinical comment to ${v.id}`);
    toast(`Saved AI clinical note to ${v.id} A4 Report`);
  });
  document.getElementById('btnCopyAiOut')?.addEventListener('click', ()=>{
    const txt = document.getElementById('aiInterpretOutput')?.textContent || '';
    if(txt && navigator.clipboard) navigator.clipboard.writeText(txt);
    toast('Copied AI summary');
  });

  // AI Symptom Recommender Button
  document.getElementById('btnSuggestTests')?.addEventListener('click', ()=>{
    const typed = (document.getElementById('aiSymptomInput')?.value || '').toLowerCase();
    const codes = new Set();
    selectedSymps.forEach(id=>{
      const s = SYMPTOM_MAP.find(x=>x.id===id);
      if(s) s.tests.forEach(c=>codes.add(c));
    });
    if(typed.includes('fatigue')||typed.includes('تعب')||typed.includes('انيميا')) ['CBC','FERR','VITD','TSH'].forEach(c=>codes.add(c));
    if(typed.includes('sugar')||typed.includes('سكر')||typed.includes('عطش')) ['FBS','HBA1C','EAG'].forEach(c=>codes.add(c));
    if(typed.includes('liver')||typed.includes('كبد')||typed.includes('صفراء')) ['ALT','AST','TBIL','DBIL'].forEach(c=>codes.add(c));
    if(typed.includes('kidney')||typed.includes('كلى')||typed.includes('بول')) ['CREAT','UREA','URINE'].forEach(c=>codes.add(c));
    if(!codes.size) ['CBC','FBS','ALT','CREAT','URINE'].forEach(c=>codes.add(c));
    const map = getCatalogMap();
    const valid = Array.from(codes).filter(c=>!!map[c]);
    const estTotal = valid.reduce((s,c)=>s+(Number(map[c].price)||0), 0);
    document.getElementById('aiSuggestOutput').innerHTML = `
      <div class="ai-out-box" style="white-space:normal">
        <div style="font-weight:800;margin-bottom:6px">Recommended Panel (${valid.length} tests • Est. ${estTotal.toLocaleString()} EGP):</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
          ${valid.map(c=>`<span class="chip chip-teal">${esc(map[c].name)} (${map[c].price} EGP)</span>`).join('')}
        </div>
        <button type="button" class="btn-teal btn-sm" id="btnStartVisitFromAi" data-codes="${valid.join(',')}">+ Start New Visit with These Tests</button>
      </div>`;
  });

  // Add Expense, Doctor Commissions, Home Visit, Outlab, QC Run, Reagent, Gemini Key, Audit CSV
  document.getElementById('addExpenseBtn')?.addEventListener('click', ()=>{
    const title = (document.getElementById('expTitle')?.value||'').trim();
    const cat = document.getElementById('expCat')?.value || 'Supplies';
    const amount = parseFloat(document.getElementById('expAmount')?.value);
    if(!title || isNaN(amount) || amount<=0){ toast('Enter expense title & amount'); return; }
    state.expenses.unshift({id:'EXP-'+Date.now(), date:new Date().toISOString().slice(0,10), title, cat, amount});
    saveState();
    logAudit('Expense Added', `${title} (${amount} EGP)`);
    document.getElementById('expTitle').value=''; document.getElementById('expAmount').value='';
    renderFinanceV3Addons();
  });
  document.getElementById('applyDocCommBtn')?.addEventListener('click', ()=>{
    document.querySelectorAll('.doc-pct-inp').forEach(inp=>{
      state.doctorRates[inp.dataset.doc] = parseFloat(inp.value) || 0;
    });
    saveState(); renderFinanceV3Addons(); toast('Updated doctor commissions');
  });
  document.getElementById('exportDocCommCsvBtn')?.addEventListener('click', ()=>{
    const defPct = parseFloat(document.getElementById('defaultDocCommPct')?.value) || 10;
    const byDoc = {};
    state.visits.forEach(v=>{ const d=(v.refDoc||'').trim(); if(!d||d.toLowerCase()==='self') return; if(!byDoc[d]) byDoc[d]={name:d,count:0,net:0}; byDoc[d].count++; byDoc[d].net+=Number(v.net)||0; });
    const rows = [['Doctor','Visits','Total Net (EGP)','Commission %','Commission (EGP)']];
    Object.values(byDoc).forEach(d=>{ const pct=(state.doctorRates&&state.doctorRates[d.name]!==undefined)?state.doctorRates[d.name]:defPct; rows.push([d.name,d.count,d.net,pct,Math.round(d.net*pct/100)]); });
    const csv = rows.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'})); a.download = 'AAHL_Doctor_Commissions.csv'; a.click();
  });

  document.getElementById('addHomeVisitBtn')?.addEventListener('click', ()=>{
    const name = (document.getElementById('hvName')?.value||'').trim();
    const phone = (document.getElementById('hvPhone')?.value||'').trim();
    if(!name || !phone){ toast('Enter patient name & phone'); return; }
    state.homeVisits.unshift({
      id:'HV-'+Date.now(), name, phone,
      address:(document.getElementById('hvAddress')?.value||'').trim(),
      time:(document.getElementById('hvTime')?.value||'Today').trim(),
      tech:(document.getElementById('hvTech')?.value||'').trim(),
      fee:parseFloat(document.getElementById('hvFee')?.value)||0,
      status:'Scheduled'
    });
    saveState(); logAudit('Home Visit Scheduled', `${name} (${phone})`);
    ['hvName','hvPhone','hvAddress','hvTime','hvTech'].forEach(id=>{ const el=document.getElementById(id); if(el) el.value=''; });
    renderHomeOutlab(); updateV3SidebarBadges();
  });

  document.getElementById('addOutlabBtn')?.addEventListener('click', ()=>{
    const patient = (document.getElementById('olPatient')?.value||'').trim();
    const test = (document.getElementById('olTest')?.value||'').trim();
    const lab = (document.getElementById('olLab')?.value||'').trim();
    if(!patient || !test){ toast('Enter patient & test name'); return; }
    state.outlabs.unshift({
      id:'OL-'+Date.now(), patient, test, lab:lab||'Reference Lab',
      cost:parseFloat(document.getElementById('olCost')?.value)||0,
      date:document.getElementById('olDate')?.value || new Date().toISOString().slice(0,10),
      status:'Sent'
    });
    saveState(); logAudit('Outlab Sent', `${patient} — ${test} → ${lab}`);
    ['olPatient','olTest'].forEach(id=>{ const el=document.getElementById(id); if(el) el.value=''; });
    renderHomeOutlab(); updateV3SidebarBadges();
  });

  document.getElementById('qcAnalyte')?.addEventListener('change', e=>{
    const opt = e.target.selectedOptions[0];
    if(opt){
      document.getElementById('qcMean').value = opt.dataset.mean || 100;
      document.getElementById('qcSd').value = opt.dataset.sd || 3.5;
    }
    renderQcAndInventory();
  });
  document.getElementById('qcMonthFilter')?.addEventListener('change', renderQcAndInventory);
  document.getElementById('qcToggleAddCtrlBtn')?.addEventListener('click', ()=>{
    const b = document.getElementById('qcAddCtrlBox');
    if(b) b.style.display = b.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('qcCancelNewCtrlBtn')?.addEventListener('click', ()=>{
    const b = document.getElementById('qcAddCtrlBox');
    if(b) b.style.display = 'none';
  });
  document.getElementById('qcSaveNewCtrlBtn')?.addEventListener('click', ()=>{
    const name = (document.getElementById('qcNewName')?.value || '').trim();
    const level = document.getElementById('qcNewLevel')?.value || 'L1';
    const mean = parseFloat(document.getElementById('qcNewMean')?.value);
    const sd = parseFloat(document.getElementById('qcNewSd')?.value);
    const unit = (document.getElementById('qcNewUnit')?.value || '').trim();
    const lot = (document.getElementById('qcNewLot')?.value || '').trim();
    const exp = document.getElementById('qcNewExp')?.value || '';
    const tea = parseFloat(document.getElementById('qcNewTea')?.value) || 10;
    if(!name || isNaN(mean) || isNaN(sd) || sd <= 0){
      toast('⚠️ أدخل اسم التحليل و Target Mean و SD بشكل صحيح', 'err');
      return;
    }
    const id = name.toUpperCase().replace(/[^A-Z0-9]+/g,'_').replace(/^_|_$/g,'') + '_' + level + '_' + Date.now().toString().slice(-3);
    const controls = getQcControlsList();
    controls.unshift({ id, name, level, mean, sd, unit, lot, exp, tea });
    saveState();
    const box = document.getElementById('qcAddCtrlBox');
    if(box) box.style.display = 'none';
    ['qcNewName','qcNewMean','qcNewSd','qcNewUnit','qcNewLot','qcNewExp'].forEach(k=>{ const el=document.getElementById(k); if(el) el.value=''; });
    renderQcAndInventory();
    const sel = document.getElementById('qcAnalyte');
    if(sel){ sel.value = id; document.getElementById('qcMean').value = mean; document.getElementById('qcSd').value = sd; renderQcAndInventory(); }
    toast(`✅ تم حفظ الكونترول ${name} (${level}) بنجاح`, 'ok');
  });

  document.getElementById('qcPrintReportBtn')?.addEventListener('click', ()=>{
    const controls = getQcControlsList();
    const analyte = document.getElementById('qcAnalyte')?.value || (controls[0] && controls[0].id);
    const ctrl = controls.find(c => c.id === analyte) || controls[0];
    const activeMonth = document.getElementById('qcMonthFilter')?.value || 'ALL';
    const runsRaw = (state.qcLogs||[]).filter(r => r.analyte === analyte && (activeMonth === 'ALL' || (r.ts||'').slice(0,7) === activeMonth));
    if(!runsRaw.length){ toast('سجّل قراءة QC واحدة على الأقل قبل الطباعة', 'warn'); return; }
    const evalRuns = evaluateWestgard(runsRaw);
    const stats = computeQcMonthlyStats(evalRuns, ctrl);
    printMonthlyQcReport(ctrl, evalRuns, stats, activeMonth === 'ALL' ? 'All Records' : activeMonth);
  });

  document.getElementById('qcExportCsvBtn')?.addEventListener('click', ()=>{
    const controls = getQcControlsList();
    const analyte = document.getElementById('qcAnalyte')?.value || '';
    const activeMonth = document.getElementById('qcMonthFilter')?.value || 'ALL';
    const runsRaw = (state.qcLogs||[]).filter(r => (!analyte || r.analyte === analyte) && (activeMonth === 'ALL' || (r.ts||'').slice(0,7) === activeMonth));
    if(!runsRaw.length){ toast('لا توجد بيانات QC للتصدير', 'warn'); return; }
    const evalRuns = evaluateWestgard(runsRaw);
    const csv = ['Date,Analyte,Mean,SD,Value,Z-Score,Westgard,CorrectiveAction,By']
      .concat(evalRuns.map(r => `"${r.ts}","${r.analyte}",${r.mean},${r.sd},${r.val},${r.z.toFixed(2)},"${r.status}","${String(r.note||'').replace(/"/g,'""')}","${r.by||'Admin'}"`))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    triggerBlobDownload(blob, `QC_${analyte || 'ALL'}_${activeMonth}.csv`);
    toast('✅ تم تصدير ملف QC CSV بنجاح', 'ok');
  });

  document.getElementById('qcLogTbody')?.addEventListener('click', e => {
    const caBtn = e.target.closest('[data-qc-ca]');
    if(caBtn){
      const run = (state.qcLogs || []).find(r => r.id === caBtn.dataset.qcCa);
      if(!run) return;
      const preset = prompt(
        'سجّل الإجراء التصحيحي لهذه المخالفة (مثال: إعادة معايرة الجهاز / فتح فيال كونترول جديد / تغيير المحلول / صيانة الجهاز):',
        run.note || 'إعادة معايرة الجهاز وإعادة تشغيل الكونترول'
      );
      if(preset !== null){
        run.note = preset.trim();
        saveState();
        logAudit('QC Corrective Action', `${run.analyte}: ${run.note}`);
        renderQcAndInventory();
        toast('✅ تم تسجيل الإجراء التصحيحي بنجاح', 'ok');
      }
    }
  });

  document.getElementById('addQcRunBtn')?.addEventListener('click', ()=>{
    const analyte = document.getElementById('qcAnalyte').value;
    const mean = parseFloat(document.getElementById('qcMean').value);
    const sd = parseFloat(document.getElementById('qcSd').value);
    const val = parseFloat(document.getElementById('qcVal').value);
    const note = (document.getElementById('qcNote')?.value || '').trim();
    if(isNaN(val)||isNaN(mean)||isNaN(sd)||sd<=0){ toast('أدخل Mean و SD والقراءة المقاسة بشكل صحيح', 'err'); return; }
    // Sync mean/sd edits back to control definition if updated
    const ctrl = getQcControlsList().find(c => c.id === analyte);
    if(ctrl){ ctrl.mean = mean; ctrl.sd = sd; }
    state.qcLogs.push({ id:'QC-'+Date.now(), ts:new Date().toISOString(), analyte, mean, sd, val, note, by:ui.activeRole });
    saveState(); logAudit('QC Logged', `${analyte}: ${val}${note ? ' (' + note + ')' : ''}`);
    document.getElementById('qcVal').value = '';
    if(document.getElementById('qcNote')) document.getElementById('qcNote').value = '';
    renderQcAndInventory();
    const latest = evaluateWestgard((state.qcLogs||[]).filter(r=>r.analyte===analyte)).slice(-1)[0];
    if(latest && latest.cls === 'qc-rule-rej'){
      toast(`🚨 تنبيه Westgard (${latest.status}): ${latest.ruleReason} — يُنصح بتسجيل إجراء تصحيحي`, 'err');
    }else if(latest && latest.cls === 'qc-rule-warn'){
      toast(`⚠️ تحذير Westgard (1-2s): القراءة تجاوزت ±2 SD`, 'warn');
    }else{
      toast(`✅ قراءة QC مقبولة (PASS — ${latest ? latest.z.toFixed(2) : '0'} SD)`, 'ok');
    }
  });

  document.getElementById('addReagentBtn')?.addEventListener('click', ()=>{
    const name = (document.getElementById('invName')?.value||'').trim();
    if(!name){ toast('Enter reagent name'); return; }
    const rawCodes = (document.getElementById('invTestCodes')?.value||'').trim();
    const testCodes = rawCodes ? rawCodes.split(/[\s,;]+/).map(c => c.trim().toUpperCase()).filter(Boolean) : [];
    state.reagents.unshift({
      id:'INV-'+Date.now(), name,
      lot:(document.getElementById('invLot')?.value||'').trim(),
      qty:parseInt(document.getElementById('invQty')?.value,10)||0,
      minQty:parseInt(document.getElementById('invMin')?.value,10)||2,
      expiry:document.getElementById('invExp')?.value || '',
      testCodes,
      updatedAt: new Date().toISOString()
    });
    saveState(); logAudit('Reagent Added', testCodes.length ? `${name} (auto: ${testCodes.join(',')})` : name);
    ['invName','invLot','invTestCodes'].forEach(id=>{ const el=document.getElementById(id); if(el) el.value=''; });
    renderQcAndInventory(); updateV3SidebarBadges();
  });

  document.getElementById('saveGeminiKeyBtn')?.addEventListener('click', ()=>{
    const aiInp = document.getElementById('setGeminiKeyAi');
    const setInp = document.getElementById('setGeminiKey');
    const k = ((aiInp && aiInp.value) || (setInp && setInp.value) || '').trim();
    state.settings.geminiApiKey = k;
    if(aiInp) aiInp.value = k;
    if(setInp) setInp.value = k;
    try{ if(k) localStorage.setItem('aahl_gemini_key_local', k); else localStorage.removeItem('aahl_gemini_key_local'); }catch(e){}
    saveState();
    if(typeof updateScanBadge === 'function') updateScanBadge();
    logAudit('Settings Updated', 'Saved Gemini API Key');
    pushEncryptedGeminiKey(k).then(ok => {
      if(k) toast(ok ? '✅ تم حفظ مفتاح Gemini AI ومزامنته مشفّراً على Firebase!' : '✅ تم حفظ مفتاح Gemini AI محلياً بنجاح!', 'ok');
      else toast('تم مسح مفتاح Gemini AI', '');
    });
  });

  document.getElementById('exportAuditCsvBtn')?.addEventListener('click', ()=>{
    const rows = [['Timestamp','Role','Action','Details']].concat((state.auditLog||[]).map(a=>[a.ts,a.role,a.action,a.details]));
    const csv = rows.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'})); a.download = 'AAHL_Audit_Trail.csv'; a.click();
  });



  /* ==================== LIS v3.2: CLINICAL PLAUSIBILITY GUARD (15 MEDICAL LOGIC RULES) ==================== */
  function validateClinicalLogic(visit){
    const errors = [];
    const warnings = [];
    const errCodes = new Set();
    const warnCodes = new Set();
    if(!visit || !visit.results) return {errors, warnings, errCodes, warnCodes};
    const r = visit.results;
    const map = getCatalogMap();
    const num = c => {
      const v = r[c];
      if(v === undefined || v === null || v === '' || typeof v === 'object') return null;
      const x = parseFloat(v);
      return isNaN(x) ? null : x;
    };
    const addErr = (codes, msg, ar) => {
      errors.push({codes, msg, ar});
      codes.forEach(c => errCodes.add(c));
    };
    const addWarn = (codes, msg, ar) => {
      warnings.push({codes, msg, ar});
      codes.forEach(c => warnCodes.add(c));
    };

    // 1. No negative numeric values
    (visit.tests||[]).forEach(c=>{
      const t = map[c];
      const v = num(c);
      if(t && t.type==='numeric' && v !== null && v < 0){
        addErr([c], `${t.name} (${v}) cannot be negative.`, `قيمة ${t.name} لا يمكن أن تكون سالبة.`);
      }
    });

    // 2. Bilirubin: Direct <= Total, Indirect <= Total
    const tbil = num('TBIL'), dbil = num('DBIL'), ibil = num('IBIL');
    if(tbil !== null && dbil !== null && dbil > tbil + 0.001){
      addErr(['TBIL','DBIL'], `Direct Bilirubin (${dbil}) > Total Bilirubin (${tbil}) — medically impossible.`, `الصفراء المباشرة (${dbil}) لا يمكن أن تكون أكبر من الكلية (${tbil}).`);
    } else if(tbil !== null && dbil !== null && tbil > 0.5 && dbil > tbil * 0.92){
      addWarn(['TBIL','DBIL'], `Direct Bilirubin is >92% of Total Bilirubin — verify analyzer dilution/calibration.`, `الصفراء المباشرة تتجاوز 92% من الكلية — يُفضل مراجعة الجهاز.`);
    }
    if(tbil !== null && ibil !== null && ibil > tbil + 0.001){
      addErr(['TBIL','IBIL'], `Indirect Bilirubin (${ibil}) > Total Bilirubin (${tbil}).`, `الصفراء غير المباشرة أكبر من الكلية.`);
    }

    // 3. Proteins: Albumin <= Total Protein, Globulin <= Total Protein
    const tp = num('TP'), alb = num('ALB'), glob = num('GLOB');
    if(tp !== null && alb !== null && alb > tp + 0.001){
      addErr(['TP','ALB'], `Albumin (${alb}) > Total Protein (${tp}) — medically impossible.`, `الألبومين (${alb}) لا يمكن أن يكون أكبر من البروتين الكلي (${tp}).`);
    }
    if(tp !== null && glob !== null && glob > tp + 0.001){
      addErr(['TP','GLOB'], `Globulin (${glob}) > Total Protein (${tp}).`, `الجلوبيولين أكبر من البروتين الكلي.`);
    }

    // 4. Lipid Profile: HDL, LDL, VLDL, and (HDL+LDL) <= Total Cholesterol
    const chol = num('CHOL'), hdl = num('HDL'), ldl = num('LDL'), vldl = num('VLDL');
    if(chol !== null && hdl !== null && hdl > chol + 0.01){
      addErr(['CHOL','HDL'], `HDL (${hdl}) > Total Cholesterol (${chol}) — impossible.`, `الكوليسترول النافع HDL (${hdl}) لا يمكن أن يتجاوز الكوليسترول الكلي (${chol}).`);
    }
    if(chol !== null && ldl !== null && ldl > chol + 0.01){
      addErr(['CHOL','LDL'], `LDL (${ldl}) > Total Cholesterol (${chol}) — impossible.`, `الكوليسترول الضار LDL (${ldl}) لا يمكن أن يتجاوز الكوليسترول الكلي (${chol}).`);
    }
    if(chol !== null && vldl !== null && vldl > chol + 0.01){
      addErr(['CHOL','VLDL'], `VLDL (${vldl}) > Total Cholesterol (${chol}) — impossible.`, `VLDL لا يمكن أن يتجاوز الكوليسترول الكلي.`);
    }
    if(chol !== null && hdl !== null && ldl !== null && (hdl + ldl) > chol + 2){
      addErr(['CHOL','HDL','LDL'], `HDL + LDL (${(hdl+ldl).toFixed(1)}) > Total Cholesterol (${chol}).`, `مجموع HDL + LDL أكبر من الكوليسترول الكلي.`);
    }

    // 5. PSA: Free PSA <= Total PSA
    const psa = num('PSA'), fpsa = num('FPSA');
    if(psa !== null && fpsa !== null && fpsa > psa + 0.001){
      addErr(['PSA','FPSA'], `Free PSA (${fpsa}) > Total PSA (${psa}) — medically impossible.`, `تحليل Free PSA (${fpsa}) لا يمكن أن يكون أكبر من Total PSA (${psa}).`);
    }

    // 6. Iron Studies: Serum Iron <= TIBC
    const iron = num('IRON'), tibc = num('TIBC');
    if(iron !== null && tibc !== null && iron > tibc + 0.1){
      addErr(['IRON','TIBC'], `Serum Iron (${iron}) > TIBC (${tibc}) — Transferrin Saturation would exceed 100%.`, `الحديد (${iron}) لا يمكن أن يكون أكبر من TIBC (${tibc}).`);
    }

    // 7. Calcium: Ionized Calcium <= Total Calcium
    const ca = num('CA'), caion = num('CAION');
    if(ca !== null && caion !== null && caion > ca + 0.01){
      addErr(['CA','CAION'], `Ionized Calcium (${caion}) > Total Calcium (${ca}) — impossible.`, `الكالسيوم المتأين (${caion}) لا يمكن أن يتجاوز الكالسيوم الكلي (${ca}).`);
    }

    // 8. Renal: BUN <= Urea
    const urea = num('UREA'), bun = num('BUN');
    if(urea !== null && bun !== null && bun > urea + 0.1){
      addErr(['UREA','BUN'], `BUN (${bun}) > Serum Urea (${urea}) — impossible (BUN = Urea / 2.14).`, `قيمة BUN لا يمكن أن تكون أكبر من اليوريا (Urea).`);
    }

    // 9. CBC Differential % must be <= 100 each and total ~100% when all 5 entered
    const diffCodes = ['NEUT','LYMPH','MONO','EOS','BASO'];
    const diffVals = diffCodes.map(c=>({c, v:num(c)})).filter(x=>x.v !== null);
    diffVals.forEach(x=>{
      if(x.v > 100) addErr([x.c], `${x.c} (${x.v}%) cannot exceed 100%.`, `نسبة ${x.c} لا يمكن أن تتجاوز 100%.`);
    });
    if(diffVals.length === 5){
      const sum = diffVals.reduce((s,x)=>s+x.v, 0);
      if(sum < 98 || sum > 102){
        addErr(diffCodes, `CBC Differential sum = ${sum.toFixed(1)}% (must total ~100%).`, `مجموع العد التفريقي للدم (${sum.toFixed(1)}%) يجب أن يساوي 100%.`);
      }
    }

    // 10. Physiological Impossible Bounds
    const hba1c = num('HBA1C');
    if(hba1c !== null && (hba1c < 2.5 || hba1c > 22)){
      addErr(['HBA1C'], `HbA1c (${hba1c}%) is outside physiological limits (2.5 – 22%).`, `السكر التراكمي (${hba1c}%) خارج الحدود الفسيولوجية الممكنة.`);
    }
    const ptcon = num('PTCON');
    if(ptcon !== null && (ptcon < 5 || ptcon > 150)){
      addErr(['PTCON'], `Prothrombin Concentration (${ptcon}%) is outside valid range (5 – 150%).`, `تركيز البروثرومبين (${ptcon}%) غير منطقي.`);
    }
    const hb = num('HB'), hct = num('HCT'), mchc = num('MCHC');
    if(hb !== null && hb > 26) addErr(['HB'], `Hemoglobin (${hb} g/dL) exceeds physiological limit (>26).`, `قيمة الهيموجلوبين (${hb}) غير منطقية.`);
    if(hct !== null && hct > 75) addErr(['HCT'], `Hematocrit (${hct}%) exceeds physiological limit (>75%).`, `قيمة الهيماتوكريت (${hct}%) غير منطقية.`);

    // 11. Soft Clinical Warnings (Rule of 3, MCHC, FBS vs PPBS)
    if(hb !== null && hct !== null && hb > 0){
      const ratio = hct / hb;
      if(ratio < 2.4 || ratio > 3.8){
        addWarn(['HB','HCT'], `CBC Rule of 3 mismatch: HCT (${hct}%) vs HB (${hb} g/dL) — expected HCT ≈ ${(hb*3).toFixed(1)}%. Verify typo or lipemia.`, `عدم توافق قاعدة الـ 3 بين الهيموجلوبين (${hb}) والهيماتوكريت (${hct}) — راجع الإدخال.`);
      }
    }
    if(mchc !== null && mchc > 38.5){
      addWarn(['MCHC','HB','HCT'], `MCHC (${mchc} g/dL) > 38.5 — check for lipemia, hemolysis, or cold agglutinins.`, `قيمة MCHC (${mchc}) مرتفعة بشكل غير معتاد — راجع العينة.`);
    }
    const fbs = num('FBS'), ppbs = num('PPBS');
    if(fbs !== null && ppbs !== null && fbs > ppbs + 60){
      addWarn(['FBS','PPBS'], `Fasting Glucose (${fbs}) is >60 mg/dL higher than 2h PPBS (${ppbs}) — verify sample swap.`, `السكر الصائم (${fbs}) أعلى بكثير من الفاطر (${ppbs}) — تأكد من عدم تبديل العينات.`);
    }

    return {errors, warnings, errCodes, warnCodes};
  }

  function updateBenchLogicGuard(visit){
    const box = document.getElementById('benchLogicAlert');
    if(!box || !visit) return;
    const {errors, warnings, errCodes, warnCodes} = validateClinicalLogic(visit);

    // Highlight offending inputs in Lab Bench
    document.querySelectorAll('#benchWorkspace input[data-res-code]').forEach(inp=>{
      const c = inp.dataset.resCode;
      inp.classList.toggle('logic-err', errCodes.has(c));
      inp.classList.toggle('logic-warn', !errCodes.has(c) && warnCodes.has(c));
    });

    // Update Approve button state visually
    const appBtn = document.getElementById('benchApproveBtn');
    if(appBtn){
      appBtn.style.opacity = errors.length ? '0.55' : '1';
      appBtn.title = errors.length ? 'Fix Clinical Logic Errors before approving' : 'Approve & Finalize Report';
    }

    let out = '';
    if(errors.length){
      out += `<div class="logic-alert-box err">
        <div class="logic-alert-hdr"><span>🛡️ Clinical Logic Guard — ${errors.length} Impossible Value${errors.length>1?'s':''} Blocked (يمنع الاعتماد حتى التصحيح)</span></div>
        <ul class="logic-alert-list">${errors.map(e=>`<li class="logic-alert-item">
          <span>⛔ <strong>${esc(e.msg)}</strong> <span style="opacity:.85">(${esc(e.ar)})</span></span>
          <button type="button" class="logic-jump-btn" data-jump-code="${esc(e.codes[0])}">Fix ${esc(e.codes.join(' / '))}</button>
        </li>`).join('')}</ul>
      </div>`;
    }
    if(warnings.length){
      out += `<div class="logic-alert-box warn">
        <div class="logic-alert-hdr"><span>⚠️ Clinical Plausibility Check — ${warnings.length} Warning${warnings.length>1?'s':''} (للمراجعة الطبية)</span></div>
        <ul class="logic-alert-list">${warnings.map(w=>`<li class="logic-alert-item">
          <span>⚠️ <strong>${esc(w.msg)}</strong> <span style="opacity:.85">(${esc(w.ar)})</span></span>
          <button type="button" class="logic-jump-btn" data-jump-code="${esc(w.codes[0])}">Check ${esc(w.codes.join(' / '))}</button>
        </li>`).join('')}</ul>
      </div>`;
    }
    box.innerHTML = out;
  }

  document.addEventListener('click', e=>{
    const jb = e.target.closest('[data-jump-code]');
    if(jb){
      const inp = document.querySelector(`#benchWorkspace input[data-res-code="${jb.dataset.jumpCode}"]`);
      if(inp){ inp.scrollIntoView({behavior:'smooth', block:'center'}); inp.focus(); inp.select(); }
    }
  });

  /* ==================== LIS v3.1: MICROBIOLOGY EMBEDDED BRIDGE & AUTO-SYNC ==================== */
  /* MICRO_APP_B64 extracted to standalone micro.html for 2x faster mobile loading */
  let microFrameLoaded = false;
  let microFrameReady = false;
  let microActiveTab = 'intake';
  const microPendingMsgs = [];

  function decodeB64Utf8(b64){
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  function ensureMicroFrameLoaded(){
    if(microFrameLoaded) return;
    microFrameLoaded = true;
    const frame = document.getElementById('microAppFrame');
    if(!frame) return;
    frame.src = 'micro.html?v=2026';
  }

  function postToMicro(msg){
    ensureMicroFrameLoaded();
    const frame = document.getElementById('microAppFrame');
    if(microFrameReady && frame && frame.contentWindow){
      frame.contentWindow.postMessage(msg, '*');
    } else {
      microPendingMsgs.push(msg);
    }
  }

  function mapCultureTest(code, testObj){
    const c = (code||'').toUpperCase();
    if(c==='UCULT')    return {ttype:'Urine Culture & Sensitivity', tcustom:'', stype:'Urine Specimen'};
    if(c==='BCULT')    return {ttype:'Blood Culture & Sensitivity', tcustom:'', stype:'Blood Specimen'};
    if(c==='SCULT')    return {ttype:'Stool Culture & Sensitivity', tcustom:'', stype:'Stool Specimen'};
    if(c==='PCULT')    return {ttype:'Wound / Pus Culture & Sensitivity', tcustom:'', stype:'Wound Swab / Pus'};
    if(c==='SPCULT')   return {ttype:'Sputum Culture & Sensitivity', tcustom:'', stype:'Sputum Specimen'};
    if(c==='TCULT')    return {ttype:'Throat Swab Culture & Sensitivity', tcustom:'', stype:'Throat Swab'};
    if(c==='HVSCULT')  return {ttype:'High Vaginal Swab (HVS) Culture & Sensitivity', tcustom:'', stype:'High Vaginal Swab'};
    if(c==='SEMCULT')  return {ttype:'Semen Culture & Sensitivity', tcustom:'', stype:'Semen Specimen'};
    if(c==='CSFCULT')  return {ttype:'CSF Culture & Sensitivity', tcustom:'', stype:'CSF Specimen'};
    if(c==='EARCULT')  return {ttype:'Ear / Eye Swab Culture & Sensitivity', tcustom:'', stype:'Ear / Conjunctival Swab'};
    if(c==='FUNGCULT') return {ttype:'Fungus Culture & Sensitivity', tcustom:'', stype:'Skin / Nail / Fungal Specimen'};
    if(c==='MCULT')    return {ttype:'Swab Culture & Sensitivity', tcustom:'', stype:'Swab'};
    const nm = (testObj && testObj.name) ? testObj.name : 'Culture & Sensitivity';
    return {ttype:'Other', tcustom:nm, stype:'Clinical Specimen'};
  }

  function getVisitCultureCodes(v){
    const map = getCatalogMap();
    return (v.tests||[]).filter(c=>{
      const t = map[c];
      if(!t) return false;
      return t.dept==='Microbiology' || /cult|swab|sputum/i.test(t.name||'') || /CULT/i.test(c);
    });
  }

  function visitHasCulture(v){
    return getVisitCultureCodes(v).length > 0;
  }

  function pushVisitCulturesToMicro(visit, patient){
    const cCodes = getVisitCultureCodes(visit);
    if(!cCodes.length) return;
    const map = getCatalogMap();
    const pat = patient || getPatient(visit.patientId);
    cCodes.forEach(c=>{
      const info = mapCultureTest(c, map[c]);
      postToMicro({
        type: 'MICRO_PUSH_VISIT',
        payload: {
          visitId: visit.id,
          testCode: c,
          partnerId: visit.partnerId || '',
          partnerName: visit.partnerName || '',
          name: pat.name,
          age: (pat.age !== undefined && pat.age !== null && String(pat.age).trim() !== '') ? `${pat.age} ${pat.ageUnit||'Years'}` : '',
          sex: pat.sex || '',
          phone: pat.phone || '',
          refDoctor: visit.refDoc || '',
          branch: visit.partnerName || visit.branch || '',
          notes: visit.notes || '',
          regAt: visit.createdAt || new Date().toISOString(),
          ttype: info.ttype,
          tcustom: info.tcustom,
          stype: info.stype
        }
      });
    });
    logAudit('Micro Auto-Sync', `Sent ${visit.id} (${cCodes.join(', ')}) to Microbiology Sample Reception`);
    toast(`🧫 Sent ${cCodes.length} culture(s) to Microbiology Sample Reception`, 'ok');
  }

  function openMicroTab(tab){
    microActiveTab = tab || 'intake';
    const sub = document.getElementById('microSubMenu');
    const parentBtn = document.getElementById('btnMicroAccordion');
    if(sub) sub.classList.add('open');
    if(parentBtn) parentBtn.classList.add('open');
    document.querySelectorAll('#microSubMenu .sb-item').forEach(b=>b.classList.toggle('active', b.dataset.microTab===microActiveTab));
    switchView('micro');
    const metaMap = {
      intake:'Microbiology → Sample Reception',
      builder:'Microbiology → Culture Report Editor',
      quick:'Microbiology → Fast Text-to-Report',
      timers:'Microbiology → Gram Stain & Timers',
      biochem:'Microbiology → Biochemical ID',
      mediaprep:'Microbiology → Media Prep',
      analytics:'Microbiology → Antibiogram & Stats',
      inventory:'Microbiology → Disks & Media Stock',
      clsi:'Microbiology → CLSI & SOP Guide',
      saved:'Microbiology → Reports Archive'
    };
    document.getElementById('topbarTitle').textContent = metaMap[microActiveTab] || 'Microbiology Unit';
    postToMicro({ type:'MICRO_SWITCH_TAB', tab: microActiveTab });
  }

  document.getElementById('btnMicroAccordion')?.addEventListener('click', ()=>{
    const sub = document.getElementById('microSubMenu');
    const btn = document.getElementById('btnMicroAccordion');
    if(!sub || !btn) return;
    const isOpen = sub.classList.toggle('open');
    btn.classList.toggle('open', isOpen);
    if(isOpen && ui.view !== 'micro'){
      openMicroTab('intake');
    }
  });

  document.getElementById('microSubMenu')?.addEventListener('click', e=>{
    const item = e.target.closest('[data-micro-tab]');
    if(!item) return;
    openMicroTab(item.dataset.microTab);
  });

  document.addEventListener('click', e=>{
    const om = e.target.closest('[data-action="open-in-micro"]');
    if(om){
      const v = state.visits.find(x=>x.id===om.dataset.id);
      if(v) pushVisitCulturesToMicro(v, getPatient(v.patientId));
      openMicroTab('intake');
    }
  });

  window.addEventListener('message', ev=>{
    const _mf = document.getElementById('microAppFrame');
    if(!_mf || !_mf.contentWindow || ev.source !== _mf.contentWindow) return;
    const d = ev.data || {};
    if(d.type === 'MICRO_READY'){
      microFrameReady = true;
      const frame = document.getElementById('microAppFrame');
      if(frame && frame.contentWindow){
        frame.contentWindow.postMessage({
          type: 'MICRO_SYNC_BRANDING',
          branding: {
            labName: state.settings.labName,
            doctor: state.settings.doctor,
            phone: state.settings.phone,
            logoDataUrl: state.settings.logoDataUrl || '',
            stampDataUrl: state.settings.stampDataUrl || ''
          }
        }, '*');
        // Auto-sync any existing AAHL culture visits once
        state.visits.forEach(v=>{ if(visitHasCulture(v)) pushVisitCulturesToMicro(v, getPatient(v.patientId)); });
        while(microPendingMsgs.length){
          frame.contentWindow.postMessage(microPendingMsgs.shift(), '*');
        }
      }
    }
    if(d.type === 'MICRO_PRINT_REPORT' && d.pagesHtml){
      const host = document.getElementById('microPrintHost');
      if(!host) return;
      const prevTitle = document.title;
      document.title = d.title || 'Culture Report';
      // Scope Micro Lab styles safely inside #microPrintHost only during print
      host.innerHTML = `<style id="microPrintScopedStyle">${d.styles || ''}</style><div id="pages" class="${d.isLabel?'label-print':''}">${d.pagesHtml}</div>`;
      document.body.classList.add('printing-micro-report');
      let cleaned = false;
      const cleanup = ()=>{
        if(cleaned) return;
        cleaned = true;
        document.body.classList.remove('printing-micro-report');
        host.innerHTML = '';
        document.title = prevTitle;
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      setTimeout(()=>{
        try {
          window.print();
        } catch(e) {
          toast('Print dialog unavailable in this browser.', 'err');
          cleanup();
        }
      }, 180);
      return;
    }
    if(d.type === 'MICRO_REPORT_SAVED' && d.payload){
      const mp = d.payload;
      let visit = mp.visitId ? state.visits.find(x => x.id === mp.visitId) : null;
      if(!visit && mp.patientName){
        const pNorm = String(mp.patientName).trim().toLowerCase();
        visit = state.visits.find(v => {
          const pt = getPatient(v.patientId);
          return pt && String(pt.name || '').trim().toLowerCase() === pNorm && visitHasCulture(v);
        });
      }
      if(visit){
        visit.results = visit.results || {};
        visit.microReports = visit.microReports || {};
        const cCodes = getVisitCultureCodes(visit);
        let targetCode = (mp.testCode && (visit.tests || []).includes(mp.testCode)) ? mp.testCode : null;
        if(!targetCode && cCodes.length){
          const map = getCatalogMap();
          targetCode = cCodes.find(c => {
            const info = mapCultureTest(c, map[c]);
            return info.ttype === mp.ttype;
          }) || cCodes[0];
        }
        if(targetCode){
          visit.results[targetCode] = mp.summary || (mp.nogrowth ? 'No Growth' : (mp.org || 'Completed'));
          visit.microReports[targetCode] = mp;
          // Auto-approve visit if all tests in this visit now have results
          const allFilled = (visit.tests || []).every(c => {
            const val = visit.results[c];
            if(val && typeof val === 'object') return Object.keys(val).length > 0;
            return val !== undefined && val !== null && String(val).trim() !== '';
          });
          if(visit.status === 'pending' || allFilled){
            if(visit.status !== 'approved') visit.status = 'review';
          }
          saveState();
          if(typeof renderVisits === 'function') renderVisits();
          if(typeof rhRenderVisits === 'function') rhRenderVisits();
          // Immediately push to Elrahma or Partner Portal if this is a Lab-to-Lab visit!
          if(visit.partnerId || (typeof window.isElrahmaVisit === 'function' && window.isElrahmaVisit(visit))){
            const pid = visit.partnerId || 'AL_RAHMA';
            if(typeof window.partnerPushToFirebase === 'function'){
              window.partnerPushToFirebase(pid, true, true);
            }else if(typeof window.rhPushToFirebase === 'function'){
              window.rhPushToFirebase(true, true);
            }
          }
          const pt = getPatient(visit.patientId);
          if(!d.silent && typeof toast === 'function'){
            toast(`✅ تم ترحيل نتيجة المزرعة للمريض ${(pt && pt.name) || mp.patientName} إلى الاستقبال والبوابة تلقائياً!`, 'ok');
          }
        }
      }
      return;
    }
    if(d.type === 'MICRO_COUNT'){
      const c = Number(d.count)||0;
      const el1 = document.getElementById('cntMicroIntake');
      const el2 = document.getElementById('cntMicroTotal');
      if(el1) el1.textContent = c;
      if(el2) el2.textContent = c;
    }
  });


  /* ==================== LIS v3.3: PT CONTROL/ISI LIVE CALC, STRUCTURED COMBO INPUT, SMART SEARCH ==================== */
  document.addEventListener('input', e=>{
    // Live combo-input save for Urine/Stool freeText fields
    const stInp = e.target.closest('input[data-struct-code]');
    if(stInp){
      const visit = state.visits.find(v=>v.id===ui.benchVisitId);
      if(!visit) return;
      const c = stInp.dataset.structCode, f = stInp.dataset.structField;
      if(!visit.results[c] || typeof visit.results[c]!=='object') visit.results[c]={};
      visit.results[c][f] = stInp.value;
      if(visit.status==='pending') visit.status='review';
      saveState();
      return;
    }
    // Live PT Control / ISI change -> recalculate INR & PTCON immediately
    if(e.target.id==='benchPtCtrl' || e.target.id==='benchPtIsi'){
      const visit = state.visits.find(v=>v.id===ui.benchVisitId);
      if(!visit) return;
      const ctrl = parseFloat(document.getElementById('benchPtCtrl')?.value);
      const isi = parseFloat(document.getElementById('benchPtIsi')?.value);
      if(!isNaN(ctrl) && ctrl > 0){ visit.ptControl = ctrl; state.settings.ptControl = ctrl; }
      if(!isNaN(isi) && isi > 0){ visit.ptIsi = isi; state.settings.ptIsi = isi; }
      runAutoFormulas(visit);
      saveState();
      ['INR','PTCON'].forEach(code=>{
        const el = document.querySelector(`#benchWorkspace input[data-res-code="${code}"]`);
        if(el) el.value = visit.results[code] ?? '';
      });
      updateBenchLogicGuard(visit);
      return;
    }
  });

  // Smart Top Search Dropdown (Patient Name AR/EN, Phone, Patient ID, Visit #)
  (function(){
    const inp = document.getElementById('topBarcodeInput');
    const dd = document.getElementById('smartSearchDD');
    if(!inp || !dd) return;
    function renderDD(){
      const q = inp.value.trim().toLowerCase();
      if(!q){ dd.classList.remove('open'); dd.innerHTML=''; return; }
      const matches = state.visits.filter(v=>{
        const p = getPatient(v.patientId);
        const hay = `${p.name} ${p.phone||''} ${p.id} ${v.id} ${v.refDoc||''}`.toLowerCase();
        return hay.includes(q);
      }).slice(0, 8);
      if(!matches.length){
        dd.innerHTML = `<div style="padding:10px;font-size:12px;color:var(--muted);text-align:center">No matching patient or visit for "${esc(inp.value)}"</div>`;
        dd.classList.add('open');
        return;
      }
      dd.innerHTML = matches.map(v=>{
        const p = getPatient(v.patientId);
        return `<div class="ss-item" data-ss-visit="${esc(v.id)}">
          <div>
            <div style="font-weight:800;font-size:13px" dir="auto">${esc(p.name)}</div>
            <div style="font-size:11px;color:var(--muted)">${esc(v.id)} &bull; ${esc(p.id)} ${p.phone?'&bull; '+esc(p.phone):''}</div>
          </div>
          <div style="display:flex;gap:4px">
            <button type="button" class="btn-teal btn-sm" data-ss-bench="${esc(v.id)}">Results</button>
            <button type="button" class="btn-outline btn-sm" data-ss-pdf="${esc(v.id)}">PDF</button>
          </div>
        </div>`;
      }).join('');
      dd.classList.add('open');
    }
    inp.addEventListener('input', renderDD);
    inp.addEventListener('focus', renderDD);
    dd.addEventListener('click', e=>{
      const b = e.target.closest('[data-ss-bench]');
      if(b){ ui.benchVisitId = b.dataset.ssBench; dd.classList.remove('open'); inp.value=''; switchView('bench'); return; }
      const p = e.target.closest('[data-ss-pdf]');
      if(p){ dd.classList.remove('open'); inp.value=''; openReportModal(p.dataset.ssPdf); return; }
      const row = e.target.closest('[data-ss-visit]');
      if(row){ ui.benchVisitId = row.dataset.ssVisit; dd.classList.remove('open'); inp.value=''; switchView('bench'); }
    });
    document.addEventListener('click', e=>{
      if(!e.target.closest('.tb-scan-box')) dd.classList.remove('open');
    });
  })();

  // Initial v3 apply
  applyThemeAndLang();
  updateV3SidebarBadges();

  /* ==================== LAB TO LAB MODULE (BLOCKCHAIN & ELRAHMA) ==================== */
  (function initLabToLab(){
    const BC_STORAGE_KEY = 'aahl_l2l_blockchain_v1';
    const BC_TESTS = [
      {k:'HBs',  name:'HBs Ag', desc:'Hepatitis B Surface Antigen', h:'HBs Ag'},
      {k:'HCV',  name:'HCV AB', desc:'Hepatitis C Antibody',        h:'HCV Ab'},
      {k:'HIV',  name:'HIV 1&amp;2 Ag/Ab Combo', desc:'',            h:'HIV 1&amp;2'},
      {k:'VDRL', name:'VDRL',   desc:'Syphilis',                    h:'VDRL'},
      {k:'WNV',  name:'West Nile Virus (WNV) IgM Antibodies', desc:'', h:'West Nile IgM'},
      {k:'HCVPCR', name:'HCV PCR', desc:'Hepatitis C Virus RNA - RT-PCR', h:'HCV PCR'}
    ];
    const BC_VIRSET = ['HBs','HCV','HIV','VDRL'];
    const BC_RNG = 'Not Detected: &lt; 0.90<br>Equivocal: 0.90 &ndash; 1.10<br>Detected: &gt; 1.10';
    const BC_PARAS = [
      'Test was performed using Enzyme-Linked Immunosorbent Assay (ELISA) Technique.',
      '<b>Clinical Evaluation:</b> Specific IgM antibodies typically emerge within 3 to 8 days following infection and indicate acute or recent Arbovirus exposure. A negative IgM result does not exclude acute West Nile virus infection if the specimen was collected within the first 8 days of symptom onset; correlate clinically and consider repeat convalescent testing or WNV RT-PCR if suspicion persists.',
      '<b>Clinical Consideration:</b> If serum was collected very early (&lt; 3&ndash;5 days) after symptom onset, antibody levels may be beneath detectable limits. If high clinical suspicion remains (e.g., unexplained acute febrile illness, meningoencephalitis), a convalescent sample collected 1 to 2 weeks later or WNV RT-PCR should be considered.',
      "<b>Recommendation:</b> Correlate with the patient's presenting symptoms and clinical history. No serological evidence of acute West Nile Virus infection is detected."
    ];

    let l2lPartner = 'blockchain';
    let bcSubTab = 'entry';

    function todayFormatted(){
      const d = new Date();
      const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      return `${String(d.getDate()).padStart(2,'0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
    }

    function bcNewCase(code, age, withVir){
      const sel = {}, val = {};
      BC_TESTS.forEach(t => { sel[t.k] = false; val[t.k] = ''; });
      sel.WNV = true;
      if(withVir) BC_VIRSET.forEach(k => { sel[k] = true; });
      return { code: code || '', age: age || '', sel, val };
    }

    function bcDefaultStore(){
      return {
        draft: {
          date: todayFormatted(),
          ref0: 1827,
          note: '',
          cases: [bcNewCase('', '', false)]
        },
        batches: [],
        prices: { WNV: 800, HBs: 0, HCV: 0, HIV: 0, VDRL: 0, HCVPCR: 200, virSolo: 50 },
        economics: { pkgPrice: 800, caseCost: 400 },
        portalPin: '2026',
        claims: []
      };
    }

    let bcStore = bcDefaultStore();
    function bcLoad(){
      try{
        const raw = localStorage.getItem(BC_STORAGE_KEY);
        if(raw){
          const parsed = JSON.parse(raw);
          if(parsed && parsed.draft && Array.isArray(parsed.batches)){
            bcStore = parsed;
            if(!Array.isArray(bcStore.draft.cases)) bcStore.draft.cases = [];
            if(!bcStore.prices) bcStore.prices = { WNV: 800, HBs: 0, HCV: 0, HIV: 0, VDRL: 0, HCVPCR: 200, virSolo: 50 }; if(bcStore.prices.HCVPCR == null) bcStore.prices.HCVPCR = 200; if(bcStore.prices.virSolo == null) bcStore.prices.virSolo = 50;
            if(!Array.isArray(bcStore.claims)) bcStore.claims = [];
            if(!bcStore.economics) bcStore.economics = { pkgPrice: 800, caseCost: 400 };
            if(!bcStore.portalPin) bcStore.portalPin = '2026';
            return;
          }
        }
      }catch(e){}
      bcStore = bcDefaultStore();
    }
    let bcAutoSyncTimer = null;
    let bcCloudHydrated = false;
    function bcScheduleAutoSync(){
      if(!bcCloudHydrated) return; // Never auto-push before boot cloud check completes!
      if(bcAutoSyncTimer) clearTimeout(bcAutoSyncTimer);
      bcAutoSyncTimer = setTimeout(() => {
        if(typeof bcPushToFirebase === 'function') bcPushToFirebase(true);
      }, 1800);
    }
    function bcSave(skipSync){
      try{ localStorage.setItem(BC_STORAGE_KEY, JSON.stringify(bcStore)); }catch(e){}
      updateL2LBadges();
      if(!skipSync) bcScheduleAutoSync();
    }

    function bcEsc(s){
      return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    }
    function bcNormDigits(s){
      return String(s == null ? '' : s)
        .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660))
        .replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0))
        .replace(/[\u066B\u060C,]/g, '.')
        .trim();
    }
    function bcFmt(x){ return x >= 10 ? String(Math.round(x * 10) / 10) : x.toFixed(2); }
    function bcPad4(n){ return String(n).padStart(4, '0'); }
    function bcYearFromDate(dateStr){
      const m = String(dateStr || '').match(/\b(20\d{2})\b/);
      return m ? m[1] : String(new Date().getFullYear());
    }

    function bcInterpret(key, raw){
      if(key === 'HCVPCR'){
        const s = String(raw || '').trim();
        if(!s) return null;
        const low = s.toLowerCase();
        if(/^(not\s*detected|undetected|negative|neg|nil|0|<\s*15(\s*iu\/ml)?)$/i.test(low) || low.includes('not detected') || low.includes('undetected')){
          return {label:'Not Detected', num:(low.includes('15') ? '< 15 IU/mL' : ''), color:'#16794C', kind:'neg'};
        }
        return {label:'Detected', num:s, color:'#C0392B', kind:'pos'};
      }
      if(key === 'VDRL'){
        const s = String(raw || '').trim().toLowerCase();
        if(/^(negative|neg|non[\s-]*reactive|nr|not\s*detected|nil)$/i.test(s)) return {label:'Negative', num:'', color:'#16794C', kind:'neg'};
        if(/^(positive|pos|reactive|detected)$/i.test(s)) return {label:'Reactive', num:'', color:'#C0392B', kind:'pos'};
        return null;
      }
      const lowTxt = String(raw || '').trim().toLowerCase();
      if(/^(non[\s-]*reactive|negative|neg|nr|not\s*detected|undetected)$/i.test(lowTxt)){
        return {label:'Non-Reactive', num:'', color:'#16794C', kind:'neg'};
      }
      if(/^(equivocal|borderline|eq)$/i.test(lowTxt)){
        return {label:'Equivocal', num:'', color:'#B7791F', kind:'eq'};
      }
      if(/^(reactive|positive|pos|detected)$/i.test(lowTxt)){
        return {label:'Reactive', num:'', color:'#C0392B', kind:'pos'};
      }
      const t = bcNormDigits(raw);
      if(!t) return null;
      const ineq = t.match(/^([<>]=?|[≤≥])\s*([0-9]+(?:\.[0-9]+)?)$/);
      if(ineq){
        const op = ineq[1];
        const x = Number(ineq[2]);
        if(isNaN(x) || x < 0) return null;
        const numStr = `${op} ${bcFmt(x)}`;
        if(op.startsWith('<') || op === '≤'){
          if(x <= 0.90) return {label:'Non-Reactive', num:numStr, color:'#16794C', kind:'neg'};
          if(x <= 1.10) return {label:'Equivocal', num:numStr, color:'#B7791F', kind:'eq'};
          return {label:'Reactive', num:numStr, color:'#C0392B', kind:'pos'};
        }else{
          if(x >= 1.10) return {label:'Reactive', num:numStr, color:'#C0392B', kind:'pos'};
          if(x >= 0.90) return {label:'Equivocal', num:numStr, color:'#B7791F', kind:'eq'};
          return {label:'Non-Reactive', num:numStr, color:'#16794C', kind:'neg'};
        }
      }
      if(isNaN(Number(t))) return null;
      const x = Number(t);
      if(x < 0) return null;
      if(x < 0.90) return {label:'Non-Reactive', num:bcFmt(x), color:'#16794C', kind:'neg'};
      if(x <= 1.10) return {label:'Equivocal', num:bcFmt(x), color:'#B7791F', kind:'eq'};
      return {label:'Reactive', num:bcFmt(x), color:'#C0392B', kind:'pos'};
    }

    function bcLiveBadgeHTML(key, raw){
      if(String(raw || '').trim() === '') return '';
      const r = bcInterpret(key, raw);
      if(!r) return '<div class="bc-live-badge bad">قيمة غير صحيحة</div>';
      return `<div class="bc-live-badge ${r.kind}">${r.label}</div>`;
    }

    function updateL2LBadges(){
      const totalArchivedCases = bcStore.batches.reduce((acc, b) => acc + (b.cases ? b.cases.length : 0), 0);
      const rhCases = (typeof isElrahmaVisit === 'function' && state && Array.isArray(state.visits))
        ? state.visits.filter(isElrahmaVisit).length
        : 0;
      const b1 = document.getElementById('cntL2LTotal');
      const b2 = document.getElementById('cntL2LBlockchain');
      const b3 = document.getElementById('bcArchBadge');
      const b4 = document.getElementById('bcClaimsBadge');
      const b5 = document.getElementById('cntL2LElrahma');
      if(b1) b1.textContent = totalArchivedCases + rhCases;
      if(b2) b2.textContent = totalArchivedCases;
      if(b3) b3.textContent = totalArchivedCases;
      if(b4) b4.textContent = (bcStore.claims || []).length;
      if(b5) b5.textContent = rhCases;
    }

    function openL2LPartner(partner){
      l2lPartner = partner || 'blockchain';
      const sub = document.getElementById('l2lSubMenu');
      const parentBtn = document.getElementById('btnL2LAccordion');
      if(sub) sub.classList.add('open');
      if(parentBtn) parentBtn.classList.add('open');
      switchView('lab2lab');
      document.querySelectorAll('#l2lSubMenu .sb-item').forEach(b => b.classList.toggle('active', b.dataset.l2lPartner === l2lPartner));
      document.querySelectorAll('[data-l2l-switch]').forEach(b => b.classList.toggle('active', b.dataset.l2lSwitch === l2lPartner));
      const bcPane = document.getElementById('l2lPartnerBlockchain');
      const rhPane = document.getElementById('l2lPartnerElrahma');
      const bcTabs = document.getElementById('bcSubTabs');
      const rhTabs = document.getElementById('rhSubTabs');
      const bcHeroAct = document.getElementById('bcHeroActions');
      const rhHeroAct = document.getElementById('rhHeroActions');
      const bcHeroSt  = document.getElementById('bcHeroStats');
      const l2lView   = document.getElementById('view-lab2lab');
      const isBc = (l2lPartner === 'blockchain');
      if(l2lView) l2lView.setAttribute('data-active-partner', isBc ? 'blockchain' : 'elrahma');
      if(typeof setActiveDynamicPartner === 'function' && !isBc){
        setActiveDynamicPartner(l2lPartner === 'elrahma' ? 'AL_RAHMA' : l2lPartner);
      }
      const curP = (!isBc && typeof getActiveL2LPartner === 'function') ? getActiveL2LPartner() : null;
      const curPName = (curP && curP.name) || 'الرحمة';
      const curPMode = (curP && curP.billingMode === 'claims') ? 'مطالبات مجمّعة' : 'حساب يومي فوري — اليوم بيومه';
      if(bcPane) bcPane.style.display = isBc ? 'block' : 'none';
      if(rhPane) rhPane.style.display = isBc ? 'none' : 'block';
      if(bcTabs) bcTabs.style.display = isBc ? 'flex' : 'none';
      if(rhTabs) rhTabs.style.display = isBc ? 'none' : 'flex';
      if(bcHeroAct) bcHeroAct.style.display = isBc ? 'flex' : 'none';
      if(rhHeroAct) rhHeroAct.style.display = isBc ? 'none' : 'flex';
      if(bcHeroSt)  bcHeroSt.style.display  = isBc ? 'flex' : 'none';
      const titleEl = document.getElementById('topbarTitle');
      if(titleEl){
        titleEl.textContent = isBc ? 'Lab to Lab → Blockchain Medical Lab' : ('Lab to Lab → ' + curPName);
      }
      const hIcon  = document.getElementById('l2lHeroIcon');
      const hName  = document.getElementById('l2lHeroName');
      const hSub   = document.getElementById('l2lHeroSub');
      const hBadge = document.getElementById('l2lPartnerBadge');
      if(hIcon)  hIcon.innerHTML  = isBc ? '<svg class="aahl-ico" width="26" height="26" aria-hidden="true"><use href="#ico-dna"/></svg>' : '<svg class="aahl-ico" width="26" height="26" aria-hidden="true"><use href="#ico-hospital"/></svg>';
      if(hBadge) hBadge.textContent = isBc ? 'شريك مستقل · Blockchain' : (`شريك مستقل · ${curP && curP.priceListName ? curP.priceListName : 'PRICE 2026'}`);
      if(hName)  hName.textContent  = isBc ? 'Blockchain Medical Lab' : curPName;
      if(hSub)  hSub.textContent  = isBc
        ? 'إدخال سريع بالـ Enter · استيراد ريكوست PDF/صورة · تقارير A4 مخصصة ومطالبات مالية تلقائية'
        : `نظام المحاسبة: ${curPMode} · مربوط تلقائياً بزيارات «${curPName}» مع بوابة نتائج مستقلة وقائمة أسعار خاصة`;
      if(isBc){
        bcRenderAll();
      }else{
        if(typeof rhRenderVisits === 'function') rhRenderVisits();
      }
    }

    function setBcSubTab(tab){
      bcSubTab = tab || 'entry';
      document.querySelectorAll('[data-bc-tab]').forEach(b => b.classList.toggle('active', b.dataset.bcTab === bcSubTab));
      const tEntry = document.getElementById('bcTabEntry');
      const tArch  = document.getElementById('bcTabArchive');
      const tClaim = document.getElementById('bcTabClaims');
      const tStats = document.getElementById('bcTabStats');
      if(tEntry) tEntry.style.display = (bcSubTab === 'entry') ? 'flex' : 'none';
      if(tArch)  tArch.style.display  = (bcSubTab === 'archive') ? 'flex' : 'none';
      if(tClaim) tClaim.style.display = (bcSubTab === 'claims') ? 'flex' : 'none';
      if(tStats) tStats.style.display = (bcSubTab === 'stats') ? 'flex' : 'none';
      if(bcSubTab === 'archive') bcRenderArchive();
      if(bcSubTab === 'claims') bcRenderClaimsStub();
      if(bcSubTab === 'stats') bcRenderStats();
    }

    let rhSubTab = 'daily';
    function setRhSubTab(tab){
      rhSubTab = tab || 'daily';
      document.querySelectorAll('[data-rh-tab]').forEach(b => b.classList.toggle('active', b.dataset.rhTab === rhSubTab));
      const tDaily  = document.getElementById('rhTabDaily');
      const tLedger = document.getElementById('rhTabLedger');
      const tHub    = document.getElementById('rhTabHub');
      if(tDaily)  tDaily.style.display  = (rhSubTab === 'daily')  ? 'flex' : 'none';
      if(tLedger) tLedger.style.display = (rhSubTab === 'ledger') ? 'flex' : 'none';
      if(tHub)    tHub.style.display    = (rhSubTab === 'hub')    ? 'flex' : 'none';
    }
    document.addEventListener('click', function(e){
      const tabBtn = e.target.closest('[data-rh-tab]');
      if(tabBtn){ setRhSubTab(tabBtn.dataset.rhTab); return; }
      const openDayBtn = e.target.closest('[data-rh-openday]');
      if(openDayBtn){ setTimeout(() => setRhSubTab('daily'), 0); }
    });


    let bcFilterOnlyPending = false;
    let bcGridSearchQuery = '';

    function bcCaseStatus(c){
      let req = 0, filled = 0, flagged = false, invalid = false;
      BC_TESTS.forEach(t => {
        if(!c.sel || !c.sel[t.k]) return;
        req++;
        const raw = (c.val && c.val[t.k]) || '';
        if(String(raw).trim() !== ''){
          filled++;
          const r = bcInterpret(t.k, raw);
          if(!r) invalid = true;
          else if(r.kind !== 'neg') flagged = true;
        }
      });
      const done = req > 0 && filled === req && !invalid && String(c.code||'').trim() !== '';
      return { req, filled, done, flagged, invalid };
    }

    function bcUpdateProgressAndHero(){
      const cases = bcStore.draft.cases || [];
      let doneCnt = 0, flagCnt = 0, pendCnt = 0;
      cases.forEach(c => {
        const s = bcCaseStatus(c);
        if(s.done) doneCnt++;
        else pendCnt++;
        if(s.flagged) flagCnt++;
      });
      const pct = cases.length ? Math.round((doneCnt / cases.length) * 100) : 0;
      const sumEl = document.getElementById('bcProgSummary');
      const fillEl = document.getElementById('bcProgFill');
      if(sumEl){
        sumEl.innerHTML = `مكتمل: <b style="color:#0E9F8E">${doneCnt} / ${cases.length}</b> حالة (${pct}%)` +
          (pendCnt ? ` · <span style="color:#d97706">ناقص: ${pendCnt}</span>` : '') +
          (flagCnt ? ` · <span style="color:#dc2626">⚠️ Reactive/Equivocal: ${flagCnt}</span>` : '');
      }
      if(fillEl) fillEl.style.width = pct + '%';

      const liveClaimEl = document.getElementById('bcLiveClaimPill');
      if(liveClaimEl && typeof bcCalcClaimStats === 'function'){
        const validCases = cases.filter(c => String(c.code || '').trim() !== '');
        const st = bcCalcClaimStats(validCases, bcStore.prices);
        liveClaimEl.textContent = `💰 المطالبة: ${st.grandTotal.toLocaleString('en-US')} ج.م (${st.casesCount} حالة · ${st.totalTests} فحص)`;
      }
      if(typeof bcRenderQuickBatchSelect === 'function') bcRenderQuickBatchSelect();

      const heroStats = document.getElementById('bcHeroStats');
      if(heroStats){
        const totalDays = bcStore.batches.length;
        const totalArch = bcStore.batches.reduce((a, b) => a + (b.cases ? b.cases.length : 0), 0);
        const unpaidClaimEgp = (bcStore.claims || []).filter(c => !c.paid).reduce((a, c) => a + (Number(c.grandTotal) || 0), 0);
        const paidClaimEgp   = (bcStore.claims || []).filter(c =>  c.paid).reduce((a, c) => a + (Number(c.grandTotal) || 0), 0);
        const eco = bcStore.economics || { pkgPrice: 800, caseCost: 400 };
        const netProfit = totalArch * ((Number(eco.pkgPrice)||800) - (Number(eco.caseCost)||400));
        heroStats.innerHTML =
          `<span class="l2l-hstat">الأيام <b>${totalDays}</b></span>` +
          `<span class="l2l-hstat">الحالات <b>${totalArch}</b></span>` +
          `<span class="l2l-hstat">مطالبات مستحقة <b style="color:#fde047">${unpaidClaimEgp.toLocaleString('en-US')} ج.م</b></span>` +
          (paidClaimEgp ? `<span class="l2l-hstat">تم سداده <b style="color:#4ade80">${paidClaimEgp.toLocaleString('en-US')} ج.م</b></span>` : '') +
          `<span class="l2l-hstat">صافي الربح <b>${netProfit.toLocaleString('en-US')} ج.م</b></span>`;
      }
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

    function bcRenderGrid(){
      const g = document.getElementById('bcGrid');
      if(!g) return;
      let h = '<thead><tr><th>#</th><th>Patient Code</th><th>Age</th>';
      BC_TESTS.forEach(t => { h += '<th>' + t.h + '</th>'; });
      h += '<th>Comment / Rec.</th><th>Actions</th></tr></thead><tbody>';
      const q = bcGridSearchQuery.trim().toLowerCase();
      let shown = 0;
      bcStore.draft.cases.forEach((c, i) => {
        const st = bcCaseStatus(c);
        if(bcFilterOnlyPending && st.done) return;
        if(q && !String(c.code || '').toLowerCase().includes(q)) return;
        shown++;
        const rowCls = st.flagged ? 'bc-row-flagged' : (st.done ? 'bc-row-done' : 'bc-row-pending');
        const allVirOn = BC_VIRSET.every(k => c.sel && c.sel[k]);
        const cmt = String(c.comment || '');
        const hasPcrRec = /\bpcr\b/i.test(cmt);
        const hasWbRec  = /western\s*blot/i.test(cmt);
        const hasRepRec = /repeat/i.test(cmt);
        h += `<tr data-i="${i}" class="${rowCls}"><td><b>${i+1}</b><div style="font-size:10px">${st.flagged?'⚠️':(st.done?'✅':'⏳')}</div></td>` +
             `<td class="code"><input type="text" data-f="code" value="${bcEsc(c.code)}" placeholder="126115588"></td>` +
             `<td class="age"><input type="text" data-f="age" value="${bcEsc(c.age)}" placeholder="30"></td>`;
        BC_TESTS.forEach(t => {
          const on = !!(c.sel && c.sel[t.k]);
          const v = (c.val && c.val[t.k]) || '';
          h += `<td class="t ${on ? 'on' : 'off'}"><label><input type="checkbox" data-s="${t.k}"${on ? ' checked' : ''}> Req</label><br>`;
          if(t.k === 'VDRL'){
            h += `<select data-v="VDRL"${on ? '' : ' disabled'}><option value=""></option><option${v==='Negative'?' selected':''}>Negative</option><option${v==='Positive'?' selected':''}>Positive</option></select>`;
          }else if(t.k === 'HCVPCR'){
            h += `<input type="text" list="bcHcvPcrOpts" data-v="HCVPCR" value="${bcEsc(v)}"${on ? '' : ' disabled'} placeholder="Not Detected" style="width:102px">`;
          }else{
            h += `<input type="text" inputmode="decimal" data-v="${t.k}" value="${bcEsc(v)}"${on ? '' : ' disabled'} placeholder="0.00">`;
          }
          h += `<div class="bc-live-slot" data-live="${t.k}">${on ? bcLiveBadgeHTML(t.k, v) : ''}</div></td>`;
        });
        h += `<td class="bc-cmt-cell">` +
             `<div class="bc-rec-chips">` +
               `<button type="button" class="bc-rec-chip ${hasPcrRec?'active':''}" data-act="rec-pcr" title="إضافة/إزالة توصية PCR">Rec. PCR</button>` +
               `<button type="button" class="bc-rec-chip ${hasWbRec?'active':''}" data-act="rec-wb" title="إضافة/إزالة توصية Western Blot">Western Blot</button>` +
               `<button type="button" class="bc-rec-chip ${hasRepRec?'active':''}" data-act="rec-rep" title="إضافة/إزالة توصية إعادة العينة">Repeat</button>` +
             `</div>` +
             `<textarea class="bc-cmt-inp" rows="2" data-f="comment" placeholder="Comment / Recommendation...">${bcEsc(cmt)}</textarea>` +
             `</td>`;
        h += `<td style="white-space:nowrap">` +
             `<button type="button" class="bc-btn ${allVirOn ? 'vir-on' : 'sec'} mini" data-act="vir" title="Toggle Virology Panel (HBs, HCV, HIV, VDRL)">${allVirOn ? '✓ Viruses' : '+ Viruses'}</button> ` +
             `<button type="button" class="bc-btn teal mini" data-act="print1" title="Preview & Print this case">👁️</button> ` +
             `<button type="button" class="bc-btn danger mini" data-act="del" title="Delete case">✕</button>` +
             `</td></tr>`;
      });
      if(!shown){
        h += `<tr><td colspan="11" style="padding:20px;color:#64748b">${bcStore.draft.cases.length ? 'لا توجد حالات مطابقة للفلتر الحالي.' : 'لا توجد حالات في الجدول — ارفع ملف ريكوست PDF أو اضغط «+ حالة جديدة».'}</td></tr>`;
      }
      h += '</tbody>';
      g.innerHTML = h;
      bcUpdateProgressAndHero();
    }

    function bcValidateCases(cases, dateStr, ref0){
      const errs = [];
      if(!cases || !cases.length) errs.push('مفيش حالات في الجدول.');
      if(!String(dateStr || '').trim()) errs.push('اكتب تاريخ التقرير.');
      if(!ref0 || Number(ref0) <= 0) errs.push('اكتب أول رقم Lab Ref صحيح.');
      (cases || []).forEach((c, i) => {
        const n = i + 1;
        let any = false;
        if(!String(c.code || '').trim()) errs.push(`الحالة ${n}: كود المريض ناقص.`);
        if(!String(c.age || '').trim()) errs.push(`الحالة ${n}: السن ناقص.`);
        BC_TESTS.forEach(t => {
          if(!c.sel || !c.sel[t.k]) return;
          any = true;
          const raw = (c.val && c.val[t.k]) || '';
          if(String(raw).trim() === ''){
            errs.push(`الحالة ${n} (${c.code || 'بدون كود'}): نتيجة ${t.h.replace('&amp;','&')} ناقصة.`);
          }else if(!bcInterpret(t.k, raw)){
            errs.push(`الحالة ${n} (${c.code || 'بدون كود'}): قيمة ${t.h.replace('&amp;','&')} غير صحيحة ("${raw}").`);
          }
        });
        if(!any) errs.push(`الحالة ${n} (${c.code || 'بدون كود'}): مفيش أي تحليل متعلّم عليه.`);
      });
      return errs;
    }

    function bcPageHTML(c, idxInBatch, totalPages, dateStr, labRefStr, pageNum){
      let rows = '', wnvNeg = false;
      BC_TESTS.forEach(t => {
        if(!c.sel || !c.sel[t.k]) return;
        const r = bcInterpret(t.k, c.val[t.k]);
        if(!r) return;
        if(t.k === 'WNV' && r.kind === 'neg') wnvNeg = true;
        rows += `<tr><td><b>${t.name}</b>${t.desc ? ' <span style="color:#6B7785">(' + t.desc + ')</span>' : ''}</td>` +
                `<td class="rv"><b style="color:${r.color}">${r.label}</b>${r.num ? '&nbsp; <b class="n">' + r.num + '</b>' : ''}</td>` +
                `<td class="rg">${t.k === 'VDRL' ? 'Negative' : (t.k === 'HCVPCR' ? 'Not Detected (&lt; 15 IU/mL)' : BC_RNG)}</td></tr>`;
      });
      const paras = wnvNeg ? BC_PARAS : BC_PARAS.slice(0, 1);
      const commentLines = String(c.comment || '')
        .split(/\s*\|\s*|\r?\n/)
        .map(s => s.trim().replace(/^(?:Recommendation\s*:\s*){2,}/i, 'Recommendation: '))
        .filter(Boolean);
      const customCommentHTML = commentLines.length
        ? `<div style="margin-top:7px;padding:7px 11px;background:#fffbeb;border-left:3.5px solid #d97706;border-radius:4px;color:#78350f">` +
            `<div style="font-size:8.5pt;font-weight:800;letter-spacing:.4px;text-transform:uppercase;color:#92400e;margin-bottom:3px">Comment</div>` +
            commentLines.map(ln => `<div style="font-size:8.8pt;font-weight:700;line-height:1.45;margin-top:2px">${commentLines.length > 1 ? '&bull; ' : ''}${bcEsc(ln)}</div>`).join('') +
          `</div>`
        : '';
      const ageStr = /^\d+$/.test(String(c.age || '').trim()) ? (String(c.age).trim() + ' Years') : bcEsc(c.age);
      return `<div class="bc-page">` +
        `<div class="bc-hdr"><div class="bc-brand">Blockchain<small>MEDICAL LABORATORY</small></div>` +
        `<div class="bc-hinfo">Virology &amp; Immunology Department<br>Report date: ${bcEsc(dateStr)}<br>Lab ref: ${bcEsc(labRefStr)}</div></div>` +
        `<div class="bc-rtitle">Serological Diagnostic Report</div>` +
        `<div class="bc-rsub">Enzyme Immunoassay (ELISA) - Serum analysis</div>` +
        `<table class="bc-pt"><tr>` +
          `<td style="width:36%"><span class="l">PATIENT</span><span class="v">Case #${idxInBatch + 1} (${bcEsc(c.code)})</span></td>` +
          `<td style="width:22%"><span class="l">AGE</span>${ageStr}</td>` +
          `<td style="width:20%"><span class="l">SPECIMEN</span>Serum Sample</td>` +
          `<td style="width:22%"><span class="l">METHODOLOGY</span>ELISA Technique</td>` +
        `</tr></table>` +
        `<div class="bc-sec">TEST RESULTS</div>` +
        `<table class="bc-rt"><tr><th style="width:46%">TEST</th><th style="width:26%">RESULT</th><th style="width:28%">REFERENCE RANGE</th></tr>${rows}</table>` +
        `<div class="bc-sec">CLINICAL NOTE / REMARKS</div>` +
        `<div class="bc-rem">${paras.map(p => '<p>' + p + '</p>').join('')}${customCommentHTML}</div>` +
        `<div class="bc-sig"><div><b>Medical Virologist</b><span>Quality Control Verified</span></div><div><b>Laboratory Director</b><span>Consultant Pathologist</span></div></div>` +
        `<div class="bc-ftr"><div><b>Blockchain Medical Laboratory</b>This report relates only to the sample tested.</div><div>Page ${pageNum} of ${totalPages}</div></div>` +
        `<div class="bc-band"><i></i></div></div>`;
    }

    function bcOpenPreview(cases, dateStr, ref0, singleIndex){
      const yr = bcYearFromDate(dateStr);
      const list = (typeof singleIndex === 'number') ? [{ c: cases[singleIndex], origIdx: singleIndex }] : cases.map((c, i) => ({ c, origIdx: i }));
      const N = list.length;
      const flagged = [];
      const pagesHtml = list.map((item, pIdx) => {
        const c = item.c;
        const labRef = c.labRef || `LAB-${yr}-${bcPad4(Number(ref0) + item.origIdx)}`;
        BC_TESTS.forEach(t => {
          if(c.sel && c.sel[t.k]){
            const r = bcInterpret(t.k, c.val[t.k]);
            if(r && r.kind !== 'neg' && flagged.indexOf(c.code || (item.origIdx + 1)) < 0){
              flagged.push(c.code || (item.origIdx + 1));
            }
          }
        });
        return bcPageHTML(c, item.origIdx, N, dateStr, labRef, pIdx + 1);
      }).join('');

      document.getElementById('bcPreviewPages').innerHTML = pagesHtml;
      document.getElementById('bcPreviewMsg').textContent =
        `${N} تقرير` + (flagged.length ? ` — ⚠️ راجع حالات Equivocal/Reactive: ${flagged.join(' , ')}` : ' — جميع النتائج Non-Reactive / Negative');
      const dRep = bcParseDateParts((bcStore.draft && bcStore.draft.date) || '');
      bcCurrentPrintTitle = 'نتائج بلوكتشين - ' + bcFormatFileDate({ dateKey: dRep.dateKey, dateAr: dRep.dateAr });
      bcActivePreviewClaim = null;
      const _saveClBtn = document.getElementById('bcBtnSavePreviewClaim');
      if(_saveClBtn) _saveClBtn.style.display = 'none';
      document.getElementById('bcPreviewOverlay').classList.add('open');
      const _pgWrap = document.getElementById('bcPreviewPages');
      if(_pgWrap) _pgWrap.scrollTop = 0;
    }

    let bcCurrentPrintTitle = '';
    const bcOrigDocTitle = document.title;

    function bcFormatFileDate(obj){
      if(obj && obj.dateKey){
        const m = String(obj.dateKey).match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if(m) return `${m[3]}-${m[2]}-${m[1]}`;
      }
      if(obj && obj.ref){
        const m = String(obj.ref).match(/(\d{4})-(\d{2})(\d{2})$/);
        if(m) return `${m[3]}-${m[2]}-${m[1]}`;
      }
      if(obj && obj.dateAr){
        return String(obj.dateAr).replace(/[\\/:*?"<>|]/g, '-').trim();
      }
      const d = new Date();
      return `${String(d.getDate()).padStart(2,'0')}-${String(d.getMonth()+1).padStart(2,'0')}-${d.getFullYear()}`;
    }

    function bcPrintPreviewPages(){
      const host = document.getElementById('bcPrintHost');
      const pagesEl = document.getElementById('bcPreviewPages');
      if(!host || !pagesEl) return;
      host.innerHTML = pagesEl.innerHTML;
      document.body.classList.add('printing-bc-report');
      if(bcCurrentPrintTitle) document.title = bcCurrentPrintTitle;
      const cleanup = () => {
        document.body.classList.remove('printing-bc-report');
        document.title = bcOrigDocTitle;
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      setTimeout(() => { window.print(); }, 80);
    }

    function bcShowErrors(errs){
      const box = document.getElementById('bcErrBox');
      if(!box) return;
      if(!errs.length){ box.style.display = 'none'; box.innerHTML = ''; return; }
      box.style.display = 'block';
      box.innerHTML = '<b>لازم تصلح الحاجات دي قبل المتابعة:</b><ul>' + errs.map(e => '<li>' + bcEsc(e) + '</li>').join('') + '</ul>';
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    /* ---------- Date Normalization for Request-Date Grouping ---------- */
    const BC_EN_MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const BC_EN_MONTHS_FULL  = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const BC_AR_MONTHS       = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

    function bcParseDateParts(dateStr){
      const s = String(dateStr || '').trim();
      // Match "December 3, 2026" or "Dec 3, 2026"
      let m = s.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(20\d{2})/);
      if(m){
        const mIdx = BC_EN_MONTHS_SHORT.findIndex(x => m[1].toLowerCase().startsWith(x.toLowerCase()));
        if(mIdx >= 0){
          const d = parseInt(m[2], 10), y = parseInt(m[3], 10);
          return buildDateObj(y, mIdx, d);
        }
      }
      // Match "03 Dec 2026" or "3 December 2026"
      m = s.match(/(\d{1,2})\s+([A-Za-z]+)\s+(20\d{2})/);
      if(m){
        const mIdx = BC_EN_MONTHS_SHORT.findIndex(x => m[2].toLowerCase().startsWith(x.toLowerCase()));
        if(mIdx >= 0){
          const d = parseInt(m[1], 10), y = parseInt(m[3], 10);
          return buildDateObj(y, mIdx, d);
        }
      }
      // Match Arabic date e.g. "19 ديسمبر 2026"
      const normS = bcNormDigits(s);
      for(let mi = 0; mi < BC_AR_MONTHS.length; mi++){
        const arM = BC_AR_MONTHS[mi];
        const rx = new RegExp('(\\d{1,2})\\s+' + arM + '\\s+(20\\d{2})');
        const am = normS.match(rx);
        if(am) return buildDateObj(parseInt(am[2], 10), mi, parseInt(am[1], 10));
      }
      // Match "2026-12-03" or "3-12-2026" or "3/12/2026"
      m = normS.match(/(20\d{2})[-\/](\d{1,2})[-\/](\d{1,2})/);
      if(m) return buildDateObj(parseInt(m[1],10), parseInt(m[2],10)-1, parseInt(m[3],10));
      m = normS.match(/(\d{1,2})[-\/](\d{1,2})[-\/](20\d{2})/);
      if(m) return buildDateObj(parseInt(m[3],10), parseInt(m[2],10)-1, parseInt(m[1],10));
      const now = new Date();
      return buildDateObj(now.getFullYear(), now.getMonth(), now.getDate());
    }
    function buildDateObj(y, mIdx, d){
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

    let bcActivePreviewClaim = null;

    function bcCanonicalClaimDateKey(cl){
      if(!cl) return '';
      const rawDk = String(cl.dateKey || '').trim();
      if(/^\d{4}-\d{2}-\d{2}$/.test(rawDk)) return rawDk;
      const refStr = String(cl.ref || '').trim();
      const rm = refStr.match(/^MSR-(\d{4})-(\d{2})(\d{2})$/i);
      if(rm) return `${rm[1]}-${rm[2]}-${rm[3]}`;
      const idStr = String(cl.id || '').trim();
      const im = idStr.match(/(\d{4}-\d{2}-\d{2})/);
      if(im) return im[1];
      if(cl.dateEn || cl.dateAr){
        try{
          const dp = bcParseDateParts(cl.dateEn || cl.dateAr);
          if(dp && /^\d{4}-\d{2}-\d{2}$/.test(dp.dateKey)) return dp.dateKey;
        }catch(_){}
      }
      return rawDk;
    }

    function bcDeduplicateClaims(){
      if(!Array.isArray(bcStore.claims) || bcStore.claims.length <= 1) return false;
      const beforeLen = bcStore.claims.length;
      const map = new Map();
      bcStore.claims.forEach(cl => {
        if(!cl) return;
        const dk = bcCanonicalClaimDateKey(cl);
        if(dk) cl.dateKey = dk;
        const isMulti = cl.ref && !/^MSR-\d{4}-\d{4}$/i.test(String(cl.ref).trim()) && !dk;
        const key = isMulti ? ('REF:' + String(cl.ref).trim().toUpperCase()) : (dk ? ('DK:' + dk) : ('REF:' + String(cl.ref || cl.id || '').trim().toUpperCase()));
        if(!map.has(key)){
          map.set(key, cl);
        }else{
          const ex = map.get(key);
          const exCases = Array.isArray(ex.cases) ? ex.cases : [];
          const clCases = Array.isArray(cl.cases) ? cl.cases : [];
          const exTs = Date.parse(ex.updatedAt || ex.createdAt || '') || 0;
          const clTs = Date.parse(cl.updatedAt || cl.createdAt || '') || 0;
          const winner = (clCases.length > exCases.length || (clCases.length === exCases.length && clTs > exTs)) ? cl : ex;
          const loser = winner === cl ? ex : cl;
          const merged = Object.assign({}, loser, winner, {
            id: dk ? ('CLM-' + dk) : (winner.id || loser.id),
            dateKey: dk || winner.dateKey || loser.dateKey || '',
            paid: !!(ex.paid || cl.paid),
            paidAt: ex.paidAt || cl.paidAt || ''
          });
          if(Array.isArray(merged.cases) && merged.cases.length){
            merged.grandTotal = bcCalcClaimStats(merged.cases, merged.prices || bcStore.prices).grandTotal;
          }
          map.set(key, merged);
        }
      });
      bcStore.claims = Array.from(map.values()).sort((a, b) => String(b.dateKey || b.createdAt || '').localeCompare(String(a.dateKey || a.createdAt || '')));
      return bcStore.claims.length !== beforeLen;
    }

    function bcUpsertClaim(claimObj){
      if(!claimObj) return null;
      if(!Array.isArray(bcStore.claims)) bcStore.claims = [];
      const idKey = String(claimObj.id || '').trim();
      const refKey = String(claimObj.ref || '').trim();
      const dateKey = bcCanonicalClaimDateKey(claimObj);
      if(dateKey) claimObj.dateKey = dateKey;
      const exIdx = bcStore.claims.findIndex(x => {
        const xdk = bcCanonicalClaimDateKey(x);
        return (dateKey && xdk && xdk === dateKey) || (refKey && x.ref === refKey) || (idKey && x.id === idKey);
      });
      let resClaim;
      if(exIdx >= 0){
        const prev = bcStore.claims[exIdx];
        bcStore.claims[exIdx] = Object.assign({}, prev, claimObj, {
          id: dateKey ? ('CLM-' + dateKey) : (prev.id || claimObj.id || ('CLM-' + Date.now())),
          createdAt: prev.createdAt || claimObj.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          paid: !!prev.paid,
          paidAt: prev.paidAt || ''
        });
        resClaim = bcStore.claims[exIdx];
      }else{
        const created = Object.assign({
          id: dateKey ? ('CLM-' + dateKey) : (claimObj.id || ('CLM-' + Date.now())),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          paid: false,
          paidAt: ''
        }, claimObj);
        bcStore.claims.unshift(created);
        resClaim = created;
      }
      bcDeduplicateClaims();
      return resClaim;
    }

    function bcFindLinkedClaimForDateKey(dateKey, claimRef){
      if(!Array.isArray(bcStore.claims)) return null;
      return bcStore.claims.find(cl => {
        const dk = bcCanonicalClaimDateKey(cl);
        return (dateKey && dk && dk === dateKey) || (claimRef && cl.ref === claimRef);
      }) || null;
    }

    function bcAutoSyncClaimForBatch(batch, opts){
      if(!batch || !Array.isArray(batch.cases) || !batch.cases.length) return null;
      const validCases = batch.cases.filter(c => String(c.code || '').trim() !== '');
      if(!validCases.length) return null;
      const dInfo = bcParseDateParts(batch.dateKey || batch.date);
      const existingClaim = bcFindLinkedClaimForDateKey(dInfo.dateKey, dInfo.claimRef);
      const resultsOnly = !!(opts && opts.resultsOnly);

      if(existingClaim){
        // Claim already saved once! Preserve its ref, custom prices, paid status & grandTotal — ONLY sync latest results into its cases!
        const prevCount = Array.isArray(existingClaim.cases) ? existingClaim.cases.length : 0;
        existingClaim.cases = JSON.parse(JSON.stringify(validCases));
        existingClaim.updatedAt = new Date().toISOString();
        if(!existingClaim.dateKey) existingClaim.dateKey = dInfo.dateKey;
        const activePrices = existingClaim.prices || bcStore.prices;
        if((Number(existingClaim.grandTotal) || 0) === 0 || (!resultsOnly && validCases.length !== prevCount)){
          existingClaim.grandTotal = bcCalcClaimStats(validCases, activePrices).grandTotal;
        }
        bcDeduplicateClaims();
        return existingClaim;
      }

      // First time saving claim for this batch
      const st = bcCalcClaimStats(validCases, bcStore.prices);
      return bcUpsertClaim({
        id: 'CLM-' + dInfo.dateKey,
        dateKey: dInfo.dateKey,
        ref: dInfo.claimRef,
        dateAr: batch.dateAr || dInfo.dateAr,
        dateEn: batch.dateEn || dInfo.dateEn,
        prices: Object.assign({}, bcStore.prices),
        cases: JSON.parse(JSON.stringify(validCases)),
        grandTotal: st.grandTotal
      });
    }

    function bcHealZeroClaims(){
      let changed = false;
      if(!Array.isArray(bcStore.claims)) bcStore.claims = [];
      if(bcDeduplicateClaims()) changed = true;
      if(!Array.isArray(bcStore.batches)) bcStore.batches = [];
      // 1. Reconcile every batch with its claim if claim is missing, 0 EGP, or has fewer cases than the batch
      bcStore.batches.forEach(b => {
        const validCases = (b.cases || []).filter(c => String(c.code || '').trim() !== '');
        if(!validCases.length) return;
        const dInfo = bcParseDateParts(b.dateKey || b.date);
        const st = bcCalcClaimStats(validCases, bcStore.prices);
        const ex = bcStore.claims.find(cl => cl.ref === dInfo.claimRef || cl.dateKey === dInfo.dateKey);
        if(!ex){
          if(st.grandTotal > 0){
            bcAutoSyncClaimForBatch(b);
            changed = true;
          }
        }else if((Number(ex.grandTotal) || 0) === 0 && st.grandTotal > 0){
          bcAutoSyncClaimForBatch(b);
          changed = true;
        }else if((ex.cases || []).length < validCases.length && st.grandTotal >= (Number(ex.grandTotal) || 0)){
          bcAutoSyncClaimForBatch(b);
          changed = true;
        }
      });
      // 2. Also fix any standalone claim whose grandTotal is 0 but its own cases have billable tests
      bcStore.claims.forEach(cl => {
        if((Number(cl.grandTotal) || 0) === 0 && Array.isArray(cl.cases) && cl.cases.length){
          const st = bcCalcClaimStats(cl.cases, cl.prices || bcStore.prices);
          if(st.grandTotal > 0){
            cl.grandTotal = st.grandTotal;
            cl.prices = Object.assign({}, cl.prices || bcStore.prices);
            changed = true;
          }
        }
      });
      return changed;
    }

    function bcSyncActiveClaimStatusUI(){
      const pill = document.getElementById('bcActiveClaimStatusPill');
      const saveBatchBtn = document.getElementById('bcBtnSaveBatch');
      const dInfo = bcStore.draft && bcStore.draft.date ? bcParseDateParts(bcStore.draft.date) : null;
      const linked = dInfo ? bcFindLinkedClaimForDateKey(dInfo.dateKey, dInfo.claimRef) : null;
      const hasValidDraft = (bcStore.draft && Array.isArray(bcStore.draft.cases)) && bcStore.draft.cases.some(c => String(c.code || '').trim() !== '');
      if(pill){
        if(linked && hasValidDraft){
          const cases = bcStore.draft.cases.filter(c => String(c.code || '').trim() !== '');
          const doneCnt = cases.filter(c => bcCaseStatus(c).done).length;
          const remCnt = Math.max(0, cases.length - doneCnt);
          pill.className = 'bc-claim-status-pill linked';
          pill.innerHTML = `🔗 متصلة بالمطالبة المحفوظة <b>${bcEsc(linked.ref)}</b> (${Number(linked.grandTotal || 0).toLocaleString('en-US')} ج.م) · مكتمل <b>${doneCnt}/${cases.length}</b>${remCnt > 0 ? ` (متبقي ${remCnt})` : ' ✅'} — اضغط <b>«💾 حفظ النتائج»</b> لتسمّع في البوابة فوراً بدون تكرار المطالبة`;
        }else{
          pill.className = 'bc-claim-status-pill';
          pill.innerHTML = '✨ دفعة جديدة — أدخل الحالات ثم اضغط <b>«💰 حفظ المطالبة (أول مرة)»</b>، وبعدها استدعِها من القائمة لتسجيل النتائج في أي وقت';
        }
      }
      if(saveBatchBtn){
        if(linked && hasValidDraft){
          saveBatchBtn.textContent = `✅ المطالبة محفوظة (${linked.ref})`;
          saveBatchBtn.title = 'المطالبة محفوظة بالفعل — الضغط هنا يحدّث الحالات والنتائج فقط بدون تكرار المطالبة';
        }else{
          saveBatchBtn.textContent = '💰 حفظ المطالبة (أول مرة)';
          saveBatchBtn.title = 'حفظ الدفعة وإنشاء المطالبة لأول مرة فقط ومزامنتها مع البوابة';
        }
      }
    }

    function bcRenderQuickBatchSelect(){
      const sel = document.getElementById('bcQuickBatchSelect');
      if(!sel) return;
      const curKey = bcStore.draft && bcStore.draft.date ? bcParseDateParts(bcStore.draft.date).dateKey : '';
      const items = [];
      const seenDateKeys = new Set();

      // 1. All saved batches (linked with their saved claim ref if present)
      (bcStore.batches || []).forEach(b => {
        const dInfo = bcParseDateParts(b.dateKey || b.date || b.dateAr);
        const dk = b.dateKey || dInfo.dateKey;
        if(dk) seenDateKeys.add(dk);
        const linkedCl = bcFindLinkedClaimForDateKey(dk, dInfo.claimRef);
        // Prefer whichever case list has more filled results (batch vs linked claim)
        let cases = Array.isArray(b.cases) ? b.cases : [];
        if(linkedCl && Array.isArray(linkedCl.cases) && linkedCl.cases.length){
          const bDone = cases.filter(c => bcCaseStatus(c).done).length;
          const clDone = linkedCl.cases.filter(c => bcCaseStatus(c).done).length;
          if(clDone > bDone && linkedCl.cases.length >= cases.length) cases = linkedCl.cases;
        }
        const doneCnt = cases.filter(c => bcCaseStatus(c).done).length;
        const pendCnt = Math.max(0, cases.length - doneCnt);
        const grandTot = linkedCl ? Number(linkedCl.grandTotal || 0) : bcCalcClaimStats(cases, bcStore.prices).grandTotal;
        const clPrefix = linkedCl ? `📄 ${linkedCl.ref} · ` : '';
        const pendTag = pendCnt > 0 ? `متبقي ${pendCnt}` : 'مكتمل ✅';
        const label = `${clPrefix}${b.dateAr || dInfo.dateAr || b.date} · ${cases.length} حالة (${pendTag}) · ${grandTot.toLocaleString('en-US')} ج.م`;
        items.push({ dk: dk || '', val: `batch:${b.id}`, label, selected: dk === curKey });
      });

      // 2. Also include any saved Claims in bcStore.claims that don't yet have a batch entry
      (bcStore.claims || []).forEach(cl => {
        const dk = bcCanonicalClaimDateKey(cl);
        if(dk && seenDateKeys.has(dk)) return;
        const cases = Array.isArray(cl.cases) ? cl.cases : [];
        if(!cases.length) return;
        const doneCnt = cases.filter(c => bcCaseStatus(c).done).length;
        const pendCnt = Math.max(0, cases.length - doneCnt);
        const pendTag = pendCnt > 0 ? `متبقي ${pendCnt}` : 'مكتمل ✅';
        const label = `📄 ${cl.ref || cl.id} · ${cl.dateAr || cl.dateEn || dk} · ${cases.length} حالة (${pendTag}) · ${Number(cl.grandTotal || 0).toLocaleString('en-US')} ج.م`;
        items.push({ dk: dk || '', val: `claim:${cl.id}`, label, selected: !!(dk && dk === curKey) });
      });

      items.sort((a, b) => String(b.dk || '').localeCompare(String(a.dk || '')));

      let opts = '<option value="">✨ دفعة جديدة / الجدول الحالي</option>';
      items.forEach(it => {
        opts += `<option value="${bcEsc(it.val)}"${it.selected ? ' selected' : ''}>${bcEsc(it.label)}</option>`;
      });

      sel.innerHTML = opts;
      bcSyncActiveClaimStatusUI();
    }

    function bcLoadBatchIntoDraft(batchOrClaimKey, silent){
      const raw = String(batchOrClaimKey || '').trim();
      let b = null;
      let cl = null;
      if(raw.startsWith('claim:')){
        const cid = raw.slice(6);
        cl = (bcStore.claims || []).find(x => x.id === cid);
        if(cl){
          const dk = bcCanonicalClaimDateKey(cl);
          b = (bcStore.batches || []).find(x => (x.dateKey || bcParseDateParts(x.date).dateKey) === dk);
        }
      }else{
        const bid = raw.startsWith('batch:') ? raw.slice(6) : raw;
        b = (bcStore.batches || []).find(x => x.id === bid);
        if(!b){
          cl = (bcStore.claims || []).find(x => x.id === bid);
          if(cl){
            const dk = bcCanonicalClaimDateKey(cl);
            b = (bcStore.batches || []).find(x => (x.dateKey || bcParseDateParts(x.date).dateKey) === dk);
          }
        }
      }

      if(b){
        bcStore.draft = {
          date: b.date,
          ref0: b.ref0 || 1827,
          note: b.note || '',
          cases: JSON.parse(JSON.stringify(b.cases || []))
        };
      }else if(cl && Array.isArray(cl.cases) && cl.cases.length){
        const dk = bcCanonicalClaimDateKey(cl);
        const dInfo = bcParseDateParts(dk || cl.dateEn || cl.dateAr || todayFormatted());
        bcStore.draft = {
          date: cl.dateEn || dInfo.reportDate,
          ref0: bcStore.draft.ref0 || 1827,
          note: cl.ref || '',
          cases: JSON.parse(JSON.stringify(cl.cases))
        };
      }else{
        return false;
      }

      bcSave(true);
      bcRenderAll();
      bcUpdateProgressAndHero();
      if(navigator.onLine && bcCloudHydrated && (bcStore.draft.cases || []).some(c => !bcCaseStatus(c).done)){
        if(typeof bcPullFromFirebase === 'function') bcPullFromFirebase(true);
      }
      if(!silent && typeof toast === 'function'){
        const cnt = (bcStore.draft.cases || []).length;
        const label = (b && (b.dateAr || b.date)) || (cl && (cl.ref || cl.dateAr)) || bcStore.draft.date;
        toast(`📂 تم استدعاء دفعة ${label} (${cnt} حالة) — سجّل النتائج ثم اضغط «💾 حفظ النتائج ومزامنة البوابة»`, 'ok');
      }
      return true;
    }

    function bcSaveCurrentBatch(opts){
      const isEvent = opts && typeof opts === 'object' && ('target' in opts || 'preventDefault' in opts);
      const strictResults = !!(opts && !isEvent && opts.strictResults);
      const resultsOnly = !!(opts && !isEvent && opts.resultsOnly);
      const silent = !!(opts && !isEvent && opts.silent);
      const nonEmptyCases = (bcStore.draft.cases || []).filter(c => String(c.code || '').trim() !== '');
      if(!nonEmptyCases.length){
        bcShowErrors(['⚠️ أضف حالة واحدة على الأقل (بكود مريض) قبل الحفظ.']);
        if(!silent && typeof toast === 'function') toast('⚠️ لا توجد حالات بأكواد لحفظها', 'warn');
        return null;
      }
      if(strictResults){
        const errs = bcValidateCases(nonEmptyCases, bcStore.draft.date, bcStore.draft.ref0);
        bcShowErrors(errs);
        if(errs.length) return null;
      }else{
        bcShowErrors([]);
      }
      const dInfo = bcParseDateParts(bcStore.draft.date);
      const yr = dInfo.dateKey.slice(0, 4);
      const ref0 = Number(bcStore.draft.ref0) || 1827;
      const clonedCases = nonEmptyCases.map((c, i) => {
        const resFlags = [];
        let hasAllResults = true;
        BC_TESTS.forEach(t => {
          if(c.sel && c.sel[t.k]){
            const raw = (c.val && c.val[t.k]) || '';
            if(String(raw).trim() === '') hasAllResults = false;
            else{
              const r = bcInterpret(t.k, raw);
              if(r && r.kind !== 'neg') resFlags.push(`${t.k}:${r.label}`);
            }
          }
        });
        return {
          code: String(c.code || '').trim(),
          age: String(c.age || '').trim(),
          labRef: c.labRef || `LAB-${yr}-${bcPad4(ref0 + i)}`,
          sel: Object.assign({}, c.sel),
          val: Object.assign({}, c.val),
          comment: String(c.comment || '').trim(),
          flagged: resFlags.length > 0,
          flags: resFlags,
          completed: hasAllResults
        };
      });

      const hadClaimBefore = !!bcFindLinkedClaimForDateKey(dInfo.dateKey, dInfo.claimRef);

      // Group/merge under the same Request Date (dateKey) so all cases of the same day stay together!
      const existing = bcStore.batches.find(b => (b.dateKey || bcParseDateParts(b.date).dateKey) === dInfo.dateKey);
      let savedBatch = null;
      if(existing){
        existing.dateKey = dInfo.dateKey;
        existing.date = String(bcStore.draft.date).trim() || dInfo.reportDate;
        existing.dateAr = dInfo.dateAr;
        existing.dateEn = dInfo.dateEn;
        if(bcStore.draft.note) existing.note = String(bcStore.draft.note).trim();
        existing.updatedAt = new Date().toISOString();
        // Merge by Patient Code (update existing case in-place, append new ones)
        const byCode = new Map();
        (existing.cases || []).forEach((ec, idx) => byCode.set(String(ec.code).trim(), idx));
        clonedCases.forEach(nc => {
          if(byCode.has(nc.code)){
            const idx = byCode.get(nc.code);
            nc.labRef = existing.cases[idx].labRef || nc.labRef;
            existing.cases[idx] = nc;
          }else{
            nc.labRef = `LAB-${yr}-${bcPad4((existing.ref0 || ref0) + existing.cases.length)}`;
            existing.cases.push(nc);
            byCode.set(nc.code, existing.cases.length - 1);
          }
        });
        savedBatch = existing;
      }else{
        savedBatch = {
          id: 'BC-' + dInfo.dateKey + '-' + Date.now(),
          createdAt: new Date().toISOString(),
          dateKey: dInfo.dateKey,
          date: String(bcStore.draft.date).trim() || dInfo.reportDate,
          dateAr: dInfo.dateAr,
          dateEn: dInfo.dateEn,
          ref0: ref0,
          note: String(bcStore.draft.note || '').trim(),
          cases: clonedCases
        };
        bcStore.batches.unshift(savedBatch);
        // Keep sorted newest request date first
        bcStore.batches.sort((a, b) => (b.dateKey || '').localeCompare(a.dateKey || ''));
        bcStore.draft.ref0 = ref0 + clonedCases.length;
        const refInput = document.getElementById('bcRef0');
        if(refInput) refInput.value = bcStore.draft.ref0;
      }

      const syncedClaim = bcAutoSyncClaimForBatch(savedBatch, { resultsOnly: resultsOnly || hadClaimBefore });
      if(!silent){
        bcCloudHydrated = true;
        bcSave(true);
        if(typeof bcPushToFirebase === 'function') bcPushToFirebase(true);
      }else{
        bcSave();
      }
      bcUpdateProgressAndHero();
      if(bcSubTab === 'archive') bcRenderArchive();
      if(bcSubTab === 'claims') bcRenderClaimsStub();
      if(!silent){
        const doneCnt = (savedBatch.cases || []).filter(c => bcCaseStatus(c).done).length;
        const totCnt = (savedBatch.cases || []).length;
        if(resultsOnly || hadClaimBefore){
          if(typeof logAudit === 'function') logAudit('Lab2Lab Blockchain Results', `Saved results ${dInfo.dateKey} (${doneCnt}/${totCnt} done) & pushed to portal`);
          if(typeof toast === 'function') toast(`✅ تم حفظ النتائج (${doneCnt}/${totCnt} مكتملة) ومزامنتها فوراً مع بوابة بلوكتشين`, 'ok');
        }else{
          const clTxt = syncedClaim ? ` · المطالبة ${syncedClaim.ref}: ${Number(syncedClaim.grandTotal || 0).toLocaleString('en-US')} ج.م` : '';
          if(typeof logAudit === 'function') logAudit('Lab2Lab Blockchain', `Saved day batch ${dInfo.dateKey} (${totCnt} cases${clTxt})`);
          if(typeof toast === 'function') toast(`✅ تم حفظ الدفعة والمطالبة لأول مرة (${totCnt} حالة${clTxt}) ومزامنتها مع البوابة`, 'ok');
        }
      }
      return savedBatch;
    }

    function bcSaveResultsAndSyncPortal(){
      return bcSaveCurrentBatch({ resultsOnly: true, silent: false });
    }

    /* ---------- Smart Request Parser (PDF & Image OCR) ---------- */
    function parseBlockchainRequestText(rawText, fileName){
      const text = String(rawText || '').replace(/\r/g, '\n');
      // 1. Extract Date from text or fallback to filename (e.g. "3-12-2026.pdf")
      let dateStr = '';
      const dm = text.match(/Date\s*[:\-]?\s*([A-Za-z]+\s+\d{1,2},?\s+20\d{2}|\d{1,2}\s+[A-Za-z]+\s+20\d{2}|\d{1,2}[-\/]\d{1,2}[-\/]20\d{2})/i);
      if(dm) dateStr = dm[1].trim();
      else if(fileName){
        const fm = fileName.match(/(\d{1,2}[-\/]\d{1,2}[-\/]20\d{2}|20\d{2}[-\/]\d{1,2}[-\/]\d{1,2})/);
        if(fm) dateStr = fm[1];
      }
      const dateInfo = bcParseDateParts(dateStr);

      // 2. Find every case row: optional row# + 6-14 digit patient code + age (1-3 digits)
      const norm = bcNormDigits(text);
      const rowRe = /(?:^|\n|\s)(?:\d{1,3}\s+)?(\d{6,14})\s+(\d{1,3})\b/g;
      const matches = [];
      let m;
      while((m = rowRe.exec(norm)) !== null){
        matches.push({ code: m[1], age: m[2], start: m.index, end: rowRe.lastIndex });
      }
      // Also detect named patient lines (e.g. "29 عاشور رجب عبد العليم . 42 HCV RNA by PCR")
      const namedRe = /(?:^|\n)\s*(\d{1,3})\s+([\u0600-\u06FF][\u0600-\u06FF\s.\-]{2,45}?)\s+(\d{1,3})(?=\s+(?:•|hbs|hcv|hiv|vdrl|west|wnv|pcr))/gi;
      while((m = namedRe.exec(norm)) !== null){
        const nm = m[2].replace(/^[\s.\-–—•]+|[\s.\-–—•]+$/g, '').replace(/\s+/g, ' ').trim();
        if(nm.length >= 2) matches.push({ code: nm, age: m[3], start: m.index, end: namedRe.lastIndex });
      }
      matches.sort((a, b) => a.start - b.start);

      const cases = [];
      const seen = new Set();
      for(let i = 0; i < matches.length; i++){
        const cur = matches[i];
        const nextStart = (i + 1 < matches.length) ? matches[i + 1].start : norm.length;
        const segment = norm.slice(cur.end, nextStart);
        if(seen.has(cur.code)) continue;
        seen.add(cur.code);

        const segNoPcr = segment.replace(/hcv\s*[-–]?\s*(rna|pcr)|hcv\s+rna[^•\n]*/gi, '');
        const sel = {
          HBs:    /hbs\s*ag/i.test(segment),
          HCV:    /hcv\s*ab|hcv\s*anti|\bhcv\b/i.test(segNoPcr),
          HIV:    /hiv/i.test(segment),
          VDRL:   /vdrl|syphilis/i.test(segment),
          WNV:    /west\s*nile|wnv/i.test(segment),
          HCVPCR: /hcv\s*[-–]?\s*(pcr|rna)|\bpcr\b/i.test(segment)
        };
        if(!Object.values(sel).some(Boolean)) sel.WNV = true;

        const val = { HBs:'', HCV:'', HIV:'', VDRL:'', WNV:'', HCVPCR:'' };
        cases.push({ code: cur.code, age: cur.age, sel, val });
      }
      return { dateInfo, cases };
    }

    function loadScriptOnce(url, globalCheck){
      return new Promise((resolve, reject) => {
        if(globalCheck()) return resolve();
        const s = document.createElement('script');
        s.src = url;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('تعذّر تحميل المكتبة من الإنترنت. تأكد من اتصال الإنترنت ثم أعد المحاولة.'));
        document.head.appendChild(s);
      });
    }

    /* ---------- Spatial PDF Table Extractor (handles vertically-centered table cells!) ---------- */
    async function extractBlockchainCasesFromPdfFile(file){
      await loadScriptOnce(
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
        () => !!window.pdfjsLib
      );
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const buf = await file.arrayBuffer();
      const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
      let allTextForDate = '';
      const cases = [];
      const seenCodes = new Set();

      function applyTestsFromSegment(sel, seg){
        const segNoPcr = seg.replace(/hcv\s*[-–]?\s*(rna|pcr)|hcv\s+rna[^•\n]*/gi, '');
        if(/hbs\s*ag|hbs/i.test(seg)) sel.HBs = true;
        if(/hcv\s*ab|hcv\s*anti|\bhcv\b/i.test(segNoPcr)) sel.HCV = true;
        if(/hiv/i.test(seg)) sel.HIV = true;
        if(/vdrl|syphilis/i.test(seg)) sel.VDRL = true;
        if(/west\s*nile|wnv/i.test(seg)) sel.WNV = true;
        if(/hcv\s*[-–]?\s*(pcr|rna)|\bpcr\b/i.test(seg)) sel.HCVPCR = true;
      }

      function fixReversedArabicIfNeeded(name){
        // Detect visually-reversed Arabic extracted by some PDF engines (e.g., "ميلعلا دبع بجر روشاع")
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

      for(let p = 1; p <= pdf.numPages; p++){
        const page = await pdf.getPage(p);
        const vp = page.getViewport({ scale: 1 });
        const pageH = vp.height || 842;
        const content = await page.getTextContent();

        // Convert PDF y (bottom-up) to top-down yTop so geometry matches visual reading order
        const rawItems = content.items
          .filter(it => it && String(it.str || '').trim() !== '')
          .map(it => ({
            str: String(it.str).replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, ''),
            x: it.transform[4],
            yTop: pageH - it.transform[5]
          }))
          .filter(it => it.str.trim() !== '');

        // Group items into visual horizontal lines (within 7.0pt to keep Arabic+Latin baselines together)
        rawItems.sort((a, b) => (Math.abs(a.yTop - b.yTop) > 7.0 ? a.yTop - b.yTop : a.x - b.x));
        const lines = [];
        rawItems.forEach(it => {
          const last = lines[lines.length - 1];
          if(last && Math.abs(last.y - it.yTop) <= 7.0){
            last.items.push(it);
            last.y = (last.y * (last.items.length - 1) + it.yTop) / last.items.length;
          }else{
            lines.push({ y: it.yTop, items: [it] });
          }
        });
        lines.forEach(ln => {
          ln.items.sort((a, b) => a.x - b.x);
          ln.text = ln.items.map(it => it.str).join(' ').replace(/\s+/g, ' ').trim();
          allTextForDate += ln.text + '\n';
        });

        // Detect table header row
        let headerY = -1e9;
        for(const ln of lines){
          if(/patient\s*name/i.test(ln.text) && /age|medical\s*test/i.test(ln.text)){
            headerY = ln.y;
            break;
          }
        }

        // Separate Patient rows (numeric codes OR Arabic/English names) vs Test-Name lines
        const pRows = [];
        const testLines = [];
        lines.forEach(ln => {
          if(ln.y <= headerY + 2) return;
          const norm = bcNormDigits(ln.text);
          const cm = norm.match(/\b(\d{6,14})\b/);
          if(cm){
            const code = cm[1];
            const after = norm.slice(cm.index + cm[0].length);
            const am = after.match(/\b(\d{1,3})\b/);
            pRows.push({ y: ln.y, code, age: am ? am[1] : '' });
          }else{
            // Fallback for named patients (Arabic or English name): strip any test portion from right side directly
            const beforeTests = norm.replace(/(?:•|\b(?:hbs|hcv|hiv|vdrl|syphilis|west\s*nile|wnv|pcr)\b).*$/i, '').trim();
            const nm = beforeTests.match(/^(\d{1,3})\s+(.+?)\s+(\d{1,3})$/);
            if(nm){
              let rawName = nm[2].replace(/^[\s.\-–—•]+|[\s.\-–—•]+$/g, '').replace(/\s+/g, ' ').trim();
              rawName = fixReversedArabicIfNeeded(rawName);
              if(rawName.length >= 2 && /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFFa-zA-Z]{2,}/.test(rawName) && !/patient|medical|blockchain|date/i.test(rawName)){
                pRows.push({ y: ln.y, code: rawName, age: nm[3] });
              }
            }
          }
          if(/hbs|hcv|pcr|hiv|vdrl|syphilis|west\s*nile|wnv/i.test(ln.text)){
            testLines.push({ y: ln.y, text: ln.text });
          }
        });

        // Cluster consecutive test lines inside the same table cell (vertical gap <= 22pt)
        testLines.sort((a, b) => a.y - b.y);
        let blocks = [];
        testLines.forEach(tl => {
          const prev = blocks[blocks.length - 1];
          if(prev && (tl.y - prev.yMax) <= 22){
            prev.yMax = tl.y;
            prev.lines.push(tl);
          }else{
            blocks.push({ yMin: tl.y, yMax: tl.y, lines: [tl] });
          }
        });

        pRows.sort((a, b) => a.y - b.y);

        // Merge cross-page spillover test blocks at top of page into the previous page's last patient!
        if(cases.length > 0 && blocks.length > 0){
          const firstRowY = pRows.length ? pRows[0].y : 1e9;
          const firstRowBlock = pRows.length
            ? blocks.find(b => firstRowY >= b.yMin - 10 && firstRowY <= b.yMax + 10)
            : null;
          const orphanBlocks = [];
          const keepBlocks = [];
          blocks.forEach(b => {
            if(b !== firstRowBlock && b.yMax < firstRowY - 10){
              orphanBlocks.push(b);
            }else{
              keepBlocks.push(b);
            }
          });
          if(orphanBlocks.length){
            const extraSeg = orphanBlocks.map(b => b.lines.map(tl => tl.text).join(' ')).join(' ');
            applyTestsFromSegment(cases[cases.length - 1].sel, extraSeg);
          }
          blocks = keepBlocks;
        }

        // Match each patient row to its exact test block (splitting if a block spans >1 patient row)
        pRows.forEach((pr, idx) => {
          if(seenCodes.has(pr.code)) return;
          seenCodes.add(pr.code);

          let chosenBlock = blocks.find(b => pr.y >= b.yMin - 10 && pr.y <= b.yMax + 10);
          let assignedLines = [];
          if(chosenBlock){
            const prevRowY = idx > 0 ? pRows[idx - 1].y : -1e9;
            const nextRowY = idx + 1 < pRows.length ? pRows[idx + 1].y : 1e9;
            const othersInBlock = pRows.filter(o => o !== pr && o.y >= chosenBlock.yMin - 10 && o.y <= chosenBlock.yMax + 10);
            if(othersInBlock.length){
              const upperBound = (prevRowY + pr.y) / 2;
              const lowerBound = (pr.y + nextRowY) / 2;
              assignedLines = chosenBlock.lines.filter(tl => tl.y >= upperBound && tl.y <= lowerBound);
            }else{
              assignedLines = chosenBlock.lines;
            }
          }else if(blocks.length){
            let best = null, bestDist = 65;
            blocks.forEach(b => {
              const dist = Math.abs(((b.yMin + b.yMax) / 2) - pr.y);
              if(dist < bestDist){ bestDist = dist; best = b; }
            });
            if(best) assignedLines = best.lines;
          }

          const seg = assignedLines.map(tl => tl.text).join(' ');
          const sel = { HBs:false, HCV:false, HIV:false, VDRL:false, WNV:false, HCVPCR:false };
          applyTestsFromSegment(sel, seg);
          if(!Object.values(sel).some(Boolean)) sel.WNV = true;
          cases.push({ code: pr.code, age: pr.age, sel, val: { HBs:'', HCV:'', HIV:'', VDRL:'', WNV:'', HCVPCR:'' } });
        });
      }

      // Extract date from collected text or filename
      let dateStr = '';
      const dm = allTextForDate.match(/Date\s*[:\-]?\s*([A-Za-z]+\s+\d{1,2},?\s+20\d{2}|\d{1,2}\s+[A-Za-z]+\s+20\d{2}|\d{1,2}[-\/]\d{1,2}[-\/]20\d{2})/i);
      if(dm) dateStr = dm[1].trim();
      else if(file && file.name){
        const fm = file.name.match(/(\d{1,2}[-\/]\d{1,2}[-\/]20\d{2}|20\d{2}[-\/]\d{1,2}[-\/]\d{1,2})/);
        if(fm) dateStr = fm[1];
      }
      const dateInfo = bcParseDateParts(dateStr);
      // Fallback to text parser if spatial table detection found nothing
      if(!cases.length) return parseBlockchainRequestText(allTextForDate, file ? file.name : '');
      return { dateInfo, cases };
    }

    async function extractTextFromImageFile(file, onProgress){
      await loadScriptOnce(
        'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js',
        () => !!window.Tesseract
      );
      const res = await window.Tesseract.recognize(file, 'eng', {
        logger: m => {
          if(m.status === 'recognizing text' && onProgress){
            onProgress(Math.round((m.progress || 0) * 100));
          }
        }
      });
      return (res && res.data && res.data.text) ? res.data.text : '';
    }

    function setImportStatus(kind, htmlMsg){
      const el = document.getElementById('bcImportStatus');
      if(!el) return;
      el.className = 'bc-import-status ' + kind;
      el.innerHTML = htmlMsg;
    }

    async function handleBlockchainRequestUpload(file){
      if(!file) return;
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      try{
        setImportStatus('loading', `<span>⏳ جاري قراءة ملف <b>${bcEsc(file.name)}</b> واستخراج الحالات...</span>`);
        let parsed;
        if(isPdf){
          parsed = await extractBlockchainCasesFromPdfFile(file);
        }else{
          const rawText = await extractTextFromImageFile(file, pct => {
            setImportStatus('loading', `<span>⏳ جاري قراءة الصورة (OCR)... <b>${pct}%</b></span>`);
          });
          parsed = parseBlockchainRequestText(rawText, file.name);
        }
        if(!parsed.cases.length){
          setImportStatus('err', `<span>⚠️ لم يتم العثور على أكواد حالات داخل <b>${bcEsc(file.name)}</b>. تأكد من وضوح الملف أو جرب النسخ اليدوي.</span>`);
          return;
        }

        // Populate Editor Draft
        bcStore.draft.date = parsed.dateInfo.reportDate;
        bcStore.draft.note = `ريكوست ${parsed.dateInfo.dateAr}`;
        bcStore.draft.cases = parsed.cases;
        document.getElementById('bcDate').value = bcStore.draft.date;
        document.getElementById('bcBatchNote').value = bcStore.draft.note;
        bcShowErrors([]);

        // Save grouped under Request Date (with pending results) AND auto-generate Financial Claim!
        const savedBatch = bcSaveCurrentBatch({ allowEmptyResults: true, silent: true });
        const st = bcCalcClaimStats(savedBatch.cases, bcStore.prices);
        const autoClaim = {
          id: 'CLM-' + parsed.dateInfo.dateKey,
          createdAt: new Date().toISOString(),
          dateKey: parsed.dateInfo.dateKey,
          ref: parsed.dateInfo.claimRef,
          dateAr: parsed.dateInfo.dateAr,
          dateEn: parsed.dateInfo.dateEn,
          prices: Object.assign({}, bcStore.prices),
          cases: JSON.parse(JSON.stringify(savedBatch.cases)),
          grandTotal: st.grandTotal
        };
        const exClIdx = bcStore.claims.findIndex(x => x.ref === autoClaim.ref || x.dateKey === autoClaim.dateKey);
        if(exClIdx >= 0) bcStore.claims[exClIdx] = autoClaim;
        else bcStore.claims.unshift(autoClaim);

        // Select this batch in Claims tab as well
        selectedClaimBatchIds = new Set([savedBatch.id]);
        bcSave();
        bcRenderAll();

        setImportStatus('ok',
          `<div>✅ تم استيراد <b>${parsed.cases.length} حالة</b> (${st.totalTests} فحص) بتاريخ <b>${bcEsc(parsed.dateInfo.dateAr)}</b> وحفظها مجمّعة في الأرشيف، وتجهيز المطالبة المالية تلقائياً (<b>${st.grandTotal.toLocaleString('en-US')} ج.م</b>).</div>` +
          `<div style="display:flex;gap:8px;flex-wrap:wrap">` +
            `<button type="button" class="bc-btn teal mini" id="bcBtnOpenAutoClaim">💰 معاينة وطباعة المطالبة التلقائية</button>` +
          `</div>`
        );
        document.getElementById('bcBtnOpenAutoClaim')?.addEventListener('click', () => bcOpenClaimPreview(autoClaim));
        if(typeof toast === 'function') toast(`✅ تم استيراد ${parsed.cases.length} حالة وتجهيز المطالبة (${st.grandTotal.toLocaleString('en-US')} ج.م)`, 'ok');
      }catch(err){
        setImportStatus('err', `<span>❌ خطأ أثناء القراءة: ${bcEsc(err && err.message ? err.message : String(err))}</span>`);
      }
    }

    function bcRenderArchive(){
      const kpiEl = document.getElementById('bcArchKpis');
      const listEl = document.getElementById('bcArchList');
      if(!kpiEl || !listEl) return;

      let totalCases = 0, totalTests = 0, totalFlagged = 0;
      bcStore.batches.forEach(b => {
        (b.cases || []).forEach(c => {
          totalCases++;
          if(c.flagged) totalFlagged++;
          BC_TESTS.forEach(t => { if(c.sel && c.sel[t.k]) totalTests++; });
        });
      });

      kpiEl.innerHTML =
        `<div class="bc-kpi"><div class="lbl">إجمالي الدفعات</div><div class="val">${bcStore.batches.length}</div></div>` +
        `<div class="bc-kpi"><div class="lbl">إجمالي الحالات المحفوظة</div><div class="val">${totalCases}</div></div>` +
        `<div class="bc-kpi"><div class="lbl">إجمالي التحاليل</div><div class="val">${totalTests}</div></div>` +
        `<div class="bc-kpi"><div class="lbl">حالات Equivocal / Reactive</div><div class="val" style="color:${totalFlagged?'#dc2626':'#16a34a'}">${totalFlagged}</div></div>`;

      const q = (document.getElementById('bcArchSearch')?.value || '').trim().toLowerCase();
      const flt = document.getElementById('bcArchFilter')?.value || 'all';

      const filtered = bcStore.batches.filter(b => {
        const matchingCases = (b.cases || []).filter(c => {
          if(flt === 'flagged' && !c.flagged) return false;
          if(!q) return true;
          return (c.code || '').toLowerCase().includes(q) ||
                 (c.labRef || '').toLowerCase().includes(q) ||
                 (b.date || '').toLowerCase().includes(q) ||
                 (b.note || '').toLowerCase().includes(q);
        });
        return matchingCases.length > 0;
      });

      if(!filtered.length){
        listEl.innerHTML = '<div style="text-align:center;padding:24px;color:#64748b">لا توجد دفعات محفوظة في الأرشيف حتى الآن.</div>';
        return;
      }

      listEl.innerHTML = filtered.map(b => {
        const dInfo = bcParseDateParts(b.dateKey || b.date);
        const st = bcCalcClaimStats(b.cases || [], bcStore.prices);
        const doneCnt = (b.cases || []).filter(c => c.completed !== false && BC_TESTS.every(t => !c.sel[t.k] || String((c.val && c.val[t.k]) || '').trim() !== '')).length;
        const casesHtml = (b.cases || []).map((c, idx) => {
          if(flt === 'flagged' && !c.flagged) return '';
          if(q && !((c.code||'').toLowerCase().includes(q) || (c.labRef||'').toLowerCase().includes(q) || (b.date||'').toLowerCase().includes(q) || (b.note||'').toLowerCase().includes(q) || (dInfo.dateAr||'').toLowerCase().includes(q))) return '';
          const cnt = BC_TESTS.filter(t => c.sel && c.sel[t.k]).length;
          const isPending = BC_TESTS.some(t => c.sel && c.sel[t.k] && String((c.val && c.val[t.k]) || '').trim() === '');
          return `<span class="bc-case-pill ${c.flagged ? 'flagged' : ''}" data-arch-print="${b.id}" data-case-idx="${idx}" title="اضغط لمعاينة وطباعة تقرير الحالة">` +
                 `<b>${bcEsc(c.code)}</b> <span style="opacity:.75">(${bcEsc(c.labRef)})</span> · ${cnt} tests${isPending ? ' ⏳' : (c.flagged ? ' ⚠️' : ' ✅')}</span>`;
        }).join('');
        return `<div class="bc-date-group">` +
          `<div class="bc-date-group-hdr">` +
            `<div>` +
              `<b style="font-size:14px">📅 كشف يوم ${bcEsc(b.dateAr || dInfo.dateAr)}</b> ` +
              `<span style="font-size:12px;color:#64748b">(${bcEsc(b.date)} · ${b.cases.length} حالة · ${st.totalTests} فحص · مكتمل ${doneCnt}/${b.cases.length} · المطالبة: <b style="color:#0E9F8E">${st.grandTotal.toLocaleString('en-US')} ج.م</b>)</span>` +
            `</div>` +
            `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
              `<button type="button" class="bc-btn teal mini" data-arch-all="${b.id}">🖨️ طباعة تقارير اليوم</button>` +
              `<button type="button" class="bc-btn mini" data-arch-claim="${b.id}">💰 مطالبة اليوم</button>` +
              `<button type="button" class="bc-btn sec mini" data-arch-load="${b.id}">✏️ فتح في المحرر</button>` +
              `<button type="button" class="bc-btn danger mini" data-arch-del="${b.id}">🗑️ حذف</button>` +
            `</div>` +
          `</div>` +
          `<div class="bc-date-group-body"><div class="bc-arch-cases">${casesHtml}</div></div>` +
        `</div>`;
      }).join('');
    }

    /* ---------- Arabic Number-to-Words (تفقيت المبلغ بالعربية) ---------- */
    function arabicMoneyWords(num){
      const n = Math.round(Number(num) || 0);
      if(n === 0) return 'صفر جنيه لا غير';
      const ones = ['','واحد','اثنان','ثلاثة','أربعة','خمسة','ستة','سبعة','ثمانية','تسعة'];
      const teens = ['عشرة','أحد عشر','اثنا عشر','ثلاثة عشر','أربعة عشر','خمسة عشر','ستة عشر','سبعة عشر','ثمانية عشر','تسعة عشر'];
      const tens = ['','','عشرون','ثلاثون','أربعون','خمسون','ستون','سبعون','ثمانون','تسعون'];
      const hunds = ['','مائة','مائتان','ثلاثمائة','أربعمائة','خمسمائة','ستمائة','سبعمائة','ثمانمائة','تسعمائة'];
      function under1000(x){
        const parts = [];
        const h = Math.floor(x / 100);
        const r = x % 100;
        if(h) parts.push(hunds[h]);
        if(r >= 10 && r <= 19){
          parts.push(teens[r - 10]);
        }else{
          const u = r % 10, t = Math.floor(r / 10);
          if(u) parts.push(ones[u]);
          if(t) parts.push(tens[t]);
        }
        return parts.join(' و');
      }
      const chunks = [];
      const millions = Math.floor(n / 1000000);
      const thousands = Math.floor((n % 1000000) / 1000);
      const rest = n % 1000;
      if(millions){
        if(millions === 1) chunks.push('مليون');
        else if(millions === 2) chunks.push('مليونان');
        else if(millions >= 3 && millions <= 10) chunks.push(under1000(millions) + ' ملايين');
        else chunks.push(under1000(millions) + ' مليوناً');
      }
      if(thousands){
        if(thousands === 1) chunks.push('ألف');
        else if(thousands === 2) chunks.push('ألفان');
        else if(thousands >= 3 && thousands <= 10) chunks.push(under1000(thousands) + ' آلاف');
        else chunks.push(under1000(thousands) + ' ألفاً');
      }
      if(rest) chunks.push(under1000(rest));
      return chunks.join(' و') + ' جنيه لا غير';
    }

    function bcTodayArabicAndEn(){
      const d = new Date();
      const arMonths = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
      const enMonths = ['January','February','March','April','May','June','July','August','September','October','November','December'];
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return {
        ref: `MSR-${d.getFullYear()}-${mm}${dd}`,
        ar: `${d.getDate()} ${arMonths[d.getMonth()]} ${d.getFullYear()}`,
        en: `${enMonths[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
      };
    }

    let selectedClaimBatchIds = new Set();

    function bcGetClaimCases(){
      const src = document.getElementById('bcClSource')?.value || 'selected_batches';
      if(src === 'draft') return (bcStore.draft.cases || []).filter(c => String(c.code || '').trim() !== '');
      if(src === 'all_batches'){
        const all = [];
        bcStore.batches.forEach(b => (b.cases || []).forEach(c => all.push(c)));
        return all;
      }
      const list = [];
      bcStore.batches.forEach(b => {
        if(selectedClaimBatchIds.has(b.id)) (b.cases || []).forEach(c => list.push(c));
      });
      return list;
    }

    function bcCalcClaimStats(cases, prices){
      const p = Object.assign({ WNV:800, HBs:0, HCV:0, HIV:0, VDRL:0, HCVPCR:200, virSolo:50 }, prices || bcStore.prices || {});
      const virSoloP = p.virSolo != null ? (Number(p.virSolo) || 0) : 50;
      let totalTests = 0, wnvCount = 0, pcrCount = 0, compCount = 0, compSoloCount = 0, compSoloTotal = 0, compWithWnvCount = 0, compWithWnvTotal = 0, grandTotal = 0;
      const testCounts = { WNV:0, HCVPCR:0, HBs:0, HCV:0, HIV:0, VDRL:0 };
      const compCaseNums = [];
      const rowData = (cases || []).map((c, idx) => {
        const ordered = ['WNV','HCVPCR','HBs','HCV','HIV','VDRL'];
        const labels = {
          WNV:    'West Nile Virus igM',
          HCVPCR: 'HCV PCR',
          HBs:    'HBs Ag.',
          HCV:    'HCV AB',
          HIV:    'HIV 1&2 Ag/Ab Combo',
          VDRL:   'VDRL'
        };
        const hasWNV = !!(c.sel && c.sel.WNV);
        let rowCnt = 0, rowTot = 0, hasComp = false;
        const partsHtml = [];
        ordered.forEach(k => {
          if(!c.sel || !c.sel[k]) return;
          let unit = Number(p[k]) || 0;
          if(k !== 'WNV' && k !== 'HCVPCR'){
            if(hasWNV){
              unit = Number(p[k]) || 0;
            }else{
              unit = (Number(p[k]) > 0) ? Number(p[k]) : virSoloP;
            }
          }
          rowCnt++; totalTests++; rowTot += unit; grandTotal += unit;
          if(testCounts[k] != null) testCounts[k]++;
          if(k === 'WNV'){
            wnvCount++;
            partsHtml.push(`<b class="wnv">${labels[k]} (${unit})</b>`);
          }else if(k === 'HCVPCR'){
            pcrCount++;
            partsHtml.push(`<b style="color:#6d28d9">${labels[k]} (${unit})</b>`);
          }else{
            compCount++; hasComp = true;
            if(hasWNV){ compWithWnvCount++; compWithWnvTotal += unit; }
            else { compSoloCount++; compSoloTotal += unit; }
            partsHtml.push(hasWNV ? `${labels[k]} (${unit})` : `<b style="color:#0369a1">${labels[k]} (${unit})</b>`);
          }
        });
        if(hasComp) compCaseNums.push(idx + 1);
        return {
          idx: idx + 1,
          code: c.code || '',
          age: c.age || '',
          descHtml: partsHtml.join(' | '),
          cnt: rowCnt,
          tot: rowTot
        };
      });
      return { casesCount: rowData.length, totalTests, wnvCount, pcrCount, compCount, compSoloCount, compSoloTotal, compWithWnvCount, compWithWnvTotal, virSoloP, compCaseNums, grandTotal, rowData, prices: p, testCounts };
    }

    function bcBuildClaimPagesHTML(claimObj){
      const st = bcCalcClaimStats(claimObj.cases, claimObj.prices);
      const wnvP = st.prices.WNV != null ? (Number(st.prices.WNV) || 0) : 800;
      const pcrP = st.prices.HCVPCR != null ? (Number(st.prices.HCVPCR) || 0) : 200;
      const virPrices = [st.prices.HBs, st.prices.HCV, st.prices.HIV, st.prices.VDRL].map(x => Number(x) || 0);
      const virUniform = virPrices.every(v => v === virPrices[0]);
      const virSoloP = st.virSoloP != null ? st.virSoloP : 50;
      const virLabel = virUniform
        ? `مع WNV = ${virPrices[0]} | بدون WNV = ${virSoloP} للفحص`
        : `HBs(${virPrices[0]}) / HCV(${virPrices[1]}) / HIV(${virPrices[2]}) / VDRL(${virPrices[3]}) | بدون WNV(${virSoloP})`;
      const fmtNum = n => Number(n || 0).toLocaleString('en-US');

      // Smart height-weighted pagination: fills each A4 page cleanly without wasted blank space
      const PAGE1_CAP = 24.0;
      const PAGE_NEXT_CAP = 31.0;
      const SUMMARY_WEIGHT = st.pcrCount ? 13.0 : 11.8;
      const rowWeight = r => (r.cnt >= 3 ? 1.55 : 1.0);

      const pagesRows = [];
      let curPage = [];
      let curW = 0;
      let cap = PAGE1_CAP;
      st.rowData.forEach(r => {
        const w = rowWeight(r);
        if(curPage.length && (curW + w) > cap){
          pagesRows.push({ rows: curPage, weight: curW, cap });
          curPage = [r];
          curW = w;
          cap = PAGE_NEXT_CAP;
        }else{
          curPage.push(r);
          curW += w;
        }
      });
      if(curPage.length || !pagesRows.length){
        pagesRows.push({ rows: curPage, weight: curW, cap });
      }
      const lastPg = pagesRows[pagesRows.length - 1];
      const needsExtraSummaryPage = (lastPg.weight + SUMMARY_WEIGHT) > lastPg.cap;
      const totalPages = pagesRows.length + (needsExtraSummaryPage ? 1 : 0);

      let compRangeNote = '';
      if(st.compCaseNums.length){
        const mn = st.compCaseNums[0], mx = st.compCaseNums[st.compCaseNums.length - 1];
        compRangeNote = (mn === mx) ? ` (الحالة ${mn})` : ` (الحالات من ${mn} إلى ${mx})`;
      }

      const summaryAndSigsHTML =
        `<div class="cl-sec-title">ملخص إحصائي للتحاليل وفئات التسعير</div>` +
        `<table class="cl-sum">` +
          `<thead><tr><th>اسم التحليل / البند</th><th style="width:14%">العدد</th><th style="width:16%">سعر الوحدة</th><th style="width:18%">الإجمالي</th></tr></thead>` +
          `<tbody>` +
            (st.wnvCount ? `<tr><td>تحليل West Nile Virus igM (WNV)</td><td>${st.wnvCount}</td><td>${fmtNum(wnvP)}</td><td>${fmtNum(st.wnvCount * wnvP)}</td></tr>` : '') +
            (st.pcrCount ? `<tr><td>تحليل HCV PCR (HCV RNA RT-PCR)</td><td>${st.pcrCount}</td><td>${fmtNum(pcrP)}</td><td>${fmtNum(st.pcrCount * pcrP)}</td></tr>` : '') +
            (st.compSoloCount ? `<tr><td>تحاليل الفيروسات المنفردة بدون WNV (HBs Ag. / HCV AB / HIV 1&amp;2 Combo / VDRL)</td><td>${st.compSoloCount}</td><td>${fmtNum(virSoloP)}</td><td>${fmtNum(st.compSoloTotal)}</td></tr>` : '') +
            (st.compWithWnvCount ? `<tr><td>تحاليل الفيروسات المصاحبة لـ WNV (HBs Ag. / HCV AB / HIV 1&amp;2 Combo و VDRL)${compRangeNote}</td><td>${st.compWithWnvCount}</td><td>${fmtNum(virPrices[0])}</td><td>${fmtNum(st.compWithWnvTotal)}</td></tr>` : '') +
            `<tr class="cl-net-bar"><td colspan="3" style="text-align:right">صافي إجمالي المطالبة المالية المستحقة — فقط وقدره: ${bcEsc(arabicMoneyWords(st.grandTotal))}</td><td>${fmtNum(st.grandTotal)}</td></tr>` +
          `</tbody>` +
        `</table>` +
        `<table class="cl-sigs"><tr>` +
          `<td><div class="st">إعداد الحسابات المالية</div><div class="sl">التوقيع: ..........................</div></td>` +
          `<td><div class="st">مراجعة واعتماد إدارة المعمل</div><div class="sl">التوقيع: ..........................</div></td>` +
          `<td><div class="st">خاتم معمل مسار الرسمي</div><div class="sl">الختم والتاريخ</div></td>` +
        `</tr></table>`;

      const footerHTML = pNum =>
        `<div class="cl-ftr"><span>معمل مسار للتحاليل الطبية — مطالبة مالية (بلوكتشين لاب | ${bcEsc(claimObj.dateAr)})</span><span dir="ltr">Page ${pNum} of ${totalPages}</span></div>`;

      let htmlOut = '';
      pagesRows.forEach((pg, pIdx) => {
        const chunk = pg.rows;
        const pNum = pIdx + 1;
        const isFirst = pIdx === 0;
        const isLastRowsPage = pIdx === pagesRows.length - 1;
        let body = '';
        if(isFirst){
          body +=
            `<div class="cl-banner">` +
              `<div class="cl-brand-wrap"><div class="cl-logo-box">م</div><div><div class="cl-brand-name">معمل مسار للتحاليل الطبية</div><div class="cl-brand-sub">MASAR MEDICAL LABORATORY — للتحاليل الطبية المتخصصة والفحوصات الفيروسية</div></div></div>` +
              `<div class="cl-ref-box"><div class="cl-ref-title">مطالبة مالية رسمية</div><div>التاريخ: ${bcEsc(claimObj.dateAr)}</div><div>المرجع: ${bcEsc(claimObj.ref)}</div></div>` +
            `</div>` +
            `<table class="cl-meta">` +
              `<tr><td class="k">الجهة الموجه إليها:</td><td class="v">بلوكتشين لاب — Blockchain Labs</td><td class="k">تاريخ الكشف الوارد:</td><td class="v">${bcEsc(claimObj.dateAr)}${claimObj.dateEn ? ' (' + bcEsc(claimObj.dateEn) + ')' : ''}</td></tr>` +
              `<tr><td class="k">التسعير المعتمد:</td><td class="v" dir="ltr" style="text-align:right">West Nile Virus igM = ${fmtNum(wnvP)}${st.pcrCount ? ' | HCV PCR = ' + fmtNum(pcrP) : ''}</td><td class="k">باقي الفحوصات:</td><td class="v" dir="ltr" style="text-align:right">${bcEsc(virLabel)}</td></tr>` +
            `</table>` +
            `<table class="cl-kpis">` +
              `<tr><th>إجمالي عدد الحالات</th><th>إجمالي الفحوصات المنفذة</th><th>فحوصات WNV (فئة ${fmtNum(wnvP)})</th>${st.pcrCount ? `<th>فحوصات HCV PCR (فئة ${fmtNum(pcrP)})</th>` : ''}<th>الفحوصات المصاحبة (${virUniform ? 'فئة ' + fmtNum(virPrices[0]) : 'متنوع'})</th><th class="net-h">صافي المطالبة المالية</th></tr>` +
              `<tr><td>${st.casesCount} حالة</td><td>${st.totalTests} فحصاً</td><td>${st.wnvCount} فحصاً</td>${st.pcrCount ? `<td>${st.pcrCount} فحصاً</td>` : ''}<td>${st.compCount} فحصاً</td><td class="net-v">${fmtNum(st.grandTotal)}</td></tr>` +
            `</table>` +
            `<div class="cl-sec-title">بيان تفصيلي بالحالات والتحاليل الطبية المنفذة (كشف ${bcEsc(claimObj.dateAr)})</div>`;
        }
        const rowsHtml = chunk.map(r =>
          `<tr><td style="width:5.5%">${r.idx}</td><td style="width:18%;font-weight:700" dir="auto">${bcEsc(r.code)}</td><td style="width:6.5%">${bcEsc(r.age)}</td>` +
          `<td class="desc">${r.descHtml}</td><td style="width:7.5%">${r.cnt}</td><td style="width:10.5%;font-weight:700">${fmtNum(r.tot)}</td></tr>`
        ).join('');
        const totFooterRow = isLastRowsPage
          ? `<tr class="cl-tot-row"><td colspan="4" style="text-align:right">إجمالي الحالات والفحوصات بالكشف (${st.casesCount} حالة)</td><td>${st.totalTests} فحصاً</td><td>${fmtNum(st.grandTotal)}</td></tr>`
          : '';
        body +=
          `<table class="cl-tbl">` +
            `<thead><tr><th style="width:5.5%">م</th><th style="width:18%">كود / اسم المريض</th><th style="width:6.5%">السن</th><th>التحاليل الطبية وتفصيل التسعير</th><th style="width:7.5%">العدد</th><th style="width:10.5%">الإجمالي</th></tr></thead>` +
            `<tbody>${rowsHtml}${totFooterRow}</tbody>` +
          `</table>`;

        if(isLastRowsPage && !needsExtraSummaryPage){
          body += summaryAndSigsHTML;
        }
        htmlOut += `<div class="claim-page">${body}${footerHTML(pNum)}</div>`;
      });

      if(needsExtraSummaryPage){
        htmlOut += `<div class="claim-page">${summaryAndSigsHTML}${footerHTML(totalPages)}</div>`;
      }
      return htmlOut;
    }

    function bcOpenClaimPreview(claimObj){
      const pagesHtml = bcBuildClaimPagesHTML(claimObj);
      const st = bcCalcClaimStats(claimObj.cases, claimObj.prices);
      bcActivePreviewClaim = Object.assign({}, claimObj, {
        grandTotal: st.grandTotal,
        prices: Object.assign({}, claimObj.prices || bcStore.prices),
        cases: JSON.parse(JSON.stringify(claimObj.cases || []))
      });
      bcCurrentPrintTitle = 'مطالبة مالية - ' + bcFormatFileDate(claimObj);
      const pagesEl = document.getElementById('bcPreviewPages');
      pagesEl.innerHTML = pagesHtml;
      document.getElementById('bcPreviewMsg').textContent =
        `${bcCurrentPrintTitle} (${claimObj.ref}) — ${st.casesCount} حالة · ${st.totalTests} فحص · الصافي: ${st.grandTotal.toLocaleString('en-US')} جنيه`;
      const saveBtn = document.getElementById('bcBtnSavePreviewClaim');
      if(saveBtn) saveBtn.style.display = 'inline-flex';
      document.getElementById('bcPreviewOverlay').classList.add('open');
      pagesEl.scrollTop = 0;
    }

    let bcClaimManualMode = false;
    let bcClaimCustomPrices = null;
    let bcEditingSavedClaimId = null;

    function bcGetActiveClaimPrices(){
      const base = Object.assign({ WNV:800, HBs:0, HCV:0, HIV:0, VDRL:0, HCVPCR:200, virSolo:50 }, bcStore.prices || {});
      return (bcClaimManualMode && bcClaimCustomPrices) ? Object.assign({}, base, bcClaimCustomPrices) : base;
    }

    function bcSyncPricingModeUI(){
      document.getElementById('bcClModeDefault')?.classList.toggle('active', !bcClaimManualMode);
      document.getElementById('bcClModeManual')?.classList.toggle('active', bcClaimManualMode);
      const editBanner = document.getElementById('bcClEditBanner');
      if(editBanner) editBanner.style.display = bcEditingSavedClaimId ? 'flex' : 'none';
    }

    function bcRenderClaimsStub(){
      const def = bcTodayArabicAndEn();
      const refIn = document.getElementById('bcClRef');
      const arIn  = document.getElementById('bcClDateAr');
      const enIn  = document.getElementById('bcClDateEn');
      if(refIn && !refIn.value) refIn.value = def.ref;
      if(arIn  && !arIn.value)  arIn.value  = def.ar;
      if(enIn  && !enIn.value)  enIn.value  = def.en;

      bcSyncPricingModeUI();
      const p = bcGetActiveClaimPrices();
      ['WNV','HBs','HCV','HIV','VDRL','HCVPCR','virSolo'].forEach(k => {
        const inp = document.getElementById('bcPrice' + k);
        if(inp && document.activeElement !== inp) inp.value = p[k] != null ? p[k] : (k==='virSolo'?50:0);
      });

      // Default select latest archived batch if none selected yet
      if(selectedClaimBatchIds.size === 0 && bcStore.batches.length > 0){
        selectedClaimBatchIds.add(bcStore.batches[0].id);
      }

      const src = document.getElementById('bcClSource')?.value || 'selected_batches';
      const pickerWrap = document.getElementById('bcClBatchPickerWrap');
      const picker = document.getElementById('bcClBatchPicker');
      if(pickerWrap) pickerWrap.style.display = (src === 'selected_batches') ? 'block' : 'none';
      if(picker){
        if(!bcStore.batches.length){
          picker.innerHTML = '<span style="font-size:12.5px;color:#64748b">لا توجد دفعات محفوظة في الأرشيف بعد — يمكنك حفظ دفعة أولاً أو اختيار «الجدول الحالي (المسودة)» من الأعلى.</span>';
        }else{
          picker.innerHTML = bcStore.batches.map(b =>
            `<label class="cl-batch-check"><input type="checkbox" data-cl-bid="${b.id}"${selectedClaimBatchIds.has(b.id) ? ' checked' : ''}> ` +
            `<b>${bcEsc(b.date)}</b> (${b.cases.length} حالة${b.note ? ' · ' + bcEsc(b.note) : ''})</label>`
          ).join('');
        }
      }

      const editingCl = bcEditingSavedClaimId ? (bcStore.claims || []).find(x => x.id === bcEditingSavedClaimId) : null;
      const cases = editingCl ? (editingCl.cases || []) : bcGetClaimCases();
      const st = bcCalcClaimStats(cases, bcGetActiveClaimPrices());
      const el = document.getElementById('bcClaimsPreviewCounts');
      if(el){
        el.innerHTML =
          `<div class="bc-kpi"><div class="lbl">عدد الحالات</div><div class="val">${st.casesCount}</div></div>` +
          `<div class="bc-kpi"><div class="lbl">إجمالي الفحوصات</div><div class="val">${st.totalTests}</div></div>` +
          `<div class="bc-kpi"><div class="lbl">فحوصات WNV (${st.prices.WNV})</div><div class="val">${st.wnvCount}</div></div>` +
          (st.compSoloCount ? `<div class="bc-kpi"><div class="lbl">فيروسات بدون WNV (${st.virSoloP})</div><div class="val">${st.compSoloCount}</div></div>` : '') +
          `<div class="bc-kpi"><div class="lbl">فيروسات مع WNV</div><div class="val">${st.compWithWnvCount}</div></div>` +
          `<div class="bc-kpi" style="background:#12263F;border-color:#12263F"><div class="lbl" style="color:#cbd5e1">صافي المطالبة المالية</div><div class="val" style="color:#fff">${st.grandTotal.toLocaleString('en-US')} ج.م</div></div>`;
      }
      const wordsEl = document.getElementById('bcClWordsPreview');
      if(wordsEl){
        wordsEl.textContent = st.casesCount ? `فقط وقدره: ${arabicMoneyWords(st.grandTotal)}` : 'اختر دفعة أو أضف حالات في الجدول لحساب المطالبة.';
      }

      const totBar = document.getElementById('bcClTotalsBar');
      const allClaims = bcStore.claims || [];
      const sumIssued = allClaims.reduce((a, c) => a + (Number(c.grandTotal) || 0), 0);
      const sumPaid   = allClaims.filter(c => c.paid).reduce((a, c) => a + (Number(c.grandTotal) || 0), 0);
      const sumUnpaid = sumIssued - sumPaid;
      if(totBar){
        totBar.innerHTML =
          `<span class="bc-paid-badge" style="background:#f1f5f9;color:#12263F;border:1px solid #cbd5e1">الإجمالي: ${sumIssued.toLocaleString('en-US')} ج.م</span>` +
          `<span class="bc-paid-badge paid">✅ مسدد: ${sumPaid.toLocaleString('en-US')} ج.م</span>` +
          `<span class="bc-paid-badge unpaid">⏳ متبقي للتحصيل: ${sumUnpaid.toLocaleString('en-US')} ج.م</span>`;
      }

      const savedEl = document.getElementById('bcClSavedList');
      if(savedEl){
        if(!allClaims.length){
          savedEl.innerHTML = '<div style="color:#64748b;font-size:13px;padding:10px 0">لا توجد مطالبات محفوظة بعد.</div>';
        }else{
          savedEl.innerHTML = allClaims.map(cl => {
            const isPaid = !!cl.paid;
            return `<div class="bc-arch-batch" style="margin-bottom:8px;${isPaid ? 'border-color:#86efac;background:rgba(22,163,74,.04)' : ''}"><div class="bc-arch-hdr" style="margin:0">` +
              `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">` +
                `<b>📄 ${bcEsc(cl.ref)}</b> · <span>${bcEsc(cl.dateAr)}</span> · ` +
                `<span style="color:${isPaid ? '#16a34a' : '#0E9F8E'};font-weight:800;${isPaid ? 'text-decoration:line-through;opacity:.8' : ''}">${Number(cl.grandTotal||0).toLocaleString('en-US')} ج.م</span> ` +
                `<span style="font-size:12px;color:#64748b">(${(cl.cases||[]).length} حالة)</span> ` +
                `<span class="bc-paid-badge ${isPaid ? 'paid' : 'unpaid'}">${isPaid ? '✅ تم السداد' + (cl.paidAt ? ' (' + bcEsc(cl.paidAt) + ')' : '') : '⏳ غير مسددة'}</span>` +
              `</div>` +
              `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
                `<button type="button" class="bc-btn bc-save-res-btn mini" data-cl-enter-results="${cl.id}" title="فتح حالات هذه المطالبة في شاشة إدخال النتائج وتسجيلها للبوابة">🧪 تسجيل النتائج</button>` +
                `<button type="button" class="bc-btn ${isPaid ? 'sec' : 'paid-btn'} mini" data-cl-toggle-paid="${cl.id}">${isPaid ? '↩️ إلغاء السداد' : '✅ تم السداد'}</button>` +
                `<button type="button" class="bc-btn sec mini" data-cl-edit-prices="${cl.id}">✏️ تعديل الأسعار</button>` +
                `<button type="button" class="bc-btn teal mini" data-cl-print="${cl.id}">🖨️ طباعة PDF</button>` +
                `<button type="button" class="bc-btn danger mini" data-cl-del="${cl.id}">🗑️ حذف</button>` +
              `</div>` +
            `</div></div>`;
          }).join('');
        }
      }
    }

    // Claims Event Listeners
    document.getElementById('bcClSource')?.addEventListener('change', bcRenderClaimsStub);
    document.getElementById('bcClBatchPicker')?.addEventListener('change', e => {
      const cb = e.target.closest('input[data-cl-bid]');
      if(!cb) return;
      if(cb.checked) selectedClaimBatchIds.add(cb.dataset.clBid);
      else selectedClaimBatchIds.delete(cb.dataset.clBid);
      if(selectedClaimBatchIds.size === 1 && !bcEditingSavedClaimId){
        const onlyId = Array.from(selectedClaimBatchIds)[0];
        const b = (bcStore.batches || []).find(x => x.id === onlyId);
        if(b){
          const dInfo = bcParseDateParts(b.dateKey || b.date);
          const refIn = document.getElementById('bcClRef');
          const arIn  = document.getElementById('bcClDateAr');
          const enIn  = document.getElementById('bcClDateEn');
          if(refIn) refIn.value = dInfo.claimRef;
          if(arIn)  arIn.value  = b.dateAr || dInfo.dateAr;
          if(enIn)  enIn.value  = b.dateEn || dInfo.dateEn;
        }
      }
      bcRenderClaimsStub();
    });
    ['WNV','HBs','HCV','HIV','VDRL','HCVPCR','virSolo'].forEach(k => {
      document.getElementById('bcPrice' + k)?.addEventListener('input', e => {
        const val = Math.max(0, Number(e.target.value) || 0);
        // Automatically switch into Manual Custom Pricing for this claim without overwriting agreed defaults!
        if(!bcClaimManualMode){
          bcClaimManualMode = true;
          bcClaimCustomPrices = Object.assign({ WNV:800, HBs:0, HCV:0, HIV:0, VDRL:0, HCVPCR:200, virSolo:50 }, bcStore.prices || {});
        }
        bcClaimCustomPrices[k] = val;
        bcRenderClaimsStub();
      });
    });
    document.getElementById('bcClModeDefault')?.addEventListener('click', () => {
      bcClaimManualMode = false;
      bcClaimCustomPrices = null;
      bcRenderClaimsStub();
      if(typeof toast === 'function') toast('📋 تم التحويل للأسعار المتفق عليها الافتراضية', 'info');
    });
    document.getElementById('bcClModeManual')?.addEventListener('click', () => {
      bcClaimManualMode = true;
      if(!bcClaimCustomPrices){
        bcClaimCustomPrices = Object.assign({ WNV:800, HBs:0, HCV:0, HIV:0, VDRL:0, HCVPCR:200 }, bcStore.prices || {});
      }
      bcRenderClaimsStub();
      document.getElementById('bcClUniformPrice')?.focus();
    });
    document.getElementById('bcClApplyAllTests')?.addEventListener('click', () => {
      const raw = document.getElementById('bcClUniformPrice')?.value;
      if(raw === '' || raw == null || isNaN(Number(raw))){
        if(typeof toast === 'function') toast('⚠️ اكتب السعر الموحد أولاً', 'warn');
        return;
      }
      const val = Math.max(0, Number(raw));
      bcClaimManualMode = true;
      bcClaimCustomPrices = { WNV:val, HBs:val, HCV:val, HIV:val, VDRL:val, HCVPCR:val };
      bcRenderClaimsStub();
      if(typeof toast === 'function') toast(`⚡ تم تطبيق سعر ${val.toLocaleString('en-US')} ج.م على كل التحاليل لجميع الحالات في هذه المطالبة`, 'ok');
    });
    document.getElementById('bcClApplyViralOnly')?.addEventListener('click', () => {
      const raw = document.getElementById('bcClUniformPrice')?.value;
      if(raw === '' || raw == null || isNaN(Number(raw))){
        if(typeof toast === 'function') toast('⚠️ اكتب السعر الموحد أولاً', 'warn');
        return;
      }
      const val = Math.max(0, Number(raw));
      bcClaimManualMode = true;
      bcClaimCustomPrices = Object.assign({}, bcGetActiveClaimPrices(), { HBs:val, HCV:val, HIV:val, VDRL:val });
      bcRenderClaimsStub();
      if(typeof toast === 'function') toast(`⚡ تم تطبيق سعر ${val.toLocaleString('en-US')} ج.م على الفيروسات (HBs / HCV / HIV / VDRL)`, 'ok');
    });
    document.getElementById('bcClSaveDefaultPrices')?.addEventListener('click', () => {
      bcStore.prices = Object.assign({}, bcGetActiveClaimPrices());
      bcClaimManualMode = false;
      bcClaimCustomPrices = null;
      bcSave();
      bcRenderClaimsStub();
      bcUpdateProgressAndHero();
      if(typeof toast === 'function') toast('💾 تم حفظ الأسعار الحالية كسعر افتراضي جديد لكل الدفعات القادمة', 'ok');
    });
    document.getElementById('bcClResetPrices')?.addEventListener('click', () => {
      bcStore.prices = { WNV:800, HBs:0, HCV:0, HIV:0, VDRL:0, HCVPCR:200, virSolo:50 };
      bcClaimManualMode = false;
      bcClaimCustomPrices = null;
      const uIn = document.getElementById('bcClUniformPrice');
      if(uIn) uIn.value = '';
      bcSave(); bcRenderClaimsStub(); bcUpdateProgressAndHero();
      if(typeof toast === 'function') toast('↺ تم استعادة التسعير الافتراضي المتفق عليه', 'ok');
    });
    document.getElementById('bcClCancelEditBtn')?.addEventListener('click', () => {
      bcEditingSavedClaimId = null;
      bcClaimManualMode = false;
      bcClaimCustomPrices = null;
      bcRenderClaimsStub();
    });
    function bcBuildCurrentClaimObj(){
      const editingCl = bcEditingSavedClaimId ? (bcStore.claims || []).find(x => x.id === bcEditingSavedClaimId) : null;
      const cases = editingCl ? (editingCl.cases || []) : bcGetClaimCases();
      if(!cases.length){
        if(typeof toast === 'function') toast('⚠️ لا توجد حالات مختارة لإصدار المطالبة', 'warn');
        else toast('لا توجد حالات مختارة لإصدار المطالبة', 'err');
        return null;
      }
      const def = bcTodayArabicAndEn();
      const activePrices = bcGetActiveClaimPrices();
      const st = bcCalcClaimStats(cases, activePrices);
      return {
        id: editingCl ? editingCl.id : ('CLM-' + Date.now()),
        dateKey: editingCl ? (editingCl.dateKey || '') : '',
        createdAt: editingCl ? (editingCl.createdAt || new Date().toISOString()) : new Date().toISOString(),
        ref: (document.getElementById('bcClRef')?.value || def.ref).trim(),
        dateAr: (document.getElementById('bcClDateAr')?.value || def.ar).trim(),
        dateEn: (document.getElementById('bcClDateEn')?.value || def.en).trim(),
        prices: Object.assign({}, activePrices),
        cases: JSON.parse(JSON.stringify(cases)),
        grandTotal: st.grandTotal
      };
    }
    document.getElementById('bcClBtnPreview')?.addEventListener('click', () => {
      const obj = bcBuildCurrentClaimObj();
      if(obj) bcOpenClaimPreview(obj);
    });
    document.getElementById('bcClBtnSave')?.addEventListener('click', () => {
      const obj = bcBuildCurrentClaimObj();
      if(!obj) return;
      const saved = bcUpsertClaim(obj);
      bcEditingSavedClaimId = null;
      bcCloudHydrated = true;
      bcSave(true);
      if(typeof bcPushToFirebase === 'function') bcPushToFirebase(true);
      bcRenderClaimsStub();
      bcUpdateProgressAndHero();
      if(typeof logAudit === 'function') logAudit('Lab2Lab Blockchain Claim', `Saved claim ${saved.ref} (${saved.grandTotal} EGP)`);
      if(typeof toast === 'function') toast(`✅ تم حفظ المطالبة ${saved.ref} (${Number(saved.grandTotal||0).toLocaleString('en-US')} ج.م) ومزامنتها فوراً مع بوابة بلوكتشين`, 'ok');
    });
    document.getElementById('bcClSavedList')?.addEventListener('click', e => {
      const er = e.target.closest('[data-cl-enter-results]');
      if(er){
        const cid = er.dataset.clEnterResults;
        if(bcLoadBatchIntoDraft('claim:' + cid, false)){
          setBcSubTab('entry');
          setTimeout(()=>{ document.getElementById('bcGrid')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
        }
        return;
      }
      const ep = e.target.closest('[data-cl-edit-prices]');
      if(ep){
        const cl = bcStore.claims.find(x => x.id === ep.dataset.clEditPrices);
        if(cl){
          bcEditingSavedClaimId = cl.id;
          bcClaimManualMode = true;
          bcClaimCustomPrices = Object.assign({ WNV:800, HBs:0, HCV:0, HIV:0, VDRL:0, HCVPCR:200 }, cl.prices || bcStore.prices || {});
          const refIn = document.getElementById('bcClRef');
          const arIn  = document.getElementById('bcClDateAr');
          const enIn  = document.getElementById('bcClDateEn');
          if(refIn) refIn.value = cl.ref || '';
          if(arIn)  arIn.value  = cl.dateAr || '';
          if(enIn)  enIn.value  = cl.dateEn || '';
          const bTxt = document.getElementById('bcClEditBannerText');
          if(bTxt) bTxt.textContent = `✏️ جاري تعديل أسعار المطالبة ${cl.ref} (${(cl.cases||[]).length} حالة) — عدّل الأسعار ثم اضغط «حفظ المطالبة»`;
          bcRenderClaimsStub();
          document.getElementById('bcTabClaims')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          if(typeof toast === 'function') toast(`✏️ تم فتح أسعار المطالبة ${cl.ref} للتعديل اليدوي`, 'info');
        }
        return;
      }
      const pr = e.target.closest('[data-cl-print]');
      if(pr){
        const cl = bcStore.claims.find(x => x.id === pr.dataset.clPrint);
        if(cl) bcOpenClaimPreview(cl);
        return;
      }
      const tp = e.target.closest('[data-cl-toggle-paid]');
      if(tp){
        const cl = bcStore.claims.find(x => x.id === tp.dataset.clTogglePaid);
        if(cl){
          cl.paid = !cl.paid;
          cl.paidAt = cl.paid ? todayFormatted() : '';
          bcSave();
          bcRenderClaimsStub();
          bcUpdateProgressAndHero();
          if(bcSubTab === 'stats') bcRenderStats();
          if(typeof toast === 'function'){
            toast(cl.paid
              ? `✅ تم تعليم المطالبة ${cl.ref} كـ «تم السداد» وخصمها من إجمالي المطالبات المستحقة`
              : `↩️ تم إرجاع المطالبة ${cl.ref} إلى «غير مسددة»`, cl.paid ? 'ok' : 'info');
          }
        }
        return;
      }
      const dl = e.target.closest('[data-cl-del]');
      if(dl){
        const idx = bcStore.claims.findIndex(x => x.id === dl.dataset.clDel);
        if(idx >= 0 && confirm('حذف هذه المطالبة من السجل؟')){
          bcStore.claims.splice(idx, 1);
          bcSave(); bcRenderClaimsStub(); bcUpdateProgressAndHero();
        }
      }
    });

    /* ---------- Statistics & Net Profit Analytics Engine ---------- */
    function bcRenderStats(){
      const eco = bcStore.economics || { pkgPrice: 800, caseCost: 400 };
      const pIn = document.getElementById('bcStatPkgPrice');
      const cIn = document.getElementById('bcStatCaseCost');
      if(pIn) pIn.value = eco.pkgPrice;
      if(cIn) cIn.value = eco.caseCost;

      const pkgPrice = Number(eco.pkgPrice) || 800;
      const caseCost = Number(eco.caseCost) || 400;
      const unitProfit = pkgPrice - caseCost;

      // Populate month filter dropdown
      const mSel = document.getElementById('bcStatMonthFilter');
      const curMonthVal = mSel ? mSel.value : 'all';
      const monthsSet = new Set();
      (bcStore.batches || []).forEach(b => {
        const dk = b.dateKey || bcParseDateParts(b.date).dateKey;
        if(dk && dk.length >= 7) monthsSet.add(dk.slice(0, 7));
      });
      if(mSel){
        const sortedM = Array.from(monthsSet).sort().reverse();
        mSel.innerHTML = '<option value="all">كل الشهور</option>' +
          sortedM.map(ym => `<option value="${ym}"${ym === curMonthVal ? ' selected' : ''}>${ym}</option>`).join('');
      }
      const activeMonth = mSel ? mSel.value : 'all';

      const batches = (bcStore.batches || []).filter(b => {
        if(activeMonth === 'all') return true;
        const dk = b.dateKey || bcParseDateParts(b.date).dateKey;
        return dk && dk.startsWith(activeMonth);
      });

      let totCases = 0, totWnvOnly = 0, totWithVir = 0, totPcr = 0;
      const rowsHtml = batches.map(b => {
        const dInfo = bcParseDateParts(b.dateKey || b.date);
        const dk = b.dateKey || dInfo.dateKey;
        const cases = b.cases || [];
        let cWnv = 0, cVir = 0;
        cases.forEach(c => {
          const hasVir = BC_VIRSET.some(k => c.sel && c.sel[k]);
          if(hasVir) cVir++; else cWnv++;
        });
        const n = cases.length;
        const pcrPrice = Number((bcStore.prices && bcStore.prices.HCVPCR) != null ? bcStore.prices.HCVPCR : 200);
        let cPcr = 0;
        cases.forEach(c => { if(c.sel && c.sel.HCVPCR) cPcr++; });
        totCases += n; totWnvOnly += cWnv; totWithVir += cVir;
        totPcr += cPcr;
        const rev = (n * pkgPrice) + (cPcr * pcrPrice), cost = n * caseCost, prof = rev - cost;
        const linkedClaim = (bcStore.claims || []).find(cl => cl.dateKey === dk || cl.ref === dInfo.claimRef);
        const payBadge = linkedClaim
          ? (linkedClaim.paid ? '<span class="bc-paid-badge paid">✅ مسددة</span>' : '<span class="bc-paid-badge unpaid">⏳ غير مسددة</span>')
          : '<span style="font-size:11.5px;color:#64748b">—</span>';
        return `<tr>` +
          `<td><b>${bcEsc(b.dateAr || dInfo.dateAr)}</b></td>` +
          `<td><b>${n}</b></td>` +
          `<td>${cWnv}</td>` +
          `<td>${cVir}</td>` +
          `<td style="color:#12263F;font-weight:700">${rev.toLocaleString('en-US')} ج.م</td>` +
          `<td style="color:#b45309">${cost.toLocaleString('en-US')} ج.م</td>` +
          `<td style="color:#15803d;font-weight:800">${prof.toLocaleString('en-US')} ج.م</td>` +
          `<td>${payBadge}</td>` +
        `</tr>`;
      }).join('');

      const pcrUnitP = Number((bcStore.prices && bcStore.prices.HCVPCR) != null ? bcStore.prices.HCVPCR : 200);
      const totRev = (totCases * pkgPrice) + (totPcr * pcrUnitP);
      const totCost = totCases * caseCost;
      const totProfit = totRev - totCost;
      const filteredClaims = (bcStore.claims || []).filter(cl => activeMonth === 'all' || (cl.dateKey || '').startsWith(activeMonth));
      const paidEgp   = filteredClaims.filter(c =>  c.paid).reduce((a, c) => a + (Number(c.grandTotal) || 0), 0);
      const unpaidEgp = filteredClaims.filter(c => !c.paid).reduce((a, c) => a + (Number(c.grandTotal) || 0), 0);

      const kpiEl = document.getElementById('bcStatsKpis');
      if(kpiEl){
        kpiEl.innerHTML =
          `<div class="bc-kpi"><div class="lbl">إجمالي عدد الحالات</div><div class="val">${totCases}</div><div style="font-size:11px;color:#64748b">WNV فقط: ${totWnvOnly} · بالفيروسات: ${totWithVir}</div></div>` +
          `<div class="bc-kpi"><div class="lbl">إجمالي الداخل للمعمل (${pkgPrice}/حالة)</div><div class="val" style="color:#0E9F8E">${totRev.toLocaleString('en-US')} ج.م</div></div>` +
          `<div class="bc-kpi"><div class="lbl">تكلفة المعمل (${caseCost}/حالة)</div><div class="val" style="color:#b45309">${totCost.toLocaleString('en-US')} ج.م</div></div>` +
          `<div class="bc-kpi" style="background:#064e3b;border-color:#065f46"><div class="lbl" style="color:#a7f3d0">صافي الربح (${unitProfit}/حالة)</div><div class="val" style="color:#fff">${totProfit.toLocaleString('en-US')} ج.م</div></div>` +
          `<div class="bc-kpi"><div class="lbl">تم سداده (محصّل)</div><div class="val" style="color:#16a34a">${paidEgp.toLocaleString('en-US')} ج.م</div></div>` +
          `<div class="bc-kpi"><div class="lbl">متبقي عند بلوكتشين</div><div class="val" style="color:#d97706">${unpaidEgp.toLocaleString('en-US')} ج.م</div></div>`;
      }

      const tblEl = document.getElementById('bcStatsTable');
      if(tblEl){
        if(!batches.length){
          tblEl.innerHTML = '<tbody><tr><td style="padding:20px;color:#64748b">لا توجد بيانات محفوظة بعد لعرض الإحصائيات.</td></tr></tbody>';
        }else{
          tblEl.innerHTML =
            `<thead><tr><th>تاريخ الريكوست</th><th>عدد الحالات</th><th>WNV فقط</th><th>مع الفيروسات</th><th>إجمالي الإيراد</th><th>التكلفة</th><th>صافي الربح</th><th>حالة المطالبة</th></tr></thead>` +
            `<tbody>${rowsHtml}</tbody>` +
            `<tfoot><tr><td>الإجمالي (${batches.length} يوم)</td><td>${totCases}</td><td>${totWnvOnly}</td><td>${totWithVir}</td><td>${totRev.toLocaleString('en-US')} ج.م</td><td>${totCost.toLocaleString('en-US')} ج.م</td><td>${totProfit.toLocaleString('en-US')} ج.م</td><td>متبقي: ${unpaidEgp.toLocaleString('en-US')} ج.م</td></tr></tfoot>`;
        }
      }
    }

    function bcRenderAll(){
      const dIn = document.getElementById('bcDate');
      const rIn = document.getElementById('bcRef0');
      const nIn = document.getElementById('bcBatchNote');
      if(dIn) dIn.value = bcStore.draft.date || todayFormatted();
      if(rIn) rIn.value = bcStore.draft.ref0 || 1827;
      if(nIn) nIn.value = bcStore.draft.note || '';
      bcRenderGrid();
      updateL2LBadges();
      if(bcSubTab === 'archive') bcRenderArchive();
      if(bcSubTab === 'claims') bcRenderClaimsStub();
      if(bcSubTab === 'stats') bcRenderStats();
    }

    // Sidebar Accordion & Partner Switchers
    document.getElementById('btnL2LAccordion')?.addEventListener('click', () => {
      const sub = document.getElementById('l2lSubMenu');
      const btn = document.getElementById('btnL2LAccordion');
      if(!sub || !btn) return;
      const isOpen = sub.classList.toggle('open');
      btn.classList.toggle('open', isOpen);
      if(isOpen && ui.view !== 'lab2lab'){
        openL2LPartner(l2lPartner || 'blockchain');
      }
    });
    document.getElementById('l2lSubMenu')?.addEventListener('click', e => {
      const item = e.target.closest('[data-l2l-partner]');
      if(item) openL2LPartner(item.dataset.l2lPartner);
    });
    document.querySelectorAll('[data-l2l-switch]').forEach(btn => {
      btn.addEventListener('click', () => openL2LPartner(btn.dataset.l2lSwitch));
    });
    document.querySelectorAll('[data-bc-tab]').forEach(btn => {
      btn.addEventListener('click', () => setBcSubTab(btn.dataset.bcTab));
    });

    // Draft metadata listeners
    document.getElementById('bcDate')?.addEventListener('input', e => { bcStore.draft.date = e.target.value; bcSave(); });
    document.getElementById('bcRef0')?.addEventListener('input', e => { bcStore.draft.ref0 = parseInt(e.target.value, 10) || 0; bcSave(); });
    document.getElementById('bcBatchNote')?.addEventListener('input', e => { bcStore.draft.note = e.target.value; bcSave(); });
    document.getElementById('bcBtnToday')?.addEventListener('click', () => {
      bcStore.draft.date = todayFormatted();
      document.getElementById('bcDate').value = bcStore.draft.date;
      bcSave();
    });

    // Add / Clear / Bulk Paste
    document.getElementById('bcBtnAdd')?.addEventListener('click', () => {
      bcStore.draft.cases.push(bcNewCase('', '', false));
      bcSave(); bcRenderGrid();
    });
    document.getElementById('bcBtnClear')?.addEventListener('click', () => {
      if(confirm('مسح كل الحالات من الجدول الحالي؟ (الأرشيف المحفوظ لن يتأثر)')){
        bcStore.draft.cases = [];
        bcSave(); bcRenderGrid(); bcShowErrors([]);
      }
    });
    document.getElementById('bcBtnPaste')?.addEventListener('click', () => {
      const ta = document.getElementById('bcPaste');
      if(!ta) return;
      const lines = ta.value.split(/\r?\n/);
      let added = 0;
      const withWNV = document.getElementById('bcPasteWNV')?.checked;
      const withVir = document.getElementById('bcPasteVir')?.checked;
      lines.forEach(l => {
        const p = bcNormDigits(l).replace(/[\t;]+/g, ' ').split(/\s+/).filter(Boolean);
        if(!p.length) return;
        const c = bcNewCase(p[0], p[1] || '', withVir);
        c.sel.WNV = !!withWNV;
        bcStore.draft.cases.push(c);
        added++;
      });
      if(added){
        ta.value = '';
        bcSave(); bcRenderGrid();
        if(typeof toast === 'function') toast(`✅ تم إضافة ${added} حالة إلى الجدول`, 'ok');
      }
    });

    // Grid interactive listeners
    const gridEl = document.getElementById('bcGrid');
    gridEl?.addEventListener('input', e => {
      const tr = e.target.closest('tr[data-i]');
      if(!tr) return;
      const c = bcStore.draft.cases[+tr.dataset.i];
      if(!c) return;
      if(e.target.dataset.f){ c[e.target.dataset.f] = e.target.value; }
      if(e.target.dataset.v){
        const k = e.target.dataset.v;
        c.val[k] = e.target.value;
        const slot = tr.querySelector(`.bc-live-slot[data-live="${k}"]`);
        if(slot) slot.innerHTML = bcLiveBadgeHTML(k, e.target.value);
        const st = bcCaseStatus(c);
        tr.className = st.flagged ? 'bc-row-flagged' : (st.done ? 'bc-row-done' : 'bc-row-pending');
        const stIcon = tr.querySelector('td:first-child div');
        if(stIcon) stIcon.textContent = st.flagged ? '⚠️' : (st.done ? '✅' : '⏳');
      }
      bcSave();
      bcUpdateProgressAndHero();
    });
    // Excel-like Enter key navigation across enabled result inputs
    gridEl?.addEventListener('keydown', e => {
      if(e.key !== 'Enter') return;
      const inp = e.target.closest('input[data-v], select[data-v]');
      if(!inp) return;
      e.preventDefault();
      const k = inp.dataset.v;
      const allSameCol = Array.from(gridEl.querySelectorAll(`[data-v="${k}"]:not(:disabled)`));
      const idx = allSameCol.indexOf(inp);
      if(idx >= 0 && idx + 1 < allSameCol.length){
        allSameCol[idx + 1].focus();
        if(allSameCol[idx + 1].select) allSameCol[idx + 1].select();
      }else{
        const allEnabled = Array.from(gridEl.querySelectorAll('[data-v]:not(:disabled)'));
        const gIdx = allEnabled.indexOf(inp);
        if(gIdx >= 0 && gIdx + 1 < allEnabled.length){
          allEnabled[gIdx + 1].focus();
          if(allEnabled[gIdx + 1].select) allEnabled[gIdx + 1].select();
        }
      }
    });
    gridEl?.addEventListener('change', e => {
      const tr = e.target.closest('tr[data-i]');
      if(!tr) return;
      const c = bcStore.draft.cases[+tr.dataset.i];
      if(!c) return;
      if(e.target.dataset.s){
        const k = e.target.dataset.s;
        c.sel[k] = e.target.checked;
        if(!e.target.checked) c.val[k] = '';
        bcSave(); bcRenderGrid();
      }
      if(e.target.dataset.v === 'VDRL'){
        c.val.VDRL = e.target.value;
        const slot = tr.querySelector('.bc-live-slot[data-live="VDRL"]');
        if(slot) slot.innerHTML = bcLiveBadgeHTML('VDRL', e.target.value);
        bcSave();
      }
    });
    gridEl?.addEventListener('click', e => {
      const btn = e.target.closest('button[data-act]');
      if(!btn) return;
      const tr = btn.closest('tr[data-i]');
      if(!tr) return;
      const idx = +tr.dataset.i;
      const c = bcStore.draft.cases[idx];
      if(!c) return;
      if(btn.dataset.act === 'del'){
        if(confirm(`حذف الحالة #${idx + 1} (${c.code || 'بدون كود'})؟`)){
          bcStore.draft.cases.splice(idx, 1);
          bcSave(); bcRenderGrid();
        }
      }else if(btn.dataset.act === 'vir'){
        const allOn = BC_VIRSET.every(k => c.sel[k]);
        BC_VIRSET.forEach(k => { c.sel[k] = !allOn; if(allOn) c.val[k] = ''; });
        bcSave(); bcRenderGrid();
      }else if(btn.dataset.act === 'print1'){
        const errs = bcValidateCases([c], bcStore.draft.date, bcStore.draft.ref0);
        bcShowErrors(errs);
        if(!errs.length) bcOpenPreview(bcStore.draft.cases, bcStore.draft.date, bcStore.draft.ref0, idx);
      }else if(btn.dataset.act === 'rec-pcr' || btn.dataset.act === 'rec-wb' || btn.dataset.act === 'rec-rep'){
        const kind = btn.dataset.act === 'rec-pcr' ? 'pcr' : (btn.dataset.act === 'rec-wb' ? 'wb' : 'repeat');
        const recLine = bcBuildSmartRecText(c, kind);
        const curParts = String(c.comment || '').split(/\s*\|\s*|\r?\n+/).map(s => s.trim()).filter(Boolean);
        const matchRe = kind === 'pcr' ? /\bpcr\b/i : (kind === 'wb' ? /western\s*blot/i : /repeat/i);
        const existingIdx = curParts.findIndex(p => matchRe.test(p));
        if(existingIdx >= 0){
          curParts.splice(existingIdx, 1);
        }else if(recLine){
          curParts.push(recLine);
        }
        c.comment = curParts.join('\n');
        bcSave();
        const inp = tr.querySelector('textarea[data-f="comment"], input[data-f="comment"]');
        if(inp) inp.value = c.comment;
        btn.classList.toggle('active', existingIdx < 0);
      }
    });

    // Preview All & Save Batch
    document.getElementById('bcBtnPreviewAll')?.addEventListener('click', () => {
      const errs = bcValidateCases(bcStore.draft.cases, bcStore.draft.date, bcStore.draft.ref0);
      bcShowErrors(errs);
      if(!errs.length) bcOpenPreview(bcStore.draft.cases, bcStore.draft.date, bcStore.draft.ref0);
    });
    document.getElementById('bcBtnSaveBatch')?.addEventListener('click', bcSaveCurrentBatch);
    document.getElementById('bcBtnSaveResults')?.addEventListener('click', bcSaveResultsAndSyncPortal);
    document.getElementById('bcBtnSaveResultsTop')?.addEventListener('click', bcSaveResultsAndSyncPortal);

    // Preview Overlay buttons (bulletproof delegation + Escape key)
    document.addEventListener('click', e => {
      if(e.target.closest('#bcBtnClosePreview')){
        document.getElementById('bcPreviewOverlay')?.classList.remove('open');
        document.title = bcOrigDocTitle;
      }else if(e.target.closest('#bcBtnSavePreviewClaim')){
        if(bcActivePreviewClaim){
          const saved = bcUpsertClaim(bcActivePreviewClaim);
          bcCloudHydrated = true;
          bcSave(true);
          if(typeof bcPushToFirebase === 'function') bcPushToFirebase(true);
          bcRenderAll();
          bcUpdateProgressAndHero();
          if(typeof toast === 'function') toast(`✅ تم حفظ المطالبة ${saved.ref} (${Number(saved.grandTotal||0).toLocaleString('en-US')} ج.م) ومزامنتها فوراً مع بوابة بلوكتشين`, 'ok');
        }
      }else if(e.target.closest('#bcBtnDoPrint')){
        bcPrintPreviewPages();
      }
    });
    document.addEventListener('keydown', e => {
      if(e.key === 'Escape'){
        const ov = document.getElementById('bcPreviewOverlay');
        if(ov && ov.classList.contains('open')) ov.classList.remove('open');
      }
    });

    // Archive listeners
    document.getElementById('bcArchSearch')?.addEventListener('input', bcRenderArchive);
    document.getElementById('bcArchFilter')?.addEventListener('change', bcRenderArchive);
    document.getElementById('bcBtnExportJson')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(bcStore, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Blockchain_Lab2Lab_Archive_${new Date().toISOString().slice(0,10)}.json`;
      a.click();
    });
    document.getElementById('bcArchList')?.addEventListener('click', e => {
      const p1 = e.target.closest('[data-arch-print]');
      if(p1){
        const b = bcStore.batches.find(x => x.id === p1.dataset.archPrint);
        if(b) bcOpenPreview(b.cases, b.date, b.ref0, +p1.dataset.caseIdx);
        return;
      }
      const pAll = e.target.closest('[data-arch-all]');
      if(pAll){
        const b = bcStore.batches.find(x => x.id === pAll.dataset.archAll);
        if(b) bcOpenPreview(b.cases, b.date, b.ref0);
        return;
      }
      const pLoad = e.target.closest('[data-arch-load]');
      if(pLoad){
        const b = bcStore.batches.find(x => x.id === pLoad.dataset.archLoad);
        if(b && confirm('تحميل هذه الدفعة إلى جدول الإدخال للتعديل؟')){
          bcStore.draft = {
            date: b.date,
            ref0: b.ref0,
            note: b.note || '',
            cases: JSON.parse(JSON.stringify(b.cases))
          };
          bcSave();
          setBcSubTab('entry');
          bcRenderAll();
        }
        return;
      }
      const pClaim = e.target.closest('[data-arch-claim]');
      if(pClaim){
        const b = bcStore.batches.find(x => x.id === pClaim.dataset.archClaim);
        if(b){
          const dInfo = bcParseDateParts(b.dateKey || b.date);
          const st = bcCalcClaimStats(b.cases || [], bcStore.prices);
          bcOpenClaimPreview({
            ref: dInfo.claimRef,
            dateAr: b.dateAr || dInfo.dateAr,
            dateEn: b.dateEn || dInfo.dateEn,
            prices: Object.assign({}, bcStore.prices),
            cases: b.cases || [],
            grandTotal: st.grandTotal
          });
        }
        return;
      }
      const pDel = e.target.closest('[data-arch-del]');
      if(pDel){
        const idx = bcStore.batches.findIndex(x => x.id === pDel.dataset.archDel);
        if(idx >= 0 && confirm('حذف كشف هذا اليوم نهائياً من أرشيف Blockchain؟')){
          bcStore.batches.splice(idx, 1);
          bcSave(); bcRenderArchive();
        }
      }
    });

    // Smart Request Import (Button + Drag & Drop)
    const bcFileInput = document.getElementById('bcImportFile');
    document.getElementById('bcBtnImportPick')?.addEventListener('click', () => bcFileInput?.click());
    bcFileInput?.addEventListener('change', e => {
      const f = e.target.files && e.target.files[0];
      if(f) handleBlockchainRequestUpload(f);
      e.target.value = '';
    });
    const bcDrop = document.getElementById('bcImportDrop');
    bcDrop?.addEventListener('dragover', e => { e.preventDefault(); bcDrop.classList.add('dragover'); });
    bcDrop?.addEventListener('dragleave', () => bcDrop.classList.remove('dragover'));
    bcDrop?.addEventListener('drop', e => {
      e.preventDefault();
      bcDrop.classList.remove('dragover');
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if(f) handleBlockchainRequestUpload(f);
    });

    // New UI Upgrade Controls
    document.getElementById('bcTogglePasteBtn')?.addEventListener('click', () => {
      const card = document.getElementById('bcPasteCard');
      if(card) card.style.display = (card.style.display === 'none' || !card.style.display) ? 'block' : 'none';
    });
    document.getElementById('bcGridSearch')?.addEventListener('input', e => {
      bcGridSearchQuery = e.target.value || '';
      bcRenderGrid();
    });
    document.getElementById('bcBtnOnlyPending')?.addEventListener('click', e => {
      bcFilterOnlyPending = !bcFilterOnlyPending;
      e.currentTarget.classList.toggle('active', bcFilterOnlyPending);
      bcRenderGrid();
    });
    document.getElementById('bcBtnFillVdrlNeg')?.addEventListener('click', () => {
      let filled = 0;
      bcStore.draft.cases.forEach(c => {
        if(!c || !c.sel) return;
        if(!c.val) c.val = {};
        BC_TESTS.forEach(t => {
          if(!c.sel[t.k]) return;
          if(String(c.val[t.k] || '').trim() !== '') return;
          if(t.k === 'VDRL') c.val.VDRL = 'Negative';
          else if(t.k === 'HCVPCR') c.val.HCVPCR = 'Not Detected';
          else c.val[t.k] = 'Non-Reactive';
          filled++;
        });
      });
      if(filled){
        bcSave(); bcRenderGrid();
        if(typeof toast === 'function') toast(`⚡ Filled ${filled} empty test(s) as Non-Reactive / Negative`, 'ok');
      }else{
        if(typeof toast === 'function') toast('All required tests already have results', 'info');
      }
    });
    document.getElementById('bcClSelectRangeBtn')?.addEventListener('click', () => {
      const fromD = (document.getElementById('bcClFromDate')?.value || '').trim();
      const toD = (document.getElementById('bcClToDate')?.value || '').trim();
      if(!fromD && !toD){
        if(typeof toast === 'function') toast('Select From / To date first', 'warn');
        return;
      }
      selectedClaimBatchIds.clear();
      (bcStore.batches || []).forEach(b => {
        const dk = b.dateKey || bcParseDateParts(b.date).dateKey;
        if((!fromD || dk >= fromD) && (!toD || dk <= toD)){
          selectedClaimBatchIds.add(b.id);
        }
      });
      const refIn = document.getElementById('bcClRef');
      if(refIn && fromD && toD){
        refIn.value = `MSR-${fromD.replace(/-/g,'').slice(2)}-${toD.replace(/-/g,'').slice(4)}`;
      }
      bcRenderClaimsStub();
      if(typeof toast === 'function') toast(`Selected ${selectedClaimBatchIds.size} batch(es) in date range`, 'ok');
    });
    document.getElementById('bcBtnQuickClaim')?.addEventListener('click', () => {
      const validCases = (bcStore.draft.cases || []).filter(c => String(c.code || '').trim() !== '');
      if(!validCases.length){
        if(typeof toast === 'function') toast('⚠️ لا توجد حالات في الجدول لإصدار المطالبة', 'warn');
        return;
      }
      const savedBatch = bcSaveCurrentBatch({ silent: true });
      const dInfo = bcParseDateParts(bcStore.draft.date);
      const casesForClaim = savedBatch ? savedBatch.cases : validCases;
      const st = bcCalcClaimStats(casesForClaim, bcStore.prices);
      bcOpenClaimPreview({
        id: 'CLM-' + dInfo.dateKey,
        dateKey: dInfo.dateKey,
        ref: dInfo.claimRef,
        dateAr: dInfo.dateAr,
        dateEn: dInfo.dateEn,
        prices: Object.assign({}, bcStore.prices),
        cases: casesForClaim,
        grandTotal: st.grandTotal
      });
    });

    // Quick Batch Switcher & Top Bar Listeners
    document.getElementById('bcQuickBatchSelect')?.addEventListener('change', e => {
      const val = e.target.value;
      if(!val){
        // Start a blank new batch (auto-saving current non-empty work silently first)
        const hasCases = (bcStore.draft.cases || []).some(c => String(c.code || '').trim() !== '');
        if(hasCases) bcSaveCurrentBatch({ silent: true });
        bcStore.draft.cases = [bcNewCase('', '', false)];
        bcStore.draft.note = '';
        bcStore.draft.date = todayFormatted();
        bcSave();
        bcRenderAll();
        bcUpdateProgressAndHero();
        if(typeof toast === 'function') toast('✨ تم فتح جدول دفعة جديدة', 'info');
        return;
      }
      // Auto-save any unsaved valid rows in current draft before switching
      const hasCases = (bcStore.draft.cases || []).some(c => String(c.code || '').trim() !== '');
      if(hasCases) bcSaveCurrentBatch({ silent: true });
      bcLoadBatchIntoDraft(val, false);
    });
    document.getElementById('bcQuickNewBatchBtn')?.addEventListener('click', () => {
      const hasCases = (bcStore.draft.cases || []).some(c => String(c.code || '').trim() !== '');
      if(hasCases) bcSaveCurrentBatch({ silent: true });
      bcStore.draft.cases = [bcNewCase('', '', false)];
      bcStore.draft.note = '';
      bcStore.draft.date = todayFormatted();
      document.getElementById('bcDate').value = bcStore.draft.date;
      document.getElementById('bcBatchNote').value = '';
      const selEl = document.getElementById('bcQuickBatchSelect');
      if(selEl) selEl.value = '';
      const stBox = document.getElementById('bcImportStatus');
      if(stBox){ stBox.className = 'bc-import-status'; stBox.innerHTML = ''; }
      bcShowErrors([]);
      bcSave();
      bcRenderGrid();
      bcSyncActiveClaimStatusUI();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if(typeof toast === 'function') toast('✨ Started a fresh blank batch', 'ok');
    });

    // Stats Economics & Filter listeners
    document.getElementById('bcStatPkgPrice')?.addEventListener('input', e => {
      bcStore.economics.pkgPrice = Number(e.target.value) || 0;
      bcSave(); bcRenderStats(); bcUpdateProgressAndHero();
    });
    document.getElementById('bcStatCaseCost')?.addEventListener('input', e => {
      bcStore.economics.caseCost = Number(e.target.value) || 0;
      bcSave(); bcRenderStats(); bcUpdateProgressAndHero();
    });
    document.getElementById('bcStatMonthFilter')?.addEventListener('change', bcRenderStats);


    /* ---------- Historical Completed Reports PDF Parser (Blockchain Multi-Page Reports) ---------- */
    async function parseHistoricalBlockchainReportsPdf(file){
      await loadScriptOnce(
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
        () => !!window.pdfjsLib
      );
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const buf = await file.arrayBuffer();
      const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;

      const byDateKey = new Map();
      let totalParsed = 0;

      for(let p = 1; p <= pdf.numPages; p++){
        const page = await pdf.getPage(p);
        const vp = page.getViewport({ scale: 1 });
        const pageH = vp.height || 842;
        const content = await page.getTextContent();

        const rawItems = content.items
          .filter(it => it && String(it.str || '').trim() !== '')
          .map(it => ({ str: String(it.str), x: it.transform[4], yTop: pageH - it.transform[5] }));

        rawItems.sort((a, b) => (Math.abs(a.yTop - b.yTop) > 4.5 ? a.yTop - b.yTop : a.x - b.x));
        const lines = [];
        rawItems.forEach(it => {
          const last = lines[lines.length - 1];
          if(last && Math.abs(last.y - it.yTop) <= 4.5){
            last.items.push(it);
            last.y = (last.y * (last.items.length - 1) + it.yTop) / last.items.length;
          }else{
            lines.push({ y: it.yTop, items: [it] });
          }
        });
        const pageLines = lines.map(ln => {
          ln.items.sort((a, b) => a.x - b.x);
          return ln.items.map(it => it.str).join(' ').replace(/\s+/g, ' ').trim();
        });
        const fullText = pageLines.join('\n');

        // Extract Report Date
        let dateStr = '';
        const dm = fullText.match(/Report\s*date\s*[:\-]?\s*([0-9]{1,2}\s+[A-Za-z]+\s+20\d{2}|[A-Za-z]+\s+\d{1,2},?\s+20\d{2}|\d{1,2}[-\/]\d{1,2}[-\/]20\d{2})/i);
        if(dm) dateStr = dm[1].trim();
        else if(file && file.name){
          const fm = file.name.match(/(\d{1,2}[-\/]\d{1,2}[-\/]20\d{2}|20\d{2}[-\/]\d{1,2}[-\/]\d{1,2})/);
          if(fm) dateStr = fm[1];
        }
        const dateInfo = bcParseDateParts(dateStr);

        // Extract Lab Ref
        const refM = fullText.match(/Lab\s*ref\s*[:\-]?\s*(LAB-\d{4}-\d+)/i);
        const labRef = refM ? refM[1].toUpperCase() : '';

        // Extract Patient Code: "Case #1 (126115588)" or fallback 6-14 digits near PATIENT
        let code = '';
        const cm1 = fullText.match(/Case\s*#\d+\s*\(\s*([0-9A-Za-z\-]+)\s*\)/i);
        if(cm1) code = cm1[1].trim();
        else{
          const cm2 = bcNormDigits(fullText).match(/\b(\d{6,14})\b/);
          if(cm2) code = cm2[1];
        }
        if(!code) continue;

        // Extract Age
        let age = '';
        const am = fullText.match(/\b(\d{1,3})\s*Years\b/i);
        if(am) age = am[1];

        // Extract Tests & Results line-by-line
        const sel = { HBs:false, HCV:false, HIV:false, VDRL:false, WNV:false, HCVPCR:false };
        const val = { HBs:'', HCV:'', HIV:'', VDRL:'', WNV:'', HCVPCR:'' };
        const resFlags = [];

        function extractResultFromLine(line, isVdrl){
          if(isVdrl){
            if(/\b(Reactive|Positive)\b/i.test(line)) return 'Positive';
            if(/\b(Negative|Non[-\s]?Reactive)\b/i.test(line)) return 'Negative';
            return 'Negative';
          }
          // Look for Non-Reactive / Equivocal / Reactive followed by numeric value
          const m = line.match(/(?:Non[-\s]?Reactive|Equivocal|Reactive)\s+([0-9]+(?:\.[0-9]+)?)/i);
          if(m) return m[1];
          // Fallback: any decimal number on that line that isn't 0.90 or 1.10 from reference range
          const nums = (line.match(/\b\d+\.\d+\b/g) || []).filter(n => n !== '0.90' && n !== '1.10');
          return nums.length ? nums[0] : '';
        }

        pageLines.forEach(ln => {
          if(/hbs\s*ag/i.test(ln) && !/Not Detected/i.test(ln) || (/hbs\s*ag/i.test(ln) && /(Non-Reactive|Equivocal|Reactive)/i.test(ln))){
            sel.HBs = true;
            const v = extractResultFromLine(ln, false);
            if(v) val.HBs = v;
          }else if(/hcv\s*ab/i.test(ln)){
            sel.HCV = true;
            const v = extractResultFromLine(ln, false);
            if(v) val.HCV = v;
          }else if(/hiv\s*1&2|hiv\s*1/i.test(ln)){
            sel.HIV = true;
            const v = extractResultFromLine(ln, false);
            if(v) val.HIV = v;
          }else if(/\bvdrl\b/i.test(ln)){
            sel.VDRL = true;
            val.VDRL = extractResultFromLine(ln, true);
          }else if(/hcv\s*[-–]?\s*(pcr|rna)/i.test(ln)){
            sel.HCVPCR = true;
            if(/not\s*detected|undetected|negative/i.test(ln)) val.HCVPCR = 'Not Detected';
            else{
              const pm = ln.match(/Detected\s+([^\s]+(?:\s*IU\/mL)?)/i);
              val.HCVPCR = pm ? pm[1].trim() : 'Detected';
            }
          }else if(/west\s*nile\s*virus|wnv.*igm/i.test(ln) && /(Non-Reactive|Equivocal|Reactive|\d+\.\d+)/i.test(ln)){
            sel.WNV = true;
            const v = extractResultFromLine(ln, false);
            if(v) val.WNV = v;
          }
        });

        if(!Object.values(sel).some(Boolean)) continue;

        BC_TESTS.forEach(t => {
          if(sel[t.k] && val[t.k]){
            const r = bcInterpret(t.k, val[t.k]);
            if(r && r.kind !== 'neg') resFlags.push(`${t.k}:${r.label}`);
          }
        });

        const caseObj = {
          code,
          age: age || '30',
          labRef: labRef || `LAB-${dateInfo.dateKey.slice(0,4)}-${bcPad4(1800 + p)}`,
          sel,
          val,
          flagged: resFlags.length > 0,
          flags: resFlags,
          completed: true
        };

        if(!byDateKey.has(dateInfo.dateKey)){
          byDateKey.set(dateInfo.dateKey, { dateInfo, cases: [] });
        }
        const bucket = byDateKey.get(dateInfo.dateKey);
        if(!bucket.cases.some(x => x.code === code)){
          bucket.cases.push(caseObj);
          totalParsed++;
        }
      }

      return { groups: Array.from(byDateKey.values()), totalParsed };
    }

    async function handleHistoricalPdfUpload(files){
      if(!files || !files.length) return;
      const markPaid = !!document.getElementById('bcHistMarkPaid')?.checked;
      const stEl = document.getElementById('bcHistStatus');
      const setHistStatus = (kind, msg) => {
        if(!stEl) return;
        stEl.className = 'bc-import-status ' + kind;
        stEl.innerHTML = msg;
      };

      try{
        setHistStatus('loading', `<span>⏳ جاري قراءة ${files.length} ملف PDF واستخراج الحالات والنتائج...</span>`);
        let grandCases = 0, grandDays = 0, grandMoney = 0;

        for(const file of Array.from(files)){
          const res = await parseHistoricalBlockchainReportsPdf(file);
          for(const grp of res.groups){
            const dInfo = grp.dateInfo;
            const yr = dInfo.dateKey.slice(0, 4);
            let existing = bcStore.batches.find(b => (b.dateKey || bcParseDateParts(b.date).dateKey) === dInfo.dateKey);
            if(existing){
              const byCode = new Map();
              (existing.cases || []).forEach((ec, idx) => byCode.set(String(ec.code).trim(), idx));
              grp.cases.forEach(nc => {
                if(byCode.has(nc.code)) existing.cases[byCode.get(nc.code)] = nc;
                else existing.cases.push(nc);
              });
            }else{
              const firstRefMatch = (grp.cases[0]?.labRef || '').match(/(\d+)$/);
              existing = {
                id: 'BC-' + dInfo.dateKey + '-' + Date.now() + '-' + Math.floor(Math.random()*999),
                createdAt: new Date().toISOString(),
                dateKey: dInfo.dateKey,
                date: dInfo.reportDate,
                dateAr: dInfo.dateAr,
                dateEn: dInfo.dateEn,
                ref0: firstRefMatch ? parseInt(firstRefMatch[1], 10) : 1800,
                note: `أرشيف مستورد (${file.name})`,
                cases: grp.cases
              };
              bcStore.batches.unshift(existing);
            }

            // Auto-create/update Financial Claim with chosen Paid/Unpaid status
            const st = bcCalcClaimStats(existing.cases, bcStore.prices);
            const claimObj = {
              id: 'CLM-' + dInfo.dateKey,
              createdAt: new Date().toISOString(),
              dateKey: dInfo.dateKey,
              ref: dInfo.claimRef,
              dateAr: dInfo.dateAr,
              dateEn: dInfo.dateEn,
              prices: Object.assign({}, bcStore.prices),
              cases: JSON.parse(JSON.stringify(existing.cases)),
              grandTotal: st.grandTotal,
              paid: markPaid,
              paidAt: markPaid ? todayFormatted() : ''
            };
            const exIdx = bcStore.claims.findIndex(x => x.ref === claimObj.ref || x.dateKey === claimObj.dateKey);
            if(exIdx >= 0) bcStore.claims[exIdx] = claimObj;
            else bcStore.claims.unshift(claimObj);

            grandCases += grp.cases.length;
            grandDays++;
            grandMoney += st.grandTotal;
          }
        }

        bcStore.batches.sort((a, b) => (b.dateKey || '').localeCompare(a.dateKey || ''));
        bcSave();
        bcRenderAll();
        bcRenderArchive();
        bcUpdateProgressAndHero();

        if(!grandCases){
          setHistStatus('err', '<span>⚠️ لم يتم العثور على تقارير Blockchain صالحة داخل الملف المرفوع. تأكد أن الملف بصيغة تقارير Blockchain.</span>');
          return;
        }
        setHistStatus('ok',
          `<div>✅ تم استيراد وحفظ <b>${grandCases} حالة قديمة</b> (${grandDays} يوم) في الأرشيف، وإضافة المطالبة المالية (<b>${grandMoney.toLocaleString('en-US')} ج.م</b> — ${markPaid ? '✅ تم السداد' : '⏳ غير مسددة'}) وحسابها في الإحصائيات والأرباح!</div>`
        );
        if(typeof toast === 'function') toast(`✅ تم استيراد ${grandCases} حالة قديمة وحسابها في الأرشيف والإحصائيات`, 'ok');
      }catch(err){
        setHistStatus('err', `<span>❌ خطأ أثناء قراءة التقارير القديمة: ${bcEsc(err && err.message ? err.message : String(err))}</span>`);
      }
    }

    const bcHistInput = document.getElementById('bcHistFile');
    document.getElementById('bcBtnHistPick')?.addEventListener('click', () => bcHistInput?.click());
    bcHistInput?.addEventListener('change', e => {
      if(e.target.files && e.target.files.length) handleHistoricalPdfUpload(e.target.files);
      e.target.value = '';
    });
    const bcHistDrop = document.getElementById('bcHistDrop');
    bcHistDrop?.addEventListener('dragover', e => { e.preventDefault(); bcHistDrop.classList.add('dragover'); });
    bcHistDrop?.addEventListener('dragleave', () => bcHistDrop.classList.remove('dragover'));
    bcHistDrop?.addEventListener('drop', e => {
      e.preventDefault();
      bcHistDrop.classList.remove('dragover');
      if(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length){
        handleHistoricalPdfUpload(e.dataTransfer.files);
      }
    });


    /* ---------- Blockchain Isolated Firebase Cloud Sync (Push & Pull) ---------- */
    function bcGetFirestoreDocUrl(){
      return 'https://firestore.googleapis.com/v1/projects/aahl-lab/databases/(default)/documents/lis_labs/aahl-lab-v1/lab_to_lab/blockchain';
    }

    function bcComputePortalUrl(){
      try{
        const loc = window.location;
        if(loc.protocol === 'http:' || loc.protocol === 'https:'){
          const base = loc.href.replace(/\/[^\/]*$/, '/');
          return base + 'b.html';
        }
      }catch(e){}
      return 'https://chema7med22-dev.github.io/Masar/b';
    }

    function bcCaseFilledCount(c){
      if(!c || !c.val) return 0;
      let n = 0;
      BC_TESTS.forEach(t => {
        if((!c.sel || c.sel[t.k]) && c.val[t.k] !== undefined && String(c.val[t.k]).trim() !== '') n++;
      });
      return n;
    }

    function bcBatchFilledCount(b){
      return ((b && Array.isArray(b.cases)) ? b.cases : []).reduce((acc, c) => acc + bcCaseFilledCount(c), 0);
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
        if(out.sel[t.k] && out.val[t.k]){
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

    function bcReconcileLocalBatchesAndClaims(){
      let changed = false;
      // 1. Deduplicate local batches by canonical dateKey (merging all cases without losing results)
      if(Array.isArray(bcStore.batches) && bcStore.batches.length > 1){
        const byDk = new Map();
        const deduped = [];
        bcStore.batches.forEach(b => {
          if(!b) return;
          const dInfo = bcParseDateParts(b.dateKey || b.date || b.dateAr);
          const dk = b.dateKey || dInfo.dateKey;
          if(dk && !b.dateKey){ b.dateKey = dk; changed = true; }
          if(dk && byDk.has(dk)){
            const target = byDk.get(dk);
            const preferB = bcBatchFilledCount(b) > bcBatchFilledCount(target);
            const merged = bcMergeCaseArrays(target.cases || [], b.cases || [], preferB);
            target.cases = merged.cases;
            target.completedCount = target.cases.filter(c => bcCaseStatus(c).done).length;
            if(!target.dateAr && b.dateAr) target.dateAr = b.dateAr;
            if(!target.dateEn && b.dateEn) target.dateEn = b.dateEn;
            changed = true;
          }else{
            if(dk) byDk.set(dk, b);
            deduped.push(b);
          }
        });
        if(deduped.length !== bcStore.batches.length){
          bcStore.batches = deduped;
          changed = true;
        }
      }

      // 2. Build a lookup of all completed cases by patient code (heals cases saved under a different date string)
      const filledByCode = new Map();
      const registerFilled = (arr) => {
        (arr || []).forEach(c => {
          if(!c) return;
          const code = String(c.code || '').trim().toLowerCase();
          if(!code) return;
          const cnt = bcCaseFilledCount(c);
          if(cnt <= 0) return;
          const prev = filledByCode.get(code);
          if(!prev || cnt > bcCaseFilledCount(prev)) filledByCode.set(code, c);
        });
      };
      (bcStore.batches || []).forEach(b => registerFilled(b.cases));
      (bcStore.claims  || []).forEach(cl => registerFilled(cl.cases));

      const healEmptyFromCodeMap = (arr) => {
        let healed = false;
        (arr || []).forEach((c, idx) => {
          if(!c || bcCaseFilledCount(c) > 0) return;
          const code = String(c.code || '').trim().toLowerCase();
          if(!code || !filledByCode.has(code)) return;
          const m = bcMergeCaseRecord(c, filledByCode.get(code), false);
          if(m.changed){
            arr[idx] = m.record;
            healed = true;
          }
        });
        return healed;
      };

      (bcStore.batches || []).forEach(b => {
        const dInfo = bcParseDateParts(b.dateKey || b.date || b.dateAr);
        if(!b.dateKey && dInfo.dateKey){ b.dateKey = dInfo.dateKey; changed = true; }
        if(healEmptyFromCodeMap(b.cases)){
          b.completedCount = (b.cases || []).filter(c => bcCaseStatus(c).done).length;
          changed = true;
        }
        const linked = bcFindLinkedClaimForDateKey(b.dateKey, dInfo.claimRef);
        if(linked && Array.isArray(linked.cases) && linked.cases.length){
          const mBatch = bcMergeCaseArrays(b.cases || [], linked.cases, false);
          if(mBatch.changed){
            b.cases = mBatch.cases;
            b.completedCount = b.cases.filter(c => bcCaseStatus(c).done).length;
            changed = true;
          }
          const mClaim = bcMergeCaseArrays(linked.cases, b.cases || [], true);
          if(mClaim.changed){
            linked.cases = mClaim.cases;
            changed = true;
          }
        }
      });
      const batchDateKeys = new Set((bcStore.batches || []).map(b => b.dateKey || bcParseDateParts(b.date || b.dateAr).dateKey).filter(Boolean));
      (bcStore.claims || []).forEach(cl => {
        if(healEmptyFromCodeMap(cl.cases)) changed = true;
        const dk = bcCanonicalClaimDateKey(cl);
        if(dk && !batchDateKeys.has(dk) && Array.isArray(cl.cases) && cl.cases.length){
          const dInfo = bcParseDateParts(dk || cl.dateEn || cl.dateAr);
          bcStore.batches.push({
            id: 'BC-' + dk + '-sync',
            createdAt: cl.createdAt || new Date().toISOString(),
            updatedAt: cl.updatedAt || cl.createdAt || new Date().toISOString(),
            dateKey: dk,
            date: dInfo.reportDate,
            dateAr: cl.dateAr || dInfo.dateAr,
            dateEn: cl.dateEn || dInfo.dateEn,
            ref0: 1827,
            note: cl.ref || '',
            cases: JSON.parse(JSON.stringify(cl.cases)),
            completedCount: cl.cases.filter(c => bcCaseStatus(c).done).length
          });
          batchDateKeys.add(dk);
          changed = true;
        }
      });
      if(Array.isArray(bcStore.batches)){
        bcStore.batches.sort((a, b) => String(b.dateKey || bcParseDateParts(b.date || b.dateAr).dateKey || '').localeCompare(String(a.dateKey || bcParseDateParts(a.date || a.dateAr).dateKey || '')));
      }
      if(Array.isArray(bcStore.claims)){
        bcStore.claims.sort((a, b) => String(bcCanonicalClaimDateKey(b) || '').localeCompare(String(bcCanonicalClaimDateKey(a) || '')));
      }
      return changed;
    }

    function bcMergeCloudPayload(cloudBatches, cloudClaims, opts){
      const preferCloud = !!(opts && opts.preferCloud);
      let changed = false;
      const cBatches = Array.isArray(cloudBatches) ? cloudBatches : [];
      const cClaims  = Array.isArray(cloudClaims)  ? cloudClaims  : [];

      if(!Array.isArray(bcStore.batches)) bcStore.batches = [];
      if(!Array.isArray(bcStore.claims))  bcStore.claims  = [];

      // 1. Deep-merge cloud batches into local batches by canonical dateKey
      const localBatchByDk = new Map();
      bcStore.batches.forEach((b, idx) => {
        const dk = b.dateKey || bcParseDateParts(b.date || b.dateAr).dateKey;
        if(dk){
          if(!b.dateKey) b.dateKey = dk;
          localBatchByDk.set(dk, idx);
        }
      });

      cBatches.forEach(cb => {
        if(!cb) return;
        const dInfo = bcParseDateParts(cb.dateKey || cb.date || cb.dateAr);
        const dk = cb.dateKey || dInfo.dateKey;
        if(!dk) return;
        if(!localBatchByDk.has(dk)){
          const copy = JSON.parse(JSON.stringify(cb));
          copy.dateKey = dk;
          bcStore.batches.push(copy);
          localBatchByDk.set(dk, bcStore.batches.length - 1);
          changed = true;
        }else{
          const lb = bcStore.batches[localBatchByDk.get(dk)];
          const cTs = Date.parse(cb.updatedAt || cb.createdAt || '') || 0;
          const lTs = Date.parse(lb.updatedAt || lb.createdAt || '') || 0;
          const cloudWins = preferCloud || bcBatchFilledCount(cb) > bcBatchFilledCount(lb) || cTs > lTs;
          const merged = bcMergeCaseArrays(lb.cases || [], cb.cases || [], cloudWins);
          if(merged.changed){
            lb.cases = merged.cases;
            lb.completedCount = lb.cases.filter(c => bcCaseStatus(c).done).length;
            if(cTs > lTs && cb.updatedAt) lb.updatedAt = cb.updatedAt;
            changed = true;
          }
          if(!lb.dateAr && (cb.dateAr || dInfo.dateAr)){ lb.dateAr = cb.dateAr || dInfo.dateAr; changed = true; }
          if(!lb.dateEn && (cb.dateEn || dInfo.dateEn)){ lb.dateEn = cb.dateEn || dInfo.dateEn; changed = true; }
        }
      });

      // 2. Deep-merge cloud claims into local claims (preserving paid status & completed cases)
      const localClaimByKey = new Map();
      bcStore.claims.forEach((cl, idx) => {
        const dk = bcCanonicalClaimDateKey(cl);
        const k = dk || String(cl.ref || cl.id || '').trim().toUpperCase();
        if(k) localClaimByKey.set(k, idx);
      });

      cClaims.forEach(cc => {
        if(!cc) return;
        const dk = bcCanonicalClaimDateKey(cc);
        const k = dk || String(cc.ref || cc.id || '').trim().toUpperCase();
        if(!k) return;
        if(!localClaimByKey.has(k)){
          const copy = JSON.parse(JSON.stringify(cc));
          if(dk && !copy.dateKey) copy.dateKey = dk;
          bcStore.claims.push(copy);
          localClaimByKey.set(k, bcStore.claims.length - 1);
          changed = true;
        }else{
          const lc = bcStore.claims[localClaimByKey.get(k)];
          if(cc.paid && !lc.paid){
            lc.paid = true;
            lc.paidAt = cc.paidAt || lc.paidAt || '';
            changed = true;
          }
          if(Array.isArray(cc.cases) && cc.cases.length){
            const cTs = Date.parse(cc.updatedAt || cc.createdAt || '') || 0;
            const lTs = Date.parse(lc.updatedAt || lc.createdAt || '') || 0;
            const merged = bcMergeCaseArrays(lc.cases || [], cc.cases, preferCloud || cTs > lTs);
            if(merged.changed){
              lc.cases = merged.cases;
              changed = true;
            }
          }
          if(Number(cc.grandTotal || 0) > 0 && !Number(lc.grandTotal || 0)){
            lc.grandTotal = Number(cc.grandTotal);
            changed = true;
          }
        }
      });

      if(bcDeduplicateClaims()) changed = true;
      if(bcReconcileLocalBatchesAndClaims()) changed = true;

      // 3. Also fill empty cells in active draft if its dateKey now has completed results from cloud
      if(bcStore.draft && bcStore.draft.date && Array.isArray(bcStore.draft.cases) && bcStore.draft.cases.length){
        const draftDk = bcParseDateParts(bcStore.draft.date).dateKey;
        const matchB = bcStore.batches.find(b => (b.dateKey || bcParseDateParts(b.date || b.dateAr).dateKey) === draftDk);
        if(matchB && Array.isArray(matchB.cases) && matchB.cases.length){
          const mDraft = bcMergeCaseArrays(bcStore.draft.cases, matchB.cases, false);
          if(mDraft.changed){
            bcStore.draft.cases = mDraft.cases;
            changed = true;
          }
        }
      }

      return changed;
    }

    async function bcPushToFirebase(silent){
      const statusEl = document.getElementById('bcPortalSyncStatus');
      const pushBtn = document.getElementById('bcBtnCloudPush');
      if(pushBtn) pushBtn.textContent = '⏳ جاري المزامنة...';
      if(statusEl) statusEl.textContent = '⏳ جاري دمج ونشر نتائج ومطالبات Blockchain إلى Firebase...';

      // READ-MERGE-WRITE PROTECTION: Fetch latest cloud doc first so this device NEVER overwrites
      // completed results entered on another device (e.g. phone vs laptop)!
      try{
        const preRes = await fetch(bcGetFirestoreDocUrl() + '?t=' + Date.now(), { cache: 'no-store' });
        if(preRes.ok){
          const preDoc = await preRes.json();
          const preRaw = preDoc && preDoc.fields && preDoc.fields.dataJson && preDoc.fields.dataJson.stringValue;
          if(preRaw){
            const preParsed = JSON.parse(preRaw);
            const preChanged = bcMergeCloudPayload(
              Array.isArray(preParsed.batches) ? preParsed.batches : [],
              Array.isArray(preParsed.claims) ? preParsed.claims : [],
              { preferCloud: false }
            );
            if(preChanged){
              bcSave(true);
              if(typeof bcRenderQuickBatchSelect === 'function') bcRenderQuickBatchSelect();
            }
          }
        }
      }catch(_preErr){}

      bcReconcileLocalBatchesAndClaims();

      // STRICT PRIVACY: Only publish batches (results), claims (with paid status), and portalPin.
      // NEVER publish internal lab economics (400 EGP cost / 400 EGP net profit)!
      // Merge active working grid (draft) with archived batches AND keep local bcStore.batches in sync!
      const mergedBatches = JSON.parse(JSON.stringify(bcStore.batches || []));
      const draftCases = (bcStore.draft && Array.isArray(bcStore.draft.cases) ? bcStore.draft.cases : [])
        .filter(c => c && String(c.code || '').trim() !== '');
      let localSyncedFromDraft = false;
      if(draftCases.length){
        const dInfo = bcParseDateParts((bcStore.draft && bcStore.draft.date) || '');
        const existingIdx = mergedBatches.findIndex(b => (b.dateKey || bcParseDateParts(b.date || b.dateAr).dateKey) === dInfo.dateKey);
        if(existingIdx >= 0){
          const target = mergedBatches[existingIdx];
          const merged = bcMergeCaseArrays(target.cases || [], draftCases, true);
          target.cases = merged.cases;
          target.completedCount = target.cases.filter(c => bcCaseStatus(c).done).length;
          target.updatedAt = new Date().toISOString();
          if(merged.changed && bcStore.batches[existingIdx]){
            bcStore.batches[existingIdx].cases = JSON.parse(JSON.stringify(target.cases));
            bcStore.batches[existingIdx].completedCount = target.completedCount;
            bcStore.batches[existingIdx].updatedAt = target.updatedAt;
            localSyncedFromDraft = true;
          }
        }else{
          const newBatch = {
            id: 'bc_live_' + dInfo.dateKey,
            dateKey: dInfo.dateKey,
            date: dInfo.reportDate || (bcStore.draft && bcStore.draft.date) || dInfo.dateKey,
            dateAr: dInfo.dateAr,
            dateEn: dInfo.dateEn,
            ref0: Number(bcStore.draft && bcStore.draft.ref0) || 1827,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            cases: JSON.parse(JSON.stringify(draftCases))
          };
          mergedBatches.unshift(newBatch);
          bcStore.batches.unshift(JSON.parse(JSON.stringify(newBatch)));
          localSyncedFromDraft = true;
        }
      }
      if(localSyncedFromDraft){
        bcReconcileLocalBatchesAndClaims();
        bcSave(true);
        if(typeof bcRenderQuickBatchSelect === 'function') bcRenderQuickBatchSelect();
      }

      const rawPin = String(bcStore.portalPin || '2026').trim();
      const pinHash = (window.AAHLAuth && typeof window.AAHLAuth.hashPortalPin === 'function')
        ? await window.AAHLAuth.hashPortalPin(rawPin, 'blockchain')
        : '';
      const publicPayload = {
        updatedAt: new Date().toISOString(),
        partner: 'Blockchain Medical Laboratory',
        portalPinHash: pinHash,
        batches: mergedBatches,
        claims: bcStore.claims || []
      };

      // IRONCLAD PROTECTION: Never allow an empty browser / new domain / new GitHub org to wipe cloud data!
      if(publicPayload.batches.length === 0 && publicPayload.claims.length === 0){
        if(pushBtn) pushBtn.textContent = '☁️ مزامنة البوابة';
        if(statusEl) statusEl.innerHTML = `<span style="color:#fbbf24">🛡️ تم إيقاف النشر التلقائي لحماية بيانات السحابة من المسح (بياناتك المحلية فارغة حالياً — اضغط «استرجاع من السحابة» لتحميلها).</span>`;
        if(!silent && typeof toast === 'function') toast('🛡️ لا يمكن نشر بيانات فارغة فوق السحابة — اضغط «استرجاع من السحابة» أولاً', 'warn');
        return;
      }

      const body = {
        fields: {
          updatedAt: { stringValue: publicPayload.updatedAt },
          portalPinHash: { stringValue: pinHash },
          dataJson:  { stringValue: JSON.stringify(publicPayload) }
        }
      };

      const bcSummarizeCompletion = (arr) => {
        let totalCases = 0, doneCases = 0;
        const pendingDays = [];
        (arr || []).forEach(b => {
          const cs = Array.isArray(b.cases) ? b.cases : [];
          const d = cs.filter(c => bcCaseStatus(c).done).length;
          totalCases += cs.length;
          doneCases += d;
          if(d < cs.length) pendingDays.push(`${b.dateAr || b.date || b.dateKey} (${d}/${cs.length})`);
        });
        return { days: (arr || []).length, totalCases, doneCases, pendingDays };
      };

      try{
        const res = await fetch(bcGetFirestoreDocUrl(), {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        if(!res.ok){
          const errBody = await res.text().catch(() => '');
          throw new Error('HTTP ' + res.status + (errBody ? ' — ' + errBody.slice(0, 80) : ''));
        }
        const sum = bcSummarizeCompletion(mergedBatches);
        if(pushBtn) pushBtn.textContent = '☁️ تم النشر ✓';
        setTimeout(() => { if(pushBtn) pushBtn.textContent = '☁️ مزامنة البوابة'; }, 2500);
        if(statusEl) statusEl.innerHTML = `<span style="color:#4ade80">✅ تم النشر بنجاح (${new Date().toLocaleTimeString('ar-EG')}): ${sum.days} يوم · ${sum.doneCases}/${sum.totalCases} حالة مكتملة.</span>`;
        if(!silent && typeof toast === 'function'){
          toast(`☁️ تم رفع ${sum.days} يوم (${sum.doneCases}/${sum.totalCases} مكتملة ✅) إلى السحابة بنجاح`, 'ok');
        }
      }catch(err){
        if(pushBtn) pushBtn.textContent = '☁️ مزامنة البوابة';
        if(statusEl) statusEl.innerHTML = `<span style="color:#fca5a5">⚠️ تعذّرت المزامنة (${bcEsc(err.message)}). تأكد من الإنترنت وقواعد Firestore Rules لمشروع aahl-lab.</span>`;
        if(!silent && typeof toast === 'function') toast('⚠️ فشل رفع بلوكتشين للسحابة: ' + (err && err.message ? err.message : 'تحقق من الإنترنت'), 'err');
      }
    }

    let _bcLastSilentPullTs = 0;
    async function bcPullFromFirebase(silent){
      const statusEl = document.getElementById('bcPortalSyncStatus');
      const pullBtn = document.getElementById('bcBtnCloudPull');
      if(silent){
        const now = Date.now();
        if(now - _bcLastSilentPullTs < 25000) return;
        _bcLastSilentPullTs = now;
      }else{
        if(pullBtn) pullBtn.textContent = '⏳ جاري السحب...';
        if(statusEl) statusEl.textContent = '⏳ جاري استرجاع بيانات Blockchain من Firebase...';
      }
      try{
        const res = await fetch(bcGetFirestoreDocUrl() + '?t=' + Date.now(), { cache: 'no-store' });
        if(!res.ok) throw new Error('HTTP ' + res.status);
        const doc = await res.json();
        const raw = doc && doc.fields && doc.fields.dataJson && doc.fields.dataJson.stringValue;
        if(!raw) throw new Error('لا توجد بيانات منشورة بعد');
        const parsed = JSON.parse(raw);
        const cloudBatches = Array.isArray(parsed.batches) ? parsed.batches : [];
        const cloudClaims  = Array.isArray(parsed.claims)  ? parsed.claims  : [];
        const beforeDone = (bcStore.batches || []).reduce((acc, b) => acc + (b.cases || []).filter(c => bcCaseStatus(c).done).length, 0);
        const changed = bcMergeCloudPayload(cloudBatches, cloudClaims, { preferCloud: !silent });
        if(parsed.portalPin && !bcStore.portalPin) bcStore.portalPin = parsed.portalPin;
        if(changed || !silent){
          bcSave(true);
          bcRenderAll();
          bcUpdateProgressAndHero();
        }
        const afterDone = (bcStore.batches || []).reduce((acc, b) => acc + (b.cases || []).filter(c => bcCaseStatus(c).done).length, 0);
        const totalCases = (bcStore.batches || []).reduce((acc, b) => acc + (b.cases || []).length, 0);
        const pendingDays = (bcStore.batches || []).filter(b => (b.cases || []).some(c => !bcCaseStatus(c).done)).map(b => {
          const d = (b.cases || []).filter(c => bcCaseStatus(c).done).length;
          return `${b.dateAr || b.date} (${d}/${(b.cases || []).length})`;
        });
        if(!silent){
          if(pullBtn) pullBtn.textContent = '⬇️ تم السحب ✓';
          setTimeout(() => { if(pullBtn) pullBtn.textContent = '⬇️ سحب من السحابة'; }, 2500);
          const diffTxt = afterDone > beforeDone ? ` (+${afterDone - beforeDone} حالة جديدة مكتملة!)` : '';
          const pendTxt = pendingDays.length ? ` · ناقص في السحابة: ${pendingDays.slice(0, 3).join('، ')}` : ' · الكل مكتمل ✅';
          if(statusEl) statusEl.innerHTML = `<span style="color:#4ade80">✅ تم السحب: ${bcStore.batches.length} يوم · ${afterDone}/${totalCases} مكتملة${diffTxt}${bcEsc(pendTxt)}</span>`;
          if(typeof toast === 'function'){
            toast(`⬇️ السحابة: ${bcStore.batches.length} يوم · ${afterDone}/${totalCases} مكتملة${diffTxt}${pendTxt}`, afterDone > beforeDone || !pendingDays.length ? 'ok' : '');
          }
        }
      }catch(err){
        if(!silent){
          if(pullBtn) pullBtn.textContent = '⬇️ سحب من السحابة';
          if(statusEl) statusEl.innerHTML = `<span style="color:#fca5a5">⚠️ لم يتم الاسترجاع: ${bcEsc(err.message)}</span>`;
          if(typeof toast === 'function') toast('⚠️ فشل السحب من السحابة: ' + (err && err.message ? err.message : ''), 'err');
        }
      }
    }

    window.__aahlSyncBlockchain = async function(silent){
      await bcPushToFirebase(!!silent);
      await bcPullFromFirebase(true);
    };

    document.getElementById('bcBtnCloudPush')?.addEventListener('click', () => bcPushToFirebase(false));
    document.getElementById('bcBtnCloudPull')?.addEventListener('click', () => bcPullFromFirebase(false));
    document.getElementById('bcBtnPortalModal')?.addEventListener('click', () => {
      const m = document.getElementById('bcPortalModal');
      if(!m) return;
      document.getElementById('bcPortalUrlOut').value = bcComputePortalUrl();
      document.getElementById('bcPortalPinInput').value = bcStore.portalPin || '2026';
      m.style.display = 'flex';
    });
    document.addEventListener('click', e => {
      if(e.target.closest('#bcPortalClose') || e.target.id === 'bcPortalModal'){
        const m = document.getElementById('bcPortalModal');
        if(m) m.style.display = 'none';
      }else if(e.target.closest('#bcBtnCopyPortalUrl')){
        const inp = document.getElementById('bcPortalUrlOut');
        if(inp){
          inp.select();
          try{ navigator.clipboard.writeText(inp.value); }catch(ex){ document.execCommand('copy'); }
          if(typeof toast === 'function') toast('📋 تم نسخ اللينك المختصر لبوابة Blockchain', 'ok');
        }
      }else if(e.target.closest('#bcBtnPushNow')){
        const pinIn = document.getElementById('bcPortalPinInput');
        if(pinIn && pinIn.value.trim()) bcStore.portalPin = pinIn.value.trim();
        bcSave();
        bcPushToFirebase(false);
      }else if(e.target.closest('#bcBtnPullNow')){
        bcPullFromFirebase(false);
      }
    });


    // Excel-like Enter / Shift+Enter navigation inside Main LIS Result Entry Bench
    document.addEventListener('keydown', e => {
      if(e.key !== 'Enter') return;
      const bench = document.getElementById('view-bench');
      if(!bench || !bench.contains(e.target)) return;
      const cur = e.target.closest('.res-input');
      if(!cur) return;
      e.preventDefault();
      const all = Array.from(bench.querySelectorAll('.res-input')).filter(el => !el.disabled && !el.readOnly && el.offsetParent !== null);
      const idx = all.indexOf(cur);
      if(idx === -1) return;
      const next = all[e.shiftKey ? idx - 1 : idx + 1];
      if(next){
        next.focus();
        if(typeof next.select === 'function') next.select();
      }
    });

    /* ==================== ELRAHMA LAB-TO-LAB LIVE LINK ==================== */
    function isElrahmaVisit(v){
      if(!v) return false;
      const partners = (state && Array.isArray(state.partners)) ? state.partners : [];
      const pObj = v.partnerId ? partners.find(p => p.id === v.partnerId) : null;
      const pName = (pObj && pObj.name) || v.partnerName || '';
      const pat = v.patientId ? getPatient(v.patientId) : null;
      const patName = (pat && pat.name) || '';
      const blob = `${pName} ${v.refDoc || ''} ${v.notes || ''} ${v.partnerId || ''} ${patName}`;
      return /رحم|rahma/i.test(blob);
    }

    function getElrahmaVisitsFiltered(){
      const q = (document.getElementById('rhSearch')?.value || '').trim().toLowerCase();
      const mo = (document.getElementById('rhMonth')?.value || '').trim();
      const st = (document.getElementById('rhStatus')?.value || 'all');
      const map = getCatalogMap();
      return ((typeof state !== 'undefined' ? state : window.state)?.visits || [])
        .filter(isElrahmaVisit)
        .filter(v => {
          if(mo && !(v.date || v.createdAt || '').slice(0, 7).startsWith(mo)) return false;
          const isDone = (v.status === 'approved' || v.status === 'verified' || v.status === 'completed' || v.status === 'printed');
          if(st === 'completed' && !isDone) return false;
          if(st === 'pending' && isDone) return false;
          if(!q) return true;
          const pat = getPatient(v.patientId);
          const testsStr = (collapseCbcTestDisplay(v.tests, map, { useName: true }) + ' ' + (v.tests || []).map(c => (map[c] && map[c].name) || c).join(' ')).toLowerCase();
          return (pat && (pat.name || '').toLowerCase().includes(q))
            || (v.id || '').toLowerCase().includes(q)
            || testsStr.includes(q);
        })
        .sort((a, b) => String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || '')));
    }

    window.rhRefreshLab2Lab = function(){ try{ rhRenderVisits(); if(typeof rhScheduleAutoSync==='function') rhScheduleAutoSync(); }catch(_){} };
    function rhRenderVisits(){
      const wrap = document.getElementById('rhVisitsWrap');
      const kpiRow = document.getElementById('rhKpiRow');
      if(!wrap) return;
      const list = getElrahmaVisitsFiltered();
      const map = getCatalogMap();
      let doneCnt = 0, pendCnt = 0, totalAmt = 0;
      list.forEach(v => {
        const isDone = (v.status === 'approved' || v.status === 'verified' || v.status === 'completed' || v.status === 'printed');
        if(isDone) doneCnt++; else pendCnt++;
        totalAmt += Number(v.net ?? v.netTotal ?? v.total ?? 0);
      });
      if(kpiRow){
        kpiRow.innerHTML =
          `<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px"><div style="font-size:11.5px;color:#94a3b8;font-weight:700">إجمالي حالات الرحمة</div><div style="font-size:22px;font-weight:900;color:#2dd4bf">${list.length}</div></div>` +
          `<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px"><div style="font-size:11.5px;color:#94a3b8;font-weight:700">حالات مكتملة</div><div style="font-size:22px;font-weight:900;color:#4ade80">${doneCnt}</div></div>` +
          `<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px"><div style="font-size:11.5px;color:#94a3b8;font-weight:700">قيد الانتظار</div><div style="font-size:22px;font-weight:900;color:#fbbf24">${pendCnt}</div></div>` +
          `<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px"><div style="font-size:11.5px;color:#94a3b8;font-weight:700">إجمالي المطالبة (ج.م)</div><div style="font-size:22px;font-weight:900;color:#f8fafc">${totalAmt.toLocaleString('en-US')}</div></div>`;
      }
      if(!list.length){
        wrap.innerHTML = '<div style="text-align:center;padding:28px;color:#94a3b8;border:1px dashed #334155;border-radius:12px">لا توجد زيارات مسجلة باسم «الرحمة» تطابق البحث حالياً.<br><small>عند تسجيل زيارة جديدة واختيار شريك «الرحمة» ستظهر هنا تلقائياً.</small></div>';
        return;
      }
      wrap.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:12.5px">
        <thead><tr style="background:#0f172a;color:#94a3b8">
          <th style="padding:9px;text-align:right;border-bottom:1px solid #1e293b">التاريخ</th>
          <th style="padding:9px;text-align:right;border-bottom:1px solid #1e293b">المريض</th>
          <th style="padding:9px;text-align:right;border-bottom:1px solid #1e293b">التحاليل</th>
          <th style="padding:9px;text-align:center;border-bottom:1px solid #1e293b">الحالة</th>
          <th style="padding:9px;text-align:center;border-bottom:1px solid #1e293b">القيمة (ج.م)</th>
          <th style="padding:9px;text-align:center;border-bottom:1px solid #1e293b">إجراءات</th>
        </tr></thead>
        <tbody>${list.map(v => {
          const pat = getPatient(v.patientId);
          const dStr = (v.date || (v.createdAt || '').slice(0, 10));
          const tests = collapseCbcTestDisplay(v.tests, map, { useName: true, sep: '، ' });
          const isDone = (v.status === 'approved' || v.status === 'verified' || v.status === 'completed' || v.status === 'printed');
          const amt = Number(v.net ?? v.netTotal ?? v.total ?? 0);
          return `<tr style="border-bottom:1px solid #1e293b">
            <td style="padding:9px;color:#cbd5e1;white-space:nowrap">${bcEsc(dStr)}</td>
            <td style="padding:9px;font-weight:800;color:#f8fafc">${bcEsc(pat ? pat.name : v.patientId)}<div style="font-size:11px;color:#64748b">${bcEsc(v.id)}</div></td>
            <td style="padding:9px;color:#cbd5e1;max-width:300px">${bcEsc(tests)}</td>
            <td style="padding:9px;text-align:center"><span style="padding:3px 9px;border-radius:99px;font-size:11px;font-weight:800;background:${isDone?'rgba(34,197,94,.16)':'rgba(251,191,36,.16)'};color:${isDone?'#4ade80':'#fbbf24'}">${isDone?'✅ مكتملة':'⏳ قيد الانتظار'}</span></td>
            <td style="padding:9px;text-align:center;font-weight:800;color:#2dd4bf">${amt.toLocaleString('en-US')}</td>
            <td style="padding:9px;text-align:center;white-space:nowrap">
              <button type="button" class="bc-btn teal mini" data-rh-bench="${bcEsc(v.id)}">🧪 نتائج</button>
              <button type="button" class="bc-btn sec mini" data-rh-rep="${bcEsc(v.id)}">📄 تقرير</button>
            </td>
          </tr>`;
        }).join('')}</tbody></table>`;
    }

    document.getElementById('rhSearch')?.addEventListener('input', rhRenderVisits);
    document.getElementById('rhMonth')?.addEventListener('change', rhRenderVisits);
    document.getElementById('rhStatus')?.addEventListener('change', rhRenderVisits);
    document.getElementById('rhBtnNewVisit')?.addEventListener('click', () => {
      switchView('register');
      const sel = document.getElementById('regPartnerId');
      if(sel){
        const opt = Array.from(sel.options).find(o => /رحم|rahma/i.test(o.textContent || o.value));
        if(opt){ sel.value = opt.value; sel.dispatchEvent(new Event('change')); }
      }
    });
    document.getElementById('rhBtnPrintClaim')?.addEventListener('click', () => {
      const list = getElrahmaVisitsFiltered();
      if(!list.length){ if(typeof toast === 'function') toast('لا توجد حالات للرحمة للطباعة', 'warn'); return; }
      const map = getCatalogMap();
      const totalAmt = list.reduce((a, v) => a + Number(v.net ?? v.netTotal ?? v.total ?? 0), 0);
      const mo = document.getElementById('rhMonth')?.value || new Date().toISOString().slice(0, 7);
      const rowsHtml = list.map((v, i) => {
        const pat = getPatient(v.patientId);
        const tests = collapseCbcTestDisplay(v.tests, map, { useName: true, sep: ' | ' });
        const amt = Number(v.net ?? v.netTotal ?? v.total ?? 0);
        return `<tr><td>${i+1}</td><td style="white-space:nowrap">${bcEsc((v.date || (v.createdAt||'').slice(0,10)))}</td><td style="font-weight:700">${bcEsc(pat ? pat.name : v.patientId)}</td><td style="text-align:left;direction:ltr;font-size:8pt">${bcEsc(tests)}</td><td style="font-weight:800">${amt.toLocaleString('en-US')}</td></tr>`;
      }).join('');
      const html = `<div class="claim-page">
        <div class="cl-banner"><div class="cl-brand-wrap"><div class="cl-logo-box" style="background:#fff;padding:0;overflow:hidden"><img src="icon-192.png" alt="AAHL LAB" style="width:100%;height:100%;object-fit:cover;border-radius:50%"></div><div><div class="cl-brand-name">AAHL LAB</div><div class="cl-brand-sub">CLINICAL DIAGNOSTIC LABORATORY — كشف حساب Lab-to-Lab</div></div></div>
        <div class="cl-ref-box"><div class="cl-ref-title">كشف مطالبة مالية — الرحمة</div><div>الفترة: ${bcEsc(mo)}</div><div>عدد الحالات: ${list.length}</div></div></div>
        <table class="cl-tbl"><thead><tr><th style="width:6%">م</th><th style="width:14%">التاريخ</th><th style="width:22%">اسم المريض</th><th>التحاليل المنفذة</th><th style="width:14%">الإجمالي (ج.م)</th></tr></thead>
        <tbody>${rowsHtml}<tr class="cl-tot-row"><td colspan="4" style="text-align:right">إجمالي المطالبة المستحقة — ${bcEsc(arabicMoneyWords(totalAmt))}</td><td>${totalAmt.toLocaleString('en-US')}</td></tr></tbody></table>
      </div>`;
      bcCurrentPrintTitle = 'مطالبة مالية الرحمة - ' + mo;
      document.getElementById('bcPreviewPages').innerHTML = html;
      document.getElementById('bcPreviewMsg').textContent = `مطالبة الرحمة (${mo}) — ${list.length} حالة · الإجمالي: ${totalAmt.toLocaleString('en-US')} ج.م`;
      document.getElementById('bcPreviewOverlay').classList.add('open');
    });

    /* ==================== ELRAHMA PORTAL CLOUD SYNC & PRICE 2026 EDITOR ==================== */
    const RH_FIREBASE_URL = 'https://firestore.googleapis.com/v1/projects/aahl-lab/databases/(default)/documents/lis_labs/aahl-lab-v1/lab_to_lab/elrahma';
    let rhAutoSyncTimer = null;

    function getElrahmaPartner(){
      if(!state || !Array.isArray(state.partners)) return null;
      return state.partners.find(p => p.id === 'AL_RAHMA') || state.partners.find(p => /رحم|rahma/i.test(p.name || ''));
    }

    function getElrahmaPortalPin(){
      return String((state && state.settings && state.settings.elrahmaPortalPin) || '2027').trim() || '2027';
    }

    function buildElrahmaPortalPayload(){
      const map = getCatalogMap();
      const rhVisits = ((typeof state !== 'undefined' ? state : window.state)?.visits || [])
        .filter(v => isElrahmaVisit(v))
        .sort((a, b) => String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || '')));

      const readyVisits = [];
      rhVisits.forEach(v => {
        const pat = getPatient(v.patientId) || {};
        const resObj = v.results || {};
        const rows = [];

        (v.tests || []).forEach(code => {
          const test = map[code];
          if(!test) return;

          if(test.type === 'structured' && Array.isArray(test.fields)){
            const nestedObj = (resObj[code] && typeof resObj[code] === 'object') ? resObj[code] : null;
            const subVals = [];
            test.fields.forEach(fld => {
              const fKey = code + '__' + fld.key;
              const fVal = (nestedObj && nestedObj[fld.key] !== undefined && nestedObj[fld.key] !== null && String(nestedObj[fld.key]).trim() !== '')
                ? nestedObj[fld.key]
                : resObj[fKey];
              if(fVal !== undefined && fVal !== null && String(fVal).trim() !== ''){
                subVals.push({
                  dept: test.dept || test.name || 'General',
                  name: `${test.name} — ${fld.label}`,
                  result: String(fVal).trim(),
                  unit: fld.unit || '',
                  ref: fld.normal || '',
                  flag: 'N'
                });
              }
            });
            subVals.forEach(r => rows.push(r));
            return;
          }

          const rawVal = resObj[code];
          const hasMicro = !!(v.microReports && v.microReports[code]);
          if((rawVal === undefined || rawVal === null || String(rawVal).trim() === '') && !hasMicro) return;

          const spec = (typeof resolveTestSpec === 'function')
            ? resolveTestSpec(test, pat, v)
            : { name: test.name, unit: test.unit || '', refText: test.normalText || '' };

          const numComp = resObj[code + '__num'];
          const baseValStr = (rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '') ? String(rawVal).trim() : 'See Culture Report';
          const displayVal = (numComp !== undefined && numComp !== null && String(numComp).trim() !== '')
            ? `${baseValStr} (${String(numComp).trim()})`
            : baseValStr;

          let flag = 'N';
          if(typeof evalFlag === 'function'){
            const f = evalFlag(baseValStr, test, pat, v);
            if(f === 'HIGH' || f === 'CRIT') flag = 'H';
            else if(f === 'LOW') flag = 'L';
            else if(f === 'ABNORMAL') flag = 'A';
          }
          if(flag === 'N' && test.type !== 'numeric'){
            const lowStr = baseValStr.toLowerCase();
            if(/positive|reactive|detected|present|موجب/i.test(lowStr) && !/non-reactive|negative|not detected|سالب/i.test(lowStr)){
              flag = 'A';
            }
          }

          rows.push({
            dept: test.dept || 'Laboratory Results',
            name: spec.name || test.name || code,
            result: displayVal,
            unit: spec.unit || test.unit || '',
            ref: spec.refText || test.normalText || '',
            flag,
            microReport: hasMicro ? v.microReports[code] : null
          });
        });

        if(rows.length > 0){
          const breakdown = (typeof window.buildElrahmaPriceBreakdown === 'function')
            ? window.buildElrahmaPriceBreakdown(v.tests || [])
            : { items: [], total: Number(v.total || 0) };
          readyVisits.push({
            visitId: v.id || '',
            orderId: v.elrahmaOrderId || '',
            status: v.status || 'pending',
            patientName: pat.name || '—',
            age: pat.age != null ? String(pat.age) : '—',
            sex: pat.sex || '—',
            date: (v.date || v.createdAt || '').slice(0, 10),
            total: Number(v.total || breakdown.total || 0),
            priceBreakdown: breakdown.items,
            rows
          });
        }
      });

      // Build Elrahma-specific PriceList & Bundles so portal shows exact Elrahma pricing
      const priceList = (state && Array.isArray(state.catalog) ? state.catalog : []).map(t => ({
        code: t.code,
        name: t.name || t.code,
        dept: t.dept || 'General',
        panel: t.panel || '',
        price: (typeof getEffectiveTestPrice === 'function') ? Number(getEffectiveTestPrice(t, 'AL_RAHMA') || 0) : Number(t.price || 0)
      }));
      const bundles = (typeof BUNDLES !== 'undefined' && Array.isArray(BUNDLES)) ? BUNDLES.filter(b => !(typeof isBundleDisabledForPartner === 'function' && isBundleDisabledForPartner(b.id, 'AL_RAHMA'))).map(b => ({
        id: b.id,
        name: b.name,
        codes: Array.isArray(b.codes) ? b.codes : [],
        price: (typeof getEffectiveBundlePrice === 'function') ? Number(getEffectiveBundlePrice(b, 'AL_RAHMA') || 0) : Number(b.price || 0)
      })) : [];
      const receivedOrderIds = ((typeof state !== 'undefined' ? state : window.state)?.visits || [])
        .filter(v => isElrahmaVisit(v) && v.elrahmaOrderId)
        .map(v => String(v.elrahmaOrderId));

      return {
        updatedAt: new Date().toISOString(),
        visits: readyVisits,
        priceList,
        bundles,
        receivedOrderIds
      };
    }

    async function rhPushToFirebase(silent, force){
      const payload = buildElrahmaPortalPayload();
      // Empty-overwrite guard: never overwrite cloud with 0 visits during silent background sync
      if(!force && payload.visits.length === 0) return false;
      const pinHash = (window.AAHLAuth && typeof window.AAHLAuth.hashPortalPin === 'function')
        ? await window.AAHLAuth.hashPortalPin(getElrahmaPortalPin(), 'elrahma')
        : '';
      payload.portalPinHash = pinHash;
      const statusEl = document.getElementById('rhSyncStatusBox');
      if(statusEl) statusEl.textContent = '⏳ جاري رفع النتائج إلى بوابة الرحمة...';
      try{
        const body = {
          fields: {
            dataJson: { stringValue: JSON.stringify(payload) },
            portalPinHash: { stringValue: pinHash },
            updatedAt: { stringValue: payload.updatedAt },
            readyCount: { integerValue: String(payload.visits.length) }
          }
        };
        const res = await fetch(RH_FIREBASE_URL, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        if(!res.ok) throw new Error('HTTP ' + res.status);
        if(statusEl) statusEl.textContent = `✅ تمت المزامنة (${payload.visits.length} حالة جاهزة)`;
        if(!silent && typeof toast === 'function'){
          toast(`تمت مزامنة بوابة الرحمة بنجاح (${payload.visits.length} حالة جاهزة للعرض)`);
        }
        return true;
      }catch(err){
        if(statusEl) statusEl.textContent = '⚠️ تعذر الاتصال بالسحابة: ' + (err.message || err);
        if(!silent && typeof toast === 'function'){
          toast('تعذر مزامنة بوابة الرحمة: ' + (err.message || err));
        }
        return false;
      }
    }

    window.rhPushToFirebase = rhPushToFirebase;
    window.rhRenderVisits = rhRenderVisits;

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
    { target:'LDLHDL',  name:'LDL / HDL Ratio',                  expr:'LDL / HDL',                                cond:'HDL > 0',             decimals:2, min:0,    enabled:true },
    { target:'TGHDL',   name:'TG / HDL Ratio',                   expr:'TG / HDL',                                 cond:'HDL > 0',             decimals:2, min:0,    enabled:true },
    { target:'FAI',     name:'Free Androgen Index (FAI)',        expr:'((TEST * 0.0347) / SHBG) * 100',           cond:'SHBG > 0',            decimals:1, min:0,    enabled:true }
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
      const n = parseFloat(r[k]);
      if(!isNaN(n)) varMap[k] = n;
    });
    if(pat){
      varMap.AGE = Number(pat.age) || 30;
      varMap.IS_FEMALE = pat.sex === 'Female' ? 1 : 0;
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
    if(crL !== null && crH !== null) updated.crit = [crL, crH]; else delete updated.crit;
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
    const sampleDefaults = { HB:14, RBC:4.8, HCT:42, CHOL:210, HDL:45, TG:150, TBIL:1.4, DBIL:0.4, TP:7.2, ALB:4.2, AST:35, ALT:28, UREA:32, CREAT:1.0, HBA1C:6.8, CA:9.2, FE:85, TIBC:320, FBS:110, INS:12, NEUT:65, LYMPH:25, NA:140, CL:102, HCO3:24 };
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
        if(tab === 'cloud' && typeof refreshCloudSizeMeter === 'function'){ try{ refreshCloudSizeMeter(); }catch(_){} }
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
        state.settings.showDelta = !!document.getElementById('setShowDelta').checked;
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
    document.addEventListener('DOMContentLoaded', () => setTimeout(window.scInitControlCenter, 80));
  } else {
    setTimeout(window.scInitControlCenter, 80);
  }
})();
/* ==================== END COMMAND DARK CONTROL CENTER ==================== */

/* ==================== ELRAHMA TWO-WAY PORTAL INBOX & PRICING ENGINE ==================== */
(function(){
  const RH_INBOX_URL = 'https://firestore.googleapis.com/v1/projects/aahl-lab/databases/(default)/documents/lis_labs/aahl-lab-v1/lab_to_lab/elrahma_inbox';
  let rhInboxOrders = [];
  let rhInboxBusy = false;

  function getSt(){ return (typeof state !== 'undefined' ? state : window.state); }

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

  window.rhFetchInbox = async function(silent){
    if(rhInboxBusy) return rhInboxOrders;
    rhInboxBusy = true;
    const stEl = document.getElementById('rhInboxStatusLine');
    if(!silent && stEl) stEl.textContent = '⏳ جاري فحص الحالات الواردة والتعديلات من بوابة الرحمة...';
    try{
      const res = await fetch(RH_INBOX_URL + '?t=' + Date.now(), { cache: 'no-store' });
      if(res.status === 404){
        rhInboxOrders = [];
      } else if(res.ok){
        const doc = await res.json();
        const raw = doc && doc.fields && doc.fields.ordersJson && doc.fields.ordersJson.stringValue;
        rhInboxOrders = raw ? JSON.parse(raw) : [];
        if(!Array.isArray(rhInboxOrders)) rhInboxOrders = [];
      }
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
          // Apply post-receipt edits/test-deletions made from the Portal!
          if(o.lastEditedBy === 'portal' && o.updatedAt && String(o.updatedAt) > String(v.portalSyncedAt || '')){
            if(o.status === 'cancelled_by_portal'){
              if(v.status !== 'approved'){
                st.visits = st.visits.filter(x => x.id !== v.id);
                localSyncedChanges++;
              }
            } else if(Array.isArray(o.tests)){
              v.tests = [...o.tests];
              const bd = window.buildElrahmaPriceBreakdown(v.tests);
              v.subtotal = bd.total;
              v.total = Math.max(0, bd.total - Number(v.discount || 0));
              v.portalSyncedAt = o.updatedAt;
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
    const pending = rhInboxOrders.filter(o => o.status === 'pending');
    if(badge){
      badge.textContent = pending.length + ' معلّقة';
      badge.style.background = pending.length > 0 ? 'rgba(245,158,11,0.2)' : 'rgba(13,148,136,0.14)';
      badge.style.color = pending.length > 0 ? '#b45309' : 'var(--teal-dark,#0f766e)';
      badge.style.border = pending.length > 0 ? '1px solid rgba(245,158,11,0.45)' : '1px solid rgba(13,148,136,0.3)';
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

  window.rhAcceptInboxOrder = async function(orderId){
    const st = getSt();
    const order = rhInboxOrders.find(o => String(o.id) === String(orderId));
    if(!order) return;
    if((st.visits || []).some(v => v && String(v.elrahmaOrderId) === String(orderId))){
      if(typeof toast === 'function') toast('هذه الحالة تم استلامها بالفعل!');
      return;
    }
    const pid = 'P-' + Date.now().toString().slice(-6) + Math.floor(Math.random()*90+10);
    const newPat = {
      id: pid,
      name: String(order.patientName || 'مريض الرحمة').trim(),
      age: order.age ? String(order.age) : '',
      ageUnit: order.ageUnit || 'Years',
      sex: order.sex || 'Male',
      phone: order.phone || ''
    };
    st.patients.unshift(newPat);

    const testCodes = Array.isArray(order.tests) ? order.tests.filter(Boolean) : [];
    const bd = window.buildElrahmaPriceBreakdown(testCodes);
    const totalPrice = bd.total || Number(order.total || 0);
    const nowIso = new Date().toISOString();
    const todayStr = nowIso.slice(0, 10);
    const vid = (typeof nextVisitId === 'function') ? nextVisitId() : ('V-' + todayStr.replace(/-/g,'').slice(2) + '-' + String(Math.floor(Math.random()*900+100)));

    const newVisit = {
      id: vid,
      patientId: pid,
      partnerId: 'AL_RAHMA',
      partnerName: 'الرحمة',
      elrahmaOrderId: String(order.id),
      portalSyncedAt: order.updatedAt || nowIso,
      date: todayStr,
      createdAt: nowIso,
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
      paid: 0,
      discount: 0,
      customOverrides: {}
    };
    st.visits.unshift(newVisit);

    order.status = 'received';
    order.receivedAt = nowIso;
    order.visitId = vid;
    order.total = totalPrice;
    order.priceBreakdown = bd.items;

    saveState();
    renderRhInbox();
    if(typeof window.rhRenderVisits === 'function') try{ window.rhRenderVisits(); }catch(_){}
    if(typeof renderAll === 'function') try{ renderAll(); }catch(_){}

    try{
      await rhSaveInboxToCloud(rhInboxOrders);
      if(typeof window.rhPushToFirebase === 'function') await window.rhPushToFirebase(true, true);
      if(typeof toast === 'function') toast(`✅ تم استلام عينة «${newPat.name}» (${vid}) وإدخالها للشغل بقيمة ${totalPrice} ج.م`);
    }catch(err){
      if(typeof toast === 'function') toast('تم إدخال الحالة للبرنامج محلياً، تعذر تحديث حالة البوابة: ' + (err.message || err));
    }
  };

  window.rhRejectInboxOrder = async function(orderId){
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
    const dateStr = document.getElementById('rhDayDate')?.value || new Date().toISOString().slice(0, 10);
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
    const dateStr = document.getElementById('rhDayDate')?.value || new Date().toISOString().slice(0, 10);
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


/* ==================== PWA & INDEXEDDB MASSIVE STORAGE ENGINE ==================== */
(function(){
  const IDB_NAME = 'AAHL_LAB_DB_v1';
  const IDB_STORE = 'kv_store';
  const IDB_KEY = 'lis_main_state';
  let idbConn = null;
  let deferredInstallPrompt = null;

  function openIdb(){
    if(idbConn) return Promise.resolve(idbConn);
    return new Promise((resolve, reject) => {
      if(typeof indexedDB === 'undefined'){ reject(new Error('IndexedDB unsupported')); return; }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if(!db.objectStoreNames.contains(IDB_STORE)){
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = (e) => { idbConn = e.target.result; resolve(idbConn); };
      req.onerror = (e) => reject(e.target.error || new Error('IDB open failed'));
    });
  }

  window.aahlIdbPutState = function(serializedJson){
    openIdb().then(db => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({
        json: serializedJson,
        updatedAt: Date.now(),
        bytes: serializedJson.length
      }, IDB_KEY);
      tx.oncomplete = () => updateIdbStatusUi(serializedJson.length);
    }).catch(() => {});
  };

  window.aahlIdbGetState = function(){
    return openIdb().then(db => new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    })).catch(() => null);
  };

  function updateIdbStatusUi(bytes){
    const stEl = document.getElementById('idbStatusLbl');
    const szEl = document.getElementById('idbSizeLbl');
    if(stEl) stEl.textContent = '✅ نشط ومستقر (سعة ضخمة)';
    if(szEl && bytes != null){
      const kb = (bytes / 1024).toFixed(1);
      const mb = (bytes / (1024 * 1024)).toFixed(2);
      szEl.textContent = bytes > 1024 * 1024 ? `${mb} MB` : `${kb} KB`;
    }
  }

  function updateOnlineUi(){
    const on = navigator.onLine !== false;
    const pill = document.getElementById('pwaNetPill');
    const lbl = document.getElementById('netOnlineLbl');
    if(pill){
      pill.textContent = on ? '⚡ Online · Offline Ready' : '📴 وضع بدون إنترنت (شغال)';
      pill.style.color = on ? '#5eead4' : '#fde68a';
      pill.style.borderColor = on ? 'rgba(20,184,166,.35)' : 'rgba(245,158,11,.5)';
      pill.style.background = on ? 'rgba(20,184,166,.12)' : 'rgba(245,158,11,.18)';
    }
    if(lbl){
      lbl.textContent = on ? '🟢 متصل بالإنترنت' : '🟡 Offline (الحفظ المحلي شغال)';
    }
    // Auto-sync queued changes when connection returns!
    if(on && typeof syncWithFirebase === 'function'){
      setTimeout(() => { try{ syncWithFirebase(true, false); }catch(_){} }, 1500);
    }
  }

  async function initIdbRecoveryAndMirror(){
    try{
      const saved = await window.aahlIdbGetState();
      const curVisits = (state && Array.isArray(state.visits)) ? state.visits.filter(v => !v.demo).length : 0;
      if(saved && saved.json){
        const parsed = JSON.parse(saved.json);
        const idbVisits = (parsed && Array.isArray(parsed.visits)) ? parsed.visits.filter(v => !v.demo).length : 0;
        // If IndexedDB has MORE real visits than localStorage (e.g. localStorage was full/cleared), restore from IndexedDB!
        if(idbVisits > curVisits){
          if(Array.isArray(parsed.visits)) state.visits = parsed.visits;
          if(Array.isArray(parsed.patients)) state.patients = parsed.patients;
          if(Array.isArray(parsed.catalog) && parsed.catalog.length) state.catalog = parsed.catalog;
          if(parsed.catalogOverrides) state.catalogOverrides = parsed.catalogOverrides;
          if(parsed.customFormulas) state.customFormulas = parsed.customFormulas;
          if(parsed.settings) state.settings = Object.assign({}, state.settings, parsed.settings);
          if(typeof window.scApplyCatalogOverrides === 'function') window.scApplyCatalogOverrides();
          if(typeof renderAll === 'function') renderAll();
          if(typeof toast === 'function') toast(`⚡ تم استرجاع ${idbVisits} زيارة من محرك IndexedDB بنجاح`);
        } else {
          // Mirror current state into IndexedDB right away
          window.aahlIdbPutState(JSON.stringify(state));
        }
        updateIdbStatusUi(saved.bytes || saved.json.length);
      } else {
        const s = JSON.stringify(state);
        window.aahlIdbPutState(s);
        updateIdbStatusUi(s.length);
      }
    }catch(_e){
      const stEl = document.getElementById('idbStatusLbl');
      if(stEl) stEl.textContent = '⚠️ غير مدعوم في هذا الوضع';
    }
  }

  function registerPwaServiceWorker(){
    const swLbl = document.getElementById('swStatusLbl');
    if('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')){
      let reloadedForSw = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if(reloadedForSw) return;
        reloadedForSw = true;
        window.location.reload();
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
        if(swLbl) swLbl.textContent = '✅ جاهز للعمل Offline (v4.29)';
        try{ reg.update(); }catch(_){}
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if(nw) nw.addEventListener('statechange', () => {
            if(nw.state === 'installed' && navigator.serviceWorker.controller){
              nw.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      }).catch(() => {
        if(swLbl) swLbl.textContent = '⚠️ يعمل محلياً';
      });
    } else {
      if(swLbl) swLbl.textContent = 'ℹ️ يُفعّل تلقائياً على HTTPS / GitHub';
    }
  }

  function triggerInstallPrompt(){
    if(deferredInstallPrompt){
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(choice => {
        if(choice.outcome === 'accepted'){
          if(typeof toast === 'function') toast('🎉 تم تثبيت AAHL Lab كتطبيق مستقل على جهازك!');
        }
        deferredInstallPrompt = null;
        const b1 = document.getElementById('btnPwaInstall');
        if(b1) b1.style.display = 'none';
      });
    } else {
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
      if(isStandalone){
        alert('✅ التطبيق مثبت بالفعل ويعمل في وضع التطبيق المستقل!');
      } else {
        alert('📲 لتثبيت التطبيق على جهازك:\n• في Chrome/Edge على الكمبيوتر: اضغط أيقونة التثبيت (⊕) في شريط العنوان بالأعلى.\n• على الموبايل: افتح القائمة (⋮) ثم اختر «إضافة إلى الشاشة الرئيسية / Install App».');
      }
    }
  }

  async function forceUpdatePwaCache(){
    try{
      if('caches' in window){
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
      if('serviceWorker' in navigator){
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(r => r.unregister()));
      }
      if(typeof toast === 'function') toast('🔄 تم مسح الكاش القديم — جاري تحميل أحدث نسخة...');
      setTimeout(() => location.reload(true), 600);
    }catch(_e){
      location.reload();
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const b1 = document.getElementById('btnPwaInstall');
    if(b1) b1.style.display = '';
  });

  window.addEventListener('online', updateOnlineUi);
  window.addEventListener('offline', updateOnlineUi);

  function bootPwaEngine(){
    document.getElementById('btnPwaInstall')?.addEventListener('click', triggerInstallPrompt);
    document.getElementById('btnPwaInstallSettings')?.addEventListener('click', triggerInstallPrompt);
    document.getElementById('btnPwaForceUpdate')?.addEventListener('click', forceUpdatePwaCache);
    const _isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    if(_isStandalone){
      const _bi = document.getElementById('btnPwaInstall');
      if(_bi) _bi.style.display = 'none';
    }
    updateOnlineUi();
    registerPwaServiceWorker();
    setTimeout(initIdbRecoveryAndMirror, 350);
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootPwaEngine);
  else bootPwaEngine();
})();
/* ==================== END PWA & INDEXEDDB ENGINE ==================== */


/* ==================== AAHL CDSS & ANALYTICAL ERROR GUARD ENGINE ==================== */
(function(){
  function getNum(r, code){
    if(!r || r[code] === undefined || r[code] === null || r[code] === '') return null;
    const x = parseFloat(String(r[code]).replace(/,/g, ''));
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
          reflexCode: !tests.includes('VITB12') ? 'VITB12' : null,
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
        if(!visit.tests.includes(code)){
          visit.tests.push(code);
          const map = getCatalogMap();
          if(map[code]){
            const addP = (typeof getEffectiveTestPrice === 'function') ? Number(getEffectiveTestPrice(map[code], visit.partnerId) || 0) : Number(map[code].price || 0);
            visit.subtotal = Number(visit.subtotal || visit.total || 0) + addP;
            visit.total = Math.max(0, visit.subtotal - Number(visit.discount || 0));
          }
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


/* ==================== LIVE HARD-DISK AUTO-BACKUP ENGINE (FILE SYSTEM ACCESS API) ==================== */
(function(){
  const IDB_NAME = 'AAHL_LAB_DB_v1';
  const IDB_STORE = 'kv_store';
  const HDD_HANDLE_KEY = 'hdd_backup_dir_handle';
  let hddDirHandle = null;
  let hddTimer = null;
  let hddBackupCount = 0;

  function openHddIdb(){
    return new Promise((resolve, reject) => {
      if(typeof indexedDB === 'undefined'){ reject(new Error('No IDB')); return; }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if(!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function saveDirHandle(handle){
    try{
      const db = await openHddIdb();
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(handle, HDD_HANDLE_KEY);
    }catch(_e){}
  }

  async function loadDirHandle(){
    try{
      const db = await openHddIdb();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(HDD_HANDLE_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    }catch(_e){ return null; }
  }

  async function clearDirHandle(){
    hddDirHandle = null;
    try{
      const db = await openHddIdb();
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(HDD_HANDLE_KEY);
    }catch(_e){}
  }

  async function ensurePermission(handle, askUser){
    if(!handle) return false;
    const opts = { mode: 'readwrite' };
    try{
      if((await handle.queryPermission(opts)) === 'granted') return true;
      if(askUser && (await handle.requestPermission(opts)) === 'granted') return true;
    }catch(_e){}
    return false;
  }

  async function writeFileToDir(dirHandle, filename, content){
    const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
  }

  function updateHddUi(statusText){
    const nameEl = document.getElementById('hddFolderNameLbl');
    const unlinkBtn = document.getElementById('btnHddUnlink');
    const stEl = document.getElementById('hddStatusMsg');
    if(nameEl){
      nameEl.textContent = hddDirHandle ? ('📁 ' + hddDirHandle.name) : 'غير محدد بعد';
      nameEl.style.color = hddDirHandle ? '#0d9488' : '#64748b';
    }
    if(unlinkBtn) unlinkBtn.style.display = hddDirHandle ? '' : 'none';
    if(statusText && stEl) stEl.textContent = statusText;
  }

  function downloadFallbackFile(filename, content, mime){
    const blob = new Blob([content], { type: mime || 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  function buildBackupPayloadString(){
    const st = (typeof state !== 'undefined' ? state : window.state) || {};
    const safeSettings = Object.assign({}, st.settings || {}, { geminiKey: '', geminiApiKey: '' });
    return JSON.stringify({
      exportedAt: new Date().toISOString(),
      app: 'AAHL Lab LIS v3.9',
      visits: st.visits || [],
      patients: st.patients || [],
      partners: st.partners || [],
      catalogOverrides: st.catalogOverrides || {},
      customFormulas: st.customFormulas || {},
      qcControls: st.qcControls || [],
      qcLogs: st.qcLogs || [],
      expenses: st.expenses || [],
      reagents: st.reagents || [],
      settings: safeSettings
    }, null, 2);
  }

  window.aahlRunHddBackup = async function(silent, askPermission){
    const todayStr = new Date().toISOString().slice(0, 10);
    const payload = buildBackupPayloadString();
    const kb = (payload.length / 1024).toFixed(1);

    if(!hddDirHandle){
      if(!silent){
        // Graceful fallback download if browser doesn't support File System Access API or no folder picked yet
        downloadFallbackFile(`AAHL_Lab_Backup_${todayStr}.json`, payload, 'application/json');
        const lastEl = document.getElementById('hddLastBackupLbl');
        if(lastEl) lastEl.textContent = `${new Date().toLocaleTimeString('ar-EG')} (${kb} KB - تنزيل)`;
        if(typeof toast === 'function') toast(`💾 تم تنزيل النسخة الاحتياطية (${kb} KB)`);
      }
      return false;
    }

    const ok = await ensurePermission(hddDirHandle, !!askPermission);
    if(!ok){
      if(!silent){
        updateHddUi('⚠️ يرجى الضغط على «📂 اختيار مجلد على الهارد» أو «💾 حفظ نسخة الآن» لتجديد إذن الكتابة في المجلد.');
        if(typeof toast === 'function') toast('يرجى السماح بالكتابة في مجلد النسخ الاحتياطي');
      }
      return false;
    }

    try{
      await writeFileToDir(hddDirHandle, 'AAHL_Lab_Latest_Backup.json', payload);
      await writeFileToDir(hddDirHandle, `AAHL_Lab_Backup_${todayStr}.json`, payload);
      hddBackupCount++;
      const timeStr = new Date().toLocaleTimeString('ar-EG');
      const lastEl = document.getElementById('hddLastBackupLbl');
      if(lastEl) lastEl.textContent = `✅ ${timeStr} (${kb} KB)`;
      updateHddUi(`✅ تم الحفظ التلقائي بنجاح في مجلد «${hddDirHandle.name}» (أحدث نسخة + أرشيف ${todayStr} · ${kb} KB).`);
      if(!silent && typeof toast === 'function'){
        toast(`💽 تم حفظ النسخة الاحتياطية مباشرة على الهارد في «${hddDirHandle.name}» (${kb} KB)`);
      }
      return true;
    }catch(err){
      if(!silent){
        updateHddUi('⚠️ تعذر الكتابة في المجلد: ' + (err.message || err));
        if(typeof toast === 'function') toast('تعذر الحفظ على الهارد: ' + (err.message || err));
      }
      return false;
    }
  };

  async function exportDailyCsvToHdd(){
    const st = (typeof state !== 'undefined' ? state : window.state) || {};
    const todayStr = new Date().toISOString().slice(0, 10);
    const visits = (st.visits || []).filter(v => String(v.date || v.createdAt || '').slice(0, 10) === todayStr);
    const rows = [['Visit ID', 'Date', 'Patient Name', 'Partner', 'Tests Count', 'Total (EGP)', 'Paid (EGP)', 'Status']];
    visits.forEach(v => {
      const p = (typeof getPatient === 'function') ? (getPatient(v.patientId) || {}) : {};
      rows.push([
        v.id || '', todayStr, p.name || '', v.partnerName || 'Walk-in',
        (v.tests || []).length, Number(v.total || 0), Number(v.paid || 0), v.status || ''
      ]);
    });
    const csv = '\uFEFF' + rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
    const fname = `AAHL_Daily_Visits_${todayStr}.csv`;

    if(hddDirHandle && await ensurePermission(hddDirHandle, true)){
      await writeFileToDir(hddDirHandle, fname, csv);
      if(typeof toast === 'function') toast(`📊 تم حفظ ${fname} مباشرة داخل «${hddDirHandle.name}»!`);
    } else {
      downloadFallbackFile(fname, csv, 'text/csv;charset=utf-8');
      if(typeof toast === 'function') toast(`📊 تم تنزيل ${fname} (${visits.length} زيارة اليوم)`);
    }
  }

  function scheduleHddTimer(){
    if(hddTimer) clearInterval(hddTimer);
    const mins = Number(document.getElementById('hddAutoIntervalSel')?.value ?? (state.settings && state.settings.hddBackupMins) ?? 15);
    if(mins > 0){
      hddTimer = setInterval(() => {
        if(hddDirHandle) window.aahlRunHddBackup(true, false);
      }, mins * 60 * 1000);
    }
  }

  async function pickHddFolder(){
    if(typeof window.showDirectoryPicker !== 'function'){
      alert('متصفح هذا الجهاز لا يدعم الربط المباشر بالمجلدات (الميزة مدعومة في Chrome / Edge على الكمبيوتر). سيتم تنزيل النسخة الاحتياطية مباشرة الآن.');
      window.aahlRunHddBackup(false, false);
      return;
    }
    try{
      const handle = await window.showDirectoryPicker({ id: 'aahl-lab-backups', mode: 'readwrite' });
      hddDirHandle = handle;
      await saveDirHandle(handle);
      updateHddUi(`✅ تم ربط مجلد «${handle.name}» بنجاح — جاري حفظ أول نسخة احتياطية...`);
      await window.aahlRunHddBackup(false, true);
      scheduleHddTimer();
    }catch(err){
      if(err && err.name !== 'AbortError'){
        updateHddUi('⚠️ لم يتم اختيار مجلد: ' + (err.message || err));
      }
    }
  }

  async function bootHddBackupEngine(){
    document.getElementById('btnHddPickDir')?.addEventListener('click', pickHddFolder);
    document.getElementById('btnHddBackupNow')?.addEventListener('click', () => window.aahlRunHddBackup(false, true));
    document.getElementById('btnHddExportCsv')?.addEventListener('click', exportDailyCsvToHdd);
    document.getElementById('btnHddUnlink')?.addEventListener('click', async () => {
      await clearDirHandle();
      updateHddUi('تم فك ربط مجلد الهارد.');
      if(typeof toast === 'function') toast('تم فك ربط مجلد النسخ الاحتياطي');
    });
    const sel = document.getElementById('hddAutoIntervalSel');
    if(sel){
      if(state.settings && state.settings.hddBackupMins !== undefined) sel.value = String(state.settings.hddBackupMins);
      sel.addEventListener('change', () => {
        if(state.settings) state.settings.hddBackupMins = Number(sel.value);
        if(typeof saveState === 'function') saveState();
        scheduleHddTimer();
      });
    }

    const savedHandle = await loadDirHandle();
    if(savedHandle){
      hddDirHandle = savedHandle;
      const hasPerm = await ensurePermission(savedHandle, false);
      updateHddUi(hasPerm
        ? `✅ مجلد «${savedHandle.name}» جاهز للحفظ التلقائي المباشر.`
        : `📁 المجلد «${savedHandle.name}» محفوظ — اضغط «💾 حفظ نسخة الآن» لتفعيل إذن الكتابة لهذه الجلسة.`);
      scheduleHddTimer();
    }
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(bootHddBackupEngine, 500));
  else setTimeout(bootHddBackupEngine, 500);
})();
/* ==================== END LIVE HARD-DISK AUTO-BACKUP ENGINE ==================== */







    let _rhLastAutoSyncSigs = {};
    function rhScheduleAutoSync(){
      clearTimeout(rhAutoSyncTimer);
      rhAutoSyncTimer = setTimeout(() => {
        if(!navigator.onLine || !state || !Array.isArray(state.visits)) return;
        const rhVisits = state.visits.filter(isElrahmaVisit);
        if(rhVisits.length){
          const sig = typeof window.recordSyncSignature === 'function'
            ? window.recordSyncSignature(rhVisits.map(v => ({ id:v.id, st:v.status, r:v.results, m:v.microReports, paid:v.paid, net:v.net, tot:v.total, oid:v.elrahmaOrderId })))
            : String(Date.now());
          if(_rhLastAutoSyncSigs.AL_RAHMA !== sig){
            _rhLastAutoSyncSigs.AL_RAHMA = sig;
            if(typeof window.partnerPushToFirebase === 'function') window.partnerPushToFirebase('AL_RAHMA', true, false);
            else if(typeof rhPushToFirebase === 'function') rhPushToFirebase(true, false);
          }
        }
        // Also auto-sync any other dynamic Lab-to-Lab partner whose visits changed
        const otherPartnerIds = new Set();
        state.visits.forEach(v => {
          if(v && v.partnerId && v.partnerId !== 'AL_RAHMA') otherPartnerIds.add(v.partnerId);
        });
        otherPartnerIds.forEach(pid => {
          const pVisits = state.visits.filter(v => v && v.partnerId === pid);
          const psig = typeof window.recordSyncSignature === 'function'
            ? window.recordSyncSignature(pVisits.map(v => ({ id:v.id, st:v.status, r:v.results, m:v.microReports })))
            : String(Date.now());
          if(_rhLastAutoSyncSigs[pid] !== psig){
            _rhLastAutoSyncSigs[pid] = psig;
            if(typeof window.partnerPushToFirebase === 'function') window.partnerPushToFirebase(pid, true, false);
          }
        });
      }, 1500);
    }
    window.isElrahmaVisit = isElrahmaVisit;
    window.updateL2LBadges = updateL2LBadges;
    window.rhScheduleAutoSync = rhScheduleAutoSync;

    function getElrahmaPortalUrl(){
      try{
        if(location.protocol === 'http:' || location.protocol === 'https:'){
          const base = location.origin + location.pathname.replace(/[^/]*$/, '');
          return base + 'r.html';
        }
      }catch(e){}
      return 'r.html';
    }

    document.getElementById('rhBtnPortalModal')?.addEventListener('click', () => {
      const url = getElrahmaPortalUrl();
      const inp = document.getElementById('rhPortalUrlInput');
      const lnk = document.getElementById('rhOpenPortalUrl');
      const pinInp = document.getElementById('rhPortalPinInput');
      if(inp) inp.value = url;
      if(lnk) lnk.href = url;
      if(pinInp) pinInp.value = getElrahmaPortalPin();
      const readyCnt = buildElrahmaPortalPayload().visits.length;
      const st = document.getElementById('rhSyncStatusBox');
      if(st) st.textContent = `📊 ${readyCnt} حالة جاهزة للمزامنة`;
      document.getElementById('rhPortalModal').style.display = 'flex';
    });

    document.getElementById('rhPortalClose')?.addEventListener('click', () => {
      document.getElementById('rhPortalModal').style.display = 'none';
    });

    document.getElementById('rhCopyPortalUrl')?.addEventListener('click', async () => {
      const inp = document.getElementById('rhPortalUrlInput');
      if(!inp) return;
      try{ await navigator.clipboard.writeText(inp.value); }catch(e){ inp.select(); document.execCommand('copy'); }
      if(typeof toast === 'function') toast('تم نسخ رابط بوابة الرحمة');
    });

    document.getElementById('rhSaveAndPushBtn')?.addEventListener('click', async () => {
      const pin = (document.getElementById('rhPortalPinInput')?.value || '').trim() || '2027';
      state.settings.elrahmaPortalPin = pin;
      saveState();
      await rhPushToFirebase(false, true);
    });

    document.getElementById('rhBtnSyncNow')?.addEventListener('click', async () => {
      await rhPushToFirebase(false, true);
    });

    function renderElrahmaPriceModal(){
      const body = document.getElementById('rhPriceListBody');
      if(!body) return;
      const p = getElrahmaPartner();
      if(!p){ body.innerHTML = '<div style="padding:20px;color:#94a3b8;text-align:center">لم يتم العثور على قائمة أسعار الرحمة.</div>'; return; }
      const q = (document.getElementById('rhPriceSearch')?.value || '').trim().toLowerCase();
      p.prices = p.prices || {};
      p.bundlePrices = p.bundlePrices || {};

      let htmlRows = '<table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr style="background:#0f172a;color:#94a3b8;position:sticky;top:0"><th style="padding:8px 10px;text-align:right">النوع</th><th style="padding:8px 10px;text-align:right">الاسم / الكود</th><th style="padding:8px 10px;text-align:center">سعر المعمل</th><th style="padding:8px 10px;text-align:center">سعر الرحمة (PRICE 2026)</th></tr></thead><tbody>';

      if(typeof BUNDLES !== 'undefined' && Array.isArray(BUNDLES)){
        BUNDLES.forEach(b => {
          if(partner && Array.isArray(partner.disabledBundles) && partner.disabledBundles.includes(b.id)) return;
          const text = `${b.name} ${b.id}`.toLowerCase();
          if(q && !text.includes(q)) return;
          const cur = (p.bundlePrices[b.id] !== undefined) ? p.bundlePrices[b.id] : (b.price || 0);
          htmlRows += `<tr style="border-top:1px solid #1e293b">
            <td style="padding:6px 10px"><span style="background:rgba(14,159,142,.18);color:#2dd4bf;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:700">باقة</span></td>
            <td style="padding:6px 10px;color:#f8fafc;font-weight:700">${bcEsc(b.name)} <span style="color:#64748b;font-family:monospace;font-size:11px">(${bcEsc(b.id)})</span></td>
            <td style="padding:6px 10px;text-align:center;color:#94a3b8">${b.price || 0} ج.م</td>
            <td style="padding:6px 10px;text-align:center"><input type="number" min="0" step="1" data-rh-bprice="${bcEsc(b.id)}" value="${cur}" style="width:92px;background:#0f172a;color:#f3d778;border:1px solid #334155;border-radius:7px;padding:4px 8px;text-align:center;font-weight:800"></td>
          </tr>`;
        });
      }

      (state.catalog || []).forEach(t => {
        const text = `${t.name} ${t.code} ${t.dept || ''}`.toLowerCase();
        if(q && !text.includes(q)) return;
        const cur = (p.prices[t.code] !== undefined) ? p.prices[t.code] : (t.price || 0);
        htmlRows += `<tr style="border-top:1px solid #1e293b">
          <td style="padding:6px 10px"><span style="background:rgba(148,163,184,.12);color:#cbd5e1;padding:2px 7px;border-radius:6px;font-size:11px">${bcEsc(t.dept || 'Test')}</span></td>
          <td style="padding:6px 10px;color:#e2e8f0">${bcEsc(t.name)} <span style="color:#64748b;font-family:monospace;font-size:11px">(${bcEsc(t.code)})</span></td>
          <td style="padding:6px 10px;text-align:center;color:#94a3b8">${t.price || 0} ج.م</td>
          <td style="padding:6px 10px;text-align:center"><input type="number" min="0" step="1" data-rh-tprice="${bcEsc(t.code)}" value="${cur}" style="width:92px;background:#0f172a;color:#2dd4bf;border:1px solid #334155;border-radius:7px;padding:4px 8px;text-align:center;font-weight:800"></td>
        </tr>`;
      });

      htmlRows += '</tbody></table>';
      body.innerHTML = htmlRows;
    }

    document.getElementById('rhBtnPriceModal')?.addEventListener('click', () => {
      const s = document.getElementById('rhPriceSearch');
      if(s) s.value = '';
      renderElrahmaPriceModal();
      document.getElementById('rhPriceModal').style.display = 'flex';
    });

    document.getElementById('rhPriceClose')?.addEventListener('click', () => {
      document.getElementById('rhPriceModal').style.display = 'none';
    });

    document.getElementById('rhPriceSearch')?.addEventListener('input', renderElrahmaPriceModal);

    document.getElementById('rhPriceSaveBtn')?.addEventListener('click', () => {
      const p = getElrahmaPartner();
      if(!p) return;
      p.prices = p.prices || {};
      p.bundlePrices = p.bundlePrices || {};
      document.querySelectorAll('#rhPriceListBody [data-rh-bprice]').forEach(inp => {
        const v = parseFloat(inp.value);
        if(!isNaN(v) && v >= 0) p.bundlePrices[inp.dataset.rhBprice] = v;
      });
      document.querySelectorAll('#rhPriceListBody [data-rh-tprice]').forEach(inp => {
        const v = parseFloat(inp.value);
        if(!isNaN(v) && v >= 0) p.prices[inp.dataset.rhTprice] = v;
      });
      saveState();
      if(typeof toast === 'function') toast('تم حفظ تعديلات قائمة أسعار الرحمة (PRICE 2026) بنجاح');
      document.getElementById('rhPriceModal').style.display = 'none';
    });


    /* ==================== DYNAMIC LAB-TO-LAB PARTNERS + DAILY INSTANT SETTLEMENT (اليوم بيومه) ==================== */
    let activeDynamicPartnerId = 'AL_RAHMA';
    let rhFilterMode = 'today'; // 'today' | 'yesterday' | 'unpaid' | 'all' | 'date'

    function todayISO(){
      const d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
    }
    function yesterdayISO(){
      const d = new Date(Date.now() - 86400000);
      return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
    }

    function setActiveDynamicPartner(pid){
      activeDynamicPartnerId = pid || 'AL_RAHMA';
    }

    function getActiveL2LPartner(){
      const list = (state && Array.isArray(state.partners)) ? state.partners : [];
      return list.find(p => p.id === activeDynamicPartnerId)
        || list.find(p => p.id === 'AL_RAHMA')
        || list[0]
        || null;
    }

    function isVisitForPartner(v, partnerId){
      if(!v) return false;
      const pid = partnerId || activeDynamicPartnerId || 'AL_RAHMA';
      if(pid === 'AL_RAHMA') return isElrahmaVisit(v);
      return v.partnerId === pid;
    }

    function getPartnerFirebaseUrl(partner){
      if(!partner || partner.id === 'AL_RAHMA') return RH_FIREBASE_URL;
      const slug = String(partner.id || 'partner').replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase();
      return 'https://firestore.googleapis.com/v1/projects/aahl-lab/databases/(default)/documents/lis_labs/aahl-lab-v1/lab_to_lab/partner_' + slug;
    }

    function getPartnerPortalUrl(partner){
      let base = '';
      try{
        if(location.protocol === 'http:' || location.protocol === 'https:'){
          base = location.origin + location.pathname.replace(/[^/]*$/, '');
        }
      }catch(e){}
      if(!partner || partner.id === 'AL_RAHMA') return base + 'r.html';
      return base + 'p.html?lab=' + encodeURIComponent(partner.id);
    }

    function getPartnerPin(partner){
      if(!partner || partner.id === 'AL_RAHMA') return getElrahmaPortalPin();
      return String(partner.portalPin || '2028').trim() || '2028';
    }

    function renderDynamicL2LNav(){
      const subWrap = document.getElementById('l2lDynamicPartnersSub');
      const tabWrap = document.getElementById('l2lDynamicPartnersTabs');
      const customPartners = (state && Array.isArray(state.partners) ? state.partners : []).filter(p => p && p.id !== 'AL_RAHMA');

      if(subWrap){
        subWrap.innerHTML = customPartners.map(p => {
          const cnt = (state.visits || []).filter(v => v.partnerId === p.id).length;
          const act = (l2lPartner === p.id) ? ' active' : '';
          return `<button type="button" class="sb-item${act}" data-l2l-partner="${bcEsc(p.id)}" title="${bcEsc(p.name)}">
            <span class="sb-text">🏥 ${bcEsc(p.name)}</span>
            <span class="sb-count" style="background:#0284c7;color:#fff">${cnt}</span>
          </button>`;
        }).join('');
      }

      if(tabWrap){
        tabWrap.innerHTML = customPartners.map(p => {
          const act = (l2lPartner === p.id) ? ' active' : '';
          return `<button type="button" class="l2l-ptab${act}" data-l2l-switch="${bcEsc(p.id)}">🏥 ${bcEsc(p.name)}</button>`;
        }).join('');
      }

      // Refresh New Visit partner dropdown if present
      if(typeof populatePartnerDropdown === 'function'){
        try{ populatePartnerDropdown(); }catch(e){}
      }else{
        const sel = document.getElementById('regPartnerId');
        if(sel && state && Array.isArray(state.partners)){
          const curVal = sel.value;
          sel.innerHTML = state.partners.map(p => `<option value="${bcEsc(p.id)}">${bcEsc(p.name)} (${bcEsc(p.priceListName || 'PRICE 2026')})</option>`).join('');
          if(curVal && state.partners.some(p => p.id === curVal)) sel.value = curVal;
        }
      }
    }

    // Event delegation for dynamically created switcher tabs
    document.getElementById('l2lHeroPartnersBar')?.addEventListener('click', e => {
      const sw = e.target.closest('[data-l2l-switch]');
      if(sw) openL2LPartner(sw.dataset.l2lSwitch);
    });

    // Open Add New Partner Modal
    function openAddPartnerModal(){
      const n = document.getElementById('newPName');
      const pin = document.getElementById('newPPin');
      const ph = document.getElementById('newPPhone');
      if(n) n.value = '';
      if(pin) pin.value = String(2028 + ((state.partners || []).length));
      if(ph) ph.value = '';
      document.getElementById('addPartnerModal').style.display = 'flex';
      setTimeout(() => { if(n) n.focus(); }, 60);
    }
    document.getElementById('btnAddL2LPartner')?.addEventListener('click', openAddPartnerModal);
    document.getElementById('btnAddL2LPartnerHero')?.addEventListener('click', openAddPartnerModal);
    document.getElementById('addPartnerClose')?.addEventListener('click', () => {
      document.getElementById('addPartnerModal').style.display = 'none';
    });

    document.getElementById('saveNewPartnerBtn')?.addEventListener('click', async () => {
      const name = (document.getElementById('newPName')?.value || '').trim();
      if(!name){
        if(typeof toast === 'function') toast('اكتب اسم المعمل الشريك أولاً');
        return;
      }
      const billingMode = document.getElementById('newPBilling')?.value || 'daily';
      const portalPin = (document.getElementById('newPPin')?.value || '').trim() || '2028';
      const base = document.getElementById('newPPriceBase')?.value || 'rahma';
      const disc = Math.max(0, Math.min(80, parseFloat(document.getElementById('newPDisc')?.value || '30') || 0));
      const phone = (document.getElementById('newPPhone')?.value || '').trim();

      const slugBase = 'LAB_' + Date.now().toString(36).toUpperCase();
      const rhRef = (state.partners || []).find(p => p.id === 'AL_RAHMA') || DEFAULT_PARTNERS[0];
      const prices = {};
      const bundlePrices = {};

      if(base === 'rahma' && rhRef){
        Object.assign(prices, rhRef.prices || {});
        Object.assign(bundlePrices, rhRef.bundlePrices || {});
      }else{
        const mult = base === 'discount' ? (1 - disc / 100) : 1;
        (state.catalog || []).forEach(t => {
          prices[t.code] = Math.round((t.price || 0) * mult);
        });
        (BUNDLES || []).forEach(b => {
          bundlePrices[b.id] = Math.round((b.price || 0) * mult);
        });
      }

      const newPartner = {
        id: slugBase,
        name,
        priceListName: base === 'rahma' ? 'PRICE 2026' : (base === 'discount' ? `خصم ${disc}%` : 'Standard'),
        billingMode,
        portalPin,
        phone,
        prices,
        bundlePrices
      };

      state.partners = state.partners || [];
      state.partners.push(newPartner);
      saveState();
      renderDynamicL2LNav();
      document.getElementById('addPartnerModal').style.display = 'none';
      openL2LPartner(newPartner.id);
      await partnerPushToFirebase(newPartner.id, true, true);
      if(typeof toast === 'function') toast(`تم إنشاء شريك «${name}» وتفعيل بوابته بنجاح!`);
    });

    // Override getElrahmaPartner so price modal works for ANY active partner
    getElrahmaPartner = function(){ return getActiveL2LPartner(); };

    // Daily filter mode buttons
    function setRhFilterMode(mode, customDate){
      rhFilterMode = mode || 'today';
      const dateEl = document.getElementById('rhDayDate');
      if(mode === 'today' && dateEl) dateEl.value = todayISO();
      else if(mode === 'yesterday' && dateEl) dateEl.value = yesterdayISO();
      else if(mode === 'date' && customDate && dateEl) dateEl.value = customDate;

      document.querySelectorAll('[data-rh-mode]').forEach(btn => {
        const isAct = btn.dataset.rhMode === rhFilterMode;
        btn.classList.toggle('teal', isAct);
        btn.classList.toggle('sec', !isAct);
      });
      rhRenderVisits();
    }

    document.querySelectorAll('[data-rh-mode]').forEach(btn => {
      btn.addEventListener('click', () => setRhFilterMode(btn.dataset.rhMode));
    });
    document.getElementById('rhDayDate')?.addEventListener('change', e => {
      if(e.target.value) setRhFilterMode('date', e.target.value);
    });

    function getPartnerVisitsAll(pid){
      return ((typeof state !== 'undefined' ? state : window.state)?.visits || [])
        .filter(v => isVisitForPartner(v, pid))
        .sort((a, b) => String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || '')));
    }

    function getActivePartnerVisitsFiltered(){
      const q = (document.getElementById('rhSearch')?.value || '').trim().toLowerCase();
      const st = (document.getElementById('rhStatus')?.value || 'all');
      const dayVal = (document.getElementById('rhDayDate')?.value || todayISO()).trim();
      const map = getCatalogMap();

      return getPartnerVisitsAll(activeDynamicPartnerId).filter(v => {
        const vDay = String(v.date || v.createdAt || '').slice(0, 10);
        const net = Number(v.net ?? v.netTotal ?? v.total ?? 0);
        const paid = Number(v.paid ?? 0);
        const due = Math.max(0, net - paid);

        if(rhFilterMode === 'today' && vDay !== todayISO()) return false;
        if(rhFilterMode === 'yesterday' && vDay !== yesterdayISO()) return false;
        if(rhFilterMode === 'date' && dayVal && vDay !== dayVal) return false;
        if(rhFilterMode === 'unpaid' && due <= 0) return false;

        const isDone = (v.status === 'approved' || v.status === 'verified' || v.status === 'completed' || v.status === 'printed');
        if(st === 'completed' && !isDone) return false;
        if(st === 'pending' && isDone) return false;

        if(!q) return true;
        const pat = getPatient(v.patientId);
        const testsStr = (collapseCbcTestDisplay(v.tests, map, { useName: true }) + ' ' + (v.tests || []).map(c => (map[c] && map[c].name) || c).join(' ')).toLowerCase();
        return (pat && (pat.name || '').toLowerCase().includes(q))
          || (v.id || '').toLowerCase().includes(q)
          || testsStr.includes(q);
      });
    }

    // Override rhRenderVisits with Daily Instant Settlement UI (اليوم بيومه)
    rhRenderVisits = function(){
      const wrap = document.getElementById('rhVisitsWrap');
      const kpiRow = document.getElementById('rhKpiRow');
      const ledgerWrap = document.getElementById('rhDailyLedgerWrap');
      if(!wrap) return;

      const partner = getActiveL2LPartner();
      const pName = (partner && partner.name) || 'الرحمة';
      const isDaily = !(partner && partner.billingMode === 'claims');

      const tEl = document.getElementById('rhPaneTitle');
      const sEl = document.getElementById('rhPaneSub');
      if(tEl) tEl.textContent = isDaily ? `🏥 ${pName} — حساب يومي فوري (اليوم بيومه)` : `🏥 ${pName} — Lab to Lab (مطالبات مجمّعة)`;
      if(sEl) sEl.textContent = isDaily
        ? `كل زيارة باسم «${pName}» تظهر هنا لتسوية حساب اليوم فوراً (كاش/انستاباي) ومزامنة النتائج الجاهزة مع البوابة.`
        : `كل زيارة باسم «${pName}» تظهر هنا لمتابعة النتائج والمزامنة مع البوابة وطباعة المطالبات.`;

      const dateInp = document.getElementById('rhDayDate');
      if(dateInp && !dateInp.value) dateInp.value = todayISO();

      const list = getActivePartnerVisitsFiltered();
      const map = getCatalogMap();
      let doneCnt = 0, totalAmt = 0, paidAmt = 0, dueAmt = 0, unpaidCnt = 0;
      list.forEach(v => {
        const isDone = (v.status === 'approved' || v.status === 'verified' || v.status === 'completed' || v.status === 'printed');
        if(isDone) doneCnt++;
        const net = Number(v.net ?? v.netTotal ?? v.total ?? 0);
        const paid = Number(v.paid ?? 0);
        const due = Math.max(0, net - paid);
        totalAmt += net;
        paidAmt += Math.min(net, paid);
        dueAmt += due;
        if(due > 0) unpaidCnt++;
      });

      const allPartnerVisits = getPartnerVisitsAll(activeDynamicPartnerId);
      const allUnpaidVisits = allPartnerVisits.filter(v => Math.max(0, Number(v.net ?? v.netTotal ?? v.total ?? 0) - Number(v.paid ?? 0)) > 0);
      const allDueAmt = allUnpaidVisits.reduce((a, v) => a + Math.max(0, Number(v.net ?? v.netTotal ?? v.total ?? 0) - Number(v.paid ?? 0)), 0);

      const modeLabel = rhFilterMode === 'today' ? 'اليوم' : rhFilterMode === 'yesterday' ? 'أمس' : rhFilterMode === 'unpaid' ? 'غير المسدد' : rhFilterMode === 'date' ? (dateInp ? dateInp.value : '') : 'كل الأيام';

      // Sync Hero & Inline Bulk Settle buttons dynamically
      const syncSettleBtn = (btn) => {
        if(!btn) return;
        if(dueAmt > 0){
          btn.disabled = false;
          btn.style.opacity = '1';
          btn.textContent = `💵 تسديد الكل (${unpaidCnt} · ${dueAmt.toLocaleString('en-US')} ج.م)`;
        }else if(allDueAmt > 0){
          btn.disabled = false;
          btn.style.opacity = '1';
          btn.textContent = `💵 تسديد كل غير المسدد (${allUnpaidVisits.length} · ${allDueAmt.toLocaleString('en-US')} ج.م)`;
        }else{
          btn.disabled = true;
          btn.style.opacity = '.65';
          btn.textContent = '✅ الكل مسدد';
        }
      };
      syncSettleBtn(document.getElementById('rhBtnSettleDay'));
      syncSettleBtn(document.getElementById('rhBtnSettleAllInline'));

      if(kpiRow){
        kpiRow.innerHTML =
          `<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px"><div style="font-size:11.5px;color:#94a3b8;font-weight:700">حالات (${bcEsc(modeLabel)})</div><div style="font-size:22px;font-weight:900;color:#2dd4bf">${list.length} <span style="font-size:12px;color:#4ade80;font-weight:700">(${doneCnt} جاهزة)</span></div></div>` +
          `<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px"><div style="font-size:11.5px;color:#94a3b8;font-weight:700">الإجمالي المطلوب</div><div style="font-size:22px;font-weight:900;color:#f8fafc">${totalAmt.toLocaleString('en-US')} <span style="font-size:12px">ج.م</span></div></div>` +
          `<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px"><div style="font-size:11.5px;color:#94a3b8;font-weight:700">المدفوع فوراً</div><div style="font-size:22px;font-weight:900;color:#4ade80">${paidAmt.toLocaleString('en-US')} <span style="font-size:12px">ج.م</span></div></div>` +
          `<div style="background:#0f172a;border:1px solid ${dueAmt > 0 ? '#f59e0b' : '#10b981'};border-radius:12px;padding:12px;display:flex;flex-direction:column;justify-content:space-between;gap:8px"><div><div style="font-size:11.5px;color:#94a3b8;font-weight:700">المتبقي (لم يُسدّد)</div><div style="font-size:22px;font-weight:900;color:${dueAmt > 0 ? '#fbbf24' : '#4ade80'}">${dueAmt > 0 ? (dueAmt.toLocaleString('en-US') + ' ج.م') : '✅ خالص'}</div></div>${dueAmt > 0 ? `<button type="button" class="bc-btn mini" data-rh-settle-scope="filtered" style="background:linear-gradient(135deg,#059669,#047857);color:#fff;font-weight:800;width:100%;justify-content:center">💵 تسديد الكل دفعة واحدة (${unpaidCnt})</button>` : (allDueAmt > 0 ? `<button type="button" class="bc-btn mini" data-rh-settle-scope="all" style="background:linear-gradient(135deg,#059669,#047857);color:#fff;font-weight:800;width:100%;justify-content:center">💵 تسديد كل الأيام (${allDueAmt.toLocaleString('en-US')} ج.م)</button>` : '')}</div>`;
      }

      if(!list.length){
        wrap.innerHTML = `<div style="text-align:center;padding:24px;color:var(--muted,#94a3b8);border:1px dashed var(--border,#334155);border-radius:12px">لا توجد زيارات لشريك «${bcEsc(pName)}» في (${bcEsc(modeLabel)}).<br><small>اضغط <b>كل الأيام</b> أو اختر تاريخاً آخر من دفتر الأيام بالأسفل.</small></div>`;
      }else{
        wrap.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:12.5px">
          <thead><tr style="background:#0f172a;color:#e2e8f0">
            <th style="padding:9px;text-align:right;border-bottom:1px solid #1e293b">التاريخ</th>
            <th style="padding:9px;text-align:right;border-bottom:1px solid #1e293b">المريض</th>
            <th style="padding:9px;text-align:right;border-bottom:1px solid #1e293b">التحاليل</th>
            <th style="padding:9px;text-align:center;border-bottom:1px solid #1e293b">النتائج</th>
            <th style="padding:9px;text-align:center;border-bottom:1px solid #1e293b">الحساب الفوري</th>
            <th style="padding:9px;text-align:center;border-bottom:1px solid #1e293b">إجراءات</th>
          </tr></thead>
          <tbody>` + list.map(v => {
            const pat = getPatient(v.patientId) || {};
            const vDay = String(v.date || v.createdAt || '').slice(0, 10);
            const tNames = collapseCbcTestDisplay(v.tests, map, { useName: false, maxItems: 5, sep: ', ' });
            const resCnt = Object.keys(v.results || {}).filter(k => !k.endsWith('__num') && String(v.results[k] || '').trim() !== '').length;
            const net = Number(v.net ?? v.netTotal ?? v.total ?? 0);
            const paid = Number(v.paid ?? 0);
            const due = Math.max(0, net - paid);
            const payBadge = due <= 0
              ? `<span style="background:rgba(16,185,129,.16);color:#059669;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:800">✅ مدفوع (${net} ج.م)</span>`
              : (paid > 0
                ? `<span style="background:rgba(245,158,11,.18);color:#d97706;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:800">دفع ${paid} · متبقي ${due} ج.م</span>`
                : `<span style="background:rgba(239,68,68,.15);color:#dc2626;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:800">⏳ غير مدفوع (${net} ج.م)</span>`);

            return `<tr style="border-bottom:1px solid var(--border,#1e293b)">
              <td style="padding:8px 9px;color:var(--muted,#64748b);font-family:var(--font-mono,monospace);font-size:11.5px;white-space:nowrap">${bcEsc(vDay)}</td>
              <td style="padding:8px 9px;color:var(--text,#0f172a);font-weight:700">${bcEsc(pat.name || '—')}<div style="font-size:10.5px;color:var(--muted,#64748b);font-family:var(--font-mono,monospace)">${bcEsc(v.id)}</div></td>
              <td style="padding:8px 9px;color:var(--text,#334155);font-size:12px;font-weight:600">${bcEsc(tNames)}</td>
              <td style="padding:8px 9px;text-align:center"><span style="display:inline-flex;align-items:center;gap:4px;white-space:nowrap;background:${resCnt > 0 ? 'rgba(13,148,136,.15)' : 'rgba(148,163,184,.16)'};color:${resCnt > 0 ? 'var(--teal-dark,#0f766e)' : 'var(--muted,#64748b)'};padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700">${resCnt > 0 ? `✅ ${resCnt} نتيجة` : 'قيد العمل'}</span></td>
              <td style="padding:8px 9px;text-align:center">${payBadge}</td>
              <td style="padding:8px 9px;text-align:center;white-space:nowrap">
                ${due > 0 ? `<button type="button" class="bc-btn mini" data-rh-pay="${bcEsc(v.id)}" style="background:#059669;color:#fff;margin-left:4px" title="تسديد كامل المبلغ فوراً">💵 تسديد</button>` : ''}
                <button type="button" class="bc-btn mini sec" data-rh-editpay="${bcEsc(v.id)}" style="margin-left:4px" title="تعديل المبلغ المدفوع">✏️</button>
                <button type="button" class="bc-btn mini teal" data-rh-bench="${bcEsc(v.id)}" style="margin-left:4px">🧪 نتائج</button>
                <button type="button" class="bc-btn mini sec" data-rh-rep="${bcEsc(v.id)}">📄 تقرير</button>
              </td>
            </tr>`;
          }).join('') + `</tbody></table>`;
      }

      // Render Day-by-Day Ledger Summary
      if(ledgerWrap){
        const byDay = new Map();
        allPartnerVisits.forEach(v => {
          const d = String(v.date || v.createdAt || '').slice(0, 10) || '—';
          if(!byDay.has(d)) byDay.set(d, { day: d, count: 0, net: 0, paid: 0, due: 0 });
          const g = byDay.get(d);
          const n = Number(v.net ?? v.netTotal ?? v.total ?? 0);
          const p = Number(v.paid ?? 0);
          g.count++;
          g.net += n;
          g.paid += Math.min(n, p);
          g.due += Math.max(0, n - p);
        });
        const daysArr = Array.from(byDay.values()).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 30);
        const unpaidDays = daysArr.filter(x => x.due > 0).length;
        const ub = document.getElementById('rhUnpaidDaysBadge');
        if(ub) ub.innerHTML = unpaidDays > 0
          ? `<span style="color:#d97706;font-weight:800">⚠️ يوجد ${unpaidDays} يوم به رصيد غير مسدد (${allDueAmt.toLocaleString('en-US')} ج.م)</span>`
          : `<span style="color:#059669;font-weight:800">✅ جميع الأيام مسددة بالكامل</span>`;
        const ledgerAllBtn = document.getElementById('rhBtnSettleAllLedger');
        if(ledgerAllBtn){
          ledgerAllBtn.style.display = allDueAmt > 0 ? 'inline-flex' : 'none';
          ledgerAllBtn.textContent = `💵 تسديد كل الأيام دفعة واحدة (${allDueAmt.toLocaleString('en-US')} ج.م)`;
        }

        if(!daysArr.length){
          ledgerWrap.innerHTML = '<div style="font-size:12px;color:var(--muted,#64748b);padding:8px">لا توجد أيام مسجلة بعد.</div>';
        }else{
          ledgerWrap.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:12px">
            <thead><tr style="background:#0f172a;color:#e2e8f0">
              <th style="padding:7px 9px;text-align:right">اليوم</th>
              <th style="padding:7px 9px;text-align:center">الحالات</th>
              <th style="padding:7px 9px;text-align:center">إجمالي اليوم</th>
              <th style="padding:7px 9px;text-align:center">المدفوع</th>
              <th style="padding:7px 9px;text-align:center">المتبقي</th>
              <th style="padding:7px 9px;text-align:center">الحالة</th>
              <th style="padding:7px 9px;text-align:center">إجراءات</th>
            </tr></thead>
            <tbody>` + daysArr.map(d => `<tr style="border-top:1px solid var(--border,#1e293b)">
              <td style="padding:7px 9px;font-family:var(--font-mono,monospace);color:var(--text,#0f172a);font-weight:700">${bcEsc(d.day)}</td>
              <td style="padding:7px 9px;text-align:center;color:var(--muted,#64748b);font-weight:700">${d.count}</td>
              <td style="padding:7px 9px;text-align:center;color:var(--text,#0f172a);font-weight:700">${d.net.toLocaleString('en-US')} ج.م</td>
              <td style="padding:7px 9px;text-align:center;color:#059669;font-weight:700">${d.paid.toLocaleString('en-US')} ج.م</td>
              <td style="padding:7px 9px;text-align:center;color:${d.due > 0 ? '#d97706' : '#059669'};font-weight:800">${d.due.toLocaleString('en-US')} ج.م</td>
              <td style="padding:7px 9px;text-align:center">${d.due <= 0 ? '<span style="color:#059669;font-weight:800">✅ خالص</span>' : '<span style="color:#d97706;font-weight:800">⏳ متبقي</span>'}</td>
              <td style="padding:7px 9px;text-align:center;white-space:nowrap">
                ${d.due > 0 ? `<button type="button" class="bc-btn mini" data-rh-settleday="${bcEsc(d.day)}" style="background:#059669;color:#fff;margin-left:4px" title="تسديد كل حالات يوم ${bcEsc(d.day)} دفعة واحدة">💵 تسديد اليوم</button>` : ''}
                <button type="button" class="bc-btn mini sec" data-rh-openday="${bcEsc(d.day)}">فتح اليوم</button>
              </td>
            </tr>`).join('') + `</tbody></table>`;
        }
      }
    };

    function settlePartnerVisitsBatch(targetVisits, scopeLabel){
      const unpaid = (targetVisits || []).filter(v => Math.max(0, Number(v.net ?? v.netTotal ?? v.total ?? 0) - Number(v.paid ?? 0)) > 0);
      if(!unpaid.length){
        if(typeof toast === 'function') toast('كل الحالات مسددة بالفعل ✅', 'ok');
        return;
      }
      const method = document.getElementById('rhPayMethodBatch')?.value || 'Cash';
      const totalDue = unpaid.reduce((a, v) => a + Math.max(0, Number(v.net ?? v.netTotal ?? v.total ?? 0) - Number(v.paid ?? 0)), 0);
      const pName = (getActiveL2LPartner()?.name) || 'الرحمة';
      if(!confirm(`تأكيد تسديد ${unpaid.length} حالة لـ «${pName}» (${scopeLabel})\nالإجمالي المطلوب سداده: ${totalDue.toLocaleString('en-US')} ج.م\nطريقة الدفع: ${method}`)) return;
      const nowIso = new Date().toISOString();
      unpaid.forEach(v => {
        const net = Number(v.net ?? v.netTotal ?? v.total ?? 0);
        v.net = net;
        v.netTotal = net;
        v.paid = net;
        v.paymentMethod = method;
        v.paidAt = nowIso;
        v.updatedAt = nowIso;
      });
      saveState();
      rhRenderVisits();
      if(typeof renderAll === 'function') renderAll();
      if(typeof rhScheduleAutoSync === 'function') rhScheduleAutoSync();
      if(typeof logAudit === 'function') logAudit('Partner Batch Settle', `${pName} (${scopeLabel}): ${unpaid.length} visits, ${totalDue} EGP (${method})`);
      if(typeof toast === 'function') toast(`✅ تم تسديد ${unpaid.length} حالة دفعة واحدة (${totalDue.toLocaleString('en-US')} ج.م — ${method})`, 'ok');
    }

    function runRhSettleCurrentOrAll(forceAll){
      const filtered = getActivePartnerVisitsFiltered();
      const filteredUnpaid = filtered.filter(v => Math.max(0, Number(v.net ?? v.netTotal ?? v.total ?? 0) - Number(v.paid ?? 0)) > 0);
      if(!forceAll && filteredUnpaid.length){
        const dateInp = document.getElementById('rhDayDate');
        const lbl = rhFilterMode === 'today' ? 'حالات اليوم' : rhFilterMode === 'yesterday' ? 'حالات أمس' : rhFilterMode === 'unpaid' ? 'الحالات غير المسددة' : rhFilterMode === 'date' ? ('يوم ' + (dateInp ? dateInp.value : '')) : 'كل الأيام';
        settlePartnerVisitsBatch(filteredUnpaid, lbl);
        return;
      }
      const allVisits = getPartnerVisitsAll(activeDynamicPartnerId);
      settlePartnerVisitsBatch(allVisits, 'كل الأيام غير المسددة');
    }

    // Instant Per-Visit Payment, Edit Paid, Open Day, Settle Day, & Batch Settle All
    document.addEventListener('click', e => {
      const payBtn = e.target.closest('[data-rh-pay]');
      if(payBtn){
        const v = (state.visits || []).find(x => x.id === payBtn.dataset.rhPay);
        if(v){
          const net = Number(v.net ?? v.netTotal ?? v.total ?? 0);
          v.net = net;
          v.netTotal = net;
          v.paid = net;
          v.paymentMethod = document.getElementById('rhPayMethodBatch')?.value || 'Cash';
          v.paidAt = new Date().toISOString();
          v.updatedAt = v.paidAt;
          saveState();
          rhRenderVisits();
          if(typeof renderAll === 'function') renderAll();
          if(typeof rhScheduleAutoSync === 'function') rhScheduleAutoSync();
          if(typeof toast === 'function') toast(`تم التسديد الفوري (${net} ج.م — ${v.paymentMethod})`, 'ok');
        }
        return;
      }
      const edBtn = e.target.closest('[data-rh-editpay]');
      if(edBtn){
        const v = (state.visits || []).find(x => x.id === edBtn.dataset.rhEditpay);
        if(v){
          const net = Number(v.net ?? v.netTotal ?? v.total ?? 0);
          const ans = prompt(`تعديل المبلغ المدفوع لهذه الحالة (الإجمالي: ${net} ج.م):`, String(v.paid ?? 0));
          if(ans !== null){
            const num = Math.max(0, Math.min(net, parseFloat(ans) || 0));
            v.paid = num;
            v.paymentMethod = document.getElementById('rhPayMethodBatch')?.value || v.paymentMethod || 'Cash';
            v.updatedAt = new Date().toISOString();
            saveState();
            rhRenderVisits();
            if(typeof renderAll === 'function') renderAll();
            if(typeof rhScheduleAutoSync === 'function') rhScheduleAutoSync();
            if(typeof toast === 'function') toast(`تم تحديث المدفوع إلى ${num} ج.م`, 'ok');
          }
        }
        return;
      }
      const settleScopeBtn = e.target.closest('[data-rh-settle-scope]');
      if(settleScopeBtn){
        runRhSettleCurrentOrAll(settleScopeBtn.dataset.rhSettleScope === 'all');
        return;
      }
      const settleDayBtn = e.target.closest('[data-rh-settleday]');
      if(settleDayBtn){
        const targetDay = settleDayBtn.dataset.rhSettleday;
        const dayVisits = getPartnerVisitsAll(activeDynamicPartnerId).filter(v => String(v.date || v.createdAt || '').slice(0, 10) === targetDay);
        settlePartnerVisitsBatch(dayVisits, 'يوم ' + targetDay);
        return;
      }
      const odBtn = e.target.closest('[data-rh-openday]');
      if(odBtn){
        setRhFilterMode('date', odBtn.dataset.rhOpenday);
      }
    });

    document.getElementById('rhBtnSettleDay')?.addEventListener('click', () => runRhSettleCurrentOrAll(false));
    document.getElementById('rhBtnSettleAllInline')?.addEventListener('click', () => runRhSettleCurrentOrAll(false));
    document.getElementById('rhBtnSettleAllLedger')?.addEventListener('click', () => runRhSettleCurrentOrAll(true));

    // Update New Visit button to pre-select the active dynamic partner (and default to Cash for daily partners!)
    const _rhNewBtn = document.getElementById('rhBtnNewVisit');
    if(_rhNewBtn){
      const _clone = _rhNewBtn.cloneNode(true);
      _rhNewBtn.parentNode.replaceChild(_clone, _rhNewBtn);
      _clone.addEventListener('click', () => {
        const p = getActiveL2LPartner();
        switchView('register');
        renderDynamicL2LNav();
        const partnerModeBtn = document.querySelector('#regLabModeSeg [data-l2l-mode="partner"]');
        if(partnerModeBtn) partnerModeBtn.click();
        const pSel = document.getElementById('regPartnerId');
        if(pSel && p){
          pSel.value = p.id;
          pSel.dispatchEvent(new Event('change'));
        }
      });
    }

    // Universal Partner Cloud Push (works for AL_RAHMA -> lab_to_lab/elrahma AND any new partner -> lab_to_lab/partner_<id>)
    function buildPartnerPortalPayload(partner){
      const pid = partner ? partner.id : 'AL_RAHMA';
      // Always preserve El-Rahma's full portal payload (priceList, bundles, receivedOrderIds, orderId, priceBreakdown)
      if(pid === 'AL_RAHMA'){
        const rhPayload = buildElrahmaPortalPayload();
        rhPayload.partnerName = (partner && partner.name) || 'الرحمة';
        return rhPayload;
      }
      const map = getCatalogMap();
      const pVisits = getPartnerVisitsAll(pid);
      const readyVisits = [];

      pVisits.forEach(v => {
        const pat = getPatient(v.patientId) || {};
        const resObj = v.results || {};
        const rows = [];

        (v.tests || []).forEach(code => {
          const test = map[code];
          if(!test) return;
          if(test.type === 'structured' && Array.isArray(test.fields)){
            const nestedObj = (resObj[code] && typeof resObj[code] === 'object') ? resObj[code] : null;
            test.fields.forEach(fld => {
              const fVal = (nestedObj && nestedObj[fld.key] !== undefined && nestedObj[fld.key] !== null && String(nestedObj[fld.key]).trim() !== '')
                ? nestedObj[fld.key]
                : resObj[code + '__' + fld.key];
              if(fVal !== undefined && fVal !== null && String(fVal).trim() !== ''){
                rows.push({
                  dept: test.dept || test.name || 'General',
                  name: `${test.name} — ${fld.label}`,
                  result: String(fVal).trim(),
                  unit: fld.unit || '',
                  ref: fld.normal || '',
                  flag: 'N'
                });
              }
            });
            return;
          }
          const rawVal = resObj[code];
          const hasMicro = !!(v.microReports && v.microReports[code]);
          if((rawVal === undefined || rawVal === null || String(rawVal).trim() === '') && !hasMicro) return;
          const spec = (typeof resolveTestSpec === 'function')
            ? resolveTestSpec(test, pat, v)
            : { name: test.name, unit: test.unit || '', refText: test.normalText || '' };
          const numComp = resObj[code + '__num'];
          const baseValStr = (rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '') ? String(rawVal).trim() : 'See Culture Report';
          const displayVal = (numComp !== undefined && numComp !== null && String(numComp).trim() !== '')
            ? `${baseValStr} (${String(numComp).trim()})`
            : baseValStr;
          let flag = 'N';
          if(typeof evalFlag === 'function'){
            const f = evalFlag(baseValStr, test, pat, v);
            if(f === 'HIGH' || f === 'CRIT') flag = 'H';
            else if(f === 'LOW') flag = 'L';
            else if(f === 'ABNORMAL') flag = 'A';
          }
          if(flag === 'N' && test.type !== 'numeric'){
            const lowStr = baseValStr.toLowerCase();
            if(/positive|reactive|detected|present|موجب/i.test(lowStr) && !/non-reactive|negative|not detected|سالب/i.test(lowStr)) flag = 'A';
          }
          rows.push({
            dept: test.dept || 'Laboratory Results',
            name: spec.name || test.name || code,
            result: displayVal,
            unit: spec.unit || test.unit || '',
            ref: spec.refText || test.normalText || '',
            flag,
            microReport: hasMicro ? v.microReports[code] : null
          });
        });

        if(rows.length > 0){
          readyVisits.push({
            visitId: v.id || '',
            status: v.status || 'pending',
            patientName: pat.name || '—',
            age: pat.age != null ? String(pat.age) : '—',
            sex: pat.sex || '—',
            date: String(v.date || v.createdAt || '').slice(0, 10),
            rows
          });
        }
      });

      return {
        partnerName: (partner && partner.name) || 'الرحمة',
        updatedAt: new Date().toISOString(),
        visits: readyVisits
      };
    }

    async function partnerPushToFirebase(partnerId, silent, force){
      const targetPid = partnerId || activeDynamicPartnerId || 'AL_RAHMA';
      const partner = (state.partners || []).find(p => p.id === targetPid) || (targetPid === 'AL_RAHMA' ? { id: 'AL_RAHMA', name: 'الرحمة' } : getActiveL2LPartner());
      if(!partner) return false;
      const payload = buildPartnerPortalPayload(partner);
      if(!force && payload.visits.length === 0) return false;
      const pinScope = (partner.id === 'AL_RAHMA')
        ? 'elrahma'
        : ('partner_' + String(partner.id || 'partner').replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase());
      const pinHash = (window.AAHLAuth && typeof window.AAHLAuth.hashPortalPin === 'function')
        ? await window.AAHLAuth.hashPortalPin(getPartnerPin(partner), pinScope)
        : '';
      payload.portalPinHash = pinHash;
      const url = getPartnerFirebaseUrl(partner);
      const statusEl = document.getElementById('rhSyncStatusBox');
      if(statusEl) statusEl.textContent = `⏳ جاري مزامنة بوابة ${partner.name}...`;
      try{
        const body = {
          fields: {
            partnerName: { stringValue: payload.partnerName || partner.name || 'الرحمة' },
            dataJson: { stringValue: JSON.stringify(payload) },
            portalPinHash: { stringValue: pinHash },
            updatedAt: { stringValue: payload.updatedAt },
            readyCount: { integerValue: String(payload.visits.length) }
          }
        };
        const res = await fetch(url, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        if(!res.ok) throw new Error('HTTP ' + res.status);
        if(statusEl) statusEl.textContent = `✅ تمت مزامنة ${partner.name} (${payload.visits.length} حالة جاهزة)`;
        if(!silent && typeof toast === 'function'){
          toast(`تمت مزامنة بوابة «${partner.name}» بنجاح (${payload.visits.length} حالة جاهزة)`, 'ok');
        }
        return true;
      }catch(err){
        if(statusEl) statusEl.textContent = '⚠️ تعذر الاتصال: ' + (err.message || err);
        if(!silent && typeof toast === 'function') toast('تعذر مزامنة البوابة: ' + (err.message || err), 'err');
        return false;
      }
    }

    // Keep rhPushToFirebase strictly targeting AL_RAHMA and expose both globally on window
    rhPushToFirebase = function(silent, force){ return partnerPushToFirebase('AL_RAHMA', silent, force); };
    window.partnerPushToFirebase = partnerPushToFirebase;
    window.rhPushToFirebase = rhPushToFirebase;

    const _pModalBtn = document.getElementById('rhBtnPortalModal');
    if(_pModalBtn){
      const _c = _pModalBtn.cloneNode(true);
      _pModalBtn.parentNode.replaceChild(_c, _pModalBtn);
      _c.addEventListener('click', () => {
        const partner = getActiveL2LPartner();
        const url = getPartnerPortalUrl(partner);
        const pin = getPartnerPin(partner);
        const pathTail = (!partner || partner.id === 'AL_RAHMA') ? 'elrahma' : ('partner_' + partner.id.toLowerCase());
        const ttl = document.getElementById('rhPortalModalTitle');
        const pth = document.getElementById('rhPortalPathCode');
        const inp = document.getElementById('rhPortalUrlInput');
        const lnk = document.getElementById('rhOpenPortalUrl');
        const pinInp = document.getElementById('rhPortalPinInput');
        if(ttl) ttl.textContent = `🔗 بوابة ${partner ? partner.name : 'الرحمة'} المستقلة`;
        if(pth) pth.textContent = `lis_labs/aahl-lab-v1/lab_to_lab/${pathTail}`;
        if(inp) inp.value = url;
        if(lnk) lnk.href = url;
        if(pinInp) pinInp.value = pin;
        const readyCnt = buildPartnerPortalPayload(partner).visits.length;
        const st = document.getElementById('rhSyncStatusBox');
        if(st) st.textContent = `📊 ${readyCnt} حالة جاهزة للمزامنة`;
        document.getElementById('rhPortalModal').style.display = 'flex';
      });
    }

    const _pSavePush = document.getElementById('rhSaveAndPushBtn');
    if(_pSavePush){
      const _c = _pSavePush.cloneNode(true);
      _pSavePush.parentNode.replaceChild(_c, _pSavePush);
      _c.addEventListener('click', async () => {
        const partner = getActiveL2LPartner();
        const pin = (document.getElementById('rhPortalPinInput')?.value || '').trim() || '2027';
        if(!partner || partner.id === 'AL_RAHMA'){
          state.settings.elrahmaPortalPin = pin;
        }else{
          partner.portalPin = pin;
        }
        saveState();
        await partnerPushToFirebase(partner ? partner.id : 'AL_RAHMA', false, true);
      });
    }

    const _pPriceBtn = document.getElementById('rhBtnPriceModal');
    if(_pPriceBtn){
      const _c = _pPriceBtn.cloneNode(true);
      _pPriceBtn.parentNode.replaceChild(_c, _pPriceBtn);
      _c.addEventListener('click', () => {
        const partner = getActiveL2LPartner();
        const ttl = document.getElementById('rhPriceModalTitle');
        if(ttl) ttl.textContent = `💲 قائمة أسعار ${partner ? partner.name : 'الرحمة'} (${partner && partner.priceListName ? partner.priceListName : 'PRICE 2026'})`;
        const s = document.getElementById('rhPriceSearch');
        if(s) s.value = '';
        renderElrahmaPriceModal();
        document.getElementById('rhPriceModal').style.display = 'flex';
      });
    }

    // Override Daily Statement Print (كشف حساب يومي — اليوم بيومه)
    const _pPrintBtn = document.getElementById('rhBtnPrintClaim');
    if(_pPrintBtn){
      const _c = _pPrintBtn.cloneNode(true);
      _pPrintBtn.parentNode.replaceChild(_c, _pPrintBtn);
      _c.addEventListener('click', () => {
        const partner = getActiveL2LPartner();
        const pName = (partner && partner.name) || 'الرحمة';
        const list = getActivePartnerVisitsFiltered();
        if(!list.length){ if(typeof toast === 'function') toast(`لا توجد حالات لـ «${pName}» للطباعة`); return; }
        const map = getCatalogMap();
        let totalAmt = 0, paidAmt = 0, dueAmt = 0;
        list.forEach(v => {
          const n = Number(v.net ?? v.netTotal ?? v.total ?? 0);
          const p = Number(v.paid ?? 0);
          totalAmt += n; paidAmt += Math.min(n, p); dueAmt += Math.max(0, n - p);
        });
        const dayStr = (rhFilterMode === 'today') ? todayISO() : (rhFilterMode === 'yesterday') ? yesterdayISO() : (rhFilterMode === 'date' ? (document.getElementById('rhDayDate')?.value || todayISO()) : 'كشف شامل');
        const rowsHtml = list.map((v, idx) => {
          const pat = getPatient(v.patientId) || {};
          const tests = collapseCbcTestDisplay(v.tests, map, { useName: true, sep: ' + ' });
          const n = Number(v.net ?? v.netTotal ?? v.total ?? 0);
          const p = Math.min(n, Number(v.paid ?? 0));
          const d = Math.max(0, n - p);
          return `<tr><td>${idx+1}</td><td>${bcEsc(String(v.date || v.createdAt || '').slice(0,10))}</td><td style="text-align:right;font-weight:700">${bcEsc(pat.name || '—')}</td><td style="text-align:right;font-size:11px">${bcEsc(tests)}</td><td><b>${n}</b></td><td style="color:#059669">${p}</td><td style="color:${d>0?'#dc2626':'#059669'};font-weight:700">${d}</td></tr>`;
        }).join('');
        const printHtml = `<div class="a4-page" dir="rtl" style="font-family:Cairo,Tahoma,sans-serif;padding:14mm;color:#0f172a">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0f2342;padding-bottom:10px;margin-bottom:12px">
            <div><div style="font-size:20px;font-weight:900;color:#0f2342">AAHL LAB — Clinical Diagnostic Laboratory</div><div style="font-size:12px;color:#0f766e;font-weight:700">كشف حساب يومي فوري (اليوم بيومه) — ${bcEsc(pName)}</div></div>
            <div style="text-align:left;font-size:12px"><div>التاريخ: <b>${bcEsc(dayStr)}</b></div><div>عدد الحالات: <b>${list.length}</b></div></div>
          </div>
          <table style="width:100%;border-collapse:collapse;font-size:12px;text-align:center" border="1" bordercolor="#cbd5e1">
            <thead><tr style="background:#0f2342;color:#fff"><th style="padding:6px">م</th><th style="padding:6px">التاريخ</th><th style="padding:6px">اسم المريض</th><th style="padding:6px">التحاليل</th><th style="padding:6px">المطلوب</th><th style="padding:6px">المدفوع</th><th style="padding:6px">المتبقي</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
            <tfoot><tr style="background:#f1f5f9;font-weight:900"><td colspan="4" style="padding:8px;text-align:left">الإجمالي (ج.م)</td><td style="padding:8px">${totalAmt.toLocaleString('en-US')}</td><td style="padding:8px;color:#059669">${paidAmt.toLocaleString('en-US')}</td><td style="padding:8px;color:${dueAmt>0?'#dc2626':'#059669'}">${dueAmt.toLocaleString('en-US')}</td></tr></tfoot>
          </table>
          <div style="margin-top:16px;font-size:11px;color:#475569;display:flex;justify-content:space-between">
            <span>Powered &amp; Supervised by Dr. Ahmed Saleh · 📞 01150045554</span>
            <span>الحالة: ${dueAmt <= 0 ? '✅ مسدد بالكامل' : ('⏳ متبقي ' + dueAmt.toLocaleString('en-US') + ' ج.م')}</span>
          </div>
        </div>`;
        bcCurrentPrintTitle = `حساب يومي ${pName} - ${dayStr}`;
        document.getElementById('bcPreviewPages').innerHTML = printHtml;
        document.getElementById('bcPreviewMsg').textContent = `كشف حساب يومي ${pName} (${dayStr}) — المطلوب: ${totalAmt} | المدفوع: ${paidAmt} | المتبقي: ${dueAmt} ج.م`;
        document.getElementById('bcPreviewOverlay').classList.add('open');
      });
    }

    // Boot dynamic partners nav & today's date default
    setTimeout(() => {
      try{
        const dEl = document.getElementById('rhDayDate');
        if(dEl && !dEl.value) dEl.value = todayISO();
        renderDynamicL2LNav();
        updateL2LBadges();
      }catch(e){}
    }, 350);


    document.addEventListener('click', e => {
      const bBtn = e.target.closest('[data-rh-bench]');
      if(bBtn){
        ui.benchVisitId = bBtn.dataset.rhBench;
        switchView('bench');
        return;
      }
      const rBtn = e.target.closest('[data-rh-rep]');
      if(rBtn){
        openReportModal(rBtn.dataset.rhRep);
        return;
      }
    });

    bcLoad();
    if(bcReconcileLocalBatchesAndClaims() || bcHealZeroClaims()) bcSave(true);
    updateL2LBadges();
    bcUpdateProgressAndHero();

    // Auto-pull / deep case-level merge from Firebase on startup (syncs completed results from portal & other devices!)
    (async function bcAutoPullOnBoot(){
      try{
        const res = await fetch(bcGetFirestoreDocUrl() + '?t=' + Date.now(), { cache: 'no-store' });
        if(res.ok){
          const doc = await res.json();
          const raw = doc && doc.fields && doc.fields.dataJson && doc.fields.dataJson.stringValue;
          if(raw){
            const parsed = JSON.parse(raw);
            const cloudBatches = Array.isArray(parsed.batches) ? parsed.batches : [];
            const cloudClaims  = Array.isArray(parsed.claims) ? parsed.claims : [];
            const localEmpty = (!bcStore.batches || bcStore.batches.length === 0) && (!bcStore.claims || bcStore.claims.length === 0);
            if(cloudBatches.length || cloudClaims.length){
              const changed = bcMergeCloudPayload(cloudBatches, cloudClaims, { preferCloud: localEmpty });
              if(parsed.portalPin && (!bcStore.portalPin || localEmpty)) bcStore.portalPin = parsed.portalPin;
              if(changed || localEmpty){
                bcSave(true);
                bcRenderAll();
                bcUpdateProgressAndHero();
                if(localEmpty && typeof toast === 'function'){
                  toast(`☁️ تم استرجاع ${bcStore.batches.length} دفعة و${bcStore.claims.length} مطالبة تلقائياً من السحابة`, 'ok');
                }
              }
            }
          }
        }
      }catch(e){}
      bcCloudHydrated = true;
      if(bcReconcileLocalBatchesAndClaims() || bcHealZeroClaims()){
        bcSave(true);
        bcRenderAll();
        bcUpdateProgressAndHero();
      }
    })();

    // Keep Blockchain batches/claims silently updated from Firebase when returning to tab
    document.addEventListener('visibilitychange', () => {
      if(!document.hidden && navigator.onLine && bcCloudHydrated){
        bcPullFromFirebase(true);
      }
    });
  })();


  /* ==================== LIS v4.0: DUAL-SCREEN LIVE SYNC + QUEUE TV + TIME-MACHINE + AES-256 VAULT ==================== */
  (function initAahlV4Engine(){
    const TAB_ID = 'tab_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now();
    let bcChannel = null;
    let suppressBroadcast = false;
    let qtvOpen = false;
    let qtvVoiceOn = false;
    let qtvPrivacyOn = false;
    let qtvClockTimer = null;
    let qtvKnownApproved = new Set();

    // ---------- A. 0ms Multi-Window Live Sync (BroadcastChannel + storage fallback) ----------
    try{
      if(typeof BroadcastChannel !== 'undefined'){
        bcChannel = new BroadcastChannel('aahl_lab_live_sync_v4');
        bcChannel.onmessage = (ev) => {
          const msg = ev && ev.data;
          if(!msg || msg.sender === TAB_ID) return;
          if(msg.type === 'STATE_SYNC'){
            handleIncomingLiveSync();
          }
        };
      }
    }catch(_bcErr){}

    window.addEventListener('storage', (ev) => {
      if(ev && ev.key === STORAGE_KEY && ev.newValue){
        handleIncomingLiveSync();
      }
    });

    window.aahlBroadcastStateSync = function(){
      if(suppressBroadcast) return;
      try{
        if(bcChannel) bcChannel.postMessage({ type: 'STATE_SYNC', sender: TAB_ID, ts: Date.now() });
      }catch(_e){}
      if(qtvOpen) renderQueueTvBoard(true);
    };

    function handleIncomingLiveSync(){
      try{
        const raw = lsGet(STORAGE_KEY);
        if(!raw) return;
        const fresh = JSON.parse(raw);
        if(!fresh || typeof fresh !== 'object') return;
        suppressBroadcast = true;
        state = fresh;
        window.state = state;
        try{ ensureDefaults(); }catch(_e){}
        if(typeof renderAll === 'function') renderAll();
        if(qtvOpen) renderQueueTvBoard(true);
        const dot = document.getElementById('dualSyncDot');
        if(dot){
          dot.classList.add('pulse-now');
          setTimeout(() => dot.classList.remove('pulse-now'), 900);
        }
      }catch(_e){
      }finally{
        suppressBroadcast = false;
      }
    }

    // ---------- B. Waiting-Room Queue TV Display + WebAudio Chime + Arabic Speech ----------
    function playHospitalChime(){
      try{
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if(!AudioCtx) return;
        const ctx = new AudioCtx();
        const notes = [523.25, 659.25, 783.99];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.16);
          gain.gain.setValueAtTime(0.14, ctx.currentTime + idx * 0.16);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.45);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + idx * 0.16);
          osc.stop(ctx.currentTime + idx * 0.16 + 0.46);
        });
      }catch(_e){}
    }

    function speakArabicCallout(patientName, visitId){
      if(!qtvVoiceOn) return;
      playHospitalChime();
      try{
        if(typeof window.speechSynthesis === 'undefined') return;
        const cleanName = qtvPrivacyOn ? maskNameForPrivacy(patientName) : patientName;
        const text = `التقرير جاهز للاستلام. ${cleanName}`;
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ar-EG';
        u.rate = 0.92;
        window.speechSynthesis.cancel();
        setTimeout(() => window.speechSynthesis.speak(u), 520);
      }catch(_e){}
    }

    function maskNameForPrivacy(name){
      const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
      if(parts.length <= 1) return parts[0] || 'مريض';
      return parts[0] + ' ' + parts[1].charAt(0) + '.';
    }

    function getTodayIsoPrefix(){
      const d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
    }

    function renderQueueTvBoard(detectNewApproved){
      const overlay = document.getElementById('queueTvOverlay');
      if(!overlay) return;
      const labName = (state && state.settings && state.settings.labName) || 'AAHL LAB';
      const titleEl = document.getElementById('qtvLabTitle');
      if(titleEl) titleEl.textContent = `${labName} — شاشة متابعة النتائج`;

      const todayStr = getTodayIsoPrefix();
      const map = (typeof getCatalogMap === 'function') ? getCatalogMap() : {};
      const visits = ((state && Array.isArray(state.visits)) ? state.visits : [])
        .filter(v => v && !v.demo && String(v.createdAt || v.date || '').startsWith(todayStr));

      const ready = visits.filter(v => v.status === 'approved')
        .sort((a,b) => String(b.approvedAt || b.updatedAt || b.createdAt || '').localeCompare(String(a.approvedAt || a.updatedAt || a.createdAt || '')));
      const inProg = visits.filter(v => v.status !== 'approved')
        .sort((a,b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

      if(detectNewApproved){
        ready.forEach(v => {
          if(!qtvKnownApproved.has(v.id)){
            const pat = (typeof getPatient === 'function' ? getPatient(v.patientId) : null) || { name: v.id };
            speakArabicCallout(pat.name || v.id, v.id);
          }
        });
      }
      qtvKnownApproved = new Set(ready.map(v => v.id));

      const rc = document.getElementById('qtvReadyCount');
      const pc = document.getElementById('qtvProgCount');
      if(rc) rc.textContent = String(ready.length);
      if(pc) pc.textContent = String(inProg.length);

      const readyEl = document.getElementById('qtvReadyList');
      const progEl = document.getElementById('qtvProgList');

      if(readyEl){
        readyEl.innerHTML = ready.length ? ready.map(v => {
          const pat = (typeof getPatient === 'function' ? getPatient(v.patientId) : null) || { name: v.id };
          const dispName = qtvPrivacyOn ? maskNameForPrivacy(pat.name) : (pat.name || v.id);
          const tStr = v.approvedAt ? new Date(v.approvedAt).toLocaleTimeString('ar-EG', { hour:'2-digit', minute:'2-digit' }) : '';
          return `<div class="qtv-card qtv-card-ready">
            <div class="qtv-card-main">
              <div class="qtv-pat-name">${esc(dispName)}</div>
              <div class="qtv-pat-meta">${esc(v.id)}${tStr ? ' · ' + esc(tStr) : ''}</div>
            </div>
            <div class="qtv-pill-ready">✅ جاهز للاستلام</div>
          </div>`;
        }).join('') : '<div class="qtv-empty">لا توجد تقارير جاهزة للاستلام اليوم حتى الآن</div>';
      }

      if(progEl){
        progEl.innerHTML = inProg.length ? inProg.map(v => {
          const pat = (typeof getPatient === 'function' ? getPatient(v.patientId) : null) || { name: v.id };
          const dispName = qtvPrivacyOn ? maskNameForPrivacy(pat.name) : (pat.name || v.id);
          const prog = (typeof countCompletedTests === 'function') ? countCompletedTests(v, map) : { done: 0, total: (v.tests||[]).length, pct: 0 };
          const stLbl = v.status === 'review' ? '🔍 قيد المراجعة الطبية' : '🔬 جاري التحليل';
          return `<div class="qtv-card qtv-card-prog">
            <div class="qtv-card-main">
              <div class="qtv-pat-name">${esc(dispName)}</div>
              <div class="qtv-pat-meta">${esc(v.id)} · ${stLbl} (${prog.done}/${prog.total})</div>
              <div class="qtv-bar"><div class="qtv-bar-fill" style="width:${prog.pct}%"></div></div>
            </div>
            <div class="qtv-pill-prog">${prog.pct}%</div>
          </div>`;
        }).join('') : '<div class="qtv-empty">لا توجد عينات قيد التحليل حالياً</div>';
      }
    }

    function updateQtvClock(){
      const now = new Date();
      const cEl = document.getElementById('qtvClock');
      const dEl = document.getElementById('qtvDate');
      if(cEl) cEl.textContent = now.toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
      if(dEl) dEl.textContent = now.toLocaleDateString('ar-EG', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
    }

    function openQueueTv(){
      const ov = document.getElementById('queueTvOverlay');
      if(!ov) return;
      qtvOpen = true;
      ov.style.display = 'flex';
      // Seed known approved so we don't announce old visits on open
      const todayStr = getTodayIsoPrefix();
      qtvKnownApproved = new Set(((state && state.visits) || [])
        .filter(v => v && v.status === 'approved' && String(v.createdAt || v.date || '').startsWith(todayStr))
        .map(v => v.id));
      renderQueueTvBoard(false);
      updateQtvClock();
      if(qtvClockTimer) clearInterval(qtvClockTimer);
      qtvClockTimer = setInterval(updateQtvClock, 1000);
    }

    function closeQueueTv(){
      const ov = document.getElementById('queueTvOverlay');
      if(ov) ov.style.display = 'none';
      qtvOpen = false;
      if(qtvClockTimer){ clearInterval(qtvClockTimer); qtvClockTimer = null; }
      try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(_e){}
    }

    document.getElementById('btnOpenQueueTv')?.addEventListener('click', openQueueTv);
    document.getElementById('qtvCloseBtn')?.addEventListener('click', closeQueueTv);
    document.getElementById('qtvFsBtn')?.addEventListener('click', () => {
      const ov = document.getElementById('queueTvOverlay');
      if(!ov) return;
      if(!document.fullscreenElement){
        ov.requestFullscreen?.().catch(()=>{});
      }else{
        document.exitFullscreen?.().catch(()=>{});
      }
    });
    document.getElementById('qtvVoiceBtn')?.addEventListener('click', (e) => {
      qtvVoiceOn = !qtvVoiceOn;
      e.currentTarget.textContent = qtvVoiceOn ? '🔊 الصوت: مفعّل' : '🔇 الصوت: مغلق';
      e.currentTarget.classList.toggle('qtv-btn-on', qtvVoiceOn);
      if(qtvVoiceOn) playHospitalChime();
    });
    document.getElementById('qtvPrivacyBtn')?.addEventListener('click', (e) => {
      qtvPrivacyOn = !qtvPrivacyOn;
      e.currentTarget.textContent = qtvPrivacyOn ? '🙈 الاسم مختصر' : '👁️ الاسم كامل';
      e.currentTarget.classList.toggle('qtv-btn-on', qtvPrivacyOn);
      renderQueueTvBoard(false);
    });
    document.getElementById('qtvPopoutBtn')?.addEventListener('click', () => {
      const url = new URL(window.location.href);
      url.searchParams.set('tv', '1');
      window.open(url.toString(), 'AAHL_Queue_TV', 'width=1280,height=780');
    });

    // Auto-open Queue TV if URL has ?tv=1
    try{
      if(new URLSearchParams(window.location.search).get('tv') === '1'){
        setTimeout(openQueueTv, 450);
      }
    }catch(_e){}

    // ---------- C. Local Time-Machine (Rolling 30 IndexedDB Snapshots) ----------
    const TM_IDB_NAME = 'AAHL_LAB_DB_v1';
    const TM_IDB_STORE = 'kv_state';
    const TM_INDEX_KEY = 'aahl_tm_snapshots_v1';
    const TM_MAX_SNAPS = 30;
    let lastTmHash = '';

    function tmOpenDb(){
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(TM_IDB_NAME, 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if(!db.objectStoreNames.contains(TM_IDB_STORE)) db.createObjectStore(TM_IDB_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }

    function tmGet(key){
      return tmOpenDb().then(db => new Promise((resolve, reject) => {
        const tx = db.transaction(TM_IDB_STORE, 'readonly');
        const req = tx.objectStore(TM_IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }));
    }

    function tmPut(key, val){
      return tmOpenDb().then(db => new Promise((resolve, reject) => {
        const tx = db.transaction(TM_IDB_STORE, 'readwrite');
        tx.objectStore(TM_IDB_STORE).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      }));
    }

    function tmDel(key){
      return tmOpenDb().then(db => new Promise((resolve, reject) => {
        const tx = db.transaction(TM_IDB_STORE, 'readwrite');
        tx.objectStore(TM_IDB_STORE).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      }));
    }

    async function saveTimeMachineSnapshot(reason, force){
      try{
        const json = JSON.stringify(state);
        const quickHash = json.length + '_' + ((state.visits||[]).length) + '_' + ((state.patients||[]).length) + '_' + ((state.visits && state.visits[0] && state.visits[0].updatedAt) || '');
        if(!force && quickHash === lastTmHash) return false;
        lastTmHash = quickHash;

        const id = 'tm_' + Date.now();
        const meta = {
          id,
          createdAt: new Date().toISOString(),
          reason: reason || 'تلقائي',
          visits: (state.visits || []).length,
          patients: (state.patients || []).length,
          kb: Math.max(1, Math.round(json.length / 1024))
        };
        await tmPut(id, json);
        let list = (await tmGet(TM_INDEX_KEY)) || [];
        if(!Array.isArray(list)) list = [];
        list.unshift(meta);
        while(list.length > TM_MAX_SNAPS){
          const old = list.pop();
          if(old && old.id) await tmDel(old.id);
        }
        await tmPut(TM_INDEX_KEY, list);
        renderTimeMachineList();
        return true;
      }catch(_e){
        return false;
      }
    }

    async function renderTimeMachineList(){
      const box = document.getElementById('tmSnapList');
      if(!box) return;
      try{
        const list = (await tmGet(TM_INDEX_KEY)) || [];
        if(!list.length){
          box.innerHTML = '<div class="muted" style="font-size:12px;padding:10px;text-align:center">لا توجد لقطات بعد — اضغط «📸 حفظ لقطة الآن» لحفظ أول نقطة استعادة.</div>';
          return;
        }
        box.innerHTML = list.map(s => {
          const dt = new Date(s.createdAt).toLocaleString('ar-EG', { year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
          return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border:1px solid var(--border);border-radius:9px;background:rgba(15,23,42,0.04);flex-wrap:wrap">
            <div style="min-width:0">
              <div style="font-size:12.5px;font-weight:800;color:var(--navy)">⏱️ ${esc(dt)} <span style="font-size:10.5px;background:rgba(124,58,237,0.12);color:#6d28d9;padding:1px 7px;border-radius:999px;margin-right:4px">${esc(s.reason)}</span></div>
              <div class="muted" style="font-size:11px;margin-top:2px">${s.visits} زيارة · ${s.patients} مريض · ${s.kb} KB</div>
            </div>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn-outline btn-sm" data-tm-restore="${esc(s.id)}" style="font-size:11px;padding:4px 9px">⏪ استرجاع</button>
              <button type="button" class="btn-danger-soft btn-sm" data-tm-del="${esc(s.id)}" style="font-size:11px;padding:4px 8px">🗑️</button>
            </div>
          </div>`;
        }).join('');
      }catch(_e){
        box.innerHTML = '<div class="muted" style="font-size:12px;padding:8px">تعذّر قراءة لقطات IndexedDB</div>';
      }
    }

    document.getElementById('btnTmSnapNow')?.addEventListener('click', async () => {
      const ok = await saveTimeMachineSnapshot('لقطة يدوية', true);
      if(ok && typeof toast === 'function') toast('📸 تم حفظ لقطة جديدة في آلة الزمن بنجاح', 'ok');
    });

    document.getElementById('tmSnapList')?.addEventListener('click', async (e) => {
      const rBtn = e.target.closest('[data-tm-restore]');
      if(rBtn){
        const sid = rBtn.dataset.tmRestore;
        if(!confirm('هل تريد استرجاع حالة البرنامج إلى هذه اللقطة؟ (سيتم حفظ لقطة أمان لحالتك الحالية تلقائياً قبل الاسترجاع)')) return;
        await saveTimeMachineSnapshot('قبل الاسترجاع', true);
        const raw = await tmGet(sid);
        if(!raw){ toast('تعذّر العثور على بيانات اللقطة', 'err'); return; }
        try{
          const parsed = JSON.parse(raw);
          const keepGem = (state && state.settings && state.settings.geminiApiKey) || '';
          state = parsed;
          if(keepGem && state.settings && !state.settings.geminiApiKey) state.settings.geminiApiKey = keepGem;
          window.state = state;
          try{ ensureDefaults(); }catch(_){}
          saveState();
          if(typeof renderAll === 'function') renderAll();
          toast('⏪ تم الاسترجاع بنجاح من آلة الزمن!', 'ok');
        }catch(err){
          toast('خطأ أثناء قراءة اللقطة', 'err');
        }
        return;
      }
      const dBtn = e.target.closest('[data-tm-del]');
      if(dBtn){
        const sid = dBtn.dataset.tmDel;
        await tmDel(sid);
        let list = (await tmGet(TM_INDEX_KEY)) || [];
        list = list.filter(x => x.id !== sid);
        await tmPut(TM_INDEX_KEY, list);
        renderTimeMachineList();
      }
    });

    // ---------- D. AES-256-GCM Encrypted Vault Export / Import (Web Crypto API) ----------
    async function deriveVaultKey(passphrase, saltBytes){
      const enc = new TextEncoder();
      const baseKey = await window.crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
      return window.crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
        baseKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      );
    }

    function u8ToB64(u8){
      let bin = '';
      const chunk = 0x8000;
      for(let i = 0; i < u8.length; i += chunk){
        bin += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
      }
      return btoa(bin);
    }

    function b64ToU8(b64){
      const bin = atob(b64);
      const u8 = new Uint8Array(bin.length);
      for(let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return u8;
    }

    document.getElementById('btnVaultExport')?.addEventListener('click', async () => {
      if(!(window.crypto && window.crypto.subtle)){
        toast('التشفير يتطلب HTTPS أو متصفح حديث', 'err');
        return;
      }
      const pwd = prompt('أدخل كلمة سر لتشفير النسخة الاحتياطية (AES-256):\n(احفظها جيداً لأنها مطلوبة لفك التشفير)');
      if(!pwd || pwd.trim().length < 4){
        if(pwd !== null) toast('كلمة السر يجب أن تكون 4 أحرف على الأقل', 'err');
        return;
      }
      try{
        const salt = window.crypto.getRandomValues(new Uint8Array(16));
        const iv = window.crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveVaultKey(pwd.trim(), salt);
        const plainBytes = new TextEncoder().encode(JSON.stringify(state));
        const cipherBuf = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plainBytes);
        const vaultObj = {
          format: 'AAHL_LAB_ENCRYPTED_VAULT_V1',
          cipher: 'AES-256-GCM',
          kdf: 'PBKDF2-SHA256-100000',
          createdAt: new Date().toISOString(),
          visits: (state.visits || []).length,
          salt: u8ToB64(salt),
          iv: u8ToB64(iv),
          data: u8ToB64(new Uint8Array(cipherBuf))
        };
        const blob = new Blob([JSON.stringify(vaultObj, null, 2)], { type: 'application/json' });
        const fn = `AAHL_Vault_${getTodayIsoPrefix()}.aahl-vault`;
        if(typeof triggerBlobDownload === 'function'){
          triggerBlobDownload(blob, fn);
        }else{
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = fn;
          a.click();
        }
        toast('🔐 تم تصدير الخزنة المشفّرة (AES-256-GCM) بنجاح', 'ok');
      }catch(err){
        toast('فشل التشفير: ' + (err.message || err), 'err');
      }
    });

    document.getElementById('btnVaultImport')?.addEventListener('click', () => {
      document.getElementById('vaultImportFile')?.click();
    });

    document.getElementById('vaultImportFile')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if(!file) return;
      try{
        const txt = await file.text();
        const vault = JSON.parse(txt);
        if(!vault || vault.format !== 'AAHL_LAB_ENCRYPTED_VAULT_V1' || !vault.data){
          toast('هذا الملف ليس خزنة مشفّرة صالحة (.aahl-vault)', 'err');
          return;
        }
        const pwd = prompt('أدخل كلمة سر الخزنة المشفّرة لفك التشفير والاسترجاع:');
        if(!pwd) return;
        const salt = b64ToU8(vault.salt);
        const iv = b64ToU8(vault.iv);
        const cipherBytes = b64ToU8(vault.data);
        const key = await deriveVaultKey(pwd.trim(), salt);
        const plainBuf = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipherBytes);
        const restored = JSON.parse(new TextDecoder().decode(plainBuf));
        await saveTimeMachineSnapshot('قبل استرجاع الخزنة', true);
        const keepGem = (state && state.settings && state.settings.geminiApiKey) || '';
        state = restored;
        if(keepGem && state.settings && !state.settings.geminiApiKey) state.settings.geminiApiKey = keepGem;
        window.state = state;
        try{ ensureDefaults(); }catch(_){}
        saveState();
        if(typeof renderAll === 'function') renderAll();
        toast(`🔓 تم فك تشفير واسترجاع الخزنة بنجاح (${(state.visits||[]).length} زيارة)`, 'ok');
      }catch(err){
        toast('❌ كلمة السر غير صحيحة أو الملف تالف', 'err');
      }
    });

    // Boot Time-Machine list + auto-snapshot every 30 minutes + initial snapshot after 8s
    setTimeout(() => {
      renderTimeMachineList();
      saveTimeMachineSnapshot('تلقائي عند التشغيل', false);
    }, 4000);
    setInterval(() => {
      saveTimeMachineSnapshot('تلقائي (كل 30 دقيقة)', false);
    }, 30 * 60 * 1000);
  })();

})();
