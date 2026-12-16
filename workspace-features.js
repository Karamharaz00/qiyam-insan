import {compareNames,searchKey as norm,addListSearch,byName} from './directory.js';
import {compactFilters,robotControls} from './list-controls.js';
import {mountRobot} from './robot.js';
import {cashSummary} from './ledger.js';
import {bindIntake} from './stock-intake.js';
import {quantityTable} from './team-work.js';
export function workspaceFeatures({dailyWork,openAssistant,refreshStock,notify,named, records, num, stockQuantity, stockUnit, line, clean, stockCaption, actions, button, deleteButton, moneyValue, byId, select, input, asObject, dialog, units, box, saveRecord, panel, visiblePages, canProducts, canMoney, admin, sideLabels, hero, empty, stat, cash, moneyRows, getViewer, getMembers, editStock, editMeeting, personTarget,targets,applyLocal=()=>{},laterSync=()=>{},undoNotice=null}){
const stockStates={ok:'متوفر',low:'ناقص',out:'خلص',none:'مش متوفر'};
function stockStatus(d){const q=stockQuantity(d),t=Number(d.target)||0;return q>0?(t&&q<t?'low':'ok'):(d.everAvailable?'out':'none')}
const packUnitOf=d=>d.packUnit||stockUnit(d);
const pendingStock=new Map();
const plusIcon='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
const minusIcon='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg>';
function stockRow(row){
  const d=row.data,id=clean(row.id),unit=packUnitOf(d),packed=unit==='كرتونة',cu=stockUnit(d);
  const pending=pendingStock.get(row.id);
  const qty=pending?.want??(Number(d.quantity)||0);
  const view={...d,quantity:qty},state=stockStatus(view),total=stockQuantity(view);
  const target=Number(d.target)||0,missing=Math.max(0,Math.round((target-total)*1000)/1000);
  const note=state==='low'?'ناقص '+num(missing)+' '+cu:state==='out'?'خلص':state==='none'?'مش متوفر':'متوفر'+(target?' · المستهدف '+num(target)+' '+cu:'');
  const extra=[hasPrice(d)?moneyValue(d.unitPrice)+' لل'+cu:'',packed?num(total)+' '+cu+' في الكراتين':''].filter(Boolean).join(' · ');
  const name=clean(d.name),can=editStock();
  const details=clean(stockCaption(d))+(target?'<br>المستهدف '+num(target)+' '+clean(cu)+(missing?' · ناقص '+num(missing):''):'')+(hasPrice(d)?'<br>قيمة الموجود '+moneyValue(Number(d.unitPrice)*total):'');
  return '<article class="srow" data-stock="'+id+'" data-state="'+state+'"'+(pending?' data-pending="true"':'')+'>'+
    '<div class="s-info">'+(stockSort==='manual'?'<button type="button" class="grip stock-grip" aria-label="تحريك الصنف بالسحب أو بالأسهم">↕</button>':'')+
    '<strong>'+name+'</strong><small><i class="s-dot" aria-hidden="true"></i><span class="s-state">'+clean(note)+'</span></small>'+(extra?'<small class="s-extra">'+clean(extra)+'</small>':'')+'</div>'+
    '<div class="s-qty">'+
      (can?'<button type="button" class="s-step" data-stock-step="-1" data-key="'+id+'" aria-label="سحب ١ '+clean(unit)+' من '+name+'"'+(qty<=0?' disabled':'')+'>'+minusIcon+'</button>':'')+
      (can?'<button type="button" class="s-amount" data-action="stock-count-edit" data-key="'+id+'" aria-label="كمية '+name+': '+num(qty)+' '+clean(unit)+'. اضغط للوارد أو المنصرف">':'<span class="s-amount">')+'<b>'+num(qty)+'</b><small>'+clean(unit)+'</small>'+(can?'</button>':'</span>')+
      (can?'<button type="button" class="s-step plus" data-stock-step="1" data-key="'+id+'" aria-label="إضافة ١ '+clean(unit)+' لـ '+name+'">'+plusIcon+'</button>':'')+
    '</div>'+
    '<button type="button" class="s-toggle" data-stock-more aria-expanded="false" aria-controls="sd-'+id+'" aria-label="تفاصيل '+name+'"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button>'+
    '<div class="s-detail" id="sd-'+id+'" hidden><p>'+details+'</p>'+(can?'<div class="quantity-actions">'+button('تعديل الصنف','warehouse-edit','secondary small',row.id)+deleteButton(row.id)+'</div>':'')+'</div>'+
  '</article>';
}
function stockPills(rows){
  const counts={ok:0,low:0,out:0,none:0};
  for(const r of rows)counts[stockStatus(r.data)]++;
  return '<div class="stock-pills" role="group" aria-label="فلترة بالحالة">'+[['','الكل',rows.length],['low','ناقص',counts.low],['out','خلص',counts.out],['ok','متوفر',counts.ok],['none','مش متوفر',counts.none]]
    .filter(([key,,n])=>!key||n||stockFilter===key).map(([key,label,n])=>'<button type="button" class="need-chip" data-tone="'+(key||'all')+'" data-stock-filter="'+key+'" aria-pressed="'+(stockFilter===key)+'"><span>'+label+'</span><b>'+num(n)+'</b></button>').join('')+'</div>';
}
function stockCards(){
  const query=norm(stockQuery);
  const all=orderedProducts().filter(({data})=>norm(data.name).includes(query));
  const rows=stockList();
  return stockPills(all)+(rows.length?'<div class="stock-db">'+rows.map(stockRow).join('')+'</div>':empty(stockFilter?'مفيش أصناف بالحالة دي. اضغط «الكل».':'مفيش أصناف مطابقة. جرّب تغيير البحث.'));
}
function displayRow(id){const r=byId(id);return r&&(r.data.displayStock?{...r,data:r.data.displayStock}:r)}
function paintStock(id,focus){
  const node=document.querySelector('.srow[data-stock="'+CSS.escape(id)+'"]'),row=displayRow(id);
  if(!node||!row)return;
  const open=node.querySelector('[data-stock-more]')?.getAttribute('aria-expanded')==='true';
  node.outerHTML=stockRow(row);
  const fresh=document.querySelector('.srow[data-stock="'+CSS.escape(id)+'"]');
  if(open){fresh.querySelector('[data-stock-more]').setAttribute('aria-expanded','true');fresh.querySelector('.s-detail').hidden=false}
  if(focus)fresh.querySelector(focus)?.focus({preventScroll:true});
}
async function saveQuantity(row,quantity){
  const d=row.data.displayStock??row.data,total=Number(d.quantity)||0;
  const next={...d,quantity,everAvailable:Boolean(d.everAvailable||total>0||quantity>0)};
  if(!row.data.displayStock){await saveRecord('warehouse',next,row);return}
  // Linked campaigns may still use the previous unit. Keep its conversion intact.
  const base=stockUnit(row.data),factor=base===stockUnit(next)?1:next.unitRates?.[base];
  if(!(factor>0))throw Error('راجع معامل التحويل من تفاصيل الصنف.');
  await saveRecord('warehouse',{...row.data,displayStock:next,everAvailable:next.everAvailable,quantity:stockQuantity(next)*factor},row);
}
function stepStock(id,dir,control){
  const row=byId(id);
  if(!row||!editStock())return;
  const d=row.data.displayStock??row.data,packed=packUnitOf(d)==='كرتونة';
  const st=pendingStock.get(id)||{want:null,saving:false,origin:Number(d.quantity)||0,timer:0,saves:0};
  const base=st.want??(Number(d.quantity)||0);
  st.want=Math.max(0,packed?Math.round(base)+dir:Math.round((base+dir)*1000)/1000);
  pendingStock.set(id,st);
  paintStock(id,document.activeElement===control?'[data-stock-step="'+dir+'"]':'');
  clearTimeout(st.timer);
  st.timer=setTimeout(()=>flushStock(id),850);
}
async function flushStock(id){
  const st=pendingStock.get(id);
  if(!st||st.saving)return;
  const row=byId(id);
  if(!row){pendingStock.delete(id);return}
  const have=Number((row.data.displayStock??row.data).quantity)||0;
  if(st.want==null||st.want===have){finishStock(id,st,row);return}
  st.saving=true;
  try{await saveQuantity(row,st.want);st.saves++;applyLocal()}
  catch(error){pendingStock.delete(id);paintStock(id);notify(error.message);return}
  finally{st.saving=false}
  const now=byId(id);
  if(st.want!==(Number((now.data.displayStock??now.data).quantity)||0)){flushStock(id);return}
  finishStock(id,st,now);
}
function finishStock(id,st,row){
  if(pendingStock.get(id)!==st)return;
  pendingStock.delete(id);
  paintStock(id);
  if(!st.saves)return;
  laterSync();
  const d=row.data.displayStock??row.data,unit=packUnitOf(d),revision=row.revision,text=d.name+': '+num(st.origin)+' ← '+num(Number(d.quantity)||0)+' '+unit;
  if(!undoNotice){notify(text);return}
  undoNotice(text,async()=>{
    const current=byId(id);
    if(!editStock()||current?.revision!==revision){notify('اتغيّر الصنف من حد تاني. راجع الكمية الأول.');return}
    await saveQuantity(current,st.origin);applyLocal();
    const list=document.querySelector('#stock-list');if(list)list.innerHTML=stockCards();
    laterSync();notify('رجّعنا الكمية لـ '+num(st.origin)+' '+unit+'.');
  });
}
document.addEventListener('click',e=>{
  const step=e.target.closest?.('[data-stock-step]');
  if(step&&!step.disabled){stepStock(step.dataset.key,Number(step.dataset.stockStep),step);return}
  const pill=e.target.closest?.('[data-stock-filter]');
  if(pill){
    const key=pill.dataset.stockFilter;stockFilter=stockFilter===key?'':key;
    const list=document.querySelector('#stock-list');if(list){list.innerHTML=stockCards();list.querySelector('[data-stock-filter="'+key+'"]')?.focus({preventScroll:true})}
    return;
  }
  const more=e.target.closest?.('[data-stock-more]');
  if(more){const open=more.getAttribute('aria-expanded')!=='true';more.setAttribute('aria-expanded',String(open));const box=document.getElementById(more.getAttribute('aria-controls'));if(box)box.hidden=!open}
});
function syncWarehouse(form){
  const packed=form.elements.packUnit.value==='كرتونة';
  const details=form.querySelector('.pack-details');
  details.hidden=!packed;
  details.querySelectorAll('input,select').forEach(el=>el.disabled=!packed||el.dataset.locked==='true');
  const unit=packed?form.elements.contentUnit.value:form.elements.packUnit.value;
  const conversion=form.querySelector('#conversion');
  if(conversion){conversion.hidden=unit===conversion.dataset.old;form.elements.exchange.disabled=conversion.hidden;form.elements.exchange.required=!conversion.hidden;if(!conversion.hidden)form.elements.exchange.parentElement.firstChild.textContent='كل '+unit+' تساوي كام '+conversion.dataset.old+'؟'}
  form.elements.unitPrice.parentElement.firstChild.textContent='سعر '+unit+' بالجنيه';
  form.querySelector('#stock-target-unit').textContent='بوحدة '+unit;
}
function editQuantity(row){
 const d=row.data.displayStock??row.data;
 const unit=packUnitOf(d),packed=unit==='كرتونة';
 const total=Number(d.quantity)||0;
 dialog('كمية '+d.name,
   '<div class="qty-modes full" role="radiogroup" aria-label="نوع الحركة">'+[['add','وارد +'],['take','منصرف −'],['set','العدد الفعلي']].map(([value,label])=>'<label><input type="radio" name="mode" value="'+value+'"'+(value==='take'?' checked':'')+'><span>'+label+'</span></label>').join('')+'</div>'+
   '<div class="quantity-change full"><span>الموجود حاليًا</span><strong>'+clean(num(total)+' '+unit)+'</strong></div>'+
   '<div class="full">'+input('quantity','كام '+unit+' طلع؟','','number','required min="0" step="'+(packed?'1':'0.001')+'" max="10000000" inputmode="decimal"')+'</div>'+
   '<output class="qty-preview full" aria-live="polite"></output>',
   async (values,form)=>{
     const mode=values.get('mode'),amount=Number(values.get('quantity'));
     if(!Number.isFinite(amount)||amount<0||(packed&&!Number.isInteger(amount)))throw Error('راجع الرقم اللي كتبته.');
     const quantity=mode==='add'?total+amount:mode==='take'?total-amount:amount;
     if(quantity<0)throw Error('المنصرف أكتر من الموجود ('+num(total)+' '+unit+').');
     form.quantityUndo={row,email:getViewer().email};
     await saveQuantity(row,Math.round(quantity*1000)/1000);
   },null,{done:'حفظ الحركة'});
 const form=box.querySelector('form'),field=form.elements.quantity,label=field.closest('label').firstChild,preview=form.querySelector('.qty-preview'),save=form.querySelector('[type=submit]');
 const words={add:['كام '+unit+' دخل؟','حفظ الوارد'],take:['كام '+unit+' طلع؟','حفظ المنصرف'],set:['العدد الموجود فعلًا ('+unit+')','حفظ العدد']};
 function update(reset){
   const mode=form.elements.mode.value,amount=Number(field.value);
   label.textContent=words[mode][0];save.textContent=words[mode][1];
   if(reset){field.value=mode==='set'?total:'';field.focus();field.select()}
   if(field.value===''||!Number.isFinite(amount)){preview.textContent='';return}
   const next=mode==='add'?total+amount:mode==='take'?total-amount:amount;
   preview.textContent=next<0?'المنصرف أكتر من الموجود':'هيبقى الموجود '+num(Math.round(next*1000)/1000)+' '+unit;
   preview.dataset.bad=String(next<0);
 }
 form.addEventListener('change',e=>{if(e.target.name==='mode')update(true)});
 field.addEventListener('input',()=>update(false));
 update(true);
}
function warehouseForm(row){
  const d=row?.data?.displayStock??row?.data??{};
  const linked=Boolean(row&&records('campaign').some(x=>x.data.items.some(i=>i.catalog===row.id)));
  dialog(row?'تعديل صنف المخزن':'إضافة صنف للمخزن',input('name','اسم الصنف',d.name,'text','required maxlength="180"')+
    input('quantity','الكمية الموجودة',d.quantity,'number','required min="0" step="0.001" max="10000000"')+
    (linked?'<div class="full" id="conversion" data-old="'+clean(stockUnit(d))+'">'+input('exchange','كل وحدة جديدة تساوي كام من الوحدة القديمة؟','','number','min="0.000001" step="any"')+'<small>راجع الكمية والمستهدف والسعر بالوحدة الجديدة قبل الحفظ.</small></div>':'')+select('packUnit','وحدة التخزين',units.map(x=>[x,x]),d.packUnit,'')+
    input('unitPrice','سعر وحدة المحتوى بالجنيه',d.unitPrice,'number','min="0" step="0.01"')+
    '<label>الكمية المستهدفة <span class="subtle" id="stock-target-unit"></span><input name="target" type="number" min="0" max="100000000" step="0.001" value="'+clean(d.target)+'"></label>'+
    '<div class="pack-details full"><div class="form-grid">'+input('packSize','كم وحدة في الكرتونة؟',d.packSize,'number','required min="0.001" step="0.001" max="10000"')+
    select('contentUnit','وحدة محتوى الكرتونة',units.filter(u=>u!=='كرتونة').map(x=>[x,x]),d.contentUnit,'')+'</div></div>',
    async values=>{
      const data={...d,...asObject(values),everAvailable:Boolean(d.everAvailable||Number(d.quantity)>0||Number(values.get('quantity'))>0),quantity:Number(values.get('quantity')),target:values.get('target')===''?'':Number(values.get('target')),packUnit:values.get('packUnit'),
        packSize:Number(values.get('packSize')||1),contentUnit:values.get('contentUnit')||''};
      delete data.exchange;
      if(row&&stockUnit(d)!==stockUnit(data)){
        const factor=Number(values.get('exchange'));
        if(linked&&!(factor>0))throw Error('سجّل معامل التحويل للصنف المرتبط.');
        data.unitRates={};
        if(linked)for(const [unit,rate] of Object.entries({...d.unitRates,[stockUnit(d)]:1}))data.unitRates[unit]=rate*factor;
      }
      if(records('warehouse').some(x=>x.id!==row?.id&&x.data.name===data.name))throw Error('الصنف موجود في المخزن بالفعل.');
      if(data.packUnit==='كرتونة'&&(!Number.isInteger(data.quantity)||data.packSize<=0))throw Error('اكتب عدد كراتين صحيح وكمية المحتوى داخل كل كرتونة.');
      const baseUnit=row&&stockUnit(row.data);
      if(linked&&stockUnit(data)!==baseUnit){
        const ratio=data.unitRates?.[baseUnit];
        if(!(ratio>0))throw Error('راجع معامل التحويل قبل الحفظ.');
        await saveRecord('warehouse',{...data,displayStock:data,packUnit:baseUnit,packSize:1,contentUnit:'',
          quantity:stockQuantity(data)*ratio,target:data.target===''?'':data.target*ratio,
          unitPrice:hasPrice(data)?Number(data.unitPrice)/ratio:''},row);
      }else await saveRecord('warehouse',data,row);
    },row);
  syncWarehouse(box.querySelector('form'));
}
function shortageCost(item){
  const w=byId(item.catalog)?.data;
  if(!item.missing)return moneyValue(0);
  const rate=w&&(stockUnit(w)===item.unit?1:w.unitRates?.[item.unit]);
  return rate&&hasPrice(w)?moneyValue(item.missing*w.unitPrice/rate):'السعر غير مسجّل';
}
const hasPrice=d=>d.unitPrice!==''&&d.unitPrice!=null;
let stockSort='name', stockFilter='', stockQuery='';
const orderKey=()=>'qiyam-stock-order:'+getViewer().email;
function orderedProducts(){
  let saved=[];
  if(stockSort==='manual')try{saved=JSON.parse(localStorage.getItem(orderKey())||'[]')}catch{}
  const ranks=new Map((Array.isArray(saved)?saved:[]).map((id,i)=>[id,i]));
  return records('warehouse').map(r=>r.data.displayStock?{...r,data:r.data.displayStock}:r).sort((a,b)=>(ranks.get(a.id)??Infinity)-(ranks.get(b.id)??Infinity));
}
function stockList(){
  const query=norm(stockQuery);
  const list=orderedProducts().filter(({data})=>(!stockFilter||stockFilter===stockStatus(data))&&norm(data.name).includes(query));
  if(stockSort==='need'){const lvl=d=>({out:0,none:0,low:1,ok:2})[stockStatus(d)];list.sort((a,b)=>lvl(a.data)-lvl(b.data)||byName(a,b))}
  if(['low','high'].includes(stockSort))list.sort((a,b)=>Number(hasPrice(b.data))-Number(hasPrice(a.data))||(Number(a.data.unitPrice)-Number(b.data.unitPrice))*(stockSort==='low'?1:-1));
  return list;
}
function warehouseProducts(){
  const intake=editStock()?'<form id="quick-intake" class="intake-bar"><label><span class="visually-hidden">وارد سريع: اكتب الكمية والصنف</span><input name="sentence" required maxlength="120" placeholder="وارد سريع: جالنا ٣٠٠ رز" autocomplete="off" aria-label="وارد سريع: اكتب الكمية والصنف"></label><button type="submit" class="btn">أضف للمخزن</button><output aria-live="polite"></output></form>':'';
  return '<div class="db-sheet stock-sheet">'+intake+
    '<div class="tools quantity-filters">'+input('stockQuery','بحث',stockQuery,'search','placeholder="اسم الصنف"')+
    select('stockSort','ترتيب حسب',[['name','الاسم أ – ي'],['need','الناقص الأول'],['low','سعر الوحدة من الأرخص'],['high','سعر الوحدة من الأغلى'],['manual','ترتيبي بالسحب']],stockSort)+'</div><div id="stock-list">'+stockCards()+'</div></div>';
}
function moveHandle(person=false){
 if(!person||!manualPeople())return '';
 return '<button type="button" class="grip person-grip" aria-label="تحريك المتطوع، اسحب أو استخدم سهم أعلى وأسفل" title="اسحب للترتيب">↕</button>';
}
function peopleMode(){return localStorage.getItem(peopleKey()+':mode')||'auto'}
function manualPeople(){return peopleMode()==='manual'}
function personSortControl(){return select('personSort','ترتيب المتطوعين',[['auto','الاسم أ – ي'],['paid','الأعلى دفعًا في التارجت'],['manual','ترتيبي بالسحب']],peopleMode())}
function changePersonSort(mode){localStorage.setItem(peopleKey()+':mode',mode)}
function orderTargets(rows){return peopleMode()==='paid'?[...rows].sort((a,b)=>b.paid-a.paid||byName(a,b)):orderedPeople(rows,r=>r.volunteer)}
function peopleKey(){return 'qiyam-volunteers-order:'+getViewer().email}
function orderedPeople(rows,id){
 let saved=[];try{saved=JSON.parse(localStorage.getItem(peopleKey())||'[]')}catch{}
 if(!manualPeople())return [...rows].sort(byName);
 const rank=new Map((Array.isArray(saved)?saved:[]).map((key,i)=>[key,i]));
 const nm=r=>String(r?.data?.name??r?.name??'');
 return [...rows].sort((a,b)=>(rank.get(id(a))??Infinity)-(rank.get(id(b))??Infinity)||compareNames(nm(a),nm(b)));
}
function moveProduct(source,dest){
  if(!source||!dest||source===dest||source.parentNode!==dest.parentNode)return;
  const siblings=[...source.parentNode.children];
  if(source.dataset.sortPerson){
    const ids=[...new Set([...siblings.map(node=>node.dataset.sortPerson).filter(Boolean),...orderedPeople(records('volunteer'),r=>r.id).map(r=>r.id),...Array.from(document.querySelectorAll('[data-sort-person]'),node=>node.dataset.sortPerson)])];
    const from=ids.indexOf(source.dataset.sortPerson),to=ids.indexOf(dest.dataset.sortPerson);
    if(from<0||to<0)return;
    ids.splice(from,1);ids.splice(to,0,source.dataset.sortPerson);localStorage.setItem(peopleKey(),JSON.stringify(ids));
    const rank=new Map(ids.map((key,i)=>[key,i]));
    for(const list of document.querySelectorAll('.attendance-grid,.target-list,.volunteer-list')){
      const people=[...list.children].filter(el=>el.dataset.sortPerson);
      people.sort((a,b)=>rank.get(a.dataset.sortPerson)-rank.get(b.dataset.sortPerson)).forEach(el=>list.append(el));
    }return;
  }
  if(source.dataset.stock){
    const ids=orderedProducts().map(r=>r.id);
    const at=ids.indexOf(dest.dataset.stock);
    ids.splice(ids.indexOf(source.dataset.stock),1);
    ids.splice(at,0,source.dataset.stock);
    localStorage.setItem(orderKey(),JSON.stringify(ids));
  }
  if(siblings.indexOf(source)<siblings.indexOf(dest))dest.after(source);else dest.before(source);
}
const sortable='[data-stock],fieldset.component,[data-sort-person]';
let dragged=null;
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('.grip'))return;
  dragged=e.target.closest(sortable);
  dragged?.classList.add('sorting');
  e.target.setPointerCapture(e.pointerId);
});
document.addEventListener('pointerup',e=>{
  dragged?.classList.remove('sorting');
  if(dragged)moveProduct(dragged,document.elementFromPoint(e.clientX,e.clientY)?.closest(sortable));
  dragged=null;
});
document.addEventListener('pointercancel',()=>{dragged?.classList.remove('sorting');dragged=null});
document.addEventListener('keydown',e=>{
  if(!e.target.matches('.grip')||!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  const source=e.target.closest(sortable);
  moveProduct(source,e.key==='ArrowUp'?source.previousElementSibling:source.nextElementSibling);
  e.target.focus();
});
const directories={families:'family',campaigns:'campaign',warehouse:'warehouse',donors:'donor',volunteers:'volunteer',areas:'region',updates:'update'};
function dashboardArt(name){
  return '<img class="dashboard-art dashboard-art-'+name+'" src="./dashboard-'+name+'.webp" alt="" width="240" height="240">';
}
function teamFinances(){
  if(!canMoney())return '';
  const money=cashSummary(moneyRows());
  const totalCollected=money.target+money.donations+money.fines;
  const fineShare=totalCollected>0?100*money.fines/totalCollected:0;
  const targetShare=totalCollected>0?Math.min(100,Math.max(0,100*money.target/totalCollected)):0;
  return '<section class="panel finance-overview dashboard-balance" aria-label="فلوس الفريق">'+
   '<header class="dashboard-art-card"><div class="dashboard-card-copy"><h2>فلوس الفريق</h2><span>الرصيد المتاح</span><strong>'+moneyValue(money.balance)+'</strong></div>'+dashboardArt('fund')+'</header>'+
   '<div class="dashboard-ledger"><dl class="dashboard-breakdown">'+
   [['target','التارجيت المحصّل',money.target],['gifts','التبرعات',money.donations],['fines','الغرامات المدفوعة',money.fines],['spend','المصروفات',money.expenses]].map(([kind,label,value])=>
    '<div class="dashboard-ledger-row '+kind+'"><dt><span class="dashboard-ledger-dot" aria-hidden="true"></span>'+label+'</dt><dd>'+moneyValue(value)+'</dd></div>').join('')+
   '</dl>'+(totalCollected>0?'<div class="dashboard-income-bar" style="--fines:'+fineShare+'%" aria-hidden="true"><span style="--target:'+targetShare+'%"></span></div>':'')+
   '</div></section>';
}
function personalTarget(summary){
  if(!summary)return '';
  const left=Math.max(0,summary.target-summary.paid);
  const percent=summary.target>0?Math.max(0,Math.min(100,Math.round(summary.paid*100/summary.target))):100;
  return '<section class="dashboard-target dashboard-art-card panel'+(summary.target>0&&!left?' achieved':'')+'"><div class="dashboard-card-copy"><h2>تارجتي</h2><strong>'+(left?'فاضل '+moneyValue(left):summary.target?'أحسنت، حققت التارجت!':'مفيش تارجت مطلوب')+'</strong><small>دفعت '+moneyValue(summary.paid)+' من '+moneyValue(summary.target)+'</small>'+
  '<progress max="100" value="'+percent+'" aria-label="نسبة التارجيت المدفوعة"></progress>'+
  button('تفاصيل التارجيت','jump-target','secondary small')+'</div>'+dashboardArt('target')+'</section>';
}
function upcomingMeeting(meeting){
  let date='';
  if(meeting){
    const stamp=new Date(meeting.meetingDate.slice(0,10)+'T12:00:00Z');
    date=new Intl.DateTimeFormat('ar-EG',{weekday:'short',day:'numeric',month:'long',timeZone:'UTC'}).format(stamp);
  }
  return '<section class="panel next-meeting dashboard-art-card"><div class="dashboard-card-copy"><h2>الاجتماع الجاي</h2><strong>'+clean(meeting?.name||'لسه مفيش موعد')+'</strong>'+
    (meeting?'<p>'+clean([date,meeting.meetingDate.slice(11,16),meeting.place].filter(Boolean).join(' · '))+'</p>':'')+
    (meeting?button('عرض التفاصيل','nav','meeting-action small','updates'):editMeeting()?button('+ تحديد اجتماع','meeting-edit','meeting-action small'):button('تحديثات الفريق','nav','meeting-action small','updates'))+
    '</div>'+dashboardArt('meeting')+'</section>';
}
const sectionArt={
 warehouse:'warehouse',families:'families',campaigns:'campaigns',donors:'donors',
 volunteers:'volunteers',chat:'chat',updates:'updates',access:'access',activity:'activity'
};
function sectionCarousel(pages){
 const cards=pages.filter(page=>sectionArt[page]).map(page=>{
  const label=page==='warehouse'&&!canProducts()?'حركة الفلوس':sideLabels[page];
  return '<button type="button" class="section-story-card" data-action="nav" data-key="'+page+'">'+
   '<img width="256" height="256" loading="lazy" decoding="async" src="./section-'+sectionArt[page]+'.webp" alt="">'+
   '<span class="section-story-label">'+clean(label)+'<i class="section-arrow" aria-hidden="true"></i></span></button>';
 }).join('');
 if(!cards)return '';
 return '<section class="section-carousel" aria-labelledby="dashboard-sections-title">'+
   '<header class="section-carousel-header"><h2 id="dashboard-sections-title">أقسام الفريق</h2><div class="section-carousel-controls">'+
   '<button type="button" class="section-carousel-button section-prev" aria-label="القسم السابق" title="السابق" aria-controls="dashboard-section-rail">›</button>'+
   '<button type="button" class="section-carousel-button section-next" aria-label="القسم التالي" title="التالي" aria-controls="dashboard-section-rail">‹</button>'+
   '<button type="button" class="section-carousel-button section-autoplay" aria-controls="dashboard-section-rail"></button></div></header>'+
   '<div id="dashboard-section-rail" class="section-story-rail" tabindex="0" aria-label="كروت أقسام الفريق">'+cards+'</div></section>';
}
let carouselCleanup=()=>{};
let carouselPosition;
const carouselPaused=new Map();
function mountSectionCarousel(main){
 carouselCleanup();
 const carousel=main.querySelector('.section-carousel');
 if(!carousel){carouselPosition=null;return}
 const rail=carousel.querySelector('.section-story-rail');
 const prev=carousel.querySelector('.section-prev'),next=carousel.querySelector('.section-next');
 const autoplay=carousel.querySelector('.section-autoplay');
 const cards=[...rail.querySelectorAll('.section-story-card')];
 const account=getViewer().email;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const lifecycle=new AbortController(),{signal}=lifecycle;
 let visible=false,hover=false,timer,frame,direction=1;
 function edges(){
  const view=rail.getBoundingClientRect();
  return {start:cards[0].getBoundingClientRect().right<=view.right+2,end:cards.at(-1).getBoundingClientRect().left>=view.left-2};
 }
 function update(){
  const {start,end}=edges(),edge=rail.getBoundingClientRect().right;
  prev.setAttribute('aria-disabled',String(start));
  next.setAttribute('aria-disabled',String(end));
  carousel.dataset.scrollable=String(!(start&&end));
  const nearest=cards.reduce((best,card)=>Math.abs(card.getBoundingClientRect().right-edge)<Math.abs(best.getBoundingClientRect().right-edge)?card:best);
  carouselPosition={account,key:nearest.dataset.key,end:end&&!start};
 }
 function go(card,behavior){
  rail.scrollBy({left:card.getBoundingClientRect().right-rail.getBoundingClientRect().right,behavior});
 }
 function step(order){
  const {start,end}=edges();
  if(order>0?end:start)return;
  const right=rail.getBoundingClientRect().right;
  const card=order>0?cards.find(node=>node.getBoundingClientRect().right<right-3):cards.findLast(node=>node.getBoundingClientRect().right>right+3);
  if(card)go(card,motion.matches?'instant':'smooth');
 }
 function refreshPlayback(){
  clearTimeout(timer);
  const paused=carouselPaused.get(account)??true;
  autoplay.hidden=motion.matches;
  autoplay.textContent=paused?'▶':'Ⅱ';
  autoplay.setAttribute('aria-label',paused?'تشغيل الحركة التلقائية':'إيقاف الحركة التلقائية');
  autoplay.title=autoplay.getAttribute('aria-label');
  if(!visible||paused||motion.matches||document.hidden||hover||(carousel.contains(document.activeElement)&&document.activeElement!==autoplay)||carousel.dataset.scrollable==='false')return;
  timer=setTimeout(()=>{
   const {start,end}=edges();
   if(end)direction=-1;else if(start)direction=1;
   step(direction);
   refreshPlayback();
  },4500);
 }
 const pause=()=>{carouselPaused.set(account,true);refreshPlayback()};
 autoplay.addEventListener('click',()=>{
  const resume=carouselPaused.get(account)??true;
  carouselPaused.set(account,!resume);
  if(resume){direction=edges().end?-1:1;step(direction)}
  refreshPlayback();
 },{signal});
 for(const [button,order] of [[prev,-1],[next,1]]){
  button.addEventListener('click',()=>{pause();step(order)},{signal});
 }
 rail.addEventListener('keydown',event=>{
  if(event.target!==rail||!['ArrowRight','ArrowLeft'].includes(event.key))return;
  event.preventDefault();pause();step(event.key==='ArrowLeft'?1:-1);
 },{signal});
 rail.addEventListener('pointerdown',pause,{signal,passive:true});
 rail.addEventListener('wheel',event=>{if(event.deltaX||event.shiftKey)pause()},{signal,passive:true});
 rail.addEventListener('scroll',()=>{
  if(frame)return;
  frame=requestAnimationFrame(()=>{frame=0;update()});
 },{signal,passive:true});
 carousel.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){hover=true;refreshPlayback()}},{signal});
 carousel.addEventListener('pointerleave',()=>{hover=false;refreshPlayback()},{signal});
 carousel.addEventListener('focusin',refreshPlayback,{signal});
 carousel.addEventListener('focusout',()=>queueMicrotask(()=>{if(!signal.aborted)refreshPlayback()}),{signal});
 motion.addEventListener('change',refreshPlayback,{signal});
 document.addEventListener('visibilitychange',refreshPlayback,{signal});
 if(carouselPosition?.account===account){
  const card=carouselPosition.end?cards.at(-1):cards.find(node=>node.dataset.key===carouselPosition.key);
  if(card)go(card,'instant');
 }
 update();refreshPlayback();
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refreshPlayback()},{threshold:.55});
 observer.observe(carousel);
 const resize=new ResizeObserver(()=>{update();refreshPlayback()});
 resize.observe(rail);
 carouselCleanup=()=>{clearTimeout(timer);cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();lifecycle.abort()};
}
function dashboard(){
  const pages=visiblePages();
  const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','T');
  const updates=records('update').filter(r=>!r.data.task);
  const meeting=updates.filter(r=>r.data.meetingDate>=now).sort((a,b)=>a.data.meetingDate.localeCompare(b.data.meetingDate))[0]?.data;
  const own=records('volunteer').find(r=>r.data.email===getViewer().email);
  const summary=own&&targets().find(row=>row.volunteer===own.id);
  const today=new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long',timeZone:'Africa/Cairo'}).format(new Date());
  const greeting=own?.data.name?.trim().split(/\s+/)[0];
  return '<header class="overview-head dashboard-welcome"><div><p>'+today+'</p><h1>'+(greeting?'أهلًا، '+clean(greeting):'لوحة الفريق')+'</h1></div></header>'+
    '<div class="dashboard-overview'+(canMoney()?' has-finances':'')+(summary?' has-target':'')+'">'+teamFinances()+personalTarget(summary)+upcomingMeeting(meeting)+'</div>'+
    dailyWork.day(true)+sectionCarousel(pages)+
    panel('آخر تحديثات الفريق',named(updates.slice(-4).reverse(),r=>line(r.data.name,[r.data.meetingDate?.replace('T',' '),r.data.notes].filter(Boolean).join(' · '))),button('كل التحديثات','nav','secondary small','updates'));
}
document.addEventListener('input',({target})=>{
  if(target.name==='catalogSearch'){
    const select=target.closest('.component').querySelector('[name=catalog]');
    for(const option of select.options)option.hidden=!!option.value&&!norm(option.text).includes(norm(target.value));
  }
  if(target.name==='stockQuery'){stockQuery=target.value;document.querySelector('#stock-list').innerHTML=stockCards()}

  if(target.name==='itemSearch')filterEventStock();
});
function filterEventStock(){
 const query=norm(document.querySelector('[name=itemSearch]')?.value);
 const status=document.querySelector('[name=eventStockFilter]')?.value;
 const rows=[...document.querySelectorAll('#event-products [data-product-name]')];
 for(const row of rows)row.hidden=!norm(row.dataset.productName).includes(query)||Boolean(status&&row.dataset.missing!==status);
 const message=document.querySelector('#event-no-results');
 if(message)message.hidden=rows.some(row=>!row.hidden);
}
document.addEventListener('change',({target})=>{
  if(target.name==='eventStockFilter')filterEventStock();
  if(target.name==='eventSort'){
    const body=document.querySelector('#event-products');
    if(!body)return;
    const weight=target.value==='missing'?1:target.value==='complete'?-1:0;
    const rows=[...body.rows];
    rows.sort((a,b)=>weight*(Number(b.dataset.missing==='yes')-Number(a.dataset.missing==='yes'))||
      compareNames(a.dataset.productName,b.dataset.productName));
    body.append(...rows);
  }
  if(target.name==='stockSort'||target.name==='stockFilter'){
    if(target.name==='stockSort')stockSort=target.value;else stockFilter=target.value;
    document.querySelector('#stock-list').innerHTML=stockCards();
  }
});



