# BasePay implementation status — 25 December 2026

This status file records what has actually been committed and what still needs live verification. It is not a claim that every browser journey has been manually tested.

## 25 December release update

- The review-hardening release was merged to `main` in PR #28. The Daily Dilemma browser and social-preview Worker now share one question bank and one UK 07:00 rollover function, including daylight-saving changes.
- Historical dilemma links are read-only. The database accepts votes only for the active UK dilemma date; local choices are not labelled as counted until Supabase confirms them. Failed submissions can retry, archived results load without a personal vote, and samples below 30 do not expose percentages or totals on share cards.
- The Plan 5 estimator retains the current 2026/27 £25,000 threshold and separately displays the announced £26,025 threshold from 6 April 2027. Visible review dates and the financial-rules source list were refreshed.
- Homepage, Plan 5, payslip, minimum-wage, ISA, teacher and parent pages now have complete Open Graph and X/Twitter metadata. The XML sitemap is valid and the Contact page offers a public feedback form, a developer route, a seven-day response aim and parent-aware handling of commercial/press requests.
- Supabase migrations are applied to the shared project. Local migration files and remote history now contain 29 matching entries. The migration runner recorded both the reset-lock and immutable-vote migrations twice; all four idempotent history entries are mirrored locally, and repeat application leaves the schema unchanged. The unused rate-limit table and RPC from the retired chat have now been dropped.
- The shared Supabase project still reports three platform-level warnings: leaked-password protection is disabled (Supabase makes this Pro+ only), `pg_net` is installed in `public`, and an RLS init-plan warning is attached to the separate `skysource_snapshots` table. The latter two are shared-project/SkySource concerns and were deliberately not changed during this BasePay-only release.
- After removing the retired Penny chat rate-limit table, Supabase reports no BasePay-specific database-linter findings. Remaining informational findings concern only separate SkySource tables; the three warnings above are shared Auth/extension/SkySource issues.
- BasePay remains entirely non-AI. Penny is a static guide; no AI chat, generated content, model APIs or AI integrations are included.

## Non-negotiable product guardrail

**No live all-user leaderboard, public global ranking, public XP table or public wealth comparison.** Progress and achievements stay in the learner's own save. Sharing is opt-in and limited to the result the learner chooses. No contact importing or public player profiles.

## Implemented in GitHub

### Learning and retention
- Daily Dilemma: one date-keyed question, guest voting, Penny reaction, immutable first choice per guest/day, shared aggregate split after 30 votes, image share card, yesterday archive and shareable friend-choice link. A full progress reset removes today's vote from the shared split but keeps a server-side daily lock, so Reset cannot be used to vote twice.
- Private three-question friend challenge: same seeded questions for sender and recipient, local guest play, score comparison and onward sharing.
- Lesson confidence check after the applied question, stored in the learner's save.
- Shareable lesson-completion, achievement and Turn 18 moments, with a full-screen transition summary. Lesson completion now shows the takeaway, XP earned, share action and next incomplete lesson; share buttons acknowledge taps immediately.
- Private progress card with current/personal-best streak, best simulated net worth, optional display name and avatar, plus an opt-in summary share that excludes balances.
- Under-18 mission set is age-appropriate; adult missions are not rendered or answerable in Youth mode.
- Penny is a static mascot and learning guide. BasePay contains no AI feature, AI provider integration, model API call or AI-generated content. Retired Penny and Barnaby endpoints return 410 and do not call external providers.

