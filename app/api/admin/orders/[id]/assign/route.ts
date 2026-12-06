import {guard,PRIVATE_HEADERS,adminError} from '@/lib/admin-auth';
import {getOrder} from '@/lib/order-store';
import {assignOrder,resolveOrderAssignee} from '@/lib/order-assign';
/** Hands the order to one person (or to nobody) at any stage, and mails the person it was handed to. */
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
 const denied=await guard(request);if(denied)return denied;
 try{
  const raw=await request.text();if(raw.length>2000)throw Error('too_large');
  let v:{assignee?:unknown;version?:unknown};try{v=JSON.parse(raw)}catch{throw Error('invalid_json')}
  const order=await getOrder((await params).id);if(!order)return new Response(null,{status:404,headers:PRIVATE_HEADERS});
  if(v.version!==order.version)throw Error('conflict');
  let target;try{target=await resolveOrderAssignee(v.assignee)}catch{return Response.json({error:'מי שנבחר אינו ברשימת הצוות. רעננו ובחרו שוב.'},{status:400,headers:PRIVATE_HEADERS})}
  if((order.assignee||'')===(target?.email||''))return Response.json({order,mail:null,unchanged:true},{headers:PRIVATE_HEADERS});
  return Response.json(await assignOrder(order,target),{headers:PRIVATE_HEADERS});
 }catch(e){return adminError(e)}
}
