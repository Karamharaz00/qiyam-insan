import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const root=new URL('../',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8');
const scope='https://example.test/qiyam-insan/';

test('versioned assets match all entry points, including the offline home banner',async()=>{
  const handlers={},cache=new Set();
  const self={registration:{scope},location:new URL(scope),skipWaiting(){},
    addEventListener(name,fn){handlers[name]=fn}};
  const caches={
    open:async()=>({addAll:async requests=>{
      for(const req of requests){
        const url=new URL(req.url);
        const file=url.pathname.slice(new URL(scope).pathname.length)||'index.html';
        assert.ok(read(file).length,file);
        cache.add(url.href);
      }
    }}),
    match:async key=>cache.has(new URL(key.url||key,scope).href)?'cached':undefined
  };
  const Request=class {constructor(file){this.url=new URL(file,scope).href}};
  vm.runInNewContext(read('sw.js'),{self,URL,Request,caches,fetch:async()=>{throw Error('offline')}});
  let ready;
  handlers.install({waitUntil:p=>{ready=p}});
  await ready;
  const sources=['index.html','app.js','workspace-features.js','ramadan.js'].map(read).join('\n');
  for(const file of ['style.css','app.js','workspace-features.js','document-upload.js','ramadan.js','dashboard-ramadan.webp']){
    const asset=[...cache].find(url=>new URL(url).pathname.endsWith('/'+file));
    assert.ok(asset,file);
    const search=new URL(asset).search;
    assert.match(search,/^\?v=\d+$/);
    assert.ok(sources.includes(file+search),file);
    let response;
    handlers.fetch({request:{url:asset,method:'GET'},respondWith:p=>{response=p}});
    assert.equal(await response,'cached');
  }
  let home;
  handlers.fetch({request:{url:scope+'?tab=home',method:'GET',mode:'navigate'},respondWith:p=>{home=p}});
  assert.equal(await home,'cached');
  for(const url of [scope+'app.js?v=old',scope+'family-documents/file.pdf','https://example.test/another-app/app.js']){
    handlers.fetch({request:{url,method:'GET'},respondWith:()=>assert.fail('unexpected cache lookup for '+url)});
  }
});
