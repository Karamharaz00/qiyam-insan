// Use native controls as the source of truth. Edits stay in the sheet until Apply.
const el=(tag,cls,label)=>{
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(label)node.textContent=label;
 if(tag==='button')node.type='button';
 return node;
};
const icon=path=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
const filterIcon=icon('M3 6h6m4 0h8M3 17h10m4 0h4M9 3v6h4V3zM13 14v6h4v-6z');
const sortIcon=icon('M8 20V4m-4 4 4-4 4 4m4-4v16m-4-4 4 4 4-4');
const clearIcon=icon('M6 6l12 12M18 6 6 18');
const searchIcon=icon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6');
const names={'family-filter':'المنطقة','need-filter':'درجة الاحتياج','trousseau-filter':'شوار البنت',stockFilter:'حالة الصنف',eventStockFilter:'حالة الصنف'};
const controlName=c=>c.id||c.name;
const changed=c=>c.value!==c.options[0]?.value;
function commit(c,value){
 if(c.value===value)return;
 c.value=value;
 c.dispatchEvent(new Event('change',{bubbles:true}));
}
function showSheet(group,sort,trigger){
 const sheet=el('dialog','list-sheet');
 const header=el('header'),heading=el('h2','',sort?'ترتيب حسب':'تصفية النتائج');
 heading.id='list-sheet-title';
 sheet.setAttribute('aria-labelledby',heading.id);
 const close=el('button','sheet-close');
 close.innerHTML=clearIcon;
 close.setAttribute('aria-label','إغلاق');
 close.onclick=()=>sheet.close();
 header.append(heading,close);
 sheet.append(header);
 if(sort){
   const original=group[0];
   for(const option of original.options){
     const choice=el('button','sort-choice',option.textContent);
     choice.setAttribute('aria-pressed',String(option.selected));
     choice.onclick=()=>{sheet.close();if(trigger.isConnected)commit(original,option.value)};
     sheet.append(choice);
   }
 }else{
   const fields=group.map(source=>{
     const label=el('label','',names[controlName(source)]||'الحالة');
     const input=source.cloneNode(true);
     input.removeAttribute('id');input.removeAttribute('name');
     input.removeAttribute('data-filter-active');input.removeAttribute('aria-label');
     input.value=source.value;
     label.append(input);sheet.append(label);
     return {input,source};
   });
   const footer=el('footer');
   const clear=el('button','btn secondary','مسح الكل');
   const apply=el('button','btn','عرض النتائج');
   function submit(reset){
     sheet.close();
     if(!trigger.isConnected)return;
     for(const {input,source} of fields)commit(source,reset?source.options[0].value:input.value);
   }
   clear.onclick=()=>submit(true);
   apply.onclick=()=>submit(false);
   footer.append(clear,apply);sheet.append(footer);
 }
 sheet.onclick=e=>{if(e.target===sheet){
   const rect=sheet.getBoundingClientRect();
   if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)sheet.close();
 }};
 sheet.onclose=()=>{sheet.remove();if(trigger.isConnected)trigger.focus({preventScroll:true})};
 document.body.append(sheet);sheet.showModal();
}
export function compactFilters(main){
 for(const bar of main.querySelectorAll('.quantity-filters')){
   const search=bar.querySelector('input[type=search]');
   const selects=[...bar.querySelectorAll('select')];
   if(!search||!selects.length)continue;
   const filters=selects.filter(c=>names[controlName(c)]);
   const sort=selects.filter(c=>!filters.includes(c));
   const hidden=el('div','filter-sources');
   hidden.hidden=true;
   selects.forEach(c=>hidden.append(c));
   const searchBox=el('div','list-query');
   searchBox.innerHTML=searchIcon;
   if(!search.id){
     search.setAttribute('aria-label','ابحث باسم الصنف');
     search.placeholder='اسم الصنف';
   }
   searchBox.append(search);
   const filterButton=el('button','list-tool');
   const sortButton=el('button','list-tool');
   const chips=el('div','active-filters');
   const presets=el('div','case-presets');
   const need=filters.find(c=>c.id==='need-filter'),kit=filters.find(c=>c.id==='trousseau-filter');
   if(need&&kit&&!main.querySelector('[name=queue]')){
     presets.setAttribute('role','group');presets.setAttribute('aria-label','اختيارات سريعة');
     for(const [name,level,request] of [['الكل','',''],['عاجل','4',''],['يحتاج متابعة','2',''],['شوار بنت','','yes']]){
       const b=el('button','case-preset',name);
       b.dataset.level=level;b.dataset.kit=request;
       b.onclick=()=>{
         commit(need,level);commit(kit,request);
         if(!level&&!request)for(const field of filters)commit(field,field.options[0].value);
       };
       presets.append(b);
     }
   }
   function refresh(){
     chips.replaceChildren();
     const active=filters.filter(changed);
     for(const b of presets.children){
       const on=active.length?!!(b.dataset.level||b.dataset.kit)&&need.value===b.dataset.level&&kit.value===b.dataset.kit:!b.dataset.level&&!b.dataset.kit;
       b.setAttribute('aria-pressed',String(on));
     }
     filterButton.innerHTML=filterIcon+'تصفية'+(active.length?' ('+active.length.toLocaleString('ar-EG')+')':'');
     sortButton.innerHTML=sortIcon+'ترتيب';
     filterButton.classList.toggle('applied',!!active.length);
     sortButton.classList.toggle('applied',sort.some(changed));
     for(const c of selects.filter(changed)){
       if([...main.querySelectorAll('[data-meter]')].some(btn=>btn.dataset.meter===c.name&&btn.dataset.value===c.value))continue;
       const label=c.selectedOptions[0]?.textContent||'';
       const chip=el('button','filter-chip',label);
       chip.setAttribute('aria-label','إزالة '+label);
       chip.insertAdjacentHTML('beforeend',clearIcon);
       chip.onclick=()=>{commit(c,c.options[0].value);search.focus({preventScroll:true})};
       chips.append(chip);
     }
   }
   bar.className='list-controls';
   bar.replaceChildren(searchBox,hidden);
   for(const [group,btn] of [[filters,filterButton],[sort,sortButton]]){
     if(!group.length)continue;
     btn.setAttribute('aria-haspopup','dialog');
     btn.onclick=()=>showSheet(group,btn===sortButton,btn);
     bar.append(btn);
   }
   bar.after(chips);if(presets.childElementCount)bar.after(presets);
   bar.addEventListener("change",refresh);
   refresh();
 }
}

