import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const context = { window: {} };
runInNewContext(readFileSync('basepay-financial-rules.js','utf8'),context);
runInNewContext(readFileSync('basepay-calculators.js','utf8'),context);
const calc = context.window.BasePayCalculators;
for (const value of ['', '   ', '-1', '1,000', '£1000', '10.123', 'Infinity', 'NaN', '10000001']) {
  assert.equal(calc.parseMoneyInput(value,'amount',10000000).valid,false,'Reject invalid input: '+JSON.stringify(value));
}
assert.equal(calc.parseMoneyInput('0','amount',10000000).value,0);
assert.equal(calc.parseMoneyInput('10000000','amount',10000000).value,10000000);
assert.equal(calc.parseMoneyInput('12.34','amount',10000000).value,12.34);
for (const raw of ['', '  ', '-1', '1,000', '£1000']) {
  const result=calc.calculatePayslip({gross:raw,tax:'0',ni:'0',loan:'0',pension:'0',other:'0',actual:''});
  assert.equal(result.valid,false);assert.equal(result.field,'gross');
}
const normal=calc.calculatePayslip({gross:'2500.50',tax:'200',ni:'120.25',loan:'0',pension:'50',other:'10',actual:'2120.25'});
assert.equal(normal.valid,true);assert.equal(normal.net,2120.25);assert.equal(normal.difference,0);
const zero=calc.calculatePayslip({gross:'0',tax:'0',ni:'0',loan:'0',pension:'0',other:'0',actual:'0'});
assert.equal(zero.valid,true);assert.equal(zero.net,0);assert.equal(zero.difference,0);
const maximum=calc.calculatePayslip({gross:'10000000',tax:'0',ni:'0',loan:'0',pension:'0',other:'0',actual:''});
assert.equal(maximum.valid,true);assert.equal(maximum.net,10000000);
const overMaximum=calc.calculatePayslip({gross:'10000000.01',tax:'0',ni:'0',loan:'0',pension:'0',other:'0',actual:''});
assert.equal(overMaximum.valid,false);assert.equal(overMaximum.field,'gross');
const tooMuch=calc.calculatePayslip({gross:'100',tax:'80',ni:'30',loan:'0',pension:'0',other:'0',actual:''});
assert.equal(tooMuch.valid,false);assert.equal(tooMuch.field,'gross');
const actualInvalid=calc.calculatePayslip({gross:'100',tax:'0',ni:'0',loan:'0',pension:'0',other:'0',actual:'-1'});
assert.equal(actualInvalid.valid,false);assert.equal(actualInvalid.field,'actual');
for(const [age,rate] of [['under18','8.00'],['age18to20','10.85'],['21plus','12.71']]){
 assert.equal(calc.calculateMinimumWage(rate,age,false).meetsRate,true,'Exact minimum wage boundary for '+age);
 assert.equal(calc.calculateMinimumWage((Number(rate)-0.01).toFixed(2),age,false).meetsRate,false,'One penny below minimum wage for '+age);
}
assert.equal(calc.calculateMinimumWage('8.00','21plus',true).meetsRate,true,'Apprentice rate boundary');
assert.equal(calc.calculateMinimumWage('0','21plus',false).valid,true,'Zero hourly pay is a valid comparison input');
assert.equal(calc.calculateMinimumWage('10000','21plus',false).valid,true,'Configured maximum hourly pay is accepted');
assert.equal(calc.calculateMinimumWage('10000.01','21plus',false).valid,false,'Hourly pay above the maximum is rejected');
assert.equal(calc.calculateMinimumWage('100000000','21plus',false).valid,false);
const payslip=readFileSync('payslip-checker.html','utf8'),plan=readFileSync('plan5-estimator.html','utf8'),wage=readFileSync('minimum-wage-checker.html','utf8'),isa=readFileSync('isa-guide.html','utf8');
for(const id of ['gross-error','tax-error','ni-error','loan-error','pension-error','other-error','actual-error'])assert.ok(payslip.includes('id="'+id+'"'),'Missing payslip field error: '+id);
assert.ok(payslip.includes('Clear all figures'),'Payslip tool needs a clear action.');
assert.ok(plan.includes('reset-salary')&&plan.includes('Correct the salary above'),'Plan 5 must clear stale invalid results and allow reset.');
assert.ok(wage.includes('rate-help')&&wage.includes('reset-wage'),'Minimum wage must explain input format and allow reset.');
assert.ok(isa.includes('BASEPAY_FINANCIAL_RULES')&&isa.includes('junior-isa-allowance')&&isa.includes('lifetime-isa-allowance'),'ISA allowances must use shared configuration.');
const rules=context.window.BASEPAY_FINANCIAL_RULES;
const displayed=id=>Number(isa.match(new RegExp('<span id="'+id+'">([^<]+)</span>'))?.[1]?.replace(/,/g,''));
assert.equal(displayed('adult-isa-allowance'),rules.isaAllowances.adult);
assert.equal(displayed('junior-isa-allowance'),rules.isaAllowances.junior);
assert.equal(displayed('lifetime-isa-allowance'),rules.isaAllowances.lifetime);
assert.equal(displayed('ftb-isa-annual'),rules.firstTimeBuyerIsa2029.annualContribution);
assert.equal(displayed('ftb-isa-bonus'),rules.firstTimeBuyerIsa2029.bonusPercent);
assert.equal(displayed('ftb-isa-cap'),rules.firstTimeBuyerIsa2029.propertyCap);
assert.equal(displayed('ftb-isa-max'),rules.firstTimeBuyerIsa2029.maximumBonus);
assert.ok(isa.includes('Last reviewed:')&&isa.includes('id="isa-reviewed-date"'),'ISA guide must show its review date.');

console.log('Standalone calculator validation, field associations, reset and ISA configuration tests passed.');
