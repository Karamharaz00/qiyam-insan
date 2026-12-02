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
  const manager=can('updates');const jobs=records('update').filter(r=>r.data.task&&(manager||own&&r.data.recipient===own.id)).sort((a,b)=>Number(a.data.state==='done')-Number(b.data.state==='done')||a.data.due.localeCompare(b.data.due));
  return panel('يومي في الفريق',(summary?line('المتبقي من تارجتي',money(Math.max(0,summary.target+summary.fines*summary.fine-summary.paid)),button('فتح التارجت','jump-target','secondary small')):'')+
    (jobs.length?jobs.map(r=>line(r.data.name,[r.data.recipientLabel,'التسليم '+r.data.due,r.data.state==='done'?'تمت':'مفتوحة'].filter(Boolean).join(' · '),manager?button('تعديل المهمة','task-add','secondary small',r.id):button('تفاصيل المهمة','task-view','secondary small',r.id))).join(''):line('مهامي',own?'مفيش مهام مفتوحة عليك.':'ظهور مهامك هنا يحتاج ربط سجل المتطوع بإيميل دخولك.')),can('updates')?button('+ إسناد مهمة','task-add','secondary small'):'');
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
    return '<article class="product-strip" data-product-name="'+clean(i.name)+'"><header><h3>'+clean(i.name)+'</h3><span class="qty-badge '+(missing?'sand':'mint')+'">'+(missing?'ناقص '+qty(i.missing):'✓ مكتمل')+'</span></header><div class="qty-group">'+qtyBadge('المطلوب',qty(i.required),'neutral')+qtyBadge('المتاح',qty(i.warehouse+i.available),'sky')+qtyBadge('سعر '+u,price==null?'غير مسجّل':money(price),'lilac')+'</div><details class="product-details"><summary>حساب التكلفة</summary><div>'+(i.available?'المتاح يشمل '+qty(i.warehouse)+' من المخزن و'+qty(i.available)+' وارد مسجّل قبل كده. ':'')+'لكل وحدة توزيع '+qty(i.quantity)+' · تكلفة المطلوب '+(price==null?'السعر غير مسجّل':money(i.required*price))+' · تكلفة شراء الناقص '+clean(shortageCost(i))+' · الرصيد مشترك بين الفعاليات.</div></details></article>';
  }).join('');
  const totals='<div class="campaign-totals">'+qtyBadge(withoutPrice?'تكلفة المطلوب المسعّر':'تكلفة المطلوب',money(total),'lilac')+qtyBadge('شراء الناقص المسعّر',money(missingCost),'sand')+(withoutPrice?'<small>'+num(withoutPrice)+' صنف سعره مش مسجّل</small>':'')+'</div>';
  return panel('منتجات الفعالية',(items.length?totals+input('itemSearch','بحث باسم الصنف','','search')+'<div id="event-products">'+rows+'</div><p hidden id="event-no-results">مفيش صنف بالاسم ده.</p>':'لسه مفيش أصناف في الفعالية.'),(can('warehouse')||can('campaigns'))?'<div class="actions">'+(can('campaigns')&&records('warehouse').length?button('أضف كل أصناف المخزن','import-catalog','small',campaign.id):'')+(can('warehouse')?button('تسجيل وارد بالمخزن','open-products','secondary small'):'')+'</div>':'');
 }
 return {day,task,ready};
}