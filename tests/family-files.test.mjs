import test from 'node:test';
import assert from 'node:assert/strict';
import {familyGroups,duplicateFamily,basicDocuments} from '../family-files.js';

const sample={name:'أم تجريبية',father:'أب تجريبي',mobile:'01000000000',nationalId:'29001010000001',address:'عنوان تجريبي'};
const row=(id,fields={})=>({id,kind:'family',revision:1,created_at:'2026-01-'+id,data:{...sample,...fields}});

test('one card across lists, retaining both IDs and preferring the file with documents',()=>{
 const a=row('01'),b=row('02',{familyRegister:'monthly',nationalId:'٢٩٠٠١٠١٠٠٠٠٠٠١',name:'ام تَجْرِيبِيَّة'});
 const archived=row('03',{archived:true});
 const index=familyGroups([a,b,archived],id=>id===a.id?4:0);
 assert.deepEqual(index.rows,[a,archived]);
 assert.deepEqual(index.members.get(a.id),[a,b]);
 assert.equal(b.data.familyRegister,'monthly');
 assert.equal(duplicateFamily([a],b.data),a);
 assert.equal(duplicateFamily([a],{...archived.data,archived:false},archived),a);
 assert.equal(duplicateFamily([archived],a.data),archived);
 assert.equal(duplicateFamily([a,b],{...b.data,familyRegister:'bags'},b),undefined);
});
test('replayed pages keep the newest revision of an ID only once',()=>{
 const a=row('01'),b={...a,revision:3};
 assert.deepEqual(familyGroups([b,a,b]).rows,[b]);
});
test('separate identities cannot be joined by a shared phone, name or ambiguous legacy file',()=>{
 const a=row('01'),b=row('02',{nationalId:'29001010000002'}),c=row('03',{nationalId:''});
 assert.equal(familyGroups([c,a,b]).rows.length,3);
 assert.equal(duplicateFamily([a],b.data),undefined);
 const different=row('04',{name:'ولي آخر',father:'اسم آخر',address:'شارع مختلف'});
 assert.equal(familyGroups([a,different]).rows.length,2);
 assert.equal(duplicateFamily([a],different.data),a);
 assert.equal(duplicateFamily([a],{name:sample.name}),undefined);
});
test('missing IDs require both parents and a normalized mobile',()=>{
 const a=row('01',{nationalId:''}),b=row('02',{mobile:'+٢٠ ١٠٠٠٠٠٠٠٠٠'});
 assert.equal(familyGroups([a,b]).rows.length,1);
 assert.equal(duplicateFamily([a],b.data),a);
 assert.equal(duplicateFamily([a],{...b.data,father:'شخص مختلف'}),undefined);
 assert.equal(duplicateFamily([a],{...b.data,mobile:'12'}),undefined);
});
test('minor spelling differences with matching ID, first names and address',()=>{
 const a=row('01'),b=row('02',{name:'أم تجريبية أولى',father:'أب تجريبي ثان',mobile:''});
 assert.equal(familyGroups([a,b]).rows.length,1);
});
const children=[{id:'a',name:'طفل أول'},{id:'b',name:'طفل ثان'}];
const basics=['photo','death','cardfront','cardback'].map(type=>({type}));
const birth=child=>({type:'birth',child});
test('check each child and each side of the card, without counting duplicate or unrelated files',()=>{
 const complete=[...basics,birth('a'),birth('b')];
 assert.equal(basicDocuments({children},complete).complete,true);
 const partial=basicDocuments({children},[...basics.slice(0,3),birth('a'),birth('a'),birth('x'),{type:'other'}]);
 assert.equal(partial.complete,false);
 assert.deepEqual(partial.names,['طفل ثان']);
 assert.match(partial.text,/ظهر البطاقة/);
 assert.match(partial.text,/غير مرتبطة/);
 assert.match(basicDocuments({children},[{type:'card'}]).text,/القديمة/);
 assert.match(basicDocuments({},basics).text,/الأطفال/);
 assert.match(basicDocuments({children},[]).text,/صورة ولي الأمر.*البطاقة.*شهادة الوفاة.*ميلاد/);
});
