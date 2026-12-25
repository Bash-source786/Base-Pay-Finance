import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync("index.html", "utf8");
const rulesContext = { window: {} };
runInNewContext(readFileSync("basepay-financial-rules.js", "utf8"), rulesContext);

function extractFunction(source, name, followingMarker) {
  const start = source.indexOf("function " + name + "(");
  if (start < 0) throw new Error("Missing function: " + name);
  const end = source.indexOf(followingMarker, start);
  if (end < 0) throw new Error("Missing end marker for: " + name);
  return source.slice(start, end).trim();
}
function close(actual, expected, label, tolerance = 0.000001) {
  assert.ok(Math.abs(actual - expected) < tolerance, label + ": expected " + expected + ", received " + actual);
}

const plans = {
  plan1: { threshold: 26900, rate: 0.09 },
  plan2: { threshold: 29385, rate: 0.09 },
  plan4: { threshold: 33795, rate: 0.09 },
  plan5: { threshold: 25000, rate: 0.09 },
  postgraduate: { threshold: 21000, rate: 0.06 },
};
const computePAYE = runInNewContext(
  "(" + extractFunction(html, "computePAYE", "\nfunction creditTierFor") + ")",
  { STUDENT_LOAN_PLANS: plans, window: rulesContext.window },
);
let payslip = computePAYE(33600, true, "plan2");
close(payslip.incomeTax, 4206, "£33,600 income tax");
close(payslip.ni, 1682.4, "£33,600 National Insurance");
close(payslip.studentLoan, 379.35, "2026/27 Plan 2 repayment");
close(payslip.personalAllowance, 12570, "standard Personal Allowance");
close(computePAYE(33600, true, "plan5").studentLoan, 774, "2026/27 Plan 5 repayment");
close(computePAYE(33600, true, "postgraduate").studentLoan, 756, "postgraduate repayment");
close(computePAYE(33600, true, "plan4").studentLoan, 0, "Plan 4 repayment below threshold");
payslip = computePAYE(100000, false);
close(payslip.incomeTax, 27432, "income tax at £100,000");
close(payslip.personalAllowance, 12570, "Personal Allowance at £100,000");
payslip = computePAYE(110000, false);
close(payslip.incomeTax, 33432, "income tax with tapered Personal Allowance at £110,000");
close(payslip.personalAllowance, 7570, "Personal Allowance at £110,000");
payslip = computePAYE(125140, false);
close(payslip.incomeTax, 42516, "income tax at the zero-allowance threshold");
close(payslip.personalAllowance, 0, "Personal Allowance at £125,140");
payslip = computePAYE(135140, false);
close(payslip.incomeTax, 47016, "additional-rate income tax above £125,140");
close(computePAYE(-100, false).incomeTax, 0, "negative gross income is safely normalized");

const monthlyPaymentFor = runInNewContext(
  "(" + extractFunction(html, "monthlyPaymentFor", "\nfunction isaAllowanceLeft") + ")",
);
close(monthlyPaymentFor(1200, 0, 12), 100, "interest-free monthly loan payment");
assert.ok(monthlyPaymentFor(1200, 12, 12) > 100, "APR must increase the monthly repayment.");

const creditTierFor = runInNewContext(
  "(" + extractFunction(html, "creditTierFor", "\nfunction flavorTier") + ")",
);
assert.equal(creditTierFor(800).label, "Excellent");
assert.equal(creditTierFor(800).cardLimit, 5000);
assert.equal(creditTierFor(650).label, "Good");
assert.equal(creditTierFor(500).label, "Fair");
assert.equal(creditTierFor(499).label, "Poor");
assert.equal(creditTierFor(null).label, "No score yet");

const debtState = {
  credit: { card: { balance: 200 }, loan: { balance: 300 }, bnpl: [{ remaining: 50 }] },
  properties: [{ mortgageBalance: 1000 }],
};
const totalDebt = runInNewContext(
  "(" + extractFunction(html, "totalDebt", "\nfunction currentAnnualGross") + ")",
  { state: debtState },
);
close(totalDebt(), 1550, "total debt includes card, loan, BNPL and mortgage balances");

