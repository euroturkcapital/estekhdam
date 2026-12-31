{
const FOLDER='', DRIVE='Google Drive';
const STAGES=['جدید','در حال بررسی','تماس گرفته شد','مصاحبه','پیشنهاد کار','استخدام شد','رد شد'];
const EXP=[['زیر ۱ سال',0,1],['۱ تا ۳',1,3],['۳ تا ۶',3,6],['۶ تا ۱۰',6,10],['۱۰ به بالا',10,99]];
const AGES=[['زیر ۲۵',0,24],['۲۵ تا ۲۹',25,29],['۳۰ تا ۳۴',30,34],['۳۵ تا ۳۹',35,39],['۴۰ به بالا',40,99]];
const SAL=[['تا ۱۵','0','15'],['۱۵ تا ۲۵','15','25'],['۲۵ تا ۳۵','25','35'],['۳۵ تا ۴۵','35','45'],['۴۵ تا ۶۰','45','60'],['۶۰ به بالا','60','']];
// working groups: what the resume says the person has worked with
const KIND={ai:['فقط هوش مصنوعی','بدون سابقه تدوین',['ai']],edit:['فقط محتوا و تدوین','بدون هوش مصنوعی',['film']],both:['هر دو','هوش مصنوعی و تدوین',['ai','film']],other:['بقیه','تصویرسازی، چاپ و سه‌بعدی',['graphic']]};
const OFFICE=/^(Microsoft|Google|Notepad|Trello|ACDSee|Visual Basic|Tableau|AI |C#|C\+\+|PHP|Git|Java)/;
const W0={work:30,exp:25,soft:20,ai:15,price:10}, WN={work:'نمونه‌کار',exp:'سابقه کار',soft:'نرم‌افزار',ai:'هوش مصنوعی',price:'حقوق کمتر'};
const F0={q:'',kind:'',split:'',gender:'',a1:'',a2:'',e1:'',e2:'',s1:'',s2:'',field:[],city:'',work:'',tool:'',stage:'',star:false,sort:'score'};
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], main=$('#main');
const fa=v=>String(v??'').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]), nf=v=>fa(v).replace('.','٫');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const F=v=>esc(fa(v)), key=v=>String(v??'').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c]+/g,'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).toLowerCase();
const digits=v=>v===''||v==null?'':String(v).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^\d.]/g,'');
const FA={بلندر:'Blender',فتوشاپ:'Photoshop',افترافکت:'After Effects',پریمیر:'Premiere',ایلوستریتور:'Illustrator',داوینچی:'DaVinci',فیگما:'Figma',مایا:'Maya',پایتون:'Python',وردپرس:'WordPress',ایندیزاین:'InDesign',سینمافوردی:'Cinema 4D'};
let db=null, ready=false, cands=new Map(), revs=new Map(), W={...W0}, f={...F0}, cmp=new Set(), openId=null, teams=[], tcur=0;

/* data */
const people=()=>[...cands.values()].map(c=>{const r=revs.get(c.id)||{};return {...c,...(r.over||{}),stage:r.stage||STAGES[0],star:!!r.star,rating:r.rating||0,memo:r.memo||'',meet:r.meet||''}});
const one=id=>{const c=cands.get(id);if(!c)return;const r=revs.get(id)||{};return {...c,...(r.over||{}),stage:r.stage||STAGES[0],star:!!r.star,rating:r.rating||0,memo:r.memo||'',meet:r.meet||''}};
let ver=0,verAt=0,dt;const soon=()=>{clearTimeout(dt);dt=setTimeout(()=>draw())};
const isAI=p=>p.field==='ویدیو با هوش مصنوعی'||(p.soft||[]).some(s=>/^Generative/.test(s[0]))?1:p.kind?(p.kind==='ai'||p.kind==='both'?.6:0):/هوش مصنوعی|Kling|ComfyUI|Midjourney|\bAI\b/i.test([p.head,p.about,p.skills,p.note].join(' '))?.6:0;
const CUT=/تدوین|ادیت|موشن|فیلم ?‌?بردار|تولید ?(کننده)? ?محتوا|editor|motion/i;
const kindOf=p=>{if(KIND[p.kind])return p.kind;const t=[p.head,p.skills,p.note,...(p.jobs||[]).map(j=>j.t)].join(' '),a=!!isAI(p),e=CUT.test(t)||(p.soft||[]).some(s=>s[1]>2&&/Premiere|After Eff|DaVinci|Final Cut|EDIUS/.test(s[0]));return a?e?'both':'ai':e?'edit':'other'};
function parts(p){
  const tools=(p.soft||[]).filter(s=>!OFFICE.test(s[0])).reduce((a,s)=>a+s[1],0);
  return {work:p.rating?p.rating/5:Math.min(p.nl??(p.links||[]).length,5)/10, exp:Math.min(p.exp||0,10)/10, soft:Math.min(tools,15)/15, ai:p.ai??isAI(p), price:p.smin?Math.max(0,1-(p.smin-10)/90):.5};
}
function score(p){const s=parts(p),K=Object.keys(W0).filter(k=>!p.pub||k!=='price'),t=K.reduce((a,k)=>a+W[k],0)||1;return Math.round(K.reduce((a,k)=>a+W[k]*s[k],0)/t*100)}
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
  ver++;revs.set(id,now);write('reviews/'+id,now);
  if(label)toast(label,()=>{revs.set(id,old);write('reviews/'+id,old);draw();if(openId===id)profile(id)});
  return true;
}
const kinds=u=>/instagram/.test(u)?'اینستاگرام':/drive\.google/.test(u)?'گوگل درایو':/youtu/.test(u)?'یوتیوب':/aparat|filimo/.test(u)?'آپارات':/t\.me|eitaa/.test(u)?'تلگرام':/dropbox|picofile|mega\.nz|uupload/.test(u)?'فایل':'سایت شخصی';
const town=p=>(p.city||'').replace(/\s*\(.*/,'')||'نامشخص';
const words=(p,x)=>{const q=key(x);if(!q)return true;const q2=FA[q]?key(FA[q]):q,hay=key([p.name,p.field,KIND[kindOf(p)][0],p.head,p.note,p.skills,p.about,p.city,p.memo,(p.tags||[]).join(' '),(p.soft||[]).map(s=>s[0]).join(' '),(p.jobs||[]).map(j=>j.t+j.c).join(' ')].join(' '));return hay.includes(q)||hay.includes(q2)};
const within=(v,a,b)=>(a===''||(v??-1)>=+a)&&(b===''||(v??999)<=+b);
// a salary range counts when it overlaps the asked one; ranges that only touch at the edge do not
const pay=(p,a,b)=>a===''&&b===''||p.smin!=null&&(a===''||(p.smax??p.smin)>+a)&&(b===''||p.smin<+b||a===''&&p.smin===+b);
const PASS={q:(p,f)=>words(p,f.q),kind:(p,f)=>!f.kind||kindOf(p)===f.kind,gender:(p,f)=>!f.gender||p.gender===f.gender,age:(p,f)=>within(p.age,f.a1,f.a2),exp:(p,f)=>within(p.exp??0,f.e1,f.e2),pay:(p,f)=>pay(p,f.s1,f.s2),
  field:(p,f)=>!f.field.length||f.field.includes(p.field),city:(p,f)=>!f.city||town(p)===f.city,work:(p,f)=>!f.work||(f.work==='دیده شده'?p.rating>0:f.work==='دیده نشده'?!p.rating:(p.links||[]).some(u=>kinds(u)===f.work)),
  tool:(p,f)=>!f.tool||(p.soft||[]).some(s=>s[0]===f.tool),stage:(p,f)=>!f.stage||p.stage===f.stage,star:(p,f)=>!f.star||p.star};
const match=p=>{for(const k in PASS)if(!PASS[k](p,f))return false;return true};
const sorts={score:['امتیاز',(a,b)=>score(b)-score(a)],exp:['بیشترین سابقه',(a,b)=>(b.exp||0)-(a.exp||0)],price:['کمترین حقوق',(a,b)=>(a.smin??999)-(b.smin??999)],dear:['بیشترین حقوق',(a,b)=>(b.smax||0)-(a.smax||0)],young:['سن از کم به زیاد',(a,b)=>(a.age||99)-(b.age||99)],old:['سن از زیاد به کم',(a,b)=>(b.age||0)-(a.age||0)],name:['نام',(a,b)=>a.name.localeCompare(b.name,'fa')]};
const money=p=>p.smin?`${fa(p.smin)} تا ${fa(p.smax)}`:'نگفته';
const exps=p=>p.exp?nf(p.exp)+' سال':'ثبت نشده';
const median=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);const m=a.length>>1;return a.length?(a.length%2?a[m]:(a[m-1]+a[m])/2):0};

/* small UI */
let tt;const T=$('#toast');function toast(m,undo){const t=T;t.replaceChildren(m);if(undo){const b=document.createElement('button');b.textContent='برگردان';b.onclick=()=>{undo();t.hidden=true};t.append(b)}
  const d=$('dialog[open]');(d||document.body).append(t);t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,6000)}
function notice(m){const n=$('#notice');n.textContent=m||'';n.hidden=!m}
const opts=(a,v,first)=>(first?`<option value="">${first}</option>`:'')+a.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('');
const stageSel=p=>`<select data-stage="${esc(p.id)}" aria-label="مرحله ${esc(p.name)}">${opts(STAGES,p.stage)}</select>`;
const starSvg='<svg class="lk" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8l2.5 5.3 5.8.8-4.2 4 1 5.8L10 15l-5.1 2.7 1-5.8-4.2-4 5.8-.8z" fill="currentColor"/></svg>';
const starBtn=p=>`<button type="button" class="starb" data-star="${esc(p.id)}" aria-pressed="${p.star}">${starSvg}${p.star?'منتخب':'انتخاب'}</button>`;

