/**
 * AAHL Lab — Inline Microbiology Culture Report Editor inside Results Entry (js/modules/micro-bench-editor.js)
 * Registered via AAHL.registerModule('micro-bench-editor').
 *
 * Brings the complete Culture Report Editor from micro.html directly into the Results Entry (Bench)
 * screen for all Culture & Sensitivity tests (UCULT, BCULT, SCULT, PCULT, MCULT, SPCULT, TCULT,
 * HVSCULT, SEMCULT, CSFCULT, EARCULT, FUNGCULT, and any custom culture test) without requiring
 * switching to the standalone Microbiology Unit tab.
 *
 * Features identical to micro.html:
 *   1. Specimen & Swab Site, Pregnancy flag (for female patients), and Direct Microscopy / Gram Stain
 *      (Gram Stain preset/editable, Pus Cells, RBCs, Epithelial Cells, Other Microscopy).
 *   2. Culture Conditions Preset + editable text, Growth Type (Positive / No Growth), Colony Count (Urine),
 *      Custom Growth / No-Growth text.
 *   3. Isolated Organism (44 organisms across 4 clinical groups + Custom Organism), Resistance Markers
 *      (ESBL, CARBA, AMPC, MRSA), Clinical Intelligence Alerts (Recommended Disk Panel + Panel Filter,
 *      Patient Safety Guard, Intrinsic Resistance Alert with 1-click "Set to R", Auto-Detected Phenotype,
 *      Cross-Resistance Sanity Check, Contamination Check, CLSI M100 Cascade & Selective Suppression).
 *   4. Full Antibiotics & Antifungals S / I / R Grid with Search, CLSI Zone (mm) auto-grading,
 *      Keyboard Mode (S / I / R / Arrows / Backspace / Esc), Egyptian Trade Names (S only),
 *      Smart Clinical Order (S), Unlisted Custom Antibiotics, and Dual Organism (Mixed Growth).
 *   5. Clinical Comments & Quick Templates (Auto Comment, ESBL, CARBA, MRSA, AMPC, Repeat/Contam, etc.)
 *      + Starter Case Templates + Live Sync to visit.microReports[code], visit.results[code], A4 PDF,
 *      Partner Portals (El-Rahma / Dynamic Partners), Verification QR, and micro.html archive.
 */
