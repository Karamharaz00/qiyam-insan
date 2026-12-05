import {localRead} from './local-ocr.js';
const dialog=()=>document.querySelector('dialog#dialog');
const showDay = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
const digitsOnly = value => String(value || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
// Egyptian national ID: 14 digits, century 2/3, a real birth date, governorate code.
function idProblem(id) {
  if (!id) return '';
  if (!/^\d{14}$/.test(id)) return 'الرقم القومي لازم يبقى ١٤ رقم';
  const century = id[0] === '2' ? 1900 : id[0] === '3' ? 2000 : 0;
  const y = century + Number(id.slice(1, 3)), m = Number(id.slice(3, 5)), d = Number(id.slice(5, 7));
  const date = new Date(Date.UTC(y, m - 1, d));
  if (!century || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d || date > new Date()) return 'تاريخ الميلاد اللي جوه الرقم القومي مش منطقي';
  return '';
}
const mobileProblem = mobile => mobile && !/^01[0125]\d{8}$/.test(mobile) ? 'رقم الموبايل لازم يبقى ١١ رقم ويبدأ بـ 010 أو 011 أو 012 أو 015' : '';

async function shrink(file) {
  const bitmap = typeof createImageBitmap==='function' ? await createImageBitmap(file).catch(()=>null) : null;
  if (!bitmap) {
    if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('صيغة الصورة مش مدعومة. اختار JPG أو PNG أو WebP.');
    return {blob:file,mime:file.type};
  }
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', 0.88));
  if(!blob)throw Error('تعذّر تجهيز الصورة. اختار صورة JPG أصغر.');
  return {blob,mime:blob.type};
}
const toBase64 = blob => new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done(String(r.result).split(',')[1]); r.onerror = fail; r.readAsDataURL(blob); });

