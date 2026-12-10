(()=>{
 'use strict';
 const standalone=()=>['standalone','fullscreen','minimal-ui'].some(mode=>window.matchMedia('(display-mode: '+mode+')').matches)||window.navigator.standalone===true||document.referrer.startsWith('android-app://');
 const ua=navigator.userAgent||'';
 const isIOS=()=>/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const isAndroid=()=>/android/i.test(ua);
 let installEvent=null,banner=null,updateRegistration=null,reloadAfterUpdate=false;
 const style=document.createElement('style');
 style.textContent=`.academy-pwa-banner{position:fixed;z-index:2147483000;inset:auto 14px max(14px,env(safe-area-inset-bottom)) 14px;margin:auto;width:min(520px,calc(100% - 28px));display:flex;align-items:center;gap:12px;padding:12px 14px;background:#fff;border:2px solid #ffe08a;border-radius:20px;box-shadow:0 12px 38px #26345b35;color:#26345b;font-family:Vazirmatn,Tahoma,sans-serif;direction:rtl}.academy-pwa-banner[hidden]{display:none}.academy-pwa-banner .academy-pwa-icon{width:54px;height:54px;flex:0 0 54px;object-fit:cover;border-radius:14px}.academy-pwa-banner .academy-pwa-copy{flex:1;min-width:0;font-size:13px;font-weight:700;line-height:1.8}.academy-pwa-banner .academy-pwa-copy strong{display:block;font-size:15px}.academy-pwa-banner button{font:inherit;font-weight:900;border:0;border-radius:13px;padding:10px 16px;background:linear-gradient(135deg,#ffd45b,#ff9c55);color:#26345b;white-space:nowrap;cursor:pointer}.academy-pwa-banner button:disabled{opacity:.65;cursor:wait}.academy-pwa-banner button.academy-pwa-close{padding:5px 9px;background:#f1f3f8}.academy-pwa-help{position:fixed;z-index:2147483001;inset:0;background:#17213b88;display:grid;place-items:center;padding:18px;direction:rtl;font-family:Vazirmatn,Tahoma,sans-serif}.academy-pwa-help[hidden]{display:none}.academy-pwa-help>div{width:min(460px,100%);max-height:85vh;overflow:auto;background:white;border-radius:22px;padding:22px;color:#26345b;box-shadow:0 18px 50px #17213b55;line-height:2}.academy-pwa-help button{font:inherit;font-weight:900;border:0;border-radius:12px;padding:9px 18px;background:#ffd45b;color:#26345b;cursor:pointer}.academy-pwa-help p{margin:12px 0}`;
 document.head.appendChild(style);
 function hideBanner(){if(banner)banner.remove();banner=null;}
 function showHelp(){
  const layer=document.createElement('div');layer.className='academy-pwa-help';
  const panel=document.createElement('div');const h=document.createElement('strong');h.textContent='روش افزودن آکادمی به صفحهٔ اصلی';
  const p=document.createElement('p');
  p.textContent='۱. سایت را در Safari باز کن. ۲. دکمهٔ اشتراک‌گذاری را بزن. ۳. گزینهٔ «Add to Home Screen / افزودن به صفحهٔ اصلی» را انتخاب کن. ۴. گزینهٔ Add را بزن.';
  const note=document.createElement('p');note.textContent='در مرورگرهای اندرویدی سازگار، وقتی امکان نصب مستقیم فراهم باشد، دکمهٔ «نصب» پنجرهٔ رسمی نصب را باز می‌کند.';
  const b=document.createElement('button');b.textContent='متوجه شدم';b.addEventListener('click',()=>layer.remove());panel.append(h,p,note,b);layer.appendChild(panel);layer.addEventListener('click',e=>{if(e.target===layer)layer.remove();});document.body.appendChild(layer);
 }
 function showBanner(kind){
  if(standalone()||banner)return;
  banner=document.createElement('section');banner.className='academy-pwa-banner';banner.setAttribute('role','region');banner.setAttribute('aria-label',kind==='update'?'به‌روزرسانی آکادمی':'نصب آکادمی');
  const icon=document.createElement('img');icon.className='academy-pwa-icon';icon.src='./icon-192.png';icon.alt='';
  const copy=document.createElement('div');copy.className='academy-pwa-copy';const title=document.createElement('strong');const detail=document.createElement('span');
  const action=document.createElement('button');action.type='button';const close=document.createElement('button');close.type='button';close.className='academy-pwa-close';close.setAttribute('aria-label','بستن');close.textContent='×';close.addEventListener('click',hideBanner);
  if(kind==='update'){
   title.textContent='نسخهٔ جدید آکادمی آماده است';detail.textContent='پس از پایان آزمون یا فعالیت فعلی، به‌روزرسانی را انجام بده.';action.textContent='به‌روزرسانی';
   action.addEventListener('click',()=>{if(!updateRegistration?.waiting)return;if(!window.confirm('آیا آزمون یا فعالیت مهمی در حال اجرا نیست؟ برای اعمال نسخهٔ جدید، صفحه دوباره بارگذاری می‌شود.'))return;reloadAfterUpdate=true;action.disabled=true;action.textContent='در حال آماده‌سازی…';updateRegistration.waiting.postMessage({type:'SKIP_WAITING'});});
  }else{
   title.textContent='آکادمی را نصب کن';detail.textContent='با یک لمس، پنجرهٔ نصب برنامه باز می‌شود.';action.textContent='نصب';
   action.addEventListener('click',async()=>{
    const event=installEvent;
    if(!event){if(isIOS()){hideBanner();showHelp();return;}action.disabled=true;action.textContent='در حال بررسی…';detail.textContent='مرورگر هنوز درخواست نصب مستقیم را آماده نکرده است. صفحه را تازه‌سازی کن و دوباره امتحان کن.';return;}
    installEvent=null;action.disabled=true;action.textContent='در حال نصب…';
    try{
     await event.prompt();
     const choice=await event.userChoice;
     if(choice?.outcome==='accepted'){hideBanner();return;}
     hideBanner();
    }catch(error){
     console.warn('درخواست نصب آکادمی انجام نشد:',error);
     hideBanner();
    }
   });
  }
  copy.append(title,detail);banner.append(icon,copy,action,close);document.body.appendChild(banner);
 }
 window.addEventListener('beforeinstallprompt',event=>{
  if(standalone())return;
  event.preventDefault();installEvent=event;hideBanner();showBanner('install');
 });
 window.addEventListener('appinstalled',()=>{installEvent=null;hideBanner();});
 // iOS does not expose beforeinstallprompt; Android shows the install CTA only
 // after the browser confirms that a real install prompt is available.
 if(!standalone()&&isIOS())window.addEventListener('load',()=>{if(!standalone())showBanner('install');},{once:true});
 if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
  window.addEventListener('load',async()=>{try{
   const registration=await navigator.serviceWorker.register('./academy-sw.js',{scope:'./'});updateRegistration=registration;
   const showWaiting=()=>{if(registration.waiting&&navigator.serviceWorker.controller){hideBanner();showBanner('update');}};showWaiting();
   registration.addEventListener('updatefound',()=>{const worker=registration.installing;if(!worker)return;worker.addEventListener('statechange',()=>{if(worker.state==='installed')showWaiting();});});
   document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')registration.update().catch(()=>{});});
   navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloadAfterUpdate){reloadAfterUpdate=false;window.location.reload();}});
  }catch(error){console.warn('ثبت سرویس‌ورکر آکادمی انجام نشد:',error);}},{once:true});
 }
})();
