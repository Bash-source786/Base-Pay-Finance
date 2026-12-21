# BasePay implementation status — 21 December 2026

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
- Penny chat is available to signed-in users only; guest chat is intentionally hidden. The browser does not persist conversation history. The deployed Edge Function is still the older version until the security changes in PR #13 are deployed.

### Simulator and accuracy
- New youth saves start at £160; existing saved balances are preserved.
- Starting scenario picker: pocket money, part-time work, working and university. Adult monthly gross is scenario-specific and remains explicitly simulated.
- Student-loan selector supports Plans 1, 2, 4, 5 and postgraduate; 2026/27 thresholds are displayed. Plan 5 is the default for new England starters, with the option to change it.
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
- Penny Edge Function currently has JWT gateway verification disabled because the function performs its own Supabase Auth verification. PR #13 replaces the deployed legacy implementation with verified user identity, request-size and timeout limits, and atomic database-backed per-user/IP rate limits. The durable rate-limit table and service-role-only RPC are already applied to the BasePay database; the new Edge Function source is not live until deployed.


## Security and database hardening — 21 December 2026

- Revoked public and authenticated execution of the unused SECURITY DEFINER `rls_auto_enable()` helper. Its DDL automation is not a client RPC.
- Added database checks requiring BasePay account saves to be JSON objects no larger than 2 MB. Existing account saves were checked before the constraint was applied.
- Added a private rate-limit table and a SECURITY DEFINER RPC callable only by `service_role`; an atomic SQL test confirmed the configured request limit is enforced and client roles cannot execute the function.
- PR #13 contains the matching source migrations and the hardened Penny Edge Function. It remains separate from production until the PR is approved and deployed.
- The Supabase security advisor still reports the two public SECURITY DEFINER Daily Dilemma RPCs. These are intentional guest-facing aggregate/vote endpoints; the vote table itself has RLS enabled and no client policies. It also reports leaked-password protection as disabled; this is a dashboard-level Auth setting and still needs review for BasePay's password-based sign-in.

## Automated validation

- GitHub Actions run 163 completed successfully for the earlier feature set, including syntax, inline scripts, Cloudflare build output and completion-feature checks.
- Subsequent Junior ISA account separation, Turn 18 transfer, Contact page and copy/icon refinements passed direct JavaScript and inline-page syntax checks.
- The production build copy list, service-worker cache list and index script references were rechecked to include the new scripts and Contact page. A later Actions run is still desirable for the final commit.

## Still required before calling the rollout complete

1. Verify the latest Cloudflare Pages deployment is live. GitHub build success does not itself prove Cloudflare has published the output.
2. Browser-test guest first run, returning guest resume, sign-in, all three save slots, reset, Under-18 and Adult mode, and all four starting scenarios.
3. Test tab switching and dialogs at 390px, 540px and desktop widths, including keyboard-only and screen-reader checks.
4. Test Daily Dilemma on two separate browsers/devices and confirm the aggregate split appears only after each visitor votes.
5. After PR #13 is deployed, test signed-in Penny chat end-to-end, including invalid/expired sessions, request limits, model errors and timeouts.
6. Test Turn 18 with a real Youth save, including balances, Junior ISA transfer, full-screen dialog and sharing.
7. Test challenge links end-to-end on a fresh browser and confirm the exact seeded questions and score comparison.
8. Test QR scanning and printing on a real phone. The QR image currently uses an external QR image service.
9. Confirm the new durable Penny rate limiter is active after the Edge Function deployment; the current production function still uses its older in-memory limiter.
10. Run a five-person usability test before paid promotion. Do not add invented testimonials, learner counts or school logos.

## Deployment note — 20 December 2026

- The GitHub repository's automatic Pages workflow successfully published commit `4cc4fc9c9623b7dae26450a13c024d0966926a7f` to `https://bash-source786.github.io/Base-Pay-Finance/`. This is a separate GitHub Pages address, not proof that the custom production domain has updated.
- The intended production host for `https://basepay.org.uk` is Cloudflare Pages. The expected build command is `node scripts/build.mjs` and the output directory is `dist`; the Cloudflare Pages Functions handler is in `functions/index.js`.
- The custom domain was still returning an older indexed snapshot during the 20 December review, and the newly added calculator URLs could not be independently opened there. Cloudflare deployment status and custom-domain routing therefore remain unverified.
- Do not change DNS or add a GitHub Pages CNAME as a workaround: that could take the production domain away from its intended Cloudflare host.
- Before announcing the release, inspect the Cloudflare Pages production deployment for the latest `main` commit, confirm the build command/output directory, then test `/`, `/plan5-estimator.html`, `/payslip-checker.html`, `/minimum-wage-checker.html`, `/isa-guide.html` and a dated `/?dilemma=YYYY-MM-DD` link on a real phone and desktop.
- GitHub automated validation is being extended to syntax-check each standalone calculator/guide and assert the current Plan 5 and minimum-wage figures.
