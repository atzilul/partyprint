'use client';
import {useState} from 'react';
import {ArrowUpLeft} from 'lucide-react';
import Link from '@/components/safe-link';
import OccasionsMenu,{BundleSaleLink} from '@/components/occasions-menu';
import LanguageMenu,{LanguageRow} from '@/components/language-menu';

/**
 * The site's own top bar and navigation on the company-events page (/events), the same as on
 * the landing pages (components/landing-home.tsx): the promo line, the logo to the home page,
 * the occasions menu, BUNDLE SALE, contact and the languages. The section links point at this
 * page's sections and the button at its request form. It sits outside main.ev, so the page's
 * scoped styles (app/events/events.css) do not reach it.
 */
export default function EventsSiteNav(){
 const [mobileNavOpen,setMobileNavOpen]=useState(false);
 const closeNav=()=>setMobileNavOpen(false);
 return <>
  <div className="topbar"><div className="topbar-message"><span>✳</span> מחיר ברור · אישור לפני הדפסה · משלוח עד המשרד</div><div className="topbar-promo" id="launch-offer-slot" aria-live="polite"><span className="promo-fallback">בלי התחייבות · משלמים רק אחרי שמאשרים עיצוב</span></div></div>
  <header className="nav wrap"><Link href="/" className="logo" dir="ltr" aria-label="PARTYPRINT, לאתר המלא">PARTY<span>PRINT</span><i>✳</i></Link><button type="button" className="mobile-nav-toggle" aria-label="פתיחת תפריט ניווט" aria-expanded={mobileNavOpen} aria-controls="site-navigation" onClick={()=>setMobileNavOpen(value=>!value)}>☰</button><nav id="site-navigation" className={mobileNavOpen?'is-open':''}><LanguageRow/><a onClick={closeNav} href="#how">איך זה עובד?</a><OccasionsMenu/><a onClick={closeNav} href="#prices">כמה זה עולה?</a><a onClick={closeNav} href="#why">מזמינים בראש שקט</a><BundleSaleLink/><Link onClick={closeNav} href="/contact">דברו איתנו</Link></nav><LanguageMenu/><a className="small-cta" href="#offer">התחילו לעצב <ArrowUpLeft size={17}/></a></header>
 </>;
}