const netWorthState = {
  cash: 100,
  savings: { balance: 200 },
  premiumBonds: { balance: 300 },
  isa: {
    cash: { balance: 400 }, stocks: { balance: 500 },
    juniorCash: { balance: 600 }, juniorStocks: { balance: 700 },
    lifetime: { balance: 900 }, innovative: { balance: 1000, loans: [
      { amount: 1100, defaulted: false, sold: false },
      { amount: 1200, defaulted: true, sold: false },
      { amount: 1300, defaulted: false, sold: true },
    ] },
  },
  fixedTerm: { amount: 800 },
  credit: { card: { balance: 200 }, loan: { balance: 300 }, bnpl: [{ remaining: 50 }] },
  properties: [{ value: 2000, mortgageBalance: 1000 }],
  investments: [],
  pension: { balance: 1500 },
};
const totalLiquid = runInNewContext(
  "(" + extractFunction(html, "totalLiquid", "\nfunction netWorth") + ")",
  { state: netWorthState },
);
const debtForWorth = runInNewContext(
  "(" + extractFunction(html, "totalDebt", "\nfunction currentAnnualGross") + ")",
  { state: netWorthState },
);
const netWorth = runInNewContext(
  "(" + extractFunction(html, "netWorth", "\nfunction computeFinancialHealthScore") + ")",
  { state: netWorthState, totalDebt: debtForWorth, totalLiquid, totalInvestmentsValue: () => 1400 },
);
close(netWorth(), 9950, "net worth includes ISA principal and excludes defaulted/sold IFISA loan parts");

const scoreSource = extractFunction(html, "recalcCreditScore", "\n/* ---------------- TRADING ---------------- */");
const scoreState = {
  day: 30,
  applications: [],
  properties: [],
  credit: {
    score: 640, card: { balance: 500, limit: 1000, missed: 0 }, loan: null, bnpl: [],
    onTimeStreak: 0, scoredMissedPayments: 0, scoredAccountAgeBonus: 0, firstProductDay: null,
  },
};
const recalcCreditScore = runInNewContext("(" + scoreSource + ")", { state: scoreState });
recalcCreditScore(false);
assert.equal(scoreState.credit.score, 640, "medium utilisation does not create an arbitrary score change");
recalcCreditScore(false);
assert.equal(scoreState.credit.score, 640, "score recalculation is idempotent on the same simulated day");
scoreState.day = 60;
scoreState.credit.card.missed = 1;
recalcCreditScore(false);
assert.equal(scoreState.credit.score, 615, "a new missed payment applies a one-off 25-point penalty");
recalcCreditScore(false);
assert.equal(scoreState.credit.score, 615, "the same missed payment is not penalised repeatedly");
scoreState.day = 90;
recalcCreditScore(false);
assert.equal(scoreState.credit.score, 615, "a previously scored missed payment is not re-applied next month");
scoreState.day = 120;
recalcCreditScore(true);
scoreState.day = 150;
recalcCreditScore(true);
assert.equal(scoreState.credit.score, 616, "fractional on-time improvements accumulate between monthly reviews");
const ageState = {
  day: 30, applications: [], properties: [],
  credit: { score: 640, card: null, loan: null, bnpl: [], firstProductDay: 1, scoredAccountAgeBonus: 0, scoredMissedPayments: 0 },
};
const ageScore = runInNewContext("(" + scoreSource + ")", { state: ageState });
ageScore(false);
assert.equal(ageState.credit.score, 641, "account age bonus is capped");
ageState.day = 60;
ageScore(false);
assert.equal(ageState.credit.score, 641, "account age bonus is not added repeatedly");
const missedDebtState = {
  day: 30, applications: [], properties: [{ missedCount: 1 }],
  credit: { score: 640, card: null, loan: null, bnpl: [{ missedCount: 2 }], scoredMissedPayments: 0 },
};
const missedDebtScore = runInNewContext("(" + scoreSource + ")", { state: missedDebtState });
missedDebtScore(false);
assert.equal(missedDebtState.credit.score, 565, "BNPL and mortgage misses are included in the score penalty");
const closedAccountState = {
  day: 30, applications: [], properties: [],
  credit: { score: 640, card: null, loan: null, bnpl: [], totalMissedPayments: 1, scoredMissedPayments: 0 },
};
const closedAccountScore = runInNewContext("(" + scoreSource + ")", { state: closedAccountState });
closedAccountScore(false);
assert.equal(closedAccountState.credit.score, 615, "cumulative missed payments remain scored after an account is closed");

