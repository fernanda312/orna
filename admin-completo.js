/* SITIDY — Admin completo (camada funcional, sem mexer no design aprovado)
   Edita: nome/logo, hero e todas as secções/textos, imagens/vídeos por ficheiro,
   produtos/serviços/planos, categorias (adicionar/editar/apagar/atribuir),
   preços, morada/cidade/contactos/WhatsApp/horários/taxas, botões/links,
   pedidos/reservas/clientes e chat (responder).
   Guarda neste aparelho (localStorage) e tenta sincronizar no Supabase
   existente (site_settings) quando ligado; se a base recusar, avisa no painel.
   Acesso: sessão segura existente da proprietária OU palavra-passe do painel
   (inicial: admin123 — trocar em Definições logo após a entrega). */
(function(){
"use strict";
var SLUG=(document.currentScript&&document.currentScript.dataset.slug)||location.hostname.split(".")[0]||"site";
var KEY="sitidy_admin_"+SLUG+"_v1", SESS="sitidy_admin_sess_"+SLUG;
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}}
var S=load();
S.texts=S.texts||{};S.media=S.media||{};S.links=S.links||{};S.settings=S.settings||{};
S.itemEdits=S.itemEdits||{};S.addedItems=S.addedItems||[];S.deletedItems=S.deletedItems||[];
S.cats=S.cats||null;S.chatReplies=S.chatReplies||[];
function save(){S.updatedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toastA("Sem espaço neste aparelho para guardar (media grande). Reduza o ficheiro.");}syncRemote();}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function $(s,r){return (r||document).querySelector(s)} function $$(s,r){return[].slice.call((r||document).querySelectorAll(s))}
function g(name){try{return eval(name)}catch(e){return undefined}}
function hash(str){var h1=5381,h2=52711;for(var i=0;i<str.length;i++){var c=str.charCodeAt(i);h1=((h1<<5)+h1+c)>>>0;h2=((h2<<5)+h2+c)>>>0}return h1.toString(16)+"-"+h2.toString(16)}
function toastA(m){var t=document.createElement("div");t.textContent=m;t.style.cssText="position:fixed;left:16px;right:16px;bottom:18px;z-index:99999;background:#111;color:#fff;padding:13px 16px;border-radius:12px;font:14px system-ui;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.35)";document.body.appendChild(t);setTimeout(function(){t.remove()},3600)}

/* ---------- itens (arrays existentes do site) ---------- */
var GROUPS=[];
function collectGroups(){
  GROUPS=[];
  var P=g("PRODUCTS"); if(Array.isArray(P))GROUPS.push({arr:P,kind:"produto",name:"name",price:"price",desc:"desc",cat:"cat",img:"img"});
  var pj=g("projects"),sv=g("services");
  if(Array.isArray(pj))GROUPS.push({arr:pj,kind:"projecto",name:"name",price:"price",desc:"desc",cat:null,img:"img",defCat:"Projectos"});
  if(Array.isArray(sv))GROUPS.push({arr:sv,kind:"serviço",name:"name",price:"price",desc:"desc",cat:null,img:"img",defCat:"Serviços"});
  var au=g("AULAS"),pl=g("PLANOS");
  if(Array.isArray(au))GROUPS.push({arr:au,kind:"aula",name:"nome",price:"preco",desc:"desc",cat:null,img:"img",defCat:"Aulas"});
  if(Array.isArray(pl))GROUPS.push({arr:pl,kind:"plano",name:"nome",price:"preco",desc:null,cat:null,img:null,defCat:"Planos"});
  GROUPS.forEach(function(gr){gr.arr.forEach(function(it){if(it.__origName===undefined){it.__origName=it[gr.name];it.__origPrice=it[gr.price];it.__origDesc=gr.desc?it[gr.desc]:"";it.__key=gr.kind+":"+(it.id!==undefined?it.id:it.__origName)}})});
}
function allItems(){var out=[];GROUPS.forEach(function(gr){gr.arr.forEach(function(it){out.push({gr:gr,it:it,key:it.__key})})});return out}
function itemCat(x){var e=S.itemEdits[x.key]||{};return e.cat||(x.gr.cat?x.it[x.gr.cat]:x.gr.defCat)||"Sem categoria"}
function deriveCats(){var seen=[],add=function(c){if(c&&seen.indexOf(c)<0)seen.push(c)};
  var C=g("CATS");if(Array.isArray(C))C.forEach(function(c){add(Array.isArray(c)?c[0]:c)});
  allItems().forEach(function(x){add(itemCat(x))});return seen}
function cats(){if(!S.cats)S.cats=deriveCats();return S.cats}
function fmtPrice(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,".")+" MT"}