function mark(el, why) {
  if (!el) return;
  el.classList.add('scan-check');
  const label = el.closest('label');
  if(label&&why&&!label.querySelector('.scan-why')){const note=document.createElement('small');note.className='scan-why';note.textContent=why;label.append(note)}
  const clear = () => { el.classList.remove('scan-check'); label?.querySelector('.scan-why')?.remove(); };
  el.addEventListener('input', clear, { once: true });
  el.addEventListener('change', clear, { once: true });
}
function setValue(form, name, value, uncertain, scope) {
  const el = (scope || form).querySelector('[name="' + name + '"]');
  if (!el || value === undefined || value === null) return 0;
  value = String(value).trim();
  if (el.tagName === 'SELECT') {
    let option = [...el.options].find(o => o.value === value);
    if (!option && value) option = [...el.options].filter(o => o.value).find(o => o.textContent.trim() === value || (o.textContent.includes(value) && value.length > 2) || (value.includes(o.textContent.trim()) && o.textContent.trim().length > 2));
    if (option && option.value) { el.value = option.value; } else if (value) { mark(el, 'المكتوب: «' + value + '» مش موجود في الاختيارات'); return 0; } else return 0;
  } else if (el.dataset.day) {
    if (!value) { if (uncertain) mark(el, 'مش واضح في الورقة'); return 0; }
    el.value = showDay(value) || value;
  } else {
    if (!value) { if (uncertain) mark(el, 'مش واضح في الورقة'); return 0; }
    el.value = value;
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  if (uncertain) mark(el, 'اتأكد منها: الخط مش واضح');
  return 1;
}

function fill(form, data) {
  const unsure = new Set(data.uncertain || []);
  form.querySelectorAll('details').forEach(d => { d.open = true; });
  const id = digitsOnly(data.nationalId), mobile = digitsOnly(data.mobile);
  let count = 0;
  const plain = ['father','name', 'relation', 'address', 'familySize', 'years', 'registered', 'house', 'rent', 'marital', 'job', 'income', 'needs', 'notes', 'region'];
  for (const key of plain) count += setValue(form, key, ['familySize', 'years', 'rent'].includes(key) ? digitsOnly(data[key]) || data[key] : data[key], unsure.has(key));
  const priority=String(data.priority||'');
  if(priority)count+=setValue(form,'priority',priority==='3'?'4':priority,unsure.has('priority'));
  if(data.trousseau==='yes'&&form.elements.trousseau){form.elements.trousseau.checked=true;form.elements.trousseau.dispatchEvent(new Event('change',{bubbles:true}));count++}
  const health=[data.disabilityDetails,...(Array.isArray(data.children)?data.children:[]).filter(child=>child.health).map(child=>[child.name,child.health].filter(Boolean).join(' — '))].filter(Boolean).join('\n');
  if(health)count+=setValue(form,'healthNotes',health,unsure.has('disabilityDetails'));
  count += setValue(form, 'nationalId', id || data.nationalId, unsure.has('nationalId'));
  count += setValue(form, 'mobile', mobile || data.mobile, unsure.has('mobile'));
  const idWhy = idProblem(id), mobileWhy = mobileProblem(mobile);
  if (idWhy) mark(form.querySelector('[name=nationalId]'), idWhy);
  if (mobileWhy) mark(form.querySelector('[name=mobile]'), mobileWhy);

  const kids = (data.children || []).filter(c => c.name && c.name.trim());
  const entries = form.querySelector('#entries');
  const add = form.querySelector('[data-action=child-add]');
  if (entries && add) {
    entries.querySelectorAll(':scope > fieldset').forEach(f => { if (!f.querySelector('[name=childName]')?.value) f.remove(); });
    const start = entries.querySelectorAll(':scope > fieldset').length;
    for (let i = 0; i < kids.length; i++) add.click();
    const rows = [...entries.querySelectorAll(':scope > fieldset')].slice(start);
    kids.forEach((child, i) => {
      const row = rows[i]; if (!row) return;
      const childUnsure = new Set(child.uncertain || []);
      count += setValue(form, 'childName', child.name, childUnsure.has('name'), row);
      count += setValue(form, 'birthday', child.birthday, childUnsure.has('birthday') || !child.birthday, row);
      count += setValue(form, 'gender', child.gender, childUnsure.has('gender'), row);
      count += setValue(form, 'school', child.school, childUnsure.has('school'), row);
    });
  }
  const checks = form.querySelectorAll('.scan-check').length;
  return { count, checks, kids: kids.length };
}


const messages={
 auth:'انتهت الجلسة. سجّل الدخول تاني.',forbidden:'قراءة الصور محتاجة صلاحية تعديل الأسر.',
 input:'صيغة الصورة أو حجمها غير مناسب. اختار JPG أو PNG أو WebP.',quota:'خدمة القراءة وصلت لحد الطلبات. جرّب لاحقًا.',
 busy:'خدمة القراءة مشغولة مؤقتًا. تقدر تجرّب نفس الصورة.',model:'موديل قراءة الصور غير متاح للحساب. محتاج مراجعة من الأدمن.',
 not_configured:'خدمة قراءة الصور محتاجة إعداد من الأدمن.',provider:'خدمة الصور رفضت الطلب. تقدر تكمّل يدوي.',
 unreadable:'مقدرتش أميّز الخانات. جرّب صورة أوضح والورقة كاملة.',temporary:'الاتصال بخدمة الصور انقطع. جرّب نفس الصورة.',
 consent:'اختار إرسال الصورة من النسخة المحدّثة.',configuration:'مفتاح خدمة الصور غير مفعّل لهذا المشروع.'
};
export function installScan(form,{read,canAttach,cloudEnabled}){
 if(!form||form.querySelector('.scan-bar'))return;
 const bar=document.createElement('section');bar.className='scan-bar';
 bar.innerHTML='<div><strong>الاستمارة الورقية</strong><span>صوّر الورقة أو اختار صورة عشان تراجعها.</span></div><div class="scan-actions"><label class="btn small scan-pick">صوّر الاستمارة<input type="file" accept="image/*" capture="environment" hidden></label><label class="btn secondary small">من الصور<input type="file" accept="image/*" hidden></label></div><figure class="scan-preview" hidden><img alt="معاينة الاستمارة المختارة"></figure><output aria-live="polite"></output><div class="scan-choices" hidden><button type="button" class="btn scan-local">اقرأ على جهازي</button> <button type="button" class="btn secondary scan-read"></button> <button type="button" class="btn secondary scan-manual">كمّل يدوي</button></div>';
 form.querySelector('.form-grid').before(bar);
 const preview=bar.querySelector('figure'),info=bar.querySelector('output'),choices=bar.querySelector('.scan-choices'),local=bar.querySelector('.scan-local'),send=bar.querySelector('.scan-read'),manual=bar.querySelector('.scan-manual');
 let selected=null,url='',busy=false,ticket=0;const controller=new AbortController();
 const release=()=>{if(url)URL.revokeObjectURL(url);url=''};
 dialog().addEventListener('close',()=>{ticket++;controller.abort();release();selected=null},{once:true});
 function status(s){info.textContent=s}
 function active(v){busy=v;for(const b of bar.querySelectorAll('input[type=file],button'))b.disabled=v;bar.classList.toggle('busy',v)}
 for(const input of bar.querySelectorAll('input[type=file]'))input.onchange=()=>{
  const file=input.files?.[0];input.value='';if(!file||busy)return;
  release();bar.querySelector('.scan-text')?.remove();ticket++;selected=file;form.scanPaper=null;url=URL.createObjectURL(file);preview.querySelector('img').src=url;preview.hidden=false;choices.hidden=false;bar.classList.remove('done');send.hidden=true;if(cloudEnabled)read({capabilities:true}).then(r=>{if(form.isConnected&&r?.enabled&&r?.provider==='Google Gemini'){send.hidden=false;if(!busy)status('القراءة على جهازك متاحة. زر إرسال يشارك الصورة كاملة مع Google Gemini.')}}).catch(()=>{});send.textContent='إرسال إلى Google Gemini للقراءة';
  status('اقرأ الصورة على جهازك. أول مرة هيتحمّل قارئ عربي، وبعد القراءة راجع الخانات.');
 };
 manual.onclick=()=>{choices.hidden=true;status('كمّل البيانات من الصورة، وبعد المراجعة اضغط حفظ.');form.querySelector('details')?.setAttribute('open','');};
 async function process(useCloud){
  if(!selected||busy||(useCloud&&(!cloudEnabled||send.hidden)))return;
  const id=++ticket;active(true);status('بنقرأ الصورة…');
  try{
   const {blob,mime}=await shrink(selected);if(blob.size>5*1024*1024)throw Error(messages.input);
   let localText='';
   if(id!==ticket||!form.isConnected)return;
   let result;if(useCloud){result=await read({image:await toBase64(blob),mime,consent:'gemini-photo-v1'})}else{const reading=await localRead(blob,status,controller.signal);localText=reading.text;result={ok:true,data:reading.data}}
   if(id!==ticket||!form.isConnected)return;
   if(!result?.ok)throw Error(messages[result?.error]||messages.provider);
   if(!result.data||result.data.isForm!==true)throw Error(messages.unreadable);
   if(localText){let raw=bar.querySelector('.scan-text');if(!raw){raw=document.createElement('details');raw.className='scan-text';const h=document.createElement('summary');h.textContent='النص المقروء للمراجعة';raw.append(h,document.createElement('pre'));bar.append(raw)}raw.querySelector('pre').textContent=localText}
   const done=fill(form,result.data);if(!done.count)throw Error(localText?'اتقرت كلمات من الورقة. افتح النص المقروء وكمّل الخانات يدوي، أو جرّب صورة أوضح.':messages.unreadable);
   form.didScan=true;choices.hidden=true;bar.classList.add('done');for(const input of bar.querySelectorAll('input[type=file]'))input.closest('label').hidden=true;
   status('اتملت '+done.count+' خانة. '+(done.checks?'راجع الخانات المعلّمة قبل الحفظ.':'راجع البيانات قبل الحفظ.'));
   if(canAttach()){const label=document.createElement('label');label.innerHTML='<input type="checkbox"> إرفاق الصورة بمستندات الأسرة عند الحفظ';bar.append(label);label.querySelector('input').onchange=e=>{form.scanPaper=e.target.checked?blob:null}}
  }catch(e){if(id===ticket){const reason=e.code==='InvalidJWT'||e.status===401?'auth':e.status===403?'forbidden':e.code;status(messages[reason]||((e.name==='TypeError'||e.name==='AbortError'||e.name==='TimeoutError')?messages.temporary:e.message));if(useCloud)send.textContent='جرّب نفس الصورة مع Google Gemini';else local.textContent='جرّب نفس الصورة على الجهاز'}}
  finally{if(id===ticket)active(false)}
 }
 local.onclick=()=>process(false);send.onclick=()=>process(true);
}
export function nextPaperNotice(note){
 const box=document.createElement('div');box.className='scan-next';const message=document.createElement('span');message.textContent=note;
 const next=document.createElement('button');next.type='button';next.className='btn small';next.textContent='الاستمارة اللي بعدها';
 const close=document.createElement('button');close.type='button';close.textContent='إغلاق';close.className='btn ghost small';
 next.onclick=()=>{box.remove();document.querySelector('[data-action=family-back]')?.click();const add=[...document.querySelectorAll('[data-action=family-edit]')].find(b=>!b.dataset.key);add?.click()};
 close.onclick=()=>box.remove();box.append(message,next,close);document.body.append(box);setTimeout(()=>box.remove(),45000);
}
