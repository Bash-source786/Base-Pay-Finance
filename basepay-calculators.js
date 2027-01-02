/* Pure, validated calculator functions shared by standalone BasePay tools. */
(function (root) {
  'use strict';
  const rules = root.BASEPAY_FINANCIAL_RULES;
  if (!rules) throw new Error('BasePay financial rules must load before calculator functions.');

  function parseMoneyInput(raw, label, maximum) {
    const text = String(raw ?? '').trim();
    if (!text) return { valid: false, error: 'Enter ' + label + '.' };
    if (!/^(?:\d+|\d*\.\d{1,2})$/.test(text)) {
      return { valid: false, error: 'Enter ' + label + ' using digits and an optional decimal point (up to two decimal places). Do not include commas or a £ sign.' };
    }
    const value = Number(text);
    if (!Number.isFinite(value)) return { valid: false, error: 'Enter a valid ' + label + '.' };
    if (value < 0) return { valid: false, error: label + ' cannot be negative.' };
    if (value > maximum) return { valid: false, error: label + ' must be £' + maximum.toLocaleString('en-GB') + ' or less.' };
    return { valid: true, value };
  }

  function calculatePlan5(rawSalary) {
    const parsed = parseMoneyInput(rawSalary, 'annual gross salary', rules.limits.maximumAnnualSalary);
    if (!parsed.valid) return parsed;
    const salary = parsed.value;
    const plan = rules.plan5;
    const annualRepayment = Math.max(0, salary - plan.annualThreshold) * plan.rate;
    const monthlyGrossPence = Math.round(salary * 100) / 12;
    const monthlyThresholdPence = Math.round(plan.monthlyPayrollThreshold * 100);
    const monthlyExcessPence = Math.max(0, monthlyGrossPence - monthlyThresholdPence);
    const monthlyPayrollRepayment = Math.floor((monthlyExcessPence * plan.rate) / 100);
    return {
      valid: true,
      salary,
      annualRepayment,
      monthlyPayrollRepayment,
      annualisedMonthlyRepayment: annualRepayment / 12,
      monthlyGross: salary / 12,
      taxYear: rules.taxYear,
      threshold: plan.annualThreshold,
      rate: plan.rate
    };
  }

  function calculateMinimumWage(rawHourlyPay, ageGroup, apprentice) {
    const parsed = parseMoneyInput(rawHourlyPay, 'hourly pay', rules.limits.maximumHourlyPay);
    if (!parsed.valid) return parsed;
    const rates = rules.minimumWage.current;
    const minimum = apprentice ? rates.apprentice : ageGroup === 'under18'
      ? rates.under18 : ageGroup === '18to20' ? rates.age18to20 : ageGroup === '21plus'
        ? rates.age21plus : null;
    if (minimum === null) return { valid: false, error: 'Choose a valid age group.' };
    return { valid: true, hourlyPay: parsed.value, minimum, meetsRate: parsed.value >= minimum };
  }

  function calculatePayslip(rawValues) {
    const labels = {
      gross: 'gross pay', tax: 'Income Tax', ni: 'National Insurance',
      loan: 'student-loan deduction', pension: 'pension deduction', other: 'other deductions'
    };
    const values = {};
    for (const [key, label] of Object.entries(labels)) {
      const parsed = parseMoneyInput(rawValues[key], label, rules.limits.maximumAnnualSalary);
      if (!parsed.valid) return { ...parsed, field: key };
      values[key] = parsed.value;
    }
    const deductions = values.tax + values.ni + values.loan + values.pension + values.other;
    if (deductions > values.gross + 0.000001) {
      return { valid: false, field: 'gross', error: 'Your deductions exceed gross pay. Check the figures you entered.' };
    }
    const actualText = String(rawValues.actual ?? '').trim();
    let actual = null;
    if (actualText) {
      const parsed = parseMoneyInput(actualText, 'actual take-home pay', rules.limits.maximumAnnualSalary);
      if (!parsed.valid) return { ...parsed, field: 'actual' };
      actual = parsed.value;
    }
    const net = Math.round((values.gross - deductions) * 100) / 100;
    return {
      valid: true,
      net,
      actual,
      difference: actual === null ? null : Math.round((actual - net) * 100) / 100,
      values,
      deductions
    };
  }

  root.BasePayCalculators = Object.freeze({ parseMoneyInput, calculatePlan5, calculateMinimumWage, calculatePayslip });
})(typeof window !== 'undefined' ? window : globalThis);
