// Only a temporary preview. The original storage object and document viewer stay untouched.
// The detector runs in an opaque-origin frame without account/session access.
// Load model files before passing in any pixels, then disable network requests.
// Rotate the whole image around its centre. Expand the canvas to retain all four corners.
function turn(source,angle){
 if(!angle)return source;
 const c=document.createElement("canvas");
 const cs=Math.abs(Math.cos(angle)),sn=Math.abs(Math.sin(angle));
 c.width=Math.ceil(cs*source.width+sn*source.height-1e-7);
 c.height=Math.ceil(sn*source.width+cs*source.height-1e-7);
 const ctx=c.getContext("2d");
 ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);
 ctx.translate(c.width/2,c.height/2);
 ctx.rotate(angle);
 ctx.drawImage(source,-source.width/2,-source.height/2);
 return c;
}

async function visionFrame(turn){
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
   }).catch(()=>null);
   const lock=document.createElement("meta");
   lock.httpEquiv="Content-Security-Policy";
   lock.content="default-src 'none'; connect-src 'none'; script-src 'wasm-unsafe-eval'; form-action 'none'; base-uri 'none'";
   document.head.append(lock);
   const input=document.createElement("canvas");
   function upright(){
     // The decoder already handled EXIF. A wide photo can still be upright.
     for(const q of [0,1,-1,2]){
       let angle=q*Math.PI/2;
       let canvas=turn(input,angle);
       const faces=detector.detect(canvas).detections;
       if(faces.length>1)return null;
       const face=faces[0];
       if(!face?.boundingBox||!(face.categories[0]?.score>=.78))continue;
       const [a,b,,mouth]=face.keypoints||[];
       if(!a||!b||!mouth)continue;
       const dx=(b.x-a.x)*canvas.width,dy=(b.y-a.y)*canvas.height;
       const span=Math.hypot(dx,dy);
       const drop=(mouth.y-(a.y+b.y)/2)*canvas.height;
       if(!(span>.16*face.boundingBox.width&&drop>.35*span&&Math.abs(dx)>Math.abs(dy)))continue;
       let box=face.boundingBox;
       const roll=Math.atan(dy/dx);
       if(Math.abs(roll)>Math.PI/60){
         // Only straighten when the eyes and the second detection agree.
         const aligned=turn(input,angle-roll);
         const next=detector.detect(aligned).detections;
         if(next.length>1)return null;
         const hit=next[0],p=hit?.keypoints;
         if(hit?.boundingBox&&hit.categories[0]?.score>=.78&&p?.length>=4&&
            Math.abs((p[1].y-p[0].y)*aligned.height)<.10*span&&p[3].y>p[0].y){
           canvas=aligned;box=hit.boundingBox;angle-=roll;
         }
       }
       return {box,angle,canvas};
     }
     return null;
   }
   port.onmessage=({data:{id,pixels}})=>{
     let output=null;
     try{
       input.width=pixels.width;input.height=pixels.height;
       input.getContext("2d").putImageData(pixels,0,0);
       const pose=upright();
       if(pose){
         const {box,angle,canvas}=pose;
         output={box,angle};
         segmenter?.segment(canvas,result=>{
           const masks=result.confidenceMasks;
           const mask=masks?.length===1?masks[0]:masks?.[1];
           if(mask)output={box,angle,alpha:mask.getAsFloat32Array().slice(),width:mask.width,height:mask.height};
         });
       }
     }catch{ /* A confirmed rotation remains useful if segmentation fails. */ }
     input.width=1;
     port.postMessage({id,output},output?.alpha?[output.alpha.buffer]:[]);
   };
   port.postMessage({ready:true});
 }catch{port.postMessage({ready:false})}
}

let engine,serial=0;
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
   frame.srcdoc='<meta name="referrer" content="no-referrer"><body><script>('+visionFrame.toString()+')('+turn.toString()+')<\/script>';
   document.body.append(frame);
 });
}

function surface(width,height){
 const c=document.createElement("canvas");
 c.width=width;c.height=height;
 return c;
}

