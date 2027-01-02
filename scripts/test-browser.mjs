import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium, webkit } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const origin='http://127.0.0.1:4173';
const server=spawn('python3',['-m','http.server','4173','--directory','dist'],{stdio:'ignore'});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function waitForServer(){
 for(let i=0;i<40;i++){
  try{const response=await fetch(origin);if(response.ok)return;}catch(_){}
  await wait(250);
 }
 throw new Error('The local BasePay build did not start.');
}
async function blockUnneededThirdParties(page){
 await page.route('https://vemddzmdagamlvbiorvq.supabase.co/**',route=>route.abort());
 await page.route('https://fonts.googleapis.com/**',route=>route.abort());
 await page.route('https://fonts.gstatic.com/**',route=>route.abort());
}
async function noHorizontalOverflow(page,label){
 const dimensions=await page.evaluate(()=>({
  viewport:document.documentElement.clientWidth,
  document:document.documentElement.scrollWidth,
  body:document.body.scrollWidth
 }));
 assert.ok(dimensions.document<=dimensions.viewport+1&&dimensions.body<=dimensions.viewport+1,
  label+' has horizontal overflow: '+JSON.stringify(dimensions));
}
async function noLandingOverlap(page,label){
 const result=await page.evaluate(()=>{
  const start=document.getElementById('bp-start'),quick=document.querySelector('.landing-quick-start');
  if(!start||!quick||quick.getBoundingClientRect().width===0)return {checked:false};
  const a=start.getBoundingClientRect(),b=quick.getBoundingClientRect();
  return {checked:true,overlap:a.bottom>b.top+1};
 });
 if(result.checked)assert.equal(result.overlap,false,label+' has an overlapping hero CTA and first-action section.');
}
async function verifyLocalLinks(page,label){
 const links=await page.locator('a[href]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href')).filter(Boolean));
 const checked=new Set();
 for(const href of links){
  if(href.startsWith('#')||/^(mailto:|tel:|javascript:|data:)/i.test(href))continue;
  let url;
  try{url=new URL(href,origin);}catch(_){continue;}
  if(![origin,'https://basepay.org.uk','http://basepay.org.uk','https://www.basepay.org.uk'].includes(url.origin))continue;
  let path=decodeURIComponent(url.pathname);
  const candidates=[path];
  if(path.endsWith('/'))candidates.push(path+'index.html');
  else if(!/\.[a-z0-9]+$/i.test(path))candidates.push(path+'.html');
  const key=path+url.search;
  if(checked.has(key))continue;
  checked.add(key);
  let ok=false;
  for(const candidate of candidates){
   try{const response=await page.request.get(origin+candidate+url.search);if(response.ok()){ok=true;break;}}catch(_){}
  }
  assert.ok(ok,label+' contains a broken local link: '+href);
 }
}
async function axeScan(page,label){
 const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
 const blocking=result.violations;
 if(result.violations.length){
  console.log(label+' axe findings: '+result.violations.map(v=>v.id+' ('+v.impact+')').join(', '));
  for(const violation of result.violations)for(const node of violation.nodes)console.log(JSON.stringify({id:violation.id,target:node.target,summary:node.failureSummary}));
 }
 assert.equal(blocking.length,0,label+' has accessibility violations: '+blocking.map(v=>v.id).join(', '));
}
try{
 await waitForServer();
 for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844},isMobile:name==='WebKit',hasTouch:name==='WebKit',serviceWorkers:'block'});
   const page=await context.newPage();
   await page.addInitScript(()=>{
    window.__basepayCLS=0;
    try{new PerformanceObserver(list=>list.getEntries().forEach(entry=>{if(!entry.hadRecentInput)window.__basepayCLS+=entry.value;})).observe({type:'layout-shift',buffered:true});}catch(_){}
   });
   await blockUnneededThirdParties(page);
   const pageErrors=[];
   page.on('pageerror',error=>pageErrors.push(error.message));
   await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
   await page.waitForLoadState('load');
   await page.waitForTimeout(300);
   await verifyLocalLinks(page,name+' homepage');
   const performanceMetrics=await page.evaluate(()=>{
    const nav=performance.getEntriesByType('navigation')[0];
    const local=performance.getEntriesByType('resource').filter(entry=>new URL(entry.name).origin===location.origin);
    return {
     domContentLoadedMs:nav?.domContentLoadedEventEnd||0,
     loadMs:nav?.loadEventEnd||0,
     localTransferBytes:local.reduce((sum,entry)=>sum+(entry.transferSize||0),0),
     localResourceCount:local.length,
     cumulativeLayoutShift:window.__basepayCLS||0
    };
   });
   assert.ok(performanceMetrics.domContentLoadedMs>0&&performanceMetrics.domContentLoadedMs<5000,name+' homepage DOM content load exceeded the 5s smoke-test budget.');
   assert.ok(performanceMetrics.loadMs>0&&performanceMetrics.loadMs<10000,name+' homepage load exceeded the 10s smoke-test budget.');
   assert.ok(performanceMetrics.localTransferBytes<5000000,name+' local homepage assets exceeded the 5MB transfer budget.');
   assert.ok(performanceMetrics.cumulativeLayoutShift<0.1,name+' homepage cumulative layout shift exceeded 0.1.');
   console.log(name+' homepage performance: '+JSON.stringify(performanceMetrics));
   await page.waitForSelector('#bp-start');
   await page.waitForTimeout(300);
   const widths=[320,375,390,414,768,820,1024,1440];
   for(const width of widths){
    await page.setViewportSize({width,height:900});
    await noHorizontalOverflow(page,name+' homepage at '+width+'px');
    await noLandingOverlap(page,name+' homepage at '+width+'px');
   }
   await page.setViewportSize({width:320,height:700});
   const firstActionTop=await page.locator('.landing-quick-start').evaluate(node=>node.getBoundingClientRect().top);
   assert.ok(firstActionTop<700,name+' first-time actions must appear within the first mobile viewport.');
   await page.setViewportSize({width:640,height:900});
   await page.evaluate(()=>{document.documentElement.style.zoom='2';});
   await noHorizontalOverflow(page,name+' homepage at 200% zoom');
   await page.evaluate(()=>{document.documentElement.style.zoom='';});
   await page.setViewportSize({width:390,height:844});
   const cta=page.getByRole('button',{name:/get started/i});
   assert.equal(await cta.count(),1,name+' must expose one accessible primary CTA.');
   const box=await cta.boundingBox();
   assert.ok(box&&box.height>=44,name+' primary CTA must have a 44px touch target.');
   const quickLinks=page.locator('.landing-quick-link');
   assert.equal(await quickLinks.count(),5,name+' must show all five first-time actions.');
   const quickHeights=await quickLinks.evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().height));
   assert.ok(quickHeights.every(height=>height>=44),name+' first-time action links must meet the 44px touch-target minimum.');
   for(const label of [/Try today.{0,1}s Daily Dilemma/i,/Check a payslip/i,/Estimate Plan 5 repayments/i,/Explore an ISA/i,/Build a simple budget/i]){
    assert.equal(await page.getByRole('link',{name:label}).count(),1,name+' must expose a clearly named first-time action: '+label);
   }
   await page.keyboard.press('Tab');
   assert.ok(await page.evaluate(()=>document.activeElement?.classList.contains('skip-link')),name+' keyboard navigation must reach the skip link first.');
   let focusedId='';
   for(let i=0;i<20&&focusedId!=='bp-start';i++){
    await page.keyboard.press('Tab');
    focusedId=await page.evaluate(()=>document.activeElement?.id||'');
   }
   assert.equal(focusedId,'bp-start',name+' keyboard navigation must reach the primary CTA.');
   const focusOutline=await page.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle);
   assert.notEqual(focusOutline,'none',name+' primary CTA must show a visible keyboard focus indicator.');
   await page.evaluate(()=>{document.documentElement.dataset.theme='dark';});
   await axeScan(page,name+' homepage dark theme');
   await page.evaluate(()=>{document.documentElement.dataset.theme='light';});
   await page.waitForTimeout(100);
   const ctaState=await page.locator('#bp-start').evaluate(button=>({
    disabled:button.disabled,color:getComputedStyle(button).color,background:getComputedStyle(button).backgroundColor,
    opacity:getComputedStyle(button).opacity,parentOpacity:getComputedStyle(button.parentElement).opacity
   }));
   console.log(name+' CTA light-theme state: '+JSON.stringify(ctaState));
   await axeScan(page,name+' homepage light theme');
   await page.keyboard.press('Enter');
   await page.waitForFunction(()=>!document.getElementById('app')?.classList.contains('hide'),{timeout:12000});
   await page.waitForSelector('#bp-daily-dilemma',{state:'visible',timeout:8000});
   await page.waitForFunction(()=>document.activeElement?.closest('#bp-daily-dilemma')||document.activeElement?.id==='bp-dilemma-title',{timeout:8000});
   const focus=await page.evaluate(()=>{
    const active=document.activeElement;
    return {id:active?.id,insideDilemma:!!active?.closest('#bp-daily-dilemma')};
   });
   assert.ok(focus.insideDilemma||focus.id==='bp-dilemma-title',name+' startup must focus the first Daily Dilemma activity.');
   for(const width of widths){
    await page.setViewportSize({width,height:900});
    await noHorizontalOverflow(page,name+' simulator at '+width+'px');
   }
   await page.setViewportSize({width:390,height:844});
   await axeScan(page,name+' simulator');
   const simulatorTabs=await page.locator('#app .tabbtn').evaluateAll(nodes=>nodes.map((node,index)=>({index,label:node.innerText.trim()})));
   for(const tab of simulatorTabs){
    const tabButton=page.locator('#app .tabbtn').nth(tab.index);
    if(await tabButton.isEnabled()){
     await tabButton.click();
     await page.waitForTimeout(80);
     await noHorizontalOverflow(page,name+' simulator '+tab.label);
     await axeScan(page,name+' simulator '+tab.label);
    }
   }
   if(simulatorTabs.length)await page.locator('#app .tabbtn').first().click();
   const numericFields=await page.locator('#app input[type="number"]').evaluateAll(nodes=>nodes.map(input=>({
    id:input.id,min:input.getAttribute('min'),max:input.getAttribute('max'),step:input.getAttribute('step'),
    described:input.getAttribute('aria-describedby'),bound:input.dataset.bpValidationBound,labelled:!!(input.labels&&input.labels.length)||!!input.getAttribute('aria-label')||!!input.getAttribute('aria-labelledby')
   })));
   assert.ok(numericFields.length>0,name+' simulator must expose its numeric practice fields.');
   assert.ok(numericFields.every(field=>field.id&&field.min!==null&&field.max!==null&&field.step!==null&&field.described&&field.bound==='true'&&field.labelled),
    name+' every simulator numeric input must have limits and an associated accessible error.');
   const firstNumericId=await page.locator('#app input[type="number"]:not(:disabled)').first().getAttribute('id');
   const invalidField=await page.evaluate(id=>{
    const input=document.getElementById(id),min=Number(input.min);
    input.value=String(min-1);
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('blur'));
    const error=document.getElementById(id+'-bp-error');
    const invalid={flag:input.getAttribute('aria-invalid'),message:error?.textContent,visible:!!error&&!error.hidden};
    input.value=String(min);
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('blur'));
    return {invalid,cleared:!input.hasAttribute('aria-invalid')&&!!error?.hidden};
   },firstNumericId);
   assert.equal(invalidField.invalid.flag,'true',name+' must flag a negative simulator value.');
   assert.ok(invalidField.invalid.message&&invalidField.invalid.visible,name+' must show an inline error beside the invalid simulator field.');
   assert.equal(invalidField.cleared,true,name+' must clear the error when the value is corrected.');
   const standalonePage=await context.newPage();
   await blockUnneededThirdParties(standalonePage);
   const standaloneErrors=[];
   standalonePage.on('pageerror',error=>standaloneErrors.push(error.message));
   await standalonePage.goto(origin+'/?dilemma=today',{waitUntil:'domcontentloaded'});
   await standalonePage.waitForSelector('#bp-dilemma-standalone');
   await standalonePage.waitForSelector('#bp-daily-dilemma .bp-dilemma',{state:'visible',timeout:8000});
   assert.ok((await standalonePage.locator('#bp-daily-dilemma').innerText()).includes('The Daily Dilemma'),name+' standalone Daily Dilemma must render without waiting for Supabase.');
   await standalonePage.locator('#bp-daily-dilemma [data-choice="0"]').click();
   await standalonePage.waitForFunction(()=>document.getElementById('bp-daily-dilemma')?.innerText.includes('Saved on this device'));
   assert.equal(await standalonePage.locator('#bp-daily-dilemma [data-choice]').count(),0,name+' must prevent duplicate Daily Dilemma votes after a choice is saved locally.');
   assert.deepEqual(standaloneErrors,[],name+' standalone Daily Dilemma must not throw JavaScript errors.');
   await verifyLocalLinks(standalonePage,name+' standalone Daily Dilemma');
   await standalonePage.close();
   await page.setViewportSize({width:640,height:900});
   await page.evaluate(()=>{document.documentElement.style.zoom='2';});
   await noHorizontalOverflow(page,name+' homepage at 200% zoom');
   await page.evaluate(()=>{document.documentElement.style.zoom='';});
   await page.emulateMedia({reducedMotion:'reduce'});
   const motion=await page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior);
   assert.equal(motion,'auto',name+' must respect reduced motion.');
   assert.deepEqual(pageErrors,[],name+' must not throw uncaught page errors.');
   await context.close();
  }finally{await browser.close();}
 }
 // Scan standalone calculators, legal pages and safeguarding pages as well as the homepage.
 {
  const browser=await chromium.launch({headless:true});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
   const page=await context.newPage();await blockUnneededThirdParties(page);
   for(const path of ['/payslip-checker.html','/plan5-estimator.html','/minimum-wage-checker.html','/isa-guide.html','/privacy.html','/terms.html','/accessibility.html','/parents.html','/teachers.html','/contact.html','/changelog.html','/about.html','/about-calculations.html']){
    const response=await page.goto(origin+path,{waitUntil:'domcontentloaded'});
    assert.ok(response&&response.ok(), 'Route did not load in the built site: '+path);
    await axeScan(page,path);
    await verifyLocalLinks(page,path);
   }
   await context.close();
  }finally{await browser.close();}
 }
 // Budget shortcut must enter the Tools tab, not just return to Home.
 {
  const browser=await chromium.launch({headless:true});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
   const page=await context.newPage();await blockUnneededThirdParties(page);
   await page.goto(origin+'/?tool=budget',{waitUntil:'domcontentloaded'});
   await page.waitForTimeout(300);
   await page.locator('#bp-start').click();
   await page.waitForFunction(()=>!document.getElementById('app')?.classList.contains('hide'),{timeout:12000});
   const visible=await page.evaluate(()=>{
    const panel=document.getElementById('tab-tools');
    return !!panel&&getComputedStyle(panel).display!=='none'&&!panel.classList.contains('hide');
   });
   assert.ok(visible,'The budget shortcut must open the simulator Tools tab.');
   await context.close();
  }finally{await browser.close();}
 }
 // Daily Dilemma must have its own guest-first destination.
 {
  const browser=await chromium.launch({headless:true});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
   const page=await context.newPage();await blockUnneededThirdParties(page);
   await page.goto(origin+'/?dilemma=today',{waitUntil:'domcontentloaded'});
   await page.waitForSelector('#bp-dilemma-standalone',{timeout:10000});
   assert.ok(await page.getByRole('heading',{name:'What would you do?'}).count());
   await context.close();
  }finally{await browser.close();}
 }
 // A failed startup dependency must produce a visible retry rather than a silent no-op.
 {
  const browser=await chromium.launch({headless:true});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
   const page=await context.newPage();
   await page.route('**/basepay-auth.js',route=>route.abort());
   await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
   await page.waitForSelector('#bp-start');
   await page.locator('#bp-start').click();
   await page.waitForFunction(()=>document.getElementById('bp-start-status')?.getAttribute('role')==='alert',{timeout:8000});
   assert.match(await page.locator('#bp-start-status').innerText(),/could not start/i);
   assert.equal(await page.locator('#bp-start').innerText(),'Try again →');
   await context.close();
  }finally{await browser.close();}
 }
 // The static Markdown fallback must also be served by the built site.
 {
  const browser=await chromium.launch({headless:true});
  try{
   const context=await browser.newContext({serviceWorkers:'block'});
   const page=await context.newPage();
   const response=await page.goto(origin+'/basepay.md',{waitUntil:'domcontentloaded'});
   assert.ok(response&&response.ok(),'The static Markdown guide must load.');
   assert.ok((await page.locator('body').innerText()).includes('Simple budget'),'The static guide must include the no-JavaScript budget worksheet.');
   await verifyLocalLinks(page,'basepay.md');
   await context.close();
  }finally{await browser.close();}
 }
 // JavaScript-disabled visitors must still have useful static tools and guides.
 {
  const browser=await chromium.launch({headless:true});
  try{
   const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844},serviceWorkers:'block'});
   const page=await context.newPage();
   await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
   assert.ok(await page.getByRole('heading',{name:'Explore BasePay without the simulator'}).isVisible());
   for(const href of ['/payslip-checker.html','/plan5-estimator.html','/minimum-wage-checker.html','/isa-guide.html','/basepay.md#simple-budget','/basepay.md#daily-dilemma']){
    assert.ok(await page.locator('a[href="'+href+'"]').count(), 'Missing no-JavaScript fallback link '+href);
   }
   await context.close();
  }finally{await browser.close();}
 }
 console.log('Browser checks passed: Chromium and WebKit, CTA focus, budget/Daily Dilemma routing, no-JavaScript fallback, reduced motion and responsive widths 320–1440px.');
}finally{
 server.kill('SIGTERM');
}
