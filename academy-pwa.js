(()=>{
 'use strict';
 const installed=()=>window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
 const ios=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 let installEvent=null, banner=null, updateRegistration=null, reloadAfterUpdate=false;
 const style=document.createElement('style');
 style.textContent=`.academy-pwa-banner{position:fixed;z-index:2147483000;inset:auto 14px max(14px,env(safe-area-inset-bottom)) 14px;margin:auto;width:min(520px,calc(100% - 28px));display:flex;align-items:center;gap:12px;padding:13px 14px;background:#fff;border:2px solid #ffe08a;border-radius:20px;box-shadow:0 12px 38px #26345b35;color:#26345b;font-family:Vazirmatn,Tahoma,sans-serif;direction:rtl}.academy-pwa-banner[hidden]{display:none}.academy-pwa-banner .academy-pwa-copy{flex:1;min-width:0;font-size:13px;font-weight:700;line-height:1.8}.academy-pwa-banner .academy-pwa-copy strong{display:block;font-size:15px}.academy-pwa-banner button{font:inherit;font-weight:900;border:0;border-radius:13px;padding:10px 14px;background:linear-gradient(135deg,#ffd45b,#ff9c55);color:#26345b;white-space:nowrap;cursor:pointer}.academy-pwa-banner button.academy-pwa-close{padding:5px 9px;background:#f1f3f8}.academy-pwa-help{position:fixed;z-index:2147483001;inset:0;background:#17213b88;display:grid;place-items:center;padding:18px;direction:rtl;font-family:Vazirmatn,Tahoma,sans-serif}.academy-pwa-help[hidden]{display:none}.academy-pwa-help>div{width:min(440px,100%);background:white;border-radius:22px;padding:22px;color:#26345b;box-shadow:0 18px 50px #17213b55;line-height:2}.academy-pwa-help button{font:inherit;font-weight:900;border:0;border-radius:12px;padding:9px 18px;background:#ffd45b;color:#26345b;cursor:pointer}`;
 document.head.appendChild(style);
 function hideBanner(){if(banner)banner.remove();banner=null;}
 function showBanner(kind){
  if(installed()||banner)return;
  banner=document.createElement('section');banner.className='academy-pwa-banner';banner.setAttribute('role','region');banner.setAttribute('aria-label',kind==='update'?'به‌روزرسانی آکادمی':'نصب آکادمی');
  const copy=document.createElement('div');copy.className='academy-pwa-copy';
  const title=document.createElement('strong');const detail=document.createElement('span');
  const action=document.createElement('button');action.type='button';
  const close=document.createElement('button');close.type='button';close.className='academy-pwa-close';close.setAttribute('aria-label','بستن');close.textContent='×';close.addEventListener('click',hideBanner);
  if(kind==='update'){
   title.textContent='نسخهٔ جدید آکادمی آماده است';detail.textContent='برای جلوگیری از قطع آزمون، پس از پایان فعالیت فعلی به‌روزرسانی را انجام بده.';action.textContent='به‌روزرسانی';
   action.addEventListener('click',()=>{if(!updateRegistration?.waiting)return;if(!window.confirm('آیا آزمون یا فعالیت مهمی در حال اجرا نیست؟ برای اعمال نسخهٔ جدید، صفحه دوباره بارگذاری می‌شود.'))return;reloadAfterUpdate=true;action.disabled=true;action.textContent='در حال آماده‌سازی…';updateRegistration.waiting.postMessage({type:'SKIP_WAITING'});});
  }else if(kind==='ios'){
   title.textContent='نصب آکادمی روی گوشی';detail.textContent='برای نصب، در مرورگر Safari دکمهٔ اشتراک‌گذاری را بزن و «افزودن به صفحهٔ اصلی» را انتخاب کن.';action.textContent='راهنمای نصب';
   action.addEventListener('click',showIOSHelp);
  }else{
   title.textContent='آکادمی را نصب کن';detail.textContent='آکادمی را به صفحهٔ اصلی اضافه کن تا مانند یک برنامهٔ مستقل اجرا شود.';action.textContent='نصب آکادمی';
   action.addEventListener('click',async()=>{
    if(!installEvent)return;
    const event=installEvent;installEvent=null;action.disabled=true;
    try{await event.prompt();const choice=await event.userChoice;if(choice?.outcome==='accepted')hideBanner();else{action.disabled=false;action.textContent='نصب در دسترس نیست';}}
    catch(e){action.disabled=false;console.warn('درخواست نصب آکادمی انجام نشد:',e);}
   });
  }
  copy.append(title,detail);banner.append(copy,action,close);document.body.appendChild(banner);
 }
 function showIOSHelp(){
  const layer=document.createElement('div');layer.className='academy-pwa-help';
  const panel=document.createElement('div');const h=document.createElement('strong');h.textContent='نصب آکادمی در iPhone یا iPad';
  const p=document.createElement('p');p.textContent='۱. این صفحه را در مرورگر Safari باز کن. ۲. دکمهٔ اشتراک‌گذاری (مربع با فلش رو به بالا) را بزن. ۳. گزینهٔ «Add to Home Screen» یا «افزودن به صفحهٔ اصلی» را انتخاب کن. ۴. در پایان «Add» را بزن.';
  const b=document.createElement('button');b.textContent='متوجه شدم';b.addEventListener('click',()=>layer.remove());panel.append(h,p,b);layer.appendChild(panel);layer.addEventListener('click',e=>{if(e.target===layer)layer.remove();});document.body.appendChild(layer);
 }
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installEvent=event;hideBanner();showBanner('install');});
 window.addEventListener('appinstalled',()=>{installEvent=null;hideBanner();});
 if(!installed()&&ios())showBanner('ios');
 if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
  window.addEventListener('load',async()=>{
   try{
    const registration=await navigator.serviceWorker.register('./academy-sw.js',{scope:'./'});updateRegistration=registration;
    const showWaiting=()=>{if(registration.waiting&&navigator.serviceWorker.controller){hideBanner();showBanner('update');}};
    showWaiting();
    registration.addEventListener('updatefound',()=>{
     const worker=registration.installing;if(!worker)return;
     worker.addEventListener('statechange',()=>{if(worker.state==='installed')showWaiting();});
    });
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')registration.update().catch(()=>{});});
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
     if(reloadAfterUpdate){reloadAfterUpdate=false;window.location.reload();}
    });
   }catch(error){console.warn('ثبت سرویس‌ورکر آکادمی انجام نشد؛ نصب ممکن است محدود باشد:',error);}
  },{once:true});
 }
})();
