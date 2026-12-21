import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync("index.html", "utf8");

function extractFunction(name, marker) {
  const start = html.indexOf("function " + name + "(");
  if (start < 0) throw new Error("Missing function: " + name);
  const end = html.indexOf(marker, start);
  if (end < 0) throw new Error("Missing end marker for: " + name);
  return html.slice(start, end).trim();
}

const functions = [
  extractFunction("expireLISAPendingPurchase", "\nfunction cancelLISAFirstHomePurchase"),
  extractFunction("cancelLISAFirstHomePurchase", "\nfunction withdrawLISA"),
  extractFunction("withdrawLISA", "\nfunction withdrawCashISA"),
  extractFunction("buyProperty", "\nfunction overpayMortgage"),
  extractFunction("sellProperty", "\n/* ---------------- LESSONS / QUIZ / MODE ---------------- */"),
].join("\n");

function makeState(overrides = {}) {
  return {
    mode: "adult",
    day: 400,
    cash: 100_000,
    lisaOpenedDay: 1,
    lisaOpeningAge: 25,
    hasEverOwnedProperty: false,
    lisaFirstHomePending: null,
    isa: { lifetime: { balance: 10_000 } },
    properties: [],
    news: [],
    credit: { score: 700 },
    ...overrides,
  };
}

function makeSandbox(state) {
  const messages = [];
  const sandbox = {
    state,
    messages,
    PROPERTY_LISTINGS: [
      { id: "apt1", name: "Harbourview Apartment", location: "Cardiff", price: 210_000 },
      { id: "city1", name: "Inner London Townhouse", location: "London", price: 500_000 },
    ],
    propertyGateOK: () => true,
    adultToolsAvailable: () => true,
    creditTierFor: () => ({ mortgageApr: 5 }),
    monthlyPaymentFor: () => 1_000,
    checkAchievements: () => {},
    saveState: () => {},
    renderAll: () => {},
    toast: (message, kind) => messages.push({ message, kind }),
  };
  runInNewContext(functions, sandbox);
  return sandbox;
}

function close(actual, expected, label) {
  assert.ok(Math.abs(actual - expected) < 0.000001, label + ": expected " + expected + ", received " + actual);
}

const eligibleState = makeState();
const eligible = makeSandbox(eligibleState);
eligible.withdrawLISA(2_000, "first-home", 500_000, true, true, true, true, false);
close(eligibleState.isa.lifetime.balance, 8_000, "LISA gross withdrawal");
close(eligibleState.lisaFirstHomePending.netAmount, 1_600, "20% charge leaves 80% reserved");
close(eligibleState.lisaFirstHomePending.charge, 400, "20% high-value home charge");
assert.equal(eligibleState.cash, 100_000, "LISA funds are not released as spendable cash");

eligible.withdrawLISA(1_000, "first-home", 500_000, true, true, true, true, false);
close(eligibleState.isa.lifetime.balance, 7_000, "second withdrawal for same purchase is allowed");
close(eligibleState.lisaFirstHomePending.grossAmount, 3_000, "multiple withdrawals accumulate");
close(eligibleState.lisaFirstHomePending.netAmount, 2_400, "multiple net withdrawals accumulate");
close(eligibleState.lisaFirstHomePending.charge, 600, "multiple withdrawal charges accumulate");

const balanceBeforeInvalid = eligibleState.isa.lifetime.balance;
eligible.withdrawLISA(500, "first-home", 400_000, true, true, true, true, false);
assert.equal(eligibleState.isa.lifetime.balance, balanceBeforeInvalid, "different planned purchase price is rejected");
eligible.withdrawLISA(500, "first-home", 500_000, false, true, true, true, false);
assert.equal(eligibleState.isa.lifetime.balance, balanceBeforeInvalid, "mortgage requirement is enforced");
eligible.withdrawLISA(500, "first-home", 500_000, true, false, true, true, false);
assert.equal(eligibleState.isa.lifetime.balance, balanceBeforeInvalid, "first-time buyer attestation is enforced");
eligible.withdrawLISA(500, "first-home", 500_000, true, true, false, true, false);
assert.equal(eligibleState.isa.lifetime.balance, balanceBeforeInvalid, "main residence requirement is enforced");
eligible.withdrawLISA(500, "first-home", 500_000, true, true, true, false, false);
assert.equal(eligibleState.isa.lifetime.balance, balanceBeforeInvalid, "conveyancer requirement is enforced");
eligible.withdrawLISA(500, "other", null, false, false, false, false, false);
assert.equal(eligibleState.isa.lifetime.balance, balanceBeforeInvalid, "other withdrawals are blocked while a purchase is pending");

eligible.buyProperty("apt1", 10, 25);
assert.equal(eligibleState.properties.length, 0, "a different property price cannot use pending LISA funds");
eligible.buyProperty("city1", 0.4, 25);
assert.equal(eligibleState.properties.length, 0, "deposit must include all reserved LISA funds");
eligible.buyProperty("city1", 10, 25);
assert.equal(eligibleState.properties.length, 1, "matching property purchase completes");
assert.equal(eligibleState.hasEverOwnedProperty, true, "property ownership is remembered");
assert.equal(eligibleState.lisaFirstHomePending, null, "pending LISA funds clear after purchase");
close(eligibleState.cash, 52_400, "pending LISA funds are applied to the property deposit");
close(eligibleState.properties[0].mortgageBalance, 450_000, "mortgage balance after LISA-assisted deposit");

