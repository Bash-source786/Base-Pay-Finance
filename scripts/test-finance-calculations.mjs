import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync("index.html", "utf8");
const completion = readFileSync("basepay-completion.js", "utf8");
const reviewFixes = readFileSync("basepay-review-fixes.js", "utf8");

function extractFunction(source, name, followingMarker) {
  const start = source.indexOf("function " + name + "(");
  if (start < 0) throw new Error("Missing function: " + name);
  const end = source.indexOf(followingMarker, start);
  if (end < 0) throw new Error("Missing end marker for: " + name);
  return source.slice(start, end).trim();
}

const computePAYE = runInNewContext(
  "(" + extractFunction(html, "computePAYE", "\nfunction reliefAtSourceContribution") + ")",
  { PLAN_2_ANNUAL_THRESHOLD: 29_385 },
);

function close(actual, expected, label) {
  assert.ok(Math.abs(actual - expected) < 0.000001, label + ": expected " + expected + ", received " + actual);
}

let payslip = computePAYE(33_600, true);
close(payslip.incomeTax, 4_206, "£33,600 income tax");
close(payslip.ni, 1_682.4, "£33,600 National Insurance");
close(payslip.studentLoan, 379.35, "£33,600 Plan 2 repayment");
close(payslip.personalAllowance, 12_570, "standard Personal Allowance");

payslip = computePAYE(100_000, false);
close(payslip.incomeTax, 27_432, "£100,000 income tax");
close(payslip.personalAllowance, 12_570, "Personal Allowance at £100,000");

payslip = computePAYE(110_000, false);
close(payslip.incomeTax, 33_432, "£110,000 income tax with tapered allowance");
close(payslip.personalAllowance, 7_570, "Personal Allowance at £110,000");

payslip = computePAYE(125_140, false);
close(payslip.incomeTax, 42_516, "£125,140 income tax");
close(payslip.personalAllowance, 0, "Personal Allowance at £125,140");

payslip = computePAYE(135_140, false);
close(payslip.incomeTax, 47_016, "£135,140 additional-rate income tax");

const reliefAtSourceContribution = runInNewContext(
  "(" + extractFunction(html, "reliefAtSourceContribution", "\nfunction creditTierFor") + ")",
);
const pension = reliefAtSourceContribution(2_800, 5);
close(pension.employeeGross, 140, "5% gross employee pension contribution");
close(pension.employeeNet, 112, "80% employee net payment under relief at source");
close(pension.taxRelief, 28, "20% basic-rate relief on gross contribution");
close(pension.employeeNet + pension.taxRelief, pension.employeeGross, "gross employee pension contribution reconciles");
const noPension = reliefAtSourceContribution(2_800, 0);
close(noPension.employeeGross, 0, "zero employee contribution");
close(noPension.taxRelief, 0, "zero contribution receives no relief");
const invalidPension = reliefAtSourceContribution(2_800, 16);
close(invalidPension.employeeGross, 0, "invalid contribution rate is rejected");

const applyLoanRepayment = runInNewContext(
  "(" + extractFunction(html, "applyLoanRepayment", "\nfunction payday") + ")",
);
const missedLoan = applyLoanRepayment(1_000, 12, 100, 50);
close(missedLoan.balance, 1_010, "loan interest accrues after a missed repayment");
close(missedLoan.payment, 0, "missed repayment does not reduce principal");
assert.equal(missedLoan.missed, true);
const paidLoan = applyLoanRepayment(1_000, 12, 100, 100);
close(paidLoan.balance, 910, "paid instalment covers interest then principal");
close(paidLoan.payment, 100, "scheduled instalment is collected");
assert.equal(paidLoan.missed, false);
const finalLoanPayment = applyLoanRepayment(1_000, 12, 2_000, 2_000);
close(finalLoanPayment.balance, 0, "final loan instalment is capped at amount owed");
close(finalLoanPayment.payment, 1_010, "final loan payment does not overcharge");
const invalidLoanRate = applyLoanRepayment(1_000, -1, 100, 100);
assert.equal(invalidLoanRate.missed, true, "invalid loan APR is rejected");

