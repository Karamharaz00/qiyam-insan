import {demand,issuedQty,calculate,issueDialog,checkAmount,round3} from './distribution.js';
import {timeLeft,ageDetails,today} from './family-age.js';
import {header,meters,familyCard,familyActions,gaps,latestByFamily,campaignRow,campaignView} from './flows.js';
import {paymentParts,moneyEntries,moneyStats} from './ledger.js';
import './form-assist.js';
import './back-nav.js';
import {installScan,nextPaperNotice} from './form-scan.js';
import './quick-tools.js';
import * as activityTools from './stock-intake.js';
const {loadActivity,actorName=()=>"اسم غير مربوط بالحساب"}=activityTools;
import {teamWork} from './team-work.js';
import {installAssistant} from './team-assistant.js';
import {workspaceFeatures} from './workspace-features.js?v=69';
import {directory,byName,compareNames,searchKey,familyMatches,groupBy} from './directory.js';
import {mountTabs,openTarget} from './list-controls.js';
import {familyGroups,duplicateFamily,basicDocuments,familyKeys} from './family-files.js';
import {prepareDocument,sendDocument,documentExtensions as Ot,maxDocumentBytes} from './document-upload.js?v=69';
const directoryIndex=directory(()=>se);
function initialPage(){
 const page=new URLSearchParams(location.search).get("tab");
 return ["monthly","bags","families","updates"].includes(page)?page:"home";
}
let registerSnapshot,registerLists,groupedFamilies;
function familyRows(page=ee){
 if(registerSnapshot!==se){
  registerLists={families:[],monthly:[],bags:[]};
  groupedFamilies=familyGroups(allFamilies(),id=>Ze()?familyFiles.get(id)?.docs?.length||0:0);
  for(const row of groupedFamilies.rows)registerLists[registerOf(row)].push(row);
  registerSnapshot=se;
 }
 return registerLists[page]?.slice()||[];
}
// Keep every real ID available for edits, document access and review.
function allFamilies(){return directoryIndex.records("family")}
function matchesGroup(row,q){
 return !q||groupedFamilies.members.get(row.id).some(other=>familyMatches(other.data,q));
}
function sectionRecords(kind){
 if(kind==="family")return familyRows("families");
 if(kind==="monthly"||kind==="bags")return familyRows(kind);
 return directoryIndex.records(kind);
}
function partPanel(part,title,body,actions=""){
 return '<section class="panel" data-part="'+part+'"><header class="section-head"><h2>'+m(title)+'</h2>'+actions+'</header>'+body+'</section>';
}
function finePanel(){
 const me=f("volunteer").find(v=>v.data.email===b.email)?.id;
 const all=te("attendance"),cash=Te(),today=F();
 const entries=f("attendance").filter(r=>r.data.status==="absent"&&!r.data.waived&&r.data.date<=today&&(all||(me&&r.data.volunteer===me)));
 const payments=f("target_payment").filter(r=>(cash||(me&&r.data.volunteer===me))&&paymentParts(r.data).fine>0);
 if(!entries.length&&!payments.length&&!all&&!cash&&!me)return "";
 const people=new Map();
 function summary(id){
   if(!people.has(id))people.set(id,{name:E(id)?.data.name||"متطوع",days:0,paid:0});
   return people.get(id);
 }
 for(const r of entries)summary(r.data.volunteer).days++;
 for(const r of payments)summary(r.data.volunteer).paid+=Math.round(100*paymentParts(r.data).fine);
 const rows=[...people.values()].sort(byName);
 const totals=(all||me?ae(all?"غرامات الغياب":"غرامات غيابي",Y(entries.length*Tt())):"")+
   (cash||me?ae(cash?"المدفوع فعليًا":"اللي دفعته",Y(rows.reduce((sum,row)=>sum+row.paid,0)/100)):"");
 const history=payments.length?'<details class="target-log"><summary>سجل الغرامات المدفوعة</summary>'+
  B(payments.sort((a,b)=>String(b.data.date||"").localeCompare(a.data.date||"")),r=>I(E(r.data.volunteer)?.data.name||"متطوع",
   [r.data.date,Y(paymentParts(r.data).fine)].join(" · "),_("money")?u("تعديل","fine-pay-edit","secondary small",r.id):""))+"</details>":"";
 return partPanel("fines","الغرامات",'<div class="stats fine-summary">'+totals+'</div>'+
   '<p class="subtle">كل الفترات · كل غياب بدون عذر محسوب بالسعر الحالي، '+m(Y(Tt()))+' المدفوع بس هو اللي بيتضاف للرصيد.</p>'+
   (rows.length?B(rows,row=>I(row.name,[row.days?"غياب "+y(row.days)+" · "+Y(row.days*Tt()):"",row.paid?"مدفوع "+Y(row.paid/100):""].filter(Boolean).join(" · "))):ce("مفيش غرامات مسجّلة."))+history,
   _("money")?u("+ تسجيل غرامة مدفوعة","fine-pay","small"):"");
}

const qiyamChanges=[],demoLog=[];
function logDemo(category,data,before,action){
 if(!v)return;
 const fields=Object.keys(data).filter(k=>JSON.stringify(data[k])!==JSON.stringify(before?.[k]));
 demoLog.unshift({seq:demoLog.length+1,actor:b?.email,category,subject:data.name||E(data.family)?.data?.name||E(data.campaign)?.data?.name||'',fields,action,occurred_at:new Date().toISOString(),quantity_before:before?.quantity,quantity_after:data.quantity});
}

var Ae=e=>typeof structuredClone=="function"?structuredClone(e):JSON.parse(JSON.stringify(e));typeof crypto!="undefined"&&!crypto.randomUUID&&(crypto.randomUUID=()=>"10000000-1000-4000-8000-100000000000".replace(/[018]/g,e=>(e^crypto.getRandomValues(new Uint8Array(1))[0]&15>>e/4).toString(16)));var A=window.ATHAR_CONFIG,v=!!(A&&!A.url&&!A.key),be=!!(!v&&(A!=null&&A.url)&&"PushManager"in window),re=new Date().toISOString().slice(0,10),_e=new Date(Date.now()-7*864e5).toISOString().slice(0,10),Fa=[{id:"demo-region-1",kind:"region",data:{name:"منطقة النور"}},{id:"demo-region-2",kind:"region",data:{name:"منطقة الندى"}},{id:"demo-family-1",kind:"family",data:{name:"أسرة تجريبية ١",region:"demo-region-1",house:"إيجار",relation:"الأم",marital:"أرملة",familySize:"4",mobile:"01000000000",address:"شارع تجريبي، بجوار المسجد",job:"أعمال يومية",income:"معاش ٩٠٠ جنيه",priority:"4",trousseau:"yes",trousseauDetails:"البنت الكبيرة، الفرح في الصيف",years:"2",children:[{name:"طفل تجريبي",birthday:"2017-05-18"},{name:"طفلة تجريبية",birthday:"2020-09-20"}]}},{id:"demo-followup-1",kind:"followup",data:{family:"demo-family-1",date:_e,notes:"زيارة: الأم لقت شغل يومين في الأسبوع.",authorName:"متطوع تجريبي"}},{id:"demo-followup-2",kind:"followup",data:{family:"demo-family-1",date:re,notes:"الطفل الكبير محتاج نظارة، الكشف الأسبوع الجاي.",authorName:"متطوع تجريبي"}},{id:"demo-family-2",kind:"family",data:{name:"أسرة تجريبية ٢",region:"demo-region-2",house:"ملك",priority:"2",children:[{name:"طفل تجريبي",birthday:"2015-03-04"}]}},{id:"demo-campaign",kind:"campaign",data:{name:"حملة الشنط",target:50,items:[{id:"rice",catalog:"demo-warehouse",name:"رز",unit:"كجم",quantity:2},{id:"sugar",catalog:"demo-warehouse-3",name:"سكر",unit:"كجم",quantity:1},{id:"oil",catalog:"demo-warehouse-2",name:"زيت",unit:"زجاجة",quantity:1}]}},{id:"demo-receipt-1",kind:"receipt",data:{campaign:"demo-campaign",item:"rice",quantity:65,date:re,type:"goods"}},{id:"demo-receipt-2",kind:"receipt",data:{campaign:"demo-campaign",item:"sugar",quantity:30,date:re,type:"goods"}},{id:"demo-receipt-3",kind:"receipt",data:{campaign:"demo-campaign",item:"oil",quantity:50,date:re,type:"goods"}},{id:"demo-receipt-4",kind:"receipt",data:{campaign:"demo-campaign",quantity:1200,date:re,type:"cash"}},{id:"demo-donor",kind:"donor",data:{name:"متبرع تجريبي",promise:"١٠ كجم رز",notes:"متابعة الأسبوع القادم",status:"وعد بالتبرع"}},{id:"demo-volunteer",kind:"volunteer",data:{name:"متطوع تجريبي",email:"volunteer@example.test",days:[]}},{id:"demo-volunteer-2",kind:"volunteer",data:{name:"متطوّعة تجريبية",email:"volunteer2@example.test",days:[]}},{id:"demo-day",kind:"attendance_day",data:{date:re,name:"تجهيز التبرعات"}},{id:"demo-attendance",kind:"attendance",data:{day:"demo-day",date:re,volunteer:"demo-volunteer",status:"present",notes:""}},{id:"demo-day-0",kind:"attendance_day",data:{date:_e,name:"اجتماع الفريق"}},{id:"demo-attendance-2",kind:"attendance",data:{day:"demo-day-0",date:_e,volunteer:"demo-volunteer",status:"absent",notes:"",waived:!0}},{id:"demo-attendance-3",kind:"attendance",data:{day:"demo-day-0",date:_e,volunteer:"demo-volunteer-2",status:"absent",notes:""}},{id:"demo-target",kind:"setting",data:{key:"target",amount:500,fine:50}},{id:"demo-pay-1",kind:"target_payment",data:{volunteer:"demo-volunteer",amount:350,date:re,notes:"كاش"}},{id:"demo-pay-2",kind:"target_payment",data:{volunteer:"demo-volunteer-2",amount:120,date:_e,notes:""}},{id:"demo-warehouse",kind:"warehouse",data:{name:"رز",quantity:15,target:35,packUnit:"كجم"}},{id:"demo-warehouse-2",kind:"warehouse",data:{name:"زيت",quantity:4,target:50,packUnit:"كرتونة",packSize:12,contentUnit:"زجاجة"}},{id:"demo-warehouse-3",kind:"warehouse",data:{name:"سكر",quantity:0,target:20,packUnit:"كجم"}}].map(e=>({...e,revision:1})),At="athar-demo-v1",rt=new URLSearchParams(location.search).get("profile");rt&&/^[a-z0-9-]{1,20}$/i.test(rt)&&sessionStorage.setItem("qiyam-profile",rt);var jt=sessionStorage.getItem("qiyam-profile"),dt="qiyam-session-v2"+(jt?"-"+jt:"");function Ba(){try{return JSON.parse(localStorage.getItem(dt)||sessionStorage.getItem("athar-session-v1")||"null")}catch(e){return null}}var w=null,Q,Oe,Ha=[{email:"admin@example.test",role:"admin",perms:{}},{email:"volunteer@example.test",role:"volunteer",perms:{families:"assigned",attendance:"edit",warehouse:"view"}},{email:"volunteer2@example.test",role:"volunteer",perms:{}}],H=v?JSON.parse(localStorage.getItem("qiyam-demo-members-v3")||"null")||Ha:[],Wa=(e,t)=>{var a,n,i;return e.role==="admin"?3:(i={none:0,assigned:1,view:2,edit:3}[(n=(a=e.perms)==null?void 0:a[t])!=null?n:t==="updates"?"view":t==="families"?"assigned":"none"])!=null?i:0},Ee="admin@example.test";function zt(e){v&&H.some(t=>t.email===e)&&(Ee=e)}function de(){return Oe||(Oe=JSON.parse(localStorage.getItem(At)||"null")||Ae(Fa)),Oe}function De(e){localStorage.setItem(At,JSON.stringify(e)),Oe=e}async function boundedRequest(ms,run){
 if(!ms)return run();
 const controller=new AbortController();
 let timer;
 try{
  const deadline=new Promise((_,reject)=>{
   timer=setTimeout(()=>{
    reject(Error("الاتصال أخد وقت طويل. راجع الإنترنت وحاول تاني."));
    controller.abort();
   },ms);
  });
  return await Promise.race([run(controller.signal),deadline]);
 }finally{clearTimeout(timer)}
}
async function S(e,{method:t="GET",body:a,headers:n={},auth:i=!0,keepalive=false,timeoutMs}={}){var o;if(!(A!=null&&A.url)||!A.key)throw Error("إعداد الاتصال غير متاح. افتح التطبيق وأنت متصل بالإنترنت.");i&&w&&w.expires_at*1e3<Date.now()+3e4&&(Q!=null||(Q=S("/auth/v1/token?grant_type=refresh_token",{method:"POST",auth:!1,timeoutMs:12000,body:{refresh_token:w.refresh_token}}).then(ye).catch(d=>{if([400,401,403].includes(d.status)){Pe();d.status=401}throw d}).finally(()=>{Q=null})),await Q);let s={apikey:A.key,...n};i&&w&&(s.Authorization="Bearer "+w.access_token),a instanceof Blob?s["Content-Type"]=a.type:a!==void 0&&(s["Content-Type"]="application/json",a=JSON.stringify(a));return boundedRequest(timeoutMs||(t==="GET"?20000:0),async signal=>{
let r=await fetch(A.url.replace(/\/$/,"")+e,{method:t,keepalive,signal,headers:s,body:a,cache:"no-store"});if(!r.ok){let d={};try{d=await r.clone().json()}catch(h){}let l=String(d.error_code||d.code||d.error||""),c=String(d.msg||d.message||d.error_description||""),p=new Error(l==="QF001"?"الأسرة مسجّلة بالفعل. راجع القوائم والأرشيف قبل الحفظ.":e.startsWith("/auth/v1/token?grant_type=password")?"الإيميل أو كلمة السر مش صح. لو أول مرة تدخل، افتح لينك الدعوة اللي وصلك.":e.startsWith("/auth/v1/verify")?"اللينك ده انتهى أو اتستخدم قبل كده. اطلب لينك جديد من الأدمن.":l==="weak_password"||/password/i.test(c)&&r.status===422?"كلمة السر ضعيفة. استخدم ٨ حروف أو أرقام على الأقل.":l==="same_password"?"اختار كلمة سر مختلفة عن القديمة.":l==="over_email_send_rate_limit"||r.status===429?"طلبات كتير في وقت قصير. استنى شوية وحاول تاني.":r.status===401?"انتهى تسجيل الدخول. ادخل تاني.":r.status===403?"حسابك مالوش صلاحية للعملية دي.":r.status===409?"السجل مستخدم بالفعل أو مرتبط بسجل آخر.":"تعذّر تنفيذ العملية. راجع الاتصال والصلاحيات.");if(e.startsWith("/storage/v1/object/family-documents/"))p.storageStatus=Number(d.statusCode)||r.status;
throw p.status=r.status,p.code=l,p}return r.status===204||r.headers.get("content-length")==="0"?null:(o=r.headers.get("content-type"))!=null&&o.includes("json")?r.json():r.blob()})}var lt=new Set;function ye(e){w={...e,expires_at:e.expires_at||Math.floor(Date.now()/1e3)+Number(e.expires_in||3600)},localStorage.setItem(dt,JSON.stringify(w)),sessionStorage.removeItem("athar-session-v1"),lt.forEach(t=>t(w))}function Pe(){clearFamilyFiles();w=null,localStorage.removeItem(dt),sessionStorage.removeItem("athar-session-v1")}async function Ft(e,t){ye(await S("/auth/v1/token?grant_type=password",{method:"POST",auth:!1,body:{email:e,password:t}}))}async function Bt(){if(v)return null;let e=new URLSearchParams(location.search),t=new URLSearchParams(location.hash.slice(1)),a=()=>{let r=new URLSearchParams(location.search);["auth","token","token_hash","type"].forEach(o=>r.delete(o)),history.replaceState(null,"",location.pathname+(r.toString()?"?"+r:""))};if(t.get("access_token")){let r=t.get("type")||"magiclink";a(),w={access_token:t.get("access_token"),refresh_token:t.get("refresh_token"),expires_at:Number(t.get("expires_at"))||Math.floor(Date.now()/1e3)+Number(t.get("expires_in")||3600)};let o=await S("/auth/v1/user");return ye({...w,user:o}),{type:r}}if(t.get("error_description"))throw a(),Error("اللينك ده انتهى أو اتستخدم قبل كده. اطلب لينك جديد من الأدمن.");let n=e.get("bootstrap");if(n){a();let r=new URLSearchParams(location.search);r.delete("bootstrap"),history.replaceState(null,"",location.pathname+(r.toString()?"?"+r:""));let o;try{o=await S("/functions/v1/team-admin",{method:"POST",auth:!1,body:{action:"bootstrap",code:n}})}catch(d){throw Error("لينك التفعيل ده اتستخدم قبل كده أو انتهى.")}return Pe(),ye(await S("/auth/v1/verify",{method:"POST",auth:!1,body:{type:o.type,token_hash:o.token_hash}})),{type:o.type==="invite"?"invite":"recovery"}}let i=e.get("token")||e.get("token_hash"),s=e.get("auth")||e.get("type");return!i||!["invite","recovery","magiclink","email","signup"].includes(s)?null:(a(),Pe(),ye(await S("/auth/v1/verify",{method:"POST",auth:!1,body:{type:s,token_hash:i}})),{type:s})}async function ct(e){if(v)return;let t=await S("/auth/v1/user",{method:"PUT",body:{password:e}});t!=null&&t.id&&(w.user=t)}async function Ht(e){if(v)return;let t=location.origin+location.pathname;await S("/auth/v1/recover?redirect_to="+encodeURIComponent(t),{method:"POST",auth:!1,body:{email:e}})}function Wt(e,t){let a=new URL(location.pathname,location.origin);return a.searchParams.set("auth",e),a.searchParams.set("token",t),a.href}var Ct=new Map;async function ve(e,t={}){if(v){if(e==="list")return{accounts:H.map(n=>({email:n.email,confirmed:n.email!=="volunteer2@example.test"||Ct.has(n.email),banned:n.active===!1}))};if(e==="link")return Ct.set(t.email,!0),{type:"invite",token_hash:"demo-"+crypto.randomUUID().slice(0,8)};let a=H.find(n=>n.email===t.email);if(e==="suspend"&&a&&(a.active=!1),e==="resume"&&a&&(a.active=!0),e==="remove"){let n=H.indexOf(a);n>=0&&H.splice(n,1)}return localStorage.setItem("qiyam-demo-members-v3",JSON.stringify(H)),{ok:!0}}try{return await S("/functions/v1/team-admin",{method:"POST",body:{action:e,...t}})}catch(a){throw a.code==="not_member"?Error("الإيميل ده مش مضاف في الصلاحيات أو موقوف."):a.code==="self"?Error("مينفعش تعدّل حسابك أنت من هنا."):a.status===404&&!a.code?Error("خدمة إدارة الحسابات لسه مش منشورة على السيرفر."):a}}var Jt=()=>{var e,t;return v?Ee:((t=(e=w==null?void 0:w.user)==null?void 0:e.email)==null?void 0:t.toLowerCase())||""},ge=null;async function Gt(e,t){if(v||!w)return;await ze();let{RealtimeClient:a}=await import("./realtime.js"),n=new a(A.url.replace(/^http/,"ws").replace(/\/$/,"")+"/realtime/v1",{params:{apikey:A.key}});n.setAuth(w.access_token);let i=n.channel("qiyam-sync");i.on("postgres_changes",{event:"*",schema:"public",table:"records"},()=>e("records")).on("postgres_changes",{event:"*",schema:"public",table:"members"},()=>e("members")).on("postgres_changes",{event:"*",schema:"public",table:"chat_messages"},r=>window.dispatchEvent(new CustomEvent("qiyam-chat",{detail:r}))).on("postgres_changes",{event:"*",schema:"public",table:"chat_reactions"},r=>window.dispatchEvent(new CustomEvent("qi-reaction",{detail:r.new}))).on("postgres_changes",{event:"*",schema:"public",table:"chat_rooms"},r=>window.dispatchEvent(new CustomEvent("qi-room",{detail:r.new}))).on("postgres_changes",{event:"*",schema:"public",table:"profiles"},()=>e("records")).subscribe(r=>t==null?void 0:t(r));let s=r=>n.setAuth(r.access_token);lt.add(s),ge={client:n,channel:i,update:s}}async function ze(){if(ge){lt.delete(ge.update);try{await ge.client.removeAllChannels(),ge.client.disconnect()}catch(e){}ge=null}}async function mt(){v||!w||w.expires_at*1e3<Date.now()+300*1e3&&!Q&&(Q=S("/auth/v1/token?grant_type=refresh_token",{method:"POST",auth:!1,timeoutMs:12000,body:{refresh_token:w.refresh_token}}).then(ye).catch(()=>{}).finally(()=>{Q=null}),await Q)}async function Vt(){var e;try{if(!v&&w){if(be&&"serviceWorker"in navigator){let t=await navigator.serviceWorker.getRegistration(),a=await((e=t==null?void 0:t.pushManager)==null?void 0:e.getSubscription());a&&await a.unsubscribe()}await ze(),await S("/auth/v1/logout",{method:"POST"})}}finally{Pe()}}async function ut(){var e;if(v)return H.find(t=>t.email===Ee);if(w!=null||(w=Ba()),!((e=w==null?void 0:w.user)!=null&&e.email))return null;try{let t=await S("/rest/v1/members?select=*&email=eq."+encodeURIComponent(w.user.email.toLowerCase()));return t[0]?{...t[0],active:t[0].active!==!1}:{email:w.user.email.toLowerCase(),role:"none"}}catch(t){if(t.status!==401&&t.status!==403)throw t;return Pe(),null}}function Ja(){let e=de(),t=H.find(d=>d.email===Ee);if(t.role==="admin")return Ae(e);let a=e.find(d=>d.kind==="volunteer"&&d.data.email===Ee),n=d=>Wa(t,d),i=e.filter(d=>d.kind==="family"&&a&&d.data.assignee===a.id&&!d.data.archived),s=new Set(i.map(d=>d.id)),r=new Set(i.flatMap(d=>{var l;return[d.data.region,(l=e.find(c=>c.id===d.data.region))==null?void 0:l.data.parent]}).filter(Boolean)),o=d=>n("families")>=2||n("families")>=1&&s.has(d);return Ae(e.filter(d=>{let{kind:l,data:c,id:p}=d;return l==="family"?o(p):l==="region"?n("families")>=2||n("areas")>=2||n("families")>=1&&r.has(p):l==="followup"||l==="aid"?o(c.family):l==="medical"?n("documents")>=2&&o(c.family):l==="donor"?n("donors")>=2:l==="warehouse"?n("warehouse")>=2||n("campaigns")>=2:l==="campaign"?n("campaigns")>=2||n("warehouse")>=2||n("money")>=2:l==="cash_movement"?n("money")>=2:l==="receipt"?c.type==="goods"?n("campaigns")>=2||n("warehouse")>=2:n("money")>=2:l==="attendance_day"?n("attendance")>=2:l==="attendance"?n("attendance")>=2||c.volunteer===(a==null?void 0:a.id):l==="volunteer"?p===(a==null?void 0:a.id):l==="target_payment"?n("money")>=2||c.volunteer===(a==null?void 0:a.id):l==="setting"?!0:l==="update"?n("updates")===3||!c.audience||c.audience==="all"||c.audience==="volunteers"&&(a||t.role==="volunteer")||c.audience==="one"&&!!a&&c.recipient===a.id:!1}))}function Rt(e,t){window.qiyamAvatars=new Map(t.filter(n=>n.avatar).map(n=>[n.id,n.avatar]));let a=new Set(e.filter(n=>n.kind==="volunteer").map(n=>n.id));return[...e,...t.filter(n=>!a.has(n.id)).map(n=>({id:n.id,kind:"volunteer",revision:0,nameOnly:!0,data:{name:n.name,linked:n.linked,avatar:n.avatar||null}}))]}async function It(){if(v)return de().filter(e=>e.kind==="volunteer").map(e=>({id:e.id,name:e.data.name,linked:!!e.data.email,avatar:qiyamDemoAvatars()[e.data.email]||null}));try{return await S("/rest/v1/rpc/qiyam_team",{method:"POST",body:{}})||[]}catch(e){if(e.status===404)return[];throw e}}async function pt(){if(v)return Rt(Ja(),await It());const teamNow=It();teamNow.catch(()=>{});let e=[],t=500;for(let a=0;;a+=t){let n=await S("/rest/v1/records?select=*&order=created_at.asc,id.asc&limit="+t+"&offset="+a);if(e.push(...n),n.length<t)break}return Rt(e,await teamNow)}async function ft(){var a;if(!v)try{return(await S("/rest/v1/rpc/qiyam_targets",{method:"POST",body:{}})||[]).map(n=>({...n,paid:Number(n.paid),target:Number(n.target),fine:Number(n.fine)}))}catch(n){if(n.status===404)return[];throw n}let e=de(),t=((a=e.find(n=>n.kind==="setting"&&n.data.key==="target"))==null?void 0:a.data)||{amount:500,fine:50};return e.filter(n=>n.kind==="volunteer").sort((n,i)=>byName(n,i)).map(n=>{let i=e.filter(s=>s.kind==="attendance"&&s.data.volunteer===n.id&&s.data.status==="absent");return{volunteer:n.id,name:n.data.name,paid:e.filter(s=>s.kind==="target_payment"&&s.data.volunteer===n.id).reduce((s,r)=>s+paymentParts(r.data).target,0),fines:i.filter(s=>!s.data.waived).length,waived:i.filter(s=>s.data.waived).length,target:Number(n.data.pledgeTarget!==""&&n.data.pledgeTarget!=null?n.data.pledgeTarget:t.amount),fine:Number(t.fine)}})}async function P(e,t,a,requestId){
 if(e==="family"){
  const conflict=duplicateFamily(allFamilies(),t,a);
  if(conflict){
   const where=conflict.data.archived?"الأرشيف":registers[registerOf(conflict)].to;
   throw Object.assign(Error("الأسرة مسجّلة بالفعل في "+where+". راجع الرقم القومي وافتح الملف الموجود بدل تسجيله تاني."),{code:"QF001"});
  }
 }
 let n=(a==null?void 0:a.id)||requestId||crypto.randomUUID(),i=((a==null?void 0:a.revision)||0)+1;if(v)return logDemo(e,t,a?.data,a?"UPDATE":"INSERT"),De([...de().filter(r=>r.id!==n),{id:n,kind:e,data:t,revision:i}]),qiyamChanges.push({id:n,kind:e,data:t,revision:i,created_at:a?.created_at||new Date().toISOString()}),n;let s=await S("/rest/v1/records"+(a?"?id=eq."+n+"&revision=eq."+a.revision:""),{method:a?"PATCH":"POST",timeoutMs:e==="family"?18000:undefined,body:a?{data:t,revision:i}:{id:n,kind:e,data:t,revision:i},headers:{Prefer:"return=representation"}});if(!(s!=null&&s.length))throw Error("السجل اتغيّر. اقفل الاستمارة وحدّث الصفحة قبل الحفظ.");return qiyamChanges.push(s[0]),n}async function Kt(){if(!be||!("serviceWorker"in navigator)||!("PushManager"in window)||!("Notification"in window))throw Error("تفعيل الإشعارات محتاج متصفح داعم. على آيفون افتح التطبيق من أيقونة الشاشة الرئيسية.");if(await Notification.requestPermission()!=="granted")throw Error("اسمح بالإشعارات من إعدادات التطبيق.");let e=await navigator.serviceWorker.ready,t=A.pushKey||(await S("/functions/v1/meeting-push",{auth:!1})).publicKey;if(!t)throw Error("الإشعارات لسه مش متجهزة على السيرفر.");let a=t.replace(/-/g,"+").replace(/_/g,"/"),n=Uint8Array.from(atob(a.padEnd(Math.ceil(a.length/4)*4,"=")),r=>r.charCodeAt(0)),s=(await e.pushManager.getSubscription()||await e.pushManager.subscribe({userVisibleOnly:!0,applicationServerKey:n})).toJSON();localStorage.setItem("qiyam-push-on","1"),await S("/rest/v1/push_devices?on_conflict=user_id,endpoint",{method:"POST",body:{user_id:w.user.id,endpoint:s.endpoint,subscription:s},headers:{Prefer:"resolution=merge-duplicates"}})}var $t=e=>S("/functions/v1/meeting-push",{method:"POST",body:{id:e}});async function Zt(e){if(!v)return S("/rest/v1/rpc/qiyam_mark_attendance",{method:"POST",body:{entries:e}});let t=de();if(e.some(n=>{let i=t.find(s=>s.kind==="attendance"&&s.data.day===n.data.day&&s.data.volunteer===n.data.volunteer);return((i==null?void 0:i.revision)||0)!==n.revision}))throw Error("سجل الحضور اتغيّر. حدّث الصفحة وحاول تاني.");let a=new Set(e.map(n=>n.id));De([...t.filter(n=>!a.has(n.id)),...e.map(n=>({...n,kind:"attendance",revision:n.revision+1}))])}async function Qt(e){if(!v)return S("/rest/v1/rpc/qiyam_delete_day",{method:"POST",body:{day_id:e.id,expected_revision:e.revision}});De(de().filter(t=>t.id!==e.id&&!(t.kind==="attendance"&&t.data.day===e.id)))}async function Yt(e){if(!v)return S("/rest/v1/rpc/qiyam_delete_family",{method:"POST",body:{family_id:e.id,expected_revision:e.revision}});De(de().filter(t=>t.id!==e.id&&t.data.family!==e.id))}async function ht(e){if(v){logDemo(e.kind,e.data,e.data,"DELETE");De(de().filter(a=>a.id!==e.id));qiyamChanges.push({id:e.id,removed:!0});return}let t=await S("/rest/v1/records?id=eq."+e.id+"&revision=eq."+e.revision,{method:"DELETE",headers:{Prefer:"return=representation"}});if(!(t!=null&&t.length))throw Error("السجل اتغيّر أو غير متاح للحذف.");qiyamChanges.push({id:e.id,removed:!0})}var Xt=async()=>v?Ae(H):S("/rest/v1/members?select=*&order=email");async function ea(e){if(v){let t=H.findIndex(a=>a.email===e.email);t<0?H.push(e):H[t]=e,localStorage.setItem("qiyam-demo-members-v3",JSON.stringify(H));return}await S("/rest/v1/members?on_conflict=email",{method:"POST",body:e,headers:{Prefer:"resolution=merge-duplicates"}})}function Fe(e,t){return new Promise((a,n)=>{let i=indexedDB.open("athar-demo-documents",1);i.onupgradeneeded=()=>i.result.createObjectStore("files"),i.onerror=()=>n(i.error),i.onsuccess=()=>{let s=i.result,r=s.transaction("files",e),o=t(r.objectStore("files"));r.oncomplete=()=>{s.close(),a(o.result)},r.onerror=()=>{s.close(),n(r.error)},r.onabort=()=>{s.close(),n(r.error)}}})}var Be="/storage/v1/object/",He={photo:"صورة ولي الأمر",card:"صورة البطاقة",cardfront:"وجه البطاقة",cardback:"ظهر البطاقة",death:"شهادة وفاة الأب",birth:"شهادة ميلاد",other:"مستند إضافي"};function We(e){let t=e.split(".").pop(),[a,,n]=e.slice(0,-t.length-1).split("_"),i=He[a]||"مستند";return a==="other"&&/^(?:[a-f0-9]{2})+$/i.test(n||"")&&(i=new TextDecoder().decode(Uint8Array.from(n.match(/../g),s=>parseInt(s,16)))),{name:e,type:a,title:i,extension:t,child:a==="birth"?n:void 0}}function validateFamilyDocument(t,a,{child:n,title:i}={}){if(!(a!=null&&a.size)||!Object.hasOwn(Ot,a.type)||a.size>maxDocumentBytes)throw Error("اختار صورة JPG أو PNG أو WebP أو ملف PDF بحجم أقصاه ٥ ميجابايت.");if(!Object.prototype.hasOwnProperty.call(He,t))throw Error("اختار نوع المستند.");if(t==="birth"&&!n)throw Error("اختار الطفل من ملف الأسرة.");if(t==="photo"&&!a.type.startsWith("image/"))throw Error("صورة ولي الأمر لازم تكون صورة JPG أو PNG أو WebP.");if(t==="other"&&(!i||new TextEncoder().encode(i).length>60))throw Error("اكتب اسم مختصر وواضح للمستند.");}
