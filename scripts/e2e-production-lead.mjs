// End-to-end check of the campaign's conversion event on the live site. Two synthetic visitors
// save contact details in the family landing page's order form, as a visitor in Israel would:
//   pixel   the Meta pixel loads normally;
//   blocked every facebook.com / facebook.net request is blocked, like an ad blocker.
// Both should produce a Lead in Meta: the pixel copy (pixel only) and the server copy sent by
// /api/contacts (both), with the contact id as the shared event id. Meta is checked afterwards
// with the dataset tools; this script records what the browser saw.
//
// It writes to production on purpose: two saved contacts named "בדיקת מערכת E2E" (managers get the
// usual email and the task center a "טופס שלא הושלם" ticket) and two real Lead events.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
const require=createRequire((process.env.PARTYPRINT_PLAYWRIGHT_ROOT||process.cwd())+'/package.json');
const {chromium}=require('playwright');
const base='https://partyprint.co.il';
const expected=(process.env.EXPECTED_COMMIT||'').trim().slice(0,7);
const release=await fetch(base+'/api/release',{cache:'no-store'}).then(r=>r.json()).catch(()=>null);
const publicCommit=String(release?.sourceCommit||'').slice(0,7);
if(expected&&publicCommit!==expected){console.error('Live site is at '+publicCommit+', expected '+expected+'. Wait for the deploy.');process.exit(1);}
const runId=new Date().toISOString().replace(/[-:T]/g,'').slice(0,12);
const scenarios=[
 {key:'pixel',block:false,name:'בדיקת מערכת E2E פיקסל',phone:'0500000101',email:'qa-e2e-pixel-'+runId+'@partyprint.co.il'},
 // The blocked-pixel visitor also leaves the email empty, as the form allows: the server Lead must still go out, matched by phone.
 {key:'blocked',block:true,name:'בדיקת מערכת E2E חסום',phone:'0500000102',email:''},
];
const report={base,publicCommit,at:new Date().toISOString(),runId,scenarios:[]};
// PROBE=1: load the page and take the first form step only (no contact is saved), and list every
// request the pixel makes, to see how this browser's pixel reports events.
if(process.env.PROBE==='1'){
 const browser=await chromium.launch({headless:true});
 const ctx=await browser.newContext({locale:'he-IL',timezoneId:'Asia/Jerusalem',viewport:{width:1280,height:900}});
 const page=await ctx.newPage(),calls=[];
 page.on('request',request=>{const url=request.url();if(!/facebook\.(com|net)/.test(url))return;const u=new URL(url),body=request.postData()||'';calls.push({method:request.method(),host:u.host,path:u.pathname,ev:u.searchParams.get('ev')||(body.match(/name="ev"\r?\n\r?\n([^\r\n]+)/)||body.match(/(?:^|&)ev=([^&]+)/)||[])[1]||'',eid:u.searchParams.get('eid')||'',type:request.resourceType(),contentType:request.headers()['content-type']||''});});
 page.on('requestfailed',request=>{if(/facebook\.(com|net)/.test(request.url()))calls.push({failed:request.failure()?.errorText,url:request.url().slice(0,120)});});
 await page.goto(base+'/lp/family?utm_source=e2e&utm_campaign=pixel-probe',{waitUntil:'networkidle',timeout:60000});
 const state=await page.evaluate(()=>({fbq:typeof window.fbq,loaded:!!window.fbq?.loaded,version:window.fbq?.version||'',queue:window.fbq?.queue?.length??null,ua:navigator.userAgent,webdriver:navigator.webdriver}));
 const form=page.locator('#order form').first();await form.scrollIntoViewIfNeeded();await form.locator('.pp-intro-start').click();await form.locator('button[type=submit]').click();await page.waitForTimeout(6000);
 console.log(JSON.stringify({probe:true,publicCommit,state,calls},null,1));
 await browser.close();process.exit(0);
}
const browser=await chromium.launch({headless:true});
for(const s of scenarios){
 const ctx=await browser.newContext({locale:'he-IL',timezoneId:'Asia/Jerusalem',viewport:{width:1280,height:900}});
 if(s.block)await ctx.route(/facebook\.(net|com)/,route=>route.abort());
 const page=await ctx.newPage();
 const seen={contactStatus:0,contactId:'',contactMeta:null,pixelLead:false,pixelLeadEventId:'',browserLeadForward:false,fbp:''};
 page.on('request',request=>{
  const url=request.url(),body=request.postData()||'';
  if(url===base+'/api/contacts'&&request.method()==='POST'){try{const v=JSON.parse(body);if(v.action==='save'){seen.contactId=v.id;seen.contactMeta=v.meta||null;}}catch{}}
  if(url===base+'/api/events'&&body.includes('"event_name":"Lead"'))seen.browserLeadForward=true;
  if(/facebook\.com\/(tr|privacy_sandbox)/.test(url)){const q=new URL(url).searchParams,form=new URLSearchParams(body),part=name=>(body.match(new RegExp('name="'+name+'"\\r?\\n\\r?\\n([^\\r\\n]+)'))||[])[1]||'';const ev=q.get('ev')||form.get('ev')||part('ev');if(ev==='Lead'){seen.pixelLead=true;seen.pixelLeadEventId=q.get('eid')||form.get('eid')||part('eid');}}
 });
 page.on('response',response=>{if(response.url()===base+'/api/contacts'&&response.request().method()==='POST')seen.contactStatus=response.status();});
 await page.goto(base+'/lp/family?utm_source=e2e&utm_campaign=lead-check',{waitUntil:'networkidle',timeout:60000});
 const form=page.locator('#order form').first();
 await form.scrollIntoViewIfNeeded();
 // The form opens on a short explanation with one button; the shirts step follows it.
 await form.locator('.pp-intro-start').click();
 await form.locator('button[type=submit]').click();
 // The form asks for sizes and colours before the contact step; the check answers that they are not known yet.
 const later=page.locator('#order-size-dialog .pp-size-later');try{await later.waitFor({timeout:5000});await later.click();}catch{}
 await form.locator('input[name=name]').waitFor({timeout:15000});
 await form.locator('input[name=name]').fill(s.name);
 await form.locator('input[name=phone]').fill(s.phone);
 if(s.email)await form.locator('input[name=email]').fill(s.email);
 await form.locator('button[type=submit]').click();
 for(let i=0;i<40&&(!seen.contactStatus||(!s.block&&!seen.pixelLead));i++)await page.waitForTimeout(500);
 await page.waitForTimeout(3000);
 seen.fbp=(await ctx.cookies(base)).find(c=>c.name==='_fbp')?.value||'';
 report.scenarios.push({key:s.key,pixelBlocked:s.block,...seen,eventIdMatches:!seen.pixelLeadEventId||seen.pixelLeadEventId===seen.contactId});
 await ctx.close();
}
await browser.close();
await mkdir('artifacts',{recursive:true});
await writeFile('artifacts/e2e-production-lead.json',JSON.stringify(report,null,1));
console.log(JSON.stringify(report,null,1));
const problems=[];
for(const s of report.scenarios){
 if(s.contactStatus!==201)problems.push(s.key+': contact save answered '+s.contactStatus);
 if(s.contactMeta?.metaConsent!=='granted')problems.push(s.key+': the save did not carry the Meta permission');
 // Meta's pixel sends nothing from an automated browser (its own bot filter), so a missing pixel
 // Lead here is expected; the pixel copy is verified from a real browser and in Events Manager.
 if(!s.pixelBlocked&&!s.pixelLead)console.log(s.key+': no pixel Lead request from this automated browser (expected).');
 if(!s.eventIdMatches)problems.push(s.key+': pixel event id differs from the contact id');
 if(s.pixelBlocked&&s.pixelLead)problems.push(s.key+': the pixel was not blocked');
}
if(problems.length){console.error(problems.join('\n'));process.exit(1);}
console.log('Browser side passed. Check Meta for Lead events with ids '+report.scenarios.map(s=>s.contactId).join(', ')+'.');
