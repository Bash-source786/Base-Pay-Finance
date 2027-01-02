import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium, webkit } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const root=resolve('dist');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.md':'text/markdown; charset=utf-8','.txt':'text/plain; charset=utf-8'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url||'/', 'http://127.0.0.1:4173');
  const requested=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
  const file=resolve(root,'.'+requested);
  if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);res.end('Forbidden');return;}
  const info=await stat(file);
  if(!info.isFile()){res.writeHead(404);res.end('Not found');return;}
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
  res.end(await readFile(file));
 }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(4173,'127.0.0.1',resolve);});
let browser;
try{
 browser=await chromium.launch({headless:true});
 const routes=['/','/?dilemma=today','/about.html','/privacy.html','/terms.html','/accessibility.html','/parents.html','/teachers.html','/payslip-checker.html','/plan5-estimator.html','/minimum-wage-checker.html','/isa-guide.html','/changelog.html','/contact.html'];
 const widths=[320,375,390,414,768,820,1024,1440];
 const violations=[];
 const browserContext=await browser.newContext({viewport:{width:390,height:844}});
 const page=await browserContext.newPage();
 // Keep this test isolated: no third-party analytics, auth or external assets are contacted.
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 for(const route of routes){
  const response=await page.goto('http://127.0.0.1:4173'+route,{waitUntil:'domcontentloaded'});
  assert.equal(response?.status(),200,'Route should load: '+route);
  for(const width of widths){
   await page.setViewportSize({width,height:900});
   const overflow=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,offenders:[...document.querySelectorAll('body *')].map(el=>{const r=el.getBoundingClientRect();return{tag:el.tagName,id:el.id,className:typeof el.className==='string'?el.className:'',left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width)};}).filter(el=>el.right>innerWidth+1||el.left< -1).slice(0,8)}));
   assert.ok(overflow.scroll<=overflow.client+1,'Horizontal overflow at '+width+'px on '+route+': '+JSON.stringify(overflow));
  }
  if(route==='/'){
   await page.waitForLoadState('load');
   const perf=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return{domContentLoadedMs:Math.round(n?.domContentLoadedEventEnd||0),loadMs:Math.round(n?.loadEventEnd||0),transferBytes:performance.getEntriesByType('resource').reduce((sum,e)=>sum+(e.transferSize||0),0)};});
   assert.ok(perf.domContentLoadedMs>0&&perf.domContentLoadedMs<5000,'Homepage DOM must become ready within 5 seconds: '+JSON.stringify(perf));
   assert.ok(perf.loadMs>0&&perf.loadMs<10000,'Homepage must finish loading within 10 seconds: '+JSON.stringify(perf));
   assert.ok(perf.transferBytes<5000000,'Homepage resource transfer should remain below 5 MB: '+JSON.stringify(perf));
   console.log('Homepage performance smoke:',JSON.stringify(perf));
  }
  for(const width of [390,1440]){
   await page.setViewportSize({width,height:900});
   const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
   for(const v of result.violations) violations.push({route,width,id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.slice(0,4).map(n=>({target:n.target,summary:n.failureSummary?.slice(0,500)}))});
  }
  if(route==='/'){
   await page.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));
   for(const width of [390,1440]){
    await page.setViewportSize({width,height:900});
    const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    for(const v of result.violations) violations.push({route:route+' [dark]',width,id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.slice(0,4).map(n=>({target:n.target,summary:n.failureSummary?.slice(0,500)}))});
   }
  }
 }
 assert.equal((await page.goto('http://127.0.0.1:4173/basepay.md',{waitUntil:'domcontentloaded'}))?.status(),200,'BasePay markdown route should load');
 await browserContext.close();

 const noJsContext=await browser.newContext({javaScriptEnabled:false});
 const noJs=await noJsContext.newPage();
 await noJs.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 assert.ok(await noJs.locator('.landing-quick-start a[href="/payslip-checker.html"]').count(),'No-JS visitor must see standalone tools');
 assert.ok(await noJs.locator('noscript').count(),'No-JS visitor must receive a useful fallback');
 await noJsContext.close();

 const noJsCalculatorContext=await browser.newContext({javaScriptEnabled:false});
 const noJsCalculator=await noJsCalculatorContext.newPage();
 await noJsCalculator.goto('http://127.0.0.1:4173/plan5-estimator.html',{waitUntil:'domcontentloaded'});
 assert.ok((await noJsCalculator.locator('noscript').innerText()).includes('£25,000'),'Plan 5 must provide a useful static no-JavaScript explanation');
 await noJsCalculatorContext.close();

 const calculatorFailure=await browser.newPage();
 await calculatorFailure.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await calculatorFailure.route('**/basepay-calculators.js',route=>route.abort());
 await calculatorFailure.goto('http://127.0.0.1:4173/plan5-estimator.html',{waitUntil:'domcontentloaded'});
 await calculatorFailure.locator('#calculator-startup-error').waitFor({state:'visible',timeout:5000});
 await calculatorFailure.close();

 const payslip=await browser.newPage();
 await payslip.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await payslip.goto('http://127.0.0.1:4173/payslip-checker.html',{waitUntil:'domcontentloaded'});
 await payslip.locator('#gross').fill('-1');
 assert.equal(await payslip.locator('#gross').getAttribute('aria-invalid'),'true','Payslip errors must be associated with the invalid field');
 assert.equal(await payslip.locator('#net').innerText(),'—','Invalid payslip inputs must clear stale results');
 await payslip.locator('#reset').click();
 assert.equal(await payslip.locator('#gross').inputValue(),'','Payslip reset must clear entered values');
 await payslip.close();

 const plan5=await browser.newPage();
 await plan5.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await plan5.goto('http://127.0.0.1:4173/plan5-estimator.html',{waitUntil:'domcontentloaded'});
 await plan5.locator('#salary').fill('30000');
 assert.equal(await plan5.locator('#monthly').innerText(),'£37.00','A valid £30,000 salary must show the expected whole-pound Plan 5 payroll estimate.');
 await plan5.locator('#salary').fill('-1');
 assert.equal(await plan5.locator('#salary').getAttribute('aria-invalid'),'true','Plan 5 errors must be associated with the salary field');
 assert.equal(await plan5.locator('#monthly').innerText(),'—','Invalid Plan 5 inputs must clear stale results');
 await plan5.locator('#clear-salary').click();
 assert.equal(await plan5.locator('#salary').inputValue(),'','Plan 5 clear action must clear entered values');
 await plan5.close();

 const minimum=await browser.newPage();
 await minimum.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await minimum.goto('http://127.0.0.1:4173/minimum-wage-checker.html',{waitUntil:'domcontentloaded'});
 await minimum.locator('#rate').fill('-1');
 assert.equal(await minimum.locator('#rate').getAttribute('aria-invalid'),'true','Minimum wage errors must be associated with the hourly pay field');
 assert.equal(await minimum.locator('#minimum').innerText(),'—','Invalid minimum wage inputs must clear stale results');
 await minimum.locator('#clear-rate').click();
 assert.equal(await minimum.locator('#rate').inputValue(),'','Minimum wage clear action must clear entered values');
 assert.equal(await minimum.locator('#rate-error').isVisible(),false,'Clearing hourly pay must clear its error');
 await minimum.close();

 const successContext=await browser.newContext();
 const success=await successContext.newPage();
 await success.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await success.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await success.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await success.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true,'Reduced-motion preference must be respected by the browser environment');
 await success.waitForFunction(()=>typeof window.startBasePay==='function'&&typeof window.BasePayCloud?.activateGuest==='function',{timeout:10000});
 await success.locator('#bp-start').focus();
 await success.keyboard.press('Enter');
 await success.waitForFunction(()=>!document.getElementById('app')?.classList.contains('hide'),{timeout:10000});
 assert.equal(await success.evaluate(()=>document.activeElement?.classList.contains('tab-tutorial-start')),true,'Successful startup must focus the first activity');
 assert.ok(await success.locator('.simulator-safety-note').innerText().then(t=>t.includes('ages 13 and over')&&t.includes('No real money')),'Simulator must display age and simulated-money guidance.');
 assert.ok(await success.locator('#app footer a[href="/terms.html"]').count(),'Simulator footer must expose Terms.');
 assert.ok(await success.locator('#app footer a[href="/accessibility.html"]').count(),'Simulator footer must expose Accessibility.');
 const appAxe=await new AxeBuilder({page:success}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
 assert.equal(appAxe.violations.length,0,'Simulator first screen must pass axe-core: '+JSON.stringify(appAxe.violations.map(v=>({id:v.id,nodes:v.nodes.slice(0,4).map(n=>({target:n.target,summary:n.failureSummary?.slice(0,300)}))}))));
 await success.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));
 const darkAppAxe=await new AxeBuilder({page:success}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
 assert.equal(darkAppAxe.violations.length,0,'Simulator dark theme must pass axe-core: '+JSON.stringify(darkAppAxe.violations.map(v=>({id:v.id,nodes:v.nodes.slice(0,4).map(n=>({target:n.target,summary:n.failureSummary?.slice(0,300)}))}))));


 await successContext.close();

 const failure=await browser.newPage();
 await failure.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await failure.route('**/basepay-cloud.js*',route=>route.abort());
 await failure.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await failure.locator('#bp-start').click();
 await failure.locator('#bp-start-error').waitFor({state:'visible',timeout:5000});
 assert.ok((await failure.locator('#bp-start-error-message').innerText()).length>0,'Startup failure must explain the problem');
 assert.ok(await failure.locator('#bp-start-retry').isVisible(),'Startup failure must provide a visible retry action');
 await failure.close();

 const inlineFailure=await browser.newPage();
 await inlineFailure.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await inlineFailure.route('http://127.0.0.1:4173/',async route=>{
  const response=await route.fetch();
  const html=await response.text();
  await route.fulfill({response,body:html.replace('function startBasePayForLanding','function startBasePayForLandingMissing')});
 });
 await inlineFailure.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await inlineFailure.locator('#bp-start').click();
 await inlineFailure.locator('#bp-start-error').waitFor({state:'visible',timeout:5000});
 assert.ok((await inlineFailure.locator('#bp-start-error-message').innerText()).includes('could not load'),'Missing startup code must produce a visible fallback error');
 await inlineFailure.close();

 if(violations.length){
  process.stderr.write(JSON.stringify(violations,null,2)+'\\n');
  throw new Error('axe-core found '+violations.length+' WCAG violation group(s).');
 }

 // WebKit is a Safari-engine compatibility smoke test; it is not a native iOS Safari or VoiceOver test.
 const webkitBrowser=await webkit.launch({headless:true});
 try{
  const webkitContext=await webkitBrowser.newContext({viewport:{width:390,height:844},hasTouch:true});
  const webkitPage=await webkitContext.newPage();
  await webkitPage.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
  for(const route of routes){
   const response=await webkitPage.goto('http://127.0.0.1:4173'+route,{waitUntil:'domcontentloaded'});
   assert.equal(response?.status(),200,'WebKit route should load: '+route);
   for(const width of [320,390,768,1440]){
    await webkitPage.setViewportSize({width,height:900});
    const dimensions=await webkitPage.evaluate(()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth}));
    assert.ok(dimensions.scroll<=dimensions.client+1,'WebKit horizontal overflow at '+width+'px on '+route+': '+JSON.stringify(dimensions));
   }
  }
  assert.equal((await webkitPage.goto('http://127.0.0.1:4173/basepay.md',{waitUntil:'domcontentloaded'}))?.status(),200,'WebKit BasePay markdown route should load');
  await webkitPage.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
  await webkitPage.waitForFunction(()=>typeof window.startBasePay==='function'&&typeof window.BasePayCloud?.activateGuest==='function',{timeout:10000});
  await webkitPage.locator('#bp-start').focus();
  await webkitPage.keyboard.press('Enter');
  await webkitPage.waitForFunction(()=>!document.getElementById('app')?.classList.contains('hide'),{timeout:10000});
  assert.equal(await webkitPage.evaluate(()=>document.activeElement?.classList.contains('tab-tutorial-start')),true,'WebKit keyboard startup must focus the first activity');
  await webkitContext.close();
 }finally{
  await webkitBrowser.close();
 }
 console.log('Browser audit passed: all requested routes, Chromium and WebKit responsive checks, axe-core WCAG 2.2 AA scans, no-JS fallback, and simulator startup success/failure.');
}finally{
 if(browser)await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