async function uploadFamilyDocument(family,kind,file,{child,title,id,report}){
 if(!Qe()||!family)throw Error("راجع صلاحية رفع المستندات.");
 validateFamilyDocument(kind,file,{child,title});
 const suffix=title?Array.from(new TextEncoder().encode(title),d=>d.toString(16).padStart(2,"0")).join(""):child;
 const name=kind+"_"+id+(suffix?"_"+suffix:"")+"."+Ot[file.type];
 const path=family+"/"+name;
 await sendDocument(
  ()=>v?Fe("readwrite",db=>db.add(file,path)):S(Be+"family-documents/"+family+"/"+encodeURIComponent(name),{method:"POST",timeoutMs:120000,body:file}),
  async()=>(await Ge(family)).includes(name),
  report
 );
 forgetFamilyFiles(family);
 return name;
}
async function Je(e,t={}){return v?e==="sync"?{ok:!0}:{copied:0,failed:0,remaining:0}:S("/functions/v1/drive-sync",{method:"POST",body:{action:e,...t}})}async function aa(){if(v)return[];try{return await S("/rest/v1/drive_folders?select=family,folder_url")}catch(e){return[]}}async function Ge(e){
 if(!e||typeof e!=="string"||e.includes("/"))throw Error("تعذر تحديد سجل الأسرة.");
 if(v)return (await Fe("readonly",db=>db.getAllKeys())).filter(n=>n.startsWith(e+"/")).map(n=>n.split("/")[1]);
 const list=await S(Be+"list/family-documents",{method:"POST",timeoutMs:18000,body:{prefix:e,limit:1000,sortBy:{column:"created_at",order:"asc"}}});
 if(!Array.isArray(list)||list.some(row=>!row?.id||!row.name||typeof row.name!=="string"||row.name.includes("/")))throw Error("قائمة المستندات غير مكتملة. أعد تحميلها.");
 return list.map(row=>row.name);
}
async function gt(e,t){let a=e+"/"+t,n=v?await Fe("readonly",i=>i.get(a)):await S(Be+"authenticated/family-documents/"+e+"/"+encodeURIComponent(t));if(!(n instanceof Blob))throw Error("المستند غير موجود.");return{url:URL.createObjectURL(n),info:We(t),image:n.type.startsWith("image/")}}async function na(e,t){let a=e+"/"+t;v?await Fe("readwrite",n=>n.delete(a)):await S(Be+"family-documents/"+e+"/"+encodeURIComponent(t),{method:"DELETE"});forgetFamilyFiles(e)}function ia(e,t){
 const sums=new Map();
 for(const row of t)if(row.type==="goods")sums.set(row.item,(sums.get(row.item)||0)+Number(row.quantity));
 return e.items.map(a=>{let n=demand(e,a),i=Number((sums.get(a.id)||0).toFixed(3));return{...a,required:n,available:i,missing:Number(Math.max(0,n-i).toFixed(3))}})}var J=e=>String(e!=null?e:"").replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t]),sa=e=>{let t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(e||"");return t?'<bdi dir="ltr">'+$(Number(t[3])+"/"+Number(t[2])+"/"+t[1])+"</bdi>":J($(e||""))},$=e=>String(e!=null?e:"").replace(/\d/g,t=>"٠١٢٣٤٥٦٧٨٩"[t]),oa=`
.sheet{--s-ink:#0b1a44;--s-line:#9aa2bb;--s-soft:#f3f5fa;--s-sun:#fccd2e;width:210mm;height:297mm;padding:9mm 12mm 8mm;display:flex;flex-direction:column;gap:2.4mm;overflow:hidden;background:#fff;color:var(--s-ink);font-family:"Readex Pro",sans-serif;font-size:9.4pt;line-height:1.35;direction:rtl;text-align:right;box-sizing:border-box}
.sheet *{box-sizing:border-box;margin:0;padding:0}
.sheet .s-head{display:flex;align-items:center;justify-content:space-between;padding-bottom:2.4mm;border-bottom:1.4pt solid var(--s-ink)}
.sheet .s-brand{display:flex;align-items:center;gap:4mm}
.sheet .s-brand img{height:18mm;width:auto}
.sheet .s-brand h1{font-size:19pt;font-weight:650;line-height:1.15;color:var(--s-ink)}
.sheet .s-brand p{font-size:9.5pt;color:#4a557a;margin-top:1mm}
.sheet .s-meta{display:grid;gap:1.6mm;min-width:60mm}
.sheet .s-meta div{display:flex;align-items:flex-end;gap:2mm;font-size:8.8pt}
.sheet .s-box{border:.8pt solid var(--s-line);border-radius:3mm;padding:2.1mm 3.5mm 2.4mm}
.sheet h2{font-size:10.4pt;font-weight:600;display:inline-flex;align-items:center;gap:2mm;margin-bottom:.9mm;color:var(--s-ink)}
.sheet h2::before{content:"";width:2.2mm;height:4.2mm;border-radius:1mm;background:var(--s-sun)}
.sheet .s-grid{display:grid;grid-template-columns:repeat(6,1fr);column-gap:5mm;row-gap:1.1mm}
.sheet .f{display:flex;align-items:flex-end;gap:2mm;white-space:nowrap;min-width:0}
.sheet .v{flex:1;border-bottom:.8pt solid var(--s-line);min-height:5.6mm;font-weight:500;font-size:9.4pt;padding:0 1mm .4mm;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.sheet .c2{grid-column:span 2}.sheet .c3{grid-column:span 3}.sheet .c4{grid-column:span 4}.sheet .c6{grid-column:span 6}
.sheet .checks{display:flex;align-items:center;gap:4mm;flex-wrap:nowrap;min-height:5.6mm;white-space:nowrap}
.sheet .box{display:inline-flex;align-items:center;gap:1.3mm}
.sheet .box::before{content:"";width:3.4mm;height:3.4mm;border:.9pt solid var(--s-ink);border-radius:.7mm;flex:none}
.sheet .box.on::before{content:"\u2713";background:var(--s-ink);color:#fff;font-size:8pt;line-height:3.4mm;text-align:center;font-weight:700}
.sheet .label{font-weight:500}
.sheet .with-photo{display:flex;gap:5mm;align-items:stretch}.sheet .with-photo .s-grid{flex:1}
.sheet .photo{width:30mm;height:40mm;flex:none;border:1pt dashed var(--s-ink);border-radius:2mm;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-weight:500;color:#4a557a;line-height:1.5;margin-top:-6mm;overflow:hidden}
.sheet .photo img{width:100%;height:100%;object-fit:cover}
.sheet .photo small{display:block;font-size:7.4pt;font-weight:400;margin-top:1mm}
.sheet table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:8.4pt}
.sheet th{background:var(--s-ink);color:#fff;font-weight:500;padding:1.4mm 1mm;text-align:center;border:.8pt solid var(--s-ink);white-space:normal;line-height:1.25;vertical-align:middle}
.sheet td{border:.8pt solid var(--s-line);height:7.1mm;padding:0 1.2mm;font-weight:500;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.sheet td:first-child{text-align:center;color:#4a557a}
.sheet td.mid{text-align:center}
.sheet tbody tr:nth-child(even) td{background:var(--s-soft)}
.sheet .sub{display:flex;justify-content:center;gap:3mm;font-size:7.4pt;font-weight:400;opacity:.85}
.sheet .lines .v{display:block;min-height:6.2mm;white-space:normal}
.sheet .notes-text{font-weight:500;font-size:9pt;line-height:1.55;min-height:13mm;border-bottom:.8pt solid var(--s-line);white-space:pre-wrap;overflow:hidden;max-height:19mm}
.sheet .docs{display:grid;grid-template-columns:repeat(3,1fr);gap:1.3mm 4mm}
.sheet .sign{display:grid;grid-template-columns:1fr 1fr .7fr;gap:5mm;margin-top:auto}
.sheet .sign div{border:.8pt solid var(--s-line);border-radius:3mm;padding:2.2mm 3mm;height:15mm;display:flex;flex-direction:column;justify-content:space-between}
.sheet .sign b{font-weight:500;font-size:9pt}
.sheet .sign .v{flex:none}
.sheet .s-foot{display:flex;justify-content:space-between;font-size:7.6pt;color:#6a7392}
`,j=(e,t,a)=>'<div class="f '+a+'">'+J(e)+' <span class="v">'+J(t)+"</span></div>",W=(e,t)=>'<span class="box'+(t?" on":"")+'">'+J(e)+"</span>";function ra(e={},{logo:t="logo.webp"}={}){let a=e.children||[],n=Math.max(8,a.length),i=Array.from({length:n},(o,d)=>{var c;let l=a[d]||{};return"<tr><td>"+$(d+1)+"</td><td>"+J(l.name)+'</td><td class="mid">'+sa(l.birthday)+'</td><td class="mid">'+J($((c=l.age)!=null?c:""))+'</td><td class="mid">'+J(l.gender)+"</td><td>"+J(l.school)+"</td><td>"+J(l.notes)+"</td></tr>"}).join(""),s=e.house||"",r=e.docs||{};return'<div class="sheet"><div class="s-head"><div class="s-brand"><img src="'+J(t)+'" alt="قيم إنسان"><div><h1>استمارة بيانات أسرة</h1><p>فريق قيم إنسان التطوعي</p></div></div><div class="s-meta">'+j("رقم الاستمارة",$(e.number||""),"")+'<div class="f">تاريخ التسجيل <span class="v">'+sa(e.registered)+"</span></div>"+j("مسؤول المتابعة",e.assignee,"")+'</div></div><section class="s-box"><h2>بيانات الأسرة</h2><div class="with-photo"><div class="s-grid">'+j("اسم الأم / ولي الأمر",e.name,"c4")+j("صلة القرابة",e.relation,"c2")+j("الرقم القومي",$(e.nationalId||""),"c3")+j("رقم الموبايل",$(e.mobile||""),"c3")+j("العنوان بالتفصيل",e.address,"c4")+j("عدد أفراد الأسرة",$(e.familySize||""),"c2")+j("عدد الأطفال",a.length?$(a.length):"","c2")+j("مدة الاستمرار",e.years?$(e.years)+" سنة":"","c2")+'<div class="checks c6"><span class="label">نوع السكن:</span>'+["إيجار","ملك","استضافة","أخرى"].map(o=>W(o,s===o)).join("")+j("الإيجار الشهري",$(e.rent||""),"")+'</div></div><div class="photo">'+(e.photo?'<img src="'+J(e.photo)+'" alt="">':"صورة<br>ولي الأمر<small>٤ \xD7 ٦ سم</small>")+'</div></div></section><section class="s-box"><h2>الحالة المعيشية والصحية</h2><div class="s-grid"><div class="checks c6"><span class="label">الحالة الاجتماعية لولي الأمر:</span>'+["متزوجة","أرملة","مطلقة","مهجورة","أخرى"].map(o=>W(o,e.marital===o)).join("")+"</div>"+j("عمل ولي الأمر",e.job,"c3")+j("مصدر الدخل ومقداره",e.income,"c3")+'<div class="checks c6"><span class="label">شوار بنت:</span>'+W("تحتاج شوار",e.trousseau==="yes")+"</div>"+j("احتياجات أو ظروف خاصة",e.needs,"c6")+'</div></section><section class="s-box"><h2>الأطفال</h2><table><colgroup><col style="width:6%"><col style="width:20%"><col style="width:13%"><col style="width:6.5%"><col style="width:9.5%"><col style="width:22%"><col style="width:23%"></colgroup><thead><tr><th>م</th><th>اسم الطفل</th><th>تاريخ الميلاد</th><th>السن</th><th>النوع<div class="sub"><span>ذكر</span><span>أنثى</span></div></th><th>المدرسة / السنة الدراسية</th><th>الحالة الصحية</th><th>ملاحظات</th></tr></thead><tbody>'+i+'</tbody></table></section><section class="s-box"><h2>الحالة الصحية</h2><div class="s-grid">'+j("الشخص ونوع التعب",e.disabilityDetails,"c6")+'</div></section><section class="s-box"><h2>المستندات المرفقة</h2><div class="docs">'+W("صورة بطاقة ولي الأمر",r.card)+W("صورة شخصية حديثة لولي الأمر",r.photo)+W("شهادات ميلاد الأطفال",r.birth)+W("شهادة وفاة الأب",r.death)+W("تقارير طبية",r.medical)+j("أخرى",r.other,"")+'</div></section><section class="s-box"><h2>ملاحظات المتابعة</h2>'+(e.notes?'<div class="notes-text">'+J(e.notes)+"</div>":'<div class="lines"><span class="v"></span><span class="v"></span></div>')+'</section><div class="sign"><div><b>اسم وتوقيع المتطوع المسؤول</b><span class="v"></span></div><div><b>توقيع ولي الأمر</b><span class="v"></span></div><div><b>التاريخ</b><span class="v"></span></div></div><div class="s-foot"><span>هذه البيانات سرية، ولا تُستخدم إلا لخدمة الأسرة داخل الفريق.</span><span>قيم إنسان</span></div></div>'}var C=document.querySelector("#root"),L=document.querySelector("#dialog"),yt=document.querySelector("#notice"),da={families:"الأسر",campaigns:"الفعاليات",warehouse:"المخزن",donors:"المتبرعون",volunteers:"المتطوعون",chat:"الشات",areas:"المناطق",updates:"تحديثات الفريق",access:"الصلاحيات"},Va={families:"M3 10l9-7 9 7v10H3z M9 20v-6h6v6",campaigns:"M4 8h16l-1 13H5z M8 8V6a4 4 0 018 0v2",warehouse:"M3 8l9-5 9 5v12H3z M7 20v-8h10v8 M7 16h10",donors:"M12 20l-8-8a4.5 4.5 0 016-7l2 2 2-2a4.5 4.5 0 016 7z",volunteers:"M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2 M13 7a4 4 0 11-8 0 4 4 0 018 0z M22 21v-2a4 4 0 00-3-4 M17 3a4 4 0 010 8",chat:"M4 5h16v11H9l-5 4z M8 9.5h8 M8 12.5h5",areas:"M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1116 0z M15 10a3 3 0 11-6 0 3 3 0 016 0z",updates:"M3 10l16-5v14L3 14z M6 15l2 6h4l-2-5",access:"M12 22S4 19 4 10V5l8-3 8 3v5c0 9-8 12-8 12z M9 12l2 2 4-4"},va={admin:"أدمن",editor:"عضو",viewer:"عضو",volunteer:"عضو"},Ka={families:"sun",campaigns:"rose",warehouse:"leaf",donors:"rose",volunteers:"iris",chat:"leaf",areas:"leaf",updates:"sun",access:"iris"};function $a(){var t;let e=(v?localStorage.getItem("qiyam-team-logo"):"")||((t=window.ATHAR_CONFIG)==null?void 0:t.logoUrl)||"tree.webp";return'<div class="brand"><img src="'+m(e)+'" alt="" width="56" height="39"><div><strong>قيم إنسان</strong><small>إدارة الفريق التطوعي</small></div></div>'}var Za=(e,t,a,n,i)=>'<g transform="translate('+t+" "+a+") rotate("+i+") scale("+n+')"><path class="leaf-'+e+'" d="M0-11C7-7 7 6 0 11C-7 6-7-7 0-11Z"/><path d="M0-8V9" class="leaf-vein"/></g>',ka=()=>'<svg class="canopy" viewBox="0 0 220 160" aria-hidden="true">'+[["sun",40,40,2.1,-35],["leaf",92,22,1.7,10],["rose",140,44,1.9,40],["iris",188,30,1.5,-20],["sun",112,82,1.4,65],["iris",62,96,1.6,-60],["leaf",168,104,1.8,25],["rose",20,128,1.2,-10],["sun",206,140,1.3,50],["leaf",120,140,1.1,-40]].map(e=>Za(...e)).join("")+"</svg>",se=[],xe=[],b=null,ee=initialPage(),z="",Ne=!1,at="",Se="",la,Ue=new Date().toISOString().slice(0,7),Qa=new Intl.NumberFormat("ar-EG",{maximumFractionDigits:3}),y=e=>Qa.format(e),cairoDay=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}),F=()=>cairoDay.format(new Date),m=e=>String(e!=null?e:"").replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t]),R=()=>(b==null?void 0:b.role)==="admin",Ya={none:0,assigned:1,view:2,edit:3},Et=e=>e==="updates"?"view":e==="families"?"assigned":"none",Pt=e=>{var t,a,n;return R()?3:(n=Ya[(a=(t=b==null?void 0:b.perms)==null?void 0:t[e])!=null?a:Et(e)])!=null?n:0},te=e=>Pt(e)>=2,_=e=>Pt(e)===3,Ve=()=>te("warehouse"),Te=()=>te("money"),me="products",bt=()=>_("attendance"),le=()=>_("families"),Ze=()=>te("documents"),Qe=()=>_("documents"),f=sectionRecords,E=directoryIndex.byId,Ie=e=>{let t=E(e),a=E(t==null?void 0:t.data.parent);return t?[a==null?void 0:a.data.name,t.data.name].filter(Boolean).join(" / "):"منطقة غير محددة"},U=(...e)=>'<div class="actions">'+e.filter(Boolean).join("")+"</div>",u=(e,t,a="",n="")=>'<button type="button" class="btn '+a+'" data-action="'+t+'" data-key="'+m(n)+'">'+m(e)+"</button>",K=e=>u("حذف","record-delete","danger small",e),ce=(e="مفيش سجلات لسه.")=>'<div class="empty">'+m(e)+"</div>",X=(e,t,a="")=>'<header class="hero">'+ka()+'<div class="hero-text"><h1>'+m(e)+"</h1><p>"+m(t)+"</p></div>"+(a?'<div class="hero-cmd">'+a+"</div>":"")+"</header>",T=(e,t,a="")=>'<section class="panel"><header class="section-head"><h2>'+m(e)+"</h2>"+a+"</header>"+t+"</section>",ae=(e,t)=>'<div class="stat"><span>'+m(e)+"</span><strong>"+m(t)+"</strong></div>",B=(e,t)=>e.length?'<div class="list">'+e.map(t).join("")+"</div>":ce(),I=(e,t,a="")=>'<div class="row"><div><h3>'+m(e)+'</h3><div class="subtle">'+m(t)+"</div></div>"+a+"</div>",G=(e,t)=>'<div class="detail"><small>'+m(e)+"</small>"+m(t||"\u2014")+"</div>",Me=(e,t)=>e.map(([a,n])=>'<option value="'+m(a)+'"'+(a===t?" selected":"")+">"+m(n)+"</option>").join(""),g=(e,t,a="",n="text",i="")=>"<label>"+m(t)+'<input name="'+e+'" type="'+n+'" value="'+m(a)+'" '+i+"></label>",M=(e,t,a,n="",i="")=>"<label>"+m(t)+'<select name="'+e+'" '+i+">"+Me(a,n)+"</select></label>",ne=(e,t,a="")=>'<label class="full">'+m(t)+'<textarea name="'+e+'" maxlength="2500">'+m(a)+"</textarea></label>",ie=(e,t,a)=>g(e,t,a,"text",'maxlength="180"'),wa=()=>[["","اختار المنطقة"],...f("region").map(e=>[e.id,Ie(e.id)]).sort((e,t)=>compareNames(e[1],t[1]))];function offerQuantityUndo({row,email}){
 const undo=document.createElement('button');
 undo.type='button';undo.className='notice-undo';undo.textContent='تراجع';
 clearTimeout(la);yt.textContent='تم تعديل كمية '+row.data.name;yt.append(undo);
 la=setTimeout(()=>yt.classList.remove('visible'),10000);
 undo.onclick=async()=>{
   undo.disabled=true;
   const current=E(row.id);
   if(!_("warehouse")||b?.email!==email||current?.revision!==row.revision+1){N("اتغيّر الصنف. راجع المخزن الأول.");return}
   try{
     await P("warehouse",row.data,current);
     qiyamApply();if(!xa())refreshCurrentScreen();qiyamLater();N("رجّعنا الكمية السابقة.");
   }catch(error){N(error.message)}
 };
}
function offerRestore(id,revision,email){
 clearTimeout(la);
 const undo=document.createElement("button");
 undo.className="notice-undo";undo.type="button";undo.textContent="تراجع";
 yt.textContent="تمت أرشفة الأسرة";yt.append(undo);yt.classList.add("visible");
 const dismiss=()=>{undo.remove();yt.classList.remove("visible")};
 la=setTimeout(dismiss,10000);
 undo.onclick=async()=>{
   clearTimeout(la);undo.disabled=true;
   const row=E(id);
   if(!R()||b?.email!==email||row?.kind!=="family"||row.revision!==revision||!row.data.archived){
     N("راجع حالة الأسرة في الأرشيف قبل الاسترجاع.");return;
   }
   try{
     await P("family",{...row.data,archived:false},row);
     qiyamApply();qiyamLater();
     if(!xa())refreshCurrentScreen();
     N("رجعت الأسرة للقائمة النشطة.");
   }catch(error){N(error.message)}
 };
}
function N(e){yt.textContent=e,yt.classList.add("visible"),clearTimeout(la),la=setTimeout(()=>yt.classList.remove("visible"),3500)}function Ye(e){window.dispatchEvent(new Event('qi-chat-exit'));C.innerHTML='<main class="gate"><section class="gate-art" aria-hidden="true">'+ka()+'</section><section class="gate-card"><img class="gate-logo" src="logo.webp" alt="قيم إنسان" width="200" height="245">'+e+"</section></main>"}function Dt(e,t){var a;(a=C.querySelector("#"+e))==null||a.addEventListener("submit",async n=>{n.preventDefault();let i=n.target,s=i.querySelector("[type=submit]"),r=i.querySelector(".error");s.disabled=!0,r.textContent="";try{await t(new FormData(i),i)}catch(o){r.textContent=o.message}finally{s.disabled=!1}})}function pe(e=""){St=null;inviteRequest=null;clearFamilyFiles();if((b==null?void 0:b.role)==="none"||(b==null?void 0:b.active)===!1){Ye('<h1>الحساب ده مش مفعّل</h1><p class="gate-note">'+m(b.email)+" لسه ملوش صلاحية دخول أو الأدمن أوقفه. كلّم مسؤول الفريق.</p>"+u("خروج","logout","secondary wide"));return}Ye('<h1>أهلًا بيك في الفريق</h1><p class="gate-note">ادخل بالإيميل اللي الأدمن ضافه لك.</p><form id="login" class="gate-form">'+g("email","الإيميل","","email",'required autocomplete="username" dir="ltr" inputmode="email"')+g("password","كلمة السر","","password",'required autocomplete="current-password" dir="ltr"')+'<button class="btn wide" type="submit">دخول</button><div class="error" role="alert">'+m(e)+'</div></form><button type="button" class="link-button" data-action="forgot">نسيت كلمة السر؟</button>'),Dt("login",async a=>{await Ft(String(a.get("email")).trim().toLowerCase(),a.get("password")),await it()})}function Xa(){Ye('<h1>نسيت كلمة السر</h1><p class="gate-note">اكتب إيميلك وهيوصلك لينك تغيّر بيه كلمة السر. لو ماوصلش خلال دقايق، اطلب من الأدمن \xABلينك دخول جديد\xBB يبعته لك على واتساب.</p><form id="forgot" class="gate-form">'+g("email","الإيميل","","email",'required autocomplete="username" dir="ltr" inputmode="email"')+'<button class="btn wide" type="submit">ابعت اللينك</button><div class="error" role="alert"></div></form><button type="button" class="link-button" data-action="back-login">رجوع لتسجيل الدخول</button>'),Dt("forgot",async(e,t)=>{await Ht(String(e.get("email")).trim().toLowerCase()),t.outerHTML='<p class="gate-done">لو الإيميل ده مسجّل في الفريق، هيوصله لينك تغيير كلمة السر. افتح اللينك من نفس الموبايل.</p>'})}function en(e){Ye("<h1>"+(e==="invite"?"أهلًا بيك! اختار كلمة السر":"اختار كلمة سر جديدة")+'</h1><p class="gate-note">'+m(Jt())+'<br>كلمة السر دي هتدخل بيها بعد كده من أي موبايل.</p><form id="new-password" class="gate-form">'+g("password","كلمة السر الجديدة","","password",'required minlength="8" autocomplete="new-password" dir="ltr"')+g("confirm","اكتبها تاني","","password",'required minlength="8" autocomplete="new-password" dir="ltr"')+'<button class="btn wide" type="submit">حفظ والدخول</button><div class="error" role="alert"></div></form>'),Dt("new-password",async a=>{let n=String(a.get("password"));if(n.length<8)throw Error("كلمة السر لازم تكون ٨ حروف أو أرقام على الأقل.");if(n!==a.get("confirm"))throw Error("كلمتين السر مش زي بعض.");await ct(n),await it(),N("تم حفظ كلمة السر.")})}const familyPage=page=>Object.hasOwn(registers,page);
// The three family lists. A family lives in one list; data.familyRegister says which (empty = أسرنا).
const registers={
 families:{tab:"أسرنا",title:"الأسر",archive:"أرشيف الأسر الأساسية",to:"أسرنا",back:"رجوع للأسر",art:"families",icon:"M3 10l9-7 9 7v10H3z M9 20v-6h6v6"},
 monthly:{tab:"الشهريات",title:"كشف الشهريات",archive:"أرشيف الشهريات",to:"كشف الشهريات",back:"رجوع للشهريات",art:"families",icon:"M5 5h14v16H5z M9 3v4 M15 3v4 M5 10h14 M8 14h8 M8 17h5"},
 bags:{tab:"الشنطة الصغيرة",title:"الشنطة الصغيرة",archive:"أرشيف الشنطة الصغيرة",to:"الشنطة الصغيرة",back:"رجوع للشنطة الصغيرة",art:"campaigns",icon:"M6 9h12l-1.2 11H7.2z M9 9V7.5a3 3 0 016 0V9"}
};
const registerKeys=Object.keys(registers);
const registerOf=row=>{const key=row?.data?.familyRegister;return Object.hasOwn(registers,key)?key:"families"};
const registerIcon=key=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+registers[key].icon+'"/></svg>';