const debtState = {
  cash: -100,
  credit: {
    card: { balance: 200 },
    loan: { balance: 300 },
    bnpl: [{ remaining: 50 }],
  },
  properties: [{ mortgageBalance: 1_000 }],
};
const debtSandbox = { state: debtState };
const totalDebt = runInNewContext("(" + extractFunction(html, "totalDebt", "\nfunction totalDebtIncludingOverdraft") + ")", debtSandbox);
const totalDebtIncludingOverdraft = runInNewContext("(" + extractFunction(html, "totalDebtIncludingOverdraft", "\nfunction currentAnnualGross") + ")", {
  ...debtSandbox,
  totalDebt,
});
close(totalDebt(), 1_550, "net-worth debt excludes negative cash already reflected in assets");
close(totalDebtIncludingOverdraft(), 1_650, "financial-health debt includes overdraft usage");

const creditState = { mode: "adult", credit: { score: 640, onTimeStreak: 3 } };
const recordCreditPaymentMonth = runInNewContext(
  "(" + extractFunction(html, "recordCreditPaymentMonth", "\nfunction recalcCreditScore") + ")",
  { state: creditState },
);
recordCreditPaymentMonth(1, 0);
close(creditState.credit.score, 640.4, "on-time payment adds one small score improvement");
assert.equal(creditState.credit.onTimeStreak, 4, "on-time repayment extends the streak");
recordCreditPaymentMonth(0, 0);
close(creditState.credit.score, 640.4, "a month with no scheduled credit payment does not add score points");
recordCreditPaymentMonth(0, 1);
close(creditState.credit.score, 615.4, "missed repayment applies a one-off 25-point penalty");
assert.equal(creditState.credit.onTimeStreak, 0, "missed repayment resets the on-time streak");
recordCreditPaymentMonth(2, 2);
close(creditState.credit.score, 565.4, "each missed repayment is penalised once");
const youthCreditState = { mode: "youth", credit: { score: null, onTimeStreak: 0 } };
const youthRecordCreditPaymentMonth = runInNewContext(
  "(" + extractFunction(html, "recordCreditPaymentMonth", "\nfunction recalcCreditScore") + ")",
  { state: youthCreditState },
);
youthRecordCreditPaymentMonth(1, 1);
assert.equal(youthCreditState.credit.score, null, "Youth Mode has no credit score before age 18");

const bnplProcessorSource = extractFunction(html, "processBNPLInstalments", "\nfunction applyLoanRepayment");
const bnplPaidState = {
  day: 10,
  cash: 100,
  credit: { bnpl: [{ total: 100, remaining: 100, instalments: 2, dueDay: 10 }] },
};
const bnplPaid = runInNewContext("(" + bnplProcessorSource + ")", {
  state: bnplPaidState,
  bankOf: () => ({ od: 0 }),
  addNews: () => {},
});
const bnplPaidResult = bnplPaid();
assert.equal(bnplPaidResult.paid, 1, "BNPL on-time instalments are counted");
assert.equal(bnplPaidResult.missed, 0);
close(bnplPaidState.cash, 50, "BNPL instalment is deducted");
const bnplMissedState = {
  day: 10,
  cash: 0,
  credit: { bnpl: [{ total: 100, remaining: 100, instalments: 2, dueDay: 10 }] },
};
const bnplMissed = runInNewContext("(" + bnplProcessorSource + ")", {
  state: bnplMissedState,
  bankOf: () => ({ od: 0 }),
  addNews: () => {},
});
const bnplMissedResult = bnplMissed();
assert.equal(bnplMissedResult.paid, 0);
assert.equal(bnplMissedResult.missed, 1, "BNPL missed instalments are returned for credit scoring");
close(bnplMissedState.cash, -5, "BNPL late fee is charged");
assert.equal(bnplMissedState.credit.bnpl[0].missedCount, 1);

const actionState = {
  mode: "adult",
  cash: 1_000,
  credit: { loan: { balance: 500, remainingMonths: 12 } },
  properties: [{ id: 1, mortgageBalance: 700, name: "Test home" }],
};
const actionSandbox = {
  state: actionState,
  adultToolsAvailable: () => actionState.mode === "adult",
  toast: () => {},
  saveState: () => {},
  renderAll: () => {},
  checkAchievements: () => {},
};
const payLoanExtra = runInNewContext(
  "(" + extractFunction(html, "payLoanExtra", "\nfunction makeBNPLPurchase") + ")",
  actionSandbox,
);
payLoanExtra(600);
close(actionState.credit.loan.balance, 500, "personal loan overpayment above balance is rejected");
close(actionState.cash, 1_000, "rejected personal loan overpayment does not remove cash");
payLoanExtra(500);
close(actionState.credit.loan.balance, 0, "personal loan can be repaid in full");
close(actionState.cash, 500, "full loan repayment deducts exact cash amount");

