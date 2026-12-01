import {EVENTS_MEDIA,type EventsMediaKey} from './events-media';
import {DEFAULT_TIERS,designFeeFor,unitPriceFor,type Pricing,type PriceTier} from './pricing';

/**
 * The markup of the company-events landing page (/events), ported from the owner's design
 * draft "PARTY PRINT לחברות 2.1". The prices come from the admin price list, the same one
 * every other public page prints (lib/current-pricing.ts). The page's behaviour (price
 * calculator, rotating hero photos, WhatsApp request form) is components/events-behavior.tsx.
 */

export const EVENTS_RANGE_MAX=101; // the slider's last step means "more than 100"
const INITIAL_QUANTITY=25;

export type EventsPricing={tiers:PriceTier[];add:number;ref:number;min:number;lowest:number};

export function eventsPricing(pricing:Pricing):EventsPricing{
 const valid=(pricing.tiers||[]).filter(t=>Number.isFinite(t.quantity)&&Number.isFinite(t.price)&&t.price>0&&t.quantity>=1&&t.quantity<=100);
 const tiers=(valid.length?valid:DEFAULT_TIERS).map(t=>({quantity:t.quantity,price:t.price})).sort((a,b)=>a.quantity-b.quantity);
 const config={tiers,shirtPrice:tiers[0].price};
 return {
  tiers,
  add:designFeeFor(pricing),
  // The crossed-out reference price beside the calculator's result: the price of a 20-shirt order.
  ref:unitPriceFor(config,20),
  min:Math.max(2,tiers[0].quantity),
  lowest:Math.min(...tiers.map(t=>t.price)),
 };
}

const nis=(value:number)=>String(Math.round(value*100)/100);
const thousands=(value:number)=>nis(value).replace(/\B(?=(\d{3})+(?!\d))/g,',');
const tierPrice=(tiers:PriceTier[],quantity:number)=>{let price=tiers[0].price;for(const t of tiers)if(quantity>=t.quantity)price=t.price;return price;};
const nextTier=(tiers:PriceTier[],quantity:number)=>tiers.find(t=>t.quantity>quantity)||null;
const attr=(value:string)=>value.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');

/** One photo: square WebP in two widths. */
function photo(key:string,alt:string,sizes:string,extra=''){
 const small=EVENTS_MEDIA[(key+'-640') as EventsMediaKey],large=EVENTS_MEDIA[(key+'-1080') as EventsMediaKey];
 return `<img class="ev-photo" src="${large.src}" srcset="${small.src} 640w, ${large.src} 1080w" sizes="${attr(sizes)}" width="${large.width}" height="${large.height}" alt="${attr(alt)}" decoding="async" ${extra}>`;
}
function image(key:EventsMediaKey,alt:string,cls:string,style:string,extra='loading="lazy"'){
 const m=EVENTS_MEDIA[key];
 return `<img${cls?` class="${cls}"`:''} src="${m.src}" width="${m.width}" height="${m.height}" alt="${attr(alt)}" style="${style}" decoding="async" ${extra}>`;
}
/** The photos the hero's two frames rotate through, with their alt text and label. */
export function heroSlotSets(){
 const s=(key:string,alt:string,tag:string)=>({src:EVENTS_MEDIA[(key+'-1080') as EventsMediaKey].src,small:EVENTS_MEDIA[(key+'-640') as EventsMediaKey].src,alt,tag});
 return [
  [s('b-gitpush','צוות פיתוח בחולצות שחורות GIT PUSH --FORCE','לצוות הפיתוח'),s('s-sleepnotfound','האקתון לילי בחולצות 404 SLEEP NOT FOUND','להאקתון')],
  [s('b-lgtm','צוות בחולצות שחורות LGTM עם כל הצוות מאויר','לקוד ריוויו'),s('b-aihumans','צוות ה-AI בחולצות שחורות AI TEAM. REAL HUMANS.','לצוות ה-AI')],
  [s('s-mymachine','צוות בחולצות IT WORKS ON MY MACHINE','לצוות ה-QA'),s('g-dreamteam','יום גיבוש במדבר בחולצות DREAM TEAM','ליום גיבוש')],
 ];
}

const ARROW='<svg width="42" height="42" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#121212"></circle><path d="M 25 8 L 13 20 L 25 32" stroke="#FD5D0C" stroke-width="7" fill="none" stroke-linecap="round"></path></svg>';

