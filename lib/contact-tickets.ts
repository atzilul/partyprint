import {bindings} from './order-store';
import {packageLabel} from './catalog';
import {publicOrigin} from '#partyprint-runtime';
import type {ContactDetails} from './contact-leads';
/**
 * The task the site opens for a form that was started and not sent: the visitor left name,
 * phone and email (and the managers were emailed), so someone should follow up. The ticket's
 * order id is the contact id, which becomes the order id when the customer finishes the form.
 */
const AUTHOR={email:'site@partyprint.co.il',name:'האתר (אוטומטי)'};
const mailLine=(status:string)=>status==='accepted'?'המייל למנהלים נשלח.':status==='pending'?'המייל למנהלים בדרך.':'המייל למנהלים נכשל ('+status+'); הפרטים נמצאים כאן ובמסך פרטי הקשר.';
function describe(id:string,d:ContactDetails,mailStatus:string){
 return ['הלקוח/ה מילא/ה פרטי קשר ולא שלח/ה את הטופס. כדאי לחזור אליו/ה.','',
  'טלפון: '+d.phone,'מייל: '+(d.email||'לא נמסר'),'אירוע: '+packageLabel(d.package,d.designMode),'כמות חולצות: '+d.quantity,'תאריך האירוע: '+(d.eventDate||'לא נמסר'),'מחיר בסיס לפני מבצע: '+d.pricePreview+' ₪','מקור: '+(d.source||'direct'),'',
  mailLine(mailStatus),'פרטי הקשר במערכת: '+publicOrigin()+'/admin?contact='+encodeURIComponent(id)].join('\n');
}
export async function openContactTicket(id:string,d:ContactDetails,mailStatus:string){
 const db=bindings().DB,now=new Date().toISOString();
 const existing=await db.prepare("SELECT id FROM tickets WHERE order_id=? AND kind='contact'").bind(id).first<{id:string}>();
 if(existing)return existing.id;
 const ticketId=crypto.randomUUID();
 await db.prepare("INSERT INTO tickets (id,title,description,status,priority,customer_name,customer_email,order_id,assignee_email,assignee_name,created_by_email,created_by_name,due_at,created_at,updated_at,version,kind) VALUES (?,?,?,'open','high',?,?,?,'','',?,?,?,?,?,1,'contact')")
  .bind(ticketId,'טופס שלא הושלם · '+d.name,describe(id,d,mailStatus),d.name,d.email,id,AUTHOR.email,AUTHOR.name,now.slice(0,10),now,now).run();
 return ticketId;
}
/** The visitor changed the saved details: refresh the open task; a task the team already closed stays closed. */
export async function updateContactTicket(id:string,d:ContactDetails,mailStatus:string){
 await bindings().DB.prepare("UPDATE tickets SET title=?,description=?,customer_name=?,customer_email=?,updated_at=?,version=version+1 WHERE order_id=? AND kind='contact' AND status!='done'")
  .bind('טופס שלא הושלם · '+d.name,describe(id,d,mailStatus),d.name,d.email,new Date().toISOString(),id).run();
}
/** The customer finished the form: the task is done, with a note, and the ticket now points at the order (same id). */
export async function completeContactTicket(id:string){
 const db=bindings().DB,now=new Date().toISOString();
 const row=await db.prepare("SELECT id FROM tickets WHERE order_id=? AND kind='contact' AND status!='done'").bind(id).first<{id:string}>();
 if(!row)return;
 await db.batch([
  db.prepare("INSERT INTO ticket_messages (id,ticket_id,author_email,author_name,body,created_at) VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(),row.id,AUTHOR.email,AUTHOR.name,'הטופס הושלם ונשלח. הפנייה ממשיכה כהזמנה רגילה במסך ההזמנות.',now),
  db.prepare("UPDATE tickets SET status='done',updated_at=?,version=version+1 WHERE id=?").bind(now,row.id),
 ]);
}