/* ---------- aplicar edições ao site ---------- */
function pathOf(el){var p=[];while(el&&el!==document.body){var i=1,s=el;while((s=s.previousElementSibling))if(s.tagName===el.tagName)i++;p.unshift(el.tagName.toLowerCase()+":nth-of-type("+i+")");el=el.parentElement}return p.join(">")}
function byPath(p){try{return document.body.querySelector(":scope > "+p.split(">").join(" > "))||document.querySelector(p.split(">").join(" > "))}catch(e){return null}}
var applying=false;
function applyAll(){
  if(applying)return;applying=true;
  try{
    /* itens nos arrays (detalhe/carrinho/checkout usam os mesmos dados) */
    collectGroups();
    S.deletedItems.forEach(function(k){GROUPS.forEach(function(gr){for(var i=gr.arr.length-1;i>=0;i--)if(gr.arr[i].__key===k)gr.arr.splice(i,1)})});
    S.addedItems.forEach(function(a){var gr=GROUPS.filter(function(x){return x.kind===a.kind})[0]||GROUPS[0];if(!gr)return;
      if(!gr.arr.some(function(it){return it.__key===a.key})){var o={id:a.id,__key:a.key,__origName:a.name,__origPrice:a.price,__origDesc:a.desc||"",__added:true};
        o[gr.name]=a.name;if(gr.price)o[gr.price]=a.price;if(gr.desc)o[gr.desc]=a.desc||"";if(gr.cat)o[gr.cat]=a.cat;if(gr.img)o[gr.img]=a.img||"";gr.arr.push(o)}});
    allItems().forEach(function(x){var e=S.itemEdits[x.key];if(!e)return;
      if(e.name)x.it[x.gr.name]=e.name; if(e.price!==undefined&&e.price!==""&&x.gr.price)x.it[x.gr.price]=+e.price;
      if(e.desc!==undefined&&x.gr.desc)x.it[x.gr.desc]=e.desc; if(e.cat&&x.gr.cat)x.it[x.gr.cat]=e.cat;
      if(e.img&&x.gr.img)x.it[x.gr.img]=e.img;});
    /* categorias na loja (ORNA/FRASCO) */
    var C=g("CATS");
    if(Array.isArray(C)&&S.cats){var cur=C.map(function(c){return Array.isArray(c)?c[0]:c});
      S.cats.forEach(function(c){if(cur.indexOf(c)<0){var any=allItems().filter(function(x){return itemCat(x)===c})[0];C.push([c,(any&&any.gr.img&&any.it[any.gr.img])||""])}});
      for(var i=C.length-1;i>=0;i--){var nm=Array.isArray(C[i])?C[i][0]:C[i];if(S.cats.indexOf(nm)<0)C.splice(i,1)}
      if(typeof window.renderFilters==="function")try{window.renderFilters()}catch(e){}
      if(typeof window.renderShop==="function")try{window.renderShop()}catch(e){}}
    patchCards();patchTexts();patchMedia();patchLinks();patchSettings();catBar();
  }finally{applying=false}
}
function cardEls(){return $$("#grid > *,#projGrid > *,#svcList > *,#aulaTrack > *,#planGrid > *,#catGrid > *,#catTrack > *,.club")}
function patchCards(){
  var items=allItems();
  cardEls().forEach(function(card){
    var txt=card.textContent||"";
    var x=items.filter(function(y){return txt.indexOf(y.it.__origName)>-1||txt.indexOf(y.it[y.gr.name])>-1})[0];
    if(!x)return;var e=S.itemEdits[x.key]||{};
    card.dataset.sitidyCat=itemCat(x);card.dataset.sitidyKey=x.key;
    if(e.hidden){card.style.display="none";return}
    if(e.name&&e.name!==x.it.__origName)replaceText(card,x.it.__origName,e.name);
    if(e.price!==undefined&&e.price!==""&&+e.price!==+x.it.__origPrice){replaceText(card,fmtPrice(x.it.__origPrice),fmtPrice(+e.price));replaceText(card,String(x.it.__origPrice),String(e.price))}
    if(e.desc&&x.it.__origDesc&&e.desc!==x.it.__origDesc)replaceText(card,x.it.__origDesc,e.desc);
    if(e.img){var im=$("img",card);if(im&&im.getAttribute("src")!==e.img)im.src=e.img}
  });
  /* itens novos em sites sem render da loja (margem/onix): clonar cartão */
  S.addedItems.forEach(function(a){
    if(document.querySelector('[data-sitidy-key="'+a.key+'"]'))return;
    if(g("PRODUCTS"))return; /* loja renderiza sozinha */
    var grid=a.kind==="plano"?$("#planGrid"):a.kind==="aula"?$("#aulaTrack"):a.kind==="serviço"?$("#svcList"):$("#projGrid");
    if(!grid||!grid.children.length)return;
    var clone=grid.children[0].cloneNode(true);clone.dataset.sitidyKey=a.key;clone.dataset.sitidyCat=a.cat||"Sem categoria";
    clone.removeAttribute("onclick");
    var h=$("h3,h4",clone);if(h)h.textContent=a.name;
    var p=$("p",clone);if(p)p.textContent=a.desc||"";
    $$("*",clone).forEach(function(el){if(el.children.length===0&&/MT/.test(el.textContent))el.textContent=fmtPrice(a.price)});
    if(a.img){var im=$("img",clone);if(im)im.src=a.img}
    grid.appendChild(clone);
  });
}
function replaceText(root,from,to){if(!from||from===to)return;var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);var n;while((n=w.nextNode())){if(n.nodeValue.indexOf(from)>-1)n.nodeValue=n.nodeValue.split(from).join(to)}}
function patchTexts(){Object.keys(S.texts).forEach(function(k){var el=byPath(k);if(el&&el.textContent.trim()!==S.texts[k])el.textContent=S.texts[k]})}
function patchMedia(){Object.keys(S.media).forEach(function(k){var el=byPath(k);if(!el)return;
  if(el.tagName==="IMG"&&el.getAttribute("src")!==S.media[k])el.src=S.media[k];
  if(el.tagName==="VIDEO"&&el.getAttribute("src")!==S.media[k]){el.src=S.media[k];try{el.load()}catch(e){}}})}
function patchLinks(){Object.keys(S.links).forEach(function(k){var el=byPath(k);if(!el)return;var v=S.links[k];
  if(v.text&&el.textContent.trim()!==v.text&&el.children.length===0)el.textContent=v.text;
  if(v.href&&el.tagName==="A")el.setAttribute("href",v.href)})}
