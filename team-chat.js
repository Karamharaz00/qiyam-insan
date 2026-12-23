// شات الفريق: نص + استيكرات + فويس + صور. خفيف: بيرسم الرسائل الجديدة بس، والملفات بتتحمّل لما تتفتح.
import {setupReactions,hydrateReactions,reactionBar,messageMenu,showReactions,chatPeople} from './chat-reactions.js';
import {callHeader,installCalls,bindCalls,pickCall,isCalling,refreshCalls} from './team-calls.js';
// Volunteers see names only: the sender's email is never requested from the server.
const CHAT_COLUMNS='id,sender,sender_name,sender_avatar,kind,body,media,duration,reply_to,created_at,deleted_at,mentions';
const STICKERS=[
 ['🤲','جزاك الله خيرًا'],['👍','تمام'],['❤️','ربنا يكرمك'],['🙏','شكرًا'],
 ['🚗','في الطريق'],['📍','وصلت'],['✅','خلصت'],['📦','الشنط جاهزة'],
 ['💪','يلا بينا'],['🤝','معاك'],['⏰','هتأخر شوية'],['🎉','مبروك'],
 ['😂','هههه'],['🤔','ممم'],['☕','استراحة'],['🌙','رمضان كريم'],
 ['🎉','احتفال','move'],['💪','همة الفريق','move'],['📦','الشُنط جاهزة','move'],['💛','شكرًا يا فريق','move'],
 ['👏','برافو','sound',[523,659,784]],['✅','تم','sound',[659,880]],['🔔','تنبيه','sound',[740,587,740]]
];
const PAGE=50,MAX_VOICE=180;
let app,state={list:[],ids:new Set(),oldest:null,done:false,loaded:false,loading:null,reply:null,draft:'',unread:0},root=null,media=new Map(),rec=null,poll=0;
const $=(sel,el=root)=>el&&el.querySelector(sel);
const esc=x=>app.clean(x);
const me=()=>{const s=app.session&&app.session();return app.demo?(app.viewer()||{}).email:s&&s.user&&s.user.id};
const myEmail=()=>((app.viewer()||{}).email||'').toLowerCase();
const isMine=msg=>app.demo?msg.sender_email===myEmail():msg.sender===me();
const chatDraftKey=()=> 'qiyam-chat-draft:'+myEmail();
const saveChatDraft=value=>{state.draft=value;try{if(value)localStorage.setItem(chatDraftKey(),value);else localStorage.removeItem(chatDraftKey())}catch{}};
const readKey=()=>'qiyam-chat-read:'+myEmail();
const lastRead=()=>localStorage.getItem(readKey())||'';
const markRead=()=>{const last=state.list[state.list.length-1];if(last)localStorage.setItem(readKey(),last.created_at);state.unread=0;badge()};
const onChat=()=>!!document.querySelector('#chat-root')&&!document.hidden;
const uuid=()=>crypto.randomUUID();

// ---------- data ----------
const demoKey='qiyam-demo-chat';
const demoAll=()=>{try{return JSON.parse(localStorage.getItem(demoKey)||'[]')}catch{return[]}};
function demoSave(list){try{localStorage.setItem(demoKey,JSON.stringify(list.slice(-300)))}catch{app.notify('مساحة التخزين التجريبية امتلت.')}}
async function fetchPage(before){
 if(app.demo){const all=demoAll().filter(m=>!before||m.created_at<before);return all.slice(-PAGE).reverse()}
 return await app.request('/rest/v1/chat_messages?select='+CHAT_COLUMNS+'&order=created_at.desc&limit='+PAGE+(before?'&created_at=lt.'+encodeURIComponent(before):''))||[];
}
async function fetchSince(after){
 if(app.demo)return demoAll().filter(m=>m.created_at>after);
 return await app.request('/rest/v1/chat_messages?select='+CHAT_COLUMNS+'&order=created_at.asc&limit=100&created_at=gt.'+encodeURIComponent(after))||[];
}
async function insert(row){
 if(app.demo){const v=app.viewer()||{},vol=app.records('volunteer').find(x=>x.data.email===v.email);
  const full={...row,sender:v.email,sender_email:v.email,sender_name:vol?vol.data.name:String(v.email||'').split('@')[0],sender_avatar:(app.demoAvatars()[v.email])||null,created_at:new Date().toISOString(),deleted_at:null};
  demoSave([...demoAll(),full]);return full}
 const out=await app.request('/rest/v1/chat_messages',{method:'POST',body:row,headers:{Prefer:'return=representation'}});
 return out&&out[0];
}
async function hide(id){
 if(app.demo){demoSave(demoAll().map(m=>m.id===id?{...m,deleted_at:new Date().toISOString(),body:null,media:null}:m));return}
 await app.request('/rest/v1/chat_messages?id=eq.'+id,{method:'PATCH',body:{deleted_at:new Date().toISOString()}});
}
async function upload(bucket,blob,ext){
 if(app.demo)return await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(blob)});
 const path=me()+'/'+uuid()+'.'+ext;
 await app.request('/storage/v1/object/'+bucket+'/'+path,{method:'POST',body:blob,headers:{'cache-control':'31536000'}});
 return path;
}
async function mediaUrl(path){
 if(!path)return'';
 if(path.startsWith('data:'))return path;
 if(media.has(path))return media.get(path);
 const p=app.request('/storage/v1/object/authenticated/chat/'+path).then(b=>URL.createObjectURL(b));
 media.set(path,p);p.catch(()=>media.delete(path));
 return p;
}

