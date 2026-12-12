// Audio-only recovery when the ICE route fails. Only public keys go through the
// authenticated, session-bound call mailbox. Never put sound or keys in chat.
import {RealtimeClient} from './realtime.js';
const b64=data=>btoa(String.fromCharCode(...new Uint8Array(data)));
const bytes=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));
const curve={name:'ECDH',namedCurve:'P-256'};
const encode=new TextEncoder();
const rate=12000;
const decode=Float32Array.from({length:256},(_,i)=>Math.sign(i-128)*(256**(Math.abs(i-128)/127)-1)/255);
const compress=x=>128+Math.round(Math.sign(x)*127*Math.log1p(255*Math.min(1,Math.abs(x)))/Math.log(256));
const interval=[0,160,220,360,560,850];

async function agree(pair,remote,context){
 const pub=await crypto.subtle.importKey('raw',bytes(remote),curve,false,[]);
 const secret=await crypto.subtle.deriveBits({name:'ECDH',public:pub},pair.privateKey,256);
 const master=await crypto.subtle.importKey('raw',secret,'HKDF',false,['deriveBits']);
 const material=new Uint8Array(await crypto.subtle.deriveBits({
   name:'HKDF',hash:'SHA-256',salt:encode.encode(context),info:encode.encode('qiyam voice v1')
 },master,768));
 const key=off=>crypto.subtle.importKey('raw',material.slice(off,off+32),'AES-GCM',false,['encrypt','decrypt']);
 return {keys:await Promise.all([key(0),key(32)]),topic:'qa-'+b64(material.slice(64)).replaceAll('/','_').replaceAll('+','-').replaceAll('=','')};
}
function nonce(n){
 const iv=new Uint8Array(12);
 new DataView(iv.buffer).setUint32(8,n);
 return iv;
}