const familyTitle=()=>Ne?registers[ee].archive:registers[ee].title;
const familiesWord=n=>n===1?"أسرة واحدة":n===2?"أسرتين":y(n)+(n>2&&n<=10?" أسر":" أسرة");
function switchRegister(page){
 if(page!==ee||familySection==="areas"){resetFamilyFilters();Ne=false;et="name"}
 stopPicking();
 familySection="families";
}
let familySection="families";const mayViewFamilies=()=>Pt("families")>=2||allFamilies().length>0;
function familyAreaPage(){return on()}
function registerTabs(){
 return '<div class="reg-tabs" role="navigation" aria-label="أقسام الأسر">'+registerKeys.map(key=>{
  const count=familyRows(key).filter(r=>!r.data.archived).length;
  return '<button type="button" data-action="family-section" data-key="'+key+'"'+(ee===key?' aria-current="page"':"")+'>'+registerIcon(key)+'<span>'+registers[key].tab+'</span><b>'+y(count)+'</b></button>';
 }).join("")+'</div>';
}
function activityPage(){return R()?X("سجل النشاط","مين عدّل وإيه اللي اتغيّر، بتوقيت القاهرة.")+T("أحدث التعديلات",'<div id="activity-log" role="status">جاري التحميل…</div>'):""}
function tn(){let e=["home"];return mayViewFamilies()&&e.push("families"),(Ve()||Te())&&e.push("warehouse"),te("campaigns")&&e.push("campaigns"),mayViewFamilies()&&e.push("monthly","bags"),te("donors")&&e.push("donors"),e.push("volunteers"),v||A&&A.url?e.push("chat"):0,e.push("updates"),R()&&e.push("access","activity"),e}var St=null,je=new Map,ue=[],Le="",Xe="",et="name";async function an(e,t){try{let a=await Je("sync",{family:e,name:t});a!=null&&a.ok?(a.folder&&je.set(e,a.folder),N("اتحفظ المستند واتنسخ في فولدر الأسرة على درايف.")):(a==null?void 0:a.error)!=="drive_not_configured"&&N("المستند اتحفظ، لكن النسخ لدرايف ماتمّش. هيتنسخ مع \xABنسخ المستندات لدرايف\xBB.")}catch(a){N("المستند اتحفظ، لكن النسخ لدرايف ماتمّش. هيتنسخ مع \xABنسخ المستندات لدرايف\xBB.")}}async function savePayment(id,volunteer,amount,day){
 if(!_("money"))throw Error("محتاج صلاحية تسجيل الفلوس.");
 if(v){await P("target_payment",{volunteer,amount,date:day,notes:""},null,id);return}
 const data={volunteer,amount,date:day,notes:""};
 await S("/rest/v1/records?on_conflict=id",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:{id,kind:"target_payment",data,revision:1}});
}
// Only the permissions screen needs the invitation status from the admin function.
let inviteRequest;
function loadInvites(){
 if(!R()||St||inviteRequest)return;
 const owner=b.email,request=inviteRequest=ve("list");
 request.then(r=>new Map(r.accounts.map(a=>[a.email,a]))).catch(()=>new Map()).then(states=>{
  if(request!==inviteRequest)return;
  inviteRequest=null;
  if(!R()||b.email!==owner)return;
  St=states;
  if(ee==="access"&&!xa())refreshCurrentScreen();
  else if(ee==="access"){
   const refresh=()=>{if(ee==="access"&&St===states&&!xa())refreshCurrentScreen()};
   if(L.open)L.addEventListener("close",refresh,{once:true});
   else document.activeElement?.addEventListener("blur",()=>setTimeout(refresh,0),{once:true});
  }
 });
}
async function nt(){
 qiyamChanges.length=0;
 const admin=R();
 if(!admin)Ne=false;
 St=null;inviteRequest=null;
 const adminData=admin?Promise.all([Xt(),aa().then(x=>new Map(x.filter(e=>e.folder_url).map(e=>[e.family,e.folder_url])))]):null;
 adminData&&adminData.catch(()=>{});const [rowsNow,targetsNow]=await Promise.all([pt(),ft().catch(()=>null)]);se=rowsNow;try{ue=(targetsNow||[]).map(entry=>{const target=E(entry.volunteer)?.data.pledgeTarget;return target!=null&&target!==''?{...entry,target:Number(target)}:entry})}catch(e){ue=[]}if(admin){[xe,je]=await adminData}qiyamSave()}var qe="off",ca,tt=!1,xt;function ma(e){qe=e;let t=C.querySelector(".sync");t&&(t.dataset.state=e,t.title=Sa())}var Sa=()=>({live:"متزامن مباشرةً مع باقي الأجهزة",off:"بيتحدّث كل دقيقة",demo:"نسخة تجريبية"})[qe]||"";function xa(){let e=document.activeElement;return L.open||!!document.querySelector("dialog[open]")||e&&C.contains(e)&&e.matches("input,textarea,select")}function refreshCurrentScreen(){
 const position=window.scrollY;
 const openPanels=[...C.querySelectorAll('.case-record,.flow-log,.flow-hint,.flow-bulk,.flow-stock details,.flow-item details')].map(el=>el.open);
 const active=C.querySelector('.directory-search input');
 const query=active?.value;
 const eventFilters=[...C.querySelectorAll('[name=itemSearch],[name=eventStockFilter],[name=eventSort]')].map(c=>[c.name,c.value]);
 oe();
 C.querySelectorAll('.case-record,.flow-log,.flow-hint,.flow-bulk,.flow-stock details,.flow-item details').forEach((el,i)=>{if(openPanels[i])el.open=true});
 for(const [name,value] of eventFilters){
   const field=C.querySelector('[name="'+name+'"]');
   if(field&&field.value!==value){field.value=value;field.dispatchEvent(new Event(field.tagName==="SELECT"?"change":"input",{bubbles:true}))}
 }
 const next=C.querySelector('.directory-search input');
 if(query&&next){next.value=query;next.dispatchEvent(new Event('input'))}
 window.scrollTo(0,position)
}
async function qa(){if(!b)return;if(xa()){tt=!0;return}tt=!1;try{let t=b,a=await ut();if(!a||a.role==="none"||a.active===!1){b=a,await ze(),pe();return}b=a;await nt();if(t.role===a.role&&JSON.stringify(t.perms)===JSON.stringify(a.perms)&&xa()){tt=true;return}refreshCurrentScreen()}catch(t){t.status===401&&(b=null,pe(t.message))}}function Ce(){clearTimeout(ca),ca=setTimeout(qa,700)}async function _a(){if(v){qe="demo";return}clearInterval(xt),xt=setInterval(async()=>{await mt(),qe!=="live"&&!document.hidden&&Ce()},6e4);try{await Gt(Ce,e=>ma(e==="SUBSCRIBED"?"live":"off"))}catch(e){ma("off")}}function qiyamSave(){try{if(!v&&w?.user?.email&&b)localStorage.setItem("qiyam-cache",JSON.stringify({email:w.user.email.toLowerCase(),member:b,rows:se,targets:ue,at:Date.now()}))}catch(e){}}
function qiyamBoot(){try{if(v)return!1;w!=null||(w=Ba());const c=JSON.parse(localStorage.getItem("qiyam-cache")||"null");if(!c||!w?.user?.email||c.email!==w.user.email.toLowerCase()||!c.member||c.member.active===!1)return!1;b=c.member;se=c.rows||[];ue=c.targets||[];restoreOpenView(true);oe();return!0}catch(e){return!1}}
const openViewKey="qiyam-open-view";
let pendingOpenView;
try{
 if(!new URLSearchParams(location.search).has("tab"))pendingOpenView=JSON.parse(sessionStorage.getItem(openViewKey)||"null");
}catch{}
function restoreOpenView(cached=false){
 const view=pendingOpenView;
 if(!view||!b)return;
 if(view.email!==b.email){pendingOpenView=null;return}
 const permitted=tn().includes(view.page);
 const kind=familyPage(view.page)?"family":view.page==="campaigns"?"campaign":"";
 const detail=kind&&view.id&&E(view.id)?.kind===kind&&(kind!=="family"||registerOf(E(view.id))===view.page)?view.id:"";
 if(cached&&(!permitted||view.id&&kind&&!detail))return;
 pendingOpenView=null;
 if(!permitted)return;
 ee=view.page;
 z=detail;
 if(ee==="warehouse")me=view.warehouse==="money"&&Te()?"money":Ve()?"products":"money";
 Ne=R()&&Boolean(view.archived);if(familyPage(ee))familySection="families";
 if(ee==="volunteers"&&view.attendance&&E(view.attendance)?.kind==="attendance_day")he=view.attendance;
}
function saveOpenView(){
 if(!b?.email||pendingOpenView?.email===b.email)return;
 const id=familyPage(ee)||ee==="campaigns"?z:"";
 try{
  sessionStorage.setItem(openViewKey,JSON.stringify({email:b.email,page:ee,id,warehouse:me,familySection,archived:Ne,attendance:he}));
 }catch{}
}
let qiyamRetry=0;async function it(){const cached=!document.querySelector("nav [data-action=nav]")&&qiyamBoot();try{if(b=await ut(),!b||b.role==="none"||b.active===!1){try{localStorage.removeItem("qiyam-cache")}catch(e){}pe();return}await nt(),restoreOpenView(),oe(),resumeFamilyDraft(),_a()}catch(e){if((cached||document.querySelector("nav [data-action=nav]"))&&e.status!==401){N("النت ضعيف. بتشوف آخر نسخة اتحفظت، وهيتحدّث لوحده أول ما النت يرجع.");clearTimeout(qiyamRetry);qiyamRetry=setTimeout(it,15e3);return}pe(e.message)}}async function nn(){try{let e=await Bt();if(e&&["invite","recovery","magiclink"].includes(e.type)){en(e.type);return}}catch(e){pe(e.message);return}await it()}function oe(){syncFileViewer();var i;let e=tn();if(ee==="chat"&&e.includes("chat")&&C.querySelector("#chat-root")){window.qiyamChatMount&&window.qiyamChatMount();return}e.includes(ee)||(ee=e[0],z="");if(z&&(familyPage(ee)?E(z)?.kind!=="family"||registerOf(E(z))!==ee:ee==="campaigns"&&!E(z)))z="";let t=e.map(s=>'<button type="button" data-action="nav" data-key="'+s+'" data-leaf="'+Ka[s]+'"'+(s===ee?' aria-current="page"':"")+'><svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+Va[s]+'"/></svg><span>'+da[s]+"</span></button>").join(""),a={home:workspace.dashboard,activity:activityPage,families:familyAreaPage,monthly:familyAreaPage,bags:familyAreaPage,campaigns:Sn,warehouse:yn,donors:_n,volunteers:Ia,chat:()=>'<div id="chat-root" class="chat-root"><p class="chat-wait">لحظة…</p></div>',updates:Tn,access:Rn}[ee],n=((i=f("volunteer").find(s=>s.data.email===b.email))==null?void 0:i.data.name)||b.email;C.innerHTML='<div class="shell"><aside>'+$a()+'<nav aria-label="أقسام التطبيق">'+t+'</nav><div class="nav-foot">'+(v&&!R()?u("العودة للأدمن","demo-account","secondary small","admin@example.test"):"")+'<button type="button" class="account" data-action="account"><span class="avatar" aria-hidden="true">'+qiyamMeFace(n)+"</span><span><strong>"+m(n)+"</strong><small>"+m(va[b.role]||"")+'</small></span></button></div></aside><main class="main"><div class="top"><span class="crumb">'+da[ee]+'</span><span class="top-tools">'+(v?'<span class="demo">نسخة تجريبية \xB7 بيانات وهمية على الجهاز</span>':'<span class="sync" data-state="'+qe+'" title="'+Sa()+'"></span>'+u("تحديث","refresh","ghost small"))+"</span></div>"+a()+"</main></div>",workspace.navigation(),saveOpenView(),ee==="activity"&&R()&&loadActivity(C.querySelector("#activity-log"),S,R,m,v,f("volunteer"),demoLog,xe),mountTabs(C.querySelector("main.main"),ee==="volunteers"?"team":familyPage(ee)&&z?"family-"+z:"",Ze()?Ua:null,familyTab);
 if(familyPage(ee)&&!z&&Ze())void loadFamilyFiles();
 // Opening the file needs the same list as the documents tab. Load it once per view.
 if(C.querySelector(".case-portrait")&&!C.querySelector("#group-docs")?.dataset.loaded)Ua();
 qiyamChatBoot(),window.qiyamAfterRender&&!z&&window.qiyamAfterRender(ee)}
const familyBatch=12;
let familyLimit=familyBatch,familySearchFrame,queue="",shownRows=[];
function resetFamilyFilters(){familyLimit=familyBatch;at=Se=Le=Xe=queue=""}
let reviewAge=16;
const familyFactsCache=new WeakMap();
function summaryOf(row,date){
 let summary=familyFactsCache.get(row.data);
 if(summary?.date!==date){
  summary={date,ages:ageDetails(row.data,date),missing:gaps(row.data)};
  familyFactsCache.set(row.data,summary);
 }
 return summary;
}
function sn(date){
 const q=searchKey(at);
 const rows=familyRows().filter(r=>!!r.data.archived===Ne&&matchesGroup(r,q));
 if(et==="age"){
  const score=r=>{const a=summaryOf(r,date).ages;return a.partial?-1:a.youngest};
  rows.sort((a,b)=>score(b)-score(a)||byName(a,b));
 }
 // The directory already sorts by name once per snapshot.
 return rows;
}
function familyCards(rows,date){
 const options={limit:reviewAge,date,docs:Ze(),move:le(),picking:familyPicking};
 return rows.map(r=>familyCard(r,{...options,...summaryOf(r,date),fileState:options.docs?fileState(r):null,
  picked:familyPicked.has(r.id),kids:qiyamKids(r.data.children?.length||0),
  phone:familyPhone(r.data.mobile)||familyPhone(r.data.whatsapp),urgent:needLevel(r.data.priority)==="4"})).join("");
}
function appendFamilies(button){
 const grid=C.querySelector("#family-list .fam-grid");
 if(!grid||!button?.isConnected)return;
 const offset=grid.childElementCount;
 familyLimit=offset+familyBatch;
 grid.insertAdjacentHTML("beforeend",familyCards(shownRows.slice(offset,familyLimit),today()));
 if(familyLimit>=shownRows.length)button.closest("family-more")?.remove();
}
function we(){
 const date=today(),found=sn(date),groups={"":found,dates:[],gap:[],docs:[]};
 const docs=Ze();
 if(!docs&&queue==="docs")queue="";
 let pending=false,failed=false;
 for(const row of found){
   const stats=summaryOf(row,date);
   if(stats.ages.partial)groups.dates.push(row);
   if(stats.missing.length)groups.gap.push(row);
   if(docs){
     const state=fileState(row);
     if(state.tone==="missing")groups.docs.push(row);
     if(state.tone==="waiting")pending=true;
     if(state.tone==="error")failed=true;
   }
 }
 const rows=groups[queue]||found;
 shownRows=rows;
 const filtered=at||queue;
 const filters=[["","الكل",found.length],["dates","راجع الميلاد",groups.dates.length,"sand"],["gap","بيانات ناقصة",groups.gap.length]];
 if(docs)filters.push(["docs","مستندات ناقصة",pending||failed?null:groups.docs.length,"hot"]);
 const presets=meters("queue",filters,queue);
 const bar='<div class="fam-bar">'+
  (filtered?'<span class="fam-found" role="status">'+(rows.length?familiesWord(rows.length):"")+"</span>"+u("مسح الفلاتر","family-clear","ghost small"):
  '<span class="age-settings" role="group" aria-label="المدة الباقية لحد ما أصغر طفل يوصل سن"><span>الباقي لحد سن</span>'+[16,18].map(n=>'<button type="button" aria-pressed="'+(n===reviewAge)+'" data-action="review-age" data-key="'+n+'">'+y(n)+"</button>").join("")+"</span>")+
  (R()?u(Ne?"رجوع للنشطة":"الأرشيف","archive-toggle","ghost small"):"")+"</div>";
 const warning=failed?'<div class="file-warning" role="status">تعذّر التحقق من بعض المستندات. '+u("إعادة المحاولة","family-files-retry","secondary small")+'</div>':"";
 const list=familyCards(rows.slice(0,familyLimit),date);
 const more=rows.length>familyLimit?'<family-more>'+u("عرض المزيد","family-more","secondary wide")+'</family-more>':"";
 const empty=queue==="docs"&&(pending||failed)?(pending?"جاري مراجعة المستندات…":"لم نتمكن من تأكيد حالة المستندات."):queue==="docs"&&found.length?"كل المستندات الأساسية ظاهرة.":filtered?"مفيش نتيجة هنا. جرّب مسح الفلاتر.":Ne?"الأرشيف فاضي.":ee==="bags"&&le()?"لسه مفيش أسر هنا. ضيف أسرة جديدة، أو افتح «أسرنا» واضغط «نقل» على أي أسرة.":"مفيش أسر في القسم ده لسه.";
 return presets+bar+warning+(rows.length?'<div class="fam-grid">'+list+"</div>"+more:ce(empty)+foundElsewhere());
}
// Append near the end, keeping already drawn cards, their images and focus intact.
if(typeof IntersectionObserver==="function"){
 const moreObserver=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting&&target.isConnected)appendFamilies(target.firstElementChild);
 },{rootMargin:"450px 0px"});
 window.customElements?.define("family-more",class extends HTMLElement{
  connectedCallback(){moreObserver.observe(this)}
  disconnectedCallback(){moreObserver.unobserve(this)}
 });
}
// A search that finds nothing here says which of the other two lists has the family.
function foundElsewhere(){
 if(!at)return "";
 const q=searchKey(at);
 const hits=registerKeys.filter(key=>key!==ee).map(key=>[key,familyRows(key).filter(r=>!r.data.archived&&matchesGroup(r,q)).length]).filter(([,n])=>n);
 return hits.length?'<div class="fam-elsewhere"><span>موجودة في:</span>'+hits.map(([key,n])=>u(registers[key].to+" ("+y(n)+")","family-found","secondary small",key)).join("")+"</div>":"";
}
function familyPhone(value){
 const raw=String(value??"").trim();
 if(!raw)return null;
 const number=searchKey(raw).replace(/[\s().\u200e\u200f-]/g,"").replace(/^00/,"+");
 return {text:raw.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15)),href:/^\+?[0-9]{7,15}$/.test(number)?"tel:"+number:""};
}
function on(){
 const row=E(z);
 if(row?.kind==="family"&&registerOf(row)===ee)return un(row);
 const active=familyRows().filter(r=>!!r.data.archived===Ne);
 const kids=active.reduce((n,r)=>n+(r.data.children?.length||0),0);
 const add=le()&&!Ne&&!familyPicking?u("+ إضافة أسرة","family-edit","flow-primary"):"";
 const toolbar=`<div class="quantity-filters" role="group" aria-label="فلترة الأسر">
 <input id="family-search" type="search" aria-label="بحث بالاسم أو الموبايل أو العنوان أو اسم طفل" placeholder="اسم أو تليفون أو عنوان" value="${m(at)}">
 <select id="family-sort" aria-label="ترتيب">${Me([["name","الاسم أ – ي"],["age","الأقرب للمراجعة"]],et)}</select></div>`;
 return header(registers[ee].art,familyTitle(),active.length?familiesWord(active.length)+" · "+qiyamKids(kids):"",add).replace("flow-head","flow-head reg-head")+registerTabs()+toolbar+
  '<select name="queue" hidden aria-label="مجموعة الأسر">'+Me([["","الكل"],["dates","راجع الميلاد"],["gap","بيانات ناقصة"],...(Ze()?[["docs","مستندات ناقصة"]]:[])],queue)+'</select>'+
  '<section id="family-list" aria-label="قائمة الأسر">'+we()+'</section>'+pickBar();
}
// Moving families between the three lists. Documents, aid and follow-ups stay attached to the same file.
let familyPicking=false;
const familyPicked=new Set();
function stopPicking(){familyPicking=false;familyPicked.clear()}
function pickBar(){
 if(!familyPicking)return "";
 const n=familyPicked.size;
 return '<div class="pick-bar" role="region" aria-label="نقل أسر محددة"><strong role="status">'+(n?"محدد "+familiesWord(n):"اضغط على الأسر اللي هتتنقل")+'</strong><button type="button" class="btn small" data-action="family-move-picked"'+(n?"":" disabled")+'>نقل</button>'+u("إلغاء","family-pick-stop","ghost small")+'</div>';
}
function togglePicked(id){
 familyPicked.has(id)?familyPicked.delete(id):familyPicked.add(id);
 C.querySelector('.fam [data-action="family-pick"][data-key="'+CSS.escape(id)+'"]')?.setAttribute("aria-pressed",String(familyPicked.has(id)));
 const bar=C.querySelector(".pick-bar");
 if(bar)bar.outerHTML=pickBar();
}
function openMove(ids){
 const rows=ids.map(id=>E(id)).filter(r=>r?.kind==="family");
 if(!le()||!rows.length)return;
 const single=rows.length===1;
 L.innerHTML='<div class="move-sheet"><div class="section-head dialog-head"><h2 id="dialog-title">'+m(single?"نقل "+rows[0].data.name:"نقل "+familiesWord(rows.length))+"</h2>"+u("إغلاق","close","ghost small")+
  '</div><p class="subtle">هتتنقل لأنهي قسم؟ البيانات والمستندات والمتابعات هتفضل زي ما هي.</p><div class="move-choices">'+
  registerKeys.map(key=>{
   const here=rows.every(r=>registerOf(r)===key);
   return '<button type="button" data-action="family-move-to" data-register="'+key+'" data-key="'+m(rows.map(r=>r.id).join("|"))+'"'+(here?" disabled":"")+'>'+registerIcon(key)+'<strong>'+registers[key].to+"</strong>"+(here?"<small>موجودة هنا دلوقتي</small>":"")+"</button>";
  }).join("")+"</div>"+(single&&!z?u("اختار أسر تانية معاها","family-pick-start","ghost small wide",rows[0].id):"")+"</div>";
 L.setAttribute("aria-labelledby","dialog-title");
 L.open||L.showModal();
 L.querySelector(".move-choices button:not([disabled])")?.focus();
}
async function moveFamilies(ids,target){
 if(!le()||!Object.hasOwn(registers,target))return;
 const rows=[...new Set(ids)].map(id=>E(id)).filter(r=>r?.kind==="family"&&registerOf(r)!==target);
 L.close();
 if(!rows.length)return;
 const email=b.email,moved=[];
 let problem;
 for(const row of rows){
  try{
   await P("family",{...row.data,familyRegister:target},row);
   moved.push({id:row.id,name:row.data.name,from:row.data.familyRegister,revision:(row.revision||0)+1});
  }catch(error){problem=error}
 }
 qiyamApply();
 stopPicking();
 if(z&&moved.some(x=>x.id===z)){const archived=Ne;switchRegister(target);ee=target;Ne=archived}
 refreshCurrentScreen();qiyamLater();
 if(!moved.length){N(problem?.message?.startsWith("السجل اتغيّر")?"حد عدّل الأسرة دلوقتي. حدّث الصفحة وجرّب تاني.":problem?.message||"ماتنقلتش. جرّب تاني.");return}
 const failed=rows.length-moved.length;
 offerMoveBack(moved,email,(moved.length===1?"اتنقلت "+moved[0].name:"اتنقلت "+familiesWord(moved.length))+" إلى "+registers[target].to+(failed?" · "+familiesWord(failed)+" ماتنقلتش":""));
}
function offerMoveBack(moved,email,text){
 clearTimeout(la);
 const undo=document.createElement("button");
 undo.className="notice-undo";undo.type="button";undo.textContent="تراجع";
 yt.textContent=text;yt.append(undo);yt.classList.add("visible");
 la=setTimeout(()=>{undo.remove();yt.classList.remove("visible")},10000);
 undo.onclick=async()=>{
  clearTimeout(la);undo.disabled=true;
  if(!le()||b?.email!==email)return;
  let back=0;
  for(const item of moved){
   const row=E(item.id);
   if(row?.kind!=="family"||row.revision!==item.revision)continue;
   const data={...row.data};
   if(item.from===undefined)delete data.familyRegister;else data.familyRegister=item.from;
   try{await P("family",data,row);back++}catch{}
  }
  qiyamApply();
  if(z&&moved.some(x=>x.id===z)){const archived=Ne,page=registerOf(E(z));switchRegister(page);ee=page;Ne=archived}
  if(!xa())refreshCurrentScreen();
  qiyamLater();
  N(back===moved.length?"رجعت مكانها.":back?"رجعت "+familiesWord(back)+" بس. الباقي اتعدّل بعد النقل.":"ماقدرناش نرجّعها. راجع الأسرة في قسمها الجديد.");
 };
}
document.addEventListener("change",e=>{
 if(e.target.name!=="queue"||!familyPage(ee))return;
 queue=e.target.value;familyLimit=familyBatch;
 const selected=queue;
 C.querySelector("#family-list").innerHTML=we();
 C.querySelector('[data-meter="queue"][data-value="'+selected+'"]')?.focus({preventScroll:true});
});
document.addEventListener("click",e=>{
 const fix=e.target.closest("[data-fix]"),row=E(z);
 if(!fix||!le()||row?.kind!=="family"||!familyPage(ee)||registerOf(row)!==ee)return;
 openFamilyEditor(row);
 const form=L.querySelector("form"),input=fix.dataset.fix==="birthday"?[...form.querySelectorAll(".child")].map(kid=>[kid.querySelector("[name=childName]"),kid.querySelector("[name=birthday]")]).find(([,day])=>!day.value)?.[1]:fix.dataset.fix==="children"?form.querySelector("[data-action=child-add]"):form.elements.namedItem(fix.dataset.fix);
 if(input)requestAnimationFrame(()=>{if(form.isConnected)form.revealField(input)});
});
var Ea=[["father","اسم الأب"],["deathDate","تاريخ وفاة الأب","date"],["relation","صفة ولي الأمر"],["nationalId","الرقم القومي لولي الأمر","text",'inputmode="numeric" maxlength="14"'],["familySize","عدد أفراد الأسرة","number",'min="1" max="40" step="1"'],["job","وظيفة الأم أو ولي الأمر"],["mobile","رقم الموبايل","tel"],["whatsapp","رقم الواتساب","tel"],["address","العنوان بالتفصيل"],["landmark","علامة مميزة"],["rent","الإيجار الشهري"],["income","الدخل"],["pension","المعاش وقيمته"],["needs","الاحتياجات الحالية"],["visit","آخر زيارة","date"]],Pa=[["","غير محدد"],["no","لا"],["yes","نعم"]],st=[["","غير محددة"],["4","عاجل"],["2","يحتاج متابعة"],["1","احتياج مستقر"]],Da=[["yes","شوار بنت"]],rn=[["","غير محدد"],...["متزوجة","أرملة","مطلقة","مهجورة","أخرى"].map(e=>[e,e])],dn=[["",""],["ذكر","ذكر"],["أنثى","أنثى"]],Ke=(e,t)=>{var a;return t&&((a=e.find(([n])=>n===t))==null?void 0:a[1])||""},cn=e=>e.trousseau==="yes"?'<span class="tag trousseau">شوار بنت</span>':e.trousseau==="done"?'<span class="tag">الشوار اتجهز</span>':"";function mn(e){if(!e)return"";let t=F(),a=Number(t.slice(0,4))-Number(e.slice(0,4))-(t.slice(5)<e.slice(5)?1:0);return a>=0?" \xB7 "+y(a)+" سنة":""}
function familyFacts(rows){
 const items=rows.filter(([,value])=>String(value??"").trim()).map(([key,value,wide])=>
   '<div'+(wide?' class="wide"':'')+'><dt>'+m(key)+'</dt><dd dir="auto">'+m(value)+'</dd></div>');
 return items.length?'<dl class="family-facts">'+items.join("")+'</dl>':"";
}
function familyContact(value,wa=false){
 const raw=String(value??"").trim();
 if(!raw)return "";
 const label=wa?"واتساب":"اتصال";
 const number=searchKey(raw).replace(/[\s().\u200e\u200f-]/g,"").replace(/^00/,"+");
 let href="";
 if(/^\+?[0-9]{7,15}$/.test(number)){
   const digits=number.replace(/^\+/,"").replace(/^0(?=1\d{9}$)/,"20");
   if(!wa)href="tel:"+number;
   else if(/^[1-9]\d{8,14}$/.test(digits))href="https://wa.me/"+digits;
 }
 const content='<span>'+(href?label:wa?"واتساب":"الموبايل")+'</span><bdi dir="ltr">'+m(raw.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15)))+'</bdi>';
 return href?'<a href="'+href+'"'+(wa?' target="_blank" rel="noopener noreferrer"':'')+'>'+content+'</a>':'<div>'+content+'</div>';
}
function familyOverview(row){
 const t=row.data;
 const medical=f("medical").filter(item=>item.data.family===row.id);
 const contacts=familyContact(t.mobile)+familyContact(t.whatsapp,true);
 const address=familyFacts([["العنوان",t.address,true],["علامة مميزة",t.landmark,true]]);
 const needs=String(t.needs??"").trim();
 const summary=(needs?'<div class="case-needs"><h2>الاحتياجات الحالية</h2><p>'+m(needs)+'</p></div>':"")+
   (contacts?'<div class="case-contacts">'+contacts+'</div>':'<p class="subtle">مفيش رقم تواصل مسجّل.</p>')+address;
 const section=(title,fields)=>fields?'<details class="panel case-record" data-part="profile"><summary>'+m(title)+'</summary>'+fields+'</details>':"";
 const follow=familyFacts([["مسؤول المتابعة",E(t.assignee)?.data.name||t.assigneeName||t.staff],["آخر زيارة",t.visit],["ملاحظات المتابعة",t.notes,true]]);
 const health=familyFacts([["الشخص",t.healthPerson],["الحالة",legacyHealth(t)],...medical.map(({data})=>[data.person||"متابعة صحية",data.notes,true])]);
 const home=familyFacts([["عدد أفراد الأسرة",t.familySize],["الحالة الاجتماعية",t.marital],["وظيفة الأم أو ولي الأمر",t.job],["نوع السكن",t.house],["الإيجار الشهري",t.rent],["الدخل",t.income],["المعاش",t.pension]]);
 const record=familyFacts([["صفة ولي الأمر",t.relation],["الرقم القومي لولي الأمر",t.nationalId],["اسم الأب",t.father],["تاريخ وفاة الأب",t.deathDate],["تاريخ التسجيل",t.registered||row.created_at?.slice(0,10)],["عدد سنوات المتابعة",t.years]]);
 const tools=U(u("طباعة الاستمارة","family-print","secondary small",row.id),R()&&u(t.archived?"استرجاع الأسرة":"أرشفة الأسرة","family-archive","secondary small archive-action",row.id),R()&&t.archived&&u("حذف نهائي","family-delete","danger small",row.id));
 const assigned=t.assignee&&t.assignee===f("volunteer").find(o=>o.data.email===b.email)?.id;
 const quick=familyActions(row,le(),le()||assigned,latestByFamily(f("aid")).get(row.id),latestByFamily(f("followup")).get(row.id));
 return '<section class="panel case-summary" data-part="profile" aria-label="احتياجات الأسرة والتواصل">'+peerLinks(row)+quick+summary+'</section>'+
   section("المتابعة",follow)+section("الحالة الصحية",health)+section("الأسرة والسكن والدخل",home)+
   (record?'<details class="panel case-record" data-part="profile"><summary>بيانات ولي الأمر والأب والتسجيل</summary>'+record+'</details>':"")+
   section("طباعة وإدارة الملف",tools);
}
function familyHeading(e){
 const d=e.data,list=registerOf(e);
 return `<div class="family-toolbar">${u(registers[list].back,"family-back","secondary small")}
 ${Ze()?u("المستندات","family-documents","secondary small",e.id):""}
 ${le()?u("تعديل الملف","family-edit","small",e.id):""}</div>
 <header class="hero case-heading"><div class="case-identity">
 <div class="case-info"><div class="case-title"><h1>${m(d.name)}</h1><span class="tag">${timeLeft(d,reviewAge)}</span></div>
 <p>${qiyamKids(d.children?.length||0)}</p>
 <div class="case-register">${registerIcon(list)}<span>${registers[list].to}</span>${le()?u("نقل لقسم تاني","family-move","small",e.id):""}</div>
 ${d.archived?'<span class="tag">مؤرشفة</span>':""}${cn(d)}${Ze()?'<div class="case-files" role="status">جاري مراجعة المستندات…</div>':""}</div>
 ${Ze()?'<div class="case-portrait"></div>':""}</div></header>`;
}
function familyPeers(row){
 if(!row||row.kind!=="family")return [];
 familyRows();
 const members=groupedFamilies.members.get(row.id)||[];
 const key=familyKeys(row.data);
 return allFamilies().filter(other=>{
  if(other.id===row.id||(!R()&&other.data.archived))return false;
  if(members.includes(other))return true;
  if(!R())return false;
  const peer=familyKeys(other.data);
  return (key.mother&&key.mother===peer.mother)||(key.national&&key.national===peer.national);
 });
}
function peerLinks(row){
 const peers=familyPeers(row);
 if(!peers.length)return "";
 const link=(other,i)=>{
  const count=Ze()?familyFiles.get(other.id)?.docs?.length:null;
  const title=[registers[registerOf(other)].tab,other.data.archived?"أرشيف":"نشطة",other.data.father,count!=null?"المرفقات "+y(count):""].filter(Boolean).join(" · ");
  return u((Ze()?"مستندات سجل ":"فتح سجل ")+y(i+1)+" · "+title,Ze()?"related-docs":"related-family","secondary small",other.id);
 };
 return '<aside class="file-warning"><b>سجلات مشابهة</b><p>راجع بيانات كل سجل ومستنداته قبل رفع ورق جديد. كل ملف محفوظ بشكل مستقل.</p>'+peers.map(link).join("")+'</aside>';
}
function showFamilyDocs(row,fromPeer=false){
 if(!Ze()||row?.kind!=="family"||!familyPage(ee))return;
 if(fromPeer){
  if(!familyPeers(E(z)).some(p=>p.id===row.id))return;
  switchRegister(registerOf(row));ee=registerOf(row);Ne=!!row.data.archived;resetFamilyFilters();
 }else if(registerOf(row)!==ee||!!row.data.archived!==Ne)return;
 if(z!==row.id)zn(row.id);
 const button=C.querySelector("#tab-docs");
 if(button){button.click();button.scrollIntoView({block:"nearest",inline:"nearest"})}
}
function un(e){
 const pending=part=>'<section class="panel" data-part="'+part+'" data-deferred></section>';
 return familyHeading(e)+familyOverview(e)+pending("children")+pending("aid")+pending("updates")+
 (Ze()?'<section class="panel docs-panel" id="docs-panel" data-part="docs"><header class="section-head"><div><h2>مستندات الأسرة</h2><p class="subtle">'+(v?"تجربة منفصلة. مستندات الأسر الحقيقية متاحة في التطبيق الأصلي فقط.":Qe()?"راجع الملفات المحفوظة قبل إضافة أي مستند جديد.":"المستندات المتاحة لحسابك.")+"</p></div>"+(R()&&je.get(e.id)?'<a class="btn secondary small" target="_blank" rel="noopener" href="'+m(je.get(e.id))+'">فولدر الأسرة على درايف</a>':"")+u("تحديث المستندات","documents-reload","secondary small",e.id)+'</header>'+peerLinks(e)+'<div id="documents" aria-live="polite"><span class="waiting">جاري تحميل المستندات…</span></div></section>':"");
}
// Build long histories only when the tab is first opened in this view.
function familyTab(part,panel){
 const e=E(z),t=e.data;
 if(part==="children"){
   const rows=[...(t.children||[])].sort(byName);
   panel.innerHTML=partPanel(part,"الأطفال",B(rows,child=>I(child.name,[(child.birthday||"")+mn(child.birthday),child.gender,child.school,child.notes].filter(Boolean).join(" · "))));
   return;
 }
 const aid=part==="aid";
 const rows=f(aid?"aid":"followup").filter(row=>row.data.family===e.id)
   .sort((a,b)=>String(b.data.date||"").localeCompare(a.data.date||"")||String(b.created_at||"").localeCompare(a.created_at||""));
 const canUpdate=le()||(!aid&&t.assignee&&t.assignee===f("volunteer").find(o=>o.data.email===b.email)?.id);
 const add=canUpdate?u(aid?"+ تسجيل مساعدة":"+ تحديث جديد",aid?"aid-add":"followup-add","small",e.id):"";
 const list=aid?'<div class="list"></div>':'<ol class="timeline"></ol>';
 panel.innerHTML=partPanel(part,aid?"سجل المساعدات":"تحديثات الحالة",rows.length?list:ce(aid?"لسه مفيش مساعدات مسجّلة.":"لسه مفيش تحديثات. أي جديد في حال الأسرة اكتبه هنا."),add);
 if(!rows.length)return;
 const host=panel.querySelector(".list,.timeline");
 const more=document.createElement("button");
 more.type="button";more.className="btn secondary wide";
 function item(row){
   const d=row.data;
   if(aid)return I(d.name,[d.date,d.notes].filter(Boolean).join(" · "),le()?U(u("تعديل","aid-edit","secondary small",row.id),K(row.id)):"");
   return '<li><div class="timeline-head"><strong>'+m(d.date)+'</strong>'+
     (d.authorName||d.author?'<span class="subtle">'+m(d.authorName&&!d.authorName.includes("@")?d.authorName:actorName(d.author,f("volunteer"),xe))+'</span>':"")+
     (le()||d.author===b.email?K(row.id):"")+'</div><p>'+m(d.notes)+'</p></li>';
 }
 let offset=0;
 function append(){
   const page=rows.slice(offset,offset+30);
   host.insertAdjacentHTML("beforeend",page.map(item).join(""));
   offset+=page.length;
   if(offset>=rows.length)more.remove();
   else more.textContent="عرض الأقدم ("+y(rows.length-offset)+" متبقي)";
 }
 more.onclick=append;
 host.after(more);
 append();
}