const overpayMortgage = runInNewContext(
  "(" + extractFunction(html, "overpayMortgage", "\nfunction sellProperty") + ")",
  actionSandbox,
);
actionState.cash = 1_000;
overpayMortgage(1, 800);
close(actionState.properties[0].mortgageBalance, 700, "mortgage overpayment above balance is rejected");
close(actionState.cash, 1_000, "rejected mortgage overpayment does not remove cash");
overpayMortgage(1, 700);
close(actionState.properties[0].mortgageBalance, 0, "mortgage can be repaid in full");
close(actionState.cash, 300, "full mortgage overpayment deducts exact cash amount");

actionState.mode = "youth";
actionState.cash = 100;
actionState.isa = { cash: { balance: 0 } };
const depositCashISA = runInNewContext(
  "(" + extractFunction(html, "depositCashISA", "\nfunction depositStocksISA") + ")",
  { ...actionSandbox, state: actionState },
);
depositCashISA(50);
close(actionState.isa.cash.balance, 0, "Youth Mode cannot access adult Cash ISA actions");
close(actionState.cash, 100, "Youth Mode ISA guard preserves cash");

const loanWrapperMatch = reviewFixes.match(/computePAYE = function\(annualGross, hasStudentLoan\) \{[\s\S]*?\n  \};/);
if (!loanWrapperMatch) throw new Error("Missing student-loan plan wrapper");
const loanWrapperSource = loanWrapperMatch[0].replace(/^computePAYE = /, "").replace(/;$/, "");
const loanState = { studentLoanPlan: "plan2" };
const computePAYEWithPlan = runInNewContext("(" + loanWrapperSource + ")", {
  state: loanState,
  originalComputePAYE: (gross) => ({ incomeTax: 0, ni: 0, studentLoan: 0 }),
});
close(computePAYEWithPlan(33_600, true).studentLoan, 379.35, "Plan 2 repayment threshold");
loanState.studentLoanPlan = "plan5";
close(computePAYEWithPlan(33_600, true).studentLoan, 774, "Plan 5 repayment threshold");
loanState.studentLoanPlan = "postgraduate";
close(computePAYEWithPlan(33_600, true).studentLoan, 756, "postgraduate loan repayment rate");
loanState.studentLoanPlan = "plan4";
close(computePAYEWithPlan(33_600, true).studentLoan, 0, "Plan 4 repayment below threshold");

const emergencyState = {
  mode: "adult",
  cash: 100,
  savings: { balance: 200 },
  isa: {
    cash: { balance: 300 },
    stocks: { balance: 400 },
    juniorCash: { balance: 500 },
    juniorStocks: { balance: 600 },
    lifetime: { balance: 700 },
    innovative: { balance: 800 },
  },
  premiumBonds: { balance: 900 },
  fixedTerm: { amount: 1_000 },
};
const emergencyFundBalance = runInNewContext(
  "(" + extractFunction(html, "emergencyFundBalance", "\nfunction") + ")",
  { state: emergencyState },
);
close(emergencyFundBalance(), 1_000, "adult emergency fund includes accessible adult cash and excludes locked assets");
emergencyState.mode = "youth";
close(emergencyFundBalance(), 300, "youth emergency fund excludes adult ISA and Junior ISA money");

const annualIncomeState = { mode: "youth", startScenario: "youth-part-time", monthlyGross: 0 };
const currentAnnualGross = runInNewContext(
  "(" + extractFunction(html, "currentAnnualGross", "\nfunction") + ")",
  {
    state: annualIncomeState,
    window: { BasePayScenarioOptions: { youth: { "youth-part-time": { income: 420 } } } },
    ADULT_MONTHLY_GROSS: 2_800,
    YOUTH_MONTHLY_INCOME: 160,
  },
);
close(currentAnnualGross(), 5_040, "youth part-time annual income proxy");
annualIncomeState.mode = "adult";
annualIncomeState.startScenario = "university";
annualIncomeState.monthlyGross = 0;
close(currentAnnualGross(), 0, "combined university income is not treated as gross salary");

