(()=>{
 'use strict';
 const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true||document.referrer.startsWith('android-app://');
 const INSTALL_FLAG='academy_pwa_installed_v1';
 const isInstalled=()=>{try{return localStorage.getItem(INSTALL_FLAG)==='1';}catch(_){return false;}};
 const markInstalled=()=>{try{localStorage.setItem(INSTALL_FLAG,'1');}catch(_){}};
 if(standalone())markInstalled();
 const ua=navigator.userAgent||'';
 const isIOS=()=>/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const isAndroid=()=>/android/i.test(ua);
 const isSamsung=()=>/samsungbrowser/i.test(ua);
 const isChrome=()=>/chrome|crios/i.test(ua)&&!/edg|opr|samsungbrowser/i.test(ua);
 let installEvent=null,banner=null,updateRegistration=null,reloadAfterUpdate=false;
 const style=document.createElement('style');
 style.textContent=`.academy-pwa-banner{position:fixed;z-index:2147483000;inset:auto 14px max(14px,env(safe-area-inset-bottom)) 14px;margin:auto;width:min(520px,calc(100% - 28px));display:flex;align-items:center;gap:12px;padding:13px 14px;background:#fff;border:2px solid #ffe08a;border-radius:20px;box-shadow:0 12px 38px #26345b35;color:#26345b;font-family:Vazirmatn,Tahoma,sans-serif;direction:rtl}.academy-pwa-banner[hidden]{display:none}.academy-pwa-banner .academy-pwa-copy{flex:1;min-width:0;font-size:13px;font-weight:700;line-height:1.8}.academy-pwa-banner .academy-pwa-copy strong{display:block;font-size:15px}.academy-pwa-banner button{font:inherit;font-weight:900;border:0;border-radius:13px;padding:10px 14px;background:linear-gradient(135deg,#ffd45b,#ff9c55);color:#26345b;white-space:nowrap;cursor:pointer}.academy-pwa-banner button.academy-pwa-close{padding:5px 9px;background:#f1f3f8}.academy-pwa-help{position:fixed;z-index:2147483001;inset:0;background:#17213b88;display:grid;place-items:center;padding:18px;direction:rtl;font-family:Vazirmatn,Tahoma,sans-serif}.academy-pwa-help[hidden]{display:none}.academy-pwa-help>div{width:min(460px,100%);max-height:85vh;overflow:auto;background:white;border-radius:22px;padding:22px;color:#26345b;box-shadow:0 18px 50px #17213b55;line-height:2}.academy-pwa-help button{font:inherit;font-weight:900;border:0;border-radius:12px;padding:9px 18px;background:#ffd45b;color:#26345b;cursor:pointer}.academy-pwa-help p{margin:12px 0}`;
 document.head.appendChild(style);
 function hideBanner(){if(banner)banner.remove();banner=null;}
 function showHelp(){
  const layer=document.createElement('div');layer.className='academy-pwa-help';
  const panel=document.createElement('div');const h=document.createElement('strong');h.textContent='روش نصب آکادمی';
  const p=document.createElement('p');
  if(isIOS()) p.textContent='۱. سایت را در Safari باز کن. ۲. دکمه اشتراک‌گذاری را بزن. ۳. گزینه «Add to Home Screen / افزودن به صفحه اصلی» را انتخاب کن. ۴. گزینه Add را بزن. سپس آکادمی را از آیکون تازه‌ساخته‌شده اجرا کن.';
  else if(isAndroid()&&isSamsung()) p.textContent='۱. منوی سه‌خط یا سه‌نقطه Samsung Internet را باز کن. ۲. اگر گزینه Install app / نصب برنامه وجود دارد، همان را انتخاب کن. اگر فقط Add page to Home screen / افزودن صفحه به صفحه اصلی را می‌بینی، برای نصب مستقل سایت را در Chrome باز کن و از منوی Chrome گزینه Install app را انتخاب کن.';
  else if(isAndroid()) p.textContent='۱. سایت را در Chrome باز کن. ۲. منوی سه‌نقطه را باز کن. ۳. گزینه Install app / نصب برنامه را انتخاب کن و نصب را تأیید کن. اگر فقط Add to Home screen / افزودن به صفحه اصلی را می‌بینی، ممکن است میانبر ساده باشد و نصب مستقل محسوب نشود.';
  else p.textContent='برای اجرای مستقل، سایت را در مرورگر سازگار با نصب PWA باز کن و گزینه Install app / نصب برنامه را انتخاب کن. گزینه ساخت میانبر لزوماً برنامه مستقل ایجاد نمی‌کند.';
  const note=document.createElement('p');note.textContent='نکته: نصب مستقل به پشتیبانی مرورگر و سیستم‌عامل وابسته است؛ هیچ وب‌سایتی نمی‌تواند نصب برنامه مستقل را در همه مرورگرها اجباری کند.';
  const b=document.createElement('button');b.textContent='متوجه شدم';b.addEventListener('click',()=>layer.remove());panel.append(h,p,note,b);layer.appendChild(panel);layer.addEventListener('click',e=>{if(e.target===layer)layer.remove();});document.body.appendChild(layer);
 }
 function showBanner(kind){
  if(standalone()||isInstalled()||banner)return;
  banner=document.createElement('section');banner.className='academy-pwa-banner';banner.setAttribute('role','region');banner.setAttribute('aria-label',kind==='update'?'به‌روزرسانی آکادمی':'نصب آکادمی');
  const copy=document.createElement('div');copy.className='academy-pwa-copy';const title=document.createElement('strong');const detail=document.createElement('span');
  const action=document.createElement('button');action.type='button';const close=document.createElement('button');close.type='button';close.className='academy-pwa-close';close.setAttribute('aria-label','بستن');close.textContent='×';close.addEventListener('click',hideBanner);
  if(kind==='update'){
   title.textContent='نسخهٔ جدید آکادمی آماده است';detail.textContent='پس از پایان آزمون یا فعالیت فعلی، به‌روزرسانی را انجام بده.';action.textContent='به‌روزرسانی';
   action.addEventListener('click',()=>{if(!updateRegistration?.waiting)return;if(!window.confirm('آیا آزمون یا فعالیت مهمی در حال اجرا نیست؟ برای اعمال نسخهٔ جدید، صفحه دوباره بارگذاری می‌شود.'))return;reloadAfterUpdate=true;action.disabled=true;action.textContent='در حال آماده‌سازی…';updateRegistration.waiting.postMessage({type:'SKIP_WAITING'});});
  }else{
   title.textContent='نصب آکادمی';detail.textContent='برای نصب مستقل، روش سازگار با گوشی و مرورگرت را ببین.';action.textContent=installEvent?'نصب برنامه':'راهنمای نصب';
   action.addEventListener('click',async()=>{
    if(installEvent){const event=installEvent;installEvent=null;action.disabled=true;try{await event.prompt();const choice=await event.userChoice;if(choice?.outcome==='accepted'){hideBanner();return;}action.disabled=false;action.textContent='راهنمای نصب';}catch(e){action.disabled=false;action.textContent='راهنمای نصب';console.warn('درخواست نصب آکادمی انجام نشد:',e);}}
    showHelp();
   });
  }
  copy.append(title,detail);banner.append(copy,action,close);document.body.appendChild(banner);
 }
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installEvent=event;if(banner){hideBanner();}showBanner('install');});
 window.addEventListener('appinstalled',()=>{markInstalled();installEvent=null;hideBanner();});
 if(!standalone()&&!isInstalled()){
  // iOS Safari has no beforeinstallprompt event, so show its manual Add to Home Screen guide.
  // On Android, show the install UI only after the browser emits beforeinstallprompt.
  if(isIOS())window.addEventListener('load',()=>{if(!standalone()&&!isInstalled()&&!installEvent)showBanner('install');},{once:true});
 }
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