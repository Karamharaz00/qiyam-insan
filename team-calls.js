// A single active call per account. The backend is authoritative for membership.
// Only the two endpoints exchange SDP/ICE. Media is never uploaded to chat.
const svg=path=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
const icons={
 phone:svg('M5 3h3l2 5-2.2 1.8a16 16 0 0 0 6.4 6.4L16 14l5 2v3a2 2 0 0 1-2 2C10 21 3 14 3 5a2 2 0 0 1 2-2Z'),
 video:svg('M3 5h12v14H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm12 5 7-4v12l-7-4'),
 mic:svg('M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 1 0 14 0v-1M12 18v4M9 22h6'),
 down:svg('M5 9l7 7 7-7'),x:svg('M6 6l12 12M18 6 6 18'),
 team:svg('M8 4a4 4 0 1 0 .01 8A4 4 0 0 0 8 4Zm-6 16a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6m1 4a5 5 0 0 1 5 5')
};
const id=()=>crypto.randomUUID();
const videoSettings={width:{ideal:640},height:{ideal:360},frameRate:{ideal:20,max:24},facingMode:'user'};
const stop=stream=>stream?.getTracks().forEach(t=>t.stop());
let app,me,recording,call,chooser,incoming,account,busy=false,refreshSeq=0;
const rooms=new Map(),ignored=new Set();
const rpc=p=>app.request('/rest/v1/rpc/qiyam_call',{method:'POST',body:{p},keepalive:p.op==='leave',timeoutMs:12000});
const micSettings={echoCancellation:true,noiseSuppression:true,autoGainControl:true};
let ringTimer,leaving;
function stopRing(){clearInterval(ringTimer);ringTimer=null}
function ring(){
 stopRing();
 let count=0;
 function sound(){
   if(!incoming||busy||call||chooser?.open||count>=5){stopRing();return}
   if(document.hidden||recording()||!navigator.userActivation?.hasBeenActive)return;
   count++;
   if(count===1)navigator.vibrate?.([130,100,130]);
   window.dispatchEvent(new Event('qi-ring-tone'));
 }
 ringTimer=setInterval(sound,3300);sound();
}
function leave(room,sid){
 const task=rpc({op:'leave',room,sid}).catch(()=>null);
 leaving=task;
 return task.finally(()=>{if(leaving===task)leaving=null});
}
function action(parent,label,cls,run,icon=''){
 const b=document.createElement('button');b.type='button';b.className=cls;b.setAttribute('aria-label',label);
 b.innerHTML=(icons[icon]||'')+'<span>'+app.clean(label)+'</span>';b.onclick=run;parent.append(b);return b;
}
function hostName(room){return room.participants[room.host]?.name||'عضو الفريق'}
export function isCalling(){return !!call||busy}
export function callHeader(){
 return '<div class="qi-call-buttons"><button type="button" data-new-call="audio" title="اتصال صوتي" aria-label="اتصال صوتي">'+icons.phone+'</button><button type="button" data-new-call="video" title="مكالمة فيديو" aria-label="مكالمة فيديو">'+icons.video+'</button></div>';
}
function exit(){
 stopRing();account=null;refreshSeq++;chooser?.close();rooms.clear();ignored.clear();incoming?.remove();incoming=null;
 if(call)finish(call,true);
}
export function installCalls(api,identity,isRecording){
 app=api;me=identity;recording=isRecording;
 window.addEventListener('qi-room',e=>{
   const room=e.detail;
   if(!me()||!room?.id||!app.viewer())return;
   if(room.version<=(rooms.get(room.id)?.version||0))return;
   refreshSeq++;
   if(room.ended)rooms.delete(room.id);else rooms.set(room.id,room);
   if(call?.room.id===room.id){
     if(room.ended)finish(call,false,'انتهى الاتصال');
     else {applyAudio(call,room);schedule(call,80)}
   }
   renderInvites();
 });
 window.addEventListener('qi-chat-exit',exit);
 window.addEventListener('pagehide',()=>{if(call)finish(call,true)});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(call){resumeAudio(call);schedule(call,0)}else refreshCalls()}});
 window.addEventListener('online',()=>{if(call){schedule(call,0);retry(call,false)}else refreshCalls()});
 setInterval(()=>{if(me()&&app.viewer()&&!document.hidden&&!call&&!busy)refreshCalls()},12000);
}
export async function refreshCalls(){
 const user=me();if(!user||!app.viewer()||app.demo)return;
 if(account!==user){if(account)exit();account=user}
 const seq=++refreshSeq;
 try{
   const list=await rpc({op:'list'});
   if(seq!==refreshSeq||user!==me())return;
   rooms.clear();for(const r of list)rooms.set(r.id,r);
   renderInvites();
 }catch{}
}
export function bindCalls(root){
 for(const button of root.querySelectorAll('[data-new-call]'))button.onclick=()=>pickCall(button.dataset.newCall==='video');
 renderInvites();refreshCalls();
}
function renderInvites(){
 const panel=document.querySelector('.qi-invites');panel?.replaceChildren();
 const list=[...rooms.values()].filter(r=>!r.ended&&r.host!==me()&&!r.participants[me()]&&!ignored.has(r.id)&&(!r.target||r.target===me()));
 const direct=list.find(r=>r.target===me());
 if(incoming&&(!direct||incoming.dataset.room!==direct.id||call||busy)){incoming.remove();incoming=null}
 if(!incoming)stopRing();
 if(call||busy)return;
 if(direct&&!incoming){
   const r=direct,card=document.createElement('aside');incoming=card;
   card.dataset.room=r.id;card.className='qi-ring';card.setAttribute('role','alert');
   card.innerHTML='<div class="ring-info">'+icons[r.video?'video':'phone']+'<div><strong>'+app.clean(hostName(r))+'</strong><small>مكالمة '+(r.video?'فيديو':'صوتية')+' واردة</small></div></div>';
   action(card,'رفض','qi-decline',()=>{ignored.add(r.id);renderInvites();rpc({op:'decline',sid:id(),room:r.id}).catch(()=>app.notify('تعذر إرسال الرفض.'))});
   action(card,'رد','qi-accept',()=>pickCall(r.video,null,r));
   document.body.append(card);
   ring();
 }
 if(!panel)return;
 for(const r of list){
   if(r.target)continue;
   const row=document.createElement('div');row.className='qi-invite';
   row.innerHTML='<div><b>اجتماع '+(r.video?'فيديو':'صوتي')+'</b><small>'+app.clean(hostName(r))+' · '+Object.keys(r.participants).length.toLocaleString('ar-EG')+' مشارك</small></div>';
   action(row,'انضمام','qi-accept',()=>pickCall(r.video,null,r));
   panel.append(row);
 }
}
export async function pickCall(video,person=null,room=null){
 if(call){maximize(call);return}
 if(busy)return;
 if(app.demo){app.notify('المكالمات متاحة بعد تسجيل الدخول بحساب الفريق.');return}
 if(recording()){app.notify('خلّص تسجيل الرسالة الصوتية الأول.');return}
 if(!window.RTCPeerConnection||!navigator.mediaDevices?.getUserMedia){app.notify('افتح التطبيق في متصفح حديث يدعم المكالمات.');return}
 stopRing();chooser?.close();
 const d=document.createElement('dialog');chooser=d;d.className='qi-picker';
 d.setAttribute('aria-label','إعداد الاتصال');
 const user=me();
 d.innerHTML='<header><strong>'+(room?'انضمام إلى '+(room.target?'مكالمة':'اجتماع'):person?'اتصال بـ '+app.clean(person.name):'ابدأ اتصال')+'</strong></header>'+
 '<div class="qi-modes"></div><p class="qi-consent"></p><div class="qi-pickrows"></div><p class="qi-warning" role="status"></p>';
 const modes=d.querySelector('.qi-modes'),rows=d.querySelector('.qi-pickrows'),note=d.querySelector('.qi-consent'),error=d.querySelector('.qi-warning');
 action(d.querySelector('header'),'إغلاق','qi-icon',()=>d.close(),'x');
 const mode=value=>{
   video=value;
   [...modes.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===Number(video))));
   note.textContent=(video?'هتشغّل المايك والكاميرا.':'هتشغّل المايك بس.')+' لو الاتصال المباشر تعذّر، الصوت هيتنقل مشفّر عبر خدمة التطبيق.';
 };
 action(modes,'صوت','',()=>mode(false),'phone');
 if(!room||room.video)action(modes,'فيديو','',()=>mode(true),'video');
 mode(video);
 d.onclose=()=>{d.remove();if(chooser===d){chooser=null;if(incoming&&!busy)ring()}};
 document.body.append(d);d.showModal();
 async function previousSession(){
   const old=(await rpc({op:'list'})).find(r=>r.participants[user]?.sid&&!r.ended);
   if(!old||!d.open||user!==me())return false;
   requestAnimationFrame(()=>{if(d.open)error.scrollIntoView({block:'nearest'})});
   const host=old.host===user&&!old.target;
   error.textContent=host?'إنت منظّم اجتماع مفتوح. إنهاؤه هيفصل كل المشاركين.':'حسابك في مكالمة تانية أو الاتصال السابق لسه ما اتقفلش.';
   const btn=action(error,host?'إنهاء الاجتماع السابق':'مغادرة المكالمة السابقة','qi-decline',async()=>{
     if(user!==me()||busy||call||!d.open)return;
     if(!confirm(host?'تنهي الاجتماع لكل المشاركين؟':'تخرج من المكالمة السابقة حتى لو شغالة على جهاز تاني؟'))return;
     btn.disabled=true;
     const result=await leave(old.id,old.participants[user].sid);
     if(!d.open||user!==me())return;
     error.textContent=result?'خرجت من الاتصال السابق. اختار الاتصال من جديد.':'تعذّر الخروج، راجع الإنترنت وحاول تاني.';
     refreshCalls();
   });
   return true;
 }
 async function start(to){
   if(busy||call||!d.open||user!==me())return;
   busy=true;renderInvites();error.textContent='جاري تجهيز الاتصال…';
   d.querySelectorAll('button:not(.qi-icon)').forEach(b=>b.disabled=true);
   let stream,joined;const sid=id();
   try{
     if(leaving)await leaving;
     if(!d.open||me()!==user)return;
     if([...rooms.values()].some(r=>r.participants[user])&&await previousSession())return;
     if(!d.open||me()!==user)return;
     if(video&&!window.confirm('تشغّل الكاميرا وتشارك صورتك مع المشاركين في المكالمة؟')){mode(false);error.textContent='تم اختيار الصوت فقط.';return}
     window.dispatchEvent(new Event('qi-prepare-call'));
     stream=await navigator.mediaDevices.getUserMedia({audio:micSettings,video:video?videoSettings:false});
     if(!d.open||me()!==user||recording())return;
     joined=await rpc(room?{op:'join',room:room.id,sid}:{op:'start',to:to?.id||null,video,sid});
     if(!joined?.id||joined.ended){error.textContent='الاتصال انتهى. جرّب تبدأ مكالمة جديدة.';return}
     if(!d.open||me()!==user){leave(joined.id,sid);return}
     begin(joined,stream,sid,to?.name);
     stream=null;d.close();
   }catch(e){
     stop(stream);
     if(call?.sid===sid)finish(call,true);
     if(!d.open||me()!==user)return;
     if(e.status===400||e.code==='P0001'||e.name==='TimeoutError'||e.name==='AbortError'){
       if(await previousSession().catch(()=>false))return;
     }
     if(e.name==='TimeoutError'||e.name==='AbortError'||e.name==='TypeError'){error.textContent='الاتصال بالخدمة اتأخر. راجع الإنترنت وجرّب تاني.';return}
     error.textContent=e.name==='NotAllowedError'?'الإذن مرفوض. اسمح بالمايك أو الكاميرا من المتصفح.':e.name==='NotFoundError'||e.name==='NotReadableError'?'الجهاز مش متاح، جرّب صوت بس أو راجع المايك.':'تعذر بدء الاتصال. ممكن العضو مشغول أو الاجتماع اكتمل.';
   }finally{stop(stream);busy=false;renderInvites();d.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
 if(room||person){
   action(rows,room?'انضم مع '+hostName(room):'اتصل الآن','qi-accept',()=>start(person),'phone');return;
 }
 const group=action(rows,'اجتماع الفريق','qi-group',()=>start(null),'team');
 group.querySelector('span').insertAdjacentHTML('beforeend','<small>يظهر في شات الفريق · حتى ٦ مشاركين</small>');
 const search=document.createElement('input');search.type='search';search.placeholder='ابحث عن عضو للاتصال به';search.setAttribute('aria-label',search.placeholder);rows.append(search);
 const people=document.createElement('div');people.className='qi-roster';people.textContent='جاري تحميل الأعضاء…';rows.append(people);
 try{
   const roster=await rpc({op:'roster'});if(!d.open||me()!==user)return;
   roster.sort((a,b)=>a.name.localeCompare(b.name,'ar'));
   function filter(){
     const norm=s=>s.replace(/[أإآ]/g,'ا').trim().toLowerCase();
     people.replaceChildren();
     for(const item of roster.filter(p=>norm(p.name).includes(norm(search.value)))){
       const btn=action(people,item.name,'qi-contact',()=>start(item),'phone');
       btn.disabled=busy;
     }
     if(!people.childElementCount)people.textContent='مفيش أعضاء مطابقين.';
   }
   search.oninput=filter;filter();
 }catch{people.textContent='تعذر تحميل الأعضاء. اقفل وجرّب تاني.'}
}
function tile(c,key,name,self=false){
 const node=document.createElement('div');node.className='qi-tile'+(self?' self':'');
 node.innerHTML='<video playsinline autoplay></video><div class="qi-initial">'+app.clean([...name][0]||'ق')+'</div><footer><b>'+app.clean(name)+'</b><small></small></footer>';
 const video=node.querySelector('video');video.muted=true;
 c.grid.append(node);
 const label=node.querySelector('small');
 // Keep playback outside the closable dialog, including during chat and screen changes.
 const output=self?null:document.createElement('audio');
 if(output){
   output.autoplay=true;output.className='qi-output';document.body.append(output);
 }
 let pending=false;
 function play(force=false){
   if(!output?.srcObject||c!==call||!node.isConnected||pending)return;
   if(!force&&!output.paused&&output.readyState>=2)return;
   pending=true;
   output.play().then(()=>node.querySelector('.qi-listen')?.remove()).catch(()=>{
     if(c===call&&node.isConnected&&!node.querySelector('.qi-listen'))
       action(node,'تشغيل الصوت','qi-accept qi-listen',()=>play(true),'phone');
   }).finally(()=>pending=false);
 }
 if(output)output.onplaying=()=>node.querySelector('.qi-listen')?.remove();
 const attach=stream=>{
   const track=stream.getAudioTracks()[0];
   if(output&&track&&output.srcObject?.getAudioTracks()[0]!==track){
     output.srcObject=new MediaStream([track]);
     track.onunmute=()=>play();
     play();
   }
   const camera=stream.getVideoTracks()[0];
   if(camera){video.srcObject=new MediaStream([camera]);video.play().catch(()=>{})}
   else video.srcObject=null;
 };
 function destroy(){
   if(output){output.onplaying=null;output.pause();output.srcObject=null;output.remove()}
   video.srcObject=null;node.remove();
 }
 return {node,video,label,attach,play,destroy,output};
}
function resumeAudio(c){
 c.backup?.resume();
 for(const p of c.peers.values()){
   p.tile.play();
   if(p.tile.video.srcObject)p.tile.video.play().catch(()=>{});
 }
 if(c.self.video.srcObject)c.self.video.play().catch(()=>{});
}
function watchMic(c,track){
 if(!track)return;
 track.onended=()=>{if(call===c){c.stream.removeTrack(track);status(c)}};
 track.onmute=track.onunmute=()=>{if(call===c)status(c)};
}
function applyAudio(c,room){
 if(c!==call||(room.version||0)<(c.controlVersion||0))return;
 c.controlVersion=room.version;
 c.controls=room.audio_controls||{};
 const own=c.controls[c.user]||{},track=c.stream.getAudioTracks()[0];
 const mute=own.locked||own.mark&&own.mark!==c.mark;
 const changed=c.locked!==!!own.locked||c.mark!==own.mark;
 c.locked=!!own.locked;c.mark=own.mark;
 if(mute&&track)track.enabled=false;
 for(const p of c.peers.values()){
   const locked=!!c.controls[p.user]?.locked;
   p.tile.output.muted=locked||!!p.viaBackup;
   p.tile.node.classList.toggle('locked',locked);
   if(locked)p.tile.label.textContent='كتم الإدارة';
   else if(p.tile.label.textContent==='كتم الإدارة')p.tile.label.textContent=p.muted?'مكتوم':'';
 }
 if(changed)status(c);
 else c.backup?.enforce();
 c.refreshModerator?.();
}
function moderation(c){
 if(app.viewer()?.role!=='admin'||c!==call)return;
 const box=document.createElement('dialog');box.className='qi-picker qi-moderate';c.moderator=box;
 box.setAttribute('aria-label','إدارة الميكروفونات');
 box.innerHTML='<header><strong>إدارة الميكروفونات</strong></header><p class="qi-consent">الكتم العادي يقدر العضو يفكّه. القفل مستمر في المكالمة لحد ما الأدمن يسمح. السماح مش بيفتح المايك تلقائيًا.</p><div class="qi-members"></div><p role="status" class="qi-warning"></p>';
 action(box.querySelector('header'),'إغلاق','qi-icon',()=>box.close(),'x');
 const area=box.querySelector('.qi-members'),note=box.querySelector('.qi-warning');
 let saving=false,drawn;
 const snapshot=()=>JSON.stringify([...c.peers.values()].map(p=>[p.user,p.sid,!!c.controls[p.user]?.locked]));
 async function apply(to,mode){
   if(app.viewer()?.role!=='admin'||c!==call||!box.open)return;
   if(mode==='lock'&&!to&&!confirm('قفل المايك لكل المشاركين غيرك، بما فيهم الأعضاء الجدد؟'))return;
   saving=true;
   for(const b of area.querySelectorAll('button'))b.disabled=true;
   note.textContent='جاري التنفيذ…';
   try{
     const res=await rpc({op:'moderate',mode,to,sid:c.sid,room:c.room.id});
     if(c!==call||res.ended)return;
     applyAudio(c,res);schedule(c,0);
     note.textContent=mode==='release'?'تم السماح بفتح المايك.':mode==='lock'?'تم قفل المايك.':'تم الكتم.';
   }catch{note.textContent='تعذّر تنفيذ الطلب. راجع الاتصال والصلاحيات.'}
   finally{saving=false;if(box.open)draw()}
 }
 function draw(){
   drawn=snapshot();
   area.replaceChildren();
   function row(to,name){
     const line=document.createElement('section'),title=document.createElement('b');
     const locked=c.controls[to]?.locked;
     title.textContent=name+(locked?' · مقفول':'');line.append(title);
     if(!locked)action(line,to?'كتم':'كتم الكل','',()=>apply(to,'mute'));
     if(!locked)action(line,to?'قفل':'قفل الكل','qi-lock',()=>apply(to,'lock'));
     if(locked||!to)action(line,to?'السماح بالفتح':'السماح للكل','qi-allow',()=>apply(to,'release'));
     area.append(line);
   }
   if(c.peers.size)row(null,'كل المشاركين غيرك');
   else area.textContent='في انتظار المشاركين';
   for(const p of c.peers.values())row(p.user,c.room.participants[p.user]?.name||'عضو');
 }
 c.refreshModerator=()=>{if(!saving&&box.open&&snapshot()!==drawn)draw()};
 draw();box.onclose=()=>{box.remove();c.moderator=null;c.refreshModerator=null};document.body.append(box);box.showModal();
}
async function toggleMic(c){
 if(c.locked)return;
 const mark=c.mark;
 let track=c.stream.getAudioTracks()[0];
 if(track?.readyState==='live'&&!track.muted){
   track.enabled=!track.enabled;status(c);return;
 }
 c.mic.disabled=true;
 let fresh;
 try{
   fresh=await navigator.mediaDevices.getUserMedia({audio:micSettings,video:false});
   if(c!==call||c.locked||mark!==c.mark){stop(fresh);return}
   const next=fresh.getAudioTracks()[0];
   if(!next)throw Error();
   if(track){track.stop();c.stream.removeTrack(track)}
   c.stream.addTrack(next);watchMic(c,next);
   for(const p of c.peers.values())if(p.mic)p.mic.replaceTrack(next).catch(()=>{if(c===call)restart(c,p,true)});
 }catch{
   stop(fresh);
   if(c===call)c.self.label.textContent='اسمح للمتصفح بالمايك وجرب تاني';
 }finally{
   c.mic.disabled=!!c.locked;
   if(c===call&&fresh)status(c);
 }
}
function begin(room,stream,sid,name){
 const d=document.createElement('dialog');d.className='qi-stage';d.setAttribute('aria-label','الاتصال الجاري');
 const title=room.target?(room.host===me()?name:hostName(room)):'اجتماع الفريق';
 d.innerHTML='<header><div><b>'+app.clean(title)+'</b><small role="status">جاري الاتصال…</small></div></header><div class="qi-grid"></div><div class="qi-controls"></div>';
 const c={room,user:me(),sid,stream,d,peers:new Map(),ack:0,grid:d.querySelector('.qi-grid'),time:d.querySelector('header small'),lastOK:Date.now(),start:Date.now()};
 call=c;
 const bar=d.querySelector('.qi-controls');
 const compact=document.createElement('div');compact.className='qi-compact';compact.hidden=true;c.compact=compact;
 const mini=action(compact,title,'qi-resume',()=>maximize(c),'phone');
 action(compact,'إنهاء','qi-end',()=>finish(c,true),'phone');
 document.body.append(d,compact);
 d.oncancel=e=>{e.preventDefault();minimize(c)};
 d.onclose=()=>{if(call===c&&!d.open)compact.hidden=false};
 action(d.querySelector('header'),'تصغير','qi-icon',()=>minimize(c),'down');
 c.self=tile(c,c.user,'أنت',true);c.self.attach(stream);
 c.mic=action(bar,'كتم','',()=>toggleMic(c),'mic');
 c.camera=action(bar,'الكاميرا','',()=>toggleCamera(c),'video');
 action(bar,room.host===me()?'إنهاء':'مغادرة','qi-end',()=>finish(c,true),'phone');
 if(app.viewer()?.role==='admin')action(bar,'إدارة الصوت','qi-manage',()=>moderation(c),'team');
 applyAudio(c,room);
 c.retry=action(bar,'إعادة الاتصال','qi-retry',()=>retry(c),'');c.retry.hidden=true;
 c.listen=action(bar,'تشغيل الصوت','qi-listen-backup',()=>resumeAudio(c),'phone');
 c.listen.hidden=true;
 function tick(){
   const peers=[...c.peers.values()],now=Date.now();
   for(const p of peers)checkPeer(c,p,now);
   const connected=peers.filter(p=>p.ready);
   const stalled=peers.filter(p=>p.since&&now-p.since>8500);
   const failed=stalled.some(p=>now-p.since>30000);
   c.listen.hidden=!c.backup?.blocked();
   const blocked=!c.listen.hidden||peers.some(p=>!p.viaBackup&&p.tile.node.querySelector('.qi-listen'));
   const fallback=peers.some(p=>p.viaBackup);
   c.retry.hidden=blocked||(!stalled.length&&!fallback);
   const retryLabel=stalled.length?'إعادة الاتصال':'إعادة محاولة الاتصال المباشر';
   if(c.retry.getAttribute('aria-label')!==retryLabel){
     c.retry.setAttribute('aria-label',retryLabel);
     c.retry.querySelector('span').textContent=retryLabel;
   }
   if(connected.length&&!c.since)c.since=now;
   const seconds=Math.floor((now-(c.since||c.start))/1000);
   const duration=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
   const msg=now-c.lastOK>15000?'الاتصال بالخدمة ضعيف…':blocked?'اضغط تشغيل الصوت عشان تسمع':failed?'في صوت مش واصل. خلّي الكل يحدّث التطبيق ويعيد الاتصال':stalled.length?'بنحاول نوصّل الصوت تاني…':connected.length?duration+(fallback?' · صوت احتياطي':'')+' · '+(connected.length===1?'شخصين':(connected.length+1).toLocaleString('ar-EG')+' مشاركين'):c.peers.size?'جاري توصيل الصوت…':room.target?'في انتظار الرد…':'في انتظار انضمام الفريق…';
   if(room.target&&stalled.length&&now-stalled[0].since>55000){finish(c,true,'تعذّر توصيل الصوت. جرّب شبكة تانية.');return}
   c.time.textContent=msg;mini.querySelector('span').textContent=msg;
   if(Date.now()-c.lastOK>45000||c.user!==me())finish(c,true,'اتقطع الاتصال');
 }
 watchMic(c,stream.getAudioTracks()[0]);
 for(const track of stream.getVideoTracks())track.onended=()=>{if(c===call){stream.removeTrack(track);status(c)}};
 c.clock=setInterval(tick,1000);tick();status(c);maximize(c);schedule(c,0);
}
function minimize(c){if(c===call){c.d.close();c.compact.hidden=false}}
function maximize(c){c.compact.hidden=true;if(!c.d.open)c.d.showModal();resumeAudio(c)}
function status(c){
 c.backup?.update();
 const track=c.stream.getAudioTracks()[0],lost=!track||track.readyState!=='live'||track.muted;
 const audio=!lost&&track.enabled;
 const video=c.stream.getVideoTracks().some(t=>t.readyState==='live');
 c.self.node.classList.toggle('show-camera',video);
 c.mic.disabled=!!c.locked;
 c.self.label.textContent=c.locked?'كتم الإدارة':lost?'المايك متوقف':audio?'':'مكتوم';
 c.mic.setAttribute('aria-pressed',String(!audio));
 c.mic.querySelector('span').textContent=c.locked?'مقفول':lost?'استعادة المايك':audio?'كتم':'فتح المايك';
 c.mic.setAttribute('aria-label',c.mic.textContent);
 if(c.camera){
   c.camera.setAttribute('aria-pressed',String(!video));
   c.camera.querySelector('span').textContent=video?'إيقاف الفيديو':'تشغيل الفيديو';
   c.camera.setAttribute('aria-label',c.camera.textContent);
 }
 for(const p of c.peers.values())if(p.channel?.readyState==='open')p.channel.send(JSON.stringify({audio,video}));
}
async function toggleCamera(c){
 c.camera.disabled=true;
 try{
   let track=c.stream.getVideoTracks()[0];
   if(track){
     track.stop();c.stream.removeTrack(track);track=null;
   }else{
     const warning=[...c.peers.values()].some(p=>p.viaBackup)?'اللي متصل بالصوت الاحتياطي ممكن ما يشوفش الفيديو. ':'';
     if(!window.confirm(warning+'تشغّل الكاميرا وتشارك صورتك مع المشاركين في المكالمة؟'))return;
     const media=await navigator.mediaDevices.getUserMedia({video:videoSettings,audio:false});
     if(c!==call){stop(media);return}
     track=media.getVideoTracks()[0];c.stream.addTrack(track);
     track.onended=()=>{if(call===c){c.stream.removeTrack(track);status(c)}};
   }
   await Promise.all([...c.peers.values()].map(p=>p.camera?.replaceTrack(track)));
   c.self.attach(c.stream);
 }catch{c.time.textContent='تعذر تغيير الكاميرا';app.notify('راجع إذن الكاميرا.')}
 finally{c.camera.disabled=false;status(c)}
}
function drop(c,p){
 c.backup?.remove(p);
 p.channel?.close();p.pc.close();p.tile.destroy();
 c.peers.delete(p.user);
}
function finish(c,notifyRoom,reason){
 if(!c||call!==c)return;
 call=null;clearTimeout(c.timer);clearInterval(c.clock);
 c.backup?.close();stop(c.stream);c.self.video.srcObject=null;
 for(const p of c.peers.values())drop(c,p);
 c.moderator?.close();c.d.close();c.d.remove();c.compact.remove();rooms.delete(c.room.id);
 if(notifyRoom&&c.user===me())leave(c.room.id,c.sid).then(()=>{if(account===c.user)refreshCalls()}).catch(()=>{});
 if(reason)app.notify(reason);renderInvites();
}
function schedule(c,ms){
 if(c!==call)return;
 clearTimeout(c.timer);
 c.timer=setTimeout(()=>sync(c),ms);
}
async function sync(c){
 if(call!==c)return;
 if(c.polling){c.again=true;return}
 c.polling=true;
 try{
   const room=await rpc({op:'sync',sid:c.sid,room:c.room.id,ack:c.ack});
   if(c!==call)return;
   if(!room?.id||room.ended||room.participants[c.user]?.sid!==c.sid){
     finish(c,false,'انتهى الاتصال');return;
   }
   c.lastOK=Date.now();c.room=room;
   for(const p of c.peers.values())if(room.participants[p.user]?.sid!==p.sid)drop(c,p);
   for(const [user,info] of Object.entries(room.participants)){
     if(user!==c.user&&!c.peers.has(user))connect(c,user,info);
   }
   applyAudio(c,room);
   c.grid.dataset.count=String(c.peers.size+1);
   for(const message of room.mail||[]){
     if(call!==c)break;
     const p=c.peers.get(message.from);
     if(p&&message.id>c.ack)try{await handle(c,p,message.data)}catch{c.retry.hidden=false}
     c.ack=Math.max(c.ack,message.id);
   }
 }catch(e){if(e.status===401||e.status===403)finish(c,false,'انتهت الجلسة')}
 finally{
   c.polling=false;
   if(c.again){c.again=false;schedule(c,50);return}
   const connecting=[...c.peers.values()].some(p=>!p.ready);
   schedule(c,connecting?800:c.peers.size?5000:2000);
 }
}
function signal(c,p,data){
 if(c!==call||c.peers.get(p.user)!==p)return;
 return rpc({op:'send',room:c.room.id,sid:c.sid,to:p.user,peer:p.sid,data}).catch(()=>{if(c===call)c.retry.hidden=false});
}
function channel(c,p,ch){
 p.channel=ch;
 ch.onopen=()=>status(c);
 ch.onmessage=event=>{
   try{
     const v=JSON.parse(event.data);
     p.tile.node.classList.toggle('show-camera',v.video===true);
     p.muted=v.audio===false;p.tile.label.textContent=c.controls?.[p.user]?.locked?'كتم الإدارة':p.muted?'مكتوم':'';
   }catch{}
 };
}
function connect(c,user,info){
 const iceServers=app.config?.iceServers||[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}];
 const pc=new RTCPeerConnection({iceServers,bundlePolicy:'max-bundle'});
 const p={user,sid:info.sid,pc,tile:tile(c,user,info.name),waiting:[],initiator:c.user<user,since:Date.now(),tries:0,lastTry:0};
 c.peers.set(user,p);p.tile.label.textContent='جاري الاتصال';
 const remote=new MediaStream();
 pc.ontrack=({track})=>{
   if(c!==call||p.pc.connectionState==='closed')return;
   for(const existing of remote.getTracks())if(existing.kind===track.kind)remote.removeTrack(existing);
   if(track.kind==='audio'){
     p.receiver=pc.getReceivers().find(r=>r.track===track);
     p.packets=0;p.received=0;p.checked=0;
   }
   remote.addTrack(track);p.tile.attach(remote);
 };
 pc.onicecandidate=({candidate})=>{if(candidate)signal(c,p,{type:'candidate',candidate:candidate.toJSON()})};
 pc.onconnectionstatechange=()=>{
   if(['disconnected','failed'].includes(pc.connectionState))p.tile.label.textContent='انقطع الاتصال';
   if(pc.connectionState==='connected'){
     p.tile.label.textContent=c.controls?.[p.user]?.locked?'كتم الإدارة':p.muted?'مكتوم':'';status(c);p.tile.play();
   }
   if(pc.connectionState!=='closed')checkPeer(c,p,Date.now());
 };
 if(p.initiator){
   p.mic=pc.addTransceiver(c.stream.getAudioTracks()[0]||'audio',{direction:'sendrecv',streams:[c.stream]}).sender;
   p.camera=pc.addTransceiver(c.stream.getVideoTracks()[0]||'video',{direction:'sendrecv',streams:[c.stream]}).sender;
   channel(c,p,pc.createDataChannel('controls'));
   offer(c,p).catch(()=>c.retry.hidden=false);
 }else pc.ondatachannel=e=>channel(c,p,e.channel);
}
async function offer(c,p){
 const pc=p.pc;
 if(pc.signalingState==='have-local-offer')await pc.setLocalDescription({type:'rollback'});
 await pc.setLocalDescription(await pc.createOffer({iceRestart:true}));
 await signal(c,p,{type:'offer',sdp:pc.localDescription.sdp});
}
// Count packets locally, without sampling the audio itself.
function inspectAudio(p,now){
 const receiver=p.receiver;
 if(!receiver?.getStats||p.inspecting||now-(p.checked||0)<2400)return;
 p.inspecting=true;p.checked=now;
 receiver.getStats().then(stats=>{
   if(receiver!==p.receiver||p.pc.connectionState==='closed')return;
   let packets=0,reported=false;
   stats.forEach(s=>{if(s.type==='inbound-rtp'&&(s.kind||s.mediaType||'audio')==='audio'&&typeof s.packetsReceived==='number'){reported=true;packets+=s.packetsReceived}});
   p.noStats=!reported;
   if(packets>0&&packets!==p.packets)p.received=Date.now();
   p.packets=packets;
 }).catch(()=>{p.noStats=true}).finally(()=>p.inspecting=false);
}
function backup(c,p,key){
 if(!app.config?.url||!app.config.key||!crypto.subtle)return;
 if(c.backup){c.backup.open(p,key).catch(()=>{});return}
 c.loadingAudio??=import('./call-audio.js');
 c.loadingAudio.then(({backupAudio})=>{
   if(c!==call||c.peers.get(p.user)!==p)return;
   c.backup??=backupAudio(app,c,signal);
   return c.backup.open(p,key);
 }).catch(()=>{c.loadingAudio=null});
}
function checkPeer(c,p,now){
 if(c!==call||c.peers.get(p.user)!==p)return;
 const pc=p.pc,track=p.tile.output.srcObject?.getAudioTracks()[0];
 const linked=pc.connectionState==='connected'||(!pc.connectionState&&['connected','completed'].includes(pc.iceConnectionState));
 if(linked&&track)inspectAudio(p,now);
 const flow=p.muted||!p.receiver?.getStats||p.noStats||now-p.received<15000;
 p.direct=!!(linked&&track?.readyState==='live'&&(p.muted||(!track.muted&&flow)));
 const wasBackup=p.viaBackup;
 p.viaBackup=!!c.backup?.tick(p,now);
 if(p.direct){
   if(wasBackup)p.tile.output.muted=!!c.controls?.[p.user]?.locked;
   if(wasBackup||!p.ready||p.tile.label.textContent==='إعادة الاتصال…')p.tile.label.textContent=c.controls?.[p.user]?.locked?'كتم الإدارة':p.muted?'مكتوم':'';
   if(!p.ready||(!document.hidden&&p.tile.output.paused&&!p.tile.node.querySelector('.qi-listen')))p.tile.play();
   p.ready=true;p.since=0;p.tries=0;
   return;
 }
 if(p.viaBackup){
   p.tile.output.muted=true;
   p.tile.label.textContent=c.controls?.[p.user]?.locked?'كتم الإدارة':p.altMuted?'مكتوم':'صوت احتياطي';
   p.ready=true;p.since=0;
   return;
 }
 p.ready=false;p.since||=now;
 if(now-p.since>6000&&now-(p.lastBackup||0)>5000&&now-p.since<35000){
   p.lastBackup=now;backup(c,p);
 }
 if(now-p.since>9000&&p.tries>=2)p.tile.label.textContent='تعذّر توصيل الصوت';
 if(p.tries<2&&now-p.since>(p.tries?22000:9000))restart(c,p);
}
async function restart(c,p,manual=false){
 if(c!==call||c.peers.get(p.user)!==p||p.sending||Date.now()-p.lastTry<3500)return;
 if(manual&&!p.viaBackup){p.since=Date.now();p.tries=0;backup(c,p)}
 p.lastTry=Date.now();p.tries++;p.sending=true;
 p.tile.label.textContent='إعادة الاتصال…';
 try{
   if(p.initiator)await offer(c,p);
   else await signal(c,p,{type:'retry'});
 }catch{p.tile.label.textContent='تعذّر الاتصال'}
 finally{p.sending=false;schedule(c,50)}
}
function retry(c,manual=true){
 resumeAudio(c);
 for(const p of c.peers.values())if(!p.ready||p.viaBackup||p.pc.connectionState==='failed')restart(c,p,manual);
 schedule(c,0);
}
async function handle(c,p,data){
 const pc=p.pc;
 if(data.type==='candidate'){
   if(!pc.remoteDescription)p.waiting.push(data.candidate);
   else await pc.addIceCandidate(data.candidate).catch(()=>{});return;
 }
 if(data.type==='retry'&&data.voice===1&&typeof data.key==='string'&&data.key.length===88){
   backup(c,p,data.key);return;
 }
 if(data.type==='retry'){if(p.initiator)await restart(c,p);return}
 if(data.type!==(p.initiator?'answer':'offer'))return;
 if(data.type==='answer'&&pc.signalingState!=='have-local-offer')return;
 await pc.setRemoteDescription(data);
 if(!p.initiator){
   for(const t of pc.getTransceivers()){
     const video=t.receiver.track.kind==='video';
     t.direction='sendrecv';
     if(video)p.camera=t.sender;else p.mic=t.sender;
     await t.sender.replaceTrack((video?c.stream.getVideoTracks():c.stream.getAudioTracks())[0]||null);
   }
   await pc.setLocalDescription(await pc.createAnswer());
   await signal(c,p,{type:'answer',sdp:pc.localDescription.sdp});
 }
 for(const candidate of p.waiting.splice(0))await pc.addIceCandidate(candidate).catch(()=>{});
}