// Only filenames and small previews, kept in memory and scoped to this account and permissions.
const familyFiles=new Map(),portraitCache=new Map();
let fileViewer="",fileEpoch=0,loadingFiles=null;
const fileLifetime=45000;
function clearFamilyFiles(){
 fileEpoch++;loadingFiles=null;fileViewer="";
 familyFiles.clear();portraitCache.clear();registerSnapshot=null;
}
function syncFileViewer(){
 const current=Ze()&&b?.active!==false?JSON.stringify([b?.email,b?.role,Pt("families"),Pt("documents")]):"";
 if(current!==fileViewer){clearFamilyFiles();fileViewer=current}
}
function forgetFamilyFiles(id){
 fileEpoch++;loadingFiles=null;familyFiles.delete(id);portraitCache.delete(id);registerSnapshot=null;
}
function storeFiles(id,docs){
 const photo=docs?.filter(f=>f.type==="photo").pop()?.name;
 if(portraitCache.get(id)?.name!==photo)portraitCache.delete(id);
 familyFiles.set(id,{docs,photo,expires:Date.now()+fileLifetime});
 registerSnapshot=null;
}
function fileState(row){
 const entry=familyFiles.get(row.id);
 if(!entry)return {tone:"waiting",text:"جاري مراجعة المستندات…"};
 if(!entry.docs)return {tone:"error",text:"تعذّر التحقق من المستندات"};
 if(entry.data!==row.data){
  const state=basicDocuments(row.data,entry.docs);
  entry.summary={...state,tone:state.complete?"complete":"missing"};
  entry.data=row.data;
 }
 return entry.summary;
}
async function requestFiles(ids){
 if(v){
  const keys=await Fe("readonly",db=>db.getAllKeys());
  const groups=groupBy(keys.filter(k=>typeof k==="string"&&k.includes("/")),k=>k.split("/")[0]);
  return ids.map(family_id=>({family_id,files:(groups.get(family_id)||[]).map(k=>k.split("/")[1])}));
 }
 return S("/rest/v1/rpc/qiyam_family_documents",{method:"POST",body:{family_ids:ids},timeoutMs:14000});
}
async function loadFamilyFiles(){
 if(!fileViewer||!Ze()||loadingFiles)return;
 const owner=fileViewer,epoch=fileEpoch,now=Date.now();
 const visible=allFamilies().filter(r=>R()||!r.data.archived||Ne);
 const keep=new Set(visible.map(r=>r.id));
 for(const id of familyFiles.keys())if(!keep.has(id)){familyFiles.delete(id);portraitCache.delete(id)}
 const ids=[...keep].filter(id=>!(familyFiles.get(id)?.expires>now));
 if(!ids.length)return;
 const snapshot=se,marker=loadingFiles={};
 const valid=()=>fileViewer===owner&&fileEpoch===epoch&&Ze()&&loadingFiles===marker;
 try{
  for(let i=0;i<ids.length;i+=200){
   const batch=ids.slice(i,i+200);
   let result;
   try{result=await requestFiles(batch)}catch{}
   if(!valid())return;
   const names=new Map();
   if(Array.isArray(result))for(const row of result){
    if(Array.isArray(row?.files)&&row.files.every(n=>typeof n==="string"&&n&&!n.includes("/")))names.set(row.family_id,row.files);
   }
   for(const id of batch){
    // A missing response or a denied row isn't evidence that the family has no documents.
    if(familyFiles.get(id)?.expires>now&&familyFiles.get(id).docs)continue;
    storeFiles(id,names.get(id)?.map(We));
   }
  }
  if(valid()&&familyPage(ee)&&!z){
   const previous=groupedFamilies;
   familyRows();
   if(!previous||previous.rows.length!==groupedFamilies.rows.length||previous.rows.some((r,i)=>r!==groupedFamilies.rows[i])){
    const search=C.querySelector("#family-search"),focused=search===document.activeElement;
    const start=search?.selectionStart,end=search?.selectionEnd;
    refreshCurrentScreen();
    if(focused){
     const field=C.querySelector("#family-search");
     field?.focus({preventScroll:true});field?.setSelectionRange(start,end);
    }
   }else{
    const list=C.querySelector("#family-list");
    if(list)list.innerHTML=we();
   }
  }
 }finally{
  if(loadingFiles===marker){
   loadingFiles=null;
   if(se!==snapshot&&familyPage(ee)&&!z&&Ze())void loadFamilyFiles();
  }
 }
}

const waitingPortraits=new Set();
let activePortraits=0;
const portraitObserver=typeof IntersectionObserver==="function"?new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
   if(isIntersecting&&target.isConnected)waitingPortraits.add(target);
   else waitingPortraits.delete(target);
 }
 drainPortraits();
},{rootMargin:"120px 0px"}):null;