const youthState = {
  mode: "youth", cash: 100,
  isa: {
    cash: { balance: 0 }, stocks: { balance: 0 }, lifetime: { balance: 0 },
    innovative: { balance: 0, loans: [] }, juniorCash: { balance: 0 }, juniorStocks: { balance: 0 },
  },
  investments: [], pension: { balance: 0, employeePct: 0 }, credit: { bnpl: [] }, properties: [],
  day: 1, lisaOpenedDay: 1,
};
const notices = [];
const shared = { state: youthState, adultToolsAvailable: () => youthState.mode === "adult", toast: m => notices.push(m), saveState: () => {}, renderAll: () => {}, checkAchievements: () => {}, isaAllowanceLeft: () => 20000 };
for (const [name, end] of [
  ["depositCashISA", "\nfunction depositStocksISA"],
  ["depositStocksISA", "\nfunction depositJuniorCashISA"],
  ["depositLISA", "\nfunction withdrawLISA"],
  ["withdrawLISA", "\nfunction withdrawCashISA"],
  ["withdrawCashISA", "\nfunction withdrawStocksISA"],
  ["withdrawStocksISA", "\nfunction buyIFISALoan"],
  ["buyIFISALoan", "\nfunction sellIFISALoan"],
  ["sellIFISALoan", "\nfunction withdrawIFISA"],
  ["withdrawIFISA", "\nfunction setPensionPct"],
  ["setPensionPct", "\nfunction pensionTopUp"],
  ["pensionTopUp", "\nfunction toggleShariah"],
]) {
  const fn = runInNewContext("(" + extractFunction(html, name, end) + ")", shared);
  fn(name === "sellIFISALoan" ? 1 : name === "setPensionPct" ? 5 : 50, "other", 300000, true);
}
assert.equal(youthState.cash, 100, "Youth Mode cannot deposit or withdraw adult ISA/pension products.");
assert.equal(youthState.pension.balance, 0);
assert.equal(youthState.isa.cash.balance, 0);
assert.equal(youthState.isa.stocks.balance, 0);
assert.equal(youthState.isa.lifetime.balance, 0);
assert.equal(youthState.isa.innovative.balance, 0);

const invalidJunior = runInNewContext(
  "(" + extractFunction(html, "depositJuniorAccount", "\nfunction depositLISA") + ")",
  { ...shared, state: youthState },
);
invalidJunior(50, "cash");
assert.equal(youthState.cash, 100, "Junior ISA helper cannot be redirected into an adult ISA account.");

const buyAsset = runInNewContext(
  "(" + extractFunction(html, "buyAsset", "\nfunction sellAsset") + ")",
  { ...shared, state: youthState, tradeCapActive: () => false, toast: m => notices.push(m) },
);
buyAsset("not-a-real-asset", "gia", 50);
assert.equal(youthState.cash, 100, "Youth Mode cannot buy into a General Investment Account.");
assert.equal(youthState.investments.length, 0);
youthState.mode = "adult";
buyAsset("not-a-real-asset", "invalid-wrapper", 50);
assert.equal(youthState.investments.length, 0, "An invalid investment wrapper cannot create free holdings.");
const sellAsset = runInNewContext(
  "(" + extractFunction(html, "sellAsset", "\nfunction bankOf") + ")",
  { ...shared, state: youthState, toast: m => notices.push(m) },
);
youthState.mode = "youth";
sellAsset("not-a-real-asset", "isaStocks", "all");
assert.equal(youthState.investments.length, 0, "Youth Mode cannot sell from adult investment wrappers.");

const loanApplicationState = { mode: "adult", credit: { loan: null }, cash: 1000, applications: [], day: 1 };
const applyLoan = runInNewContext(
  "(" + extractFunction(html, "applyLoan", "\nfunction payLoanExtra") + ")",
  { state: loanApplicationState, creditGateOK: () => true, toast: () => {}, saveState: () => {}, renderAll: () => {}, creditTierFor: () => ({ loanApr: 10 }), monthlyPaymentFor: () => 100 },
);
applyLoan(50001, 24);
applyLoan(1000, 61);
assert.equal(loanApplicationState.credit.loan, null, "Invalid loan amounts and terms must be rejected.");

const propertyState = { mode: "adult", cash: 10000, credit: { score: 640 }, properties: [], day: 1 };
const buyProperty = runInNewContext(
  "(" + extractFunction(html, "buyProperty", "\nfunction overpayMortgage") + ")",
  { state: propertyState, propertyGateOK: () => true, PROPERTY_LISTINGS: [{ id: "test", name: "Test home", price: 100000 }], creditTierFor: () => ({ mortgageApr: 5 }), monthlyPaymentFor: () => 500, toast: () => {}, saveState: () => {}, renderAll: () => {}, checkAchievements: () => {} },
);
buyProperty("test", 4, 25);
buyProperty("test", 10, 41);
assert.equal(propertyState.cash, 10000, "Invalid mortgage deposits and terms must not spend cash.");
assert.equal(propertyState.properties.length, 0, "Invalid mortgage applications must not create a property.");

