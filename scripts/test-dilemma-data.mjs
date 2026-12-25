import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BASEPAY_DILEMMAS,
  getActiveBasePayDilemmaDate,
  normalizeBasePayDilemmaDate,
  getBasePayDilemmaForDate
} from '../basepay-dilemma-data.mjs';

assert.equal(BASEPAY_DILEMMAS.length, 14, 'The Daily Dilemma bank should have one complete, shared set of questions.');
assert.equal(new Set(BASEPAY_DILEMMAS.map(item => item.q)).size, BASEPAY_DILEMMAS.length, 'Dilemma questions must be unique.');
for (const item of BASEPAY_DILEMMAS) {
  assert.ok(item.q && item.a && item.b && item.penny, 'Every dilemma needs a question, two choices and Penny copy.');
}

// UK winter rollover: 07:00 GMT.
assert.equal(getActiveBasePayDilemmaDate(new Date('2026-12-25T06:59:00Z')), '2026-12-24');
assert.equal(getActiveBasePayDilemmaDate(new Date('2026-12-25T07:00:00Z')), '2026-12-25');
// UK summer rollover: 07:00 BST, not 07:00 UTC.
assert.equal(getActiveBasePayDilemmaDate(new Date('2027-07-01T05:59:00Z')), '2027-06-30');
assert.equal(getActiveBasePayDilemmaDate(new Date('2027-07-01T06:00:00Z')), '2027-07-01');

assert.equal(normalizeBasePayDilemmaDate('2026-12-24', '2026-12-25'), '2026-12-24');
assert.equal(normalizeBasePayDilemmaDate('2026-12-26', '2026-12-25'), '2026-12-25', 'Future links must not redefine today.');
assert.equal(normalizeBasePayDilemmaDate('2026-02-30', '2026-12-25'), '2026-12-25', 'Invalid calendar dates must fall back to today.');
assert.equal(getBasePayDilemmaForDate('2026-12-25').q, BASEPAY_DILEMMAS[((Math.floor(Date.parse('2026-12-25T00:00:00Z') / 86400000) % BASEPAY_DILEMMAS.length) + BASEPAY_DILEMMAS.length) % BASEPAY_DILEMMAS.length].q);

const client = readFileSync('basepay-daily-dilemma.js', 'utf8');
const worker = readFileSync('functions/index.js', 'utf8');
const index = readFileSync('index.html', 'utf8');
const build = readFileSync('scripts/build.mjs', 'utf8');
const serviceWorker = readFileSync('service-worker.js', 'utf8');
assert.ok(client.includes("from './basepay-dilemma-data.mjs'") && !client.includes('const dilemmas = ['), 'The browser must use the shared question bank.');
assert.ok(worker.includes("from '../basepay-dilemma-data.mjs'") && !worker.includes('const dilemmas = ['), 'Social previews must use the shared question bank.');
assert.ok(index.includes('<script type="module" src="/basepay-daily-dilemma.js"></script>'), 'The browser must load the module correctly.');
assert.ok(build.includes("'basepay-dilemma-data.mjs'"), 'The production build must include the shared data module.');
assert.ok(serviceWorker.includes("'/basepay-dilemma-data.mjs'"), 'The offline shell must cache the shared data module.');
console.log('Daily Dilemma shared question bank, UK 07:00/DST rollover and browser/Worker consistency passed.');