### Simulator and accuracy
- New youth saves start at £160; existing saved balances are preserved.
- Starting scenario picker: pocket money, part-time work, working and university. Adult monthly gross is scenario-specific and remains explicitly simulated.
- The same canonical scenario map drives the picker, new-save starting balances, monthly income and payday treatment; there is no second conflicting scenario selector or option map.
- Adult-mode student-loan selector supports Plans 1, 2, 4, 5 and postgraduate loans using the published 2026/27 annual thresholds and 9% / 6% repayment rates. Plan 5 is selected by default when the learner enables student-loan repayments; the selector can be changed to match their actual plan. The payslip labels the selected plan and clearly distinguishes BasePay's annualised estimate from payroll-period rounding.
- 2026 minimum-wage rates are shown in the app with official guidance.
- Under-18 overdraft simulator tab is hidden and overdraft availability is labelled unavailable in Youth mode.
- Junior Cash and Junior Stocks & Shares ISAs have separate balances, deposits and investment wrappers while sharing the £9,000 annual allowance. At 18, each matures into its matching adult ISA type.
- Lifetime ISA guidance reflects the 29 October 2026 change: 20% charge for otherwise qualifying first-home purchases above £450,000; 25% for other unauthorised withdrawals.
- Credit-score scale explained and free UK debt-support links added.
- Diversified index funds are shown before individual shares; “trading desk” language replaced with “market practice area”.
- Modal sizing, form widths, small-screen text wrapping, document/app scroll reset and toast SVG text handling improved. Returning guests see Continue, their streak and the next suggested step.

### Distribution and trust
- Teacher one-page kit with a local QR generator (no third-party QR image request), 20-minute classroom running order, four-week lesson sequence, 30-vote privacy threshold and print layout.
- Parent-to-child private challenge link, conversation prompts and a clearly labelled illustrative progress-card preview.
- About, Terms, Contact, Accessibility and Changelog pages; footer and sitemap updated. The landing page now has a server-rendered explanation of the activities, audience and simulated-money rules.
- Cloudflare Workers static-asset build script copies the app scripts, pages and redirects into dist; the Worker serves static assets and the dated Daily Dilemma metadata route.

## Supabase changes already applied

- Daily Dilemma aggregate-voting table and two RPC functions are live.
- Table RLS is enabled. The anonymous role cannot directly read or insert vote rows; it can only call the aggregate/vote RPC functions.
- A rollback-only test confirmed that vote and aggregate RPCs work.
- The local migration directory contains the exact 29 migrations recorded in the shared remote project's `supabase_migrations.schema_migrations` table, including the SkySource schema changes. Their original SQL was restored from the remote migration records; no production schema or migration-history rows were changed during this repair.
- The former one-off SQL Editor scripts were removed. Versioned migration files are now the single source of truth for account saves and Daily Dilemma.
- Penny and legacy Barnaby endpoints are inert retirement stubs. Both return 410, have JWT verification enabled, and contain no external AI calls. The separate SkySource runtime function was left untouched.

## Automated validation