const loanState = { mode: "adult", cash: 1000, credit: { loan: { balance: 500 } } };
const payLoanExtra = runInNewContext(
  "(" + extractFunction(html, "payLoanExtra", "\nfunction makeBNPLPurchase") + ")",
  { state: loanState, adultToolsAvailable: () => true, toast: () => {}, saveState: () => {}, renderAll: () => {} },
);
payLoanExtra(600);
assert.equal(loanState.cash, 1000, "Overpaying a personal loan cannot take more cash than the balance.");
assert.equal(loanState.credit.loan.balance, 500);
payLoanExtra(500);
assert.equal(loanState.cash, 500);
assert.equal(loanState.credit.loan.balance, 0);

const mortgageState = { mode: "adult", cash: 1000, properties: [{ id: 1, name: "Test home", mortgageBalance: 700 }] };
const overpayMortgage = runInNewContext(
  "(" + extractFunction(html, "overpayMortgage", "\nfunction sellProperty") + ")",
  { state: mortgageState, adultToolsAvailable: () => true, toast: () => {}, saveState: () => {}, renderAll: () => {}, checkAchievements: () => {} },
);
overpayMortgage(1, 800);
assert.equal(mortgageState.cash, 1000, "Overpaying a mortgage cannot take more cash than the balance.");
assert.equal(mortgageState.properties[0].mortgageBalance, 700);
overpayMortgage(1, 700);
assert.equal(mortgageState.cash, 300);
assert.equal(mortgageState.properties[0].mortgageBalance, 0);

const paydaySource = extractFunction(html, "payday", "\n/* ---------------- CREDIT SCORE ---------------- */");
function paydayState(employeePct) {
  return {
    mode: "adult", day: 30, monthlyGross: 2800, studentLoan: false, studentLoanPlan: "plan5", budget: null, cash: 0,
    pension: { employeePct, balance: 0 }, savings: { balance: 0 },
    isa: { cash: { balance: 0 }, juniorCash: { balance: 0 }, innovative: { balance: 0, loans: [], balance: 0 } },
    premiumBonds: { balance: 0, wins: [] }, fixedTerm: null,
    credit: { score: 640, card: null, loan: null, bnpl: [], onTimeStreak: 0 }, properties: [],
    applications: [], lastPayslip: null,
  };
}
function runPayday(state) {
  const fn = runInNewContext("(" + paydaySource + ")", {
    state, computePAYE: () => ({ incomeTax: 0, ni: 0, studentLoan: 0 }),
    bankOf: () => ({ fee: 0, od: 0, odApr: 0, name: "Test Bank" }),
    effectiveSavingsRate: () => 0, processBNPLInstalments: () => ({ paid: 0, missed: 0 }),
    addNews: () => {}, recalcCreditScore: () => {},
  });
  fn();
}
const noEmployeePension = paydayState(0);
runPayday(noEmployeePension);
close(noEmployeePension.lastPayslip.pensionEmployer, 0, "employer pension contribution is zero without an employee contribution");
close(noEmployeePension.pension.balance, 0, "no pension contribution means no employer top-up");
const employeePension = paydayState(5);
runPayday(employeePension);
close(employeePension.lastPayslip.pensionEmployee, 140, "employee pension contribution");
close(employeePension.lastPayslip.pensionEmployer, 84, "3% employer contribution only after employee contributes");
close(employeePension.lastPayslip.pensionRelief, 35, "relief-at-source top-up");
close(employeePension.pension.balance, 259, "employee, employer and tax relief contributions reconcile");

const advanceDay = extractFunction(html, "advanceDay", "\nfunction processBNPLInstalments");
assert.ok(!advanceDay.includes("recalcCreditScore"), "Credit score must not be recalculated on every simulated day.");
assert.ok(paydaySource.includes("recalcCreditScore(creditPaymentMade&&!creditPaymentMissed)"), "Credit score must be recalculated after monthly payment outcomes.");

assert.ok(html.includes("Scottish Income Tax bands are different and are not modelled here."), "Payslip must disclose that Scottish Income Tax is not modelled.");
assert.ok(readFileSync("about-calculations.html", "utf8").includes("Scotland has different Income Tax bands") && readFileSync("about-calculations.html", "utf8").includes("scottish-income-tax"), "Calculation notes must disclose the Scottish tax limitation and link to the official rates.");
console.log("BasePay finance calculations, regional tax disclosure, credit scoring and Youth/Adult access checks passed.");
