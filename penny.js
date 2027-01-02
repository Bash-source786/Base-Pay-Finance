/* Penny — BasePay's consistent, non-AI brand mascot and learning guide. */
(() => {
  'use strict';
  const art = {
    presenting: '/assets/penny.svg',
    analysing: '/assets/penny.svg',
    encouraging: '/assets/penny.svg',
    curious: '/assets/penny.svg'
  };
  const lessons = {
    'tab-home': {pose:'curious', title:'Your money guide is here', text:'I’m Penny. Explore BasePay at your own pace, learn how everyday money decisions work and use the guides whenever you need a hand.'},
    'tab-learn': {pose:'curious', title:'Let’s work through it together', text:'Start with the situation, think about your options and learn from the consequences. You do not need to know everything before you begin.'},
    'tab-missions': {pose:'encouraging', title:'Every mission is a chance to practise', text:'Take your time, make a decision and look at what happens. Understanding why is more important than chasing a perfect score.'},
    'tab-bank': {pose:'presenting', title:'Look beyond the headline rate', text:'Compare access, fees, protection and what the account is designed for. The biggest number is not automatically the best fit.'},
    'tab-invest': {pose:'analysing', title:'Let’s read the market carefully', text:'A rising chart is not a promise. Consider volatility, diversification and how much an investment could fall as well as rise.'},
    'tab-property': {pose:'presenting', title:'A home costs more than its deposit', text:'Explore mortgage payments, fees and ongoing costs as well as the initial deposit. The simulation helps you see the whole commitment.'},
    'tab-credit': {pose:'curious', title:'Understand borrowing before using it', text:'Look at APR, the total repayable and the length of the agreement. A smaller monthly payment can mean paying more overall.'},
    'tab-tools': {pose:'presenting', title:'Make your money plan realistic', text:'Plan essentials, flexible spending and savings, then leave room for irregular costs. A useful budget should work in everyday life.'},
    'tab-awards': {pose:'encouraging', title:'Progress is built one idea at a time', text:'Your achievements recognise what you have explored. Keep practising and focus on what you understand better now.'}
  };
  const css = `
    /* One consistent Penny illustration everywhere. Pose classes add only a
       restrained visual variation; the source image itself is never cropped. */
    .penny-tip-art img,.penny-lesson-guide img,.penny-home-intro img{
      display:block;object-fit:contain;object-position:center;width:100%;height:auto;
      border:0;outline:0;box-shadow:none;clip-path:none;-webkit-clip-path:none;
      mask-image:none;-webkit-mask-image:none;filter:none;
    }
    /* Each pose uses its own complete illustration. Never rotate, scale or filter
       the artwork: those effects can create clipped or broken-looking edges. */
    .penny-tip{display:grid;grid-template-columns:104px minmax(0,1fr);align-items:center;gap:14px;padding:12px 16px;margin:0 0 16px;border:1px solid var(--border-soft);border-radius:14px;background:var(--surface);overflow:visible}
    .penny-tip-art{width:104px;min-height:112px;display:flex;align-items:center;justify-content:center;overflow:visible}
    .penny-tip-art img{width:100%;height:auto;max-height:none}
    .penny-tip-copy{min-width:0;color:var(--text-dim);font-size:12px;line-height:1.6}
    .penny-tip-kicker{display:block;margin-bottom:4px;color:var(--text-dim);font-size:10px;font-weight:700;letter-spacing:.07em;text-transform:uppercase}
    .penny-tip-copy strong{display:block;color:var(--text);font-size:13px;line-height:1.4;margin-bottom:4px}
    .penny-tip-copy p{margin:0}
    .penny-lesson-guide{display:grid;grid-template-columns:76px minmax(0,1fr);align-items:center;gap:12px;padding:10px 12px;margin:14px 0;border:1px solid var(--border-soft);border-radius:12px;background:var(--surface);overflow:visible}
    .penny-lesson-guide img{width:76px;height:auto;max-height:none}
    .penny-lesson-guide strong{display:block;font-size:11px;color:var(--text);margin-bottom:3px}
    .penny-lesson-guide p{font-size:11px;line-height:1.55;color:var(--text-dim);margin:0}
    @media(max-width:520px){
      .penny-tip{grid-template-columns:78px minmax(0,1fr);gap:9px;padding:10px}
      .penny-tip-art{width:78px;min-height:88px}
      .penny-lesson-guide{grid-template-columns:64px minmax(0,1fr);gap:9px}
      .penny-lesson-guide img{width:64px}
    }`;

  function addStyle(){
    if(document.getElementById('penny-styles'))return;
    const style=document.createElement('style');style.id='penny-styles';style.textContent=css;document.head.appendChild(style);
  }
  function addTip(panel){
    if(!panel||panel.querySelector('.penny-tip'))return;
    const tip=lessons[panel.id];if(!tip)return;
    const card=document.createElement('aside');card.className='penny-tip';card.dataset.pose=tip.pose;card.setAttribute('aria-label','A tip from Penny');
    const artEl=document.createElement('div');artEl.className='penny-tip-art';
    const img=document.createElement('img');img.src=art[tip.pose];img.alt='Penny '+({presenting:'presenting a learning point',analysing:'studying the market',encouraging:'celebrating progress',curious:'thinking through a question'}[tip.pose]);img.loading='lazy';img.decoding='async';artEl.appendChild(img);
    const copy=document.createElement('div');copy.className='penny-tip-copy';
    const kicker=document.createElement('span');kicker.className='penny-tip-kicker';kicker.textContent='Penny’s tip';
    const title=document.createElement('strong');title.textContent=tip.title;
    const p=document.createElement('p');p.textContent=tip.text;
    copy.append(kicker,title,p);card.append(artEl,copy);
    const heading=panel.querySelector('.page-heading');
    if(heading)heading.insertAdjacentElement('afterend',card);else panel.insertBefore(card,panel.firstChild);
  }
  function refresh(){
    document.querySelectorAll('.tabpanel.active').forEach(panel=>{
      addTip(panel);
    });
  }
  function addGuideWidget(){
    if(document.getElementById('penny-global-guide') || document.getElementById('app-main') || document.getElementById('app')) return;
    const tips = {
      '/about.html':'I help explain what BasePay does: practise with fictional scenarios and simulated money, never real accounts or trades.',
      '/accessibility.html':'You can adjust your browser zoom, use a keyboard and switch to a comfortable display theme. If something is difficult to use, please tell BasePay.',
      '/changelog.html':'Take a look at what has changed, then return to the simulator to try the updated lessons and tools.',
      '/contact.html':'Found a problem or have an idea? Use the feedback route on this page. Never include passwords or private financial details.',
      '/isa-guide.html':'Compare eligibility, access rules and withdrawal conditions, not just the headline allowance. Always check current official guidance.',
      '/minimum-wage-checker.html':'Check the age band and effective date before comparing a wage figure. Minimum-wage rates can change each April.',
      '/parents.html':'BasePay is a learning simulator. It uses fictional balances and does not connect to bank accounts or move real money.',
      '/payslip-checker.html':'Check the tax year, pay frequency and pension assumptions. A payslip estimate is a learning aid, not a replacement for payroll advice.',
      '/plan5-estimator.html':'The total repaid depends on income, the repayment threshold and the plan rules. Check the current official student-loan guidance.',
      '/privacy.html':'Only provide information that is needed for the feature you choose. You can explore the simulator without creating an account.',
      '/teachers.html':'Use the scenarios to start a discussion. Encourage learners to explain the trade-offs behind each choice, not just the outcome.',
      '/terms.html':'Take time to understand the simulator’s limits: its balances and outcomes are fictional and it does not provide personal financial advice.'
    };
    const tip = tips[location.pathname] || 'Explore the guide, try the examples and check the assumptions behind each result. BasePay uses simulated money only.';
    const style=document.createElement('style');
    style.id='penny-global-guide-styles';
    style.textContent=`
      #penny-global-guide{position:fixed;right:16px;bottom:16px;z-index:1000;font:14px/1.45 Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#18231f}
      #penny-global-guide *{box-sizing:border-box}
      #penny-global-guide .penny-launch{display:flex;align-items:center;gap:9px;min-height:54px;padding:7px 15px 7px 8px;border:1px solid #d9b36d;border-radius:999px;background:#fffdf8;color:#263126;box-shadow:0 5px 24px #17251b24;font-family:inherit;font-size:13px;font-weight:600;line-height:1.2;cursor:pointer}
      #penny-global-guide .penny-launch img{width:38px;height:38px;object-fit:contain;flex:0 0 38px}
      #penny-global-guide .penny-launch:focus-visible,#penny-global-guide .penny-close:focus-visible{outline:3px solid #176d4c;outline-offset:3px}
      #penny-global-guide .penny-card{width:min(340px,calc(100vw - 32px));margin:0 0 10px auto;padding:15px;border:1px solid #e4d6b9;border-radius:16px;background:#fffdf8;box-shadow:0 8px 30px #17251b2b}
      #penny-global-guide .penny-card[hidden]{display:none}
      #penny-global-guide .penny-card-head{display:flex;align-items:center;gap:10px;margin-bottom:8px}
      #penny-global-guide .penny-card-head img{width:46px;height:46px;object-fit:contain;flex:0 0 46px}
      #penny-global-guide .penny-card-head strong{display:block;font-size:14px;color:#18231f}
      #penny-global-guide .penny-card-head small{display:block;margin-top:2px;color:#66736b;font-size:11px}
      #penny-global-guide .penny-card p{margin:0;color:#435149;font-size:12px;line-height:1.6}
      #penny-global-guide .penny-close{display:block;margin:12px 0 0 auto;padding:7px 12px;border:0;border-radius:8px;background:#176d4c;color:white;font-family:inherit;font-size:12px;font-weight:600;cursor:pointer}
      @media(max-width:480px){#penny-global-guide{right:12px;bottom:12px}#penny-global-guide .penny-launch{min-height:48px}#penny-global-guide .penny-launch img{width:34px;height:34px;flex-basis:34px}}
      @media(prefers-reduced-motion:reduce){#penny-global-guide *{scroll-behavior:auto!important;transition:none!important;animation:none!important}}
    `;
    document.head.appendChild(style);
    const root=document.createElement('aside');
    root.id='penny-global-guide';
    root.innerHTML='<section class="penny-card" id="penny-global-card" role="region" aria-label="A guide from Penny" hidden><div class="penny-card-head"><img src="/assets/penny.svg" alt=""><span><strong>Hi, I’m Penny</strong><small>Your BasePay learning guide</small></span></div><p></p><button class="penny-close" type="button">Got it</button></section><button class="penny-launch" type="button" aria-expanded="false" aria-controls="penny-global-card"><img src="/assets/penny.svg" alt=""><span>Meet Penny</span></button>';
    root.querySelector('.penny-card p').textContent=tip;
    const trigger=root.querySelector('.penny-launch');
    const card=root.querySelector('.penny-card');
    const close=root.querySelector('.penny-close');
    const setOpen=(open)=>{card.hidden=!open;trigger.setAttribute('aria-expanded',String(open));if(open)close.focus();else trigger.focus();};
    trigger.addEventListener('click',()=>setOpen(card.hidden));
    close.addEventListener('click',()=>setOpen(false));
    document.addEventListener('keydown',(event)=>{if(event.key==='Escape'&&!card.hidden)setOpen(false);});
    document.body.appendChild(root);
  }
  function init(){
    addStyle();refresh();addGuideWidget();
    const root=document.getElementById('app-main')||document.body;
    new MutationObserver(()=>{
      if(window.__pennyRefreshQueued)return;
      window.__pennyRefreshQueued=true;
      requestAnimationFrame(()=>{window.__pennyRefreshQueued=false;refresh();});
    }).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  }
  window.PennyArtwork=art;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