const scenarioFunctionMatch = completion.match(
  /function applyIllustrativeScenarioPayday\([\s\S]*?\n}\nwindow\.BasePayScenarioPayday/,
);
if (!scenarioFunctionMatch) throw new Error("Missing testable scenario payday calculation");
const scenarioFunctionSource = scenarioFunctionMatch[0].replace(/\nwindow\.BasePayScenarioPayday$/, "");
const applyScenarioPayday = runInNewContext("(" + scenarioFunctionSource + ")");

function makeState(mode, budget = null) {
  return {
    mode,
    budget,
    cash: 100,
    savings: { balance: 0 },
    isa: { juniorCash: { balance: 100 } },
    lastPayslip: { gross: 0, bankFee: 0, netPay: 0 },
  };
}

const adultState = makeState("adult");
const adultResult = applyScenarioPayday(
  adultState,
  { kind: "student", income: 1_100 },
  () => {
    adultState.cash += 160;
    adultState.isa.juniorCash.balance *= 1 + 4 / 100 / 12;
    adultState.lastPayslip = { gross: 160, bankFee: 0, netPay: 160 };
  },
  10,
  4,
  160,
);
close(adultState.cash, 1_190, "adult student cash after one bank fee");
close(adultState.isa.juniorCash.balance, 100, "adult student does not accrue Junior ISA interest");
close(adultResult.netScenarioIncome, 1_090, "adult student net scenario income");
assert.equal(adultState.lastPayslip.incomeType, "student_combined");
assert.equal(adultState.lastPayslip.bankFee, 10);
assert.equal(adultState.mode, "adult");

const budgetState = makeState("adult", { growth: 10, fun: 20 });
applyScenarioPayday(
  budgetState,
  { kind: "student", income: 1_100 },
  () => {
    budgetState.cash += 160;
    budgetState.isa.juniorCash.balance *= 1 + 4 / 100 / 12;
    budgetState.lastPayslip = { gross: 160, bankFee: 0, netPay: 160 };
  },
  10,
  4,
  160,
);
close(budgetState.cash, 318, "budgeted student cash receives fun allocation only");
close(budgetState.savings.balance, 109, "budgeted student savings receive growth allocation");
close(budgetState.isa.juniorCash.balance, 100, "budgeted adult student Junior ISA interest is reversed");

const youthState = makeState("youth");
const youthResult = applyScenarioPayday(
  youthState,
  { kind: "employment", income: 420 },
  () => {
    youthState.cash += 160;
    youthState.isa.juniorCash.balance *= 1 + 4 / 100 / 12;
    youthState.lastPayslip = { gross: 160, bankFee: 0, netPay: 160 };
  },
  0,
  4,
  160,
);
close(youthState.cash, 520, "youth part-time scenario removes allowance and adds wages");
close(youthState.isa.juniorCash.balance, 100 * (1 + 4 / 100 / 12), "youth Junior ISA interest remains");
close(youthResult.netScenarioIncome, 420, "youth part-time scenario income");
assert.equal(youthState.lastPayslip.incomeType, "part_time");

assert.ok(html.includes("Scotland differs"));
assert.ok(html.includes("Combined monthly income (maintenance + work)"));
assert.ok(html.includes("emergencyFundBalance()"));
assert.ok(!completion.includes("addScenarioSelectors"), "There must not be a second, conflicting scenario picker.");
assert.ok(completion.includes("window.BasePayScenarioOptions?.[state.mode]?.[state.startScenario]"));
assert.ok(reviewFixes.includes("'youth-part-time'") && reviewFixes.includes("'adult-part-time'") && reviewFixes.includes("university"));
assert.ok(reviewFixes.includes("const allowed=mode==='youth'?['pocket-money','youth-part-time']"));
assert.ok(reviewFixes.includes("state.cash=scenario.cash"));
assert.ok(html.includes("Student-loan balances are not tracked or included here"));
assert.ok(html.includes("not a real-world affordability or credit assessment"));
process.stdout.write("BasePay finance calculation tests passed.\n");
