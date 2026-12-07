import {COLOR_LABELS,shirtSizeLabel,INDIVIDUAL_DESIGN_SURCHARGE,EXTRA_REVISION_PRICE} from './catalog';
import type {ShirtSelection} from './catalog';
import {attributionLines} from './attribution';
import type {Attribution} from './attribution';
import {sourceLabel} from './order-handling';
/** Kept here as well as in lib/orders.ts so that this module stays free of the order model. */
const LANGUAGE_NAMES:Record<string,string>={ar:'ערבית',en:'אנגלית',ru:'רוסית',fr:'צרפתית'};
type SummaryOrder={language?:string;designMode?:string;designSurcharge?:number;revisionPrice?:number;source?:string;attribution?:Attribution;shirtDetailsStatus?:'pending'|'complete';eventDate?:string;subtotal?:number;discount?:number;couponCode?:string;address?:string;tracking?:string;dueDate?:string;revisions?:number;id:string;name:string;phone:string;email?:string;brief:string;packageName:string;quantity:number;price:number;mode:string;createdAt:string;priceStatus:string;shirts:ShirtSelection[];images:{name:string}[]};
export function orderSummary(o:SummaryOrder){return [
'PARTYPRINT | פרטי הזמנה',`מספר פנייה: ${o.id}`,`נוצרה: ${o.createdAt}`,'',
`סוג פנייה: ${o.mode==='lead'?'התייעצות':'בקשת הזמנה'}`,`שם: ${o.name}`,`WhatsApp של הלקוח: ${o.phone}`,`מייל: ${o.email||'לא נמסר'}`,...(o.language&&o.language!=='he'?[`שפת הלקוח: ${LANGUAGE_NAMES[o.language]||o.language}. האתר, המייל והקישורים שקיבל בשפה הזו.`]:[]),`חבילה: ${o.packageName}`,`כמות חולצות: ${o.quantity}`,`מחיר ${['agreed','adjusted'].includes(o.priceStatus)?'מעודכן':o.priceStatus==='advertised'?'החבילה':'משוער, לאישור'}: ${o.price} ₪`,
...(o.couponCode?[`קוד מבצע בעת ההזמנה: ${o.couponCode}`,`הנחה שניתנה: ${o.discount||0} ₪`]:[]),...(o.attribution?attributionLines(o.attribution):['מקור: '+sourceLabel(o.source,'direct')]),o.designMode==='individual'?`כולל עיצוב אישי לכל חולצה (${o.designSurcharge??INDIVIDUAL_DESIGN_SURCHARGE} ₪ נוספים לחולצה, כלולים במחיר), הדפסה ומשלוח.`:'כולל עיצוב משותף אחד, הדפסה ומשלוח.',...(o.address?[`כתובת למשלוח: ${o.address}`]:[]),...(o.eventDate?[`תאריך האירוע שביקש הלקוח (לא אישור אספקה): ${o.eventDate}`]:[]),...(o.dueDate?[`מועד יעד שסוכם: ${o.dueDate}`]:[]),...(o.tracking?[`מעקב משלוח: ${o.tracking}`]:[]),'',
'מידות וצבעים:',...(o.shirtDetailsStatus==='pending'?['טרם אושרו — להשלמה עם הלקוח לפני ייצור.']:[]),o.shirts.length?o.shirts.map((s,i)=>`חולצה ${i+1}: ${shirtSizeLabel(s)}, ${COLOR_LABELS[s.color as keyof typeof COLOR_LABELS]}`).join('\n'):'לתיאום ב־WhatsApp','',
'הרעיון והבריף:',o.brief||'נפתח את הרעיון יחד בשיחה.','',
`תמונות רפרנס: ${o.images.length}`, ...o.images.map((f,i)=>`${i+1}. ${f.name}`),...(o.images.length?['התמונות המקוריות כלולות בתיקיית images בקובץ ההזמנה המרוכז.']:[]),'',
`סבב תיקונים אחד כלול. כל סבב נוסף: ${o.revisionPrice??EXTRA_REVISION_PRICE} ₪.`,
'עד 5 ימי עסקים למשלוח לאחר אישור העיצוב, ההזמנה והתשלום, ובכפוף לאישור המועד. זמן העיצוב אינו כלול.',
'זוהי בקשה בלבד. לא בוצע חיוב ולא אושר מועד אספקה.',
'נמען: PARTYPRINT | 0552636124',
'ניצור קשר לתיאום הרעיון, המחיר והמועד.'
].join('\n')}
