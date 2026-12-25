import test from 'node:test';
import assert from 'node:assert/strict';
import {maxDocumentBytes,prepareDocument,sendDocument} from '../document-upload.js';

test('small photos and PDFs keep the selected bytes, including files with a missing MIME type',async()=>{
  for(const [name,source,type] of [['scan.JPG','','image/jpeg'],['a.jpeg','image/jpg','image/jpeg'],['a.png','image/png','image/png'],['scan.webp','image/webp','image/webp'],['ورق.pdf','application/octet-stream','application/pdf']]){
    const file=new File([new Uint8Array([4,5,6])],name,{type:source});
    const staged=await prepareDocument('cardfront',file);
    assert.equal(staged.name,name);
    assert.equal(staged.type,type);
    assert.deepEqual(await staged.arrayBuffer(),await file.arrayBuffer());
  }
});

test('invalid or unreadable documents explain what needs changing',async()=>{
  await assert.rejects(prepareDocument('photo',new File(['pdf'],'x.pdf')),/صورة لولي الأمر/);
  await assert.rejects(prepareDocument('birth',new File([],'empty.png')),/فاضي/);
  await assert.rejects(prepareDocument('other',new File(['svg'],'x.svg',{type:'image/svg+xml'})),/غير مدعومة/);
  await assert.rejects(prepareDocument('death',{type:'application/pdf',size:maxDocumentBytes+1}),/PDF أكبر/);
  await assert.rejects(prepareDocument('photo',{type:'image/jpeg',size:10,arrayBuffer:async()=>{throw Error()}}),/قراءة الملف/);
});

test('a dropped reply or a duplicate on retry can only succeed if the same object is listed',async()=>{
  for(const error of [new TypeError('network'),{status:409},{status:400,code:'Duplicate'}]){
    let writes=0,checks=0;
    await sendDocument(async()=>{writes++;throw error},async()=>{checks++;return true});
    assert.equal(writes,1);
    assert.equal(checks,1);
  }
  await assert.rejects(sendDocument(async()=>{throw {status:409}},async()=>false),/409/);
});

test('one bounded retry if the first request never reached storage',async()=>{
  let writes=0;
  await sendDocument(async()=>{if(++writes===1)throw {status:503}},async()=>false);
  assert.equal(writes,2);
});

test('permission, quota, size and session errors are surfaced without repeat uploads',async()=>{
  for(const [status,message] of [[401,/الدخول/],[402,/التخزين/],[403,/مسموح/],[413,/ميجابايت/],[415,/صيغة/],[429,/محاولات/]]){
    let writes=0;
    await assert.rejects(sendDocument(async()=>{writes++;throw {status:400,storageStatus:status}},async()=>false),message);
    assert.equal(writes,1);
  }
});