function organizeFamily(form){
 const grid=form.querySelector(':scope > .form-grid'),actions=form.querySelector('.dialog-actions');
 const docs=form.querySelector('.family-attachments'),scan=form.querySelector('.scan-bar');
 const groups=[
  ['ولي الأمر والتواصل',['name','mobile','whatsapp','relation','marital','nationalId','job']],
  ['أفراد الأسرة',['familySize','father','deathDate']],
  ['السكن والدخل',['region','address','landmark','house','rent','income','pension']],
  ['الاحتياجات والمتابعة',['priority','needs','trousseau','assignee','visit','notes','registered','years','healthPerson','healthNotes']],
  [docs?'المراجعة والمستندات':'مراجعة البيانات',[]]
 ];
 const entries=grid.querySelector('#entries'),children=[entries.previousElementSibling,entries,entries.nextElementSibling];
 const progress=document.createElement('div');progress.className='step-progress';
 const label=document.createElement('strong');label.setAttribute('aria-live','polite');
 const steps=document.createElement('div');steps.className='step-buttons';
 progress.append(label,steps);grid.before(progress);
 function btn(text,run,cls='btn secondary'){
   const el=document.createElement('button');el.type='button';el.className=cls;el.textContent=text;el.onclick=run;return el;
 }
 const pages=groups.map(([title,fields],i)=>{
   const step=document.createElement('section');step.className='case-step full form-grid';step.setAttribute('aria-label',title);
   if(!i&&scan){scan.classList.add('full');step.append(scan)}
   for(const key of fields){
     const field=form.elements.namedItem(key)?.closest('label');
     if(key==='healthPerson'){
       const h=document.createElement('h3');h.className='full';h.textContent='الحالة الصحية';step.append(h);
     }
     if(field)step.append(field);
   }
   if(i===1)step.append(...children);
   grid.append(step);
   const tab=btn(num(i+1),()=>show(i),'step-button');
   tab.title=title;tab.setAttribute('aria-label',title);steps.append(tab);
   return step;
 });
 const review=document.createElement('div');review.className='case-review full';pages[4].append(review);
 if(docs){docs.classList.add('full');docs.open=true;pages[4].append(docs)}
 const save=actions.querySelector('[type=submit]');save.textContent='حفظ الأسرة';
 const previous=btn('السابق',()=>show(index-1)),next=btn('التالي',()=>show(index+1),'btn');
 const finish=btn('مراجعة وحفظ',()=>show(4),'btn ghost');
 actions.prepend(previous,finish,next);
 const error=form.querySelector('.error');
 actions.prepend(error);
 let index=0;
 function preview(){
   const value=name=>{const field=form.elements.namedItem(name);return field?.selectedOptions?.[0]?.value?field.selectedOptions[0].textContent:field?.value?.trim()};
   const kids=[...entries.querySelectorAll('[name=childName]')].map(input=>input.value.trim()).filter(Boolean);
   const values=[[value('name'),value('mobile'),value('whatsapp')],[value('father'),...kids],[value('region'),value('address'),value('house'),value('income')],[value('priority'),value('needs'),value('healthNotes')]];
   review.replaceChildren(...values.map((items,i)=>{
     const row=btn('',()=>show(i),'review-line');
     const head=document.createElement('strong'),sub=document.createElement('span');
     head.textContent=groups[i][0];sub.textContent=items.filter(Boolean).join(' · ')||'مفيش بيانات مسجّلة';
     row.append(head,sub);return row;
   }));
 }
 function show(i,scroll=true){
   if(!pages[i]||save.disabled)return;
   index=i;form.dataset.step=String(i);label.textContent=num(i+1)+' من ٥ · '+groups[i][0];
   pages.forEach((p,k)=>{p.hidden=k!==i;steps.children[k].setAttribute('aria-current',k===i?'step':'false');steps.children[k].classList.toggle('past',k<i)});
   previous.hidden=i===0;save.hidden=i!==4;next.hidden=i===4;finish.hidden=i>=3;
   if(i===4)preview();
   if(scroll&&form.contains(document.activeElement)&&document.activeElement.closest('[hidden]'))steps.children[i].focus({preventScroll:true});
   if(scroll){box.scrollTop=0;form.dispatchEvent(new Event('family-step-change'))}
 }
 form.showStep=show;
 form.revealField=input=>{const i=pages.findIndex(p=>p.contains(input));if(i>=0)show(i);input.focus()};
 let reporting=false;
 form.addEventListener('invalid',event=>{
   if(reporting){event.preventDefault();return}
   reporting=true;form.revealField(event.target);queueMicrotask(()=>reporting=false);
 },true);
 form.addEventListener('click',e=>{if(e.target.closest('[data-action=child-add]')&&index===1)requestAnimationFrame(()=>entries.lastElementChild?.querySelector('[name=childName]')?.focus())});
 form.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.matches('input:not([type=file])')&&index!==4){e.preventDefault();next.click()}});
 show(0,false);
}
const filterResults={
  'family-search':'#family-list','family-filter':'#family-list','need-filter':'#family-list',
  'trousseau-filter':'#family-list','family-sort':'#family-list',
  stockQuery:'#stock-list',stockFilter:'#stock-list',stockSort:'#stock-list',
  itemSearch:'#event-products',eventStockFilter:'#event-products'
};
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
let filterMotionTimer;
function markFilter(control){
  const initial=control.tagName==='SELECT'?control.options[0]?.value:'';
  control.toggleAttribute('data-filter-active',control.value!==initial);
}
function filterFeedback(event){
  const control=event.target;
  const selector=filterResults[control.name]||filterResults[control.id];
  if(!selector||(control.tagName==='SELECT'?event.type!=='change':event.type!=='input'))return;
  markFilter(control);
  clearTimeout(filterMotionTimer);
  if(reduceMotion.matches)return;
  filterMotionTimer=setTimeout(()=>{
    if(!control.isConnected||reduceMotion.matches)return;
    const results=document.querySelector(selector);
    if(!results)return;
    const rows=[...results.querySelectorAll('tbody tr:not([hidden]),.family,.empty')].slice(0,6);
    for(const [index,row] of rows.entries()){
      if(!row.animate)continue;
      for(const animation of row.getAnimations())if(animation.id==='filter-feedback')animation.cancel();
      const animation=row.animate([{opacity:.78,translate:'0 5px'},{opacity:1,translate:'0 0'}],
        {duration:210,delay:index*13,easing:'cubic-bezier(.2,.75,.25,1)',fill:'backwards'});
      animation.id='filter-feedback';
    }
  },event.type==='input'?110:0);
}
document.addEventListener('input',filterFeedback);
document.addEventListener('change',filterFeedback);
let lastScreen='';
function navigation(){
 const nav=document.querySelector('aside nav'),main=document.querySelector('main.main');
 const items=[...nav.querySelectorAll('[data-key]')];
 const current=nav.querySelector('[aria-current]')?.dataset.key;
 main.dataset.section=current;
 mountSectionCarousel(main);
 const activeTab=main.querySelector('.warehouse-tabs .btn:not(.secondary)')?.dataset.key;
 const detail=main.querySelector('[data-action="family-back"],[data-action="campaign-back"]')?.dataset.action;
 const screen=[current,activeTab,detail].join(':');
 if(lastScreen!==screen){main.classList.add('page-enter');lastScreen=screen}
 main.querySelectorAll('.quantity-filters select,.quantity-filters input[type=search]').forEach(markFilter);
 if(current==='warehouse'&&editStock())bindIntake(main.querySelector('#quick-intake'),{rows:()=>records('warehouse'),save:saveRecord,refresh:refreshStock,notify,qty:stockQuantity,unit:stockUnit,create:entry=>{
   warehouseForm();const fields=box.querySelector('form').elements;fields.name.value=entry.name;fields.quantity.value=entry.amount;
   if(entry.unit)fields.packUnit.value=entry.unit;syncWarehouse(box.querySelector('form'));fields.packUnit.focus();
 }});

 const tools=main.querySelector('.top-tools');
 const quickActions={warehouse:['warehouse-edit','cash-add'],campaigns:['campaign-edit','receipt-goods'],volunteers:['volunteer-edit','attendance-day','target-pay'],donors:['donor-edit'],areas:['region-edit'],updates:['task-add','update-edit','meeting-edit']};
 if(tools&&quickActions[current]){
   const menu=document.createElement('details');menu.className='context-add';
   const label=document.createElement('summary');label.textContent='＋ إضافة';menu.append(label);
   const entries=document.createElement('div');menu.append(entries);
   const seen=new Set();
   for(const btn of main.querySelectorAll('button[data-action]')){
     const {action,key}=btn.dataset;
     if(!quickActions[current].includes(action)||!btn.textContent.trim().startsWith('+')||seen.has(btn.textContent))continue;
     seen.add(btn.textContent);const copy=document.createElement('button');copy.type='button';copy.className='btn secondary small';copy.textContent=btn.textContent.replace(/^\+\s*/,'');copy.onclick=()=>{menu.open=false;btn.click()};entries.append(copy);
   }
   if(seen.size)tools.prepend(menu);
 }
 const ask=document.createElement('button');
 ask.type='button';
 ask.className='assistant-robot-launch';
 ask.setAttribute('aria-haspopup','dialog');
 ask.setAttribute('aria-label','اسأل قيم');
 ask.title='اسأل قيم';
 ask.setAttribute('aria-controls','dialog');
 ask.innerHTML='<span class="assistant-robot-avatar" aria-hidden="true"><span class="assistant-robot-antenna"></span><span class="assistant-robot-face"><span class="assistant-robot-eye"></span><span class="assistant-robot-eye"></span></span></span>';
 main.parentElement.append(ask);
 mountRobot(ask,()=>openAssistant(current));
 addListSearch(main,current,detail);
 compactFilters(main);
 if(tools){tools.insertAdjacentHTML('afterbegin',"<button type=\"button\" data-theme-switch aria-label=\"الوضع الداكن\" title=\"تبديل المظهر\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><path class=\"moon\" d=\"M20.2 14.2A8.6 8.6 0 019.8 3.8a8.8 8.8 0 1010.4 10.4Z\"/><g class=\"sun\"><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2\"/></g></svg></button>");tools.firstElementChild.setAttribute('aria-pressed',String(document.documentElement.dataset.theme==='dark'))}
 if(tools){
   const menu=document.createElement('details');menu.className='team-tools';
   const toggle=document.createElement('summary');toggle.setAttribute('aria-label','أدوات التطبيق');toggle.title='أدوات التطبيق';toggle.textContent='•••';menu.append(toggle);
   const tray=document.createElement('div');tray.className='tools-tray';
   for(const child of [...tools.children]){
     if(child.matches('.sync,.demo,[data-theme-switch]'))continue;
     if(child.matches('.context-add')){for(const action of [...child.querySelectorAll('div button')])tray.append(action);child.remove();continue}
     tray.append(child);
   }
   tray.addEventListener('click',e=>{if(e.target.closest('button'))menu.open=false});
   menu.append(tray);tools.append(menu);
 }
 robotControls(main,ask,()=>openAssistant(current));
 for(const item of items){
   item.classList.toggle('dock-item',['home','families','warehouse','volunteers','chat'].includes(item.dataset.key));
   const icon=main.querySelector('.module-card[data-key="'+item.dataset.key+'"] .module-icon');
   if(icon)icon.append(item.querySelector('svg').cloneNode(true));
 }
 const home=nav.querySelector('[data-key="home"] svg path');
 if(home)home.setAttribute('d','M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z');
 const more=document.createElement('button');more.type='button';more.className='dock-more';more.setAttribute('aria-haspopup','dialog');
 more.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg><span>المزيد</span>';
 if(!nav.querySelector('.dock-item[aria-current]'))more.classList.add('selected');
 more.onclick=()=>{
   box.innerHTML='<header class="section-head"><h2 id="dialog-title">أقسام الفريق</h2>'+button('إغلاق','close','ghost small')+'</header><div class="more-grid"></div>';
   const list=box.querySelector('.more-grid');
   for(const item of items){const copy=item.cloneNode(true);copy.onclick=()=>box.close();list.append(copy)}
   box.setAttribute('aria-labelledby','dialog-title');box.showModal();
 };
 nav.append(more);
 if(current==='volunteers')main.insertAdjacentHTML('beforeend',dailyWork.day());
 if(detail==='campaign-back'){
   const go=main.querySelector('[data-action="campaign-back"]');
   const bar=document.createElement('div');bar.className='family-toolbar';
   go.before(bar);bar.append(go);
 }
}
function bindPeople(main){addListSearch(main,'volunteers',false)}
return {editQuantity,bindPeople,orderTargets,manualPeople,personSortControl,changePersonSort,orderedPeople,navigation,dashboard,warehouseProducts,warehouseForm,syncWarehouse,shortageCost,organizeFamily,moveHandle,findStock:name=>{stockQuery=name;stockFilter=''}};
}
