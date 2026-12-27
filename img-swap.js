(function(){
  window.IMG=window.IMG||{};
  function dataUriToBlob(u){var p=u.split(','),m=p[0].match(/:(.*?);/)[1],b=atob(p[1]),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Blob([a],{type:m});}
  var origFetch=window.fetch.bind(window);
  window.fetch=function(u,o){var s=String(u&&u.url||u);var key=s.replace(/^\.?\//,'');
    if(window.IMG&&IMG[key]&&String(IMG[key]).startsWith('data:'))return Promise.resolve(new Response(dataUriToBlob(IMG[key])));
    return origFetch(u,o);};
  function sw(el){if(!el.getAttribute)return;var s=el.getAttribute('src');
    if(s&&IMG[s]&&s!==IMG[s])el.src=IMG[s];
    var p=el.getAttribute('poster');if(p&&IMG[p])el.poster=IMG[p];}
  function scan(){document.querySelectorAll('img[src],video').forEach(sw);}
  window.__imgScan=scan;
  new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src','poster']});
  document.addEventListener('DOMContentLoaded',scan);scan();
  /* hero primeiro: restantes imagens depois do carregamento, 2 de cada vez */
  var lazy=["img-4.js?v=20261227d", "img-5.js?v=20261227d", "img-6.js?v=20261227d", "img-7.js?v=20261227d", "img-8.js?v=20261227d", "img-9.js?v=20261227d", "img-10.js?v=20261227d", "img-11.js?v=20261227d", "img-12.js?v=20261227d", "img-13.js?v=20261227d", "img-14.js?v=20261227d", "img-15.js?v=20261227d", "img-16.js?v=20261227d", "img-17.js?v=20261227d", "img-18.js?v=20261227d", "img-19.js?v=20261227d", "img-20.js?v=20261227d", "img-21.js?v=20261227d", "img-22.js?v=20261227d", "img-23.js?v=20261227d", "img-24.js?v=20261227d", "img-25.js?v=20261227d", "img-26.js?v=20261227d", "img-27.js?v=20261227d", "img-28.js?v=20261227d"],idx=0,active=0;
  function next(){
    while(active<2&&idx<lazy.length){
      (function(src){active++;var sc=document.createElement('script');sc.src=src;
        sc.onload=sc.onerror=function(){active--;scan();next();};
        document.body.appendChild(sc);})(lazy[idx++]);
    }
    if(idx>=lazy.length&&active===0)scan();
  }
  function start(){setTimeout(next,250);}
  if(document.readyState==='complete')start();else window.addEventListener('load',start);
})();
