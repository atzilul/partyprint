import {cleanSingleLine,validCalendarDate,validPhone} from './contact-validation';

/**
 * A request from the company-events landing page (/events). It is saved as an open ticket
 * in the admin panel and the managers get an email (app/api/events-lead/route.ts); the
 * visitor's WhatsApp opens with the same details. Shared by the endpoint and its tests.
 */
export const EVENTS_OCCASIONS=['יום גיבוש','השקה','פתיחת שנה','האקתון','חג במשרד','משהו אחר'] as const;
export const EVENTS_LEAD_LIMITS={name:100,company:120,quantity:10,other:60};
export type EventsLead={name:string;company:string;phone:string;quantity:string;style:'team'|'personal';occasion:string;other:string;eventDate:string};

const text=(value:unknown)=>typeof value==='string'?value:'';

/** The request as it is saved. Throws when a required field is missing or a field is not valid. */
export function eventsLead(value:Record<string,unknown>):EventsLead{
 const name=cleanSingleLine(text(value.name),EVENTS_LEAD_LIMITS.name);
 const company=cleanSingleLine(text(value.company),EVENTS_LEAD_LIMITS.company);
 const phone=text(value.phone).trim();
 if(!name||!company||!validPhone(phone))throw Error('invalid_events_lead');
 const quantity=cleanSingleLine(text(value.quantity),EVENTS_LEAD_LIMITS.quantity).replace(/[^\d+]/g,'');
 const occasion=EVENTS_OCCASIONS.find(item=>item===value.occasion)||'';
 const other=occasion==='משהו אחר'?cleanSingleLine(text(value.other),EVENTS_LEAD_LIMITS.other):'';
 const eventDate=validCalendarDate(text(value.eventDate))?text(value.eventDate):'';
 return {name,company,phone,quantity,style:value.style==='personal'?'personal':'team',occasion,other,eventDate};
}

export const eventsStyleLabel=(style:EventsLead['style'])=>style==='personal'?'פורטרט אישי לכל אחד':'עיצוב אחד לכל הצוות';
export const eventsOccasionLabel=(lead:EventsLead)=>lead.occasion?lead.occasion+(lead.other?' - '+lead.other:''):'לא צוין';
const shortDate=(value:string)=>{const [y,m,d]=value.split('-');return d+'.'+m+'.'+y;};

/** The request's details, one per line, as they appear in the ticket and in the email. */
export function eventsLeadLines(lead:EventsLead){
 return [
  'שם: '+lead.name,
  'חברה: '+lead.company,
  'טלפון: '+lead.phone,
  'כמה חולצות: '+(lead.quantity||'לא צוין'),
  'סגנון: '+eventsStyleLabel(lead.style),
  'מה חוגגים: '+eventsOccasionLabel(lead),
  'תאריך האירוע: '+(lead.eventDate?shortDate(lead.eventDate):'לא נמסר'),
 ];
}
