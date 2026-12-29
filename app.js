{
const FOLDER='', DRIVE='Google Drive';
const STAGES=['جدید','در حال بررسی','تماس گرفته شد','مصاحبه','پیشنهاد کار','استخدام شد','رد شد'];
const EXP=[['زیر ۱ سال',0,1],['۱ تا ۳',1,3],['۳ تا ۶',3,6],['۶ تا ۱۰',6,10],['۱۰ به بالا',10,99]];
const AGES=[['زیر ۲۵',0,24],['۲۵ تا ۲۹',25,29],['۳۰ تا ۳۴',30,34],['۳۵ تا ۳۹',35,39],['۴۰ به بالا',40,99]];
const OFFICE=/^(Microsoft|Google|Notepad|Trello|ACDSee|Visual Basic|Tableau|AI |C#|C\+\+|PHP|Git|Java)/;
const W0={work:30,exp:25,soft:20,ai:15,price:10}, WN={work:'نمونه‌کار',exp:'سابقه کار',soft:'نرم‌افزار',ai:'هوش مصنوعی',price:'حقوق کمتر'};
const F0={q:'',gender:'',a1:'',a2:'',e1:'',e2:'',s2:'',field:[],city:'',work:'',tool:'',stage:'',star:false,sort:'score'};
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], main=$('#main');
const fa=v=>String(v??'').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]), nf=v=>fa(v).replace('.','٫');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const F=v=>esc(fa(v)), key=v=>String(v??'').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c]+/g,'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).toLowerCase();
const digits=v=>v===''||v==null?'':String(v).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^\d.]/g,'');
const FA={بلندر:'Blender',فتوشاپ:'Photoshop',افترافکت:'After Effects',پریمیر:'Premiere',ایلوستریتور:'Illustrator',داوینچی:'DaVinci',فیگما:'Figma',مایا:'Maya',پایتون:'Python',وردپرس:'WordPress',ایندیزاین:'InDesign',سینمافوردی:'Cinema 4D'};
let db=null, ready=false, cands=new Map(), revs=new Map(), W={...W0}, f={...F0}, cmp=new Set(), openId=null;

/* data */
const people=()=>[...cands.values()].map(c=>{const r=revs.get(c.id)||{};return {...c,...(r.over||{}),stage:r.stage||STAGES[0],star:!!r.star,rating:r.rating||0,memo:r.memo||''}});
const one=id=>people().find(p=>p.id===id);
const isAI=p=>p.field==='ویدیو با هوش مصنوعی'||(p.soft||[]).some(s=>/^Generative/.test(s[0]))?1:/هوش مصنوعی|Kling|ComfyUI|Midjourney|\bAI\b/i.test([p.head,p.about,p.skills,p.note].join(' '))?.6:0;
function parts(p){
  const tools=(p.soft||[]).filter(s=>!OFFICE.test(s[0])).reduce((a,s)=>a+s[1],0);
  return {work:p.rating?p.rating/5:Math.min((p.links||[]).length,5)/10, exp:Math.min(p.exp||0,10)/10, soft:Math.min(tools,15)/15, ai:isAI(p), price:p.smin?Math.max(0,1-(p.smin-10)/90):.5};
}
function score(p){const s=parts(p),t=Object.values(W).reduce((a,b)=>a+b,0)||1;return Math.round(Object.keys(W).reduce((a,k)=>a+W[k]*s[k],0)/t*100)}
const queue=new Map();
async function write(path,data){
  const q=queue.get(path);if(q){q.next=data;return}
  const e={next:data};queue.set(path,e);
  try{while(e.next){const d=e.next;e.next=null;await db.doc(path).set(d)}}
  catch(x){notice('این تغییر ذخیره نشد. اینترنت را چک کن و دوباره بزن.')}
  finally{queue.delete(path)}
}
function save(id,patch,label){
  if(!ready){notice('اطلاعات هنوز کامل باز نشده؛ چند ثانیه بعد دوباره بزن.');return false}
  const old=revs.get(id)||{}, now={...old,...patch};
  revs.set(id,now);write('reviews/'+id,now);
  if(label)toast(label,()=>{revs.set(id,old);write('reviews/'+id,old);draw();if(openId===id)profile(id)});
  return true;
}
const kinds=u=>/instagram/.test(u)?'اینستاگرام':/drive\.google/.test(u)?'گوگل درایو':/youtu/.test(u)?'یوتیوب':/aparat|filimo/.test(u)?'آپارات':/t\.me|eitaa/.test(u)?'تلگرام':/dropbox|picofile|mega\.nz|uupload/.test(u)?'فایل':'سایت شخصی';
const town=p=>(p.city||'').replace(/\s*\(.*/,'')||'نامشخص';
function match(p){
  const g=(v,a,b)=>(a===''||(v??-1)>=+a)&&(b===''||(v??999)<=+b), q=key(f.q),q2=FA[q]?key(FA[q]):q;
  const hay=q&&key([p.name,p.field,p.head,p.note,p.skills,p.about,p.city,p.memo,(p.soft||[]).map(s=>s[0]).join(' '),(p.jobs||[]).map(j=>j.t+j.c).join(' ')].join(' '));
  return (!q||hay.includes(q)||hay.includes(q2))
   &&(!f.gender||p.gender===f.gender)&&g(p.age,f.a1,f.a2)&&g(p.exp??0,f.e1,f.e2)&&(f.s2===''||(p.smin??0)<=+f.s2)
   &&(!f.field.length||f.field.includes(p.field))&&(!f.city||town(p)===f.city)
   &&(!f.work||(f.work==='دیده شده'?p.rating>0:f.work==='دیده نشده'?!p.rating:(p.links||[]).some(u=>kinds(u)===f.work)))
   &&(!f.tool||(p.soft||[]).some(s=>s[0]===f.tool))&&(!f.stage||p.stage===f.stage)&&(!f.star||p.star);
}
const sorts={score:['امتیاز',(a,b)=>score(b)-score(a)],exp:['بیشترین سابقه',(a,b)=>(b.exp||0)-(a.exp||0)],price:['کمترین حقوق',(a,b)=>(a.smin??999)-(b.smin??999)],young:['سن از کم به زیاد',(a,b)=>(a.age||99)-(b.age||99)],name:['نام',(a,b)=>a.name.localeCompare(b.name,'fa')]};
const money=p=>p.smin?`${fa(p.smin)} تا ${fa(p.smax)}`:'نگفته';
const exps=p=>p.exp?nf(p.exp)+' سال':'ثبت نشده';
const median=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);const m=a.length>>1;return a.length?(a.length%2?a[m]:(a[m-1]+a[m])/2):0};

