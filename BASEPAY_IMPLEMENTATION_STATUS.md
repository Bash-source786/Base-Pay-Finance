# BasePay implementation status — 22 December 2026

This status file records what has actually been committed and what still needs live verification. It is not a claim that every browser journey has been manually tested.

## Non-negotiable product guardrail

**No live all-user leaderboard, public global ranking, public XP table or public wealth comparison.** Progress and achievements stay in the learner's own save. Sharing is opt-in and limited to the result the learner chooses. No contact importing or public player profiles.

## Implemented in GitHub

### Learning and retention
- Daily Dilemma: one date-keyed question, guest voting, Penny reaction, aggregate split after voting, image share card, yesterday archive and shareable friend-choice link.
- Private three-question friend challenge: same seeded questions for sender and recipient, local guest play, score comparison and onward sharing.
- Lesson confidence check after the applied question, stored in the learner's save.
- Shareable lesson-completion, achievement and Turn 18 moments, with a full-screen transition summary.
- Private progress card with current/personal-best streak, best simulated net worth, optional display name and avatar, plus an opt-in summary share that excludes balances.
- Under-18 mission set is age-appropriate; adult missions are not rendered or answerable in Youth mode.
- Penny is a static mascot and learning guide. The experimental AI chat UI/client has been removed from the app; Penny and legacy Barnaby endpoints return 410 and make no OpenAI API calls.

### Simulator and accuracy
- New youth saves start at £160; existing saved balances are preserved.
- Starting scenario picker: pocket money, part-time work, working and university. Adult monthly gross is scenario-specific and remains explicitly simulated.
- Adult-mode student-loan selector supports Plans 1, 2, 4, 5 and postgraduate loans using the published 2026/27 annual thresholds and 9% / 6% repayment rates. Plan 5 is selected by default when the learner enables student-loan repayments; the selector can be changed to match their actual plan. The payslip labels the selected plan and clearly distinguishes BasePay's annualised estimate from payroll-period rounding.
- 2026 minimum-wage rates are shown in the app with official guidance.
- Under-18 overdraft simulator tab is hidden and overdraft availability is labelled unavailable in Youth mode.
- Junior Cash and Junior Stocks & Shares ISAs have separate balances, deposits and investment wrappers while sharing the £9,000 annual allowance. At 18, each matures into its matching adult ISA type.
- Lifetime ISA guidance reflects the 29 October 2026 change: 20% charge for otherwise qualifying first-home purchases above £450,000; 25% for other unauthorised withdrawals.
- Credit-score scale explained and free UK debt-support links added.
- Diversified index funds are shown before individual shares; “trading desk” language replaced with “market practice area”.
- Modal sizing, tab scroll positioning and toast SVG text handling improved.

### Distribution and trust
- Teacher one-page kit with class link, QR code and print layout.
- Parent-to-child private challenge link and conversation prompts.
- About, Terms, Contact, Accessibility and Changelog pages; footer and sitemap updated.
- Cloudflare Pages build script now copies the new scripts, pages and redirects.

## Supabase changes already applied

- Daily Dilemma aggregate-voting table and two RPC functions are live.
- Table RLS is enabled. The anonymous role cannot directly read or insert vote rows; it can only call the aggregate/vote RPC functions.
- A rollback-only test confirmed that vote and aggregate RPCs work.
- Penny and legacy Barnaby AI Edge Functions are retired. Both return 410, have JWT verification enabled, and contain no OpenAI API calls. The separate SkySource runtime function was left untouched.

## Automated validation

- GitHub Actions run 163 completed successfully for the earlier feature set, including syntax, inline scripts, Cloudflare build output and completion-feature checks.
- Subsequent Junior ISA account separation, Turn 18 transfer, Contact page and copy/icon refinements passed direct JavaScript and inline-page syntax checks.
- The production build copy list, service-worker cache list and index script references were rechecked to include the new scripts and Contact page. A later Actions run is still desirable for the final commit.

## Still required before calling the rollout complete

1. Verify the latest Cloudflare Pages deployment is live. GitHub build success does not itself prove Cloudflare has published the output.
2. Browser-test guest first run, returning guest resume, sign-in, all three save slots, reset, Under-18 and Adult mode, and all four starting scenarios.
3. Test tab switching and dialogs at 390px, 540px and desktop widths, including keyboard-only and screen-reader checks.
4. Test Daily Dilemma on two separate browsers/devices and confirm the aggregate split appears only after each visitor votes.
5. Confirm the retired Penny and Barnaby AI endpoints continue to return 410 and make no external AI requests.
6. Test Turn 18 with a real Youth save, including balances, Junior ISA transfer, full-screen dialog and sharing.
7. Test challenge links end-to-end on a fresh browser and confirm the exact seeded questions and score comparison.
8. Test QR scanning and printing on a real phone. The QR image currently uses an external QR image service.
9. If an AI assistant is proposed for a future release, design durable global rate limiting and a clear privacy review before implementation.
10. Run a five-person usability test before paid promotion. Do not add invented testimonials, learner counts or school logos.

## Deployment note — 22 December 2026

- The GitHub repository's automatic Pages workflow successfully published commit `4cc4fc9c9623b7dae26450a13c024d0966926a7f` to `https://bash-source786.github.io/Base-Pay-Finance/`. This is a separate GitHub Pages address, not proof that the custom production domain has updated.
- The production host for `https://basepay.org.uk` is a Cloudflare Worker with static assets. `wrangler.jsonc` points to `functions/index.js` and the generated `dist` directory; Cloudflare Workers Builds runs `node scripts/build.mjs` followed by `npx wrangler deploy`.
- The latest production deployment on 22 December 2026 published commit `6ebd6dd54972ecf66faf27461024dab969f760a0` (Worker version `6d495f87-d2cb-4672-a4e3-d80a3404bd8b`). Live homepage verification confirmed Penny is visible and the retired AI chat is absent.
- Do not change DNS or add a GitHub Pages CNAME as a workaround: the custom domain is attached to the Cloudflare Worker.
- Remaining live checks: verify every policy/static-page route, test `/plan5-estimator.html`, `/payslip-checker.html`, `/minimum-wage-checker.html`, `/isa-guide.html` and a dated `/?dilemma=YYYY-MM-DD` link on a real phone and desktop.
- GitHub automated validation is being extended to syntax-check each standalone calculator/guide and assert the current Plan 5 and minimum-wage figures.
