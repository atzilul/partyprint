import type {Metadata} from 'next';
import EventsBehavior from '@/components/events-behavior';
import EventsSiteNav from '@/components/events-site-nav';
import {BUSINESS_DETAILS} from '@/lib/business-details';
import {WHATSAPP_NUMBER} from '@/lib/content-contact';
import {currentPricing} from '@/lib/current-pricing';
import {EVENTS_RANGE_MAX,eventsMarkup,eventsPricing,heroSlotSets} from '@/lib/events-page';
import './events.css';

/**
 * /events: the landing page for company events (team days, launches, hackathons, holidays
 * at the office), from the owner's design draft "PARTY PRINT לחברות 2.1". Its own hero and
 * end card, under the site's own top bar and navigation (components/events-site-nav.tsx). The
 * request form saves the request and hands it to WhatsApp. Prices are the admin price list.
 */
// Rendered per request: the prices in the HTML are the admin price list, not a build-time copy.
export const dynamic='force-dynamic';
const origin='https://partyprint.co.il',url=origin+'/events',ogImage='/og-events.jpg';
const title='חולצות לאירועי חברה בעיצוב אישי | PARTYPRINT';
const ogAlt='צוות חוגג השקה על הגג בחולצות SHIP IT! בעיצוב אישי של PARTYPRINT';
const describe=(lowest:number)=>'חולצות בעיצוב אישי לימי גיבוש, השקות, פורים והאקתונים, החל מ־'+lowest+' ₪ לחולצה: עיצוב אחד לכל הצוות או פורטרט לכל עובד, הדפסה ומשלוח עד המשרד. משלמים רק אחרי שמאשרים עיצוב.';

export async function generateMetadata():Promise<Metadata>{
 const description=describe(eventsPricing(await currentPricing()).lowest);
 return {
  title,
  description,
  keywords:['חולצות לאירועי חברה','חולצות ליום גיבוש','חולצות לצוות','חולצות מודפסות לעובדים','חולצות להאקתון','חולצות לפורים במשרד','מתנות לעובדים','הדפסה על חולצות לחברות'],
  alternates:{canonical:'/events'},
  openGraph:{type:'website',locale:'he_IL',url,siteName:'PARTYPRINT',title,description,images:[{url:ogImage,width:1200,height:630,alt:ogAlt}]},
  twitter:{card:'summary_large_image',title,description,images:[{url:ogImage,alt:ogAlt}]},
 };
}

export default async function EventsPage(){
 const prices=eventsPricing(await currentPricing());
 const contact={whatsapp:WHATSAPP_NUMBER,email:BUSINESS_DETAILS.email,phone:BUSINESS_DETAILS.phone};
 const schema={'@context':'https://schema.org','@graph':[
  {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'PARTYPRINT',item:origin+'/'},{'@type':'ListItem',position:2,name:'חולצות לאירועי חברה',item:url}]},
  {'@type':'WebPage','@id':url+'#webpage',url,name:title,description:describe(prices.lowest),inLanguage:'he-IL',isPartOf:{'@id':origin+'/#website'},about:{'@id':origin+'/#service'},primaryImageOfPage:origin+ogImage},
 ]};
 return <>
  <EventsSiteNav/>
  <main id="main" className="ev" dangerouslySetInnerHTML={{__html:eventsMarkup(prices,contact)}}/>
  <EventsBehavior config={{tiers:prices.tiers.map(t=>[t.quantity,t.price]),add:prices.add,ref:prices.ref,min:prices.min,max:EVENTS_RANGE_MAX,whatsapp:contact.whatsapp,email:contact.email,slots:heroSlotSets().map(pair=>pair.map(s=>({...s})))}}/>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
 </>;
}
