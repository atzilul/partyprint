'use client';
import {useEffect} from 'react';
import {quantityBand,track,trackSavedLead} from '@/lib/analytics';
import {validPhone} from '@/lib/contact-validation';

type Tier=[number,number];
type Slot={src:string;small:string;alt:string;tag:string};
export type EventsBehaviorConfig={tiers:Tier[];add:number;ref:number;min:number;max:number;whatsapp:string;email:string;slots:Slot[][]};

/**
 * The behaviour of /events (markup: lib/events-page.ts): the price calculator, the request
 * form that hands its details to WhatsApp, the mobile sticky bar and the rotating hero
 * photos. Ported from the owner's design draft; runs once on the server-rendered markup and
 * cleans up after itself when the visitor leaves the page.
 * The request form saves the request on the server (app/api/events-lead: an open ticket in the
 * admin panel and an email to the managers) and opens WhatsApp with the same details.
 * Measurement: WhatsApp and email links are counted by the site's link listener
 * (lib/analytics.ts); a saved request is a generate_lead, an unsaved one a contact_whatsapp.
 */
export default function EventsBehavior({config}:{config:EventsBehaviorConfig}){
 useEffect(()=>{
  const root=document.querySelector<HTMLElement>('main.ev');
  if(!root||root.dataset.ready)return;
  root.dataset.ready='1';
  const cleanups:(()=>void)[]=[];
  const on=<K extends keyof HTMLElementEventMap>(el:HTMLElement|null|undefined,type:K,fn:(this:HTMLElement,e:HTMLElementEventMap[K])=>void)=>{if(!el)return;el.addEventListener(type,fn as EventListener);cleanups.push(()=>el.removeEventListener(type,fn as EventListener));};
  const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T|null;
  const {tiers,add:ADD,ref:REF,min:MIN,max:MAX,whatsapp:WA,email:MAIL}=config;
  const fmt=(n:number)=>String(Math.round(n*100)/100).replace(/\B(?=(\d{3})+(?!\d))/g,',');
  const tierFor=(q:number)=>{let p=tiers[0][1];for(const t of tiers)if(q>=t[0])p=t[1];return p;};
  const nextTier=(q:number)=>tiers.find(t=>t[0]>q)||null;
  let mode:'team'|'personal'='team',formQtyTouched=false;
  const qty=$<HTMLInputElement>('qty'),form=$<HTMLFormElement>('leadForm');
  const fq=form?.elements.namedItem('qty') as HTMLInputElement|null;
  const text=(id:string,value:string)=>{const el=$(id);if(el)el.textContent=value;};
  const hide=(id:string,hidden:boolean)=>{const el=$(id);if(el)el.hidden=hidden;};

  function hint(q:number){
   if(!$('qtyHint'))return;
   if(!q||q<MIN){text('qtyHint','מתחילים מ-'+MIN+' חולצות');return;}
   if(q>100){text('qtyHint','מעל 100: הצעה מותאמת');return;}
   text('qtyHint','יוצא '+fmt(tierFor(q)+(mode==='personal'?ADD:0))+' ₪ לחולצה');
  }
  function render(){
   if(!qty)return;
   const raw=+qty.value,over=raw>100,q=over?100:raw,add=mode==='personal'?ADD:0,base=tierFor(q),per=base+add;
   qty.style.setProperty('--p',((raw-MIN)/(MAX-MIN)*100).toFixed(1)+'%');
   qty.setAttribute('aria-valuetext',over?'יותר מ-100 אנשים':q+' אנשים');
   text('qtyOut',over?'100+':String(q));
   if(over){
    text('per','הצעה');text('perL','מותאמת לסקייל שלכם');hide('totBox',true);hide('was',true);
    text('nudge','מעל 100? זה כבר סקייל - נכין לכם הצעה מותאמת.');
   }else{
    hide('totBox',false);text('per',fmt(per)+' ₪');text('perL','לחולצה');text('tot',fmt(per*q)+' ₪');
    if(base<REF&&mode==='team'){hide('was',false);text('wasP',fmt(REF+add)+' ₪');text('save','חוסכים '+fmt((REF-base)*q)+' ₪');}else hide('was',true);
    const nt=nextTier(q);
    if(nt){const d=nt[0]-q;text('nudge',(d===1?'מגייסים עוד אחד?':'מגייסים עוד '+d+'?')+' כל חולצה יורדת ל-'+fmt(nt[1]+add)+' ₪.');}
    else text('nudge','זה המחיר הכי נמוך שיש לנו. מעל 100? נדבר על סקייל.');
   }
   const st=root!.querySelectorAll<HTMLElement>('.ev-stair');let lit=-1;
   st.forEach((s,i)=>{if(q>=+(s.getAttribute('data-min')||0))lit=i;});
   st.forEach((s,i)=>s.classList.toggle('ev-on',i===lit));
   text('calcCtaT','בואו נלביש '+(over?'100+':q)+' אנשים');
   if(fq&&!formQtyTouched)fq.value=over?'100+':String(q);
   hint(over?101:q);
  }
  on(qty,'input',render);
  root.querySelectorAll<HTMLButtonElement>('.ev-seg button').forEach((button,_,all)=>on(button,'click',()=>{
   mode=button.getAttribute('data-mode')==='personal'?'personal':'team';
   all.forEach(b=>b.setAttribute('aria-pressed',b===button?'true':'false'));
   render();
  }));

  if(form&&fq){
   on(fq,'input',()=>{formQtyTouched=true;const n=parseInt(fq.value.replace(/\D/g,''),10);hint(/\+/.test(fq.value)?101:n);});
   const other=$('f-other');
   form.querySelectorAll<HTMLInputElement>('input[name=event]').forEach(radio=>on(radio,'change',()=>{const show=radio.value==='משהו אחר'&&radio.checked;if(other){other.hidden=!show;if(show)other.querySelector('input')?.focus();}}));
   const dateIn=form.elements.namedItem('date') as HTMLInputElement,note=$('dateNote');
   on(dateIn,'change',()=>{
    if(!note)return;note.classList.remove('ev-show');if(!dateIn.value)return;
    const today=new Date();today.setHours(0,0,0,0);const d=(new Date(dateIn.value+'T00:00:00').getTime()-today.getTime())/864e5;
    if(d<0){note.textContent='התאריך הזה כבר עבר - שווה לבדוק שוב.';note.classList.add('ev-show');}
    else if(d<14){note.textContent='פחות משבועיים לאירוע? שלחו עכשיו - נבדוק יחד מה אפשר להספיק.';note.classList.add('ev-show');}
   });
   const bad=(id:string,state:boolean)=>{$(id)?.classList.toggle('ev-bad',state);return state;};
   const field=(name:string)=>(form.elements.namedItem(name) as HTMLInputElement|null)?.value.trim()||'';
   const message=()=>{
    const ev=form.querySelector<HTMLInputElement>('input[name=event]:checked');
    const lines=['היי PARTY PRINT! רוצים הצעה לחולצות לצוות.','','שם: '+field('name'),'חברה: '+field('company'),'טלפון: '+field('phone')];
    if(field('qty'))lines.push('כמה חולצות: '+field('qty'));
    lines.push('סגנון: '+(mode==='personal'?'פורטרט אישי לכל אחד':'עיצוב אחד לכל הצוות'));
    if(ev)lines.push('מה חוגגים: '+ev.value+(ev.value==='משהו אחר'&&field('other')?' - '+field('other'):''));
    const date=field('date');if(date){const p=date.split('-');lines.push('תאריך האירוע: '+p[2]+'.'+p[1]+'.'+p[0]);}
    lines.push('','(נשלח מהדף לחברות)');
    return lines.join('\n');
   };
   // One id per request: sending again after "לתקן פרטים" updates the same ticket instead of opening another.
   const leadId=typeof crypto!=='undefined'&&'randomUUID' in crypto?crypto.randomUUID():'';
   let attempt=0;
   const sentState=(state:'pending'|'saved'|'failed')=>{
    const saved=state==='saved';
    text('sentTag',saved?'יש!':'כמעט שם!');
    text('sentTitle',saved?'קיבלנו את הפרטים.':'ההודעה מחכה לכם בוואטסאפ.');
    text('sentText',saved?'נחזור אליכם בהקדם. ההודעה מחכה לכם גם בוואטסאפ, אם תרצו להמשיך משם.':'לוחצים "שלח" - ואנחנו כבר על זה.');
    text('sentSaved',state==='failed'?'לא הצלחנו לשמור את הפרטים באתר. שלחו את ההודעה בוואטסאפ כדי שנקבל אותה.':'');
   };
   // Measurement: a request the server confirmed is a lead (generate_lead, deduplicated per request);
   // one it could not save still went to WhatsApp, so it counts as a WhatsApp contact.
   const leadParams=()=>{
    const n=parseInt(field('qty').replace(/\D/g,''),10),q=Number.isFinite(n)&&n>=1?Math.min(n,100):0;
    const per=q?tierFor(q)+(mode==='personal'?ADD:0):0;
    return {request_mode:'lead',package_type:'team',...(q?{quantity_band:quantityBand(q),value:Math.min(per*q,100000),currency:'ILS',num_items:q}:{})};
   };
   const save=(current:number)=>{
    if(!leadId){sentState('failed');track('contact_whatsapp',{cta_location:'order_form'});return;}
    const ev=form.querySelector<HTMLInputElement>('input[name=event]:checked');
    fetch('/api/events-lead',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,body:JSON.stringify({
     id:leadId,name:field('name'),company:field('company'),phone:field('phone'),quantity:field('qty'),style:mode,
     occasion:ev?.value||'',other:field('other'),eventDate:field('date'),website:field('website'),
    })}).then(async response=>{
     const body=await response.json().catch(()=>null) as {saved?:boolean}|null;
     if(current!==attempt)return;
     if(response.ok&&body?.saved){sentState('saved');void trackSavedLead(leadId,leadParams());}
     else{sentState('failed');track('contact_whatsapp',{cta_location:'order_form'});}
    }).catch(()=>{if(current===attempt){sentState('failed');track('contact_whatsapp',{cta_location:'order_form'});}});
   };
   on(form,'submit',e=>{
    e.preventDefault();
    const b1=bad('f-name',!field('name')),b2=bad('f-company',!field('company')),b3=bad('f-phone',!validPhone(field('phone')));
    if(b1||b2||b3){form.querySelector<HTMLInputElement>('.ev-bad input')?.focus();return;}
    const msg=message(),wa='https://wa.me/'+WA+'?text='+encodeURIComponent(msg);
    const sentWa=$<HTMLAnchorElement>('sentWa'),sentMail=$<HTMLAnchorElement>('sentMail');
    if(sentWa)sentWa.href=wa;
    if(sentMail)sentMail.href='mailto:'+MAIL+'?subject='+encodeURIComponent('הצעה לחולצות לצוות - '+field('company'))+'&body='+encodeURIComponent(msg);
    attempt++;sentState('pending');save(attempt);
    // WhatsApp opens inside the click itself, so the browser does not block it; the save runs alongside.
    try{window.open(wa,'_blank','noopener');}catch{}
    form.hidden=true;const sent=$('sent');if(sent){sent.hidden=false;sent.scrollIntoView({behavior:'smooth',block:'center'});}
   });
   form.querySelectorAll<HTMLInputElement>('.ev-fld input').forEach(input=>on(input,'input',()=>input.closest('.ev-fld')?.classList.remove('ev-bad')));
   on($('sentBack'),'click',()=>{hide('sent',true);form.hidden=false;});
  }

  // Mobile sticky bar: shown while none of the hero, the form or the end card is on screen.
  const sticky=$('sticky');
  if(sticky&&'IntersectionObserver' in window){
   const seen:Record<string,boolean>={};
   const io=new IntersectionObserver(entries=>{
    entries.forEach(x=>{seen[x.target.id]=x.isIntersecting;});
    sticky.classList.toggle('ev-show',!seen.hero&&!seen.offer&&!seen.endcard);
   });
   ['hero','offer','endcard'].forEach(id=>{const el=$(id);if(el)io.observe(el);});
   cleanups.push(()=>io.disconnect());
  }
  render();

  // The hero's two frames flip through the example photos.
  const A=$('slotA'),B=$('slotB');
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  if(A&&B&&!reduced&&config.slots.length>1){
   const sizes=[A,B].map(el=>el.querySelector('img')?.getAttribute('sizes')||'');
   config.slots.forEach(pair=>pair.forEach((x,i)=>{const im=new Image();im.sizes=sizes[i];im.srcset=x.small+' 640w, '+x.src+' 1080w';im.src=x.src;}));
   let i=0,visible=true;const timers:number[]=[];
   const swap=(el:HTMLElement,d:Slot)=>{
    el.classList.remove('ev-back');el.classList.add('ev-flip');
    timers.push(window.setTimeout(()=>{const im=el.querySelector('img'),tg=el.querySelector('.ev-tag');if(im){im.srcset=d.small+' 640w, '+d.src+' 1080w';im.src=d.src;im.alt=d.alt;}if(tg)tg.textContent=d.tag;el.classList.add('ev-back');el.classList.remove('ev-flip');},300));
   };
   const tick=()=>{if(document.hidden||!visible)return;i=(i+1)%config.slots.length;swap(A,config.slots[i][0]);timers.push(window.setTimeout(()=>swap(B,config.slots[i][1]),220));};
   const interval=window.setInterval(tick,3600);
   cleanups.push(()=>{window.clearInterval(interval);timers.forEach(t=>window.clearTimeout(t));});
   const hero=$('hero');
   if(hero&&'IntersectionObserver' in window){const heroIo=new IntersectionObserver(es=>{visible=es[0].isIntersecting;});heroIo.observe(hero);cleanups.push(()=>heroIo.disconnect());}
  }
  return ()=>{cleanups.forEach(fn=>fn());delete root.dataset.ready;};
 },[config]);
 return null;
}
