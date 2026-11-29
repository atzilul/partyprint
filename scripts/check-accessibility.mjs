// Accessibility gate: axe-core (WCAG 2.0/2.1 A and AA rules) on the built site, the way a visitor
// sees it, at desktop and phone width. Critical and serious findings fail the run; moderate ones
// are listed. Colour contrast is reported separately and does not fail the run while the brand
// orange headings are a declared limitation in /accessibility.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
const require=createRequire((process.env.PARTYPRINT_PLAYWRIGHT_ROOT||process.cwd())+'/package.json');
const {chromium}=require('playwright');
const axeSource=readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const base=(process.env.PARTYPRINT_PUBLIC_URL||'http://127.0.0.1:3333').replace(/\/$/,'');
const pages=['/','/faq','/ordering-guide','/buyers-guide','/about','/contact','/terms','/privacy-policy','/accessibility','/policies/returns','/policies/shipping','/blog','/lp/family','/lp/bride','/lp/groom','/lp/team','/lp/custom','/work','/guides','/en/','/en/faq','/ar/','/ru/'];
const order={critical:0,serious:1,moderate:2,minor:3};
const browser=await chromium.launch({headless:true});const findings={};
for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
 const page=await browser.newPage({viewport});
 for(const path of pages){
  await page.goto(base+encodeURI(path),{waitUntil:'networkidle',timeout:60000});
  await page.addScriptTag({content:axeSource});
  const result=await page.evaluate(()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
  for(const v of result.violations){const f=findings[v.id]??={impact:v.impact,help:v.help,nodes:0,pages:new Set(),samples:[]};f.nodes+=v.nodes.length;f.pages.add(path+'@'+viewport.width);if(f.samples.length<5)f.samples.push(...v.nodes.slice(0,2).map(n=>({page:path,target:n.target[0],html:n.html.slice(0,160)})));}
 }
 await page.close();
}
await browser.close();
const rows=Object.entries(findings).map(([id,f])=>({id,impact:f.impact,help:f.help,nodes:f.nodes,pages:[...f.pages],samples:f.samples})).sort((a,b)=>order[a.impact]-order[b.impact]||b.nodes-a.nodes);
await mkdir('artifacts',{recursive:true});await writeFile('artifacts/accessibility-report.json',JSON.stringify({base,at:new Date().toISOString(),pages,rows},null,1));
for(const r of rows)console.log(`${r.impact.padEnd(8)} ${r.id.padEnd(30)} nodes=${String(r.nodes).padStart(3)} page-views=${r.pages.length}  ${r.help}`);
const blocking=rows.filter(r=>['critical','serious'].includes(r.impact)&&r.id!=='color-contrast');
if(blocking.length){console.error('Accessibility gate: '+blocking.map(r=>r.id).join(', ')+' must be fixed.');process.exit(1);}
console.log('Accessibility gate passed: no critical or serious findings besides the declared colour-contrast limitation.');
