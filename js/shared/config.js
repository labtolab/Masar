/**
 * AAHL Lab — Centralized Configuration & Endpoint Registry (js/shared/config.js)
 * Single source of truth shared by index.html, b.html, r.html, p.html, v.html, and micro.html.
 */
(function(root){
  'use strict';
  const AAHL = root.AAHL = root.AAHL || {};

  const APP_VERSION = '4.55';
  const DEFAULT_PROJECT_ID = 'aahl-lab';
  const DEFAULT_NAMESPACE = 'lis_labs/aahl-lab-v1';
  const FIRESTORE_HOST = 'https://firestore.googleapis.com/v1';

  function sanitizePathSegment(seg, fallback){
    const s = String(seg || '').trim().replace(/^\/+|\/+$/g, '');
    return s || (fallback || '');
  }

  function getActiveProjectId(){
    try{
      const st = root.state;
      const p = st && st.settings && st.settings.fbProject;
      if(p && String(p).trim()) return String(p).trim();
    }catch(_){}
    return DEFAULT_PROJECT_ID;
  }

  function getActiveNamespace(){
    try{
      const st = root.state;
      const ns = st && st.settings && st.settings.fbNamespace;
      const clean = sanitizePathSegment(ns, '');
      if(clean) return clean;
    }catch(_){}
    return DEFAULT_NAMESPACE;
  }

  function getFirestoreBaseUrl(projectId, namespace){
    const proj = encodeURIComponent(String(projectId || getActiveProjectId()).trim() || DEFAULT_PROJECT_ID);
    const ns = sanitizePathSegment(namespace || getActiveNamespace(), DEFAULT_NAMESPACE);
    return `${FIRESTORE_HOST}/projects/${proj}/databases/(default)/documents/${ns}`;
  }

  function getFirestoreDocUrl(relativePath, projectId, namespace){
    const rel = sanitizePathSegment(relativePath, '');
    return rel ? `${getFirestoreBaseUrl(projectId, namespace)}/${rel}` : getFirestoreBaseUrl(projectId, namespace);
  }

  function getPortalDocUrl(portalSlug, projectId, namespace){
    const slug = sanitizePathSegment(portalSlug, 'blockchain');
    return getFirestoreDocUrl(`lab_to_lab/${slug}`, projectId, namespace);
  }

  function getVerificationDocUrl(tokenId, projectId, namespace){
    const tid = encodeURIComponent(String(tokenId || '').trim());
    return `${getFirestoreBaseUrl(projectId, namespace)}/verifications/${tid}`;
  }

  const FIREBASE_WEB_CONFIG = Object.freeze({
    apiKey: 'AIzaSyBAkqor3IrtVNo2NRqXNN9SgNx5BAjB7gU',
    authDomain: 'aahl-lab.firebaseapp.com',
    projectId: 'aahl-lab',
    storageBucket: 'aahl-lab.firebasestorage.app',
    messagingSenderId: '615426735650',
    appId: '1:615426735650:web:5b07491363b78263c5947b'
  });

  AAHL.config = Object.freeze({
    APP_VERSION,
    DEFAULT_PROJECT_ID,
    DEFAULT_NAMESPACE,
    FIRESTORE_HOST,
    FIREBASE_WEB_CONFIG,
    getActiveProjectId,
    getActiveNamespace,
    getFirestoreBaseUrl,
    getFirestoreDocUrl,
    getPortalDocUrl,
    getVerificationDocUrl
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
