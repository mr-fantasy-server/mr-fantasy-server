// Mr. Fantasy PWA: service worker + iPhone add-to-home-screen hint
(function(){
  if('serviceWorker' in navigator){
    window.addEventListener('load',function(){
      navigator.serviceWorker.register('sw.js').catch(function(){});
    });
  }
  var isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
  var standalone=window.navigator.standalone===true||window.matchMedia('(display-mode: standalone)').matches;
  if(isIOS&&!standalone&&!localStorage.getItem('mf-ios-hint-dismissed')){
    var el=document.getElementById('iosHint');
    if(el){
      el.innerHTML='<button aria-label="إغلاق" onclick="document.getElementById(\'iosHint\').style.display=\'none\';localStorage.setItem(\'mf-ios-hint-dismissed\',\'1\')">×</button>'+
        'عشان تنزّل <b>Mr. Fantasy</b> على آيفونك: دوس زر <b>المشاركة</b> ⬆️ تحت في سفاري، وبعدين <b>إضافة إلى الشاشة الرئيسية</b>، هيظهر بأيقونته ويفتح زي التطبيق بالظبط.';
      setTimeout(function(){el.style.display='block';},6000);
    }
  }
})();