// ---------- state ----------
function add(msgs,{fresh=false}={}){
 let added=[];
 for(const m of msgs){
  if(state.ids.has(m.id)){const i=state.list.findIndex(x=>x.id===m.id);if(i>=0){state.list[i]={...state.list[i],...m,pending:false,failed:false};repaint(state.list[i])}continue}
  state.ids.add(m.id);state.list.push(m);added.push(m);
 }
 state.list.sort((a,b)=>a.created_at<b.created_at?-1:1);
 return added;
}
async function loadFirst(){
 if(state.loaded)return;
 if(state.loading)return state.loading;
 state.loading=(async()=>{
  const owner=me(),page=await fetchPage();if(owner!==me())return;add(page.reverse());
  state.oldest=state.list[0]?.created_at||null;state.done=page.length<PAGE;state.loaded=true;
 })().finally(()=>{state.loading=null});
 return state.loading;
}
async function loadOlder(){
 if(state.done||!state.oldest||state.busyOlder)return;
 state.busyOlder=true;
 try{const list=$('.chat-list'),h=list.scrollHeight;
  const owner=me(),page=await fetchPage(state.oldest);if(owner!==me()||!list.isConnected)return;state.done=page.length<PAGE;add(page.reverse());state.oldest=state.list[0]?.created_at||state.oldest;
  paintAll();list.scrollTop=list.scrollHeight-h;
 }catch(e){app.notify('مقدرناش نجيب الرسائل القديمة. جرّب تاني.')}finally{state.busyOlder=false}
}
async function catchUp(){
 const owner=me(),last=state.list.filter(m=>!m.pending).pop();
 if(!state.loaded){await loadFirst();return true}
 if(!last){
  const page=await fetchPage();if(owner!==me())return false;const added=add(page.reverse());
  if(added.length)onNew(added);
  return !!added.length;
 }
 const rows=await fetchSince(last.created_at);if(owner!==me())return false;const added=add(rows);
 if(added.length)onNew(added);
 return added.length>0;
}

// ---------- unread badge ----------
async function countUnread(){
 if(onChat())return;
 const since=lastRead();
 if(!since){localStorage.setItem(readKey(),new Date().toISOString());return}
 try{const rows=(await fetchSince(since)).filter(m=>!isMine(m)&&!m.deleted_at);state.unread=rows.length;badge()}catch{}
}
function badge(){
 for(const btn of document.querySelectorAll('[data-action=nav][data-key=chat]')){
  let b=btn.querySelector('.chat-badge');
  if(!state.unread){b&&b.remove();continue}
  if(!b){b=document.createElement('b');b.className='chat-badge';btn.append(b)}
  b.textContent=state.unread>99?'+99':new Intl.NumberFormat('ar-EG').format(state.unread);
  btn.setAttribute('aria-label','الشات، '+b.textContent+' رسالة جديدة');
 }
}