/* small UI */
let tt;const T=$('#toast');function toast(m,undo){const t=T;t.replaceChildren(m);if(undo){const b=document.createElement('button');b.textContent='برگردان';b.onclick=()=>{undo();t.hidden=true};t.append(b)}
  const d=$('dialog[open]');(d||document.body).append(t);t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,6000)}
function notice(m){const n=$('#notice');n.textContent=m||'';n.hidden=!m}
const opts=(a,v,first)=>(first?`<option value="">${first}</option>`:'')+a.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('');
const stageSel=p=>`<select data-stage="${esc(p.id)}" aria-label="مرحله ${esc(p.name)}">${opts(STAGES,p.stage)}</select>`;
const starBtn=p=>`<button type="button" class="starb" data-star="${esc(p.id)}" aria-pressed="${p.star}">${p.star?'منتخب':'انتخاب'}</button>`;

/* views */
const LOOK={'ویدیو با هوش مصنوعی':['ai','#ffa6b4','#2a0711'],'موشن و تدوین':['motion','#ffb648','#2a0711'],'تدوین و فیلم‌برداری':['film','#0c6f6d','#fff'],'موشن و گرافیک':['mgraph','#8d0f3f','#fff'],'انیمیشن و سه‌بعدی':['anim','#4a1a66','#fff'],'گرافیک و تصویرسازی':['graphic','#ffe0c7','#2a0711'],'محتوا و سوشال':['social','#ff6a45','#2a0711'],'برنامه‌نویسی':['code','#35bdae','#2a0711']};
const look=n=>LOOK[n]||LOOK['موشن و تدوین'], paint=n=>`style="--c:${look(n)[1]};--t:${look(n)[2]}"`;
const calmQ=matchMedia('(prefers-reduced-motion:reduce)');let calm=calmQ.matches;
const pic=(n,live)=>`<img src="img/${look(n)[0]}-s.webp" alt="" data-${live?'up':'live'}="${look(n)[0]}">`;
const got=new Map(), upgrade=()=>{if(calm)return;for(const i of $$('img[data-up]')){const k=i.dataset.up;if(!got.has(k))got.set(k,new Promise(ok=>{const q=new Image();q.onload=()=>ok(true);q.onerror=()=>ok(false);q.src=`img/${k}.webp`}));got.get(k).then(y=>{if(y&&!calm&&i.isConnected&&i.src.endsWith('-s.webp'))i.src=`img/${k}.webp`})}};
const upObs=new MutationObserver(upgrade);upObs.observe(document.body,{childList:true,subtree:true});
const ring=v=>`<span class="ring" title="امتیاز از ۱۰۰"><svg viewBox="0 0 62 62" aria-hidden="true"><circle cx="31" cy="31" r="28"/><circle cx="31" cy="31" r="28" style="--v:${v/100*176}"/></svg>${fa(v)}</span>`;
const alive=P=>P.filter(p=>p.stage!=='رد شد').sort(sorts.score[1]);
const heroVid=()=>`<video class="film" ${calm?'':'autoplay'} muted loop playsinline poster="img/hero.webp" aria-hidden="true"><source src="img/hero.mp4" type="video/mp4"></video>`;
const words=t=>t.split(' ').map((w,i)=>`<span><i style="--i:${i}">${w}</i></span>`).join(' ');
const stillB=()=>`<button type="button" class="still" id="still" aria-pressed="${calm}">${calm?'پخش حرکت':'توقف حرکت'}</button>`;
const podium=L=>`<div class="podium">${L.slice(0,3).map((p,i)=>`<button type="button" class="pod p${i}" data-open="${esc(p.id)}" ${paint(p.field)}><span class="top"><span><h3>${esc(p.name)}</h3><span class="sm">${esc(p.field)}<br>${exps(p)} سابقه</span></span>${ring(score(p))}</span><span class="place">${fa(i+1)}</span>${pic(p.field,true)}</button>`).join('')}</div>`;
function dashboard(){
  const P=people(), fields=FIELDS.map(n=>[n,P.filter(p=>p.field===n)]).filter(x=>x[1].length).sort((a,b)=>b[1].length-a[1].length), n=fields.length;
  const wide=i=>i<2||(n%4===0&&i>=n-2)?' w':'', W2=P.filter(p=>p.gender==='زن').length, M2=P.filter(p=>p.gender==='مرد').length;
  const colm=(rows,attr)=>{const m=Math.max(1,...rows.map(r=>r[1]));return `<div class="colsch">${rows.map(([l,v,k])=>`<button type="button" ${attr}="${k}" style="--h:${v/m*76}%"><b>${fa(v)}</b><i></i>${l}</button>`).join('')}</div>`}, C=cities(P).slice(0,5), cm=C[0]?.[1]||1;
  const strip=fields.map(([f])=>`<span ${paint(f)}>${esc(f)}</span>`).join('').replaceAll('style="','style="background:var(--c);color:var(--t);');
  main.innerHTML=`<section class="hero">${heroVid()}<div class="wrap"><div class="txt"><h1>${words(`${fa(P.length)} متقاضی خلاق در یک صحنه`)}</h1><p>از تدوین و موشن تا انیمیشن و ویدیوی هوش مصنوعی. همه دسته‌بندی شده‌اند و بهترین‌ها جلوتر ایستاده‌اند.</p>
  <div class="row"><a class="btn hot" href="#top">دیدن برترین‌ها</a><a class="btn light" href="#people">همه متقاضیان</a></div></div></div>${stillB()}</section>
  <div class="strip" aria-hidden="true"><div>${strip.repeat(4)}</div></div>
  <section class="wrap sec"><div class="head"><h2>شاخه‌های کاری</h2><p class="dim">روی هر شاخه بزن تا آدم‌هایش را ببینی.</p></div><div class="tiles rise">${fields.map(([f,L],i)=>`<button type="button" class="tile${wide(i)}" data-field="${esc(f)}" ${paint(f)}><b>${esc(f)}</b><small>میانه سابقه ${nf(median(L.map(p=>p.exp)))} سال</small><span class="n">${fa(L.length)}</span>${pic(f,true)}</button>`).join('')}</div></section>
  <section class="wrap" style="padding-bottom:clamp(36px,5vw,76px)"><div class="head"><h2>سه امتیاز بالا</h2><a class="btn" href="#top">کل رتبه‌بندی و معیارها</a></div>${podium(alive(P))}</section>
  <section class="red"><div class="wrap sec cols"><div><h2>زن و مرد</h2><div class="split"><button type="button" data-gen="زن" style="--n:${W2}">زن<span>${fa(W2)}</span></button><button type="button" data-gen="مرد" style="--n:${M2}">مرد<span>${fa(M2)}</span></button></div></div>
  <div><h2>شهر</h2><div class="hbars">${C.map(c=>`<button type="button" data-city="${esc(c[0])}"><span>${esc(c[0])}</span><i style="width:${c[1]/cm*100}%"></i><span>${fa(c[1])}</span></button>`).join('')}</div></div>
  <div><h2>سن</h2>${colm(AGES.map((a,i)=>[a[0],P.filter(p=>p.age>=a[1]&&p.age<=a[2]).length,i]),'data-age')}</div>
  <div><h2>سابقه کار (سال)</h2>${colm(EXP.map((a,i)=>[a[0].replace(' سال',''),P.filter(p=>(p.exp||0)>=a[1]&&(p.exp||0)<a[2]).length,i]),'data-exp')}</div></div></section>
  <section class="wrap sec"><div class="call"><div><h2>نمایش به کارفرما</h2><p>یک صفحه مرتب از نفرات منتخب با سابقه و لینک نمونه‌کار. شماره تماس، ایمیل و فایل رزومه در آن نیست.</p><a class="btn" href="#employer">باز کردن نمای کارفرما</a></div><img src="img/film-s.webp" data-up="film" alt=""></div></section>${foot()}`;
}
const foot=()=>`<footer><div class="wrap"><span>پنل استخدام</span><span>امتیازها از متن رزومه و ستاره نمونه‌کارها حساب می‌شوند. سن و جنسیت در آن اثری ندارند.</span></div></footer>`;
const cities=P=>Object.entries(P.reduce((a,p)=>(a[town(p)]=(a[town(p)]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]);
const chip=(n,v,cur)=>`<button type="button" data-set="${n}" data-v="${esc(v)}" ${n==='field'?paint(v):''} aria-pressed="${Array.isArray(cur)?cur.includes(v):cur===v}">${esc(v||'همه')}</button>`;
function peopleView(){
  const P=people(), tools=[...new Set(P.flatMap(p=>(p.soft||[]).map(s=>s[0])))].sort(), works=[...new Set(P.flatMap(p=>(p.links||[]).map(kinds)))];
  const inp=(k,l)=>`<label for="f-${k}">${l}<input id="f-${k}" data-f="${k}" inputmode="numeric" value="${F(f[k])}"></label>`;
  main.innerHTML=`<div class="wrap people"><details class="filters"${innerWidth>900?' open':''}><summary>فیلترها</summary>
  <fieldset style="border:0"><legend>جستجو</legend><input id="f-q" data-f="q" type="search" placeholder="نام، مهارت، شرکت…" aria-label="جستجو" value="${esc(f.q)}"></fieldset>
  <fieldset><legend>جنسیت</legend><div class="chips">${['','زن','مرد'].map(v=>chip('gender',v,f.gender)).join('')}</div></fieldset>
  <fieldset><legend>رنج سنی</legend><div class="two">${inp('a1','از')}${inp('a2','تا')}</div></fieldset>
  <fieldset><legend>سابقه کار (سال)</legend><div class="two">${inp('e1','از')}${inp('e2','تا')}</div></fieldset>
  <fieldset><legend>شاخه کاری</legend><div class="chips">${FIELDS.map(v=>chip('field',v,f.field)).join('')}</div></fieldset>
  <fieldset><legend>نمونه‌کار</legend><select id="f-work" data-f="work" aria-label="نمونه‌کار">${opts(['دیده نشده','دیده شده',...works],f.work,'همه')}</select></fieldset>
  <fieldset><legend>حقوق تا (میلیون تومان)</legend><input id="f-s2" data-f="s2" aria-label="سقف حقوق" inputmode="numeric" placeholder="مثلاً ۴۵" value="${F(f.s2)}"></fieldset>
  <fieldset><legend>شهر</legend><select id="f-city" data-f="city" aria-label="شهر">${opts(cities(P).map(c=>c[0]),f.city,'همه شهرها')}</select></fieldset>
  <fieldset><legend>نرم‌افزار</legend><select id="f-tool" data-f="tool" aria-label="نرم‌افزار">${opts(tools,f.tool,'همه')}</select></fieldset>
  <fieldset><legend>مرحله</legend><select id="f-stage" data-f="stage" aria-label="مرحله">${opts(STAGES,f.stage,'همه مراحل')}</select></fieldset>
  <fieldset><div class="chips"><button type="button" id="onlystar" aria-pressed="${f.star}">فقط منتخب‌ها</button><button type="button" data-clear>پاک کردن فیلترها</button></div></fieldset></details>
  <div><div class="tools"><h1 id="count"></h1><select id="f-sort" data-f="sort" aria-label="ترتیب">${Object.entries(sorts).map(([k,v])=>`<option value="${k}"${k===f.sort?' selected':''}>${v[0]}</option>`).join('')}</select><button type="button" id="csv" hidden>خروجی اکسل</button></div><div id="list"></div></div></div>`;
  list();if(dl)$('#csv').hidden=false;
}
function list(){
  const L=people().filter(match).sort(sorts[f.sort][1]);
  $('#count').textContent=fa(L.length)+' نفر';
  $('#list').innerHTML=L.length?`<div class="cards">${L.map(p=>`<article class="card${p.star?' star':''}"><button type="button" class="open" data-open="${esc(p.id)}">
  <div class="cap" ${paint(p.field)}><b>${esc(p.field)}${p.auto?' (حدس خودکار)':''}</b>${ring(score(p))}${pic(p.field)}</div>
  <div class="in"><h3>${esc(p.name)}</h3><p class="dim sm">${F([p.gender,p.age&&p.age+' ساله',p.city].filter(Boolean).join('، '))}</p>
  <div class="facts"><div><b>${p.exp?nf(p.exp):'–'}</b><span>سال سابقه</span></div><div><b>${money(p)}</b><span>م تومان</span></div><div><b>${p.rating?fa(p.rating)+' از ۵':fa((p.links||[]).length)}</b><span>${p.rating?'ستاره':'نمونه‌کار'}</span></div></div>
  <p class="sm">${F(p.note||p.head)}</p></div></button>
  <div class="foot">${stageSel(p)}${starBtn(p)}<label><input type="checkbox" data-cmp="${esc(p.id)}"${cmp.has(p.id)?' checked':''}>مقایسه</label></div></article>`).join('')}</div>`
  :`<div class="empty"><img src="img/graphic-s.webp" alt="" width="150"><h3>کسی با این فیلترها پیدا نشد</h3><button type="button" class="hot" data-clear>پاک کردن فیلترها</button></div>`;
}
let topField='';
function topView(){
  main.innerHTML=`<div class="wrap sec"><div class="tools"><h1>برترین‌ها</h1><select id="topfield" aria-label="شاخه">${opts(FIELDS,topField,'همه شاخه‌ها')}</select><button type="button" id="star5" class="hot">۵ نفر اول را منتخب کن</button></div>
  <div id="pod"></div>
  <h2 style="margin-top:34px">چه چیزی مهم‌تر است؟</h2><div class="weights">${Object.keys(W0).map(k=>`<label for="w-${k}">${WN[k]} <span id="wv-${k}">${fa(W[k])}</span><input type="range" id="w-${k}" data-w="${k}" min="0" max="50" step="5" value="${W[k]}"></label>`).join('')}</div>
  <p class="dim sm" style="margin-bottom:22px">با کشیدن هر نوار، رتبه‌ها همان لحظه جابه‌جا می‌شوند. تا وقتی نمونه‌کار کسی ستاره نگرفته، فقط تعداد لینک‌هایش حساب می‌شود و حداکثر نصف امتیاز این بخش را می‌گیرد.</p><ol class="tops" id="tops"></ol></div>${foot()}`;tops();
}
const topList=()=>alive(people()).filter(p=>!topField||p.field===topField);
let podKey='';
function tops(){
  const L=topList(), o=$('#tops'), was=new Map([...o.children].map(l=>[l.dataset.id,l.getBoundingClientRect().top])), k=L.slice(0,3).map(p=>p.id+score(p)).join();
  if(k!==podKey||!$('#pod').firstChild){podKey=k;$('#pod').innerHTML=podium(L)}
  o.innerHTML=L.slice(0,15).map((p,i)=>{const s=parts(p);return `<li data-id="${esc(p.id)}"><span class="n">${fa(i+1)}</span><span class="badge" ${paint(p.field)}>${pic(p.field)}</span><button type="button" class="open" data-open="${esc(p.id)}"><h3>${esc(p.name)} <span class="pts">${fa(score(p))}</span></h3><p class="sm">${F([p.field,exps(p),p.city,money(p)+' م تومان'].join('، '))}</p><p class="dim sm">${F(p.note||p.head)}</p></button>
  <div class="parts">${Object.keys(W0).map(k=>`<div><span>${WN[k]}</span><span class="meter"><i style="width:${s[k]*100}%"></i></span></div>`).join('')}</div>${starBtn(p)}</li>`}).join('');
  if(!calm)for(const l of o.children){const a=was.get(l.dataset.id),d=a==null?60:a-l.getBoundingClientRect().top;if(was.size&&d)l.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:550,easing:'cubic-bezier(.2,.9,.25,1)'})}
}
function stagesView(){
  const P=people();
  main.innerHTML=`<div class="wrap sec"><h1>مراحل استخدام</h1><p class="dim">کارت‌ها را بکش، یا مرحله را از منوی هر کارت عوض کن.</p><div class="kan">${STAGES.map(s=>{const L=P.filter(p=>p.stage===s).sort((a,b)=>b.star-a.star||score(b)-score(a));return `<section class="lane" data-lane="${s}"><h2>${s}<span>${fa(L.length)}</span></h2>${L.map(p=>`<div class="tick" draggable="true" data-drag="${esc(p.id)}" ${paint(p.field)}><button type="button" class="open" data-open="${esc(p.id)}"><b>${esc(p.name)}</b>${p.star?'<span class="st">منتخب</span>':''}<span class="dim sm">${esc(p.field)}، امتیاز ${fa(score(p))}</span></button>${stageSel(p)}</div>`).join('')}</section>`}).join('')}</div></div>`;
}