- The current main-branch source validation is tracked in [GitHub Actions](https://github.com/Bash-source786/Base-Pay-Finance/actions); use that live history for the latest commit and check result.
- The successful run checked every JavaScript file, inline application scripts, standalone calculator scripts, HTML IDs and local assets, responsive safeguards, the Cloudflare Worker static-asset build, separate Youth/Adult guest saves, all five 2026/27 student-loan calculations, Lifetime ISA withdrawal rules, Supabase migration source/security checks and completion-feature wiring.
- The standalone Plan 5 estimator source uses the exact £2,083.33 monthly threshold and whole-pound payroll rounding.
- The GitHub Pages build/deployment completed successfully for commit `eaf0cc9`, but the repository has no `CNAME` file and this does not prove that `basepay.org.uk` is updated. The separate Cloudflare Workers workflow passed its credential check but skipped the actual Wrangler deploy because `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are not configured. Cloudflare Workers Builds may also be connected directly in the Cloudflare dashboard; that external deployment cannot be confirmed from GitHub Actions alone.
- **Production-domain verification is still blocked:** the latest live recheck still shows the old Plan 5 result (£37.50 at £30,000), and the teacher page still says percentages appear after any vote. The latest source instead uses whole-pound payroll rounding and hides percentages until 30 votes. The new homepage explanation, local QR generator and teacher sequence are also absent from the live pages. The custom domain is therefore not serving the current source. The repository ships `no-store`/`no-cache` rules for HTML, so the cause may be a Cloudflare Cache Rule overriding origin headers or a different active Pages/Worker origin; it has not been proven. Do not announce the release until the public domain returns the new content. Cloudflare dashboard/cache access is not connected here.
- No automated test can substitute for the remaining real-device and multi-user checks below.

## Still required before calling the rollout complete

1. Verify the latest Cloudflare Pages deployment is live. GitHub build success does not itself prove Cloudflare has published the output.
2. Browser-test guest first run, returning guest resume, sign-in, all three save slots, reset, Under-18 and Adult mode, and all four starting scenarios.
3. Test tab switching and dialogs at 390px, 540px and desktop widths, including keyboard-only and screen-reader checks.
4. Test Daily Dilemma on two separate browsers/devices and confirm the aggregate split appears only after each visitor votes.
5. Confirm the retired Penny and Barnaby endpoints continue to return 410 and make no external provider requests.
6. Test Turn 18 with a real Youth save, including balances, Junior ISA transfer, full-screen dialog and sharing.
7. Test challenge links end-to-end on a fresh browser and confirm the exact seeded questions and score comparison.
8. Scan the locally generated teacher QR code on a real phone and test the print layout in a school-style environment.
9. BasePay is non-AI by design. Do not add AI features, model APIs, AI-generated content or AI integrations.
10. Run a five-person usability test before paid promotion. Do not add invented testimonials, learner counts or school logos.

## Deployment note — 25 December 2026

- Latest merged source: [main branch](https://github.com/Bash-source786/Base-Pay-Finance/tree/main).
- GitHub Actions validation passed and the GitHub Pages build/deployment job completed successfully.
- The custom production domain https://basepay.org.uk responds and serves the BasePay app. The web crawler may show a cached standalone-calculator snapshot; the repository source currently contains the exact £2,083.33 monthly Plan 5 threshold and the 20% Lifetime ISA charge rule.
- The GitHub Actions Cloudflare Workers workflow did not publish a new Worker: its Wrangler build/deploy steps were skipped because CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are not configured as repository secrets/variables. If Cloudflare Workers Builds is the active production integration, confirm the latest commit in the Cloudflare dashboard before treating the custom domain as updated.
- BasePay has no AI features. The old Penny and Barnaby endpoints are retired 410-only compatibility stubs with JWT verification and no external AI calls. Do not reintroduce them.
- Supabase's leaked-password protection warning remains because the BasePay Supabase organisation is on the Free tier; Supabase documents this HaveIBeenPwned feature as Pro+ only. BasePay's own signup still enforces an eight-character minimum while existing shorter-password users can sign in.


## Calculator hardening release — 24 December 2026

- Merged release commit: `9e38a7f906d0f2753d1b61cda6a03639cea3ba71`.
- Added `basepay-financial-rules.js` as the shared source for tax-year text, student-loan thresholds/rates, PAYE bands, National Insurance thresholds/rates, ISA allowances and minimum-wage rates.
- Added `basepay-calculators.js` with strict validation and shared Plan 5, minimum-wage and payslip calculation functions.
- Plan 5 no longer displays a different initial amount from its whole-pound payroll estimate. At £30,000, the monthly payroll estimate is £37; the simple annualised figure remains £450 before payroll-period rounding.
- Calculator inputs now reject blank, negative, malformed, excessive and over-precision values with visible messages. Payslip deductions cannot exceed gross pay.
- Added explicit labels, polite live result regions, announced validation errors, keyboard focus styling, reduced-motion and forced-colours handling, close educational disclaimers, official source links and expandable assumptions.
- Added `about-calculations.html` and `FINANCIAL_RULES_UPDATE_CHECKLIST.md`.
- Added calculator unit tests for £0, £25,000, £25,001, £30,000, £50,000, decimal salaries, invalid inputs and payroll rounding boundaries, plus minimum-wage and payslip validation.
- Updated the main simulator to consume the central student-loan, income-tax, National Insurance and ISA configuration.
- Added security-header directives to `_headers`, added the same headers to the Worker response wrapper, and updated the service-worker cache to v27.
- GitHub Actions validation passed on the release source, including the new calculator and accessibility checks. GitHub Pages build and deployment completed successfully for the release commit.
- The separate Cloudflare Workers deployment workflow passed its credential check but skipped the Worker deployment job. The production response headers and custom-domain delivery still require verification at the active hosting layer.
- Manual VoiceOver, physical-device, 200% zoom and full colour-contrast testing remain outstanding; automated markup checks do not replace those checks.
