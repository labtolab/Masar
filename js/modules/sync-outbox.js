/**
 * AAHL Lab — Persistent Offline Sync Outbox Queue (js/modules/sync-outbox.js)
 * Queues failed/offline cloud sync tasks (Main LIS, Blockchain, El-Rahma, Partners)
 * in localStorage and automatically flushes them in order whenever connectivity returns.
 */
(function(root){
  'use strict';
  const AAHL = root.AAHL = root.AAHL || {};
  const OUTBOX_LS_KEY = 'aahl_sync_outbox_v1';

  const executors = new Map();
  let flushing = false;

  function loadQueue(){
    try{
      if(typeof root.localStorage === 'undefined') return [];
      const raw = root.localStorage.getItem(OUTBOX_LS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    }catch(_){ return []; }
  }

  function saveQueue(q){
    try{
      if(typeof root.localStorage !== 'undefined'){
        root.localStorage.setItem(OUTBOX_LS_KEY, JSON.stringify(q));
      }
    }catch(_){}
    if(AAHL.events) AAHL.events.emit('outbox:changed', { count: q.length });
  }

  function registerExecutor(type, fn){
    if(type && typeof fn === 'function') executors.set(type, fn);
  }

  /**
   * Enqueues a sync job deduplicated by (type + key) so rapid offline edits collapse cleanly.
   */
  function enqueue(type, key, meta){
    if(!type) return 0;
    const q = loadQueue();
    const dedupKey = `${type}::${key || 'default'}`;
    const existingIdx = q.findIndex(item => item.dedupKey === dedupKey);
    const entry = {
      dedupKey,
      type,
      key: key || 'default',
      meta: meta || {},
      attempts: existingIdx >= 0 ? (q[existingIdx].attempts || 0) : 0,
      enqueuedAt: new Date().toISOString()
    };
    if(existingIdx >= 0) q[existingIdx] = entry;
    else q.push(entry);
    saveQueue(q);
    if(AAHL.diag) AAHL.diag.info('outbox', `Queued offline sync task: ${dedupKey}`);
    return q.length;
  }

  function count(){
    return loadQueue().length;
  }

  function list(){
    return loadQueue();
  }

  function clear(){
    saveQueue([]);
  }

  async function flush(){
    if(flushing) return { flushed: 0, remaining: count() };
    if(typeof navigator !== 'undefined' && navigator.onLine === false){
      return { flushed: 0, remaining: count(), offline: true };
    }
    const q = loadQueue();
    if(!q.length) return { flushed: 0, remaining: 0 };
    flushing = true;
    const remaining = [];
    let flushed = 0;
    try{
      for(const item of q){
        const exec = executors.get(item.type);
        if(!exec){
          remaining.push(item);
          continue;
        }
        try{
          const ok = await exec(item.meta || {}, item.key);
          if(ok === false){
            item.attempts = (item.attempts || 0) + 1;
            item.lastErrorAt = new Date().toISOString();
            remaining.push(item);
          }else{
            flushed++;
          }
        }catch(err){
          item.attempts = (item.attempts || 0) + 1;
          item.lastError = err && err.message ? err.message : String(err);
          item.lastErrorAt = new Date().toISOString();
          remaining.push(item);
          if(AAHL.diag) AAHL.diag.warn('outbox', `Flush failed for ${item.dedupKey}`, err);
        }
      }
      const processedKeys = new Set(q.map(it => it.dedupKey));
      const latest = loadQueue();
      const addedDuringFlush = latest.filter(it => !processedKeys.has(it.dedupKey) || (it.enqueuedAt && q.some(orig => orig.dedupKey === it.dedupKey && it.enqueuedAt > orig.enqueuedAt)));
      const mergedMap = new Map();
      remaining.forEach(it => mergedMap.set(it.dedupKey, it));
      addedDuringFlush.forEach(it => mergedMap.set(it.dedupKey, it));
      const finalQueue = Array.from(mergedMap.values());
      saveQueue(finalQueue);
      if(flushed > 0 && AAHL.diag){
        AAHL.diag.info('outbox', `Flushed ${flushed} queued sync task(s); ${finalQueue.length} remaining`);
      }
      return { flushed, remaining: finalQueue.length };
    }finally{
      flushing = false;
    }
  }

  if(typeof root.addEventListener === 'function'){
    root.addEventListener('online', () => {
      setTimeout(() => { flush(); }, 1200);
    });
  }

  AAHL.outbox = Object.freeze({
    registerExecutor,
    enqueue,
    flush,
    count,
    list,
    clear
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
