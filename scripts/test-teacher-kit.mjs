import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const teachers = readFileSync('teachers.html', 'utf8');
const parents = readFileSync('parents.html', 'utf8');
const build = readFileSync('scripts/build.mjs', 'utf8');
const worker = readFileSync('service-worker.js', 'utf8');
const qr = readFileSync('qrcode-generator.js', 'utf8');
const license = readFileSync('LICENSE.qrcode-generator', 'utf8');
const contact = readFileSync('contact.html', 'utf8');

assert.ok(teachers.includes('/qrcode-generator.js') && teachers.includes("qrcode(0,'M')") && teachers.includes('createSvgTag'), 'Teacher QR codes must be generated locally.');
assert.ok(!teachers.includes('api.qrserver.com'), 'Teacher QR generation must not send classroom links to a third-party QR service.');
assert.ok(qr.includes('Kazuhiko Arase') && qr.includes('MIT license') && license.includes('MIT License'), 'The vendored QR library must retain its licence.');
assert.ok(build.includes("'qrcode-generator.js'") && worker.includes("'/qrcode-generator.js'") && worker.includes('basepay-shell-v29'), 'The local QR library must be included in production and offline assets.');
assert.ok(teachers.includes('at least 30 votes') && teachers.includes('four-week sequence') && teachers.includes('20-minute classroom running order') && teachers.includes('One money decision I understand better now is'), 'Teacher guidance must match the privacy threshold and include a lesson sequence.');
assert.ok(parents.includes('Illustrative sample only') && parents.includes('not a public ranking') && parents.includes('No balances or personal details shared'), 'Parent progress preview must be clearly labelled and privacy-safe.');
assert.ok(contact.includes('within seven days') && contact.includes('parent or guardian'), 'Contact must set response expectations and parent-aware handling.');
console.log('BasePay teacher kit, local QR, parent preview and contact checks passed.');
