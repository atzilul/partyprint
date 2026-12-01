import {clientKey} from '#partyprint-runtime';
import {bindings} from '@/lib/order-store';
import {readLimitedJson} from '@/lib/order-security';
import {eventsLead,eventsLeadLines,type EventsLead} from '@/lib/events-leads';
import {sendEventsLeadMail} from '@/lib/order-mail';

/**
 * A request from the company-events landing page (/events). It is saved as an open ticket in
 * the admin panel (tickets screen) and the managers get an email, the same way messages from
 * the contact page are handled. Nothing is sent to the visitor; their WhatsApp opens in the
 * browser with the same details.
 *
 * The browser sends one id per request. Sending it again with the same details (a retry or a
 * double click) changes nothing; with changed details (the visitor went back and fixed
 * something) the ticket is updated and the managers get the update.
 */
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'};
const fail=(error:string,status=400)=>Response.json({error},{status,headers});
const ID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const AUTHOR='דף החברות';
const SOURCE='\n\nנשלח מדף החברות באתר (/events). הלקוח/ה קיבל/ה את אותם פרטים מוכנים לשליחה בוואטסאפ.';
const title=(lead:EventsLead)=>'דף החברות · '+lead.company+' · '+lead.name;
const description=(lead:EventsLead)=>eventsLeadLines(lead).join('\n')+SOURCE;

export async function POST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return fail('הבקשה אינה מורשית.',403);
 if(!request.headers.get('content-type')?.startsWith('application/json'))return fail('פורמט הבקשה אינו תקין.',415);
 try{
  const raw=await readLimitedJson(request,8000);
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return fail('בדקו את הפרטים ונסו שוב.');
  const value=raw as Record<string,unknown>;
  // A field people never see; only an automatic sender fills it.
  if(value.website)return fail('בדקו את הפרטים ונסו שוב.');
  const id=typeof value.id==='string'?value.id.toLowerCase():'';
  if(!ID.test(id))return fail('בדקו את הפרטים ונסו שוב.');
  let lead:EventsLead;
  try{lead=eventsLead(value);}catch{return fail('בדקו את הפרטים ונסו שוב.');}
  const {DB}=bindings();
  if(!DB)return fail('שמירת פניות אינה זמינה כרגע. אפשר לשלוח את ההודעה בוואטסאפ.',503);

  const existing=await DB.prepare("SELECT description FROM tickets WHERE id=? AND created_by_email='website' AND created_by_name=?").bind(id,AUTHOR).first<{description:string}>();
  // The same request again (a retry or a double click): already saved, nothing to update or send.
  if(existing&&existing.description===description(lead))return Response.json({reference:id.slice(0,8).toUpperCase(),saved:true,emailSent:null},{status:200,headers});

  const now=Date.now(),hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(clientKey(request)));
  const key='events:'+Math.floor(now/3600000)+':'+Array.from(new Uint8Array(hash)).map(byte=>byte.toString(16).padStart(2,'0')).join('');
  const count=await DB.prepare('INSERT INTO form_rate_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count<8 RETURNING count').bind(key,now+7200000).first();
  if(!count)return fail('נשלחו יותר מדי פניות. נסו שוב מאוחר יותר או שלחו את ההודעה בוואטסאפ.',429);

  const at=new Date(now).toISOString();
  if(existing){
   await DB.prepare("UPDATE tickets SET title=?,description=?,customer_name=?,updated_at=?,version=version+1 WHERE id=? AND created_by_email='website' AND created_by_name=?")
    .bind(title(lead),description(lead),lead.name,at,id,AUTHOR).run();
  }else{
   await DB.prepare("INSERT INTO tickets (id,title,description,status,priority,customer_name,customer_email,order_id,assignee_email,assignee_name,created_by_email,created_by_name,due_at,created_at,updated_at,version) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)")
    .bind(id,title(lead),description(lead),'open','high',lead.name,'',null,null,null,'website',AUTHOR,at.slice(0,10),at,at).run();
  }
  // The request is saved either way; the email is how the studio hears about it quickly.
  let emailSent=false;
  try{emailSent=(await sendEventsLeadMail(bindings(),{id,createdAt:at,updated:!!existing,...lead})).accepted;}catch{console.error('Events lead notification unavailable');}
  return Response.json({reference:id.slice(0,8).toUpperCase(),saved:true,emailSent},{status:existing?200:201,headers});
 }catch{
  return fail('לא הצלחנו לשמור את הפנייה. אפשר לשלוח את ההודעה בוואטסאפ.',503);
 }
}
