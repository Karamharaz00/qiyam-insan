const allowed = "https://karamharaz00.github.io";
const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": allowed,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers });

const text = { type: "STRING" };
const schema = {
  type: "OBJECT",
  properties: {
    isForm: { type: "BOOLEAN" },
    name: text, relation: text, nationalId: text, mobile: text, address: text, region: text,
    familySize: text, years: text, registered: text,
    house: text,
    rent: text,
    marital: text,
    job: text, income: text,
    disability: text,
    disabilityDetails: text,
    priority: text,
    trousseau: text,
    trousseauDetails: text, needs: text, notes: text,
    children: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: text, birthday: text,
          gender: text,
          school: text, health: text, notes: text,
          uncertain: { type: "ARRAY", items: text },
        },
        required: ["name", "birthday", "gender", "school", "health", "notes", "uncertain"],
      },
    },
    uncertain: { type: "ARRAY", items: text },
  },
  required: ["isForm", "name", "relation", "nationalId", "mobile", "address", "region", "familySize", "years", "registered", "house", "rent",
    "marital", "job", "income", "disability", "disabilityDetails", "priority", "trousseau", "trousseauDetails", "needs", "notes", "children", "uncertain"],
};

const instructions = `أنت بتقرا صورة استمارة ورقية عربية اسمها «استمارة بيانات أسرة» من فريق قيم إنسان، متعبية بخط الإيد.
الاستمارة فيها: رقم الاستمارة، تاريخ التسجيل، مسؤول المتابعة؛ بيانات الأسرة (اسم الأم / ولي الأمر، صلة القرابة، الرقم القومي، رقم الموبايل، العنوان بالتفصيل، المنطقة، عدد أفراد الأسرة، عدد الأطفال، مدة الاستمرار، نوع السكن بمربعات: إيجار/ملك/استضافة/أخرى، الإيجار الشهري)؛
الحالة المعيشية والصحية (الحالة الاجتماعية بمربعات: متزوجة/أرملة/مطلقة/مهجورة/أخرى، عمل ولي الأمر، مصدر الدخل ومقداره، هل توجد إعاقة أو مرض مزمن: لا/نعم، الفرد ونوع الحالة، درجة الاحتياج بمربعات: أولوية قصوى/عالية/متوسطة/أقل، شوار بنت: لا/نعم محتاجة/اتجهز، التفاصيل، احتياجات أو ظروف خاصة)؛
جدول الأطفال (م، اسم الطفل، تاريخ الميلاد، السن، النوع ذكر/أنثى، المدرسة / السنة الدراسية، الحالة الصحية، ملاحظات)؛ المستندات المرفقة؛ ملاحظات المتابعة.

القواعد:
- انسخ المكتوب بالظبط زي ما هو بالحروف. ممنوع تخمّن أو تصحّح أو تكمّل كلمة مش واضحة. لو خانة فاضية سيبها "".
- لو حاجة مكتوبة بس مش واضحة أو مش متأكد منها 100%: اكتب أقرب قراءة ليها وحط اسم الخانة في uncertain. (للأطفال حط اسم الخانة في uncertain بتاع الطفل نفسه).
- الأرقام كلها (الرقم القومي، الموبايل، الإيجار، العدد، السنين) اكتبها بالأرقام الإنجليزي 0-9 من غير مسافات ولا شرط. الرقم القومي المصري 14 رقم والموبايل 11 رقم يبدأ بـ 01؛ لو العدد مختلف حط الخانة في uncertain.
- التواريخ (registered وbirthday) حوّلها لـ YYYY-MM-DD. التاريخ المكتوب عادة يوم/شهر/سنة. لو التاريخ مش كامل أو مش واضح سيبه "" وحطه في uncertain.
- المربعات: اختار القيمة اللي عليها علامة ✓ أو X أو متشخبطة بس. لو مفيش ولا مربع متعلم سيبها "". درجة الاحتياج: أولوية قصوى=4، عالية=3، متوسطة=2، أقل=1. شوار: لا=no، نعم محتاجة=yes، اتجهز=done. الإعاقة: لا=no، نعم=yes.
- years = الرقم بس من «مدة الاستمرار». region = اسم المنطقة زي ما هو مكتوب.
- notes = ملاحظات المتابعة. needs = احتياجات أو ظروف خاصة.
- الأطفال: صف لكل طفل مكتوب اسمه بس، بنفس ترتيب الجدول، وتجاهل الصفوف الفاضية.
- لو الصورة مش استمارة بيانات أسرة أصلًا خلي isForm=false وسيب الباقي فاضي.`;


