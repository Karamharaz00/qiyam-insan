export function quantityTable(labels,rows,bodyId='',className=''){
 return '<table class="quantity-table '+className+'"><thead><tr>'+labels.map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody'+(bodyId?' id="'+bodyId+'"':'')+'>'+rows+'</tbody></table>';
}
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
   const need=summary.target,left=Math.max(0,need-summary.paid),over=summary.paid-need,pct=need>0?Math.min(100,Math.round(100*summary.paid/need)):100;
   goal='<button type="button" class="day-goal'+(left?'':' done')+'" data-action="jump-target" style="--p:'+pct+'"><span class="day-ring" aria-hidden="true"><b>'+num(pct)+'٪</b></span><span class="day-goal-text"><small>تارجتي</small><strong>'+(left?'فاضل '+money(left):over>0?'عدّيت التارجت بـ '+money(over):'خلّصت التارجت')+'</strong><em>دفعت '+money(summary.paid)+' من '+money(need)+'</em></span></button>';
  }
  const today=date();
  const rows=jobs.slice(0,4).map(r=>{const d=r.data,done=d.state==='done',late=!done&&d.due&&d.due<today;
   return '<li class="day-task'+(done?' done':'')+(late?' late':'')+'"><span class="day-dot" aria-hidden="true"></span><span class="day-task-text"><strong>'+clean(d.name)+'</strong><small>'+[manager?clean(d.recipientLabel||''):'',d.due?(late?'متأخرة · ':'')+'التسليم '+clean(new Intl.DateTimeFormat('ar-EG',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(d.due+'T00:00:00Z'))):'',done?'تمت':''].filter(Boolean).join(' · ')+'</small></span>'+button(manager?'تعديل':'تفاصيل',manager?'task-add':'task-view','ghost small',r.id)+'</li>'}).join('');
  const more=jobs.length>4?'<p class="day-more">و'+num(jobs.length-4)+' مهام تانية في «تحديثات الفريق».</p>':'';
  const tasks='<div class="day-tasks"><div class="day-tasks-head"><strong>'+(manager?'مهام الفريق':'مهامي')+'</strong><span class="day-count">'+(open.length?num(open.length)+' مفتوحة':'مفيش مفتوح')+'</span></div>'+(rows?'<ul>'+rows+'</ul>'+more:'<p class="day-empty">'+(own||manager?'مفيش مهام مفتوحة دلوقتي.':'مهامك هتظهر هنا لما الأدمن يربط اسمك بإيميل دخولك.')+'</p>')+'</div>';
  return '<section class="panel day-card" data-part="people" aria-labelledby="day-title"><header class="day-head"><h2 id="day-title">يومي في الفريق</h2>'+(manager?button('+ مهمة','task-add','secondary small'):'')+'</header><div class="day-body'+(goal?'':' no-goal')+'">'+goal+tasks+'</div></section>';
 }
 function ready(campaign,shortageCost){
  const items=eventStock(campaign);
  let total=0,missingCost=0,withoutPrice=0;
  const rows=items.map(i=>{
    const u=clean(i.unit),qty=n=>num(n)+' '+u;
    const stock=byId(i.catalog)?.data;
    const rate=stock&&(unit(stock)===i.unit?1:stock.unitRates?.[i.unit]);
    const price=rate&&stock.unitPrice!==''&&stock.unitPrice!=null?Number(stock.unitPrice)/rate:null;
    if(price==null)withoutPrice++;else {total+=price*i.required;missingCost+=price*i.missing}
    const missing=i.missing>0;
    const available=i.warehouse+i.available;
    return '<tr data-product-name="'+clean(i.name)+'" data-missing="'+(missing?'yes':'no')+'">'+
     '<th scope="row"><strong>'+clean(i.name)+'</strong><small>'+u+'</small>'+
     '<details class="quantity-more"><summary>التكلفة</summary><div>'+
     (price==null?'سعر الوحدة غير مسجّل':'سعر الوحدة '+money(price)+'<br>تكلفة المطلوب '+money(i.required*price))+
     '<br>شراء الناقص '+clean(shortageCost(i))+'<br>لكل وحدة توزيع '+qty(i.quantity)+
     (i.available?'<br>وارد مسجّل للفعالية '+qty(i.available):'')+'</div></details></th>'+
     '<td class="quantity-value">'+num(i.required)+'</td><td class="quantity-value">'+num(available)+'</td>'+
     '<td><span class="quantity-status '+(missing?'warn':'good')+'">'+(missing?num(i.missing):'مكتمل')+'</span></td></tr>';
  }).join('');
  const totals='<div class="campaign-totals">'+qtyBadge(withoutPrice?'تكلفة المطلوب المسعّر':'تكلفة المطلوب',money(total),'lilac')+qtyBadge('شراء الناقص المسعّر',money(missingCost),'sand')+(withoutPrice?'<small>'+num(withoutPrice)+' صنف سعره مش مسجّل</small>':'')+'</div>';
  return panel('منتجات الفعالية',(items.length?totals+'<div class="tools quantity-filters" role="group" aria-label="فلترة أصناف الفعالية">'+input('itemSearch','بحث باسم الصنف','','search')+select('eventStockFilter','الحالة',[['','كل الأصناف'],['yes','الأصناف الناقصة'],['no','الأصناف المكتملة']],'')+select('eventSort','ترتيب حسب',[['name','الاسم أ – ي'],['missing','الناقص الأول'],['complete','المكتمل الأول']],'name')+'</div>'+quantityTable(['الصنف','المطلوب','المتاح','الناقص'],rows,'event-products','event-table')+'<p class="subtle quantity-foot">المتاح يعتمد على رصيد المخزن الحالي، والرصيد مشترك بين الفعاليات.</p><p hidden id="event-no-results">مفيش أصناف مطابقة.</p>':'لسه مفيش أصناف في الفعالية.'),(can('warehouse')||can('campaigns'))?'<div class="actions">'+(can('campaigns')&&records('warehouse').length?button('أضف كل أصناف المخزن','import-catalog','small',campaign.id):'')+(can('warehouse')?button('تسجيل وارد بالمخزن','open-products','secondary small'):'')+'</div>':'');
 }
 return {day,task,ready};
}
