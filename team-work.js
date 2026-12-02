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
  const jobs=own?records('update').filter(r=>r.data.task&&r.data.recipient===own.id&&r.data.state!=='done').sort((a,b)=>a.data.due.localeCompare(b.data.due)):[];
  return panel('يومي في الفريق',(summary?line('المتبقي من تارجتي',money(Math.max(0,summary.target+summary.fines*summary.fine-summary.paid)),button('فتح التارجت','jump-target','secondary small')):'')+
    (jobs.length?jobs.map(r=>line(r.data.name,'التسليم '+r.data.due,button('تفاصيل المهمة','task-view','secondary small',r.id))).join(''):line('مهامي',own?'مفيش مهام مفتوحة عليك.':'ظهور مهامك هنا يحتاج ربط سجل المتطوع بإيميل دخولك.')),can('updates')?button('+ إسناد مهمة','task-add','secondary small'):'');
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
 function ready(campaign){
  const items=eventStock(campaign),covered=i=>i.available+i.held>=i.required-0.000001;
  const sorted=items.slice().sort((a,b)=>Number(covered(a))-Number(covered(b)));
  return panel('جاهزين للفعالية؟',line(num(items.filter(covered).length)+' من '+num(items.length)+' صنف جاهز','الجاهز محسوب من الوارد للفعالية والمحجوز ليها.')+sorted.map(i=>line(i.name,'محجوز '+num(i.held)+' · متاح للحجز '+num(Math.max(0,i.warehouse-i.held))+' · ناقص للشراء '+num(i.missing)+' '+i.unit,
    can('warehouse')&&can('campaigns')&&i.catalog?button(i.held?'تعديل الحجز':'حجز كمية','reserve-stock','secondary small',i.id):'')).join(''));
 }
 return {day,task,reserve,ready};
}