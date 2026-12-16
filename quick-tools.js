// أدوات سريعة: «محتاج انتباهك» في الرئيسية + تحديد مناطق الأسر بسرعة.
import {compareNames} from './directory.js';
const app=()=>window.qiyamApp;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const num=n=>new Intl.NumberFormat('ar-EG').format(n);
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo'}).format(new Date());
const daysAgo=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo'}).format(new Date(Date.now()-d*864e5));
function countWord(n,one,two,few,many){return n===1?one:n===2?two:num(n)+' '+(n<=10?few:many)}

function regionLabel(id){const a=app(),r=a.byId(id);if(!r)return'';const p=a.byId(r.data.parent);return p?p.data.name+' / '+r.data.name:r.data.name}
function noRegion(){const a=app();return a.records('family').filter(f=>!f.data.archived&&!(f.data.region&&a.byId(f.data.region)))}

function attention(){
 const a=app(),v=a.viewer()||{},admin=v.role==='admin',items=[];
 const pages=a.pages?a.pages():[];
 const me=a.records('volunteer').find(r=>r.data.email===v.email);
 const late=a.records('update').filter(r=>r.data.task&&r.data.state!=='done'&&r.data.due&&r.data.due<today()&&(admin||a.can('updates')||me&&r.data.recipient===me.id));
 if(late.length)items.push(['late','⏰',countWord(late.length,'مهمة متأخرة','مهمتين متأخرين','مهام متأخرة','مهمة متأخرة'),'عدّى ميعاد تسليمها','nav:updates']);
 if(pages.includes('families')&&a.canFamilies&&a.canFamilies()){
  const miss=noRegion();
  if(miss.length)items.push(['region','📍',countWord(miss.length,'أسرة من غير منطقة','أسرتين من غير منطقة','أسر من غير منطقة','أسرة من غير منطقة'),'حددها في دقيقة عشان الفلترة والتوزيع','regions']);
  const old=daysAgo(60),recent=new Set(a.records('followup').filter(x=>(x.data.date||'')>=old).map(x=>x.data.family));
  const stale=a.records('family').filter(f=>!f.data.archived&&!recent.has(f.id)&&!(String(f.data.visit||'')>=old));
  if(stale.length)items.push(['stale','📝',countWord(stale.length,'أسرة','أسرتين','أسر','أسرة')+' من غير متابعة','مفيش تحديث لحالها من شهرين','nav:families']);
 }
 if(a.canProducts&&a.canProducts()){
  const out=a.records('warehouse').filter(r=>Number((r.data.displayStock||r.data).quantity)===0);
  if(out.length)items.push(['out','📦',countWord(out.length,'صنف خلص','صنفين خلصوا','أصناف خلصت','صنف خلص'),out.slice(0,3).map(r=>r.data.name).join('، ')+(out.length>3?'…':''),'nav:warehouse']);
 }
 if(pages.includes('campaigns')&&a.eventGaps){
  const gaps=a.records('campaign').map(c=>[c,a.eventGaps(c)]).filter(([,g])=>g>0);
  if(gaps.length)items.push(['gap','🛍️',gaps.length===1?'فعالية فيها نواقص':countWord(gaps.length,'','فعاليتين فيهم نواقص','فعاليات فيها نواقص','فعالية فيها نواقص'),gaps.slice(0,2).map(([c,g])=>c.data.name+' ('+countWord(g,'صنف','صنفين','أصناف','صنف')+')').join('، '),'nav:campaigns']);
 }
 if(!items.length)return'<section class="panel attention calm" aria-label="محتاج انتباهك"><span aria-hidden="true">✨</span><div><strong>كله تمام</strong><small>مفيش حاجة متأخرة أو ناقصة دلوقتي.</small></div></section>';
 return'<section class="panel attention" aria-labelledby="att-title"><h2 id="att-title">محتاج انتباهك</h2><div class="att-list">'+items.map(([k,icon,title,sub,go])=>'<button type="button" class="att-item '+k+'" data-att="'+esc(go)+'"><span class="att-icon" aria-hidden="true">'+icon+'</span><span class="att-text"><strong>'+esc(title)+'</strong><small>'+esc(sub)+'</small></span><i class="section-arrow" aria-hidden="true"></i></button>').join('')+'</div></section>';
}

