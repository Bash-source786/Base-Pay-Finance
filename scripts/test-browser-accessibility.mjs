import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';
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
 const routes=['/','/about.html','/privacy.html','/terms.html','/accessibility.html','/parents.html','/teachers.html','/payslip-checker.html','/plan5-estimator.html','/minimum-wage-checker.html','/isa-guide.html','/changelog.html','/contact.html'];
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
   const overflow=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth}));
   assert.ok(overflow.scroll<=overflow.client+1,'Horizontal overflow at '+width+'px on '+route+': '+JSON.stringify(overflow));
  }
  for(const width of [390,1440]){
   await page.setViewportSize({width,height:900});
   const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
   for(const v of result.violations) violations.push({route,width,id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.slice(0,4).map(n=>({target:n.target,summary:n.failureSummary?.slice(0,500)}))});
  }
 }
 assert.equal((await page.goto('http://127.0.0.1:4173/basepay.md',{waitUntil:'domcontentloaded'}))?.status(),200,'BasePay markdown route should load');
 await browserContext.close();

 const noJs=await browser.newPage();
 await noJs.setJavaScriptEnabled(false);
 await noJs.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 assert.ok(await noJs.locator('.landing-quick-start a[href="/payslip-checker.html"]').count(),'No-JS visitor must see standalone tools');
 assert.ok(await noJs.locator('noscript').count(),'No-JS visitor must receive a useful fallback');
 await noJs.close();

 const success=await browser.newPage();
 await success.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await success.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await success.waitForFunction(()=>typeof window.startBasePay==='function'&&typeof window.BasePayCloud?.activateGuest==='function',{timeout:10000});
 await success.locator('#bp-start').click();
 await success.waitForFunction(()=>!document.getElementById('app')?.classList.contains('hide'),{timeout:10000});
 assert.equal(await success.evaluate(()=>document.activeElement?.classList.contains('tab-tutorial-start')),true,'Successful startup must focus the first activity');
 await success.close();

 const failure=await browser.newPage();
 await failure.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await failure.route('**/basepay-cloud.js',route=>route.abort());
 await failure.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await failure.locator('#bp-start').click();
 await failure.locator('#bp-start-error').waitFor({state:'visible',timeout:5000});
 assert.ok((await failure.locator('#bp-start-error-message').innerText()).length>0,'Startup failure must explain the problem');
 await failure.close();

 if(violations.length){
  process.stderr.write(JSON.stringify(violations,null,2)+'\\n');
  throw new Error('axe-core found '+violations.length+' WCAG violation group(s).');
 }
 console.log('Browser audit passed: all requested routes, eight responsive widths, axe-core WCAG 2.2 AA scans, no-JS fallback, and simulator startup success/failure.');
}finally{
 if(browser)await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
