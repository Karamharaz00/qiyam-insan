// Keys are only used within the current viewer's visible snapshot. Never merge rows or files.
import {searchKey} from './directory.js';

const person = value => searchKey(value).replace(/ة/g,'ه').replace(/ٱ/g,'ا')
  .replace(/[\s.،,\u200e\u200f-]+/g,'');
const digits = value => searchKey(value).replace(/[\s.()+\u200e\u200f-]+/g,'');
export function familyKeys(d) {
  const id=digits(d.nationalId), phone=digits(String(d.mobile||'').trim()||d.whatsapp);
  const mother=person(d.name), father=person(d.father);
  const first=value=>person(String(value||'').trim().split(/\s+/)[0]);
  return {
    national:/^[23]\d{13}$/.test(id)&&!/^(.)\1+$/.test(id)?id:'',
    household:mother.length>=5&&father.length>=5&&/^((00)?20|0)?1[0125]\d{8}$/.test(phone)
      ?[mother,father,phone.slice(-10)].join('|'):'',
    mother, father, first:first(d.name), dad:first(d.father), address:person(d.address)
  };
}
function matches(a,b) {
  if(a.national&&b.national)return a.national===b.national;
  return !!a.household&&a.household===b.household;
}
export function duplicateFamily(rows,data,original) {
  const key=familyKeys(data);
  if(original){
    const old=familyKeys(original.data);
    if(data.archived||(!original.data.archived&&key.national===old.national&&
      (key.national||key.household===old.household)))return;
  }
  if(!key.national&&!key.household)return;
  return rows.find(r=>r.id!==original?.id&&(!original||!r.data.archived)&&matches(key,familyKeys(r.data)));
}

// A conflicting ID is a reason to check a new save, but not to hide an unrelated family.
function sameHousehold(a,b){
  if(!matches(a,b))return false;
  if(a.household&&a.household===b.household)return true;
  return !!a.mother&&(a.mother===b.mother||
    (a.first&&a.first===b.first&&a.dad&&a.dad===b.dad&&a.address&&a.address===b.address));
}

export function familyGroups(rows,fileCount=()=>0) {
  const byId=new Map(), buckets=new Map(), groups=[], members=new Map();
  for(const row of rows){
    const last=byId.get(row.id);
    if(!last||(row.revision||0)>(last.revision||0))byId.set(row.id,row);
  }
  // Process identified families first. A missing ID must never bridge two distinct IDs.
  const entries=Array.from(byId.values(),row=>({row,key:familyKeys(row.data)}));
  entries.sort((a,b)=>Number(!!b.key.national)-Number(!!a.key.national));
  for(const {row,key} of entries){
    const prefix=row.data.archived?'old/':'active/';
    const keys=[key.national,key.household].filter(Boolean).map(k=>prefix+k);
    const candidates=new Set(keys.flatMap(k=>buckets.get(k)||[]));
    const matched=[...candidates].filter(g=>sameHousehold(g.key,key));
    let group=matched.length===1?matched[0]:null;
    if(!group){
      group={key,rows:[],main:row};
      groups.push(group);
    }
    for(const k of keys){
      if(!buckets.has(k))buckets.set(k,[]);
      if(!buckets.get(k).includes(group))buckets.get(k).push(group);
    }
    group.rows.push(row);
    members.set(row.id,group.rows);
    const old=group.main;
    // Prefer the record with visible documents. Choose the newer record on a tie.
    const delta=fileCount(row.id)-fileCount(old.id);
    if(delta>0||(!delta&&(row.created_at||'')>(old.created_at||'')))group.main=row;
  }
  const chosen=new Set(groups.map(g=>g.main));
  return {rows:rows.filter(r=>chosen.delete(r)),members};
}

export function basicDocuments(data,files) {
  const types=new Set(files.map(file=>file.type));
  const missing=[],review=[],children=data.children||[];
  if(!types.has('photo'))missing.push('صورة ولي الأمر');
  const front=types.has('cardfront'),back=types.has('cardback');
  if(!front||!back){
    if(types.has('card'))review.push('راجع وجهي البطاقة القديمة');
    else missing.push(!front&&!back?'البطاقة (الوجه والظهر)':front?'ظهر البطاقة':'وجه البطاقة');
  }
  if(!types.has('death'))missing.push('شهادة الوفاة');
  const certs=new Set(files.filter(file=>file.type==='birth'&&file.child).map(file=>file.child));
  const absent=children.filter(child=>!(child.id&&certs.delete(child.id)));
  if(!children.length)review.push('سجّل الأطفال لمراجعة شهادات الميلاد');
  if(absent.length){
    const count=absent.length;
    missing.push(count===1?'شهادة ميلاد':count===2?'شهادتا ميلاد':count.toLocaleString('ar-EG')+' شهادات ميلاد');
  }
  if(certs.size||files.some(file=>file.type==='birth'&&!file.child))review.push('شهادات غير مرتبطة بطفل');
  const notes=[];
  if(missing.length)notes.push('مستندات غير ظاهرة · '+missing.join('، '));
  notes.push(...review);
  return {complete:!notes.length,text:notes.join(' · ')||'المستندات الأساسية كاملة',
    names:absent.map(c=>c.name||'طفل بدون اسم')};
}