function regionDialog(){
 const a=app(),list=noRegion(),regions=a.records('region').map(r=>[r.id,regionLabel(r.id)]).sort((x,y)=>compareNames(x[1],y[1]));
 if(!regions.length){a.notify('ضيف المناطق الأول من «الأسر ← المناطق».');return}
 const d=document.createElement('dialog');d.className='region-quick';
 const opts='<option value="">اختار المنطقة</option>'+regions.map(([id,n])=>'<option value="'+esc(id)+'">'+esc(n)+'</option>').join('');
 d.innerHTML='<header class="section-head"><h2>حدد منطقة كل أسرة</h2><button type="button" class="btn ghost small" data-x>إغلاق</button></header><p class="subtle">العنوان مكتوب تحت الاسم عشان يساعدك. اختار المنطقة واضغط «حفظ» مرة واحدة في الآخر.</p><div class="rq-list">'+list.map(f=>'<label class="rq-row"><span><strong>'+esc(f.data.name)+'</strong><small>'+esc(f.data.address||'العنوان مش مكتوب')+'</small></span><select data-id="'+esc(f.id)+'">'+opts+'</select></label>').join('')+'</div><footer class="rq-foot"><span class="rq-count">مفيش تغيير</span><button type="button" class="btn" data-save disabled>حفظ</button></footer>';
 document.body.append(d);d.showModal();
 const count=d.querySelector('.rq-count'),save=d.querySelector('[data-save]');
 const chosen=()=>[...d.querySelectorAll('select')].filter(s=>s.value);
 d.addEventListener('change',()=>{const n=chosen().length;count.textContent=n?'هيتحفظ '+countWord(n,'أسرة واحدة','أسرتين','أسر','أسرة'):'مفيش تغيير';save.disabled=!n});
 d.querySelector('[data-x]').onclick=()=>d.close();d.onclose=()=>d.remove();
 save.onclick=async()=>{save.disabled=true;let ok=0;
  for(const sel of chosen()){const row=a.byId(sel.dataset.id);if(!row)continue;save.textContent='بيحفظ '+num(ok+1)+'…';
   try{await a.save('family',{...row.data,region:sel.value},row);ok++}catch(e){a.notify('وقف الحفظ عند «'+row.data.name+'». جرّب تاني.');break}}
  d.close();a.notify('اتحددت منطقة '+countWord(ok,'أسرة واحدة','أسرتين','أسر','أسرة')+'.');await a.refresh();
 };
}

function afterRender(page){
 const main=document.querySelector('main.main');if(!main||!app())return;
 if(page==='home'){const day=main.querySelector('.dashboard-overview');if(day&&!main.querySelector('.attention'))day.insertAdjacentHTML('afterend',attention())}
 if(page==='families'&&app().canFamilies&&app().canFamilies()&&!main.querySelector('.region-nudge')){
  const miss=noRegion().length,stats=main.querySelector('.db-sheet')||main.querySelector('.stats');
  if(miss&&stats)stats.insertAdjacentHTML(stats.matches('.db-sheet')?'afterbegin':'afterend','<button type="button" class="region-nudge" data-att="regions"><span aria-hidden="true">📍</span><span><strong>'+esc(countWord(miss,'أسرة من غير منطقة','أسرتين من غير منطقة','أسر من غير منطقة','أسرة من غير منطقة'))+'</strong><small>اضغط هنا وحددهم كلهم من شاشة واحدة</small></span></button>');
 }
}
document.addEventListener('click',async e=>{
 if(e.target.closest('[data-avatar-change]')){e.preventDefault();if(!window.qiyamChangeAvatar){const m=await import('./team-chat.js');m.installChat(app())}window.qiyamChangeAvatar&&window.qiyamChangeAvatar();return}
 const b=e.target.closest('[data-att]');if(!b)return;const go=b.dataset.att;
 if(go==='regions'){regionDialog();return}
 if(go.startsWith('nav:'))document.querySelector('aside nav [data-key="'+go.slice(4)+'"]')?.click();
 if(go==='nav:families'&&b.classList.contains('stale')){const sort=document.querySelector('#family-sort');if(sort){sort.value='visit';sort.dispatchEvent(new Event('change',{bubbles:true}))}}
});
window.qiyamAfterRender=afterRender;
