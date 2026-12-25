# BasePay product improvement plan — 16 December 2026

This plan applies the 16 December 2026 Virality Review. It deliberately prioritises reliability and trust before distribution.

## Non-negotiable product rule: no public leaderboard

BasePay must not ship a live all-user leaderboard, global ranking, public XP table, wealth ranking, or public comparison of player balances/progress. Progression remains private to the player's save. Players may choose to share their own result or compare a challenge privately with a friend. Do not add contact importing, pressure invites, referral prizes for minors, or public profiles by default.

## Implemented in this repository

- Added `basepay-daily-dilemma.js`: one UTC-calendar-day dilemma selected deterministically for every player, guest-first voting, PIP response, optional share/copy link, and a deep link back to the date's dilemma.
- Daily Dilemma database changes are managed through versioned migrations. The production vote flow uses verified Supabase identities, RLS-protected vote and aggregate tables, and server-controlled aggregate maintenance.
- Wired the feature into the Home renderer.
- The UI reveals the community split only after the player votes. If the database migration has not been applied or the service is unavailable, the player can still answer and share; the UI does not fabricate a percentage split.
- The existing progression layer displays personal bests as save-file records and explicitly says there are no public rankings.

## Database setup and migration ownership

The production Supabase project already has the Daily Dilemma migrations applied. The complete 22-file migration history in `supabase/migrations` is the source of truth for the shared BasePay/SkySource project.

Do not run the former one-off SQL Editor script or manually recreate the tables. For a fresh preview or development environment, use the versioned migration workflow and verify that local and remote migration versions match before promotion.

## Remaining work, in order

### Phase 0 — reliability (must pass before promotion)
- Re-test Property, Credit, News, Budget and Home tab switches at 540px and desktop widths; fix blank viewports and dialogs outside the viewport.
- Verify achievement notifications render icons rather than raw SVG.
- Verify Reset restores the correct £160 youth starting balance and all lesson counters use the same denominator.
- Verify first-time and returning guest flows, Under-18/18+ choice and each scenario balance; returning guests must see Continue.
- Keep Penny/PIP as a static, accessible learning guide; do not add chat or AI features.

### Phase 1 — sharing moments
- Add player-controlled share cards at lesson completion, achievement unlock, rank-up, streak milestone and Turn 18.
- Share only the selected result by default. Never include cash balance, personal data or account identifiers.
- Use Web Share where supported, with copy-link and image-download fallbacks.
- Reopen the exact context from a shared link; never route a challenge recipient to a generic marketing page.

### Phase 2 — friend challenges
- Add seeded, scenario-specific challenge links.
- Start recipients as guests in the same scenario; show a private comparison only after both choose to share results.
- Offer an onward challenge without public ranking or contact access.

### Phase 3 — trusted distribution
- Create a teacher kit with class link/code, QR and printable one-pager.
- Create a parent-to-child challenge and a young-person-controlled progress summary.
- Keep guest access for the first decision.

### Phase 4 — accuracy and trust
- Add a student-loan plan selector, with nation and course start date explicit; verify every changing figure against official sources before publication.
- Correct Junior ISA wording; explain Lifetime ISA eligibility and withdrawal charge conditions.
- Remove overdraft content from Under-18 mode.
- Date financial figures wherever they appear; identify the credit-score scale or use non-universal bands.
- Add About, Terms, Contact, Accessibility and Changelog pages; ensure About is not blank.
- Replace any dollar saving icon with pounds, and present diversified funds before individual shares.
- Keep adult-only scenarios out of youth mode.

### Phase 5 — return reasons
- Add a visible, forgiving streak-freeze explanation and per-achievement progress.
- Add age-appropriate PIP tone and seasonal dilemma themes.
- Test the complete journey with five people on phones before paid promotion.

## Measurement

Track the funnel, not vanity metrics:
- `dilemma_view`, `dilemma_vote`, `dilemma_share`, `dilemma_link_open`
- `share_card_view`, `share_card_tap`, `share_link_open`
- `challenge_created`, `challenge_opened`, `challenge_started`, `challenge_completed`, `challenge_reshared`
- `kit_view`, `qr_download`, `class_link_open`
- Day-7 return by first-seen cohort

Never invent learner counts, school logos, testimonials or social proof. Do not buy traffic until the first-session, shared-link and mobile reliability tests pass.

## Acceptance rule

A feature is not complete because it exists in code. It is complete only after the stated mobile, guest, accessibility, data-privacy and regression tests pass in the live deployment.