// ---------- rendering ----------
const timeFmt=new Intl.DateTimeFormat('ar-EG',{hour:'numeric',minute:'2-digit',timeZone:'Africa/Cairo'});
const dayKey=iso=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo'}).format(new Date(iso));
function dayLabel(key){
 const today=dayKey(new Date().toISOString()),y=dayKey(new Date(Date.now()-864e5).toISOString());
 if(key===today)return'النهارده';if(key===y)return'امبارح';
 return new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(key+'T00:00:00Z'));
}
const hue=name=>[...String(name||'')].reduce((a,c)=>a+c.charCodeAt(0),0)%360;
function face(m){
 const src=m.sender_avatar&&window.qiyamAvatarUrl?window.qiyamAvatarUrl(m.sender_avatar):'';
 return src?'<img class="face" src="'+esc(src)+'" alt="" width="30" height="30" loading="lazy" decoding="async">':'<span class="face" aria-hidden="true" style="--h:'+hue(m.sender_name)+'">'+esc([...String(m.sender_name||'؟')][0])+'</span>';
}
function linkify(text){
 return esc(text).replace(/(https?:\/\/[^\s<]+[^\s<.,:;"')\]])/g,'<a href="$1" target="_blank" rel="noopener noreferrer" dir="ltr">$1</a>').replace(/\n/g,'<br>');
}
const secs=n=>{n=Math.max(0,Math.round(n||0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
function richText(m){
 const names=[...new Set((m.mentions||[]).map(p=>'@'+p.name))].sort((a,b)=>b.length-a.length);
 if(!names.length)return linkify(m.body);
 let rest=m.body||'',out='';
 while(rest){
   const next=names.map(name=>({name,index:rest.indexOf(name)})).filter(x=>x.index>=0).sort((a,b)=>a.index-b.index)[0];
   if(!next)break;
   out+=linkify(rest.slice(0,next.index))+'<mark class="chat-tag">'+esc(next.name)+'</mark>';
   rest=rest.slice(next.index+next.name.length);
 }
 return out+linkify(rest);
}
function quote(m){
 if(!m.reply_to||m.deleted_at)return '';
 const q=state.list.find(x=>x.id===m.reply_to);
 if(!q)return '<button type="button" class="chat-quote" data-jump="'+esc(m.reply_to)+'">↩ عرض الرسالة الأصلية</button>';
 const what=q.deleted_at?'رسالة اتمسحت':q.kind==='voice'?'🎤 فويس':q.kind==='image'?'📷 صورة':q.kind==='sticker'?(STICKERS[+q.body]||['💬'])[0]+' استيكر':q.body;
 return'<button type="button" class="chat-quote" data-jump="'+esc(q.id)+'" style="--h:'+hue(q.sender_name)+'"><b>'+esc(q.sender_name)+'</b><span>'+esc(String(what||'').slice(0,120))+'</span></button>';
}
function content(m){
 if(m.deleted_at)return'<p class="chat-gone">الرسالة دي اتمسحت</p>';
 if(m.kind==='sticker'){
  const s=STICKERS[+m.body]||['💬',''];
  return '<div class="sticker '+(s[2]==='move'?'sticker-moving':'')+'"><span class="sticker-emoji" aria-hidden="true">'+s[0]+'</span><span class="sticker-text">'+esc(s[1])+'</span>'+(s[2]==='sound'?'<button type="button" class="btn secondary small sticker-sound" data-sticker-sound="'+esc(m.body)+'">تشغيل الصوت</button>':'')+'</div>';
 }
 if(m.kind==='voice')return'<div class="voice" data-media="'+esc(m.media)+'"><button type="button" class="voice-play" aria-label="شغّل الفويس"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path class="i-play" d="M8 5v14l11-7z" fill="currentColor"/><path class="i-pause" d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg></button><div class="voice-track"><span class="voice-fill"></span></div><span class="voice-time">'+secs(m.duration)+'</span></div>';
 if(m.kind==='image')return'<button type="button" class="chat-photo '+(m.body==='[qiyam-sticker]'?'sticker-photo':'')+'" data-media="'+esc(m.media)+'" aria-label="افتح الصورة"><span class="chat-photo-wait"></span></button>'+(m.body&&m.body!=='[qiyam-sticker]'?'<p class="chat-text">'+richText(m)+'</p>':'');
 return'<p class="chat-text">'+richText(m)+'</p>';
}
function bubble(m,prev){
 const mine=isMine(m),first=!prev||prev.sender!==m.sender||dayKey(prev.created_at)!==dayKey(m.created_at)||(new Date(m.created_at)-new Date(prev.created_at))>6e5;
 const cls='msg '+(m.mentions?.some(tag=>tag.id===me())?'tagged ':'')+(mine?'mine':'theirs')+(first?' first':'')+(m.kind==='sticker'&&!m.deleted_at?' is-sticker':'')+(m.pending?' pending':'')+(m.failed?' failed':'');
 const tick=mine?(m.failed?'<button type="button" class="retry" aria-label="إعادة الإرسال">!</button>':m.pending?'<i class="clock" aria-label="بيتبعت"></i>':'<i class="sent" aria-label="اتبعتت">✓</i>'):'';
 return'<div class="'+cls+'" data-id="'+esc(m.id)+'">'+(!mine?(first?face(m):'<span class="face-gap"></span>'):'')+'<div class="bubble">'+(!mine&&first?'<b class="who" style="--h:'+hue(m.sender_name)+'">'+esc(m.sender_name)+'</b>':'')+quote(m)+(m.mentions?.some(tag=>tag.id===me())?'<b class="tag-note">منشن ليك</b>':'')+content(m)+'<span class="meta">'+(!m.deleted_at&&!m.pending&&!m.failed?'<button type="button" class="direct-reply" aria-label="رد على الرسالة">↩ رد</button>':'')+timeFmt.format(new Date(m.created_at))+tick+'</span>'+reactionBar(m)+'</div>'+(!m.pending&&!m.failed&&!m.deleted_at?'<button type="button" class="qi-react" aria-label="تفاعل أو رد"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="13" r="8.5"/><path d="M8 15q3 4 6 0M8 11h.1m5.8 0h.1M19 2v6m-3-3h6"/></svg></button>':'')+'</div>';
}
function listHtml(){
 let out='',prevDay='',prev=null;
 if(!state.done&&state.list.length)out+='<button type="button" class="chat-older">رسايل أقدم</button>';
 for(const m of state.list){const d=dayKey(m.created_at);if(d!==prevDay){out+='<div class="chat-day"><span>'+esc(dayLabel(d))+'</span></div>';prevDay=d;prev=null}out+=bubble(m,prev);prev=m}
 return out||'<div class="chat-empty"><span aria-hidden="true">👋</span><strong>ابدأ الكلام مع الفريق</strong><p>اكتب رسالة، أو ابعت استيكر أو فويس.</p></div>';
}
function paintAll(){const list=$('.chat-list');if(!list)return;list.innerHTML=listHtml();hydrate(list);hydrateReactions()}
function repaint(m){
 const el=root&&root.querySelector('.msg[data-id="'+CSS.escape(m.id)+'"]');if(!el)return;
 const i=state.list.indexOf(m);const tmp=document.createElement('div');tmp.innerHTML=bubble(m,state.list[i-1]);
 const fresh=tmp.firstElementChild;el.replaceWith(fresh);hydrate(fresh);
}
function appendNew(msgs){
 const list=$('.chat-list');if(!list)return;
 const near=list.scrollHeight-list.scrollTop-list.clientHeight<160;
 if(list.querySelector('.chat-empty')){paintAll()}else for(const m of msgs){
  const i=state.list.indexOf(m),prev=state.list[i-1];
  if(i!==state.list.length-1){paintAll();break}
  if(!prev||dayKey(prev.created_at)!==dayKey(m.created_at))list.insertAdjacentHTML('beforeend','<div class="chat-day"><span>'+esc(dayLabel(dayKey(m.created_at)))+'</span></div>');
  list.insertAdjacentHTML('beforeend',bubble(m,prev&&dayKey(prev.created_at)===dayKey(m.created_at)?prev:null));hydrate(list.lastElementChild);
 }
 const mine=msgs.some(isMine);
 if(near||mine)scrollEnd(true);else showJump();
}
function scrollEnd(smooth){const list=$('.chat-list');if(!list)return;list.scrollTo({top:list.scrollHeight,behavior:smooth&&!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'auto'});$('.chat-jump')?.setAttribute('hidden','')}
function showJump(){$('.chat-jump')?.removeAttribute('hidden')}
let io=null;
function hydrate(scope){
 if(!scope)return;
 io=io||new IntersectionObserver(entries=>{for(const e of entries){if(!e.isIntersecting)continue;io.unobserve(e.target);loadPhoto(e.target)}},{root:$('.chat-list'),rootMargin:'300px'});
 for(const el of scope.querySelectorAll?scope.querySelectorAll('.chat-photo[data-media]'):[])io.observe(el);
 if(scope.matches&&scope.matches('.msg'))for(const el of scope.querySelectorAll('.chat-photo[data-media]'))io.observe(el);
}
async function loadPhoto(btn){
 try{const url=await mediaUrl(btn.dataset.media);btn.innerHTML='<img src="'+esc(url)+'" alt="صورة من الشات" decoding="async">'}catch{btn.innerHTML='<span class="chat-photo-wait">الصورة مش متاحة</span>'}
}

// ---------- page ----------
function shell(){
 const team=app.records('volunteer').length;
 return'<section class="chat" aria-label="شات الفريق">'+
 '<header class="chat-head"><div class="chat-title"><button type="button" class="chat-logo" data-avatar-change aria-label="تغيير صورتك" title="تغيير صورتك">'+app.face(app.records('volunteer').find(v=>v.data.email===myEmail())?.id,app.viewer()?.email||'ق')+'</button><div><h1>شات الفريق</h1><small>'+(team?team.toLocaleString('ar-EG')+' متطوع':'فريق قيم إنسان')+'</small></div></div>'+callHeader()+'</header><div class="qi-invites"></div>'+
 '<div class="chat-list" role="log" aria-live="polite" aria-relevant="additions"></div>'+
 '<button type="button" class="chat-jump" hidden aria-label="انزل لآخر رسالة">↓</button>'+
 '<div class="mention-results" hidden aria-label="اختيار عضو"></div><div class="chat-reply" hidden></div>'+
 '<div class="sticker-tray" hidden aria-label="الاستيكرات">'+[["عادية",undefined],["متحركة","move"],["صوتية","sound"]].map(([title,kind])=>'<section class="sticker-pack"><strong>'+title+'</strong><div>'+STICKERS.map((s,i)=>s[2]===kind?'<button type="button" class="sticker-pick" data-sticker="'+i+'" aria-label="'+esc(s[1])+'"><span>'+s[0]+'</span><small>'+esc(s[1])+'</small></button>':'').join('')+'</div></section>').join('')+'<label class="btn secondary small sticker-import">+ استيكر من الجهاز<input type="file" accept="image/webp,image/png,image/jpeg" hidden></label></div>'+
 '<form class="chat-compose" autocomplete="off">'+
  '<button type="button" class="c-btn c-sticker" aria-label="استيكرات" aria-expanded="false"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1.8 2 5.2 2 7 0M9 9.5h.01M15 9.5h.01"/></svg></button>'+
  '<button type="button" class="c-btn mention-start" aria-label="منشن لعضو" title="منشن">@</button>'+
  '<label class="c-field"><span class="sr">رسالتك</span><textarea name="text" rows="1" maxlength="4000" placeholder="اكتب رسالة" enterkeyhint="send"></textarea></label>'+
  '<label class="c-btn c-photo" aria-label="ابعت صورة"><input type="file" accept="image/*" hidden><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></label>'+
  '<button type="submit" class="c-send" aria-label="ابعت"><svg class="i-mic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/></svg><svg class="i-send" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M20 12L4 4l2.5 8L4 20z" fill="currentColor" transform="rotate(180 12 12)"/></svg></button>'+
 '</form>'+
 '<div class="chat-rec" hidden><button type="button" class="rec-cancel" aria-label="إلغاء التسجيل"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/></svg></button><span class="rec-dot" aria-hidden="true"></span><span class="rec-time">0:00</span><span class="rec-hint">بيسجّل…</span><button type="button" class="rec-send" aria-label="ابعت الفويس"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M20 12L4 4l2.5 8L4 20z" fill="currentColor" transform="rotate(180 12 12)"/></svg></button></div>'+
 '</section>';
}
async function mount(){
 badge();
 const host=document.querySelector('#chat-root');
 if(!host){root=null;return}
 if(root===host&&host.querySelector('.chat'))return;
 root=host;host.innerHTML=shell();document.documentElement.classList.add('in-chat');
 bind();fit();bindCalls(root);
 const ta=$('textarea');ta.value=localStorage.getItem(chatDraftKey())||'';saveChatDraft(ta.value);grow(ta);sync();
 if(!state.loaded){$('.chat-list').innerHTML='<div class="chat-loading" aria-label="بيحمّل">'+'<i></i>'.repeat(4)+'</div>';try{await loadFirst()}catch(e){if(host!==root||!host.isConnected)return;$('.chat-list').innerHTML='<div class="chat-empty"><strong>مقدرناش نحمّل الشات</strong><p>اتأكد من النت وجرّب تاني.</p><button type="button" class="btn small chat-again">جرّب تاني</button></div>';return}}
 else catchUp().catch(()=>{});
 if(host!==root||!host.isConnected)return;
 paintAll();scrollEnd(false);markRead();startPoll();
}
function fit(){
 const chat=$('.chat');if(!chat)return;
 const vv=window.visualViewport,h=vv?vv.height:innerHeight;
 const dock=document.querySelector('aside nav');const dr=dock&&getComputedStyle(dock).position==='fixed'?dock.getBoundingClientRect():null;
 const bottom=dr&&dr.top>h/2?h-dr.top:0;
 const top=Math.max(0,root.getBoundingClientRect().top);
 chat.style.height=Math.max(320,h-top-bottom-10)+'px';
}
addEventListener('resize',()=>{if(root)fit()});window.visualViewport&&visualViewport.addEventListener('resize',()=>{if(root){fit();const l=$('.chat-list');l&&l.scrollHeight-l.scrollTop-l.clientHeight<200&&scrollEnd(false)}});
function leaveCheck(){if(!document.querySelector('#chat-root')){document.documentElement.classList.remove('in-chat');root=null;stopPoll()}}
function startPoll(){stopPoll();poll=setInterval(()=>{if(!document.querySelector('#chat-root')){leaveCheck();return}if(!document.hidden){hydrateReactions();catchUp().then(()=>markRead()).catch(()=>{})}},app.demo?4000:25000)}
function stopPoll(){clearInterval(poll);poll=0}
function grow(ta){ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight,140)+'px'}
function sync(){const form=$('.chat-compose');if(!form)return;form.classList.toggle('has-text',!!form.text.value.trim())}

function setupMentions(ta){
 const panel=$('.mention-results'),picked=new Map();
 let seq=0;
 function close(){seq++;panel.hidden=true;panel.replaceChildren()}
 const clean=s=>s.toLowerCase().replace(/[أإآ]/g,'ا').replace(/[\u064b-\u065f]/g,'');
 async function suggest(){
   const end=ta.selectionStart,before=ta.value.slice(0,end);
   const match=before.match(/(?:^|\s)@([^@\n]{0,50})$/);
   if(!match||ta.selectionEnd!==end){close();return}
   const query=match[1],start=end-query.length-1;
   if([...picked.values()].some(p=>query.startsWith(p.name+' '))){close();return}
   const token=++seq;panel.hidden=false;panel.textContent='جاري تحميل الأسماء…';
   try{
     const people=await chatPeople();
     if(token!==seq||!ta.isConnected)return;
     const matches=people.filter(p=>clean(p.name).includes(clean(query))).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
     panel.replaceChildren();
     for(const person of matches){
       const b=document.createElement('button');b.type='button';b.textContent=person.name;
       b.onmousedown=e=>e.preventDefault();
       b.onclick=()=>{
         if(!picked.has(person.id)&&picked.size>=12){app.notify('الحد ١٢ منشن في الرسالة.');return}
         if(ta.value.length-(end-start)+person.name.length+2>ta.maxLength){app.notify('الرسالة طويلة.');return}
         picked.set(person.id,person);
         ta.setRangeText('@'+person.name+' ',start,end,'end');ta.focus();ta.dispatchEvent(new Event('input',{bubbles:true}));close();
       };
       panel.append(b);
     }
     if(!matches.length)panel.textContent='مفيش اسم مطابق.';
   }catch{if(seq===token)panel.textContent='تعذّر تحميل الأسماء.'}
 }
 $('.mention-start').onclick=()=>{
   if(!panel.hidden){close();ta.focus();return}
   const space=ta.selectionStart&&!/\s$/.test(ta.value.slice(0,ta.selectionStart));
   ta.setRangeText(space?' @':'@',ta.selectionStart,ta.selectionEnd,'end');ta.focus();ta.dispatchEvent(new Event('input',{bubbles:true}));
 };
 ta.addEventListener('input',suggest);
 ta.addEventListener('click',suggest);
 ta.addEventListener('keydown',e=>{
   if(panel.hidden)return;
   if(e.key==='Escape'){e.preventDefault();close()}
   if(e.key==='ArrowDown'){e.preventDefault();panel.querySelector('button')?.focus()}
   if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey&&panel.querySelector('button')){
     e.preventDefault();e.stopImmediatePropagation();panel.querySelector('button').click();
   }
 });
 panel.onkeydown=e=>{
   if(e.key==='Escape'){close();ta.focus()}
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();(e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling)?.focus()}
 };
 ta.addEventListener('blur',()=>setTimeout(()=>{if(!panel.contains(document.activeElement)&&document.activeElement!==ta)close()},160));
 return text=>{close();const tags=[...picked.values()].filter(p=>text.includes('@'+p.name));picked.clear();return tags};
}
function replyNow(el){
 const msg=state.list.find(m=>m.id===el?.dataset.id);
 if(!msg||msg.deleted_at||msg.failed||msg.pending)return;
 state.reply=msg.id;paintReply();
}
async function jumpTo(id){
 const owner=me(),host=root;
 let el;
 for(let i=0;i<=4;i++){
   el=host.querySelector('.msg[data-id="'+CSS.escape(id)+'"]');
   if(el||state.done||state.busyOlder||i===4)break;
   await loadOlder();
   if(owner!==me()||host!==root)return;
 }
 if(el){el.scrollIntoView({block:'center'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1500);return}
 try{
   const message=app.demo?demoAll().find(m=>m.id===id):(await app.request('/rest/v1/chat_messages?select='+CHAT_COLUMNS+'&id=eq.'+encodeURIComponent(id)))[0];
   if(owner!==me()||host!==root)return;
   if(!message||message.deleted_at){app.notify('الرسالة الأصلية مش متاحة.');return}
   const d=document.createElement('dialog');d.className='qi-picker original-message';
   d.innerHTML='<header><strong>'+esc(message.sender_name)+'</strong><button aria-label="إغلاق">✕</button></header>'+content(message);
   d.querySelector('header button').onclick=()=>d.close();
   d.onclose=()=>d.remove();document.body.append(d);d.showModal();
   const photo=d.querySelector('.chat-photo');if(photo){loadPhoto(photo);photo.onclick=()=>{const img=photo.querySelector('img');if(img)openPhoto(img.src)}}
   const voice=d.querySelector('.voice-play');if(voice)voice.onclick=()=>playVoice(voice.closest('.voice'));
 }catch{app.notify('تعذّر تحميل الرسالة الأصلية.')}
}
function bind(){
 const form=$('.chat-compose'),ta=form.text,list=$('.chat-list');
 const takeMentions=setupMentions(ta);
 ta.addEventListener('input',()=>{state.draft=ta.value;grow(ta);sync()});
 let swipe=null;
 list.addEventListener('touchstart',event=>{
   const msg=event.target.closest('.msg'),t=event.touches[0];
   swipe=event.touches.length===1&&msg&&!event.target.closest('button,a')?{msg,x:t.clientX,y:t.clientY}:null;
 },{passive:true});
 list.addEventListener('touchend',event=>{
   const t=event.changedTouches[0];
   if(swipe&&Math.abs(t.clientX-swipe.x)>65&&Math.abs(t.clientY-swipe.y)<35)replyNow(swipe.msg);
   swipe=null;
 },{passive:true});
 ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(hover:hover)').matches){e.preventDefault();form.requestSubmit()}});
 form.addEventListener('submit',e=>{e.preventDefault();const text=ta.value.trim();if(!text){startRec();return}
  ta.value='';saveChatDraft('');grow(ta);sync();send({kind:'text',body:text,mentions:takeMentions(text)})});
 $('.c-sticker').onclick=()=>{const tray=$('.sticker-tray'),open=tray.hidden;tray.hidden=!open;$('.c-sticker').setAttribute('aria-expanded',String(open))};
 $('.sticker-tray').onclick=e=>{const b=e.target.closest('[data-sticker]');if(!b)return;$('.sticker-tray').hidden=true;$('.c-sticker').setAttribute('aria-expanded','false');send({kind:'sticker',body:b.dataset.sticker})};
 $('.sticker-import input').onchange=async e=>{
  const input=e.target,file=input.files[0];input.value='';if(!file)return;
  if(file.size>2*1024*1024){app.notify('اختار استيكر أصغر من ٢ ميجابايت.');return}
  if(!['image/webp','image/png','image/jpeg'].includes(file.type)){app.notify('اختار WebP أو PNG أو JPG.');return}
  try{const blob=file.type==='image/webp'?file:await shrink(file,512,.86);$('.sticker-tray').hidden=true;$('.c-sticker').setAttribute('aria-expanded','false');await send({kind:'image',body:'[qiyam-sticker]'},blob)}catch{app.notify('تعذّر تجهيز الاستيكر.')}
 };
 $('.c-photo input').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;
  try{const blob=await shrink(file,1600,.82);const caption=ta.value.trim();ta.value='';saveChatDraft('');grow(ta);sync();send({kind:'image',body:caption||null,mentions:takeMentions(caption)},blob)}catch{app.notify('الصورة دي مش مدعومة.')}};
 $('.chat-jump').onclick=()=>scrollEnd(true);
 list.addEventListener('scroll',()=>{if(list.scrollHeight-list.scrollTop-list.clientHeight<80){$('.chat-jump').hidden=true}if(list.scrollTop<60)loadOlder()},{passive:true});
 list.addEventListener('click',e=>{
  const quick=e.target.closest('.direct-reply');if(quick){replyNow(quick.closest('.msg'));return}
  const reaction=e.target.closest('[data-emoji]');if(reaction){showReactions(reaction.closest('.msg').dataset.id,reaction.dataset.emoji,new Map(state.list.map(m=>[m.sender,m.sender_name])));return}
  const picker=e.target.closest('.qi-react');if(picker){menu(picker.closest('.msg'));return}
  const older=e.target.closest('.chat-older');if(older){loadOlder();return}
  const again=e.target.closest('.chat-again');if(again){state.loaded=false;root=null;mount();return}
  const sound=e.target.closest('[data-sticker-sound]');if(sound){playStickerSound(Number(sound.dataset.stickerSound));return}
  const play=e.target.closest('.voice-play');if(play){playVoice(play.closest('.voice'));return}
  const photo=e.target.closest('.chat-photo img');if(photo){openPhoto(photo.src);return}
  const jump=e.target.closest('[data-jump]');if(jump){jumpTo(jump.dataset.jump);return}
  const retry=e.target.closest('.retry');if(retry){const m=state.list.find(x=>x.id===retry.closest('.msg').dataset.id);if(m)resend(m);return}
  const bub=e.target.closest('.bubble');if(bub&&!e.target.closest('a,button'))menu(bub.closest('.msg'));
 });
 list.addEventListener('contextmenu',e=>{const msg=e.target.closest('.msg');if(msg){e.preventDefault();menu(msg)}});
 $('.rec-cancel').onclick=()=>stopRec(false);
 $('.rec-send').onclick=()=>stopRec(true);
 $('.chat-reply').onclick=e=>{if(e.target.closest('.reply-x')){state.reply=null;paintReply()}};
}
function paintReply(){
 const box=$('.chat-reply');if(!box)return;const q=state.reply&&state.list.find(x=>x.id===state.reply);
 if(!q){box.hidden=true;box.innerHTML='';return}
 const what=q.kind==='voice'?'🎤 فويس':q.kind==='image'?'📷 صورة':q.kind==='sticker'?(STICKERS[+q.body]||['💬'])[0]+' استيكر':q.body;
 box.hidden=false;box.innerHTML='<div style="--h:'+hue(q.sender_name)+'"><b>رد على '+esc(q.sender_name)+'</b><span>'+esc(String(what||'').slice(0,100))+'</span></div><button type="button" class="reply-x" aria-label="إلغاء الرد">✕</button>';
 $('textarea').focus();
}
function menu(el){
 const m=state.list.find(x=>x.id===el.dataset.id);if(!m||m.deleted_at||m.pending)return;
 if(m.failed)return;
 messageMenu(m,isMine(m)||app.viewer()?.role==='admin',async act=>{
  if(act==='call'){pickCall(false,{id:m.sender,name:m.sender_name});return}
  if(act==='reply'){state.reply=m.id;paintReply()}
  if(act==='copy'){try{await navigator.clipboard.writeText(m.body);app.notify('اتنسخت.')}catch{}}
  if(act==='del'){if(!confirmDel())return;try{await hide(m.id);Object.assign(m,{deleted_at:new Date().toISOString(),body:null,media:null});repaint(m)}catch{app.notify('مقدرناش نمسح الرسالة.')}}
 });
}
function confirmDel(){return window.confirm('تمسح الرسالة دي عند الكل؟')}

// ---------- sending ----------
async function deliver(m){
 try{
  if(m.blob&&!m.media){const ext=m.kind==='voice'?m.ext:(m.blob.type==='image/webp'?'webp':'jpg');m.media=await upload('chat',m.blob,ext)}
  const row={id:m.id,kind:m.kind,body:m.body,media:m.media,duration:m.duration,reply_to:m.reply_to,mentions:app.demo?m.mentions:(m.mentions||[]).map(p=>p.id)};
  const saved=await insert(row);
  if(m.local&&saved&&saved.media)media.set(saved.media,Promise.resolve(m.local));
  Object.assign(m,saved||{},{pending:false,failed:false,blob:null});repaint(m);markRead();
 }catch(e){m.pending=false;m.failed=true;repaint(m);app.notify('الرسالة ما اتبعتتش. دوس على علامة ! عشان تبعتها تاني.')}
}
function resend(m){m.failed=false;m.pending=true;repaint(m);deliver(m)}
function shrink(file,max,q){
 return new Promise((ok,bad)=>{const img=new Image(),url=URL.createObjectURL(file);
  img.onload=()=>{const k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);
   c.toBlob(b=>b&&b.type==='image/webp'?ok(b):c.toBlob(j=>j?ok(j):bad(),'image/jpeg',q),'image/webp',q)};
  img.onerror=()=>{URL.revokeObjectURL(url);bad()};img.src=url});
}

// ---------- voice ----------
function pickMime(){
 if(typeof MediaRecorder==='undefined')return null;
 for(const [type,ext,ct] of [['audio/webm;codecs=opus','webm','audio/webm'],['audio/webm','webm','audio/webm'],['audio/mp4','m4a','audio/mp4'],['audio/ogg;codecs=opus','ogg','audio/ogg']])if(MediaRecorder.isTypeSupported(type))return{type,ext,ct};
 return null;
}
async function startRec(){
 if(rec)return;
 if(isCalling()){app.notify('اقفل المكالمة قبل تسجيل فويس.');return}
 const kind=pickMime();if(!kind||!navigator.mediaDevices){app.notify('الموبايل ده مش بيدعم تسجيل الفويس من المتصفح.');return}
 let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch{app.notify('محتاجين إذن المايك عشان نسجّل. فعّله من إعدادات المتصفح.');return}
 if(isCalling()||!onChat()){stream.getTracks().forEach(t=>t.stop());return}
 const r=new MediaRecorder(stream,{mimeType:kind.type,audioBitsPerSecond:32000}),chunks=[];
 rec={r,stream,chunks,kind,start:Date.now(),timer:0,send:false};
 r.ondataavailable=e=>e.data.size&&chunks.push(e.data);
 r.onstop=()=>{stream.getTracks().forEach(t=>t.stop());const cur=rec;rec=null;showRec(false);
  if(!cur.send)return;const dur=(Date.now()-cur.start)/1000;if(dur<0.8){app.notify('الفويس قصير قوي.');return}
  const blob=new Blob(cur.chunks,{type:cur.kind.ct});const m={kind:'voice',duration:Math.min(dur,MAX_VOICE)};send(m,blob).catch(()=>{});
 };
 r.start(250);showRec(true);navigator.vibrate&&navigator.vibrate(30);
 rec.timer=setInterval(()=>{const s=(Date.now()-rec.start)/1000;const t=$('.rec-time');if(t)t.textContent=secs(s);if(s>=MAX_VOICE)stopRec(true)},250);
}
function stopRec(sendIt){if(!rec)return;clearInterval(rec.timer);rec.send=sendIt;try{rec.r.stop()}catch{rec=null;showRec(false)}}
function showRec(on){const box=$('.chat-rec'),form=$('.chat-compose');if(!box)return;box.hidden=!on;form.hidden=on;if(on)$('.rec-time').textContent='0:00'}
async function send(fields,blob){
 if(fields.kind==='voice'&&blob)fields.ext=blob.type.includes('mp4')?'m4a':blob.type.includes('ogg')?'ogg':'webm';
 const m={id:uuid(),kind:fields.kind,mentions:fields.mentions||[],body:fields.body??null,media:null,duration:fields.duration??null,reply_to:state.reply,ext:fields.ext,sender:me(),sender_email:myEmail(),sender_name:'',created_at:new Date().toISOString(),pending:true,blob};
 state.reply=null;paintReply();
 if(blob)m.local=URL.createObjectURL(blob);
 add([m]);appendNew([m]);
 if(m.local&&m.kind==='image'){const el=root&&root.querySelector('.msg[data-id="'+m.id+'"] .chat-photo');if(el)el.innerHTML='<img src="'+m.local+'" alt="صورة من الشات">'}
 await deliver(m);
}
let stickerAudio;
function playStickerSound(index){return playChime(STICKERS[index]?.[3])}
async function playChime(tones,quiet=false){
 const AudioEngine=window.AudioContext||window.webkitAudioContext;
 if(!tones||!AudioEngine)return;
 try{
  stickerAudio??=new AudioEngine();
  await stickerAudio.resume();
  tones.forEach((frequency,i)=>{
   const node=stickerAudio.createOscillator(),gain=stickerAudio.createGain(),at=stickerAudio.currentTime+i*.14;
   node.frequency.value=frequency;gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.075,at+.02);gain.gain.exponentialRampToValueAtTime(.0001,at+.17);
   node.connect(gain).connect(stickerAudio.destination);node.start(at);node.stop(at+.18);
  });
 }catch{if(!quiet)app.notify('الصوت مش متاح دلوقتي.')}
}
let audio=null,playing=null;
async function playVoice(box){
 if(isCalling()){app.notify('خلّص المكالمة الأول عشان تسمع الرسالة.');return}
 if(!box)return;
 if(playing===box&&audio){if(audio.paused)audio.play();else audio.pause();return}
 if(audio){audio.pause();playing&&playing.classList.remove('on')}
 const m=state.list.find(x=>x.id===box.closest('.msg').dataset.id);
 box.classList.add('loading');
 try{
  const url=m&&m.local||await mediaUrl(box.dataset.media);
  if(isCalling())return;
  audio=new Audio(url);playing=box;
  const fill=box.querySelector('.voice-fill'),time=box.querySelector('.voice-time');
  audio.ontimeupdate=()=>{const d=isFinite(audio.duration)?audio.duration:(m&&m.duration)||1;fill.style.width=Math.min(100,100*audio.currentTime/d)+'%';time.textContent=secs(audio.currentTime)};
  audio.onplay=()=>box.classList.add('on');audio.onpause=()=>box.classList.remove('on');
  audio.onended=()=>{box.classList.remove('on');fill.style.width='0';time.textContent=secs(m&&m.duration)};
  await audio.play();
 }catch{app.notify('مقدرناش نشغّل الفويس ده.')}finally{box.classList.remove('loading')}
}
function openPhoto(src){
 const d=document.createElement('dialog');d.className='photo-view';d.innerHTML='<img src="'+esc(src)+'" alt="صورة من الشات"><button type="button" class="btn small" aria-label="إغلاق">إغلاق</button>';
 document.body.append(d);d.querySelector('button').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()};d.onclose=()=>d.remove();d.showModal();
}

