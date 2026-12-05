const cdn='https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/6.0.1/';
let loading=null;
function library(){
 if(window.Tesseract)return Promise.resolve(window.Tesseract);
 if(!loading)loading=new Promise((resolve,reject)=>{
   const s=document.createElement('script');s.src=cdn+'tesseract.min.js';s.crossOrigin='anonymous';s.integrity='sha384-r1ru3tcf6FhnCFR4B7pIFG+BhFF9LlFtz/P1y4pblWn3AGs9y3lBx5SKLNf4+rED';
   s.onload=()=>resolve(window.Tesseract);s.onerror=()=>{loading=null;s.remove();reject(Error('تحميل أدوات القراءة محتاج اتصال. تقدر تكمّل يدوي.'))};document.head.append(s);
 });
 return loading;
}
const labels={name:/^(?:اسم (?:الأم|الام|ولي الأمر|ولى الامر|ولي الامر)|اسم الأم\s*\/\s*ولي الأمر)\s*[:：ـ-]+\s*(.+)$/u,father:/^اسم (?:الأب|الاب)\s*[:：ـ-]+\s*(.+)$/u,address:/^العنوان(?: بالتفصيل)?\s*[:：ـ-]+\s*(.+)$/u,region:/^المنطقة\s*[:：ـ-]+\s*(.+)$/u,job:/^(?:الوظيفة|عمل ولي الأمر)\s*[:：ـ-]+\s*(.+)$/u};
export function localFields(text){
 const result={isForm:true,children:[],uncertain:[]};
 const lines=String(text).split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 for(const line of lines){for(const [key,exp] of Object.entries(labels)){const value=line.match(exp)?.[1]?.trim();if(value&&!result[key]&&value.length<180)result[key]=value}}
 const digits=String(text).replace(/[٠-٩]/g,ch=>'٠١٢٣٤٥٦٧٨٩'.indexOf(ch));
 const ids=[...new Set(digits.match(/(?<!\d)[23]\d{13}(?!\d)/g)||[])],phones=[...new Set(digits.match(/(?<!\d)01[0125]\d{8}(?!\d)/g)||[])];
 if(ids.length===1)result.nationalId=ids[0];if(phones.length===1)result.mobile=phones[0];
 result.uncertain=Object.keys(result).filter(k=>!['isForm','children','uncertain'].includes(k));return result;
}
export async function localRead(blob,update,signal){
 const engine=await library();signal.throwIfAborted();
 const remote=await fetch(cdn+'worker.min.js',{integrity:'sha384-Xz8ctHtZgH/eWwOqd6igOU/kepnilz4dowW84REE2KL9DtDbxEnd/xxYhzBhNCzd',signal});
 if(!remote.ok)throw Error('تعذّر تحميل أداة القراءة. جرّب نفس الصورة لما الاتصال يرجع.');
 const workerUrl=URL.createObjectURL(new Blob([await remote.arrayBuffer()],{type:'text/javascript'}));
 let worker;
 const cancel=()=>{if(worker)void worker.terminate()};
 signal.addEventListener('abort',cancel,{once:true});
 try{
  worker=await engine.createWorker('ara',1,{workerPath:workerUrl,workerBlobURL:false,corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@6.0.0',langPath:'https://cdn.jsdelivr.net/npm/@tesseract.js-data/ara@1.0.0/4.0.0_best_int',logger:m=>{if(!signal.aborted&&m.status==='recognizing text')update('قراءة على الجهاز · '+Math.round(m.progress*100)+'٪')}});
  signal.throwIfAborted();
  const {data}=await worker.recognize(blob);return {data:localFields(data.text),text:String(data.text||'')};
 }finally{signal.removeEventListener('abort',cancel);if(worker)await worker.terminate().catch(()=>{});URL.revokeObjectURL(workerUrl)}
}