// Measure connected foreground from the crown down to just below the chin.
// The outer shoulders may leave the frame, the head covering must fit inside it.
function outline(source,result){
 const {box,alpha,width,height}=result;
 if(!box||!alpha||width*height!==alpha.length||width<2||height<2)return null;
 const {originX:x,originY:y,width:w,height:h}=box;
 if(![x,y,w,h].every(Number.isFinite)||w<30||h<30||x<0||y<0||
    x+w>source.width||y+h>source.height||w/h<.58||w/h>1.55)return null;
 const cx=x+w/2,cy=y+h/2;
 const sx=width/source.width,sy=height/source.height;
 const mid=Math.floor(cx*sx),mx=w*sx,my=h*sy;
 const minRow=Math.max(0,Math.floor(cy*sy-1.7*my));
 const maxRow=Math.min(height-1,Math.ceil(cy*sy+.65*my));
 let core=0,solid=0,crown=height,extent=0;
 const edges=[];
 for(let j=maxRow;j>=minRow;j--){
   const row=j*width;
   if(Math.abs(j-cy*sy)<.34*my){
     for(let i=Math.floor(mid-.33*mx);i<=mid+.33*mx;i++){
       core++;if(alpha[row+i]>.70)solid++;
     }
   }
   // Bridge small holes within fabric, but ignore isolated background specks.
   const edge=dir=>{
     let last=mid;
     for(let i=mid;i>=0&&i<width;i+=dir){
       if(alpha[row+i]>.13)last=i;
       if(Math.abs(i-last)>Math.max(2,.10*mx))break;
     }
     return last;
   };
   const l=edge(-1),r=edge(1);
   if(r-l<.10*mx)continue;
   edges[j]=[l,r];
   crown=j;
   extent=Math.max(extent,mid-l+1,r-mid+1);
 }
 if(!core||solid/core<.9||!extent)return null;
 const rise=cy-crown/sy,half=extent/sx;
 // Do not trust a mask that cuts into the face or fills the entire background.
 if(rise<.53*h||half<.53*w||half>1.65*w||rise>1.67*h)return null;
 return {cx,cy,w,h,rise,half,edges,sx,sy};
}

function compose(raw,result){
 if(!result)return null;
 const source=turn(raw,result.angle);
 const bounds=outline(source,result);
 const canvas=surface(240,300),ctx=canvas.getContext("2d");
 ctx.fillStyle="#fff";ctx.fillRect(0,0,240,300);
 if(!bounds){
   if(!result.angle)return null;
   const fit=Math.min(240/source.width,300/source.height);
   const w=source.width*fit,h=source.height*fit;
   ctx.drawImage(source,(240-w)/2,(300-h)/2,w,h);
   return canvas.toDataURL("image/png");
 }
 const {cx,cy,w,h,rise,half,edges,sx,sy}=bounds;
 // At least 22 px over the crown and 15 px on either side, plus shoulder room.
 const scale=Math.min(128/w,145/h,105/half,278/(rise+1.20*h));
 const left=120-cx*scale,top=Math.max(131,rise*scale+22)-cy*scale;
 ctx.imageSmoothingQuality="high";
 ctx.drawImage(source,left,top,source.width*scale,source.height*scale);
 const image=ctx.getImageData(0,0,240,300),rgba=image.data;
 const {alpha,width}=result;
 let background=0;
 for(let j=0;j<300;j++)for(let i=0;i<240;i++){
   const px=(i+.5-left)/scale,py=(j+.5-top)/scale;
   if(px<0||px>=source.width||py<0||py>=source.height)continue;
   const u=Math.floor(px*sx),v=Math.floor(py*sy),confidence=alpha[v*width+u];
   if(!Number.isFinite(confidence))return null;
   // Preserve the actual face pixels, and fill accidental holes inside the scarf.
   if(Math.abs(px-cx)<=.54*w&&Math.abs(py-cy)<=.55*h)continue;
   const range=edges[v];
   if(range&&u>range[0]+1&&u<range[1]-1)continue;
   if(confidence<.15)background++;
   const keep=Math.max(0,Math.min(1,(confidence-.08)/.50));
   if(keep===1)continue;
   const k=4*(j*240+i);
   for(let c=k;c<k+3;c++)rgba[c]=255-(255-rgba[c])*keep;
 }
 if(background>=360)ctx.putImageData(image,0,0);
 return canvas.toDataURL("image/png");
}

export async function preview(img,valid){
 try{
   if(!valid()||!window.MessageChannel)return null;
   const factor=Math.min(1,640/Math.max(img.naturalWidth,img.naturalHeight));
   const source=surface(Math.round(img.naturalWidth*factor),Math.round(img.naturalHeight*factor));
   const ctx=source.getContext("2d");
   ctx.drawImage(img,0,0,source.width,source.height);
   img=null; // Do not hold a full-resolution document while the models load.
   const analyze=await (engine??=startEngine());
   if(!analyze||!valid())return null;
   const result=await analyze(ctx.getImageData(0,0,source.width,source.height));
   return valid()?compose(source,result):null;
 }catch{return null}
}