const labels={
 profile:'الملخص',children:'الأطفال',docs:'المستندات',aid:'المساعدات',updates:'المتابعات',
 people:'المتطوعين',attendance:'الحضور',target:'التارجت',fines:'الغرامات'
};
let lastScope='',active='';
export function openTarget(){active='target';lastScope='team'}
export function mountTabs(main,scope,loadDocs,renderFamilyTab){
 if(!scope){lastScope='';active='';return}
 const team=scope==='team';
 const panels=[...main.querySelectorAll(':scope > .panel')];
 const groups=new Map();
 const order=team?['people','attendance','target','fines']:['profile','docs','children','aid','updates'];
 for(const key of order){
   const nodes=panels.filter(p=>p.dataset.part===key);
   if(!nodes.length)continue;
   const wrap=el('div','tab-content');
   wrap.id='group-'+key;
   wrap.setAttribute('role','tabpanel');
   wrap.setAttribute('aria-labelledby','tab-'+key);
   wrap.append(...nodes);
   groups.set(key,wrap);
 }
 if(!groups.size)return;
 if(lastScope!==scope||!groups.has(active))active=groups.keys().next().value;
 lastScope=scope;
 const strip=el('div','section-switch');
 strip.setAttribute('role','tablist');
 strip.setAttribute('aria-label',team?'المتطوعون':'ملف الأسرة');
 const buttons=[];
 const activate=(key,focus=false)=>{
   const panel=groups.get(key);
   if(!team&&panel.querySelector('[data-deferred]'))renderFamilyTab(key,panel);
   active=key;
   for(const [id,panel] of groups)panel.hidden=id!==key;
   for(const btn of buttons){
     const on=btn.dataset.tab===key;
     btn.setAttribute('aria-selected',String(on));
     btn.tabIndex=on?0:-1;
     if(on&&focus)btn.focus({preventScroll:true});
   }
   if(key==='docs'&&loadDocs&&!groups.get(key).dataset.loaded){
     groups.get(key).dataset.loaded='true';
     loadDocs();
   }
 };
 for(const key of groups.keys()){
   const btn=el('button','',labels[key]);
   btn.id='tab-'+key;
   btn.dataset.tab=key;
   btn.setAttribute('role','tab');
   btn.setAttribute('aria-controls','group-'+key);
   btn.onclick=()=>activate(key);
   btn.onkeydown=e=>{
     const i=buttons.indexOf(btn),length=buttons.length;
     const next={ArrowLeft:(i+1)%length,ArrowRight:(i+length-1)%length,Home:0,End:length-1}[e.key];
     if(next==null)return;
     e.preventDefault();activate(buttons[next].dataset.tab,true);
   };
   strip.append(btn);buttons.push(btn);
 }
 main.querySelector('.hero').after(strip,...groups.values());
 activate(active);
}

