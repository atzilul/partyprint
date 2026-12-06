import {getChatGPTUser} from '@/app/chatgpt-auth';
import {bindings,saveOrder} from './order-store';
import {orderAssignees} from './order-assignees';
import type {OrderAssignee} from './order-handling';
import {sendAssignmentMail} from './order-mail';
import type {Order} from './orders';
/** What happened to the notice: sent, not needed (the person assigned the order to themselves), or the reason it was not sent. */
export type AssignmentMail={sent:boolean;self?:boolean;message?:string}|null;
/** The team member behind an address from the assignee list; null for "nobody". Unknown addresses are refused. */
export async function resolveOrderAssignee(value:unknown):Promise<OrderAssignee|null>{
 if(typeof value!=='string'||value.length>160)throw Error('assignee_invalid');
 const email=value.trim().toLowerCase();if(!email)return null;
 const match=(await orderAssignees()).find(member=>member.email===email);
 if(!match)throw Error('assignee_invalid');
 return match;
}
/** Saves who handles the order, notes it in the order history and tells that person by mail. */
export async function assignOrder(order:Order,target:OrderAssignee|null):Promise<{order:Order;mail:AssignmentMail}>{
 const saved=await saveOrder({...order,assignee:target?.email||''},order.version!,target?'ההזמנה שויכה לטיפול של '+target.name:'שיוך ההזמנה הוסר','מנהל');
 if(!target)return {order:saved,mail:null};
 const user=await getChatGPTUser();
 if(user?.email.toLowerCase()===target.email)return {order:saved,mail:{sent:false,self:true}};
 // The name the team knows the sender by: their profile in the panel.
 const sender=user?(await orderAssignees()).find(member=>member.email===user.email.toLowerCase()):undefined;
 const result=await sendAssignmentMail(bindings(),saved,target,sender?.name||user?.fullName||user?.email||'צוות PARTYPRINT');
 return {order:saved,mail:{sent:result.accepted,message:result.message}};
}
/** The list filter `assignee=me` means the signed-in person; the address is filled in here, on the server. */
export async function ownAssigneeFilter(params:URLSearchParams){
 if(params.get('assignee')!=='me')return params;
 const user=await getChatGPTUser(),next=new URLSearchParams(params);
 next.set('assignee',user?.email.toLowerCase()||'none');
 return next;
}
