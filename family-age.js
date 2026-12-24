
// Completed years at the start of the civil day in Cairo.
const n=x=>x.toLocaleString('ar-EG');
const cairo=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'});
export function today(){
 const v=cairo.formatToParts(new Date());
 return ['year','month','day'].map(t=>v.find(x=>x.type===t).value).join('-');
}
export function ageOf(child,date=today()){
 const s=String(child.birthday||'').slice(0,10),dob=new Date(s+'T00:00:00Z');
 if(!/^\d{4}-\d\d-\d\d$/.test(s)||isNaN(dob)||dob.toISOString().slice(0,10)!==s||s>date)return null;
 const age=+date.slice(0,4)-+s.slice(0,4)-(date.slice(5)<s.slice(5)?1:0);
 return age>100?null:age;
}
export function ageDetails(d,date=today()){
 const kids=d.children||[],ages=kids.map(k=>ageOf(k,date)),known=ages.filter(x=>x!==null);
 return {ages,youngest:known.length?Math.min(...known):null,partial:!kids.length||kids.length!==known.length};
}
export function timeLeft(d,limit=16,date=today(),details=ageDetails(d,date)){
 const {youngest,partial}=details;
 if(partial)return 'راجع الميلاد';
 const t=limit-youngest;
 return t<=0?'موعد المراجعة':t===1?'باقي سنة':t===2?'باقي سنتين':'باقي '+n(t)+(t<=10?' سنين':' سنة');
}
export function childLabel(child,age){
 const approximate=String(child.age??'').trim().replace(/[٠-٩]/g,a=>'٠١٢٣٤٥٦٧٨٩'.indexOf(a));
 const known=age!==null;
 const years=known?age:/^\d{1,2}$/.test(approximate)?+approximate:null;
 return (child.name||'طفل')+' · '+(years===null?'العمر غير مسجل':(years===0?'أقل من سنة':years===1?'سنة':years===2?'سنتان':n(years)+(years<11?' سنوات':' سنة'))+(known?'':' تقريبًا'));
}