function patchSettings(){var st=S.settings;
  if(st.nome){$$(".logo,.flogo").forEach(function(el){if(!el.querySelector("img")&&el.textContent.trim()&&el.textContent.trim()!==st.nome)el.textContent=st.nome});
    if(document.title.indexOf(st.nome)<0)document.title=st.nome+" — "+document.title.split("—").slice(1).join("—").trim()}
  if(st.logo){$$(".logo,.flogo").forEach(function(el){if(!el.querySelector("img.sitidy-logo")){var im=document.createElement("img");im.className="sitidy-logo";im.src=st.logo;im.alt=st.nome||"logo";im.style.cssText="height:34px;width:auto;object-fit:contain;display:inline-block;vertical-align:middle";el.prepend(im)}})}
  var wa=(st.whatsapp||"").replace(/\D/g,"");
  if(wa)$$('a[href*="wa.me"],a[href*="whatsapp"]').forEach(function(a){a.setAttribute("href","https://wa.me/"+wa)});
  if(st.telefone)$$('a[href^="tel:"]').forEach(function(a){a.setAttribute("href","tel:"+st.telefone.replace(/\s/g,""))});
  if(st.email)$$('a[href^="mailto:"]').forEach(function(a){a.setAttribute("href","mailto:"+st.email)});
  [["morada",st.morada],["cidade",st.cidade],["horario",st.horario]].forEach(function(pair){});
  if(st.taxa)replaceText(document.body,"__taxa__",st.taxa);
}
/* barra de categorias (margem/onix, onde não há filtro nativo) */
function catBar(){
  if(!S.cats||!S.cats.length)return;
  var F=$("#filters");
  if(F){var have=$$("button",F).map(function(b){return b.textContent.trim().toLowerCase()});
    S.cats.forEach(function(c){if(have.indexOf(c.toLowerCase())<0){
      var b=document.createElement("button");b.textContent=c.toLowerCase();b.dataset.sitidyCatBtn=c;
      b.onclick=function(){if(typeof window.filterCat==="function")window.filterCat(c,false);setTimeout(applyAll,80)};
      F.appendChild(b)}});
    return}
  var grid=$("#projGrid")||$("#aulaTrack")||$("#svcList");if(!grid)return;
  var bar=$("#sitidy-catbar");
  if(!bar){bar=document.createElement("div");bar.id="sitidy-catbar";
    bar.style.cssText="display:flex;gap:8px;flex-wrap:wrap;padding:14px 22px";
    grid.parentElement.insertBefore(bar,grid)}
  var all=["Todos"].concat(S.cats);
  if(bar.dataset.list===all.join("|"))return;bar.dataset.list=all.join("|");
  bar.innerHTML=all.map(function(c){return '<button type="button" data-cat="'+esc(c)+'" style="border:1px solid currentColor;background:transparent;color:inherit;border-radius:999px;padding:7px 14px;font:inherit;font-size:13px;cursor:pointer">'+esc(c)+"</button>"}).join("");
  $$("button",bar).forEach(function(b){b.onclick=function(){var c=b.dataset.cat;
    cardEls().forEach(function(card){if(!card.dataset.sitidyCat)return;card.style.display=(c==="Todos"||card.dataset.sitidyCat===c)?"":"none"})}});
}

/* ---------- Supabase (existente) ---------- */
var syncMsg="Guardado neste aparelho.";
function sbConf(){var url=g("SB_URL")||g("SUPABASE_URL")||g("sbUrl")||g("SUPA_URL");
  var key=g("SB_KEY")||g("SUPABASE_KEY")||g("SB_ANON")||g("SUPABASE_ANON_KEY")||g("sbKey");
  if(!url||!key){try{for(var k in window){if(/supabase\.co/.test(String(window[k])))url=window[k]}}catch(e){}}
  return (url&&key)?{url:String(url).replace(/\/$/,""),key:key}:null}
function syncRemote(){var c=sbConf();if(!c){syncMsg="Guardado neste aparelho. Supabase de conteúdo não ligado neste site — edições não passam para outro aparelho até ligar.";return}
  var payload={site:SLUG,key:"admin_content",value:S};
  fetch(c.url+"/rest/v1/site_settings",{method:"POST",headers:{apikey:c.key,Authorization:"Bearer "+c.key,"Content-Type":"application/json",Prefer:"resolution=merge-duplicates"},
    body:JSON.stringify(payload)}).then(function(r){syncMsg=r.ok?"Guardado e sincronizado na base de dados.":"Guardado neste aparelho; a base de dados recusou a sincronização ("+r.status+") — verificar permissões (RLS) do site.";var el=$("#sitidy-sync");if(el)el.textContent=syncMsg})
  .catch(function(){syncMsg="Guardado neste aparelho; sem ligação para sincronizar agora.";var el=$("#sitidy-sync");if(el)el.textContent=syncMsg})}
function loadRemote(){var c=sbConf();if(!c)return;
  fetch(c.url+"/rest/v1/site_settings?site=eq."+encodeURIComponent(SLUG)+"&key=eq.admin_content&select=value",
   {headers:{apikey:c.key,Authorization:"Bearer "+c.key}}).then(function(r){return r.ok?r.json():[]}).then(function(rows){
    if(rows&&rows[0]&&rows[0].value&&(rows[0].value.updatedAt||0)>(S.updatedAt||0)){S=rows[0].value;localStorage.setItem(KEY,JSON.stringify(S));applyAll()}
  }).catch(function(){})}

/* ---------- acesso ---------- */
function secureSession(){try{var em=g("ADMIN_EMAIL");if(typeof window.sbLogado==="function"&&window.sbLogado()&&em){
  return localStorage.getItem(SLUG+"_email")===em||localStorage.getItem("orna_email")===em||localStorage.getItem("frasco09_email")===em}}catch(e){}return false}
function authed(){return sessionStorage.getItem(SESS)==="1"||secureSession()}

