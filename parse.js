// متن رزومه جاب‌ویژن را که گوگل درایو برمی‌گرداند به یک پرونده تبدیل می‌کند.
// Drive returns the PDF text with labels after their values ("24 : سن"), and with some letters missing,
// so every field accepts both orders and the short label stems that survive.
const FIELDS=['موشن و تدوین','تدوین و فیلم‌برداری','ویدیو با هوش مصنوعی','موشن و گرافیک','گرافیک و تصویرسازی','انیمیشن و سه‌بعدی','محتوا و سوشال','برنامه‌نویسی'];
const TOOLS=['Adobe Photoshop','Adobe After Effects','Adobe Premiere','Adobe Illustrator','Adobe Audition','Adobe InDesign','Adobe XD','DaVinci Resolve','Blender','Cinema 4D','Autodesk 3ds Max','Autodesk Maya','ZBrush','Unreal Engine','Unity','Toon Boom Studio','TVPaint','CorelDRAW','Figma','Canva','CapCut','EDIUS','SketchUp','Lumion','V-Ray','WordPress','Python','Generative AI – Video & Avatar','Generative AI – Image & Design','Speech, Voice, Audio & Music AI','Microsoft Word','Microsoft Excel','Microsoft PowerPoint'];
function normText(s){
  return String(s).normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/ـ/g,'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g,'.').replace(/[ \t]+/g,' ');
}
function guessField(text){
  const n=p=>(text.match(p)||[]).length, s={
    'ویدیو با هوش مصنوعی':n(/هوش مصنوعی|مصنوعی هوش|Generative|\bAI\b|Kling|Midjourney|Runway/g)*1.1,
    'موشن و تدوین':n(/موشن/g)*1.2+n(/After/g)*.5+n(/تدوین|تدو ین|تدو ن/g)*.6,
    'تدوین و فیلم‌برداری':n(/تدوین|تدو ین|تدو ن|ادیتور|فیلمبردار|برداری فیلم|فیلم برداری|Premiere/g),
    'گرافیک و تصویرسازی':n(/گرافیست|تصویرساز|لوگو|بسته ?بندی|InDesign|CorelDRAW/g)*1.3,
    'انیمیشن و سه‌بعدی':n(/انیمیشن|انیماتور|Maya|3ds|Blender|ZBrush|بعدی سه/g),
    'محتوا و سوشال':n(/سناریو|کپشن|ادمین|سئو|اینستاگرام|محتوا/g)*.7,
    'برنامه‌نویسی':n(/Python|Django|JavaScript|برنامه ?نویس|Backend|React/g)*1.2};
  const [k,v]=Object.entries(s).sort((a,b)=>b[1]-a[1])[0];
  return v>0?k:FIELDS[0];
}
function parseResume(id,title,raw){
  const t=normText(raw), pick=(...ps)=>{for(const p of ps){const m=t.match(p);if(m)return m[1].trim()}return null}, num=v=>v==null?null:Number(v);
  const name=normText(title).replace(/\.pdf$/i,'').replace(/_?JobVision.*$/i,'').replace(/_/g,' ').trim();
  const sal=t.match(/(\d+) - (\d+) : حقوق/)||t.match(/حقوق: ?(\d+) - (\d+)/);
  const urls=[...new Set([...String(raw).matchAll(/<(https?:\/\/[^>\s]+)>/g)].map(m=>m[1]))].filter(u=>!/^https?:\/\/(www\.)?jobvision\.ir\/?$/.test(u));
  const place=t.match(/(?:ایم ?ل|:) ?([^:\d@]{2,40}?) - ([^:\d@]{2,24}) : سکونت/)||t.match(/سکونت: ?([^\n]+?) - ([^\n]+)/);
  if(place)place[1]=place[1].replace(/^ایم ?ل /,'');
  const direct=/سکونت: ?/.test(t);
  const city=place?(direct?place[1]:place[2]).trim():'';
  const soft=[];
  for(const w of TOOLS){
    const e=w.split(' ').map(x=>`(?:${x.replace(/[^\w]/g,'\\$&')} ?)+`).join('');
    const m=t.match(new RegExp(`(یشرف|متوسط|مقدماتی)[^|]{0,6}\\| ${e}`))||t.match(new RegExp(`${e}\\| ?پ?(یشرف|متوسط|مقدماتی)`));
    if(m)soft.push([w,{'یشرف':3,'متوسط':2,'مقدماتی':1}[m[1]]]);
  }
  return {id,name,field:guessField(t),auto:true,src:'drive',head:'',note:'',pick:false,
    age:num(pick(/(\d{2}) : سن/,/سن: ?(\d{2})/)),gender:pick(/(مرد|زن) : جنسیت/,/جنسیت: ?(مرد|زن)/),
    marital:null,military:null,
    exp:num(pick(/([\d.]+) : کاری سابقه/,/سابقه کاری: ?([\d.]+)/)),smin:sal?+sal[1]:null,smax:sal?+sal[2]:null,
    mobile:pick(/<tel:(0\d{10})>/,/(09\d{9})/),email:pick(/<mailto:([^>\s]+@[^>\s]+)>/,/\(mailto:([^)\s]+@[^)\s]+)\)/),
    city,area:place?(direct?place[1]+' - '+place[2]:place[2]+' - '+place[1]).trim():'',
    updated:null,jobs:[],edu:[],soft,skills:'',langs:[],about:'',awards:[],courses:[],links:urls};
}
if(typeof module!=='undefined')module.exports={parseResume,normText,guessField};
