import {ageDetails,timeLeft} from './family-age.js';
import {portionLabel,round3,planPaid} from './distribution.js';
// Shared by the family desk, stock room and campaign views. No writes or remote reads here.


const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const formatter=new Intl.NumberFormat('ar-EG',{maximumFractionDigits:3});
const num=n=>formatter.format(n);
const money=n=>num(Math.round(n*100)/100)+' ج.م';
const round=n=>Math.round(n*1000)/1000;
const icons={
 add:'M12 5v14M5 12h14', edit:'m15 5 4 4M4 20l5-1L21 7l-4-4L5 15z',
 check:'m4 12 5 5L20 6', clock:'M12 7v5l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
 archive:'M3 4h18v4H3zM5 8v12h14V8M10 12h4', pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 bag:'M4 7h16l1 14H3L4 7ZM8 9V6a4 4 0 1 1 8 0v3', alert:'M12 8v5m0 3v.1M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
 stock:'m3 7 9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10M8 5l9 4',
 notes:'M4 3h16v18H4zM8 8h8m-8 4h8m-8 4h5'
};
export const glyph=id=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`;
export function header(section,title,note,action=''){
 return `<header class="flow-head ${section}"><img src="./section-${section}.webp" width="84" height="84" alt=""><div><h1>${esc(title)}</h1>${note?`<p>${esc(note)}</p>`:''}</div>${action}</header>`;
}
function button(text,action,key='',kind='',icon=''){
 return `<button type="button" class="flow-button ${kind}" data-action="${action}" data-key="${esc(key)}">${icon?glyph(icon):''}${esc(text)}</button>`;
}
export function meters(field,groups,chosen){
 return `<div class="flow-meters" role="group" aria-label="اختيارات سريعة">${groups.map(([key,name,count,tone])=>
   `<button type="button" data-meter="${field}" data-value="${key}" class="${tone||''}" aria-pressed="${chosen===key}"><b>${count==null?"…":num(count)}</b>${name}</button>`).join('')}</div>`;
}
export function latestByFamily(rows){
 const map=new Map();
 for(const {data:d} of rows){
   if(d.date&&(!map.has(d.family)||d.date>map.get(d.family).date))map.set(d.family,d);
 }
 return map;
}
// What a family file must have. The same list drives the red line on the card, the "بيانات ناقصة" filter and the file page.
export function gaps(data){
 const clean=val=>String(val??'').replace(/[\s.،,_–—-]+/g,'');
 const fields=[],need=(key,label,missing)=>{if(missing)fields.push([key,label])};
 const kids=data.children||[],undated=kids.filter(kid=>!/^\d{4}-\d\d-\d\d/.test(kid.birthday||'')).length;
 need('name','الاسم',!clean(data.name));
 need('mobile','التليفون',!clean(data.mobile)&&!clean(data.whatsapp));
 need('nationalId','الرقم القومي',!clean(data.nationalId));
 need('father','اسم الأب',!clean(data.father));
 need('address','العنوان',!clean(data.address));
 need('house','نوع السكن',!clean(data.house));
 need('rent','قيمة الإيجار',data.house==='إيجار'&&!/[\d٠-٩۰-۹]/.test(data.rent||''));
 const support=[data.pension,data.income].join(' ').replace(/لا ?يوجد معاش/g,'');
 need('pension','الدخل أو المعاش',!clean(data.pension)&&!clean(data.income));
 need('pension','قيمة المعاش',/تكافل|معاش|تأمين/.test(support)&&!/تنتظر|مستني/.test(support)&&!/[\d٠-٩۰-۹]/.test(support));
 need('children','الأطفال',!kids.length);
 need('birthday',undated===1?(kids.length===1?'ميلاد الطفل':'ميلاد طفل'):undated===2?'ميلاد طفلين':'ميلاد '+num(undated)+(undated<11?' أطفال':' طفل'),undated>0);
 return fields;
}
function day(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return esc(value);
 const date=new Date(value+'T12:00:00Z');
 if(isNaN(date))return esc(value);
 return new Intl.DateTimeFormat('ar-EG',{day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Cairo'}).format(date);
}
// The three questions a volunteer asks before opening a file, always in the same place on every card.
const plain=v=>String(v??'').replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15)).trim();
const nothing=v=>/^(?:لا ?يوجد|مفيش|لا|0|[.\-–—_\s]*)$/.test(v);
const pounds=v=>num(v)+' ج';
function amount(text,least=1){
 const found=(text.replace(/(\d)[,،](?=\d{3})/g,'$1').match(/\d+(?:\.\d+)?/g)||[]).map(Number).filter(n=>n>=least);
 return found.length===1?pounds(found[0]):found.length?found.map(n=>num(n)).join(' / ')+' ج':'';
}
export function incomeFact(d){
 const pension=plain(d.pension),income=plain(d.income),none=v=>nothing(v)||/^لا ?يوجد معاش$/.test(v);
 const all=[pension,income].filter(v=>!none(v)).join(' ');
 const kind=/تكافل/.test(all)?'تكافل وكرامة':/معاش/.test(all)||!none(pension)?'معاش':/تأمين/.test(all)?'تأمين':'';
 const value=(none(pension)?'':amount(pension,50))||(none(income)?'':amount(income,50));
 if(value)return [value,kind];
 if(all)return kind==='تكافل وكرامة'?['تكافل وكرامة','المبلغ مش مكتوب']:none(pension)&&pension?['من غير معاش',income]:[all,''];
 return pension||income?['لا يوجد','','low']:['غير مسجّل','','blank'];
}
export function homeFact(d){
 const house=String(d.house||'').trim(),rent=plain(d.rent);
 if(!house)return ['غير مسجّل','','blank'];
 return [house,house==='إيجار'?(nothing(rent)?'':amount(rent))||'المبلغ مش مكتوب':''];
}
function kidsFact(d,agesByChild,count){
 const kids=d.children||[];
 if(!kids.length)return ['مفيش','','blank'];
 const typed=kid=>{const v=plain(kid.age);return /^\d{1,2}(?:\.\d+)?$/.test(v)?Math.floor(+v):null};
 const ages=agesByChild.map((age,i)=>age??typed(kids[i])).filter(age=>age!==null).sort((a,b)=>a-b);
 if(!ages.length)return [count,'السن مش مكتوب'];
 const first=ages[0],last=ages[ages.length-1];
 return [count,first===last?(first?first===1?'سنة':first===2?'سنتين':num(first)+(first<11?' سنين':' سنة'):'أقل من سنة'):num(first)+' – '+num(last)+' سنة'];
}
const cardIcons={
 call:'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
 move:'M7 4 3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8'
};
Object.assign(icons,cardIcons);
export function familyCard(row,{limit,date,docs,move,picking,picked,kids,phone,urgent,fileState,ages=ageDetails(row.data,date),missing=gaps(row.data)}){
 const d=row.data,id=esc(row.id);
 const fact=(label,[value,note,tone])=>`<span class="fam-fact ${tone||''}"><small>${label}</small><b${/\d|[٠-٩]/.test(value)||value.length<8?'':' class="words"'}>${esc(value)}</b><small>${esc(note||'')}</small></span>`;
 const place=[d.address,d.landmark].map(v=>String(v||'').trim()).filter(v=>!nothing(v)).join('، ');
 const flags=[urgent&&'<span class="hot">عاجل</span>',d.trousseau==='yes'&&'<span class="kit">شوار بنت</span>'].filter(Boolean).join('');
 const face='<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="24" cy="16" r="8"/><path d="M8 41a16 14 0 0 1 32 0"/></svg>';
 return `<article class="fam"><button type="button" class="flow-family fam-open" data-action="${picking?'family-pick':'family-open'}" data-key="${id}"${picking?` aria-pressed="${!!picked}"`:''}>
   <span class="fam-top">${docs?`<guardian-thumbnail>${face}</guardian-thumbnail>`:''}<span class="fam-who">
     <span class="fam-name"><strong>${esc(d.name||'بدون اسم')}</strong></span>
     <span class="fam-line"><span>الأب: ${esc(d.father||'غير مسجّل')}</span></span>
     <span class="fam-line">${glyph('pin')}<span>${esc(place||'العنوان غير مسجّل')}</span></span></span></span>
   ${flags?`<span class="fam-flags">${flags}</span>`:''}
   <span class="fam-facts">${fact('الأطفال',kidsFact(d,ages.ages,kids))}${fact('السكن',homeFact(d))}${fact('الدخل',incomeFact(d))}</span>
   <span class="fam-state ${missing.length?'gap':'full'}">${missing.length?'<span>ناقص: '+esc(missing.map(v=>v[1]).join('، '))+'</span>':glyph('check')+'بيانات الاستمارة كاملة'}${ages.partial?'':`<span class="until">${timeLeft(d,limit,date,ages)}</span>`}</span>
   ${docs&&fileState?`<span class="fam-files" data-tone="${fileState.tone}">${glyph(fileState.complete?'check':fileState.tone==='waiting'?'clock':'alert')}<span>${esc(fileState.text)}</span></span>`:''}</button>
   ${picking?'':`<footer>${phone?.href?`<a class="fam-act" href="${esc(phone.href)}" aria-label="اتصال ${esc(phone.text)}">${glyph('call')}<bdi dir="ltr">${esc(phone.text)}</bdi></a>`:`<span class="fam-act off">${phone?`<bdi dir="ltr">${esc(phone.text)}</bdi>`:'مفيش تليفون'}</span>`}
   ${docs?`<button type="button" class="fam-act" data-action="family-documents" data-key="${id}">${glyph('notes')}مستندات</button>`:''}
   ${move?`<button type="button" class="fam-act" data-action="family-move" data-key="${id}">${glyph('move')}نقل</button>`:''}</footer>`}</article>`;
}
export function familyActions(row,edit,follow,latestAid,lastNote){
 const missing=gaps(row.data);
 const canAct=!row.data.archived;
 const quick=[canAct&&edit&&button('تسجيل مساعدة','aid-add',row.id,'','bag'),canAct&&follow&&button('إضافة متابعة','followup-add',row.id,'soft','notes')].filter(Boolean).join('');
 const recent=(id,label,d)=>`<button type="button" data-recent="${id}"><span>${label}</span><b>${d?.date?day(d.date):'غير مسجّلة'}</b></button>`;
 return `<section class="case-now" data-part="profile">
 ${quick?`<div class="flow-actions">${quick}</div>`:''}
 <div class="flow-recent">${recent('aid','آخر مساعدة',latestAid)}${recent('updates','آخر متابعة',lastNote)}</div>
 ${edit&&missing.length&&canAct?`<div class="flow-missing"><strong>بيانات ناقصة</strong>${missing.map(([key,label])=>`<button type="button" data-fix="${key}">${glyph('edit')}${label}</button>`).join('')}</div>`:''}</section>`;
}
export function stockMetrics(d,amount){
 const target=Number(d.target)||0;
 const paid=planPaid(d),remaining=round(Math.max(0,target-paid)),missing=round(Math.max(0,remaining-amount));
 return {target,missing,remaining,paid,low:(!amount&&!target)||missing>0,empty:!amount,met:target>0&&!missing};
}
const priced=d=>d.unitPrice!=null&&d.unitPrice!==''&&Number.isFinite(+d.unitPrice);
function bar(now,goal){
 const width=goal?Math.min(100,Math.max(0,now/goal*100)):0;
 return `<span class="flow-line" aria-hidden="true"><i style="width:${width}%"></i></span>`;
}
function transferText(item){
 const q=n=>num(n)+' '+esc(item.unit);
 if(item.issued&& !item.toIssue)return 'تم صرف '+q(item.issued);
 if(!item.toIssue)return 'الوارد الخاص يغطي المطلوب';
 const left=round3(item.warehouse-item.toIssue);
 return (item.issued?'صُرف '+q(item.issued)+' · ':'')+'متبقي للصرف '+q(item.toIssue)+(left<0?' · ناقص '+q(-left):' · يتبقى '+q(left));
}
function transferButtons(item){
 const key=item.event+'|'+item.id;
 return `<span class="issue-btn">${item.toIssue>0&&item.warehouse>0?button(item.missing?'صرف جزئي':'صرف','issue-goods',key):''}${item.issued?button('إرجاع','return-goods',key,'soft'):''}</span>`;
}
export function stockRow(row,amount,unit,manual,edit,linked){
 const d=row.data,{target,remaining,paid,missing}=stockMetrics(d,amount);
 const qty=n=>num(n)+' '+esc(unit),id=esc(row.id);
 const status=target&&!remaining?'تم الصرف':missing?'ناقص '+qty(missing):!amount?(d.everAvailable?'نفد':'غير متوفر'):target?'مكتمل':'متوفر';
 const caption=d.packUnit==='كرتونة'?num(d.quantity)+' كرتونة × '+qty(d.packSize):'';
 const price=priced(d)?money(d.unitPrice)+' / '+esc(unit):'بدون سعر';
 const extras=[caption,priced(d)?'قيمة المخزون '+money(d.unitPrice*amount):'',].filter(Boolean);
 return `<article class="flow-stock ${!amount&&remaining?'out':missing?'low':'ok'}" data-stock="${id}">
  <div class="flow-row-title">${manual?'<button type="button" class="grip stock-grip" aria-label="تحريك الصنف بالسحب أو بالأسهم">↕</button>':''}<strong>${esc(d.name)}</strong><span class="flow-pill">${status}</span></div>
  <div class="stock-numbers"><span>الموجود<b>${qty(amount)}</b></span><span>المطلوب<b>${target?qty(target):'—'}</b></span><span>${missing?'العجز':'الفائض'}<b>${target?qty(Math.abs(round3(amount-remaining))):'—'}</b></span></div>
  ${paid?`<p class="portion-note">من المطلوب صُرف ${qty(paid)} · متبقي للصرف ${qty(remaining)}</p>`:""}
  ${d.portion&&d.basis!=='total'?`<p class="portion-note">${qty(d.portion)} ${portionLabel(d.basis)} × ${num(d.recipients)}</p>`:''}
  ${linked.map(({event,item})=>`<div class="linked-line"><span>${esc(event.data.name)}<small>${transferText(item)}</small></span>${edit?transferButtons(item):''}</div>`).join('')}
  <footer><details><summary>${price} <span>· تفاصيل</span></summary><div>${extras.join('<br>')||'لا توجد تفاصيل إضافية'}${edit?button('تعديل بيانات الصنف','warehouse-edit',row.id,'soft','edit'):''}</div></details>
  ${edit?button('تعديل الكمية','stock-count-edit',row.id,'soft','stock'):''}</footer>
 </article>`;
}
export function adjusted(total,change,mode,packed){
 if(!['set','in','out'].includes(mode))throw Error('اختار نوع الحركة.');
 const n=Number(change),next=round(mode==='set'?n:mode==='in'?total+n:total-n);
 if(change===''||!Number.isFinite(n)||n<0||n>1e7||round(n)!==n||(mode!=='set'&&!n)||packed&&!Number.isInteger(n))throw Error(packed?'اكتب كمية صحيحة للوحدة دي.':'راجع الكمية المدخلة.');
 if(next<0)throw Error('كمية الصرف أكبر من الموجود.');
 if(next>1e7)throw Error('الرصيد أكبر من الحد المسموح.');
 return next;
}
export function kitSummary(items,target,lookup,unit){
 let ready=items.length?Number(target):0,shortCost=0,total=0,unpriced=0,unknownShort=0;
 const rows=items.map(item=>{
   const available=round(item.available+item.warehouse+(item.issued||0));
   const units=item.required>0?Math.floor((available*target+1e-7)/item.required):0;
   ready=Math.min(ready,units);
   const d=lookup(item.catalog)?.data;
   const rate=d&&(unit(d)===item.unit?1:Number(d.unitRates?.[item.unit]));
   const price=rate>0&&priced(d)?Number(d.unitPrice)/rate:null;
   if(price==null){unpriced++;if(item.missing)unknownShort++}
   else {shortCost+=price*item.missing;total+=price*item.required}
   return {...item,stock:available,price,units};
 });
 const short=rows.filter(row=>row.missing>0).length;
 return {ready,short,rows,total,shortCost,unpriced,unknownShort};
}
export function campaignRow(campaign,items,lookup,unit){
 const {ready,short}=kitSummary(items,campaign.data.target,lookup,unit);
 const target=campaign.data.target;
 return `<button type="button" class="flow-project row ${short?'low':'ok'}" data-action="campaign-open" data-key="${esc(campaign.id)}">
  <span class="flow-row-title"><strong>${esc(campaign.data.name)}</strong><span class="flow-pill">${items.length?(short?'ناقص '+num(short):'مكتملة'):'بدون أصناف'}</span></span>
  <span>${items.length?'تغطية تقديرية '+num(ready)+' من '+num(target)+' أسرة':'المستهدف '+num(target)+' أسرة'}</span>
  ${bar(ready,target)}<span class="flow-meta">الأصناف ${num(items.length)} <span>فتح الفعالية</span></span></button>`;
}
function itemRow(item,canReceive,canMove){
 const qty=n=>num(n)+' '+esc(item.unit),missing=item.missing>0;
 const actions=(canMove?button('وارد للمخزن','stock-in',item.catalog,'soft','stock'):'')+(canReceive?button('وارد خاص','receive-item',item.id,'soft','bag'):'');
 return `<article class="flow-item ${missing?'low':'ok'}" data-product-name="${esc(item.name)}" data-missing="${missing?'yes':'no'}">
  <div class="flow-row-title"><strong>${esc(item.name)}</strong><span class="flow-pill">${missing?'ناقص '+qty(item.missing):glyph('check')+'مكتمل'}</span></div>
  <div class="flow-count"><b>المطلوب ${qty(item.required)}</b><span>مغطّى ${qty(Math.min(item.stock,item.required))}</span>${bar(item.stock,item.required)}</div>
  <div class="linked-line"><span>${qty(item.quantity)} ${portionLabel(item.basis)}<small>${transferText(item)}</small></span>${canMove?transferButtons(item):''}</div>
  <details><summary>المخزن ${qty(item.warehouse)} · وارد خاص ${qty(item.available)}</summary>
  <div>${portionLabel(item.basis)} ${qty(item.quantity)}<br>${item.price==null?'السعر غير مسجّل':'سعر الوحدة '+money(item.price)+' · تكلفة المطلوب '+money(item.price*item.required)+(missing?'<br>تكلفة النقص '+money(item.price*item.missing):'')}</div>
  ${actions?`<div class="flow-actions">${actions}</div>`:''}</details>
 </article>`;
}
export function campaignView(campaign,items,lookup,unit,canEdit,canMove,tools,chosen,hasStock){
 const {rows,short,ready,total,shortCost,unpriced,unknownShort}=kitSummary(items,campaign.data.target,lookup,unit);
 const target=campaign.data.target;
 const add=canEdit&&hasStock?button('إضافة كل أصناف المخزن','import-catalog',campaign.id,'soft','add'):'';
 if(!rows.length)return `<section class="flow-empty">مفيش أصناف مرتبطة بالفعالية لسه.${add||(!hasStock&&canMove?button('فتح المخزن','open-products'):'')}</section>`;
 const estimate=short===0?'لا يوجد عجز':short===unknownShort?'السعر غير متاح':money(shortCost)+(unknownShort?' + أصناف بدون سعر':'');
 return `<section class="flow-plan">
  <div class="flow-kit"><div><span>تغطية تقديرية للشنط</span><strong>${num(ready)} <small>من ${num(target)} أسرة</small></strong></div>
   <div><span>تكلفة النواقص</span><b>${estimate}</b></div></div>
  ${bar(ready,target)}
  <details class="flow-hint"><summary>طريقة الحساب والصرف</summary>
  <p>التغطية تشمل الرصيد المشترك والمنصرف للفعالية والوارد الخاص. الحصة الفردية تتحسب على إجمالي الأفراد. تأكيد الصرف بس هو اللي بيخصم من المخزن.</p>
  <p>${unpriced===items.length?'أسعار الأصناف غير مسجّلة.':'تكلفة المستهدف '+money(total)+(unpriced?' للأصناف المسعّرة فقط.':'')}${unknownShort?' عدد الأصناف الناقصة من غير سعر '+num(unknownShort):''}</p></details>
 </section>
 ${meters('eventStockFilter',[['','الكل',items.length],['yes','ناقص',short,'hot'],['no','مكتمل',items.length-short,'green']],chosen)}
 ${tools}
 <div class="flow-stack" id="event-products">${rows.map(item=>itemRow(item,canEdit,canMove&&lookup(item.catalog)?.kind==='warehouse')).join('')}</div>
 <p class="flow-empty" hidden id="event-no-results">مفيش أصناف مطابقة.</p>${add}`;
}
// Filter switches drive the same native controls as the advanced filter dialog.
export function syncMeters(field){
 const main=field.closest('main');
 for(const btn of main?.querySelectorAll('[data-meter]')||[]){
   if(btn.dataset.meter===field.name)btn.setAttribute('aria-pressed',String(btn.dataset.value===field.value));
 }
}
document.addEventListener('click',event=>{
 const hit=event.target.closest('[data-meter],[data-recent]');
 if(!hit)return;
 if(hit.dataset.recent){
   const tab=document.getElementById('tab-'+hit.dataset.recent);
   if(tab){tab.click();tab.focus()}
   return;
 }
 const field=hit.closest('main')?.querySelector('select[name="'+hit.dataset.meter+'"]');
 if(!field)return;
 field.value=hit.dataset.value;
 field.dispatchEvent(new Event('change',{bubbles:true}));
});
