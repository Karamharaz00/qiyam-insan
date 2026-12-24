// Only a temporary preview. The original storage object and document viewer stay untouched.
// The detector runs in an opaque-origin frame without account/session access.
// Load model files before passing in any pixels, then disable network requests.
async function visionFrame(){
 const channel=new Promise(resolve=>addEventListener("message",function receive(e){
   if(e.source!==parent||!e.ports[0])return;
   removeEventListener("message",receive);
   resolve(e.ports[0]);
 }));
 const port=await channel;
 try{
   const base="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
   const models="https://storage.googleapis.com/mediapipe-models/";
   const {FilesetResolver,FaceDetector,ImageSegmenter}=await import(base+"/vision_bundle.mjs");
   const wasm=await FilesetResolver.forVisionTasks(base+"/wasm");
   const detector=await FaceDetector.createFromOptions(wasm,{
     baseOptions:{modelAssetPath:models+"face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite"},
     runningMode:"IMAGE",minDetectionConfidence:.45
   });
   const segmenter=await ImageSegmenter.createFromOptions(wasm,{
     baseOptions:{modelAssetPath:models+"image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite"},
     runningMode:"IMAGE",outputCategoryMask:false,outputConfidenceMasks:true
   });
   const lock=document.createElement("meta");
   lock.httpEquiv="Content-Security-Policy";
   lock.content="default-src 'none'; connect-src 'none'; script-src 'wasm-unsafe-eval'; form-action 'none'; base-uri 'none'";
   document.head.append(lock);
   const input=document.createElement("canvas");
   port.onmessage=({data:{id,pixels}})=>{
     let output=null;
     try{
       input.width=pixels.width;input.height=pixels.height;
       input.getContext("2d").putImageData(pixels,0,0);
       const faces=detector.detect(input).detections;
       if(faces.length===1&&faces[0].categories[0]?.score>=.78){
         const box=faces[0].boundingBox;
         segmenter.segment(input,result=>{
           const masks=result.confidenceMasks;
           const mask=masks?.length===1?masks[0]:masks?.[1];
           if(mask)output={box,alpha:mask.getAsFloat32Array().slice(),width:mask.width,height:mask.height};
         });
       }
     }catch{output=null}
     input.width=1;
     port.postMessage({id,output},output?[output.alpha.buffer]:[]);
   };
   port.postMessage({ready:true});
 }catch{port.postMessage({ready:false})}
}

let engine,serial=0,retryAfter=0;
// A temporary download failure should not disable white portraits for the entire session.
function getEngine(){
 if(engine)return engine;
 if(Date.now()<retryAfter)return null;
 engine=startEngine().catch(()=>null).then(analyze=>{
   if(!analyze){engine=null;retryAfter=Date.now()+15000}
   return analyze;
 });
 return engine;
}
window.addEventListener("online",()=>{retryAfter=0});
function startEngine(){
 return new Promise(resolve=>{
   const frame=document.createElement("iframe");
   frame.hidden=true;
   frame.setAttribute("aria-hidden","true");
   frame.setAttribute("sandbox","allow-scripts");
   frame.referrerPolicy="no-referrer";
   const {port1,port2}=new MessageChannel();
   const pending=new Map();
   function stop(){
     clearTimeout(timer);port1.close();frame.remove();
     for(const finish of pending.values())finish(null);
     pending.clear();resolve(null);
   }
   const timer=setTimeout(stop,45000);
   function analyze(pixels){
     return new Promise(done=>{
       const id=++serial;
       const timeout=setTimeout(()=>{pending.delete(id);done(null)},8000);
       pending.set(id,result=>{clearTimeout(timeout);done(result)});
       port1.postMessage({id,pixels},[pixels.data.buffer]);
     });
   }
   port1.onmessage=({data})=>{
     if(data.ready===false)return stop();
     if(data.ready){clearTimeout(timer);resolve(analyze);return}
     pending.get(data.id)?.(data.output);
     pending.delete(data.id);
   };
   frame.onload=()=>frame.contentWindow.postMessage("init","*",[port2]);
   frame.srcdoc='<meta name="referrer" content="no-referrer"><body><script>('+visionFrame.toString()+')()<\/script>';
   document.body.append(frame);
 });
}

function surface(width,height){
 const c=document.createElement("canvas");
 c.width=width;c.height=height;
 return c;
}

// Retain the existing 4:5 slots. Scale both axes equally and never whiten the face box.
function compose(source,result){
 if(!result)return null;
 const {box,alpha,width,height}=result;
 if(!box||!alpha||width*height!==alpha.length||width<2||height<2)return null;
 const {originX:x,originY:y,width:w,height:h}=box;
 if(![x,y,w,h].every(Number.isFinite)||w<30||h<30||x<0||y<0||
    x+w>source.width||y+h>source.height||w/h<.58||w/h>1.55)return null;
 const cx=x+w/2,cy=y+h/2;
 const scale=Math.min(160/w,200/h);
 const left=120-cx*scale,top=140-cy*scale;
 const output=surface(240,300),ctx=output.getContext("2d");
 ctx.fillStyle="#fff";ctx.fillRect(0,0,240,300);
 ctx.drawImage(source,left,top,source.width*scale,source.height*scale);
 const image=ctx.getImageData(0,0,240,300),rgba=image.data;
 let core=0,solid=0,background=0;
 for(let j=0;j<300;j++)for(let i=0;i<240;i++){
   const sx=(i+.5-left)/scale,sy=(j+.5-top)/scale;
   if(sx<0||sx>=source.width||sy<0||sy>=source.height)continue;
   const u=Math.floor(sx*width/source.width),v=Math.floor(sy*height/source.height);
   const confidence=alpha[v*width+u];
   if(!Number.isFinite(confidence))return null;
   const dx=Math.abs(sx-cx)/w,dy=Math.abs(sy-cy)/h;
   if(dx<.34&&dy<.35){core++;if(confidence>.7)solid++}
   if(dx<=.54&&dy<=.55)continue;
   if(confidence<.2)background++;
   const keep=Math.max(0,Math.min(1,(confidence-.18)/.56));
   if(keep===1)continue;
   const k=4*(j*240+i);
   for(let c=k;c<k+3;c++)rgba[c]=255-(255-rgba[c])*keep;
 }
 if(!core||solid/core<.90||background<360)return null;
 ctx.putImageData(image,0,0);
 return output.toDataURL("image/png");
}

export async function preview(img,valid){
 try{
   if(!valid()||!window.MessageChannel)return null;
   const factor=Math.min(1,640/Math.max(img.naturalWidth,img.naturalHeight));
   const source=surface(Math.round(img.naturalWidth*factor),Math.round(img.naturalHeight*factor));
   const ctx=source.getContext("2d");
   ctx.drawImage(img,0,0,source.width,source.height);
   img=null; // Do not hold a full-resolution document while the models load.
   const analyze=await getEngine();
   if(!analyze||!valid())return null;
   const result=await analyze(ctx.getImageData(0,0,source.width,source.height));
   return valid()?compose(source,result):null;
 }catch{return null}
}
