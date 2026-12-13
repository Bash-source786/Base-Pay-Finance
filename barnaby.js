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
  `;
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
  function refresh(){
    document.querySelectorAll('.tabpanel.active').forEach(panel=>{
      if(panel.id!=='tab-home')addTip(panel);
    });
  }
  function init(){
    addStyle();refresh();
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