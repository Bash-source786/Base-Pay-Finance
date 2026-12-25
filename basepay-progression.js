/* BasePay progression layer — additive, backwards-compatible save migration. */
(function () {
  'use strict';
  const originalDefaultState = defaultState;
  defaultState = function (mode) {
    const save = originalDefaultState(mode);
    save.progression = { lastActiveDate: null, streak: 0, bestStreak: 0, freezeMonth: null, bestHealthScore: 0, bestNetWorth: 0, debtFreeDay: null };
    save.dailyChallenge = null;
    return save;
  };

  function localDateKey(date = new Date()) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  }
  function dayNumber(key) {
    const parts = key.split('-').map(Number);
    return Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000);
  }
  function monthKey(key) { return key.slice(0, 7); }
  function dayCountLabel(value) {
    const count = Math.max(0, Math.floor(Number(value) || 0));
    return count + ' day' + (count === 1 ? '' : 's');
  }
  function challengeFor(key) {
    const types = [
      { id: 'lesson', title: 'Complete a lesson', detail: 'Finish one lesson and check your understanding.' },
      { id: 'day', title: 'Move your simulation forward', detail: 'Advance at least one simulated day and see what changes.' }
    ];
    return types[dayNumber(key) % types.length];
  }
  function migrate(save) {
    if (!save || typeof save !== 'object') return;
    if (!save.progression || typeof save.progression !== 'object') {
      save.progression = { lastActiveDate: null, streak: 0, bestStreak: 0, freezeMonth: null, bestHealthScore: 0, bestNetWorth: 0, debtFreeDay: null };
    }
    const p = save.progression;
    p.streak = Number.isFinite(p.streak) ? p.streak : 0;
    p.bestStreak = Number.isFinite(p.bestStreak) ? p.bestStreak : p.streak;
    p.bestHealthScore = Number.isFinite(p.bestHealthScore) ? p.bestHealthScore : 0;
    p.bestNetWorth = Number.isFinite(p.bestNetWorth) ? p.bestNetWorth : 0;
    if (!save.dailyChallenge || save.dailyChallenge.date !== localDateKey()) {
      const today = localDateKey();
      const challenge = challengeFor(today);
      save.dailyChallenge = { date: today, id: challenge.id, done: false, startDay: Number(save.day) || 1, startLessons: (save.lessonsCompleted || []).length };
    }
  }
  const originalResumeGame = resumeGame;
  resumeGame = function (saved) {
    migrate(saved);
    return originalResumeGame(saved);
  };
  const originalSaveState = saveState;
  saveState = function () {
    if (state) {
      migrate(state);
      const today = localDateKey();
      const p = state.progression;
      if (p.lastActiveDate !== today) {
        if (p.lastActiveDate) {
          const gap = dayNumber(today) - dayNumber(p.lastActiveDate);
          if (gap === 1) p.streak += 1;
          else if (gap === 2 && p.freezeMonth !== monthKey(today)) {
            p.freezeMonth = monthKey(today);
            p.streak += 1;
          } else p.streak = 1;
        } else p.streak = 1;
        p.lastActiveDate = today;
      }
      p.bestStreak = Math.max(p.bestStreak, p.streak);
      try {
        p.bestHealthScore = Math.max(p.bestHealthScore, computeFinancialHealthScore());
        p.bestNetWorth = Math.max(p.bestNetWorth, netWorth());
        if (typeof totalDebt === 'function' && totalDebt() <= 0 && p.debtFreeDay === null) p.debtFreeDay = state.day;
      } catch (_) {}
      const challenge = state.dailyChallenge;
      if (challenge && !challenge.done) {
        const complete = challenge.id === 'lesson'
          ? (state.lessonsCompleted || []).length > challenge.startLessons
          : (Number(state.day) || 1) > challenge.startDay;
        if (complete) {
          challenge.done = true;
          state.xp = (Number(state.xp) || 0) + 10;
          try { toast('Daily challenge complete · +10 XP', 'success'); } catch (_) {}
        }
      }
    }
    return originalSaveState();
  };

  function rankFor(xp) {
    const ranks = [
      { name: 'Starter', min: 0, next: 100 },
      { name: 'Saver', min: 100, next: 250 },
      { name: 'Budget Boss', min: 250, next: 500 },
      { name: 'Investor', min: 500, next: 800 },
      { name: 'Money Mentor', min: 800, next: 1200 },
      { name: 'Money Master', min: 1200, next: 1200 }
    ];
    return ranks.slice().reverse().find(rank => xp >= rank.min) || ranks[0];
  }
  function progressionCard() {
    migrate(state);
    const p = state.progression, xp = Number(state.xp) || 0, rank = rankFor(xp);
    const challenge = state.dailyChallenge;
    const pct = rank.next === rank.min ? 100 : Math.max(0, Math.min(100, (xp - rank.min) / (rank.next - rank.min) * 100));
    const challengeData = challengeFor(challenge.date);
    return `<section class="card" aria-label="Your progress">
      <div class="card-row"><div><span class="section-kicker">Your rank</span><h3 style="margin:3px 0;">${rank.name}</h3></div><span class="badge purple">${xp} XP</span></div>
      <div class="progress-bar purple" role="progressbar" aria-label="Progress to next rank" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><div style="width:${pct}%"></div></div>
      <p class="faint" style="margin:6px 0 12px;">${rank.next === rank.min ? 'Top rank reached' : (rank.next - xp) + ' XP to ' + rankFor(rank.next).name}</p>
      <div class="card-row"><strong>${iconSVG('bolt',14)} ${dayCountLabel(p.streak)} streak</strong><span class="faint">Best: ${dayCountLabel(p.bestStreak)}</span></div>
      <div style="margin-top:12px;padding-top:11px;border-top:1px solid var(--border-soft);">
        <div class="card-row"><strong>Today's challenge</strong><span class="badge ${challenge.done ? 'green' : 'amber'}">${challenge.done ? 'Complete · +10 XP' : 'In progress'}</span></div>
        <p style="font-size:12px;margin:5px 0 0;">${challengeData.title} — ${challengeData.detail}</p>
      </div>
    </section>`;
  }
  function personalBestCard() {
    migrate(state);
    const p = state.progression;
    return `<div class="card"><div class="section-title"><h2>Personal bests</h2></div>
      <div class="card-row"><span class="muted">Best Financial Health Score</span><strong>${Math.round(p.bestHealthScore)}/100</strong></div>
      <div class="card-row"><span class="muted">Highest simulated net worth</span><strong>${fmt(p.bestNetWorth)}</strong></div>
      <div class="card-row"><span class="muted">Longest streak</span><strong>${dayCountLabel(p.bestStreak)}</strong></div>
      <p class="faint" style="margin:8px 0 0;">These records belong to this save file. There are no public rankings.</p>
    </div>`;
  }
  const originalRenderHome = renderHome;
  renderHome = function () {
    originalRenderHome();
    const el = document.getElementById('tab-home');
    const overview = el.querySelector('.money-overview');
    if (overview) overview.insertAdjacentHTML('afterend', progressionCard());
  };
  const originalRenderAwards = renderAwards;
  renderAwards = function () {
    originalRenderAwards();
    const el = document.getElementById('tab-awards');
    el.insertAdjacentHTML('afterbegin', personalBestCard());
  };
  const originalRenderAll = renderAll;
  renderAll = function () {
    originalRenderAll();
    if (state) {
      migrate(state);
      const pill = document.getElementById('pill-xp');
      if (pill) pill.textContent = state.xp + ' XP · ' + rankFor(Number(state.xp) || 0).name;
    }
  };
})();
