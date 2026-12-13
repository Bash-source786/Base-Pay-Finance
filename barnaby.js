/* Barnaby — BasePay's consistent brand mascot and learning guide. */
(() => {
  'use strict';
  const art = {
    presenting: '/assets/barnaby.webp',
    analysing: '/assets/barnaby-focused.webp',
    encouraging: '/assets/barnaby-encouraging.webp',
    curious: '/assets/barnaby-curious.webp'
  };
  const lessons = {
    'tab-home': {pose:'curious', title:'Your money guide is here', text:'I’m Barnaby. Explore BasePay at your own pace, learn how everyday money decisions work and ask questions whenever you need a hand.'},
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
    /* Keep all four mascot poses visually consistent. The supplied artwork files
       include a dark footer at the bottom, so clip that source-artifact globally. */
    img[src*="barnaby"]{
      display:block!important;
      height:auto!important;
      object-fit:contain!important;
      object-position:center center!important;
      border:0!important;
      outline:0!important;
      box-shadow:none!important;
      vertical-align:middle;
      transform:none!important;
      filter:none!important;
      -webkit-mask-image:none!important;
      mask-image:none!important;
      -webkit-clip-path:inset(0 0 12.5% 0)!important;
      clip-path:inset(0 0 12.5% 0)!important;
    }
    .barnaby-tip{display:grid;grid-template-columns:104px minmax(0,1fr);align-items:center;gap:14px;padding:12px 16px;margin:0 0 16px;border:1px solid var(--border-soft);border-radius:14px;background:var(--surface);overflow:visible}
    .barnaby-tip-art{width:104px;min-height:112px;display:flex;align-items:center;justify-content:center;overflow:visible}
    .barnaby-tip-art img{width:100%;height:auto;max-height:none}
    .barnaby-tip-copy{min-width:0;color:var(--text-dim);font-size:12px;line-height:1.6}
    .barnaby-tip-kicker{display:block;margin-bottom:4px;color:var(--accent);font-size:10px;font-weight:700;letter-spacing:.07em;text-transform:uppercase}
    .barnaby-tip-copy strong{display:block;color:var(--text);font-size:13px;line-height:1.4;margin-bottom:4px}
    .barnaby-tip-copy p{margin:0}
    .barnaby-tip-actions{margin-top:8px}
    .barnaby-tip-actions button{font-size:11px;padding:6px 10px;min-height:30px}
    .barnaby-lesson-guide{display:grid;grid-template-columns:76px minmax(0,1fr);align-items:center;gap:12px;padding:10px 12px;margin:14px 0;border:1px solid var(--border-soft);border-radius:12px;background:var(--surface);overflow:visible}
    .barnaby-lesson-guide img{width:76px;height:auto;max-height:none}
    .barnaby-lesson-guide strong{display:block;font-size:11px;color:var(--text);margin-bottom:3px}
    .barnaby-lesson-guide p{font-size:11px;line-height:1.55;color:var(--text-dim);margin:0}
    .barnaby-landing-card{display:flex;align-items:center;gap:16px;max-width:680px;margin:0 auto 30px;padding:14px 20px;border:1px solid var(--border-soft);border-radius:14px;background:var(--surface)}
    .barnaby-landing-card img{width:82px;height:auto;flex:0 0 82px}
    .barnaby-landing-card strong{display:block;color:var(--text);font-size:14px;margin-bottom:3px}
    .barnaby-landing-card p{margin:0;color:var(--text-dim);font-size:12px;line-height:1.55}
    @media(max-width:520px){
      .barnaby-tip{grid-template-columns:78px minmax(0,1fr);gap:9px;padding:10px}
      .barnaby-tip-art{width:78px;min-height:88px}
      .barnaby-lesson-guide{grid-template-columns:64px minmax(0,1fr);gap:9px}
      .barnaby-lesson-guide img{width:64px}
      .barnaby-landing-card{margin:0 20px 24px;padding:12px;gap:10px}
      .barnaby-landing-card img{width:66px;flex-basis:66px}
    }`;

  function addStyle(){
    if(document.getElementById('barnaby-styles'))return;
    const style=document.createElement('style');style.id='barnaby-styles';style.textContent=css;document.head.appendChild(style);
  }
  function askBarnaby(question){
    if(typeof window.openBarnabyWithQuestion==='function')window.openBarnabyWithQuestion(question);
    else if(typeof window.switchTab==='function')window.switchTab('barnaby');
  }
  function addTip(panel){
    if(!panel||panel.querySelector('.barnaby-tip'))return;
    const tip=lessons[panel.id];if(!tip)return;
    const card=document.createElement('aside');card.className='barnaby-tip';card.setAttribute('aria-label','A tip from Barnaby');
    const artEl=document.createElement('div');artEl.className='barnaby-tip-art';
    const img=document.createElement('img');img.src=art[tip.pose];img.alt='Barnaby '+({presenting:'presenting a learning point',analysing:'studying the market',encouraging:'celebrating progress',curious:'thinking through a question'}[tip.pose]);img.loading='lazy';img.decoding='async';artEl.appendChild(img);
    const copy=document.createElement('div');copy.className='barnaby-tip-copy';
    const kicker=document.createElement('span');kicker.className='barnaby-tip-kicker';kicker.textContent='Barnaby’s tip';
    const title=document.createElement('strong');title.textContent=tip.title;
    const p=document.createElement('p');p.textContent=tip.text;
    const actions=document.createElement('div');actions.className='barnaby-tip-actions';
    const ask=document.createElement('button');ask.type='button';ask.className='btn ghost sm';ask.textContent='Ask Barnaby about this';ask.addEventListener('click',()=>askBarnaby(tip.title+' '+tip.text+' Explain this in the context of the BasePay simulator.'));
    actions.appendChild(ask);copy.append(kicker,title,p,actions);card.append(artEl,copy);
    const heading=panel.querySelector('.page-heading');
    if(heading)heading.insertAdjacentElement('afterend',card);else panel.insertBefore(card,panel.firstChild);
  }
  function addLandingMascot(){
    const landing=document.getElementById('landing-main');
    if(!landing||landing.querySelector('.barnaby-landing-card'))return;
    const hero=landing.querySelector('.landing-hero');
    if(!hero)return;
    const card=document.createElement('aside');
    card.className='barnaby-landing-card';
    card.setAttribute('aria-label','Meet Barnaby, your BasePay guide');
    const img=document.createElement('img');
    img.src=art.curious;img.alt='Barnaby the Owl';img.loading='eager';img.decoding='async';
    const copy=document.createElement('div');
    const title=document.createElement('strong');title.textContent='Meet Barnaby, your money guide';
    const p=document.createElement('p');p.textContent='A friendly guide to help you explore money topics, understand your choices and learn as you go.';
    copy.append(title,p);card.append(img,copy);
    hero.insertAdjacentElement('afterend',card);
  }
  function refresh(){
    document.querySelectorAll('.tabpanel.active').forEach(panel=>{
      addTip(panel);
    });
  }
  function init(){
    addStyle();addLandingMascot();refresh();
    const root=document.getElementById('app-main')||document.body;
    new MutationObserver(()=>{
      if(window.__barnabyRefreshQueued)return;
      window.__barnabyRefreshQueued=true;
      requestAnimationFrame(()=>{window.__barnabyRefreshQueued=false;refresh();});
    }).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  }
  window.BarnabyArtwork=art;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();