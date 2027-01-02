import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
assert.match(html, /id="bp-start"[^>]*onclick="startBasePayForLanding\('youth'\)"/, 'The homepage CTA must call the startup handler.');
assert.match(html, /id="bp-start-status"[^>]*role="status"[^>]*aria-live="polite"/, 'The CTA needs an announced startup status.');
for (const destination of ['/?dilemma=today','/payslip-checker.html','/plan5-estimator.html','/isa-guide.html','/?tool=budget']) {
  assert.ok(html.includes('href="' + destination + '"'), 'Missing first-time action destination: ' + destination);
}
assert.ok(html.includes('landing-nojs') && html.includes('/minimum-wage-checker.html'), 'The no-JavaScript fallback must link to standalone tools.');
assert.ok(html.includes('window.addEventListener(\'error\'')&&html.includes('Reload BasePay')&&html.includes('typeof window.startBasePayForLanding!==\'function\''),'A startup script failure must show an accessible reload recovery.');
const auth = readFileSync('basepay-auth.js', 'utf8');
assert.ok(auth.includes('const result = window.BasePayCloud.activateGuest(requestedMode);') && auth.includes('return !!started;'), 'Guest retries must reload the save and return an explicit startup result.');

const start = html.indexOf('let landingStartBusy = false;');
const end = html.indexOf('function finishLandingDestination()', start);
assert.ok(start >= 0 && end > start, 'Could not locate the homepage startup handler.');
const handlerSource = html.slice(start, end);

function makeHarness({ search = '', startBasePay } = {}) {
  let appHidden = true;
  let modeHidden = true;
  let savesHidden = true;
  const button = {
    textContent: 'Get started →', disabled: false, dataset: {},
    setAttribute() {}, removeAttribute() {}
  };
  const adult = {
    textContent: 'Explore more money tools', disabled: false, dataset: {},
    setAttribute() {}, removeAttribute() {}
  };
  const status = { textContent: '', setAttribute(name,value) { this[name]=value; } };
  const app = { classList: { contains: value => value === 'hide' ? appHidden : false } };
  const mode = { classList: { contains: value => value === 'hide' ? modeHidden : false } };
  const saves = { classList: { contains: value => value === 'hide' ? savesHidden : false } };
  const document = {
    getElementById(id) {
      return ({ 'bp-start': button, 'bp-start-status': status, app, 'mode-selection': mode, 'save-files': saves })[id] || null;
    },
    querySelector(selector) { return selector === '.landing-adult-start' ? adult : null; },
    querySelectorAll(selector) { return selector === '.landing-start button' ? [button, adult] : []; }
  };
  const context = {
    document, location: { search }, URLSearchParams, state: null,
    landingStartPromise: null, landingDestination: null, landingStartMode: 'youth',
    window: { basepayRequestedMode: null, startBasePay: startBasePay || (() => {
      context.state = { mode: context.window.basepayRequestedMode };
      appHidden = false;
      return true;
    }) }
  };
  runInNewContext(handlerSource, context);
  return {
    context, button, adult, status,
    showApp() { appHidden = false; },
    showRecovery() { modeHidden = false; },
    setPromise(value) { context.landingStartPromise = value; }
  };
}

// A click on #bp-start must produce a real application-state transition.
{
  const h = makeHarness();
  const result = await h.context.startBasePayForLanding('youth');
  assert.equal(result, true);
  assert.equal(h.context.state.mode, 'youth');
  assert.equal(h.button.disabled, false);
  assert.equal(h.status.textContent, '');
  assert.equal(h.status.role, 'status');
  assert.equal(h.status['aria-live'], 'polite');
}

// The budget shortcut must carry its destination into the simulator startup flow.
{
  const h = makeHarness({ search: '?tool=budget' });
  await h.context.startBasePayForLanding('youth');
  assert.equal(h.context.landingDestination, 'tools');
}

// A blocked startup must be visible and retryable, never a silent no-op.
{
  const h = makeHarness({ startBasePay: () => false });
  const result = await h.context.startBasePayForLanding('youth');
  assert.equal(result, false);
  assert.match(h.status.textContent, /try again/i);
  assert.equal(h.button.textContent, 'Try again →');
  assert.equal(h.button.disabled, false);
}

// An asynchronous startup rejection must be announced and leave a retryable CTA.
{
  const h = makeHarness();
  h.setPromise(Promise.reject(new Error('synthetic startup failure')));
  const result = await h.context.startBasePayForLanding('youth');
  assert.equal(result, false);
  assert.match(h.status.textContent, /could not start/i);
  assert.equal(h.status.role, 'alert');
  assert.equal(h.status['aria-live'], 'assertive');
  assert.equal(h.button.textContent, 'Try again →');
}

// Duplicate activation is ignored while the first startup is still pending.
{
  let resolveStartup;
  let calls = 0;
  const pending = new Promise(resolve => { resolveStartup = resolve; });
  const h = makeHarness({ startBasePay: () => { calls += 1; return true; } });
  h.setPromise(pending);
  const first = h.context.startBasePayForLanding('youth');
  const second = await h.context.startBasePayForLanding('youth');
  assert.equal(second, false);
  assert.equal(calls, 1);
  h.showApp();
  h.context.state = { mode: 'youth' };
  resolveStartup(true);
  assert.equal(await first, true);
}

console.log('Homepage CTA startup, destination routing, duplicate activation and retry checks passed.');
