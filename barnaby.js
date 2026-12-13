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
    .barnaby-welcome{display:grid;grid-template-columns:150px minmax(0,1fr);align-items:center;gap:18px;padding:17px 20px;margin:0 0 18px;border:1px solid var(--border);border-radius:16px;background:var(--surface);overflow:hidden}
    .barnaby-welcome-art{height:158px;display:flex;align-items:flex-end;justify-content:center;min-width:0}
    .barnaby-welcome-art img{display:block;width:100%;height:100%;max-height:158px;object-fit:contain;object-position:center bottom;transform:none;filter:none}
    .barnaby-welcome-copy{min-width:0}
    .barnaby-welcome-kicker{display:block;color:var(--accent);font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin-bottom:5px}
    .barnaby-welcome-copy h2{font-size:17px;line-height:1.35;margin:0 0 5px;color:var(--text)}
    .barnaby-welcome-copy p{font-size:12px;line-height:1.65;margin:0;color:var(--text-dim);max-width:580px}
    .barnaby-welcome-action{margin-top:10px}
    .barnaby-tip{display:grid;grid-template-columns:92px minmax(0,1fr);align-items:center;gap:14px;padding:12px 16px;margin:0 0 16px;border:1px solid var(--border-soft);border-radius:14px;background:var(--surface);overflow:hidden}
    .barnaby-tip-art{width:92px;height:104px;display:flex;align-items:flex-end;justify-content:center;overflow:visible}
    .barnaby-tip-art img{display:block;width:100%;height:100%;max-height:104px;object-fit:contain;object-position:center bottom;transform:none;filter:none}
    .barnaby-tip-copy{min-width:0;color:var(--text-dim);font-size:12px;line-height:1.6}
    .barnaby-tip-kicker{display:block;margin-bottom:4px;color:var(--accent);font-size:10px;font-weight:700;letter-spacing:.07em;text-transform:uppercase}
    .barnaby-tip-copy strong{display:block;color:var(--text);font-size:13px;line-height:1.4;margin-bottom:4px}
    .barnaby-tip-copy p{margin:0}
    .barnaby-tip-actions{margin-top:8px}
    .barnaby-tip-actions button{font-size:11px;padding:6px 10px;min-height:30px}
    .barnaby-lesson-guide{display:grid;grid-template-columns:72px minmax(0,1fr);align-items:center;gap:11px;padding:10px 12px;margin:14px 0;border:1px solid var(--border-soft);border-radius:12px;background:var(--surface)}
    .barnaby-lesson-guide img{display:block;width:72px;height:82px;object-fit:contain;object-position:center bottom}
    .barnaby-lesson-guide strong{display:block;font-size:11px;color:var(--text);margin-bottom:3px}
    .barnaby-lesson-guide p{font-size:11px;line-height:1.55;color:var(--text-dim);margin:0}
    @media(max-width:520px){.barnaby-welcome{grid-template-columns:94px minmax(0,1fr);gap:11px;padding:12px}.barnaby-welcome-art{height:122px}.barnaby-welcome-art img{max-height:122px}.barnaby-welcome-copy h2{font-size:15px}.barnaby-welcome-copy p{font-size:11px}.barnaby-tip{grid-template-columns:70px minmax(0,1fr);gap:9px;padding:10px}.barnaby-tip-art{width:70px;height:88px}.barnaby-tip-art img{max-height:88px}}
  `;
  function addStyle(){
    if(document.getElementById('barnaby-styles'))return;
    const style=document.createElement('style');style.id='barnaby-styles';style.textContent=css;document.head.appendChild(style);
  }
  function askBarnaby(question){
    if(typeof window.openBarnabyWithQuestion==='function')window.openBarnabyWithQuestion(question);
    else if(typeof window.switchTab==='function')window.switchTab('barnaby');
  }
  function addWelcome(panel){
    if(!panel||panel.querySelector('.barnaby-welcome'))return;
    const welcome=document.createElement('section');welcome.className='barnaby-welcome';welcome.setAttribute('aria-label','A welcome from Barnaby');
    const artEl=document.createElement('div');artEl.className='barnaby-welcome-art';
    const img=document.createElement('img');img.src=art.presenting;img.alt='Barnaby the Owl, BasePay’s learning mascot';img.loading='eager';img.decoding='async';artEl.appendChild(img);
    const copy=document.createElement('div');copy.className='barnaby-welcome-copy';
    const kicker=document.createElement('span');kicker.className='barnaby-welcome-kicker';kicker.textContent='Your BasePay guide';
    const title=document.createElement('h2');title.textContent='Hello, I’m Barnaby.';
    const p=document.createElement('p');p.textContent='I’ll be popping up to help you understand money concepts, explore the simulations and learn from the decisions you make. Start anywhere — we’ll work through it together.';
    const action=document.createElement('div');action.className='barnaby-welcome-action';
    const button=document.createElement('button');button.type='button';button.className='btn ghost sm';button.textContent='Ask me a question';button.addEventListener('click',()=>askBarnaby('Give me a quick introduction to BasePay and suggest a good place to start.'));
    action.appendChild(button);copy.append(kicker,title,p,action);welcome.append(artEl,copy);
    const heading=panel.querySelector('.page-heading');
    if(heading)heading.insertAdjacentElement('afterend',welcome);else panel.insertBefore(welcome,panel.firstChild);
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
      if(panel.id==='tab-home')addWelcome(panel);
      else addTip(panel);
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