/* ---------- painel ---------- */
var panel=null,tab="conteudo";
function ensurePanel(){
  if(panel)return panel;
  var st=document.createElement("style");st.textContent=
   "#sitidy-admin{position:fixed;inset:0;z-index:99998;background:#f6f3ee;color:#191612;font:15px/1.5 system-ui;overflow:auto}"+
   "#sitidy-admin *{box-sizing:border-box}#sitidy-admin .hd{position:sticky;top:0;z-index:5;background:#191612;color:#fff;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px}"+
   "#sitidy-admin .tabs{display:flex;gap:6px;overflow-x:auto;padding:10px 12px;background:#fff;border-bottom:1px solid #ddd;position:sticky;top:57px;z-index:2}"+
   "#sitidy-admin .tabs button{border:1px solid #ccc;background:#fff;border-radius:999px;padding:8px 13px;white-space:nowrap;cursor:pointer;font:inherit}"+
   "#sitidy-admin .tabs button.on{background:#191612;color:#fff}"+
   "#sitidy-admin .bd{padding:16px;max-width:860px;margin:0 auto}"+
   "#sitidy-admin label{display:block;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#666;margin:12px 0 4px}"+
   "#sitidy-admin input,#sitidy-admin textarea,#sitidy-admin select{width:100%;padding:11px;border:1px solid #c9c2b4;border-radius:10px;font:inherit;background:#fff}"+
   "#sitidy-admin .card{background:#fff;border:1px solid #e2dccf;border-radius:14px;padding:14px;margin:0 0 12px}"+
   "#sitidy-admin .btn{background:#191612;color:#fff;border:0;border-radius:999px;padding:12px 20px;font:inherit;cursor:pointer;margin:8px 6px 8px 0}"+
   "#sitidy-admin .btn2{background:#fff;color:#191612;border:1px solid #191612;border-radius:999px;padding:10px 16px;font:inherit;cursor:pointer;margin:8px 6px 8px 0}"+
   "#sitidy-admin .del{color:#a00}#sitidy-admin img.thumb{width:72px;height:72px;object-fit:cover;border-radius:10px}"+
   "#sitidy-admin .row{display:flex;gap:10px;align-items:flex-start}#sitidy-admin .mut{color:#777;font-size:13px}";
  document.head.appendChild(st);
  panel=document.createElement("div");panel.id="sitidy-admin";panel.style.display="none";document.body.appendChild(panel);
  return panel;
}
function openAdmin(){
  ensurePanel();panel.style.display="block";document.body.style.overflow="hidden";
  $$(".sheet.on,.modal.on,#scrim.on").forEach(function(el){el.classList.remove("on")});
  if(!authed())return renderLogin();renderPanel();
}
function closeAdmin(){if(panel)panel.style.display="none";document.body.style.overflow="";applyAll()}
function renderLogin(){
  panel.innerHTML='<div class="hd"><strong>Área da equipa</strong><button class="btn2" id="sa-x">Fechar</button></div>'+
   '<div class="bd"><div class="card"><h2>Entrar no painel</h2><p class="mut">Use a palavra-passe do painel entregue com o site (inicial: admin123 — troque-a em Definições). Quem já entrou com a conta segura da proprietária entra direto.</p>'+
   '<label>Palavra-passe</label><input id="sa-pass" type="password" autocomplete="current-password">'+
   '<p class="del" id="sa-err"></p><button class="btn" id="sa-in">Entrar</button></div></div>';
  $("#sa-x").onclick=closeAdmin;
  $("#sa-in").onclick=function(){var v=$("#sa-pass").value;
    var ok=S.passHash?hash(v)===S.passHash:v==="admin123";
    if(!ok){$("#sa-err").textContent="Palavra-passe incorreta.";return}
    sessionStorage.setItem(SESS,"1");renderPanel()};
  $("#sa-pass").onkeydown=function(e){if(e.key==="Enter")$("#sa-in").click()};
}
var TABS=[["conteudo","Conteúdo"],["itens","Produtos / Serviços"],["categorias","Categorias"],["media","Imagens e vídeos"],["contactos","Contactos e taxas"],["botoes","Botões e links"],["pedidos","Pedidos e clientes"],["chat","Chat"],["definicoes","Definições"]];
function renderPanel(){
  panel.innerHTML='<div class="hd"><strong>Painel — '+esc(S.settings.nome||document.title.split("—")[0].trim())+'</strong><span><button class="btn2" id="sa-view">Ver site</button> <button class="btn2" id="sa-out">Sair</button></span></div>'+
   '<div class="tabs">'+TABS.map(function(t){return '<button data-tab="'+t[0]+'" class="'+(tab===t[0]?"on":"")+'">'+t[1]+"</button>"}).join("")+"</div>"+
   '<div class="bd"><p class="mut" id="sitidy-sync">'+esc(syncMsg)+'</p><div id="sa-body"></div></div>';
  $("#sa-view").onclick=closeAdmin;
  $("#sa-out").onclick=function(){sessionStorage.removeItem(SESS);closeAdmin()};
  $$(".tabs button",panel).forEach(function(b){b.onclick=function(){tab=b.dataset.tab;renderPanel()}});
  ({conteudo:tabConteudo,itens:tabItens,categorias:tabCategorias,media:tabMedia,contactos:tabContactos,botoes:tabBotoes,pedidos:tabPedidos,chat:tabChat,definicoes:tabDefinicoes}[tab]||tabConteudo)($("#sa-body"));
}
function textEls(){
  var out=[],seen={};
  $$("h1,h2,h3,h4,p,span,li,a,button,small,em,strong,label,div").forEach(function(el){
    if(el.closest("#sitidy-admin,.sheet,.modal,#chatBox,#drawer,#scrim,script,style"))return;
    var direct=[].slice.call(el.childNodes).filter(function(n){return n.nodeType===3}).map(function(n){return n.nodeValue.trim()}).join(" ").trim();
    if(!direct||direct.length<2)return;
    if(el.children.length&&el.tagName==="DIV"&&direct.length<3)return;
    var k=pathOf(el);if(seen[k])return;seen[k]=1;
    out.push({el:el,key:k,text:S.texts[k]!==undefined?S.texts[k]:el.textContent.trim()});
  });
  return out.slice(0,400);
}
function tabConteudo(body){
  var els=textEls();
  body.innerHTML='<p class="mut">Hero, títulos, descrições e textos de todas as secções. Edite e toque em Guardar — o site atualiza logo.</p>'+
   '<input id="sa-q" placeholder="Procurar texto…"><div id="sa-list" style="margin-top:12px"></div>'+
   '<button class="btn" id="sa-save">Guardar textos</button>';
  function draw(q){$("#sa-list").innerHTML=els.filter(function(x){return !q||x.text.toLowerCase().indexOf(q)>-1}).map(function(x,i){
    return '<div class="card"><label>'+esc(x.el.tagName.toLowerCase())+" · "+esc(x.text.slice(0,60))+'</label>'+
     (x.text.length>90?'<textarea rows="3" data-k="'+esc(x.key)+'">'+esc(x.text)+"</textarea>":'<input data-k="'+esc(x.key)+'" value="'+esc(x.text)+'">')+"</div>"}).join("")||'<p class="mut">Nada encontrado.</p>'}
  draw("");$("#sa-q").oninput=function(){draw(this.value.toLowerCase())};
  $("#sa-save").onclick=function(){$$("[data-k]",body).forEach(function(inp){var orig=els.filter(function(x){return x.key===inp.dataset.k})[0];
    if(inp.value.trim())S.texts[inp.dataset.k]=inp.value.trim()});
    save();applyAll();toastA("Textos guardados.");renderPanel()};
}
function tabItens(body){
  collectGroups();var items=allItems();
  body.innerHTML='<p class="mut">Produtos, serviços, aulas e planos: nome, preço (MT), descrição, categoria e foto por ficheiro. Pode adicionar e apagar.</p>'+
   items.map(function(x){var e=S.itemEdits[x.key]||{};
    return '<div class="card" data-item="'+esc(x.key)+'"><strong>'+esc(x.gr.kind)+"</strong>"+
     '<label>Nome</label><input class="f-name" value="'+esc(e.name||x.it[x.gr.name])+'">'+
     '<label>Preço (MT)</label><input class="f-price" type="number" min="0" value="'+esc(e.price!==undefined?e.price:(x.it[x.gr.price]||""))+'">'+
     '<label>Descrição</label><textarea class="f-desc" rows="2">'+esc(e.desc!==undefined?e.desc:(x.gr.desc?x.it[x.gr.desc]:"")||"")+"</textarea>"+
     '<label>Categoria</label><select class="f-cat">'+cats().map(function(c){return '<option '+(itemCat(x)===c?"selected":"")+">"+esc(c)+"</option>"}).join("")+"</select>"+
     '<label>Foto (ficheiro)</label><input class="f-img" type="file" accept="image/*,video/*">'+
     '<label><input type="checkbox" class="f-hidden" style="width:auto" '+(e.hidden?"checked":"")+"> Esconder no site</label>"+
     '<button class="btn2 del f-del">Apagar item</button></div>'}).join("")+
   '<div class="card"><h3>Adicionar novo</h3><label>Tipo</label><select id="n-kind">'+GROUPS.map(function(gr){return "<option>"+esc(gr.kind)+"</option>"}).join("")+"</select>"+
   '<label>Nome</label><input id="n-name"><label>Preço (MT)</label><input id="n-price" type="number" min="0">'+
   '<label>Descrição</label><textarea id="n-desc" rows="2"></textarea>'+
   '<label>Categoria</label><select id="n-cat">'+cats().map(function(c){return "<option>"+esc(c)+"</option>"}).join("")+"</select>"+
   '<label>Foto (ficheiro)</label><input id="n-img" type="file" accept="image/*">'+
   '<button class="btn" id="n-add">Adicionar item</button></div>'+
   '<button class="btn" id="sa-save">Guardar itens</button>';
  $$("[data-item]",body).forEach(function(card){var key=card.dataset.item;
    $(".f-del",card).onclick=function(){if(!confirm("Apagar este item do site?"))return;
      S.deletedItems.push(key);S.addedItems=S.addedItems.filter(function(a){return a.key!==key});delete S.itemEdits[key];
      save();location.reload()};
    $(".f-img",card).onchange=function(){readFile(this.files[0],function(url){S.itemEdits[key]=S.itemEdits[key]||{};S.itemEdits[key].img=url;save();applyAll();toastA("Foto atualizada.")})};
  });
  $("#n-add").onclick=function(){var name=$("#n-name").value.trim();if(!name)return toastA("Escreva o nome do item.");
    var a={key:"novo:"+Date.now(),id:"novo-"+Date.now(),kind:$("#n-kind").value,name:name,price:+$("#n-price").value||0,
      desc:$("#n-desc").value.trim(),cat:$("#n-cat").value,img:""};
    var f=$("#n-img").files[0];
    var done=function(){S.addedItems.push(a);save();applyAll();toastA("Item adicionado — já aparece no site.");renderPanel()};
    if(f)readFile(f,function(url){a.img=url;done()});else done()};
  $("#sa-save").onclick=function(){$$("[data-item]",body).forEach(function(card){var key=card.dataset.item;
      S.itemEdits[key]=Object.assign({},S.itemEdits[key],{name:$(".f-name",card).value.trim(),
        price:+$(".f-price",card).value||0,desc:$(".f-desc",card).value.trim(),
        cat:$(".f-cat",card).value,hidden:$(".f-hidden",card).checked})});
    save();applyAll();toastA("Itens guardados.");renderPanel()};
}
function tabCategorias(body){
  var cs=cats();
  body.innerHTML='<p class="mut">Adicione, renomeie ou apague categorias. A nova categoria aparece logo nos filtros do site; atribua-a aos itens em Produtos / Serviços.</p>'+
   cs.map(function(c,i){var n=allItems().filter(function(x){return itemCat(x)===c}).length;
    return '<div class="card row"><div style="flex:1"><input value="'+esc(c)+'" data-cat-i="'+i+'"><p class="mut">'+n+" item(ns)</p></div>"+
     '<button class="btn2 del" data-del="'+i+'">Apagar</button></div>'}).join("")+
   '<div class="card"><label>Nova categoria</label><input id="c-new" placeholder="Ex.: Promoções"><button class="btn" id="c-add">Adicionar categoria</button></div>'+
   '<button class="btn" id="sa-save">Guardar nomes</button>';
  $("#c-add").onclick=function(){var v=$("#c-new").value.trim();if(!v)return;
    if(cats().indexOf(v)>-1)return toastA("Essa categoria já existe.");
    S.cats.push(v);save();applyAll();toastA("Categoria «"+v+"» criada — já está nos filtros do site.");renderPanel()};
  $$("[data-del]",body).forEach(function(b){b.onclick=function(){var c=S.cats[+b.dataset.del];
    if(!confirm("Apagar a categoria «"+c+"»? Os itens ficam sem categoria."))return;
    S.cats.splice(+b.dataset.del,1);
    Object.keys(S.itemEdits).forEach(function(k){if(S.itemEdits[k].cat===c)S.itemEdits[k].cat="Sem categoria"});
    allItems().forEach(function(x){if(itemCat(x)===c){S.itemEdits[x.key]=S.itemEdits[x.key]||{};S.itemEdits[x.key].cat="Sem categoria"}});
    if(S.cats.indexOf("Sem categoria")<0)S.cats.push("Sem categoria");
    save();applyAll();renderPanel()}});
  $("#sa-save").onclick=function(){$$("[data-cat-i]",body).forEach(function(inp){var old=S.cats[+inp.dataset.catI],nv=inp.value.trim();
      if(nv&&nv!==old){S.cats[+inp.dataset.catI]=nv;
        Object.keys(S.itemEdits).forEach(function(k){if(S.itemEdits[k].cat===old)S.itemEdits[k].cat=nv});
        allItems().forEach(function(x){if(x.gr.cat&&x.it[x.gr.cat]===old){S.itemEdits[x.key]=S.itemEdits[x.key]||{};S.itemEdits[x.key].cat=nv}})}});
    save();applyAll();toastA("Categorias guardadas.");renderPanel()};
}
function readFile(file,cb){if(!file)return;
  if(file.type.indexOf("image/")===0){var img=new Image(),url=URL.createObjectURL(file);
    img.onload=function(){var max=1200,sc=Math.min(1,max/Math.max(img.width,img.height));
      var cv=document.createElement("canvas");cv.width=Math.round(img.width*sc);cv.height=Math.round(img.height*sc);
      cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);URL.revokeObjectURL(url);
      cb(cv.toDataURL("image/jpeg",0.82))};img.src=url;return}
  var r=new FileReader();r.onload=function(){cb(r.result)};r.readAsDataURL(file)}
