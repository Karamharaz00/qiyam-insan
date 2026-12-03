// All operational answers use the signed-in member's already visible records.
const intents={
 meeting:['الاجتماع الجاي امتى','فين الاجتماع','ميعاد تجمع الفريق','عندنا اجتماع امتى','where is the next meeting'],
 goal:['فاضلي كام على التارجت','دفعت كام','تارجتي كام','المتبقي من المستهدف الشخصي','المبلغ المطلوب مني','my target'],
 shortage:['ايه الناقص للفعالية','محتاجين نشتري ايه','الأصناف الناقصة للشنط','الناقص في حملة','نواقص الفعاليات'],
 inventory:['عندنا كام في المخزن','رصيد صنف','كمية المنتج','ايه المتوفر في المخزن','سعر كيلو','ايه اللي خلص من المخزن'],
 changes:['ايه آخر تحديثات الفريق','اخر الاخبار','ايه الجديد','آخر الإعلانات'],
 attendance:['ازاي اسجل حضور','اعلم غياب ازاي','تسجيل الحضور','فين حضور المتطوعين'],
 family:['ازاي اضيف اسرة','تعديل ملف الأسرة','اسجل اسرة جديدة','فين استمارة ولي الامر'],
 balance:['رصيد الفلوس كام','معانا كام جنيه في الخزنة','المبلغ المتاح للفريق','رصيد الفريق المالي']
};
function normalize(text){return String(text||'').toLowerCase().replace(/[\u064B-\u065Fـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function features(text){const out=new Set();for(const word of normalize(text).split(' ')){if(word.length<2)continue;out.add(word);for(let i=0;i<word.length-2;i++)out.add(word.slice(i,i+3))}return out}
const examples=Object.entries(intents).flatMap(([kind,lines])=>lines.map(line=>[kind,features(line)]));
export function classify(question){
 const input=features(question);let best=0,kind='';
 for(const [category,example] of examples){let hits=0;for(const part of example)if(input.has(part))hits++;
 const score=hits/Math.sqrt(input.size*example.size||1);if(score>best){best=score;kind=category}}
 return best>=0.43?kind:'';
}
export function installAssistant({canPay,savePayment,date,refresh,box,records,pages,viewer,targets,canMoney,canProducts,editFamily,attendance,eventStock,stockCaption,moneyRows,balance,money,num,cloud}){
 const sections={meeting:'updates',changes:'updates',goal:'volunteers',attendance:'volunteers',shortage:'campaigns',inventory:'warehouse',balance:'warehouse',family:'families'};
 const questions={meeting:'الاجتماع الجاي امتى؟',goal:'فاضلي كام على التارجت؟',shortage:'إيه الناقص للفعالية؟',inventory:'إيه المتوفر في المخزن؟',changes:'آخر تحديثات الفريق',attendance:'إزاي أسجّل حضور؟',family:'إزاي أضيف أسرة؟',balance:'رصيد الفلوس كام؟'};
 const allowed=kind=>pages().includes(sections[kind])&&(kind!=='balance'||canMoney())&&(kind!=='inventory'||canProducts());
 function answer(kind,q){
  const page=sections[kind];if(!allowed(kind))return ['القسم ده مش متاح لحسابك.'];
  if(kind==='meeting'){
    const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','T');
    const next=records('update').map(r=>r.data).filter(d=>d.meetingDate>=now).sort((a,b)=>a.meetingDate.localeCompare(b.meetingDate))[0];
    return [next?[next.name,next.meetingDate.replace('T',' الساعة ')+' بتوقيت القاهرة',next.place].filter(Boolean).join('\n'):'مفيش اجتماع جاي ظاهر لحسابك حاليًا.',page];
  }
  if(kind==='goal'){
    const person=records('volunteer').find(r=>r.data.email&&r.data.email===viewer().email);
    const row=person&&targets().find(t=>t.volunteer===person.id);
    if(!row)return ['مش قادر أحدد تارجتك الشخصي من حساب الدخول. افتح قائمة التارجت واختار اسمك.',page];
    const fine=row.fines*row.fine;
    return [[person.data.name,'المستهدف '+money(row.target),'المدفوع '+money(row.paid),fine?'غرامات الغياب '+money(fine):'', 'المتبقي '+money(Math.max(0,row.target+fine-row.paid))].filter(Boolean).join('\n'),page];
  }
  if(kind==='changes'){const latest=records('update').filter(r=>!r.data.task).slice(-3).reverse();return [latest.map(r=>[r.data.name,r.data.notes].filter(Boolean).join(' — ')).join('\n')||'مفيش تحديثات ظاهرة ليك حاليًا.',page]}
  if(kind==='balance')return ['رصيد الفريق حسب الحركات المسجلة '+money(balance(moneyRows())),page];
  if(kind==='family')return [editFamily()?'افتح الأسر واضغط «إضافة أسرة». ابدأ ببيانات الأب وولي الأمر، وكمّل الأقسام المطلوبة ثم اضغط «حفظ».':'تقدر تفتح ملفات الأسر المتاحة لحسابك. إضافة أسرة محتاجة صلاحية تعديل.',page];
  if(kind==='attendance')return [attendance()?'افتح المتطوعين، اختار يوم التجمّع وعلّم «حضر» أو «غاب» جنب الاسم.':'تقدر تتابع مشاركاتك من المتطوعين. تسجيل الحضور للفريق محتاج صلاحية مسؤول حضور.',page];
  if(kind==='inventory'){
    const all=records('warehouse');const matched=all.filter(r=>normalize(q).includes(normalize(r.data.name)));
    const list=matched.length?matched:/خلص|نفد/.test(q)?all.filter(r=>Number(r.data.quantity)===0):all;
    return [list.slice(0,8).map(r=>{const d=r.data.displayStock||r.data;return d.name+' — '+stockCaption(d)+(d.unitPrice!=null&&d.unitPrice!==''?' · سعر الوحدة '+money(d.unitPrice):'')}).join('\n')+(list.length>8?'\nباقي الأصناف في المخزن.':'')||'مفيش أصناف مطابقة.',page];
  }
  const rows=records('campaign');const matched=rows.filter(r=>normalize(q).includes(normalize(r.data.name)));const chosen=matched.length?matched:rows.length===1?rows:[];
  if(!chosen.length)return [rows.length?'اكتب اسم الفعالية مع سؤالك. الفعاليات المتاحة:\n'+rows.slice(0,10).map(r=>r.data.name).join('، '):'مفيش فعاليات متاحة حاليًا.',page];
  return [chosen.slice(0,3).map(r=>{const gaps=eventStock(r).filter(i=>i.missing>0);return r.data.name+'\n'+(gaps.length?gaps.map(i=>i.name+' — نحتاج نشتري '+num(i.missing)+' '+i.unit).join('\n'):'الوارد للفعالية ورصيد المخزن الحالي يغطّوا المطلوب.')}).join('\n\n'),page];
 }
 let thread=[],threadOwner='';
 function context(current){
  const v=viewer()||{},lines=[];
  const pageNames={home:'الرئيسية',warehouse:'المخزن',families:'الأسر',campaigns:'الفعاليات',donors:'المتبرعون',volunteers:'المتطوعون',chat:'الشات',updates:'تحديثات الفريق',access:'الصلاحيات',activity:'سجل النشاط'};
  lines.push('الدور: '+(v.role==='admin'?'أدمن':'عضو')+' · الأقسام المتاحة: '+pages().map(p=>pageNames[p]||p).join('، ')+' · الصفحة المفتوحة: '+(pageNames[current]||current||'الرئيسية'));
  const me=records('volunteer').find(r=>r.data.email&&r.data.email===v.email);
  if(me)lines.push('اسمه: '+me.data.name);
  const t=me&&targets().find(x=>x.volunteer===me.id);
  if(t){const need=t.target+t.fines*t.fine;lines.push('تارجته: المستهدف '+money(t.target)+'، دفع '+money(t.paid)+'، غرامات غياب '+money(t.fines*t.fine)+' ('+num(t.fines)+' مرة)، غياب بعذر '+num(t.waived||0)+'، '+(t.paid>=need?'خلّص وزاد '+money(t.paid-need):'فاضل '+money(need-t.paid))+'. غرامة الغياب الواحد '+money(t.fine)+'.')}
  if(v.role==='admin'&&targets().length){const all=targets(),paid=all.reduce((a,x)=>a+x.paid,0),need=all.reduce((a,x)=>a+x.target+x.fines*x.fine,0);lines.push('تارجت الفريق كله: اتدفع '+money(paid)+' من '+money(need)+'، وخلّص '+num(all.filter(x=>x.paid>=x.target+x.fines*x.fine).length)+' من '+num(all.length)+'.')}
  const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','T');
  const ups=records('update');
  const meet=ups.map(r=>r.data).filter(d=>d.meetingDate>=now).sort((a,b)=>a.meetingDate.localeCompare(b.meetingDate))[0];
  lines.push('الاجتماع الجاي: '+(meet?[meet.name,meet.meetingDate.replace('T',' الساعة '),meet.place].filter(Boolean).join(' · '):'مفيش موعد متسجّل'));
  const news=ups.filter(r=>!r.data.task&&!r.data.meetingDate).slice(-3).map(r=>r.data.name+(r.data.notes?': '+String(r.data.notes).slice(0,140):''));
  if(news.length)lines.push('آخر التحديثات: '+news.join(' | '));
  const tasks=ups.filter(r=>r.data.task&&r.data.state!=='done'&&(v.role==='admin'||me&&r.data.recipient===me.id)).slice(0,8).map(r=>r.data.name+' (التسليم '+r.data.due+(v.role==='admin'&&r.data.recipientLabel?'، '+r.data.recipientLabel:'')+')');
  lines.push('المهام المفتوحة: '+(tasks.join('، ')||'مفيش'));
  if(pages().includes('campaigns')){const evs=records('campaign').slice(-6).map(c=>{let gaps=[];try{gaps=eventStock(c).filter(i=>i.missing>0)}catch{}return c.data.name+': '+(gaps.length?'ناقص '+gaps.slice(0,6).map(i=>i.name+' '+num(i.missing)+' '+i.unit).join('، '):'مكتملة')});if(evs.length)lines.push('الفعاليات: '+evs.join(' | '))}
  if(canProducts()){const st=records('warehouse');if(st.length){const out=st.filter(r=>Number(r.data.quantity)===0).map(r=>r.data.name);lines.push('المخزن: '+num(st.length)+' صنف'+(out.length?'، خلصان: '+out.slice(0,10).join('، '):'')+'. أمثلة: '+st.slice(0,12).map(r=>{const d=r.data.displayStock||r.data;return d.name+' '+stockCaption(d)}).join('، '))}}
  if(canMoney())lines.push('رصيد الفلوس المسجّل: '+money(balance(moneyRows())));
  if(pages().includes('families'))lines.push('عدد ملفات الأسر الظاهرة له: '+num(records('family').filter(r=>!r.data.archived).length)+' (من غير أسماء أو بيانات شخصية).');
  if(attendance())lines.push('عنده صلاحية تسجيل الحضور.');
  if(canPay())lines.push('عنده صلاحية تسجيل مبالغ التارجت.');
  if(editFamily())lines.push('عنده صلاحية إضافة وتعديل الأسر.');
  return lines.join('\n');
 }
 function open(current){
  const signedIn=viewer()?.email;
  if(threadOwner!==signedIn){thread=[];threadOwner=signedIn}
  box.innerHTML='<div class="assistant-head"><div class="assistant-id"><span class="assistant-mark" aria-hidden="true">ق</span><div><h2 id="dialog-title">اسأل قيم</h2><small>بيعرف التطبيق وبياناتك اللي شايفها</small></div></div><button type="button" class="btn ghost small" data-action="close">إغلاق</button></div><div class="assistant-thread" role="log" aria-live="polite"></div><div class="assistant-chips"></div><form class="assistant-form"><label class="sr" for="assistant-q">سؤالك</label><textarea id="assistant-q" name="question" rows="1" maxlength="1500" required autocomplete="off" placeholder="اسأل أي حاجة… مثلاً: إيه الناقص لفعالية الشنط؟"></textarea><button class="btn" aria-label="اسأل">اسأل</button></form><p class="assistant-note">الأسئلة العامة بتتبعت لمساعد ذكي مع ملخص من البيانات اللي شايفها، من غير بيانات الأسر.</p>';
  box.setAttribute('aria-labelledby','dialog-title');box.showModal();
  const chips=box.querySelector('.assistant-chips'),log=box.querySelector('.assistant-thread'),form=box.querySelector('form'),field=form.elements.question;
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const fmt=t=>esc(t).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/^\s*[-•*]\s+/gm,'• ').replace(/\n/g,'<br>');
  const bubble=(who,html)=>{const el=document.createElement('div');el.className='a-msg '+who;el.innerHTML=html;log.append(el);el.scrollIntoView({block:'end'});return el};
  const jumpTo=(el,page)=>{if(!page)return;const nav=document.querySelector('aside nav [data-key="'+page+'"]');if(!nav)return;const b=document.createElement('button');b.type='button';b.className='btn secondary small a-jump';b.textContent='افتح '+nav.textContent.replace(/\d+|[٠-٩]+/g,'').trim();b.onclick=()=>{box.close();nav.click()};el.append(b)};
  const show=(value,page)=>{const el=bubble('bot',fmt(value));jumpTo(el,page);thread.push({role:'assistant',content:value});return el};
  for(const t of thread)bubble(t.role==='user'?'me':'bot',fmt(t.content));
  if(!thread.length)bubble('bot','أهلًا 👋 أنا قيم. اسألني عن التارجت، الاجتماعات، المخزن، الفعاليات، أو إزاي تعمل أي حاجة في التطبيق، أو اطلب مني أكتب رسالة للفريق.');
  let serial=0;
  const ask=async(q,intent)=>{
   serial++;if(viewer()?.email!==signedIn){box.close();return}
   bubble('me',fmt(q));thread.push({role:'user',content:q});
   const digits=q.replace(/[٠-٩]/g,ch=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(ch))).replace(/[۰-۹]/g,ch=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(ch)));
   if(/^(?:سجل|سجّل|سجِّل|ضيف|أضف|اضف)\s/.test(digits)&&/تارج[يت]|مساهم|دفع/.test(digits)){
     if(!canPay()){show('تسجيل المساهمات متاح لمسؤول الفلوس.');return}
     const numbers=digits.match(/[-+]?\d+(?:[.,٫]\d+)?/g)||[];
     const amount=Number(numbers[0]);
     const names=normalize(digits).split(' ');
     const matches=records('volunteer').filter(p=>(' '+names.join(' ')+' ').includes(' '+normalize(p.data.name)+' '));
     const people=matches.filter(p=>!matches.some(other=>other!==p&&normalize(other.data.name).includes(normalize(p.data.name))&&other.data.name.length>p.data.name.length));
     if(numbers.length!==1||!Number.isInteger(amount)||amount<1||amount>1000000||people.length!==1){show('اكتب مبلغ صحيح واسم متطوع واحد زي ما هو مسجّل. مثال: سجّل ٢٠٠ جنيه من تارجت كرم حراز.');return}
     const p=people[0],summary=targets().find(row=>row.volunteer===p.id);
     if(!summary){show('ملخص التارجت مش متاح دلوقتي. حدّث البيانات قبل التسجيل.');return}
     const day=date(),id=crypto.randomUUID();
     const remaining=Math.max(0,summary.target+summary.fines*summary.fine-summary.paid-amount);
     const el=show('راجع قبل التسجيل\n'+p.data.name+' · '+money(amount)+'\nالتاريخ '+day+'\nالمتبقي بعد الدفع '+money(remaining));
     const confirm=document.createElement('button');confirm.type='button';confirm.className='btn small a-jump';confirm.textContent='تأكيد التسجيل';el.append(confirm);
     const review=serial;
     confirm.onclick=async()=>{if(confirm.disabled||serial!==review||!canPay()||viewer()?.email!==signedIn)return;confirm.disabled=true;
       try{await savePayment(id,p.id,amount,day)}catch{if(log.isConnected){confirm.disabled=false;confirm.textContent='جرّب تاني'}return}
       try{await refresh()}catch{}
       if(log.isConnected&&box.open)show('اتسجّل '+money(amount)+' باسم '+p.data.name+' يوم '+day+'.','volunteers');
     };return;
   }
   const kind=intent||classify(q);
   if(kind){const [text,page]=answer(kind,q);show(text,page);return}
   const ticket=serial,wait=bubble('bot typing','<span class="dots" aria-label="بيكتب"><i></i><i></i><i></i></span>');
   try{
    const history=thread.slice(-9,-1);
    const result=await cloud(q,{context:context(current),history});
    wait.remove();
    if(ticket!==serial||!box.open||viewer()?.email!==signedIn)return;
    if(result&&result.available)show(result.answer);
    else{thread.pop();bubble('bot',fmt(result&&result.reason==='configuration'?'الردود الذكية لسه محتاجة تفعيل من الأدمن (مفتاح مجاني). الأسئلة السريعة اللي تحت شغالة.':result&&result.reason==='quota'?'المساعد عليه ضغط دلوقتي. جرّب كمان دقيقة، أو اختار سؤال سريع.':'المساعد مش متاح دلوقتي. جرّب تاني بعد شوية، أو اختار سؤال سريع.'))}
   }catch{wait.remove();thread.pop();if(log.isConnected&&box.open)bubble('bot','مقدرتش أوصل للمساعد. اتأكد من النت وجرّب تاني.')}
  };
  const keys=Object.keys(questions).filter(allowed).sort((a,b)=>Number(sections[b]===current)-Number(sections[a]===current)).slice(0,5);
  if(canPay()){const chip=document.createElement('button');chip.type='button';chip.className='chip';chip.textContent='تسجيل مساهمة';chip.onclick=()=>{field.value='سجّل ';field.focus()};chips.append(chip)}
  for(const key of keys){const chip=document.createElement('button');chip.type='button';chip.className='chip';chip.textContent=questions[key];chip.onclick=()=>ask(questions[key],key);chips.append(chip)}
  const grow=()=>{field.style.height='auto';field.style.height=Math.min(field.scrollHeight,120)+'px'};
  field.addEventListener('input',grow);
  field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit()}});
  form.onsubmit=e=>{e.preventDefault();const q=field.value.trim();if(!q)return;field.value='';grow();ask(q)};
  setTimeout(()=>{log.scrollTop=log.scrollHeight;if(matchMedia('(hover:hover)').matches)field.focus()},50);
 }
 return open;
}