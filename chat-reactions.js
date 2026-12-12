const options=['❤️','👍','😂','👏','🤲','😮','😢','🔥'];
const key='qiyam-demo-reactions';
const local=()=>JSON.parse(localStorage.getItem(key)||'[]');
const entries=new Map(),pending=new Set(),versions=new Map();
let app,me,activeMenu;
export function setupReactions(api,identity){
 app=api;me=identity;
 window.addEventListener('qi-reaction',e=>receive(e.detail));
 if(app.demo)window.addEventListener('storage',e=>{if(e.key===key)hydrateReactions()});
 window.addEventListener('qi-chat-exit',()=>{entries.clear();versions.clear();roster=null;activeMenu?.close()});
}
let roster,rosterTime=0;
export async function chatPeople(){
 const user=me();
 if(!user)return [];
 if(app.demo)return app.records('volunteer').filter(v=>v.data.email&&v.data.email!==user).map(v=>({id:v.data.email,name:v.data.name}));
 if(!roster||roster.user!==user||Date.now()-rosterTime>60000){
   rosterTime=Date.now();
   const request=app.request('/rest/v1/rpc/qiyam_call',{method:'POST',body:{p:{op:'roster'}},timeoutMs:10000});
   roster={user,request};
   request.catch(()=>{if(roster?.request===request)roster=null});
 }
 const members=await roster.request;
 return user===me()?members:[];
}
export async function showReactions(id,emoji,names){
 const users=entries.get(id);if(!users?.size)return;
 activeMenu?.close();
 const dialog=document.createElement('dialog');activeMenu=dialog;
 dialog.className='qi-picker who-reacted';dialog.setAttribute('aria-label','التفاعلات');
 dialog.innerHTML='<header><strong>التفاعلات</strong><button class="qi-icon" aria-label="إغلاق">✕</button></header><div class="who-rows"></div><button class="my-reaction"></button>';
 const list=dialog.querySelector('.who-rows'),change=dialog.querySelector('.my-reaction');
 const own=users.get(me());
 change.textContent=(own===emoji?'إزالة تفاعلي':own?'تغيير تفاعلي إلى':'تفاعل بـ')+' '+emoji;
 change.onclick=()=>{dialog.close();react(id,emoji)};
 dialog.querySelector('.qi-icon').onclick=()=>dialog.close();
 dialog.onclose=()=>{dialog.remove();if(activeMenu===dialog)activeMenu=null};
 document.body.append(dialog);dialog.showModal();
 function draw(){
   const rows=[...users].map(([uid,icon])=>({icon,name:uid===me()?'أنت':names.get(uid)||'عضو الفريق'}))
     .sort((a,b)=>Number(b.icon===emoji)-Number(a.icon===emoji)||a.name.localeCompare(b.name,'ar'));
   list.innerHTML=rows.map(r=>'<div><b>'+app.clean(r.name)+'</b><span>'+r.icon+'</span></div>').join('');
 }
 draw();
 try{for(const member of await chatPeople())names.set(member.id,member.name);if(dialog.open)draw()}catch{}
}
function receive(row){
 if(!row||!me())return;
 const id=row.message_id;
 if(!entries.has(id))entries.set(id,new Map());
 const set=entries.get(id);
 if(options.includes(row.emoji))set.set(row.user_id,row.emoji);
 else set.delete(row.user_id);
 versions.set(id,(versions.get(id)||0)+1);
 paint(id);
}
function paint(id){
 const box=document.querySelector('.msg[data-id="'+CSS.escape(id)+'"] .reaction-counts');
 if(!box)return;
 const list=box.closest('.chat-list'),bottom=list.scrollHeight-list.scrollTop-list.clientHeight<48;
 box.innerHTML=counts(id);
 if(bottom)list.scrollTop=list.scrollHeight;
}
function counts(id){
 const users=entries.get(id)||new Map(),mine=users.get(me());
 return options.map(emoji=>{
   const n=[...users.values()].filter(value=>value===emoji).length;
   return n?'<button type="button" title="عرض المتفاعلين" data-emoji="'+emoji+'" aria-pressed="'+(mine===emoji)+'">'+emoji+' <b>'+n.toLocaleString('ar-EG')+'</b></button>':'';
 }).join('');
}
export function reactionBar(m){
 return m.deleted_at||m.failed||m.pending?'':'<div class="reaction-counts">'+counts(m.id)+'</div>';
}
export async function hydrateReactions(){
 const owner=me();if(!owner)return;
 const ids=[...document.querySelectorAll('.msg[data-id] .reaction-counts')].map(n=>n.closest('.msg').dataset.id);
 for(let i=0;i<ids.length;i+=50){
   const page=ids.slice(i,i+50),before=new Map(page.map(id=>[id,versions.get(id)]));
   try{
    const rows=app.demo?local():await app.request('/rest/v1/chat_reactions?select=message_id,user_id,emoji&emoji=not.is.null&message_id=in.('+page.join(',')+')');
    if(owner!==me())return;
    for(const id of page){
     if(versions.get(id)!==before.get(id)||pending.has(id))continue;
     const set=new Map(rows.filter(r=>r.message_id===id&&options.includes(r.emoji)).map(r=>[r.user_id,r.emoji]));
     if(!set.size&&!entries.has(id))continue;
     if(JSON.stringify([...set])===JSON.stringify([...(entries.get(id)||[])]))continue;
     entries.set(id,set);paint(id);
    }
   }catch{return}
 }
}
export async function react(id,emoji){
 const user=me();if(!user||pending.has(id)||!options.includes(emoji))return;
 const old=entries.get(id)?.get(user)||null;
 const row={message_id:id,user_id:user,emoji:old===emoji?null:emoji};
 pending.add(id);receive(row);
 try{
  if(app.demo)localStorage.setItem(key,JSON.stringify([...local().filter(r=>r.message_id!==id||r.user_id!==user),row].slice(-1000)));
  else await app.request('/rest/v1/chat_reactions?on_conflict=message_id,user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:row});
 }catch{
   if(user===me()){receive({...row,emoji:old});app.notify('التفاعل ما اتحفظش، جرّب تاني.')}
 }finally{pending.delete(id)}
}
export function messageMenu(m,ownerOrAdmin,callback){
 activeMenu?.close();
 const pop=document.createElement('dialog');activeMenu=pop;
 pop.className='qi-menu';pop.setAttribute('aria-label','التفاعل مع الرسالة');
 const mine=entries.get(m.id)?.get(me());
 pop.innerHTML='<div class="reaction-picker">'+options.map(e=>'<button type="button" aria-pressed="'+(mine===e)+'" data-emoji="'+e+'">'+e+'</button>').join('')+'</div><div class="qi-actions"><button data-m="reply">رد</button>'+
 (m.kind==='text'?'<button data-m="copy">نسخ</button>':'')+
 (m.sender&&m.sender!==me()?'<button data-m="call">اتصال</button>':'')+
 (ownerOrAdmin?'<button data-m="del">مسح</button>':'')+'<button data-m="close">إغلاق</button></div>';
 document.body.append(pop);
 pop.onclose=()=>{pop.remove();if(activeMenu===pop)activeMenu=null};
 pop.onclick=e=>{
   const hit=e.target.closest('button');
   if(!hit){if(e.target===pop)pop.close();return}
   pop.close();
   if(hit.dataset.emoji)react(m.id,hit.dataset.emoji);
   else callback(hit.dataset.m);
 };
 pop.showModal();
}