function tabMedia(body){
  var els=$$("img,video").filter(function(el){return !el.closest("#sitidy-admin,.sheet,.modal")});
  body.innerHTML='<p class="mut">Troque qualquer imagem ou vídeo por ficheiro do telemóvel/computador (hero incluído). Nunca por link.</p>'+
   els.map(function(el,i){var k=pathOf(el);var src=S.media[k]||el.getAttribute("src")||el.currentSrc||"";
    return '<div class="card row">'+(el.tagName==="IMG"?'<img class="thumb" src="'+esc(src)+'">':'<span class="thumb" style="display:grid;place-items:center;background:#222;color:#fff;border-radius:10px">Vídeo</span>')+
     '<div style="flex:1"><label>'+(el.tagName==="IMG"?"Imagem":"Vídeo")+" "+(i+1)+'</label><input type="file" accept="image/*,video/*" data-media="'+esc(k)+'"></div></div>'}).join("");
  $$("[data-media]",body).forEach(function(inp){inp.onchange=function(){readFile(this.files[0],function(url){
    S.media[inp.dataset.media]=url;save();applyAll();toastA("Media atualizada.");renderPanel()})}});
}
function tabContactos(body){
  var st=S.settings;
  var F=[["nome","Nome da marca"],["morada","Morada"],["cidade","Cidade"],["telefone","Telefone"],["whatsapp","WhatsApp (com indicativo, ex.: 2588…)"],["email","E-mail"],["horario","Horários"],["taxa","Taxa de entrega / serviço (MT)"],["taxaNota","Nota da taxa"]];
  body.innerHTML='<p class="mut">Morada, cidade e contactos de exemplo trocam-se aqui. Logo por ficheiro.</p>'+
   '<div class="card"><label>Logo (ficheiro)</label><input type="file" id="ct-logo" accept="image/*">'+
   (st.logo?'<img class="thumb" src="'+esc(st.logo)+'">':"")+"</div>"+
   F.map(function(f){return '<label>'+f[1]+'</label><input id="ct-'+f[0]+'" value="'+esc(st[f[0]]||"")+'">'}).join("")+
   '<button class="btn" id="sa-save">Guardar contactos</button>'+
   '<p class="mut">Os textos de morada/cidade/horário também se editam em Conteúdo, onde aparecem no site. Telefone, WhatsApp e e-mail atualizam os links do site.</p>';
  $("#ct-logo").onchange=function(){readFile(this.files[0],function(url){S.settings.logo=url;save();applyAll();renderPanel()})};
  $("#sa-save").onclick=function(){F.forEach(function(f){S.settings[f[0]]=$("#ct-"+f[0]).value.trim()});
    save();applyAll();toastA("Contactos guardados.");renderPanel()};
}
function tabBotoes(body){
  var els=$$("a,button").filter(function(el){return !el.closest("#sitidy-admin,.sheet,.modal,#chatBox")&&el.textContent.trim()});
  body.innerHTML='<p class="mut">Texto e destino (link) de cada botão/menu. Botões que abrem janelas do site mantêm a função.</p>'+
   els.slice(0,120).map(function(el){var k=pathOf(el);var v=S.links[k]||{};
    return '<div class="card" data-link="'+esc(k)+'"><label>Texto</label><input class="l-text" value="'+esc(v.text||el.textContent.trim())+'">'+
     (el.tagName==="A"?'<label>Link</label><input class="l-href" value="'+esc(v.href||el.getAttribute("href")||"")+'">':'<p class="mut">Botão interno do site</p>')+"</div>"}).join("")+
   '<button class="btn" id="sa-save">Guardar botões</button>';
  $("#sa-save").onclick=function(){$$("[data-link]",body).forEach(function(card){var h=$(".l-href",card);
      S.links[card.dataset.link]={text:$(".l-text",card).value.trim(),href:h?h.value.trim():""}});
    save();applyAll();toastA("Botões guardados.");renderPanel()};
}
function scanStore(){
  var orders=[],chats=[],customers={};
  for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k===KEY)continue;
    var v;try{v=JSON.parse(localStorage.getItem(k))}catch(e){continue}
    var walk=function(x){if(Array.isArray(x)){x.forEach(walk);return}
      if(x&&typeof x==="object"){
        if(x.ref||x.order_number||x.code&&x.total!==undefined||x.servico||x.plano||x.aula)orders.push({storeKey:k,o:x});
        if(x.text&&(x.from||x.autor||x.sender))chats.push({storeKey:k,m:x});
        if(x.email&&x.name)customers[x.email]=x;
        Object.keys(x).forEach(function(kk){if(typeof x[kk]==="object")walk(x[kk])})}};
    if(/order|pedido|reserva|record|mensag|chat|user|cliente/i.test(k))walk(v);
  }
  return{orders:orders,chats:chats,customers:Object.keys(customers).map(function(e){return customers[e]})};
}
function tabPedidos(body){
  body.innerHTML='<p class="mut">A carregar pedidos, reservas e clientes…</p>';
  var local=scanStore();
  function draw(remoteOrders){
    var orders=local.orders.map(function(x){return x.o});
    (remoteOrders||[]).forEach(function(o){if(!orders.some(function(x){return (x.ref||x.code)===o.order_number}))orders.push({ref:o.order_number,name:o.customer_name,phone:o.customer_phone,total:o.total,status:o.status,items:o.items,date:o.created_at})});
    body.innerHTML='<h3>Pedidos e reservas ('+orders.length+")</h3>"+
     (orders.length?orders.map(function(o,i){return '<div class="card"><strong>'+esc(o.ref||o.code||o.servico||o.plano||o.aula||"Pedido")+"</strong> · "+esc(o.name||o.nome||"")+" "+esc(o.phone||o.telefone||"")+
       "<br>"+esc(o.date||o.data||"")+(o.total!==undefined?" · Total "+esc(o.total)+" MT":"")+
       "<br><span class='mut'>"+esc(JSON.stringify(o.items||o.note||o.nota||"").slice(0,220))+"</span>"+
       '<label>Estado</label><select data-status="'+i+'">'+["Pendente","Confirmado","Em preparação","Entregue","Cancelado"].map(function(s){return '<option '+((o.status||o.estado||"Pendente")===s?"selected":"")+">"+s+"</option>"}).join("")+"</select></div>"}).join("")
      :'<p class="mut">Sem pedidos ainda neste aparelho/base.</p>')+
     "<h3>Clientes ("+local.customers.length+")</h3>"+
     (local.customers.map(function(c){return '<div class="card">'+esc(c.name||c.nome||"")+" · "+esc(c.email||"")+" "+esc(c.phone||c.telefone||"")+"</div>"}).join("")||'<p class="mut">Sem clientes registados neste aparelho.</p>')+
     '<p class="mut">Pagamento online fica para depois (decisão da dona): pedidos ficam registados como pendentes, sem cobrança.</p>';
    $$("[data-status]",body).forEach(function(sel){sel.onchange=function(){var o=orders[+sel.dataset.status];
      o.status=sel.value;
      /* gravar de volta onde foi encontrado */
      local.orders.forEach(function(x){if(x.o===o){try{var arr=JSON.parse(localStorage.getItem(x.storeKey));
        var find=function(a){if(Array.isArray(a))return a.some(find);if(a&&typeof a==="object"){if(a===o||((a.ref||a.code)&&a.ref===o.ref)){a.status=sel.value;return true}return Object.keys(a).some(function(kk){return find(a[kk])})}return false};
        find(arr);localStorage.setItem(x.storeKey,JSON.stringify(arr))}catch(e){}}});
      if(typeof window.sbOrderStatus==="function"&&(o.ref||o.code))try{window.sbOrderStatus(o.ref||o.code,sel.value.toLowerCase())}catch(e){}
      toastA("Estado atualizado.")}});
  }
  draw([]);
  if(typeof window.sbAdminData==="function")window.sbAdminData().then(function(d){draw(d.orders||[])}).catch(function(){});
}
function tabChat(body){
  var local=scanStore();
  body.innerHTML="<h3>Conversas</h3><div id='sa-chat'><p class='mut'>A carregar…</p></div>"+
   '<label>Responder ao cliente</label><textarea id="ch-text" rows="3" placeholder="Escreva a resposta da loja…"></textarea>'+
   '<button class="btn" id="ch-send">Enviar resposta</button>'+
   '<p class="mut">A resposta fica guardada na conversa deste aparelho e, quando a base de dados aceita, também no chat do site.</p>';
  function draw(msgs){
    var all=msgs.concat(S.chatReplies.map(function(r){return{from:"loja",text:r.text,date:r.date}}));
    $("#sa-chat").innerHTML=all.length?all.slice(-60).map(function(m){
      return '<div class="card"><strong>'+esc(m.from||m.autor||m.sender||m.customer_name||"cliente")+"</strong> <span class='mut'>"+esc(m.date||m.created_at||"")+"</span><br>"+esc(m.text||m.message||m.mensagem||"")+"</div>"}).join("")
      :'<p class="mut">Sem mensagens ainda.</p>';
  }
  draw(local.chats.map(function(x){return x.m}));
  if(typeof window.sbAdminData==="function")window.sbAdminData().then(function(d){
    if(d.chat&&d.chat.length)draw(d.chat.map(function(m){return{from:m.sender||m.customer_name||"cliente",text:m.message||m.text,created_at:m.created_at}}));
  }).catch(function(){});
  $("#ch-send").onclick=function(){var t=$("#ch-text").value.trim();if(!t)return;
    var reply={from:"loja",autor:"loja",text:t,date:new Date().toISOString()};
    S.chatReplies.push(reply);
    /* juntar à conversa local existente, se houver */
    var done=false;
    for(var i=0;i<localStorage.length&&!done;i++){var k=localStorage.key(i);
      if(/chat|mensag/i.test(k)&&k!==KEY){try{var arr=JSON.parse(localStorage.getItem(k));
        if(Array.isArray(arr)){arr.push(reply);localStorage.setItem(k,JSON.stringify(arr));done=true}}catch(e){}}}
    ["sbChatReply","sbReplyChat","sbSendChat","sbChatSend"].forEach(function(fn){
      if(typeof window[fn]==="function")try{window[fn](t)}catch(e){}});
    save();toastA("Resposta guardada na conversa.");renderPanel()};
}
function tabDefinicoes(body){
  body.innerHTML='<div class="card"><h3>Palavra-passe do painel</h3><p class="mut">Troque a palavra-passe inicial (admin123) por uma sua.</p>'+
   '<label>Nova palavra-passe</label><input id="df-pass" type="password"><button class="btn" id="df-savepass">Trocar palavra-passe</button></div>'+
   '<div class="card"><h3>Cópia de segurança</h3><button class="btn2" id="df-export">Exportar definições (JSON)</button>'+
   '<label>Importar</label><input type="file" id="df-import" accept="application/json"></div>'+
   '<div class="card"><h3>Repor conteúdo original</h3><p class="mut">Apaga todas as edições do painel neste aparelho e volta ao site como foi entregue.</p>'+
   '<button class="btn2 del" id="df-reset">Repor original</button></div>'+
   '<p class="mut" id="sitidy-sync2">'+esc(syncMsg)+"</p>";
  $("#df-savepass").onclick=function(){var v=$("#df-pass").value;if(v.length<6)return toastA("Use pelo menos 6 caracteres.");
    S.passHash=hash(v);save();toastA("Palavra-passe trocada.")};
  $("#df-export").onclick=function(){var a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:"application/json"}));
    a.download=SLUG+"-admin.json";a.click()};
  $("#df-import").onchange=function(){var f=this.files[0];if(!f)return;var r=new FileReader();
    r.onload=function(){try{S=JSON.parse(r.result);save();applyAll();renderPanel();toastA("Definições importadas.")}catch(e){toastA("Ficheiro inválido.")}};r.readAsText(f)};
  $("#df-reset").onclick=function(){if(!confirm("Repor o conteúdo original? As edições do painel serão apagadas."))return;
    localStorage.removeItem(KEY);location.reload()};
}

/* ---------- ligar ao site ---------- */
window.openAdmin=openAdmin;window.renderAdmin=openAdmin;window.adminPanel=openAdmin;
window.adminIn=function(){openAdmin()};window.doAdmin=function(e){if(e)e.preventDefault();openAdmin();return false};
window.sitidyAdmin=openAdmin;
function boot(){
  collectGroups();cats();applyAll();loadRemote();
  /* link discreto no rodapé, se ainda não houver área da equipa */
  if(!/Área da equipa|área da proprietária/i.test(document.body.textContent)){
    var f=$("footer");if(f){var a=document.createElement("a");a.textContent="Admin";a.href="#admin";
      a.style.cssText="display:inline-block;margin:10px 0;opacity:.65;font-size:13px";f.appendChild(a)}}
  if(location.hash==="#admin")setTimeout(openAdmin,60);
  var t;new MutationObserver(function(){if(applying||(panel&&panel.style.display!=="none"))return;
    clearTimeout(t);t=setTimeout(applyAll,350)}).observe(document.body,{childList:true,subtree:true});
  window.addEventListener("hashchange",function(){if(location.hash==="#admin")openAdmin()});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){setTimeout(boot,80)});
else setTimeout(boot,80);
})();
