// «صوّر الاستمارة»: photograph a filled paper family form, let Gemini read it, and pre-fill the «إضافة أسرة» form for review.
// The reviewer checks every highlighted box, saves, and can go straight to the next paper.
const ADD_TITLE = 'إضافة أسرة';
const config = () => window.ATHAR_CONFIG || {};
const session = () => {
  const profile = sessionStorage.getItem('qiyam-profile');
  try { return JSON.parse(localStorage.getItem('qiyam-session-v2' + (profile ? '-' + profile : '')) || sessionStorage.getItem('athar-session-v1') || 'null'); } catch { return null; }
};
const dialog = () => document.querySelector('dialog#dialog') || document.querySelector('dialog');
const showDay = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
const digitsOnly = value => String(value || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
let lastPhoto = null;   // the paper photo, attached to the family after it is saved
let scanned = false;    // the open form was filled from a photo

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
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return { blob: file, mime: file.type || 'image/jpeg' };
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', 0.88));
  return { blob: blob || file, mime: 'image/jpeg' };
}
const toBase64 = blob => new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done(String(r.result).split(',')[1]); r.onerror = fail; r.readAsDataURL(blob); });

async function read(file) {
  const { url, key } = config();
  if (!url) throw Error('القراءة التلقائية شغالة على التطبيق الحقيقي بس، مش النسخة التجريبية.');
  const token = session()?.access_token;
  if (!token) throw Error('سجّل دخول الأول.');
  const { blob, mime } = await shrink(file);
  const response = await fetch(url.replace(/\/$/, '') + '/functions/v1/form-scan', {
    method: 'POST', signal: AbortSignal.timeout(110000),
    headers: { Authorization: 'Bearer ' + token, apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: await toBase64(blob), mime }),
  });
  const result = await response.json().catch(() => ({}));
  if (result.ok) return { data: result.data, blob };
  const reasons = {
    not_configured: 'القراءة التلقائية لسه مش متفعّلة: مفتاح Gemini مش متحط في Supabase.',
    quota: 'خلص الحد المجاني بتاع النهارده. جرّب بعد شوية أو املا الاستمارة يدوي.',
    forbidden: 'محتاج صلاحية تعديل الأسر عشان تستخدم القراءة التلقائية.',
    auth: 'سجّل خروج وادخل تاني وبعدين جرّب.',
    unreadable: 'معرفتش أقرا الاستمارة. صوّرها تاني في نور كويس والورقة كلها ظاهرة.',
  };
  throw Error(reasons[result.error] || 'حصلت مشكلة في القراءة. جرّب تاني بعد شوية.');
}

function mark(el, why) {
  if (!el) return;
  el.classList.add('scan-check');
  const label = el.closest('label');
  if (label && why && !label.querySelector('.scan-why')) label.insertAdjacentHTML('beforeend', '<small class="scan-why">' + why + '</small>');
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
  const plain = ['name', 'relation', 'address', 'familySize', 'years', 'registered', 'house', 'rent', 'marital', 'job', 'income', 'disability',
    'disabilityDetails', 'priority', 'trousseau', 'trousseauDetails', 'needs', 'notes', 'region'];
  for (const key of plain) count += setValue(form, key, ['familySize', 'years', 'rent'].includes(key) ? digitsOnly(data[key]) || data[key] : data[key], unsure.has(key));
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
      count += setValue(form, 'health', child.health, childUnsure.has('health'), row);
      count += setValue(form, 'childNotes', child.notes, childUnsure.has('notes'), row);
    });
  }
  const checks = form.querySelectorAll('.scan-check').length;
  return { count, checks, kids: kids.length };
}

