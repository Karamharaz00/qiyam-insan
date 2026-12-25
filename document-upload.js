// Match the private family-documents bucket. Only make a local JPEG copy if necessary.
export const maxDocumentBytes = 5 * 1024 * 1024;
export const documentExtensions = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','application/pdf':'pdf'};
const types = {jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',pdf:'application/pdf',heic:'image/heic',heif:'image/heif',avif:'image/avif'};

function sourceType(file){
  const type = file.type.toLowerCase();
  if(type==='image/jpg'||type==='image/pjpeg')return 'image/jpeg';
  if(type && type!=='application/octet-stream')return type;
  const ext=file.name?.split('.').pop().toLowerCase();
  return Object.hasOwn(types,ext) ? types[ext] : '';
}

async function jpegCopy(file){
  const url=URL.createObjectURL(file);
  const image=new Image(), canvas=document.createElement('canvas');
  try{
    image.src=url;
    await image.decode();
    const ctx=canvas.getContext('2d',{alpha:false});
    for(const [edge,quality] of [[3200,.92],[2560,.88],[2048,.85]]){
      const scale=Math.min(1,edge/Math.max(image.naturalWidth,image.naturalHeight));
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      ctx.fillStyle='#fff';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const copy=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
      if(copy?.size && copy.size<=maxDocumentBytes){
        const name=(file.name||'document').replace(/\.[^.]*$/,'')+'.jpg';
        return new File([copy],name,{type:'image/jpeg'});
      }
    }
  }catch{
    throw Error('الموبايل مقدرش يجهّز الصورة. اختار نسخة JPG أو PNG أو WebP.');
  }finally{
    URL.revokeObjectURL(url);
    canvas.width=canvas.height=0;
  }
  throw Error('الصورة لسه أكبر من ٥ ميجابايت بعد التصغير. اختار صورة أصغر.');
}

export async function prepareDocument(kind,file){
  if(!file?.size)throw Error('الملف فاضي. اختار ملف تاني.');
  const type=sourceType(file);
  if(type==='application/pdf'){
    if(kind==='photo')throw Error('اختار صورة لولي الأمر بدل ملف PDF.');
    if(file.size>maxDocumentBytes)throw Error('ملف PDF أكبر من ٥ ميجابايت. اختار نسخة أصغر.');
  }else if(!Object.hasOwn(documentExtensions,type)&&!['image/heic','image/heif','image/avif'].includes(type)){
    throw Error('صيغة غير مدعومة. اختار JPG أو PNG أو WebP'+(kind==='photo'?'.':' أو PDF.'));
  }
  if(file.size>maxDocumentBytes || !Object.hasOwn(documentExtensions,type))return jpegCopy(file);
  // Some Android file providers only lend access while the picker is active.
  // Snapshot bytes now so a later save or retry still has the original data.
  try{
    const bytes=await file.arrayBuffer();
    if(bytes.byteLength!==file.size)throw Error();
    return new File([bytes],file.name||'document.'+documentExtensions[type],{type,lastModified:file.lastModified});
  }catch{
    throw Error('تعذّرت قراءة الملف من الموبايل. نزّله على الجهاز واختاره تاني.');
  }
}

export function uploadError(error){
  const status=error?.storageStatus||error?.status;
  if(status===401||error?.code==='InvalidJWT')return 'جلسة الدخول انتهت. سجّل الدخول تاني.';
  if(status===402)return 'خدمة التخزين موقوفة بسبب حد الاستخدام. راجع مسؤول التطبيق.';
  if(status===403||error?.code==='AccessDenied')return 'الحساب مش مسموح له يرفع مستندات للأسرة دي. راجع المسؤول.';
  if(status===413||error?.code==='EntityTooLarge')return 'حجم الملف أكبر من ٥ ميجابايت. اختار نسخة أصغر.';
  if(status===415||error?.code==='InvalidMimeType')return 'صيغة الملف غير مدعومة. راجع نوع الملف.';
  if(status===429)return 'محاولات كتير في وقت قصير. استنى دقيقة وحاول تاني.';
  if(status && status<500)return 'خدمة التخزين رفضت الملف (خطأ '+status+'). راجع الملف والصلاحية.';
  return 'تعذّر تأكيد الرفع. راجع الاتصال وحاول تاني من نفس النافذة.';
}

// Never overwrite. A lost response may mean the first POST already succeeded.
// Retry transient failures using exactly the same object key, including on manual retry.
export async function sendDocument(write,exists,report=()=>{}){
  for(let attempt=0;attempt<2;attempt++){
    report(attempt?'بنعيد محاولة الرفع…':'جاري رفع المستند…');
    try{
      await write();
      return;
    }catch(error){
      const status=error?.storageStatus||error?.status;
      const transient=!status||status===408||status>=500;
      if(transient||status===409||error?.code==='Duplicate'||error?.code==='ResourceAlreadyExists'){
        report('بنتأكد إن المستند اتحفظ…');
        try{if(await exists())return}catch{}
      }
      if(!transient||attempt||globalThis.navigator?.onLine===false)throw Error(uploadError(error));
      await new Promise(resolve=>setTimeout(resolve,650));
    }
  }
}
