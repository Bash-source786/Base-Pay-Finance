/* BasePay Missions: short, repeatable-feeling financial decision challenges.
   Results are educational only; no real money or account balances are changed. */
(() => {
  'use strict';

  const missions = [
    {id:'birthday-split',number:'01',category:'Everyday money',title:'Birthday money: save or spend?',intro:'You receive £50 for your birthday. You also have a goal you have been saving towards. What is a thoughtful first move?',choices:['Spend all £50 today','Choose a split between your goal and something enjoyable','Give it all away'],correct:1,explanation:'A plan can make room for both enjoyment and a goal. The best split depends on your priorities and upcoming costs.'},
    {id:'game-skin',number:'02',category:'Spending choices',title:'Game skin or savings goal?',intro:'You have £15 spare. A new game skin is available, but you are also saving for something bigger. What do you do?',choices:['Buy it without checking the goal','Compare it with your goal and decide deliberately','Borrow more to buy both'],correct:1,explanation:'A quick pause helps you compare the immediate fun with the goal you chose. There is no universal right answer; the important part is making it deliberately.'},
    {id:'group-meal',number:'03',category:'Social pressure',title:'The group chat meal',intro:'Your friends suggest a £35 meal. You have £40 left for the week. What could you do?',choices:['Go and hope it works out','Suggest a cheaper plan or explain your limit','Use a buy-now-pay-later service'],correct:1,explanation:'You can enjoy time with friends without agreeing to spending that makes the rest of the week difficult. Suggesting another plan is a practical money skill.'},
    {id:'phone-repair',number:'04',category:'Comparing costs',title:'Cracked phone screen',intro:'Your phone screen cracks. A repair quote is £90; a replacement contract costs £28 a month for 24 months. What should you compare first?',choices:['Only the monthly payment','The full contract cost, repair cost and what you actually need','Which option looks newest'],correct:1,explanation:'£28 × 24 is £672 before any other charges. Compare the total cost, terms and whether repair is suitable before deciding.'},
    {id:'first-payslip',number:'05',category:'First job',title:'Check your first payslip',intro:'Your first payslip is £86 lower than you expected. What is the best first step?',choices:['Assume it is correct','Check the hours, gross pay and each deduction, then ask payroll if unclear','Post your bank details online'],correct:1,explanation:'Check the payslip against your hours and contract. Tax, National Insurance, pension and other deductions can affect take-home pay. Never share private banking details.'},
    {id:'emergency-plan',number:'06',category:'Saving',title:'Prepare for the unexpected',audience:'adult',intro:'Your boiler breaks and the repair costs £450. Which plan is most likely to protect you from expensive borrowing?',choices:['Put it on a high-interest credit card and ignore it','Use an accessible emergency fund, then rebuild it gradually','Invest the repair money in a volatile asset first','Miss essential bills to avoid touching savings'],correct:1,explanation:'An accessible emergency fund can cover unexpected costs without forcing you into expensive debt. After using it, make a realistic plan to build it back up.'},
    {id:'credit-cost',number:'07',category:'Credit',title:'Understand the real cost',audience:'adult',intro:'A credit card has a 24% APR. You only pay the minimum each month. What is the main risk?',choices:['The debt is automatically cleared in a year','Interest can keep adding up, making the debt expensive and slow to repay','The APR only applies if you miss a payment','The minimum payment stops all interest'],correct:1,explanation:'Minimum payments can leave a large balance outstanding. Interest may continue to accrue, so paying more than the minimum when affordable usually reduces the total interest and repayment time.'},
    {id:'investment-risk',number:'08',category:'Investing',title:'Balance risk and reward',audience:'adult',intro:'You are learning about investing for a long-term goal. Which approach generally reduces the risk of relying on one company?',choices:['Put everything into one popular share','Borrow money to buy one volatile asset','Spread investments across different assets and sectors','Choose whichever asset rose most yesterday'],correct:2,explanation:'Diversification spreads exposure across different investments. It cannot remove market risk or guarantee returns, but it reduces dependence on one holding.'},
    {id:'scam-spotter',number:'09',category:'Staying safe',title:'Spot the warning signs',audience:'adult',intro:'A message promises guaranteed 30% monthly returns and says you must transfer money today. What is the safest response?',choices:['Send a small amount before the offer expires','Share your bank details to check eligibility','Pause, do not pay, and independently verify the firm and offer','Forward it to friends to see what they think'],correct:2,explanation:'Guaranteed high returns and pressure to act immediately are major warning signs. Do not send money or share details. Check firms independently using the FCA Firm Checker and report suspected scams.'},
    {id:'monthly-budget',number:'10',category:'Budgeting',title:'Make payday last',audience:'adult',intro:'You take home £2,200 this month. Your rent and bills are £1,100, food is £250 and travel is £120. How much remains before other spending?',choices:['£630','£730','£830','£1,270'],correct:1,explanation:'£2,200 − £1,100 − £250 − £120 = £730. This is what remains for savings, social plans, subscriptions and other costs — it is not all automatically spare.'}
  ];

  const feedback = new Map();
  let activeSave = null;

  const style = document.createElement('style');
  style.textContent = `
    .mission-intro{margin-bottom:14px}
    .mission-intro-top,.mission-progress-label,.mission-card-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
    .mission-intro h2{font-size:19px;margin:14px 0 6px}
    .mission-intro p{font-size:12px;line-height:1.6;margin:0 0 14px}
    .mission-progress-label{font-size:11px;margin-top:8px;color:var(--text-dim)}
    .mission-progress-label strong{color:var(--text);font-weight:600}
    .mission-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .mission-card{margin:0;min-width:0}
    .mission-card.is-complete{border-color:var(--green-dim)}
    .mission-card-head{justify-content:flex-start;align-items:flex-start;margin-bottom:12px}
    .mission-number{display:grid;place-items:center;width:32px;height:32px;flex:0 0 32px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--border);font:600 11px var(--font-mono)}
    .mission-heading{flex:1;min-width:0}
    .mission-heading h3{font-size:13px;margin:2px 0 0;font-weight:600}
    .mission-category{font-size:10px;color:var(--text-faint);text-transform:uppercase;letter-spacing:.5px}
    .mission-question{font-size:12px;line-height:1.55;margin:0 0 12px}
    .mission-choices{display:grid;gap:7px}
    .mission-choice{display:flex;align-items:center;justify-content:flex-start;gap:9px;width:100%;min-height:42px;text-align:left;white-space:normal;font-size:11px;padding:9px 10px}
    .choice-letter{display:grid;place-items:center;width:22px;height:22px;flex:0 0 22px;border-radius:7px;background:var(--bg-elevated);font-size:10px;font-weight:700}
    .mission-feedback{border-radius:10px;padding:10px 11px;font-size:11px;line-height:1.55}
    .mission-feedback p{margin:4px 0 0}
    .mission-feedback.correct{background:var(--green-dim);color:var(--text)}
    .mission-feedback.incorrect{margin-top:9px;background:var(--surface);border:1px solid var(--border);color:var(--text-dim)}
    .mission-disclaimer{font-size:10px;line-height:1.5;color:var(--text-faint);margin:14px 2px}
    @media(max-width:640px){.mission-list{grid-template-columns:1fr}.mission-intro h2{font-size:17px}}
  `;
  document.head.appendChild(style);

  function ensureProgress(save) {
    if (!save.missions || !Array.isArray(save.missions.completed)) save.missions = { completed: [] };
    save.missions.completed = [...new Set(save.missions.completed.filter(id => missions.some(m => m.id === id)))];
    if (!Array.isArray(save.achievements)) save.achievements = [];
  }

  function render(root, save) {
    if (!root || !save) return;
    activeSave = save;
    ensureProgress(save);
    const available = save.mode === 'youth' ? missions.filter(m => m.audience !== 'adult') : missions;
    const completed = save.missions.completed.filter(id => available.some(m => m.id === id));
    const count = completed.length;
    const next = available.find(m => !completed.includes(m.id));
    root.innerHTML = `
      <section class="card mission-intro">
        <div class="mission-intro-top"><span class="badge purple">Interactive learning</span><span class="muted">${count} of ${available.length} completed</span></div>
        <h2>Put your money knowledge into practice.</h2>
        <p class="muted">Work through realistic UK money decisions. Get instant explanations, earn 30 XP for each completed mission and unlock achievement badges.</p>
        <div class="progress-bar purple" role="progressbar" aria-label="Mission progress" aria-valuemin="0" aria-valuemax="${available.length}" aria-valuenow="${count}"><div style="width:${count / available.length * 100}%"></div></div>
        <div class="mission-progress-label"><strong>${count === missions.length ? 'All missions completed' : next ? 'Up next: ' + next.title : 'Keep learning'}</strong><span>${count * 30} XP earned here</span></div>
      </section>
      <div class="mission-list">
        ${available.map(m => {
          const done = completed.includes(m.id);
          const message = feedback.get(m.id);
          return `
            <article class="card mission-card ${done ? 'is-complete' : ''}">
              <div class="mission-card-head"><span class="mission-number">${m.number}</span><div class="mission-heading"><span class="mission-category">${m.category}</span><h3>${m.title}</h3></div><span class="badge ${done ? 'green' : 'gray'}">${done ? 'Completed ✓' : '30 XP'}</span></div>
              <p class="mission-question">${m.intro}</p>
              ${done ? `
                <div class="mission-feedback correct" role="status"><strong>Mission complete</strong><p>${m.explanation}</p></div>
              ` : `
                <div class="mission-choices" role="group" aria-label="Answer options for ${m.title}">
                  ${m.choices.map((choice, i) => `<button type="button" class="btn mission-choice" onclick="window.BasePayMissions.answer('${m.id}',${i})"><span class="choice-letter">${String.fromCharCode(65+i)}</span><span>${choice}</span></button>`).join('')}
                </div>
                ${message ? `<div class="mission-feedback incorrect" role="status">${message}</div>` : ''}
              `}
            </article>`;
        }).join('')}
      </div>
      <p class="mission-disclaimer">These are fictional learning scenarios, not personal financial advice. No real money is moved and mission answers do not change your simulator balances.</p>
    `;
  }

  function answer(id, choice) {
    if (!activeSave || !Number.isInteger(choice)) return;
    ensureProgress(activeSave);
    const mission = missions.find(m => m.id === id);
    if (!mission || (activeSave.mode === 'youth' && mission.audience === 'adult') || activeSave.missions.completed.includes(id) || choice < 0 || choice >= mission.choices.length) return;

    if (choice !== mission.correct) {
      feedback.set(id, 'Not quite. Have another look at the options and try again — you can retry without losing XP.');
      window.renderAll?.();
      return;
    }

    feedback.delete(id);
    activeSave.missions.completed.push(id);
    activeSave.xp = (Number(activeSave.xp) || 0) + 30;
    window.checkAchievements?.();
    window.saveState?.();
    window.basepayTrack?.('mission_completed', { mission_id: id });
    window.renderAll?.();
    window.toast?.('Mission completed: +30 XP', 'ach');
  }

  window.BasePayMissions = { render, answer };
})();
