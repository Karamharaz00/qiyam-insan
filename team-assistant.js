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
 function open(current){
  const signedIn=viewer()?.email;
  box.innerHTML='<div class="assistant-head"><h2 id="dialog-title">اسأل قيم</h2><button type="button" class="btn ghost small" data-action="close">إغلاق</button></div><div class="assistant-chips"></div><div class="assistant-output" role="status" aria-live="polite">اختار سؤال أو اكتب اللي محتاجه.</div><form class="assistant-form"><label>سؤالك<input name="question" maxlength="700" required autocomplete="off" placeholder="مثلاً: إيه الناقص لفعالية الشنط؟"></label><button class="btn">اسأل</button></form>';
  box.setAttribute('aria-labelledby','dialog-title');box.showModal();
  const chips=box.querySelector('.assistant-chips'),output=box.querySelector('.assistant-output'),form=box.querySelector('form');
  const show=(value,page)=>{output.textContent=value;if(page){const nav=document.querySelector('aside nav [data-key="'+page+'"]');if(nav){const jump=document.createElement('button');jump.className='btn secondary small';jump.textContent='افتح '+nav.textContent.trim();jump.onclick=()=>{box.close();nav.click()};output.append(jump)}}};
  let serial=0;
  const ask=(q,intent)=>{
   serial++;if(viewer()?.email!==signedIn){box.close();return}
   const digits=q.replace(/[٠-٩]/g,ch=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(ch))).replace(/[۰-۹]/g,ch=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(ch)));
   if(/^(?:سجل|سجّل|سجِّل|ضيف|أضف|اضف)\s/.test(digits)&&/تارج[يت]|مساهم|دفع/.test(digits)){
     if(!canPay()){show('تسجيل المساهمات متاح لمسؤول الفلوس.');return}
     const numbers=digits.match(/[-+]?\d+(?:[.,٫]\d+)?/g)||[];
     const amount=Number(numbers[0]);
     const names=normalize(digits).split(' ');
     const matches=records('volunteer').filter(p=>(' '+names.join(' ')+' ').includes(' '+normalize(p.data.name)+' '));
     const people=matches.filter(p=>!matches.some(other=>other!==p&&normalize(other.data.name).includes(normalize(p.data.name))&&other.data.name.length>p.data.name.length));
     if(numbers.length!==1||!Number.isInteger(amount)||amount<1||amount>1000000||people.length!==1){show('اكتب مبلغ صحيح واسم متطوع واحد زي ما هو مسجّل. مثال: سجّل ٢٠٠ جنيه من تارجت كرم حراز.');return}
     const p=people[0],summary=targets().find(row=>row.volunteer===p.id);
     if(!summary){show('ملخص التارجت غير متاح حاليًا. حدّث البيانات قبل التسجيل.');return}
     const day=date(),id=crypto.randomUUID();
     const remaining=Math.max(0,summary.target+summary.fines*summary.fine-summary.paid-amount);
     show('راجع قبل التسجيل\n'+p.data.name+' · '+money(amount)+'\nالتاريخ '+day+'\nالمتبقي بعد الدفع حسب الرصيد المعروض '+money(remaining));
     const confirm=document.createElement('button');confirm.className='btn';confirm.textContent='تأكيد تسجيل المساهمة';output.append(confirm);
     const review=serial;
     confirm.onclick=async()=>{if(confirm.disabled||serial!==review||!canPay()||viewer()?.email!==signedIn)return;confirm.disabled=true;
       try{await savePayment(id,p.id,amount,day)}catch{if(output.isConnected&&serial===review){confirm.disabled=false;confirm.textContent='إعادة محاولة نفس العملية'}return}
       try{await refresh()}catch{}
       if(output.isConnected&&serial===review)show('تم تسجيل '+money(amount)+' باسم '+p.data.name+' يوم '+day+'.','volunteers');
     };return;
   }
   const kind=intent||classify(q);
   if(kind){show(...answer(kind,q));return}
   show('للأسئلة العامة وصياغة الرسائل، تقدر ترسل نص سؤالك فقط إلى Cloudflare. تجنّب كتابة بيانات شخصية.');
   const send=document.createElement('button');send.className='btn secondary small';send.textContent='إرسال السؤال العام';output.append(send);
   send.onclick=async()=>{const ticket=++serial;show('جاري تجهيز الرد…');try{const result=await cloud(q);
    if(ticket===serial&&box.open&&output.isConnected&&viewer()?.email===signedIn)show(result.available?result.answer:result.reason==='configuration'?'الرد الحر محتاج تفعيل مفتاح Cloudflare. الأسئلة السريعة شغالة.':'الرد الحر غير متاح دلوقتي. جرّب سؤال من الاختيارات.');
   }catch{if(ticket===serial&&output.isConnected&&box.open)show('الاتصال بالمساعد متعذّر. الأسئلة السريعة متاحة.') }};
  };
  const keys=Object.keys(questions).filter(allowed).sort((a,b)=>Number(sections[b]===current)-Number(sections[a]===current));
  if(canPay()){const chip=document.createElement('button');chip.className='btn secondary small';chip.textContent='تسجيل مساهمة';chip.onclick=()=>{form.elements.question.value='سجّل ';form.elements.question.focus();show('اكتب المبلغ واسم المتطوع. مثال: سجّل ٢٠٠ جنيه من تارجت كرم حراز.')};chips.append(chip)}
  for(const key of keys){const chip=document.createElement('button');chip.className='btn secondary small';chip.textContent=questions[key];chip.onclick=()=>{form.elements.question.value=questions[key];ask(questions[key],key)};chips.append(chip)}
  form.onsubmit=e=>{e.preventDefault();const q=form.elements.question.value.trim();if(q)ask(q)};
 }
 return open;
}