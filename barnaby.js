/* Barnaby — approved artwork only. Expressions are cropped from the supplied design sheet. */
(() => {
  'use strict';
  const art = {
    hero: '/assets/barnaby.webp',
    focused: '/assets/barnaby-focused.webp',
    encouraging: '/assets/barnaby-encouraging.webp',
    curious: '/assets/barnaby-curious.webp'
  };
  const lessons = {
    'tab-learn': {face:'curious', title:'Start with the idea, then test it', text:'A lesson is most useful when you apply it. After learning a concept, try the matching scenario and explain why your choice makes sense.', ask:'Help me understand the lesson I am working through in BasePay.'},
    'tab-missions': {face:'encouraging', title:'Learn from each decision', text:'A mission is practice, not a test. Notice what changed, what surprised you and what you would try differently next time.', ask:'Help me think through the BasePay mission I am doing.'},
    'tab-bank': {face:'focused', title:'Compare the whole account', text:'Look beyond the headline interest rate. Check access, fees, protection and whether the account is suitable for the purpose you have in mind.', ask:'Teach me how to compare the savings and account options in BasePay.'},
    'tab-invest': {face:'focused', title:'Risk and return belong together', text:'A higher possible return usually comes with more uncertainty. Think about diversification, time horizon and how much value could fall before you place a simulated trade.', ask:'Explain the investment or trading decision in the BasePay simulation.'},
    'tab-property': {face:'focused', title:'A deposit is only the beginning', text:'Buying a home also involves fees, mortgage payments and ongoing costs. Check the full monthly commitment, not just whether you can reach the deposit.', ask:'Walk me through the home-buying and mortgage simulation in BasePay.'},
    'tab-credit': {face:'focused', title:'Borrowing means repaying more than you receive', text:'Compare the APR, total amount repayable, term and monthly payment. A smaller monthly payment can still cost more over a longer term.', ask:'Explain the borrowing and credit choices in BasePay.'},
    'tab-tools': {face:'focused', title:'Give every pound a job', text:'Start with income, subtract essentials, then plan flexible spending and savings. Leave room for irregular costs so the budget is realistic.', ask:'Help me understand the budgeting tools in BasePay.'},
    'tab-news': {face:'curious', title:'Separate the headline from the evidence', text:'Ask what actually happened, what may have caused it and what is still uncertain. One market headline rarely tells the whole story.', ask:'Help me understand a financial news story and how it relates to BasePay.'},
    'tab-awards': {face:'encouraging', title:'Progress is built through practice', text:'Achievements are useful reminders of what you have explored. Look back at the decisions behind them and the ideas you can now explain.', ask:'Help me review what I have learnt in BasePay.'}
  };
  const css = `
    .barnaby-intro{display:flex;align-items:center;gap:12px;margin:20px 0 0;padding:0;max-width:500px;pointer-events:none;cursor:default}
    .barnaby-intro-art{width:70px;flex:0 0 70px;align-self:flex-end}
    .barnaby-intro-art img{display:block;width:100%;height:auto;object-fit:contain}
    .barnaby-intro-copy{min-width:0;color:var(--text-dim);font-size:12px;line-height:1.5}
    .barnaby-intro-copy strong{display:block;color:var(--text);font-size:13px;font-weight:650;margin-bottom:2px}
    .barnaby-intro-copy .barnaby-role{font-size:10px;letter-spacing:.055em;text-transform:uppercase;color:var(--accent);font-weight:650;margin-bottom:3px}
    .barnaby-tip{display:flex;align-items:center;gap:12px;padding:12px 14px;margin:0 0 15px;border:1px solid var(--border-soft);border-left:3px solid var(--accent);border-radius:12px;background:var(--surface)}
    .barnaby-tip-art{width:66px;flex:0 0 66px;align-self:center}
    .barnaby-tip-art img{display:block;width:100%;height:auto;object-fit:contain}
    .barnaby-tip-copy{min-width:0;flex:1;font-size:12px;color:var(--text-dim);line-height:1.55}
    .barnaby-tip-copy strong{display:block;color:var(--text);font-size:12px;margin-bottom:3px}
    .barnaby-tip-copy p{margin:0}
    .barnaby-tip-actions{margin-top:8px}
    .barnaby-tip-actions button{font-size:11px;padding:5px 9px;min-height:30px}
    .barnaby-home{display:flex;align-items:center;gap:14px;margin:14px 0 18px;padding:12px 14px;border:1px solid var(--border);border-radius:13px;background:var(--bg-elevated)}
    .barnaby-home-art{width:76px;flex:0 0 76px}
    .barnaby-home-art img{display:block;width:100%;height:auto;object-fit:contain}
    .barnaby-home-copy{font-size:12px;color:var(--text-dim);line-height:1.55}
    .barnaby-home-copy strong{display:block;color:var(--text);font-size:13px;margin-bottom:3px}
    @media(max-width:480px){.barnaby-intro{gap:8px}.barnaby-intro-art{width:58px;flex-basis:58px}.barnaby-home{gap:9px;padding:10px}.barnaby-home-art{width:64px;flex-basis:64px}.barnaby-tip{gap:8px;padding:10px}.barnaby-tip-art{width:54px;flex-basis:54px}}
  `;
  function addStyle(){
    if(document.getElementById('barnaby-styles'))return;
    const style=document.createElement('style');style.id='barnaby-styles';style.textContent=css;document.head.appendChild(style);
  }
  function image(src,alt){
    const img=document.createElement('img');img.src=src;img.alt=alt;img.loading='lazy';img.decoding='async';return img;
  }
  function addLanding(){
    const copy=document.querySelector('.landing-copy');
    if(!copy||copy.querySelector('.barnaby-intro'))return;
    const el=document.createElement('aside');el.className='barnaby-intro';el.setAttribute('aria-label','Barnaby, BasePay’s financial strategist and learning guide');
    const artEl=document.createElement('div');artEl.className='barnaby-intro-art';artEl.appendChild(image(art.hero,'Barnaby the Owl, holding a learning tablet'));
    const textEl=document.createElement('div');textEl.className='barnaby-intro-copy';
    const role=document.createElement('div');role.className='barnaby-role';role.textContent='BasePay learning guide';
    const name=document.createElement('strong');name.textContent='Barnaby the Owl';
    const desc=document.createElement('span');desc.textContent='A steady guide to the money ideas you can explore and practise in BasePay.';
    textEl.append(role,name,desc);el.append(artEl,textEl);copy.appendChild(el);
  }
  function addHome(){
    const home=document.getElementById('tab-home');if(!home||home.querySelector('.barnaby-home'))return;
    const anchor=home.querySelector('.home-start')||home.firstElementChild;if(!anchor)return;
    const el=document.createElement('aside');el.className='barnaby-home';el.setAttribute('aria-label','Barnaby’s learning note');
    const artEl=document.createElement('div');artEl.className='barnaby-home-art';artEl.appendChild(image(art.encouraging,'Barnaby looking pleased'));
    const copy=document.createElement('div');copy.className='barnaby-home-copy';
    const title=document.createElement('strong');title.textContent='A note from Barnaby';
    const p=document.createElement('span');p.textContent='There is no single perfect route through money. Build your understanding one decision at a time, and use the simulator to see what changes.';
    copy.append(title,p);el.append(artEl,copy);anchor.insertAdjacentElement('afterend',el);
  }
  function addTabTip(panel){
    if(!panel||panel.querySelector('.barnaby-tip'))return;
    const tip=lessons[panel.id];if(!tip)return;
    const el=document.createElement('aside');el.className='barnaby-tip';el.setAttribute('aria-label','Barnaby teaches: '+tip.title);
    const artEl=document.createElement('div');artEl.className='barnaby-tip-art';
    artEl.appendChild(image(art[tip.face],tip.face==='focused'?'Barnaby analysing':'Barnaby learning'));
    const copy=document.createElement('div');copy.className='barnaby-tip-copy';
    const title=document.createElement('strong');title.textContent='Barnaby explains · '+tip.title;
    const p=document.createElement('p');p.textContent=tip.text;
    const actions=document.createElement('div');actions.className='barnaby-tip-actions';
    const ask=document.createElement('button');ask.type='button';ask.className='btn ghost sm';ask.textContent='Ask Barnaby about this';
    ask.addEventListener('click',()=>window.openBarnabyWithQuestion?.(tip.ask));
    actions.appendChild(ask);copy.append(title,p,actions);el.append(artEl,copy);
    const heading=panel.querySelector('.page-heading');
    if(heading)heading.insertAdjacentElement('afterend',el);else panel.insertBefore(el,panel.firstChild);
  }
  function refresh(){
    addLanding();addHome();
    document.querySelectorAll('.tabpanel.active').forEach(addTabTip);
  }
  function init(){
    addStyle();refresh();
    const root=document.getElementById('app-main')||document.body;
    new MutationObserver(()=>{if(!window.__barnabyRefreshQueued){window.__barnabyRefreshQueued=true;requestAnimationFrame(()=>{window.__barnabyRefreshQueued=false;refresh()})}}).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
    const landing=document.getElementById('landing-main');
    if(landing)new MutationObserver(refresh).observe(landing,{subtree:true,childList:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();