(function(root){
  'use strict';
  if(!root.AAHL || typeof root.AAHL.registerModule !== 'function') return;

  /* ==================== CLINICAL MICROBIOLOGY KNOWLEDGE TABLES (SYNCED WITH MICRO.HTML) ==================== */
  const ABX = [
    'Ciprofloxacin (CIP)','Levofloxacin (LEV)','Gentamicin (CN)','Amikacin (AK)','Meropenem (MEM)','Tigecycline (TGC)',
    'Cefepime (FEP)','Cephalexin / Cephradine (CE)','Cefuroxime (CXM)','Cefotaxime (CTX)','Cefadroxil / Cefprozil (CFR)',
    'Trimethoprim / Sulfamethoxazole (SXT)','Ampicillin / Sulbactam (SAM)','Ceftriaxone (CRO)','Ceftazidime (CAZ)',
    'Penicillin G (P)','Ampicillin (AMP)','Amoxicillin / Clavulanic acid (AMC)','Piperacillin / Tazobactam (TZP)','Oxacillin (OX)',
    'Cefoxitin (FOX)','Cefoperazone / Sulbactam (SCF)','Cefixime (CFM)','Imipenem (IPM)','Ertapenem (ETP)','Aztreonam (ATM)',
    'Tobramycin (TOB)','Ofloxacin (OFX)','Norfloxacin (NOR)','Moxifloxacin (MXF)','Nitrofurantoin (F)','Fosfomycin (FOS)','Colistin (CT)',
    'Vancomycin (VA)','Teicoplanin (TEC)','Linezolid (LZD)','Clindamycin (DA)','Erythromycin (E)','Azithromycin (AZM)',
    'Doxycycline (DO)','Tetracycline (TE)','Chloramphenicol (C)','Fusidic acid (FA)','Rifampicin (RD)'
  ];

  const ANTIFUNGALS = [
    'Fluconazole (FLU)','Voriconazole (VOR)','Itraconazole (ITR)','Ketoconazole (KET)',
    'Amphotericin B (AMB)','Nystatin (NY)','Caspofungin (CAS)','Micafungin (MYC)',
    'Anidulafungin (AND)','Flucytosine (5-FC)','Clotrimazole (CLO)','Terbinafine (TER)'
  ];

  const EGYPT_DRUGS = {
    'Ciprofloxacin (CIP)':{tr:'Ciprofar, Ciprocin, Ciprobay',f:[['Tab','tab'],['IV','inj']]},
    'Levofloxacin (LEV)':{tr:'Tavanic, Levoxin, Tavacin',f:[['Tab','tab'],['IV','inj']]},
    'Gentamicin (CN)':{tr:'Garamycin, Epigent',f:[['IM/IV','inj']]},
    'Amikacin (AK)':{tr:'Amikin, Amikacin',f:[['IM/IV','inj']]},
    'Meropenem (MEM)':{tr:'Meronem, Meropenem, Meroza',f:[['IV Inj','inj']]},
    'Tigecycline (TGC)':{tr:'Tygacil, Tigecycline',f:[['IV Inj','inj']]},
    'Cefepime (FEP)':{tr:'Maxipime, Cefepime, Wincef',f:[['IM/IV','inj']]},
    'Cephalexin / Cephradine (CE)':{tr:'Velosef, Ceporex, Keflex',f:[['Cap','tab'],['Syr','syr'],['Inj','inj']]},
    'Cefuroxime (CXM)':{tr:'Zinnat, Zinacef, Cefuzime',f:[['Tab','tab'],['Syr','syr'],['Inj','inj']]},
    'Cefotaxime (CTX)':{tr:'Claforan, Cefotax, Foxime',f:[['IM/IV','inj']]},
    'Cefadroxil / Cefprozil (CFR)':{tr:'Duricef, Biodroxil, Cefzil',f:[['Cap','tab'],['Syr','syr']]},
    'Trimethoprim / Sulfamethoxazole (SXT)':{tr:'Sutrim, Septrin, Septazole',f:[['Tab','tab'],['Syr','syr']]},
    'Ampicillin / Sulbactam (SAM)':{tr:'Unasyn, Unictam, Ultracillin',f:[['Tab','tab'],['Syr','syr'],['IM/IV','inj']]},
    'Ceftriaxone (CRO)':{tr:'Rocephin, Xoraxon, Cefaxone',f:[['IM/IV','inj']]},
    'Ceftazidime (CAZ)':{tr:'Fortum, Kefadim, Cetazime',f:[['IM/IV','inj']]},
    'Penicillin G (P)':{tr:'Penicillin G, Retarpen',f:[['Inj','inj']]},
    'Ampicillin (AMP)':{tr:'Epicocillin, Ampicillin',f:[['Cap','tab'],['Syr','syr'],['Inj','inj']]},
    'Amoxicillin / Clavulanic acid (AMC)':{tr:'Augmentin, Hibiotic, Curam',f:[['Tab','tab'],['Syr','syr'],['IV','inj']]},
    'Piperacillin / Tazobactam (TZP)':{tr:'Tazocin, Piperataz',f:[['IV Inj','inj']]},
    'Oxacillin (OX)':{tr:'Oxacillin (Flumox)',f:[['Cap','tab'],['Inj','inj']]},
    'Cefoxitin (FOX)':{tr:'Mefoxin, Cefoxitin',f:[['IM/IV','inj']]},
    'Cefoperazone / Sulbactam (SCF)':{tr:'Sulperazon, Cefozone, Sulbacef',f:[['IM/IV','inj']]},
    'Cefixime (CFM)':{tr:'Suprax, Ximacef, Magnacef',f:[['Cap','tab'],['Syr','syr']]},
    'Imipenem (IPM)':{tr:'Tienam, Imipenem',f:[['IV Inj','inj']]},
    'Ertapenem (ETP)':{tr:'Invanz, Ertapenem',f:[['IM/IV','inj']]},
    'Aztreonam (ATM)':{tr:'Azactam, Aztreonam',f:[['IM/IV','inj']]},
    'Tobramycin (TOB)':{tr:'Nebcin, Tobramycin',f:[['IM/IV','inj']]},
    'Ofloxacin (OFX)':{tr:'Tarivid, Ofloxin, Kiroll',f:[['Tab','tab'],['IV','inj']]},
    'Norfloxacin (NOR)':{tr:'Noroxin, Epinor, Neofloxin',f:[['Tab','tab']]},
    'Moxifloxacin (MXF)':{tr:'Avalox, Advancid, Moxiflox',f:[['Tab','tab'],['IV','inj']]},
    'Nitrofurantoin (F)':{tr:'Uvamin Retard, Macrofuran',f:[['Cap','tab']]},
    'Fosfomycin (FOS)':{tr:'Monurol, Monuril',f:[['Sachet','tab']]},
    'Colistin (CT)':{tr:'Colomycin, Colistimethate',f:[['IV Inj','inj']]},
    'Vancomycin (VA)':{tr:'Vancocin, Vancolon',f:[['IV Inj','inj']]},
    'Teicoplanin (TEC)':{tr:'Targocid, Teicoplanin',f:[['IM/IV','inj']]},
    'Linezolid (LZD)':{tr:'Averozolid, Zyvox, Linezolid',f:[['Tab','tab'],['Syr','syr'],['IV','inj']]},
    'Clindamycin (DA)':{tr:'Dalacin C, Clindam',f:[['Cap','tab'],['IM/IV','inj']]},
    'Erythromycin (E)':{tr:'Erythrocin, Erythromycin',f:[['Tab','tab'],['Syr','syr']]},
    'Azithromycin (AZM)':{tr:'Zithromax, Zisrocin, Xithrone',f:[['Tab','tab'],['Syr','syr'],['IV','inj']]},
    'Doxycycline (DO)':{tr:'Vibramycin, Doxycost',f:[['Cap','tab']]},
    'Tetracycline (TE)':{tr:'Tetracid, Hostacycline',f:[['Cap','tab']]},
    'Chloramphenicol (C)':{tr:'Cidocetine, Miphenicol',f:[['Cap','tab'],['Syr','syr'],['Inj','inj']]},
    'Fusidic acid (FA)':{tr:'Fucidin',f:[['Tab','tab'],['Cream','syr']]},
    'Rifampicin (RD)':{tr:'Rimactane, Rifampin',f:[['Cap','tab'],['Syr','syr']]},
    'Fluconazole (FLU)':{tr:'Diflucan, Flucoral, Fungican',f:[['Cap','tab'],['Syr','syr'],['IV','inj']]},
    'Voriconazole (VOR)':{tr:'Vfend, Voriconazole',f:[['Tab','tab'],['IV','inj']]},
    'Itraconazole (ITR)':{tr:'Sporanox, Itrapex, Itranox',f:[['Cap','tab']]},
    'Ketoconazole (KET)':{tr:'Nizoral',f:[['Tab','tab']]},
    'Amphotericin B (AMB)':{tr:'Fungizone, AmBisome',f:[['IV Inj','inj']]},
    'Nystatin (NY)':{tr:'Mycostatin, Nystatin',f:[['Susp','syr'],['Tab','tab']]},
    'Caspofungin (CAS)':{tr:'Cancidas',f:[['IV Inj','inj']]},
    'Micafungin (MYC)':{tr:'Mycamine',f:[['IV Inj','inj']]},
    'Anidulafungin (AND)':{tr:'Eraxis',f:[['IV Inj','inj']]},
    'Flucytosine (5-FC)':{tr:'Ancobon',f:[['Cap','tab']]},
    'Clotrimazole (CLO)':{tr:'Canesten, Locasten',f:[['Topical','syr']]},
    'Terbinafine (TER)':{tr:'Lamisil, Lamifen',f:[['Tab','tab']]}
  };

  const ABX_CLINICAL_RANK = {
    'Amoxicillin / Clavulanic acid (AMC)':10, 'Ampicillin / Sulbactam (SAM)':11, 'Cephalexin / Cephradine (CE)':12,
    'Cefadroxil / Cefprozil (CFR)':13, 'Cefuroxime (CXM)':14, 'Ampicillin (AMP)':15, 'Penicillin G (P)':16,
    'Oxacillin (OX)':17, 'Cefixime (CFM)':18, 'Azithromycin (AZM)':19,
    'Clindamycin (DA)':20, 'Erythromycin (E)':21, 'Trimethoprim / Sulfamethoxazole (SXT)':22, 'Doxycycline (DO)':23,
    'Nitrofurantoin (F)':24, 'Fosfomycin (FOS)':25, 'Fusidic acid (FA)':26,
    'Ceftriaxone (CRO)':30, 'Cefotaxime (CTX)':31, 'Levofloxacin (LEV)':32, 'Ciprofloxacin (CIP)':33,
    'Ofloxacin (OFX)':34, 'Moxifloxacin (MXF)':35, 'Norfloxacin (NOR)':36, 'Cefoxitin (FOX)':37,
    'Ceftazidime (CAZ)':38, 'Cefoperazone / Sulbactam (SCF)':39,
    'Piperacillin / Tazobactam (TZP)':40, 'Cefepime (FEP)':41, 'Aztreonam (ATM)':42, 'Gentamicin (CN)':43,
    'Amikacin (AK)':44, 'Tobramycin (TOB)':45, 'Tetracycline (TE)':46, 'Chloramphenicol (C)':47, 'Rifampicin (RD)':48,
    'Ertapenem (ETP)':50, 'Meropenem (MEM)':51, 'Imipenem (IPM)':52, 'Vancomycin (VA)':53, 'Teicoplanin (TEC)':54, 'Linezolid (LZD)':55,
    'Tigecycline (TGC)':60, 'Colistin (CT)':62,
    'Fluconazole (FLU)':10, 'Itraconazole (ITR)':12, 'Clotrimazole (CLO)':14, 'Nystatin (NY)':15,
    'Terbinafine (TER)':16, 'Ketoconazole (KET)':18, 'Voriconazole (VOR)':25,
    'Caspofungin (CAS)':40, 'Micafungin (MYC)':41, 'Anidulafungin (AND)':42, 'Flucytosine (5-FC)':50, 'Amphotericin B (AMB)':60
  };

  const TYPES = [
    ['Blood Culture & Sensitivity','Blood Specimen'],
    ['Urine Culture & Sensitivity','Urine Specimen'],
    ['Wound / Pus Culture & Sensitivity','Wound Swab / Pus'],
    ['Sputum Culture & Sensitivity','Sputum Specimen'],
    ['Stool Culture & Sensitivity','Stool Specimen'],
    ['CSF Culture & Sensitivity','CSF Specimen'],
    ['Swab Culture & Sensitivity','Swab'],
    ['Fungus Culture & Sensitivity','Skin / Nail / Fungal Specimen'],
    ['Semen Culture & Sensitivity','Semen Specimen'],
    ['Body Fluid Culture & Sensitivity','Sterile Body Fluid (Ascitic / Pleural / Synovial)'],
    ['High Vaginal Swab (HVS) Culture & Sensitivity','High Vaginal Swab'],
    ['Throat Swab Culture & Sensitivity','Throat Swab'],
    ['Ear / Eye Swab Culture & Sensitivity','Ear / Conjunctival Swab'],
    ['BAL / ETT Aspirate Culture & Sensitivity','Bronchoalveolar Lavage / ETT Aspirate'],
    ['CVL Culture & Sensitivity','Central Venous Line (CVL) Tip'],
    ['Catheter Tip Culture & Sensitivity','Catheter Tip'],
    ['Tissue / Biopsy Culture & Sensitivity','Tissue / Biopsy Specimen'],
    ['Prostatic / Urethral Secretion Culture & Sensitivity','Prostatic / Urethral Secretion'],
    ['Other','']
  ];

  const BLOOD_COND = 'Automated / Aerobic & Anaerobic blood culture incubation, subcultured on Blood, MacConkey, and Chocolate agar at 37\u00B0C.';
  const COND_PRESETS = [
    ['Aerobic for 48hr on Blood and MacConkey','Aerobic for 48hr on Blood and MacConkey'],
    ['Blood Culture (Automated / Aerobic & Anaerobic)',BLOOD_COND],
    ['Urine Culture (CLED / Blood & MacConkey)','Aerobic incubation on CLED, Blood, and MacConkey agar at 37\u00B0C for 24\u201348 hours (calibrated loop quantitative method).'],
    ['Wound / Pus / Swab (Aerobic)','Aerobic incubation on Blood, MacConkey, and Chocolate agar at 37\u00B0C for 24\u201348 hours.'],
    ['Wound / Pus (Aerobic & Anaerobic)','Aerobic and anaerobic incubation on Blood, MacConkey, and Chocolate agar at 37\u00B0C for 48 hours.'],
    ['Sputum / Respiratory (Aerobic & 5% CO2)','Aerobic and 5% CO2 incubation on Blood, Chocolate, and MacConkey agar at 37\u00B0C for 24\u201348 hours.'],
    ['Stool / Enteric Culture','Aerobic incubation on MacConkey, XLD / SS agar, and Selenite F broth at 37\u00B0C for 24\u201348 hours.'],
    ['Fungal Culture (Sabouraud Dextrose Agar)','Incubation on Sabouraud Dextrose Agar (SDA) with & without chloramphenicol at 25\u00B0C\u201330\u00B0C and 37\u00B0C for 7\u201314 days.'],
    ['CSF / Sterile Body Fluid (Aerobic & 5% CO2)','Aerobic and 5% CO2 incubation on Blood, Chocolate, and MacConkey agar at 37\u00B0C for 48\u201372 hours.'],
    ['Custom (Edit Manually)','']
  ];

  const TYPE_COND_MAP = {
    'Blood Culture & Sensitivity':COND_PRESETS[1][1],
    'Urine Culture & Sensitivity':COND_PRESETS[2][1],
    'Wound / Pus Culture & Sensitivity':COND_PRESETS[3][1],
    'Sputum Culture & Sensitivity':COND_PRESETS[5][1],
    'Stool Culture & Sensitivity':COND_PRESETS[6][1],
    'Fungus Culture & Sensitivity':COND_PRESETS[7][1],
    'CSF Culture & Sensitivity':COND_PRESETS[8][1],
    'Swab Culture & Sensitivity':COND_PRESETS[3][1],
    'Semen Culture & Sensitivity':COND_PRESETS[3][1],
    'Body Fluid Culture & Sensitivity':COND_PRESETS[8][1],
    'High Vaginal Swab (HVS) Culture & Sensitivity':COND_PRESETS[3][1],
    'Throat Swab Culture & Sensitivity':COND_PRESETS[5][1],
    'Ear / Eye Swab Culture & Sensitivity':COND_PRESETS[3][1],
    'BAL / ETT Aspirate Culture & Sensitivity':COND_PRESETS[5][1],
    'CVL Culture & Sensitivity':'Semi-quantitative roll-plate (Maki) & broth incubation on Blood, MacConkey, and Chocolate agar at 37\u00B0C for 24\u201348 hours.',
    'Catheter Tip Culture & Sensitivity':COND_PRESETS[3][1],
    'Tissue / Biopsy Culture & Sensitivity':COND_PRESETS[4][1],
    'Prostatic / Urethral Secretion Culture & Sensitivity':COND_PRESETS[3][1]
  };

  const GROWTH_POS = [
    'Heavy growth',
    'Moderate growth',
    'Light / Scanty growth',
    'Pure growth',
    'Mixed growth',
    'Positive growth (Custom)'
  ];

  const GROWTH_NEG = [
    'No growth after 24 hours of incubation',
    'No growth after 48 hours of incubation',
    'No growth after 72 hours of incubation',
    'No growth after 5 days of incubation',
    'No growth after 3 subcultures',
    'Growth of normal flora',
    'Growth of normal intestinal flora',
    'No growth (Custom text)'
  ];

  const SWAB_SITES = [
    'Wound Swab','Nasal Swab','Throat Swab','Ear Swab','Eye / Conjunctival Swab',
    'High Vaginal Swab','Endocervical Swab','Urethral Swab','Skin / Lesion Swab',
    'Rectal / Perianal Swab','Oral Swab','Axillary / Groin Swab'
  ];

  const ORG_NOTE_PRESETS = ['ESBL','CARBA','AMPC','MRSA'];

  const COLONY_COUNTS = [
    '25000 CFU/mL',
    '50000 CFU/mL',
    '75000 CFU/mL',
    'More than 100000 CFU/mL'
  ];

  const GRAM_PRESETS = [
    '',
    'Gram-positive cocci in clusters',
    'Gram-positive cocci in pairs / chains',
    'Gram-negative bacilli',
    'Gram-negative diplococci',
    'Mixed Gram-positive & Gram-negative flora',
    'Yeast / Budding cells & pseudohyphae',
    'No organisms seen'
  ];

  const PUS_PRESETS = ['','Nil','0-2 / HPF','2-4 / HPF','3-5 / HPF','5-8 / HPF','8-10 / HPF','10-15 / HPF','15-20 / HPF','20-30 / HPF','30-50 / HPF','50-100 / HPF','Over 100 / HPF'];
  const RBC_PRESETS = ['','Nil','0-2 / HPF','2-4 / HPF','3-5 / HPF','5-8 / HPF','8-10 / HPF','10-15 / HPF','15-20 / HPF','20-30 / HPF','30-50 / HPF','Over 50 / HPF','Over 100 / HPF'];
  const EPI_PRESETS = ['','Nil','Few','+1','+2','+3'];

  const ORGANISM_GROUPS = [
    ['Gram-Negative Bacilli & Cocci',[
      'Escherichia coli','Klebsiella pneumoniae','Klebsiella oxytoca','Pseudomonas aeruginosa',
      'Acinetobacter baumannii','Proteus mirabilis','Proteus vulgaris','Enterobacter cloacae',
      'Enterobacter aerogenes','Serratia marcescens','Citrobacter freundii','Citrobacter koseri',
      'Morganella morganii','Providencia stuartii','Salmonella typhi','Salmonella spp.',
      'Shigella spp.','Stenotrophomonas maltophilia','Burkholderia cepacia','Haemophilus influenzae',
      'Neisseria meningitidis','Neisseria gonorrhoeae','Moraxella catarrhalis'
    ]],
    ['Gram-Positive Cocci & Bacilli',[
      'Staphylococcus aureus','Methicillin-Resistant Staphylococcus aureus (MRSA)',
      'Coagulase-Negative Staphylococcus (CoNS)','Staphylococcus epidermidis','Staphylococcus saprophyticus',
      'Streptococcus pyogenes (Group A)','Streptococcus agalactiae (Group B)','Streptococcus pneumoniae',
      'Viridans Streptococci','Enterococcus faecalis','Enterococcus faecium',
      'Corynebacterium spp.','Listeria monocytogenes','Bacillus spp.'
    ]],
    ['Fungi & Yeasts',[
      'Candida albicans','Candida non-albicans (Candida spp.)','Candida tropicalis',
      'Candida glabrata','Candida krusei','Aspergillus spp.'
    ]],
    ['Anaerobes',[
      'Bacteroides fragilis','Clostridium spp.','Peptostreptococcus spp.'
    ]]
  ];

  const ALL_ORGANISMS = [];
  ORGANISM_GROUPS.forEach(g => g[1].forEach(o => ALL_ORGANISMS.push(o)));

  const COMMENT_TEMPLATES = [
    ['ESBL','ESBL-producing strain detected. Carbapenems (e.g., Meropenem, Imipenem) or beta-lactam/beta-lactamase inhibitor combinations may be considered per clinical judgment and susceptibility results.'],
    ['CARBA','Carbapenemase-producing organism (CPO) suspected/detected. Strict infection control precautions and infectious disease consultation are strongly recommended.'],
    ['MRSA','Methicillin-resistant Staphylococcus aureus (MRSA) isolated. Beta-lactam antibiotics are clinically ineffective; consider Vancomycin, Teicoplanin, or Linezolid based on susceptibility.'],
    ['AMPC','AmpC beta-lactamase producing strain suspected. Third-generation cephalosporins may fail clinically despite in-vitro testing; Cefepime or Carbapenems may be preferred per clinical correlation.'],
    ['Repeat / Contamination','Mixed or non-significant growth suggestive of possible specimen contamination. Clinical correlation and repeat culture on a properly collected specimen are advised if symptoms persist.'],
    ['Wound / Pus No Growth','A "No Growth" result from a wound or pus swab may occur if:\n1. The patient received prior antibiotic therapy before specimen collection.\n2. Superficial swabbing was performed (e.g., sampling dry surface crust rather than deep purulent exudate).\nClinical correlation is advised; consider a repeat deep-wound swab or aspirate if signs of infection persist.'],
    ['Clinical Correlation','Antimicrobial therapy should be guided by clinical findings, site of infection, patient age, and renal/hepatic function.']
  ];

  const CLSI_GROUP_LABELS = {
    entero:'Enterobacterales (E. coli, Klebsiella, Proteus...)',
    pseudo:'Pseudomonas / Non-Fermenters',
    staph:'Staphylococcus spp.',
    enterococcus:'Enterococcus spp.',
    strep:'Streptococcus spp.'
  };

  const CLSI_ZONE_BP = {
    entero:{
      'Ampicillin (AMP)':[13,17],'Amoxicillin / Clavulanic acid (AMC)':[13,18],'Ampicillin / Sulbactam (SAM)':[11,15],
      'Piperacillin / Tazobactam (TZP)':[14,21],'Cephalexin / Cephradine (CE)':[14,18],'Cefadroxil / Cefprozil (CFR)':[14,18],
      'Cefuroxime (CXM)':[14,18],'Cefoxitin (FOX)':[14,18],'Cefixime (CFM)':[15,19],'Cefotaxime (CTX)':[22,26],
      'Ceftriaxone (CRO)':[19,23],'Ceftazidime (CAZ)':[17,21],'Cefepime (FEP)':[18,25],'Cefoperazone / Sulbactam (SCF)':[15,21],
      'Aztreonam (ATM)':[17,21],'Ertapenem (ETP)':[18,22],'Meropenem (MEM)':[19,23],'Imipenem (IPM)':[19,23],
      'Gentamicin (CN)':[12,15],'Amikacin (AK)':[14,17],'Tobramycin (TOB)':[12,15],'Ciprofloxacin (CIP)':[21,26],
      'Levofloxacin (LEV)':[16,21],'Ofloxacin (OFX)':[12,16],'Norfloxacin (NOR)':[12,17],'Moxifloxacin (MXF)':[15,19],
      'Trimethoprim / Sulfamethoxazole (SXT)':[10,16],'Nitrofurantoin (F)':[14,17],'Fosfomycin (FOS)':[12,16],
      'Doxycycline (DO)':[10,14],'Tetracycline (TE)':[11,15],'Tigecycline (TGC)':[14,19],'Chloramphenicol (C)':[12,18]
    },
    pseudo:{
      'Piperacillin / Tazobactam (TZP)':[14,21],'Ceftazidime (CAZ)':[14,18],'Cefepime (FEP)':[14,18],
      'Cefoperazone / Sulbactam (SCF)':[15,21],'Aztreonam (ATM)':[15,22],'Meropenem (MEM)':[15,19],'Imipenem (IPM)':[15,19],
      'Gentamicin (CN)':[12,15],'Amikacin (AK)':[14,17],'Tobramycin (TOB)':[12,15],
      'Ciprofloxacin (CIP)':[18,25],'Levofloxacin (LEV)':[14,22],'Ofloxacin (OFX)':[12,16],'Norfloxacin (NOR)':[12,17]
    },
    staph:{
      'Penicillin G (P)':[28,29],'Cefoxitin (FOX)':[21,22],'Oxacillin (OX)':[10,13],'Amoxicillin / Clavulanic acid (AMC)':[19,20],
      'Ampicillin / Sulbactam (SAM)':[11,15],'Cephalexin / Cephradine (CE)':[14,18],'Cefuroxime (CXM)':[14,18],
      'Ceftriaxone (CRO)':[13,21],'Gentamicin (CN)':[12,15],'Amikacin (AK)':[14,17],'Ciprofloxacin (CIP)':[15,21],
      'Levofloxacin (LEV)':[15,19],'Ofloxacin (OFX)':[14,18],'Moxifloxacin (MXF)':[20,24],'Erythromycin (E)':[13,23],
      'Azithromycin (AZM)':[13,18],'Clindamycin (DA)':[14,21],'Trimethoprim / Sulfamethoxazole (SXT)':[10,16],
      'Nitrofurantoin (F)':[14,17],'Doxycycline (DO)':[12,16],'Tetracycline (TE)':[14,19],'Chloramphenicol (C)':[12,18],
      'Rifampicin (RD)':[16,20],'Linezolid (LZD)':[20,21],'Teicoplanin (TEC)':[10,14],'Fusidic acid (FA)':[18,22]
    },
    enterococcus:{
      'Penicillin G (P)':[14,15],'Ampicillin (AMP)':[16,17],'Ciprofloxacin (CIP)':[15,21],'Levofloxacin (LEV)':[13,17],
      'Nitrofurantoin (F)':[14,17],'Fosfomycin (FOS)':[12,16],'Doxycycline (DO)':[12,16],'Tetracycline (TE)':[14,19],
      'Erythromycin (E)':[13,23],'Chloramphenicol (C)':[12,18],'Vancomycin (VA)':[14,17],'Teicoplanin (TEC)':[10,14],
      'Linezolid (LZD)':[20,23],'Rifampicin (RD)':[16,20]
    },
    strep:{
      'Penicillin G (P)':[23,24],'Ampicillin (AMP)':[23,24],'Cefotaxime (CTX)':[23,24],'Ceftriaxone (CRO)':[23,24],
      'Cefepime (FEP)':[23,24],'Levofloxacin (LEV)':[13,17],'Ofloxacin (OFX)':[12,16],'Moxifloxacin (MXF)':[14,18],
      'Erythromycin (E)':[15,21],'Azithromycin (AZM)':[13,18],'Clindamycin (DA)':[15,19],'Vancomycin (VA)':[16,17],
      'Linezolid (LZD)':[20,21],'Tetracycline (TE)':[18,23],'Chloramphenicol (C)':[17,21]
    }
  };

  const DISK_PANELS = {
    gn_urine:{ label:'Urine — Gram-Negative (Enterobacterales)', disks:['Nitrofurantoin (F)','Fosfomycin (FOS)','Amoxicillin / Clavulanic acid (AMC)','Cefuroxime (CXM)','Cefixime (CFM)','Ceftriaxone (CRO)','Trimethoprim / Sulfamethoxazole (SXT)','Ciprofloxacin (CIP)','Levofloxacin (LEV)','Gentamicin (CN)','Amikacin (AK)','Meropenem (MEM)'] },
    gn_blood:{ label:'Blood / CSF / Systemic — Gram-Negative', disks:['Ampicillin / Sulbactam (SAM)','Amoxicillin / Clavulanic acid (AMC)','Ceftriaxone (CRO)','Cefotaxime (CTX)','Ceftazidime (CAZ)','Cefepime (FEP)','Piperacillin / Tazobactam (TZP)','Ciprofloxacin (CIP)','Gentamicin (CN)','Amikacin (AK)','Meropenem (MEM)','Imipenem (IPM)'] },
    gn_general:{ label:'Swab / Wound / Sputum — Gram-Negative', disks:['Amoxicillin / Clavulanic acid (AMC)','Ampicillin / Sulbactam (SAM)','Cefuroxime (CXM)','Ceftriaxone (CRO)','Ceftazidime (CAZ)','Cefepime (FEP)','Ciprofloxacin (CIP)','Levofloxacin (LEV)','Trimethoprim / Sulfamethoxazole (SXT)','Gentamicin (CN)','Amikacin (AK)','Meropenem (MEM)'] },
    gn_stool:{ label:'Stool — Enteric Gram-Negative', disks:['Ampicillin (AMP)','Amoxicillin / Clavulanic acid (AMC)','Azithromycin (AZM)','Ceftriaxone (CRO)','Cefixime (CFM)','Ciprofloxacin (CIP)','Trimethoprim / Sulfamethoxazole (SXT)','Doxycycline (DO)','Chloramphenicol (C)','Meropenem (MEM)'] },
    pseudo:{ label:'Pseudomonas / Non-Fermenters', disks:['Ceftazidime (CAZ)','Cefepime (FEP)','Piperacillin / Tazobactam (TZP)','Cefoperazone / Sulbactam (SCF)','Aztreonam (ATM)','Ciprofloxacin (CIP)','Levofloxacin (LEV)','Gentamicin (CN)','Amikacin (AK)','Tobramycin (TOB)','Meropenem (MEM)','Imipenem (IPM)','Colistin (CT)'] },
    gp_staph:{ label:'Gram-Positive Cocci (Staphylococcus)', disks:['Cefoxitin (FOX)','Oxacillin (OX)','Amoxicillin / Clavulanic acid (AMC)','Cephalexin / Cephradine (CE)','Clindamycin (DA)','Erythromycin (E)','Azithromycin (AZM)','Trimethoprim / Sulfamethoxazole (SXT)','Doxycycline (DO)','Ciprofloxacin (CIP)','Gentamicin (CN)','Vancomycin (VA)','Linezolid (LZD)','Fusidic acid (FA)'] },
    gp_strep:{ label:'Gram-Positive Cocci (Streptococcus / Enterococcus)', disks:['Penicillin G (P)','Ampicillin (AMP)','Amoxicillin / Clavulanic acid (AMC)','Ceftriaxone (CRO)','Cefotaxime (CTX)','Erythromycin (E)','Azithromycin (AZM)','Clindamycin (DA)','Levofloxacin (LEV)','Nitrofurantoin (F)','Vancomycin (VA)','Teicoplanin (TEC)','Linezolid (LZD)'] },
    fungal:{ label:'Fungi / Candida Panel', disks:['Fluconazole (FLU)','Itraconazole (ITR)','Voriconazole (VOR)','Ketoconazole (KET)','Clotrimazole (CLO)','Nystatin (NY)','Caspofungin (CAS)','Micafungin (MYC)','Amphotericin B (AMB)'] }
  };

  const STARTER_TEMPLATES = [
    { id:'tpl_neg_48', name:'⚡ No Growth (48h Aerobic)', apply(d){
      d.nogrowth = true;
      d.growthType = (/blood/i.test(d.ttype||'')) ? 'No growth after 5 days of incubation' : (/fung/i.test(d.ttype||'')) ? 'No growth (Custom text)' : 'No growth after 48 hours of incubation';
      d.ngtext = (/blood/i.test(d.ttype||'')) ? 'No growth after 5 days of incubation' : (/fung/i.test(d.ttype||'')) ? 'No Fungal Growth after incubation' : (/stool/i.test(d.ttype||'')) ? 'Growth of normal intestinal flora (No enteric pathogens isolated)' : (/throat/i.test(d.ttype||'')) ? 'Growth of normal flora (No Group A Streptococcus isolated)' : 'No growth after 48 hours of incubation';
      if(/stool/i.test(d.ttype||'')) d.growthType = 'Growth of normal intestinal flora';
      if(/throat/i.test(d.ttype||'')) d.growthType = 'Growth of normal flora';
      d.org = ''; d.orgnote = ''; d.abx = {}; d.custom = []; d.hasOrg2 = false; d.org2 = ''; d.abx2 = {}; d.custom2 = [];
    }},
    { id:'tpl_ecoli_uti', name:'🦠 Typical Urine E. coli (>100k CFU/mL)', apply(d){
      d.nogrowth = false; d.growthType = 'Pure growth'; d.colonyCount = 'More than 100000 CFU/mL';
      d.org = 'Escherichia coli'; d.orgCustomMode = false; d.orgnote = '';
      d.abx = { 'Nitrofurantoin (F)':'S', 'Fosfomycin (FOS)':'S', 'Amikacin (AK)':'S', 'Meropenem (MEM)':'S', 'Ciprofloxacin (CIP)':'S', 'Amoxicillin / Clavulanic acid (AMC)':'I', 'Ampicillin (AMP)':'R', 'Trimethoprim / Sulfamethoxazole (SXT)':'R' };
    }},
    { id:'tpl_kleb_esbl', name:'🦠 Klebsiella pneumoniae (ESBL)', apply(d){
      d.nogrowth = false; d.growthType = 'Heavy growth';
      if(/urine/i.test(d.ttype||'')) d.colonyCount = 'More than 100000 CFU/mL';
      d.org = 'Klebsiella pneumoniae'; d.orgCustomMode = false; d.orgnote = 'ESBL';
      d.abx = { 'Meropenem (MEM)':'S', 'Imipenem (IPM)':'S', 'Ertapenem (ETP)':'S', 'Amikacin (AK)':'S', 'Piperacillin / Tazobactam (TZP)':'S', 'Ceftriaxone (CRO)':'R', 'Cefotaxime (CTX)':'R', 'Ceftazidime (CAZ)':'R', 'Ampicillin (AMP)':'R' };
    }},
    { id:'tpl_staph_mrsa', name:'🦠 Staph. aureus (MRSA)', apply(d){
      d.nogrowth = false; d.growthType = 'Heavy growth';
      d.org = 'Staphylococcus aureus'; d.orgCustomMode = false; d.orgnote = 'MRSA';
      d.abx = { 'Vancomycin (VA)':'S', 'Linezolid (LZD)':'S', 'Teicoplanin (TEC)':'S', 'Doxycycline (DO)':'S', 'Trimethoprim / Sulfamethoxazole (SXT)':'S', 'Cefoxitin (FOX)':'R', 'Oxacillin (OX)':'R', 'Penicillin G (P)':'R', 'Amoxicillin / Clavulanic acid (AMC)':'R', 'Ceftriaxone (CRO)':'R' };
    }},
    { id:'tpl_candida', name:'🍄 Candida albicans (Antifungal Panel)', apply(d){
      d.nogrowth = false; d.growthType = 'Moderate growth';
      d.org = 'Candida albicans'; d.orgCustomMode = false; d.orgnote = '';
      d.abx = { 'Fluconazole (FLU)':'S', 'Voriconazole (VOR)':'S', 'Itraconazole (ITR)':'S', 'Nystatin (NY)':'S', 'Clotrimazole (CLO)':'S', 'Amphotericin B (AMB)':'S' };
    }}
  ];

  const GRAM_NEG_LIST = ['escherichia','klebsiella','pseudomonas','acinetobacter','proteus','enterobacter','serratia','citrobacter','morganella','providencia','salmonella','shigella','stenotrophomonas','burkholderia'];
  const ENTERO_LIST = ['escherichia','klebsiella','proteus','enterobacter','serratia','citrobacter','morganella','providencia','salmonella','shigella'];
  const GRAM_POS_ONLY_ABX = ['vancomycin','teicoplanin','linezolid','clindamycin','oxacillin','penicillin g','fusidic acid','erythromycin'];
  const CEPH_ALL = ['cephalexin','cefadroxil','cefuroxime','cefoxitin','cefotaxime','ceftriaxone','ceftazidime','cefepime','cefixime','cefoperazone'];

  /* ==================== PURE CLINICAL HELPERS ==================== */
  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function cssEsc(s){
    const str = String(s == null ? '' : s);
    if(typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(str);
    return str.replace(/["\\]/g, '\\$&');
  }

  function isCultureTest(testObj, code){
    const c = String((testObj && testObj.code) || code || '').toUpperCase();
    if(!c) return false;
    // Direct microscopy standalone stains stay simple dropdowns
    if(c === 'ZNSTAIN' || c === 'GRAMST' || c === 'KOHMNT' || c === 'INDINK') return false;
    if(/CULT$/i.test(c)) return true;
    if(testObj){
      if(testObj.subGroup === 'DIRECT MICROSCOPY & STAINS') return false;
      if(testObj.dept === 'Microbiology' && /cult|sensitivity|antibiogram/i.test(String(testObj.name || '') + ' ' + String(testObj.method || ''))) return true;
    }
    return false;
  }

  function mapCultureDefaults(code, testObj){
    const c = String(code || '').toUpperCase();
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
    const hit = TYPES.find(t => t[0].toLowerCase() === nm.toLowerCase());
    if(hit) return { ttype: hit[0], tcustom: '', stype: hit[1] || 'Clinical Specimen' };
    return { ttype:'Other', tcustom:nm, stype:'Clinical Specimen' };
  }

  function defaultCondForType(tt){
    return TYPE_COND_MAP[tt] || COND_PRESETS[3][1];
  }

  function matchCondPreset(condText){
    const t = String(condText || '').trim();
    for(let i = 0; i < COND_PRESETS.length - 1; i++){
      if(COND_PRESETS[i][1] === t) return COND_PRESETS[i][0];
    }
    return 'Custom (Edit Manually)';
  }

  function isNoGrowthType(gt){ return GROWTH_NEG.indexOf(gt) >= 0; }

  function tname(c){
    return (c.ttype === 'Other') ? ((c.tcustom || '').trim() || 'Culture & Sensitivity') : (c.ttype || 'Culture & Sensitivity');
  }

  function getGrowthLabel(c){
    if(c.nogrowth) return (c.ngtext || 'No growth').trim();
    const gt = c.growthType || GROWTH_POS[0];
    if(gt === 'Positive growth (Custom)') return (c.growthCustom || 'Positive growth').trim();
    return gt;
  }

  function isFungalOrganism(orgName){
    const o = String(orgName || '').toLowerCase();
    return ['candida','aspergillus','cryptococcus','yeast','trichophyton','mucor','fusarium','dermatophyte'].some(k => o.indexOf(k) >= 0);
  }

  function getAgentListForOrg(orgName, ttype){
    if(isFungalOrganism(orgName) || (!orgName && /fung/i.test(String(ttype || '')))) return ANTIFUNGALS;
    return ABX;
  }

  function matchOrgPreset(orgText){
    const t = String(orgText || '').trim();
    if(!t) return '';
    return ALL_ORGANISMS.indexOf(t) >= 0 ? t : '__custom__';
  }

  function splitNoteTokens(str){
    return String(str || '').split(',').map(x => x.trim()).filter(Boolean);
  }
  function hasNoteToken(str, tok){
    return splitNoteTokens(str).some(x => x.toUpperCase() === tok.toUpperCase());
  }
  function toggleNoteToken(str, tok){
    const parts = splitNoteTokens(str);
    const idx = parts.findIndex(x => x.toUpperCase() === tok.toUpperCase());
    if(idx >= 0) parts.splice(idx, 1);
    else parts.push(tok);
    return parts.join(', ');
  }

  function parseAge(str){
    const t = String(str || '').trim();
    if(!t) return {num:'', unit:'Years'};
    const m = t.match(/^(\d+(?:\.\d+)?)\s*(day|days|month|months|year|years|d|m|y)?/i);
    if(!m) return {num:'', unit:'Years'};
    const uRaw = (m[2] || '').toLowerCase();
    let unit = 'Years';
    if(uRaw.indexOf('d') === 0) unit = 'Days';
    else if(uRaw.indexOf('m') === 0) unit = 'Months';
    return {num:m[1], unit};
  }

  function isPediatricCase(c){
    const p = parseAge(c.age);
    if(!p.num) return false;
    if(p.unit === 'Days' || p.unit === 'Months') return true;
    return Number(p.num) < 18;
  }

  function getSafetyTag(abLabel, c){
    const peds = isPediatricCase(c), preg = !!(c.sex === 'Female' && c.pregnant);
    if(!peds && !preg) return '';
    const low = String(abLabel || '').toLowerCase();
    if(['ciprofloxacin','levofloxacin','ofloxacin','norfloxacin','moxifloxacin'].some(k => low.indexOf(k) >= 0)){
      return (peds && preg) ? 'Peds/Preg' : (peds ? 'Peds Caution' : 'Preg Caution');
    }
    if(['doxycycline','tetracycline','tigecycline'].some(k => low.indexOf(k) >= 0)){
      const p = parseAge(c.age);
      const under8 = peds && (p.unit !== 'Years' || Number(p.num) < 8);
      if(under8 && preg) return '<8y/Preg';
      if(under8) return 'Avoid <8y';
      if(preg) return 'Avoid Preg';
    }
    if(preg && ['gentamicin','amikacin','tobramycin','trimethoprim','chloramphenicol'].some(k => low.indexOf(k) >= 0)){
      return 'Preg Caution';
    }
    if(peds && low.indexOf('chloramphenicol') >= 0){
      const p2 = parseAge(c.age);
      if(p2.unit === 'Days') return 'Neonate';
    }
    return '';
  }

  function getClinicalPriorityScore(name, c){
    let score = (ABX_CLINICAL_RANK[name] !== undefined) ? ABX_CLINICAL_RANK[name] : 35;
    const tt = String((c && (c.ttype || c.tcustom)) || '').toLowerCase();
    const st = String((c && c.stype) || '').toLowerCase();
    const isUrine = tt.indexOf('urine') >= 0 || st.indexOf('urine') >= 0;
    const isInvasive = tt.indexOf('blood') >= 0 || tt.indexOf('csf') >= 0 || tt.indexOf('body fluid') >= 0 || tt.indexOf('cvl') >= 0 || st.indexOf('blood') >= 0 || st.indexOf('csf') >= 0 || st.indexOf('cvl') >= 0;
    if(isUrine){
      if(name === 'Nitrofurantoin (F)') score = 5;
      else if(name === 'Fosfomycin (FOS)') score = 6;
      else if(name === 'Cefixime (CFM)') score = 13;
      else if(name === 'Trimethoprim / Sulfamethoxazole (SXT)') score = 15;
      else if(name === 'Norfloxacin (NOR)') score = 27;
    }else if(isInvasive){
      if(name === 'Cefotaxime (CTX)') score = 11;
      else if(name === 'Ceftriaxone (CRO)') score = 12;
      else if(name === 'Ampicillin / Sulbactam (SAM)') score = 13;
      else if(name === 'Oxacillin (OX)') score = 14;
      else if(name === 'Cefuroxime (CXM)') score = 15;
      else if(name === 'Piperacillin / Tazobactam (TZP)') score = 19;
      else if(name === 'Cefepime (FEP)') score = 20;
      else if(name === 'Ceftazidime (CAZ)') score = 21;
      else if(name === 'Nitrofurantoin (F)' || name === 'Fosfomycin (FOS)' || name === 'Norfloxacin (NOR)' || name === 'Fusidic acid (FA)') score += 80;
    }
    if(c && getSafetyTag(name, c)) score += 200;
    if(c){
      const ap = parseAge(c.age);
      if(ap && ap.unit === 'Days' && (name === 'Ceftriaxone (CRO)' || name === 'Trimethoprim / Sulfamethoxazole (SXT)')){
        score += 200;
      }
    }
    return score;
  }

  function sortSensitiveByClinicalPriority(items, c){
    if(!items || items.length < 2) return items || [];
    if(c && c.smartSortS === false) return items;
    return items.map((n, idx) => ({ n, idx, s: getClinicalPriorityScore(n, c) }))
      .sort((a, b) => (a.s !== b.s) ? (a.s - b.s) : (a.idx - b.idx))
      .map(x => x.n);
  }

  function inferClsiGroup(orgName, overrideGroup){
    if(overrideGroup && CLSI_ZONE_BP[overrideGroup]) return overrideGroup;
    const o = String(orgName || '').toLowerCase();
    if(o.indexOf('pseudomonas') >= 0 || o.indexOf('acinetobacter') >= 0 || o.indexOf('stenotrophomonas') >= 0 || o.indexOf('burkholderia') >= 0) return 'pseudo';
    if(o.indexOf('staphyl') >= 0 || o.indexOf('mrsa') >= 0) return 'staph';
    if(o.indexOf('enterococ') >= 0) return 'enterococcus';
    if(o.indexOf('strept') >= 0) return 'strep';
    return 'entero';
  }

  function evalZoneDiameter(abLabel, mmVal, orgName, overrideGroup){
    const mm = parseFloat(mmVal);
    if(isNaN(mm) || mm <= 0) return '';
    const grp = inferClsiGroup(orgName, overrideGroup);
    const tbl = CLSI_ZONE_BP[grp] || CLSI_ZONE_BP.entero;
    const bp = tbl[abLabel] || CLSI_ZONE_BP.entero[abLabel];
    if(!bp) return '';
    if(mm <= bp[0]) return 'R';
    if(mm >= bp[1]) return 'S';
    return 'I';
  }

  function getZoneBpHint(abLabel, orgName, overrideGroup){
    const grp = inferClsiGroup(orgName, overrideGroup);
    const tbl = CLSI_ZONE_BP[grp] || CLSI_ZONE_BP.entero;
    const bp = tbl[abLabel] || CLSI_ZONE_BP.entero[abLabel];
    if(!bp) return 'No CLSI disk breakpoint for this group — select S/I/R manually';
    return `CLSI (${grp}): R <= ${bp[0]}mm | S >= ${bp[1]}mm`;
  }

  function countSIR(c, isOrg2){
    const cnt = {S:0, I:0, R:0};
    const map = isOrg2 ? (c.abx2 || {}) : (c.abx || {});
    const cus = isOrg2 ? (c.custom2 || []) : (c.custom || []);
    Object.keys(map).forEach(k => { if(map[k] && cnt[map[k]] !== undefined) cnt[map[k]]++; });
    cus.forEach(x => { if(x && x.r && cnt[x.r] !== undefined) cnt[x.r]++; });
    return cnt;
  }

  function inferDiskPanelKey(c){
    if(c && c.diskPanelGroup && DISK_PANELS[c.diskPanelGroup]) return c.diskPanelGroup;
    const org = String((c && c.org) || '').toLowerCase();
    const gram = String((c && c.gramStain) || '').toLowerCase();
    const tt = String((c && (c.ttype || c.tcustom)) || '').toLowerCase();
    const st = String((c && c.stype) || '').toLowerCase();
    if(isFungalOrganism(c && c.org) || gram.indexOf('yeast') >= 0 || gram.indexOf('budding') >= 0 || gram.indexOf('candida') >= 0 || tt.indexOf('fung') >= 0) return 'fungal';
    if(org.indexOf('pseudomonas') >= 0 || org.indexOf('acinetobacter') >= 0 || org.indexOf('stenotrophomonas') >= 0 || org.indexOf('burkholderia') >= 0) return 'pseudo';
    if(org.indexOf('staphyl') >= 0 || org.indexOf('mrsa') >= 0 || gram.indexOf('clusters') >= 0) return 'gp_staph';
    if(org.indexOf('strept') >= 0 || org.indexOf('enterococ') >= 0 || gram.indexOf('chains') >= 0 || gram.indexOf('pairs') >= 0 || gram.indexOf('diplococ') >= 0) return 'gp_strep';
    if(gram.indexOf('gram-positive') >= 0 || gram.indexOf('gram positive') >= 0) return 'gp_staph';
    if(tt.indexOf('urine') >= 0 || st.indexOf('urine') >= 0) return 'gn_urine';
    if(tt.indexOf('blood') >= 0 || tt.indexOf('csf') >= 0 || tt.indexOf('body fluid') >= 0 || st.indexOf('blood') >= 0 || st.indexOf('csf') >= 0) return 'gn_blood';
    if(tt.indexOf('stool') >= 0 || st.indexOf('stool') >= 0) return 'gn_stool';
    return 'gn_general';
  }

  function detectPhenotypes(orgName, abxMap, customArr, curNote){
    const org = String(orgName || '').trim().toLowerCase();
    if(!org) return [];
    const resMap = {};
    Object.keys(abxMap || {}).forEach(k => { if(abxMap[k]) resMap[k.toLowerCase()] = abxMap[k]; });
    (customArr || []).forEach(x => { if(x && x.r) resMap[String(x.n || '').toLowerCase()] = x.r; });
    const hasRes = (keys, val) => Object.keys(resMap).some(k => resMap[k] === val && keys.some(kw => k.indexOf(kw) >= 0));
    const sugg = [];
    const isGN = GRAM_NEG_LIST.some(g => org.indexOf(g) >= 0);
    const isEntero = ENTERO_LIST.some(g => org.indexOf(g) >= 0);
    const carbR = hasRes(['meropenem','imipenem','ertapenem'], 'R');
    const ceph3R = hasRes(['ceftriaxone','cefotaxime','ceftazidime'], 'R');
    const foxR = hasRes(['cefoxitin'], 'R');
    const fepS = hasRes(['cefepime'], 'S');
    if(isGN && org.indexOf('stenotrophomonas') < 0 && carbR && !hasNoteToken(curNote, 'CARBA')){
      sugg.push({ tok:'CARBA', msg:'Carbapenem resistance detected — consider marking CARBA.' });
    }
    if(isEntero && ceph3R && !carbR && !hasNoteToken(curNote, 'ESBL')){
      sugg.push({ tok:'ESBL', msg:'3rd-gen Cephalosporin resistance with Carbapenem sparing — pattern suggests ESBL.' });
    }
    if(isEntero && foxR && ceph3R && (fepS || hasRes(['amoxicillin'], 'R')) && !hasNoteToken(curNote, 'AMPC')){
      sugg.push({ tok:'AMPC', msg:'Cefoxitin + 3rd-gen Cephalosporin resistance pattern suggests AmpC.' });
    }
    if(org.indexOf('staphylococcus aureus') >= 0 && org.indexOf('mrsa') < 0 && org.indexOf('methicillin-resistant') < 0 && (foxR || hasRes(['oxacillin'], 'R')) && !hasNoteToken(curNote, 'MRSA')){
      sugg.push({ tok:'MRSA', msg:'Cefoxitin/Oxacillin resistance in S. aureus indicates MRSA.' });
    }
    return sugg;
  }

  function getIntrinsicWarningsFor(orgName, abxMap, customArr){
    const org = String(orgName || '').trim().toLowerCase();
    if(!org) return [];
    const tested = [];
    Object.keys(abxMap || {}).forEach(k => { if(abxMap[k] === 'S' || abxMap[k] === 'I') tested.push({n:k, r:abxMap[k]}); });
    (customArr || []).forEach(x => { if(x && (x.r === 'S' || x.r === 'I')) tested.push({n:x.n, r:x.r}); });
    if(!tested.length) return [];

    const rules = [];
    if(GRAM_NEG_LIST.some(g => org.indexOf(g) >= 0)){
      rules.push({keys:GRAM_POS_ONLY_ABX, reason:'Gram-negative bacilli are intrinsically resistant to Gram-positive agents.'});
    }
    if(org.indexOf('klebsiella') >= 0){
      rules.push({keys:['ampicillin (amp)'], reason:'Klebsiella spp. are intrinsically resistant to Ampicillin.'});
    }
    if(org.indexOf('pseudomonas') >= 0){
      rules.push({keys:['ampicillin','amoxicillin','cephalexin','cefadroxil','cefuroxime','cefotaxime','ceftriaxone','cefixime','cefoxitin','ertapenem','trimethoprim','tetracycline','doxycycline','tigecycline','nitrofurantoin','chloramphenicol'], reason:'Pseudomonas aeruginosa is intrinsically resistant to this agent.'});
    }
    if(org.indexOf('proteus') >= 0 || org.indexOf('morganella') >= 0 || org.indexOf('providencia') >= 0 || org.indexOf('serratia') >= 0){
      rules.push({keys:['colistin','nitrofurantoin','tetracycline','doxycycline','tigecycline'], reason:'Proteus/Morganella/Providencia/Serratia are intrinsically resistant to Colistin, Nitrofurantoin & Tetracyclines.'});
    }
    if(org.indexOf('enterobacter') >= 0 || org.indexOf('citrobacter freundii') >= 0){
      rules.push({keys:['ampicillin','amoxicillin','cephalexin','cefadroxil','cefoxitin'], reason:'Enterobacter / C. freundii are intrinsically resistant to Ampicillin, AMC & 1st-gen/Cefoxitin.'});
    }
    if(org.indexOf('acinetobacter') >= 0){
      rules.push({keys:['ampicillin (amp)','amoxicillin','cephalexin','cefuroxime','cefoxitin','ertapenem','aztreonam','fosfomycin','nitrofurantoin'], reason:'Acinetobacter baumannii is intrinsically resistant to this agent.'});
    }
    if(org.indexOf('enterococcus') >= 0){
      rules.push({keys:CEPH_ALL.concat(['clindamycin','trimethoprim','aztreonam','fusidic acid','oxacillin']), reason:'Enterococcus spp. are intrinsically resistant to Cephalosporins, Clindamycin, SXT & Aztreonam.'});
    }
    if(org.indexOf('mrsa') >= 0 || org.indexOf('methicillin-resistant') >= 0){
      rules.push({keys:CEPH_ALL.concat(['penicillin g','ampicillin','oxacillin','amoxicillin','piperacillin','imipenem','meropenem','ertapenem']), reason:'MRSA is clinically resistant to beta-lactams.'});
    }
    if(org.indexOf('stenotrophomonas') >= 0){
      rules.push({keys:['imipenem','meropenem','ertapenem','gentamicin','amikacin','tobramycin','aztreonam'], reason:'Stenotrophomonas maltophilia is intrinsically resistant to Carbapenems & Aminoglycosides.'});
    }

    const warns = [], seen = {};
    tested.forEach(item => {
      const low = String(item.n || '').toLowerCase();
      for(let i = 0; i < rules.length; i++){
        if(rules[i].keys.some(k => low.indexOf(k) >= 0) && !seen[item.n]){
          seen[item.n] = true;
          warns.push({ ab:item.n, res:item.r, reason:rules[i].reason });
          break;
        }
      }
    });
    return warns;
  }

  function getCrossResistanceWarnings(orgName, abxMap, customArr){
    const resMap = {};
    Object.keys(abxMap || {}).forEach(k => { if(abxMap[k]) resMap[k.toLowerCase()] = abxMap[k]; });
    (customArr || []).forEach(x => { if(x && x.r) resMap[String(x.n || '').toLowerCase()] = x.r; });
    const findWith = (keys, val) => Object.keys(resMap).filter(k => resMap[k] === val && keys.some(kw => k.indexOf(kw) >= 0));
    const warns = [];
    if(findWith(['ceftriaxone','cefotaxime','ceftazidime','cefepime'],'R').length && findWith(['cephalexin','cefadroxil','cefuroxime'],'S').length){
      warns.push('Cephalosporin generation mismatch: 3rd/4th-gen is Resistant (R) while 1st/2nd-gen is Sensitive (S) — verify disk readings.');
    }
    if(findWith(['amoxicillin / clavulanic','ampicillin / sulbactam','piperacillin / tazobactam'],'R').length && findWith(['ampicillin (amp)','penicillin g'],'S').length){
      warns.push('Beta-lactam/inhibitor combination is Resistant (R) while plain Ampicillin/Penicillin is Sensitive (S) — verify susceptibility.');
    }
    if(findWith(['meropenem','imipenem'],'R').length && findWith(['cephalexin','cefuroxime','ceftriaxone','cefotaxime'],'S').length){
      warns.push('Carbapenem is Resistant (R) while lower-generation Cephalosporin is Sensitive (S) — confirm Carbapenem reading.');
    }
    if((findWith(['ciprofloxacin'],'R').length && findWith(['levofloxacin'],'S').length) || (findWith(['levofloxacin'],'R').length && findWith(['ciprofloxacin'],'S').length)){
      warns.push('Fluoroquinolone discordance between Ciprofloxacin (CIP) and Levofloxacin (LEV) — verify zone diameters.');
    }
    if(findWith(['vancomycin'],'R').length && findWith(['teicoplanin'],'S').length){
      warns.push('Vancomycin is Resistant (R) while Teicoplanin is Sensitive (S) — confirm glycopeptide testing.');
    }
    if(String(orgName || '').toLowerCase().indexOf('staphylococcus') >= 0 && findWith(['erythromycin'],'R').length && findWith(['clindamycin'],'S').length){
      warns.push('Staphylococcus with Erythromycin (R) & Clindamycin (S) — perform D-test to rule out inducible Clindamycin resistance.');
    }
    return warns;
  }

  function detectContamination(c){
    if(!c || c.nogrowth) return [];
    const alerts = [];
    const tt = String(c.ttype || c.tcustom || '').toLowerCase();
    const st = String(c.stype || '').toLowerCase();
    const org = String(c.org || '').toLowerCase();
    const gl = String(getGrowthLabel(c) || '').toLowerCase();
    const epi = String(c.epiCells || '').toLowerCase();
    const pus = String(c.pusCells || '').toLowerCase();
    const isSterile = tt.indexOf('blood') >= 0 || tt.indexOf('csf') >= 0 || tt.indexOf('body fluid') >= 0 || st.indexOf('blood') >= 0 || st.indexOf('csf') >= 0;
    const isUrine = tt.indexOf('urine') >= 0 || st.indexOf('urine') >= 0;
    const isSputum = tt.indexOf('sputum') >= 0 || st.indexOf('sputum') >= 0;
    const heavyEpi = /\+{2,}|many|moderate|heavy|numerous|1[0-9]|2[0-9]|>\s*[5-9]|>\s*10/.test(epi);
    const skinFlora = /epidermidis|coagulase[- ]?negative|cons\b|bacillus|corynebact|diphtheroid|micrococcus|propionibact|cutibact/.test(org);

    if(isSterile && skinFlora){
      alerts.push({
        msg:`Possible skin flora contamination (${c.org}) in a sterile specimen (${c.stype}). Correlate clinically or confirm with a second independent culture set.`,
        note:`Clinical Note: Isolated organism (${c.org}) may represent skin flora contamination; please correlate clinically or confirm with a repeat sterile specimen.`
      });
    }
    if(isUrine && (gl.indexOf('mixed') >= 0 || c.hasOrg2) && heavyEpi){
      alerts.push({
        msg:`Possible perineal/collection contamination in Urine (Mixed growth with squamous epithelial cells: ${c.epiCells}).`,
        note:'Specimen Note: Mixed growth with significant squamous epithelial cells suggests possible collection contamination; repeat clean-catch midstream urine sample is recommended.'
      });
    }else if(isUrine && c.colonyCount && c.colonyCount.indexOf('25000') >= 0 && (gl.indexOf('mixed') >= 0 || gl.indexOf('light') >= 0)){
      alerts.push({
        msg:`Low colony count (25,000 CFU/mL) with ${getGrowthLabel(c)} — correlate with pyuria (pus cells) and clinical symptoms.`,
        note:'Clinical Note: Low bacterial colony count; correlate with urine microscopy (pus cells) and clinical presentation.'
      });
    }
    if(isSputum && heavyEpi && (!pus || /nil|none|few|0-2|1-3|<5/.test(pus))){
      alerts.push({
        msg:`Poor sputum quality (heavy squamous epithelial cells: ${c.epiCells}) — likely saliva/oropharyngeal contamination.`,
        note:'Specimen Quality Note: Abundant squamous epithelial cells indicate likely oropharyngeal/saliva contamination; a repeat deep-cough morning sputum sample is recommended.'
      });
    }
    return alerts;
  }

  function detectCriticalValues(c){
    if(!c || c.nogrowth) return [];
    const flags = [];
    const tt = String(c.ttype || c.tcustom || '').toLowerCase();
    const st = String(c.stype || '').toLowerCase();
    const org = String(c.org || '').trim();
    const orgL = org.toLowerCase();
    const noteU = String(c.orgnote || '').toUpperCase();
    const abx = c.abx || {};
    if(org && (tt.indexOf('blood') >= 0 || st.indexOf('blood') >= 0)){
      flags.push(isFungalOrganism(org) ? 'Candidaemia (Positive Fungal Blood Culture)' : `Positive Blood Culture (${org})`);
    }
    if(org && (tt.indexOf('csf') >= 0 || st.indexOf('csf') >= 0 || tt.indexOf('body fluid') >= 0)){
      flags.push(`Positive Sterile Fluid / CSF Culture (${org})`);
    }
    if(((orgL.indexOf('aureus') >= 0 || orgL.indexOf('mrsa') >= 0) && (abx['Oxacillin (OX)'] === 'R' || abx['Cefoxitin (FOX)'] === 'R')) || noteU.indexOf('MRSA') >= 0){
      flags.push('MRSA (Methicillin-Resistant Staph. aureus)');
    }
    if(abx['Meropenem (MEM)'] === 'R' || abx['Imipenem (IPM)'] === 'R' || abx['Ertapenem (ETP)'] === 'R' || noteU.indexOf('CARBA') >= 0 || noteU.indexOf('CRE') >= 0){
      flags.push('Carbapenem-Resistant Organism (CRE / CRAB / MDR)');
    }
    if(orgL.indexOf('enterococ') >= 0 && (abx['Vancomycin (VA)'] === 'R' || noteU.indexOf('VRE') >= 0)){
      flags.push('VRE (Vancomycin-Resistant Enterococcus)');
    }
    return flags;
  }

  function evaluateCascadeSuppression(c, orgName, abxMap, customArr, orgKey){
    const out = { items:[], activeMap:{}, activeCount:0, overrideCount:0 };
    if(!c || c.nogrowth || isFungalOrganism(orgName)) return out;
    const oKey = orgKey || 'o1';
    const overrides = c.cascadeOverrides || {};
    const tt = String((c.ttype || c.tcustom) || '').toLowerCase();
    const st = String(c.stype || '').toLowerCase();
    const org = String(orgName || '').toLowerCase();
    const note = String((oKey === 'o2' ? c.org2note : c.orgnote) || '').toLowerCase();

    const isUrine = tt.indexOf('urine') >= 0 || st.indexOf('urine') >= 0;
    const isBlood = tt.indexOf('blood') >= 0 || st.indexOf('blood') >= 0;
    const isCSF = tt.indexOf('csf') >= 0 || st.indexOf('csf') >= 0;
    const isFluid = tt.indexOf('body fluid') >= 0 || st.indexOf('fluid') >= 0;
    const isResp = tt.indexOf('sputum') >= 0 || tt.indexOf('bal') >= 0 || tt.indexOf('ett') >= 0 || tt.indexOf('respirat') >= 0 || st.indexOf('sputum') >= 0 || st.indexOf('bal') >= 0;

    const tested = {};
    Object.keys(abxMap || {}).forEach(k => { if(abxMap[k]) tested[k] = abxMap[k]; });
    (customArr || []).forEach(x => { if(x && x.n && x.r) tested[x.n] = x.r; });
    const testedKeys = Object.keys(tested);
    if(!testedKeys.length) return out;

    const found = {};
    const addRule = (drug, cat, reason) => { if(!found[drug]) found[drug] = { drug, status:tested[drug], cat, reason }; };
    const hasKey = (drug, patterns) => { const dl = drug.toLowerCase(); return patterns.some(p => dl.indexOf(p) >= 0); };

    const isStaph = org.indexOf('staphylococcus') >= 0 || org.indexOf('staph') >= 0;
    const isEntero = org.indexOf('enterococcus') >= 0;
    const isSalmShig = org.indexOf('salmonella') >= 0 || org.indexOf('shigella') >= 0;
    const isColistinIntrinsic = ['proteus','providencia','morganella','serratia','burkholderia'].some(k => org.indexOf(k) >= 0);
    const oxRes = (tested['Oxacillin (OX)'] === 'R' || tested['Cefoxitin (FOX)'] === 'R');
    const isMRSA = (note.indexOf('mrsa') >= 0) || (isStaph && oxRes);
    const phenos = detectPhenotypes(orgName, abxMap, customArr, oKey === 'o2' ? c.org2note : c.orgnote);
    const isESBL = (note.indexOf('esbl') >= 0) || phenos.some(p => (p.tok || '').toUpperCase() === 'ESBL');

    testedKeys.forEach(drug => {
      if(!isUrine && hasKey(drug, ['nitrofurantoin','fosfomycin','norfloxacin'])){
        addRule(drug, 'site', 'Urinary-only agent — does not reach therapeutic systemic/tissue levels outside the urinary tract (CLSI M100).');
      }
      if(isResp && hasKey(drug, ['daptomycin'])){
        addRule(drug, 'site', 'Inactivated by pulmonary surfactant — clinically ineffective in respiratory infections (CLSI M100).');
      }
      if(isUrine && hasKey(drug, ['tigecycline'])){
        addRule(drug, 'site', 'Minimal renal excretion — unreliable for urinary tract infections (CLSI M100).');
      }
      if(isCSF && hasKey(drug, ['cephalexin','cefadroxil','cefixime','cefuroxime','clindamycin','erythromycin','azithromycin','doxycycline','tetracycline','nitrofurantoin','fosfomycin','norfloxacin','fusidic'])){
        addRule(drug, 'site', 'Poor blood-brain barrier penetration — inappropriate for CSF/CNS infections (CLSI M100).');
      }
      if((isBlood || isCSF || isFluid || tt.indexOf('cvl') >= 0) && hasKey(drug, ['fusidic'])){
        addRule(drug, 'site', 'Not recommended as monotherapy for invasive bloodstream or sterile body fluid infections.');
      }
    });

    const BETA_LACTAM_PATS = ['penicillin','ampicillin','amoxicillin','piperacillin','cephalexin','cefadroxil','cefuroxime','cefotaxime','ceftriaxone','ceftazidime','cefepime','cefixime','cefoperazone','imipenem','meropenem','ertapenem'];
    const ESBL_SUPP_PATS = ['ampicillin (amp)','cephalexin','cefadroxil','cefuroxime','cefixime','cefotaxime','ceftriaxone','ceftazidime','aztreonam'];
    const CEPH_PATS = ['cephalexin','cefadroxil','cefuroxime','cefotaxime','ceftriaxone','ceftazidime','cefepime','cefixime','cefoperazone','cefoxitin'];
    const CEPH12_PATS = ['cephalexin','cefadroxil','cefuroxime','cefoxitin'];
    const AMINO_PATS = ['gentamicin','amikacin','tobramycin'];

    testedKeys.forEach(drug => {
      const r = tested[drug];
      if(r !== 'S' && r !== 'I') return;
      if(isMRSA && hasKey(drug, BETA_LACTAM_PATS)){
        addRule(drug, 'pheno', 'MRSA detected — clinically resistant to all Beta-Lactams regardless of in-vitro zone (CLSI M100).');
      }
      if(isESBL && r === 'S' && hasKey(drug, ESBL_SUPP_PATS)){
        addRule(drug, 'pheno', 'ESBL producer — avoid reporting Penicillins, 1st–3rd gen Cephalosporins, or Aztreonam as S.');
      }
      if(isEntero && (hasKey(drug, CEPH_PATS) || hasKey(drug, ['trimethoprim','clindamycin']) || hasKey(drug, AMINO_PATS))){
        addRule(drug, 'pheno', 'Enterococcus spp. — Cephalosporins, SXT, Clindamycin & monotherapy Aminoglycosides fail in vivo (CLSI M100).');
      }
      if(isSalmShig && (hasKey(drug, CEPH12_PATS) || hasKey(drug, AMINO_PATS))){
        addRule(drug, 'pheno', 'Salmonella/Shigella — 1st/2nd-gen Cephalosporins & Aminoglycosides are clinically inactive in vivo (CLSI M100).');
      }
      if(isColistinIntrinsic && hasKey(drug, ['colistin'])){
        addRule(drug, 'pheno', 'Intrinsically resistant to Colistin — do not report as S/I (CLSI M100).');
      }
    });

    const GNB_RESERVE = ['meropenem','imipenem','ertapenem','colistin','tigecycline'];
    const STAPH_RESERVE = ['vancomycin','teicoplanin','linezolid'];
    const effectiveFirstLine = testedKeys.filter(drug => {
      if(tested[drug] !== 'S' || found[drug]) return false;
      if(hasKey(drug, GNB_RESERVE) || hasKey(drug, STAPH_RESERVE)) return false;
      return true;
    });

    if(effectiveFirstLine.length >= 2){
      testedKeys.forEach(drug => {
        if(tested[drug] !== 'S' || found[drug]) return;
        if(!isStaph && !isEntero && hasKey(drug, GNB_RESERVE)){
          addRule(drug, 'steward', `Stewardship Cascade (CLSI) — Reserve agent suppressed because ${effectiveFirstLine.length} narrower/first-line agents are Sensitive (S).`);
        }
        if(isStaph && !isMRSA && hasKey(drug, STAPH_RESERVE)){
          addRule(drug, 'steward', `Stewardship Cascade (CLSI) — Anti-MRSA reserve drug suppressed because MSSA is Sensitive to ${effectiveFirstLine.length} first-line agents.`);
        }
      });
    }

    Object.keys(found).forEach(drug => {
      const item = found[drug];
      const cKey = oKey + '|' + drug;
      const isOver = !!overrides[cKey];
      item.cKey = cKey;
      item.overridden = isOver;
      out.items.push(item);
      if(isOver) out.overrideCount++;
      else {
        out.activeMap[drug] = item;
        out.activeCount++;
      }
    });
    return out;
  }

  /* ==================== REPORT BODY HTML & PAYLOAD BUILDERS (EXACT MICRO.HTML PARITY) ==================== */
  function splitCultureDetails(c){
    const txt = String(c.cond || '').trim();
    if(txt === 'Aerobic for 48hr on Blood and MacConkey') return {media:'Blood Agar & MacConkey Agar', incub:'Aerobic incubation at 37\u00B0C for 48 Hours'};
    if(txt === COND_PRESETS[1][1]) return {media:'Blood Agar, MacConkey Agar & Chocolate Agar', incub:'Aerobic & Anaerobic incubation at 37\u00B0C (3 Subcultures)'};
    if(txt === COND_PRESETS[2][1]) return {media:'Blood Agar, MacConkey Agar & CLED Agar', incub:'Aerobic incubation at 37\u00B0C for 24\u201348 Hours'};
    if(txt === COND_PRESETS[3][1]) return {media:'Blood Agar, MacConkey Agar & Chocolate Agar', incub:'Aerobic incubation at 37\u00B0C for 24\u201348 Hours'};
    if(txt === COND_PRESETS[4][1]) return {media:'Blood Agar, MacConkey Agar & Chocolate Agar', incub:'Aerobic & Anaerobic incubation at 37\u00B0C for 48 Hours'};
    if(txt === COND_PRESETS[5][1]) return {media:'Blood Agar, Chocolate Agar & MacConkey Agar', incub:'Aerobic & 5% CO2 incubation at 37\u00B0C for 24\u201348 Hours'};
    if(txt === COND_PRESETS[6][1]) return {media:'MacConkey Agar, XLD / SS Agar & Selenite F Broth', incub:'Aerobic incubation at 37\u00B0C for 24\u201348 Hours'};
    if(txt === COND_PRESETS[7][1]) return {media:'Sabouraud Dextrose Agar (SDA)', incub:'Incubation at 25\u00B0C\u201330\u00B0C and 37\u00B0C'};
    if(txt === COND_PRESETS[8][1]) return {media:'Blood Agar, Chocolate Agar & MacConkey Agar', incub:'Aerobic & 5% CO2 incubation at 37\u00B0C for 48\u201372 Hours'};
    return {media:txt || 'Blood Agar & MacConkey Agar', incub:'Aerobic incubation at 37\u00B0C for 48 Hours'};
  }

  function hasMicroContent(c){
    return !!(c.hasMicro && ((c.gramStain && c.gramStain.trim()) || (c.pusCells && c.pusCells.trim()) || (c.rbcs && c.rbcs.trim()) || (c.epiCells && c.epiCells.trim()) || (c.microOther && c.microOther.trim())));
  }

  function buildMicroHTML(c, isNg){
    if(!hasMicroContent(c)) return '';
    let rows = '';
    if(c.gramStain && c.gramStain.trim()) rows += `<tr><td class="mk">Gram Stain</td><td class="mv" colspan="3">${esc(c.gramStain.trim())}</td></tr>`;
    const hasCells = (c.pusCells && c.pusCells.trim()) || (c.rbcs && c.rbcs.trim());
    if(hasCells) rows += `<tr><td class="mk">Pus Cells (WBCs)</td><td class="mv">${esc((c.pusCells || '--').trim())}</td><td class="mk">RBCs</td><td class="mv">${esc((c.rbcs || '--').trim())}</td></tr>`;
    const hasEpi = (c.epiCells && c.epiCells.trim()) || (c.microOther && c.microOther.trim());
    if(hasEpi) rows += `<tr><td class="mk">Epithelial Cells</td><td class="mv">${esc((c.epiCells || '--').trim())}</td><td class="mk">Other Findings</td><td class="mv">${esc((c.microOther || '--').trim())}</td></tr>`;
    if(isNg) return `<div class="ng-sec">1. DIRECT MICROSCOPY</div><table class="micro-tbl">${rows}</table>`;
    return `<h2>1. DIRECT MICROSCOPY</h2><table class="micro-tbl">${rows}</table>`;
  }

  function listPlainHTML(items){
    return items.length ? items.map(x => '&bull; ' + esc(x)).join('<br>') : '<span style="color:#94A3B8">—</span>';
  }

  function sensitiveListHTML(items, showEg){
    if(!items.length) return '<span style="color:#94A3B8">—</span>';
    if(!showEg) return listPlainHTML(items);
    return items.map(name => {
      const info = EGYPT_DRUGS[name];
      if(!info) return `<div class="eg-item"><div class="eg-gen">&bull; ${esc(name)}</div></div>`;
      const pills = info.f.map(p => `<span class="eg-fp ${p[1]}">${esc(p[0])}</span>`).join('');
      return `<div class="eg-item"><div class="eg-gen">&bull; ${esc(name)}</div><div class="eg-sub">${pills}<span class="eg-tr">${esc(info.tr)}</span></div></div>`;
    }).join('');
  }

  function buildBodyHTMLFromDraft(c){
    const tn = tname(c);
    const tnEsc = esc(tn);
    const S = [], I = [], R = [];
    ABX.concat(ANTIFUNGALS).forEach(a => {
      const r = (c.abx || {})[a];
      if(r === 'S') S.push(a); else if(r === 'I') I.push(a); else if(r === 'R') R.push(a);
    });
    (c.custom || []).forEach(x => {
      if(!x || !x.n) return;
      if(x.r === 'S') S.push(x.n); else if(x.r === 'I') I.push(x.n); else if(x.r === 'R') R.push(x.n);
    });
    const S2 = [], I2 = [], R2 = [];
    if(c.hasOrg2){
      ABX.concat(ANTIFUNGALS).forEach(a => {
        const r = (c.abx2 || {})[a];
        if(r === 'S') S2.push(a); else if(r === 'I') I2.push(a); else if(r === 'R') R2.push(a);
      });
      (c.custom2 || []).forEach(x => {
        if(!x || !x.n) return;
        if(x.r === 'S') S2.push(x.n); else if(x.r === 'I') I2.push(x.n); else if(x.r === 'R') R2.push(x.n);
      });
    }
    const hasAnyAbx = S.length || I.length || R.length || S2.length || I2.length || R2.length;
    const hasMic = hasMicroContent(c);

    if(c.nogrowth || !hasAnyAbx){
      const det = splitCultureDetails(c);
      const finding = c.nogrowth ? (c.ngtext || 'NO BACTERIAL GROWTH').trim() : (getGrowthLabel(c) + (c.org && c.org.trim() ? ' \u2014 ' + c.org.trim() : ''));
      const shortTest = tn.replace(/\s*&\s*Sensitivity/i, '').trim() || 'Culture';
      let notesHtml = '';
      if(c.comments && c.comments.trim()){
        notesHtml = c.comments.trim().split(/\r?\n/).filter(Boolean).map(line => {
          const l = line.trim();
          const noDash = (l.indexOf('-') === 0 || /^\d+[\.)]\s*/.test(l));
          return `<p>${noDash ? esc(l) : '- ' + esc(l)}</p>`;
        }).join('');
      }else{
        const isUrine = (c.ttype === 'Urine Culture & Sensitivity');
        const isBlood = (c.ttype === 'Blood Culture & Sensitivity');
        const isWoundPus = /wound|pus|abscess/i.test(String(c.stype || '') + ' ' + String(c.ttype || '') + ' ' + String(c.tcustom || ''));
        if(isBlood && c.nogrowth){
          notesHtml = `<p>- <b>Blood Culture:</b> Culture yielded ${esc(finding.toLowerCase())} of aerobic &amp; anaerobic incubation at 37\u00B0C.</p>` +
            `<p>- <b>Clinical Correlation:</b> A negative blood culture does not completely exclude bacteremia, especially with prior antimicrobial therapy or fastidious organisms. Clinical correlation is advised.</p>`;
        }else if(isWoundPus && c.nogrowth){
          notesHtml = `<p>- <b>${esc(shortTest)}:</b> Culture yielded ${esc(finding.toLowerCase())} after incubation at 37\u00B0C.</p>` +
            `<p>- <b>Clinical Note:</b> A &ldquo;No Growth&rdquo; result from a wound or pus swab may occur if:<br>` +
            `&nbsp;&nbsp;&nbsp;1. The patient received prior antibiotic therapy before specimen collection.<br>` +
            `&nbsp;&nbsp;&nbsp;2. Superficial swabbing was performed (e.g., sampling dry surface crust rather than deep purulent exudate).</p>` +
            `<p>- <b>Recommendation:</b> Clinical correlation is advised; if signs of infection persist, consider a repeat deep-wound swab or aspirate prior to antimicrobial therapy.</p>`;
        }else{
          notesHtml = `<p>- <b>${esc(shortTest)}:</b> Culture yielded ${esc(finding.toLowerCase())}${isUrine && c.nogrowth ? ' (&lt; 1,000 CFU/mL)' : ''} after incubation at 37\u00B0C.</p>` +
            `<p>- <b>Clinical Correlation:</b> A negative culture may occur due to prior antimicrobial therapy, fastidious organisms, or non-bacterial etiology. Correlation with ${isUrine ? 'urinalysis and ' : ''}clinical findings is advised.</p>`;
        }
      }
      return buildMicroHTML(c, true) +
        `<div class="ng-sec">${hasMic ? '2. ' : '1. '}${tnEsc.toUpperCase()}</div>` +
        `<table class="ng-tbl"><tr><th style="width:30%">INVESTIGATION NAME</th><th style="width:36%">CULTURE MEDIA USED</th><th style="width:34%">INCUBATION PARAMETERS</th></tr>` +
        `<tr><td>${tnEsc}</td><td>${esc(det.media)}</td><td>${esc(det.incub)}</td></tr></table>` +
        `<div class="ng-finding"><div class="ng-flbl">CULTURE FINDING</div><div class="ng-fval">${esc(finding)}</div></div>` +
        `<div class="ng-sec">CLINICAL NOTE / INTERPRETATION</div><div class="ng-notes">${notesHtml}</div>`;
    }

    const nCult = hasMic ? 2 : 1, nSens = hasMic ? 3 : 2;
    let cultRows = '';
    if((c.cond || '').trim()) cultRows += `<tr><td class="ck">Culture Conditions</td><td class="cv">${esc(c.cond.trim())}</td></tr>`;
    const gl = getGrowthLabel(c);
    if(gl) cultRows += `<tr><td class="ck">Growth</td><td class="cv"><span class="c-pill-g">${esc(gl)}</span></td></tr>`;
    if(c.ttype === 'Urine Culture & Sensitivity' && c.colonyCount){
      cultRows += `<tr><td class="ck">Colony Count</td><td class="cv"><span class="c-pill-c">${esc(c.colonyCount)}</span></td></tr>`;
    }
    const noteBadges = (c.orgnote && c.orgnote.trim())
      ? splitNoteTokens(c.orgnote).map(tok => `<span class="c-note">${esc(tok)}</span>`).join('')
      : '';
    const isDual = !!(c.hasOrg2 && c.org2 && c.org2.trim());
    cultRows += `<tr class="org-row"><td class="ck">${isDual ? 'Isolated Organism (1)' : 'Isolated Organism'}</td><td class="cv"><span class="c-org">${esc((c.org || 'Positive Growth').trim())}</span>${noteBadges}</td></tr>`;
    if(isDual){
      const note2Badges = (c.org2note && c.org2note.trim())
        ? splitNoteTokens(c.org2note).map(tok => `<span class="c-note" style="background:#6D28D9">${esc(tok)}</span>`).join('')
        : '';
      cultRows += `<tr class="org-row"><td class="ck" style="background:#F5F3FF;color:#6D28D9">Isolated Organism (2)</td><td class="cv" style="background:#FAF5FF"><span class="c-org" style="color:#6D28D9">${esc(c.org2.trim())}</span>${note2Badges}</td></tr>`;
    }

    let sens = `<h2>${nSens}. ${(isFungalOrganism(c.org) && !isDual) ? 'ANTIFUNGAL SUSCEPTIBILITY TESTING' : 'ANTIMICROBIAL SUSCEPTIBILITY TESTING'}</h2>`;
    if(isDual) sens += `<div class="ab-org-sub">Organism 1: ${esc((c.org || '').trim())}</div>`;
    const cascOn = (c.clsiCascade !== false);
    const sup1 = cascOn ? evaluateCascadeSuppression(c, c.org, c.abx, c.custom, 'o1') : {activeMap:{}, activeCount:0};
    const sup2 = (cascOn && isDual) ? evaluateCascadeSuppression(c, c.org2, c.abx2, c.custom2, 'o2') : {activeMap:{}, activeCount:0};
    const S_rep = cascOn ? S.filter(a => !sup1.activeMap[a]) : S;
    const I_rep = cascOn ? I.filter(a => !sup1.activeMap[a]) : I;
    const R_rep = cascOn ? R.filter(a => !sup1.activeMap[a]) : R;
    const S2_rep = cascOn ? S2.filter(a => !sup2.activeMap[a]) : S2;
    const I2_rep = cascOn ? I2.filter(a => !sup2.activeMap[a]) : I2;
    const R2_rep = cascOn ? R2.filter(a => !sup2.activeMap[a]) : R2;
    const totalSuppressed = (sup1.activeCount || 0) + (sup2.activeCount || 0);
    const smartS = (c.smartSortS !== false);
    const S_ord = smartS ? sortSensitiveByClinicalPriority(S_rep, c) : S_rep;
    const S2_ord = smartS ? sortSensitiveByClinicalPriority(S2_rep, c) : S2_rep;
    const showEg = (c.showEgyptRef !== false);
    const thS = showEg
      ? '<th class="s" style="width:48%">Sensitive (S)</th><th class="i" style="width:24%">Intermediate (I)</th><th class="r" style="width:28%">Resistant (R)</th>'
      : '<th class="s">Sensitive (S)</th><th class="i">Intermediate / Moderate (I)</th><th class="r">Resistant (R)</th>';
    sens += `<table class="ab"><tr>${thS}</tr><tr><td>${sensitiveListHTML(S_ord, showEg)}</td><td>${listPlainHTML(I_rep)}</td><td>${listPlainHTML(R_rep)}</td></tr></table>`;
    if(isDual && (S2_rep.length || I2_rep.length || R2_rep.length)){
      sens += `<div class="ab-org-sub" style="color:#6D28D9">Organism 2: ${esc(c.org2.trim())}</div>` +
        `<table class="ab"><tr>${thS}</tr><tr><td>${sensitiveListHTML(S2_ord, showEg)}</td><td>${listPlainHTML(I2_rep)}</td><td>${listPlainHTML(R2_rep)}</td></tr></table>`;
    }
    if(S_rep.length || S2_rep.length || totalSuppressed > 0){
      const notes = [];
      if(totalSuppressed > 0) notes.push(`Selective &amp; cascade antimicrobial reporting applied per CLSI M100 stewardship guidelines (${totalSuppressed} agent${totalSuppressed === 1 ? '' : 's'} suppressed from print; full panel available upon physician request).`);
      if(smartS && (S_rep.length || S2_rep.length)) notes.push('Sensitive (S) agents are ordered by clinical stewardship priority (preferred first-line options first &rarr; broad-spectrum/reserve last), adapted to sample type &amp; patient safety.');
      if(showEg && (S_rep.length || S2_rep.length)) notes.push('Egyptian market trade names &amp; dosage forms (Tab / Syr / Inj) are shown as a physician reference only.');
      if(notes.length) sens += `<div class="eg-note">* ${notes.join(' ')}</div>`;
    }
    const comm = (c.comments || '').trim() ? `<div class="comm"><b>Comments &amp; Recommendations:</b>${esc(c.comments.trim())}</div>` : '';
    return buildMicroHTML(c, false) + `<h2>${nCult}. CULTURE &amp; IDENTIFICATION</h2><table class="cult-tbl">${cultRows}</table>` + sens + comm;
  }

  function buildAutoClinicalComment(c){
    if(c.nogrowth){
      if(/blood/i.test(c.ttype || '')){
        return 'No aerobic or anaerobic bacterial growth detected after incubation. Correlate clinically; if bacteremia remains suspected, consider repeat blood cultures or fungal/mycobacterial workup.';
      }
      return 'No significant pathogenic bacterial growth isolated after 48 hours of aerobic incubation. Correlate with clinical findings and prior antibiotic exposure.';
    }
    const org = (c.org || '').trim();
    const cfu = (c.colonyCount || '').trim();
    let S = [];
    const R = [];
    Object.keys(c.abx || {}).forEach(k => {
      if(c.abx[k] === 'S') S.push(k);
      else if(c.abx[k] === 'R') R.push(k);
    });
    (c.custom || []).forEach(x => {
      if(!x || !x.n) return;
      if(x.r === 'S') S.push(x.n);
      else if(x.r === 'R') R.push(x.n);
    });
    S = sortSensitiveByClinicalPriority(S, c);
    const parts = [];
    if(org) parts.push(`Significant growth of ${org}${cfu ? ` (${cfu})` : ''} isolated.`);
    else parts.push('Culture & antimicrobial susceptibility testing completed.');
    const notes = String(c.orgnote || '').toUpperCase();
    if(notes.indexOf('ESBL') >= 0) parts.push('ESBL-producing phenotype detected; avoid penicillins and cephalosporins regardless of in-vitro results.');
    if(notes.indexOf('MRSA') >= 0) parts.push('Methicillin-resistant Staphylococcus aureus (MRSA); beta-lactam antibiotics are clinically ineffective.');
    if(notes.indexOf('CARBA') >= 0 || notes.indexOf('CRE') >= 0) parts.push('Carbapenem-resistant phenotype detected; infectious disease consultation advised.');
    if(S.length){
      parts.push(`In-vitro susceptibility demonstrated to: ${S.slice(0, 5).join(', ')}${S.length > 5 ? ` (and ${S.length - 5} more)` : ''}. Select narrowest-spectrum agent appropriate for site and patient renal/allergy profile.`);
    }else if(R.length){
      parts.push('Multidrug-resistant pattern observed; specialist consultation recommended prior to initiating therapy.');
    }
    return parts.join(' ');
  }

  function buildPayloadFromDraft(c, visit, code, patient){
    const sensArr = [], interArr = [], resArr = [], fullAbg = [];
    const om = { S:1, I:2, R:3 };
    if(c.abx && typeof c.abx === 'object'){
      Object.keys(c.abx).forEach(ab => {
        const rv = c.abx[ab];
        if(rv === 'S') sensArr.push(ab); else if(rv === 'I') interArr.push(ab); else if(rv === 'R') resArr.push(ab);
        if(rv === 'S' || rv === 'I' || rv === 'R') fullAbg.push({ ab, res:rv, zone:(c.zones && c.zones[ab]) ? String(c.zones[ab]) : '' });
      });
    }
    if(Array.isArray(c.custom)){
      c.custom.forEach(x => {
        if(!x || !x.n) return;
        const rv = x.r;
        if(rv === 'S') sensArr.push(x.n); else if(rv === 'I') interArr.push(x.n); else if(rv === 'R') resArr.push(x.n);
        if(rv === 'S' || rv === 'I' || rv === 'R') fullAbg.push({ ab:x.n, res:rv, zone:(c.zones && c.zones[x.n]) ? String(c.zones[x.n]) : '' });
      });
    }
    fullAbg.sort((a, b) => (om[a.res] || 9) - (om[b.res] || 9) || a.ab.localeCompare(b.ab));
    const det = splitCultureDetails(c);
    const finding = c.nogrowth
      ? (c.ngtext || 'NO BACTERIAL GROWTH').trim()
      : (getGrowthLabel(c) + (c.org && c.org.trim() ? ' — ' + c.org.trim() : ''));
    const sumParts = [];
    if(c.nogrowth){
      sumParts.push(finding);
    }else{
      let orgStr = (c.org || 'Positive Growth') + (c.colonyCount ? ` (${c.colonyCount})` : '');
      if(c.hasOrg2 && c.org2) orgStr += ' + ' + c.org2;
      sumParts.push('Growth: ' + orgStr);
      if(sensArr.length) sumParts.push('Sensitive (S): ' + sensArr.join(', '));
      if(interArr.length) sumParts.push('Intermediate (I): ' + interArr.join(', '));
      if(resArr.length) sumParts.push('Resistant (R): ' + resArr.join(', '));
    }
    const cmt = String(c.comments || '').trim();
    if(cmt) sumParts.push('Note: ' + cmt.replace(/\s+/g, ' '));
    return {
      visitId: visit ? visit.id : (c.visitId || ''),
      testCode: code || c.testCode || '',
      patientName: (patient && patient.name) || c.name || '',
      ttype: c.ttype || '',
      tcustom: c.tcustom || '',
      stype: c.stype || '',
      cond: c.cond || '',
      media: det.media || '',
      incub: det.incub || '',
      finding,
      gram: c.gramStain || '',
      labRef: (visit && visit.id) || c.labRef || '',
      summary: sumParts.join(' | '),
      nogrowth: !!c.nogrowth,
      ngtext: c.ngtext || c.growthType || '',
      growthType: c.growthType || '',
      growthCustom: c.growthCustom || '',
      org: c.org || '',
      orgnote: c.orgnote || '',
      org2: (c.hasOrg2 && c.org2) ? c.org2 : '',
      org2note: (c.hasOrg2 && c.org2note) ? c.org2note : '',
      colonyCount: c.colonyCount || '',
      antibiogram: fullAbg,
      sensitive: sensArr,
      intermediate: interArr,
      resistant: resArr,
      comments: cmt,
      comment: cmt,
      bodyHtml: buildBodyHTMLFromDraft(c),
      // Full lossless editor state so reopening Bench restores every checkbox, custom drug, zone, and microscopy field!
      draftState: {
        ttype: c.ttype,
        tcustom: c.tcustom || '',
        stype: c.stype || '',
        pregnant: !!c.pregnant,
        cond: c.cond || '',
        growthType: c.growthType || '',
        growthCustom: c.growthCustom || '',
        colonyCount: c.colonyCount || '',
        nogrowth: !!c.nogrowth,
        ngtext: c.ngtext || '',
        hasMicro: !!c.hasMicro,
        gramStain: c.gramStain || '',
        pusCells: c.pusCells || '',
        rbcs: c.rbcs || '',
        epiCells: c.epiCells || '',
        microOther: c.microOther || '',
        org: c.org || '',
        orgCustomMode: !!c.orgCustomMode,
        orgnote: c.orgnote || '',
        abx: Object.assign({}, c.abx || {}),
        zones: Object.assign({}, c.zones || {}),
        custom: JSON.parse(JSON.stringify(c.custom || [])),
        hasOrg2: !!c.hasOrg2,
        org2: c.org2 || '',
        org2CustomMode: !!c.org2CustomMode,
        org2note: c.org2note || '',
        abx2: Object.assign({}, c.abx2 || {}),
        zones2: Object.assign({}, c.zones2 || {}),
        custom2: JSON.parse(JSON.stringify(c.custom2 || [])),
        showEgyptRef: c.showEgyptRef !== false,
        smartSortS: c.smartSortS !== false,
        clsiCascade: c.clsiCascade !== false,
        clsiGroup: c.clsiGroup || '',
        diskPanelGroup: c.diskPanelGroup || '',
        cascadeOverrides: Object.assign({}, c.cascadeOverrides || {}),
        comments: cmt
      },
      savedAt: Date.now()
    };
  }

  function createInitialDraft(visit, code, testObj, patient){
    const def = mapCultureDefaults(code, testObj);
    const ageStr = (patient && patient.age !== undefined && patient.age !== null && String(patient.age).trim() !== '')
      ? `${patient.age} ${patient.ageUnit || 'Years'}`
      : '';
    const base = {
      visitId: visit ? visit.id : '',
      testCode: code,
      name: (patient && patient.name) || '',
      age: ageStr,
      sex: (patient && patient.sex) || '',
      pregnant: false,
      labRef: visit ? visit.id : '',
      refDoctor: (visit && visit.refDoc) || '',
      branch: (visit && (visit.partnerName || visit.branch)) || '',
      ttype: def.ttype,
      tcustom: def.tcustom,
      stype: def.stype,
      cond: defaultCondForType(def.ttype),
      growthType: GROWTH_POS[0],
      growthCustom: '',
      colonyCount: '',
      nogrowth: false,
      ngtext: def.ttype === 'Blood Culture & Sensitivity' ? 'No growth after 5 days of incubation' : 'No growth after 48 hours of incubation',
      hasMicro: false,
      gramStain: '',
      pusCells: '',
      rbcs: '',
      epiCells: '',
      microOther: '',
      org: '',
      orgCustomMode: false,
      orgnote: '',
      abx: {},
      zones: {},
      custom: [],
      filter: '',
      hasOrg2: false,
      org2: '',
      org2CustomMode: false,
      org2note: '',
      abx2: {},
      zones2: {},
      custom2: [],
      filter2: '',
      showEgyptRef: true,
      smartSortS: true,
      clsiCascade: true,
      clsiGroup: '',
      diskPanelGroup: '',
      cascadeOverrides: {},
      comments: ''
    };

    const existingMr = visit && visit.microReports && visit.microReports[code];
    const rawRes = visit && visit.results && visit.results[code];

    if(existingMr && typeof existingMr === 'object'){
      if(existingMr.draftState && typeof existingMr.draftState === 'object'){
        Object.assign(base, JSON.parse(JSON.stringify(existingMr.draftState)));
      }else{
        // Rehydrate from legacy micro.html MICRO_REPORT_SAVED payload
        if(existingMr.ttype) base.ttype = existingMr.ttype;
        if(existingMr.tcustom) base.tcustom = existingMr.tcustom;
        if(existingMr.stype) base.stype = existingMr.stype;
        if(existingMr.cond) base.cond = existingMr.cond;
        base.nogrowth = !!existingMr.nogrowth;
        if(base.nogrowth){
          const ng = existingMr.ngtext || existingMr.finding || base.ngtext;
          base.ngtext = ng;
          base.growthType = GROWTH_NEG.includes(ng) ? ng : 'No growth (Custom text)';
        }else{
          base.growthType = existingMr.growthType || GROWTH_POS[0];
          base.org = existingMr.org || '';
          base.orgCustomMode = !!(base.org && ALL_ORGANISMS.indexOf(base.org) < 0);
          base.orgnote = existingMr.orgnote || '';
          base.colonyCount = existingMr.colonyCount || '';
          if(existingMr.org2){
            base.hasOrg2 = true;
            base.org2 = existingMr.org2;
            base.org2CustomMode = ALL_ORGANISMS.indexOf(base.org2) < 0;
          }
          const abxMap = {};
          const zonesMap = {};
          const customArr = [];
          const knownSet = new Set(ABX.concat(ANTIFUNGALS));
          if(Array.isArray(existingMr.antibiogram) && existingMr.antibiogram.length){
            existingMr.antibiogram.forEach(row => {
              if(!row || !row.ab) return;
              if(knownSet.has(row.ab)) abxMap[row.ab] = row.res;
              else customArr.push({ n: row.ab, r: row.res || '' });
              if(row.zone) zonesMap[row.ab] = String(row.zone);
            });
          }else{
            (existingMr.sensitive || []).forEach(a => { if(knownSet.has(a)) abxMap[a] = 'S'; else customArr.push({n:a, r:'S'}); });
            (existingMr.intermediate || []).forEach(a => { if(knownSet.has(a)) abxMap[a] = 'I'; else customArr.push({n:a, r:'I'}); });
            (existingMr.resistant || []).forEach(a => { if(knownSet.has(a)) abxMap[a] = 'R'; else customArr.push({n:a, r:'R'}); });
          }
          base.abx = abxMap;
          base.zones = zonesMap;
          base.custom = customArr;
        }
        if(existingMr.gram){
          base.hasMicro = true;
          base.gramStain = existingMr.gram;
        }
        base.comments = existingMr.comments || existingMr.comment || '';
      }
      base.isSaved = true;
    }else if(typeof rawRes === 'string' && rawRes.trim() !== ''){
      // Hydrate legacy dropdown value if previously chosen before upgrade
      const txt = rawRes.trim();
      if(/no\s*(pathogenic|fungal|bacterial)?\s*growth|normal\s*(enteric|throat|upper)?\s*flora/i.test(txt)){
        base.nogrowth = true;
        base.ngtext = txt;
        base.growthType = GROWTH_NEG.includes(txt) ? txt : 'No growth (Custom text)';
      }else{
        const cleanedOrg = txt.replace(/\s*isolated.*$/i, '').replace(/^growth:\s*/i, '').trim();
        const hitOrg = ALL_ORGANISMS.find(o => o.toLowerCase() === cleanedOrg.toLowerCase() || (cleanedOrg.toLowerCase() === 'e. coli' && o === 'Escherichia coli'));
        base.org = hitOrg || cleanedOrg;
        base.orgCustomMode = !!(base.org && ALL_ORGANISMS.indexOf(base.org) < 0);
      }
      base.isSaved = true;
    }else{
      base.isSaved = false;
    }

    // Always keep patient demographics fresh from main LIS visit
    base.name = (patient && patient.name) || base.name || '';
    base.age = ageStr || base.age || '';
    base.sex = (patient && patient.sex) || base.sex || '';
    if(base.sex !== 'Female') base.pregnant = false;
    base.refDoctor = (visit && visit.refDoc) || base.refDoctor || '';
    base.labRef = (visit && visit.id) || base.labRef || '';
    return base;
  }

  /* ==================== MODULE REGISTRATION & INTERACTIVE UI ==================== */
  root.AAHL.registerModule('micro-bench-editor', function(ctx){
    // Map of "<visitId>::<testCode>" -> live draft object
    const drafts = new Map();
    const uiFlags = {
      zoneMode: false,
      panelFilterByKey: {},
      kbActiveKey: null,
      kbIndex: 0
    };

    function draftKey(visitId, code){ return `${visitId}::${code}`; }

    function getOrInitDraft(visit, code, testObj, patient){
      if(!visit || !code) return null;
      const key = draftKey(visit.id, code);
      const hasSavedMicro = !!(visit.microReports && visit.microReports[code]);
      const hasRawResult = !!(visit.results && visit.results[code] && String(visit.results[code]).trim() !== '');
      let d = drafts.get(key);
      // Re-sync draft if external sync (e.g. cloud pull or All Negative button) updated visit.microReports
      const mrStamp = hasSavedMicro ? (visit.microReports[code].savedAt || 1) : (hasRawResult ? 2 : 0);
      if(!d || (mrStamp && d._syncedStamp !== mrStamp && !d._dirty)){
        d = createInitialDraft(visit, code, testObj, patient);
        d._syncedStamp = mrStamp;
        drafts.set(key, d);
      }else{
        // Keep patient age/sex updated if edited
        const ageStr = (patient && patient.age !== undefined && patient.age !== null && String(patient.age).trim() !== '')
          ? `${patient.age} ${patient.ageUnit || 'Years'}`
          : '';
        d.name = (patient && patient.name) || d.name;
        d.age = ageStr || d.age;
        d.sex = (patient && patient.sex) || d.sex;
        if(d.sex !== 'Female') d.pregnant = false;
        d.refDoctor = (visit && visit.refDoc) || d.refDoctor;
      }
      return d;
    }

    function commitDraftToVisit(visit, code, draft, opts){
      if(!visit || !code || !draft) return null;
      const options = opts || {};
      const map = ctx.getCatalogMap ? ctx.getCatalogMap() : {};
      const patient = ctx.getPatient ? ctx.getPatient(visit.patientId) : null;
      const payload = buildPayloadFromDraft(draft, visit, code, patient);
      visit.results = visit.results || {};
      visit.microReports = visit.microReports || {};
      visit.results[code] = payload.summary;
      visit.microReports[code] = payload;
      draft.isSaved = true;
      draft._dirty = false;
      draft._syncedStamp = payload.savedAt;
      if(visit.status === 'pending') visit.status = 'review';
      visit.updatedAt = new Date().toISOString();
      if(typeof ctx.saveState === 'function') ctx.saveState();

      // Update status badge on card header without losing input focus
      const stEl = document.querySelector(`.mbe-card[data-mbe-code="${cssEsc(code)}"] [data-mbe-status]`);
      if(stEl){
        stEl.className = 'mbe-status-pill saved';
        stEl.textContent = draft.nogrowth
          ? '✓ مسجّل: No Growth'
          : (draft.org ? `✓ مسجّل: ${draft.org}` : '✓ مسجّل بالتقرير');
      }

      // Refresh Zen Split-View live A4 preview if active
      if(ctx.ui && ctx.ui.benchZenMode && typeof ctx.scheduleBenchLivePreview === 'function'){
        ctx.scheduleBenchLivePreview();
      }

      // Also sync silently to embedded micro.html archive if loaded or when explicit push requested
      if(options.syncToMicroArchive && typeof root.postToMicro === 'function'){
        root.postToMicro({
          type: 'MICRO_UPSERT_FROM_BENCH',
          payload: {
            visitId: visit.id,
            testCode: code,
            draft: JSON.parse(JSON.stringify(payload.draftState)),
            patientName: (patient && patient.name) || draft.name || '',
            age: draft.age || '',
            sex: draft.sex || '',
            phone: (patient && patient.phone) || '',
            refDoctor: visit.refDoc || '',
            branch: visit.partnerName || visit.branch || ''
          }
        });
      }

      // Push to Lab-to-Lab partner portal if explicit save
      if(options.pushPartner && (visit.partnerId || (typeof root.isElrahmaVisit === 'function' && root.isElrahmaVisit(visit)))){
        const pid = visit.partnerId || 'AL_RAHMA';
        if(typeof root.partnerPushToFirebase === 'function') root.partnerPushToFirebase(pid, true, true);
      }
      if(!options.silent && typeof ctx.toast === 'function'){
        ctx.toast(`✅ تم حفظ نتيجة المزرعة (${(map[code] && map[code].name) || code}) في الزيارة والتقرير`, 'ok');
      }
      return payload;
    }

    function setQuickNoGrowthForTest(visit, code, testObj, patient){
      const d = createInitialDraft(visit, code, testObj, patient);
      STARTER_TEMPLATES[0].apply(d);
      const key = draftKey(visit.id, code);
      drafts.set(key, d);
      return commitDraftToVisit(visit, code, d, { silent: true, syncToMicroArchive: true });
    }

    /* ---------- HTML Builders for Single Culture Card ---------- */
    function buildAbxRowHTML(code, label, res, isCustom, ci, isOrg2, safetyLbl, zoneVal, orgName, clsiOv){
      let b = '';
      if(uiFlags.zoneMode){
        const hint = getZoneBpHint(label, orgName, clsiOv);
        const noBp = hint.indexOf('No CLSI') === 0;
        b += `<input type="number" class="mbe-zone-in${noBp ? ' no-bp' : ''}" min="6" max="55" step="1" placeholder="mm" aria-label="Zone diameter mm for ${esc(label)}" value="${esc(zoneVal || '')}" title="${esc(hint)}" data-mbe-zone="1" data-mbe-code="${esc(code)}" data-org2="${isOrg2 ? '1' : '0'}" data-ab="${esc(label)}"${isCustom ? ` data-ci="${ci}"` : ''}>`;
      }
      ['S','I','R'].forEach(k => {
        const isOn = (res === k);
        b += `<button type="button" class="${k}${isOn ? ' on' : ''}" aria-pressed="${isOn ? 'true' : 'false'}" data-mbe-act="${isOrg2 ? 'sir2' : 'sir'}" data-mbe-code="${esc(code)}" data-r="${k}" data-ab="${esc(label)}"${isCustom ? ` data-ci="${ci}"` : ''}>${k}</button>`;
      });
      const stag = safetyLbl ? `<span class="mbe-safety-tag" title="Safety caution for pediatric/pregnant patient">&#9888; ${esc(safetyLbl)}</span>` : '';
      return `<div class="${isOrg2 ? 'mbe-ab2' : 'mbe-ab'}" data-name="${esc(label.toLowerCase())}" data-ab="${esc(label)}"${isCustom ? ` data-ci="${ci}"` : ''}><span class="nm">${esc(label)}${stag}</span><span class="mbe-sir">${b}</span></div>`;
    }

    function buildAlertsDockHTML(code, c){
      if(c.nogrowth) return '';
      const key = draftKey(c.visitId, code);
      const panelFilterOn = !!uiFlags.panelFilterByKey[key];
      const panelKey = inferDiskPanelKey(c);
      const recPanel = DISK_PANELS[panelKey] || DISK_PANELS.gn_general;

      // 1. Recommended Disk Panel
      const panelOpts = Object.keys(DISK_PANELS).map(k =>
        `<option value="${k}"${k === panelKey ? ' selected' : ''}>${esc(DISK_PANELS[k].label)}</option>`
      ).join('');
      const diskPills = recPanel.disks.map(d => {
        const r = (c.abx || {})[d] || '';
        const shortN = d.replace(/\s*\([^)]+\)/, '');
        const codeM = d.match(/\(([^)]+)\)/);
        const lbl = codeM ? `${shortN} (${codeM[1]})` : shortN;
        return `<span class="mbe-disk-pill${r ? ' set-' + r : ''}">${esc(lbl)}${r ? ` <b>${r}</b>` : ''}</span>`;
      }).join('');

      let alertsHtml = `
        <div class="mbe-disk-box">
          <div class="mbe-disk-hdr">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <b style="color:#0369A1">&#128191; Recommended Disk Panel (${recPanel.disks.length} disks):</b>
              <select aria-label="Recommended Disk Panel Group" data-mbe-f="diskPanelGroup" data-mbe-code="${esc(code)}" class="mbe-mini-sel">${panelOpts}</select>
            </div>
            <button type="button" class="mbe-btn mini ${panelFilterOn ? 'go' : 'sec'}" aria-pressed="${panelFilterOn ? 'true' : 'false'}" data-mbe-act="togglePanelFilter" data-mbe-code="${esc(code)}">${panelFilterOn ? 'Showing Panel Only (ON)' : 'Filter Grid to Panel'}</button>
          </div>
          <div class="mbe-disk-pills">${diskPills}</div>
        </div>
      `;

      // 2. Critical Value Alert
      const critFlags = detectCriticalValues(c);
      if(critFlags.length){
        alertsHtml += `<div class="mbe-alert crit"><b>&#128680; Critical Microbiology Alert:</b> ${esc(critFlags.join(' • '))} — Immediate physician notification advised.</div>`;
      }

      // 3. Contamination Check
      const contams = detectContamination(c);
      if(contams.length){
        alertsHtml += `<div class="mbe-alert amber"><div style="font-weight:800;margin-bottom:4px">&#9888; Specimen Contamination Check</div>` +
          contams.map(a => `<div class="mbe-alert-row"><span>${esc(a.msg)}</span><button type="button" class="mbe-btn mini amber-btn" data-mbe-act="addNoteLine" data-mbe-code="${esc(code)}" data-note="${esc(a.note)}">+ Insert Note</button></div>`).join('') +
        `</div>`;
      }

      // 4. Auto-Detected Resistance Phenotype
      const phenos = detectPhenotypes(c.org, c.abx, c.custom, c.orgnote);
      if(phenos.length){
        alertsHtml += `<div class="mbe-alert teal"><div style="font-weight:800;margin-bottom:4px">&#10024; Auto-Detected Resistance Phenotype</div>` +
          phenos.map(sg => `<div class="mbe-alert-row"><span>${esc(sg.msg)}</span><button type="button" class="mbe-btn mini teal-btn" data-mbe-act="applyPheno" data-mbe-code="${esc(code)}" data-tok="${esc(sg.tok)}" data-org2="0">+ Apply ${esc(sg.tok)}</button></div>`).join('') +
        `</div>`;
      }

      // 5. Pediatric / Pregnancy Safety Guard
      const safetyFlagged = [];
      Object.keys(c.abx || {}).forEach(k => {
        if(c.abx[k] === 'S'){
          const tag = getSafetyTag(k, c);
          if(tag) safetyFlagged.push(`${k} (${tag})`);
        }
      });
      if(safetyFlagged.length){
        const ctxLbl = (isPediatricCase(c) && c.pregnant) ? 'pediatric/pregnant' : (c.pregnant ? 'pregnant' : 'pediatric');
        const recNote = `Safety Notice: Selection of antimicrobial therapy in this ${ctxLbl} patient should avoid contraindicated agents (${safetyFlagged.slice(0, 3).map(x => x.split(' (')[0]).join(', ')}) unless clinically justified.`;
        alertsHtml += `<div class="mbe-alert pink"><div class="mbe-alert-row"><span><b>&#128737; Patient Safety Guard (${ctxLbl}):</b> Sensitive agent(s) with caution: ${esc(safetyFlagged.join(', '))}</span>` +
          `<button type="button" class="mbe-btn mini pink-btn" data-mbe-act="addNoteLine" data-mbe-code="${esc(code)}" data-note="${esc(recNote)}">+ Add Safety Note</button></div></div>`;
      }

      // 6. Intrinsic Resistance Warnings
      const irWarns = getIntrinsicWarningsFor(c.org, c.abx, c.custom);
      if(irWarns.length){
        alertsHtml += `<div class="mbe-alert amber"><div style="font-weight:800;margin-bottom:4px;color:#B45309">&#9888; Intrinsic Resistance Alert (${irWarns.length}) — Verify Before Printing</div>` +
          irWarns.map(w => `<div class="mbe-alert-row"><span><b>${esc(w.ab)}</b> marked <b>${esc(w.res)}</b> — ${esc(w.reason)}</span><button type="button" class="mbe-btn mini red-btn" data-mbe-act="irFix" data-mbe-code="${esc(code)}" data-ab="${esc(w.ab)}" data-org2="0">Set to R</button></div>`).join('') +
        `</div>`;
      }

      // 7. Cross-Resistance Sanity Check
      const crWarns = getCrossResistanceWarnings(c.org, c.abx, c.custom);
      if(crWarns.length){
        alertsHtml += `<div class="mbe-alert purple"><div style="font-weight:800;margin-bottom:4px">&#128269; Cross-Resistance Sanity Check (${crWarns.length})</div>` +
          crWarns.map(w => `<div style="padding:2px 0">&bull; ${esc(w)}</div>`).join('') +
        `</div>`;
      }

      // 8. CLSI M100 Cascade Summary
      const cascOn = (c.clsiCascade !== false);
      const cascRes = evaluateCascadeSuppression(c, c.org, c.abx, c.custom, 'o1');
      if(cascRes.items.length){
        const tagLabel = {site:'Site Rule', pheno:'CLSI Phenotype', steward:'Stewardship Cascade'};
        alertsHtml += `<div class="mbe-alert indigo">` +
          `<div class="mbe-alert-row" style="margin-bottom:5px"><b><span class="mbe-casc-badge">CLSI CASCADE</span> ${cascOn ? `${cascRes.activeCount} agent${cascRes.activeCount === 1 ? '' : 's'} auto-hidden from print${cascRes.overrideCount ? ` (${cascRes.overrideCount} manually included)` : ''}` : `Cascade OFF — ${cascRes.items.length} rule(s) detected (all drugs will print)`}</b>` +
          `${cascOn && cascRes.overrideCount ? `<button type="button" class="mbe-btn mini sec" data-mbe-act="resetCascade" data-mbe-code="${esc(code)}">Re-Apply All Rules</button>` : ''}</div>` +
          cascRes.items.map(it => `<div class="mbe-casc-item${(it.overridden || !cascOn) ? ' overridden' : ''}">` +
            `<div><span class="mbe-casc-tag ${it.cat}">${tagLabel[it.cat]}</span> <b>${esc(it.drug)}</b> [${esc(it.status)}] — <span style="color:#475569">${esc(it.reason)}</span></div>` +
            `${cascOn ? `<button type="button" class="mbe-btn mini ${it.overridden ? 'go' : 'sec'}" data-mbe-act="toggleCascadeOverride" data-mbe-code="${esc(code)}" data-ckey="${esc(it.cKey)}">${it.overridden ? 'Included (Re-Hide)' : 'Show on Print'}</button>` : ''}` +
          `</div>`).join('') +
        `</div>`;
      }

      return alertsHtml;
    }

    function renderCultureCardInnerHTML(visit, testObj, patient){
      const code = testObj.code;
      const spec = (typeof ctx.resolveTestSpec === 'function') ? ctx.resolveTestSpec(testObj, patient, visit) : { name: testObj.name };
      const c = getOrInitDraft(visit, code, testObj, patient);
      const key = draftKey(visit.id, code);
      const isHiddenTest = !!(visit.hiddenTests && visit.hiddenTests[code]);

      if(!c.growthType) c.growthType = c.nogrowth ? GROWTH_NEG[1] : GROWTH_POS[0];

      const typeOpts = TYPES.map(t => `<option value="${esc(t[0])}"${t[0] === c.ttype ? ' selected' : ''}>${esc(t[0])}</option>`).join('');
      const curPreset = matchCondPreset(c.cond);
      const condOpts = COND_PRESETS.map(p => `<option value="${esc(p[0])}"${p[0] === curPreset ? ' selected' : ''}>${esc(p[0])}</option>`).join('');
      const growthOpts = `<optgroup label="Positive Growth">` +
        GROWTH_POS.map(g => `<option value="${esc(g)}"${g === c.growthType ? ' selected' : ''}>${esc(g)}</option>`).join('') +
        `</optgroup><optgroup label="No Growth / Negative">` +
        GROWTH_NEG.map(g => `<option value="${esc(g)}"${g === c.growthType ? ' selected' : ''}>${esc(g)}</option>`).join('') +
        `</optgroup>`;

      const curOrgPreset = c.orgCustomMode ? '__custom__' : matchOrgPreset(c.org);
      const showCustomOrg = (curOrgPreset === '__custom__');
      const orgOpts = `<option value=""${curOrgPreset === '' ? ' selected' : ''}>-- Select Isolated Organism --</option>` +
        ORGANISM_GROUPS.map(g => `<optgroup label="${esc(g[0])}">${g[1].map(o => `<option value="${esc(o)}"${curOrgPreset === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</optgroup>`).join('') +
        `<option value="__custom__"${curOrgPreset === '__custom__' ? ' selected' : ''}>Other (Type Custom Organism)</option>`;

      const curOrg2Preset = c.org2CustomMode ? '__custom__' : matchOrgPreset(c.org2);
      const showCustomOrg2 = (curOrg2Preset === '__custom__');
      const org2Opts = `<option value=""${curOrg2Preset === '' ? ' selected' : ''}>-- Select Second Organism --</option>` +
        ORGANISM_GROUPS.map(g => `<optgroup label="${esc(g[0])}">${g[1].map(o => `<option value="${esc(o)}"${curOrg2Preset === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</optgroup>`).join('') +
        `<option value="__custom__"${curOrg2Preset === '__custom__' ? ' selected' : ''}>Other (Type Custom Organism)</option>`;

      const isFungal1 = isFungalOrganism(c.org) || /fung/i.test(String(c.ttype || ''));
      const list1 = getAgentListForOrg(c.org, c.ttype);
      const list2 = getAgentListForOrg(c.org2, c.ttype);
      const clsiGrp1 = inferClsiGroup(c.org, c.clsiGroup);
      const panelFilterOn = !!uiFlags.panelFilterByKey[key];
      const recPanel = DISK_PANELS[inferDiskPanelKey(c)] || DISK_PANELS.gn_general;
      const q1 = String(c.filter || '').trim().toLowerCase();
      const q2 = String(c.filter2 || '').trim().toLowerCase();

      const rows1 = list1.map(a => {
        const html = buildAbxRowHTML(code, a, (c.abx || {})[a] || '', false, 0, false, getSafetyTag(a, c), (c.zones || {})[a] || '', c.org, c.clsiGroup);
        const inPanel = recPanel.disks.indexOf(a) >= 0 || !!((c.abx || {})[a]);
        const matchQ = !q1 || a.toLowerCase().indexOf(q1) >= 0;
        if(!matchQ || (panelFilterOn && !inPanel)){
          return html.replace('class="mbe-ab"', 'class="mbe-ab" style="display:none"');
        }
        return html;
      }).join('');
      const crow1 = (c.custom || []).map((x, ci) =>
        buildAbxRowHTML(code, x.n, x.r || '', true, ci, false, getSafetyTag(x.n, c), (c.zones || {})[x.n] || '', c.org, c.clsiGroup)
      ).join('');

      const rows2 = list2.map(a => {
        const html = buildAbxRowHTML(code, a, (c.abx2 || {})[a] || '', false, 0, true, getSafetyTag(a, c), (c.zones2 || {})[a] || '', c.org2, c.clsiGroup);
        if(q2 && a.toLowerCase().indexOf(q2) < 0){
          return html.replace('class="mbe-ab2"', 'class="mbe-ab2" style="display:none"');
        }
        return html;
      }).join('');
      const crow2 = (c.custom2 || []).map((x, ci) =>
        buildAbxRowHTML(code, x.n, x.r || '', true, ci, true, getSafetyTag(x.n, c), (c.zones2 || {})[x.n] || '', c.org2, c.clsiGroup)
      ).join('');

      const cnt1 = countSIR(c, false);
      const cnt2 = countSIR(c, true);
      const isKbOn = (uiFlags.kbActiveKey === key);

      const statusText = c.isSaved
        ? (c.nogrowth ? '✓ مسجّل: No Growth' : (c.org ? `✓ مسجّل: ${c.org}` : '✓ مسجّل بالتقرير'))
        : '⏳ بانتظار تسجيل النتيجة';

      const tplOptions = STARTER_TEMPLATES.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');

      // Top 3 preferred Sensitive drugs preview for sticky bar
      let topSHtml = '';
      if(c.nogrowth){
        topSHtml = `<span class="mbe-top-s ng">No-Growth Report: ${esc(c.ngtext || 'No growth')}</span>`;
      }else{
        let S = [];
        ABX.concat(ANTIFUNGALS).forEach(a => { if((c.abx || {})[a] === 'S') S.push(a); });
        (c.custom || []).forEach(x => { if(x && x.r === 'S') S.push(x.n); });
        if(c.clsiCascade !== false){
          const sup = evaluateCascadeSuppression(c, c.org, c.abx, c.custom, 'o1');
          S = S.filter(a => !sup.activeMap[a]);
        }
        const top3 = sortSensitiveByClinicalPriority(S, c).slice(0, 3).map(n => n.replace(/\s*\([^)]+\)/, ''));
        topSHtml = `<span class="mbe-top-s">${top3.length ? `Top Preferred (S): <b>${esc(top3.join(' → '))}</b>` : 'اختر المضادات الحساسة (S) لترتيب الأولوية السريرية تلقائياً'}</span>`;
      }

      const isTestApproved = (window.AAHL && window.AAHL.visitIntegrity && typeof window.AAHL.visitIntegrity.isVisitTestApproved === 'function')
        ? window.AAHL.visitIntegrity.isVisitTestApproved(visit, code)
        : (visit && visit.status === 'approved');
      return `
        <div class="mbe-hdr ${isHiddenTest ? 'bench-row-hidden' : ''}${isTestApproved ? ' bench-row-approved' : ''}">
          <div class="bench-t-row" style="flex-wrap:wrap;gap:8px">
            <button type="button" class="bench-del-test" data-del-test="${esc(code)}" title="حذف التحليل من الزيارة">&times;</button>
            <button type="button" class="bench-eye-btn ${isHiddenTest ? 'is-hidden' : ''}" data-toggle-hide-test="${esc(code)}" title="${isHiddenTest ? 'التحليل مخفي من التقرير — اضغط لإظهاره' : 'إخفاء التحليل بالكامل من التقرير'}">${isHiddenTest ? '🙈' : '👁️'}</button>
            <button type="button" class="bench-appr-btn ${isTestApproved ? 'is-approved' : ''}" data-toggle-approve-test="${esc(code)}" title="${isTestApproved ? 'التحليل معتمد — اضغط لإلغاء اعتماده' : 'اعتماد هذا التحليل فقط (Approve Test)'}">${isTestApproved ? '✅' : '✓'}</button>
            <span class="mbe-title-ico">🧫</span>
            <button type="button" class="bench-name-edit-btn" data-inline-edit="${esc(code)}" data-inline-focus="name" title="اضغط لتعديل اسم التحليل"><strong class="mbe-title" style="${isHiddenTest ? 'text-decoration:line-through;opacity:.5' : ''}">${esc(spec.name)}</strong><span class="bench-edit-ico">✎</span></button>
            <span class="mbe-status-pill ${c.isSaved ? 'saved' : 'pending'}" data-mbe-status>${esc(statusText)}</span>
          </div>
          <div class="mbe-hdr-actions">
            <select aria-label="Load Starter Culture Template" class="mbe-tpl-sel" data-mbe-f="starterTpl" data-mbe-code="${esc(code)}">
              <option value="">📋 قالب جاهز سريع (Load Template)...</option>
              ${tplOptions}
            </select>
            <button type="button" class="mbe-btn mini ok-btn" data-mbe-act="quickNoGrowth" data-mbe-code="${esc(code)}" title="تسجيل عدم وجود نمو بكتيري بضغطة واحدة">⚡ No Growth (48h)</button>
            <button type="button" class="btn-outline btn-sm" data-inline-edit="${esc(code)}" data-inline-focus="name">✎ Rename</button>
            <button type="button" class="mbe-btn mini sec" data-mbe-act="resetDraft" data-mbe-code="${esc(code)}" title="إعادة ضبط خانات المزرعة">↺ Reset</button>
          </div>
        </div>

        <div class="mbe-body" dir="ltr">
          <!-- SECTION 1: SPECIMEN & DIRECT MICROSCOPY -->
          <div class="mbe-sec-tag blue">1. Specimen Details &amp; Direct Microscopy</div>
          <div class="mbe-row">
            <label class="mbe-f" style="flex:1.3;min-width:220px">Test Type *
              <select data-mbe-f="ttype" data-mbe-code="${esc(code)}">${typeOpts}</select>
            </label>
            <label class="mbe-f" style="flex:1.1;min-width:180px">Sample Type *
              <input type="text" data-mbe-f="stype" data-mbe-code="${esc(code)}" value="${esc(c.stype)}" placeholder="e.g. Midstream Urine">
            </label>
            ${c.ttype === 'Swab Culture & Sensitivity' ? `
              <label class="mbe-f" style="flex:1;min-width:190px">Swab Site
                <select data-mbe-f="swabSite" data-mbe-code="${esc(code)}">
                  <option value="">-- Select Swab Site --</option>
                  ${SWAB_SITES.map(sw => `<option value="${esc(sw)}"${c.stype === sw ? ' selected' : ''}>${esc(sw)}</option>`).join('')}
                </select>
              </label>` : ''}
            ${c.ttype === 'Other' ? `
              <label class="mbe-f" style="flex:1.2;min-width:210px">Custom Culture Title *
                <input type="text" data-mbe-f="tcustom" data-mbe-code="${esc(code)}" value="${esc(c.tcustom)}" placeholder="e.g. Peritoneal Fluid Culture">
              </label>` : ''}
            ${patient && patient.sex === 'Female' ? `
              <label class="mbe-check preg-pill">
                <input type="checkbox" data-mbe-f="pregnant" data-mbe-code="${esc(code)}"${c.pregnant ? ' checked' : ''}> Pregnant (Safety Guard)
              </label>` : ''}
          </div>

          <div style="margin-top:10px">
            <label class="mbe-check" style="color:#0E7490">
              <input type="checkbox" data-mbe-f="hasMicro" data-mbe-code="${esc(code)}"${c.hasMicro ? ' checked' : ''}>
              Include Direct Microscopy / Gram Stain
            </label>
          </div>

          ${c.hasMicro ? `
            <div class="mbe-sub-panel">
              <div class="mbe-row">
                <label class="mbe-f" style="flex:1.2;min-width:210px">Gram Stain Preset
                  <select data-mbe-f="gramPreset" data-mbe-code="${esc(code)}">
                    ${GRAM_PRESETS.map(g => `<option value="${esc(g)}"${c.gramStain === g ? ' selected' : ''}>${g ? esc(g) : '-- Select or Type Next --'}</option>`).join('')}
                  </select>
                </label>
                <label class="mbe-f" style="flex:1.4;min-width:220px">Gram Stain Result (editable)
                  <input type="text" data-mbe-f="gramStain" data-mbe-code="${esc(code)}" value="${esc(c.gramStain)}" placeholder="e.g. Gram-negative bacilli">
                </label>
              </div>
              <div class="mbe-row" style="margin-top:8px">
                <label class="mbe-f" style="flex:1.2;min-width:195px">Pus Cells (WBCs)
                  <div class="mbe-combo">
                    <input type="text" data-mbe-f="pusCells" data-mbe-code="${esc(code)}" value="${esc(c.pusCells)}" placeholder="e.g. 3-5 / HPF">
                    <select aria-label="Quick Pus Cells" data-mbe-f="pusPreset" data-mbe-code="${esc(code)}">
                      ${PUS_PRESETS.map(p => `<option value="${esc(p)}"${c.pusCells === p ? ' selected' : ''}>${p ? esc(p) : '-- Pick --'}</option>`).join('')}
                    </select>
                  </div>
                </label>
                <label class="mbe-f" style="flex:1.2;min-width:195px">RBCs
                  <div class="mbe-combo">
                    <input type="text" data-mbe-f="rbcs" data-mbe-code="${esc(code)}" value="${esc(c.rbcs)}" placeholder="e.g. 2-4 / HPF">
                    <select aria-label="Quick RBCs" data-mbe-f="rbcPreset" data-mbe-code="${esc(code)}">
                      ${RBC_PRESETS.map(p => `<option value="${esc(p)}"${c.rbcs === p ? ' selected' : ''}>${p ? esc(p) : '-- Pick --'}</option>`).join('')}
                    </select>
                  </div>
                </label>
                <label class="mbe-f" style="flex:1.1;min-width:180px">Epithelial Cells
                  <div class="mbe-combo">
                    <input type="text" data-mbe-f="epiCells" data-mbe-code="${esc(code)}" value="${esc(c.epiCells)}" placeholder="e.g. +1, Few">
                    <select aria-label="Quick Epithelial Cells" data-mbe-f="epiPreset" data-mbe-code="${esc(code)}" style="width:88px">
                      ${EPI_PRESETS.map(p => `<option value="${esc(p)}"${c.epiCells === p ? ' selected' : ''}>${p ? esc(p) : '-- Pick --'}</option>`).join('')}
                    </select>
                  </div>
                </label>
                <label class="mbe-f" style="flex:1;min-width:155px">Other Microscopy
                  <input type="text" data-mbe-f="microOther" data-mbe-code="${esc(code)}" value="${esc(c.microOther)}" placeholder="e.g. Casts, Yeast...">
                </label>
              </div>
            </div>
          ` : ''}

          <!-- SECTION 2: CULTURE CONDITIONS & GROWTH -->
          <div class="mbe-sec-tag teal">2. Culture Conditions &amp; Growth</div>
          <div class="mbe-row">
            <label class="mbe-f" style="flex:1;min-width:260px">Culture Conditions Preset
              <select data-mbe-f="condPreset" data-mbe-code="${esc(code)}">${condOpts}</select>
            </label>
          </div>
          <label class="mbe-f" style="margin-top:8px">Culture Conditions Text (editable)
            <textarea rows="2" data-mbe-f="cond" data-mbe-code="${esc(code)}" placeholder="Select a preset above or type custom culture conditions...">${esc(c.cond)}</textarea>
          </label>
          <div class="mbe-row" style="margin-top:10px">
            <label class="mbe-f" style="flex:1.1;min-width:240px">Growth Type / Result *
              <select data-mbe-f="growthType" data-mbe-code="${esc(code)}">${growthOpts}</select>
            </label>
            ${!c.nogrowth && c.ttype === 'Urine Culture & Sensitivity' ? `
              <label class="mbe-f" style="flex:1;min-width:210px">Colony Count (Urine Only)
                <select data-mbe-f="colonyCount" data-mbe-code="${esc(code)}">
                  <option value="">-- Select Colony Count --</option>
                  ${COLONY_COUNTS.map(cc => `<option value="${esc(cc)}"${c.colonyCount === cc ? ' selected' : ''}>${esc(cc)}</option>`).join('')}
                </select>
              </label>` : ''}
            ${!c.nogrowth && c.growthType === 'Positive growth (Custom)' ? `
              <label class="mbe-f" style="flex:1;min-width:210px">Custom Growth Text *
                <input type="text" data-mbe-f="growthCustom" data-mbe-code="${esc(code)}" value="${esc(c.growthCustom)}" placeholder="e.g. Heavy mixed growth (2 organisms)">
              </label>` : ''}
          </div>

          ${c.nogrowth ? `
            <label class="mbe-f" style="margin-top:8px">No-Growth Result Text (editable) *
              <input type="text" data-mbe-f="ngtext" data-mbe-code="${esc(code)}" value="${esc(c.ngtext)}">
            </label>
          ` : `
            <!-- SECTION 3: ORGANISM, RESISTANCE MARKERS & ANTIBIOGRAM -->
            <div class="mbe-sec-tag purple">3. Organism &amp; Resistance Markers</div>
            <div class="mbe-row">
              <label class="mbe-f" style="flex:1.15;min-width:250px">Isolated Organism *
                <select data-mbe-f="orgPreset" data-mbe-code="${esc(code)}">${orgOpts}</select>
              </label>
              ${showCustomOrg ? `
                <label class="mbe-f" style="flex:1;min-width:210px">Custom Organism Name *
                  <input type="text" data-mbe-f="org" data-mbe-code="${esc(code)}" value="${esc(c.org)}" placeholder="Type organism name...">
                </label>` : ''}
              <label class="mbe-f" style="flex:1.25;min-width:250px">Organism Note (optional — pick or type)
                <div class="mbe-note-wrap">
                  <input type="text" data-mbe-f="orgnote" data-mbe-code="${esc(code)}" value="${esc(c.orgnote)}" placeholder="Select preset or type...">
                  <span class="mbe-note-chips">
                    ${ORG_NOTE_PRESETS.map(p => `<button type="button" class="mbe-note-chip${hasNoteToken(c.orgnote, p) ? ' on' : ''}" data-val="${p}" data-mbe-act="orgnotePreset" data-mbe-code="${esc(code)}">${p}</button>`).join('')}
                  </span>
                </div>
              </label>
            </div>

            <div class="mbe-intel-host" data-mbe-intel="${esc(code)}">
              ${buildAlertsDockHTML(code, c)}
            </div>

            <div class="mbe-abx-sec">
              ${isFungal1 ? `<div class="mbe-af-banner">&#127812; Antifungal Susceptibility Panel Active (Fungal Organism Detected)</div>` : ''}
              <div class="mbe-abx-toolbar">
                <b style="color:var(--navy);font-size:13.5px">${isFungal1 ? 'Antifungals (S / I / R)' : 'Antibiotics (S / I / R)'}</b>
                <input type="search" aria-label="Search antibiotic" data-mbe-f="filter" data-mbe-code="${esc(code)}" value="${esc(c.filter)}" placeholder="Search antibiotic..." style="width:185px">
                <button type="button" class="mbe-kb-btn${isKbOn ? ' on' : ''}" aria-pressed="${isKbOn ? 'true' : 'false'}" data-mbe-act="toggleKb" data-mbe-code="${esc(code)}">&#9000; Keyboard: ${isKbOn ? 'ON' : 'OFF'}</button>
                <button type="button" class="mbe-kb-btn${uiFlags.zoneMode ? ' on' : ''}" aria-pressed="${uiFlags.zoneMode ? 'true' : 'false'}" data-mbe-act="toggleZone" data-mbe-code="${esc(code)}" title="Enter disk diffusion zone diameter (mm) to auto-calculate S / I / R per CLSI">&#128207; Zone (mm): ${uiFlags.zoneMode ? 'ON' : 'OFF'}</button>
                <label class="mbe-check" style="font-size:12px;color:#0F766E"><input type="checkbox" data-mbe-f="showEgyptRef" data-mbe-code="${esc(code)}"${c.showEgyptRef !== false ? ' checked' : ''}> Egyptian Trade Names (S)</label>
                <label class="mbe-check" style="font-size:12px;color:#1D4ED8"><input type="checkbox" data-mbe-f="smartSortS" data-mbe-code="${esc(code)}"${c.smartSortS !== false ? ' checked' : ''}> Smart Clinical Order (S)</label>
                <label class="mbe-check" style="font-size:12px;color:#4338CA"><input type="checkbox" data-mbe-f="clsiCascade" data-mbe-code="${esc(code)}"${c.clsiCascade !== false ? ' checked' : ''}> CLSI Cascade</label>
                <span class="mbe-sir-pills" data-mbe-sum1="${esc(code)}">
                  <span class="mbe-sir-pill s">S: ${cnt1.S}</span>
                  <span class="mbe-sir-pill i">I: ${cnt1.I}</span>
                  <span class="mbe-sir-pill r">R: ${cnt1.R}</span>
                </span>
              </div>

              ${isKbOn ? `<div class="mbe-kb-hint">Keyboard Mode Active: Press <b>S</b>, <b>I</b>, or <b>R</b> to classify &amp; auto-advance &bull; <b>&uarr;/&darr;</b> to move &bull; <b>Backspace</b> to clear &bull; <b>Esc</b> to exit</div>` : ''}
              ${uiFlags.zoneMode ? `
                <div class="mbe-zone-hint">
                  <span><b>CLSI Zone (mm) Mode Active:</b> Type disk zone diameter (mm) to auto-classify S / I / R.</span>
                  <label style="display:inline-flex;align-items:center;gap:6px;font-weight:700">CLSI Group:
                    <select data-mbe-f="clsiGroup" data-mbe-code="${esc(code)}" class="mbe-mini-sel">
                      <option value="">Auto (${esc(CLSI_GROUP_LABELS[clsiGrp1].split(' (')[0])})</option>
                      ${Object.keys(CLSI_GROUP_LABELS).map(gk => `<option value="${gk}"${c.clsiGroup === gk ? ' selected' : ''}>${esc(CLSI_GROUP_LABELS[gk])}</option>`).join('')}
                    </select>
                  </label>
                </div>` : ''}

              <div class="mbe-abxgrid" data-mbe-grid1="${esc(code)}">${rows1}${crow1}</div>

              <div class="mbe-row" style="margin-top:8px;align-items:center">
                <input type="text" aria-label="Add unlisted antibiotic" data-mbe-custom-in1="${esc(code)}" placeholder="Add unlisted antibiotic, e.g. Cefaclor (CEC)" style="width:290px;max-width:100%">
                <button type="button" class="mbe-btn mini sec" data-mbe-act="addCustom1" data-mbe-code="${esc(code)}">+ Add Antibiotic</button>
                <button type="button" class="mbe-btn mini sec" data-mbe-act="clearAbx1" data-mbe-code="${esc(code)}">Clear S/I/R</button>
              </div>
            </div>

            <!-- SECOND ORGANISM (MIXED GROWTH) -->
            <div style="margin-top:12px">
              <label class="mbe-check" style="color:#6D28D9">
                <input type="checkbox" data-mbe-f="hasOrg2" data-mbe-code="${esc(code)}"${c.hasOrg2 ? ' checked' : ''}>
                + Add Second Isolated Organism (Mixed Growth)
              </label>
            </div>
            ${c.hasOrg2 ? `
              <div class="mbe-sub-panel org2">
                <div class="mbe-row">
                  <label class="mbe-f" style="flex:1.15;min-width:230px">Second Isolated Organism *
                    <select data-mbe-f="org2Preset" data-mbe-code="${esc(code)}">${org2Opts}</select>
                  </label>
                  ${showCustomOrg2 ? `
                    <label class="mbe-f" style="flex:1;min-width:200px">Custom Organism 2 *
                      <input type="text" data-mbe-f="org2" data-mbe-code="${esc(code)}" value="${esc(c.org2)}" placeholder="Type organism name...">
                    </label>` : ''}
                  <label class="mbe-f" style="flex:1.2;min-width:230px">Organism 2 Note
                    <div class="mbe-note-wrap">
                      <input type="text" data-mbe-f="org2note" data-mbe-code="${esc(code)}" value="${esc(c.org2note)}" placeholder="ESBL / CARBA / AMPC...">
                      <span class="mbe-note-chips">
                        ${ORG_NOTE_PRESETS.map(p => `<button type="button" class="mbe-note-chip${hasNoteToken(c.org2note, p) ? ' on' : ''}" data-val="${p}" data-mbe-act="org2notePreset" data-mbe-code="${esc(code)}">${p}</button>`).join('')}
                      </span>
                    </div>
                  </label>
                </div>
                <div class="mbe-abx-sec">
                  <div class="mbe-abx-toolbar">
                    <b style="color:#6D28D9;font-size:13px">Antibiotics — Organism 2 (S / I / R)</b>
                    <input type="search" aria-label="Search antibiotic for organism 2" data-mbe-f="filter2" data-mbe-code="${esc(code)}" value="${esc(c.filter2)}" placeholder="Search antibiotic..." style="width:185px">
                    <span class="mbe-sir-pills" data-mbe-sum2="${esc(code)}">
                      <span class="mbe-sir-pill s">S: ${cnt2.S}</span>
                      <span class="mbe-sir-pill i">I: ${cnt2.I}</span>
                      <span class="mbe-sir-pill r">R: ${cnt2.R}</span>
                    </span>
                  </div>
                  <div class="mbe-abxgrid" data-mbe-grid2="${esc(code)}">${rows2}${crow2}</div>
                  <div class="mbe-row" style="margin-top:8px;align-items:center">
                    <input type="text" aria-label="Add unlisted antibiotic for organism 2" data-mbe-custom-in2="${esc(code)}" placeholder="Add unlisted antibiotic for Organism 2" style="width:280px;max-width:100%">
                    <button type="button" class="mbe-btn mini sec" data-mbe-act="addCustom2" data-mbe-code="${esc(code)}">+ Add Antibiotic</button>
                    <button type="button" class="mbe-btn mini sec" data-mbe-act="clearAbx2" data-mbe-code="${esc(code)}">Clear Org 2</button>
                  </div>
                </div>
              </div>
            ` : ''}
          `}

          <!-- SECTION 4: CLINICAL COMMENTS & TEMPLATES -->
          <div class="mbe-sec-tag amber">4. Clinical Comments &amp; Quick Templates</div>
          <div class="mbe-tpl-bar">
            <button type="button" class="mbe-tpl-btn auto" data-mbe-act="autoComment" data-mbe-code="${esc(code)}">&#9889; Auto Comment</button>
            ${COMMENT_TEMPLATES.map((t, ti) => `<button type="button" class="mbe-tpl-btn" data-mbe-act="commentTpl" data-mbe-code="${esc(code)}" data-ti="${ti}">+ ${esc(t[0])}</button>`).join('')}
            <button type="button" class="mbe-tpl-btn clear" data-mbe-act="clearComment" data-mbe-code="${esc(code)}">Clear</button>
          </div>
          <label class="mbe-f">Comments &amp; Recommendations (prints on Culture Report)
            <textarea rows="2" data-mbe-f="comments" data-mbe-code="${esc(code)}" placeholder="Click a template above or type custom recommendations...">${esc(c.comments)}</textarea>
          </label>

          <!-- STICKY FOOTER SUMMARY & SAVE BAR -->
          <div class="mbe-footer-bar">
            <div class="mbe-footer-left" data-mbe-foot="${esc(code)}">
              <span class="mbe-sir-pills">
                <span class="mbe-sir-pill s">S: ${cnt1.S}</span>
                <span class="mbe-sir-pill i">I: ${cnt1.I}</span>
                <span class="mbe-sir-pill r">R: ${cnt1.R}</span>
              </span>
              ${topSHtml}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="mbe-btn sec" data-mbe-act="previewVisit" data-mbe-code="${esc(code)}">👁️ معاينة التقرير A4</button>
              <button type="button" class="mbe-btn go" data-mbe-act="saveCulture" data-mbe-code="${esc(code)}">💾 حفظ وتثبيت نتيجة المزرعة</button>
            </div>
          </div>
        </div>
      `;
    }

    function renderCultureCardHTML(visit, testObj, patient){
      return `<div class="mbe-card" data-mbe-code="${esc(testObj.code)}">${renderCultureCardInnerHTML(visit, testObj, patient)}</div>`;
    }

    function rerenderSingleCard(code){
      const visit = ctx.state && ctx.state.visits.find(v => v.id === (ctx.ui && ctx.ui.benchVisitId));
      if(!visit) return;
      const map = ctx.getCatalogMap ? ctx.getCatalogMap() : {};
      const testObj = map[code];
      if(!testObj) return;
      const patient = ctx.getPatient ? ctx.getPatient(visit.patientId) : null;
      const cardEl = document.querySelector(`#benchWorkspace .mbe-card[data-mbe-code="${cssEsc(code)}"]`);
      if(cardEl){
        cardEl.innerHTML = renderCultureCardInnerHTML(visit, testObj, patient);
        if(uiFlags.kbActiveKey === draftKey(visit.id, code)) highlightKbRow(code);
      }else if(typeof ctx.renderBench === 'function'){
        ctx.renderBench();
      }
    }

    function refreshLivePillsAndAlerts(visit, code, c){
      const cardEl = document.querySelector(`#benchWorkspace .mbe-card[data-mbe-code="${cssEsc(code)}"]`);
      if(!cardEl) return;
      const cnt1 = countSIR(c, false);
      const cnt2 = countSIR(c, true);
      const sum1 = cardEl.querySelector(`[data-mbe-sum1="${cssEsc(code)}"]`);
      if(sum1){
        sum1.innerHTML = `<span class="mbe-sir-pill s">S: ${cnt1.S}</span><span class="mbe-sir-pill i">I: ${cnt1.I}</span><span class="mbe-sir-pill r">R: ${cnt1.R}</span>`;
      }
      const sum2 = cardEl.querySelector(`[data-mbe-sum2="${cssEsc(code)}"]`);
      if(sum2){
        sum2.innerHTML = `<span class="mbe-sir-pill s">S: ${cnt2.S}</span><span class="mbe-sir-pill i">I: ${cnt2.I}</span><span class="mbe-sir-pill r">R: ${cnt2.R}</span>`;
      }
      const intelHost = cardEl.querySelector(`[data-mbe-intel="${cssEsc(code)}"]`);
      if(intelHost) intelHost.innerHTML = buildAlertsDockHTML(code, c);

      // Re-apply panel + text filter on grid 1
      const key = draftKey(visit.id, code);
      const panelFilterOn = !!uiFlags.panelFilterByKey[key];
      const recPanel = DISK_PANELS[inferDiskPanelKey(c)] || DISK_PANELS.gn_general;
      const q1 = String(c.filter || '').trim().toLowerCase();
      cardEl.querySelectorAll('.mbe-ab').forEach(row => {
        const nm = row.dataset.ab || '';
        const isCustom = row.hasAttribute('data-ci');
        const inPanel = isCustom || recPanel.disks.indexOf(nm) >= 0 || !!((c.abx || {})[nm]);
        const matchQ = !q1 || nm.toLowerCase().indexOf(q1) >= 0;
        row.style.display = (matchQ && (!panelFilterOn || inPanel)) ? '' : 'none';
      });
      const q2 = String(c.filter2 || '').trim().toLowerCase();
      cardEl.querySelectorAll('.mbe-ab2').forEach(row => {
        const nm = row.dataset.ab || '';
        row.style.display = (!q2 || nm.toLowerCase().indexOf(q2) >= 0) ? '' : 'none';
      });

      const foot = cardEl.querySelector(`[data-mbe-foot="${cssEsc(code)}"]`);
      if(foot){
        let topSHtml = '';
        if(c.nogrowth){
          topSHtml = `<span class="mbe-top-s ng">No-Growth Report: ${esc(c.ngtext || 'No growth')}</span>`;
        }else{
          let S = [];
          ABX.concat(ANTIFUNGALS).forEach(a => { if((c.abx || {})[a] === 'S') S.push(a); });
          (c.custom || []).forEach(x => { if(x && x.r === 'S') S.push(x.n); });
          if(c.clsiCascade !== false){
            const sup = evaluateCascadeSuppression(c, c.org, c.abx, c.custom, 'o1');
            S = S.filter(a => !sup.activeMap[a]);
          }
          const top3 = sortSensitiveByClinicalPriority(S, c).slice(0, 3).map(n => n.replace(/\s*\([^)]+\)/, ''));
          topSHtml = `<span class="mbe-top-s">${top3.length ? `Top Preferred (S): <b>${esc(top3.join(' → '))}</b>` : 'اختر المضادات الحساسة (S) لترتيب الأولوية السريرية تلقائياً'}</span>`;
        }
        foot.innerHTML = `<span class="mbe-sir-pills"><span class="mbe-sir-pill s">S: ${cnt1.S}</span><span class="mbe-sir-pill i">I: ${cnt1.I}</span><span class="mbe-sir-pill r">R: ${cnt1.R}</span></span>${topSHtml}`;
      }
    }

    function getVisibleKbRows(code){
      const cardEl = document.querySelector(`#benchWorkspace .mbe-card[data-mbe-code="${cssEsc(code)}"]`);
      if(!cardEl) return [];
      return Array.from(cardEl.querySelectorAll('.mbe-ab')).filter(el => el.style.display !== 'none');
    }

    function highlightKbRow(code){
      const rows = getVisibleKbRows(code);
      rows.forEach(r => r.classList.remove('kb-active'));
      if(!rows.length) return;
      if(uiFlags.kbIndex >= rows.length) uiFlags.kbIndex = rows.length - 1;
      if(uiFlags.kbIndex < 0) uiFlags.kbIndex = 0;
      const cur = rows[uiFlags.kbIndex];
      cur.classList.add('kb-active');
      if(typeof cur.scrollIntoView === 'function') cur.scrollIntoView({ block: 'nearest' });
    }

    function getActiveContextForCode(code){
      const visit = ctx.state && ctx.state.visits.find(v => v.id === (ctx.ui && ctx.ui.benchVisitId));
      if(!visit || !code) return null;
      const map = ctx.getCatalogMap ? ctx.getCatalogMap() : {};
      const testObj = map[code];
      if(!testObj) return null;
      const patient = ctx.getPatient ? ctx.getPatient(visit.patientId) : null;
      const draft = getOrInitDraft(visit, code, testObj, patient);
      return { visit, testObj, patient, draft };
    }

    /* ---------- Event Delegation on Document ---------- */
    if(typeof document !== 'undefined'){
      // 1. Live text/search/zone inputs
      document.addEventListener('input', function(e){
        const t = e.target;
        if(!t || !t.dataset) return;

        // Zone (mm) input -> auto-calculate CLSI S/I/R & commit immediately
        if(t.dataset.mbeZone === '1'){
          const code = t.dataset.mbeCode;
          const info = getActiveContextForCode(code);
          if(!info) return;
          const { visit, draft: c } = info;
          const ab = t.dataset.ab;
          const isO2 = (t.dataset.org2 === '1');
          const val = String(t.value || '').trim();
          const zMap = isO2 ? (c.zones2 = c.zones2 || {}) : (c.zones = c.zones || {});
          if(val) zMap[ab] = val; else delete zMap[ab];
          const grade = evalZoneDiameter(ab, val, isO2 ? c.org2 : c.org, c.clsiGroup);
          if(grade){
            const isC = t.dataset.ci !== undefined;
            if(isO2){
              c.abx2 = c.abx2 || {};
              if(isC && c.custom2[+t.dataset.ci]) c.custom2[+t.dataset.ci].r = grade;
              else c.abx2[ab] = grade;
            }else{
              c.abx = c.abx || {};
              if(isC && c.custom[+t.dataset.ci]) c.custom[+t.dataset.ci].r = grade;
              else c.abx[ab] = grade;
            }
            const sirWrap = t.closest('.mbe-sir');
            if(sirWrap){
              sirWrap.querySelectorAll('button').forEach(btn => {
                const on = btn.dataset.r === grade;
                btn.classList.toggle('on', on);
                btn.setAttribute('aria-pressed', on ? 'true' : 'false');
              });
            }
          }
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          refreshLivePillsAndAlerts(visit, code, c);
          return;
        }

        const f = t.dataset.mbeF;
        const code = t.dataset.mbeCode;
        if(!f || !code) return;
        // Skip fields handled exclusively by 'change'
        if(['ttype','swabSite','pregnant','hasMicro','gramPreset','pusPreset','rbcPreset','epiPreset','condPreset','growthType','colonyCount','orgPreset','org2Preset','hasOrg2','showEgyptRef','smartSortS','clsiCascade','clsiGroup','diskPanelGroup','starterTpl'].includes(f)) return;

        const info = getActiveContextForCode(code);
        if(!info) return;
        const { visit, draft: c } = info;
        c[f] = t.value;
        c._dirty = true;

        if(f === 'filter' || f === 'filter2'){
          refreshLivePillsAndAlerts(visit, code, c);
          return;
        }

        if(f === 'orgnote' || f === 'org2note'){
          const cardEl = t.closest('.mbe-card');
          if(cardEl){
            const actName = f === 'org2note' ? 'org2notePreset' : 'orgnotePreset';
            cardEl.querySelectorAll(`button[data-mbe-act="${actName}"]`).forEach(ch => {
              ch.classList.toggle('on', hasNoteToken(c[f], ch.dataset.val));
            });
          }
        }
        if(f === 'cond'){
          const cardEl = t.closest('.mbe-card');
          const sel = cardEl && cardEl.querySelector('select[data-mbe-f="condPreset"]');
          if(sel) sel.value = matchCondPreset(c.cond);
        }

        // Auto-save live edits directly into visit.microReports so clicking Approve or Print Preview immediately works!
        commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
        if(f === 'org' || f === 'org2' || f === 'orgnote' || f === 'org2note' || f === 'epiCells' || f === 'pusCells'){
          refreshLivePillsAndAlerts(visit, code, c);
        }
      });

      // 2. Dropdown & Checkbox changes
      document.addEventListener('change', function(e){
        const t = e.target;
        if(!t || !t.dataset) return;
        const f = t.dataset.mbeF;
        const code = t.dataset.mbeCode;
        if(!f || !code) return;
        const info = getActiveContextForCode(code);
        if(!info) return;
        const { visit, draft: c } = info;

        if(f === 'starterTpl'){
          const tplId = t.value;
          t.value = '';
          const tpl = STARTER_TEMPLATES.find(x => x.id === tplId);
          if(tpl){
            tpl.apply(c);
            commitDraftToVisit(visit, code, c, { silent: false, syncToMicroArchive: true });
            rerenderSingleCard(code);
          }
          return;
        }
        if(f === 'ttype'){
          const prev = TYPES.find(x => x[0] === c.ttype);
          const prevCond = defaultCondForType(c.ttype);
          c.ttype = t.value;
          const next = TYPES.find(x => x[0] === c.ttype);
          if(next && (!c.stype || (prev && c.stype === prev[1]))) c.stype = next[1];
          const nextCond = defaultCondForType(c.ttype);
          if(nextCond && (!c.cond.trim() || c.cond.trim() === prevCond)) c.cond = nextCond;
          if(c.ttype === 'Blood Culture & Sensitivity' && c.nogrowth && c.growthType === 'No growth after 48 hours of incubation'){
            c.growthType = 'No growth after 3 subcultures';
            c.ngtext = 'No growth after 3 subcultures';
          }
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          rerenderSingleCard(code);
          return;
        }
        if(f === 'swabSite'){
          if(t.value){ c.stype = t.value; commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true }); rerenderSingleCard(code); }
          return;
        }
        if(f === 'pregnant'){
          c.pregnant = !!t.checked;
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          rerenderSingleCard(code);
          return;
        }
        if(f === 'hasMicro' || f === 'hasOrg2'){
          c[f] = !!t.checked;
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          rerenderSingleCard(code);
          return;
        }
        if(f === 'gramPreset' && t.value){ c.gramStain = t.value; commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true }); rerenderSingleCard(code); return; }
        if(f === 'pusPreset' && t.value){ c.pusCells = t.value; commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true }); rerenderSingleCard(code); return; }
        if(f === 'rbcPreset' && t.value){ c.rbcs = t.value; commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true }); rerenderSingleCard(code); return; }
        if(f === 'epiPreset' && t.value){ c.epiCells = t.value; commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true }); rerenderSingleCard(code); return; }
        if(f === 'condPreset'){
          const preset = COND_PRESETS.find(p => p[0] === t.value);
          if(preset && preset[0] !== 'Custom (Edit Manually)'){
            c.cond = preset[1];
            commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
            rerenderSingleCard(code);
          }
          return;
        }
        if(f === 'growthType'){
          c.growthType = t.value;
          c.nogrowth = isNoGrowthType(c.growthType);
          if(c.nogrowth){
            if(c.growthType !== 'No growth (Custom text)') c.ngtext = c.growthType;
            else if(!c.ngtext || GROWTH_NEG.indexOf(c.ngtext) >= 0){
              c.ngtext = (c.ttype === 'Blood Culture & Sensitivity') ? 'No growth after 3 subcultures' : 'No growth';
            }
          }
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          rerenderSingleCard(code);
          return;
        }
        if(f === 'colonyCount'){
          c.colonyCount = t.value;
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          refreshLivePillsAndAlerts(visit, code, c);
          return;
        }
        if(f === 'orgPreset'){
          const prevFungal = isFungalOrganism(c.org);
          if(t.value === '__custom__'){
            c.orgCustomMode = true;
            if(ALL_ORGANISMS.indexOf(c.org) >= 0) c.org = '';
          }else{
            c.orgCustomMode = false;
            c.org = t.value;
          }
          // Reset disk panel override if organism class changes
          c.diskPanelGroup = '';
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          if(prevFungal !== isFungalOrganism(c.org) || c.orgCustomMode || t.value !== '__custom__'){
            rerenderSingleCard(code);
          }
          return;
        }
        if(f === 'org2Preset'){
          if(t.value === '__custom__'){
            c.org2CustomMode = true;
            if(ALL_ORGANISMS.indexOf(c.org2) >= 0) c.org2 = '';
          }else{
            c.org2CustomMode = false;
            c.org2 = t.value;
          }
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          rerenderSingleCard(code);
          return;
        }
        if(f === 'showEgyptRef' || f === 'smartSortS' || f === 'clsiCascade'){
          c[f] = !!t.checked;
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          refreshLivePillsAndAlerts(visit, code, c);
          return;
        }
        if(f === 'clsiGroup'){
          c.clsiGroup = t.value;
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          rerenderSingleCard(code);
          return;
        }
        if(f === 'diskPanelGroup'){
          c.diskPanelGroup = t.value;
          refreshLivePillsAndAlerts(visit, code, c);
        }
      });

      // 3. Button clicks (S/I/R, Phenotypes, Templates, Save, Preview)
      document.addEventListener('click', function(e){
        const btn = e.target && e.target.closest ? e.target.closest('[data-mbe-act]') : null;
        if(!btn) return;
        const act = btn.dataset.mbeAct;
        const code = btn.dataset.mbeCode;
        const info = getActiveContextForCode(code);
        if(!info) return;
        const { visit, testObj, patient, draft: c } = info;
        const key = draftKey(visit.id, code);

        if(act === 'sir' || act === 'sir2'){
          const isO2 = (act === 'sir2');
          const r = btn.dataset.r;
          const lab = btn.dataset.ab;
          const isC = btn.dataset.ci !== undefined;
          const mapObj = isO2 ? (c.abx2 = c.abx2 || {}) : (c.abx = c.abx || {});
          const cusArr = isO2 ? (c.custom2 = c.custom2 || []) : (c.custom = c.custom || []);
          const cur = isC ? (cusArr[+btn.dataset.ci] && cusArr[+btn.dataset.ci].r) : (mapObj[lab] || '');
          const nv = (cur === r) ? '' : r;
          if(isC && cusArr[+btn.dataset.ci]) cusArr[+btn.dataset.ci].r = nv;
          else if(nv) mapObj[lab] = nv;
          else delete mapObj[lab];

          if(btn.parentNode){
            btn.parentNode.querySelectorAll('button').forEach(x => {
              const on = x.dataset.r === nv;
              x.classList.toggle('on', on);
              x.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
          }
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          refreshLivePillsAndAlerts(visit, code, c);
          return;
        }

        if(act === 'quickNoGrowth'){
          setQuickNoGrowthForTest(visit, code, testObj, patient);
          rerenderSingleCard(code);
          if(typeof ctx.toast === 'function') ctx.toast(`⚡ تم تسجيل No Growth لـ ${testObj.name}`, 'ok');
          return;
        }

        if(act === 'resetDraft'){
          if(typeof root.confirm === 'function' && !root.confirm('هل تريد مسح خانات المزرعة الحالية والبدء من جديد؟')) return;
          if(visit.microReports) delete visit.microReports[code];
          if(visit.results) delete visit.results[code];
          drafts.delete(key);
          visit.updatedAt = new Date().toISOString();
          if(typeof ctx.saveState === 'function') ctx.saveState();
          rerenderSingleCard(code);
          return;
        }

        if(act === 'orgnotePreset' || act === 'org2notePreset'){
          const field = act === 'org2notePreset' ? 'org2note' : 'orgnote';
          c[field] = toggleNoteToken(c[field], btn.dataset.val);
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          rerenderSingleCard(code);
          return;
        }

        if(act === 'applyPheno'){
          const isO2 = btn.dataset.org2 === '1';
          const tok = btn.dataset.tok;
          if(isO2) c.org2note = toggleNoteToken(c.org2note, tok);
          else c.orgnote = toggleNoteToken(c.orgnote, tok);
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          rerenderSingleCard(code);
          if(typeof ctx.toast === 'function') ctx.toast(`✨ تم تطبيق ${tok}`, 'ok');
          return;
        }

        if(act === 'irFix'){
          const abName = btn.dataset.ab;
          const isO2 = btn.dataset.org2 === '1';
          if(isO2){
            c.abx2 = c.abx2 || {};
            if(ABX.indexOf(abName) >= 0) c.abx2[abName] = 'R';
            else (c.custom2 || []).forEach(x => { if(x.n === abName) x.r = 'R'; });
          }else{
            c.abx = c.abx || {};
            if(ABX.indexOf(abName) >= 0) c.abx[abName] = 'R';
            else (c.custom || []).forEach(x => { if(x.n === abName) x.r = 'R'; });
          }
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          rerenderSingleCard(code);
          if(typeof ctx.toast === 'function') ctx.toast(`تم تعديل ${abName} إلى Resistant (R)`, 'ok');
          return;
        }

        if(act === 'addNoteLine'){
          const noteTxt = btn.dataset.note;
          if(noteTxt){
            const cur = String(c.comments || '').trim();
            if(cur.indexOf(noteTxt) < 0){
              c.comments = cur ? (cur + '\n' + noteTxt) : noteTxt;
              commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
              rerenderSingleCard(code);
              if(typeof ctx.toast === 'function') ctx.toast('✅ تمت إضافة الملاحظة للتقرير', 'ok');
            }
          }
          return;
        }

        if(act === 'togglePanelFilter'){
          uiFlags.panelFilterByKey[key] = !uiFlags.panelFilterByKey[key];
          rerenderSingleCard(code);
          return;
        }

        if(act === 'toggleZone'){
          uiFlags.zoneMode = !uiFlags.zoneMode;
          rerenderSingleCard(code);
          return;
        }

        if(act === 'toggleKb'){
          uiFlags.kbActiveKey = (uiFlags.kbActiveKey === key) ? null : key;
          uiFlags.kbIndex = 0;
          rerenderSingleCard(code);
          if(uiFlags.kbActiveKey && document.activeElement && typeof document.activeElement.blur === 'function'){
            document.activeElement.blur();
          }
          return;
        }

        if(act === 'toggleCascadeOverride'){
          const cKey = btn.dataset.ckey;
          c.cascadeOverrides = c.cascadeOverrides || {};
          if(c.cascadeOverrides[cKey]) delete c.cascadeOverrides[cKey];
          else c.cascadeOverrides[cKey] = true;
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          refreshLivePillsAndAlerts(visit, code, c);
          return;
        }

        if(act === 'resetCascade'){
          c.cascadeOverrides = {};
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          refreshLivePillsAndAlerts(visit, code, c);
          return;
        }

        if(act === 'addCustom1' || act === 'addCustom2'){
          const isO2 = (act === 'addCustom2');
          const sel = isO2 ? `[data-mbe-custom-in2="${cssEsc(code)}"]` : `[data-mbe-custom-in1="${cssEsc(code)}"]`;
          const inp = document.querySelector(`#benchWorkspace ${sel}`);
          const nm = inp && String(inp.value || '').trim();
          if(!nm) return;
          const arr = isO2 ? (c.custom2 = c.custom2 || []) : (c.custom = c.custom || []);
          arr.push({ n: nm, r: '' });
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          rerenderSingleCard(code);
          return;
        }

        if(act === 'clearAbx1' || act === 'clearAbx2'){
          const isO2 = (act === 'clearAbx2');
          if(isO2){ c.abx2 = {}; (c.custom2 || []).forEach(x => { x.r = ''; }); c.zones2 = {}; }
          else { c.abx = {}; (c.custom || []).forEach(x => { x.r = ''; }); c.zones = {}; }
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          rerenderSingleCard(code);
          return;
        }

        if(act === 'autoComment'){
          c.comments = buildAutoClinicalComment(c);
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          rerenderSingleCard(code);
          if(typeof ctx.toast === 'function') ctx.toast('⚡ تم توليد التعليق الطبي تلقائياً', 'ok');
          return;
        }

        if(act === 'commentTpl'){
          const tpl = COMMENT_TEMPLATES[+btn.dataset.ti];
          if(tpl){
            const cur = String(c.comments || '').trim();
            c.comments = cur ? (cur + '\n' + tpl[1]) : tpl[1];
            commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
            rerenderSingleCard(code);
          }
          return;
        }

        if(act === 'clearComment'){
          c.comments = '';
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          rerenderSingleCard(code);
          return;
        }

        if(act === 'saveCulture'){
          if(!c.nogrowth && !String(c.org || '').trim()){
            if(typeof ctx.toast === 'function') ctx.toast('⚠️ يرجى اختيار الميكروب المعزول (Isolated Organism) أو اختيار No Growth أولاً', 'err');
            const orgSel = document.querySelector(`#benchWorkspace .mbe-card[data-mbe-code="${cssEsc(code)}"] [data-mbe-f="orgPreset"]`);
            if(orgSel && typeof orgSel.focus === 'function') orgSel.focus();
            return;
          }
          commitDraftToVisit(visit, code, c, { silent: false, syncToMicroArchive: true, pushPartner: true });
          rerenderSingleCard(code);
          return;
        }

        if(act === 'previewVisit'){
          if(!c.nogrowth && !String(c.org || '').trim()){
            if(typeof ctx.toast === 'function') ctx.toast('⚠️ يرجى اختيار الميكروب المعزول أو No Growth قبل معاينة التقرير', 'err');
            return;
          }
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          const prevBtn = document.getElementById('benchPreviewBtn');
          if(prevBtn) prevBtn.click();
        }
      });

      // 4. Rapid Keyboard Mode (S / I / R / Arrows / Backspace / Esc) inside Results Entry
      document.addEventListener('keydown', function(e){
        if(!uiFlags.kbActiveKey) return;
        if(!ctx.ui || ctx.ui.view !== 'bench') return;
        if(e.isComposing) return;
        const tag = String((e.target && e.target.tagName) || '').toUpperCase();
        if(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

        const parts = uiFlags.kbActiveKey.split('::');
        const visitId = parts[0], code = parts[1];
        if(!ctx.ui.benchVisitId || ctx.ui.benchVisitId !== visitId) return;
        const rows = getVisibleKbRows(code);
        if(!rows.length) return;

        const k = e.key;
        if(k === 'Escape'){
          uiFlags.kbActiveKey = null;
          rerenderSingleCard(code);
          return;
        }
        if(k === 'ArrowDown' || k === 'Enter'){
          e.preventDefault();
          uiFlags.kbIndex = Math.min(rows.length - 1, uiFlags.kbIndex + 1);
          highlightKbRow(code);
          return;
        }
        if(k === 'ArrowUp'){
          e.preventDefault();
          uiFlags.kbIndex = Math.max(0, uiFlags.kbIndex - 1);
          highlightKbRow(code);
          return;
        }
        const ku = String(k || '').toUpperCase();
        if(ku === 'S' || ku === 'I' || ku === 'R' || k === 'Backspace' || k === '0'){
          e.preventDefault();
          const info = getActiveContextForCode(code);
          if(!info) return;
          const { visit, draft: c } = info;
          const row = rows[uiFlags.kbIndex];
          if(!row) return;
          const lab = row.dataset.ab;
          const isC = row.dataset.ci !== undefined;
          const nv = (k === 'Backspace' || k === '0') ? '' : ku;
          c.abx = c.abx || {};
          if(isC && c.custom[+row.dataset.ci]) c.custom[+row.dataset.ci].r = nv;
          else if(nv) c.abx[lab] = nv;
          else delete c.abx[lab];
          row.querySelectorAll('.mbe-sir button').forEach(b => {
            const on = b.dataset.r === nv;
            b.classList.toggle('on', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          commitDraftToVisit(visit, code, c, { silent: true, syncToMicroArchive: true });
          refreshLivePillsAndAlerts(visit, code, c);
          if(nv && uiFlags.kbIndex < rows.length - 1) uiFlags.kbIndex++;
          highlightKbRow(code);
        }
      });
    }

    root.AAHL.microBench = {
      isCultureTest,
      mapCultureDefaults,
      createInitialDraft,
      buildPayloadFromDraft,
      buildBodyHTMLFromDraft,
      renderCultureCardHTML,
      setQuickNoGrowthForTest,
      commitDraftToVisit,
      getOrInitDraft,
      ABX,
      ANTIFUNGALS,
      ORGANISM_GROUPS,
      ALL_ORGANISMS
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
