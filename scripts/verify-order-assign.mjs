// Orders typed in by a manager and handing an order to a team member, against the real routes,
// SQLite migrations and mail templates. The mail provider is a stub: no real mail is sent.
import ts from 'typescript';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');const cache=new Map();const dataUrl=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
function resolve(file){if(cache.has(file))return cache.get(file);let code=file.endsWith('.json')?'export default '+fs.readFileSync(file,'utf8'):ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;code=code.replace(/from ["']([^"']+)["']/g,(m,s)=>{if(s==='#partyprint-runtime')return 'from '+JSON.stringify(dataUrl("export const runtimeKind='cloudflare';export const env=globalThis.testEnv;export function clientKey(){return 'anonymous'}export function publicOrigin(){return 'https://studio.example'}"));if(s==='@/app/chatgpt-auth')return 'from '+JSON.stringify(dataUrl('export async function getChatGPTUser(){return globalThis.testUser}'));const p=s.startsWith('@/')?path.join(root,s.slice(2)):path.resolve(path.dirname(file),s);return 'from '+JSON.stringify(resolve(path.extname(p)?p:p+'.ts'))});const u=dataUrl(code);cache.set(file,u);return u}
const sql=new DatabaseSync(':memory:');for(const file of fs.readdirSync(root+'/drizzle').filter(x=>x.endsWith('.sql')))sql.exec(fs.readFileSync(root+'/drizzle/'+file,'utf8'));
const db={prepare(query){let vals=[];return{bind(...args){vals=args;return this},async first(){return sql.prepare(query).get(...vals)||null},async all(){return{results:sql.prepare(query).all(...vals)}},async run(){return sql.prepare(query).run(...vals)}}}};
const objects=new Map();const bucket={async put(k,v){objects.set(k,v)},async get(k){return objects.has(k)?{}:null},async delete(k){objects.delete(k)},async head(k){return objects.has(k)?{size:1}:null},async list(){return{objects:[],truncated:false}}};
globalThis.testEnv={DB:db,BUCKET:bucket,RESEND_API_KEY:'test-key',MAIL_FROM:'PARTYPRINT <orders@studio.example>'};
process.env.PARTYPRINT_ADMIN_EMAIL='owner@example.com';
const OWNER={userId:'owner',email:'owner@example.com',fullName:'Owner Name'},MANAGER={userId:'m',email:'manager@example.com',fullName:'Dana Manager'},DESIGNER={userId:'d',email:'design@example.com'};
const load=f=>import(resolve(root+'/'+f));
const manual=await load('app/api/admin/orders/manual/route.ts'),assign=await load('app/api/admin/orders/[id]/assign/route.ts'),assignees=await load('app/api/admin/orders/assignees/route.ts'),listing=await load('app/api/admin/orders/route.ts'),workflow=await load('app/api/admin/orders/[id]/workflow/route.ts'),workspace=await load('app/api/admin/workspace/route.ts'),store=await load('lib/order-store.ts'),handling=await load('lib/order-handling.ts'),catalog=await load('lib/catalog.ts'),summary=await load('lib/order-summary.ts');
const base='https://example.test';const get=p=>new Request(base+p);const post=(p,body,origin=base)=>new Request(base+p,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
const sent=[];const realFetch=globalThis.fetch;let provider=()=>Response.json({id:'mail_'+(sent.length+1)});
globalThis.fetch=async(url,options)=>{assert.equal(String(url),'https://api.resend.com/emails');sent.push({...JSON.parse(options.body),key:options.headers['Idempotency-Key']});return provider()};
try{
 // The team: the owner, one manager, one designer.
 sql.prepare("INSERT INTO studio_settings (key,version,data) VALUES ('team',1,?)").run(JSON.stringify({ownerProfile:{name:'רון'},members:[{email:'design@example.com',name:'Design Person',role:'designer',addedAt:'2026-01-01',passwordHash:'SECRET_HASH'},{email:'manager@example.com',name:'Dana',role:'manager',addedAt:'2026-01-01',passwordHash:'SECRET_HASH'}],history:[]}));

 // 3XL is a size like any other.
 assert.deepEqual([...catalog.SIZES],['S','M','L','XL','2XL','3XL']);
 assert(catalog.validateShirts([{size:'3XL',color:'black'}],1));assert(!catalog.validateShirts([{size:'4XL',color:'black'}],1));

 const order={channel:'phone',name:' דנה לוי ',phone:'050-1234567',email:'',mode:'order',package:4,quantity:7,designMode:'shared',eventDate:'2027-03-01',brief:'יום הולדת 40',notes:'סגרנו בטלפון',assignee:''};
 // Only signed-in managers, only from the panel itself.
 globalThis.testUser=null;assert.equal((await manual.POST(post('/api/admin/orders/manual',order))).status,403);
 globalThis.testUser=DESIGNER;assert.equal((await manual.POST(post('/api/admin/orders/manual',order))).status,403);assert.equal((await assignees.GET()).status,403);
 globalThis.testUser=OWNER;assert.equal((await manual.POST(post('/api/admin/orders/manual',order,'https://attacker.test'))).status,403);
 for(const bad of [{name:''},{phone:'12'},{email:'not-mail'},{channel:'fax'},{mode:'gift'},{quantity:0},{quantity:101},{package:99},{eventDate:'2027-02-30'},{assignee:'stranger@example.com'},{brief:5}])assert.equal((await manual.POST(post('/api/admin/orders/manual',{...order,...bad}))).status,400,JSON.stringify(bad));
 assert.equal(sql.prepare('SELECT count(*) AS n FROM orders').get().n,0);

 // The member list: owner and managers first, and nothing but address, name and role.
 const members=(await (await assignees.GET()).json()).members;
 assert.equal(members[0].name,'רון');assert.deepEqual(members.map(m=>m.email+':'+m.role),['owner@example.com:owner','manager@example.com:manager','design@example.com:designer']);
 assert(!JSON.stringify(members).includes('SECRET_HASH'));assert(!JSON.stringify(await (await workflow.GET()).json()).includes('SECRET_HASH'));

 // A phone order without an assignee: saved like a site order, managers are told, the customer is not.
 let response=await manual.POST(post('/api/admin/orders/manual',order));assert.equal(response.status,201);let result=await response.json();
 let saved=await store.getOrder(result.order.id);
 assert.equal(saved.name,'דנה לוי');assert.equal(saved.source,'manual-phone');assert.equal(saved.status,'received');assert.equal(saved.mode,'order');assert.equal(saved.quantity,7);assert.equal(saved.shirtDetailsStatus,'pending');assert.deepEqual(saved.shirts,[]);assert.equal(saved.notes,'סגרנו בטלפון');assert.equal(saved.eventDate,'2027-03-01');
 assert(saved.price>0);assert.equal(saved.price,saved.subtotal);assert.equal(saved.priceStatus,'advertised');assert.equal(saved.customerEmailStatus,'not_requested');assert.equal(saved.emailStatus,'accepted');assert.equal(saved.assignee||'',''); assert.equal(result.mail,null);
 assert(saved.history.some(h=>h.action==='ההזמנה הוזנה ידנית · טלפון'&&h.actor==='owner@example.com'));
 assert.equal(sent.length,1);assert.deepEqual(sent[0].to,['owner@example.com','manager@example.com']);assert(sent[0].html.includes('הוזנה ידנית · טלפון'));
 assert.equal(handling.sourceLabel(saved.source),'הוזנה ידנית · טלפון');assert.equal(handling.sourceLabel('instagram'),'instagram');assert.equal(handling.sourceLabel(''),'לא תועד');assert.equal(handling.sourceLabel('manual-fax'),'manual-fax');
 assert(summary.orderSummary(saved).includes('מקור: הוזנה ידנית · טלפון'));
 const id=saved.id,ctx={params:Promise.resolve({id})};

 // Handing it to the manager: saved, in the history, and one mail to that person only.
 sent.length=0;
 assert.equal((await assign.POST(post('/assign',{assignee:'manager@example.com',version:saved.version},'https://attacker.test'),ctx)).status,403);
 assert.equal((await assign.POST(post('/assign',{assignee:'stranger@example.com',version:saved.version}),ctx)).status,400);
 assert.equal((await assign.POST(post('/assign',{assignee:'manager@example.com',version:saved.version-1}),ctx)).status,409);
 assert.equal((await assign.POST(post('/assign',{assignee:'manager@example.com',version:saved.version}),{params:Promise.resolve({id:'missing'})})).status,404);
 assert.equal(sent.length,0);
 response=await assign.POST(post('/assign',{assignee:' Manager@Example.com ',version:saved.version}),ctx);assert.equal(response.status,200);result=await response.json();
 assert.deepEqual(result.mail,{sent:true,message:result.mail.message});assert.equal(result.order.assignee,'manager@example.com');assert.equal(result.order.version,saved.version+1);
 saved=await store.getOrder(id);assert.equal(saved.assignee,'manager@example.com');assert.equal(saved.history.at(-1).action,'ההזמנה שויכה לטיפול של Dana');
 assert.equal(sent.length,1);assert.deepEqual(sent[0].to,['manager@example.com']);assert(sent[0].subject.includes('הזמנה שויכה אליך'));assert(sent[0].subject.includes('דנה לוי'));
 assert(sent[0].html.includes('<html lang="he" dir="rtl" data-partyprint-email="v1">'));assert(sent[0].html.includes('דנה לוי'));assert(sent[0].html.includes('רון'));assert(!sent[0].html.includes('Owner Name'));assert(sent[0].html.includes('https://studio.example/admin?order='+id));assert.equal(sent[0].key,'partyprint/assign/'+id+'/'+saved.version);
 // Choosing the same person again changes nothing and sends nothing.
 response=await assign.POST(post('/assign',{assignee:'manager@example.com',version:saved.version}),ctx);assert.equal((await response.json()).unchanged,true);assert.equal(sent.length,1);assert.equal((await store.getOrder(id)).version,saved.version);

 // The filter: by person, "mine" for the signed-in person, and unassigned.
 const count=async query=>(await (await listing.GET(get('/api/admin/orders?'+query))).json()).total;
 assert.equal(await count('assignee=manager@example.com'),1);assert.equal(await count('assignee=none'),0);assert.equal(await count('assignee=me'),0);assert.equal(await count(''),1);
 globalThis.testUser=MANAGER;assert.equal(await count('assignee=me'),1);

 // Passing it on at a later stage, to a designer: the mail has no customer details and the job shows in their workspace.
 sent.length=0;sql.prepare("UPDATE orders SET status='designing',data=json_set(data,'$.status','designing') WHERE id=?").run(id);
 saved=await store.getOrder(id);response=await assign.POST(post('/assign',{assignee:'design@example.com',version:saved.version}),ctx);assert.equal(response.status,200);
 assert.equal(sent.length,1);assert.deepEqual(sent[0].to,['design@example.com']);assert(!sent[0].html.includes('דנה לוי'));assert(!sent[0].subject.includes('דנה לוי'));assert(!sent[0].html.includes('admin?order='));assert(sent[0].html.includes('Dana')&&!sent[0].html.includes('Dana Manager'));
 globalThis.testUser=DESIGNER;const jobs=await (await workspace.GET(get('/api/admin/workspace'))).json();assert.equal(jobs.orders.length,1);assert.equal(jobs.orders[0].id,id);

 // Taking it yourself needs no mail; a refused mail does not undo the assignment; removing the assignee is quiet.
 globalThis.testUser=MANAGER;sent.length=0;saved=await store.getOrder(id);
 result=await (await assign.POST(post('/assign',{assignee:'manager@example.com',version:saved.version}),ctx)).json();assert.deepEqual(result.mail,{sent:false,self:true});assert.equal(sent.length,0);
 provider=()=>Response.json({name:'validation_error',message:'The example.com domain is not verified.'},{status:403});
 saved=await store.getOrder(id);result=await (await assign.POST(post('/assign',{assignee:'owner@example.com',version:saved.version}),ctx)).json();
 assert.equal(result.mail.sent,false);assert(result.mail.message.includes('Resend'));assert(!result.mail.message.includes('example.com'));assert.equal((await store.getOrder(id)).assignee,'owner@example.com');
 provider=()=>Response.json({id:'mail_ok'});sent.length=0;saved=await store.getOrder(id);
 result=await (await assign.POST(post('/assign',{assignee:'',version:saved.version}),ctx)).json();assert.equal(result.mail,null);assert.equal(result.order.assignee,'');assert.equal(sent.length,0);assert.equal((await store.getOrder(id)).history.at(-1).action,'שיוך ההזמנה הוסר');
 assert.equal(await count('assignee=none'),1);

 // The task form no longer carries the assignee: saving a task keeps whoever handles the order.
 saved=await store.getOrder(id);await assign.POST(post('/assign',{assignee:'design@example.com',version:saved.version}),ctx);saved=await store.getOrder(id);
 assert.equal((await workflow.POST(post('/workflow',{version:saved.version,task:'גרסה ראשונה',taskDue:'',taskDone:false,printSpecs:[],printNote:''}),ctx)).status,200);
 saved=await store.getOrder(id);assert.equal(saved.assignee,'design@example.com');assert.equal(saved.task,'גרסה ראשונה');

 // A WhatsApp consultation, assigned on entry: the assignee is mailed once, after the managers' notice.
 globalThis.testUser=OWNER;sent.length=0;
 response=await manual.POST(post('/api/admin/orders/manual',{...order,channel:'whatsapp',mode:'lead',package:3,quantity:12,designMode:'individual',email:'client@example.org',assignee:'manager@example.com'}));assert.equal(response.status,201);result=await response.json();
 assert.equal(result.order.source,'manual-whatsapp');assert.equal(result.order.assignee,'manager@example.com');assert.equal(result.order.designMode,'individual');assert.equal(result.mail.sent,true);assert.equal(result.order.customerEmailStatus,'not_requested');
 assert.equal(sent.length,2);assert(!sent.some(m=>m.to.includes('client@example.org')));assert.deepEqual(sent[1].to,['manager@example.com']);
 assert.equal(sql.prepare('SELECT count(*) AS n FROM orders').get().n,2);

 // Without a mail provider the order and the assignment are still saved, and the reason is reported.
 globalThis.testEnv.RESEND_API_KEY='';sent.length=0;
 response=await manual.POST(post('/api/admin/orders/manual',{...order,channel:'other',assignee:'manager@example.com'}));assert.equal(response.status,201);result=await response.json();
 assert.equal(result.order.emailStatus,'not_configured');assert.equal(result.order.assignee,'manager@example.com');assert.equal(result.mail.sent,false);assert(result.mail.message.includes('RESEND_API_KEY'));assert.equal(sent.length,0);
 console.log('PASS: 3XL; manual orders (access, validation, pricing, source, managers notice, no customer mail); assignment (access, validation, conflict, history, one mail per assignment, limited mail for designers, self-assignment, failed mail, removal, list filter, task form keeps the assignee). No real mail sent.');
}finally{globalThis.fetch=realFetch}