function drainPortraits(){
 while(activePortraits<3&&waitingPortraits.size){
   const slot=waitingPortraits.values().next().value;
   waitingPortraits.delete(slot);
   portraitObserver?.unobserve(slot);
   if(!slot.isConnected)continue;
   activePortraits++;
   fillPortrait(slot).finally(()=>{activePortraits--;drainPortraits()});
 }
}
// The small fallback is only for list cards. The file page works from the original.
async function portraitPreview(img,valid){
 try{
   const {preview}=await import("./portrait.js");
   return await preview(img,valid);
 }catch{return null}
}
function rememberPortrait(id,entry){
 portraitCache.delete(id);
 portraitCache.set(id,entry);
 if(portraitCache.size>24)portraitCache.delete(portraitCache.keys().next().value);
}
async function smallPortrait(id,name,valid){
 const file=await gt(id,name);
 try{
   if(!valid())return;
   if(!file.image)throw Error("تعذّر عرض الصورة");
   const img=new Image();
   img.src=file.url;
   await img.decode();
   if(!valid())return;
   const canvas=document.createElement("canvas");
   canvas.width=160;canvas.height=200;
   const scale=Math.max(160/img.naturalWidth,200/img.naturalHeight);
   const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
   const ctx=canvas.getContext("2d");
   ctx.fillStyle="#fff";
   ctx.fillRect(0,0,160,200);
   ctx.drawImage(img,(160-w)/2,(200-h)*.3,w,h);
   // Snapshot the decoded original before releasing its URL, even on a cold module load.
   const normal=canvas.toDataURL("image/png");
   const module=await import("./portrait.js").catch(()=>null);
   if(!valid())return;
   return {normal,framed:module?module.preview(img,valid):Promise.resolve(null)};
 }finally{URL.revokeObjectURL(file.url)}
}
function previewFor(id,name){
 const saved=portraitCache.get(id);
 if(saved?.name===name&&(!saved.retryAt||Date.now()<saved.retryAt)){
  rememberPortrait(id,saved);
  return saved.promise;
 }
 const entry={name},viewer=fileViewer;
 const valid=()=>viewer===fileViewer&&Ze()&&portraitCache.get(id)===entry&&E(id)?.kind==="family";
 rememberPortrait(id,entry);
 entry.promise=smallPortrait(id,name,valid).then(src=>{
  if(src)src.framed.then(white=>{
   // A failed model load must not permanently replace the white portrait with a crop.
   if(white)entry.white=src.normal=white;
   else entry.retryAt=Date.now()+15000;
  });
  return src;
 }).catch(error=>{
  if(portraitCache.get(id)===entry)portraitCache.delete(id);
  throw error;
 });
 return entry.promise;
}
async function fillPortrait(slot){
 const id=slot.closest(".flow-family")?.dataset.key,user=fileViewer;
 const valid=()=>slot.isConnected&&user&&user===fileViewer&&Ze()&&familyPage(ee)&&!z&&E(id)?.kind==="family"&&registerOf(E(id))===ee;
 if(!id||!valid())return;
 const entry=familyFiles.get(id);
 if(!entry)return; // Batch in progress. Cards will be refreshed on completion.
 try{
  let name=entry.photo;
  if(!entry.docs){
   // Fall back to the previous permission-checked listing for this visible card only.
   const files=await Ge(id);
   if(!valid()||familyFiles.get(id)!==entry)return;
   name=files.map(We).filter(doc=>doc.type==="photo").pop()?.name;
  }
  if(!name){slot.title="لا توجد صورة متاحة";return}
  const src=await previewFor(id,name);
  if(!valid()||!src)return;
  const img=new Image();
  img.alt="صورة الأم أو ولي الأمر";
  img.src=src.normal;
  slot.replaceChildren(img);
  src.framed.then(white=>{
   if(white&&valid()&&slot.contains(img)&&img.src!==white)img.src=white;
  });
 }catch{
  if(!valid())return;
  slot.textContent="تعذّر تحميل الصورة";
  slot.classList.add("failed");
 }
}
window.customElements?.define("guardian-thumbnail",class extends HTMLElement{
 connectedCallback(){
   if(portraitObserver)portraitObserver.observe(this);
   else{waitingPortraits.add(this);drainPortraits()}
 }
 disconnectedCallback(){
   waitingPortraits.delete(this);
   portraitObserver?.unobserve(this);
 }
});
async function showGuardianPhoto(slot,familyId,docs,valid){
 if(!slot)return;
 const photo=docs.filter(doc=>doc.type==="photo").pop();
 if(!photo){
   slot.innerHTML='<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="24" cy="16" r="8"/><path d="M8 41a16 14 0 0 1 32 0"/></svg><span>بدون صورة</span>';
   return;
 }
 if(!valid())return;
 function mount(img){
   const button=document.createElement("button");
   button.type="button";
   button.dataset.action="document-open";
   button.dataset.key=photo.name;
   button.setAttribute("aria-label","تكبير صورة الأم أو ولي الأمر");
   button.append(img);
   slot.replaceChildren(button);
 }
 // Only the completed 240 × 300 white version is shared with the detail view.
 const saved=portraitCache.get(familyId);
 const img=new Image();
 img.alt="صورة الأم أو ولي الأمر";
 if(saved?.name===photo.name&&saved.white){
   img.src=saved.white;
   mount(img);
   return;
 }
 let file;
 try{
   file=await gt(familyId,photo.name);
   if(!valid())return;
   if(!file.image)throw Error("تعذر عرض الصورة");
   img.src=file.url;
   await img.decode();
   if(!valid())return;
   mount(img);
   const framed=await portraitPreview(img,valid);
   if(framed&&valid()&&slot.contains(img)){
     img.src=framed;
     // Reuse a successful white preview when returning to the directory, never a raw photo.
     rememberPortrait(familyId,{name:photo.name,white:framed,promise:Promise.resolve({normal:framed,framed:Promise.resolve(framed)})});
   }
 }catch{
   if(valid())portraitRetry(slot,familyId);
 }finally{
   if(file)URL.revokeObjectURL(file.url);
 }
}
function portraitRetry(slot,id){
 if(slot)slot.innerHTML='<button type="button" data-action="documents-reload" data-key="'+m(id)+'" aria-label="إعادة تحميل صورة الأم أو ولي الأمر">تعذّر التحميل<br>جرّب تاني</button>';
}
let documentRequest=0;
async function Ua(){
 const t=E(z),e=C.querySelector("#documents"),user=b?.email;
 if(!Ze()||!e||t?.kind!=="family")return;
 const run=++documentRequest,valid=()=>e.isConnected&&run===documentRequest&&user===b?.email&&Ze()&&z===t.id;
 const panel=e.closest(".tab-content"),tab=C.querySelector("#tab-docs");
 const slot=C.querySelector(".case-portrait"),status=C.querySelector(".case-files");
 if(status){status.textContent="جاري مراجعة المستندات…";status.dataset.tone="waiting"}
 if(slot)slot.textContent="تحميل…";
 if(panel)panel.dataset.loaded="true";
 e.setAttribute("aria-busy","true");
 e.textContent="جاري مراجعة مستندات السجل…";
 if(tab)tab.textContent="المستندات";
 try{
 const saved=familyFiles.get(t.id);
 const a=saved?.docs&&saved.expires>Date.now()?saved.docs:(await Ge(t.id)).map(We);
 if(!valid())return;
 if(a!==saved?.docs)storeFiles(t.id,a);
 const check=fileState(t);
 if(status){status.textContent=check.text;status.dataset.tone=check.tone}
 void showGuardianPhoto(slot,t.id,a,valid);
 if(tab)tab.textContent="المستندات ("+y(a.length)+")";
 const total=a.length?"المستندات المحفوظة في السجل · "+y(a.length):v?"دي نسخة تجريبية من غير مستندات حقيقية.":"مفيش مستندات ظاهرة لحسابك في السجل ده. راجع السجل والصلاحيات قبل إعادة الرفع.";
 const n=t.data.children||[],i=[{label:"صورة شخصية لولي الأمر",types:["photo"],uploads:[["رفع الصورة","photo"]]},{label:"بطاقة ولي الأمر",types:["card","cardfront","cardback"],uploads:[["رفع الوجه","cardfront"],["رفع الظهر","cardback"]]},{label:"شهادة وفاة الأب",types:["death"],uploads:[["رفع الشهادة","death"]]},...n.map((r,o)=>({label:"شهادة ميلاد \xB7 "+r.name,types:["birth"],child:r.id||"unassigned-"+o,uploads:[["رفع الشهادة","birth:"+o]]})),{label:"مستندات إضافية وأوراق قديمة",types:["other","birth"],uploads:[["رفع مستند باسمه","other"]],remaining:!0}],s=new Set;
 e.innerHTML='<div class="'+(check.complete?"file-summary":"file-warning")+'"><strong>'+m(check.text)+'</strong>'+
 (check.names.length?'<p>شهادات الميلاد غير الظاهرة · '+m(check.names.join("، "))+'</p>':"")+
 '<div>'+m(total)+'</div></div><div class="document-grid">'+i.map(r=>{let o=a.filter(d=>!s.has(d.name)&&(r.remaining||r.types.includes(d.type)&&(d.child===r.child||!r.child)));return o.forEach(d=>s.add(d.name)),'<section class="document-group">'+I(r.label,o.length?y(o.length)+" مستند":"لسه مفيش ملف")+(Qe()?U(...r.uploads.map(([d,l])=>u(d,"document-add","secondary small",l))):"")+(o.length?B(o,d=>I(d.title,d.extension.toUpperCase(),U(u("عرض","document-open","secondary small",d.name),Qe()&&u("حذف","document-delete","danger small",d.name)))):"")+"</section>"}).join("")+"</div>"+(n.length||!le()?"":'<p class="subtle docs-hint">شهادة الميلاد بتظهر لكل طفل بعد ما تضيف الأطفال من \xABتعديل البيانات\xBB.</p>')}catch(error){
 if(!valid())return;
 if(panel)delete panel.dataset.loaded;
 storeFiles(t.id,undefined);
 if(status){status.textContent="تعذّر التحقق من المستندات";status.dataset.tone="error"}
 portraitRetry(slot,t.id);
 e.innerHTML='<div class="file-warning"><b>تعذّر تحميل قائمة المستندات</b><p>'+m(documentError(error))+'</p>'+u("إعادة المحاولة","documents-reload","secondary small",t.id)+'</div>';
 }finally{if(valid())e.removeAttribute("aria-busy")}
}
function documentError(error){
 if(v)return "المعاينة منفصلة عن المستندات الحقيقية. افتح التطبيق الأصلي بحسابك.";
 if(error?.status===401||error?.status===403)return "راجع تسجيل الدخول وصلاحية المستندات.";
 return "راجع الاتصال وجرّب تاني. ما ترفعش الملفات مرة تانية قبل ما تتأكد.";
}
function documentAccept(kind){
 return kind==="photo"?"image/*":"image/*,application/pdf,.pdf";
}
function stageDocument(kind,file,status){
 const entry={id:crypto.randomUUID()};
 status.selection=entry.id;
 status.dataset.tone="pending";
 status.textContent="جاري تجهيز الملف…";
 entry.ready=prepareDocument(kind,file).then(prepared=>{
  entry.file=prepared;
  if(status.selection!==entry.id)return;
  status.dataset.tone="ready";
  status.textContent=prepared.name+(file.size>maxDocumentBytes?" · اتصغّرت الصورة":"")+" · جاهز للرفع";
 },error=>{
  entry.error=error;
  if(status.selection!==entry.id)return;
  status.dataset.tone="error";
  status.textContent=error.message;
 });
 return entry;
}
function fn(key){
 const family=E(z),[kind,index]=key.split(":"),child=index===undefined?null:family.data.children[Number(index)];
 const owner=b.email;
 let entry,childId=child?.id;
 const title=kind==="other"?g("title","اسم المستند",undefined,"text",'required maxlength="45"'):"";
 const hint=kind==="photo"?"اختار صورة واضحة لولي الأمر":"اختار صورة أو PDF لحد ٥ ميجابايت";
 D("رفع "+(He[kind]||"مستند")+(child?" · "+child.name:""),title+
   '<label class="full">'+hint+'<input name="file" type="file" accept="'+documentAccept(kind)+'" required></label>'+
   '<div class="full family-document-status" role="status">الصور الكبيرة هتتصغّر تلقائيًا على جهازك.</div>',
   async(data,form)=>{
    if(!entry)throw Error("اختار ملف الأول.");
    const input=form.querySelector('[name=file]'),submit=form.querySelector('[type=submit]');
    const selected=entry;
    input.disabled=true;
    try{
     await selected.ready;
     if(selected.error)throw selected.error;
     if(!Qe()||b.email!==owner||family.id!==z||!form.isConnected||!L.open)throw Error("افتح ملف الأسرة من جديد.");
     if(child&&!childId){
      const children=family.data.children.map(c=>({...c,id:c.id||crypto.randomUUID()}));
      await P("family",{...family.data,children},family);
      childId=children[Number(index)].id;
      await nt();
     }
     const status=form.querySelector(".family-document-status");
     const report=msg=>{submit.textContent=msg;status.dataset.tone="pending";status.textContent=selected.file.name};
     const name=await uploadFamilyDocument(family.id,kind,selected.file,{
      child:childId,title:data.get("title")?.trim(),id:selected.id,report
     });
     void an(family.id,name);
    }catch(error){
     const status=form.querySelector(".family-document-status");
     status.dataset.tone="error";
     status.textContent=selected.file?.name||"اختار ملف تاني.";
     throw error;
    }finally{input.disabled=false}
   },undefined,{done:"رفع المستند"});
 const form=L.querySelector("form"),input=form.querySelector('[name=file]');
 input.onchange=()=>{
  const file=input.files[0];
  form.querySelector(".error").textContent="";
  const status=form.querySelector(".family-document-status");
  entry=file?stageDocument(kind,file,status):null;
  if(!entry){delete status.selection;status.textContent=""}
 };
}
function needLevel(value){return ["4","3"].includes(String(value))?"4":["1","2"].includes(String(value))?String(value):""}
const studyStages=[
 ...["الأول","الثاني","الثالث","الرابع","الخامس","السادس"].map(n=>"الصف "+n+" الابتدائي"),
 ...["الأول","الثاني","الثالث"].map(n=>n+" الإعدادي"),
 ...["الأول","الثاني","الثالث"].map(n=>n+" الثانوي"),
 ...["الأول","الثاني","الثالث"].map(n=>n+" صناعي"),
 ...["الأول","الثاني","الثالث"].map(n=>n+" تجاري"),
 "مرحلة جامعية","جامعة علمية","جامعة أدبية","معهد"
];
function stageChoices(previous){
 const match=studyStages.find(stage=>stage===previous);
 return [["","اختار المرحلة"],...studyStages.map(stage=>[stage,stage]),...(previous&&!match?[[previous,previous]]:[])];
}
function legacyHealth(data){
 if("healthNotes" in data)return data.healthNotes||"";
 return [data.disabilityDetails,...(data.children||[]).filter(child=>child.health).map(child=>[child.name,child.health].filter(Boolean).join(" — "))].filter(Boolean).join("\n");
}
function Ma(e={}){return'<fieldset class="full child" data-child="'+m(e.id||crypto.randomUUID())+'"><div class="form-grid">'+g("childName","اسم الطفل",e.name,"text",'required maxlength="180"')+g("birthday","تاريخ الميلاد",e.birthday,"date",'max="'+F()+'"')+M("gender","النوع",dn,e.gender)+M("school","المرحلة الدراسية",stageChoices(e.school),e.school)+(Qe()?'<div class="full">'+familyDocumentSlot("birth","شهادة ميلاد الطفل")+'</div>':"")+'<div class="actions">'+u("حذف الطفل","remove-entry","danger small")+"</div></div></fieldset>"}async function hn(e){var c,p;let t=e.data,a="",n=[];if(Ze())try{n=(await Ge(e.id)).map(We);let h=n.filter(q=>q.type==="photo").pop();if(h){let q=await gt(e.id,h.name),k=await fetch(q.url).then(x=>x.blob());a=await new Promise(x=>{let O=new FileReader;O.onload=()=>x(O.result),O.onerror=()=>x(""),O.readAsDataURL(k)}),URL.revokeObjectURL(q.url)}}catch(h){}let i=h=>n.some(q=>q.type===h),s=familyRows(registerOf(e)).slice().sort((h,q)=>(h.created_at||"").localeCompare(q.created_at||"")).findIndex(h=>h.id===e.id)+1,r=h=>{if(!h)return"";let q=F(),k=Number(q.slice(0,4))-Number(h.slice(0,4))-(q.slice(5)<h.slice(5)?1:0);return k>=0?k:""},o=ra({number:s||"",registered:t.registered||((c=e.created_at)==null?void 0:c.slice(0,10)),assignee:((p=E(t.assignee))==null?void 0:p.data.name)||t.assigneeName||"",name:t.name,relation:t.relation,nationalId:t.nationalId,mobile:t.mobile||t.whatsapp,address:[t.address,t.landmark].filter(Boolean).join(" - "),familySize:t.familySize,years:t.years,house:t.house,rent:t.rent,photo:a,marital:t.marital,job:t.job,income:[t.income,t.pension].filter(Boolean).join(" - "),disability:t.healthPerson||legacyHealth(t)?"yes":"",disabilityDetails:[t.healthPerson,legacyHealth(t)].filter(Boolean).join(" — "),trousseau:t.trousseau,needs:t.needs,children:(t.children||[]).map(h=>({name:h.name,birthday:h.birthday,age:r(h.birthday),gender:h.gender,school:h.school,notes:h.notes})),docs:{card:i("card")||i("cardfront")||i("cardback"),photo:i("photo"),birth:i("birth"),death:i("death"),medical:!!f("medical").find(h=>h.data.family===e.id),other:n.filter(h=>h.type==="other").map(h=>h.title).join("، ")},notes:t.notes},{logo:new URL("logo.webp",location.href).href});if(Na(),!document.querySelector("#sheet-css")){let h=document.createElement("style");h.id="sheet-css",h.textContent=oa,document.head.append(h)}let d=document.createElement("div");d.className="print-layer",d.innerHTML='<div class="print-bar">'+u("طباعة أو حفظ PDF","print-now")+u("إغلاق","print-close","secondary")+'</div><div class="print-stage"><div class="print-fit">'+o+"</div></div>",document.body.append(d),document.body.classList.add("printing");let l=()=>{let h=d.querySelector(".print-stage"),q=d.querySelector(".sheet"),k=d.querySelector(".print-fit"),x=Math.min(1,(h.clientWidth-24)/q.offsetWidth);k.style.width=q.offsetWidth*x+"px",k.style.height=q.offsetHeight*x+"px",q.style.transform="scale("+x+")"};l(),addEventListener("resize",l),d.fit=l}function Na(){let e=document.querySelector(".print-layer");e&&(removeEventListener("resize",e.fit),e.remove()),document.body.classList.remove("printing")}const familyDocumentSlots=[
 ["cardfront","وجه بطاقة الأم أو ولي الأمر"],
 ["cardback","ظهر بطاقة الأم أو ولي الأمر"],
 ["photo","صورة الأم أو ولي الأمر"],
 ["death","شهادة وفاة الأب"]
];
function familyDocumentSlot(kind,title){
 return '<div class="family-document-slot" data-doc-kind="'+kind+'"><strong>'+m(title)+'</strong>'+
 '<span class="family-document-status" role="status">لم يُرفق</span>'+
 '<div class="family-document-actions"><label class="btn secondary small document-choose">اختيار ملف'+
 '<input type="file" data-pick-doc aria-label="اختيار '+m(title)+'" accept="'+documentAccept(kind)+'"></label>'+
 '<button type="button" class="btn ghost small" data-remove-doc hidden>إزالة الملف المختار</button></div></div>';
}
function familyDocumentPicker(form,familyId){
 const grid=form.querySelector(".form-grid");
 grid.insertAdjacentHTML("beforebegin",'<details class="family-attachments"><summary id="family-document-title">إرفاق مستندات الأسرة</summary>'+
 '<p class="subtle">الملفات بتترفع لما تضغط «حفظ الأسرة». الصور الكبيرة بتتصغّر على جهازك. ملفات PDF لحد ٥ ميجابايت. شهادة الميلاد تحت بيانات كل طفل.</p>'+
 '<div class="family-document-slots">'+familyDocumentSlots.map(([kind,title])=>familyDocumentSlot(kind,title)).join("")+'</div></details>');
 const uploads=new WeakMap();
 const draftKey="family-draft-files:"+form.dataset.familyDraft+":"+form.dataset.familyId;
 const slotKey=slot=>[slot.dataset.docKind,slot.closest(".child")?.dataset.child||""].join(":");
 form.familyDocumentUploads=uploads;
 const rememberFiles=()=>{
  const files=[...form.querySelectorAll("[data-doc-kind]")].filter(slot=>uploads.get(slot)?.file).map(slot=>{
   const {file,id}=uploads.get(slot);
   return [slotKey(slot),{file,id}];
  });
  form.hasDraftFiles=files.length>0;
  form.dispatchEvent(new Event("family-draft-files"));
  void Fe("readwrite",db=>files.length?db.put(files,draftKey):db.delete(draftKey)).catch(()=>{});
 };
 form.addEventListener("clear-family-files",()=>void Fe("readwrite",db=>db.delete(draftKey)).catch(()=>{}));
 form.addEventListener("restore-family-files",()=>{form.restoringFiles=restoreAttachments()});
 async function restoreAttachments(){
  const files=new Map(await Fe("readonly",db=>db.get(draftKey)).catch(()=>[])||[]);
  for(const slot of form.querySelectorAll("[data-doc-kind]")){
   const entry=files.get(slotKey(slot));
   if(!entry||uploads.has(slot))continue;
   uploads.set(slot,entry);
   slot.querySelector(".family-document-status").textContent=entry.file.name+" · جاهز للحفظ";
   slot.querySelector("[data-remove-doc]").hidden=false;
  }
  if(files.size){form.hasDraftFiles=true;form.querySelector(".family-attachments").open=true}
 }
 form.addEventListener("click",event=>{if(event.target.closest('[data-action="remove-entry"]'))queueMicrotask(rememberFiles)});

 let stored=[],listing=familyId?"loading":"new";
 const countStatus=slot=>{
  if(listing==="loading")return "جاري مراجعة المرفقات…";
  if(listing==="error")return "تعذّر التحقق من المرفق";
  const kind=slot.dataset.docKind,child=slot.closest(".child")?.dataset.child;
  const found=stored.filter(doc=>doc.type===kind&&(kind!=="birth"||doc.child===child)).length;
  if(found)return "مرفق في ملف الأسرة · "+y(found);
  if((kind==="cardfront"||kind==="cardback")&&stored.some(d=>d.type==="card"))return "بطاقة سابقة في المستندات، راجعها أولًا";
  return familyId?"لا يظهر مرفق في الخانة دي":"لم يُرفق";
 };
 form.clearFamilyDocument=slot=>{
  uploads.delete(slot);
  slot.querySelector('input[type="file"]').value="";
  slot.querySelector("[data-remove-doc]").hidden=true;
  const status=slot.querySelector(".family-document-status");
  delete status.selection;
  delete status.dataset.tone;
  status.textContent=countStatus(slot);
  rememberFiles();
 };
 form.addEventListener("click",event=>{
  const remove=event.target.closest("[data-remove-doc]");
  if(remove&&!form.querySelector('[type=submit]').disabled)form.clearFamilyDocument(remove.closest("[data-doc-kind]"));
 });
 form.addEventListener("change",event=>{
  const input=event.target,slot=input.closest("[data-doc-kind]");
  if(!slot||input.type!=="file"||!input.files[0])return;
  if(form.querySelector('[type=submit]').disabled)return;
  form.querySelector(".error").textContent="";
  const status=slot.querySelector(".family-document-status");
  const entry=stageDocument(slot.dataset.docKind,input.files[0],status);
  uploads.set(slot,entry);
  slot.querySelector("[data-remove-doc]").hidden=false;
  entry.ready.then(()=>{
   if(uploads.get(slot)!==entry||!form.isConnected||form.__saved||form.__dropOnClose||!L.open)return;
   input.value="";
   rememberFiles();
  });
 });
 if(familyId){
  const note=document.createElement("div"),retry=document.createElement("button");
  note.className="file-summary";note.setAttribute("role","status");
  retry.type="button";retry.className="btn secondary small";retry.textContent="إعادة تحميل المرفقات";
  form.querySelector("#family-document-title").after(note,retry);
  function statuses(){
   for(const slot of form.querySelectorAll("[data-doc-kind]")){
    if(!uploads.has(slot))slot.querySelector(".family-document-status").textContent=countStatus(slot);
   }
  }
  async function loadExisting(){
   listing="loading";note.textContent="جاري مراجعة المستندات…";retry.hidden=true;statuses();
   try{
    const saved=familyFiles.get(familyId);
    const docs=saved?.docs&&saved.expires>Date.now()?saved.docs:(await Ge(familyId)).map(We);
    if(!form.isConnected||!Qe()||form.dataset.familyDraft!==b?.email)return;
    stored=docs;listing="ready";
    if(stored!==saved?.docs)storeFiles(familyId,stored);
    note.textContent=stored.length?"المرفقات المحفوظة · "+y(stored.length)+"، تقدر تشوفها من مستندات الأسرة.":"مفيش مستندات ظاهرة في السجل ده.";
   }catch(err){
    if(!form.isConnected)return;
    listing="error";note.textContent=documentError(err);retry.hidden=false;
   }
   statuses();
  }
  retry.onclick=loadExisting;void loadExisting();
 }
}
function familyFingerprint(value){
 return JSON.stringify(value,(_,item)=>item&&typeof item==="object"&&!Array.isArray(item)
  ?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
}
async function saveFamilyRecord(form,data,original,progress){
 form.familyId??=original?.id||crypto.randomUUID();
 const id=form.familyId;
 const uncertain="ماقدرناش نتأكد من الحفظ. سيب الاستمارة مفتوحة واضغط حفظ تاني لما الاتصال يرجع.";
 async function verify(){
  progress("بنتأكد من حفظ الأسرة…");
  const rows=await S("/rest/v1/records?kind=eq.family&id=eq."+id,{timeoutMs:9000}).catch(()=>null);
  if(!Array.isArray(rows))throw Error(uncertain);
  const row=rows[0],attempt=form.pendingRecord;
  if(row&&row.revision===attempt.revision&&familyFingerprint(row.data)===attempt.fingerprint){
   form.familySaved=row;
   qiyamChanges.push(row);
  }else if(row||attempt.revision!==1){
   if(row?.revision!==attempt.revision-1)throw Error("بيانات الأسرة اتغيّرت. راجع السجل في قائمة الأسر قبل ما تكمّل.");
  }
  form.pendingRecord=null;
 }
 if(form.pendingRecord)await verify();
 const previous=form.familySaved||original;
 const fingerprint=familyFingerprint(data);
 if(form.familySaved&&familyFingerprint(form.familySaved.data)===fingerprint)return id;
 progress("جاري حفظ بيانات الأسرة…");
 const revision=(previous?.revision||0)+1;
 try{
  await P("family",data,previous,id);
  form.familySaved={id,revision,data};
 }catch(error){
  if(v||error.code==="QF001"||(error.status&&error.status<500&&error.status!==409))throw error;
  form.pendingRecord={revision,fingerprint};
  await verify();
  if(form.familySaved?.revision!==revision)throw Error(uncertain);
 }
 return id;
}
async function pendingFamilyDocuments(form,children){
 if(!form.familyDocumentUploads)return [];
 if(!Qe()||form.dataset.familyDraft!==b?.email)throw Error("راجع صلاحية رفع المستندات.");
 await form.restoringFiles;
 const documents=[];
 for(const slot of form.querySelectorAll("[data-doc-kind]")){
  const upload=form.familyDocumentUploads?.get(slot);
  if(!upload)continue;
  await upload.ready;
  if(upload.error)throw Error(slot.querySelector("strong").textContent+" · "+upload.error.message+" اختار ملف تاني أو شيل الاختيار.");
  const kind=slot.dataset.docKind,child=slot.closest(".child")?.dataset.child;
  if(kind==="birth"&&!children.some(entry=>entry.id===child&&entry.name))throw Error("اكتب اسم الطفل قبل حفظ شهادة ميلاده.");
  documents.push({file:upload.file,id:upload.id,kind,child,source:slot});
 }
 if(form.scanPaper&&!form.scanPaperUploaded){
  form.scanPaperId??=crypto.randomUUID();
  documents.push({file:form.scanPaper,kind:"other",title:"الاستمارة الورقية",id:form.scanPaperId});
 }
 documents.forEach(doc=>validateFamilyDocument(doc.kind,doc.file,doc));
 return documents;
}
function openFamilyEditor(row){
 gn(row);
 const form=L.querySelector("form");
 if(!row)installScan(form,{canAttach:Qe,cloudEnabled:!v,read:body=>S('/functions/v1/form-scan',{method:'POST',body})});
 workspace.organizeFamily(form);
}
let familyResumeAccount="";
function resumeFamilyDraft(){
 // An explicit home link should not jump to another screen. Keep the draft for the usual launch.
 if(new URLSearchParams(location.search).get("tab")==="home")return;
 if(!b?.email||familyResumeAccount===b.email)return;
 familyResumeAccount=b.email;
 const key="qiyam-family-resume:"+b.email;
 let active;
 try{active=localStorage.getItem(key)}catch{return}
 if(!active||!le())return;
 const fresh=/^new(-monthly|-bags)?$/.test(active);
 const row=fresh?null:E(active);
 if(!fresh&&row?.kind!=="family")return;
 const page=fresh?active.slice(4)||"families":registerOf(row);if(familyPage(initialPage())&&initialPage()!==page)return;switchRegister(page);ee=page;z=row?.id||"";oe();openFamilyEditor(row)
}
function registerPicker(value){
 return '<div class="register-pick full" role="group" aria-label="الأسرة تبع أنهي قسم"><span>الأسرة تبع إيه؟</span><select name="familyRegister" tabindex="-1" aria-hidden="true">'+registerKeys.map(key=>'<option value="'+key+'"'+(key===value?" selected":"")+">"+registers[key].to+"</option>").join("")+'</select><div>'+
  registerKeys.map(key=>'<button type="button" data-register="'+key+'">'+registerIcon(key)+"<span>"+registers[key].tab+"</span></button>").join("")+"</div></div>";
}
function bindRegisterPicker(form){
 const box=form.querySelector(".register-pick"),field=box.querySelector("select"),buttons=[...box.querySelectorAll("button")];
 const sync=()=>buttons.forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.register===field.value)));
 for(const btn of buttons)btn.onclick=()=>{field.value=btn.dataset.register;sync();field.dispatchEvent(new Event("change",{bubbles:true}))};
 form.addEventListener("restore-family-files",sync);
 sync();
}
function gn(e){const opened=e?registerOf(e):familyPage(ee)?ee:"families";var n;let t=(e==null?void 0:e.data)||{},a=registerPicker(opened)+g("registered","تاريخ تسجيل الأسرة",t.registered||((n=e==null?void 0:e.created_at)==null?void 0:n.slice(0,10))||(e?"":F()),"date",'max="'+F()+'"')+g("years","مستمرة معانا كام سنة",t.years,"number",'min="0" max="100" step="1"')+g("name","اسم الأم أو ولي الأمر",t.name,"text",'required maxlength="180"')+M("house","نوع السكن",[["","اختار نوع السكن"],...["إيجار","ملك","استضافة","أخرى"].map(i=>[i,i])],t.house)+M("marital","الحالة الاجتماعية لولي الأمر",rn,t.marital)+'<label class="family-check"><input type="checkbox" name="trousseau" value="yes"'+(t.trousseau==="yes"?" checked":"")+'> تحتاج شوار</label>'+g("healthPerson","مين تعبان؟",t.healthPerson||"","text",'maxlength="180"')+ie("healthNotes","نوع التعب أو الحالة",legacyHealth(t))+(R()?M("assignee","مسؤول المتابعة",[["","بدون تعيين"],...f("volunteer").filter(i=>i.data.email).map(i=>[i.id,i.data.name])],t.assignee):"")+Ea.map(([i,s,r,o])=>g(i,s,t[i],r,o||'maxlength="180"')).join("")+ne("notes","ملاحظات المتابعة",t.notes)+'<h3 class="form-heading">الأطفال</h3><div id="entries" class="full">'+(t.children||[]).map(Ma).join("")+'</div><div class="full">'+u("+ إضافة طفل","child-add","secondary small")+"</div>";D(e?"تعديل الأسرة":"إضافة أسرة",a,async(i,s)=>{var l;let r=R()?i.get("assignee"):t.assignee,o={...t,...Z(i),assignee:r||"",assigneeName:R()?((l=E(r))==null?void 0:l.data.name)||"":t.assigneeName||"",trousseau:i.has("trousseau")?"yes":"no",children:[...s.querySelectorAll(".child")].map(c=>({...(t.children||[]).find(child=>child.id===c.dataset.child),id:c.dataset.child,name:c.querySelector("[name=childName]").value.trim(),birthday:c.querySelector("[name=birthday]").value,school:c.querySelector("[name=school]").value.trim(),gender:c.querySelector("[name=gender]").value})),archived:!!t.archived};for(let c of["childName","birthday","school","gender","health","childNotes"])delete o[c];const documents=await pendingFamilyDocuments(s,o.children);
if(!s.isConnected||!L.open)throw Error("افتح الاستمارة تاني لتكميل الحفظ.");
const register=Object.hasOwn(registers,o.familyRegister)?o.familyRegister:opened;
if(register==="families"&&t.familyRegister===undefined)delete o.familyRegister;else o.familyRegister=register;
const previous=s.familySaved||e;
const progress=message=>{s.querySelector("[type=submit]").textContent=message};
const saved=await saveFamilyRecord(s,o,e,progress);
if(e&&register!==opened)switchRegister(register);z=saved;ee=register;familySection="families";if(!previous){Ne=false;resetFamilyFilters()}
for(const [index,doc] of documents.entries()){
 const status=doc.source?.querySelector(".family-document-status");
 const report=msg=>{
  progress("رفع "+(index+1)+" من "+documents.length);
  if(status){status.dataset.tone="pending";status.textContent=msg}
 };
 try{
  if(s.dataset.familyDraft!==b?.email)throw Error("الحساب اتغيّر. افتح ملف الأسرة تاني.");
  const filename=await uploadFamilyDocument(saved,doc.kind,doc.file,{...doc,report});
  if(doc.source){s.clearFamilyDocument(doc.source);doc.source.querySelector(".family-document-status").textContent="تم رفع المستند"}
  else s.scanPaperUploaded=true;
  void an(saved,filename);
 }catch(error){
  qiyamApply();oe();
  if(status){status.dataset.tone="error";status.textContent=error.message}
  const label=doc.source?.querySelector("strong").textContent||doc.title;
  throw Error("الأسرة اتحفظت. "+label+" ("+(index+1)+" من "+documents.length+") · "+error.message+" اضغط حفظ لتكملة الباقي.");
 }
}
if(!e&&s.didScan)nextPaperNotice(documents.length?"اتحفظت الأسرة ومستنداتها.":"اتحفظت الأسرة.");
if(e&&R()&&e.data.name!==o.name&&je.has(e.id))Je("rename",{family:e.id}).catch(()=>{})
});const form=L.querySelector("form");form.dataset.familyDraft=b.email;form.dataset.familyId=e?.id||(opened==="families"?"new":"new-"+opened);bindRegisterPicker(form);if(Qe())familyDocumentPicker(form,e?.id)
}function fe(e){return e.packUnit==="كرتونة"?e.contentUnit:e.packUnit}function Ut(e){return Math.round(e.quantity*(e.packUnit==="كرتونة"?e.packSize:1)*1e3)/1e3}function La(e){return y(e.quantity)+" "+e.packUnit+(e.packUnit==="كرتونة"?" \xB7 "+y(e.packSize)+" "+e.contentUnit+" للكرتونة \xB7 الإجمالي "+y(Ut(e))+" "+e.contentUnit:"")}
function yn(){
 if(me==="money"&&!Te()||me==="products"&&!Ve())me=Ve()?"products":"money";
 const tab=(label,key)=>u(label,"warehouse-tab",me===key?"":"secondary",key);
 const tabs=Ve()&&Te()?'<div class="flow-tabs warehouse-tabs">'+tab("الأصناف","products")+tab("حركة الفلوس","money")+'</div>':"";
 return tabs+(me==="products"?workspace.warehouseProducts():header("warehouse","حركة الفلوس","التبرعات والغرامات والمصروفات")+kn());
}
var Mt=()=>moneyEntries(se,E),Y=e=>y(e)+" ج.م.";function kn(){let e=moneyEntries(se,E,true).slice().sort((n,i)=>i.data.date.localeCompare(n.data.date)||String(i.created_at||"").localeCompare(n.created_at||"")),a=B(e,n=>{var o;let i=n.data,s=i.campaign?((o=E(i.campaign))==null?void 0:o.data.name)||i.eventName:"",r=i.type==="expense";return'<article class="money-entry '+(r?"expense":"credit")+'">'+I((r?"\u2212 ":"+ ")+Y(i.quantity),[i.date,s].filter(Boolean).join(" \xB7 "),_("money")?U(u("تعديل",n.payment?"fine-pay-edit":n.kind==="receipt"?"receipt-edit":"cash-edit","secondary small",n.id),n.payment?u("حذف","fine-pay-delete","danger small",n.id):K(n.id)):"")+'<p class="money-note">'+m(i.name||i.notes||(r?"مصروف قديم":"تبرع نقدي"))+"</p>"+(i.name&&i.notes?'<p class="subtle">'+m(i.notes)+"</p>":"")+"</article>"});return moneyStats(e,ae,Y,false)+T("حركة الفلوس",a,_("money")?U(u("+ تبرع","cash-add","small","cash"),u("+ غرامة مدفوعة","fine-pay","secondary small"),u("+ تسجيل مصروف","cash-add","secondary small","expense")):"")}function ua(e,t){let a=(t==null?void 0:t.data)||{};D((t?"تعديل ":"تسجيل ")+Nt[e],g("quantity","المبلغ بالجنيه",a.quantity,"number",'required min="0.01" step="0.01" max="100000000"')+g("date","التاريخ",a.date||F(),"date","required")+g("name",e==="expense"?"اتصرف في إيه؟":"مصدر المبلغ",a.name,"text",'required maxlength="180"')+M("campaign","فعالية مرتبطة",[["","عام للمخزن"],...f("campaign").map(n=>[n.id,n.data.name])],a.campaign)+ne("notes","التفاصيل (اختياري)",a.notes),async n=>{var s;let i=Z(n);await P("cash_movement",{...i,quantity:Number(i.quantity),type:e,eventName:((s=E(i.campaign))==null?void 0:s.data.name)||""},t)},t)}function Re(e){return ia(e.data,ot(e.id).map(t=>t.data)).map(t=>{let a=E(t.catalog)||ja(t),n=a?.kind==="warehouse"?Ut(a.data)*(fe(a.data)===t.unit?1:a.data.unitRates?.[t.unit]||0):0;const issued=issuedQty(a?.data,e.id,t.id),toIssue=round3(Math.max(0,t.missing-issued));
return{...t,event:e.id,issued,toIssue,catalog:a?.id||t.catalog,name:a?.data.name||t.name,warehouse:round3(n),missing:round3(Math.max(0,toIssue-n))}}).sort(byName)}var ja=e=>f("warehouse").find(t=>{var a;return t.data.name.trim().toLowerCase()===((a=e.name)==null?void 0:a.trim().toLowerCase())&&fe(t.data)===e.unit}),ot=directoryIndex.receipts,Nt={goods:"وارد عيني",cash:"تبرع نقدي",expense:"مصروف"},wn=e=>Math.round(e.reduce((t,a)=>t+a.data.quantity*(a.data.type==="cash"?1:a.data.type==="expense"?-1:0),0)*100)/100,pa=["كجم","جرام","زجاجة","عبوة","علبة","كيس","قطعة","لتر","كرتونة"];
function Sn(){
 const row=E(z);
 if(row?.kind==="campaign")return xn(row);
 const events=f("campaign");
 return header("campaigns","الفعاليات","عدد الفعاليات "+y(events.length),_("campaigns")?u("+ فعالية جديدة","campaign-edit","flow-primary"):"")+
   (events.length?'<div class="list flow-projects">'+events.map(r=>campaignRow(r,Re(r),E,fe)).join("")+'</div>':ce("مفيش فعاليات مسجّلة لسه."));
}
let eventFilters={};
function xn(e){let t=[...new Map([...ot(e.id)].filter(s=>s.data.type==="goods").map(s=>[s.id,s])).values()],a=Re(e),byItem=new Map(a.map(item=>[item.id,item])),i=B(t.slice().reverse(),s=>{var l;let r=s.data,o=byItem.get(r.item),d=(l=E(r.donor))==null?void 0:l.data.name;return I(Nt[r.type]+" \xB7 "+(o?o.name+" "+y(r.quantity)+" "+o.unit:y(r.quantity)+" ج.م."),[r.date,d,r.name,r.notes].filter(Boolean).join(" \xB7 "),(r.type==="goods"?_("campaigns"):_("money"))?U(u("تعديل",s.kind==="cash_movement"?"cash-edit":"receipt-edit","secondary small",s.id),K(s.id)):"")});
 const account=b.email;
 if(eventFilters.id!==e.id||eventFilters.email!==account)eventFilters={id:e.id,email:account,query:"",filter:"",sort:"missing"};
 const filters='<div class="quantity-filters" aria-label="بحث وتصفية الأصناف">'+g("itemSearch","اسم الصنف",eventFilters.query,"search")+
   M("eventStockFilter","حالة الصنف",[["","كل الأصناف"],["yes","الناقص"],["no","المكتمل"]],eventFilters.filter)+
   M("eventSort","الترتيب",[["missing","الناقص الأول"],["name","الاسم أ – ي"],["complete","المكتمل الأول"]],eventFilters.sort)+'</div>';
 const edit=_("campaigns");
 const view=campaignView(e,a,E,fe,edit,_("warehouse"),filters,eventFilters.filter,f("warehouse").length>0);
 return u("رجوع للفعاليات","campaign-back","secondary small")+
  header("campaigns",e.data.name,e.data.goal||"",edit?u("تعديل الفعالية","campaign-edit","flow-primary",e.id):"")+
  (a.length&&edit?'<div class="flow-actions">'+u("+ تسجيل وارد","event-arrival","small",e.id)+(_("updates")?u("نشر الحصر","campaign-share","secondary small",e.id):"")+'</div>':"")+
  view+'<details class="flow-log"><summary>سجل الوارد الخاص بالفعالية · '+y(t.length)+'</summary>'+i+'</details>'+
  (!edit&&_("updates")?u("نشر الحصر","campaign-share","secondary small",e.id):"")+
  (edit?'<details class="danger-zone"><summary>إدارة الفعالية</summary>'+u("حذف الفعالية","record-delete","danger small",e.id)+'</details>':"");
}
document.addEventListener("input",({target})=>{if(target.name==="itemSearch")eventFilters.query=target.value});
document.addEventListener("change",({target})=>{
 if(target.name==="eventStockFilter")eventFilters.filter=target.value;
 if(target.name==="eventSort")eventFilters.sort=target.value;
});

