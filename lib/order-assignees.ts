import {getOwnerEmail,getTeam} from './team';
import type {AssigneeRole,OrderAssignee} from './order-handling';
const ORDER:AssigneeRole[]=['owner','manager','designer','printer'];
/**
 * Everyone an order can be handed to: the owner and the managers first. Designers and printers
 * follow, because their workspace lists exactly the orders assigned to them.
 * Only the address, the name and the role leave this function.
 */
export async function orderAssignees():Promise<OrderAssignee[]>{
 const owner=getOwnerEmail(),team=await getTeam();
 const list:OrderAssignee[]=[...(owner?[{email:owner,name:team.ownerProfile?.name||'בעל האתר',role:'owner' as const}]:[]),...team.members.map(m=>({email:m.email.toLowerCase(),name:m.name||m.email,role:(m.role||'manager') as AssigneeRole}))];
 return list.filter((m,i)=>list.findIndex(x=>x.email===m.email)===i).sort((a,b)=>ORDER.indexOf(a.role)-ORDER.indexOf(b.role));
}
