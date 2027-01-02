import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const html=readFileSync('index.html','utf8');
const auth=readFileSync('basepay-auth.js','utf8');
assert.ok(html.includes('id="bp-start"'), 'The primary start CTA must have a stable ID.');
assert.ok(html.includes('id="bp-start-status"') && html.includes('aria-live="polite"'), 'Startup status must be announced.');
assert.ok(html.includes('id="bp-start-retry"') && html.includes('role="alert"'), 'Startup failures must expose a retry action.');
assert.ok(html.includes('id="landing-quick-start-title"'), 'First-time actions must be visible near the hero.');
for(const target of ['/?dilemma=today','/payslip-checker.html','/plan5-estimator.html','/isa-guide.html','/?activity=budget']){
 assert.ok(html.includes(target), 'Missing first-time action destination: '+target);
}
assert.ok(html.includes('<noscript>') && html.includes('/minimum-wage-checker.html'), 'The static page must retain useful tool links without JavaScript.');
assert.ok(auth.includes('return Promise.resolve(startup).then') && auth.includes('Your account is still loading'), 'The auth startup API must report completion and blocked states.');

function extract(source,start,end){
 const a=source.indexOf(start);
 if(a<0)throw new Error('Missing source marker: '+start);
 const b=source.indexOf(end,a);
 if(b<0)throw new Error('Missing end marker: '+end);
 return source.slice(a,b).trim();
}
let landingHidden=false,appHidden=true,focused=false,activeTab=null,rendered=false;
const makeElement=()=>({disabled:false,attributes:{},textContent:'',hidden:true,classList:{add(){},remove(){}},setAttribute(k,v){this.attributes[k]=v;},removeAttribute(k){delete this.attributes[k];},querySelector(){return this.label;}});
const startButton=makeElement();startButton.label={textContent:'Get started'};
const adultButton=makeElement();adultButton.label={textContent:'Explore more money tools'};
const status=makeElement(),errorPanel=makeElement(),errorMessage=makeElement();
const elements={
 'bp-start':startButton,'bp-start-adult':adultButton,'bp-start-status':status,
 'bp-start-error':errorPanel,'bp-start-error-message':errorMessage,
 landing:{classList:{add(){landingHidden=true;},remove(){landingHidden=false;}}},
 app:{classList:{add(){appHidden=true;},remove(){appHidden=false;}}}
};
const context={
 state:null,landingStartPromise:null,landingStartMode:'youth',landingDestination:null,
 document:{
  getElementById:id=>elements[id]||null,
  querySelector:selector=>selector==='#tab-home .tab-tutorial-start'?{focus(){focused=true;}}:null,
  querySelectorAll:()=>[],
 },
 window:{BasePayCloud:{userId:()=>null}},
 defaultState:mode=>({mode,day:1}),prepareNewSave:async()=>true,trackAnalytics:()=>{},
 saveState:()=>{},buildTabBar:()=>{},switchTab:id=>{activeTab=id;},renderAll:()=>{rendered=true;},
};
const startGame=extract(html,'async function startGame(mode){','\nfunction resumeGame');
const startWrapper=extract(html,'function startBasePayForLanding(mode){','\nfunction retryBasePayStart');
runInNewContext(startGame+'\n'+startWrapper,context);
context.window.startBasePay=()=>context.startGame(context.landingStartMode);

const startup=context.startBasePayForLanding('youth');
assert.equal(startButton.disabled,true,'CTA is disabled immediately to prevent duplicate activation.');
assert.equal(startButton.label.textContent,'Starting…','CTA immediately shows a loading state.');
assert.match(status.textContent,/Starting/,'Live startup status is updated immediately.');
assert.equal(await startup,true,'Successful startup resolves true.');
assert.equal(context.state.mode,'youth','The real startGame flow creates the requested application state.');
assert.equal(landingHidden,true,'The landing page is hidden after successful startup.');
assert.equal(appHidden,false,'The simulator is shown after successful startup.');
assert.equal(activeTab,'home','The simulator opens on its first activity.');
assert.equal(rendered,true,'The simulator renders after startup.');
assert.equal(focused,true,'Focus moves to the first interactive activity.');
assert.equal(startButton.disabled,false,'The CTA is restored after startup completes.');

let fail=true;
context.prepareNewSave=async()=>!fail;
const failed=await context.startBasePayForLanding('adult');
assert.equal(failed,false,'Failed startup resolves as a handled failure.');
assert.equal(errorPanel.hidden,false,'A visible error panel is shown after failure.');
assert.match(errorMessage.textContent,/could not start|finish starting/i,'The failure explains what happened.');
assert.equal(adultButton.disabled,false,'The retry path restores the CTA after failure.');
fail=false;
const retried=await context.startBasePayForLanding('adult');
assert.equal(retried,true,'A subsequent retry can succeed.');
assert.equal(context.state.mode,'adult','Retry preserves the selected simulator mode.');

assert.ok(auth.includes('guest && window.basepaySimulatorActive'), 'A failed guest start must not be mistaken for an already active simulator.');
const continueGuest=extract(auth,"function continueAsGuest(requestedMode = 'youth') {","\\n  window.startBasePay");
let guestLoadCount=0, accessCount=0;
const authContext={
 submitting:false,user:null,entering:false,mode:'signin',guest:true,generation:0,
 window:{
  basepaySimulatorActive:false,
  basepayAnalyticsUser:()=>{},
  BasePayCloud:{activateGuest:mode=>({mode})},
  basepayLoadGuestSave:result=>{guestLoadCount++;return Promise.resolve(true);}
 },
 updateButtons:()=>{},allowAccess:()=>{accessCount++;},
};
runInNewContext(continueGuest,authContext);
assert.equal(await authContext.continueAsGuest('adult'),true,'A failed guest start can be retried.');
assert.equal(guestLoadCount,1,'Retry re-runs guest save loading when the simulator is not active.');
authContext.window.basepaySimulatorActive=true;
assert.equal(authContext.continueAsGuest('adult'),true,'An already active guest simulator is not restarted.');
assert.equal(guestLoadCount,1,'An active guest session is not loaded twice.');
assert.ok(accessCount>=2,'Guest access is restored on retry and active-session entry.');

console.log('Homepage startup tests passed: immediate loading, duplicate guard, success, focus, failure and retry.');
