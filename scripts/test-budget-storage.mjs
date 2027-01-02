import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync("basepay-budget.js", "utf8");
assert.ok(source.includes("raw.length > 100000"), "Budget storage reads must be size-bounded.");
assert.ok(source.includes("saved.rows.slice(0, 50)"), "Budget storage must cap restored categories.");
assert.ok(source.includes("draft.rows.length >= 50"), "Budget editing must cap categories.");
assert.ok(source.includes("safeBudgetRow") && source.includes("safeMoneyInput"), "Saved budget data must be normalized before rendering.");
assert.ok(source.includes('class="personal-budget-form" novalidate') && source.includes("attachMoneyValidation"), "Personal budget inputs need custom inline validation.");
assert.ok(source.includes("Correct the highlighted amounts before saving.") && source.includes("aria-invalid"), "Invalid budget amounts must be announced and block saving.");
assert.ok(source.includes('aria-live="polite" aria-atomic="true"'), "Budget totals must be announced when recalculated.");
assert.ok(source.includes("const cleanDraft =") && source.includes("rows: draft.rows.map(safeBudgetRow)"), "Only normalized budget values may be written to browser storage.");

const moneyMatch = source.match(/function safeMoneyInput\(value\) \{[\s\S]*?\n  \}/);
assert.ok(moneyMatch, "safeMoneyInput must exist.");
const safeMoneyInput = runInNewContext("(" + moneyMatch[0] + ")", {});
for (const value of ["123", "123.45", 1000000]) assert.equal(safeMoneyInput(value), String(value));
for (const value of ["-1", "1e6", "1,000", "12345678", null, {}, Infinity]) assert.equal(safeMoneyInput(value), "");

const rowMatch = source.match(/function safeBudgetRow\(value\) \{[\s\S]*?\n  \}/);
assert.ok(rowMatch, "safeBudgetRow must exist.");
const safeBudgetRow = runInNewContext("(" + rowMatch[0] + ")", { frequency: { monthly: 12, weekly: 52, yearly: 1 }, safeMoneyInput, Object, Array });
assert.equal(safeBudgetRow(null), null);
assert.equal(safeBudgetRow({ name: "  ", planned: "10" }), null);
assert.deepEqual(JSON.parse(JSON.stringify(safeBudgetRow({ name: "  Food  ", planned: "10.25", actual: "-5", frequency: "bad", savingsGoal: 1 }))), {
  name: "Food", planned: "10.25", actual: "", frequency: "monthly", savingsGoal: false
});
console.log("BasePay budget storage and input validation tests passed.");