function addCatalogProducts(){
 if(!_("campaigns"))return;
 const picker=L.querySelector('[data-picker]');
 if(!picker)return;
 for(const control of picker.querySelectorAll('input[type=checkbox]'))control.checked=true;
 picker.querySelector('[type=search]').value="";
 picker.dispatchEvent(new Event("input",{bubbles:true}));
}
function qn(event){
 if(!_("campaigns"))return;
 const data=event?.data||{},linked=new Set(ot(event?.id).map(r=>r.data.item));
 const products=f("warehouse"),old=new Map();
 for(const item of data.items||[]){
   const product=E(item.catalog)||ja(item);
   if(!product||product.kind!=="warehouse"||old.has(product.id)){
     N("في صنف قديم محتاج مراجعة الربط بالمخزن قبل تعديل الفعالية.");return;
   }
   old.set(product.id,item);
 }
 const list=products.map(row=>{
   const item=old.get(row.id),unit=item?.unit||fe(row.data),issued=item&&issuedQty(row.data,event?.id,item.id),locked=item&&(linked.has(item.id)||issued>0),d=row.data.displayStock||row.data,basis=item?(item.basis||'family'):(d.basis==='person'?'person':d.basis==='total'&&d.target?'total':'family');
   return `<div class="flow-option" data-id="${m(row.id)}" data-label="${m(row.data.name)}" data-unit="${m(unit)}">
    <label><input type="checkbox" name="use-${m(row.id)}" ${item?"checked":""} ${locked?"disabled":""}>
    <span>${m(row.data.name)} <small>${m(unit)}${issued?" · له صرف":locked?" · له وارد خاص":""}</small></span></label>
    <input type="number" name="part-${m(row.id)}" aria-label="كمية ${m(row.data.name)}" value="${m(item?.quantity??(basis==='total'?d.target:d.portion)??1)}" min="0.001" max="100000" step="0.001" required>
    <select class="basis-row" name="basis-${m(row.id)}" aria-label="احتساب ${m(row.data.name)}">${Me([['family','لكل أسرة'],['person','لكل فرد'],['total','إجمالي ثابت']],basis)}</select>
    <small class="line-target"></small></div>`;
 }).join("");
 const picker=`<section class="full" data-picker><div class="flow-row-title"><h3>أصناف المخزن</h3>
 ${products.length?u("تحديد الكل","import-catalog","secondary small"):""}</div>
 ${products.length?'<input type="search" placeholder="ابحث عن صنف" aria-label="ابحث عن صنف">':'<p>أضف الأصناف للمخزن الأول.</p>'}
 <div class="flow-meta"><b role="status"></b><span>الكمية وطريقة الحساب</span></div>${list}
 <p class="flow-empty" hidden>مفيش صنف بالاسم ده.</p></section>`;
 D(event?"تعديل الفعالية":"فعالية جديدة",g("name","اسم الفعالية",data.name,"text",'required maxlength="180"')+
 g("target","عدد الأسر أو الشنط",data.target,"number",'required min="1" max="100000" step="1"')+
 g("persons","عدد الأفراد للحصة الفردية",data.persons||"","number",'min="1" max="100000" step="1"')+
 ne("goal","الهدف (اختياري)",data.goal)+picker,async(values,form)=>{
  const items=[];
  for(const line of form.querySelectorAll(".flow-option")){
    const id=line.dataset.id,row=E(id),item=old.get(id);
    if(!line.querySelector("[type=checkbox]").checked)continue;
    if(!row||row.kind!=="warehouse")throw Error("الصنف اتغيّر. افتح الفعالية من جديد.");
    const quantity=Number(line.querySelector("[type=number]").value);
    const basis=line.querySelector("select").value,unit=item?.unit||fe(row.data),count=basis==="total"?1:Number(values.get(basis==="person"?"persons":"target"));
    const required=calculate(quantity,basis,count,unit);
    if(item&&required<issuedQty(row.data,event.id,item.id))throw Error("المطلوب أقل من المنصرف لصنف "+row.data.name+"، سجّل الإرجاع أولًا.");
    items.push({...item,id:item?.id||crypto.randomUUID(),catalog:id,name:row.data.name,unit,quantity,basis});
  }
  const saved=await P("campaign",{...data,name:values.get("name").trim(),target:Number(values.get("target")),persons:Number(values.get("persons"))||null,goal:values.get("goal").trim(),items},event);
  if(!event){z=saved;previousList=null}
 },event);
 const form=L.querySelector("form"),find=form.querySelector("[type=search]"),options=[...form.querySelectorAll(".flow-option")];
 form.dataset.draftScope="campaign:"+b.email+":"+(event?.id||"new")+":"+(event?.revision||0);
 function update(){
   const query=searchKey(find?.value),target=Number(form.elements.target.value);
   let selected=0,visible=0;
   for(const line of options){
    const checked=line.querySelector("[type=checkbox]").checked,qty=line.querySelector("[type=number]");
    qty.disabled=!checked;
    if(checked)selected++;
    line.hidden=!searchKey(line.dataset.label).includes(query);
    if(!line.hidden)visible++;
    const mode=line.querySelector("select");mode.disabled=!checked;
    const basis=mode.value,count=basis==="total"?1:basis==="person"?Number(form.elements.persons.value):target;
    const out=line.querySelector(".line-target");
    try{out.textContent=checked?"المطلوب "+y(calculate(+qty.value,basis,count,line.dataset.unit))+" "+line.dataset.unit:""}
    catch(err){out.textContent=err.message}
   }
   form.elements.persons.required=options.some(line=>line.querySelector("[type=checkbox]").checked&&line.querySelector("select").value==="person");
   form.querySelector("[data-picker] [role=status]").textContent="المحدد "+y(selected)+" من "+y(options.length);
   form.querySelector("[data-picker] .flow-empty").hidden=!!visible||!options.length;
 }
 form.addEventListener("invalid",()=>{if(find?.value){find.value="";update()}},true);
 form.addEventListener("input",update);form.addEventListener("change",update);
 form.addEventListener("restore-scoped",update);update();
}
function fa(e,t,a,selectedItem){if(!e)return;let n=(a==null?void 0:a.data)||{},i=t==="goods";if(i&&!e.data.items.length){N("ضيف الأصناف الأول.");return}D((a?"تعديل ":"تسجيل ")+(i?"وارد فعالية "+e.data.name:Nt[t]),(i?'<p class="full flow-hint">الوارد ده خاص بالفعالية فقط. لو سجّلت الكمية في المخزن متسجّلهاش هنا تاني.</p>'+M("item","الصنف",Re(e).map(s=>[s.id,s.name+" \xB7 "+s.unit]),n.item||selectedItem,"required"):"")+g("quantity",i?"الكمية اللي وصلت":"المبلغ بالجنيه",n.quantity,"number",'required min="'+(i?"0.001":"0.01")+'" step="'+(i?"0.001":"0.01")+'" max="100000000"')+g("date","التاريخ",n.date||F(),"date","required")+M("donor","المتبرع (اختياري)",[["","بدون ربط"],...f("donor").map(s=>[s.id,s.data.name])],n.donor)+(t==="expense"?g("name","اتصرف في إيه؟",n.name||n.notes,"text",'required maxlength="180"'):"")+ne("notes","ملاحظات",n.notes),async s=>{if(i)checkAmount(Number(s.get("quantity")),Re(e).find(x=>x.id===s.get("item"))?.unit);return P((a==null?void 0:a.kind)||(i?"receipt":"cash_movement"),{...Z(s),campaign:e.id,eventName:e.data.name,type:t,quantity:Number(s.get("quantity"))},a)},a);L.querySelector("form").dataset.draftScope="receipt:"+b.email+":"+e.id+":"+t+":"+(a?.id||selectedItem||"new")}function _n(){return X("شيت المتبرعين","الأرقام ومتابعة التبرعات للأعضاء المسموح لهم.",_("donors")?u("+ إضافة متبرع","donor-edit"):"")+T("المتبرعون",B(f("donor"),e=>I(e.data.name,[e.data.mobile,e.data.status,e.data.promise,e.data.notes].filter(Boolean).join(" \xB7 "),_("donors")?U(u("تعديل","donor-edit","secondary small",e.id),K(e.id)):"")))}function En(e){let t=(e==null?void 0:e.data)||{},a=["للتواصل","وعد بالتبرع","تبرع وصل"];D(e?"تعديل المتبرع":"إضافة متبرع",g("name","اسم المتبرع",t.name,"text",'required maxlength="180"')+g("mobile","رقم الموبايل",t.mobile,"tel",'maxlength="25" dir="ltr"')+ie("promise","متوقع يتبرع بإيه؟",t.promise)+M("status","الحالة",a.map(n=>[n,n]),t.status)+ne("notes","ملاحظات",t.notes),async n=>P("donor",Z(n),e),e)}var he="",ha={present:"حضر",pending:"تأخير / غير واضح",absent:"غاب"};function qt(e,t=""){const today=F();let a=directoryIndex.attendance(e.id).filter(d=>d.data.date<=today&&(!t||d.data.date.startsWith(t))),n=new Set(a.map(d=>d.data.date)),i=(e.data.days||[]).filter(d=>!n.has(d.date)&&d.date<=today&&(!t||d.date.startsWith(t))),s=i.length+a.filter(d=>d.data.status==="present").length,r=a.filter(d=>d.data.status==="absent").length,o=i.reduce((d,l)=>{var c;return d+((c=l.points)!=null?c:1)},0)+s-i.length;return{present:s,absent:r,points:o,rate:s+r?y(Math.round(100*s/(s+r)))+"٪":"\u2014"}}function peoplePanel(e=workspace.orderedPeople(f("volunteer"),r=>r.id)){
 const rows=te("attendance")?e:e.filter(c=>!c.nameOnly&&c.data.email===b.email);
 if(!rows.length)return "";
 const list=B(rows,c=>{
   const p=qt(c,Ue);
   return '<div class="volunteer-line" data-sort-person="'+m(c.id)+'">'+workspace.moveHandle(true)+
    '<button type="button" class="member-link" data-action="person-view" data-key="'+m(c.id)+'">'+qiyamFace(c.id,c.data.name)+
    '<span><strong>'+m(c.data.name)+'</strong><small>حضر '+y(p.present)+' · غاب '+y(p.absent)+' · الحضور '+p.rate+'</small></span><span aria-hidden="true">‹</span></button></div>';
 });
 return partPanel("people","أسماء المتطوعين",'<div class="volunteer-list">'+list+'</div>'+
   '<p class="subtle">النسبة من أيام الحضور والغياب المحسومة فقط.</p>','<label class="people-month">الشهر <input id="period" type="month" value="'+m(Ue)+'"></label>');
}
function personView(row){
 if(row?.kind!=="volunteer")return;
 const own=Boolean(row.data.email&&row.data.email===b.email);
 if(!te("attendance")&&!own)return;
 const p=qt(row),goal=ue.find(v=>v.volunteer===row.id),jobs=f("update").filter(v=>v.data.task&&v.data.recipient===row.id&&(_("updates")||own));
 const abs=directoryIndex.attendance(row.id).filter(d=>d.data.date<=F()&&d.data.status==="absent"&&!d.data.waived);
 const paid=f("target_payment").filter(x=>x.data.volunteer===row.id).reduce((sum,x)=>sum+Math.round(100*paymentParts(x.data).fine),0)/100;
 const target=goal?I("التارجت",Y(goal.paid)+" من "+Y(goal.target)+" · المتبقي "+Y(Math.max(0,goal.target-goal.paid))):"";
 const awards=[goal?.target>0&&goal.paid>=goal.target?"حقق التارجت":"",p.present>=3&&!p.absent?"ملتزم بالحضور":"",jobs.some(x=>x.data.state==="done")?"أنجز مهمة":""].filter(Boolean);
 const badges=awards.map(word=>'<span class="tag achieved">★ '+m(word)+'</span>').join(' ');
 const profile=badges+I("الحضور الإجمالي "+p.rate,"حضر "+y(p.present)+" · غاب "+y(p.absent)+" · "+y(p.points)+" نقطة")+target+
   I("غرامات الغياب","المقرّرة "+Y(abs.length*Tt())+((Te()||own)?" · المدفوع المسجّل "+Y(paid):""))+
   ((_("updates")||own)?'<h3>المهام</h3>'+(jobs.length?B(jobs.sort((a,b)=>Number(a.data.state==="done")-Number(b.data.state==="done")||byName(a,b)),job=>I(job.data.name,[job.data.state==="done"?"تمت":"مفتوحة",job.data.due].filter(Boolean).join(" · "))):ce("مفيش مهام مسجّلة.")):"");
 L.innerHTML='<header class="section-head dialog-head"><h2 id="dialog-title">'+m(row.data.name)+'</h2>'+u("إغلاق","close","ghost small")+'</header><div class="member-profile">'+profile+'</div>'+
   (R()?U(u("تعديل المتطوع","volunteer-edit","",row.id))+'<details class="danger-zone"><summary>إدارة السجل</summary>'+u("حذف المتطوع","record-delete","danger small",row.id)+'</details>':"");
 L.setAttribute("aria-labelledby","dialog-title");L.showModal();
}
function arrivalChoice(row){
 if(row?.kind!=="campaign"||!_("campaigns"))return;
 if(!_("warehouse")){fa(row,"goods");return}
 L.innerHTML='<header class="section-head dialog-head"><h2 id="dialog-title">المنتجات وصلت فين؟</h2>'+u("إغلاق","close","ghost small")+'</header>'+
   '<p class="subtle">اختار مكان واحد عشان الكمية تتحسب مرة واحدة.</p><div class="arrival-options">'+
   u("للفعالية دي بس","receipt-goods","",row.id)+
   u("للمخزن المشترك","open-products","secondary")+'</div>';
 L.setAttribute("aria-labelledby","dialog-title");L.showModal();
}
function Ia(){let e=workspace.orderedPeople(f("volunteer"),r=>r.id),t=f("attendance_day").slice().sort((c,p)=>p.data.date.localeCompare(c.data.date)),a=t.find(c=>c.id===he)||t[0];a&&(he=a.id);let n=new Map(f("attendance").filter(c=>a&&c.data.day===a.id).map(c=>[c.data.volunteer,c])),expected=Array.isArray(a?.data.expected)?new Set(a.data.expected):null,i=a?e.filter(c=>!expected||expected.has(c.id)):[],s=a?'<div class="tools">'+M("attendanceDate","يوم التجمّع",t.map(c=>[c.id,c.data.date+(c.data.name?" \xB7 "+c.data.name:"")]),a.id,'id="attendance-date"')+"</div>"+(i.length?'<div class="attendance-toolbar"><label class="check-person"><input id="attendance-all" type="checkbox">تحديد الكل</label>'+u("غياب للمحددين","mark-bulk-absent","danger small")+"</div>":"")+'<div class="attendance-grid">'+i.map(c=>{let p=n.get(c.id),h=qt(c),q=Object.entries(ha).map(([k,x])=>'<button type="button" class="attendance-choice '+k+'" aria-pressed="'+((p==null?void 0:p.data.status)===k)+'" data-action="mark-'+k+'" data-key="'+m(c.id)+'">'+m(x)+"</button>").join("");return'<article class="attendance-card" data-person="'+m(c.id)+'" data-sort-person="'+m(c.id)+'"><div class="attendance-person">'+workspace.moveHandle(true)+'<label class="check-person"><input class="attendance-select" type="checkbox" aria-label="تحديد '+m(c.data.name)+'"><strong>'+m(c.data.name)+'</strong></label><span class="tag">الحضور '+h.rate+"</span>"+Oa(p)+'</div><div class="attendance-choices">'+q+'</div><div class="attendance-notes"><input class="attendance-note" type="text" aria-label="ملاحظة '+m(c.data.name)+'" maxlength="2500" placeholder="ملاحظة اليوم" value="'+m(p==null?void 0:p.data.notes)+'">'+u("حفظ الملاحظة","mark-note","secondary small",c.id)+'</div><div class="attendance-delete"'+(p?"":" hidden")+">"+u("حذف","attendance-entry-delete","danger small",c.id)+"</div></article>"}).join("")+"</div>":ce("ضيف يوم مشاركة عشان تظهر قائمة الحضور."),d=e.find(c=>c.data.email===b.email),l=d&&!bt()?partPanel("attendance","سجل مشاركاتي",B(f("attendance").filter(c=>c.data.volunteer===d.id&&(!Ue||c.data.date.startsWith(Ue))).slice().sort((c,p)=>p.data.date.localeCompare(c.data.date)),c=>I(c.data.date,[ha[c.data.status],c.data.status==="absent"?c.data.waived?"الغرامة اتلغت":"غرامة "+y(Tt())+" جنيه":"",c.data.notes].filter(Boolean).join(" \xB7 ")))):"";return X("المتطوعون",bt()?"اختار الحضور لتسجيل يوم التجمّع.":"تابع حضورك وتقدّمك في التارجت.",R()?u("+ إضافة متطوع","volunteer-edit"):"")+Pn()+finePanel()+(bt()?partPanel("attendance","أيام التجمّع",s,U(u("+ إضافة يوم","attendance-day","small"),a&&u("تعديل المشاركين","attendance-day-edit","secondary small",a.id),a&&u("حذف اليوم","attendance-day-delete","danger small",a.id))):"")+peoplePanel(e)+l+absenceBoard()}var Lt=()=>f("setting").find(e=>e.data.key==="target"),Tt=()=>{var e,t,a,n;return Number((n=(a=(e=ue[0])==null?void 0:e.fine)!=null?a:(t=Lt())==null?void 0:t.data.fine)!=null?n:50)};function Oa(e){if((e==null?void 0:e.data.status)!=="absent")return"";let t=!!e.data.waived,a=t?"الغرامة اتلغت":"غرامة "+Y(Tt());return R()?'<button type="button" class="fine-chip'+(t?" waived":"")+'" data-action="fine-toggle" data-key="'+m(e.id)+'" title="'+(t?"رجّع الغرامة":"إلغاء الغرامة لو اعتذر")+'">'+m(a)+"</button>":'<span class="fine-chip'+(t?" waived":"")+'">'+m(a)+"</span>"}function individualTarget(person){
 if(!R()||person?.kind!=="volunteer"||person.nameOnly)return;
 const saved=person.data.pledgeTarget;
 const standard=Number(Lt()?.data.amount??500);
 const fields=g("pledgeTarget","التارجت بالجنيه",saved??"","number",'min="0" max="100000000" step="0.01" placeholder="'+m(standard)+'"')+'<p class="subtle full">سيب الخانة فاضية لاستخدام تارجت الفريق ('+m(Y(standard))+').</p>';
 D("تارجت "+person.data.name,fields,async values=>{
   const raw=String(values.get("pledgeTarget")??"").trim();
   const value=raw===""?"":Number(raw);
   if(value!==""&&(!Number.isFinite(value)||value<0||value>100000000))throw Error("اكتب مبلغ صحيح.");
   await P("volunteer",{...person.data,pledgeTarget:value},person);
 });
}
function absenceBoard(){
 const all=te("attendance");
 const people=all?workspace.orderedPeople(f("volunteer").filter(v=>!v.nameOnly||directoryIndex.attendance(v.id).length),v=>v.id):f("volunteer").filter(v=>!v.nameOnly&&v.data.email===b.email);
 if(!people.length)return"";
 const month=Ue||"",today=F();
 const recs=f("attendance").filter(a=>a.data.date<=today&&(!month||a.data.date.startsWith(month)));
 const grouped=groupBy(recs,a=>a.data.volunteer);
 const days=[...new Set(f("attendance_day").map(d=>d.data.date).concat(recs.map(a=>a.data.date)).filter(d=>d&&d<=today&&(!month||d.startsWith(month))))].sort();
 const dayName=d=>{const t=new Date(d+"T00:00:00Z");return'<small>'+m(["أحد","اتنين","تلات","أربع","خميس","جمعة","سبت"][t.getUTCDay()])+'</small>'+m(y(t.getUTCDate()))};
 const fine=Tt();
 const label={present:"حضر",absent:"غاب",pending:"مش واضح",none:"مش مسجّل"};
 const rows=people.map(v=>{
  const mine=grouped.get(v.id)||[],by={};
  mine.forEach(a=>{by[a.data.date]=a});
  const pres=mine.filter(a=>a.data.status==="present").length,abs=mine.filter(a=>a.data.status==="absent"),paid=abs.filter(a=>!a.data.waived).length;
  const cells=days.map(d=>{const a=by[d],st=a?a.data.status:"none",w=!!(a&&a.data.waived&&st==="absent");
   const lab=w?"غاب بعذر":label[st]||label.none;
   const sym=st==="present"?"ح":st==="absent"?(w?"ع":"غ"):st==="pending"?"؟":"";
   return'<span class="sq '+st+(w?" waived":"")+'" title="'+m(d+" · "+lab)+'"><span class="sr">'+m(lab)+'</span><i aria-hidden="true">'+sym+'</i></span>'}).join("");
  return'<div class="ab-row'+(v.data.email===b.email?" me":"")+'"><div class="ab-name">'+qiyamFace(v.id,v.data.name)+'<strong>'+m(v.data.name)+'</strong></div><div class="ab-form">'+cells+'</div><div class="ab-num"><b>'+y(pres)+'</b><b class="'+(abs.length?"bad":"zero")+'">'+y(abs.length)+'</b><b class="money">'+(paid?y(paid*fine):"—")+'</b></div></div>'}).join("");
 const head='<div class="ab-row ab-head" aria-hidden="true"><div class="ab-name"></div><div class="ab-form">'+days.map(d=>'<span class="sq day">'+dayName(d)+'</span>').join("")+'</div><div class="ab-num"><b>حضر</b><b>غاب</b><b>غرامة</b></div></div>';
 const legend='<p class="ab-legend"><span><span class="sq present"><i>ح</i></span>حضر</span><span><span class="sq absent"><i>غ</i></span>غاب</span><span><span class="sq absent waived"><i>ع</i></span>غاب بعذر</span><span><span class="sq none"></span>مش مسجّل</span></p>';
 return partPanel("attendance","جدول الغياب",'<div class="tools"><label>الشهر <input id="period-board" type="month" value="'+m(Ue)+'"></label></div>'+(days.length?legend+'<div class="ab-scroll"><div class="ab-board" style="--days:'+days.length+'">'+head+rows+'</div></div>':ce("مفيش أيام تجمّع متسجّلة في الشهر ده.")))
}
function qiyamFace(id,name){const v=E(id),av=(window.qiyamAvatars&&window.qiyamAvatars.get(id))||(v&&v.data&&v.data.avatar),src=av&&window.qiyamAvatarUrl?window.qiyamAvatarUrl(av):"",n=String(name||"").trim(),ini=n.charAt(0)||"؟",hue=[...n].reduce((a,c)=>a+c.charCodeAt(0),0)%360;return src?'<img class="face" src="'+m(src)+'" alt="" loading="lazy" decoding="async" width="32" height="32">':'<span class="face" aria-hidden="true" style="--h:'+hue+'">'+m(ini)+'</span>'}
function Pn(){var o,d,l,c;let e=f("volunteer").find(p=>!p.nameOnly&&p.data.email===b.email),t=(workspace.orderTargets(ue)).map((p,rank)=>{let h=p.target,q=h>0?Math.min(100,Math.round(100*p.paid/h)):100,k=p.paid>=h,over=p.paid-h,x=(p.fines?"<small>غرامات غياب مقررة منفصلة "+y(p.fines*p.fine)+" جنيه</small>":"")+(p.waived?'<small class="muted">غياب بعذر: '+y(p.waived)+"</small>":"");return'<div class="target-row'+(p.volunteer===(e==null?void 0:e.id)?" me":"")+(k?" done":"")+'" data-sort-person="'+m(p.volunteer)+'" style="--i:'+rank+'"><div class="target-name">'+(workspace.manualPeople()?workspace.moveHandle(true):'<span class="rank">'+y(rank+1)+'</span>')+qiyamFace(p.volunteer,p.name)+'<strong>'+m(p.name)+"</strong>"+(R()&&E(p.volunteer)&&!E(p.volunteer).nameOnly?'<button type="button" class="goal-edit pen" data-action="individual-target" data-key="'+m(p.volunteer)+'" aria-label="تارجت '+m(p.name)+'" title="تحديد تارجت '+m(p.name)+'"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg></button>':"")+(p.volunteer===(e==null?void 0:e.id)?'<span class="tag">أنت</span>':"")+'</div><div class="target-bar" role="progressbar" aria-label="تارجيت '+m(p.name)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+q+'"><span style="width:'+q+'%"></span></div><div class="target-sum"><strong>'+m(Y(p.paid))+"</strong> من "+m(Y(h))+(over>0?' <b class="over">+'+m(Y(over))+'</b>':k?' <span class="tag">خلّص</span>':"")+x+"</div></div>"}).join(""),a=(c=(o=ue[0])==null?void 0:o.target)!=null?c:Number((l=(d=Lt())==null?void 0:d.data.amount)!=null?l:500),n='<p class="subtle">لكل متطوع مستهدف مستقل. غرامة الغياب '+y(Tt())+' جنيه.</p>',i=te("money")?f("target_payment").filter(row=>paymentParts(row.data).target>0).sort((p,h)=>h.data.date.localeCompare(p.data.date)):[],s=i.length?'<details class="target-log"><summary>سجل المبالغ ('+y(i.length)+")</summary>"+B(i,p=>{var h;return I(((h=E(p.data.volunteer))==null?void 0:h.data.name)||"متطوع",[Y(paymentParts(p.data).target),p.data.date,p.data.notes].filter(Boolean).join(" \xB7 "),_("money")?U(u("تعديل","target-pay-edit","secondary small",p.id)):"")})+"</details>":"",r=!te("money")&&f("target_payment").some(row=>paymentParts(row.data).target>0)?'<details class="target-log"><summary>المبالغ اللي سجلتها</summary>'+B(f("target_payment").filter(row=>paymentParts(row.data).target>0).sort((p,h)=>h.data.date.localeCompare(p.data.date)),p=>I(Y(paymentParts(p.data).target),[p.data.date,p.data.notes].filter(Boolean).join(" \xB7 ")))+"</details>":"";return partPanel("target","التارجيت",workspace.personSortControl()+n+(t?'<div class="target-list">'+t+"</div>":ce("ضيف متطوعين عشان يظهر التارجيت."))+s+r,U(_("money")&&ue.length?u("+ تسجيل دفعة تارجت","target-pay","small"):"",R()?u("قيمة التارجيت","target-setting","secondary small"):""))}function ga(row,part="target"){
 if(!_("money"))return;
 const data=row?.data||{},parts=paymentParts(data),mixed=Boolean(parts.target&&parts.fine),fine=part==="fine";
 const opts=f("volunteer").map(r=>[r.id,r.data.name]);
 if(!opts.length){N("أضف متطوع الأول.");return}
 const name=fine?"غرامة مدفوعة":"دفعة التارجت";
 const id=row?.id||crypto.randomUUID();
 D((row?"تعديل ":"تسجيل ")+name,(mixed?'<p class="full subtle">'+m(E(data.volunteer)?.data.name||"متطوع")+' · '+m(data.date)+'</p>':M("volunteer","المتطوع",[["","اختار المتطوع"],...opts],data.volunteer||"","required"))+
 g("amount",name,parts[part]||"","number",'required min="0.01" step="0.01" max="1000000"')+
 (mixed?'<p class="full subtle">التعديل يخص المبلغ الظاهر في النافذة.</p>':g("date","التاريخ",data.date||F(),"date","required")+ie("notes","ملاحظة (اختياري)",data.notes)),
 async values=>{
  const paid=Math.round(Number(values.get("amount"))*100);
  if(!Number.isSafeInteger(paid)||paid<=0||paid>100000000)throw Error("اكتب مبلغ صحيح أكبر من صفر.");
  const target=fine?Math.round(parts.target*100):paid,finePaid=fine?paid:Math.round(parts.fine*100);
  await P("target_payment",{...data,volunteer:mixed?data.volunteer:values.get("volunteer"),date:mixed?data.date:values.get("date"),notes:mixed?data.notes:values.get("notes")||"",amount:(target+finePaid)/100,fineAmount:finePaid/100},row,id);
 },mixed?null:row)
 if(mixed)L.querySelector(".dialog-actions").insertAdjacentHTML("beforeend",u("حذف المبلغ",fine?"fine-pay-delete":"target-part-delete","danger small",row.id));
}async function deletePaymentPart(row,part){
 if(!_("money")||row?.kind!=="target_payment"||!confirm("حذف المبلغ من السجل؟"))return;
 const parts=paymentParts(row.data),target=part==="target"?0:parts.target,fine=part==="fine"?0:parts.fine;
 if(target||fine)await P("target_payment",{...row.data,amount:Math.round((target+fine)*100)/100,fineAmount:fine},row);
 else await ht(row);
 await V("تم حذف المبلغ.");
}function Dn(){let e=Lt(),t=(e==null?void 0:e.data)||{amount:500,fine:50};D("قيمة التارجيت",g("amount","التارجيت لكل متطوع (جنيه)",t.amount,"number",'required min="0" step="1" max="1000000"')+g("fine","غرامة كل غياب (جنيه)",t.fine,"number",'required min="0" step="1" max="100000"'),async a=>{let n=Number(a.get("amount")),i=Number(a.get("fine"));if(!(n>=0)||!(i>=0))throw Error("اكتب أرقام صحيحة.");await P("setting",{key:"target",amount:n,fine:i},e)})}function Un(e){let t=(e==null?void 0:e.data)||{},a=!!(e&&allFamilies().some(n=>n.data.assignee===e.id));D(e?"تعديل المتطوع":"إضافة متطوع",g("name","اسم المتطوع",t.name,"text",'required maxlength="180"')+g("pledgeTarget","المستهدف الشخصي بالجنيه (اختياري)",t.pledgeTarget??"","number",'min="0" max="100000000" step="0.01" placeholder="المستهدف الافتراضي"')+g("whatsapp","رقم الواتساب",t.whatsapp,"tel",'maxlength="25" dir="ltr"')+g("email","إيميل حساب المتطوّع",t.email,"email",'dir="ltr" maxlength="254"'),async n=>{let i=n.get("email").trim().toLowerCase();if(a&&!i)throw Error("المتطوّع مسؤول متابعة. لازم يبقى له إيميل.");if(i&&f("volunteer").some(s=>s.id!==(e==null?void 0:e.id)&&s.data.email===i))throw Error("الإيميل مسجّل لمتطوع تاني.");await P("volunteer",{...t,...Z(n),email:i,days:t.days||[]},e)},e&&!a?e:null)}function ya(e){let t=(e==null?void 0:e.data)||{},a=new Set(f("attendance").filter(i=>i.data.day===(e==null?void 0:e.id)).map(i=>i.data.volunteer)),n=f("volunteer").map(i=>'<label class="check-person"><input type="checkbox" name="expected" value="'+m(i.id)+'"'+(!Array.isArray(t.expected)||t.expected.includes(i.id)?" checked":"")+(a.has(i.id)?" disabled":"")+">"+m(i.data.name)+"</label>").join("");D(e?"تعديل المشاركين":"إضافة يوم حضور",g("date","تاريخ اليوم",t.date||F(),"date","required "+(e?"readonly":""))+ie("name","اسم اليوم أو الفعالية (اختياري)",t.name)+'<fieldset class="full"><legend>مين مطلوب يشارك؟</legend><div class="form-grid">'+n+"</div></fieldset>",async i=>{let s=Z(i);if(s.expected=[...new Set([...i.getAll("expected"),...a])],!s.expected.length)throw Error("اختار متطوع واحد على الأقل.");if(f("attendance_day").some(r=>r.id!==(e==null?void 0:e.id)&&r.data.date===s.date))throw Error("اليوم ده موجود بالفعل في القائمة.");he=await P("attendance_day",s,e)})}async function Mn(e,t,a){var d;let n=E(he);if(!n)return;let i=f("attendance").find(l=>l.data.day===n.id&&l.data.volunteer===e.id),s=a.querySelector(".tag"),r=a.querySelector(".attendance-note"),o=[...a.querySelectorAll("button")];o.forEach(l=>l.disabled=!0);try{let l={day:n.id,date:n.data.date,volunteer:e.id,status:t||(i==null?void 0:i.data.status)||"",notes:r.value.trim()};l.status==="absent"&&(i!=null&&i.data.waived)&&(l.waived=!0);let c=await P("attendance",l,i);se=[...se.filter(O=>O.id!==c),{id:c,kind:"attendance",data:l,revision:((i==null?void 0:i.revision)||0)+1}],a.querySelectorAll(".attendance-choice").forEach(O=>O.setAttribute("aria-pressed",String(O.dataset.action==="mark-"+l.status))),a.querySelector(".attendance-delete").hidden=!1,s.textContent="الحضور "+qt(e).rate,(d=a.querySelector(".fine-chip"))==null||d.remove(),s.insertAdjacentHTML("afterend",Oa({id:c,data:l}));try{ue=await ft()}catch(O){}if(a.isConnected){
 // Keep unsaved notes and checked names on the active attendance sheet.
 const group=C.querySelector('#group-attendance');
 const board=group?.querySelector('.panel:has(#period-board)');
 if(board)board.outerHTML=absenceBoard();
 const targets=C.querySelector('#group-target'),fines=C.querySelector('#group-fines');
 if(targets)targets.innerHTML=Pn();
 if(fines)fines.innerHTML=finePanel();
 const holder=document.createElement("template");holder.innerHTML=peoplePanel();
 const people=C.querySelector('#group-people .panel[data-part="people"]:not(.day-card)');
 const update=holder.content.querySelector('[data-part="people"]');
 if(people&&update){
   const query=people.querySelector('.directory-search input')?.value;
   people.replaceWith(update);workspace.bindPeople(C.querySelector("main.main"));
   const field=update.querySelector('.directory-search input');
   if(field&&query){field.value=query;field.dispatchEvent(new Event("input"))}
 }
}
 N("تم حفظ الحضور والملاحظة.")}finally{o.forEach(l=>l.disabled=!1)}}function Tn(){let e=!v&&be?u("فعّل إشعارات الموبايل","push-enable","secondary small"):"";return X("تحديثات الفريق","الإعلانات والاجتماعات الموجهة ليك.",_("updates")?U(u("+ تحديد اجتماع","meeting-edit"),u("+ نشر تحديث","update-edit","secondary")):"")+T("التحديثات",B(f("update").filter(r=>!r.data.task).slice().reverse(),t=>{var i,s;let a=t.data,n=a.audience==="one"?"لـ "+(((i=E(a.recipient))==null?void 0:i.data.name)||a.recipientLabel):a.audience==="volunteers"?"للمتطوعين":"للفريق كله";return I(a.name,[(s=a.meetingDate)==null?void 0:s.replace("T"," "),a.place,_("updates")&&a.meetingDate?n:"",a.notes].filter(Boolean).join(" \xB7 "),_("updates")?U(u("تعديل",a.task?"task-add":a.meetingDate?"meeting-edit":"update-edit","secondary small",t.id),K(t.id)):"")}),e)}function vt(e,t={},a=!1){let n=(e==null?void 0:e.data)||t,i=f("volunteer").filter(s=>s.data.email||s.data.linked).map(s=>[s.id,s.data.name]);D(a?"تحديد اجتماع":e?"تعديل التحديث":"نشر تحديث للفريق",g("name",a?"عنوان الاجتماع":"عنوان التحديث",n.name,"text",'required maxlength="180"')+(a?g("meetingDate","الموعد بتوقيت القاهرة",n.meetingDate,"datetime-local","required")+ie("place","المكان أو لينك الاجتماع",n.place)+M("recipient","إرسال إلى",[["all","كل الفريق"],["volunteers","كل المتطوعين"],...i],n.audience==="one"?n.recipient:n.audience||"all"):"")+ne("notes",a?"تفاصيل الاجتماع":"النص اللي هيظهر للأعضاء",n.notes),async s=>{var d;let r=Z(s);if(a){let l=r.recipient;r.audience=l==="all"||l==="volunteers"?l:"one",r.audience!=="one"&&(r.recipient=""),r.recipientLabel=((d=E(r.recipient))==null?void 0:d.data.name)||""}let o=await P("update",r,e);if(a&&be)try{let l=await $t(o);setTimeout(()=>N(l!=null&&l.sent?"الاجتماع اتحفظ واتبعت إشعار لـ "+y(l.sent)+" جهاز.":"الاجتماع اتحفظ في التحديثات. لسه مفيش موبايلات مفعّلة الإشعارات."),1800)}catch(l){setTimeout(()=>N("الاجتماع اتحفظ في التحديثات. إرسال إشعار الموبايل تعذّر."),1800)}},e)}var _t=[["families","الأسر",[["assigned","الأسر المعيّنة له بس"],["none","مخفي"],["view","يشوف كل الأسر"],["edit","يشوف ويعدّل"]]],["documents","المستندات والحالة الصحية",[["none","مخفي"],["view","يشوف"],["edit","يشوف ويرفع ويعدّل"]]],["warehouse","المخزن (المنتجات)",[["none","مخفي"],["view","يشوف بس"],["edit","يشوف ويعدّل"]]],["money","الفلوس",[["none","مخفي"],["view","يشوف بس"],["edit","يشوف ويسجّل"]]],["campaigns","الفعاليات",[["none","مخفي"],["view","يشوف بس"],["edit","يشوف ويعدّل"]]],["donors","المتبرعون",[["none","مخفي"],["view","يشوف بس"],["edit","يشوف ويعدّل"]]],["attendance","الحضور والمتطوعين",[["none","حضوره هو بس"],["view","يشوف حضور الكل"],["edit","مسؤول حضور"]]],["updates","تحديثات الفريق",[["view","يشوف الموجه ليه"],["edit","ينشر اجتماعات وتحديثات"]]]],ke=(e,t)=>{var a,n;return(n=(a=e==null?void 0:e.perms)==null?void 0:a[t])!=null?n:Et(t)},jn={view:"عرض",edit:"تعديل",assigned:"المعيّنة له"};function Cn(e){if(e.active===!1)return["off","موقوف"];if(!St)return["wait","جاري التحقق…"];let t=St.get(e.email);return t?t.confirmed?["on","نشط"]:["wait","الدعوة مستنية"]:["new","لسه ما اتبعتلوش دعوة"]}function Rn(){loadInvites();const teamByEmail=new Map(f("volunteer").map(v=>[v.data.email,v]));
 let e=n=>teamByEmail.get(n),t=xe.slice().sort((n,i)=>compareNames(e(n.email)?.data.name||n.email,e(i.email)?.data.name||i.email)),a=t.length?'<div class="people">'+t.map(n=>{let[i,s]=Cn(n),r=e(n.email),o=n.email===b.email,d=n.role==="admin"?"":_t.filter(([l])=>!["none"].includes(ke(n,l))&&!(l==="updates"&&ke(n,l)==="view")&&!(l==="families"&&ke(n,l)==="assigned")).map(([l,c])=>'<span class="chip'+(ke(n,l)==="edit"?" edit":"")+'">'+m(c)+": "+m(jn[ke(n,l)])+"</span>").join("");return'<article class="person'+(n.active===!1?" is-off":"")+'"><div class="person-head"><span class="avatar" aria-hidden="true">'+m([...(r==null?void 0:r.data.name)||n.email][0])+'</span><div class="person-id"><h3>'+m((r==null?void 0:r.data.name)||n.email)+'</h3><small dir="ltr">'+m(n.email)+'</small></div><span class="state state-'+i+'">'+m(o?"حسابك":s)+'</span></div><div class="chips"><span class="chip role">'+m(n.role==="admin"?"أدمن \u2014 كل الصلاحيات":"عضو")+"</span>"+d+(r?"":'<span class="chip muted">مش مربوط بمتطوع</span>')+"</div>"+(o?"":U(u("الصلاحيات","member-edit","secondary small",n.email),n.active!==!1&&u(i==="on"?"لينك دخول جديد":"لينك الدعوة","member-link","small",n.email),u(n.active===!1?"تفعيل الدخول":"إيقاف الدخول",n.active===!1?"member-resume":"member-suspend",n.active===!1?"secondary small":"danger small",n.email),v&&u("معاينة الحساب","demo-account","ghost small",n.email)))+"</article>"}).join("")+"</div>":ce("ضيف أول إيميل للفريق.");return X("صلاحيات الفريق","الدخول بدعوة بس. ضيف الإيميل، اربطه بالمتطوع، وابعت له لينك الدعوة على واتساب.",U(u("+ إضافة عضو","member-edit"),v&&u("اختيار لوجو للمعاينة","demo-logo","secondary")))+T("أعضاء الفريق",a)+T("مستندات الأسر على Google Drive",'<p class="subtle">كل مستند بيترفع بيتنسخ تلقائيًا في فولدر باسم الأسرة جوه \xABقيم إنسان \u2014 مستندات الأسر\xBB على درايف الأدمن. الزرار ده بينسخ أي مستند قديم لسه مااتنسخش.</p>',u("نسخ المستندات لدرايف","drive-backfill","secondary small"))}function In(e){let t=e&&f("volunteer").find(o=>o.data.email===e.email),a=f("volunteer").filter(o=>!o.data.email||o.data.email===(e==null?void 0:e.email)).map(o=>[o.id,o.data.name]),n=([o,d,l])=>'<div class="perm-row"><span class="perm-name">'+m(d)+'</span><div class="seg" role="radiogroup" aria-label="'+m(d)+'">'+l.map(([c,p])=>'<label><input type="radio" name="perm-'+o+'" value="'+c+'"'+(ke(e,o)===c?" checked":"")+"><span>"+m(p)+"</span></label>").join("")+"</div></div>";D(e?"صلاحيات العضو":"إضافة عضو للفريق",g("email","الإيميل",e==null?void 0:e.email,"email",'required dir="ltr" maxlength="254" inputmode="email" '+(e?"readonly":""))+M("role","نوع الحساب",[["member","عضو \u2014 بالصلاحيات اللي هتحددها تحت"],["admin","أدمن \u2014 كل الصلاحيات وإدارة الفريق"]],(e==null?void 0:e.role)==="admin"?"admin":"member")+M("volunteer","ربط بمتطوع",[["","بدون ربط"],["__new","+ سجل متطوع جديد بالاسم ده"],...a],(t==null?void 0:t.id)||(e?"":"__new"))+g("name","اسم المتطوع (للسجل الجديد)","","text",'maxlength="180"')+'<fieldset class="full perms"><legend>مين يشوف إيه</legend><p class="subtle">كل قسم لوحده: مخفي، أو يشوف بس، أو يشوف ويعدّل. ده بيتطبق على قاعدة البيانات والملفات نفسها.</p>'+_t.map(n).join("")+"</fieldset>",async o=>{let d=o.get("email").trim().toLowerCase();if(d===b.email)throw Error("صلاحياتك أنت ما تتغيّرش من هنا.");if(!e&&xe.some(x=>x.email===d))throw Error("الإيميل ده مضاف بالفعل.");let l=o.get("volunteer"),c=String(o.get("name")||"").trim();if(l==="__new"&&!c)throw Error("اكتب اسم المتطوع، أو اختار \xABبدون ربط\xBB.");let p=o.get("role")==="admin",h={...(e?.perms||{}),...Object.fromEntries(_t.map(([x])=>[x,o.get("perm-"+x)||Et(x)]))},q=p?"admin":h.families==="edit"?"editor":h.families==="view"?"viewer":"volunteer";await ea({email:d,role:q,perms:h,documents:h.documents!=="none",donors:h.donors!=="none",attendance:h.attendance==="edit",products:h.warehouse!=="none"||h.campaigns!=="none",money:h.money!=="none",active:(e==null?void 0:e.active)!==!1}),se=await pt();let k=f("volunteer").find(x=>x.data.email===d);if(l==="__new"){if(k&&allFamilies().some(x=>x.data.assignee===k.id))throw Error("المتطوع الحالي مسؤول متابعة. غيّر المسؤول قبل فك الربط.");k&&await P("volunteer",{...k.data,email:""},k),await P("volunteer",{name:c,whatsapp:"",email:d,days:[]})}else if((l||"")!==((k==null?void 0:k.id)||"")){if(k){if(allFamilies().some(O=>O.data.assignee===k.id))throw Error("المتطوع الحالي مسؤول متابعة. غيّر المسؤول قبل فك الربط.");await P("volunteer",{...k.data,email:""},k)}let x=E(l);x&&await P("volunteer",{...x.data,email:d},x)}e||($e=d)});let i=L.querySelector("form"),s=()=>{i.elements.name.closest("label").hidden=i.elements.volunteer.value!=="__new"},r=()=>{i.querySelector(".perms").hidden=i.elements.role.value==="admin"};i.elements.volunteer.addEventListener("change",s),s(),i.elements.role.addEventListener("change",r),r(),e&&L.querySelector(".dialog-actions").insertAdjacentHTML("beforeend",u("حذف العضو نهائيًا","member-remove","danger",e.email))}var $e="";async function Aa(e){let t=xe.find(d=>d.email===e),a=f("volunteer").find(d=>d.data.email===e),n=await ve("link",{email:e}),i=Wt(n.type,n.token_hash),s=n.type==="invite",r=(s?"أهلًا "+((a==null?void 0:a.data.name)||"")+`، دي دعوتك لتطبيق فريق قيم إنسان.
افتح اللينك واختار كلمة السر:
`:`لينك الدخول الجديد لتطبيق قيم إنسان. افتحه واختار كلمة سر جديدة:
`)+i+`

بعدها ضيف التطبيق للشاشة الرئيسية: على آيفون من زر المشاركة، وعلى أندرويد من قائمة كروم \u2190 تثبيت التطبيق.`,o=String((a==null?void 0:a.data.whatsapp)||"").replace(/\D/g,"").replace(/^0(?=1\d{9}$)/,"20");D(s?"لينك الدعوة جاهز":"لينك دخول جديد",'<p class="full">ابعت اللينك ده لـ <strong>'+m((a==null?void 0:a.data.name)||e)+"</strong> بس. اللينك يشتغل مرة واحدة وصالح لمدة ٢٤ ساعة"+((t==null?void 0:t.role)==="admin"?"، وبيدي صلاحيات أدمن":"")+'.</p><label class="full">اللينك<textarea class="share-text" readonly dir="ltr">'+m(i)+'</textarea></label><div class="full actions"><a class="btn whatsapp" target="_blank" rel="noopener" href="https://wa.me/'+(o||"")+"?text="+encodeURIComponent(r)+'">إرسال على واتساب</a><button type="button" class="btn secondary" data-action="copy-link" data-key="'+m(r)+'">نسخ الرسالة</button></div>',async()=>{},null,{done:"تم",closeOnly:!0})}var Z=e=>Object.fromEntries([...e].filter(([,t])=>typeof t=="string").map(([t,a])=>[t,a.trim()]));let qiyamRefreshing=null;function qiyamApply(){
 if(!qiyamChanges.length)return;
 const changed=new Map(qiyamChanges.splice(0).map(row=>[row.id,row]));
 se=se.filter(row=>!changed.has(row.id)).concat([...changed.values()].filter(row=>!row.removed));
}function qiyamLater(){if(qiyamRefreshing)return;qiyamRefreshing=nt().then(()=>{if(!xa()&&!document.querySelector(".print-layer"))refreshCurrentScreen();else tt=true}).catch(()=>{}).finally(()=>{qiyamRefreshing=null})}async function V(e="تم الحفظ.",undo){
 L.close();qiyamApply();oe();N(e);qiyamLater();
 if(undo)offerQuantityUndo(undo);
 if($e){let t=$e;$e="";try{await Aa(t)}catch(a){N(a.message)}}}function ba(){var a;let e=localStorage.getItem("qiyam-push-on")==="1"&&typeof Notification!="undefined"&&Notification.permission==="granted",t=matchMedia("(display-mode: standalone)").matches||navigator.standalone;D("حسابي",'<div class="full me"><button type="button" class="avatar big avatar-edit" data-avatar-change aria-label="غيّر صورتك">'+qiyamMeFace(((a=f("volunteer").find(n=>n.data.email===b.email))==null?void 0:a.data.name)||b.email)+'<span class="cam" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></span></button><div><strong dir="ltr">'+m(b.email)+"</strong><small>"+m(va[b.role]||"")+'</small></div></div><div class="full settings">'+(v?"":'<div class="setting"><div><strong>كلمة السر</strong><small>غيّرها في أي وقت.</small></div>'+u("تغيير","change-password","secondary small")+"</div>")+(be?'<div class="setting"><div><strong>إشعارات الاجتماعات</strong><small>'+(e?"مفعّلة على الموبايل ده.":"توصلك حتى والتطبيق مقفول."+(t?"":" على آيفون لازم تفتحه من أيقونة الشاشة الرئيسية الأول."))+"</small></div>"+(e?'<span class="state state-on">مفعّلة</span>':u("تفعيل","push-enable","small"))+"</div>":"")+(t?"":'<div class="setting"><div><strong>ثبّت التطبيق</strong><small>آيفون: Safari \u2190 زر المشاركة \u2190 \xABإضافة إلى الشاشة الرئيسية\xBB. أندرويد: Chrome \u2190 القائمة \u2190 \xABتثبيت التطبيق\xBB.</small></div></div>')+"</div>"+(v?"":'<div class="full">'+u("تسجيل الخروج","logout","danger wide")+"</div>"),async()=>{},null,{done:"تم",closeOnly:!0})}function On(){D("تغيير كلمة السر",g("password","كلمة السر الجديدة","","password",'required minlength="8" autocomplete="new-password" dir="ltr"')+g("confirm","اكتبها تاني","","password",'required minlength="8" autocomplete="new-password" dir="ltr"'),async e=>{let t=String(e.get("password"));if(t.length<8)throw Error("كلمة السر لازم تكون ٨ حروف أو أرقام على الأقل.");if(t!==e.get("confirm"))throw Error("كلمتين السر مش زي بعض.");await ct(t)})}var kt="";async function An(e){const owner=z,viewer=b?.email;if(!Ze()||E(owner)?.kind!=="family")return;let t=await gt(owner,e);if(!Ze()||owner!==z||viewer!==b?.email){URL.revokeObjectURL(t.url);return}kt&&URL.revokeObjectURL(kt),kt=t.url;let a=t.info.title+"."+t.info.extension;D(t.info.title,'<div class="full viewer">'+(t.image?'<img src="'+t.url+'" alt="'+m(t.info.title)+'">':'<p class="subtle">ملف PDF. افتحه أو نزّله على الجهاز.</p>')+'</div><div class="full actions"><a class="btn secondary" href="'+t.url+'" target="_blank" rel="noopener">فتح</a><a class="btn secondary" href="'+t.url+'" download="'+m(a)+'">تنزيل</a></div>',async()=>{},null,{done:"تم",closeOnly:!0})}function D(e,t,a,n,i={}){L.innerHTML='<form><div class="section-head dialog-head"><h2 id="dialog-title">'+m(e)+"</h2>"+u("إغلاق","close","ghost small")+'</div><div class="form-grid">'+t+'</div><div class="error" role="alert"></div><div class="actions dialog-actions"><button class="btn" type="submit">'+m(i.done||"حفظ")+"</button>"+"</div>"+(n?'<details class="danger-zone"><summary>إدارة السجل</summary>'+u("حذف","record-delete","danger",n.id)+'</details>':"")+"</form>",L.setAttribute("aria-labelledby","dialog-title"),L.open||L.showModal(),L.querySelector("form").addEventListener("submit",async s=>{if(s.preventDefault(),i.closeOnly){L.close();return}let r=s.target,o=new FormData(r),d=r.querySelector("[type=submit]");if(d.disabled)return;d.disabled=!0,r.querySelector(".error").textContent="";const caption=d.textContent;d.textContent=i.closeOnly?caption:"جاري الحفظ…";d.setAttribute("aria-busy","true");try{if([...r.querySelectorAll("input[required]:is([type=text],[type=email])")].some(l=>!l.value.trim()))throw Error("كمّل الحقول المطلوبة.");await a(o,r),r.__saved=true,await V(undefined,r.quantityUndo)}catch(l){r.querySelector(".error").textContent=l.message}finally{d.disabled=!1;d.textContent=caption;d.removeAttribute("aria-busy")}})}let previousList;
