import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const context = { window: {} };
vm.runInNewContext(readFileSync('basepay-financial-rules.js', 'utf8'), context);
vm.runInNewContext(readFileSync('basepay-calculators.js', 'utf8'), context);
const rules = context.window.BASEPAY_FINANCIAL_RULES;
const page = readFileSync('plan5-estimator.html', 'utf8');
const about = readFileSync('about-calculations.html', 'utf8');
assert.ok(page.includes('Estimated monthly payroll deduction') && page.includes('id="monthly">—</output>'), 'The static fallback must not show a stale example before JavaScript calculates.');
assert.ok(page.includes('Enter a salary and select Calculate to see the annual estimate.'), 'The no-JavaScript fallback must explain how to obtain an estimate without showing stale results.');
assert.equal(rules.plan5.annualThreshold, 25000, 'The current 2026/27 Plan 5 threshold must remain active.');
assert.equal(rules.plan5.nextAnnualThreshold, 26025, 'The announced 2027/28 Plan 5 threshold must be recorded separately.');
assert.equal(rules.plan5.nextPeriod, 'From 6 April 2027');
assert.ok(rules.sources.studentLoansPayroll.includes('student-loan-deduction-tables'), 'The payroll rounding source must be official HMRC guidance.');
assert.ok(page.includes('id="payroll-source-link"') && page.includes('HMRC payroll deduction tables'), 'The calculator must visibly link to the payroll rounding source.');
assert.ok(about.includes('id="student-loans-payroll"') && about.includes('studentLoansPayroll'), 'The calculations guide must cite the HMRC payroll table too.');
const calc = context.window.BasePayCalculators.calculatePlan5;
const close = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 0.000001, label + ': expected ' + expected + ', got ' + actual);

for (const [salary, annual, monthly] of [
  ['0', 0, 0],
  ['25000', 0, 0],
  ['25001', 0.09, 0],
  ['30000', 450, 37],
  ['50000', 2250, 187],
  ['30000.50', 450.045, 37],
  ['25000.01', 0.0009, 0]
]) {
  const result = calc(salary);
  assert.equal(result.valid, true, 'Salary ' + salary + ' should be accepted');
  close(result.annualRepayment, annual, 'Annual repayment at £' + salary);
  assert.equal(result.monthlyPayrollRepayment, monthly, 'Whole-pound monthly payroll repayment at £' + salary);
}
for (const value of ['', '   ', '-1', 'NaN', 'Infinity', '1e9', '10000000.01', '12.345', 'abc', '£30000', '30,000', '1e309', '999999999999999999999999999']) {
  assert.equal(calc(value).valid, false, 'Invalid salary must be rejected: ' + JSON.stringify(value));
}
assert.equal(calc('10000000').valid, true, 'Configured maximum salary is accepted');
assert.equal(calc('30000').threshold, 25000, 'The future threshold must not leak into current-year calculations.');
const roundingCases = [
  ['25000.11', 0],
  ['25133.22', 0],
  ['25133.34', 1],
  ['30000.00', 37],
  ['50000.00', 187]
];
for (const [salary, expected] of roundingCases) {
  assert.equal(calc(salary).monthlyPayrollRepayment, expected, 'Rounding boundary at £' + salary);
}

const minimum = context.window.BasePayCalculators.calculateMinimumWage;
assert.equal(minimum('12.71','21plus',false).meetsRate,true,'Adult minimum wage threshold is met exactly');
assert.equal(minimum('12.70','21plus',false).meetsRate,false,'A penny below the threshold is not enough');
for (const value of ['', '-1', '10000.01', 'NaN']) assert.equal(minimum(value,'21plus',false).valid,false,'Invalid hourly pay is rejected');
const payslip = context.window.BasePayCalculators.calculatePayslip;
assert.equal(payslip({gross:'2500',tax:'200',ni:'120',loan:'0',pension:'0',other:'0',actual:'2180'}).net,2180);
assert.equal(payslip({gross:'',tax:'0',ni:'0',loan:'0',pension:'0',other:'0'}).valid,false,'Blank gross pay is rejected');
assert.equal(payslip({gross:'100',tax:'101',ni:'0',loan:'0',pension:'0',other:'0'}).valid,false,'Deductions cannot exceed gross pay');
assert.equal(payslip({gross:'100',tax:'-1',ni:'0',loan:'0',pension:'0',other:'0'}).valid,false,'Negative deductions are rejected');
// The other standalone calculators must reject blank, whitespace, malformed and extreme inputs.
const parseMoney = context.window.BasePayCalculators.parseMoneyInput;
for (const value of ['', '   ', '-0.01', 'NaN', 'Infinity', '1e309', '£100', '1,000', '10.999', '10000001']) {
  assert.equal(parseMoney(value, 'amount', 10000000).valid, false, 'Malformed or unsafe money input is rejected: ' + JSON.stringify(value));
}
assert.equal(parseMoney('0', 'amount', 10000000).valid, true, 'Zero is a valid boundary value');
assert.equal(parseMoney('10000000', 'amount', 10000000).valid, true, 'The configured maximum is inclusive');
assert.equal(parseMoney('10000000.01', 'amount', 10000000).valid, false, 'Values above the configured maximum are rejected');

