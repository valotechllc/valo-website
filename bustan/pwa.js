window.BUSTAN_FAMILY='https://valo-bustan-family.pages.dev';
// Installed version: everything is saved on this device. Certificates go to the share sheet (which has Print) or are downloaded.
window.claude={use:async n=>n!=='downloads'?null:{save:async({filename,data})=>{
  const f=new File([data],filename,{type:data.type||'application/pdf'});
  if(/iPhone|iPad|iPod|Android/.test(navigator.userAgent)&&navigator.canShare&&navigator.canShare({files:[f]}))return navigator.share({files:[f]});
  const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}}};
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
if('serviceWorker' in navigator){const first=!navigator.serviceWorker.controller;
  if(!first)navigator.serviceWorker.addEventListener('controllerchange',()=>{say('A new version is ready. Tap here to update.');document.getElementById('off').onclick=()=>location.reload()},{once:true});
  const say=(t,ms)=>{let e=document.getElementById('off');if(!e){e=document.createElement('div');e.id='off';e.setAttribute('role','status');e.style.cssText='position:fixed;left:16px;right:16px;bottom:78px;z-index:20;background:#12352d;color:#fff;border-radius:14px;padding:12px 16px;text-align:center';document.body.append(e)}e.textContent=t;if(ms)setTimeout(()=>e.remove(),ms)};
  addEventListener('load',()=>{if(first)say('Downloading lessons and sounds for offline use…');
    navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>first&&say('Ready. It now works without internet.',6000)).catch(()=>first&&say('The offline download did not finish. Open the app again with internet.',8000))})}
