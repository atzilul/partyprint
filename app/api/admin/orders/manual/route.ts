import {guard,PRIVATE_HEADERS,adminError} from '@/lib/admin-auth';
import {validPhone,validCalendarDate} from '@/lib/contact-validation';
import {packs,designModeFor,packageLabel} from '@/lib/catalog';
import {mailConfiguration} from '@/lib/mail-delivery';
import {notifyOrder} from '@/lib/order-mail';
import {createOrderAccess} from '@/lib/order-access';
import {bindings,insertOrder,saveOrder} from '@/lib/order-store';
import {orderSummary} from '@/lib/order-summary';
import {assignOrder,resolveOrderAssignee} from '@/lib/order-assign';
import type {AssignmentMail} from '@/lib/order-assign';
import {MANUAL_CHANNELS,manualSource} from '@/lib/order-handling';
import type {ManualChannel} from '@/lib/order-handling';
import {getPricing} from '@/lib/studio-settings';
import {priceFor,designFeeFor,revisionFeeFor} from '@/lib/pricing';
import {cleanSingleLine} from '@/lib/text';
import type {Order} from '@/lib/orders';
const bad=(error:string)=>Response.json({error},{status:400,headers:PRIVATE_HEADERS});
/**
 * An order a manager types in after a phone call or a WhatsApp chat. It is saved like an order
 * from the site, with the price list in force, sizes still open and the channel as its source;
 * images, sizes and a different price are then set in the order itself.
 * The customer gets no automatic mail: the manager is already talking to them.
 */
export async function POST(request:Request){
 const denied=await guard(request);if(denied)return denied;
 try{
  const raw=await request.text();if(raw.length>20000)throw Error('too_large');
  let v:Record<string,unknown>;try{v=JSON.parse(raw)}catch{throw Error('invalid_json')}
  const text=(key:string,max:number)=>typeof v[key]==='string'&&(v[key] as string).length<=max?(v[key] as string).trim():null;
  const name=cleanSingleLine(text('name',100)||'',100),phone=text('phone',20),email=text('email',150),brief=text('brief',3000),notes=text('notes',5000),eventDate=text('eventDate',10);
  if(phone===null||email===null||brief===null||notes===null||eventDate===null)return bad('בדקו את הפרטים שהוזנו.');
  if(!name||!validPhone(phone))return bad('יש למלא שם וטלפון תקינים.');
  if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return bad('כתובת המייל אינה תקינה.');
  if(eventDate&&!validCalendarDate(eventDate))return bad('תאריך האירוע אינו תקין.');
  const channel=String(v.channel) as ManualChannel;if(!Object.hasOwn(MANUAL_CHANNELS,channel))return bad('בחרו איך הגיעה ההזמנה.');
  const mode=String(v.mode);if(!['order','lead','custom'].includes(mode))return bad('בחרו סוג פנייה.');
  const pack=Number(v.package),quantity=Number(v.quantity),designMode=designModeFor(pack,v.designMode);
  const pricing=await getPricing();let price:number;try{price=priceFor(pricing,pack,quantity,designMode)}catch{return bad('בחרו חבילה וכמות חולצות תקינה.')}
  let target;try{target=await resolveOrderAssignee(v.assignee??'')}catch{return bad('מי שנבחר לטיפול אינו ברשימת הצוות.')}
  const env=bindings(),id=crypto.randomUUID(),createdAt=new Date().toISOString();
  const order:Order&Record<string,unknown>={shirtDetailsStatus:'pending',eventDate,source:manualSource(channel),stageHistory:[{status:'received',at:createdAt}],subtotal:price,discount:0,pricingVersion:pricing.version,revisionPrice:revisionFeeFor(pricing),id,name,phone,email,brief,notes,package:pack,packageName:packageLabel(pack,designMode),...(designMode==='individual'?{designMode,designSurcharge:designFeeFor(pricing)}:{}),quantity,price,shirts:[],baseQuantity:packs[pack].n,extraShirtPrice:pricing.extraShirtPrice,priceStatus:'advertised',mode,createdAt,status:'received',communicationChannel:channel==='whatsapp'||!email?'whatsapp':'email',communicationStatus:'pending',customerEmailStatus:'not_requested',images:[]};
  let stored=await insertOrder(order);
  try{await env.BUCKET.put(`orders/${id}/order.txt`,orderSummary(stored),{httpMetadata:{contentType:'text/plain; charset=utf-8'}})}catch{console.error('Order text snapshot unavailable; database record is saved')}
  // The other managers hear about it like about any new order.
  let emailSent=false;try{emailSent=await notifyOrder(env,stored,await createOrderAccess(env.BUCKET,id))}catch{console.error('Order mail link unavailable')}
  stored=await saveOrder({...stored,emailStatus:emailSent?'accepted':!mailConfiguration(env).issue?'failed':'not_configured'},stored.version!,'ההזמנה הוזנה ידנית · '+MANUAL_CHANNELS[channel],'מנהל');
  let mail:AssignmentMail=null;
  if(target){const assigned=await assignOrder(stored,target);stored=assigned.order;mail=assigned.mail}
  return Response.json({order:stored,mail},{status:201,headers:PRIVATE_HEADERS});
 }catch(e){return adminError(e)}
}
