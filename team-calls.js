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
const rpc=p=>app.request('/rest/v1/rpc/qiyam_call',{method:'POST',body:{p}});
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
 account=null;refreshSeq++;chooser?.close();rooms.clear();ignored.clear();incoming?.remove();incoming=null;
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
     else schedule(call,80);
   }
   renderInvites();
 });
 window.addEventListener('qi-chat-exit',exit);
 window.addEventListener('pagehide',()=>{if(call)finish(call,true)});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshCalls()});
 window.addEventListener('online',()=>{if(call)schedule(call,0);refreshCalls()});
 setInterval(()=>{if(me()&&app.viewer()&&!document.hidden&&!call)refreshCalls()},20000);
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
 if(call||busy)return;
 if(direct&&!incoming){
   const r=direct,card=document.createElement('aside');incoming=card;
   card.dataset.room=r.id;card.className='qi-ring';card.setAttribute('role','alert');
   card.innerHTML='<div class="ring-info">'+icons[r.video?'video':'phone']+'<div><strong>'+app.clean(hostName(r))+'</strong><small>مكالمة '+(r.video?'فيديو':'صوتية')+' واردة</small></div></div>';
   action(card,'رفض','qi-decline',()=>{ignored.add(r.id);renderInvites();rpc({op:'decline',sid:id(),room:r.id}).catch(()=>app.notify('تعذر إرسال الرفض.'))});
   action(card,'رد','qi-accept',()=>pickCall(r.video,null,r));
   document.body.append(card);
   if(!document.hidden&&navigator.userActivation?.hasBeenActive){
     navigator.vibrate?.([130,100,130]);
     if(!recording())window.dispatchEvent(new Event('qi-ring-tone'));
   }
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
 chooser?.close();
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
   note.textContent=video?'هتشغّل المايك والكاميرا عند بدء المكالمة.':'هتشغّل المايك بس عند بدء المكالمة.';
 };
 action(modes,'صوت','',()=>mode(false),'phone');
 if(!room||room.video)action(modes,'فيديو','',()=>mode(true),'video');
 mode(video);
 d.onclose=()=>{d.remove();if(chooser===d)chooser=null};
 document.body.append(d);d.showModal();
 async function start(to){
   if(busy||call||!d.open||user!==me())return;
   busy=true;renderInvites();error.textContent='جاري تجهيز الاتصال…';
   d.querySelectorAll('button:not(.qi-icon)').forEach(b=>b.disabled=true);
   let stream,joined;const sid=id();
   try{
     stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:video?videoSettings:false});
     if(!d.open||me()!==user||recording())return;
     joined=await rpc(room?{op:'join',room:room.id,sid}:{op:'start',to:to?.id||null,video,sid});
     if(!joined?.id||joined.ended){error.textContent='الاتصال انتهى. جرّب تبدأ مكالمة جديدة.';return}
     if(!d.open||me()!==user){rpc({op:'leave',room:joined.id,sid}).catch(()=>{});return}
     begin(joined,stream,sid,to?.name);
     stream=null;d.close();
   }catch(e){
     if(call?.sid===sid)finish(call,true);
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
 const video=node.querySelector('video');video.muted=self;
 c.grid.append(node);
 const label=node.querySelector('small');
 const play=()=>video.play().then(()=>node.querySelector('button')?.remove()).catch(()=>{
   if(!self&&node.isConnected&&!node.querySelector('button'))action(node,'تشغيل الصوت','qi-accept',play);
 });
 const attach=stream=>{video.srcObject=stream;play()};
 return {node,video,label,attach};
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
 const mic=action(bar,'كتم','',()=>{
   const track=stream.getAudioTracks()[0];if(!track)return;
   track.enabled=!track.enabled;status(c);
 },'mic');c.mic=mic;
 if(room.video)c.camera=action(bar,'الكاميرا','',()=>toggleCamera(c),'video');
 action(bar,room.host===me()?'إنهاء':'مغادرة','qi-end',()=>finish(c,true),'phone');
 c.retry=action(bar,'إعادة الاتصال','qi-retry',()=>retry(c),'');c.retry.hidden=true;
 function tick(){
   const connected=[...c.peers.values()].filter(p=>p.pc.connectionState==='connected');
   const failed=[...c.peers.values()].some(p=>['failed','disconnected'].includes(p.pc.connectionState));
   c.retry.hidden=!failed&&!(c.peers.size&&!connected.length&&Date.now()-c.start>15000);
   if(connected.length&&!c.since)c.since=Date.now();
   const seconds=Math.floor((Date.now()-(c.since||c.start))/1000);
   const duration=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
   const msg=Date.now()-c.lastOK>15000?'بنحاول نرجع الاتصال…':failed?'الاتصال ضعيف':connected.length?duration+' · '+(connected.length+1).toLocaleString('ar-EG')+' مشارك':c.peers.size?'جاري توصيل الصوت…':room.target?'في انتظار الرد…':'في انتظار انضمام الفريق…';
   c.time.textContent=msg;mini.querySelector('span').textContent=msg;
   if(Date.now()-c.lastOK>45000||c.user!==me())finish(c,false,'اتقطع الاتصال');
 }
 for(const track of stream.getTracks())track.onended=()=>{if(c===call){stream.removeTrack(track);status(c)}};
 c.clock=setInterval(tick,1000);tick();status(c);maximize(c);schedule(c,0);
}
function minimize(c){if(c===call){c.d.close();c.compact.hidden=false}}
function maximize(c){c.compact.hidden=true;if(!c.d.open)c.d.showModal()}
function status(c){
 const audio=c.stream.getAudioTracks().some(t=>t.enabled&&t.readyState==='live');
 const video=c.stream.getVideoTracks().some(t=>t.readyState==='live');
 c.self.node.classList.toggle('show-camera',video);
 c.self.label.textContent=audio?'':'مكتوم';
 c.mic.setAttribute('aria-pressed',String(!audio));
 c.mic.querySelector('span').textContent=audio?'كتم':'فتح المايك';
 if(c.camera){
   c.camera.setAttribute('aria-pressed',String(!video));
   c.camera.querySelector('span').textContent=video?'إيقاف الفيديو':'تشغيل الفيديو';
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
 p.channel?.close();p.pc.close();p.tile.video.srcObject=null;p.tile.node.remove();
 c.peers.delete(p.user);
}
function finish(c,leave,reason){
 if(!c||call!==c)return;
 call=null;clearTimeout(c.timer);clearInterval(c.clock);
 stop(c.stream);c.self.video.srcObject=null;
 for(const p of c.peers.values())drop(c,p);
 c.d.close();c.d.remove();c.compact.remove();rooms.delete(c.room.id);
 if(leave&&c.user===me())rpc({op:'leave',room:c.room.id,sid:c.sid}).then(()=>{if(account===c.user)refreshCalls()}).catch(()=>{});
 if(reason)app.notify(reason);renderInvites();
}
function schedule(c,ms){
 if(c!==call)return;
 clearTimeout(c.timer);
 c.timer=setTimeout(()=>sync(c),ms);
}
async function sync(c){
 if(call!==c||c.polling)return;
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
   const connecting=[...c.peers.values()].some(p=>p.pc.connectionState!=='connected');
   schedule(c,connecting?950:c.peers.size?6500:2500);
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
     p.tile.node.classList.toggle('show-camera',v.video===true&&c.room.video);
     p.muted=v.audio===false;p.tile.label.textContent=p.muted?'مكتوم':'';
   }catch{}
 };
}
function connect(c,user,info){
 const iceServers=app.config?.iceServers||[{urls:'stun:stun.l.google.com:19302'}];
 const pc=new RTCPeerConnection({iceServers,bundlePolicy:'max-bundle'});
 const p={user,sid:info.sid,pc,tile:tile(c,user,info.name),waiting:[],initiator:c.user<user};
 c.peers.set(user,p);p.tile.label.textContent='جاري الاتصال';
 const remote=new MediaStream();
 pc.ontrack=({track})=>{remote.addTrack(track);p.tile.attach(remote)};
 pc.onicecandidate=({candidate})=>{if(candidate)signal(c,p,{type:'candidate',candidate:candidate.toJSON()})};
 pc.onconnectionstatechange=()=>{
   if(['disconnected','failed'].includes(pc.connectionState))p.tile.label.textContent='انقطع الاتصال';
   if(pc.connectionState==='connected'){p.tile.label.textContent=p.muted?'مكتوم':'';status(c)}
 };
 if(p.initiator){
   pc.addTransceiver(c.stream.getAudioTracks()[0],{direction:'sendrecv',streams:[c.stream]});
   if(c.room.video)p.camera=pc.addTransceiver(c.stream.getVideoTracks()[0]||'video',{direction:'sendrecv',streams:[c.stream]}).sender;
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
function retry(c){
 for(const p of c.peers.values()){
   if(p.pc.connectionState==='connected')continue;
   if(p.initiator)offer(c,p).catch(()=>{});
   else signal(c,p,{type:'retry'});
 }
 c.start=Date.now();schedule(c,0);
}
async function handle(c,p,data){
 const pc=p.pc;
 if(data.type==='candidate'){
   if(!pc.remoteDescription)p.waiting.push(data.candidate);
   else await pc.addIceCandidate(data.candidate);return;
 }
 if(data.type==='retry'){if(p.initiator)await offer(c,p);return}
 if(data.type!==(p.initiator?'answer':'offer'))return;
 await pc.setRemoteDescription(data);
 if(!p.initiator){
   for(const t of pc.getTransceivers()){
     const video=t.receiver.track.kind==='video';
     if(video&&!c.room.video){t.direction='inactive';continue}
     t.direction='sendrecv';
     if(video)p.camera=t.sender;
     await t.sender.replaceTrack((video?c.stream.getVideoTracks():c.stream.getAudioTracks())[0]||null);
   }
   await pc.setLocalDescription(await pc.createAnswer());
   await signal(c,p,{type:'answer',sdp:pc.localDescription.sdp});
 }
 for(const candidate of p.waiting.splice(0))await pc.addIceCandidate(candidate).catch(()=>{});
}
