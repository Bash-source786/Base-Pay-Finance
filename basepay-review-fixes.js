/* BasePay review fixes: reliability, age-safe flows and UK accuracy. */
(() => {
  'use strict';
  const originalDefaultState = defaultState;
  defaultState = function(mode) {
    const save = originalDefaultState(mode);
    save.studentLoanPlan = 'plan5';
    save.startScenario = mode === 'youth' ? 'pocket-money' : 'working';
    save.monthlyGross = mode === 'adult' ? 2800 : 0;
    if (mode === 'youth') {
      save.cash = 160;
      save.netWorthHistory = [{day:1,value:160}];
    }
    return save;
  };

  const originalResumeGame = resumeGame;
  resumeGame = function(saved) {
    if (saved && typeof saved === 'object') {
      if (!['plan1','plan2','plan4','plan5','postgraduate'].includes(saved.studentLoanPlan)) saved.studentLoanPlan = 'plan5';
      if (!saved.startScenario) saved.startScenario = saved.mode === 'youth' ? 'pocket-money' : 'working';
      if (saved.mode === 'adult' && !Number.isFinite(Number(saved.monthlyGross))) saved.monthlyGross = 2800;
      if (saved.mode === 'youth' && saved.cash === 150 && Number(saved.day) === 1 && !(saved.lessonsCompleted||[]).length) {
        saved.cash = 160;
        if (Array.isArray(saved.netWorthHistory) && saved.netWorthHistory.length === 1) saved.netWorthHistory[0].value = 160;
      }
    }
    return originalResumeGame(saved);
  };

  const originalComputePAYE = computePAYE;
  computePAYE = function(annualGross, hasStudentLoan) {
    const result = originalComputePAYE(annualGross, false);
    const plan = state?.studentLoanPlan || 'plan5';
    const thresholds = {plan1:26900,plan2:29385,plan4:33795,plan5:25000,postgraduate:21000};
    const rate = plan === 'postgraduate' ? 0.06 : 0.09;
    result.studentLoan = hasStudentLoan ? Math.max(0,annualGross-(thresholds[plan]||25000))*rate : 0;
    result.studentLoanPlan = plan;
    result.studentLoanThreshold = thresholds[plan]||25000;
    return result;
  };

  const originalToast = toast;
  toast = function(message, kind) {
    const safe = String(message ?? '').replace(/<svg\b[\s\S]*?<\/svg>/gi, '').replace(/\s{2,}/g,' ').trim();
    return originalToast(safe, kind);
  };

  const originalRenderTab = renderTab;
  renderTab = function(id) {
    const panel = document.getElementById('tab-'+id);
    if (!panel) return originalRenderTab(id);
    panel.querySelectorAll(':scope > .page-heading').forEach(node=>node.remove());
    const result = originalRenderTab(id);
    panel.querySelectorAll(':scope > .page-heading').forEach((node,index)=>{if(index>0)node.remove();});
    requestAnimationFrame(()=>{
      const active=document.querySelector('.tabpanel.active');
      if(active!==panel) return;
      document.documentElement.scrollTop=0;
      document.body.scrollTop=0;
      const main=document.getElementById('app-main');
      if(main) main.scrollTop=0;
      panel.scrollIntoView({block:'start',behavior:'instant'});
    });
    return result;
  };

  const originalRenderHome = renderHome;
  renderHome = function() {
    originalRenderHome();
    const label=document.getElementById('plan-2-label');
    if(label) label.textContent='I have a student loan';
    if(label && !document.getElementById('student-loan-plan')) {
      const row=label.closest('.toggle-row');
      if(row) {
        const selector=document.createElement('div');
        selector.className='field';
        selector.style.marginTop='10px';
        selector.innerHTML='<label for="student-loan-plan">Loan plan</label><select id="student-loan-plan" onchange="setStudentLoanPlan(this.value)"><option value="plan5">Plan 5 — most new England starters (from 2023)</option><option value="plan2">Plan 2</option><option value="plan1">Plan 1</option><option value="plan4">Plan 4 — Scotland</option><option value="postgraduate">Postgraduate loan</option></select><p class="faint">Select the plan shown on your Student Loans Company account. This changes the illustrative payslip deduction only.</p>';
        row.insertAdjacentElement('afterend',selector);
      }
    }
    const select=document.getElementById('student-loan-plan');
    if(select) select.value=state.studentLoanPlan||'plan5';
    const home=document.getElementById('tab-home');
    if(home && state.progression) {
      const overview=home.querySelector('.money-overview');
      if(overview && !home.querySelector('.bp-personal-progress')) {
        const node=document.createElement('section');
        node.className='card bp-personal-progress';
        node.innerHTML='<div class="card-row"><strong>Your progress, your pace</strong><span class="badge green">Private</span></div><div class="card-row"><span class="muted">Current streak</span><strong>'+Number(state.progression.streak||0)+' days</strong></div><div class="card-row"><span class="muted">Personal best streak</span><strong>'+Number(state.progression.bestStreak||0)+' days</strong></div><div class="card-row"><span class="muted">Best simulated net worth</span><strong>'+fmt(state.progression.bestNetWorth||netWorth())+'</strong></div><p class="faint">Only visible in this save file. BasePay has no public leaderboard.</p>';
        overview.insertAdjacentElement('afterend',node);
      }
    }
  };
  window.setStudentLoanPlan=function(plan) {
    if(!['plan1','plan2','plan4','plan5','postgraduate'].includes(plan)) return;
    state.studentLoanPlan=plan;
    saveState();
    toast('Student loan plan updated.');
    renderAll();
  };

  const originalPayslip = renderPayslipCard;
  renderPayslipCard = function() {
    return originalPayslip().replace('Plan 2 student loan (estimate)',(state.studentLoanPlan||'plan5').replace('plan','Plan ').replace('postgraduate','Postgraduate')+' student loan (estimate)');
  };

  const originalBankAccount = renderBankAccount;
  renderBankAccount = function() {
    let html=originalBankAccount();
    if(state.mode==='youth') html=html.replace(/<span class="card-row"><span class="faint">Overdraft<\/span><span class="faint">[\s\S]*?<\/span><\/span>/g,'<span class="card-row"><span class="faint">Overdraft</span><span class="faint">Not available under 18</span></span>');
    return html;
  };
  const originalBankISAs = renderBankISAs;
  renderBankISAs = function() {
    return originalBankISAs().replace('One combined wrapper for cash and investments — this is the only ISA type available under 18.','Cash and Stocks & Shares Junior ISAs are separate accounts. You can have one or both, and together they share the £9,000 annual allowance. The money belongs to the child and normally cannot be withdrawn before 18.');
  };
  const originalRenderCredit = renderCredit;
  renderCredit = function() {
    originalRenderCredit();
    const el=document.getElementById('tab-credit');
    if(!el || state.mode==='youth') return;
    const note=document.createElement('div');
    note.className='card faint';
    note.innerHTML='<strong>About this score</strong><p>This simulator uses the Experian-style 0–999 scale. Equifax and TransUnion use different scales; lenders do not use one universal score.</p><p>Free debt guidance: <a href="https://www.moneyhelper.org.uk/en/money-troubles/dealing-with-debt" target="_blank" rel="noopener">MoneyHelper</a>, <a href="https://www.stepchange.org/" target="_blank" rel="noopener">StepChange</a> and <a href="https://www.nationaldebtline.org/" target="_blank" rel="noopener">National Debtline</a>.</p>';
    el.append(note);
  };


  window.BasePayScenarioOptions={youth:{'pocket-money':{label:'Pocket money',monthlyGross:0}},adult:{'part-time':{label:'Part-time work',monthlyGross:1200},working:{label:'Working',monthlyGross:2800},university:{label:'University',monthlyGross:1000}}};
  const originalStartGame=startGame;
  startGame=async function(mode){
    const selector=document.getElementById('bp-start-scenario');
    const selected=selector?.value|| (mode==='youth'?'pocket-money':'working');
    const result=await originalStartGame(mode);
    if(state){
      const options=window.BasePayScenarioOptions[mode]||{};
      const scenario=options[selected]||Object.values(options)[0];
      state.startScenario=selected;
      if(mode==='adult'&&scenario) state.monthlyGross=scenario.monthlyGross;
      saveState();renderAll();
    }
    return result;
  };
  function installScenarioPicker(){
    const root=document.getElementById('mode-selection');
    const cards=root?.querySelector('.mode-cards');
    if(!cards||document.getElementById('bp-start-scenario'))return;
    const field=document.createElement('div');field.className='field bp-start-scenario-field';
    field.innerHTML='<label for="bp-start-scenario">Starting scenario</label><select id="bp-start-scenario"><option value="pocket-money">Pocket money · Under 18</option><option value="part-time">Part-time work · 18+</option><option value="working" selected>Working · 18+</option><option value="university">University · 18+</option></select><p class="faint">Choose the scenario that best matches what you want to practise. All figures are simulated.</p>';
    cards.insertAdjacentElement('beforebegin',field);
    const select=field.querySelector('select');
    const youth=root.querySelector('[onclick="startGame(\\'youth\\')"]');
    const adult=root.querySelector('[onclick="startGame(\\'adult\\')"]');
    function sync(){const adultMode=select.value!=='pocket-money';if(youth)youth.disabled=adultMode;if(adult)adult.disabled=!adultMode;}
    select.addEventListener('change',sync);sync();
  }
  const originalStartBasePay=window.startBasePay;
  if(typeof originalStartBasePay==='function') window.startBasePay=function(){const r=originalStartBasePay.apply(this,arguments);installScenarioPicker();return r;};
  document.addEventListener('DOMContentLoaded',installScenarioPicker);

  const style=document.createElement('style');
  style.textContent=`
    .modal-backdrop{padding:12px;max-height:100dvh;overflow:auto;overscroll-behavior:contain}
    .modal-sheet{max-height:min(88dvh,900px);overflow-y:auto;overscroll-behavior:contain}
    .tabpanel{min-width:0;scroll-margin-top:12px}
    #app-main{min-width:0}
    .bp-personal-progress{margin-top:12px}
    .bp-personal-progress .card-row{gap:12px}
    .bp-personal-progress p{margin:8px 0 0}
    @media(max-width:540px){.modal-backdrop{align-items:flex-end}.modal-sheet{width:100%;max-height:88dvh;border-radius:18px 18px 0 0}}
  `;
  document.head.appendChild(style);
})();