for (const [pay, age, apprentice, expectedMinimum] of [
  ['8.00','under18',false,8.00],['10.85','18to20',false,10.85],
  ['12.71','21plus',false,12.71],['8.00','under18',true,8.00]
]) {
  const result=minimum(pay,age,apprentice);
  assert.equal(result.valid,true);
  assert.equal(result.minimum,expectedMinimum);
}
for (const value of ['', '   ', '-1', 'NaN', 'Infinity', '10000.01', '£12.71', '1,000', '1e309']) {
  assert.equal(minimum(value,'21plus',false).valid,false,'Invalid minimum-wage input is rejected: '+JSON.stringify(value));
}
assert.equal(minimum('12.70','21plus',false).meetsRate,false);
assert.equal(minimum('12.71','21plus',false).meetsRate,true);

const invalidPayslip = (field,value) => payslip({gross:'2500',tax:'200',ni:'120',loan:'0',pension:'0',other:'0',actual:'' , [field]:value});
for (const [field,value] of [['gross',''],['gross','   '],['gross','-1'],['gross','£2,500'],['gross','2,500'],['gross','1e309'],['tax','-0.01'],['ni','NaN'],['loan','Infinity'],['pension','10000001']]) {
  const result=invalidPayslip(field,value);
  assert.equal(result.valid,false,'Invalid payslip field is rejected: '+field+'='+JSON.stringify(value));
  assert.equal(result.field,field,'Validation identifies the exact payslip field: '+field);
}
assert.equal(payslip({gross:'100',tax:'101',ni:'0',loan:'0',pension:'0',other:'0',actual:''}).valid,false,'Deductions exceeding gross pay are rejected');
assert.ok(readFileSync('payslip-checker.html','utf8').includes('id="reset"') && readFileSync('payslip-checker.html','utf8').includes('Figures cleared.'), 'Payslip reset must clear, not restore sample values');
assert.ok(readFileSync('plan5-estimator.html','utf8').includes('id="clear-salary"'), 'Plan 5 must expose a clear action');
assert.ok(readFileSync('minimum-wage-checker.html','utf8').includes('id="clear-rate"'), 'Minimum wage checker must expose a clear action');
const isa=readFileSync('isa-guide.html','utf8');
assert.ok(isa.includes('data-isa-allowance="adult"') && isa.includes('id="isa-reviewed-date"'), 'ISA guide must display a dated allowance year and review date');
assert.ok(rules.isaAllowances.adult===20000 && rules.isaAllowances.junior===9000 && rules.isaAllowances.lifetime===4000, 'ISA allowances must come from the shared rules configuration');
assert.equal(rules.isaAllowances.lifetimeFirstHomeAboveCapChargeRate,0.20,'Qualifying LISA first-home purchases above the cap use the 20% rate');
assert.equal(rules.isaAllowances.lifetimeWithdrawalChargeRate,0.25,'Other unauthorised LISA withdrawals retain the 25% rate');
assert.ok(isa.includes('registered contact at 16') && isa.includes('cannot withdraw the money until turning 18'), 'Junior ISA control and withdrawal ages must be distinguished');
assert.ok(isa.includes('lifetime-isa/withdrawing-money-from-your-lifetime-isa'), 'ISA guide must link to current official withdrawal guidance');

console.log('Plan 5 calculator tests passed: zero, threshold, £25,001, £30k, £50k, decimals, invalid values and payroll rounding.');