function wt(){previousList=null;z="";oe();window.scrollTo(0,0)}
function zn(e){previousList={id:e,scroll:window.scrollY,query:C.querySelector(".directory-search input")?.value};z=e;oe();window.scrollTo(0,0)}
function backToList(){
 const origin=previousList?.id===z?previousList:null;
 wt();
 if(!origin)return;
 const search=C.querySelector('.directory-search input');
 if(search&&origin.query){search.value=origin.query;search.dispatchEvent(new Event('input'))}
 const entry=[...C.querySelectorAll('[data-action="family-open"],[data-action="campaign-open"]')].find(node=>node.dataset.key===origin.id);
 entry?.focus({preventScroll:true});
 window.scrollTo(0,origin.scroll);
}async function Fn(){let e=E(he),t=[...C.querySelectorAll(".attendance-card")].filter(i=>i.querySelector(".attendance-select").checked);if(!t.length){N("حدّد المتطوعين الأول.");return}if(!confirm("تسجيل الغياب لـ "+y(t.length)+" متطوع؟ هيتحدّث الحضور المسجّل للمحددين."))return;let a=f("attendance").filter(i=>i.data.day===e.id),n=t.map(i=>{let s=i.dataset.person,r=a.find(o=>o.data.volunteer===s);return{id:(r==null?void 0:r.id)||crypto.randomUUID(),revision:(r==null?void 0:r.revision)||0,data:{day:e.id,date:e.data.date,volunteer:s,status:"absent",notes:i.querySelector(".attendance-note").value.trim(),...(r==null?void 0:r.data.status)==="absent"&&r.data.waived?{waived:!0}:{}}}});await Zt(n),await V("تم تسجيل الغياب للمحددين.")}function Bn(e){let t=C.querySelector("#attendance-all"),a=[...C.querySelectorAll(".attendance-select")];e===t&&a.forEach(i=>i.checked=t.checked);let n=a.filter(i=>i.checked).length;t.checked=n===a.length,t.indeterminate=n>0&&n<a.length}document.body.addEventListener("click",async e=>{var s,r;let t=e.target.closest("button[data-action]");if(!t||t.disabled)return;let{action:a,key:n}=t.dataset,i=E(n);try{switch(a){case"search-open":{const [dest,id]=n.split("|");if(!tn().includes(dest))break;if(familyPage(dest)){if(E(id)?.kind!=="family")break;switchRegister(registerOf(E(id)));ee=registerOf(E(id))}else ee=dest;z=id;if(dest==="warehouse"){me="products";workspace.findStock(E(id)?.data.name||"")}oe();if(!["warehouse","families","monthly","bags","campaigns"].includes(dest)){const row=E(id);if(row)C.querySelector(".hero")?.insertAdjacentHTML("afterend",T("نتيجة البحث",I(row.data.name,[row.data.mobile,row.data.place,row.data.notes].filter(Boolean).join(" · "))))}break}case"family-section":{if(!familyPage(n)||!mayViewFamilies())break;switchRegister(n);ee=n}wt();break;case"nav":if(n!=="campaigns")eventFilters={};if(familyPage(n))switchRegister(n);ee=n,wt();break;case"logout":{resetFamilyFilters();workspace.findStock("");eventFilters={};window.dispatchEvent(new Event("qi-chat-exit"));pendingOpenView=null;try{sessionStorage.removeItem(openViewKey)}catch{}const prefix="family-draft-files:"+b.email+":";void Fe("readwrite",db=>{const cursor=db.openCursor();cursor.onsuccess=()=>{const row=cursor.result;if(!row)return;if(String(row.key).startsWith(prefix))row.delete();row.continue()};return cursor}).catch(()=>{});}familyResumeAccount="";L.close();try{await Vt()}finally{se=[],xe=[],b=null,z="",clearInterval(xt),pe()}break;case"refresh":
 if("serviceWorker" in navigator)navigator.serviceWorker.getRegistration().then(reg=>reg?.update()).catch(()=>{});
 clearFamilyFiles();await qa(),N("البيانات محدّثة.");break;case"forgot":Xa();break;case"back-login":pe();break;case"account":ba();break;case"change-password":On();break;case"copy-link":try{await navigator.clipboard.writeText(n),N("اتنسخت الرسالة. الصقها في واتساب.")}catch(o){(s=L.querySelector(".share-text"))==null||s.select(),N("حدّد اللينك وانسخه يدويًا.")}break;case"member-link":await Aa(n);break;case"drive-backfill":{t.disabled=!0;let o=0,d=0;try{for(let l=0;l<20;l++){let c=await Je("backfill");if((c==null?void 0:c.error)==="drive_not_configured")throw Error("ربط درايف لسه ما اكتملش.");if(o+=c.copied||0,d+=c.failed||0,N("اتنسخ "+y(o)+" مستند لحد دلوقتي\u2026"),!c.remaining||!c.copied)break}await V(d?"اتنسخ "+y(o)+" مستند، و"+y(d)+" ماتنسخوش. جرّب تاني بعد شوية.":o?"تم نسخ "+y(o)+" مستند لدرايف.":"كل المستندات متنسخة على درايف بالفعل.")}finally{t.disabled=!1}break}case"member-suspend":confirm("إيقاف دخول "+n+"؟ هيتقفل حسابه فورًا على كل الأجهزة، وصلاحياته تفضل محفوظة لو رجّعته.")&&(await ve("suspend",{email:n}),await V("تم إيقاف الدخول."));break;case"member-resume":await ve("resume",{email:n}),await V("تم تفعيل الدخول تاني.");break;case"close":L.close();break;case"archive-toggle":if(!R())break;Ne=!Ne;resetFamilyFilters();oe();window.scrollTo(0,0);break;case"family-documents":showFamilyDocs(i);break;
case"related-docs":showFamilyDocs(i,true);break;
case"related-family":if(familyPage(ee)&&familyPeers(E(z)).some(p=>p.id===n)){
 switchRegister(registerOf(i));ee=registerOf(i);Ne=!!i.data.archived;resetFamilyFilters();zn(n);
}break;
case"documents-reload":if(Ze()&&i?.kind==="family"&&i.id===z){forgetFamilyFiles(z);await Ua()}break;
case"family-files-retry":if(Ze()&&familyPage(ee)&&!z){clearFamilyFiles();refreshCurrentScreen()}break;
case"family-open":case"campaign-open":zn(n);break;case"review-age":if(n==="16"||n==="18"){reviewAge=Number(n);oe()}break;case"family-clear":resetFamilyFilters();et="name";oe();C.querySelector("#family-search")?.focus({preventScroll:true});break;case"family-move":openMove([n]);break;
case"family-move-picked":openMove([...familyPicked]);break;
case"family-move-to":t.disabled=true;await moveFamilies(n.split("|"),t.dataset.register);break;
case"family-pick-start":L.close();yt.classList.remove("visible");familyPicking=true;familyPicked.clear();if(n)familyPicked.add(n);refreshCurrentScreen();break;
case"family-pick-stop":stopPicking();refreshCurrentScreen();break;
case"family-pick":togglePicked(n);break;
case"family-found":{if(!familyPage(n))break;const words=at;switchRegister(n);ee=n;at=words;oe();window.scrollTo(0,0);break}
case"family-more":appendFamilies(t);break;case"family-back":case"campaign-back":eventFilters={};backToList();break;case"family-edit":if(le())openFamilyEditor(i);break;case"family-archive":{
 if(!R()||i?.kind!=="family")break;
 const archived=!i.data.archived;
 if(!archived&&duplicateFamily(allFamilies(),{...i.data,archived:false},i)){
   N("الأسرة ليها ملف نشط بالفعل. راجع الملف قبل الاسترجاع.");break;
 }
 const hasCopy=archived&&familyPeers(i).some(p=>!p.data.archived&&groupedFamilies.members.get(i.id)?.includes(p));
 const question=hasCopy?"أرشفة السجل ده بس؟ للأسرة سجل تاني هيفضل نشط.":archived?"أرشفة أسرة "+i.data.name+"؟ تقدر تسترجعها من الأسر المؤرشفة.":"استرجاع أسرة "+i.data.name+" للقائمة النشطة؟";
 if(!confirm(question))break;
 t.disabled=true;
 try{
   await P("family",{...i.data,archived},i);
   z="";familySection="families";Ne=!archived;
   await V(hasCopy?"تمت أرشفة السجل وفضل الملف التاني نشط.":archived?"تمت الأرشفة. تقدر تسترجع الأسرة من الأسر المؤرشفة.":"تم استرجاع الأسرة للقائمة النشطة.");
   if(archived&&!hasCopy)offerRestore(i.id,(i.revision||0)+1,b.email);
   window.scrollTo(0,0);
 }finally{t.disabled=false}
 break;
}case"family-delete":if(!R()||!i?.data.archived||i.kind!=="family")break;if(confirm("حذف الأسرة نهائيًا؟ هيتحذف ملفها والمساعدات والملاحظات المسجلة.")){if((await Ge(i.id)).length)throw Error("احذف مستندات الأسرة من قسم المستندات الأول، وبعدها احذف الملف.");await Yt(i),z="",await V("تم حذف الأسرة نهائيًا.")}break;case"child-add":L.querySelector("#entries").insertAdjacentHTML("beforeend",Ma());break;case"import-catalog":if(_("campaigns")){if(i?.kind==="campaign"){qn(i);queueMicrotask(()=>addCatalogProducts())}else addCatalogProducts()}break;case"person-view":personView(i);break;case"event-arrival":arrivalChoice(i);break;case"open-products":if(Ve()){L.close();ee="warehouse";me="products";wt();{const quick=C.querySelector("#quick-intake");if(quick){quick.closest("details").open=true;quick.elements.sentence.focus()}}}break;case"stock-in":case"stock-count-edit":if(_("warehouse")&&i?.kind==="warehouse")workspace.editQuantity(i,a==="stock-in");break;case"warehouse-edit":if(_("warehouse"))workspace.warehouseForm(i);break;case"warehouse-tab":me=n,oe();break;case"cash-add":ua(n);break;case"cash-edit":ua(i.data.type,i);break;case"attendance-day":ya();break;case"attendance-day-edit":ya(i);break;case"attendance-day-delete":confirm("حذف يوم التجمّع وكل سجلات الحضور فيه؟")&&(await Qt(i),await V("تم حذف اليوم."));break;case"target-pay":ga();break;case"target-pay-edit":ga(i);break;case"fine-pay":ga(null,"fine");break;case"fine-pay-edit":ga(i,"fine");break;case"fine-pay-delete":await deletePaymentPart(i,"fine");break;case"target-part-delete":await deletePaymentPart(i,"target");break;case"individual-target":individualTarget(i);break;case"receive-item":{const campaign=E(z);if(_("campaigns")&&campaign?.data.items.some(item=>item.id===n)){fa(campaign,"goods",null,n);L.querySelector('[name=quantity]')?.focus()}break}
case"task-add":dailyWork.task(i);break;
case"task-view":if(i?.data.task)D(i.data.name,I("تاريخ التسليم",i.data.due)+I("تفاصيل المهمة",i.data.notes||"—"),async()=>{},null,{closeOnly:true,done:"إغلاق"});break;
case"jump-target":ee="volunteers";openTarget();wt();break;
case"target-setting":Dn();break;case"fine-toggle":{let o=!i.data.waived,d=((r=E(i.data.volunteer))==null?void 0:r.data.name)||"المتطوع";if(!confirm(o?"إلغاء غرامة غياب "+d+" يوم "+i.data.date+"؟ (اعتذر)":"ترجيع غرامة غياب "+d+" يوم "+i.data.date+"؟"))break;let l={...i.data};o?l.waived=!0:delete l.waived,await P("attendance",l,i),await V(o?"اتلغت الغرامة.":"رجعت الغرامة.");break}case"mark-bulk-absent":t.disabled=!0;try{await Fn()}finally{t.disabled=!1}break;case"attendance-entry-delete":{let o=f("attendance").find(d=>d.data.day===he&&d.data.volunteer===n);o&&confirm("حذف الحضور والملاحظة للمتطوع في اليوم ده؟")&&(await ht(o),await V("تم حذف تسجيل الحضور."));break}case"mark-present":case"mark-pending":case"mark-absent":case"mark-note":await Mn(i,a==="mark-note"?"":a.slice(5),t.closest(".attendance-card"));break;case"followup-add":if(!le()&&(!i?.data.assignee||i.data.assignee!==f("volunteer").find(o=>o.data.email===b.email)?.id))break;D("تحديث جديد عن حال الأسرة",g("date","التاريخ",F(),"date",'required max="'+F()+'"')+ne("notes","إيه الجديد؟"),async o=>{let d=o.get("notes").trim();if(!d)throw Error("اكتب التحديث الأول.");let l=f("volunteer").find(c=>!c.nameOnly&&c.data.email===b.email);await P("followup",{family:n,notes:d,date:o.get("date")||F(),author:b.email,authorName:(l==null?void 0:l.data.name)||""})});L.querySelector("form").dataset.draftScope="followup:"+b.email+":"+n;break;case"family-print":await hn(i);break;case"print-close":Na();break;case"print-now":window.print();break;case"meeting-edit":vt(i,{},!0);break;case"push-enable":t.disabled=!0;try{await Kt(),N("تم تفعيل الإشعارات على الجهاز ده."),L.open&&ba()}finally{t.disabled=!1}break;case"remove-entry":confirm("حذف البند ده من الاستمارة؟")&&t.closest("fieldset").remove();break;case"issue-goods":case"return-goods":
 if(_("warehouse")&&te("campaigns"))issueDialog(n,a==="return-goods",{lookup:E,items:Re,save:P,box:L,dialog:D,stockQty:Ut,stockUnit:fe,num:y,clean:m,input:g});
 break;case"campaign-edit":if(_("campaigns"))qn(i);break;case"receipt-goods":if(_("campaigns"))fa(i,"goods");break;case"receipt-cash":case"receipt-expense":fa(i,a.slice(8));break;case"receipt-edit":fa(E(i.data.campaign),i.data.type,i);break;case"campaign-share":{let o=Re(i);vt(null,{name:i.data.name,notes:o.map(d=>d.name+" \u2014 وصل "+y(d.available)+" "+d.unit+"، في المخزن "+y(d.warehouse)+" "+d.unit+"، الناقص "+y(d.missing)+" "+d.unit).join(`
`)});break}case"donor-edit":En(i);break;case"volunteer-edit":Un(i);break;case"update-edit":vt(i);break;case"member-edit":In(xe.find(o=>o.email===n));break;case"demo-account":resetFamilyFilters();workspace.findStock("");eventFilters={};window.dispatchEvent(new Event("qi-chat-exit"));zt(n),z="",ee="volunteers",at="",Se="",Ne=!1,await it();break;case"demo-logo":D("اختيار لوجو للمعاينة",'<label class="full">صورة اللوجو على الجهاز<input name="logo" type="file" accept="image/png,image/jpeg,image/webp" required></label>',async o=>{let d=o.get("logo");if(!["image/png","image/jpeg","image/webp"].includes(d.type)||d.size>1e6)throw Error("اختار صورة PNG أو JPG أو WebP أقل من ١ ميجابايت.");let l=new FileReader,c=await new Promise((p,h)=>{l.onload=()=>p(l.result),l.onerror=h,l.readAsDataURL(d)});localStorage.setItem("qiyam-team-logo",c)});break;case"member-remove":confirm("حذف "+n+" من الفريق نهائيًا؟ هيتشال حسابه وصلاحياته. سجل المتطوع وحضوره يفضلوا.")&&(await ve("remove",{email:n}),await V("تم حذف العضو."));break;case"medical-edit":{let o=f("medical").find(d=>d.data.family===n);D("الحالة الصحية",g("person","الشخص المعني",o==null?void 0:o.data.person,"text",'required maxlength="180"')+ne("notes","الحالة والاحتياج الطبي",o==null?void 0:o.data.notes),async d=>P("medical",{...Z(d),family:n},o),o);break}case"aid-add":case"aid-edit":{if(!le())break;let o=a==="aid-edit"?i.data:{};D("تسجيل مساعدة",g("name","نوع المساعدة",o.name,"text",'required maxlength="180"')+g("date","التاريخ",o.date||F(),"date","required")+ne("notes","ملاحظات",o.notes),async d=>P("aid",{...Z(d),family:o.family||n},a==="aid-edit"?i:null),a==="aid-edit"?i:null);L.querySelector("form").dataset.draftScope="aid:"+b.email+":"+(o.family||n)+":"+(a==="aid-edit"?n:"new");break}case"document-add":if(Qe()&&E(z)?.kind==="family")fn(n);break;case"document-open":await An(n);break;case"document-delete":Qe()&&E(z)?.kind==="family"&&confirm("حذف المستند نهائيًا؟")&&(await na(z,n),await Ua(),N("تم حذف المستند."));break;case"record-delete":if(confirm("حذف السجل نهائيًا؟")){if(i.kind==="warehouse"&&i.data.issues?.length)throw Error("الصنف له صرف مسجل. راجع الإرجاع أولًا.");if(i.kind==="warehouse"&&f("campaign").some(o=>o.data.items.some(d=>d.catalog===i.id)))throw Error("الصنف مرتبط بفعالية. شيل الربط قبل الحذف.");if(i.kind==="campaign"&&Re(i).some(item=>item.issued>0))throw Error("في كميات منصرفة للفعالية. راجع الإرجاع قبل الحذف.");if(i.kind==="campaign"&&[...ot(i.id),...Mt()].some(o=>o.data.campaign===i.id))throw Error("الفعالية فيها حركات مسجلة. احذف الحركات أو فك ارتباطها الأول.");if(i.kind==="volunteer"&&allFamilies().some(o=>o.data.assignee===i.id))throw Error("المتطوع مسؤول متابعة لأسرة. غيّر المسؤول الأول.");if(i.kind==="region"&&se.some(o=>o.kind==="family"&&o.data.region===i.id||o.kind==="region"&&o.data.parent===i.id))throw Error("المنطقة مرتبطة بأسرة أو بمنطقة فرعية. غيّر الربط الأول.");await ht(i),await V("تم الحذف.")}break}}catch(o){N(o.message)}});document.body.addEventListener("input",e=>{if(e.target.id==="family-search"){familyLimit=familyBatch;at=e.target.value;const list=C.querySelector("#family-list");cancelAnimationFrame(familySearchFrame);familySearchFrame=requestAnimationFrame(()=>{if(list?.isConnected)list.innerHTML=we()})}});document.body.addEventListener("change",e=>{if(e.target.name==="personSort"){workspace.changePersonSort(e.target.value);refreshCurrentScreen();return}if(["family-filter","need-filter","trousseau-filter","family-sort"].includes(e.target.id))familyLimit=familyBatch;e.target.id==="family-filter"&&(Se=e.target.value,C.querySelector("#family-list").innerHTML=we()),e.target.id==="need-filter"&&(Le=e.target.value,C.querySelector("#family-list").innerHTML=we()),e.target.id==="trousseau-filter"&&(Xe=e.target.value,C.querySelector("#family-list").innerHTML=we()),e.target.id==="family-sort"&&(et=e.target.value,C.querySelector("#family-list").innerHTML=we()),(e.target.id==="period"||e.target.id==="period-board")&&(Ue=e.target.value,oe()),e.target.id==="attendance-date"&&(he=e.target.value,oe()),e.target.matches("#attendance-all,.attendance-select")&&Bn(e.target),["packUnit","contentUnit"].includes(e.target.name)&&e.target.closest("dialog")&&workspace.syncWarehouse(e.target.closest("form"))});document.addEventListener("visibilitychange",async()=>{document.hidden||!b||(await mt(),qe!=="live"&&await _a(),Ce())});document.addEventListener("close",()=>{tt&&Ce()},true);document.addEventListener("focusout",()=>{tt&&setTimeout(()=>{xa()||Ce()},300)});"serviceWorker"in navigator&&/^https?:$/.test(location.protocol)&&navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).catch(()=>{});da.activity="سجل النشاط";Va.activity=Va.updates;Ka.activity=Ka.updates;da.bags="الشنطة الصغيرة";Ka.bags="rose";Va.bags=registers.bags.icon;da.monthly="كشف الشهريات";Ka.monthly="leaf";Va.monthly="M5 5h14v16H5z M9 3v4 M15 3v4 M5 10h14 M8 14h8 M8 17h5";da.home="الرئيسية";Va.home=Va.families;Ka.home=Ka.families;
const dailyWork=teamWork({records:f,byId:E,can:_,ownEmail:()=>b.email,targets:()=>ue,dialog:D,button:u,select:M,input:g,notes:ne,clean:m,line:I,panel:T,num:y,money:Y,date:F,save:P,stockQty:Ut,unit:fe,eventStock:Re});
const openAssistant=installAssistant({canPay:()=>_("money"),savePayment,date:F,refresh:async()=>{await nt();oe()},box:L,records:f,pages:tn,viewer:()=>b,targets:()=>ue,canMoney:Te,canProducts:Ve,editFamily:le,attendance:bt,eventStock:Re,stockCaption:La,moneyRows:Mt,balance:wn,money:Y,num:y});
const workspace=workspaceFeatures({dailyWork,eventStock:Re,openAssistant,refreshStock:async()=>{await nt();oe()},notify:N,named:B,records:f,num:y,stockQuantity:Ut,stockUnit:fe,line:I,clean:m,stockCaption:La,actions:U,button:u,deleteButton:K,moneyValue:Y,byId:E,select:M,input:g,asObject:Z,dialog:D,units:pa,box:L,saveRecord:P,panel:T,visiblePages:tn,canProducts:Ve,canMoney:Te,admin:R,sideLabels:da,hero:X,empty:ce,stat:ae,cash:wn,moneyRows:Mt,getViewer:()=>b,getMembers:()=>xe,editStock:()=>_("warehouse"),editMeeting:()=>_("updates"),targets:()=>ue,personTarget:id=>ue.find(x=>x.volunteer===id)?.target??500});