function scanBar(form) {
  if (form.querySelector('.scan-bar')) return;
  const bar = document.createElement('div');
  bar.className = 'scan-bar';
  bar.innerHTML = '<div><strong>عندك الاستمارة الورقية؟</strong><span>صوّرها والتطبيق يملا البيانات، وانت تراجع قبل الحفظ.</span></div>' +
    '<div class="scan-actions"><label class="btn small scan-pick">صوّر الاستمارة<input type="file" accept="image/*" capture="environment" hidden></label>' +
    '<label class="btn secondary small">من الصور<input type="file" accept="image/*" hidden></label></div>';
  form.querySelector('.form-grid')?.before(bar);
  bar.querySelectorAll('input[type=file]').forEach(input => input.addEventListener('change', async () => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    bar.classList.add('busy');
    bar.querySelector('div').innerHTML = '<strong>بنقرا الاستمارة…</strong><span>ثواني وتبقى جاهزة. متقفلش الشاشة.</span>';
    try {
      const { data, blob } = await read(file);
      if (data.isForm === false) throw Error('الصورة دي مش باينة إنها استمارة بيانات أسرة. صوّر الورقة كلها.');
      lastPhoto = blob; scanned = true;
      const done = fill(form, data);
      bar.classList.remove('busy'); bar.classList.add('done');
      bar.querySelector('div').innerHTML = '<strong>اتملت ' + done.count + ' خانة' + (done.kids ? ' و' + done.kids + ' طفل' : '') + '.</strong><span>' +
        (done.checks ? 'راجع الـ ' + done.checks + ' خانات المتعلّمة بالأصفر قبل الحفظ، وبص على الباقي بسرعة.' : 'راجع البيانات بسرعة قبل الحفظ.') + '</span>';
      form.querySelector('.scan-check')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (e) {
      bar.classList.remove('busy');
      bar.querySelector('div').innerHTML = '<strong>ماقدرتش أقرا الاستمارة.</strong><span></span>';
      bar.querySelector('span').textContent = e.message;
    }
  }));
}

// After a scanned family is saved: attach the paper photo to its documents, then offer the next paper.
async function afterSave() {
  const photo = lastPhoto; lastPhoto = null; scanned = false;
  for (let i = 0; i < 30 && !document.querySelector('[data-action=document-add][data-key=other]'); i++) await new Promise(r => setTimeout(r, 200));
  const addDoc = document.querySelector('[data-action=document-add][data-key=other]');
  let attached = false;
  if (photo && addDoc) {
    addDoc.click();
    await new Promise(r => setTimeout(r, 300));
    const form = dialog()?.querySelector('form');
    const title = form?.querySelector('[name=title]'), file = form?.querySelector('input[type=file][name=file]');
    if (title && file) {
      title.value = 'الاستمارة الورقية';
      const transfer = new DataTransfer();
      transfer.items.add(new File([photo], 'استمارة.jpg', { type: 'image/jpeg' }));
      file.files = transfer.files;
      form.requestSubmit();
      for (let i = 0; i < 60 && dialog()?.open; i++) await new Promise(r => setTimeout(r, 250));
      attached = !dialog()?.open;
    }
  }
  const next = document.createElement('div');
  next.className = 'scan-next';
  next.innerHTML = '<span>' + (attached ? 'اتحفظت الأسرة واتحطت صورة الاستمارة في مستنداتها.' : 'اتحفظت الأسرة.') + '</span>' +
    '<button type="button" class="btn small">صوّر الاستمارة اللي بعدها</button><button type="button" class="btn ghost small" aria-label="إغلاق">✕</button>';
  document.body.append(next);
  const [go, close] = next.querySelectorAll('button');
  close.addEventListener('click', () => next.remove());
  go.addEventListener('click', async () => {
    next.remove();
    document.querySelector('[data-action=family-back]')?.click();
    await new Promise(r => setTimeout(r, 250));
    const add = [...document.querySelectorAll('[data-action=family-edit]')].find(b => !b.dataset.key);
    add?.click();
    await new Promise(r => setTimeout(r, 300));
    dialog()?.querySelector('.scan-pick input')?.click();
  });
  setTimeout(() => next.remove(), 60000);
}

new MutationObserver(() => {
  const box = dialog();
  const form = box?.open && box.querySelector('form');
  if (!form || form.__scan) return;
  if (form.querySelector('#dialog-title')?.textContent.trim() !== ADD_TITLE) return;
  form.__scan = true;
  scanned = false;
  scanBar(form);
  form.addEventListener('submit', () => { form.__submittedScan = scanned; }, true);
  box.addEventListener('close', () => {
    if (form.__submittedScan && !form.querySelector('.error')?.textContent) afterSave();
  }, { once: true });
}).observe(document.body, { childList: true, subtree: true });
