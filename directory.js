// One index per visible snapshot. Never reorder persisted data or positional document fields.
const collator = new Intl.Collator('ar', {sensitivity:'base', numeric:true});
export function searchKey(value) {
  return String(value ?? '').normalize('NFKD').replace(/[\u0640\u064b-\u065f\u0670]/g,'')
    .replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15)).replace(/ى/g,'ي')
    .trim().replace(/\s+/g,' ').toLowerCase();
}
export function compareNames(a,b) {
  return collator.compare(searchKey(a),searchKey(b));
}
export const byName=(a,b)=>compareNames(a.data?.name ?? a.name,b.data?.name ?? b.name);
const namedKinds=new Set(['family','region','campaign','warehouse','donor','volunteer']);
const searchCache=new WeakMap();
export function familyMatches(data,query){
  if(!query)return true;
  let fields=searchCache.get(data);
  if(!fields){
    fields=[data.name,data.father,data.mobile,data.whatsapp,data.address,...(data.children||[]).map(child=>child.name)].map(searchKey);
    searchCache.set(data,fields);
  }
  return fields.some(s=>s.includes(query));
}

export function groupBy(rows,key){
  const groups=new Map();
  for(const row of rows){
    const value=key(row);
    if(!groups.has(value))groups.set(value,[]);
    groups.get(value).push(row);
  }
  return groups;
}

export function directory(getRows){
  let snapshot,ids,kinds,attendance,receipts;
  function ensure(){
    const rows=getRows();
    if(rows===snapshot)return;
    ids=new Map(rows.map(r=>[r.id,r]));
    kinds=groupBy(rows,r=>r.kind);
    for(const kind of namedKinds){
      const list=kinds.get(kind);
      if(!list)continue;
      const keys=new Map(list.map(r=>{
        const name=r.data.displayStock?.name??r.data.name;
        const parent=kind==='region'&&ids.get(r.data.parent)?.data.name;
        return [r,searchKey(parent?parent+' / '+name:name)];
      }));
      list.sort((a,b)=>collator.compare(keys.get(a),keys.get(b)));
    }
    attendance=groupBy(kinds.get('attendance')||[],r=>r.data.volunteer);
    receipts=groupBy(kinds.get('receipt')||[],r=>r.data.campaign);
    snapshot=rows;
  }
  return {
    records(kind){ensure();return kinds.get(kind)?.slice()||[]},
    byId(id){ensure();return ids.get(id)},
    attendance(id){ensure();return attendance.get(id)||[]},
    receipts(id){ensure();return receipts.get(id)||[]}
  };
}

// Filter only already-visible rows. Hidden permissions and server queries are unchanged.
export function addListSearch(main,page,detail){
  if(detail)return;
  const areas=main.querySelector('[data-action=family-section][data-key=areas]:not(.secondary)');
  const options={
    areas:['المناطق','.list > .row'],donors:['المتبرعين','.list > .row'],
    campaigns:['الفعاليات','.list > .row'],access:['الحسابات','.people > .person'],
    volunteers:['المتطوعين','.volunteer-line']
  }[areas?'areas':page];
  if(!options)return;
  const [name,selector]=options;
  const rows=[...main.querySelectorAll(selector)];
  if(!rows.length)return;
  const list=rows[0].parentElement;
  const entries=rows.filter(r=>r.parentElement===list).map(r=>[r,searchKey((r.querySelector('.person-id,.member-link strong,.row > div:first-child,.row > div')||r.firstElementChild||r).textContent)]);
  const bar=document.createElement('div');
  bar.className='directory-search';
  const field=document.createElement('input');
  field.type='search';
  field.placeholder='بحث في '+name;
  field.setAttribute('aria-label',field.placeholder);
  const count=document.createElement('output');
  count.setAttribute('aria-live','polite');
  bar.append(field,count);
  list.before(bar);
  function update(){
    const q=searchKey(field.value);
    let visible=0;
    for(const [row,key] of entries){
      row.hidden=!key.includes(q);
      if(!row.hidden)visible++;
    }
    count.textContent=visible?visible.toLocaleString('ar-EG')+' من '+entries.length.toLocaleString('ar-EG'):'لا توجد نتائج';
  }
  field.addEventListener('input',update);
  update();
}
