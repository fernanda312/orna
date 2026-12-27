const SB_URL='https://ebinlqzyeisityniwjwd.supabase.co';
const SB_KEY='sb_publishable_g-R4BDd6LBR1qf9T7-tVEQ_hHpawejQ';
const SITE='orna';
const ADMIN_EMAIL='rafaelcosta.884@outlook.com';
async function api(p,m,b,t,prefer){let r=await fetch(SB_URL+p,{method:m,headers:{apikey:SB_KEY,Authorization:'Bearer '+(t||SB_KEY),'Content-Type':'application/json',Prefer:prefer||'return=minimal'},body:b?JSON.stringify(b):undefined});let x=await r.text();let j=null;try{j=x?JSON.parse(x):null}catch(e){}if(!r.ok)throw new Error((j&&(j.message||j.msg||j.error_description||j.hint))||x||('HTTP '+r.status));return j;}
function sbToken(){return localStorage.getItem(SITE+'_token')||''}
function sbLogado(){var t=sbToken();if(!t)return false;try{var p=JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(p.exp&&p.exp*1000>Date.now())return true;}catch(e){}localStorage.removeItem(SITE+'_token');localStorage.removeItem(SITE+'_email');return false}
function sbGuardarSessao(r,email,name){if(r&&r.access_token){localStorage.setItem(SITE+'_token',r.access_token);localStorage.setItem(SITE+'_email',(r.user&&r.user.email)||email);if(name)localStorage.setItem(SITE+'_name',name);return true}return false}
async function sbAuth(create,email,pass,name){
  let r=await api('/auth/v1/'+(create?'signup':'token?grant_type=password'),'POST',create?{email:email,password:pass,data:{name:name||''}}:{email:email,password:pass});
  if(sbGuardarSessao(r,email,name))return{session:true};
  return{session:false};}
function sbSair(){localStorage.removeItem(SITE+'_token');localStorage.removeItem(SITE+'_email');localStorage.removeItem(SITE+'_name');}
function sbNum(p){let d=new Date();return p+'-'+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')+'-'+Math.random().toString(36).slice(2,6).toUpperCase();}
async function sbCustomer(name,email,phone,address){try{await api('/rest/v1/rpc/upsert_site_customer','POST',{p_site:SITE,p_name:name||'',p_email:email||'',p_phone:phone||'',p_address:address||'Maputo'},sbToken());}catch(e){}}
async function sbSaveOrder(ref,items,name,phone,email,total,pay,notes,address){
  await api('/rest/v1/site_orders','POST',{site:SITE,order_number:ref,customer_name:name,phone:phone,email:email||'',address:address||'Maputo',payment_method:pay||'M-Pesa',items:items,subtotal:total,total:total,status:'pendente',notes:notes||''},sbToken());
  try{await api('/rest/v1/site_payments','POST',{site:SITE,order_number:ref,provider:pay||'M-Pesa',phone:phone,amount:total,status:'pendente'},sbToken());}catch(e){}
  await sbCustomer(name,email,phone,address);return ref;}
async function sbOrders(email){return await api('/rest/v1/site_orders?site=eq.'+SITE+'&email=eq.'+encodeURIComponent(email)+'&order=created_at.desc&limit=50','GET',null,sbToken());}
function sbConv(){let c=localStorage.getItem(SITE+'_conv');if(!/^[0-9a-f-]{36}$/.test(c||'')){c=crypto.randomUUID();localStorage.setItem(SITE+'_conv',c);}return c;}
async function sbChatSend(text,email){await api('/rest/v1/site_chat_messages','POST',{site:SITE,conversation_id:sbConv(),sender:'cliente',message:(email||'Cliente')+': '+text},sbToken());}
async function sbChatLoad(){return await api('/rest/v1/rpc/get_site_chat_messages','POST',{p_site:SITE,p_conversation:sbConv()},sbToken());}
async function sbAdminData(){
  let o=await api('/rest/v1/site_orders?site=eq.'+SITE+'&order=created_at.desc&limit=50','GET',null,sbToken());
  let c=[];try{c=await api('/rest/v1/site_chat_messages?site=eq.'+SITE+'&order=created_at.desc&limit=50','GET',null,sbToken());}catch(e){}
  return{orders:o||[],chat:c||[]};}
async function sbOrderStatus(ref,status){await api('/rest/v1/site_orders?site=eq.'+SITE+'&order_number=eq.'+encodeURIComponent(ref),'PATCH',{status:status},sbToken(),'return=minimal');}
