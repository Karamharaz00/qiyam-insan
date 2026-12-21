const simplify=s=>String(s||'').toLowerCase().replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[ً-ٟـ]/g,'').trim().replace(/\s+/g,' ');
const measure={كيلو:'كجم',كيلوجرام:'كجم',كيلوغرام:'كجم',كجم:'كجم',جرام:'جرام',جم:'جرام',لتر:'لتر',كرتونه:'كرتونة',كرتون:'كرتونة',كراتين:'كرتونة',كيس:'كيس',اكياس:'كيس',قطعه:'قطعة',قطع:'قطعة',عبوه:'عبوة',عبوات:'عبوة',علبه:'علبة',علب:'علبة',زجاجه:'زجاجة',زجاجات:'زجاجة'};
export function parseIntake(value){
 let s=String(value||'').trim().replace(/\s+/g,' ').replace(/[٠-٩]/g,ch=>'٠١٢٣٤٥٦٧٨٩'.indexOf(ch)).replace(/[۰-۹]/g,ch=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(ch)).replace(/٫/g,'.').replace(/٬/g,'');
 const first=s.split(' ')[0];
 if(['جالنا','وصلنا','وصل','جانا','استلمنا','ورد','ضيف','اضف','زود'].includes(simplify(first)))s=s.slice(first.length).trim();
 const match=s.match(/^(\d+(?:\.\d{1,3})?)\s+(.+)$/);if(!match||+match[1]<=0||+match[1]>10000000)throw Error('اكتب الكمية ثم الصنف، مثل «جالنا ٣٠٠ رز».');
 const words=match[2].split(' ');let unit='';
 if(words.length>1&&measure[simplify(words[0])])unit=measure[simplify(words.shift())];
 else if(words.length>1&&measure[simplify(words.at(-1))])unit=measure[simplify(words.pop())];
 if(!words.length||words.some(w=>/\d/.test(w)))throw Error('اكتب صنف واحد في كل مرة.');
 return {amount:+match[1],name:words.join(' '),unit};
}
function distance(a,b){let row=Array.from({length:b.length+1},(_,i)=>i);for(let i=0;i<a.length;i++){const next=[i+1];for(let j=0;j<b.length;j++)next.push(Math.min(next[j]+1,row[j+1]+1,row[j]+(a[i]===b[j]?0:1)));row=next}return row[b.length]}
export function stockMatches(name,rows){
 const key=simplify(name),ranked=rows.map(r=>({r,d:distance(key,simplify(r.data.name))})).sort((a,b)=>a.d-b.d);
 const exact=ranked.filter(x=>!x.d);return {exact:exact.length===1?exact[0].r:null,choices:(exact.length?exact:ranked.filter(x=>x.d<=Math.max(1,Math.min(3,Math.floor(key.length/3)))||simplify(x.r.data.name).includes(key))).slice(0,4).map(x=>x.r)};
}
export function incrementStock(row,entry,stockQty,stockUnit){
 const raw=row.data,d=raw.displayStock||raw,chosen=entry.unit||d.packUnit;
 const base=stockUnit(d),per=d.packUnit==='كرتونة'?Number(d.packSize):1;
 let delta;if(chosen===d.packUnit)delta=entry.amount;else if(chosen===base)delta=entry.amount/per;
 else if(chosen==='جرام'&&base==='كجم')delta=entry.amount/1000/per;else if(chosen==='كجم'&&base==='جرام')delta=entry.amount*1000/per;
 else throw Error('وحدة الصنف '+d.packUnit+'؛ راجع الوحدة قبل الإضافة.');
 const next=Number(d.quantity)+delta,rounded=Math.round(next*1000)/1000;
 if(Math.abs(next-rounded)>1e-7||!Number.isFinite(next)||next>1e7||(['كرتونة','عبوة','زجاجة','قطعة','علبة','كيس'].includes(d.packUnit)&&!Number.isInteger(rounded)))throw Error('الكمية المدخلة لا تناسب وحدة التخزين. راجع حجم العبوة والكمية.');
 const display={...d,quantity:rounded,everAvailable:true};if(!raw.displayStock)return display;
 const rate=base===stockUnit(raw)?1:display.unitRates?.[stockUnit(raw)];if(!(rate>0))throw Error('راجع تحويل وحدة الصنف.');
 return {...raw,displayStock:display,quantity:stockQty(display)*rate,everAvailable:true};
}
export function bindIntake(form,{rows,save,refresh,create,qty,unit,notify}){
 if(!form)return;const field=form.elements.sentence,feedback=form.querySelector('output');let busy=false;
 const render=(msg)=>{feedback.replaceChildren();feedback.append(document.createTextNode(msg))};
 field.oninput=()=>feedback.replaceChildren();
 const option=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn secondary small';b.textContent=label;b.onclick=fn;feedback.append(b)};
 form.onsubmit=async ev=>{ev.preventDefault();if(busy)return;try{
 const entry=parseIntake(field.value);const result=stockMatches(entry.name,rows());
 const write=async row=>{if(busy)return;busy=true;field.disabled=true;form.querySelector('[type=submit]').disabled=true;
 try{const data=incrementStock(row,entry,qty,unit);await save('warehouse',data,row);field.value='';render('تمت الإضافة.');try{await refresh();const display=data.displayStock||data;notify('تمت إضافة '+entry.amount+' '+(entry.unit||display.packUnit)+' إلى '+row.data.name+' · الرصيد '+qty(display)+' '+unit(display))}catch{notify('تم الحفظ. حدّث العرض لرؤية الرصيد الجديد.')}}
 catch(err){render(err.message);try{await refresh();notify(err.message)}catch{}}
 finally{busy=false;field.disabled=false;form.querySelector('[type=submit]').disabled=false}};
 if(result.exact){await write(result.exact);return}
 render(result.choices.length?'تقصد أي صنف؟ ':'الصنف مش موجود في المخزن. ');result.choices.forEach(row=>option(row.data.name,()=>write(row)));
 option('إضافة صنف جديد',()=>create(entry));
 }catch(err){render(err.message)}};
}
const categoryLabels={warehouse:'المخزن',family:'أسرة',members:'صلاحيات عضو',volunteer:'متطوع',campaign:'فعالية',document:'مستند',attendance:'حضور',attendance_day:'يوم تجمع',update:'تحديث أو مهمة',region:'منطقة',receipt:'وارد',cash_movement:'حركة مالية',target_payment:'دفعة تارجت',donor:'متبرع',aid:'مساعدة',medical:'صحة',setting:'إعداد',followup:'متابعة'};
const fieldLabels={issues:'صرف أو إرجاع',portion:'الحصة',basis:'طريقة الحساب',persons:'الأفراد',recipients:'عدد المستفيدين',displayStock:'بيانات التخزين',quantity:'الكمية',unitPrice:'سعر الوحدة',email:'الإيميل',name:'الاسم',items:'الأصناف',amount:'المبلغ',status:'الحالة',notes:'الملاحظات',target:'المستهدف',pledgeTarget:'التارجت الشخصي',perms:'الصلاحيات',active:'نشط',role:'الدور',days:'الأيام',recipient:'المسؤول',due:'موعد التسليم',state:'حالة المهمة',date:'التاريخ',packUnit:'وحدة التخزين'};
export function actorName(actor,volunteers,members){
 const norm=v=>String(v||'').trim().toLowerCase(),who=norm(actor);
 if(['خدمة النظام','system','service_role'].includes(who))return 'خدمة النظام';
 if(!who)return 'الاسم غير مسجل';
 const profiles=[...(volunteers||[]),...(Array.isArray(members)?members:[])].map(r=>r.data||r);
 const p=profiles.find(v=>[v.email,v.id,v.user_id].some(x=>norm(x)===who)&&(v.name||v.full_name||v.display_name));
 const tag=String(p?.name||p?.full_name||p?.display_name||'').trim();
 if(tag&&!tag.includes('@'))return tag;
 return !who.includes('@')&&!/^[a-f0-9-]{30,}$/i.test(who)?actor:'اسم غير مربوط بالحساب';
}
export async function loadActivity(holder,request,admin,clean,demo,volunteers=[],demoLog=[],members=[]){
 if(!holder||!admin())return;

 const list=document.createElement('div'),more=document.createElement('button');holder.replaceChildren(list,more);more.className='btn secondary small';let cursor;
 async function load(){if(!admin()||!holder.isConnected)return;more.disabled=true;more.textContent='جاري التحميل…';
 try{const data=demo?demoLog.filter(d=>!cursor||d.seq<cursor).slice(0,40):await request('/rest/v1/team_activity?select=seq,occurred_at,actor,action,category,subject,fields,quantity_before,quantity_after&order=seq.desc&limit=40'+(cursor?'&seq=lt.'+cursor:''));
 if(!admin()||!holder.isConnected)return;
 for(const x of data){const article=document.createElement('article');article.className='product-strip log-row';const actor=actorName(x.actor,volunteers,members);const when=new Date(x.occurred_at).toLocaleString('ar-EG',{timeZone:'Africa/Cairo'}),change=x.action==='UPDATE'&&x.quantity_before!=null&&x.quantity_after!=null&&x.quantity_before!==x.quantity_after?' · الكمية من '+x.quantity_before+' إلى '+x.quantity_after:'';
 article.innerHTML='<div><b class="actor-name">'+clean(actor)+'</b><strong>'+clean(({INSERT:'إضافة',UPDATE:'تعديل',DELETE:'حذف'})[x.action])+' · '+clean(categoryLabels[x.category]||x.category)+'</strong><br>'+clean(x.subject)+'</div><div>'+clean(when)+'<br>'+clean((x.action==='UPDATE'?(x.fields||[]).map(k=>fieldLabels[k]||k).join('، '):'')+change)+'</div>';list.append(article)}
 cursor=data.at(-1)?.seq||cursor;more.hidden=data.length<40;if(!cursor)list.textContent='مفيش تغييرات مسجلة لسه.';more.textContent='عرض الأقدم';
 }catch{more.textContent='إعادة تحميل السجل'}finally{more.disabled=false}}
 more.onclick=load;await load();
}
