(function(){
  ['IMG','MEDIA'].forEach(function(v){var parts=window[v+'_PARTS'];if(parts){window[v]=window[v]||{};Object.keys(parts).forEach(function(k){window[v][k]=parts[k].join('');});}});
  function M(){return window.IMG||window.__IMG||(typeof IMG!=='undefined'?IMG:null);}
  function dataUriToBlob(u){var p=u.split(','),m=p[0].match(/:(.*?);/)[1],b=atob(p[1]),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Blob([a],{type:m});}
  var origFetch=window.fetch.bind(window);
  window.fetch=function(u,o){var s=String(u&&u.url||u);var key=s.replace(/^\.?\//,'');
    if(window.MEDIA&&MEDIA[key])return Promise.resolve(new Response(dataUriToBlob(MEDIA[key])));
    var m=M();if(m&&m[key]&&String(m[key]).startsWith('data:'))return Promise.resolve(new Response(dataUriToBlob(m[key])));
    return origFetch(u,o);};
  function sw(el){var m=M();if(!m||!el.getAttribute)return;var s=el.getAttribute('src');
    if(s&&m[s]&&s!==m[s])el.src=m[s];
    var p=el.getAttribute('poster');if(p&&m[p])el.poster=m[p];
    if(el.tagName==='VIDEO'&&s&&window.MEDIA&&MEDIA[s])el.src=MEDIA[s];}
  function scan(){document.querySelectorAll('img[src],video').forEach(sw);}
  new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src','poster']});
  document.addEventListener('DOMContentLoaded',scan);scan();
})();