const unavailable = new Map<string,number>();
function models(): string[]{
 const configured=Deno.env.get('GEMINI_FORM_MODEL')||'';
 return [...new Set([configured,'gemini-flash-latest','gemini-flash-lite-latest','gemini-3.5-flash-lite'].filter(m=>/^gemini-[a-z0-9.-]+$/.test(m)))];
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return reply({ error: "method" }, 405);
  try {
    const auth = req.headers.get("Authorization") || "";
    const base = Deno.env.get("SUPABASE_URL") || "", anon = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const asUser = { Authorization: auth, apikey: anon };
    const user = await fetch(base + "/auth/v1/user", { headers: asUser });
    if (!user.ok) return reply({ error: "auth" }, 401);
    const { email } = await user.json();
    if (!email) return reply({ error: "auth" }, 401);
    const found = await fetch(base + "/rest/v1/members?select=role,active,perms&email=eq." + encodeURIComponent(String(email).toLowerCase()), { headers: asUser });
    const [member] = found.ok ? await found.json() : [];
    if (!member || member.active === false || member.role === "none") return reply({ error: "forbidden" }, 403);
    if (member.role !== "admin" && member.perms?.families !== "edit") return reply({ error: "forbidden" }, 403);


    // Only provision this dedicated secret from a Google Cloud project with active billing.
    const key=Deno.env.get('GEMINI_FORM_API_KEY')||'';
    const body=await req.json().catch(()=>({}));
    if(body.capabilities===true)return reply({provider:'Google Gemini',enabled:Boolean(key)});
    if(body.consent!=='gemini-photo-v1')return reply({error:'consent'},400);
    if(!key)return reply({error:'not_configured'});
    const {image,mime}=body;
    if(typeof image!=='string'||!image||image.length>7000000||!['image/png','image/jpeg','image/webp'].includes(mime)||!/^[A-Za-z0-9+/=]+$/.test(image))return reply({error:'input'},400);
    const deadline=AbortSignal.timeout(48000);
    const payload=JSON.stringify({systemInstruction:{parts:[{text:instructions}]},contents:[{role:'user',parts:[{inlineData:{mimeType:mime,data:image}},{text:'اقرأ الاستمارة.'}]}],generationConfig:{temperature:0,responseMimeType:'application/json',responseSchema:schema}});
    let last='model';
    for(const model of models().filter(m=>(unavailable.get(m)||0)<Date.now())){
      for(let attempt=0;attempt<2;attempt++){
        if(deadline.aborted)return reply({error:'temporary'});
        const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:payload,signal:deadline});
        if(response.status===404){unavailable.set(model,Date.now()+3600000);last='model';break}
        if(response.status===401||response.status===403)return reply({error:'configuration'});
        if(response.status===429)return reply({error:'quota'});
        if(response.status>=500){last='busy';if(attempt===0)await new Promise(r=>setTimeout(r,900));continue}
        if(!response.ok)return reply({error:'provider'});
        const result=await response.json();
        const raw=(result?.candidates?.[0]?.content?.parts||[]).filter((p:{thought?:boolean})=>!p.thought).map((p:{text?:string})=>p.text||'').join('').trim();
        try{
          const data=JSON.parse(raw);
          if(typeof data?.isForm!=='boolean'||!Array.isArray(data.children)||!Array.isArray(data.uncertain))return reply({error:'unreadable'});
          return reply({ok:true,data});
        }catch{return reply({error:'unreadable'})}
      }
      if(last==='busy')return reply({error:last});
    }
    return reply({error:last});
  }catch{return reply({error:'temporary'})}
});
