// The launcher's transform is relative to its safe-area-aware CSS position.
let dock;
try { dock=JSON.parse(localStorage.getItem('qiyam-robot-position')) } catch {}
let dispose;
export function mountRobot(button,open){
  dispose?.();
  const life=new AbortController();
  dispose=()=>life.abort();
  let origin,drag,ignoreClick=false;
  function bounds(){
    const rect=button.getBoundingClientRect();
    const style=getComputedStyle(button);
    const left=parseFloat(style.left),top=parseFloat(style.top);
    const edge=button.closest(".shell").querySelector("main").getBoundingClientRect().right;
    return {left,top,width:Math.max(0,Math.min(innerWidth,edge)-2*left-rect.width),height:Math.max(0,top-76)};
  }
  const clamp=(x,end)=>Math.min(end,Math.max(0,x));
  function move(x,y){
    button.style.transform='translate3d('+x+'px,'+y+'px,0)';
    button.style.setProperty('--look',x>origin.width/2?'-2px':'2px');
  }
  function place(){
    if(!button.isConnected){dispose();return}
    origin=bounds();
    if(dock&&Number.isFinite(dock.y))move(dock.right?origin.width:0,-origin.height*clamp(dock.y,1));
  }
  function save(x,y){
    button.classList.add('was-moved');
    dock={right:x>origin.width/2,y:origin.height?clamp(-y/origin.height,1):0};
    move(dock.right?origin.width:0,-origin.height*dock.y);
    try{localStorage.setItem('qiyam-robot-position',JSON.stringify(dock))}catch{}
  }
  button.title='اسأل قيم · اسحبني لأي جانب';
  button.setAttribute('aria-description','اسحب لتغيير المكان أو استخدم الأسهم. اضغط لفتح المساعد.');
  button.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    ignoreClick=false;
    origin=bounds();
    const rect=button.getBoundingClientRect();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:rect.left-origin.left,top:rect.top-origin.top};
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!ignoreClick&&Math.hypot(dx,dy)<6)return;
    ignoreClick=true;
    button.classList.add('is-dragging');
    drag.toX=clamp(drag.left+dx,origin.width);
    drag.toY=-clamp(-drag.top-dy,origin.height);
    move(drag.toX,drag.toY);
  });
  function finish(e){
    if(!drag||drag.id!==e.pointerId)return;
    button.classList.remove('is-dragging');
    if(ignoreClick&&e.type==='pointerup')save(drag.toX,drag.toY);
    else place();
    drag=null;
  }
  for(const type of ['pointercancel','pointerup','lostpointercapture'])button.addEventListener(type,finish);
  button.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    origin=bounds();
    const rect=button.getBoundingClientRect();
    save(e.key==='ArrowLeft'?0:e.key==='ArrowRight'?origin.width:rect.left-origin.left,
      rect.top-origin.top+(e.key==='ArrowUp'?-48:e.key==='ArrowDown'?48:0));
  });
  button.addEventListener('click',e=>{
    if(!ignoreClick||e.detail===0)open();
    ignoreClick=false;
  });
  window.addEventListener('resize',place,{signal:life.signal});
  if(dock)place();
}
