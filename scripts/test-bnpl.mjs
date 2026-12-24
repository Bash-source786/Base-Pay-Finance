import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync("index.html", "utf8");
function extract(name, marker) {
  const start = html.indexOf("function " + name + "(");
  if (start < 0) throw new Error("Missing function: " + name);
  const end = html.indexOf(marker, start);
  if (end < 0) throw new Error("Missing end marker for: " + name);
  return html.slice(start, end).trim();
}

function makeSandbox(state) {
  const messages = [];
  const news = [];
  const sandbox = {
    state,
    messages,
    news,
    creditGateOK: () => true,
    toast: (message, kind) => messages.push({ message, kind }),
    saveState: () => {},
    renderAll: () => {},
    bankOf: () => ({ od: 0 }),
    addNews: (type, text) => news.push({ type, text }),
  };
  runInNewContext(
    extract("makeBNPLPurchase", "\n/* ---------------- PROPERTY"),
    sandbox,
  );
  runInNewContext(
    extract("processBNPLInstalments", "\nfunction payday"),
    sandbox,
  );
  return sandbox;
}

function close(actual, expected, label) {
  assert.ok(Math.abs(actual - expected) < 0.000001, label + ": expected " + expected + ", received " + actual);
}

const purchaseState = {
  cash: 100,
  day: 1,
  credit: { bnpl: [], firstProductDay: null },
};
const purchase = makeSandbox(purchaseState);
purchase.makeBNPLPurchase(500);
assert.equal(purchaseState.cash, 100, "BNPL purchase must not inflate liquid cash");
assert.equal(purchaseState.credit.bnpl.length, 1);
assert.equal(purchaseState.credit.bnpl[0].remaining, 500);
assert.equal(purchaseState.credit.bnpl[0].instalments, 3);
assert.equal(purchaseState.credit.bnpl[0].dueDay, 15);
purchase.makeBNPLPurchase(Infinity);
purchase.makeBNPLPurchase(5_001);
assert.equal(purchaseState.credit.bnpl.length, 1, "invalid and over-limit BNPL amounts are rejected");

const twoDueState = {
  cash: 500,
  day: 31,
  credit: { bnpl: [{ total: 300, instalments: 3, remaining: 300, dueDay: 15, missedCount: 0 }] },
};
const twoDue = makeSandbox(twoDueState);
twoDue.processBNPLInstalments();
close(twoDueState.cash, 300, "two due instalments are paid at a monthly payday");
close(twoDueState.credit.bnpl[0].remaining, 100, "two instalments reduce outstanding BNPL balance");
assert.equal(twoDueState.credit.bnpl[0].dueDay, 43);

const missedState = {
  cash: 50,
  day: 31,
  credit: { bnpl: [{ total: 300, instalments: 3, remaining: 300, dueDay: 15, missedCount: 0 }] },
};
const missed = makeSandbox(missedState);
missed.processBNPLInstalments();
close(missedState.cash, 40, "each overdue missed instalment incurs one £5 fee");
assert.equal(missedState.credit.bnpl[0].missedCount, 2);
assert.equal(missedState.credit.bnpl[0].remaining, 300);
assert.equal(missed.news.length, 2);

const onePaidOneMissedState = {
  cash: 150,
  day: 31,
  credit: { bnpl: [{ total: 300, instalments: 3, remaining: 300, dueDay: 15, missedCount: 0 }] },
};
const onePaidOneMissed = makeSandbox(onePaidOneMissedState);
onePaidOneMissed.processBNPLInstalments();
close(onePaidOneMissedState.cash, 45, "first due instalment is paid and second receives a late fee");
close(onePaidOneMissedState.credit.bnpl[0].remaining, 200);
assert.equal(onePaidOneMissedState.credit.bnpl[0].missedCount, 1);

const completedState = {
  cash: 200,
  day: 45,
  credit: { bnpl: [{ total: 100, instalments: 3, remaining: 100, dueDay: 15, missedCount: 0 }] },
};
const completed = makeSandbox(completedState);
completed.processBNPLInstalments();
close(completedState.cash, 100, "final BNPL balance is paid once");
assert.equal(completedState.credit.bnpl.length, 0, "completed BNPL plan is removed");

process.stdout.write("BasePay BNPL tests passed.\n");