function qiyamKids(n){n=Number(n)||0;return n===0?"مفيش أطفال":n===1?"طفل واحد":n===2?"طفلين":y(n)+(n<=10?" أطفال":" طفل")}
function qiyamDemoAvatars(){try{return JSON.parse(localStorage.getItem("qiyam-demo-avatars")||"{}")}catch{return{}}}
window.qiyamAvatarUrl=p=>!p?"":String(p).startsWith("data:")?p:(A&&A.url?A.url.replace(/\/$/,"")+"/storage/v1/object/public/avatars/"+p:"");
function qiyamMeFace(name){const me=f("volunteer").find(x=>x.data.email===(b&&b.email)),p=window.qiyamMyAvatar||(v?qiyamDemoAvatars()[b&&b.email]:"")||(me&&window.qiyamAvatars&&window.qiyamAvatars.get(me.id))||"";return p?'<img src="'+m(window.qiyamAvatarUrl(p))+'" alt="" width="40" height="40" decoding="async">':m([...String(name||"؟")][0]||"؟")}
window.qiyamApp={request:(p,o)=>S(p,o),demo:v,config:A,viewer:()=>b,session:()=>w,notify:t=>N(t),records:f,byId:id=>E(id),render:()=>oe(),face:(id,name)=>qiyamFace(id,name),clean:x=>m(x),demoAvatars:qiyamDemoAvatars,pages:()=>tn(),can:k=>_(k),canFamilies:()=>le(),canProducts:()=>Ve(),eventGaps:c=>{try{return Re(c).filter(i=>i.missing>0).length}catch{return 0}},save:(k,d,r)=>P(k,d,r),refresh:async()=>{await nt();oe()}};
let qiyamChatLoad=null;function qiyamChatBoot(){if(!b||!(v||A&&A.url))return;const go=()=>{qiyamChatLoad||(qiyamChatLoad=import("./team-chat.js").then(x=>x.installChat(window.qiyamApp)).catch(e=>{qiyamChatLoad=null;console.error(e)}));qiyamChatLoad.then(()=>window.qiyamChatMount&&window.qiyamChatMount())};ee==="chat"?go():("requestIdleCallback"in window?requestIdleCallback(go,{timeout:4e3}):setTimeout(go,1500))}
nn();
