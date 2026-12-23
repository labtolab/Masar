/**
 * AAHL Lab — Unified Android/WhatsApp-Safe PDF Share & Download Helper (js/shared/pdf-share.js)
 * Single implementation ensuring navigator.share passes ONLY { files: [file] } on Android Chrome
 * (preventing WhatsApp from dropping the PDF attachment in favor of text), with clipboard caption copy.
 */
(function(root){
  'use strict';
  const AAHL = root.AAHL = root.AAHL || {};

  function triggerBlobDownload(blob, fileName){
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'AAHL_Report.pdf';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try{ document.body.removeChild(a); }catch(_){}
      try{ URL.revokeObjectURL(url); }catch(_){}
    }, 1500);
  }

  async function copyCaptionBestEffort(caption){
    if(!caption) return false;
    try{
      if(navigator.clipboard && typeof navigator.clipboard.writeText === 'function'){
        await navigator.clipboard.writeText(caption);
        return true;
      }
    }catch(_){}
    return false;
  }

  async function sharePdfBlob(blob, fileName, caption){
    const safeName = String(fileName || 'AAHL_Report.pdf').replace(/[\\/:*?"<>|]+/g, '_');
    const file = new File([blob], safeName, { type: 'application/pdf' });
    const canShareFile = !!(navigator.share && navigator.canShare && navigator.canShare({ files: [file] }));
    if(canShareFile){
      copyCaptionBestEffort(caption);
      try{
        await navigator.share({ files: [file] });
        return { shared: true, method: 'native-file' };
      }catch(err){
        if(err && err.name === 'AbortError'){
          return { shared: false, cancelled: true, method: 'native-file' };
        }
      }
    }
    triggerBlobDownload(blob, safeName);
    await copyCaptionBestEffort(caption);
    return { shared: false, downloaded: true, method: 'download-fallback' };
  }

  AAHL.pdfShare = Object.freeze({
    triggerBlobDownload,
    copyCaptionBestEffort,
    sharePdfBlob
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
