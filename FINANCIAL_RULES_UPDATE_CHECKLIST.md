# BasePay annual financial-rules update checklist

**Owner:** BasePay project team  
**Current configuration:** `basepay-financial-rules.js`  
**Last reviewed:** 25 December 2026  
**Current tax year:** 2026/27

Complete this checklist before changing the tax-year label or publishing new thresholds.

## Official source review

- [ ] Confirm the tax-year start and end dates.
- [ ] Check current student-loan plan thresholds and repayment rates against [GOV.UK student-loan repayments](https://www.gov.uk/repaying-your-student-loan/what-you-pay).
- [ ] Check announced future student-loan thresholds separately; the Plan 5 threshold is £26,025 from 6 April 2027, not the current £25,000 threshold: [Student Loans Company announcement](https://www.gov.uk/government/news/student-loans-repayment-threshold-announcement).
- [ ] Check National Minimum Wage and National Living Wage rates, age bands and apprentice eligibility against [GOV.UK minimum wage rates](https://www.gov.uk/national-minimum-wage-rates).
- [ ] Check Personal Allowance and Income Tax thresholds against [GOV.UK Income Tax rates](https://www.gov.uk/income-tax-rates).
- [ ] Check National Insurance thresholds and categories against [GOV.UK National Insurance rates](https://www.gov.uk/national-insurance-rates-letters).
- [ ] Record whether each figure is enacted, announced, proposed or still subject to confirmation. Never present an announced future rate as the current rate.
- [ ] Record the date checked and the exact source URL in `basepay-financial-rules.js`.

## Implementation

- [ ] Update all date-sensitive figures in `basepay-financial-rules.js`; do not duplicate new rates in individual calculator pages.
- [ ] Update the tax-year text and last-reviewed date through the shared configuration.
- [ ] Review the Plan 5 current-year annual threshold, monthly payroll threshold and whole-pound rounding explanation.
- [ ] Keep future announced thresholds visibly separate from current-year calculations and change the active value only on its effective date.
- [ ] Review the student-loan plan table used by the main simulator.
- [ ] Review minimum-wage age bands, apprentice rules and future announced rates.
- [ ] Review the calculation assumptions and official source links on each calculator.
- [ ] Update this checklist's current configuration and the implementation-status document.

## Regression tests and release

- [ ] Run Plan 5 tests at £0, the exact threshold, £25,001, £30,000 and £50,000.
- [ ] Test decimal salaries, blank/invalid/negative/extreme inputs and payroll rounding boundaries.
- [ ] Run the full financial-calculation, student-loan, budget and simulator regression tests.
- [ ] Check every calculator with keyboard-only navigation and VoiceOver.
- [ ] Check mobile layout, 200% zoom, reduced motion, dark mode and forced-colours/high-contrast mode.
- [ ] Confirm all official source links resolve and the last-reviewed date is visible.
- [ ] Confirm GitHub Actions passes before merging or publishing.
- [ ] After deployment, verify the live site and update the release record.

**Do not update figures from memory or third-party summaries when an official source is available.**