export function backupAudio(app,c,signal){
 const ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
 const client=new RealtimeClient(app.config.url.replace(/^http/,'ws').replace(/\/$/,'')+'/realtime/v1',{
   params:{apikey:app.config.key},vsn:'1.0.0'
 });
 const pipes=new Map();
 let active=true,source,processor,mic,buffer=[],count=0,token;
 function auth(){
   const next=app.session()?.access_token;
   if(next&&next!==token){token=next;client.setAuth(token).catch(()=>{})}
 }
 function live(p,b){return active&&pipes.get(p)===b&&c.peers.get(p.user)===p}
 function allowed(){return active&&!c.locked&&Date.now()-c.lastOK<15000&&mic?.enabled&&mic.readyState==='live'&&!mic.muted}
 function discard(){buffer=[];count=0}
 function feed(samples){
   if(!allowed()||!Array.from(pipes.values()).some(b=>b.want&&Date.now()-b.heard<4500)){discard();return}
   buffer.push(samples);count+=samples.length;
   if(count<ctx.sampleRate*(interval[c.peers.size]||850)/1000)return;
   const input=new Float32Array(count);
   let pos=0;
   for(const part of buffer){input.set(part,pos);pos+=part.length}
   discard();
   const stride=ctx.sampleRate/rate,packet=new Uint8Array(Math.floor(input.length/stride));
   let start=0;
   for(let i=0;i<packet.length;i++){
     const end=Math.floor((i+1)*stride);
     let sum=0;
     for(let j=start;j<end;j++)sum+=input[j];
     packet[i]=compress(sum/(end-start));start=end;
   }
   for(const [p,b] of pipes)if(b.want&&Date.now()-b.heard<4500)send(p,b,packet);
 }
 function update(){
   discard();
   const track=c.stream.getAudioTracks()[0];
   if(track!==mic){
     source?.disconnect();source=null;mic=track;
     if(mic&&processor){
       source=ctx.createMediaStreamSource(new MediaStream([mic]));
       source.connect(processor);
     }
   }
   for(const [p,b] of pipes){
     if(c.controls?.[p.user]?.locked||p.direct)flush(b);
     if(b.lastMic!==!!allowed()){b.lastMic=!!allowed();send(p,b)}
   }
 }
 async function setup(){
   try{
     const url=URL.createObjectURL(new Blob([`// Collect small mono frames from the already-authorized call stream.
class VoiceFrames extends AudioWorkletProcessor {
 constructor(){
   super();
   this.block=new Float32Array(2048);
   this.at=0;
 }
 process(inputs){
   const samples=inputs[0]?.[0];
   if(samples)for(const sample of samples){
     this.block[this.at++]=sample;
     if(this.at===this.block.length){
       this.port.postMessage(this.block);
       this.at=0;
     }
   }
   // Leave the monitor output silent.
   return true;
 }
}
registerProcessor('qi-voice-frames',VoiceFrames);
`],{type:'text/javascript'}));
     let timer;
     try{
       await Promise.race([ctx.audioWorklet.addModule(url),new Promise((_,reject)=>{timer=setTimeout(reject,1800)})]);
     }finally{clearTimeout(timer);URL.revokeObjectURL(url)}
     if(!active)return;
     processor=new AudioWorkletNode(ctx,'qi-voice-frames',{channelCount:1,channelCountMode:'explicit'});
     processor.port.onmessage=e=>feed(e.data);
   }catch{
     if(!active)return;
     processor=ctx.createScriptProcessor(2048,1,1);
     processor.onaudioprocess=e=>feed(e.inputBuffer.getChannelData(0).slice());
   }
   processor.connect(ctx.destination);
   mic=null;update();
 }
 function flush(b){
   for(const n of b.playing)try{n.stop()}catch{}
   b.playing.clear();b.next=0;
 }
 function play(p,b,data){
   if(p.direct||c.controls?.[p.user]?.locked||ctx.state!=='running'||Date.now()-c.lastOK>15000)return;
   const audio=ctx.createBuffer(1,data.length,rate),dst=audio.getChannelData(0);
   for(let i=0;i<data.length;i++)dst[i]=decode[data[i]];
   const now=ctx.currentTime;
   if(b.next>now+audio.duration+.4)flush(b);
   const node=ctx.createBufferSource();
   node.buffer=audio;node.connect(ctx.destination);
   node.onended=()=>b.playing.delete(node);
   b.playing.add(node);
   const at=b.next>=now?b.next:now+.09;
   node.start(at);b.next=at+audio.duration;
 }
 async function send(p,b,audio){
   if(!processor||!live(p,b)||!b.joined||!client.isConnected()||b.tx>=0xffffffff||b.busy)return;
   if(audio&&!allowed())return;
   const n=++b.tx,plain=new Uint8Array(1+(audio?.length||0));
   plain[0]=(p.direct?0:1)|(allowed()?2:0);
   if(audio)plain.set(audio,1);
   b.busy=true;
   try{
     const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce(n)},b.sendKey,plain);
     if(!live(p,b)||!b.joined||!client.isConnected()||(audio&&!allowed()))return;
     b.sent=Date.now();
     await b.channel.send({type:'broadcast',event:'v',payload:{n,data:b64(cipher)}});
   }catch{}finally{b.busy=false}
 }
 async function receive(p,b,payload){
   try{
     const {n,data}=payload;
     if(!Number.isInteger(n)||n<=b.rx||n>0xffffffff||typeof data!=='string'||data.length>24000)return;
     const frame=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:nonce(n)},b.receiveKey,bytes(data)));
     if(!live(p,b)||n<=b.rx||!frame.length)return;
     b.rx=n;b.heard=Date.now();b.want=!!(frame[0]&1);
     b.muted=!(frame[0]&2);
     if(b.muted)flush(b);
     else if(frame.length>1){b.audio=b.heard;play(p,b,frame.subarray(1))}
   }catch{} // Unauthenticated, tampered or late frames are discarded.
 }
 async function open(p,remote){
   if(!active||c.peers.get(p.user)!==p)return;
   let b=pipes.get(p);
   if(!b){
     b={tx:0,rx:0,sent:0,heard:0,asked:0,playing:new Set(),next:0,
       pair:crypto.subtle.generateKey(curve,false,['deriveBits'])};
     pipes.set(p,b);
   }
   const pair=await b.pair;
   if(!live(p,b))return;
   const now=Date.now();
   if(!b.heard&&now-b.asked>(remote?950:4000)){
     b.asked=now;
     const key=b64(await crypto.subtle.exportKey('raw',pair.publicKey));
     if(live(p,b))signal(c,p,{type:'retry',voice:1,key});
   }
   if(!remote||b.channel||b.opening)return;
   b.opening=true;
   try{
     const order=p.initiator?0:1;
     const context=JSON.stringify([c.room.id,...[c.sid,p.sid].sort()]);
     const {keys,topic}=await agree(pair,remote,context);
     if(!live(p,b))return;
     b.sendKey=keys[order];b.receiveKey=keys[1-order];
     auth();
     b.channel=client.channel(topic);
     b.channel.on('broadcast',{event:'v'},msg=>receive(p,b,msg.payload)).subscribe(status=>{
       b.joined=status==='SUBSCRIBED';
       if(b.joined)send(p,b);
     });
   }finally{b.opening=false}
 }
 function tick(p,now){
   const b=pipes.get(p);
   if(!b)return false;
   auth();
   if(p.direct&&b.playing.size)flush(b);
   if(now-b.sent>(p.direct&&!b.want?8000:1200)||p.direct!==b.direct){b.direct=p.direct;send(p,b)}
   if(!b.heard&&now-b.asked>4000&&now-p.since<30000)open(p).catch(()=>{});
   if(p.direct||now-b.heard>4600||!b.joined||ctx.state!=='running')return false;
   p.altMuted=b.muted;
   return b.muted||now-b.audio<4200;
 }
 function remove(p){
   const b=pipes.get(p);
   if(!b)return;
   pipes.delete(p);flush(b);
   if(b.channel)client.removeChannel(b.channel).catch(()=>{});
 }
 function close(){
   active=false;
   for(const p of pipes.keys())remove(p);
   source?.disconnect();processor?.disconnect();discard();
   client.disconnect();ctx.close().catch(()=>{});
 }
 function resume(){if(active&&ctx.state!=='running')ctx.resume().catch(()=>{})}
 resume();setup().catch(()=>{});
 function enforce(){
   for(const [p,b] of pipes)if(c.controls?.[p.user]?.locked)flush(b);
 }
 return {open,tick,remove,close,resume,update,enforce,blocked:()=>ctx.state!=='running'&&Array.from(pipes.values()).some(b=>Date.now()-b.heard<4600)};
}
