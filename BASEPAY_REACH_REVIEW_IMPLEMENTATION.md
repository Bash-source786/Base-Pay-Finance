# BasePay Reach Review implementation

Implementation branch: `reach-review-dec-2026`  
Specification: BasePay Reach Review, 19 December 2026.

## Changes made

- **PIP guest safety:** guest users no longer see a chat composer when signed out; they receive a clear sign-in explanation. Configuration failures shown to signed-in users use a generic availability message rather than exposing setup or API-key details.
- **Daily Dilemma landing:** `/?dilemma=YYYY-MM-DD` opens a dedicated guest voting surface rather than the marketing landing page. Invalid calendar dates fall back to the current London dilemma date.
- **Dilemma previews:** the Cloudflare Worker rewrites the page title, Open Graph title/description and Twitter title/description for dated dilemma links. The existing BasePay social image is retained.
- **Cold-start results:** fewer than 30 votes display counts only, without percentages. At 30 or more votes, the percentage split is shown.
- **Friend challenges:** fresh-device challenge links open the three-question guest challenge directly.
- **Share feedback:** dilemma, challenge, lesson and progress share paths now provide visible confirmation when sharing succeeds or when a fallback copy/download is used.
- **Trust and consistency:** the Saving icon now uses a pound-style mark; the existing student-loan label correction and tab-scroll fixes remain in place. The service-worker cache version is bumped to clear stale app-shell counts and scripts.
- **Seasonal surface:** a compact date-aware prompt appears on the public landing page.
- **Teacher and parent resources:** share-preview metadata added; teacher QR links use the London 7am dilemma reset.
- **Linkable learning tools:** added a Plan 5 estimator, payslip arithmetic checker, minimum-wage checker and Junior ISA/Lifetime ISA guide. Added them to the sitemap, production build, service-worker shell and relevant resource-page links.
- **Validation:** CI now checks the new pages, Cloudflare dilemma metadata function, guest landing surfaces, low-vote rules and PIP guest-chat guard.

## Manual release gate

These checks must pass against the deployed site in a private browser window, including on a phone:

1. Open a dated Daily Dilemma link while signed out; the question and vote choices should appear without starting the simulator.
2. Test vote totals of 0, 1, 2, 29 and 30. Under 30 must show counts only; 30 must show percentages.
3. Open a friend challenge link on a fresh device/browser and complete all three questions as a guest.
4. Open Penny/PIP guidance and confirm it remains static learning content with no chat or provider integration.
5. Test every footer route on mobile and desktop: About, Terms, Privacy, Accessibility, Contact and Changelog.
6. Test lesson, progress, dilemma and challenge sharing; every action should give visible feedback.
7. Check the Plan 2/Plan 5 label, pound icon, tab headings, scroll reset, lesson total and achievement total.
8. Check the teacher page preview in a link-preview debugger and scan its QR code.
9. Open each new tool page directly and test its inputs at mobile and desktop widths.
10. Confirm the latest Cloudflare Worker and static-assets deployment is live before beginning outreach.

## Not fabricated or claimed

- No social profile URLs, testimonials, school names, usage totals or endorsements have been invented. Add social links only after the real profiles exist.
- The school pilot, video publishing, parent-group outreach, Tes upload and Young Money application are distribution tasks, not claimed as completed by these code changes.
- A successful GitHub build does not itself prove the production site has updated.


## Current production deployment status — 25 December 2026

- BasePay validation passed on commit `c0d48634cd8d82f577649a7082c05afbac161dd3`.
- The GitHub Actions Cloudflare deployment workflow's credential-check job passed, but its deploy job was skipped because `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are not configured as repository secrets/variables.
- The public `basepay.org.uk` homepage is reachable. However, the latest repository changes have not been verified on the live Worker: the live calculation-information page still omits the new Scottish Income Tax limitation and official Scottish source link.
- Do not mark the latest changes as released until the Cloudflare Worker/static-assets deployment is confirmed. Configure the two Cloudflare deployment credentials or verify and document an independent Cloudflare Workers Builds integration.
- The GitHub Pages build workflow is not evidence that the Cloudflare Worker deployment succeeded.
