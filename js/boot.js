/* Kubernetes Visual — js/boot.js (ADR-003)
   Loads only the texts of the language in use and, after them, the application, in this order.
   Classic scripts inserted with async=false run in insertion order, also on file://.
   The other language is downloaded only when the user switches (window.K8S_loadLang). */
(function(){
  var l,q=/[?&]lang=(en|km)\b/.exec(location.search);
  if(q){l=q[1];try{localStorage.setItem('k8s-lang',l)}catch(e){}}  // coming from a static lesson page (ADR-005)
  else try{l=localStorage.getItem('k8s-lang')}catch(e){}
  if(l!=='en'&&l!=='km')l=(navigator.language||'en').toLowerCase().indexOf('km')===0?'km':'en';
  window.K8S_LANG=l;
  try{if(localStorage.getItem('k8s-side')==='0')document.body.classList.add('sidecol')}catch(e){}  // side menu collapsed
  var BUILD='20261204a';  // bump when files change so browsers do not serve stale copies
  function add(src,cb){var s=document.createElement('script');s.src=src+(src.indexOf('?')<0?'?v='+BUILD:'');s.async=false;if(cb){s.onload=cb;s.onerror=cb}document.head.appendChild(s)}
  ['i18n/'+l+'.js','js/content.js','js/renderer.js','js/ui.js'].forEach(function(src){add(src)});
  /** Loads scripts on demand, in order, and calls cb after the last one (e.g. the simulator). */
  var loaded={};
  window.K8S_load=function(list,cb){
    list=list.filter(function(s){return !loaded[s]});
    if(!list.length){cb();return}
    list.forEach(function(src,i){loaded[src]=1;add(src,i===list.length-1?cb:null)});
  };
  window.K8S_loadLang=function(lang,cb){
    if(window.TXT&&window.TXT[lang]&&window.TXT[lang].les){cb();return}
    add('i18n/'+lang+'.js',cb);
  };
})();
