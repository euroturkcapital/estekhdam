// نسخه همگانی: اطلاعات در data.json با AES-256-GCM قفل است و فقط در مرورگر و با رمز باز می‌شود.
{
const B=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)), exact=s=>s.trim().replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)), loose=s=>exact(s).toLowerCase().replace(/[^a-z0-9]/g,'');
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v);return true}catch{return null}};
async function open(pass,box){
  for(const b of box.boxes)try{
    const base=await crypto.subtle.importKey('raw',new TextEncoder().encode((b.loose?loose:exact)(pass)),'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:B(b.salt),iterations:b.iter},base,{name:'AES-GCM',length:256},false,['decrypt']);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:B(b.iv)},key,B(b.data))));
  }catch(e){if(e.name!=='OperationError')throw e}
  return null;
}
function backend(d){
  const docs=new Map(Object.entries(d.docs)), mine=JSON.parse(store('panel-edits')||'{}'), subs=[];
  if(d.role==='admin')for(const k in mine)docs.set(k,mine[k]);
  const snap=p=>({id:p.split('/').pop(),exists:docs.has(p),data:()=>docs.get(p),metadata:{fromCache:false}}), fire=()=>subs.forEach(f=>f());
  const save=async(p,v)=>{mine[p]=v;if(!store('panel-edits',JSON.stringify(mine)))throw Error('storage');docs.set(p,v);setTimeout(fire)};
  const db={doc:p=>({set:v=>save(p,JSON.parse(JSON.stringify(v))),delete:async()=>{},onSnapshot:f=>{const g=()=>f(snap(p));subs.push(g);setTimeout(g)}}),
    collection:c=>{const q={limit:()=>q,onSnapshot:f=>{const g=()=>f({docs:[...docs.keys()].filter(k=>k.startsWith(c+'/')).map(snap),metadata:{fromCache:false}});subs.push(g);setTimeout(g)}};return q}};
  const downloads={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:/csv$/.test(filename)?'text/csv':'text/html'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}};
  return {db,downloads,user:{canEdit:async()=>d.role==='admin'}};
}
let done;const ready=new Promise(r=>done=r);
window.HOSTED=true;window.claude={use:async n=>(await ready)[n]??null};
const main=document.querySelector('#main');
main.innerHTML=`<section class="hero"><video class="film" autoplay muted loop playsinline poster="img/hero.webp" aria-hidden="true"><source src="img/hero.mp4" type="video/mp4"></video><div class="wrap"><form class="txt" id="gate"><h1>پنل استخدام</h1><p>برای دیدن متقاضی‌ها رمز را وارد کنید.</p><label for="pass" class="sr">رمز</label><input id="pass" type="password" autocomplete="current-password" required dir="ltr" placeholder="رمز"><label class="keep" for="keep"><input type="checkbox" id="keep">در این دستگاه یادش بماند</label><button class="btn hot">ورود</button><p id="bad" role="alert"></p></form></div></section>`;
const box=fetch('data.json').then(r=>{if(!r.ok)throw 0;return r.json()});box.catch(()=>{});
async function enter(pass,keep){
  const b=document.querySelector('#gate button'),bad=document.querySelector('#bad');b.disabled=true;b.textContent='در حال باز کردن…';bad.textContent='';
  try{const d=await open(pass,await box);if(d){if(keep)store('panel-pass',pass);done(backend(d));return}store('panel-pass',null);bad.textContent='رمز درست نیست.'}
  catch{bad.textContent='صفحه کامل باز نشد. اینترنت را چک کنید و دوباره بزنید.'}
  b.disabled=false;b.textContent='ورود';
}
document.querySelector('#gate').addEventListener('submit',e=>{e.preventDefault();enter(document.querySelector('#pass').value,document.querySelector('#keep').checked)});
const old=store('panel-pass');if(old)enter(old,false);
}