export function eventsMarkup(p:EventsPricing,contact:{whatsapp:string;email:string;phone:string}){
 const {tiers,add,ref,min,lowest}=p;
 const q=INITIAL_QUANTITY,base=tierPrice(tiers,q),per=base,next=nextTier(tiers,q);
 const maxPrice=Math.max(...tiers.map(t=>t.price));
 const pct=((q-min)/(EVENTS_RANGE_MAX-min)*100).toFixed(1);
 const wa='https://wa.me/'+contact.whatsapp;
 const phoneLtr=contact.phone.replace(/\s+/g,'-');
 const stairsLabel='המחיר לחולצה לפי כמות: '+tiers.map((t,i)=>{
  const n=tiers[i+1];
  const range=n?(n.quantity-1===t.quantity?String(t.quantity):t.quantity+'-'+(n.quantity-1)):(t.quantity>=100?String(t.quantity):t.quantity+'+');
  return range+(i===0||!n?' חולצות ':' ')+nis(t.price)+' ₪';
 }).join(', ')+' לחולצה';
 const stairs=tiers.map((t,i)=>{
  const last=i===tiers.length-1,label=last&&t.quantity>=100?String(t.quantity):t.quantity+'+';
  return `<div class="ev-stair${t.quantity===tierFloor(tiers,q)?' ev-on':''}" data-min="${t.quantity}"><span class="ev-pp">${nis(t.price)}</span><div class="ev-bar" style="--h: ${(t.price/maxPrice*100).toFixed(1)}%"></div><span class="ev-qq">${label}</span></div>`;
 }).join('\n');
 const grid=(items:[string,string,string,number,number][],sizes:string)=>items.map(([key,alt,tag,rot,tagRot],i)=>`<div style="position: relative; transform: rotate(${rot}deg); margin-top: ${i%2?34:0}px">${photo(key,alt,sizes,'loading="lazy"')}<span class="ev-tag" style="position: absolute; top: -22px; right: 16px; font-size: 21px; transform: rotate(${tagRot}deg)">${tag}</span></div>`).join('\n');
 const slots=heroSlotSets()[0];

 return `<!-- HERO -->
<section id="hero" style="position: relative; background: #CEF341; padding: 28px 24px 120px">
<div class="ev-dots" aria-hidden="true" style="position: absolute; inset: 0"></div>
<div style="position: relative; max-width: 1240px; margin: 0 auto">
<header style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px">
<a href="/" aria-label="PARTY PRINT, לדף הבית">${image('logo-light-600','PARTY PRINT','','height: 60px; width: auto; display: block','fetchpriority="high"')}</a>
<nav aria-label="ניווט בדף" style="display: flex; align-items: center; gap: 22px"><a href="#prices" style="font-weight: 900; font-size: 19px; text-decoration: underline; text-underline-offset: 5px; text-decoration-thickness: 3px">כמה זה עולה?</a><a href="${wa}" target="_blank" rel="noopener" data-cta-location="header" style="display: inline-flex; align-items: center; min-height: 48px; padding: 0 22px; border: 4px solid #121212; border-radius: 999px; background: #fff; box-shadow: 4px 4px 0 #121212; font-weight: 900; font-size: 18px; text-decoration: none">וואטסאפ<span class="ev-pnum">&nbsp;<span dir="ltr">${phoneLtr}</span></span></a></nav>
</header>
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 40px; margin-top: 56px">
<div style="flex: 1 1 540px; min-width: 0">
<span class="ev-tag" style="font-size: 28px; transform: rotate(-3deg)">לצוותים שיודעים לחגוג</span>
<h1 class="ev-hh" aria-label="האירוע הבא של החברה? כולם ידברו על החולצות!" style="margin: 36px 0 0; font-weight: 900; font-size: clamp(46px, 6.6vw, 100px); line-height: 1.04"><span class="ev-ln" aria-hidden="true"><span class="ev-w" style="--d: 0">האירוע</span> <span class="ev-w" style="--d: 1">הבא</span></span><br><span class="ev-ln" aria-hidden="true"><span class="ev-w" style="--d: 2">של</span> <span class="ev-w" style="--d: 3">החברה?</span></span><br><span class="ev-hl ev-hlA" aria-hidden="true" style="background: #FF6A0D; margin-top: 10px">כולם ידברו</span><br><span class="ev-hl ev-hlB" aria-hidden="true" style="background: #fff; border: 5px solid #121212; margin-top: 14px">על החולצות<span class="ev-bang">!</span></span></h1>
<p style="margin: 34px 0 0; font-weight: 500; font-size: 22px; line-height: 1.5; max-width: 540px">חולצות בעיצוב אישי לימי גיבוש, השקות, פורים והאקתונים. אתם מארגנים, אנחנו מעצבים - ואתם יוצאים הגיבורים של כל החברה.</p>
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 18px 22px; margin-top: 38px">
<a class="ev-cta" href="#offer">בואו נלביש את הצוות${ARROW}</a>
<a class="ev-btn2" href="#prices">תעשו לנו חשבון</a>
</div>
<p style="margin: 24px 0 0; font-weight: 700; font-size: 16px">בלי התחייבות · משלמים רק אחרי שמאשרים עיצוב</p>
<span class="ev-mprice">החל מ-${nis(lowest)} ₪ לחולצה</span>
</div>
<div class="ev-stack" style="flex: 1 1 460px; min-width: 0; position: relative; aspect-ratio: 1 / 1.08; max-width: 620px">
<div class="ev-burst" aria-hidden="true" style="position: absolute; inset: -14%"></div>
<div class="ev-sticker" style="top: 1%; left: 3%"><span style="font-size: 19px">החל מ-</span><span style="font-size: 50px">${nis(lowest)} ₪</span><span style="font-size: 19px">לחולצה</span></div>
<div class="ev-slotwrap" style="position: absolute; top: 0; right: 0; width: 64%; transform: rotate(-6deg)"><div id="slotA" class="ev-slot">
${photo('b-gitpush',slots[0].alt,'(max-width: 820px) 64vw, 400px','fetchpriority="high"')}
<span class="ev-tag" style="position: absolute; bottom: -22px; right: 18px; font-size: 22px; transform: rotate(4deg)">${slots[0].tag}</span>
</div></div>
<div class="ev-slotwrap" style="position: absolute; bottom: 4%; left: 0; width: 58%; transform: rotate(5deg)"><div id="slotB" class="ev-slot">
${photo('s-sleepnotfound',slots[1].alt,'(max-width: 820px) 58vw, 360px')}
<span class="ev-tag ev-tagB" style="position: absolute; top: -22px; right: 18px; font-size: 22px; transform: rotate(-3deg)">${slots[1].tag}</span>
</div></div>
${image('tee-shipit-480','חולצת SHIP IT!','','position: absolute; bottom: -6%; right: 2%; width: 31%; height: auto; transform: rotate(11deg)','')}
</div>
</div>
</div>
</section>

<!-- MARQUEE -->
<div aria-hidden="true" style="position: relative; z-index: 2; background: #121212; transform: rotate(-2deg); margin: -34px -40px -10px; padding: 18px 0; overflow: hidden; border-top: 5px solid #CEF341; border-bottom: 5px solid #CEF341">
<div class="ev-mq" style="gap: 0; color: #CEF341; font-weight: 900; font-size: 38px; white-space: nowrap">
<span style="padding: 0 20px">ימי גיבוש ✳ השקות ✳ פורים ✳ האקתונים ✳ פתיחת שנה ✳ חגיגת גיוס ✳ מסיבת אקזיט ✳ יום משפחה ✳ חנוכה במשרד ✳</span>
<span style="padding: 0 20px">ימי גיבוש ✳ השקות ✳ פורים ✳ האקתונים ✳ פתיחת שנה ✳ חגיגת גיוס ✳ מסיבת אקזיט ✳ יום משפחה ✳ חנוכה במשרד ✳</span>
</div>
</div>

<!-- OWN PORTRAITS -->
<section style="background: #A669E9; padding: 120px 24px 110px">
<div style="max-width: 1240px; margin: 0 auto">
<div style="text-align: center">
<span class="ev-tag" style="font-size: 26px; transform: rotate(2deg)">הכי וואו</span>
<h2 style="margin: 30px 0 0; font-weight: 900; font-size: clamp(42px, 5.4vw, 80px); line-height: 1.04; color: #fff">כל הצוות.<br><span class="ev-hl" style="background: #CEF341; transform: rotate(-2deg)">על חולצה אחת.</span></h2>
<p style="margin: 26px auto 0; font-weight: 700; font-size: 22px; line-height: 1.5; max-width: 640px">איור אחד של כל הצוות, עם הבדיחה הפנימית שרק אתם מבינים. כולם לובשים, כולם מצטלמים, וכל הסלאק מדבר על זה.</p>
</div>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 60px 36px; margin-top: 70px; text-align: right">
${grid([
 ['b-lgtm','צוות בחולצות שחורות LGTM עם כל הצוות מאויר','לקוד ריוויו',-3,3],
 ['b-aihumans','צוות ה-AI בחולצות שחורות AI TEAM. REAL HUMANS.','לצוות ה-AI',2.5,-3],
 ['b-gitpush','צוות פיתוח בחולצות שחורות GIT PUSH --FORCE','למסיבת הצוות',-2,2],
 ['s-mymachine','צוות פיתוח בחולצות IT WORKS ON MY MACHINE','לצוות הפיתוח',3,-2],
 ['s-sleepnotfound','האקתון לילי בחולצות 404 SLEEP NOT FOUND','להאקתון',2,-3],
 ['g-shipit','חוגגים השקה על הגג בחולצות SHIP IT!','להשקה',-3,3],
 ['g-dreamteam','יום גיבוש במדבר בחולצות DREAM TEAM','ליום גיבוש',3,-2],
 ['b-seriesa','חוגגים גיוס בחולצות SERIES A SURVIVORS','לחגיגת גיוס',-2,3],
],'(max-width: 600px) 92vw, (max-width: 1240px) 45vw, 290px')}
</div>
<p style="margin: 40px 0 0; text-align: center; font-weight: 700; font-size: 15px">הדמיות להשראה. העיצוב שלכם ייווצר במיוחד מהתמונות ומהבריף שלכם.</p>
</div>
</section>

<!-- ONE DESIGN -->
<section style="background: #2F5BFF; padding: 110px 24px; color: #fff">
<div style="max-width: 1240px; margin: 0 auto; text-align: center">
<h2 style="margin: 0; font-weight: 900; font-size: clamp(42px, 5.4vw, 80px); line-height: 1.04">או כל אחד.<br><span class="ev-hl" style="background: #FEEB25; transform: rotate(-2deg)">הפורטרט שלו.</span></h2>
<p style="margin: 22px 0 0; font-weight: 700; font-size: 22px">כל עובד מקבל איור משלו, וכל הצוות באותו סגנון. כמו תג עובד, רק הרבה יותר מגניב.</p>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 60px 36px; margin-top: 70px; text-align: right">
${grid([
 ['co-kickoff-rooftop','פתיחת שנה על הגג, כל אחד בחולצה עם הפורטרט שלו','לפתיחת שנה',-3,3],
 ['co-hackathon-neon','האקתון לילי, כל אחד בחולצה עם הפורטרט שלו','להאקתון',2.5,-3],
 ['co-gala-rooftop','מסיבת סוף שנה, כל אחד בחולצה עם הפורטרט שלו','למסיבת סוף שנה',-2,2],
],'(max-width: 700px) 92vw, 400px')}
</div>
</div>
</section>

<!-- WHY -->
<section style="background: #FEEB25; padding: 110px 24px">
<div style="max-width: 1240px; margin: 0 auto">
<h2 style="margin: 0; font-weight: 900; font-size: clamp(42px, 5.4vw, 80px); line-height: 1.04; text-align: center">אתם מארגנים.<br><span class="ev-hl" style="background: #FF6A0D; transform: rotate(-2deg)">אנחנו דואגים</span><br>לכל השאר.</h2>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 36px; margin-top: 64px">
<div class="ev-card" style="background: #fff; transform: rotate(-1.5deg)"><h3 style="margin: 0; font-weight: 900; font-size: 32px; line-height: 1.08">עיצוב אישי.<br>לא מקטלוג.</h3><p style="margin: 16px 0 0; font-weight: 500; font-size: 18px; line-height: 1.5">מהבדיחה הפנימית, מהלוגו או מהתמונות שלכם. אצלנו אין קופי-פייסט: כל צוות מקבל עיצוב משלו.</p></div>
<div class="ev-card" style="background: #CEF341; transform: rotate(1.5deg)"><h3 style="margin: 0; font-weight: 900; font-size: 32px; line-height: 1.08">איש קשר אחד.<br>עד הסוף.</h3><p style="margin: 16px 0 0; font-weight: 500; font-size: 18px; line-height: 1.5">מדברים עם בן אדם אחד, מהרעיון הראשון ועד שהחולצות על השולחן במשרד. בלי טיקטים.</p></div>
<div class="ev-card" style="background: #D2B3FC; transform: rotate(-1.5deg)"><h3 style="margin: 0; font-weight: 900; font-size: 32px; line-height: 1.08">המידות?<br>עלינו.</h3><p style="margin: 16px 0 0; font-weight: 500; font-size: 18px; line-height: 1.5">לינק אחד בקבוצה, וכל אחד ממלא את המידה שלו. בלי אקסלים ובלי לרדוף אחרי אף אחד בסלאק.</p></div>
<div class="ev-card" style="background: #fff; transform: rotate(1.5deg)"><h3 style="margin: 0; font-weight: 900; font-size: 32px; line-height: 1.08">הכל מגיע<br>למשרד.</h3><p style="margin: 16px 0 0; font-weight: 500; font-size: 18px; line-height: 1.5">משלוח עד המשרד כלול במחיר, בתאריך שסגרנו מראש. אתם רק מחלקים ולוקחים את הקרדיט.</p></div>
</div>
</div>
</section>

<!-- HOW -->
<section style="background: #D2B3FC; padding: 110px 24px">
<div style="max-width: 1240px; margin: 0 auto; text-align: center">
<h2 style="margin: 0; font-weight: 900; font-size: clamp(42px, 5.4vw, 80px); line-height: 1.04">ככה זה עובד.<br><span class="ev-hl" style="background: #FF6A0D; transform: rotate(-2deg)">בלי באגים.</span></h2>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 32px; margin-top: 64px; text-align: right">
<div class="ev-card" style="background: #fff; display: flex; flex-direction: column; gap: 16px"><span class="ev-num">1</span><h3 style="margin: 0; font-weight: 900; font-size: 28px; line-height: 1.12">מספרים לנו על האירוע</h3><p style="margin: 0; font-weight: 500; font-size: 18px; line-height: 1.5">תאריך, כמה אנשים, ומה הווייב.</p></div>
<div class="ev-card" style="background: #fff; display: flex; flex-direction: column; gap: 16px"><span class="ev-num">2</span><h3 style="margin: 0; font-weight: 900; font-size: 28px; line-height: 1.12">מקבלים הדמיה ראשונה</h3><p style="margin: 0; font-weight: 500; font-size: 18px; line-height: 1.5">תוך 2 ימי עסקים. סבב תיקונים אחד כלול.</p></div>
<div class="ev-card" style="background: #fff; display: flex; flex-direction: column; gap: 16px"><span class="ev-num">3</span><h3 style="margin: 0; font-weight: 900; font-size: 28px; line-height: 1.12">אוספים מידות</h3><p style="margin: 0; font-weight: 500; font-size: 18px; line-height: 1.5">לינק אחד לכל העובדים.</p></div>
<div class="ev-card" style="background: #fff; display: flex; flex-direction: column; gap: 16px"><span class="ev-num">4</span><h3 style="margin: 0; font-weight: 900; font-size: 28px; line-height: 1.12">מדפיסים ושולחים. <bdi dir="ltr" style="white-space: nowrap">Ship it!</bdi></h3><p style="margin: 0; font-weight: 500; font-size: 18px; line-height: 1.5">עד המשרד, בתאריך שסגרנו מראש.</p></div>
</div>
<div style="margin-top: 64px"><span class="ev-stamp" style="font-size: 26px"><svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5 L10 18 L20 6" stroke="#CEF341" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"></path></svg>מדפיסים רק אחרי אישור</span></div>
</div>
</section>

<!-- PRICES -->
<section id="prices" style="position: relative; background: #fff; padding: 120px 24px">
<div class="ev-dots" aria-hidden="true" style="position: absolute; inset: 0"></div>
<div style="position: relative; max-width: 1240px; margin: 0 auto">
<div style="text-align: center">
<span class="ev-tag" style="font-size: 26px; transform: rotate(-2deg)">כמה זה עולה?</span>
<h2 style="margin: 30px 0 0; font-weight: 900; font-size: clamp(42px, 5.4vw, 80px); line-height: 1.04">יותר אנשים.<br><span class="ev-hl" style="background: #CEF341; transform: rotate(-2deg); margin-top: 10px">פחות לחולצה.</span></h2>
<p style="margin: 26px auto 0; font-weight: 700; font-size: 22px; line-height: 1.5; max-width: 760px">המחיר כבר כולל עיצוב, סבב תיקונים, הדפסה ומשלוח עד המשרד. שחקו עם הסרגל:</p>
</div>
<div style="display: flex; flex-wrap: wrap; gap: 48px; align-items: stretch; margin-top: 70px">
<div class="ev-panel" style="flex: 1 1 520px; min-width: 0">
<label for="qty" style="display: block; font-weight: 900; font-size: 26px">כמה אתם בצוות?</label>
<div style="display: flex; align-items: baseline; gap: 12px; margin-top: 12px"><output id="qtyOut" for="qty" style="font-weight: 900; font-size: 84px; line-height: 1">${q}</output><span style="font-weight: 900; font-size: 26px">אנשים</span></div>
<input id="qty" class="ev-rng" type="range" min="${min}" max="${EVENTS_RANGE_MAX}" step="1" value="${q}" aria-label="כמה אנשים בצוות" style="--p: ${pct}%">
<div style="display: flex; justify-content: space-between; font-weight: 700; font-size: 15px"><span>${min}</span><span>100+</span></div>
<div class="ev-seg" role="group" aria-label="סוג העיצוב">
<button type="button" data-mode="team" aria-pressed="true">עיצוב אחד לכל הצוות</button>
<button type="button" data-mode="personal" aria-pressed="false">פורטרט אישי לכל אחד<small>${nis(add)} ₪ נוספים לחולצה</small></button>
</div>
<div class="ev-res" aria-live="polite">
<div><div id="per" style="font-weight: 900; font-size: 76px; line-height: 1">${nis(per)} ₪</div><div id="perL" style="font-weight: 900; font-size: 22px; margin-top: 6px">לחולצה</div></div>
<div id="totBox" style="text-align: left"><div style="font-weight: 700; font-size: 18px">סה״כ</div><div id="tot" style="font-weight: 900; font-size: 42px; line-height: 1.1">${thousands(per*q)} ₪</div><div id="was" class="ev-was"${base<ref?'':' hidden'}><s id="wasP" style="font-weight: 700; font-size: 18px">${nis(ref)} ₪</s><span id="save" class="ev-save">חוסכים ${thousands((ref-base)*q)} ₪</span></div></div>
</div>
<p id="nudge" class="ev-nudge">${next?(next.quantity-q===1?'מגייסים עוד אחד?':'מגייסים עוד '+(next.quantity-q)+'?')+' כל חולצה יורדת ל-'+nis(next.price)+' ₪.':'זה המחיר הכי נמוך שיש לנו. מעל 100? נדבר על סקייל.'}</p>
<a id="calcCta" class="ev-cta ev-wide" href="#offer" style="margin-top: 26px"><span id="calcCtaT">בואו נלביש ${q} אנשים</span>${ARROW}</a>
</div>
<div class="ev-panel" style="flex: 1 1 460px; min-width: 0; background: #FEEB25; display: flex; flex-direction: column">
<h3 style="margin: 0; font-weight: 900; font-size: 30px; line-height: 1.1">ככה המחיר יורד</h3>
<p style="margin: 8px 0 0; font-weight: 500; font-size: 16px">₪ לחולצה · כמות חולצות בהזמנה</p>
<div id="stairs" class="ev-stairs" role="img" aria-label="${attr(stairsLabel)}">
${stairs}
</div>
<ul class="ev-incl">
<li>עיצוב לכל הצוות</li>
<li>סבב תיקונים</li>
<li>הדפסה</li>
<li>משלוח עד המשרד</li>
<li>בלי מקדמה</li>
</ul>
<p class="ev-fine">משלמים רק אחרי שמאשרים את העיצוב · מעל 100 חולצות: הצעה מותאמת · לבן, שחור או אפור · מידות ילדים ומבוגרים באותה הזמנה</p>
</div>
</div>
</div>
</section>

<!-- OFFER -->
<section id="offer" style="position: relative; background: #FF6A0D; padding: 120px 24px">
<div style="max-width: 1240px; margin: 0 auto; display: flex; flex-wrap: wrap; gap: 64px; align-items: flex-start">
<div style="flex: 1 1 440px; min-width: 0">
<span class="ev-tag" style="font-size: 26px; transform: rotate(-3deg)">יאללה, מתחילים</span>
<h2 style="margin: 34px 0 0; font-weight: 900; font-size: clamp(40px, 4.9vw, 74px); line-height: 1.04">ספרו לנו<br>על הצוות.<br><span class="ev-hl" style="background: #fff; border: 5px solid #121212; transform: rotate(-2deg); margin-top: 14px; white-space: nowrap">ההצעה? עלינו.</span></h2>
<p style="margin: 30px 0 0; font-weight: 700; font-size: 22px; line-height: 1.5; max-width: 520px">דקה מכם - ואנחנו חוזרים עם הצעה משתלמת במיוחד, תפורה בדיוק לצוות ולאירוע שלכם.</p>
<ul class="ev-ticks">
<li>בלי התחייבות ובלי מקדמה</li>
<li>משלמים רק אחרי שמאשרים עיצוב</li>
<li>איש קשר אחד, עד שהחולצות במשרד</li>
</ul>
<div style="margin-top: 38px"><a class="ev-wa" href="${wa}" target="_blank" rel="noopener" data-cta-location="contact"><svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="18" fill="#fff"></circle><path d="M9 12a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-5 4v-4a3 3 0 0 1-3-3z" fill="#1DA851"></path><circle cx="14" cy="16" r="1.7" fill="#fff"></circle><circle cx="18" cy="16" r="1.7" fill="#fff"></circle><circle cx="22" cy="16" r="1.7" fill="#fff"></circle></svg><span>דברו איתנו ב-<span dir="ltr">WhatsApp</span></span></a></div>
</div>
<div style="flex: 1 1 540px; min-width: 0">
<form id="leadForm" class="ev-panel" novalidate data-cta-location="order_form" style="position: relative">
<div class="ev-frow">
<label class="ev-fld" id="f-name"><span>איך קוראים לך?</span><input name="name" autocomplete="name" required><em class="ev-err">רגע, חסר שם</em></label>
<label class="ev-fld" id="f-company"><span>באיזו חברה?</span><input name="company" autocomplete="organization" required><em class="ev-err">לאיזו חברה ההצעה?</em></label>
</div>
<div class="ev-frow" style="margin-top: 20px">
<label class="ev-fld" id="f-phone"><span>לאיזה מספר לחזור?</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" style="text-align: right" required><em class="ev-err">המספר נראה חסר - בדקו שוב?</em></label>
<label class="ev-fld" id="f-qty"><span>כמה חולצות בערך?</span><input name="qty" inputmode="numeric" value="${q}" dir="ltr" style="text-align: right"><em id="qtyHint" class="ev-hint">יוצא ${nis(per)} ₪ לחולצה</em></label>
</div>
<fieldset style="border: 0; padding: 0; margin: 24px 0 0; min-width: 0">
<legend style="font-weight: 900; font-size: 18px; padding: 0; margin-bottom: 10px">מה חוגגים? <small style="font-weight: 500; font-size: 14px">לא חובה</small></legend>
<div class="ev-chips">
<label class="ev-chip"><input type="radio" name="event" value="יום גיבוש"><span>יום גיבוש</span></label>
<label class="ev-chip"><input type="radio" name="event" value="השקה"><span>השקה</span></label>
<label class="ev-chip"><input type="radio" name="event" value="פתיחת שנה"><span>פתיחת שנה</span></label>
<label class="ev-chip"><input type="radio" name="event" value="האקתון"><span>האקתון</span></label>
<label class="ev-chip"><input type="radio" name="event" value="חג במשרד"><span>חג במשרד</span></label>
<label class="ev-chip"><input type="radio" name="event" value="משהו אחר"><span>משהו אחר</span></label>
</div>
<label class="ev-fld" id="f-other" hidden style="margin-top: 16px"><span>ספרו בכמה מילים</span><input name="other" maxlength="60" placeholder="למשל: מסיבת אקזיט"></label>
</fieldset>
<div class="ev-frow" style="margin-top: 22px">
<label class="ev-fld"><span>מתי האירוע? <small>לא חובה</small></span><input name="date" type="date"></label>
</div>
<p id="dateNote" class="ev-note" style="margin-top: 14px" aria-live="polite"></p>
<label aria-hidden="true" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap">אתר<input name="website" tabindex="-1" autocomplete="off"></label>
<button type="submit" class="ev-cta ev-submit">יאללה, תפתיעו אותנו${ARROW}</button>
<p class="ev-micro">הפרטים מגיעים אלינו מיד, ונפתחים לכם גם בוואטסאפ · בלי התחייבות · <a href="/privacy-policy" style="text-decoration: underline; text-underline-offset: 3px">מדיניות הפרטיות</a></p>
</form>
<div id="sent" class="ev-panel" hidden style="text-align: center">
<span id="sentTag" class="ev-tag" style="font-size: 22px; transform: rotate(-3deg)">כמעט שם!</span>
<h3 id="sentTitle" style="margin: 26px 0 0; font-weight: 900; font-size: 40px; line-height: 1.1">ההודעה מחכה לכם בוואטסאפ.</h3>
<p id="sentText" style="margin: 14px 0 0; font-weight: 700; font-size: 20px; line-height: 1.5">לוחצים "שלח" - ואנחנו כבר על זה.</p>
<p id="sentSaved" role="status" style="margin: 14px auto 0; max-width: 460px; font-weight: 700; font-size: 16px; line-height: 1.5"></p>
<div style="display: flex; flex-direction: column; align-items: center; gap: 16px; margin-top: 28px">
<a id="sentWa" class="ev-cta" href="${wa}" target="_blank" rel="noopener" data-cta-location="confirmation">פתיחת וואטסאפ${ARROW}</a>
<a id="sentMail" class="ev-mail" href="mailto:${contact.email}" data-cta-location="confirmation" style="font-weight: 700; font-size: 17px">מעדיפים מייל? שולחים את אותם פרטים מכאן</a>
<button id="sentBack" type="button" style="background: none; border: 0; padding: 0; font: 700 16px 'PP Events Rubik', Rubik, 'Arial Hebrew', sans-serif; text-decoration: underline; cursor: pointer; color: #121212">לתקן פרטים</button>
</div>
</div>
</div>
</div>
</section>

<!-- PARTNERS -->
<section id="partners" style="background: #1C2C8C; padding: 110px 24px; color: #fff">
<div style="max-width: 1240px; margin: 0 auto; display: flex; flex-wrap: wrap; align-items: center; gap: 56px">
<div style="flex: 1 1 540px; min-width: 0">
<span class="ev-tag" style="font-size: 26px; transform: rotate(-2deg); box-shadow: 6px 6px 0 #CEF341">לחברות הפקה</span>
<h2 style="margin: 30px 0 0; font-weight: 900; font-size: clamp(42px, 5.4vw, 76px); line-height: 1.04">מפיקים ימי גיבוש?<br><span style="color: #CEF341">בואו נעבוד ביחד.</span></h2>
<p style="margin: 26px 0 0; font-weight: 500; font-size: 21px; line-height: 1.5; max-width: 560px">חולצה בעיצוב אישי היא התוספת שכל קבוצה זוכרת. אתם מביאים את האירוע, אנחנו מעצבים, מדפיסים ושולחים - ואתם מקבלים עמלה על כל הזמנה.</p>
<div style="margin-top: 38px"><a class="ev-cta" href="mailto:${contact.email}?subject=%D7%A9%D7%99%D7%AA%D7%95%D7%A3%20%D7%A4%D7%A2%D7%95%D7%9C%D7%94" data-cta-location="contact">לפרטי שיתוף הפעולה${ARROW}</a></div>
</div>
<div style="flex: 1 1 420px; min-width: 0; position: relative; transform: rotate(3deg)">
${photo('studio-dream','צוות לובש חולצות DREAM TEAM','(max-width: 1000px) 92vw, 560px','loading="lazy" style="box-shadow: 12px 12px 0 #CEF341"')}
</div>
</div>
</section>

<!-- ABOUT -->
<section id="about" style="position: relative; background: #FEEB25; padding: 110px 24px">
<div class="ev-dots" aria-hidden="true" style="position: absolute; inset: 0"></div>
<div style="position: relative; max-width: 900px; margin: 0 auto; text-align: center">
<span class="ev-tag" style="font-size: 26px; transform: rotate(-2deg)">מי אנחנו</span>
<h2 style="margin: 30px 0 0; font-weight: 900; font-size: clamp(38px, 4.8vw, 70px); line-height: 1.08">לא מוכרים עוד חולצה.<br><span class="ev-hl" style="background: #fff; border: 5px solid #121212; transform: rotate(-1.5deg); margin-top: 12px">בונים רגע שאפשר ללבוש.</span></h2>
<p style="margin: 32px auto 0; font-weight: 700; font-size: 21px; line-height: 1.6; max-width: 720px">PARTY PRINT הוא סטודיו ישראלי לעיצוב והדפסה של חולצות ומתנות אישיות. לוקחים תמונות, בדיחות פנימיות ורגעים שרק אתם מבינים - והופכים אותם לעיצוב שאפשר ללבוש. לימי הולדת, למסיבות רווקות, למשפחות, וגם לצוות שלכם.</p>
<div style="margin-top: 36px"><a class="ev-btn2" href="/">לאתר של PARTY PRINT ↖</a></div>
</div>
</section>

<!-- END CARD -->
<section id="endcard" style="position: relative; background: #121212; padding: 130px 24px 100px; color: #fff; text-align: center">
${image('tee-dream-480','','ev-corner','top: 50px; right: 3%; transform: rotate(-10deg)')}
${image('tee-launch-480','','ev-corner','top: 60px; left: 3%; transform: rotate(9deg)')}
${image('tee-costume-480','','ev-corner','bottom: 40px; right: 4%; transform: rotate(8deg)')}
${image('tee-zerobugs-480','','ev-corner','bottom: 50px; left: 4%; transform: rotate(-8deg)')}
<div style="position: relative; max-width: 700px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 32px">
${image('logo-dark-1200','PARTY PRINT','','width: min(640px, 92%); height: auto; display: block')}
<p style="margin: 0; font-weight: 900; font-size: clamp(34px, 3.8vw, 52px); line-height: 1.1">החולצה שכולם ירצו ללבוש.</p>
<a class="ev-cta" href="#offer">בואו נלביש את הצוות${ARROW}</a>
<span dir="ltr" style="display: inline-block; background: #FEEB25; color: #121212; font-family: 'PP Events Fredoka', 'PP Events Rubik', Rubik, sans-serif; font-weight: 700; font-size: 28px; padding: 8px 28px; border-radius: 999px">partyprint.co.il</span>
<p style="margin: 0; font-weight: 500; font-size: 17px; line-height: 1.7">${contact.email} · <span dir="ltr">${phoneLtr}</span><br>בקשת הזמנה ללא חיוב · מדפיסים רק אחרי אישור</p>
</div>
</section>
<div id="sticky" class="ev-sticky"><span style="font-weight: 900; font-size: 15px; line-height: 1.2">החל מ-${nis(lowest)} ₪<br>לחולצה</span><a class="ev-cta" href="#offer">בואו נלביש את הצוות${ARROW}</a></div>`;
}

function tierFloor(tiers:PriceTier[],quantity:number){let floor=tiers[0].quantity;for(const t of tiers)if(quantity>=t.quantity)floor=t.quantity;return floor;}
