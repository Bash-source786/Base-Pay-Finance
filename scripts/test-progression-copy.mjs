import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const progression = readFileSync('basepay-progression.js', 'utf8');
assert.ok(progression.includes('function dayCountLabel(value)'), 'Progression must use one pluralisation helper.');
assert.ok(progression.includes('Best: ${dayCountLabel(p.bestStreak)}'), 'Best streak must use the shared day label.');
assert.ok(progression.includes('${dayCountLabel(p.streak)} streak'), 'Current streak must use the shared day label.');
assert.ok(!progression.includes('Best: ${p.bestStreak} days'), 'The 1 days grammar regression must not return.');
console.log('Progression singular/plural labels passed.');
