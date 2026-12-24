import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const context = { window: {} };
vm.runInNewContext(readFileSync("basepay-financial-rules.js", "utf8"), context);
const html = readFileSync("index.html", "utf8");
const planSource = html.match(/const STUDENT_LOAN_PLANS = window\.BASEPAY_FINANCIAL_RULES\.studentLoanPlans;/);
const calculation = html.match(/function computePAYE\(annualGross, hasStudentLoan, planId = 'plan5'\)\{[\s\S]*?\n\}/);
assert.ok(planSource, "Simulator must consume the shared financial rules.");
assert.ok(calculation, "Student-loan calculation must exist.");
context.STUDENT_LOAN_PLANS = context.window.BASEPAY_FINANCIAL_RULES.studentLoanPlans;
vm.runInNewContext(calculation[0] + "\nglobalThis.calculate = computePAYE;", context);
const cases = [["plan1",30000,279],["plan2",33600,379.35],["plan4",34000,18.45],["plan5",30000,450],["postgraduate",30000,540]];
for (const [plan,salary,expected] of cases) {
 const result=context.calculate(salary,true,plan);
 assert.equal(Math.round(result.studentLoan*100)/100,expected,plan+" annual repayment");
}
assert.equal(context.calculate(33600,false,"plan2").studentLoan,0,"No student loan must produce no deduction.");
assert.equal(context.calculate(30000,true,"unknown").studentLoan,450,"Unknown plans safely fall back to Plan 5.");
assert.equal(Math.round(context.calculate(33600,true,"plan2").studentLoan/12*100)/100,31.61,"The £2,800 monthly Plan 2 example must remain £31.61.");
console.log("All five student-loan plan calculations passed using the shared financial rules.");
