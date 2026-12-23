// أدوات سريعة: «محتاج انتباهك» في الرئيسية + تحديد مناطق الأسر بسرعة.
const app=()=>window.qiyamApp;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const num=n=>new Intl.NumberFormat('ar-EG').format(n);
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo'}).format(new Date());
const daysAgo=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo'}).format(new Date(Date.now()-d*864e5));
function countWord(n,one,two,few,many){return n===1?one:n===2?two:num(n)+' '+(n<=10?few:many)}


function attention(){
 const a=app(),v=a.viewer()||{},admin=v.role==='admin',items=[];
 const pages=a.pages?a.pages():[];
 const me=a.records('volunteer').find(r=>r.data.email===v.email);
 const late=a.records('update').filter(r=>r.data.task&&r.data.state!=='done'&&r.data.due&&r.data.due<today()&&(admin||a.can('updates')||me&&r.data.recipient===me.id));
 if(late.length)items.push(['late','⏰',countWord(late.length,'مهمة متأخرة','مهمتين متأخرين','مهام متأخرة','مهمة متأخرة'),'عدّى ميعاد تسليمها','nav:updates']);
 if(pages.includes('families')&&a.canFamilies&&a.canFamilies()){
  const old=daysAgo(60),recent=new Set(a.records('followup').filter(x=>(x.data.date||'')>=old).map(x=>x.data.family));
  const stale=a.records('family').filter(f=>!f.data.archived&&!recent.has(f.id));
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


function afterRender(page){
 const main=document.querySelector('main.main');if(!main||!app())return;
 if(page==='home'){const day=main.querySelector('.dashboard-overview');if(day&&!main.querySelector('.attention'))day.insertAdjacentHTML('beforebegin',attention())}
}
document.addEventListener('click',async e=>{
 if(e.target.closest('[data-avatar-change]')){e.preventDefault();if(!window.qiyamChangeAvatar){const m=await import('./team-chat.js');m.installChat(app())}window.qiyamChangeAvatar&&window.qiyamChangeAvatar();return}
 const b=e.target.closest('[data-att]');if(!b)return;const go=b.dataset.att;
 if(go.startsWith('nav:'))document.querySelector('aside nav [data-key="'+go.slice(4)+'"]')?.click();
});
window.qiyamAfterRender=afterRender;