const previousOwnerState = makeState({ hasEverOwnedProperty: true });
const previousOwner = makeSandbox(previousOwnerState);
previousOwner.withdrawLISA(1_000, "first-home", 210_000, true, true, true, true, false);
assert.equal(previousOwnerState.isa.lifetime.balance, 10_000, "previous property ownership blocks first-home withdrawal");

const invalidOpeningAgeState = makeState({ lisaOpeningAge: 40 });
const invalidOpeningAge = makeSandbox(invalidOpeningAgeState);
invalidOpeningAge.withdrawLISA(1_000, "first-home", 210_000, true, true, true, true, false);
assert.equal(invalidOpeningAgeState.isa.lifetime.balance, 10_000, "LISA opened at age 40 is not eligible for first-home withdrawal");

const openingState = {
  mode: "adult",
  day: 10,
  cash: 1_000,
  lisaOpeningAge: null,
  lisaOpenedDay: null,
  lisaYearContributed: 0,
  isaYearContributed: 0,
  isa: { lifetime: { balance: 0 } },
};
const openingSandbox = {
  state: openingState,
  adultToolsAvailable: () => true,
  lisaAllowanceLeft: () => 4_000,
  isaAllowanceLeft: () => 20_000,
  saveState: () => {},
  renderAll: () => {},
  toast: () => {},
};
const depositLISA = runInNewContext(
  "(" + extractFunction(html, "depositLISA", "\\nfunction expireLISAPendingPurchase") + ")",
  openingSandbox,
);
depositLISA(100, 17);
assert.equal(openingState.cash, 1_000, "LISA cannot be opened before age 18");
depositLISA(100, 40);
assert.equal(openingState.cash, 1_000, "LISA cannot be opened at age 40");
depositLISA(100, 25);
close(openingState.cash, 900, "eligible LISA contribution deducts cash");
close(openingState.isa.lifetime.balance, 125, "eligible LISA contribution receives 25% bonus");
assert.equal(openingState.lisaOpeningAge, 25);
openingState.day = openingState.lisaOpenedDay + 25 * 365;
depositLISA(100, 25);
close(openingState.cash, 900, "LISA contributions stop at age 50");

const shortHoldState = makeState({ day: 200, lisaOpenedDay: 1 });
const shortHold = makeSandbox(shortHoldState);
shortHold.withdrawLISA(1_000, "first-home", 210_000, true, true, true, true, false);
assert.equal(shortHoldState.isa.lifetime.balance, 10_000, "12-month holding period is enforced");

const underCapState = makeState();
const underCap = makeSandbox(underCapState);
underCap.withdrawLISA(2_000, "first-home", 450_000, true, true, true, true, false);
close(underCapState.lisaFirstHomePending.netAmount, 2_000, "£450,000 home has no withdrawal charge");
close(underCapState.lisaFirstHomePending.charge, 0, "no charge at the price cap");

const age60State = makeState({ lisaFirstHomePending: null });
const age60 = makeSandbox(age60State);
age60.withdrawLISA(1_000, "other", null, false, false, false, false, true);
close(age60State.isa.lifetime.balance, 9_000, "age-60 withdrawal reduces LISA balance");
close(age60State.cash, 101_000, "age-60 withdrawal has no charge");

const standardWithdrawalState = makeState();
const standardWithdrawal = makeSandbox(standardWithdrawalState);
standardWithdrawal.withdrawLISA(1_000, "other", null, false, false, false, false, false);
close(standardWithdrawalState.cash, 100_750, "under-60 other withdrawal receives 75% after charge");

const cancelState = makeState();
const cancel = makeSandbox(cancelState);
cancel.withdrawLISA(2_000, "first-home", 500_000, true, true, true, true, false);
cancel.cancelLISAFirstHomePurchase();
close(cancelState.isa.lifetime.balance, 10_000, "cancel returns full gross amount and refunds charge");
assert.equal(cancelState.lisaFirstHomePending, null);

const expiryState = makeState({
  day: 492,
  lisaFirstHomePending: { homePrice: 500_000, firstWithdrawalDay: 400, grossAmount: 2_000, netAmount: 1_600, charge: 400 },
  isa: { lifetime: { balance: 8_000 } },
});
const expiry = makeSandbox(expiryState);
assert.equal(expiry.expireLISAPendingPurchase(), true);
close(expiryState.isa.lifetime.balance, 10_000, "expired purchase returns gross LISA amount");
assert.equal(expiryState.lisaFirstHomePending, null);

const negativeEquityState = makeState({
  cash: 10_000,
  hasEverOwnedProperty: true,
  properties: [{ id: 1, name: "Negative equity home", value: 100_000, mortgageBalance: 120_000 }],
});
const negativeEquity = makeSandbox(negativeEquityState);
negativeEquity.sellProperty(1);
assert.equal(negativeEquityState.properties.length, 1, "sale is blocked when cash cannot cover negative equity");
negativeEquityState.cash = 30_000;
negativeEquity.sellProperty(1);
assert.equal(negativeEquityState.properties.length, 0, "sale completes when shortfall can be paid");
close(negativeEquityState.cash, 10_000, "negative equity shortfall is settled from cash");
assert.equal(negativeEquityState.hasEverOwnedProperty, true, "selling never resets first-time buyer history");

process.stdout.write("BasePay property and Lifetime ISA tests passed.\n");
