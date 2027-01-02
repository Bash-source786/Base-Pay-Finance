import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path,'utf8');
const headers = read('_headers');
const worker = read('functions/index.js');
const analytics = read('analytics.js');
const budget = read('basepay-budget.js');
const cloud = read('basepay-cloud.js');
const dilemma = read('basepay-daily-dilemma.js');
const supabaseConfig = read('supabase-config.js');
const privacy = read('privacy.html');
const teachers = read('teachers.html');

const headerCsp = headers.match(/Content-Security-Policy:\s*(.+)/)?.[1];
const workerCsp = worker.match(/'Content-Security-Policy':\s*"([^"]+)"/)?.[1];
assert.ok(headerCsp && workerCsp,'Both static and Worker security headers must define CSP.');
assert.equal(headerCsp,workerCsp,'Static and Worker CSP policies must match.');
for(const value of [
  "Strict-Transport-Security: max-age=31536000; includeSubDomains",
  "X-Content-Type-Options: nosniff",
  "X-Frame-Options: DENY",
  "Referrer-Policy: strict-origin-when-cross-origin",
  "Permissions-Policy: camera=(), microphone=(), geolocation=()"
])assert.ok(headers.includes(value),'Missing security header: '+value);
assert.ok(headerCsp.includes("img-src 'self' data: blob:"),'Images must be restricted to local/data/blob sources.');
assert.ok(!headerCsp.includes("'unsafe-eval'"),'CSP must not permit unsafe-eval.');
assert.ok(headerCsp.includes("object-src 'none'")&&headerCsp.includes("base-uri 'self'")&&headerCsp.includes("form-action 'self'")&&headerCsp.includes("frame-ancestors 'none'"),'CSP must keep its restrictive object, base, form and frame directives.');
assert.ok(headerCsp.includes('https://vemddzmdagamlvbiorvq.supabase.co'),'CSP must allow only the configured Supabase project.');
assert.ok(!headerCsp.includes('*.supabase.co'),'CSP must not use wildcard Supabase origins.');
assert.ok(!headerCsp.includes('img-src') || !headerCsp.includes('https:;'),'CSP must not allow arbitrary HTTPS images.');

for(const setting of [
  'autocapture: false','capture_pageview: false','capture_pageleave: false',
  'disable_session_recording: true','capture_exceptions: false','ip: false'
])assert.ok(analytics.includes(setting),'Analytics privacy setting missing: '+setting);
assert.ok(analytics.includes("const allowed = new Set("),'Analytics events must be explicitly allow-listed.');
assert.ok(analytics.includes("for (const name of ['section','lesson_id','step','correct'])"),'Analytics must only forward approved non-financial event properties.');
assert.ok(analytics.includes("window.posthog.identify(userId)"),'Only the in-memory account identifier may be used for analytics identity.');
assert.ok(!analytics.includes('posthog.identify(user.email)')&&!analytics.includes('posthog.identify(email)'),'Email must never be sent as analytics identity.');
assert.ok(analytics.includes("consent !== 'yes'")&&analytics.includes("localStorage.getItem(key)"),'Analytics must remain opt-in.');

assert.ok(budget.includes("localStorage.setItem(storageKey, JSON.stringify(budgets))"),'Personal budgets must remain local to the browser.');
assert.ok(!/\b(fetch|XMLHttpRequest|sendBeacon)\s*\(/.test(budget),'Personal budget values must not be transmitted by the budget module.');
assert.ok(!/\b(fetch|XMLHttpRequest|sendBeacon|localStorage|console\.)/.test(inputValidation),'Simulator input validation must not transmit, store or log user-entered values.');
assert.ok(!/\b(console\.(?:log|error|warn))\s*\(/.test(cloud),'Cloud save code must not log save payloads.');
assert.ok(cloud.includes("from('basepay_saves')")&&cloud.includes('localStorage.setItem(guestKeyFor(save.mode)'),'Account saves must use Supabase and guest saves browser storage.');
assert.ok(dilemma.includes('signInAnonymously')&&dilemma.includes("from('basepay_dilemma_votes')"),'Daily Dilemma must use anonymous voting, not account profile data.');
assert.ok(supabaseConfig.includes('sb_publishable_')&&!supabaseConfig.includes('service_role'),'Only a public Supabase key may be shipped to the browser.');

for(const page of ['payslip-checker.html','plan5-estimator.html','minimum-wage-checker.html']){
 const source=read(page);
 assert.ok(!/\b(fetch|XMLHttpRequest|sendBeacon)\s*\(/.test(source),'Calculator input values must not be transmitted from '+page+'.');
 assert.ok(!source.includes('localStorage')&&!source.includes('basepayTrack'),'Standalone calculator values must not be stored or tracked in '+page+'.');
}
assert.ok(privacy.includes('does not send PostHog your email, password or financial inputs'),'Privacy page must accurately disclose the analytics boundary.');
assert.ok(teachers.includes('/qrcode-generator.js')&&!teachers.includes('api.qrserver.com'),'Teacher QR generation must remain local.');
const index=read('index.html'),auth=read('basepay-auth.js'),parents=read('parents.html'),contact=read('contact.html'),challenge=read('basepay-challenges.js'),inputValidation=read('basepay-input-validation.js');
for(const page of ['about.html','privacy.html','terms.html','accessibility.html','parents.html','teachers.html','payslip-checker.html','plan5-estimator.html','minimum-wage-checker.html','isa-guide.html','changelog.html','contact.html','about-calculations.html']){
 assert.ok(read(page).includes('basepay-global-footer'),'Missing global legal footer on '+page+'.');
}
for(const href of ['/privacy.html','/terms.html','/accessibility.html'])assert.ok(index.includes(href),'Homepage must keep legal links visible: '+href);
assert.ok(auth.includes('For people aged 13 and over.')&&auth.includes('I confirm that I am at least 13 years old.')&&auth.includes('href="privacy.html"')&&auth.includes('href="terms.html"')&&auth.includes('href="accessibility.html"'),'Account flow must show age eligibility, confirm age and expose legal links.');
assert.ok(parents.includes('BasePay is intended for people aged 13 and over')&&contact.includes('BasePay is intended for people aged 13 and over'),'Parents and contact pages must show the 13+ age message.');
assert.ok(dilemma.includes('For ages 13 and over')&&challenge.includes('For ages 13 and over'),'Standalone activities must show the 13+ age message.');
assert.ok(index.includes('For ages 13 and over ·')&&read('basepay.md').includes('choose **Get started**'),'The simulator and static guide must use consistent age and startup wording.');
assert.ok(index.includes('Privacy Notice</a> before saving progress'),'The save-progress flow must link to Privacy before the user saves.');
assert.ok(dilemma.includes('basepay-global-footer')&&challenge.includes('basepay-global-footer'),'Standalone activities must retain legal footer links.');

console.warn('Review note: the approved Privacy wording still says the teacher QR uses an external image service, but the current teacher kit generates it locally. Legal wording was deliberately left unchanged pending approval.');
console.log('Privacy data-flow boundaries, opt-in analytics and hardened CSP checks passed.');
