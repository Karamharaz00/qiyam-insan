export function workspaceFeatures({named, records, num, stockQuantity, stockUnit, line, clean, stockCaption, actions, button, deleteButton, moneyValue, byId, select, input, asObject, dialog, units, box, saveRecord, panel, visiblePages, canProducts, canMoney, admin, sideLabels, hero, empty, stat, cash, moneyRows, getViewer, getMembers, editStock, editMeeting, personTarget}){
function stockCards(){
  return named(stockList(),row=>{
    const d=row.data;
    const missing=Math.max(0,Math.round(((d.target||0)-stockQuantity(d))*1000)/1000);
    const target=d.target===''||d.target==null?'':line('المستهدف '+num(d.target)+' '+stockUnit(d),missing?'الناقص '+num(missing)+' '+stockUnit(d):'الكمية المستهدفة مكتملة');
    return '<article class="stock-card" data-stock="'+clean(row.id)+'">'+(stockSort==='manual'?moveHandle():'')+line(d.name,stockCaption(d),editStock()?actions(button('تعديل','warehouse-edit','secondary small',row.id),deleteButton(row.id)):'')+line(stockState(d),hasPrice(d)?moneyValue(d.unitPrice)+' / '+stockUnit(d)+' · تكلفة الموجود '+moneyValue(d.unitPrice*stockQuantity(d)):'السعر غير مسجّل')+target+'</article>';
  });

}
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
const stockState=d=>stockQuantity(d)>0?'متوفر':d.everAvailable?'نفد':'غير متوفر';
let stockSort='manual', stockFilter='', stockQuery='';
const orderKey=()=>'qiyam-stock-order:'+getViewer().email;
const norm=s=>String(s??'').toLowerCase().normalize('NFKD').replace(/[\u064b-\u065f\u0670]/g,'').trim();
function orderedProducts(){
  let saved=[];
  try{saved=JSON.parse(localStorage.getItem(orderKey())||'[]')}catch{}
  const ranks=new Map(saved.map((id,i)=>[id,i]));
  return records('warehouse').map(r=>r.data.displayStock?{...r,data:r.data.displayStock}:r).sort((a,b)=>(ranks.get(a.id)??Infinity)-(ranks.get(b.id)??Infinity));
}
function stockList(){
  const list=orderedProducts().filter(({data})=>(!stockFilter||stockFilter===stockState(data))&&norm(data.name).includes(norm(stockQuery)));
  if(stockSort==='name')list.sort((a,b)=>a.data.name.localeCompare(b.data.name,'ar'));
  if(['low','high'].includes(stockSort))list.sort((a,b)=>Number(hasPrice(b.data))-Number(hasPrice(a.data))||(Number(a.data.unitPrice)-Number(b.data.unitPrice))*(stockSort==='low'?1:-1));
  return list;
}
function warehouseProducts(){
  return panel('أصناف المخزن','<div class="tools">'+input('stockQuery','بحث باسم الصنف',stockQuery,'search')+
    select('stockFilter','الحالة',[['','كل الحالات'],...['متوفر','نفد','غير متوفر'].map(s=>[s,s])],stockFilter)+
    select('stockSort','ترتيب حسب',[['manual','ترتيبي على الجهاز'],['low','سعر الوحدة من الأرخص'],['high','سعر الوحدة من الأغلى'],['name','الاسم']],stockSort)+'</div><div id="stock-list">'+stockCards()+'</div>',editStock()?button('+ إضافة صنف','warehouse-edit'):'');
}
function moveHandle(){
  return '<button type="button" class="grip" aria-label="اسحب للترتيب أو استخدم سهم أعلى وأسفل" title="اسحب أو استخدم سهم أعلى وأسفل">↕</button>';
}
function moveProduct(source,dest){
  if(!source||!dest||source===dest||source.parentNode!==dest.parentNode)return;
  const siblings=[...source.parentNode.children];
  if(source.dataset.stock){
    const ids=orderedProducts().map(r=>r.id);
    const at=ids.indexOf(dest.dataset.stock);
    ids.splice(ids.indexOf(source.dataset.stock),1);
    ids.splice(at,0,source.dataset.stock);
    localStorage.setItem(orderKey(),JSON.stringify(ids));
  }
  if(siblings.indexOf(source)<siblings.indexOf(dest))dest.after(source);else dest.before(source);
}
const sortable='[data-stock],fieldset.component';
let dragged=null;
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('.grip'))return;
  dragged=e.target.closest(sortable);
  e.target.setPointerCapture(e.pointerId);
});
document.addEventListener('pointerup',e=>{
  if(dragged)moveProduct(dragged,document.elementFromPoint(e.clientX,e.clientY)?.closest(sortable));
  dragged=null;
});
document.addEventListener('pointercancel',()=>dragged=null);
document.addEventListener('keydown',e=>{
  if(!e.target.matches('.grip')||!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  const source=e.target.closest(sortable);
  moveProduct(source,e.key==='ArrowUp'?source.previousElementSibling:source.nextElementSibling);
  e.target.focus();
});
const directories={families:'family',campaigns:'campaign',warehouse:'warehouse',donors:'donor',volunteers:'volunteer',areas:'region',updates:'update'};
function dashboardSearch(value){
  const q=norm(value);
  if(!q)return '';
  const matches=[];
  for(const page of visiblePages()){
    const kind=directories[page];
    if(!kind||page==='warehouse'&&!canProducts())continue;
    for(const {id,data} of records(kind)){
      if(![data.name,data.father,data.mobile,data.whatsapp,data.place].some(v=>norm(v).includes(q)))continue;
      matches.push(line(data.name,sideLabels[page],button('عرض','search-open','secondary small',page+'|'+id)));
    }
  }
  return matches.join('')||empty('مفيش نتائج مطابقة.');
}
function dashboard(){
  const pages=visiblePages();
  const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','T');
  const updates=records('update');
  const meeting=updates.filter(r=>r.data.meetingDate>=now).sort((a,b)=>a.data.meetingDate.localeCompare(b.data.meetingDate))[0]?.data;
  const tiles=pages.filter(k=>k!=='home').map(k=>{
    let count=k==='access'?getMembers().length:records(directories[k]).filter(r=>!r.data.archived).length;
    const label=k==='warehouse'&&!canProducts()?'حركة الفلوس':sideLabels[k];
    return button(label+' · '+num(k==='warehouse'&&!canProducts()?moneyRows().length:count),'nav','tile',k);
  }).join('');
  const own=records('volunteer').find(r=>r.data.email===getViewer().email);
  return hero('الرئيسية','قيم إنسان · متابعة الفريق','')+
    panel('الاجتماع الجاي',meeting?line(meeting.name,[meeting.meetingDate.replace('T',' · '),meeting.place,meeting.notes].filter(Boolean).join(' · ')):empty('مفيش اجتماع جاي متحدد.'),editMeeting()?button('+ تحديد اجتماع','meeting-edit','secondary small'):'')+
    panel('بحث في الأقسام',input('allSearch','اسم شخص أو أسرة أو فعالية أو صنف','','search')+'<div id="global-results"></div>')+
    '<div class="section-tiles">'+tiles+'</div>'+
    (canMoney()?panel('رصيد الفريق',stat('المتاح',moneyValue(cash(moneyRows())))):'')+
    (own?panel('مشاركتي',line(own.data.name,'المستهدف الشخصي '+moneyValue(personTarget(own.id)))):'')+
    panel('آخر تحديثات الفريق',named(updates.slice(-4).reverse(),r=>line(r.data.name,[r.data.meetingDate?.replace('T',' '),r.data.notes].filter(Boolean).join(' · '))),button('كل التحديثات','nav','secondary small','updates'));
}
document.addEventListener('input',({target})=>{
  if(target.name==='catalogSearch'){
    const select=target.closest('.component').querySelector('[name=catalog]');
    for(const option of select.options)option.hidden=!!option.value&&!norm(option.text).includes(norm(target.value));
  }
  if(target.name==='stockQuery'){stockQuery=target.value;document.querySelector('#stock-list').innerHTML=stockCards()}
  if(target.name==='allSearch')document.querySelector('#global-results').innerHTML=dashboardSearch(target.value);
  if(target.name==='itemSearch')document.querySelectorAll('#event-products tbody tr').forEach(tr=>tr.hidden=!norm(tr.cells[0].textContent).includes(norm(target.value)));
});
document.addEventListener('change',({target})=>{
  if(target.name==='stockSort'||target.name==='stockFilter'){
    if(target.name==='stockSort')stockSort=target.value;else stockFilter=target.value;
    document.querySelector('#stock-list').innerHTML=stockCards();
  }
});



function organizeFamily(form){
 const grid=form.querySelector('.form-grid');
 const groups=[
 ['بيانات الأب',['father','deathDate']],
 ['ولي الأمر والتواصل',['name','relation','nationalId','marital','job','mobile','whatsapp']],
 ['السكن والعنوان',['region','house','address','landmark','rent']],
 ['أفراد الأسرة',['familySize','disability','disabilityDetails']],
 ['الدخل والاحتياجات',['income','pension','assets','otherSupport','needs','priority','trousseau','trousseauDetails']],
 ['التسجيل والمتابعة',['registered','years','assignee','visit','notes']]];
 const tail=document.createDocumentFragment();
 for(const [title,fields] of groups){
   const heading=document.createElement('h3');heading.className='form-heading full';heading.textContent=title;tail.append(heading);
   for(const field of fields){const label=form.elements[field]?.closest('label');if(label)tail.append(label)}
   if(title==='أفراد الأسرة'){const entries=form.querySelector('#entries');const heading=entries?.previousElementSibling;const control=entries?.nextElementSibling;if(entries&&heading&&control)tail.append(heading,entries,control)}
 }
 grid.prepend(tail);
}
return {dashboard,warehouseProducts,warehouseForm,syncWarehouse,shortageCost,organizeFamily,moveHandle,findStock:name=>{stockQuery=name;stockFilter=''}};
}
