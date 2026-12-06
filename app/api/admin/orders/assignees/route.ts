import {guard,PRIVATE_HEADERS,adminError} from '@/lib/admin-auth';
import {orderAssignees} from '@/lib/order-assignees';
/** Everyone an order can be handed to, for the order list, the new-order form and the order itself. */
export async function GET(){
 const denied=await guard();if(denied)return denied;
 try{return Response.json({members:await orderAssignees()},{headers:PRIVATE_HEADERS})}catch(e){return adminError(e)}
}
