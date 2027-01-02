import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fixes = readFileSync('basepay-review-fixes.js', 'utf8');
const progression = readFileSync('basepay-progression.js', 'utf8');
const seasonal = fixes.slice(fixes.indexOf('// A date-bounded'), fixes.indexOf('const responsiveGuard'));
const dilemma = readFileSync('basepay-daily-dilemma.js', 'utf8');
const index = readFileSync('index.html', 'utf8');

// Seasonal prompt: normal flow, explicit date range, dismissible per campaign.
for (const marker of ['christmas-2026','new-year-2027','exam-season-2027','summer-2027','data-end-date','basepay-seasonal-dismissed:','Dismiss seasonal message',"firstActions.insertAdjacentElement('afterend',banner)"]) {
  assert.ok(fixes.includes(marker), 'Seasonal prompt is missing: ' + marker);
}
assert.ok(fixes.includes("timeZone:'Europe/London'"), 'Seasonal dates must use UK time.');
assert.ok(seasonal.includes('today>=item.start&&today<=item.end')&&seasonal.includes("end:'2026-12-31'")&&seasonal.includes("end:'2027-01-31'"),'Expired seasonal campaigns must stop appearing and the next campaign must rotate in.');
assert.ok(!seasonal.includes('position:absolute') && !seasonal.includes('position:fixed'), 'Seasonal prompt must stay in normal document flow.');

// Home priority: the Daily Dilemma must be before the minimum-wage card.
assert.ok(dilemma.includes("const home=document.getElementById('tab-home')") && dilemma.includes("overview.insertAdjacentElement('afterend',host)") && dilemma.includes("new MutationObserver(ensureHomeDilemma)") && dilemma.includes("homeObserver.observe(document.documentElement"), 'Daily Dilemma must attach after Home renders and survive Home re-renders.');
assert.ok(!dilemma.includes('id="bp-daily-dilemma" aria-labelledby') && dilemma.includes("root.innerHTML=cardMarkup()") && !dilemma.includes('root.replaceWith(wrapper.firstElementChild)'), 'Daily Dilemma must keep a stable host and avoid duplicate IDs or observer-triggered nested cards.');

// Returning guests must see Continue and their streak.
assert.ok(index.includes('const returning=!lesson') && index.includes('Welcome back') && index.includes('>Continue</button>') && index.includes('streakLabel'), 'Returning guests need a clear Continue action and streak.');
assert.ok(index.includes('What you can practise') && index.includes('Free guest play for people aged 13 and over') && index.includes('No bank details, no real money'), 'Core homepage content must be server-rendered and understandable without entering the app.');
assert.ok(index.includes('window.scrollTo(0,0)') && index.includes('requestAnimationFrame(resetTabScroll)'), 'Tab changes must reset document and app scrolling.');
assert.ok(fixes.includes('font-size:16px') && fixes.includes('min-width:0') && fixes.includes('overflow-wrap:anywhere'), 'Small-screen form and heading overflow guards are required.');

// Lesson finish: takeaway, XP, share and next incomplete lesson.
assert.ok(fixes.includes('takeawayText=q?.e') && fixes.includes("'Takeaway: '+takeawayText"), 'Lesson completion must show a safe takeaway.');
assert.ok(fixes.includes('XP earned') && fixes.includes('Next lesson: ') && fixes.includes('goToLesson(nextLesson.id)'), 'Lesson completion must show XP and a next-lesson action.');
assert.ok(fixes.includes('Preparing share…') && fixes.includes('Share this learning win'), 'Lesson sharing must acknowledge the tap immediately.');

// Share actions acknowledge taps before asynchronous image generation.
assert.ok(fixes.includes("window.toast?.('Preparing your share card…','info')"), 'Shared cards need immediate feedback.');
assert.ok(dilemma.includes("window.toast?.('Preparing your dilemma card…','info')") && dilemma.includes("button.textContent='Preparing share…'"), 'Daily Dilemma sharing must acknowledge the tap immediately.');
assert.ok(fixes.includes("button.textContent='Preparing share…'") && fixes.includes("button.textContent='Share this milestone'"), 'Turn 18 sharing needs immediate visible feedback.');
assert.ok(fixes.includes("button.textContent='Share progress'"), 'Progress sharing must restore its button after completion.');

// Reset clears the current shared vote without reopening the one-vote-per-day allowance.
assert.ok(index.includes('await window.BasePayDailyDilemma.resetTodayVote()') && index.includes('Reset locks today’s dilemma until tomorrow.'), 'Reset must clear the shared vote and explain the daily lock.');
assert.ok(dilemma.includes('async function resetTodayVote()') && dilemma.includes('basepay_dilemma_vote_locks') && dilemma.includes('basepay_dilemma_votes') && dilemma.includes('resetTodayVote};'), 'The client must clear the vote and retain its lock.');

// Lesson totals and plural labels must derive from the actual catalog.
assert.ok(index.includes(' / ${LESSONS.length}') && fixes.includes('LESSONS.length'), 'Lesson totals must derive from the catalog.');
assert.ok(progression.includes('function dayCountLabel(value)') && progression.includes('Best: ${dayCountLabel(p.bestStreak)}'), 'Streak copy must use correct singular/plural grammar.');

console.log('BasePay Home, banner, mobile layout, lesson completion, share and reset UX checks passed.');
