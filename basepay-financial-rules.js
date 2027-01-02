/* Single source of truth for date-sensitive UK financial figures shown by BasePay.
   Review this file each tax year and update the matching source/checklist before publishing. */
(function (root) {
  'use strict';
  root.BASEPAY_FINANCIAL_RULES = Object.freeze({
    taxYear: '2026/27',
    lastReviewed: '2 January 2027',
    lastReviewedISO: '2027-01-02',
    sources: Object.freeze({
      studentLoans: 'https://www.gov.uk/repaying-your-student-loan/what-you-pay',
      studentLoansPayroll: 'https://www.gov.uk/government/publications/sl3-student-loan-deduction-tables/2026-to-2027-student-and-postgraduate-loan-deduction-tables',
      studentLoansFutureThreshold: 'https://www.gov.uk/government/news/student-loans-repayment-threshold-announcement',
      minimumWage: 'https://www.gov.uk/national-minimum-wage-rates',
      incomeTax: 'https://www.gov.uk/income-tax-rates',
      scottishIncomeTax: 'https://www.gov.uk/scottish-income-tax/how-it-works',
      nationalInsurance: 'https://www.gov.uk/national-insurance-rates-letters',
      isa: 'https://www.gov.uk/individual-savings-accounts',
      juniorIsa: 'https://www.gov.uk/junior-individual-savings-accounts',
      lifetimeIsa: 'https://www.gov.uk/lifetime-isa/withdrawing-money-from-your-lifetime-isa',
      firstTimeBuyerIsa: 'https://www.gov.uk/government/publications/first-time-buyer-isa-consultation/first-time-buyer-isa-consultation-government-response'
    }),
    limits: Object.freeze({
      maximumAnnualSalary: 10000000,
      maximumHourlyPay: 10000
    }),
    studentLoanPlans: Object.freeze({
      plan1: Object.freeze({ label: 'Plan 1', threshold: 26900, rate: 0.09 }),
      plan2: Object.freeze({ label: 'Plan 2', threshold: 29385, rate: 0.09 }),
      plan4: Object.freeze({ label: 'Plan 4 (Scotland)', threshold: 33795, rate: 0.09 }),
      plan5: Object.freeze({ label: 'Plan 5', threshold: 25000, rate: 0.09 }),
      postgraduate: Object.freeze({ label: 'Postgraduate Loan', threshold: 21000, rate: 0.06 })
    }),
    plan5: Object.freeze({
      annualThreshold: 25000,
      monthlyPayrollThreshold: 2083.33,
      rate: 0.09,
      payrollRounding: 'down-to-whole-pound',
      nextPeriod: 'From 6 April 2027',
      nextAnnualThreshold: 26025
    }),
    isaAllowances: Object.freeze({ adult: 20000, junior: 9000, lifetime: 4000, lifetimeBonusRate: 0.25, lifetimeWithdrawalChargeRate: 0.25, lifetimeFirstHomePriceCap: 450000, lifetimeFirstHomeAboveCapChargeRate: 0.20 }),
    incomeTax: Object.freeze({
      standardPersonalAllowance: 12570,
      basicRateUpperThreshold: 50270,
      higherRateThreshold: 125140,
      personalAllowanceTaperStart: 100000,
      personalAllowanceTaperRate: 0.5,
      basicRate: 0.20,
      higherRate: 0.40,
      additionalRate: 0.45
    }),
    nationalInsurance: Object.freeze({
      primaryThreshold: 12570,
      upperEarningsLimit: 50270,
      mainRate: 0.08,
      upperRate: 0.02
    }),
    minimumWage: Object.freeze({
      currentPeriod: 'April 2026 onwards',
      current: Object.freeze({ under18: 8.00, age18to20: 10.85, age21plus: 12.71, apprentice: 8.00 }),
      nextPeriod: 'Announced for April 2027',
      announced: Object.freeze({ under18: 8.31, age18to20: 11.27, age21plus: 13.21, apprentice: 8.31 })
    })
  });
})(typeof window !== 'undefined' ? window : globalThis);
