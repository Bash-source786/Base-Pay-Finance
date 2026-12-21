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
      if(saved.isa){
        if(!saved.isa.juniorCash) saved.isa.juniorCash={balance:Number(saved.isa.junior?.balance)||0};
        if(!saved.isa.juniorStocks) saved.isa.juniorStocks={balance:0};
        delete saved.isa.junior;
      }
      if (saved.mode === 'adult' && !Number.isFinite(Number(saved.monthlyGross))) saved.monthlyGross = 2800;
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

  window.BasePayShareCard={
    async share(title,subtitle,url){
      window.basepayTrack?.('share_card_tap',{share_type:String(title).slice(0,40)});
      const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
      const ctx=canvas.getContext('2d');if(!ctx)return;
      ctx.fillStyle='#111a18';ctx.fillRect(0,0,1080,1350);
      ctx.fillStyle='#8ed9b5';ctx.font='600 34px Arial';ctx.fillText('BASEPAY  ·  LEARN MONEY BY DOING',72,110);
      ctx.fillStyle='#fff';ctx.font='700 66px Arial';ctx.fillText(String(title).slice(0,28),72,300);
      ctx.fillStyle='#d1ddd7';ctx.font='42px Arial';
      const words=String(subtitle).split(' ');let line='',y=430;
      for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>900){ctx.fillText(line,72,y);line=word;y+=62;}else line=test;}
      if(line)ctx.fillText(line,72,y);
      ctx.fillStyle='#8ed9b5';ctx.font='32px Arial';ctx.fillText('A personal learning moment — not a public ranking.',72,1150);
      ctx.fillText('basepay.org.uk',72,1270);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob)return;
      const file=new File([blob],'basepay-progress.png',{type:'image/png'});
      if(navigator.canShare?.({files:[file]})&&navigator.share){try{await navigator.share({title:'My BasePay progress',text:subtitle,url,files:[file]});window.toast?.('Share sheet opened.','success');return;}catch(e){if(e?.name==='AbortError')return;}}
      const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='basepay-progress.png';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      try{await navigator.clipboard.writeText(url);window.toast?.('Share card saved and link copied.','success');}catch(_){window.toast?.('Share card saved. You can share the downloaded image.','info');}
    }
  };
  const originalToast = toast;
  toast = function(message, kind) {
    const safe = String(message ?? '').replace(/<svg\b[\s\S]*?<\/svg>/gi, '').replace(/\s{2,}/g,' ').trim();
    const result=originalToast(safe, kind);
    if(kind==='ach'){
      const el=document.getElementById('toast-root')?.lastElementChild;
      if(el&&!el.querySelector('.bp-toast-share')){
        const button=document.createElement('button');button.type='button';button.className='bp-toast-share';button.textContent='Share';
        button.addEventListener('click',()=>window.BasePayShareCard.share('Achievement unlocked',safe,location.href));
        el.append(button);
      }
    }
    return result;
  };

  const originalTurn18=turn18;
  turn18=function(){
    if(state?.mode!=='youth')return originalTurn18();
    const before={cash:state.cash,juniorCash:state.isa?.juniorCash?.balance||0,juniorStocks:(state.isa?.juniorStocks?.balance||0)+totalInvestmentsValue('junior'),lessons:(state.lessonsCompleted||[]).length};
    const result=originalTurn18();
    const dialog=document.createElement('dialog');dialog.className='bp-turn18-dialog';
    dialog.innerHTML='<div class="bp-turn18-inner"><p class="section-kicker">A new chapter</p><h2>You turned 18.</h2><p>Your simulation has moved from pocket money into adult financial life. Your learning progress and XP stay with you.</p><div class="card-row"><span>Before · Junior Cash ISA</span><strong>'+fmt(before.juniorCash)+'</strong></div><div class="card-row"><span>Before · Junior Stocks &amp; Shares ISA</span><strong>'+fmt(before.juniorStocks)+'</strong></div><div class="card-row"><span>After · Cash ISA</span><strong>'+fmt(state.isa.cash.balance)+'</strong></div><div class="card-row"><span>After · Stocks &amp; Shares ISA</span><strong>'+fmt(state.isa.stocks.balance+totalInvestmentsValue('isaStocks'))+'</strong></div><div class="card-row"><span>Lessons completed</span><strong>'+before.lessons+'</strong></div><h3>New areas unlocked</h3><p>Adult ISA options · Credit learning · Renting and property · Student finance · Workplace pensions</p><p class="faint">This is a simulated transition. No real account is opened or transferred.</p><div class="btn-row"><button class="btn primary" id="bp-turn18-share">Share this milestone</button><button class="btn" id="bp-turn18-close">Continue</button></div></div>';
    document.body.append(dialog);
    dialog.querySelector('#bp-turn18-close').addEventListener('click',()=>dialog.close());
    dialog.querySelector('#bp-turn18-share').addEventListener('click',()=>window.BasePayShareCard.share('I turned 18 in BasePay','A new chapter: adult ISAs, credit learning, renting and student finance. My progress stays private.',location.origin+location.pathname+'?milestone=turn18'));
    dialog.addEventListener('close',()=>dialog.remove());
    dialog.showModal();
    return result;
  };

  const originalRenderTab = renderTab;
  renderTab = function(id) {
    const panel = document.getElementById('tab-'+id);
    if (!panel) return originalRenderTab(id);
    panel.querySelectorAll(':scope > .page-heading').forEach(node=>node.remove());
    const result = originalRenderTab(id);
    panel.querySelectorAll(':scope > .page-heading').forEach((node,index)=>{if(index>0)node.remove();});
    return result;
  };

  const originalRenderHome = renderHome;
  renderHome = function() {
    originalRenderHome();
    document.documentElement.dataset.basepayMode=state.mode;
    const label=document.getElementById('plan-2-label');
    if(label) label.textContent='I have a student loan';
    if(label && !document.getElementById('student-loan-plan')) {
      const row=label.closest('.toggle-row');
      if(row) {
        const selector=document.createElement('div');
        selector.className='field';
        selector.style.marginTop='10px';
        selector.innerHTML='<label for="student-loan-plan">Loan plan</label><select id="student-loan-plan" onchange="setStudentLoanPlan(this.value)"><option value="plan5">Plan 5 — England courses from 1 Aug 2023 · £25,000 threshold</option><option value="plan2">Plan 2 · £29,385 threshold</option><option value="plan1">Plan 1 · £26,900 threshold</option><option value="plan4">Plan 4 — Scotland · £33,795 threshold</option><option value="postgraduate">Postgraduate loan · £21,000 threshold</option></select><p class="faint">Choose the plan shown in your Student Loans Company account. Thresholds shown are for 2026/27; check your nation and course start date.</p>';
        row.insertAdjacentElement('afterend',selector);
      }
    }
    const select=document.getElementById('student-loan-plan');
    if(select) select.value=state.studentLoanPlan||'plan5';
    const home=document.getElementById('tab-home');
    if(home && !home.querySelector('.bp-minimum-wage')) {
      const wage=document.createElement('section');wage.className='card bp-minimum-wage';
      wage.innerHTML='<strong>UK minimum wage · from April 2026</strong><div class="card-row"><span class="muted">Under 18 (after school-leaving age)</span><b>£8.00/hour</b></div><div class="card-row"><span class="muted">Age 18–20</span><b>£10.85/hour</b></div><div class="card-row"><span class="muted">Age 21+</span><b>£12.71/hour</b></div><p class="faint">Apprentice rate: £8.00/hour where the apprentice rate applies. From April 2027, rates rise to £8.31 for under-18s and apprentices, £11.27 for ages 18–20 and £13.21 for ages 21+. Check current rules.</p><a href="https://www.gov.uk/national-minimum-wage-rates" target="_blank" rel="noopener">Check current rates</a>';
      const overview=home.querySelector('.money-overview');if(overview)overview.insertAdjacentElement('afterend',wage);
    }
    const progress=home?.querySelector('[aria-label="Your progress"]');
    if(progress && !progress.querySelector('.bp-identity')) {
      const identity=document.createElement('div');identity.className='bp-identity';
      identity.innerHTML='<div class="card-row"><strong>Your identity</strong><span class="badge green">Private</span></div><div class="card-row"><span class="muted">Avatar preview</span><span id="bp-avatar-preview">'+iconSVG(state.avatar||'compass',20)+'</span></div><div class="field"><label for="bp-display-name">Display name (optional)</label><input id="bp-display-name" maxlength="20" placeholder="Choose a name"><label for="bp-avatar">Avatar</label><select id="bp-avatar"><option value="compass">Compass</option><option value="medal">Medal</option><option value="heart">Heart</option><option value="trophy">Trophy</option></select><div class="btn-row"><button type="button" class="btn sm" id="bp-save-identity">Save identity</button><button type="button" class="btn sm" id="bp-share-progress">Share progress</button></div></div><p class="faint">Streak protection: '+(state.progression.freezeMonth===new Date().toISOString().slice(0,7)?'used this month':'one missed day can be protected each month')+'. Your progress is private; there is no public leaderboard.</p>';
      progress.append(identity);
      const name=identity.querySelector('#bp-display-name');if(name)name.value=state.displayName||'';
      const avatar=identity.querySelector('#bp-avatar');if(avatar){avatar.value=state.avatar||'compass';avatar.addEventListener('change',()=>{identity.querySelector('#bp-avatar-preview').innerHTML=iconSVG(avatar.value,20);});}
      identity.querySelector('#bp-save-identity')?.addEventListener('click',()=>{state.displayName=String(name?.value||'').trim().slice(0,20);state.avatar=avatar?.value||'compass';saveState();toast('Your private identity is saved.');});
      identity.querySelector('#bp-share-progress')?.addEventListener('click',()=>{window.basepayTrack?.('share_card_view',{share_type:'progress_summary'});window.BasePayShareCard?.share('My BasePay progress',(state.displayName?state.displayName+' · ':'')+(state.lessonsCompleted?.length||0)+' lessons completed · '+(state.xp||0)+' XP · '+(state.progression?.streak||0)+' day streak. No balances or personal details shared.',location.origin+location.pathname);});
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
    let html=originalBankISAs();
    if(state.mode==='adult') html += '<section class="card"><h3>Lifetime ISA eligibility and withdrawals</h3><p class="faint">You can usually open a Lifetime ISA between ages 18 and 39 and contribute up to £4,000 per tax year, with a 25% government bonus. A qualifying first-home purchase must be in the UK, you must be a first-time buyer intending to live there as your main home, use a mortgage and a conveyancer or solicitor, and the purchase must be at least 12 months after your first payment (with the funds paid directly to the conveyancer). A purchase at £450,000 or less has no withdrawal charge; an otherwise qualifying purchase above £450,000 has a 20% charge from 29 October 2026. Other unauthorised withdrawals before age 60 normally incur a 25% charge. Check current GOV.UK rules before relying on an allowance or withdrawal.</p><a href="https://www.gov.uk/lifetime-isa" target="_blank" rel="noopener">Official Lifetime ISA guidance</a></section>';
    return html;
  };
  const originalRenderTools = renderTools;
  renderTools = function() {
    if(state?.mode==='youth' && toolsSub==='overdraft') toolsSub='budget';
    originalRenderTools();
    if(state?.mode==='youth') document.querySelector('#tab-tools [data-overdraft-tab]')?.remove();
  };

  if(typeof window.answerAppliedQuiz==='function'){
    const originalAppliedAnswer=window.answerAppliedQuiz;
    window.answerAppliedQuiz=function(id,index){
      originalAppliedAnswer(id,index);
      const lesson=LESSONS.find(item=>item.id===id),q=lesson?.quiz2;
      const area=document.getElementById('applied-quiz-area');
      if(!q||!area||area.querySelector('.bp-confidence-check'))return;
      const next=area.querySelector('button.btn.primary');
      const box=document.createElement('section');box.className='bp-confidence-check card tight';
      box.innerHTML='<strong>How confident did you feel?</strong><p class="faint">There is no penalty. This helps you notice the difference between knowing and guessing.</p><div class="btn-row"><button type="button" class="btn sm" data-confidence="guess">Guessing</button><button type="button" class="btn sm" data-confidence="some">Fairly sure</button><button type="button" class="btn sm" data-confidence="sure">Very sure</button></div>';
      box.querySelectorAll('[data-confidence]').forEach(button=>button.addEventListener('click',()=>{
        state.lessonConfidence=Array.isArray(state.lessonConfidence)?state.lessonConfidence:[];
        state.lessonConfidence.push({lessonId:id,confidence:button.dataset.confidence,at:new Date().toISOString()});
        state.lessonConfidence=state.lessonConfidence.slice(-100);
        trackAnalytics('confidence_check',{lesson_id:id,confidence:button.dataset.confidence});
        saveState();
        box.querySelectorAll('[data-confidence]').forEach(b=>b.disabled=true);const status=document.createElement('p');status.className='faint';status.textContent='Confidence saved privately in this save file.';box.append(status);
      }));
      if(next)area.insertBefore(box,next);else area.append(box);
      if(area.querySelector('.pos')) {
        const share=document.createElement('button');share.type='button';share.className='btn ghost block';share.textContent='Share this learning win';
        share.addEventListener('click',()=>window.BasePayShareCard?.share('Lesson complete',lesson.title+' — I practised a real-life money decision.',location.origin+location.pathname+'?lesson='+id));
        box.append(share);
        window.basepayTrack?.('share_card_view',{share_type:'lesson_complete'});
      }
    };
  }

  const originalRenderAwards = renderAwards;
  renderAwards = function() {
    originalRenderAwards();
    const panel=document.getElementById('tab-awards');
    if(!panel)return;
    const progressFor=id=>{
      const lessons=state.lessonsCompleted||[];
      if(id==='lesson_5')return [Math.min(lessons.length,5),5,'lessons'];
      if(id==='lesson_10')return [Math.min(lessons.length,10),10,'lessons'];
      if(id==='lesson_15')return [Math.min(lessons.length,15),15,'lessons'];
      if(id==='lesson_20')return [Math.min(lessons.length,20),20,'lessons'];
      if(id==='streak_3')return [Math.min(state.progression?.streak||0,3),3,'days'];
      if(id==='streak_7')return [Math.min(state.progression?.streak||0,7),7,'days'];
      if(id==='challenge_3')return [Math.min(state.challengeCompletions||0,3),3,'challenges'];
      if(id==='challenge_10')return [Math.min(state.challengeCompletions||0,10),10,'challenges'];
      if(id==='savings_500')return [Math.min(state.savings?.balance||0,500),500,'£'];
      if(id==='savings_1000')return [Math.min(state.savings?.balance||0,1000),1000,'£'];
      return null;
    };
    panel.querySelectorAll('.ach-card').forEach((card,index)=>{
      const award=ACHIEVEMENTS[index];if(!award||state.achievements.includes(award.id))return;
      const progress=progressFor(award.id);if(!progress)return;
      const p=document.createElement('p');p.className='faint';p.textContent='Progress: '+progress[0]+' / '+progress[1]+' '+progress[2];card.append(p);
    });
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


  window.BasePayScenarioOptions={youth:{'pocket-money':{label:'Pocket money',kind:'allowance',income:160,monthlyGross:0,cash:160},'youth-part-time':{label:'Part-time job',kind:'employment',income:420,monthlyGross:0,cash:250}},adult:{'adult-part-time':{label:'Part-time work',kind:'employment',income:1200,monthlyGross:1200,cash:250},working:{label:'Working',kind:'employment',income:2800,monthlyGross:2800,cash:900},university:{label:'University',kind:'student',income:1100,monthlyGross:0,cash:400}}};
  const originalStartGame=startGame;
  startGame=async function(mode){
    const selector=document.getElementById('bp-start-scenario');
    let selected=selector?.value||(mode==='youth'?'pocket-money':'working');
    const allowed=mode==='youth'?['pocket-money','youth-part-time']:['adult-part-time','working','university'];
    if(!allowed.includes(selected))selected=mode==='youth'?'pocket-money':'working';
    if(selector)selector.value=selected;
    const result=await originalStartGame(mode);
    if(state){
      const options=window.BasePayScenarioOptions[mode]||{};
      const scenario=options[selected]||Object.values(options)[0];
      state.startScenario=selected;
      if(scenario){
        state.monthlyGross=mode==='adult'?scenario.monthlyGross:0;
        state.cash=scenario.cash;
        state.netWorthHistory=[{day:1,value:netWorth()}];
      }
      saveState();renderAll();routeSharedLink();
    }
    return result;
  };
  function installScenarioPicker(){
    const params=new URLSearchParams(location.search);
    const landing=document.getElementById('landing');
    if(landing&&(params.has('dilemma')||params.has('challenge'))&&!landing.querySelector('.bp-shared-landing-note')){
      const note=document.createElement('div');note.className='card bp-shared-landing-note';
      note.textContent=params.has('challenge')?'A friend has sent you a private BasePay challenge. Start as a guest, then take the same three decisions.':'A friend has sent you today’s BasePay dilemma. Start as a guest and make your own choice.';
      landing.querySelector('.landing-start')?.insertAdjacentElement('beforebegin',note);
    }
    const root=document.getElementById('mode-selection');
    const cards=root?.querySelector('.mode-cards');
    if(!cards||document.getElementById('bp-start-scenario'))return;
    const field=document.createElement('div');field.className='field bp-start-scenario-field';
    field.innerHTML='<label for="bp-start-scenario">Starting scenario</label><select id="bp-start-scenario"><option value="pocket-money">Pocket money · Under 18</option><option value="youth-part-time">Part-time job · Under 18 (replaces pocket money)</option><option value="adult-part-time">Part-time work · 18+ (£1,200 gross/month)</option><option value="working" selected>Working · 18+ (£2,800 gross/month)</option><option value="university">University · 18+ (£1,100 combined/month)</option></select><p class="faint">All figures are simulated. The youth part-time scenario replaces pocket money. University combines maintenance support and part-time income; its wage component is not split out for payroll deductions.</p>';
    cards.insertAdjacentElement('beforebegin',field);
    const select=field.querySelector('select');
    const youth=root.querySelector("[onclick=\"startGame('youth')\"]");
    const adult=root.querySelector("[onclick=\"startGame('adult')\"]");
    if(youth)youth.disabled=false;if(adult)adult.disabled=false;
  }
  function routeSharedLink(){
    const params=new URLSearchParams(location.search);
    if(/^\\d+$/.test(params.get('lesson')||''))setTimeout(()=>{if(typeof goToLesson==='function')goToLesson(Number(params.get('lesson')));},80);
    else if(params.has('dilemma')||params.has('challenge')||params.get('milestone')==='turn18'){switchTab('home');document.getElementById('app-main')?.focus({preventScroll:true});}
    if(params.get('milestone')==='turn18'){
      const home=document.getElementById('tab-home');
      if(home&&!home.querySelector('.bp-shared-milestone')){
        const card=document.createElement('section');card.className='card bp-shared-milestone';
        card.innerHTML='<span class="badge cyan">A new chapter</span><h3>Turn 18 in BasePay</h3><p class="muted">Explore the transition into adult financial life: ISAs, credit learning, renting, pensions and student finance. All money remains simulated.</p><button class="btn primary" type="button">Explore your next chapter</button>';
        card.querySelector('button').addEventListener('click',()=>switchTab('bank'));
        home.querySelector('.money-overview')?.insertAdjacentElement('afterend',card);
      }
    }
  }
  const originalResumeForLink=resumeGame;
  resumeGame=function(saved){const result=originalResumeForLink(saved);routeSharedLink();return result;};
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
    .bp-toast-share{margin-left:10px;border:1px solid currentColor;background:transparent;color:inherit;border-radius:7px;padding:4px 9px;font:inherit;font-size:11px;cursor:pointer}
    .bp-turn18-dialog{position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:100dvh;margin:0;border:0;border-radius:0;background:var(--surface);color:var(--text);padding:0;box-shadow:none}
    .bp-turn18-inner{padding:28px;overflow:auto}.bp-turn18-inner h2{font-size:32px;margin:8px 0}.bp-turn18-inner h3{margin-top:22px}
    @media(max-width:540px){.modal-backdrop{align-items:flex-end}.modal-sheet{width:100%;max-height:88dvh;border-radius:18px 18px 0 0}}
  `;
  document.head.appendChild(style);

  // A restrained, date-aware seasonal prompt on the public landing page.
  window.addEventListener('DOMContentLoaded',()=>{
    const landing=document.getElementById('landing');
    if(!landing||landing.querySelector('.bp-seasonal-prompt'))return;
    const now=new Date(),month=now.getMonth(),day=now.getDate();
    let prompt='';
    if(month===11&&day>=1)prompt='Christmas money: gifts now or save some for January?';
    else if(month===0)prompt='A new year, a fresh budget: what is one money habit to practise?';
    else if(month>=3&&month<=4)prompt='Exam season: how would you balance revision, work and spending?';
    else if(month>=6&&month<=7)prompt='Summer plans: how would you make your money last?';
    if(!prompt)return;
    const banner=document.createElement('aside');banner.className='bp-seasonal-prompt';
    banner.innerHTML='<span class="section-kicker">This season on BasePay</span><p></p><a href="/">Try today’s dilemma</a>';banner.querySelector('a').href=window.BasePayDailyDilemma?.getLink?.()||'/?dilemma='+new Date().toISOString().slice(0,10);
    banner.querySelector('p').textContent=prompt;
    const hero=landing.querySelector('.landing-hero');if(hero)hero.insertAdjacentElement('beforebegin',banner);
    const css=document.createElement('style');css.textContent='.bp-seasonal-prompt{display:flex;flex-wrap:wrap;align-items:center;gap:6px 18px;padding:12px 18px;margin:0 0 14px;border:1px solid var(--border);border-radius:12px;background:var(--surface)}.bp-seasonal-prompt .section-kicker{font-size:10px}.bp-seasonal-prompt p{margin:0;flex:1;min-width:180px;font-size:13px;color:var(--text)}.bp-seasonal-prompt a{font-size:12px;font-weight:650;color:var(--accent)}';
    document.head.append(css);
  });
})();