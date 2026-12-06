'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowRight,LoaderCircle,Save} from 'lucide-react';
import type {Order} from '@/lib/orders';
import {whatsappLink} from '@/lib/orders';
import {packs,isPackageQuantity,SINGLE_PACK_INDEX,INDIVIDUAL_DESIGN_PACK,designModeFor} from '@/lib/catalog';
import type {DesignMode} from '@/lib/catalog';
import {DEFAULT_PRICING,Pricing,priceFor,designFeeFor} from '@/lib/pricing';
import {ASSIGNEE_ROLE_LABELS,MANUAL_CHANNELS} from '@/lib/order-handling';
import type {ManualChannel,OrderAssignee} from '@/lib/order-handling';
export type AssignmentMail={sent:boolean;self?:boolean;message?:string}|null;
/** What the person who assigned an order reads right after: who got it and whether the mail went out. */
export function assignmentNotice(target:OrderAssignee|undefined,mail:AssignmentMail){
 if(!target)return {text:'השיוך הוסר. ההזמנה ללא מטפל.',failed:false};
 if(mail?.sent)return {text:'ההזמנה שויכה לטיפול של '+target.name+'. נשלח מייל אל '+target.email+'.',failed:false};
 if(mail?.self)return {text:'ההזמנה שויכה אליך.',failed:false};
 return {text:'ההזמנה שויכה לטיפול של '+target.name+', אבל המייל לא נשלח. '+(mail?.message||'בדקו את חיבור המייל בהגדרות.'),failed:true};
}
export const assigneeOption=(m:OrderAssignee)=>m.name===ASSIGNEE_ROLE_LABELS[m.role]?m.name:m.name+' · '+ASSIGNEE_ROLE_LABELS[m.role];
const CUSTOM_PACK=4;
/** An order that came in by phone or on WhatsApp, typed in by a manager. Sizes, images and a different price are set in the order after it is saved. */
export default function NewOrder({members,onClose,onCreated}:{members:OrderAssignee[];onClose:()=>void;onCreated:(order:Order,note:string)=>void}){
 const [pricing,setPricing]=useState<Pricing>(DEFAULT_PRICING);
 useEffect(()=>{fetch('/api/pricing').then(r=>r.json()).then(v=>setPricing(v as Pricing)).catch(()=>{})},[]);
 const [channel,setChannel]=useState<ManualChannel>('phone'),[name,setName]=useState(''),[phone,setPhone]=useState(''),[email,setEmail]=useState(''),[mode,setMode]=useState('order'),[pack,setPack]=useState(CUSTOM_PACK),[quantity,setQuantity]=useState(packs[CUSTOM_PACK].n),[design,setDesign]=useState<DesignMode>('shared'),[eventDate,setEventDate]=useState(''),[brief,setBrief]=useState(''),[notes,setNotes]=useState(''),[assignee,setAssignee]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const panel=useRef<HTMLDivElement>(null);
 const dirty=!!(name||phone||email||brief||notes||eventDate);
 function close(){if(busy)return;if(!dirty||confirm('ההזמנה עוד לא נשמרה. לצאת בלי לשמור?'))onClose()}
 useEffect(()=>{const prev=document.activeElement as HTMLElement;const overflow=document.body.style.overflow;document.body.style.overflow='hidden';panel.current?.querySelector<HTMLInputElement>('input[name="name"]')?.focus();return()=>{document.body.style.overflow=overflow;prev?.focus()}},[]);
 let price:number|null=null;try{price=priceFor(pricing,pack,quantity,designModeFor(pack,design))}catch{price=null}
 function choosePack(p:number){setPack(p);setQuantity(packs[p].n);if(p!==INDIVIDUAL_DESIGN_PACK)setDesign('shared')}
 async function save(){
  const problem=!name.trim()?['name','מלאו את שם הלקוח.']:!whatsappLink(phone,'')||!/^\+?[0-9() \-]{9,20}$/.test(phone.trim())?['phone','מלאו מספר טלפון תקין.']:email.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())?['email','כתובת המייל אינה תקינה.']:!isPackageQuantity(pack,quantity)?['quantity','בחרו בין 1 ל־100 חולצות.']:null;
  if(problem){setError(problem[1]);const el=panel.current?.querySelector<HTMLElement>('[name="'+problem[0]+'"]');el?.focus();el?.scrollIntoView({block:'center'});return}
  setBusy(true);setError('');
  try{
   const response=await fetch('/api/admin/orders/manual',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({channel,name,phone,email,mode,package:pack,quantity,designMode:design,eventDate,brief,notes,assignee})});
   const result=await response.json() as {order?:Order;mail?:AssignmentMail;error?:string};
   if(!response.ok||!result.order)throw Error(result.error||'לא ניתן לשמור את ההזמנה. נסו שוב.');
   const target=members.find(m=>m.email===assignee);
   onCreated(result.order,'ההזמנה נשמרה. '+(target?assignmentNotice(target,result.mail||null).text+' ':'')+'עכשיו אפשר להוסיף מידות, תמונות ומחיר שסוכם.');
  }catch(e){setError((e as Error).message)}finally{setBusy(false)}
 }
 return <div className="editor-backdrop"><div className="order-editor new-order" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="new-order-title" onKeyDown={e=>{if(e.key==='Escape')close();if(e.key==='Tab'){const items=Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled)')||[]).filter(el=>el.getClientRects().length);if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1)?.focus()}else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0]?.focus()}}}}>
  <header className="editor-header"><button className="studio-icon" onClick={close} disabled={busy} aria-label="חזרה להזמנות"><ArrowRight/></button><div><small>הזמנה שהתקבלה מחוץ לאתר</small><h2 id="new-order-title">הזמנה חדשה</h2></div></header>
  <div className="editor-body"><fieldset disabled={busy} className="editor-fields" onChange={()=>setError('')}>
   <fieldset className="new-order-channel"><legend>איך הגיעה ההזמנה?</legend>{(Object.keys(MANUAL_CHANNELS) as ManualChannel[]).map(key=><label key={key}><input type="radio" name="channel" value={key} checked={channel===key} onChange={()=>setChannel(key)}/> {MANUAL_CHANNELS[key]}</label>)}</fieldset>
   <div className="editor-section-title"><span>01</span><h3>הלקוח</h3></div>
   <div className="editor-two"><label>שם הלקוח<input name="name" value={name} maxLength={100} onChange={e=>setName(e.target.value)} autoComplete="off"/></label><label>טלפון / WhatsApp<input name="phone" value={phone} dir="ltr" type="tel" maxLength={20} onChange={e=>setPhone(e.target.value)} autoComplete="off"/></label></div>
   <label>כתובת מייל (לא חובה)<input name="email" value={email} type="email" dir="ltr" maxLength={150} onChange={e=>setEmail(e.target.value)} autoComplete="off"/></label>
   <div className="editor-section-title"><span>02</span><h3>מה הוזמן</h3></div>
   <div className="editor-two"><label>סוג פנייה<select value={mode} onChange={e=>setMode(e.target.value)}><option value="order">הזמנה</option><option value="custom">הזמנה בהתאמה</option><option value="lead">התייעצות</option></select></label><label>תאריך האירוע (אם ידוע)<input type="date" value={eventDate} onChange={e=>setEventDate(e.target.value)}/></label></div>
   <div className="editor-two"><label>חבילה<select value={pack} onChange={e=>choosePack(Number(e.target.value))}>{packs.map((p,i)=><option key={p.name} value={i}>{p.name}</option>)}</select></label><label>מספר חולצות<input name="quantity" type="number" min={1} max={pack===SINGLE_PACK_INDEX?1:100} disabled={pack===SINGLE_PACK_INDEX} value={quantity} onChange={e=>setQuantity(Math.floor(Number(e.target.value)))}/></label></div>
   {pack===INDIVIDUAL_DESIGN_PACK&&<label>עיצוב<select value={design} onChange={e=>setDesign(e.target.value as DesignMode)}><option value="shared">עיצוב אחד לכל הצוות</option><option value="individual">עיצוב אישי לכל חולצה (בתוספת {designFeeFor(pricing)} ₪ לחולצה)</option></select></label>}
   <p className="studio-note new-order-price">{price===null?'בחרו כמות מתאימה לחבילה.':<>מחיר לפי המחירון: <b>{price.toLocaleString('he-IL')} ₪</b>. סוכם מחיר אחר? מעדכנים אותו בהזמנה אחרי השמירה.</>}</p>
   <label>מה סוכם עם הלקוח<textarea rows={5} value={brief} maxLength={3000} onChange={e=>setBrief(e.target.value)} placeholder="מה האירוע? מי מצטלם? מה הסגנון והכיתוב?"/></label>
   <div className="editor-section-title"><span>03</span><h3>הטיפול בהזמנה</h3></div>
   <label>מי מטפל בהזמנה?<select value={assignee} onChange={e=>setAssignee(e.target.value)}><option value="">ללא שיוך בינתיים</option>{members.map(m=><option key={m.email} value={m.email}>{assigneeOption(m)}</option>)}</select></label>
   <p className="studio-note">מי שנבחר מקבל מייל על השיוך. אפשר להעביר את ההזמנה למישהו אחר בכל שלב.</p>
   <label>הערות פנימיות<textarea rows={3} value={notes} maxLength={5000} onChange={e=>setNotes(e.target.value)} placeholder="תיאומים ודגשים שרק הצוות רואה"/></label>
   <p className="studio-note">מידות, צבעים ותמונות מוסיפים בהזמנה מיד אחרי השמירה. הלקוח לא מקבל מייל אוטומטי.</p>
  </fieldset></div>
  <footer className="editor-footer"><div aria-live="polite">{error?<p role="alert" className="studio-error">{error}</p>:<span>ההזמנה תיכנס לשלב ״הזמנה התקבלה״</span>}</div><button className="save-order" disabled={busy} onClick={()=>void save()}>{busy?<LoaderCircle className="spin" size={19}/>:<Save size={19}/>} {busy?'שומרים…':'שמירת ההזמנה'}</button></footer>
 </div></div>;
}
