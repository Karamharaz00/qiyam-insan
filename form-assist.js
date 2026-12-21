// Form helpers that work on any dialog of the app:
// 1) dates are typed by hand (day/month/year), in Arabic or English digits;
// 2) whatever is typed is kept on this phone until it is saved, so closing a form by mistake loses nothing.
const dialog = () => document.querySelector('dialog#dialog') || document.querySelector('dialog');
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const latin = value => String(value || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const showDay = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? Number(m[3]) + '/' + Number(m[2]) + '/' + m[1] : (iso || ''); };
const labelOf = input => (input.closest('label')?.childNodes[0]?.textContent || 'التاريخ').trim();

function parseDay(value, label) {
  const raw = latin(value).trim();
  if (!raw) return '';
  let m = /^(\d{1,2})\s*[\/\-.\s]\s*(\d{1,2})\s*[\/\-.\s]\s*(\d{4})$/.exec(raw);
  if (!m) { const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw); if (iso) m = [raw, iso[3], iso[2], iso[1]]; }
  if (!m) throw Error(label + ': اكتبه كده يوم/شهر/سنة، مثلًا 15/3/2017.');
  const day = Number(m[1]), month = Number(m[2]), year = Number(m[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (year < 1900 || check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day)
    throw Error(label + ': التاريخ ده مش موجود. راجع اليوم والشهر.');
  const iso = year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
  if (iso > today()) throw Error(label + ': التاريخ ده لسه مجاش.');
  return iso;
}

// Family dates become plain text boxes; they turn back into real dates just before the form is saved.
const manualNames = new Set(['birthday', 'deathDate', 'registered', 'visit']);
const formatDigits = digits => digits.slice(0, 2) + (digits.length > 2 ? '/' + digits.slice(2, 4) : '') + (digits.length > 4 ? '/' + digits.slice(4, 8) : '');
const calendarIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
function toText(input) {
  if (input.dataset.day) return;
  const iso = input.value;
  input.dataset.day = '1';
  input.type = 'text';
  input.removeAttribute('max');
  input.setAttribute('inputmode', 'numeric');
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('dir', 'ltr');
  input.setAttribute('maxlength', '10');
  input.placeholder = 'يوم/شهر/سنة';
  input.value = showDay(iso).replace(/^(\d)\//, '0$1/').replace(/\/(\d)\//, '/0$1/');
  // Typing: only the numbers are typed, the slashes come by themselves (15 → 15/ → 15/03/ → 15/03/2017).
  input.addEventListener('beforeinput', event => {
    if (!event.data || !/^[\/\-.\s]$/.test(event.data)) return;
    event.preventDefault();
    let digits = latin(input.value).replace(/\D/g, '');
    if (digits.length === 1) digits = '0' + digits;
    else if (digits.length === 3) digits = digits.slice(0, 2) + '0' + digits[2];
    if (digits.length === 2 || digits.length === 4) { input.value = formatDigits(digits) + '/'; input.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  input.addEventListener('input', event => {
    const deleting = event.inputType?.startsWith('delete');
    const digits = latin(input.value).replace(/\D/g, '').slice(0, 8);
    let text = formatDigits(digits);
    if (!deleting && (digits.length === 2 || digits.length === 4)) text += '/';
    if (text !== input.value) input.value = text;
  });
  // Calendar: a small button next to the box opens the phone's date picker.
  const wrap = document.createElement('span');
  wrap.className = 'day-field';
  input.before(wrap);
  wrap.append(input);
  const picker = document.createElement('input');
  picker.type = 'date';
  picker.tabIndex = -1;
  picker.className = 'day-picker';
  picker.max = today();
  picker.setAttribute('aria-hidden', 'true');
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'day-open';
  open.setAttribute('aria-label', 'اختار من النتيجة');
  open.innerHTML = calendarIcon;
  wrap.append(picker, open);
  open.addEventListener('click', () => {
    try { picker.value = parseDay(input.value, '') || ''; } catch { picker.value = ''; }
    try { picker.showPicker(); } catch { picker.focus(); picker.click(); }
  });
  picker.addEventListener('change', () => {
    if (!picker.value) return;
    input.value = showDay(picker.value).replace(/^(\d)\//, '0$1/').replace(/\/(\d)\//, '/0$1/');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
function convertDates(root) {
  root.querySelectorAll('input[type=date]').forEach(input => { if (manualNames.has(input.name)) toText(input); });
}

// Drafts.
const draftKey = form => {
  if(form.dataset.noDraft)return '';
  if(form.dataset.draftScope)return 'qiyam-draft:'+form.dataset.draftScope;
  const title = form.querySelector('#dialog-title')?.textContent?.trim() || '';
  const id = form.querySelector('[data-action=record-delete]')?.dataset.key || 'new';
  return form.dataset.familyDraft ? 'qiyam-draft:family:'+form.dataset.familyDraft+':'+form.dataset.familyId : form.dataset.resumeOwner ? 'qiyam-draft:'+form.dataset.resumeOwner+':'+form.dataset.resumeAction+':'+form.dataset.resumeKey : title ? 'qiyam-draft:' + title + ':' + id : '';
};
const fields = form => [...form.querySelectorAll('input[name],select[name],textarea[name]')].filter(el => !['file', 'password', 'hidden', 'submit'].includes(el.type));
const snapshot = form => {
 if(form.dataset.draftScope)return {scoped:Object.fromEntries(fields(form).map(el=>[el.name,el.type==='checkbox'?el.checked:el.value]))};
 if(form.dataset.familyDraft){
  const snapshotFields=root=>Object.fromEntries(fields(root).filter(el=>root!==form||!el.closest('.child')).map(el=>[el.name,el.type==='checkbox'?el.checked:el.value]));
  return {family:snapshotFields(form),children:[...form.querySelectorAll('.child')].map(child=>({id:child.dataset.child,values:snapshotFields(child)}))};
 }
 return { rows: form.querySelectorAll('#entries > fieldset').length, values: fields(form).map(el => el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value) };
};
const read = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
const drop = key => { try { localStorage.removeItem(key); } catch { /* storage full or blocked */ } };

function restore(form, key, initial) {
  const saved = read(key);
  if (!saved) return;
  if(form.dataset.draftScope){
    if(!saved.scoped)return;
    for(const el of fields(form)){
      if(!Object.hasOwn(saved.scoped,el.name))continue;
      if(el.type==='checkbox'){if(!el.disabled)el.checked=!!saved.scoped[el.name]}
      else el.value=saved.scoped[el.name]??'';
    }
    form.dispatchEvent(new Event('restore-scoped'));draftNotice(form,key);return;
  }
  if(saved.family){restoreFamily(form,saved);draftNotice(form,key);return}
  if(!Array.isArray(saved.values)||JSON.stringify({ rows:saved.rows, values:saved.values })===initial)return;
  const entries = form.querySelector('#entries');
  const add = form.querySelector('[data-action=child-add]');
  if (entries && add) {
    let rows = entries.querySelectorAll(':scope > fieldset').length;
    while (rows < saved.rows) { add.click(); rows++; }
    while (rows > saved.rows) { entries.querySelector(':scope > fieldset:last-of-type')?.remove(); rows--; }
    convertDates(form);
  }
  const list = fields(form);
  if (list.length !== saved.values.length) return;
  list.forEach((el, i) => { if (el.type === 'checkbox' || el.type === 'radio') el.checked = Boolean(saved.values[i]); else el.value = saved.values[i] ?? ''; });
  draftNotice(form,key);
}
function restoreFamily(form,saved){
 const assign=(root,vals)=>{for(const field of fields(root)){if(root===form&&field.closest('.child')||!(field.name in vals))continue;if(field.type==='checkbox')field.checked=Boolean(vals[field.name]);else field.value=vals[field.name]??''}};
 const entries=form.querySelector('#entries');entries.replaceChildren();
 const add=form.querySelector('[data-action=child-add]');
 for(const child of saved.children||[]){add.click();const row=entries.lastElementChild;if(!row)break;row.dataset.child=child.id;convertDates(row);assign(row,child.values)}
 assign(form,saved.family);
 form.showStep?.(Number(saved.step)||0,false);
 requestAnimationFrame(()=>{if(form.isConnected&&dialog()?.open)dialog().scrollTop=saved.scroll||0});
 form.dispatchEvent(new Event('restore-family-files'));
}
function draftNotice(form,key){
  const note = document.createElement('div');
  note.className = 'draft-note';
  note.setAttribute('role', 'status');
  note.innerHTML = '<span>رجّعتلك اللي كنت كاتبه ومحفظتوش.</span><button type="button" class="btn ghost small">ابدأ من جديد</button>';
  note.querySelector('button').addEventListener('click', () => { drop(key); if(form.dataset.resumeOwner)drop('qiyam-form-resume:'+form.dataset.resumeOwner); if(form.dataset.familyDraft){drop('qiyam-family-resume:'+form.dataset.familyDraft);form.dispatchEvent(new Event('clear-family-files'))} form.__dropOnClose = true; dialog()?.close(); });
  form.querySelector('.form-grid')?.before(note);
}

function watch(form) {
  if (form.__assist) return;
  form.__assist = true;
  convertDates(form);
  const key = draftKey(form);
  if (!key) return;
  const initial = JSON.stringify(snapshot(form));
  restore(form, key, initial);
  let timer=0,dirty=Boolean(read(key));
  const owner=form.dataset.familyDraft,other=form.dataset.resumeOwner,resume=owner?'qiyam-family-resume:'+owner:other?'qiyam-form-resume:'+other:'';
  const resumeValue=owner?form.dataset.familyId:other?JSON.stringify({action:form.dataset.resumeAction,key:form.dataset.resumeKey}):'';
  function flush(){
    clearTimeout(timer);
    if(!form.isConnected||form.__saved||form.__dropOnClose)return;
    const now=snapshot(form);
    try{
      if(JSON.stringify(now)===initial&&!form.hasDraftFiles){
        drop(key);if(resume&&localStorage.getItem(resume)===resumeValue)drop(resume);dirty=false;return;
      }
      dirty=true;
      localStorage.setItem(key,JSON.stringify({...now,step:form.dataset.step,scroll:dialog()?.scrollTop||0,at:Date.now()}));
      if(resume){localStorage.setItem(resume,resumeValue);drop(owner?'qiyam-form-resume:'+owner:'qiyam-family-resume:'+other)}
    }catch{}
  }
  const queue=()=>{clearTimeout(timer);timer=setTimeout(flush,140)};
  form.addEventListener('input',queue);
  form.addEventListener('change',queue);
  form.addEventListener('family-draft-files',queue);
  form.addEventListener('click',event=>{if(event.target.closest('[data-action=child-add],[data-action=remove-entry]'))setTimeout(()=>{convertDates(form);queue()},0)});
  const box=dialog();
  const saveHidden=()=>{if(document.hidden)flush()};
  const saveStep=()=>{if(dirty)queue()};
  if(owner){form.addEventListener('family-step-change',saveStep);form.addEventListener('toggle',saveStep,true);box?.addEventListener('scroll',saveStep,{passive:true})}
  window.addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',saveHidden);
  box?.addEventListener('close',()=>{
    if(form.__saved||form.__dropOnClose){clearTimeout(timer);drop(key);if(resume&&localStorage.getItem(resume)===resumeValue)drop(resume);form.dispatchEvent(new Event('clear-family-files'))}
    else flush();
    window.removeEventListener('pagehide',flush);
    document.removeEventListener('visibilitychange',saveHidden);
    box.removeEventListener('scroll',saveStep);
  },{once:true});
}

// Before the app reads a form: check every hand-typed date and hand it over as a real date.
document.addEventListener('submit', event => {
  const form = event.target;
  const days = [...form.querySelectorAll('input[data-day]')];
  const error = form.querySelector('.error');
  try {
    const values = days.map(input => {try{return parseDay(input.value, labelOf(input))}catch(e){form.revealField?.(input);throw e}});
    days.forEach((input, i) => { input.type = 'date'; input.value = values[i]; });
    // Back to text right after the app has read the values, in case the save fails and the form stays open.
    setTimeout(() => days.forEach(input => { if (input.isConnected) { const iso = input.value; input.type = 'text'; input.value = showDay(iso).replace(/^(\d)\//, '0$1/').replace(/\/(\d)\//, '/0$1/'); } }), 0);
  } catch (e) {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (error) error.textContent = e.message;
  }
}, true);

// Signing out clears the drafts kept on this phone.
document.addEventListener('click', event => {
  if (event.target.closest('[data-action=logout]')) {
    try { Object.keys(localStorage).filter(k => k.startsWith('qiyam-draft:') || (k.startsWith('qiyam-family-resume:') || k.startsWith('qiyam-form-resume:')) || k === 'qiyam-cache').forEach(k => localStorage.removeItem(k)); } catch { /* blocked */ }
  }
}, true);

new MutationObserver(() => {
  const form = dialog()?.querySelector('form');
  if (form) watch(form);
}).observe(document.body, { childList: true, subtree: true });
