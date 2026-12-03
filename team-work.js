export function qtyBadge(label,value,tone='neutral'){
 return '<span class="qty-badge '+tone+'"><small>'+label+'</small><b>'+value+'</b></span>';
}
export function teamWork({records,byId,can,ownEmail,targets,dialog,button,select,input,notes,clean,line,panel,num,money,date,save,stockQty,unit,eventStock}){
 function task(row){
  if(!can('updates'))return;
  const d=row?.data||{},team=records('volunteer').filter(v=>v.data.email||v.data.linked);
  if(!team.length)throw Error('اربط متطوع بحساب دخول الأول.');
  dialog(row?'تعديل المهمة':'إسناد مهمة',input('name','المطلوب',d.name,'text','required maxlength="180"')+
   select('recipient','المسؤول',[['','اختار المتطوع'],...team.map(v=>[v.id,v.data.name])],d.recipient,'required')+
   input('due','تاريخ التسليم',d.due||date(),'date','required')+
   select('state','الحالة',[['open','مفتوحة'],['done','تمت']],d.state||'open')+notes('notes','التفاصيل',d.notes),
   async values=>{const id=values.get('recipient');await save('update',{task:true,audience:'one',recipient:id,recipientLabel:byId(id)?.data.name||'',name:values.get('name').trim(),due:values.get('due'),state:values.get('state'),notes:values.get('notes').trim()},row)});
 }
 function day(){
  const own=records('volunteer').find(r=>r.data.email&&r.data.email===ownEmail());
  const summary=own&&targets().find(t=>t.volunteer===own.id);
  const manager=can('updates');
  const jobs=records('update').filter(r=>r.data.task&&(manager||own&&r.data.recipient===own.id)).sort((a,b)=>Number(a.data.state==='done')-Number(b.data.state==='done')||String(a.data.due).localeCompare(String(b.data.due)));
  const open=jobs.filter(r=>r.data.state!=='done');
  let goal='';
  if(summary){
   const need=summary.target+summary.fines*summary.fine,left=Math.max(0,need-summary.paid),over=summary.paid-need,pct=need>0?Math.min(100,Math.round(100*summary.paid/need)):100;
   goal='<button type="button" class="day-goal'+(left?'':' done')+'" data-action="jump-target" style="--p:'+pct+'"><span class="day-ring" aria-hidden="true"><b>'+num(pct)+'٪</b></span><span class="day-goal-text"><small>تارجتي</small><strong>'+(left?'فاضل '+money(left):over>0?'عدّيت التارجت بـ '+money(over):'خلّصت التارجت')+'</strong><em>دفعت '+money(summary.paid)+' من '+money(need)+'</em></span></button>';
  }
  const today=date();
  const rows=jobs.slice(0,4).map(r=>{const d=r.data,done=d.state==='done',late=!done&&d.due&&d.due<today;
   return '<li class="day-task'+(done?' done':'')+(late?' late':'')+'"><span class="day-dot" aria-hidden="true"></span><span class="day-task-text"><strong>'+clean(d.name)+'</strong><small>'+[manager?clean(d.recipientLabel||''):'',d.due?(late?'متأخرة · ':'')+'التسليم '+clean(new Intl.DateTimeFormat('ar-EG',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(d.due+'T00:00:00Z'))):'',done?'تمت':''].filter(Boolean).join(' · ')+'</small></span>'+button(manager?'تعديل':'تفاصيل',manager?'task-add':'task-view','ghost small',r.id)+'</li>'}).join('');
  const more=jobs.length>4?'<p class="day-more">و'+num(jobs.length-4)+' مهام تانية في «تحديثات الفريق».</p>':'';
  const tasks='<div class="day-tasks"><div class="day-tasks-head"><strong>'+(manager?'مهام الفريق':'مهامي')+'</strong><span class="day-count">'+(open.length?num(open.length)+' مفتوحة':'مفيش مفتوح')+'</span></div>'+(rows?'<ul>'+rows+'</ul>'+more:'<p class="day-empty">'+(own||manager?'مفيش مهام مفتوحة دلوقتي.':'مهامك هتظهر هنا لما الأدمن يربط اسمك بإيميل دخولك.')+'</p>')+'</div>';
  return '<section class="panel day-card" aria-labelledby="day-title"><header class="day-head"><h2 id="day-title">يومي في الفريق</h2>'+(manager?button('+ مهمة','task-add','secondary small'):'')+'</header><div class="day-body'+(goal?'':' no-goal')+'">'+goal+tasks+'</div></section>';
 }
 function ready(campaign,shortageCost){
  const items=eventStock(campaign).slice().sort((a,b)=>Number(b.missing>0)-Number(a.missing>0));
  let total=0,missingCost=0,withoutPrice=0;
  const rows=items.map(i=>{
    const u=clean(i.unit),qty=n=>num(n)+' '+u;
    const stock=byId(i.catalog)?.data;
    const rate=stock&&(unit(stock)===i.unit?1:stock.unitRates?.[i.unit]);
    const price=rate&&stock.unitPrice!==''&&stock.unitPrice!=null?Number(stock.unitPrice)/rate:null;
    if(price==null)withoutPrice++;else {total+=price*i.required;missingCost+=price*i.missing}
    const missing=i.missing>0;
    const have=i.warehouse+i.available,pct=i.required>0?Math.min(100,Math.round(100*have/i.required)):100;
    return '<article class="product-strip event-row '+(missing?'low':'ok')+'" data-product-name="'+clean(i.name)+'"><div class="sr-main"><h3>'+clean(i.name)+'</h3><small>المطلوب '+qty(i.required)+' · المتاح '+qty(have)+(price!=null?' · '+money(price)+' لل'+u:'')+'</small></div><span class="ev-chip">'+(missing?'ناقص '+qty(i.missing):'✓ مكتمل')+'</span><div class="sr-goal"><div class="sr-bar" role="progressbar" aria-label="المتاح من المطلوب" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><span style="width:'+pct+'%"></span></div></div><details class="product-details"><summary>حساب التكلفة</summary><div>'+(i.available?'المتاح فيه '+qty(i.warehouse)+' من المخزن و'+qty(i.available)+' وارد للفعالية. ':'')+'لكل وحدة توزيع '+qty(i.quantity)+' · تكلفة المطلوب '+(price==null?'السعر مش متسجّل':money(i.required*price))+' · تكلفة شراء الناقص '+clean(shortageCost(i))+' · رصيد المخزن مشترك بين الفعاليات.</div></details></article>';
  }).join('');
  const totals='<div class="campaign-totals">'+qtyBadge(withoutPrice?'تكلفة المطلوب المسعّر':'تكلفة المطلوب',money(total),'lilac')+qtyBadge('شراء الناقص المسعّر',money(missingCost),'sand')+(withoutPrice?'<small>'+num(withoutPrice)+' صنف سعره مش مسجّل</small>':'')+'</div>';
  return panel('منتجات الفعالية',(items.length?totals+input('itemSearch','بحث باسم الصنف','','search')+'<div id="event-products">'+rows+'</div><p hidden id="event-no-results">مفيش صنف بالاسم ده.</p>':'لسه مفيش أصناف في الفعالية.'),(can('warehouse')||can('campaigns'))?'<div class="actions">'+(can('campaigns')&&records('warehouse').length?button('أضف كل أصناف المخزن','import-catalog','small',campaign.id):'')+(can('warehouse')?button('تسجيل وارد بالمخزن','open-products','secondary small'):'')+'</div>':'');
 }
 return {day,task,ready};
}