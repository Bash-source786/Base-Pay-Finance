/* Private, guest-first challenge links. No accounts, contacts or public rankings. */
(() => {
  'use strict';
  const questions=[
    {q:'You have £80 until payday and a £25 bill due. What should you do first?',a:['Spend £25 now and hope','Set aside the bill money, then plan the remaining £55','Borrow for the bill'],correct:1,why:'Protecting a known essential cost first makes the rest of the budget clearer.'},
    {q:'A subscription renews tomorrow, but you barely use it. What is the useful first step?',a:['Check the renewal and cancel if it no longer earns its place','Ignore every small payment','Replace it with two subscriptions'],correct:0,why:'Regular small payments add up. Check what you use and what the terms say.'},
    {q:'A message promises guaranteed returns and pressures you to pay today. What is safest?',a:['Pay a small amount','Share your details to check','Pause and verify independently before doing anything'],correct:2,why:'Guaranteed high returns and urgency are warning signs. Never pay or share details under pressure.'},
    {q:'You want to save for a goal in six months. Which is the best starting point?',a:['Set a target and a realistic amount to save each payday','Invest the whole amount in one volatile asset','Wait until the final week'],correct:0,why:'A clear target and manageable regular contributions make progress easier to track.'},
    {q:'You are comparing two phone deals. What should you compare?',a:['Only the monthly price','The total cost over the full term, fees and exit conditions','The colour of the phone'],correct:1,why:'The total cost and contract terms show what you are actually committing to.'}
  ];
  const params=new URLSearchParams(location.search);
  const incoming=params.get('challenge')==='starter';
  const seedRaw=Number(params.get('seed'));
  const seed=Number.isInteger(seedRaw)&&seedRaw>=0?seedRaw:Math.floor(Date.now()/86400000);
  const senderScore=Number(params.get('score'));
  const hasSenderScore=incoming&&Number.isInteger(senderScore)&&senderScore>=0&&senderScore<=3;
  const ordered=questions.map((_,i)=>questions[(i+(seed%questions.length))%questions.length]).slice(0,3);
  let step=0,score=0,started=false,finished=false,openTracked=false;
  function challengeUrl(result){return location.origin+location.pathname+'?challenge=starter&seed='+seed+'&score='+result;}
  function renderCard(){
    const root=document.getElementById('bp-private-challenge');if(!root)return;
    if(!started){
      root.innerHTML='<section class="card"><div class="card-row"><strong>Challenge a friend</strong><span class="badge cyan">Private link</span></div><h3>Same scenario. Your turn.</h3><p class="muted">'+(hasSenderScore?'Your friend scored '+senderScore+'/3. Can you beat it?':'Try three quick money decisions, then send a friend the same challenge.')+'</p><p class="faint">Play as a guest. Only your score is included in the link if you choose to share it. No public ranking.</p><button class="btn primary block" id="bp-challenge-start">'+(hasSenderScore?'Take the challenge':'Play and create a challenge link')+'</button></section>';
      root.querySelector('#bp-challenge-start').addEventListener('click',()=>{started=true;window.basepayTrack?.('challenge_started',{challenge_id:'starter'});renderCard();});
      return;
    }
    if(finished){
      const comparison=hasSenderScore?(score>senderScore?'You beat your friend. Nice work.':score===senderScore?'A draw. You matched their score.':'Your friend edged this round. Send it back for a rematch.'):'Your result is ready. Challenge someone to try the same three decisions.';
      root.innerHTML='<section class="card"><span class="badge green">Challenge complete</span><h3>Your score: '+score+'/3</h3><p>'+comparison+'</p><p class="faint">Your answers are private to this browser. Share only the score and challenge link if you want to.</p><div class="btn-row"><button class="btn primary" id="bp-challenge-share">Challenge a friend</button><button class="btn" id="bp-challenge-again">Play again</button></div></section>';
      root.querySelector('#bp-challenge-share').addEventListener('click',share);
      root.querySelector('#bp-challenge-again').addEventListener('click',()=>{step=0;score=0;finished=false;started=true;renderCard();});
      return;
    }
    const q=ordered[step];
    root.innerHTML='<section class="card"><div class="card-row"><span class="section-kicker">Friend challenge</span><span class="badge gray">'+(step+1)+' of 3</span></div><h3>'+q.q+'</h3><div class="bp-challenge-answers">'+q.a.map((answer,i)=>'<button type="button" class="btn bp-challenge-answer" data-answer="'+i+'">'+answer+'</button>').join('')+'</div><p class="faint" id="bp-challenge-feedback" role="status"></p></section>';
    root.querySelectorAll('[data-answer]').forEach(button=>button.addEventListener('click',()=>{
      const correct=Number(button.dataset.answer)===q.correct;if(correct)score++;
      root.querySelectorAll('button').forEach(b=>b.disabled=true);
      root.querySelector('#bp-challenge-feedback').textContent=(correct?'Good call. ':'Not quite. ')+q.why;
      setTimeout(()=>{step++;if(step>=3){finished=true;window.basepayTrack?.('challenge_completed',{challenge_id:'starter',score});}renderCard();},1100);
    }));
  }
  async function share(){
    const url=challengeUrl(score);
    window.basepayTrack?.(incoming?'challenge_reshared':'challenge_created',{challenge_id:'starter',score});
    const text='I scored '+score+'/3 on this BasePay money challenge. Can you beat it?';
    if(navigator.share){try{await navigator.share({title:'BasePay friend challenge',text,url});window.toast?.('Challenge shared.','success');return;}catch(e){if(e?.name==='AbortError')return;}}
    try{await navigator.clipboard.writeText(text+' '+url);window.toast?.('Challenge link copied.','success');}catch(_){window.toast?.(url,'info');}
  }
  const oldRenderHome=renderHome;
  renderHome=function(){
    oldRenderHome();
    const home=document.getElementById('tab-home');
    if(!home||home.querySelector('#bp-private-challenge'))return;
    const root=document.createElement('div');root.id='bp-private-challenge';
    const dilemma=home.querySelector('#bp-daily-dilemma');
    if(dilemma)dilemma.insertAdjacentElement('afterend',root);
    else home.append(root);
    renderCard();
    if(incoming&&!openTracked){openTracked=true;window.basepayTrack?.('challenge_opened',{challenge_id:'starter'});}
  };
  const style=document.createElement('style');
  style.textContent='.bp-challenge-answers{display:grid;gap:8px;margin-top:12px}.bp-challenge-answer{white-space:normal;text-align:left;min-height:46px}.basepay-global-footer{margin-top:28px;padding:16px 0;border-top:1px solid var(--border);font-size:13px}.basepay-global-footer nav{display:flex;flex-wrap:wrap;gap:8px 14px}.basepay-global-footer a{color:inherit;text-underline-offset:3px}#bp-challenge-standalone{max-width:760px;margin:0 auto;padding:24px 18px 48px;min-height:100vh}#bp-challenge-standalone header{display:flex;justify-content:space-between;gap:12px;padding:8px 0 28px;border-bottom:1px solid var(--border)}#bp-challenge-standalone header a{font-weight:800;color:inherit;text-decoration:none}';
  document.head.appendChild(style);
  if(incoming){
    window.basepayTrack?.('share_link_open',{source:'challenge'});
    window.addEventListener('DOMContentLoaded',()=>{
      document.getElementById('landing')?.classList.add('hide');document.getElementById('app')?.classList.add('hide');
      const page=document.createElement('main');page.id='bp-challenge-standalone';page.innerHTML='<header><a href="/">BASEPAY</a><span>PRIVATE FRIEND CHALLENGE</span></header><p class="section-kicker" style="margin-top:32px">A quick money decision challenge</p><h1>Same questions. Your turn.</h1><p class="muted">For ages 13 and over. Play as a guest. Your result stays on this device unless you choose to share it.</p><div id="bp-private-challenge"></div><p class="faint" style="font-size:12px;margin-top:20px"><a href="/">Explore BasePay</a></p><footer class="basepay-global-footer" aria-label="BasePay site links"><nav aria-label="Site links"><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a><a href="/accessibility.html">Accessibility</a><a href="/parents.html">Parents</a><a href="/teachers.html">Teachers</a><a href="/contact.html">Contact</a></nav></footer>';
      document.querySelector('.wrap')?.prepend(page);renderCard();
    });
  }
})();