/* views */
const LOOK={'ویدیو با هوش مصنوعی':['ai','#ff5c9e','#10143f'],'موشن و تدوین':['motion','#ff8033','#10143f'],'تدوین و فیلم‌برداری':['film','#19c9b2','#10143f'],'موشن و گرافیک':['mgraph','#7a3dff','#fff'],'انیمیشن و سه‌بعدی':['anim','#ffc926','#10143f'],'گرافیک و تصویرسازی':['graphic','#4dbbff','#10143f'],'محتوا و سوشال':['social','#97e03f','#10143f'],'برنامه‌نویسی':['code','#10143f','#fff']};
const look=n=>LOOK[n]||LOOK['موشن و تدوین'], paint=n=>`style="--c:${look(n)[1]};--t:${look(n)[2]}"`;
const ico=k=>`<span class="ic" data-k="${k}" style="background-image:url(img/${k}-s.webp)"></span>`, pic=n=>ico(look(n)[0]);
const mem=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
const nv=navigator,weak=nv.deviceMemory<=2||nv.hardwareConcurrency<=2||!!nv.connection?.saveData,wish=mem('panel-lite');
let lite=wish?wish==='1':weak;document.documentElement.classList.toggle('lite',lite);
const setLite=on=>{lite=on;document.documentElement.classList.toggle('lite',on)};
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const ring=v=>`<span class="ring" title="امتیاز از ۱۰۰"><svg viewBox="0 0 62 62" aria-hidden="true"><circle cx="31" cy="31" r="28"/><circle cx="31" cy="31" r="28" style="--v:${v/100*176}"/></svg>${fa(v)}</span>`;
const lockSvg='<svg class="lk" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 9V6.5a5 5 0 0 1 10 0V9M4 9h12v9H4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>';
const lockBtn=(t,c='')=>`<button type="button" class="lockb ${c}" data-login>${lockSvg}${t}</button>`;
const alive=P=>P.filter(p=>p.stage!=='رد شد').sort(sorts.score[1]);
const nlinks=p=>p.nl??(p.links||[]).length;
const age=p=>[p.gender,p.age&&p.age+' ساله',p.city].filter(Boolean).join('، ');
const main3=p=>[...(p.soft||[])].filter(s=>!OFFICE.test(s[0])).sort((a,b)=>b[1]-a[1]);
const short=s=>s.replace(/^(Adobe|Autodesk) /,'').replace('Generative AI – ','AI ').replace(' & Avatar','').replace(' & Design','').replace('Speech, Voice, Audio & Music AI','AI Audio').replace(' Studio','');
const dots=n=>`<span class="dots" role="img" aria-label="${['ندارد','مقدماتی','متوسط','پیشرفته'][n]}">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</span>`;
const softs=(p,n)=>`<div class="soft">${main3(p).slice(0,n).map(s=>`<span title="${['','مقدماتی','متوسط','پیشرفته'][s[1]]}"><bdi>${esc(short(s[0]))}</bdi>${dots(s[1])}</span>`).join('')}</div>`;
const wa=p=>'https://wa.me/98'+p.mobile.replace(/^0/,'')+'?text='+encodeURIComponent(invite(p));
const folio=(p,max=99)=>{const c={};return (p.links||[]).filter(u=>/^https?:\/\//.test(u)).slice(0,max).map(u=>{const k=kinds(u);c[k]=(c[k]||0)+1;return `<a class="btn sm2" target="_blank" rel="noopener noreferrer" href="${esc(u)}">${k} ${fa(c[k])}</a>`}).join('')};

/* applicants as separate figures, field by field. Tapping one brings up the name and details; a second tap opens the full record */
let whoF='',whoId='',crowd=null;
const face=(f,c='')=>`<img class="fg ${c}" src="img/p-${look(f)[0]}.webp" alt="" width="180" height="180" decoding="async">`;
const pp=(p,on)=>`<button type="button" class="pp" data-who="${esc(p.id)}" aria-pressed="${on}" ${paint(p.field)}><span class="pt2">${face(p.field)}</span><span class="pl">${esc(p.pub?p.name.replace('متقاضی','نفر'):p.name)}</span></button>`;
const whoCard=(p,show)=>`${face(p.field,'big')}<div class="wt"><b>${esc(p.name)}</b><span>${[esc(p.field),p.exp?nf(p.exp)+' سال سابقه':'',esc(show?p.city:town(p))].filter(Boolean).join('، ')}</span></div>${ring(show?+p.score||0:score(p))}<div class="wb"><span class="tg">${main3(p).filter(t=>short(t[0]).length<20).slice(0,3).map(t=>`<bdi>${esc(short(t[0]))}</bdi>`).join('')}</span><button type="button" class="sun" ${show?`data-act="${esc(p.id)}"`:`data-open="${esc(p.id)}"`}>دیدن پرونده</button></div>`;
const best=L=>[...L].sort(sorts.score[1]);
// G: [[field, people]]; show: the employer's list, already in order
function crowdHTML(G,show){
  if(!G.length||!G[0][1].length)return '';crowd={G,show};if(!G.some(g=>g[0]===whoF))whoF=G[0][0];
  return `<div class="crowd">${G.length>1?`<div class="wf" role="group" aria-label="شاخه کاری">${G.map(([f])=>`<button type="button" data-cf="${esc(f)}" aria-label="${esc(f)}" title="${esc(f)}" aria-pressed="${f===whoF}">${pic(f)}</button>`).join('')}</div>`:''}<div class="wq">${crowdIn()}</div></div>`;
}
function crowdIn(){
  const [f,L0]=crowd.G.find(g=>g[0]===whoF),L=crowd.show?L0:best(L0),p=L.find(x=>x.id===whoId)||L[0];whoId=p.id;
  return `<div class="wl"><b>${esc(f)}، ${fa(L.length)} نفر</b>${crowd.show?'':`<button type="button" data-field="${esc(f)}">دیدن این دسته</button>`}</div><div class="wp${LOCK()?'':' nm'}${crowd.show?' ten':''}">${L.map(x=>pp(x,x===p)).join('')}</div><div class="wc" aria-live="polite" ${paint(p.field)}>${whoCard(p,crowd.show)}</div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest?.('.crowd button');if(!b||!crowd)return;const D=b.dataset,box=b.closest('.crowd');
  if(D.cf){whoF=D.cf;whoId='';$$('.wf button',box).forEach(x=>x.setAttribute('aria-pressed',x===b));$('.wq',box).innerHTML=crowdIn()}
  else if(D.act){const i=crowd.G[0][1].findIndex(p=>p.id===D.act);$$('.act')[i]?.scrollIntoView({block:'start',behavior:still?'auto':'smooth'})}
  else if(D.who){const p=crowd.G.flatMap(g=>g[1]).find(x=>x.id===D.who);if(!p)return;if(whoId===p.id&&!crowd.show&&b.dataset.seen)return profile(p.id);whoId=p.id;$$('.pp',box).forEach(x=>{x.setAttribute('aria-pressed',x===b);delete x.dataset.seen});b.dataset.seen=1;const c=$('.wc',box);c.innerHTML=whoCard(p,crowd.show);c.classList.remove('up');void c.offsetWidth;c.classList.add('up')}
});

/* icons turn toward the pointer or finger */
const REST=5,turn=new Map(),sheets={};let tr=0;
const sheet=k=>sheets[k]??=(async()=>{const i=new Image();i.src=`img/${k}.webp`;await i.decode();return sheets[k].ok=true})();
const setF=(el,f)=>{const i=Math.max(0,Math.min(32,Math.round(f)));el.style.backgroundPosition=`${i%11*10}% ${(i/11|0)*50}%`};
let slow=0,lt=0;
function spin(t){tr=0;let go=false;if(lt&&t-lt<200&&t-lt>42&&++slow===14&&!wish)setLite(true);lt=t;for(const [el,s] of turn){if(!el.isConnected){turn.delete(el);continue}s.f+=(s.to-s.f)*.2;if(Math.abs(s.to-s.f)<.3){s.f=s.to;if(s.to===REST)turn.delete(el)}else go=true;setF(el,s.f)}if(go)tr=requestAnimationFrame(spin);else lt=0}
const aim=(el,to)=>{if(still||lite)return;const k=el.dataset.k;
  if(!sheets[k]?.ok){if(to!==REST)sheet(k).then(()=>{if(near?.contains(el))aim(el,to)},()=>{});return}
  if(!el.classList.contains('on')){if(to===REST)return;el.style.backgroundImage=`url(img/${k}.webp)`;el.classList.add('on')}
  const s=turn.get(el)||{f:REST};s.to=to;turn.set(el,s);tr||=requestAnimationFrame(spin)};
const HOST='.kinds button,.wf button,.nav nav a,.nav nav button,.tabs a,.quick a,.slot,.fam,.pod,.card,.act,.phead,.call,.tops li,.cx,.empty,.rail button,.cath,.hit,tr[data-id]';let near=null,pe=null;
const leave=()=>{near?.querySelectorAll('.ic').forEach(i=>aim(i,REST));near?.style.removeProperty('--rx');near?.style.removeProperty('--ry')};
function point(){const e=pe;pe=null;const h=e.target.closest?.(HOST)||null;if(near!==h){leave();near=h}if(!h)return;const r=h.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;h.querySelectorAll('.ic').forEach(i=>aim(i,x*32));if(!still&&!lite&&h.matches('.fam,.pod')){h.style.setProperty('--ry',(x-.5)*10+'deg');h.style.setProperty('--rx',(.5-y)*10+'deg')}}
const onPoint=e=>{if(!pe)requestAnimationFrame(point);pe=e};
document.addEventListener('pointermove',onPoint,{passive:true});document.addEventListener('pointerdown',onPoint,{passive:true});

const podium=L=>`<div class="podium">${L.slice(0,3).map((p,i)=>`<button type="button" class="pod p${i}" data-open="${esc(p.id)}" ${paint(p.field)}><span class="top"><span><h3>${esc(p.name)}</h3><span class="sm">${esc(p.field)}<br>${exps(p)} سابقه</span></span>${ring(score(p))}</span><span class="place">${fa(i+1)}</span>${pic(p.field)}</button>`).join('')}</div>`;
const ABOUT={'ویدیو با هوش مصنوعی':'ساخت ویدیو و تصویر با مدل‌های هوش مصنوعی','موشن و تدوین':'ریلز و ویدیو با متن و گرافیک متحرک','تدوین و فیلم‌برداری':'فیلم‌برداری، نور، صدا و تدوین','موشن و گرافیک':'موشن گرافیک، لوگو و طراحی','انیمیشن و سه‌بعدی':'مدل‌سازی، حرکت شخصیت و رندر','گرافیک و تصویرسازی':'پوستر، هویت بصری و تصویرسازی','محتوا و سوشال':'ایده، سناریو و اداره صفحه','برنامه‌نویسی':'سایت و برنامه'};
const topTools=(L,n)=>Object.entries(L.flatMap(p=>main3(p).map(s=>s[0])).reduce((a,s)=>(a[s]=(a[s]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]).slice(0,n).map(x=>x[0]);
const groups=P=>FIELDS.map(n=>[n,P.filter(p=>p.field===n)]).filter(x=>x[1].length).sort((a,b)=>b[1].length-a[1].length);
const fam=([f,L])=>{const b=alive(L)[0];return `<button type="button" class="fam" data-field="${esc(f)}" ${paint(f)}><span class="ft"><span class="n">${fa(L.length)}<small>نفر</small></span>${pic(f)}</span><span class="fb"><b>${esc(f)}</b><span class="sm">${ABOUT[f]||''}</span><span class="tg">${topTools(L,3).map(t=>`<bdi>${esc(short(t))}</bdi>`).join('')}</span><span class="fz"><span>میانه سابقه <b>${nf(median(L.map(p=>p.exp)))} سال</b></span>${b?`<span>بالاترین امتیاز <b>${fa(score(b))}</b></span>`:''}</span></span></button>`};
function dashboard(){
  const P=people();
  main.innerHTML=`<section class="hero"><div class="wrap"><div class="txt"><h1>${fa(P.length)} متقاضی، بهترین‌ها جلوی چشم</h1><p>شاخه را انتخاب کن و روی هر نفر بزن تا نام و مشخصاتش بیاید. نفرات به ترتیب امتیاز کنار هم هستند.</p>
  <div class="row"><a class="btn sun" href="#match">پیدا کردن نفر مناسب</a><a class="btn white" href="#best">دیدن برترین‌ها</a></div></div>${crowdHTML(groups(P))}</div></section>
  <section class="wrap sec kh"><div class="head"><h2>با چه چیزی کار کرده‌اند؟</h2></div><div class="kinds">${kindBtns(P,'data-kindgo')}</div></section>
  <section class="wrap sec"><div class="head"><h2>دسته‌بندی‌ها</h2><a class="btn" href="#people">دیدن همه ${fa(P.length)} نفر</a></div><div class="fams">${groups(P).map(fam).join('')}</div></section>
  <section class="wrap quick">${[['match','find','پیدا کردن نفر','بگو چه کاری داری'],['best','cup','برترین‌ها','رتبه‌بندی با معیار خودت'],['compare','scale','مقایسه','تا ۴ نفر کنار هم'],['team','team','تیم‌ساز','چیدن تیم با بودجه']].map(q=>`<a href="#${q[0]}">${ico(q[1])}<span><b>${q[2]}</b><small>${q[3]}</small></span></a>`).join('')}</section>
  <section class="wrap sec"><div class="head"><h2>سه امتیاز بالا</h2><a class="btn" href="#best">کل رتبه‌بندی و معیارها</a></div>${podium(alive(P))}</section>
  ${LOCK()?`<section class="wrap" style="padding-bottom:clamp(36px,5vw,76px)"><div class="call"><div><h2>نام و تماس متقاضی‌ها</h2><p>نام، شماره، ایمیل، سن، حقوق، نمونه‌کار و رزومه با رمز باز می‌شوند.</p>${lockBtn('ورود با رمز','btn')}</div>${ico('lock')}</div></section>`:`<section class="wrap" style="padding-bottom:clamp(36px,5vw,76px)"><div class="call"><div><h2>نمایش به کارفرما</h2><p>یک صفحه مرتب از نفرات منتخب با سابقه و لینک نمونه‌کار. شماره تماس، ایمیل و فایل رزومه در آن نیست.</p><a class="btn" href="#employer">باز کردن نمای کارفرما</a></div>${ico('case')}</div></section>`}${foot()}`;
}
const foot=()=>`<footer><div class="wrap"><span>پنل استخدام</span><span>امتیازها از متن رزومه و ستاره نمونه‌کارها حساب می‌شوند. سن و جنسیت در آن اثری ندارند.</span></div></footer>`;
const cities=P=>Object.entries(P.reduce((a,p)=>(a[town(p)]=(a[town(p)]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]);
const kico=k=>`<span class="ki">${KIND[k][2].map(ico).join('')}</span>`;
const kindBtns=(P,attr,on)=>Object.keys(KIND).map(k=>`<button type="button" class="k-${k}" ${attr}="${k}"${on==null?'':` aria-pressed="${on===k}"`}>${kico(k)}<span><b>${KIND[k][0]}</b><small>${KIND[k][1]}</small></span><i data-n="kind:${k}">${fa(P.filter(p=>kindOf(p)===k).length)}</i></button>`).join('');
/* the filter rows that stay in view. n is the dimension, a and b the two ends it sets */
const ROWS={pay:[SAL,'s1','s2'],age:[AGES.map(a=>[a[0],a[1]?String(a[1]):'',a[2]===99?'':String(a[2])]),'a1','a2'],exp:[EXP.map(a=>[a[0],a[1]?String(a[1]):'',a[2]===99?'':String(+(a[2]-.1).toFixed(1))]),'e1','e2']};
function quickBar(L){
  const two=(a,b,t)=>`<span class="ft2"><input id="f-${a}" data-f="${a}" inputmode="numeric" placeholder="از" aria-label="${t} از" value="${F(f[a])}"><input id="f-${b}" data-f="${b}" inputmode="numeric" placeholder="تا" aria-label="${t} تا" value="${F(f[b])}"></span>`;
  const row=(k,t,u,inp)=>`<div class="qr" role="group" aria-label="${t}"><span class="ql">${t}<small>${u}</small></span>${inp?two(ROWS[k][1],ROWS[k][2],t):''}<div class="qs">${ROWS[k][0].map((x,i)=>`<button type="button" data-band="${k}:${i}" aria-pressed="false">${x[0]}<i data-n="${k}:${i}"></i></button>`).join('')}</div></div>`;
  return `<div class="qbar">${L?`<div class="qr"><span class="ql">قفل<small>با رمز باز می‌شود</small></span><div class="qs">${['فیلتر حقوق','فیلتر سن','زن و مرد'].map(t=>lockBtn(t)).join('')}</div></div>`
  :`${row('pay','حقوق','میلیون تومان',1)}${row('age','سن','سال',1)}<div class="qr" role="group" aria-label="جنسیت"><span class="ql">جنسیت</span><div class="qs">${['زن','مرد'].map(v=>`<button type="button" data-set="gender" data-v="${v}" aria-pressed="false">${v}<i data-n="gender:${v}"></i></button>`).join('')}<button type="button" data-splitby="gender" aria-pressed="false">زن و مرد جدا از هم</button></div></div>`}${row('exp','سابقه','سال')}</div>`;
}
// every number and pressed state on the page follows f; the counts of a row ignore that row's own choice
function paintF(P){
  const by={},base=P.filter(p=>PASS.q(p,f)),set=k=>by[k]??=base.filter(p=>Object.keys(PASS).every(x=>x==='q'||x===k||PASS[x](p,f)));
  for(const el of $$('[data-n]',main)){const [k,v]=el.dataset.n.split(':'),R=ROWS[k];if(!R){const n=set(k).filter(p=>!v||(k==='kind'?kindOf(p):p[k])===v).length;el.textContent=fa(n);el.parentNode.closest('button').classList.toggle('nil',!n);continue}
    const g={...f,[R[1]]:R[0][v][1],[R[2]]:R[0][v][2]},n=set(k).filter(p=>PASS[k](p,g)).length;el.textContent=fa(n);el.parentNode.classList.toggle('nil',!n)}
  const on=(q,t)=>$$(q,main).forEach(b=>b.setAttribute('aria-pressed',t(b.dataset)));
  on('[data-kind]',D=>f.kind===D.kind);on('[data-set]',D=>f[D.set]===D.v);on('[data-splitby]',D=>f.split===D.splitby);on('[data-cat]',D=>f.field.length?f.field.includes(D.cat):!D.cat);
  on('[data-band]',D=>{const [k,i]=D.band.split(':'),R=ROWS[k];return f[R[1]]===R[0][i][1]&&f[R[2]]===R[0][i][2]});
  for(const el of $$('[data-f]',main))if(el!==document.activeElement){const v=fa(f[el.dataset.f]);if(el.tagName==='SELECT')el.value=f[el.dataset.f];else if(el.value!==v)el.value=el.type==='search'?f.q:v}
  const span=(k,t)=>{const R=ROWS[k],a=f[R[1]],b=f[R[2]];if(a===''&&b==='')return;const i=R[0].find(x=>x[1]===a&&x[2]===b);return [k,t+' '+(i?i[0]:[a!==''&&'از '+nf(a),b!==''&&'تا '+nf(b)].filter(Boolean).join(' '))]};
  const A=[f.kind&&['kind',KIND[f.kind][0]],...f.field.map(x=>['field:'+x,x]),span('pay','حقوق'),span('age','سن'),f.gender&&['gender',f.gender],span('exp','سابقه'),f.tool&&['tool',short(f.tool)],f.city&&['city',f.city],f.work&&['work','نمونه‌کار: '+f.work],f.stage&&['stage',f.stage],f.star&&['star','فقط منتخب‌ها'],f.q&&['q','جستجو: '+f.q]].filter(Boolean);
  $('#act').innerHTML=A.length?A.map(([k,t])=>`<button type="button" data-un="${esc(k)}" aria-label="برداشتن ${esc(t)}">${esc(t)}<b aria-hidden="true">×</b></button>`).join('')+`<button type="button" class="all" data-clear>پاک کردن همه</button>`:'';
  const st=$('#onlystar');st?.setAttribute('aria-pressed',f.star);
}
const chip=(n,v,cur)=>`<button type="button" data-set="${n}" data-v="${esc(v)}" ${n==='field'?paint(v):''} aria-pressed="${Array.isArray(cur)?cur.includes(v):cur===v}">${esc(v||'همه')}</button>`;
let mode='cards';
function peopleView(){
  const L=LOCK();if(L)f={...f,gender:'',a1:'',a2:'',s1:'',s2:'',work:'',stage:'',split:f.split==='gender'?'':f.split,sort:['score','exp'].includes(f.sort)?f.sort:'score'};
  const P=people(), tools=[...new Set(P.flatMap(p=>(p.soft||[]).map(s=>s[0])))].sort(), works=[...new Set(P.flatMap(p=>(p.links||[]).map(kinds)))];
  const inp=(k,l)=>`<label for="f-${k}">${l}<input id="f-${k}" data-f="${k}" inputmode="numeric" value="${F(f[k])}"></label>`;
  main.innerHTML=`<div class="wrap railw"><div class="kinds" role="group" aria-label="گروه کاری">${kindBtns(P,'data-kind',f.kind)}</div><div class="rail" role="group" aria-label="دسته‌بندی"><button type="button" data-cat="">${ico('folk')}<span>همه<b data-n="field:">${fa(P.length)}</b></span></button>${groups(P).map(([n,G])=>`<button type="button" data-cat="${esc(n)}" ${paint(n)}>${pic(n)}<span>${esc(n)}<b data-n="field:${esc(n)}">${fa(G.length)}</b></span></button>`).join('')}</div>${quickBar(L)}<div id="cath"></div></div><div class="wrap people${mode==='table'?' full':''}"><details class="filters"${innerWidth>1240&&mode!=='table'?' open':''}><summary>جستجو، نرم‌افزار، شهر و فیلترهای بیشتر</summary>
  <fieldset><legend>جستجو</legend><input id="f-q" data-f="q" type="search" placeholder="${L?'مهارت، نرم‌افزار، شاخه…':'نام، مهارت، شرکت…'}" aria-label="جستجو" value="${esc(f.q)}"></fieldset>
  <fieldset><legend>سابقه کار (سال)</legend><div class="two">${inp('e1','از')}${inp('e2','تا')}</div></fieldset>
  <fieldset><legend>نرم‌افزار</legend><select id="f-tool" data-f="tool" aria-label="نرم‌افزار">${opts(tools,f.tool,'همه')}</select></fieldset>
  <fieldset><legend>شهر</legend><select id="f-city" data-f="city" aria-label="شهر">${opts(cities(P).map(c=>c[0]),f.city,'همه شهرها')}</select></fieldset>
  ${L?'':`<fieldset><legend>نمونه‌کار</legend><select id="f-work" data-f="work" aria-label="نمونه‌کار">${opts(['دیده نشده','دیده شده',...works],f.work,'همه')}</select></fieldset>
  <fieldset><legend>مرحله</legend><select id="f-stage" data-f="stage" aria-label="مرحله">${opts(STAGES,f.stage,'همه مراحل')}</select></fieldset>`}
  <fieldset><div class="chips">${L?'':`<button type="button" id="onlystar" aria-pressed="${f.star}">فقط منتخب‌ها</button>`}<button type="button" data-clear>پاک کردن فیلترها</button></div></fieldset></details>
  <div><div class="tools"><h1 id="count"></h1><button type="button" data-back>برگشت</button><div class="seg" role="group" aria-label="نوع نمایش"><button type="button" data-mode="cards" aria-pressed="${mode==='cards'}">کارت</button><button type="button" data-mode="table" aria-pressed="${mode==='table'}">جدول</button></div><select id="f-sort" data-f="sort" aria-label="ترتیب">${Object.entries(sorts).filter(([k])=>!L||k==='score'||k==='exp').map(([k,v])=>`<option value="${k}"${k===f.sort?' selected':''}>${v[0]}</option>`).join('')}</select><select id="f-split" data-f="split" aria-label="جدا کردن فهرست">${[['','همه با هم'],['kind','جدا به گروه کاری'],['field','جدا به شاخه'],...(L?[]:[['gender','زن و مرد جدا']])].map(([k,t])=>`<option value="${k}"${k===f.split?' selected':''}>${t}</option>`).join('')}</select><button type="button" id="csv" hidden>خروجی اکسل</button></div><div id="act"></div><div id="list"></div></div></div>`;
  catHead();list();if(dl&&!L)$('#csv').hidden=false;
}
function catHead(){
  const one1=f.field.length===1?f.field[0]:'';
  const L=people().filter(p=>p.field===one1),ai=L.filter(p=>p.ai??isAI(p)).length,ex=L.filter(p=>p.exp>=5).length;
  $('#cath').innerHTML=one1&&L.length?`<div class="cath" ${paint(one1)}>${pic(one1)}<div class="ct"><h1>${esc(one1)}</h1><p>${ABOUT[one1]||''}</p><div class="row"><button type="button" data-ctop>سه نفر اول را مقایسه کن</button><a class="btn" href="#interview" data-ask="${esc(one1)}">سؤال‌های مصاحبه</a>${window.HOSTED?'<button type="button" data-link>کپی لینک این دسته</button>':''}</div></div>
  <div class="cn"><div><b>${fa(L.length)}</b><span>نفر</span></div><div><b>${nf(median(L.map(p=>p.exp)))}</b><span>سال، میانه سابقه</span></div><div><b>${fa(ex)}</b><span>نفر با ۵ سال یا بیشتر</span></div><div><b>${fa(ai)}</b><span>نفر آشنا به هوش مصنوعی</span></div></div>
  <div class="cu"><span>نرم‌افزارهای رایج:</span>${topTools(L,6).map(t=>`<button type="button" data-addtool="${esc(t)}" aria-pressed="${f.tool===t}"><bdi>${esc(short(t))}</bdi></button>`).join('')}</div></div>`:'';
}
let batch=0;
// the list cut into parts, each under its own heading
const headOf=x=>`<h2 class="cut">${esc(x.cut)}<b>${fa(x.n)} نفر</b></h2>`, item=x=>x.cut?headOf(x):card(x);
function cutUp(L){
  if(!f.split)return L;const g=f.split==='kind'?p=>KIND[kindOf(p)][0]:p=>p[f.split]||'نامشخص',ord=f.split==='kind'?Object.values(KIND).map(k=>k[0]):f.split==='gender'?['زن','مرد','نامشخص']:FIELDS;
  return ord.flatMap(o=>{const G=L.filter(p=>g(p)===o);return G.length?[{cut:o,n:G.length},...G]:[]});
}
const fill=(box,L)=>{const id=++batch,n=scrollY>300||(pos.people||0)>300&&shown!=='people'?L.length:12;box.innerHTML=`<div class="cards">${L.slice(0,n).map(item).join('')}</div>`;const g=box.firstChild;let i=n;const more=()=>{if(id!==batch||!g.isConnected||i>=L.length)return;g.insertAdjacentHTML('beforeend',L.slice(i,i+=8).map(item).join(''));setTimeout(more,24)};setTimeout(more,60)};
const cmpBox=p=>`<label class="cmpl"><input type="checkbox" data-cmp="${esc(p.id)}"${inC(p.id)?' checked':''}>مقایسه</label>`;
const kd=p=>`<span class="kd k-${kindOf(p)}">${KIND[kindOf(p)][0]}</span>`;
const card=p=>{const K=LOCK();return `<article class="card${p.star?' star':''}" ${paint(p.field)}><button type="button" class="open" data-open="${esc(p.id)}">
  <div class="cap">${pic(p.field)}<div><b>${esc(p.name)}</b><span>${esc(p.field)}${p.auto?' (حدس خودکار)':''}</span></div>${ring(score(p))}</div>
  <div class="in"><div class="facts"><div><b>${p.exp?nf(p.exp)+' سال':'–'}</b><span>سابقه</span></div>${K?`<div><b>${esc(p.city||'–')}</b><span>شهر</span></div>`:`<div><b>${money(p)}</b><span>م تومان</span></div>`}<div><b>${p.rating?fa(p.rating)+' از ۵':fa(nlinks(p))}</b><span>${p.rating?'ستاره':'نمونه‌کار'}</span></div></div>${kd(p)}
  ${K?'':`<p class="sm who2">${F(age(p))}</p><p class="sm">${F(p.note||p.head)}</p>`}${softs(p,4)}</div></button>
  ${K?`<div class="foot">${lockBtn('نام و تماس')}${starBtn(p)}${cmpBox(p)}</div>`:`<div class="links pad">${p.mobile?`<button type="button" class="sm2" data-copy="${esc(p.mobile)}"><bdi class="ltr">${esc(p.mobile)}</bdi></button><a class="btn sm2" target="_blank" rel="noopener" href="${esc(wa(p))}">واتساپ</a>`:''}${folio(p,2)}</div><div class="foot">${stageSel(p)}${starBtn(p)}${cmpBox(p)}</div>`}</article>`};
function list(){
  const P=people(), L0=P.filter(match).sort((sorts[f.sort]||sorts.score)[1]), L=cutUp(L0), K=LOCK();paintF(P);
  $('#count').textContent=fa(L0.length)+' نفر';
  if(L.length&&mode!=='table')return fill($('#list'),L);batch++;
  $('#list').innerHTML=!L.length?`<div class="empty">${ico('find')}<h3>کسی با این فیلترها پیدا نشد</h3><button type="button" class="sun" data-clear>پاک کردن فیلترها</button></div>`
  :mode==='table'?`<div class="scroll tbl"><table><thead><tr>${['متقاضی','امتیاز','سابقه',...(K?[]:['جنسیت و سن','حقوق (م تومان)','موبایل']),'شهر','نرم‌افزارهای اصلی','نمونه‌کار',''].map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${L.map(p=>p.cut?`<tr class="cutr"><td colspan="12">${headOf(p)}</td></tr>`:`<tr data-id="${esc(p.id)}"><td><button type="button" class="open who" data-open="${esc(p.id)}"><span class="badge" ${paint(p.field)}>${pic(p.field)}</span><span><b>${esc(p.name)}</b><span class="dim sm">${esc(p.field)}، ${KIND[kindOf(p)][0]}</span></span></button></td><td><b class="big2">${fa(score(p))}</b></td><td><b>${exps(p)}</b></td>${K?'':`<td>${F([p.gender,p.age].filter(Boolean).join('، '))}</td><td><b>${money(p)}</b></td><td class="ltr">${esc(p.mobile||'–')}</td>`}<td>${esc(p.city||'–')}</td><td>${softs(p,3)}</td><td>${p.rating?fa(p.rating)+' ستاره':fa(nlinks(p))+' لینک'}</td><td>${cmpBox(p)}</td></tr>`).join('')}</tbody></table></div>`:'';
}
let topField='';
function topView(){
  const K=LOCK(), ks=Object.keys(W0).filter(k=>!K||k!=='price');
  main.innerHTML=`<div class="wrap sec"><div class="tools"><h1>برترین‌ها</h1><select id="topfield" aria-label="شاخه">${opts(FIELDS,topField,'همه شاخه‌ها')}</select>${K?'':'<button type="button" id="star5" class="sun">۵ نفر اول را منتخب کن</button>'}</div>
  <div id="pod"></div>
  <h2 style="margin-top:34px">چه چیزی مهم‌تر است؟</h2><div class="weights">${ks.map(k=>`<label for="w-${k}">${WN[k]} <span id="wv-${k}">${fa(W[k])}</span><input type="range" id="w-${k}" data-w="${k}" min="0" max="50" step="5" value="${W[k]}"></label>`).join('')}</div>
  <p class="dim sm" style="margin-bottom:22px">با کشیدن هر نوار، رتبه‌ها همان لحظه جابه‌جا می‌شوند. ${K?'امتیاز این‌جا بدون حقوق درخواستی حساب شده است.':'تا وقتی نمونه‌کار کسی ستاره نگرفته، فقط تعداد لینک‌هایش حساب می‌شود و حداکثر نصف امتیاز این بخش را می‌گیرد.'}</p><ol class="tops" id="tops"></ol></div>${foot()}`;tops();
}
const topList=()=>alive(people()).filter(p=>!topField||p.field===topField);
let podKey='';
function tops(){
  const L=topList(), o=$('#tops'), K=LOCK(), was=new Map([...o.children].map(l=>[l.dataset.id,l.getBoundingClientRect().top])), k=L.slice(0,3).map(p=>p.id+score(p)).join();
  if(k!==podKey||!$('#pod').firstChild){podKey=k;$('#pod').innerHTML=podium(L)}
  o.innerHTML=L.slice(0,15).map((p,i)=>{const s=parts(p);return `<li data-id="${esc(p.id)}"><span class="n">${fa(i+1)}</span><span class="badge" ${paint(p.field)}>${pic(p.field)}</span><button type="button" class="open" data-open="${esc(p.id)}"><h3>${esc(p.name)} <span class="pts">${fa(score(p))}</span></h3><p class="sm">${F([p.field,exps(p),p.city,!K&&money(p)+' م تومان'].filter(Boolean).join('، '))}</p>${K?softs(p,3):`<p class="dim sm">${F(p.note||p.head)}</p>`}</button>
  <div class="parts">${Object.keys(W0).filter(k=>!K||k!=='price').map(k=>`<div><span>${WN[k]}</span><span class="meter"><i style="width:${s[k]*100}%"></i></span></div>`).join('')}</div>${K?cmpBox(p):starBtn(p)}</li>`}).join('');
  if(!still&&!lite)for(const l of o.children){const a=was.get(l.dataset.id),d=a==null?60:a-l.getBoundingClientRect().top;if(was.size&&d)l.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:450,easing:'cubic-bezier(.2,.9,.25,1)'})}
}
function stagesView(){
  const P=people();
  main.innerHTML=`<div class="wrap sec"><h1>مراحل استخدام</h1><p class="dim">کارت‌ها را بکش، یا مرحله را از منوی هر کارت عوض کن.</p><div class="kan">${STAGES.map(s=>{const L=P.filter(p=>p.stage===s).sort((a,b)=>b.star-a.star||score(b)-score(a));return `<section class="lane" data-lane="${s}"><h2>${s}<span>${fa(L.length)}</span></h2>${L.map(p=>`<div class="tick" draggable="true" data-drag="${esc(p.id)}" ${paint(p.field)}><button type="button" class="open" data-open="${esc(p.id)}"><b>${esc(p.name)}</b>${p.star?'<span class="st">منتخب</span>':''}<span class="dim sm">${esc(p.field)}، امتیاز ${fa(score(p))}</span></button>${stageSel(p)}</div>`).join('')}</section>`}).join('')}</div>${window.HOSTED?`<div class="manage"><h3>بردن کارهایت به دستگاه دیگر</h3><p class="sm">ستاره‌ها، یادداشت‌ها، مرحله‌ها، قرارها و تیم‌ها فقط در همین مرورگر هستند. فایل پشتیبان را بگیر و در دستگاه دیگر باز کن.</p><div class="row"><button type="button" class="sun" data-backup>گرفتن فایل پشتیبان</button><label class="btn white" for="restore">باز کردن فایل پشتیبان</label><input type="file" id="restore" accept=".json" class="vh"></div></div>`:''}</div>`;
}

/* compare */
// cgr: the category being compared, 'f:field' or 'k:working group'; '' means anybody with anybody
let cgr='',cby=0,call=false,stash=null;
const inG=p=>!cgr||(cgr[0]==='f'?p.field===cgr.slice(2):kindOf(p)===cgr.slice(2)), gname=()=>cgr[0]==='k'?KIND[cgr.slice(2)][0]:cgr.slice(2);
function pickG(v){
  if(v===cgr)return;if(!cgr&&!autoC)stash=[...cmp];cgr=v;cby=0;call=false;
  if(v){cmp=new Set(alive(people()).filter(inG).slice(0,3).map(p=>p.id));autoC=true}else{cmp=new Set((stash||[]).filter(id=>cands.has(id)));autoC=!cmp.size;stash=null}
  ver++;if(shown==='compare')draw();
}
function groupTable(G,M){
  const top=M.map(([,g,,,low])=>{const v=G.map(g).filter(x=>x>0);return v.length<2?null:low?Math.min(...v):Math.max(...v)}),m=M[cby]||M[0],low=m[4];
  const S=[...G].sort((a,b)=>{const x=m[1](a),y=m[1](b);return low?(x||1e9)-(y||1e9):y-x}),L=call?S:S.slice(0,8);
  return `<section class="gt"><div class="head"><h2>${esc(gname())}، ${fa(G.length)} نفر</h2><button type="button" class="sun" data-side ${cmp.size?'':'disabled'}>${fa(cmp.size)} نفر انتخابی کنار هم</button></div>
  <p class="dim">روی عنوان هر ستون بزن تا به همان ترتیب شوند. بهترین هر ستون زرد است. تا ۴ نفر را برای مقایسه دقیق انتخاب کن.</p>
  <div class="scroll tbl"><table><thead><tr><th>نفر</th><th>انتخاب</th>${M.map((x,i)=>`<th aria-sort="${x===m?low?'ascending':'descending':'none'}"><button type="button" data-cby="${i}" aria-pressed="${x===m}">${x[0]}</button></th>`).join('')}${LOCK()?'':'<th>جنسیت و سن</th>'}<th>شهر</th><th>نرم‌افزارهای اصلی</th></tr></thead><tbody>${L.map((p,i)=>`<tr class="${cmp.has(p.id)?'on':''}"><td><button type="button" class="open" data-open="${esc(p.id)}"><b>${fa(i+1)}. ${esc(p.name)}</b></button></td><td><button type="button" class="cin" data-cin="${esc(p.id)}" aria-pressed="${cmp.has(p.id)}" aria-label="انتخاب ${esc(p.name)}">${cmp.has(p.id)?'✓':'+'}</button></td>${M.map(([,g,fmt],j)=>{const v=g(p);return `<td>${v&&v===top[j]?`<span class="bst">${fmt(v,p)}</span>`:fmt(v,p)}</td>`}).join('')}${LOCK()?'':`<td>${F([p.gender,p.age].filter(Boolean).join('، '))}</td>`}<td>${esc(p.city||'–')}</td><td>${softs(p,3)}</td></tr>`).join('')}</tbody></table></div>${S.length>8?`<button type="button" data-call>${call?'فقط ۸ نفر اول':`دیدن همه ${fa(S.length)} نفر`}</button>`:''}</section>`;
}
// the categories themselves, side by side
function groupsTable(P){
  const K=LOCK(),avg=L=>Math.round(L.reduce((a,p)=>a+score(p),0)/L.length);
  return `<section class="gt"><h2>خود دسته‌ها کنار هم</h2><p class="dim">روی نام هر دسته بزن تا نفرات همان دسته با هم مقایسه شوند.</p><div class="scroll tbl"><table><thead><tr>${['دسته','نفر','میانگین امتیاز','میانه سابقه',...(K?[]:['میانه کف حقوق (م تومان)']),'نرم‌افزارهای رایج'].map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${groups(P).map(([n,G])=>`<tr><td><button type="button" class="open" data-cgr="f:${esc(n)}"><b>${esc(n)}</b></button></td><td><b>${fa(G.length)}</b></td><td>${fa(avg(G))} از ۱۰۰</td><td>${nf(median(G.map(p=>p.exp)))} سال</td>${K?'':`<td>${nf(median(G.map(p=>p.smin)))}</td>`}<td><div class="tg">${topTools(G,3).map(t=>`<bdi>${esc(short(t))}</bdi>`).join('')}</div></td></tr>`).join('')}</tbody></table></div></section>`;
}
function compareView(){
  const A=alive(people()), K=LOCK();if(cgr&&[...cmp].map(one).some(p=>p&&!inG(p)))cgr='',stash=null;
  const P=A.filter(inG);if(!cmp.size&&!cgr){autoC=true;P.slice(0,3).forEach(p=>cmp.add(p.id))}
  const L=[...cmp].map(one).filter(Boolean).slice(0,4), n=L.length, tool=p=>main3(p).reduce((a,s)=>a+s[1],0);
  const M=[['امتیاز کل',score,v=>fa(v)+' از ۱۰۰',100],['سابقه کار',p=>p.exp||0,v=>v?nf(v)+' سال':'ثبت نشده'],['قدرت نرم‌افزار',tool,(v,p)=>fa(main3(p).length)+' نرم‌افزار'],['نمونه‌کار',p=>p.rating?p.rating*10:nlinks(p),(v,p)=>p.rating?fa(p.rating)+' ستاره':fa(nlinks(p))+' لینک'],...(K?[]:[['حقوق درخواستی',p=>p.smin||0,(v,p)=>money(p)+(p.smin?' م تومان':''),0,true]])];
  const best=(g,low)=>{const v=L.map(g).filter(x=>x>0);if(v.length<2)return null;const b=low?Math.min(...v):Math.max(...v);return v.every(x=>x===b)?null:b};
  const wins=L.map(p=>M.filter(([,g,,,low])=>best(g,low)!=null&&g(p)===best(g,low)).map(m=>m[4]?'حقوق کمتر':m[0]));
  const row=(t,cells)=>`<h3 class="cl">${t}</h3>${cells.join('')}`, cell=(p,h,c='')=>`<div class="cc ${c}">${h}</div>`;
  const U=Object.entries(L.flatMap(main3).reduce((a,s)=>(a[s[0]]=(a[s[0]]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]).slice(0,14).map(x=>x[0]);
  main.innerHTML=`<div class="wrap sec"><div class="tools"><h1>مقایسه</h1>${n<4?`<select id="addcmp" aria-label="اضافه کردن نفر"><option value="">اضافه کردن نفر…</option>${P.filter(p=>!cmp.has(p.id)).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}، ${esc(p.field)}، امتیاز ${fa(score(p))}</option>`).join('')}</select>`:'<span class="dim">چهار نفر کامل شد</span>'}${n?`<button type="button" id="nocmp">خالی کردن</button>${window.HOSTED?'<button type="button" data-print>چاپ یا PDF</button>':''}`:''}</div>
  <p class="cq">کدام دسته را با هم مقایسه کنیم؟</p><div class="rail" role="group" aria-label="دسته برای مقایسه"><button type="button" data-cgr="" aria-pressed="${!cgr}">${ico('folk')}<span>نفرات دلخواه<b>${fa(A.length)}</b></span></button>${groups(A).map(([n,G])=>`<button type="button" data-cgr="f:${esc(n)}" ${paint(n)} aria-pressed="${cgr==='f:'+n}">${pic(n)}<span>${esc(n)}<b>${fa(G.length)}</b></span></button>`).join('')}</div>
  <div class="kpick" role="group" aria-label="گروه کاری">${Object.keys(KIND).map(k=>`<button type="button" class="kd k-${k}" data-cgr="k:${k}" aria-pressed="${cgr==='k:'+k}">${KIND[k][0]}، ${fa(A.filter(p=>kindOf(p)===k).length)}</button>`).join('')}</div>
  ${cgr?groupTable(P,M)+'<h2 id="side">مقایسه دقیق نفرات انتخابی</h2>':''}
  ${!n?`<div class="empty">${ico('scale')}<h2>دو تا چهار نفر را انتخاب کن</h2></div>`:`<div class="scroll cmpw"><div class="cg" style="--n:${n}">
  ${L.map((p,i)=>`<div class="cx" ${paint(p.field)}><button type="button" class="rm" data-rm="${esc(p.id)}" aria-label="حذف ${esc(p.name)}">×</button>${pic(p.field)}<button type="button" class="open" data-open="${esc(p.id)}"><b>${esc(p.name)}</b><span>${esc(p.field)}</span></button><p class="win">${wins[i].length?'جلوتر در: '+wins[i].join('، '):'در هیچ معیاری اول نیست'}</p></div>`).join('')}
  ${M.map(([t,g,fmt,cap,low])=>{const mx=cap||Math.max(1,...L.map(g)),b=best(g,low);return row(t+(low?' (کمتر بهتر)':''),L.map(p=>{const v=g(p),w=b!=null&&v===b;return cell(p,`<div class="cv"><b>${fmt(v,p)}</b>${w?'<span class="bst">بهترین</span>':''}</div><span class="meter" ${paint(p.field)}><i style="width:${v/mx*100}%"></i></span>`,w?'w':'')}))}).join('')}
  ${row('نرم‌افزارها',L.map(p=>cell(p,`<ul class="mx">${U.map(u=>{const s=(p.soft||[]).find(x=>x[0]===u);return `<li class="${s?'':'no'}"><bdi>${esc(short(u))}</bdi>${dots(s?s[1]:0)}</li>`}).join('')}</ul>`)))}
  ${row('مشخصات',L.map(p=>cell(p,`${kd(p)}<p>${F(K?p.city||'–':age(p))}</p>${K?`<div class="tags">${(p.tags||[]).map(t=>`<span>${esc(t)}</span>`).join('')}</div>${lockBtn('نام، سن و تماس')}`:`<p class="dim sm">${F(p.note||p.head)}</p>`}`)))}
  ${K?'':row('سابقه کار',L.map(p=>cell(p,(p.jobs||[]).slice(0,3).map(j=>`<p class="sm"><b>${F(j.t)}</b><br>${F(j.c)}<br><span class="dim">${F(j.d)}</span></p>`).join('')||'<p class="dim sm">ثبت نشده</p>')))+row('نمونه‌کار و تماس',L.map(p=>cell(p,`<div class="links">${folio(p,6)}</div><div class="links">${p.mobile?`<button type="button" class="sm2" data-copy="${esc(p.mobile)}"><bdi class="ltr">${esc(p.mobile)}</bdi></button><a class="btn sm2" target="_blank" rel="noopener" href="${esc(wa(p))}">واتساپ</a>`:''}</div>${p.memo?`<p class="sm">${esc(p.memo)}</p>`:''}${starBtn(p)}`)))}</div></div>`}${cgr?'':groupsTable(A)}</div>${foot()}`;
}

/* statistics */
function statsView(){
  const P=people(),K=LOCK(),W2=P.filter(p=>p.gender==='زن').length,M2=P.filter(p=>p.gender==='مرد').length;
  const colm=(rows,attr)=>{const m=Math.max(1,...rows.map(r=>r[1]));return `<div class="colsch">${rows.map(([l,v,k])=>`<button type="button" ${attr}="${k}" style="--h:${v/m*76}%"><b>${fa(v)}</b><i></i>${l}</button>`).join('')}</div>`};
  const hb=(rows,attr,fmt=v=>fa(v))=>{const m=Math.max(1,...rows.map(r=>r[1]));return `<div class="hbars">${rows.map(c=>`<button type="button" ${attr}="${esc(c[0])}"><span>${esc(short(c[0]))}</span><i style="width:${c[1]/m*100}%${attr==='data-field'?';background:'+look(c[0])[1]:''}"></i><span>${fmt(c[1])}</span></button>`).join('')}</div>`};
  const tl=Object.entries(P.flatMap(p=>main3(p).map(s=>s[0])).reduce((a,s)=>(a[s]=(a[s]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]).slice(0,8), by=g=>FIELDS.map(n=>[n,g(P.filter(p=>p.field===n))]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
  const facts=[[P.length,'متقاضی'],[median(P.map(p=>p.exp)),'سال، میانه سابقه'],[P.filter(p=>p.ai??isAI(p)).length,'نفر با تجربه هوش مصنوعی'],[P.filter(p=>nlinks(p)).length,'نفر با لینک نمونه‌کار'],...(K?[]:[[median(P.filter(p=>p.smin).map(p=>p.smin)),'میلیون تومان، میانه کف حقوق']])];
  main.innerHTML=`<div class="wrap sec"><div class="title">${ico('bars')}<div><h1>آمار متقاضی‌ها</h1><p class="dim">روی هر ستون یا نوار بزن تا همان نفرات باز شوند.</p></div></div>
  <div class="nums">${facts.map(([v,l])=>`<div><b>${nf(v)}</b><span>${l}</span></div>`).join('')}</div>
  <section class="kst"><h2>گروه‌های کاری کنار هم</h2><div class="scroll"><table><thead><tr>${['گروه','نفر','میانه سابقه',...(K?[]:['زن','مرد','میانه سن','میانه کف حقوق (م تومان)'])].map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${Object.keys(KIND).map(k=>{const G=P.filter(p=>kindOf(p)===k),c=g=>fa(G.filter(p=>p.gender===g).length);return `<tr><td><button type="button" class="kd k-${k}" data-kindgo="${k}">${KIND[k][0]}</button></td><td><b>${fa(G.length)}</b></td><td>${nf(median(G.map(p=>p.exp)))} سال</td>${K?'':`<td>${c('زن')}</td><td>${c('مرد')}</td><td>${nf(median(G.map(p=>p.age)))}</td><td>${nf(median(G.map(p=>p.smin)))}</td>`}</tr>`}).join('')}</tbody></table></div></section>
  <div class="cols"><section><h2>نفرات هر شاخه</h2>${hb(by(L=>L.length),'data-field')}</section><section><h2>میانه سابقه هر شاخه</h2>${hb(by(L=>median(L.map(p=>p.exp))),'data-field',v=>nf(v))}</section>
  <section><h2>سابقه کار (سال)</h2>${colm(EXP.map((a,i)=>[a[0].replace(' سال',''),P.filter(p=>(p.exp||0)>=a[1]&&(p.exp||0)<a[2]).length,i]),'data-exp')}</section><section><h2>نرم‌افزارهای پرتکرار</h2>${hb(tl,'data-tool')}</section>
  <section><h2>شهر</h2>${hb(cities(P).slice(0,6),'data-city')}</section>
  ${K?`<section class="lockbox">${ico('lock')}<h3>سن، جنسیت و حقوق</h3><p>این آمار بعد از ورود دیده می‌شود.</p>${lockBtn('ورود با رمز','btn')}</section>`:`<section><h2>میانه کف حقوق هر شاخه (م تومان)</h2>${hb(by(L=>median(L.filter(p=>p.smin).map(p=>p.smin))),'data-field',v=>nf(v))}</section><section><h2>سن</h2>${colm(AGES.map((a,i)=>[a[0],P.filter(p=>p.age>=a[1]&&p.age<=a[2]).length,i]),'data-age')}</section><section><h2>زن و مرد</h2><div class="split"><button type="button" data-gen="زن" style="--n:${W2}">زن<span>${fa(W2)}</span></button><button type="button" data-gen="مرد" style="--n:${M2}">مرد<span>${fa(M2)}</span></button></div></section>`}</div></div>${foot()}`;
}
/* finder: say what the job needs, see who fits and why */
const JOBS=[['تدوینگر ریلز',{field:['موشن و تدوین','تدوین و فیلم‌برداری'],tools:['Adobe Premiere','Adobe After Effects'],exp:2}],['موشن‌کار',{field:['موشن و گرافیک','موشن و تدوین'],tools:['Adobe After Effects','Adobe Illustrator'],exp:3}],['سازنده ویدیو با هوش مصنوعی',{field:['ویدیو با هوش مصنوعی'],tools:['Generative AI – Video & Avatar','Adobe Premiere'],exp:1}],['سه‌بعدی‌کار',{field:['انیمیشن و سه‌بعدی'],tools:['Blender','Cinema 4D'],exp:2}],['گرافیست',{field:['گرافیک و تصویرسازی','موشن و گرافیک'],tools:['Adobe Photoshop','Adobe Illustrator'],exp:2}],['مسئول محتوا',{field:['محتوا و سوشال'],tools:['Adobe Photoshop'],exp:1}]];
const N0={job:'',field:[],kind:'',q:'',tools:[],exp:0,city:'',budget:'',gender:'',a1:'',a2:''};let need={...N0},more=10;
// category, words, gender and age decide who is in the list; the rest decides the order
const hard=p=>(!need.field.length||need.field.includes(p.field))&&(!need.kind||kindOf(p)===need.kind)&&words(p,need.q)&&(LOCK()||(!need.gender||p.gender===need.gender)&&within(p.age,need.a1,need.a2));
const found=()=>alive(people()).filter(hard).map(fit).sort((a,b)=>b.v-a.v||score(b.p)-score(a.p));
function fit(p){
  const R=[];
  for(const t of need.tools){const l=(p.soft||[]).find(s=>s[0]===t)?.[1]||0;R.push([40/need.tools.length,l?[0,.5,.8,1][l]:0,`<bdi>${esc(short(t))}</bdi>`])}
  if(need.exp)R.push([20,Math.min((p.exp||0)/need.exp,1),p.exp?nf(p.exp)+' سال سابقه':'سابقه ثبت نشده']);
  if(need.city)R.push([10,town(p)===need.city?1:0,need.city]);
  if(need.budget&&!LOCK())R.push([15,!p.smin?.4:p.smin<=+need.budget?1:Math.max(0,1-(p.smin-need.budget)/need.budget*2),p.smin?money(p)+' م تومان':'حقوق نامعلوم']);
  const t=R.reduce((a,r)=>a+r[0],0);return {p,R,v:t?Math.round(R.reduce((a,r)=>a+r[0]*r[1],0)/t*100):0};
}
function matchView(){
  const P=people(),K=LOCK(),num=(id,k,ph,t)=>`<input id="${id}" data-nn="${k}" inputmode="numeric" placeholder="${ph}" aria-label="${t}" value="${F(need[k])}">`,row=(t,u,id,inp='')=>`<div class="qr" role="group" aria-label="${t}"><span class="ql">${t}${u?`<small>${u}</small>`:''}</span>${inp?`<span class="ft2">${inp}</span>`:''}<div class="qs" id="${id}"></div></div>`;
  main.innerHTML=`<div class="wrap sec fnd"><div class="title">${ico('find')}<div><h1>پیدا کردن نفر مناسب</h1><p class="dim">اول دسته را بزن، بعد هر شرطی که برایت مهم است. نتیجه همان لحظه عوض می‌شود.</p></div></div>
  <h2 class="stp"><b>۱</b>چه دسته‌ای می‌خواهی؟</h2><div class="rail" id="nf" role="group" aria-label="دسته"></div><div class="kpick" id="nk" role="group" aria-label="گروه کاری"></div><button type="button" class="sun jump" data-jump hidden></button>
  <h2 class="stp"><b>۲</b>چه چیزهایی مهم است؟</h2><div class="qbar"><div class="qr"><span class="ql">کار آماده</span><div class="qs" id="jobs"></div></div>
  <div class="qr"><label class="ql" for="nq">کلمه</label><div class="qs"><input id="nq" type="search" placeholder="${K?'مثلاً بلندر، ریلز، لوگو':'نام، مهارت یا شرکت'}" value="${esc(need.q)}"></div></div>
  ${row('نرم‌افزار','','nt')}${row('سابقه','حداقل','ne')}${row('شهر','','nc')}${K?`<div class="qr"><span class="ql">قفل<small>با رمز باز می‌شود</small></span><div class="qs">${['حقوق','سن','زن و مرد'].map(t=>lockBtn(t)).join('')}</div></div>`:row('حقوق تا','میلیون تومان','nb',num('nbud','budget','تا','حقوق تا'))+row('سن','سال','na',num('na1','a1','از','سن از')+num('na2','a2','تا','سن تا'))+row('جنسیت','','ng')}</div>
  <h2 class="stp" id="s3"><b>۳</b>این‌ها پیدا شدند</h2><div id="hits"></div></div>${foot()}`;hits();
}
function hits(){
  const K=LOCK(),P=alive(people()),G=need.field.length||need.kind?P.filter(p=>(!need.field.length||need.field.includes(p.field))&&(!need.kind||kindOf(p)===need.kind)):P,T=[...new Set([...need.tools,...topTools(G,12)])];
  const b=(k,v,on,t,x='')=>`<button type="button" data-${k}="${esc(v)}" aria-pressed="${on}" ${x}>${t||esc(v)}</button>`,put=(id,h)=>{const e=$(id);if(!e)return;const x=e.scrollLeft;e.innerHTML=h;e.scrollLeft=x};
  put('#jobs',JOBS.map(([n],i)=>b('job',i,need.job===n,n)).join(''));
  put('#nf',`<button type="button" data-nfield="" aria-pressed="${!need.field.length}">${ico('folk')}<span>همه<b>${fa(P.length)}</b></span></button>`+groups(P).map(([n,L])=>b('nfield',n,need.field.includes(n),`${pic(n)}<span>${esc(n)}<b>${fa(L.length)}</b></span>`,paint(n))).join(''));
  put('#nk',Object.keys(KIND).map(k=>b('nkind',k,need.kind===k,KIND[k][0],`class="kd k-${k}"`)).join(''));
  put('#nt',T.map(t=>b('ntool',t,need.tools.includes(t),`<bdi>${esc(short(t))}</bdi>`)).join(''));
  put('#ne',[0,1,2,3,5,10].map(n=>b('nexp',n,need.exp===n,n?fa(n)+' سال':'مهم نیست')).join(''));
  put('#nc',cities(P).map(c=>c[0]).filter(c=>c!=='شهرهای دیگر'&&c!=='نامشخص').slice(0,8).map(c=>b('ncity',c,need.city===c)).join(''));
  put('#nb',['25','35','45','60'].map(v=>b('nbud',v,need.budget===v,fa(v))).join(''));
  put('#na',ROWS.age[0].map((x,i)=>b('nage',i,need.a1===x[1]&&need.a2===x[2]&&(x[1]||x[2])!=='',x[0])).join(''));
  put('#ng',['زن','مرد'].map(v=>b('ngen',v,need.gender===v)).join(''));
  for(const e of $$('[data-nn]'))if(e!==document.activeElement)e.value=fa(need[e.dataset.nn]);
  const pre=need.tools.length||need.exp||need.city||need.budget&&!K,any=pre||need.field.length||need.kind||need.q.trim()||!K&&(need.gender||need.a1!==''||need.a2!==''),H=any?found():[],L=H.slice(0,more);
  const g=need.field.length===1&&!need.kind?'f:'+need.field[0]:need.kind&&!need.field.length?'k:'+need.kind:'';
  const j=$('.jump');j.hidden=!H.length;j.textContent=`${fa(H.length)} نفر پیدا شد، نشانم بده`;
  $('#hits').innerHTML=!any?`<div class="empty">${ico('folk')}<h3>هنوز چیزی انتخاب نکرده‌ای</h3><p>از بالا یک دسته را بزن، مثلاً «تدوین و فیلم‌برداری».</p></div>`:!H.length?`<div class="empty">${ico('find')}<h3>کسی با این دسته و شرط‌ها پیدا نشد</h3><button type="button" class="sun" data-nclear>از نو</button></div>`
  :`<div class="tools"><h2>${fa(H.length)} نفر${pre?'، نزدیک‌ترین‌ها اول':''}</h2>${H.length>1?`<button type="button" class="sun" data-hcmp>مقایسه ${H.length>2?'سه':'دو'} نفر اول</button>`:''}${g&&H.length>1?`<button type="button" data-hgrp="${esc(g)}">مقایسه همه این دسته</button>`:''}<button type="button" data-nclear>از نو</button></div><p class="dim hlp">هر کس را خواستی با «مقایسه» علامت بزن، بعد دکمه «مقایسه کن» را پایین صفحه بزن.</p>
  <ol class="hitl">${L.map(({p,R,v})=>`<li class="hit" ${paint(p.field)}><span class="badge">${pic(p.field)}</span><button type="button" class="open" data-open="${esc(p.id)}"><h3>${esc(p.name)}</h3><span class="sm dim">${esc([p.field,exps(p)+(p.exp?' سابقه':''),p.city&&town(p),...(K?[]:[p.age&&fa(p.age)+' ساله',money(p)+' م تومان'])].filter(Boolean).join('، '))}</span>${R.length?`<span class="why">${R.map(([,x,t])=>`<span class="${x>=.8?'y':x>0?'h':'z'}">${x>=.8?'✓':x>0?'≈':'✕'} ${t}</span>`).join('')}</span>`:softs(p,3)}</button><b class="pc2">${pre?fa(v)+'٪':fa(score(p))}<small>${pre?'تناسب':'امتیاز'}</small></b>${cmpBox(p)}</li>`).join('')}</ol>${H.length>more?`<button type="button" data-hmore>دیدن ${fa(Math.min(10,H.length-more))} نفر بعدی</button>`:''}${R1(pre)}`;
}
const R1=pre=>pre?'<p class="sm dim">✓ یعنی دارد، ≈ یعنی تا حدی، ✕ یعنی در رزومه نیامده. سن و جنسیت در درصد اثری ندارند.</p>':'';
const tog=(L,v)=>L.includes(v)?L.filter(x=>x!==v):[...L,v];
function needClick(D){
  const m=more;more=10;
  if(D.job){const [n,o]=JOBS[D.job];need=need.job===n?{...N0}:{...N0,...o,job:n,city:need.city,budget:need.budget,gender:need.gender,a1:need.a1,a2:need.a2}}
  else if('nfield' in D)need={...need,job:'',field:D.nfield?tog(need.field,D.nfield):[]};else if(D.ntool)need={...need,job:'',tools:tog(need.tools,D.ntool)};
  else if(D.nkind)need.kind=need.kind===D.nkind?'':D.nkind;else if(D.nexp)need.exp=+D.nexp;else if(D.ncity)need.city=need.city===D.ncity?'':D.ncity;else if(D.nbud)need.budget=need.budget===D.nbud?'':D.nbud;else if(D.ngen)need.gender=need.gender===D.ngen?'':D.ngen;
  else if(D.nage){const x=ROWS.age[0][D.nage],on=need.a1===x[1]&&need.a2===x[2];need.a1=on?'':x[1];need.a2=on?'':x[2]}
  else if('hmore' in D)more=m+10;
  else if(D.hgrp){cgr='';autoC=true;pickG(D.hgrp);fresh('compare');return true}
  else if('nclear' in D){need={...N0};relock=true;draw();return true}
  else if('hcmp' in D){autoC=false;cgr='';cmp=new Set(found().slice(0,3).map(x=>x.p.id));ver++;fresh('compare');return true}
  else{more=m;return false}const a=document.activeElement?.dataset,k=a&&Object.keys(a)[0],v=k&&a[k];hits();if(k)$$(`[data-${k}]`,main).find(x=>x.dataset[k]===v)?.focus({preventScroll:true});return true;
}
let nt=0;function needInput(e){if(e.id==='nq')need.q=e.value;else if(e.dataset.nn)need[e.dataset.nn]=digits(e.value);else return false;more=10;clearTimeout(nt);nt=setTimeout(()=>{if(shown==='match')hits()},130);return true}
/* picks */
function picksView(){
  const L=people().filter(p=>p.star).sort(sorts.score[1]);
  main.innerHTML=`<div class="wrap sec"><div class="title">${ico('star')}<div><h1>منتخب‌ها</h1><p class="dim">${L.length?fa(L.length)+' نفری که انتخاب کرده‌ای.':'هر کسی را با دکمه «انتخاب» اینجا نگه دار.'}</p></div>${L.length?`<div class="row"><button type="button" class="sun" data-pteam>ساختن تیم از این‌ها</button>${L.length>1?'<button type="button" data-pcmp>مقایسه</button>':''}</div>`:''}</div>
  ${L.length?`<div class="cards">${L.map(card).join('')}</div>`:`<div class="empty">${ico('folk')}<h2>هنوز کسی انتخاب نشده</h2><div class="row"><a class="btn sun" href="#best">دیدن برترین‌ها</a><a class="btn" href="#people">همه متقاضیان</a></div></div>`}</div>${foot()}`;
}
/* team builder */
const KIT=[['تیم ریلز و سوشال',['محتوا و سوشال','موشن و تدوین','ویدیو با هوش مصنوعی','گرافیک و تصویرسازی']],['تیم موشن و سه‌بعدی',['موشن و گرافیک','موشن و تدوین','انیمیشن و سه‌بعدی','گرافیک و تصویرسازی']],['تیم تولید ویدیو',['تدوین و فیلم‌برداری','تدوین و فیلم‌برداری','موشن و تدوین','محتوا و سوشال']],['تیم خالی',['']]];
const team=()=>teams[tcur], mate=s=>s.id&&one(s.id);
const keepT=()=>{ver++;write('settings/teams',{list:teams})};
const newTeam=(name,R)=>{teams=[...teams,{name,budget:0,slots:R.map(role=>({role,id:null}))}];tcur=teams.length-1};
let slotAt=0;
const inTeam=()=>new Set((team()?.slots||[]).map(s=>s.id).filter(Boolean));
function autofill(all){
  const T=team();if(all)T.slots.forEach(s=>s.id=null);const used=inTeam(),P=alive(people()),mine=[];
  for(const s of T.slots)if(!mate(s)){const c=P.find(p=>!used.has(p.id)&&(!s.role||p.field===s.role));if(c){s.id=c.id;used.add(c.id);mine.push(s)}}
  if(LOCK()||!T.budget)return;
  const sum=()=>T.slots.reduce((a,s)=>a+(mate(s)?.smin||0),0);
  for(let n=0;n<40&&sum()>T.budget;n++){let best=null;for(const s of mine){const o=mate(s);for(const p of P){if(used.has(p.id)||!p.smin||p.smin>=(o.smin||0)||(s.role&&p.field!==s.role))continue;const v=(Math.min(o.smin-p.smin,sum()-T.budget))/(Math.max(0,score(o)-score(p))+1);if(!best||v>best.v)best={v,s,p,o}}}if(!best)break;used.delete(best.o.id);best.s.id=best.p.id;used.add(best.p.id)}
}
function teamView(){
  const K=LOCK(),T=team();
  if(!T){main.innerHTML=`<div class="wrap sec"><div class="title">${ico('team')}<div><h1>تیم‌ساز</h1><p class="dim">یک مدل را انتخاب کن. جاها را بعداً هر طور خواستی عوض می‌کنی.</p></div></div><div class="kits">${KIT.map((k,i)=>`<button type="button" data-kit="${i}"><b>${k[0]}</b><span class="kr">${k[1][0]?k[1].map(r=>`<span ${paint(r)}>${pic(r)}</span>`).join(''):`<span style="--c:#eef0ff">${ico('team')}</span>`}</span><small>${k[1][0]?k[1].join('، '):'از اول خودت بچین'}</small></button>`).join('')}</div></div>${foot()}`;return}
  const M=T.slots.map(mate).filter(Boolean),lo=M.reduce((a,p)=>a+(p.smin||0),0),hi=M.reduce((a,p)=>a+(p.smax||p.smin||0),0),no=M.filter(p=>!p.smin).length,ex=M.reduce((a,p)=>a+(p.exp||0),0),avg=M.length?Math.round(M.reduce((a,p)=>a+score(p),0)/M.length):0;
  const sk=Object.entries(M.flatMap((p,i)=>main3(p).map(s=>[s[0],p,s[1]])).reduce((a,[n,p,l])=>((a[n]??=[]).push([p,l]),a),{})).sort((a,b)=>b[1].length-a[1].length||b[1][0][1]-a[1][0][1]).slice(0,12),over=T.budget&&lo>T.budget;
  main.innerHTML=`<div class="wrap sec"><div class="title">${ico('team')}<div><h1><input id="tname" aria-label="نام تیم" value="${esc(T.name)}"></h1></div><div class="row">${teams.length>1?`<select id="tsel" aria-label="تیم‌ها">${teams.map((t,i)=>`<option value="${i}"${i===tcur?' selected':''}>${esc(t.name)}</option>`).join('')}</select>`:''}<button type="button" data-tnew>تیم تازه</button><button type="button" data-tdel>حذف این تیم</button></div></div>
  <div class="tgrid"><div><div class="slots">${T.slots.map((s,i)=>{const p=mate(s);return `<div class="slot${p?'':' free'}" data-slot="${i}" ${paint(p?.field||s.role)}><button type="button" class="open" data-pick="${i}">${p||s.role?pic(p?.field||s.role):ico('find')}<span><small>${esc(s.role||'هر شاخه‌ای')}</small><b>${p?esc(p.name):'انتخاب کن'}</b>${p?`<span class="sm">${exps(p)} سابقه${K?'':'، '+money(p)+' م تومان'}</span>`:''}</span></button>${p?ring(score(p)):''}<div class="row">${p?`<button type="button" class="sm2" data-open="${esc(p.id)}">پرونده</button><button type="button" class="sm2" data-pick="${i}">عوض کن</button>`:''}<button type="button" class="sm2" data-unslot="${i}">${p?'بردار':'حذف جا'}</button></div></div>`}).join('')}
  <div class="slot add"><label for="addrole">جای تازه</label><select id="addrole"><option value="">شاخه را انتخاب کن…</option><option value="*">هر شاخه‌ای</option>${opts(FIELDS)}</select></div></div>
  <div class="row" style="margin-top:18px"><button type="button" class="sun" data-auto="${M.length===T.slots.length?1:0}">${M.length===T.slots.length?'پیشنهاد دوباره از اول':'جاهای خالی را خودت پر کن'}</button>${M.length>1?'<button type="button" data-tcmp>مقایسه اعضا</button>':''}${M.length?'<button type="button" data-tcopy>کپی فهرست تیم</button>':''}</div></div>
  <aside class="tsum"><div class="nums"><div><b>${fa(M.length)} از ${fa(T.slots.length)}</b><span>نفر</span></div><div><b>${nf(+ex.toFixed(1))}</b><span>سال سابقه با هم</span></div><div><b>${fa(avg)}</b><span>میانگین امتیاز</span></div></div>
  ${K?`<div class="lbud"><h3>هزینه تیم</h3><p class="sm">حقوق نفرات و بودجه بعد از ورود دیده می‌شود.</p>${lockBtn('ورود با رمز')}</div>`:`<div><h3><label for="tbud">بودجه ماهانه (میلیون تومان)</label></h3><input id="tbud" inputmode="numeric" placeholder="مثلاً ۱۵۰" value="${T.budget?fa(T.budget):''}"><p class="cost${over?' over':''}"><b>${fa(lo)} تا ${fa(hi)}</b> میلیون${T.budget?lo===T.budget?'، درست به اندازه بودجه':over?`، ${fa(lo-T.budget)} بیشتر از بودجه`:`، ${fa(T.budget-lo)} زیر بودجه از کف حقوق`:''}</p>${T.budget?`<span class="meter${over?' over':''}"><i style="width:${Math.min(100,lo/T.budget*100)}%"></i></span>`:''}${no?`<p class="sm dim">حقوق ${fa(no)} نفر معلوم نیست و در جمع نیامده.</p>`:''}</div>`}
  <div><h3>مهارت‌های تیم</h3>${sk.length?`<ul class="mx">${sk.map(([n,L])=>`<li><bdi>${esc(short(n))}</bdi><span class="who3">${L.map(([p,l])=>`<i title="${esc(p.name)}، ${['','مقدماتی','متوسط','پیشرفته'][l]}" ${paint(p.field)} class="l${l}"></i>`).join('')}</span></li>`).join('')}</ul><p class="sm dim">هر دایره یک نفر است، به رنگ شاخه خودش. دایره بزرگ‌تر یعنی مسلط‌تر.</p>`:'<p class="dim sm">با اضافه شدن هر نفر، نرم‌افزارهایش اینجا می‌آید.</p>'}</div></aside></div></div>${foot()}`;
}
function pickFor(i){
  slotAt=i;const s=team().slots[i],d=$('#pick');d.innerHTML=`<div class="ph"><h2>${esc(s.role||'انتخاب نفر')}</h2><button type="button" class="x" data-close aria-label="بستن">×</button><input id="pq" type="search" placeholder="جستجو…" aria-label="جستجو در فهرست"><label class="cmpl"><input type="checkbox" id="pall"${s.role?'':' checked'}>همه شاخه‌ها</label></div><ul id="plist"></ul>`;layer(d);plist()
}
function plist(){
  const s=team().slots[slotAt],q=key($('#pq').value),all=$('#pall').checked,used=inTeam(),K=LOCK();
  const L=alive(people()).filter(p=>(all||p.field===s.role)&&p.id!==s.id&&(!q||key([p.name,p.field,p.note,p.skills,(p.tags||[]).join(' '),(p.soft||[]).map(x=>x[0]).join(' ')].join(' ')).includes(FA[$('#pq').value.trim()]?key(FA[$('#pq').value.trim()]):q)));
  $('#plist').innerHTML=L.slice(0,40).map(p=>`<li><button type="button" data-put="${esc(p.id)}"${used.has(p.id)?' disabled':''}><span class="badge" ${paint(p.field)}>${pic(p.field)}</span><span><b>${esc(p.name)}</b><span class="sm dim">${esc(p.field)}، ${exps(p)}${K?'':'، '+money(p)+' م تومان'}${used.has(p.id)?'، در تیم هست':''}</span>${softs(p,3)}</span><b class="big2">${fa(score(p))}</b></button></li>`).join('')||'<li class="empty">کسی پیدا نشد.</li>';
}
$('#pick').addEventListener('input',plist);
function teamClick(D,b){
  const T=team(),done=()=>{keepT();relock=true;if(openId)profile(openId);else draw()};
  if(D.kit){newTeam(...KIT[D.kit]);pos.team=0;scrollTo(0,0);done()}
  else if(D.pick)pickFor(+D.pick);
  else if(D.put){T.slots[slotAt].id=D.put;$('#pick').close();done()}
  else if(D.unslot){const i=+D.unslot;T.slots[i].id?T.slots[i].id=null:T.slots.splice(i,1);if(!T.slots.length)T.slots.push({role:'',id:null});done()}
  else if('tnew' in D){const k=teams;teams=[];teamView();teams=k;scrollTo(0,0)}
  else if('tdel' in D){const old=teams,c=tcur;teams=teams.filter((x,i)=>i!==tcur);tcur=0;done();toast('تیم حذف شد',()=>{teams=old;tcur=c;done()})}
  else if(D.auto){autofill(D.auto==='1');done();if(team().slots.some(s=>!mate(s)))toast('برای بعضی جاها کسی پیدا نشد')}
  else if('tcmp' in D){autoC=false;cgr='';cmp=new Set(T.slots.map(s=>s.id).filter(id=>id&&cands.has(id)).slice(0,4));if(T.slots.filter(mate).length>4)toast('۴ نفر اول تیم آمدند');fresh('compare')}
  else if('pcmp' in D){autoC=false;cgr='';cmp=new Set(people().filter(p=>p.star).sort(sorts.score[1]).slice(0,4).map(p=>p.id));fresh('compare')}
  else if('pteam' in D){const L=people().filter(p=>p.star).sort(sorts.score[1]);newTeam('تیم منتخب‌ها',L.map(p=>p.field));team().slots.forEach((s,i)=>s.id=L[i].id);keepT();fresh('team')}
  else if('tcopy' in D){const t=[T.name,...T.slots.map(s=>[s.role||'آزاد',mate(s)]).map(([r,p])=>r+': '+(p?p.name+(p.exp?'، '+nf(p.exp)+' سال سابقه':'')+(LOCK()||!p.smin?'':'، '+money(p)+' میلیون'):'خالی'))].join('\n');navigator.clipboard.writeText(t).then(()=>toast('فهرست تیم کپی شد'),()=>toast('کپی نشد'))}
  else if(D.join){if(!T)newTeam('تیم من',['']);const U=team(),p=one(D.join);if(U.slots.some(s=>s.id===p.id)){toast('همین حالا در تیم هست');return true}const s=U.slots.find(s=>!mate(s)&&s.role===p.field)||U.slots.find(s=>!mate(s)&&!s.role);s?s.id=p.id:U.slots.push({role:p.field,id:p.id});done();toast('به «'+U.name+'» اضافه شد')}
  else return false;return true;
}
let bt;
function teamInput(e){const T=team();
  if(e.id==='tname'){T.name=e.value;keepT()}
  else if(e.id==='tbud'){T.budget=+digits(e.value)||0;keepT();clearTimeout(bt);bt=setTimeout(()=>{if(shown==='team'){const x=$('#tbud'),at=x?.selectionStart;relock=true;draw();if(at!=null){const y=$('#tbud');y?.focus({preventScroll:true});y?.setSelectionRange(99,99)}}},700)}
  else if(e.id==='tsel'){tcur=+e.value;e.blur();relock=true;draw()}
  else if(e.id==='addrole'&&e.value){T.slots.push({role:e.value==='*'?'':e.value,id:null});keepT();relock=true;draw()}
  else return false;return true}
/* interviews */
const day=d=>new Intl.DateTimeFormat('fa-IR-u-ca-persian',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/Tehran'}).format(d), iso=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran'}).format(d);
const when=m=>{const [d,h]=m.split('T');return day(new Date(d+'T09:00:00Z'))+' ساعت '+fa(h)};
const HOURS=['9:00','9:30','10:00','10:30','11:00','11:30','12:00','13:00','14:00','14:30','15:00','15:30','16:00','16:30','17:00','17:30','18:00','19:00','20:00'];
function meetSel(p){const [d,h]=(p.meet||'').split('T'),D=[...Array(21)].map((_,i)=>new Date(Date.now()+i*864e5)),L=D.map(x=>[iso(x),day(x)]);if(d&&!L.some(x=>x[0]===d))L.unshift([d,day(new Date(d+'T09:00:00Z'))]);
  return `<select data-meet="${esc(p.id)}" data-meetd="${esc(p.id)}" aria-label="روز مصاحبه"><option value="">بدون قرار</option>${L.map(x=>`<option value="${x[0]}"${x[0]===d?' selected':''}>${x[1]}</option>`).join('')}</select><select data-meet="${esc(p.id)}" data-meeth="${esc(p.id)}" aria-label="ساعت مصاحبه" style="margin-top:8px">${HOURS.map(x=>`<option value="${x}"${x===(h||'10:00')?' selected':''}>${fa(x)}</option>`).join('')}</select>`}
const ASK={'':['خودتان را در دو دقیقه معرفی کنید و بگویید چرا این کار را دوست دارید.','سخت‌ترین پروژه‌ای که تحویل دادید چه بود و کجایش گیر کرد؟','وقتی کارفرما کار را چند بار برمی‌گرداند چه می‌کنید؟','در نمونه‌کارهایتان دقیقاً کدام بخش کار خود شما بود؟','چند ساعت در هفته و به چه شکلی (حضوری، دورکاری) می‌توانید کار کنید؟'],
'ویدیو با هوش مصنوعی':['از ایده تا خروجی نهایی یک ویدیوی هوش مصنوعی چه مرحله‌هایی دارید؟','چطور چهره و لباس یک شخصیت را بین پلان‌ها ثابت نگه می‌دارید؟','برای هر نوع پلان سراغ کدام مدل می‌روید و چرا؟','یک خروجی خراب نشان دهید و بگویید چطور درستش کردید.'],
'موشن و تدوین':['یک ریلز را باز کنید و بگویید سه ثانیه اولش چرا آن‌طور است.','ریتم برش‌ها را با صدا چطور تنظیم می‌کنید؟','پروژه افترافکت را چطور مرتب می‌کنید که نفر بعدی هم بتواند ادامه دهد؟','یک ویدیوی ۳۰ ثانیه‌ای با متن متحرک چند ساعت کار می‌برد؟'],
'تدوین و فیلم‌برداری':['برای فیلم‌برداری از یک محصول با نور خانه چه می‌کنید؟','صدای بد سر صحنه را چطور نجات می‌دهید؟','رنگ دو دوربین متفاوت را چطور یکی می‌کنید؟','با چه تجهیزاتی کار کرده‌اید و کدام مال خودتان است؟'],
'موشن و گرافیک':['یک لوگو را چطور حرکت می‌دهید که هویت برند حفظ شود؟','استایل‌فریم می‌سازید یا مستقیم سراغ حرکت می‌روید؟','حرکت نرم را با نمودار سرعت چطور می‌سازید؟','یک پوستر ثابت را در پنج دقیقه چطور متحرک می‌کنید؟'],
'انیمیشن و سه‌بعدی':['کدام مرحله را خودتان انجام می‌دهید: مدل‌سازی، ریگ، حرکت یا رندر؟','زمان رندر را چطور پایین می‌آورید؟','وزن و جرم را در حرکت شخصیت چطور نشان می‌دهید؟','یک صحنه را از استوری‌بورد تا خروجی توضیح دهید.'],
'گرافیک و تصویرسازی':['برای یک پست اینستاگرام از کجا شروع می‌کنید؟','چطور برای یک برند زبان بصری یکدست می‌سازید؟','فونت فارسی را بر چه اساسی انتخاب می‌کنید؟','فایل نهایی را چطور برای چاپ و وب تحویل می‌دهید؟'],
'محتوا و سوشال':['تقویم محتوای یک هفته را همین حالا سردستی بگویید.','از کجا می‌فهمید یک پست خوب کار کرده؟','اگر ویو ریلزها یک‌باره نصف شد چه بررسی می‌کنید؟','یک قلاب شروع برای محصول ما بگویید.'],
'برنامه‌نویسی':['آخرین پروژه‌ای که تا انتشار بردید چه بود؟','خطایی را که فقط برای کاربر پیش می‌آید چطور پیدا می‌کنید؟','کد را چطور تحویل می‌دهید که نفر بعدی بفهمد؟','برای یک صفحه کند، اول چه چیزی را نگاه می‌کنید؟']};
let askFor='';
function interviewView(){
  const K=LOCK(),L=people().filter(p=>p.meet).sort((a,b)=>(a.meet.split('T')[0]+a.meet.split('T')[1].padStart(5,'0')).localeCompare(b.meet.split('T')[0]+b.meet.split('T')[1].padStart(5,'0'))),now=iso(new Date());
  main.innerHTML=`<div class="wrap sec"><div class="title">${ico('cal')}<div><h1>مصاحبه</h1><p class="dim">قرارها و سؤال‌های آماده برای هر شاخه.</p></div></div>
  ${K?`<div class="call">${ico('lock')}<div><h2>قرارهای مصاحبه</h2><p>روز و ساعت قرارها بعد از ورود دیده می‌شود.</p>${lockBtn('ورود با رمز','btn')}</div></div>`:L.length?`<ol class="meets">${L.map(p=>`<li ${paint(p.field)} class="${p.meet.split('T')[0]<now?'past':''}"><b class="mh">${fa(p.meet.split('T')[1])}</b><span>${day(new Date(p.meet.split('T')[0]+'T09:00:00Z'))}</span><button type="button" class="open" data-open="${esc(p.id)}"><b>${esc(p.name)}</b><span class="sm dim">${esc(p.field)}</span></button>${p.mobile?`<button type="button" class="sm2" data-copy="${esc(p.mobile)}"><bdi class="ltr">${esc(p.mobile)}</bdi></button>`:''}</li>`).join('')}</ol>`:'<p class="hint">هنوز قراری ثبت نشده. در پرونده هر نفر، روز و ساعت مصاحبه را انتخاب کن تا اینجا به ترتیب بیاید.</p>'}
  <h2 style="margin:44px 0 16px">سؤال‌های آماده</h2><div class="asks">${Object.entries(ASK).sort((a,b)=>(b[0]===askFor)-(a[0]===askFor)).map(([n,Q])=>`<section ${n?paint(n):'style="--c:#eef0ff;--t:#10143f"'}><header>${n?pic(n):ico('chat')}<h3>${n||'برای همه'}</h3><button type="button" class="sm2" data-copy="${esc(Q.map((q,i)=>fa(i+1)+'. '+q).join('\n'))}">کپی</button></header><ol>${Q.map(q=>`<li>${q}</li>`).join('')}</ol></section>`).join('')}</div></div>${foot()}`;
}

/* employer view: only these fields ever leave the private records */
const scrub=s=>String(s||'').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'').replace(/(?:\+?98|0)?9\d{2}[\s-]?\d{3}[\s-]?\d{4}/g,'').replace(/(?:https?:\/\/|www\.)\S+/g,'').replace(/(^|\s)@\w+/g,'$1').trim();
const pub=(p,i)=>({order:i,name:p.name,field:p.field,exp:p.exp||null,smin:p.smin||null,smax:p.smax||null,city:town(p),head:scrub(p.head),about:scrub(p.about),score:score(p),rating:p.rating||0,soft:(p.soft||[]).filter(s=>!OFFICE.test(s[0])),jobs:(p.jobs||[]).slice(0,3).map(j=>({t:scrub(j.t),c:scrub(j.c),d:j.d||''})),
  links:(p.links||[]).filter(u=>/^https?:\/\//.test(u)&&!/t\.me|telegram|wa\.me|whatsapp|eitaa|linkedin|mailto|tel:/i.test(u)&&!/09\d{9}|@[\w-]+\.\w/.test(decodeURIComponent(u.replace(/%(?![\da-f]{2})/gi,''))))});
const chosen=()=>{const A=alive(people()),S=A.filter(p=>p.star);return (S.length?S:A.slice(0,10)).map(pub)};
let shows=null, admin=true, role=window.HOSTED?'open':'admin';
let autoC=false;const inC=id=>!autoC&&cmp.has(id);
const LOCK=()=>role==='open';
const act=p=>`<article class="act" ${paint(p.field)}><div class="pic">${pic(p.field)}${ring(+p.score||0)}</div><div class="body"><div><h2>${esc(p.name)}</h2><p class="dim">${F(p.head||p.field)}</p></div>
  <div class="facts"><div><b>${p.exp?nf(p.exp)+' سال':'–'}</b><span>سابقه</span></div><div><b>${esc(p.field)}</b><span>شاخه</span></div><div><b>${money(p)}</b><span>م تومان</span></div><div><b>${esc(p.city)}</b><span>شهر</span></div></div>
  ${p.about?`<p>${F(p.about)}</p>`:''}${(p.jobs||[]).length?`<p class="sm"><span class="dim">سابقه:</span> ${p.jobs.map(j=>F([j.t,j.c].filter(Boolean).join('، '))).join(' | ')}</p>`:''}
  ${softs(p,8)}<div class="links">${folio(p)||'<span class="dim sm">لینک نمونه‌کار در صورت درخواست فرستاده می‌شود.</span>'}</div></div></article>`;
const showHTML=L=>`<div class="showhead"><h1>${fa(L.length)} نفر منتخب برای شما</h1><p class="dim">به ترتیب امتیاز. عدد دایره از ۱۰۰ است و از سابقه، نرم‌افزار، نمونه‌کار و حقوق درخواستی به دست آمده است.</p></div><div class="show">${L.map(act).join('')}</div>`;
function employerView(){
  const L=admin?chosen():[...(shows||[])].sort((a,b)=>a.order-b.order), strip=o=>JSON.stringify(Object.keys(o).filter(k=>k!=='id').sort().map(k=>[k,o[k]]));
  const same=admin&&shows&&shows.length===L.length&&L.every(p=>shows.some(s=>strip(s)===strip(p)));
  const n=people().filter(p=>p.star).length;
  main.innerHTML=(admin?'':`<section class="hero small"><div class="wrap"><div class="txt"><h1>معرفی نفرات منتخب</h1><p>سابقه، مهارت و نمونه‌کار هر نفر را اینجا ببینید.</p></div>${crowdHTML([['نفرات منتخب',L]],true)}</div></section>`)+`<div class="wrap">${admin?`<div class="manage"><h3>این بخش را فقط تو می‌بینی</h3><p class="sm">${n?`${fa(n)} نفری که «انتخاب» کرده‌ای اینجا هستند.`:'هنوز کسی را «انتخاب» نکرده‌ای، برای همین ۱۰ امتیاز اول اینجا هستند.'} کارفرما شماره، ایمیل، سن، یادداشت‌ها و فایل رزومه را نمی‌بیند. ${window.HOSTED?'برای فرستادن همین فهرست، فایلش را دانلود کن.':same?'نسخه کارفرما به‌روز است.':'<b>نسخه‌ای که کارفرما می‌بیند با این فهرست فرق دارد.</b>'}</p><div class="row">${window.HOSTED?'':`<button type="button" class="sun" id="pubshow"${same?' disabled':''}>به‌روز کردن نسخه کارفرما</button>`}<button type="button" id="filex" class="${window.HOSTED?'sun':'white'}"${dl?'':' hidden'}>دانلود فایل برای فرستادن</button></div></div>`:''}<div style="padding-block:20px 70px">${L.length?showHTML(L):`<div class="empty">${ico('case')}<h2>هنوز کسی معرفی نشده</h2></div>`}</div></div>${foot()}`;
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
    const body=showHTML(L).replace(/<span class="ic" data-k="(\w+)"[^>]*><\/span>/g,(m,k)=>`<img class="ic" alt="" src="${im[k]}">`);
    await dl.save({filename:'montakhabin.html',data:`<!DOCTYPE html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>نفرات منتخب</title><style>${css}</style><body><div class="wrap sec">${body}</div>`})}
  catch(e){if(e?.code!=='declined')toast('فایل ذخیره نشد')}b.disabled=false;
}
const VIEWS={dashboard,match:matchView,people:peopleView,best:topView,stats:statsView,picks:picksView,team:teamView,interview:interviewView,compare:compareView,stages:stagesView,employer:employerView};
const PRIVATE=['stages','employer'];let wantView=null;
const MENU=[['نگاه کردن',[['dashboard','home','خانه'],['people','folk','متقاضیان'],['picks','star','منتخب‌ها'],['stats','bars','آمار']]],['انتخاب کردن',[['match','find','پیدا کردن نفر'],['best','cup','برترین‌ها'],['compare','scale','مقایسه'],['team','team','تیم‌ساز']]],['استخدام',[['interview','cal','مصاحبه'],['stages','chat','مراحل'],['employer','case','نمای کارفرما']]]];
const view=()=>{const h=location.hash.slice(1);return !admin?'employer':VIEWS[h]&&!(LOCK()&&PRIVATE.includes(h))?h:'dashboard'};
let shown,relock=false,menuKey='';
/* every page keeps its own scroll place, so going back lands where you left */
let pos={};try{pos=JSON.parse(sessionStorage.getItem('pos')||'{}')}catch{}
try{history.scrollRestoration='manual'}catch{}
let restoring=false;addEventListener('scroll',()=>{if(shown&&!restoring&&shown===view())pos[shown]=scrollY},{passive:true});
addEventListener('pagehide',()=>{try{sessionStorage.setItem('pos',JSON.stringify(pos))}catch{}});
const fresh=h=>{pos[h]=0;if(shown===h)scrollTo(0,0);location.hash=h};
const drawer=o=>{document.body.classList.toggle('menu',o);$('#menu').setAttribute('aria-expanded',o)};
function menu(v){
  const P=people(),n={people:P.length,picks:P.filter(p=>p.star).length,compare:autoC?0:cmp.size,team:team()?.slots.filter(s=>s.id).length||0,interview:P.filter(p=>p.meet).length},k=[v,role,JSON.stringify(n)].join();if(k===menuKey)return;menuKey=k;
  const item=([h,i,t],sm)=>LOCK()&&PRIVATE.includes(h)?`<button type="button" data-locked="${h}">${ico(i)}<span>${t}</span>${lockSvg}</button>`:`<a href="#${h}"${h===v?' aria-current="page"':''}>${ico(i)}<span>${t}</span>${!sm&&n[h]?`<b>${fa(n[h])}</b>`:''}</a>`;
  $('#nav nav').innerHTML=MENU.map(([t,L])=>`<h2>${t}</h2>${L.map(x=>item(x)).join('')}`).join('');
  $('.tabs').innerHTML=[MENU[0][1][0],MENU[0][1][1],MENU[1][1][0],MENU[1][1][1],MENU[1][1][2]].map(x=>x[0]==='match'?['match','find','پیدا کن']:x).map(x=>item(x,true)).join('');
}
function draw(){
  counts();  const v=view();menu(v);
  liteBtn();$('#nav').hidden=$('.tabs').hidden=$('#menu').hidden=!admin;document.body.classList.toggle('guest',!admin);$('#sync').hidden=!admin||!!window.HOSTED;$$('.login-b').forEach(lb=>{lb.hidden=!window.HOSTED;lb.innerHTML=LOCK()?lockSvg+'ورود':'خروج'});
  if(admin&&!cands.size)return ready&&(main.innerHTML=`<div class="wrap sec"><div class="empty">${ico('folk')}<h2>هنوز رزومه‌ای اینجا نیست</h2><p>دکمه «خواندن از درایو» را بزن تا رزومه‌های پوشه employe وارد شوند.</p></div></div>`);
  const a=document.activeElement,typing=main.contains(a)&&a.id;
  if(v===shown&&v==='people'&&!relock)list();else if(v===shown&&v==='best'&&$('#tops')&&!relock)tops();else if(v===shown&&v==='match'&&!relock)hits();else{
    const k=$('.kan')?.scrollLeft,same=v===shown,y=same?scrollY:pos[v]||0;restoring=true;VIEWS[v]();if(same&&k&&$('.kan'))$('.kan').scrollLeft=k;scrollTo(0,y);if(same&&typing&&typing!==document.activeElement?.id)document.getElementById(typing)?.focus({preventScroll:true});requestAnimationFrame(()=>{scrollTo(0,y);restoring=false});
    if(!same&&y>0&&last[v]){const e=[...main.querySelectorAll('[data-field],[data-open]')].find(x=>(x.dataset.field||x.dataset.open)===last[v]);e?.focus({preventScroll:true})}}
  shown=v;relock=false;cmpbar();
}
const last={};
function cmpbar(){const b=$('#cmpbar');b.hidden=!cmp.size||autoC||shown==='compare'||shown==='team'||!admin;b.innerHTML=`<span class="cn2">${[...cmp].map(one).filter(Boolean).map(p=>`<button type="button" data-drop="${esc(p.id)}" aria-label="برداشتن ${esc(p.name)}">${esc(p.name)}<b aria-hidden="true">×</b></button>`).join('')}</span><button type="button" id="docmp" ${cmp.size<2?'disabled':''}>مقایسه کن</button><button type="button" id="nocmp" class="ghost">لغو</button>`}

/* profile */
const invite=p=>`سلام ${p.name} عزیز، رزومه شما را در جاب‌ویژن دیدیم و دوست داریم درباره همکاری بیشتر صحبت کنیم. چه زمانی برای یک گفت‌وگوی کوتاه مناسب است؟`;
function profile(id){
  const p=one(id);if(!p)return;const d=$('#profile'),keep=openId===id?d.scrollTop:0;if(!openId)verAt=ver;openId=id;
  const sec=(t,h)=>h?`<section><h3>${t}</h3>${h}</section>`:'';
  const dl=(R)=>`<dl>${R.filter(x=>x[1]).map(([k,v])=>`<div><dt>${k}</dt><dd>${nf(esc(v))}</dd></div>`).join('')}</dl>`, K=LOCK();
  d.innerHTML=`<div class="phead" ${paint(p.field)}>${pic(p.field)}<div class="pt"><h2>${esc(p.name)}</h2><p>${F(p.head||p.field)}</p><div class="row">${K?lockBtn('باز کردن نام و تماس','btn')+starBtn(p):`${p.src?`<a class="btn" target="_blank" rel="noopener" href="https://drive.google.com/file/d/${encodeURIComponent(p.file||p.id)}/view">رزومه اصلی (PDF)</a>`:''}${starBtn(p)}`}<label class="btn cmpl"><input type="checkbox" data-cmp="${esc(p.id)}"${inC(p.id)?' checked':''}>مقایسه</label><button type="button" class="btn" data-join="${esc(p.id)}">${team()?.slots.some(s=>s.id===p.id)?'در تیم هست':'اضافه به تیم'}</button>${window.HOSTED?`<button type="button" class="btn" data-sharep="${esc(p.id)}">کپی لینک</button><button type="button" class="btn" data-print>چاپ یا PDF</button>`:''}</div></div>${ring(score(p))}<button type="button" class="x" data-close aria-label="بستن">×</button></div>
  <div class="pn"><button type="button" data-step="-1">نفر قبلی</button><span class="dim sm">${around(id)}</span><button type="button" data-step="1">نفر بعدی</button></div>
  <div class="glance">${[['سابقه',exps(p)],...(K?[]:[['حقوق (م تومان)',money(p)],['سن و جنسیت',[p.age&&p.age+' سال',p.gender].filter(Boolean).join('، ')]]),['گروه کاری',KIND[kindOf(p)][0]],['شهر',p.city||'–'],['نمونه‌کار',p.rating?p.rating+' از 5':nlinks(p)+' لینک']].map(([k,v])=>`<div><b>${nf(esc(v))}</b><span>${k}</span></div>`).join('')}</div>
  <div class="pbody"><div class="pc">${K?`<section class="lockbox">${ico('lock')}<h3>اطلاعات شخصی قفل است</h3><p>نام، شماره، ایمیل، سن، حقوق، لینک نمونه‌کار و رزومه با رمز باز می‌شوند.</p>${lockBtn('ورود با رمز','btn')}</section>`:`<section><h3>تماس</h3><p class="phone ltr">${esc(p.mobile||'–')}</p><p class="ltr mail">${esc(p.email||'ایمیل ندارد')}</p>
  <div class="links">${p.mobile?`<a class="btn sun" target="_blank" rel="noopener" href="${esc(wa(p))}">واتساپ با متن آماده</a><button type="button" data-copy="${esc(p.mobile)}">کپی شماره</button>`:''}${p.email?`<button type="button" data-copy="${esc(p.email)}">کپی ایمیل</button>`:''}</div><p class="sm dim" style="margin-top:14px">متن آماده برای کپی:</p><div class="links">${MSG.map(m=>`<button type="button" class="sm2" data-copy="${esc(m[1](p))}">${m[0]}</button>`).join('')}</div></section>
  <section><h3>نمونه‌کار</h3>${folio(p)?`<div class="links">${folio(p)}</div>`:'<p class="dim">لینکی نگذاشته.</p>'}
  <p style="margin:12px 0 2px">بعد از دیدن، ستاره بده:</p><div class="rate" role="group" aria-label="امتیاز نمونه‌کار">${[1,2,3,4,5].map(n=>`<button type="button" data-rate="${n}" class="${n<=p.rating?'on':''}" aria-label="${fa(n)} از ۵" aria-pressed="${n===p.rating}">★</button>`).join('')}</div></section>
  <section class="two"><div><h3>مرحله</h3>${stageSel(p)}</div><div><h3>قرار مصاحبه</h3>${meetSel(p)}</div></section>
  <section><h3><label for="memo">یادداشت من</label></h3><textarea id="memo" rows="3" placeholder="مثلاً: ریلزهایش خوب بود، برای شنبه مصاحبه">${esc(p.memo)}</textarea><p class="dim sm" id="saved">خودش ذخیره می‌شود.</p></section>
  ${sec('مشخصات',dl([['محل سکونت',p.area],['تأهل',p.marital],['سربازی',p.military],['تاریخ رزومه',p.updated]]))}`}</div>
  <div class="pc">${sec('نرم‌افزارها',(p.soft||[]).length?`<ul class="mx two2">${[...p.soft].sort((a,b)=>b[1]-a[1]).map(s=>`<li><bdi>${esc(short(s[0]))}</bdi>${dots(s[1])}</li>`).join('')}</ul>`:'')}
  ${sec('زمینه‌های کاری',(p.tags||[]).length?`<div class="tags">${p.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`:'')}
  ${sec('سابقه کار',(p.jobs||[]).length?`<ul class="jobs">${p.jobs.map(j=>`<li><b>${F(j.t)}</b><br>${F(j.c)}<br><span class="dim sm">${F(j.d)}${j.l?'، '+F(j.l):''}</span>${j.x?`<p class="sm">${F(j.x)}</p>`:''}</li>`).join('')}</ul>`:'')}
  ${sec('درباره',p.about&&`<p>${F(p.about)}</p>`)}${sec('مهارت‌ها',p.skills&&`<p>${F(p.skills)}</p>`)}${sec('زبان',(p.langs||[]).map(l=>`${esc(l[0])} ${fa(l[1])}٪`).join('، '))}
  ${sec('تحصیلات',(p.edu||[]).map(F).join('<br>'))}${sec('دوره‌ها',(p.courses||[]).map(F).join('<br>'))}${sec('افتخارات',(p.awards||[]).map(F).join('<br>'))}
  ${K?'':`<section><details><summary>اصلاح اطلاعات</summary><form id="edit" class="two" style="margin-top:12px"><label for="e-field">شاخه کاری<select id="e-field" name="field">${opts(FIELDS,p.field)}</select></label><label for="e-kind">گروه کاری<select id="e-kind" name="kind">${Object.keys(KIND).map(k=>`<option value="${k}"${k===kindOf(p)?' selected':''}>${KIND[k][0]}</option>`).join('')}</select></label><label for="e-gender">جنسیت<select id="e-gender" name="gender">${opts(['زن','مرد'],p.gender,'نامشخص')}</select></label>
  ${[['age','سن'],['exp','سابقه (سال)'],['smin','حقوق از'],['smax','حقوق تا'],['city','شهر'],['mobile','موبایل']].map(([k,l])=>`<label for="e-${k}">${l}<input id="e-${k}" name="${k}" value="${esc(k==='mobile'?p[k]:fa(p[k]))}"></label>`).join('')}<button class="primary sun">ذخیره</button></form></details></section>`}</div></div>`;
  layer(d);if(!T.hidden)d.append(T);d.scrollTop=keep;
}
const MSG=[['دعوت',invite],['درخواست نمونه‌کار',p=>`سلام ${p.name} عزیز، برای بررسی دقیق‌تر رزومه، ممنون می‌شویم دو یا سه نمونه از بهترین کارهایتان را بفرستید و بنویسید در هر کدام چه بخشی را خودتان انجام داده‌اید.`],['قرار مصاحبه',p=>`سلام ${p.name} عزیز، ${p.meet?'قرار مصاحبه شما '+when(p.meet)+' است':'می‌خواهیم زمان مصاحبه را هماهنگ کنیم'}. لطفاً ${p.meet?'حضورتان را تأیید کنید':'دو زمان مناسب خود را بفرستید'}.`],['پاسخ منفی',p=>`سلام ${p.name} عزیز، از وقتی که گذاشتید ممنونیم. برای این موقعیت با فرد دیگری ادامه می‌دهیم و رزومه شما را برای همکاری‌های بعدی نگه می‌داریم.`]];
const seq=()=>{const L=(shown==='people'?people().filter(match):shown==='match'?people().filter(p=>$(`.hit [data-open="${CSS.escape(p.id)}"]`)):shown==='picks'?people().filter(p=>p.star):shown==='best'?topList():people()).sort((shown==='people'?sorts[f.sort]:sorts.score)[1]);return L.map(p=>p.id)};
const around=id=>{const L=seq(),i=L.indexOf(id);return i<0?'':`${fa(i+1)} از ${fa(L.length)}`};
let mt;const flush=()=>{clearTimeout(mt);const m=$('#memo');if(mt&&m&&openId){mt=0;if(save(openId,{memo:m.value}))$('#saved').textContent='ذخیره شد.'}};
$('#profile').addEventListener('input',e=>{if(e.target.id==='memo'){$('#saved').textContent='در حال نوشتن…';clearTimeout(mt);mt=setTimeout(flush,900)}});
$$('dialog').forEach(d=>d.addEventListener('close',()=>setTimeout(()=>{if(!$('dialog[open]')&&history.state?.d)history.back()},30)));
function layer(d){if(d.open)return;d.showModal();if(!history.state?.d)history.pushState({d:1},'')}
addEventListener('popstate',()=>{if(!history.state?.d)$$('dialog[open]').forEach(d=>d.close())});
$('#profile').addEventListener('close',()=>{flush();openId=null;document.body.append(T);if(ver!==verAt)draw()});
$('#profile').addEventListener('submit',e=>{e.preventDefault();const o={};for(const [k,v] of new FormData(e.target))o[k]=['age','exp','smin','smax'].includes(k)?(digits(v)===''?null:+digits(v)):k==='mobile'?digits(v):v.trim();o.auto=false;flush();if(save(openId,{over:o},'اطلاعات اصلاح شد'))profile(openId)});
/* login */
let want=null;
const LD=window.LDSVG||'';
function login(){
  want=openId;const d=$('#login');d.innerHTML=`<div class="side" aria-hidden="true"><div class="ld in" hidden>${LD}</div></div><form id="gate"><button type="button" class="x" data-close aria-label="بستن">×</button><h2>ورود به اطلاعات متقاضی‌ها</h2><p class="dim">نام، تماس، حقوق و نمونه‌کارها بعد از ورود باز می‌شوند.</p><label for="pass">رمز</label><div class="pw"><input id="pass" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false" required dir="ltr"><button type="button" id="eye" aria-pressed="false">نشان بده</button></div><label class="keep" for="keep"><input type="checkbox" id="keep">در این دستگاه یادش بماند</label><button class="btn sun">ورود</button><p id="bad" role="alert"></p></form>`;
  if($('#profile').open)$('#profile').close();layer(d);$('#pass').focus();
}
$('#login').addEventListener('close',()=>{if(LOCK()){want=null;wantView=null}});
$('#login').addEventListener('submit',async e=>{e.preventDefault();const b=$('#gate .sun'),bad=$('#bad');b.disabled=true;b.textContent='در حال باز کردن…';bad.textContent='';const lb=$('#login .ld'),t0=performance.now(),tau=+mem('panel-ms')||2200;lb.hidden=false;const tick=setInterval(()=>window.ldSet?.(lb,1-Math.exp(-1.6*(performance.now()-t0)/tau)),60);
  let r;try{r=await window.unlock($('#pass').value,$('#keep').checked);if(!r)bad.textContent='رمز درست نیست.'}catch{bad.textContent='اطلاعات کامل نرسید. اینترنت را چک کن و دوباره بزن.'}
  clearInterval(tick);if(r){mem('panel-ms',String(Math.round(performance.now()-t0)));window.ldSet?.(lb,1)}else lb.hidden=true;
  if(r)$('#login').close();else{b.disabled=false;b.textContent='ورود'}});
$('#login').addEventListener('click',e=>{const b=e.target.closest('#eye');if(b){const i=$('#pass'),s=i.type==='password';i.type=s?'text':'password';b.textContent=s?'پنهان کن':'نشان بده';b.setAttribute('aria-pressed',s);i.focus()}});
// called by gate.js once the data is decrypted, just before the new records arrive
window.onUnlock=(r,swap)=>{role=r;admin=r!=='employer';relock=true;const o=want||openId;want=null;cmp=new Set([...cmp].map(x=>swap[x]).filter(Boolean));f={...f,sort:f.sort};setTimeout(()=>{relock=true;draw();if(wantView&&admin){location.hash=wantView}wantView=null;if(o&&swap[o]&&admin)profile(swap[o])},160)};

const copy=async(t,ok)=>{try{await navigator.clipboard.writeText(t);toast(ok)}catch{toast(t)}};
/* events */
document.addEventListener('click',async e=>{
  const b=e.target.closest('button,[data-open]');if(e.target.tagName==='DIALOG')return e.target.close();if(!b)return;const D=b.dataset;
  if(D.open)profile(D.open);else if('locked' in D){wantView=D.locked;login()}else if(b.id==='menu')drawer(!document.body.classList.contains('menu'));
  else if(D.star){const p=one(D.star);if(save(p.id,{star:!p.star})){if(openId){flush();profile(openId)}else draw()}}
  else if('close' in D)b.closest('dialog').close();
  else if(D.rate){flush();const n=+D.rate,p=one(openId);if(save(openId,{rating:n===p.rating?0:n}))profile(openId)}
  else if('back' in D)history.length>1?history.back():fresh('dashboard');
  else if(D.step){flush();const L=seq(),i=L.indexOf(openId);if(L.length){profile(L[(i+ +D.step+L.length)%L.length]);$('#profile').scrollTop=0}}
  else if(teamClick(D,b)){}
  else if(D.copy)copy(D.copy,'کپی شد')
  else if(D.field){f={...F0,field:[D.field]};last.dashboard=D.field;fresh('people')}
  else if(D.age){const a=AGES[D.age];f={...F0,a1:a[1]||'',a2:a[2]===99?'':a[2]};fresh('people')}
  else if(D.gen){f={...F0,gender:D.gen};fresh('people')}
  else if(D.exp){const a=EXP[D.exp];f={...F0,e1:a[1]||'',e2:a[2]===99?'':a[2]-.1};fresh('people')}
  else if(D.city){f={...F0,city:D.city};fresh('people')}
  else if(D.kindgo){f={...F0,kind:D.kindgo};last.dashboard=D.kindgo;fresh('people')}
  else if(D.kind){f.kind=f.kind===D.kind?'':D.kind;list()}
  else if(D.splitby){f.split=f.split===D.splitby?'':D.splitby;list()}
  else if(D.band){const [k,i]=D.band.split(':'),R=ROWS[k],x=R[0][i],on=f[R[1]]===x[1]&&f[R[2]]===x[2];f[R[1]]=on?'':x[1];f[R[2]]=on?'':x[2];list()}
  else if(D.un){const [k,v]=D.un.split(':');if(k==='field')f.field=f.field.filter(x=>x!==v);else for(const x of ROWS[k]?ROWS[k].slice(1):[k])f[x]=F0[x];catHead();list()}
  else if(D.set){f[D.set]=f[D.set]===D.v?'':D.v;list()}
  else if('clear' in D){f={...F0,sort:f.sort,split:f.split};const y=scrollY;peopleView();scrollTo(0,Math.min(y,$('.railw').offsetTop+$('.railw').offsetHeight))}
  else if('cat' in D){f.field=D.cat?[D.cat]:[];last.dashboard=D.cat;const y=scrollY;catHead();list();scrollTo(0,Math.min(y,$('.railw').offsetTop+$('.railw').offsetHeight))}
  else if(D.addtool){f.tool=f.tool===D.addtool?'':D.addtool;$('#f-tool').value=f.tool;catHead();list()}
  else if(D.drop){cmp.delete(D.drop);ver++;$$('[data-cmp]').forEach(x=>{if(x.dataset.cmp===D.drop)x.checked=false});cmpbar();menu(shown)}
  else if('cgr' in D)pickG(D.cgr)
  else if(D.cby){cby=+D.cby;draw()}
  else if('call' in D){call=!call;draw()}
  else if('jump' in D)$('#s3').scrollIntoView({block:'start',behavior:still||lite?'auto':'smooth'})
  else if('side' in D)$('#side').scrollIntoView({block:'start',behavior:still||lite?'auto':'smooth'})
  else if(D.cin){if(!cmp.has(D.cin)&&cmp.size>=4)toast('۴ نفر کامل است. اول یکی را بردار.');else{autoC=false;cmp.has(D.cin)?cmp.delete(D.cin):cmp.add(D.cin);ver++;draw()}}
  else if('ctop' in D){autoC=false;cgr='f:'+f.field[0];cby=0;call=false;stash=null;cmp=new Set(alive(people()).filter(p=>p.field===f.field[0]).slice(0,3).map(p=>p.id));ver++;fresh('compare')}
  else if('link' in D){const q=new URLSearchParams();for(const [k,v] of [['kind',f.kind],['field',f.field.join('|')],['tool',f.tool],['city',f.city],['from',f.e1],['to',f.e2],['q',f.q]])if(v)q.set(k,v);copy(location.href.split('#')[0]+'#people?'+q,'لینک کپی شد')}
  else if(D.sharep){const p=one(D.sharep);copy(location.href.split('#')[0]+'#people?id='+(p.pid||p.id),'لینک این نفر کپی شد. بدون رمز فقط مشخصات کاری دیده می‌شود.')}
  else if('print' in D)window.print()
  else if('lite' in D){setLite(!lite);mem('panel-lite',lite?'1':'0');liteBtn();toast(lite?'حالت سبک روشن شد':'حالت سبک خاموش شد')}
  else if('welcome' in D)welcome(true)
  else if('backup' in D)backup()
  else if(needClick(D)){}
  else if(b.id==='onlystar'){f.star=!f.star;b.setAttribute('aria-pressed',f.star);list()}
  else if(b.id==='docmp'){cgr='';location.hash='compare'}else if(b.id==='nocmp'){cmp.clear();if(shown==='compare'&&cgr)draw();else if(shown==='compare'){location.hash='people'}else draw()}
  else if(D.rm){autoC=false;cmp.delete(D.rm);cmp.size||cgr?draw():location.hash='people'}
  else if(D.mode){mode=D.mode;$('.people').classList.toggle('full',mode==='table');$('.filters').open=innerWidth>1240&&mode!=='table';$$('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.mode===mode));list()}
  else if(D.tool){f={...F0,tool:D.tool};fresh('people')}
  else if('login' in D||(b.classList.contains('login-b')&&LOCK())){drawer(false);login()}else if(b.classList.contains('login-b'))window.lockAgain()
  else if(b.id==='star5'){topList().slice(0,5).forEach(p=>save(p.id,{star:true}));draw();toast('۵ نفر اول منتخب شدند')}
  else if(b.id==='csv')csv();else if(b.id==='pubshow')publishShow(b);else if(b.id==='filex')fileShow(b);
  else if(b.id==='sync')sync();
});
let ft;main.addEventListener('input',e=>{const D=e.target.dataset;
  if(D.f){f[D.f]=['a1','a2','e1','e2','s1','s2'].includes(D.f)?digits(e.target.value):e.target.value;clearTimeout(ft);ft=setTimeout(list,e.target.type==='search'||e.target.inputMode==='numeric'?130:0);if(D.f==='tool')catHead()}
  else if(needInput(e.target)){}
  else if(D.w){W[D.w]=+e.target.value;$('#wv-'+D.w).textContent=fa(W[D.w]);tops()}
  else if(e.target.id==='addcmp'&&e.target.value){autoC=false;cmp.add(e.target.value);e.target.blur();draw()}
  else if(teamInput(e.target)){}
  else if(e.target.id==='topfield'){topField=e.target.value;tops()}});
document.addEventListener('change',e=>{const D=e.target.dataset;
  if(D.stage){if(save(D.stage,{stage:e.target.value},'رفت به «'+e.target.value+'»')&&!openId){e.target.blur();draw()}}
  else if(D.meet){const v=$(`[data-meetd="${CSS.escape(D.meet)}"]`).value,h=$(`[data-meeth="${CSS.escape(D.meet)}"]`).value;save(D.meet,{meet:v?v+'T'+h:''},v?'قرار ثبت شد':'قرار برداشته شد')}
  else if(D.w&&ready)write('settings/weights',{...W});
  else if(D.cmp){if(autoC){cmp.clear();autoC=false}if(e.target.checked){if(cmp.size>=4){e.target.checked=false;toast('حداکثر ۴ نفر را با هم مقایسه کن')}else cmp.add(D.cmp)}else cmp.delete(D.cmp);ver++;cmpbar();menu(shown);if(shown==='compare'&&!openId)draw()}});
let drag;main.addEventListener('dragstart',e=>{drag=e.target.dataset?.drag;e.dataTransfer?.setData('text/plain','')});
main.addEventListener('dragover',e=>{const l=e.target.closest('.lane');if(drag&&l){e.preventDefault();$$('.lane.over').forEach(x=>x!==l&&x.classList.remove('over'));l.classList.add('over')}});
main.addEventListener('dragend',()=>{drag=null;$$('.lane.over').forEach(x=>x.classList.remove('over'))});
main.addEventListener('drop',e=>{const l=e.target.closest('.lane');if(drag&&l){e.preventDefault();if(one(drag).stage!==l.dataset.lane)save(drag,{stage:l.dataset.lane},'رفت به «'+l.dataset.lane+'»');drag=null;draw()}});
addEventListener('hashchange',()=>{readLink();drawer(false);draw();openLink()});
$('#find').addEventListener('submit',e=>{e.preventDefault();const q=$('#q').value.trim();f={...F0,q};$('#q').blur();drawer(false);relock=true;fresh('people');if(shown==='people')draw()});
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){if(a.dataset.ask)askFor=a.dataset.ask,pos.interview=0;const h=a.getAttribute('href').slice(1);if(h===shown)scrollTo({top:0});if(a.closest('#nav,.tabs'))drawer(false)}else if(document.body.classList.contains('menu')&&!e.target.closest('#nav,#menu'))drawer(false)});
addEventListener('keydown',e=>{if(e.key==='Escape')drawer(false);if(e.target.closest?.('input,select,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='/'&&!$('dialog[open]')&&E?.hidden!==false&&innerWidth>1099){e.preventDefault();$('#q').focus()}if(openId&&(e.key==='ArrowRight'||e.key==='ArrowLeft'))$(`#profile [data-step="${e.key==='ArrowRight'?-1:1}"]`)?.click()});

/* backup of the user's own marks, file to file */
async function backup(){try{await dl.save({filename:'poshtiban-estekhdam.json',data:JSON.stringify({panel:1,reviews:Object.fromEntries(revs),teams,W})})}catch{toast('فایل ذخیره نشد')}}
async function restore(file){
  let d;try{d=JSON.parse(await file.text())}catch{}if(d?.panel!==1)return toast('این فایل، پشتیبان این سایت نیست');
  let n=0;for(const [id,v] of Object.entries(d.reviews||{}))if(cands.has(id)&&v&&typeof v==='object'){const x={...revs.get(id),...v};revs.set(id,x);await write('reviews/'+id,x);n++}
  for(const t of Array.isArray(d.teams)?d.teams:[])if(Array.isArray(t.slots)&&!teams.some(o=>JSON.stringify(o)===JSON.stringify(t)))teams.push(t);keepT();relock=true;draw();toast(`کارهای ${fa(n)} نفر برگشت`)}
main.addEventListener('change',e=>{if(e.target.id==='restore'&&e.target.files[0])restore(e.target.files[0])});
/* links that carry a filter or one person */
let linkId=null;
function readLink(){const [v,q]=location.hash.slice(1).split('?');if(!q)return;const u=new URLSearchParams(q),g=k=>u.get(k)||'';
  if(v==='people'){f={...F0,kind:KIND[g('kind')]?g('kind'):'',field:g('field').split('|').filter(x=>LOOK[x]),tool:g('tool'),city:g('city'),e1:digits(g('from')),e2:digits(g('to')),q:g('q')};linkId=g('id');pos.people=0;relock=true}
  history.replaceState(history.state,'','#'+(VIEWS[v]?v:'dashboard'))}
const openLink=()=>{if(!linkId||!ready)return;const p=people().find(p=>p.id===linkId||p.pid===linkId);linkId=null;if(p)profile(p.id)};
/* welcome page: a still picture that leans toward the pointer */
const E=$('#enter');
function welcome(on){if(!E)return;if(on){E.classList.remove('out');E.hidden=false;document.body.classList.add('entry');drawer(false);$('#go').focus({preventScroll:true})}else{try{sessionStorage.setItem('in','1')}catch{}E.classList.add('out');document.body.classList.remove('entry');setTimeout(()=>{if(E.classList.contains('out'))E.hidden=true},lite||still?0:380)}}
if(E&&!window.HOSTED)$('#go2').hidden=true;
if(E){let er=0,ex=0,ey=0;E.addEventListener('pointermove',e=>{if(lite||still||e.pointerType==='touch')return;ex=e.clientX/innerWidth-.5;ey=e.clientY/innerHeight-.5;er||=requestAnimationFrame(()=>{er=0;E.style.setProperty('--x',ex.toFixed(3));E.style.setProperty('--y',ey.toFixed(3))})},{passive:true});
  E.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();if(b.dataset.to!=null){if(b.dataset.to){f={...F0,field:[b.dataset.to]};last.dashboard=b.dataset.to;relock=true;fresh('people');if(shown==='people')draw()}else if(b.id==='go'&&location.hash.length<2)fresh('dashboard')}welcome(false);if(b.id==='go2')login()})}
const counts=()=>{if(E&&cands.size)for(const b of $$('[data-to]',E)){const n=[...cands.values()].filter(p=>p.field===b.dataset.to).length;if(b.dataset.to&&n)$('i',b).textContent=fa(n)}};
const liteBtn=()=>{const b=$('#lite');b.setAttribute('aria-pressed',lite);b.textContent='حالت سبک: '+(lite?'روشن':'خاموش')};
/* export */
let dl=null;
async function csv(){
  const q=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  const rows=[['نام','شاخه','گروه کاری','جنسیت','سن','سابقه','حقوق از','حقوق تا','شهر','امتیاز','ستاره نمونه‌کار','منتخب','مرحله','موبایل','ایمیل','یادداشت','رزومه'],...people().filter(match).sort(sorts[f.sort][1]).map(p=>[p.name,p.field,KIND[kindOf(p)][0],p.gender,p.age,p.exp,p.smin,p.smax,p.city,score(p),p.rating||'',p.star?'بله':'',p.stage,p.mobile,p.email,p.memo,'https://drive.google.com/file/d/'+(p.file||p.id)+'/view'])];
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
    const fresh=[],known=new Set([...cands.values()].flatMap(c=>[c.id,c.file,...(c.files||[])]));let token,n=0;
    do{const r=body(await mcp.callTool(DRIVE,'search_files',{query:`parentId = '${FOLDER}' and mimeType = 'application/pdf'`,pageSize:100,excludeContentSnippets:true,...(token?{pageToken:token}:{})}));
      for(const x of r.files||[]){seen++;if(!known.has(x.id)&&!fresh.some(y=>y.id===x.id))fresh.push(x)}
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
  readLink();
  if(h.f)f={...F0,...h.f};if(h.cmp)cmp=new Set(h.cmp);
  window.claude?.use?.('downloads').then(d=>{dl=d;if(d&&$('#csv'))$('#csv').hidden=false});
  db=await window.claude?.use?.('db')??null;
  if(!db){main.innerHTML='<div class="wait"><p>برای دیدن این صفحه با حساب Claude وارد شوید.</p></div>';return}
  const usr=await window.claude.use('user'), can=usr?await usr.canEdit():null;
  const watchShow=()=>db.collection('showcase').limit(200).onSnapshot(s=>{shows=s.docs.map(d=>({...d.data(),id:d.id}));if(!admin||(shown==='employer'&&!openId))draw()},()=>{if(!admin)main.innerHTML='<div class="wait"><p>این صفحه برای این حساب باز نیست.</p></div>'});
  const guest=()=>{admin=false;notice('');watchShow()};
  if(can===false)return guest();
  watchShow();
  let a=false,r=false;const timer=setTimeout(()=>notice('اطلاعات هنوز نرسیده. اینترنت را چک کن؛ خودش دوباره تلاش می‌کند.'),10000);
  const go=()=>{if(a&&r&&!ready){ready=true;clearTimeout(timer);notice('');setTimeout(openLink)}if(openId&&document.activeElement?.id!=='memo'&&!$('#profile').contains(document.activeElement))profile(openId);if(cands.size||ready)soon();if(ready&&h.id&&cands.has(h.id)){const i=h.id;h.id=null;profile(i)}};
  const bad=()=>{clearTimeout(timer);if(!cands.size&&can===null){admin=false;return draw()}notice('ارتباط با اطلاعات قطع شد. صفحه را دوباره باز کن.')};
  db.collection('candidates').limit(1000).onSnapshot(s=>{cands=new Map(s.docs.map(d=>[d.id,{...d.data(),id:d.id}]));if(!s.metadata.fromCache)a=true;go()},bad);
  db.collection('reviews').limit(1000).onSnapshot(s=>{const m=new Map(s.docs.map(d=>[d.id,d.data()]));for(const k of queue.keys())if(k.startsWith('reviews/'))m.set(k.slice(8),revs.get(k.slice(8)));revs=m;if(!s.metadata.fromCache)r=true;go()},bad);
  db.doc('settings/teams').onSnapshot(s=>{if(s.exists&&!queue.has('settings/teams')){teams=s.data().list||[];tcur=Math.min(tcur,Math.max(0,teams.length-1));if(shown==='team'&&!main.contains(document.activeElement))draw()}},()=>{});
  db.doc('settings/weights').onSnapshot(s=>{if(s.exists&&!queue.has('settings/weights')){const d=s.data(),was=JSON.stringify(W);for(const k in W0)if(typeof d[k]==='number')W[k]=d[k];if(was!==JSON.stringify(W)&&!main.contains(document.activeElement)&&cands.size)draw()}},()=>{});
}
window.claude?.hot?.snapshot?.(()=>({f,cmp:[...cmp],id:openId}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
