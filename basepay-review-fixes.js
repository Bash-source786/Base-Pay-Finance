/* BasePay review fixes: reliability, age-safe flows and UK accuracy. */
(() => {
  'use strict';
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
  computePAYE = function(annualGross, hasStudentLoan, planId = state?.studentLoanPlan || 'plan5') {
    const parsedGross = Number(annualGross);
    const gross = Number.isFinite(parsedGross) && parsedGross >= 0 ? parsedGross : 0;
    const result = originalComputePAYE(gross, false);
    const selectedPlan = STUDENT_LOAN_PLANS[planId] || STUDENT_LOAN_PLANS.plan5;
    const selectedPlanId = STUDENT_LOAN_PLANS[planId] ? planId : 'plan5';
    result.studentLoan = hasStudentLoan ? Math.max(0, gross - selectedPlan.threshold) * selectedPlan.rate : 0;
    result.studentLoanPlan = selectedPlanId;
    result.studentLoanThreshold = selectedPlan.threshold;
    return result;
  };

  window.BasePayShareCard={
    async share(title,subtitle,url){
      const shareTitle=String(title||'BasePay');
      const shareText=String(subtitle||'');
      window.basepayTrack?.('share_card_tap',{share_type:shareTitle.slice(0,40)});
      window.toast?.('Preparing your share card…','info');
      try{
      const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
      const ctx=canvas.getContext('2d');
      if(!ctx){window.toast?.('Sharing is unavailable in this browser.','error');return;}
      ctx.fillStyle='#111a18';ctx.fillRect(0,0,1080,1350);
      ctx.fillStyle='#8ed9b5';ctx.font='600 34px Arial';ctx.fillText('BASEPAY  ·  LEARN MONEY BY DOING',72,110);
      ctx.fillStyle='#fff';ctx.font='700 66px Arial';ctx.fillText(shareTitle.slice(0,28),72,300);
      ctx.fillStyle='#d1ddd7';ctx.font='42px Arial';
      const words=shareText.split(' ');let line='',y=430;
      for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>900){ctx.fillText(line,72,y);line=word;y+=62;}else line=test;}
      if(line)ctx.fillText(line,72,y);
      ctx.fillStyle='#8ed9b5';ctx.font='32px Arial';ctx.fillText('A personal learning moment — not a public ranking.',72,1150);
      ctx.fillText('basepay.org.uk',72,1270);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob){window.toast?.('Could not prepare the share card. You can still copy the link.','error');try{await navigator.clipboard.writeText(url);window.toast?.('Link copied.','success');}catch(_){}return;}
      let file=null;
      try{if(typeof File==='function')file=new File([blob],'basepay-progress.png',{type:'image/png'});}catch(_){}
      if(navigator.share){
        try{
          if(file&&navigator.canShare?.({files:[file]}))await navigator.share({title:shareTitle,text:shareText,url,files:[file]});
          else await navigator.share({title:shareTitle,text:shareText,url});
          window.toast?.('Share sheet opened.','success');
          return;
        }catch(error){if(error?.name==='AbortError'){window.toast?.('Sharing cancelled.','info');return;}}
      }
      const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='basepay-progress.png';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      try{await navigator.clipboard.writeText(url);window.toast?.('Share card saved and link copied.','success');}catch(_){window.toast?.('Share card saved. You can share the downloaded image.','info');}
      }catch(_){window.toast?.('Could not prepare the share card. Copy the link instead: '+url,'error');}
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
    dialog.querySelector('#bp-turn18-share').addEventListener('click',async event=>{
      const button=event.currentTarget;button.disabled=true;button.textContent='Preparing share…';
      try{await window.BasePayShareCard.share('I turned 18 in BasePay','A new chapter: adult ISAs, credit learning, renting and student finance. My progress stays private.',location.origin+location.pathname+'?milestone=turn18');}
      finally{button.disabled=false;button.textContent='Share this milestone';}
    });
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
      const wageRules=window.BASEPAY_FINANCIAL_RULES.minimumWage;
      const currentRates=wageRules.current;
      const announcedRates=wageRules.announced;
      const wageMoney=value=>'£'+Number(value).toFixed(2);
      wage.innerHTML=`<strong>UK minimum wage · ${wageRules.currentPeriod}</strong><div class="card-row"><span class="muted">Under 18 (after school-leaving age)</span><b>${wageMoney(currentRates.under18)}/hour</b></div><div class="card-row"><span class="muted">Age 18–20</span><b>${wageMoney(currentRates.age18to20)}/hour</b></div><div class="card-row"><span class="muted">Age 21+</span><b>${wageMoney(currentRates.age21plus)}/hour</b></div><p class="faint">Apprentice rate: ${wageMoney(currentRates.apprentice)}/hour where the apprentice rate applies. ${wageRules.nextPeriod}: rates rise to ${wageMoney(announcedRates.under18)} for under-18s and apprentices, ${wageMoney(announcedRates.age18to20)} for ages 18–20 and ${wageMoney(announcedRates.age21plus)} for ages 21+. Check current rules.</p><a href="https://www.gov.uk/national-minimum-wage-rates" target="_blank" rel="noopener">Check current rates</a>`;
      const overview=home.querySelector('.money-overview');if(overview)overview.insertAdjacentElement('afterend',wage);
    }
    // Keep the Daily Dilemma ahead of the minimum-wage reference card on Home.
    const dilemma=home?.querySelector('#bp-daily-dilemma');
    const wageCard=home?.querySelector('.bp-minimum-wage');
    if(dilemma&&wageCard) wageCard.insertAdjacentElement('beforebegin',dilemma);
    const progress=home?.querySelector('[aria-label="Your progress"]');
    if(progress && !progress.querySelector('.bp-identity')) {
      const identity=document.createElement('div');identity.className='bp-identity';
      identity.innerHTML='<div class="card-row"><strong>Your identity</strong><span class="badge green">Private</span></div><div class="card-row"><span class="muted">Avatar preview</span><span id="bp-avatar-preview">'+iconSVG(state.avatar||'compass',20)+'</span></div><div class="field"><label for="bp-display-name">Display name (optional)</label><input id="bp-display-name" maxlength="20" placeholder="Choose a name"><label for="bp-avatar">Avatar</label><select id="bp-avatar"><option value="compass">Compass</option><option value="medal">Medal</option><option value="heart">Heart</option><option value="trophy">Trophy</option></select><div class="btn-row"><button type="button" class="btn sm" id="bp-save-identity">Save identity</button><button type="button" class="btn sm" id="bp-share-progress">Share progress</button></div></div><p class="faint">Streak protection: '+(state.progression.freezeMonth===new Date().toISOString().slice(0,7)?'used this month':'one missed day can be protected each month')+'. Your progress is private; there is no public leaderboard.</p>';
      progress.append(identity);
      const name=identity.querySelector('#bp-display-name');if(name)name.value=state.displayName||'';
      const avatar=identity.querySelector('#bp-avatar');if(avatar){avatar.value=state.avatar||'compass';avatar.addEventListener('change',()=>{identity.querySelector('#bp-avatar-preview').innerHTML=iconSVG(avatar.value,20);});}
      identity.querySelector('#bp-save-identity')?.addEventListener('click',()=>{state.displayName=String(name?.value||'').trim().slice(0,20);state.avatar=avatar?.value||'compass';saveState();toast('Your private identity is saved.');});
      identity.querySelector('#bp-share-progress')?.addEventListener('click',async event=>{
        const button=event.currentTarget;button.disabled=true;button.textContent='Preparing share…';
        window.basepayTrack?.('share_card_view',{share_type:'progress_summary'});
        try{await window.BasePayShareCard?.share('My BasePay progress',(state.displayName?state.displayName+' · ':'')+(state.lessonsCompleted?.length||0)+' lessons completed · '+(state.xp||0)+' XP · '+(state.progression?.streak||0)+' day streak. No balances or personal details shared.',location.origin+location.pathname);}
        finally{button.disabled=false;button.textContent='Share progress';}
      });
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
    if(state.mode==='adult') html += '<section class="card"><h3>Lifetime ISA eligibility and withdrawals</h3><p class="faint">You can usually open a Lifetime ISA between ages 18 and 39 and contribute up to £4,000 per tax year, with a 25% government bonus. A qualifying first-home purchase must be in the UK, you must be a first-time buyer intending to live there as your main home, use a mortgage and a conveyancer or solicitor, and the purchase must be at least 12 months after your first payment. The withdrawal must be used for the purchase, with funds paid directly to the conveyancer, and completion is expected within 90 days. This simulator does not model the conveyancer declaration or completion process. A purchase at £450,000 or less has no withdrawal charge; an otherwise qualifying purchase above £450,000 has a 20% charge from 29 October 2026. Other unauthorised withdrawals before age 60 normally incur a 25% charge. Check current GOV.UK rules before relying on an allowance or withdrawal.</p><a href="https://www.gov.uk/lifetime-isa" target="_blank" rel="noopener">Official Lifetime ISA guidance</a></section>';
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
      const xpBefore=Number(state.xp)||0;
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
        const xpEarned=Math.max(0,(Number(state.xp)||0)-xpBefore);
        const takeawayText=q?.e||'Use the explanation above to check your next money decision.';
        const takeaway=document.createElement('p');takeaway.className='faint';takeaway.textContent='Takeaway: '+takeawayText;box.append(takeaway);
        const reward=document.createElement('p');reward.className='faint';reward.textContent=xpEarned?'Lesson complete · +'+xpEarned+' XP earned.':'Lesson already completed · keep practising.';box.append(reward);
        const share=document.createElement('button');share.type='button';share.className='btn ghost block';share.textContent='Share this learning win';
        share.addEventListener('click',async event=>{
          const button=event.currentTarget;button.disabled=true;button.textContent='Preparing share…';
          window.basepayTrack?.('share_card_view',{share_type:'lesson_complete'});
          try{await window.BasePayShareCard?.share('Lesson complete',lesson.title+' — '+takeawayText,location.origin+location.pathname+'?lesson='+id);}
          finally{button.disabled=false;button.textContent='Share this learning win';}
        });
        box.append(share);
        const orderedLessons=state.mode==='youth'?[LESSONS.find(item=>item.id===2),...LESSONS.filter(item=>item.id!==2)].filter(Boolean):LESSONS;
        const currentIndex=orderedLessons.findIndex(item=>item.id===id);
        const nextLesson=orderedLessons.slice(currentIndex+1).find(item=>!state.lessonsCompleted.includes(item.id))||orderedLessons.find(item=>!state.lessonsCompleted.includes(item.id));
        const nextButton=document.createElement('button');nextButton.type='button';nextButton.className='btn primary block';nextButton.textContent=nextLesson?'Next lesson: '+nextLesson.title:'Review lessons';
        nextButton.addEventListener('click',()=>nextLesson?goToLesson(nextLesson.id):goToLessons());
        box.append(nextButton);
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
      if(id==='lesson_20')return [Math.min(lessons.length,LESSONS.length),LESSONS.length,'lessons'];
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



  function installSharedLinkLanding(){
    const params=new URLSearchParams(location.search);
    const landing=document.getElementById('landing');
    if(landing&&(params.has('dilemma')||params.has('challenge'))&&!landing.querySelector('.bp-shared-landing-note')){
      const note=document.createElement('div');note.className='card bp-shared-landing-note';
      note.textContent=params.has('challenge')?'A friend has sent you a private BasePay challenge. Start as a guest, then take the same three decisions.':'A friend has sent you today’s BasePay dilemma. Start as a guest and make your own choice.';
      landing.querySelector('.landing-start')?.insertAdjacentElement('beforebegin',note);
    }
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
  if(typeof originalStartBasePay==='function') window.startBasePay=function(){const r=originalStartBasePay.apply(this,arguments);installSharedLinkLanding();return r;};
  document.addEventListener('DOMContentLoaded',installSharedLinkLanding);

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

  // A date-bounded, dismissible prompt in normal document flow.
  window.addEventListener('DOMContentLoaded',()=>{
    const landing=document.getElementById('landing');
    if(!landing||landing.querySelector('.bp-seasonal-prompt'))return;
    const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const part=type=>parts.find(item=>item.type===type)?.value||'00';
    const today=part('year')+'-'+part('month')+'-'+part('day');
    const campaigns=[
      {id:'christmas-2026',start:'2026-12-01',end:'2026-12-31',prompt:'Christmas money: gifts now or save some for January?'},
      {id:'new-year-2027',start:'2027-01-01',end:'2027-01-31',prompt:'A new year, a fresh budget: what is one money habit to practise?'},
      {id:'exam-season-2027',start:'2027-04-01',end:'2027-05-31',prompt:'Exam season: how would you balance revision, work and spending?'},
      {id:'summer-2027',start:'2027-07-01',end:'2027-08-31',prompt:'Summer plans: how would you make your money last?'}
    ];
    const campaign=campaigns.find(item=>today>=item.start&&today<=item.end);
    if(!campaign)return;
    const storageKey='basepay-seasonal-dismissed:'+campaign.id;
    try{if(localStorage.getItem(storageKey)==='1')return;}catch(_){}
    const banner=document.createElement('aside');
    banner.className='bp-seasonal-prompt';
    banner.setAttribute('aria-label','Seasonal BasePay prompt');
    banner.dataset.campaign=campaign.id;
    banner.dataset.endDate=campaign.end;
    banner.setAttribute('data-end-date',campaign.end);
    const kicker=document.createElement('span');kicker.className='section-kicker';kicker.textContent='This season on BasePay';
    const copy=document.createElement('p');copy.textContent=campaign.prompt;
    const link=document.createElement('a');link.href=window.BasePayDailyDilemma?.getLink?.()||'/?dilemma='+today;link.textContent='Try today’s dilemma';
    const dismiss=document.createElement('button');dismiss.type='button';dismiss.className='bp-seasonal-dismiss';dismiss.textContent='Dismiss';dismiss.setAttribute('aria-label','Dismiss seasonal message');
    dismiss.addEventListener('click',()=>{try{localStorage.setItem(storageKey,'1');}catch(_){}banner.remove();});
    banner.append(kicker,copy,link,dismiss);
    const firstActions=landing.querySelector('.landing-quick-start');
    if(firstActions)firstActions.insertAdjacentElement('afterend',banner);
    else{
      const hero=landing.querySelector('.landing-hero');
      if(hero)hero.insertAdjacentElement('afterend',banner);else landing.append(banner);
    }
    const css=document.createElement('style');
    css.textContent='.bp-seasonal-prompt{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:12px 16px;margin:0 0 14px;border:1px solid var(--border);border-radius:12px;background:var(--surface);width:100%;box-sizing:border-box}.bp-seasonal-prompt .section-kicker{flex:0 0 100%;font-size:10px}.bp-seasonal-prompt p{margin:0;flex:1 1 180px;min-width:0;font-size:13px;overflow-wrap:anywhere;color:var(--text)}.bp-seasonal-prompt a{display:inline-flex;align-items:center;min-height:44px;padding:8px 10px;font-size:12px;font-weight:650;color:var(--accent);flex:0 1 auto}.bp-seasonal-dismiss{border:1px solid var(--border);border-radius:8px;background:transparent;color:var(--text-dim);padding:8px 10px;min-height:44px;cursor:pointer}@media(max-width:380px){.bp-seasonal-prompt{gap:8px;padding:10px}.bp-seasonal-prompt p{flex-basis:100%}.bp-seasonal-prompt a{flex:1 1 140px}}';
    document.head.append(css);
  });

  const responsiveGuard=document.createElement('style');
  responsiveGuard.textContent='#app-main,.tabpanel,.card,.field,.section-title{min-width:0;max-width:100%}.field input,.field select,.field textarea{display:block;width:100%;max-width:100%;min-width:0;box-sizing:border-box}.btn,.btn-row{min-width:0;white-space:normal;flex-wrap:wrap}h1,h2,h3,.section-title{overflow-wrap:anywhere}.modal-backdrop{overflow-y:auto}.modal-sheet{width:min(100%,720px);max-height:calc(100dvh - 24px);overflow-y:auto;overscroll-behavior:contain}@media(max-width:380px){.field input,.field select,.field textarea{font-size:16px}.card{padding:14px}}';
  document.head.append(responsiveGuard);
})();