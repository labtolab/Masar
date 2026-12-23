/**
 * AAHL Lab — Lightweight Reactive Event Bus (js/shared/event-bus.js)
 * Decouples LIS modules (Reception, Bench, Approval, Lab-to-Lab, Sync, Finance)
 * so changes in one module reliably notify portals, outbox, and UI without scope traps.
 */
(function(root){
  'use strict';
  const AAHL = root.AAHL = root.AAHL || {};

  const listeners = new Map();
  const recentEvents = [];
  const MAX_HISTORY = 80;

  function on(eventName, handler){
    if(!eventName || typeof handler !== 'function') return () => {};
    let set = listeners.get(eventName);
    if(!set){
      set = new Set();
      listeners.set(eventName, set);
    }
    set.add(handler);
    return () => off(eventName, handler);
  }

  function once(eventName, handler){
    if(typeof handler !== 'function') return () => {};
    const unsub = on(eventName, function wrapped(payload, meta){
      unsub();
      handler(payload, meta);
    });
    return unsub;
  }

  function off(eventName, handler){
    const set = listeners.get(eventName);
    if(!set) return;
    if(handler) set.delete(handler);
    else set.clear();
    if(set.size === 0) listeners.delete(eventName);
  }

  function emit(eventName, payload){
    if(!eventName) return 0;
    const meta = { event: eventName, ts: Date.now() };
    recentEvents.push({ event: eventName, ts: meta.ts });
    if(recentEvents.length > MAX_HISTORY) recentEvents.shift();

    let called = 0;
    const invoke = (set) => {
      if(!set || !set.size) return;
      Array.from(set).forEach(fn => {
        try{
          fn(payload, meta);
          called++;
        }catch(err){
          if(AAHL.diag && typeof AAHL.diag.error === 'function'){
            AAHL.diag.error('event-bus', `Listener failed for "${eventName}"`, err);
          }
        }
      });
    };
    invoke(listeners.get(eventName));
    invoke(listeners.get('*'));
    return called;
  }

  function getHistory(limit){
    const n = Number(limit) > 0 ? Number(limit) : MAX_HISTORY;
    return recentEvents.slice(-n);
  }

  function listenerCount(eventName){
    if(eventName) return listeners.has(eventName) ? listeners.get(eventName).size : 0;
    let total = 0;
    listeners.forEach(s => { total += s.size; });
    return total;
  }

  AAHL.events = Object.freeze({ on, once, off, emit, getHistory, listenerCount });

  // Clean Plugin/Module Registry for decoupled domain modules (js/modules/*.js)
  const moduleFactories = new Map();
  let bootedCtx = null;

  function registerModule(name, initFn){
    if(!name || typeof initFn !== 'function') return;
    moduleFactories.set(name, initFn);
    if(bootedCtx){
      try{
        initFn(bootedCtx);
        emit('module:booted', { name });
      }catch(err){
        if(AAHL.diag) AAHL.diag.error('module-registry', `Failed to boot module "${name}"`, err);
      }
    }
  }

  function bootModules(ctx){
    bootedCtx = ctx;
    const booted = [];
    moduleFactories.forEach((initFn, name) => {
      try{
        initFn(ctx);
        booted.push(name);
        emit('module:booted', { name });
      }catch(err){
        if(AAHL.diag) AAHL.diag.error('module-registry', `Failed to boot module "${name}"`, err);
      }
    });
    return booted;
  }

  AAHL.registerModule = registerModule;
  AAHL.bootModules = bootModules;
  AAHL.listModules = () => Array.from(moduleFactories.keys());
})(typeof globalThis !== 'undefined' ? globalThis : window);