export function robotControls(main,robot,open){
 const tray=main.querySelector('.tools-tray');
 if(!tray)return;
 const toggle=el('button','btn secondary small');
 const launch=el('button','btn secondary small','اسأل قيم');
 const modes=['normal','small','off'];
 let mode='normal';
 try{mode=localStorage.getItem('qiyam-robot-size')||mode}catch{}
 function update(){
   robot.hidden=mode==='off';
   robot.classList.toggle('tiny',mode==='small');
   toggle.textContent=mode==='off'?'إظهار الروبوت':mode==='small'?'إخفاء الروبوت':'تصغير الروبوت';
 }
 toggle.onclick=()=>{
   mode=modes[(modes.indexOf(mode)+1)%modes.length];
   try{localStorage.setItem('qiyam-robot-size',mode)}catch{}
   update();
   window.dispatchEvent(new Event('resize'));
 };
 launch.onclick=open;
 tray.append(launch,toggle);update();
}

export function assistantActions(box){
 const main=document.querySelector('main.main');
 const host=box.querySelector('.assistant-chips');
 if(!main||!host)return;
 const shortcuts={
   families:[['.family-toolbar [data-action="family-edit"][data-key]:not([data-key=""])','تعديل بيانات الأسرة'],['[data-action="family-edit"]:not([data-key]),[data-action="family-edit"][data-key=""]','إضافة أسرة'],['[data-tab="docs"]','عرض المستندات'],['.list-tool','تصفية الأسر']],
   volunteers:[['[data-tab="attendance"]','فتح الحضور'],['[data-tab="fines"]','عرض الغرامات'],['[data-tab="target"]','عرض التارجت']],
   warehouse:[['[data-action="warehouse-edit"]:not([data-key]),[data-action="warehouse-edit"][data-key=""]','إضافة صنف'],['[data-action="cash-add"][data-key="expense"]','تسجيل مصروف'],['.list-tool','تصفية الأصناف']],
   campaigns:[['[data-action="receipt-goods"]','تسجيل وارد'],['[data-action="campaign-edit"]','فتح استمارة الفعالية']],
   donors:[['.hero [data-action="donor-edit"]','إضافة متبرع']]
 };
 const actions=[];
 for(const [selector,label] of shortcuts[main.dataset.section]||[]){
   const target=main.querySelector(selector);
   if(!target||target.disabled||target.getAttribute('aria-selected')==='true')continue;
   const button=el('button','chip direct-action',label);
   button.onclick=()=>{
     if(!target.isConnected)return;
     box.close();target.click();
     if(target.dataset.tab)target.scrollIntoView({block:'center'});
   };
   actions.push(button);
 }
 host.prepend(...actions.slice(0,2));
}
