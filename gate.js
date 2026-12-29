// نسخه همگانی: open.json بدون نام و اطلاعات شخصی است. بقیه در data.json با AES-256-GCM قفل است و فقط در مرورگر و با رمز باز می‌شود.
{
const B=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)), exact=s=>s.trim().replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)), loose=s=>exact(s).toLowerCase().replace(/[^a-z0-9]/g,'');
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v);return true}catch{return null}};
const get=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.json()});
async function open(pass,box){
  for(const b of box.boxes)try{
    const base=await crypto.subtle.importKey('raw',new TextEncoder().encode((b.loose?loose:exact)(pass)),'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:B(b.salt),iterations:b.iter},base,{name:'AES-GCM',length:256},false,['decrypt']);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:B(b.iv)},key,B(b.data))));
  }catch(e){if(e.name!=='OperationError')throw e}
  return null;
}
let docs=new Map(), role='open';const mine=JSON.parse(store('panel-edits')||'{}'), subs=[], fire=()=>subs.forEach(f=>f());
const snap=p=>({id:p.split('/').pop(),exists:docs.has(p),data:()=>docs.get(p),metadata:{fromCache:false}});
// visitors' own picks and teams stay in their browser, by public number only, and move over to the real records on unlock
let guest=JSON.parse(store('panel-open')||'{}');
const save=async(p,v)=>{docs.set(p,v);if(role==='employer')return;const m=role==='admin'?mine:guest;m[p]=v;if(!store(role==='admin'?'panel-edits':'panel-open',JSON.stringify(m)))throw Error('storage');setTimeout(fire)};
const caps={
  db:{doc:p=>({set:v=>save(p,JSON.parse(JSON.stringify(v))),delete:async()=>{},onSnapshot:f=>{const g=()=>f(snap(p));subs.push(g);setTimeout(g)}}),
    collection:c=>{const q={limit:()=>q,onSnapshot:f=>{const g=()=>f({docs:[...docs.keys()].filter(k=>k.startsWith(c+'/')).map(snap),metadata:{fromCache:false}});subs.push(g);setTimeout(g)}};return q}},
  downloads:{save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:/csv$/.test(filename)?'text/csv':'text/html'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}},
  user:{canEdit:async()=>true}};
let box=null;const first=get('open.json').then(d=>{docs=new Map(Object.entries({...d,...guest}))});
window.HOSTED=true;window.claude={use:async n=>{await first;return caps[n]??null}};
window.unlock=async(pass,keep)=>{
  box??=get('data.json');let d;try{d=await open(pass,await box)}catch(e){box=null;throw e}
  if(!d)return null;await first;if(keep)store('panel-pass',pass);role=d.role;const swap={};for(const [k,v] of Object.entries(d.docs))if(v.pid)swap[v.pid]=k.split('/')[1];
  docs=new Map(Object.entries(d.docs));
  if(role==='admin'){let any=false;for(const k in guest){const v=guest[k];
      if(k.startsWith('reviews/')){const r='reviews/'+swap[k.slice(8)];if(v.star&&!mine[r]?.star){mine[r]={...mine[r],star:true};any=true}}
      else if(k==='settings/teams'){const L=v.list.map(t=>({...t,slots:t.slots.map(x=>({...x,id:swap[x.id]||null}))})),old=mine[k]?.list||[],add=L.filter(t=>t.slots.some(x=>x.id)&&!old.some(o=>JSON.stringify(o.slots)===JSON.stringify(t.slots)));if(add.length){mine[k]={list:[...old,...add]};any=true}}}
    if(any)store('panel-edits',JSON.stringify(mine));guest={};store('panel-open',null);
    for(const k in mine)docs.set(k,mine[k])}
window.onUnlock(role,swap);fire();return role;
};
window.lockAgain=()=>{store('panel-pass',null);location.reload()};
const old=store('panel-pass');if(old)addEventListener('load',()=>window.unlock(old,false).then(r=>r||store('panel-pass',null)).catch(()=>{}));
}
