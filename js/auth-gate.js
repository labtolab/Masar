/**
 * AAHL Lab — Master App Lock Gate & Cloud Password Sync (js/auth-gate.js)
 * LIS v4.23 · Standalone module loaded after js/lis-core.js
 */
(function(){
  'use strict';
  const AUTH_DOC_URL = 'https://firestore.googleapis.com/v1/projects/aahl-lab/databases/(default)/documents/lis_labs/aahl-lab-v1/meta/auth';
  const LS_PWD_KEY = 'aahl_lis_master_pwd_v1';
  const LS_REM_KEY = 'aahl_lis_remember_auth_v1';
  const SS_AUTH_KEY = 'aahl_lis_session_auth_v1';
  const DEFAULT_PWD = 'aahl2026';

  function getLocalPwd(){
    try{ return (localStorage.getItem(LS_PWD_KEY) || DEFAULT_PWD).trim(); }catch(e){ return DEFAULT_PWD; }
  }
  function setLocalPwd(p){
    try{ localStorage.setItem(LS_PWD_KEY, p); }catch(e){}
  }

  async function fetchCloudPwd(){
    try{
      const res = await fetch(AUTH_DOC_URL + '?t=' + Date.now(), { cache: 'no-store' });
      if(!res.ok) return null;
      const doc = await res.json();
      const val = doc && doc.fields && doc.fields.password && doc.fields.password.stringValue;
      if(val && val.trim()){
        setLocalPwd(val.trim());
        return val.trim();
      }
    }catch(e){}
    return null;
  }

  async function pushCloudPwd(newPwd){
    try{
      if(typeof window.aahlReencryptGeminiKeyForNewPwd === 'function'){
        window.aahlReencryptGeminiKeyForNewPwd(newPwd);
      }
      await fetch(AUTH_DOC_URL, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            password: { stringValue: newPwd },
            updatedAt: { stringValue: new Date().toISOString() }
          }
        })
      });
    }catch(e){}
  }

  function unlockApp(remember){
    document.body.classList.remove('aahl-locked');
    const curP = getLocalPwd();
    try{
      sessionStorage.setItem(SS_AUTH_KEY, curP);
      if(remember) localStorage.setItem(LS_REM_KEY, curP);
    }catch(e){}
    if(typeof window.aahlPullEncryptedGeminiKey === 'function'){
      window.aahlPullEncryptedGeminiKey(curP);
    }
  }

  function lockApp(){
    try{
      sessionStorage.removeItem(SS_AUTH_KEY);
      localStorage.removeItem(LS_REM_KEY);
    }catch(e){}
    document.body.classList.add('aahl-locked');
    const inp = document.getElementById('aahlGatePwd');
    const err = document.getElementById('aahlGateErr');
    if(inp){ inp.value = ''; setTimeout(() => inp.focus(), 60); }
    if(err) err.textContent = '';
  }

  // Check if already unlocked on this session or remembered device
  (async function initGate(){
    const curLocal = getLocalPwd();
    let unlocked = false;
    try{
      if(sessionStorage.getItem(SS_AUTH_KEY) === curLocal || localStorage.getItem(LS_REM_KEY) === curLocal){
        unlocked = true;
      }
    }catch(e){}
    if(unlocked){
      document.body.classList.remove('aahl-locked');
      if(typeof window.aahlPullEncryptedGeminiKey === 'function'){
        window.aahlPullEncryptedGeminiKey(curLocal);
      }
      // Quietly verify against cloud password in case it changed remotely
      const cloudPwd = await fetchCloudPwd();
      if(cloudPwd && cloudPwd !== curLocal){
        lockApp();
      }
    }else{
      const inp = document.getElementById('aahlGatePwd');
      if(inp) setTimeout(() => inp.focus(), 80);
    }
  })();

  async function attemptUnlock(){
    const inp = document.getElementById('aahlGatePwd');
    const err = document.getElementById('aahlGateErr');
    const rem = document.getElementById('aahlGateRemember');
    const typed = (inp ? inp.value : '').trim();
    if(!typed){
      if(err) err.textContent = 'من فضلك أدخل كلمة المرور';
      return;
    }
    if(err){ err.style.color = '#f5d061'; err.textContent = '⏳ جاري التحقق...'; }
    const cloudPwd = await fetchCloudPwd();
    const expected = cloudPwd || getLocalPwd();
    if(typed === expected){
      if(err) err.textContent = '';
      unlockApp(!!(rem && rem.checked));
    }else{
      if(err){ err.style.color = '#fca5a5'; err.textContent = '❌ كلمة المرور غير صحيحة'; }
      if(inp){ inp.select(); inp.focus(); }
    }
  }

  document.getElementById('aahlGateSubmit')?.addEventListener('click', attemptUnlock);
  document.getElementById('aahlGatePwd')?.addEventListener('keydown', e => {
    if(e.key === 'Enter'){ e.preventDefault(); attemptUnlock(); }
  });

  document.getElementById('btnAahlLockNow')?.addEventListener('click', lockApp);

  // Change password modal handlers
  const pwdModal = document.getElementById('aahlPwdModal');
  document.getElementById('btnAahlChangePwd')?.addEventListener('click', () => {
    if(!pwdModal) return;
    document.getElementById('aahlCurPwd').value = '';
    document.getElementById('aahlNewPwd').value = '';
    document.getElementById('aahlNewPwd2').value = '';
    document.getElementById('aahlPwdMsg').textContent = '';
    pwdModal.classList.add('open');
  });
  document.getElementById('aahlPwdCancel')?.addEventListener('click', () => pwdModal?.classList.remove('open'));
  pwdModal?.addEventListener('click', e => { if(e.target === pwdModal) pwdModal.classList.remove('open'); });
  document.getElementById('aahlPwdSave')?.addEventListener('click', async () => {
    const cur = (document.getElementById('aahlCurPwd').value || '').trim();
    const np1 = (document.getElementById('aahlNewPwd').value || '').trim();
    const np2 = (document.getElementById('aahlNewPwd2').value || '').trim();
    const msg = document.getElementById('aahlPwdMsg');
    const expected = (await fetchCloudPwd()) || getLocalPwd();
    if(cur !== expected){ msg.style.color = '#fca5a5'; msg.textContent = '❌ كلمة المرور الحالية غير صحيحة'; return; }
    if(np1.length < 4){ msg.style.color = '#fca5a5'; msg.textContent = '❌ كلمة المرور الجديدة يجب أن تكون 4 أحرف أو أرقام على الأقل'; return; }
    if(np1 !== np2){ msg.style.color = '#fca5a5'; msg.textContent = '❌ كلمتا المرور غير متطابقتين'; return; }
    setLocalPwd(np1);
    try{
      sessionStorage.setItem(SS_AUTH_KEY, np1);
      if(localStorage.getItem(LS_REM_KEY)) localStorage.setItem(LS_REM_KEY, np1);
    }catch(e){}
    msg.style.color = '#4ade80';
    msg.textContent = '⏳ جاري الحفظ والمزامنة...';
    await pushCloudPwd(np1);
    msg.textContent = '✅ تم تغيير كلمة المرور ومزامنتها سحابياً بنجاح';
    setTimeout(() => pwdModal?.classList.remove('open'), 900);
  });
})();
