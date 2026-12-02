export function qtyBadge(label,value,tone='neutral'){
 return '<span class="qty-badge '+tone+'"><small>'+label+'</small><b>'+value+'</b></span>';
}
export function heldByOthers(stock,campaign){return Object.entries(stock?.holds||{}).reduce((total,[id,value])=>total+(id===campaign?0:Number(value)||0),0)}
export function planReservation(stock,campaign,total,rate,requested,needed){
 const max=Math.max(0,(total-heldByOthers(stock,campaign))*rate);
 if(!Number.isFinite(requested)||requested<0||!(rate>0)||requested>Math.min(max,needed)+0.000001)throw Error('الكمية أكبر من المتاح أو احتياج الفعالية. راجع الكمية.');
 const holds={...stock.holds};if(requested)holds[campaign]=requested/rate;else delete holds[campaign];return holds;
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
 function reserve(campaign,itemId){
  if(!can('warehouse')||!can('campaigns'))return;
  const item=eventStock(campaign).find(i=>i.id===itemId),stock=byId(item?.catalog);
  if(!stock)throw Error('الصنف غير متاح في المخزن.');
  const rate=unit(stock.data)===item.unit?1:stock.data.unitRates?.[item.unit];
  const need=Math.max(0,item.required-item.available);
  const suggested=Math.max(0,Math.floor(Math.min(need,item.warehouse)*1000)/1000);
  dialog('حجز '+item.name,line('الكمية المتاحة لهذه الفعالية',num(item.warehouse)+' '+item.unit)+input('amount','الكمية المحجوزة (صفر لإلغاء الحجز)',item.held||suggested,'number','required min="0" step="0.001"'),async values=>{
    const holds=planReservation(stock.data,campaign.id,stockQty(stock.data),rate,Number(values.get('amount')),need);
    await save('warehouse',{...stock.data,holds},stock);
  });
 }
 function ready(campaign,shortageCost){
  const items=eventStock(campaign).slice().sort((a,b)=>Number(b.missing>0)-Number(a.missing>0));
  const rows=items.map(i=>{
    const u=clean(i.unit),qty=n=>num(n)+' '+u;
    const action=can('warehouse')&&can('campaigns')&&i.catalog?button(i.held?'عدّل الحجز':'احجز من المخزن','reserve-stock','secondary small',i.id):'';
    return '<article class="product-strip" data-product-name="'+clean(i.name)+'"><header><h3>'+clean(i.name)+'</h3>'+action+'</header><div class="qty-group">'+
     qtyBadge('المطلوب',qty(i.required),'neutral')+qtyBadge('وصل',qty(i.available),'mint')+qtyBadge('محجوز لنا',qty(i.held),'lilac')+(action?'<button type="button" class="qty-tap" data-action="reserve-stock" data-key="'+clean(i.id)+'" title="حجز كمية للفعالية">'+qtyBadge('متاح نحجزه',qty(Math.max(0,i.warehouse-i.held)),'sky')+'</button>':qtyBadge('متاح نحجزه',qty(Math.max(0,i.warehouse-i.held)),'sky'))+
     qtyBadge('نحتاج نشتري',qty(i.missing),i.missing?'sand':'mint')+'</div><details class="product-details"><summary>تفاصيل الكمية</summary><div>لكل وحدة توزيع '+qty(i.quantity)+' · تكلفة شراء الناقص '+clean(shortageCost(i))+'</div></details></article>';
  }).join('');
  return panel('منتجات الفعالية',(items.length?input('itemSearch','بحث باسم الصنف','','search')+'<div id="event-products">'+rows+'</div><p hidden id="event-no-results">مفيش صنف بالاسم ده.</p>':'لسه مفيش أصناف في الفعالية.'),can('campaigns')?'<div class="actions">'+(records('warehouse').length?button('أضف كل أصناف المخزن','import-catalog','small',campaign.id):'')+(items.length?button('سجّل كمية وصلت','receipt-goods','secondary small',campaign.id):'')+'</div>':'');
 }
 return {day,task,reserve,ready};
}