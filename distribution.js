export const round3=x=>Math.round(x*1000)/1000;
export const isPiece=unit=>['زجاجة','قطعة','علبة','عبوة','كيس','كرتونة'].includes(unit);
export const portionLabel=b=>b==='person'?'للفرد':b==='total'?'إجمالي':'للأسرة';
export function checkAmount(q,unit){
 if(!Number.isFinite(q)||q<0||round3(q)!==q||q>1e8)throw Error('راجع الكمية حتى ٣ خانات عشرية.');
 if(isPiece(unit)&&!Number.isInteger(q))throw Error('اكتب كمية صحيحة بوحدة '+unit+'.');
 return q;
}
export function demand(data,item){
 const count=item.basis==='total'?1:item.basis==='person'?data.persons:data.target;
 return round3(+item.quantity*(Number(count)||0));
}
export function calculate(q,basis,count,unit){
 if(!Number.isInteger(count)||count<=0||count>100000)throw Error('أدخل عدد '+(basis==='person'?'الأفراد':'الأسر')+' بشكل صحيح.');
 if(!q)throw Error('أدخل كمية أكبر من صفر.');
 return checkAmount(round3(checkAmount(q,unit)*count),unit);
}
export function planningFields(d,select,input,clean){
 return `<div class="plan-fields full">
  ${select('basis','طريقة حساب المطلوب',[['total','إجمالي الكمية'],['family','حصة لكل أسرة'],['person','حصة لكل فرد']],d.basis||'total')}
  <div class="plan-grid">
  ${input('target','الكمية المطلوبة',d.target??'','number','min="0" max="100000000" step="0.001"')}
  ${input('portion','الحصة',d.portion??'','number','step="0.001" min="0.001" max="100000"')}
  ${input('recipients','العدد',d.recipients??'','number','step="1" min="1" max="100000"')}
  </div>${d.planLink?`<label><input type="checkbox" name="restartPlan"> بدء خطة جديدة دون احتساب المنصرف السابق (${planPaid(d)})</label>`:''}<output aria-live="polite"></output></div>`;
}
export function bindPlan(form,num,initial={}){
 const f=form.elements,output=form.querySelector('.plan-fields output');
 function update(){
  const basis=f.basis.value,calc=basis!=='total',unit=f.packUnit.value==='كرتونة'?f.contentUnit.value:f.packUnit.value;
  for(const el of [f.portion,f.recipients]){
    el.parentElement.hidden=el.disabled=!calc;el.required=calc;
  }
  f.target.parentElement.hidden=calc;
  f.target.readOnly=calc;
  f.quantity.step=isPiece(f.packUnit.value)?'1':'0.001';
  f.target.step=f.portion.step=f.portion.min=isPiece(unit)?'1':'0.001';
  f.target.parentElement.firstChild.textContent='الكمية المطلوبة ('+unit+')';
  f.portion.parentElement.firstChild.textContent='الحصة ('+unit+')';
  f.recipients.parentElement.firstChild.textContent=basis==='person'?'عدد الأفراد':'عدد الأسر';
  try{
   if(calc)f.target.value=calculate(+f.portion.value,basis,+f.recipients.value,unit);
   if(f.target.value===''){output.textContent='يمكن ترك المطلوب فارغًا.';return}
   const available=round3(+f.quantity.value*(f.packUnit.value==='كرتونة'?+f.packSize.value:1));
   const target=checkAmount(+f.target.value,unit),paid=f.restartPlan?.checked?0:planPaid(initial),rest=round3(available-Math.max(0,target-paid));
   output.textContent='المطلوب '+num(target)+' '+unit+(paid?' · صُرف '+num(paid):'')+' · '+(rest<0?'ناقص ':'بعد الصرف ')+num(Math.abs(rest))+' '+unit;
  }catch(err){if(calc)f.target.value='';output.textContent=err.message}
 }
 for(const ev of ['input','change','restore-scoped'])form.addEventListener(ev,update);
 update();
}
export function readPlan(values,data,unit){
 const basis=values.get('basis')||'total';
 checkAmount(data.quantity,data.packUnit);
 if(data.packUnit==='كرتونة')checkAmount(data.packSize,unit);
 if(basis==='total'){
   delete data.portion;delete data.recipients;
   if(data.target!=='')checkAmount(data.target,unit);
 }else{
   data.portion=Number(values.get('portion'));data.recipients=Number(values.get('recipients'));
   data.target=calculate(data.portion,basis,data.recipients,unit);
 }
 data.basis=basis;
 if(values.has('restartPlan'))delete data.planLink;
 delete data.restartPlan;
}
export function issuedQty(data,event,id){
 return Number(data?.issues?.find(i=>i.event===event&&i.item===id)?.qty)||0;
}
export function planPaid(d){
 if(!d.planLink)return 0;
 return issuedQty(d,d.planLink.event,d.planLink.item);
}
function samePlan(d,event,item,unit){
 if(d.planLink)return d.planLink.event===event.id&&d.planLink.item===item.id;
 if(!d.basis||item.unit!==unit||+d.target!==item.required)return false;
 if(d.basis==='total')return item.basis==='total';
 return d.basis===(item.basis||'family')&&+d.portion===+item.quantity;
}
export function balance(data,event,item,delta,stockQty,stockUnit){
 const d=data.displayStock||data,unit=stockUnit(d),factor=unit===item.unit?1:Number(d.unitRates?.[item.unit]);
 if(!(factor>0))throw Error('راجع معامل التحويل للصنف.');
 const before=issuedQty(data,event.id,item.id);
 const after=round3(before+delta);
 checkAmount(Math.abs(delta),item.unit);
 if(delta===0||after<0||delta>0&&after>round3(item.required-item.available))throw Error('راجع الكمية. اتجاوزت المتبقي أو المنصرف.');
 const qty=stockQty(d)-delta/factor;
 if(qty < -1e-8)throw Error('الرصيد لا يكفي.');
 const packs=qty/(d.packUnit==='كرتونة'?+d.packSize:1);
 if(Math.abs(round3(packs)-packs)>1e-7)throw Error('راجع وحدة التخزين. الكمية لا تناسب العبوة.');
 const quantity=checkAmount(round3(packs),d.packUnit);
 if(quantity>1e7)throw Error('راجع الرصيد بعد الإرجاع.');
 const issues=(data.issues||[]).filter(i=>i.event!==event.id||i.item!==item.id);
 if(after)issues.push({event:event.id,item:item.id,qty:after,unit:item.unit});
 const next={...d,quantity,issues,everAvailable:true};
 if(samePlan(d,event,item,unit)){
   if(after)next.planLink={event:event.id,item:item.id};
   else delete next.planLink;
 }
 if(!data.displayStock)return next;
 const rate=unit===stockUnit(data)?1:Number(d.unitRates?.[stockUnit(data)]);
 if(!(rate>0))throw Error('راجع معامل التحويل.');
 return {...data,quantity:round3(stockQty(next)*rate),issues,displayStock:next,everAvailable:true};
}
export function issueDialog(key,back,{lookup,items,save,box,dialog,stockQty,stockUnit,num,clean,input}){
 const [eventId,id]=key.split('|'),event=lookup(eventId);
 if(event?.kind!=='campaign')throw Error('راجع بيانات الفعالية.');
 const item=items(event).find(i=>i.id===id),row=lookup(item?.catalog);
 if(row?.kind!=='warehouse')throw Error('الصنف غير مرتبط بالمخزن.');
 const max=back?item.issued:Math.min(item.toIssue,item.warehouse);
 if(!(max>0))throw Error('لا توجد كمية متاحة للحركة.');
 const display=row.data.displayStock||row.data;
 const note=samePlan(display,event,item,stockUnit(display))?'الحركة دي هتتحسب ضمن المطلوب في بطاقة المخزن.':'';
 const unit=item.unit,caption=back?'إرجاع للمخزن':'صرف للفعالية';
 function next(q){
  if(q<=0||q>max)throw Error('أقصى كمية '+num(max)+' '+unit);
  return balance(row.data,event,item,back?-q:q,stockQty,stockUnit);
 }
 dialog(caption+' · '+item.name,
  '<div class="transfer-detail full">'+clean(event.data.name)+'<br>الرصيد '+clean(num(item.warehouse)+' '+unit)+' · المنصرف '+clean(num(item.issued)+' '+unit)+'<br>'+note+'</div>'+
  input('quantity',back?'الكمية المرتجعة ('+unit+')':'كمية الصرف ('+unit+')',max,'number','required min="0.001" step="any" max="'+max+'"')+
  '<output class="transfer-detail full" aria-live="polite"></output>',async values=>{
    if(lookup(eventId)?.revision!==event.revision||lookup(row.id)?.revision!==row.revision)throw Error('تغيرت البيانات. افتح الحركة من جديد.');
    await save('warehouse',next(Number(values.get('quantity'))),row);
  },null,{done:back?'تأكيد الإرجاع':'تأكيد الصرف'});
 const form=box.querySelector('form'),field=form.elements.quantity;
 form.dataset.noDraft='true';
 field.oninput=()=>{
   try{next(+field.value);form.querySelector('output').textContent='بعد التأكيد يتبقى '+num(round3(item.warehouse+(back?1:-1)*Number(field.value)))+' '+unit+' في المخزن'}
   catch(e){form.querySelector('output').textContent=e.message}
 };
 field.oninput();
}