// ---------- realtime ----------
function onNew(added){
 const others=added.filter(m=>!isMine(m)&&!m.deleted_at);
 if(root?.isConnected){appendNew(added);if(onChat()){markRead();return}}
 if(others.length){state.unread+=others.length;badge();const m=others[others.length-1];
  const what=m.kind==='voice'?'بعت فويس':m.kind==='image'?'بعت صورة':m.kind==='sticker'?'بعت استيكر':String(m.body||'').slice(0,60);
  app.notify(m.mentions?.some(tag=>tag.id===me())?m.sender_name+' عمل لك منشن في الشات':'💬 '+m.sender_name+': '+what)}
}
function realtime(e){
 const p=e.detail||{},row=p.new||p.record;if(!row||!row.id)return;
 if(p.eventType==='UPDATE'||p.type==='UPDATE'){const m=state.list.find(x=>x.id===row.id);if(m){Object.assign(m,row);repaint(m)}return}
 if(!state.loaded){if(!isMine(row)&&!onChat()){state.unread++;badge()}return}
 const added=add([row]);if(added.length)onNew(added);
}

// ---------- avatar ----------
async function changeAvatar(){
 const input=document.createElement('input');input.type='file';input.accept='image/*';
 input.onchange=async()=>{const file=input.files[0];if(!file)return;
  try{
   const blob=await square(file,320);
   if(app.demo){const url=await upload('avatars',blob,'webp');const all=app.demoAvatars();all[myEmail()]=url;localStorage.setItem('qiyam-demo-avatars',JSON.stringify(all));window.qiyamMyAvatar=url}
   else{const ext=blob.type==='image/webp'?'webp':'jpg';const path=await upload('avatars',blob,ext);
    await app.request('/rest/v1/profiles?on_conflict=user_id',{method:'POST',body:{avatar:path},headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});
    window.qiyamMyAvatar=path}
   app.notify('صورتك اتحدّثت، والكل هيشوفها.');
   const box=document.querySelector('#dialog');if(box&&box.open)box.close();
   document.querySelector('#chat-root')?.remove();root=null;await app.refresh();
  }catch(e){app.notify('مقدرناش نرفع الصورة. جرّب صورة تانية أصغر.')}
 };
 input.click();
}
function square(file,size){
 return new Promise((ok,bad)=>{const img=new Image(),url=URL.createObjectURL(file);
  img.onload=()=>{const s=Math.min(img.naturalWidth,img.naturalHeight),c=document.createElement('canvas');c.width=c.height=size;
   c.getContext('2d').drawImage(img,(img.naturalWidth-s)/2,(img.naturalHeight-s)/2,s,s,0,0,size,size);URL.revokeObjectURL(url);
   c.toBlob(b=>b&&b.type==='image/webp'?ok(b):c.toBlob(j=>j?ok(j):bad(),'image/jpeg',.85),'image/webp',.85)};
  img.onerror=()=>{URL.revokeObjectURL(url);bad()};img.src=url});
}
async function loadMyAvatar(){
 if(app.demo||window.qiyamMyAvatar)return;
 try{const rows=await app.request('/rest/v1/profiles?select=avatar&user_id=eq.'+me());if(rows&&rows[0]&&rows[0].avatar){window.qiyamMyAvatar=rows[0].avatar;const a=document.querySelector('.account .avatar');if(a)a.innerHTML='<img src="'+esc(window.qiyamAvatarUrl(rows[0].avatar))+'" alt="" width="40" height="40">'}}catch{}
}

let installed=false;
export function installChat(api){
 if(installed)return;installed=true;
 app=api;
 setupReactions(app,me);
 installCalls(app,me,()=>!!rec);
 window.addEventListener('qi-prepare-call',()=>audio?.pause());
 let account;
 window.addEventListener('qi-chat-exit',()=>{
   document.querySelector('.original-message')?.close();stopPoll();stopRec(false);account=null;root=null;media.clear();
   document.documentElement.classList.remove('in-chat');
   state={list:[],ids:new Set(),oldest:null,done:false,loaded:false,loading:null,reply:null,draft:'',unread:0};
 });
 window.qiyamChatMount=()=>{if(account!==me()){account=me();refreshCalls()}leaveCheck();mount()};
 window.addEventListener('qiyam-chat',realtime);
 window.addEventListener('qi-ring-tone',()=>playChime([523,659,784,659],true));
 window.qiyamChangeAvatar=changeAvatar;
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(onChat()){catchUp().then(()=>{if(onChat()){hydrateReactions();markRead()}}).catch(()=>{})}else countUnread()}});
 if(app.demo)window.addEventListener('storage',e=>{if(e.key===demoKey)catchUp().catch(()=>{})});
 countUnread();loadMyAvatar();
}