/* employer view: only these fields ever leave the private records */
const scrub=s=>String(s||'').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'').replace(/(?:\+?98|0)?9\d{2}[\s-]?\d{3}[\s-]?\d{4}/g,'').replace(/(?:https?:\/\/|www\.)\S+/g,'').replace(/(^|\s)@\w+/g,'$1').trim();
const pub=(p,i)=>({order:i,name:p.name,field:p.field,exp:p.exp||null,smin:p.smin||null,smax:p.smax||null,city:town(p),head:scrub(p.head),about:scrub(p.about),score:score(p),rating:p.rating||0,soft:(p.soft||[]).filter(s=>!OFFICE.test(s[0])),jobs:(p.jobs||[]).slice(0,3).map(j=>({t:scrub(j.t),c:scrub(j.c),d:j.d||''})),
  links:(p.links||[]).filter(u=>/^https?:\/\//.test(u)&&!/t\.me|telegram|wa\.me|whatsapp|eitaa|linkedin|mailto|tel:/i.test(u)&&!/09\d{9}|@[\w-]+\.\w/.test(decodeURIComponent(u.replace(/%(?![\da-f]{2})/gi,''))))});
const chosen=()=>{const A=alive(people()),S=A.filter(p=>p.star);return (S.length?S:A.slice(0,10)).map(pub)};
let shows=null, admin=true;
const act=p=>{const c={};return `<article class="act" ${paint(p.field)}><div class="pic">${pic(p.field,true)}${ring(+p.score||0)}</div><div class="body"><div><h2>${esc(p.name)}</h2><p class="dim">${F(p.head||p.field)}</p></div>
  <div class="facts"><div><b>${p.exp?nf(p.exp)+' سال':'–'}</b><span>سابقه</span></div><div><b>${esc(p.field)}</b><span>شاخه</span></div><div><b>${money(p)}</b><span>م تومان</span></div><div><b>${esc(p.city)}</b><span>شهر</span></div></div>
  ${p.about?`<p>${F(p.about)}</p>`:''}${(p.jobs||[]).length?`<p class="sm"><span class="dim">سابقه:</span> ${p.jobs.map(j=>F([j.t,j.c].filter(Boolean).join('، '))).join(' | ')}</p>`:''}
  <div class="tags">${(p.soft||[]).sort((a,b)=>b[1]-a[1]).slice(0,8).map(s=>`<span><bdi>${esc(s[0])}</bdi></span>`).join('')}</div>
  <div class="links">${(p.links||[]).filter(safe).map(u=>{const k=kinds(u);c[k]=(c[k]||0)+1;return `<a class="btn light" target="_blank" rel="noopener noreferrer" href="${esc(u)}">نمونه‌کار: ${k} ${fa(c[k])}</a>`}).join('')||'<span class="dim sm">لینک نمونه‌کار در صورت درخواست فرستاده می‌شود.</span>'}</div></div></article>`};
const showHTML=L=>`<div class="showhead"><h1>${fa(L.length)} نفر منتخب برای شما</h1><p class="dim">به ترتیب امتیاز. عدد دایره از ۱۰۰ است و از سابقه، نرم‌افزار، نمونه‌کار و حقوق درخواستی به دست آمده است.</p></div><div class="show">${L.map(act).join('')}</div>`;
function employerView(){
  const L=admin?chosen():[...(shows||[])].sort((a,b)=>a.order-b.order), strip=o=>JSON.stringify(Object.keys(o).filter(k=>k!=='id').sort().map(k=>[k,o[k]]));
  const same=admin&&shows&&shows.length===L.length&&L.every(p=>shows.some(s=>strip(s)===strip(p)));
  const n=people().filter(p=>p.star).length;
  main.innerHTML=(admin?'':`<section class="hero">${heroVid()}<div class="wrap"><div class="txt"><h1>${words('معرفی نفرات منتخب')}</h1><p>سابقه، مهارت و نمونه‌کار هر نفر را اینجا ببینید.</p></div></div>${stillB()}</section>`)+`<div class="wrap">${admin?`<div class="manage"><h3>این بخش را فقط تو می‌بینی</h3><p class="sm">${n?`${fa(n)} نفری که «انتخاب» کرده‌ای اینجا هستند.`:'هنوز کسی را «انتخاب» نکرده‌ای، برای همین ۱۰ امتیاز اول اینجا هستند.'} کارفرما شماره، ایمیل، سن، یادداشت‌ها و فایل رزومه را نمی‌بیند. ${window.HOSTED?'برای فرستادن همین فهرست، فایلش را دانلود کن.':same?'نسخه کارفرما به‌روز است.':'<b>نسخه‌ای که کارفرما می‌بیند با این فهرست فرق دارد.</b>'}</p><div class="row">${window.HOSTED?'':`<button type="button" class="hot" id="pubshow"${same?' disabled':''}>به‌روز کردن نسخه کارفرما</button>`}<button type="button" id="filex"${dl?'':' hidden'}>دانلود فایل برای فرستادن</button></div></div>`:''}<div style="padding-block:20px 70px">${L.length?showHTML(L):'<div class="empty"><img src="img/film-s.webp" alt="" width="160"><h2>هنوز کسی معرفی نشده</h2></div>'}</div></div>${foot()}`;
}
async function publishShow(b){
  b.disabled=true;const L=alive(people()),S=L.filter(p=>p.star),P=(S.length?S:L.slice(0,10));
  try{for(const [i,p] of P.entries())await db.doc('showcase/'+p.id).set(pub(p,i));
    for(const s of shows||[])if(!P.some(p=>p.id===s.id))await db.doc('showcase/'+s.id).delete();toast('نسخه کارفرما به‌روز شد')}
  catch{notice('نسخه کارفرما کامل ذخیره نشد. دوباره بزن.');b.disabled=false}
}
async function fileShow(b){
  b.disabled=true;const L=chosen(),im={},load=async k=>{const i=new Image();i.src=`img/${k}-s.webp`;await i.decode();const c=document.createElement('canvas');c.width=c.height=360;c.getContext('2d').drawImage(i,0,0,360,360);return c.toDataURL('image/webp',.85)};
  try{for(const p of L){const k=look(p.field)[0];im[k]??=await load(k)}
    let css=[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules]}catch{return []}}).filter(r=>!(r instanceof CSSFontFaceRule)).map(r=>r.cssText).join('\n').replace(/<\//g,'');
    try{for(const [n,r] of [['ar','U+0600-06FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFC'],['la','U+0000-00FF']]){const q=new Uint8Array(await (await fetch(`estedad-${n}.woff2`)).arrayBuffer());let s='';for(const x of q)s+=String.fromCharCode(x);css=`@font-face{font-family:Estedad;font-weight:100 900;unicode-range:${r};src:url(data:font/woff2;base64,${btoa(s)})}`+css}}catch{}
    const body=showHTML(L).replace(/src="img\/(\w+?)(?:-s)?\.webp"/g,(m,k)=>`src="${im[k]}"`);
    await dl.save({filename:'montakhabin.html',data:`<!DOCTYPE html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>نفرات منتخب</title><style>${css}</style><body><div class="wrap sec">${body}</div>`})}
  catch(e){if(e?.code!=='declined')toast('فایل ذخیره نشد')}b.disabled=false;
}
const VIEWS={dashboard,people:peopleView,top:topView,stages:stagesView,employer:employerView};
const view=()=>!admin?'employer':VIEWS[location.hash.slice(1)]?location.hash.slice(1):'dashboard';
let shown;
function go2(){if(!calm&&document.startViewTransition&&view()!==shown)document.startViewTransition(draw);else draw()}
function draw(){
  const v=view();$$('nav a').forEach(a=>a.getAttribute('href')==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  $('nav').hidden=!admin;$('#sync').hidden=!admin||!!window.HOSTED;
  if(admin&&!cands.size)return ready&&(main.innerHTML='<div class="wrap sec"><div class="empty"><img src="img/film-s.webp" alt="" width="180"><h2>هنوز رزومه‌ای اینجا نیست</h2><p>دکمه «خواندن از درایو» را بزن تا رزومه‌های پوشه employe وارد شوند.</p></div></div>');
  const a=document.activeElement,typing=main.contains(a)&&/^(INPUT|SELECT)$/.test(a.tagName);
  if(v===shown&&v==='people')list();else if(v===shown&&v==='top'&&$('#tops'))tops();else{
    const k=$('.kan')?.scrollLeft,y=scrollY;VIEWS[v]();if(v===shown&&k&&$('.kan'))$('.kan').scrollLeft=k;scrollTo(0,v===shown?y:0)}
  shown=v;cmpbar();
}
function cmpbar(){const b=$('#cmpbar');b.hidden=!cmp.size;b.innerHTML=`<span>${fa(cmp.size)} نفر برای مقایسه</span><button type="button" id="docmp" ${cmp.size<2?'disabled':''}>مقایسه کن</button><button type="button" id="nocmp" class="ghost">لغو</button>`}

/* profile */
const safe=u=>/^https?:\/\//.test(u)?u:null;
const invite=p=>`سلام ${p.name} عزیز، رزومه شما را در جاب‌ویژن دیدیم و دوست داریم درباره همکاری بیشتر صحبت کنیم. چه زمانی برای یک گفت‌وگوی کوتاه مناسب است؟`;
function profile(id){
  const p=one(id);if(!p)return;const d=$('#profile'),keep=openId===id?d.scrollTop:0;openId=id;
  const sec=(t,h)=>h?`<section><h3>${t}</h3>${h}</section>`:'', wa=p.mobile?'https://wa.me/98'+p.mobile.replace(/^0/,'')+'?text='+encodeURIComponent(p.msg||invite(p)):'';
  const cnt={};
  d.innerHTML=`<div class="phead" ${paint(p.field)}>${pic(p.field,true)}<button type="button" class="x" data-close>بستن</button><div><h2>${esc(p.name)}</h2><p>${F(p.head||p.field)}</p></div>
  <div class="row">${p.src?`<a class="btn" target="_blank" rel="noopener" href="https://drive.google.com/file/d/${encodeURIComponent(p.id)}/view">رزومه اصلی (PDF)</a>`:''}${starBtn(p)}</div></div>
  <div class="pbody"><section><dl>${[['شاخه کاری',p.field],['جنسیت',p.gender],['سن',p.age&&p.age+' سال'],['سابقه کار',exps(p)],['حقوق (م تومان)',money(p)],['محل سکونت',p.area||p.city],['تأهل',p.marital],['سربازی',p.military],['تاریخ رزومه',p.updated],['امتیاز',score(p)+' از 100']].filter(x=>x[1]).map(([k,v])=>`<div><dt>${k}</dt><dd>${nf(esc(v))}</dd></div>`).join('')}</dl>${p.note?`<p class="dim" style="margin-top:12px">${F(p.note)}</p>`:''}</section>
  <section><h3>مرحله</h3>${stageSel(p)}</section>
  <section><h3>نمونه‌کار</h3>${(p.links||[]).length?`<div class="links">${p.links.map(u=>{const k=kinds(u);cnt[k]=(cnt[k]||0)+1;return safe(u)?`<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(u)}">${k} ${fa(cnt[k])}</a>`:''}).join('')}</div>`:'<p class="dim">لینکی نگذاشته.</p>'}
  <p style="margin:14px 0 6px">بعد از دیدن، ستاره بده:</p><div class="rate" role="group" aria-label="امتیاز نمونه‌کار">${[1,2,3,4,5].map(n=>`<button type="button" data-rate="${n}" class="${n<=p.rating?'on':''}" aria-label="${fa(n)} از ۵" aria-pressed="${n===p.rating}">★</button>`).join('')}</div></section>
  <section><h3>تماس</h3><dl class="tel"><div><dt>موبایل</dt><dd class="ltr" style="text-align:right">${esc(p.mobile||'–')}</dd></div><div><dt>ایمیل</dt><dd class="ltr" style="text-align:right">${esc(p.email||'–')}</dd></div></dl>
  <div class="row" style="margin-top:12px">${p.mobile?`<button type="button" data-copy="${esc(p.mobile)}">کپی شماره</button><a class="btn" target="_blank" rel="noopener" href="${esc(wa)}">واتساپ با متن آماده</a>`:''}${p.email?`<button type="button" data-copy="${esc(p.email)}">کپی ایمیل</button>`:''}<button type="button" data-copy="${esc(invite(p))}">کپی متن دعوت</button></div></section>
  <section><h3><label for="memo">یادداشت من</label></h3><textarea id="memo" rows="3" placeholder="مثلاً: ریلزهایش خوب بود، برای شنبه مصاحبه">${esc(p.memo)}</textarea><p class="dim sm" id="saved">خودش ذخیره می‌شود.</p></section>
  ${sec('درباره',p.about&&`<p>${F(p.about)}</p>`)}
  ${sec('سابقه کار',(p.jobs||[]).length?`<ul class="jobs">${p.jobs.map(j=>`<li><b>${F(j.t)}</b><br>${F(j.c)}<br><span class="dim sm">${F(j.d)}${j.l?'، '+F(j.l):''}</span>${j.x?`<p class="sm">${F(j.x)}</p>`:''}</li>`).join('')}</ul>`:'')}
  ${sec('نرم‌افزارها',(p.soft||[]).length?`<div class="tags">${[...p.soft].sort((a,b)=>b[1]-a[1]).map(s=>`<span><bdi>${esc(s[0])}</bdi>، ${['','مقدماتی','متوسط','پیشرفته'][s[1]]||''}</span>`).join('')}</div>`:'')}
  ${sec('مهارت‌ها',p.skills&&`<p>${F(p.skills)}</p>`)}${sec('زبان',(p.langs||[]).map(l=>`${esc(l[0])} ${fa(l[1])}٪`).join('، '))}
  ${sec('تحصیلات',(p.edu||[]).map(F).join('<br>'))}${sec('دوره‌ها',(p.courses||[]).map(F).join('<br>'))}${sec('افتخارات',(p.awards||[]).map(F).join('<br>'))}
  <section><details><summary>اصلاح اطلاعات</summary><form id="edit" class="two" style="margin-top:12px"><label for="e-field">شاخه کاری<select id="e-field" name="field">${opts(FIELDS,p.field)}</select></label><label for="e-gender">جنسیت<select id="e-gender" name="gender">${opts(['زن','مرد'],p.gender,'نامشخص')}</select></label>
  ${[['age','سن'],['exp','سابقه (سال)'],['smin','حقوق از'],['smax','حقوق تا'],['city','شهر'],['mobile','موبایل']].map(([k,l])=>`<label for="e-${k}">${l}<input id="e-${k}" name="${k}" value="${esc(k==='mobile'?p[k]:fa(p[k]))}"></label>`).join('')}<button class="primary">ذخیره</button></form></details></section></div>`;
  if(!d.open)d.showModal();if(!T.hidden)d.append(T);d.scrollTop=keep;
}
let mt;const flush=()=>{clearTimeout(mt);const m=$('#memo');if(mt&&m&&openId){mt=0;if(save(openId,{memo:m.value}))$('#saved').textContent='ذخیره شد.'}};
$('#profile').addEventListener('input',e=>{if(e.target.id==='memo'){$('#saved').textContent='در حال نوشتن…';clearTimeout(mt);mt=setTimeout(flush,900)}});
$('#profile').addEventListener('close',()=>{flush();openId=null;document.body.append(T);draw()});
$('#compare').addEventListener('close',()=>{document.body.append(T);draw()});
$('#profile').addEventListener('submit',e=>{e.preventDefault();const o={};for(const [k,v] of new FormData(e.target))o[k]=['age','exp','smin','smax'].includes(k)?(digits(v)===''?null:+digits(v)):k==='mobile'?digits(v):v.trim();o.auto=false;flush();if(save(openId,{over:o},'اطلاعات اصلاح شد'))profile(openId)});
function compareView(){
  const L=[...cmp].map(one).filter(Boolean),r=[['امتیاز',p=>fa(score(p))],['شاخه',p=>esc(p.field)],['جنسیت و سن',p=>F([p.gender,p.age].filter(Boolean).join('، '))],['سابقه',exps],['حقوق (م تومان)',money],['شهر',p=>esc(p.city)],['نمونه‌کار',p=>p.rating?fa(p.rating)+' از ۵':fa((p.links||[]).length)+' لینک، هنوز ستاره نداده‌ای'],['نرم‌افزار پیشرفته',p=>esc((p.soft||[]).filter(s=>s[1]===3).map(s=>s[0]).join('، ')||'–')],['نکته',p=>F(p.note||p.head)],['یادداشت من',p=>esc(p.memo||'–')],['',starBtn]];
  const d=$('#compare');d.innerHTML=`<div class="top"><h2>مقایسه</h2><button type="button" data-close>بستن</button></div><div class="scroll"><table><thead><tr><th></th>${L.map(p=>`<th>${esc(p.name)}</th>`).join('')}</tr></thead><tbody>${r.map(([n,g])=>`<tr><td class="dim">${n}</td>${L.map(p=>`<td>${g(p)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;if(!d.open)d.showModal();if(!T.hidden)d.append(T);
}

/* events */
document.addEventListener('click',async e=>{
  const b=e.target.closest('button,[data-open]');if(e.target.tagName==='DIALOG')return e.target.close();if(!b)return;const D=b.dataset;
  if(D.open)profile(D.open);
  else if(D.star){const p=one(D.star);if(save(p.id,{star:!p.star})){if($('#compare').open)compareView();if(openId){flush();profile(openId)}else draw()}}
  else if('close' in D)b.closest('dialog').close();
  else if(D.rate){flush();const n=+D.rate,p=one(openId);if(save(openId,{rating:n===p.rating?0:n}))profile(openId)}
  else if(D.copy){try{await navigator.clipboard.writeText(D.copy);toast('کپی شد')}catch{toast(D.copy)}}
  else if(D.field){f={...F0,field:[D.field]};location.hash='people'}
  else if(D.age){const a=AGES[D.age];f={...F0,a1:a[1]||'',a2:a[2]===99?'':a[2]};location.hash='people'}
  else if(D.gen){f={...F0,gender:D.gen};location.hash='people'}
  else if(D.exp){const a=EXP[D.exp];f={...F0,e1:a[1]||'',e2:a[2]===99?'':a[2]-.1};location.hash='people'}
  else if(D.city){f={...F0,city:D.city};location.hash='people'}
  else if(D.set){if(D.set==='field')f.field=f.field.includes(D.v)?f.field.filter(x=>x!==D.v):[...f.field,D.v];else f[D.set]=D.v;$$(`[data-set="${D.set}"]`).forEach(x=>x.setAttribute('aria-pressed',D.set==='field'?f.field.includes(x.dataset.v):f[D.set]===x.dataset.v));list()}
  else if('clear' in D){f={...F0,sort:f.sort};peopleView()}
  else if(b.id==='onlystar'){f.star=!f.star;b.setAttribute('aria-pressed',f.star);list()}
  else if(b.id==='docmp')compareView();else if(b.id==='nocmp'){cmp.clear();draw()}
  else if(b.id==='star5'){topList().slice(0,5).forEach(p=>save(p.id,{star:true}));draw();toast('۵ نفر اول منتخب شدند')}
  else if(b.id==='csv')csv();else if(b.id==='pubshow')publishShow(b);else if(b.id==='filex')fileShow(b);
  else if(b.id==='still'){calm=!calm;document.documentElement.classList.toggle('calm',calm);b.textContent=calm?'پخش حرکت':'توقف حرکت';b.setAttribute('aria-pressed',calm);const v=$('.film');calm?v.pause():v.play();$$('img[data-up]').forEach(i=>i.src=`img/${i.dataset.up}-s.webp`);upgrade()}
  else if(b.id==='sync')sync();
});
main.addEventListener('input',e=>{const D=e.target.dataset;
  if(D.f){f[D.f]=['a1','a2','e1','e2','s2'].includes(D.f)?digits(e.target.value):e.target.value;list()}
  else if(D.w){W[D.w]=+e.target.value;$('#wv-'+D.w).textContent=fa(W[D.w]);tops()}
  else if(e.target.id==='topfield'){topField=e.target.value;tops()}});
document.addEventListener('change',e=>{const D=e.target.dataset;
  if(D.stage){if(save(D.stage,{stage:e.target.value},'رفت به «'+e.target.value+'»')&&!openId){e.target.blur();draw()}}
  else if(D.w&&ready)write('settings/weights',{...W});
  else if(D.cmp){if(e.target.checked){if(cmp.size>=4){e.target.checked=false;toast('حداکثر ۴ نفر را با هم مقایسه کن')}else cmp.add(D.cmp)}else cmp.delete(D.cmp);cmpbar()}});
let drag;main.addEventListener('dragstart',e=>{drag=e.target.dataset?.drag;e.dataTransfer?.setData('text/plain','')});
main.addEventListener('dragover',e=>{const l=e.target.closest('.lane');if(drag&&l){e.preventDefault();$$('.lane.over').forEach(x=>x!==l&&x.classList.remove('over'));l.classList.add('over')}});
main.addEventListener('dragend',()=>{drag=null;$$('.lane.over').forEach(x=>x.classList.remove('over'))});
main.addEventListener('drop',e=>{const l=e.target.closest('.lane');if(drag&&l){e.preventDefault();if(one(drag).stage!==l.dataset.lane)save(drag,{stage:l.dataset.lane},'رفت به «'+l.dataset.lane+'»');drag=null;draw()}});
const cardOf=e=>e.target.closest?.('.card,.tops li')?.querySelector('[data-live]');
main.addEventListener('pointerover',e=>{const i=cardOf(e);if(i&&!calm&&!/\/\w+\.webp$/.test(i.src)&&e.pointerType==='mouse')i.src=`img/${i.dataset.live}.webp`});
main.addEventListener('pointerout',e=>{const i=cardOf(e);if(i&&!e.target.closest('.card,.tops li').contains(e.relatedTarget))i.src=`img/${i.dataset.live}-s.webp`});
main.addEventListener('pointermove',e=>{const t=e.target.closest?.('.tile');if(!t||calm||e.pointerType!=='mouse')return;const r=t.getBoundingClientRect();t.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*10+'deg');t.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*10+'deg')});
main.addEventListener('pointerout',e=>{const t=e.target.closest?.('.tile');if(t&&!t.contains(e.relatedTarget)){t.style.removeProperty('--rx');t.style.removeProperty('--ry')}});
addEventListener('hashchange',go2);

/* export */
let dl=null;
async function csv(){
  const q=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  const rows=[['نام','شاخه','جنسیت','سن','سابقه','حقوق از','حقوق تا','شهر','امتیاز','ستاره نمونه‌کار','منتخب','مرحله','موبایل','ایمیل','یادداشت','رزومه'],...people().filter(match).sort(sorts[f.sort][1]).map(p=>[p.name,p.field,p.gender,p.age,p.exp,p.smin,p.smax,p.city,score(p),p.rating||'',p.star?'بله':'',p.stage,p.mobile,p.email,p.memo,'https://drive.google.com/file/d/'+p.id+'/view'])];
  try{await dl.save({filename:'motaghazian.csv',data:'\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n')})}catch{toast('خروجی ذخیره نشد')}
}

/* Google Drive */
const body=r=>{let p=r?.payload??r;if(typeof p==='string')try{p=JSON.parse(p)}catch{}return p||{}};
async function sync(){
  const b=$('#sync');if(!ready)return notice('اطلاعات هنوز کامل باز نشده؛ چند ثانیه بعد دوباره بزن.');
  b.disabled=true;b.textContent='در حال وصل شدن…';notice('');
  let added=0,failed=0,seen=0;
  try{
    const mcp=await claude.use('mcp');if(!mcp)throw {code:'none'};
    const fresh=[];let token,n=0;
    do{const r=body(await mcp.callTool(DRIVE,'search_files',{query:`parentId = '${FOLDER}' and mimeType = 'application/pdf'`,pageSize:100,excludeContentSnippets:true,...(token?{pageToken:token}:{})}));
      for(const x of r.files||[]){seen++;if(!cands.has(x.id)&&!fresh.some(y=>y.id===x.id))fresh.push(x)}
      token=r.nextPageToken;b.textContent=`${fa(seen)} فایل دیده شد`}while(token&&++n<100);
    for(const x of fresh){b.textContent=`خواندن ${fa(added+failed+1)} از ${fa(fresh.length)}`;
      try{const r=body(await mcp.callTool(DRIVE,'read_file_content',{fileId:x.id}));if(!r.fileContent)throw 0;
        const c=parseResume(x.id,x.title,r.fileContent);await db.doc('candidates/'+x.id).set(c);cands.set(x.id,c);added++}catch{failed++}}
    toast(added?`${fa(added)} رزومه جدید اضافه شد`:failed?'رزومه جدیدی اضافه نشد':'رزومه جدیدی در پوشه نبود');
    if(failed)notice(`${fa(failed)} فایل خوانده نشد. دوباره «خواندن از درایو» را بزن.`);
  }catch(e){notice(e?.code==='none'||e?.code==='server_not_connected'?'گوگل درایو در این صفحه در دسترس نیست. صفحه را با همان حساب Claude باز کن که گوگل درایو به آن وصل است.':'خواندن از درایو انجام نشد. دوباره بزن و اگر اجازه خواست، قبول کن.')}
  b.disabled=false;b.textContent='خواندن از درایو';draw();
}

/* start */
async function start(h){
  if(h.f)f={...F0,...h.f};if(h.cmp)cmp=new Set(h.cmp);
  window.claude?.use?.('downloads').then(d=>{dl=d;if(d&&$('#csv'))$('#csv').hidden=false});
  db=await window.claude?.use?.('db')??null;
  if(!db){main.innerHTML='<div class="wait"><img src="img/film-s.webp" alt="" width="150"><p>برای دیدن این صفحه با حساب Claude وارد شوید.</p></div>';return}
  const usr=await window.claude.use('user'), can=usr?await usr.canEdit():null;
  const watchShow=()=>db.collection('showcase').limit(200).onSnapshot(s=>{shows=s.docs.map(d=>({...d.data(),id:d.id}));if(!admin||(shown==='employer'&&!openId))draw()},()=>{if(!admin)main.innerHTML='<div class="wait"><p>این صفحه برای این حساب باز نیست.</p></div>'});
  const guest=()=>{admin=false;notice('');watchShow()};
  if(can===false)return guest();
  watchShow();
  let a=false,r=false;const timer=setTimeout(()=>notice('اطلاعات هنوز نرسیده. اینترنت را چک کن؛ خودش دوباره تلاش می‌کند.'),10000);
  const go=()=>{if(a&&r&&!ready){ready=true;clearTimeout(timer);notice('')}if(openId&&document.activeElement?.id!=='memo'&&!$('#profile').contains(document.activeElement))profile(openId);if(cands.size||ready)draw();if(ready&&h.id&&cands.has(h.id)){const i=h.id;h.id=null;profile(i)}};
  const bad=()=>{clearTimeout(timer);if(!cands.size&&can===null){admin=false;return draw()}notice('ارتباط با اطلاعات قطع شد. صفحه را دوباره باز کن.')};
  db.collection('candidates').limit(1000).onSnapshot(s=>{cands=new Map(s.docs.map(d=>[d.id,{...d.data(),id:d.id}]));if(!s.metadata.fromCache)a=true;go()},bad);
  db.collection('reviews').limit(1000).onSnapshot(s=>{const m=new Map(s.docs.map(d=>[d.id,d.data()]));for(const k of queue.keys())if(k.startsWith('reviews/'))m.set(k.slice(8),revs.get(k.slice(8)));revs=m;if(!s.metadata.fromCache)r=true;go()},bad);
  db.doc('settings/weights').onSnapshot(s=>{if(s.exists&&!queue.has('settings/weights')){const d=s.data();for(const k in W0)if(typeof d[k]==='number')W[k]=d[k];if(!main.contains(document.activeElement)&&cands.size&&shown!=='dashboard')draw()}},()=>{});
}
window.claude?.hot?.snapshot?.(()=>({f,cmp:[...cmp],id:openId}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
