/* Barnaby — one approved mascot asset used consistently across BasePay */
(() => {
  const owl = '<img src="/assets/barnaby.webp" alt="Barnaby the Owl, wearing round spectacles and a cream waistcoat" loading="lazy" decoding="async">';
  const tips = {
    'tab-learn': ['Take one idea at a time. Try the example, then explain the decision in your own words.', 'Learning tip'],
    'tab-missions': ['Small, consistent decisions are how you build confidence. Complete a mission and review what changed.', 'Mission tip'],
    'tab-bank': ['Compare access, interest and protection before choosing where simulated savings belong.', 'Savings tip'],
    'tab-invest': ['Before looking at returns, ask what could make an investment fall and how long you can leave the money invested.', 'Investing tip'],
    'tab-property': ['A deposit is only one part of buying a home. Remember to account for fees and ongoing costs too.', 'Property tip'],
    'tab-credit': ['Borrowing has a cost. Check the interest rate, total repayment and whether the payment fits the budget.', 'Credit tip'],
    'tab-tools': ['A useful budget is realistic. Include regular bills, irregular costs and a little room for surprises.', 'Budgeting tip'],
    'tab-news': ['A headline is not the whole story. Look for what changed, why it matters and what remains uncertain.', 'Market-reading tip'],
    'tab-awards': ['Progress is built through practice. Look back at the decisions that helped you earn each achievement.', 'Progress tip']
  };
  const css = `
    .barnaby-intro{display:flex;align-items:center;gap:12px;margin:18px 0 0;padding:12px 14px;border:1px solid var(--border);border-radius:14px;background:var(--surface);max-width:540px}
    .barnaby-intro-art{width:76px;flex:0 0 76px;align-self:flex-end;margin:-8px 0 -12px -5px}
    .barnaby-intro-art img,.barnaby-tip-art img,.barnaby-home-art img{display:block;width:100%;height:auto;object-fit:contain}
    .barnaby-intro-copy{min-width:0}.barnaby-eyebrow{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);font-weight:700;margin-bottom:3px}
    .barnaby-intro-copy p{font-size:12px;color:var(--text-dim);line-height:1.5;margin:0}
    .barnaby-intro-copy strong{display:block;color:var(--text);font-size:13px;margin-bottom:2px}
    .barnaby-tip{display:flex;align-items:center;gap:11px;padding:11px 13px;margin:0 0 14px;border:1px solid var(--border-soft);border-left:3px solid var(--accent);border-radius:11px;background:var(--surface)}
    .barnaby-tip-art{width:52px;flex:0 0 52px}.barnaby-tip-copy{font-size:12px;color:var(--text-dim);line-height:1.5}.barnaby-tip-copy strong{display:block;color:var(--text);font-size:11px;text-transform:uppercase;letter-spacing:.06em;margin-bottom:2px}
    .barnaby-home{display:flex;align-items:center;gap:14px;margin:14px 0 18px;padding:14px 16px;border:1px solid var(--border);border-radius:14px;background:var(--bg-elevated)}
    .barnaby-home-art{width:96px;flex:0 0 96px}.barnaby-home-copy{font-size:12px;color:var(--text-dim);line-height:1.55}.barnaby-home-copy strong{display:block;color:var(--text);font-size:14px;margin-bottom:3px}
    @media(max-width:480px){.barnaby-intro{gap:8px;padding:10px}.barnaby-intro-art{width:62px;flex-basis:62px}.barnaby-home{gap:9px;padding:12px}.barnaby-home-art{width:76px;flex-basis:76px}}
  `;
  function addStyle(){if(document.getElementById('barnaby-styles'))return;const style=document.createElement('style');style.id='barnaby-styles';style.textContent=css;document.head.appendChild(style)}
  function addLanding(){
    const copy=document.querySelector('.landing-copy');
    if(!copy||copy.querySelector('.barnaby-intro'))return;
    const el=document.createElement('aside');el.className='barnaby-intro';el.setAttribute('aria-label','Meet Barnaby, your BasePay learning companion');
    el.innerHTML='<div class="barnaby-intro-art">'+owl+'</div><div class="barnaby-intro-copy"><div class="barnaby-eyebrow">Meet your learning companion</div><strong>Barnaby the Owl</strong><p>Here to make money concepts clearer as you practise. Start exploring and he will share useful pointers along the way.</p></div>';
    copy.appendChild(el);
  }
  function addHome(){
    const home=document.getElementById('tab-home');if(!home||home.querySelector('.barnaby-home'))return;
    const anchor=home.querySelector('.home-start')||home.firstElementChild;if(!anchor)return;
    const el=document.createElement('aside');el.className='barnaby-home';el.setAttribute('aria-label','Barnaby’s home dashboard guidance');
    el.innerHTML='<div class="barnaby-home-art">'+owl+'</div><div class="barnaby-home-copy"><strong>Barnaby’s note</strong>There is no single perfect route through money. Build your understanding one decision at a time, and use the tools to test what you learn.</div>';
    anchor.insertAdjacentElement('afterend',el);
  }
  function addTabTip(panel){
    if(!panel||panel.querySelector('.barnaby-tip'))return;
    const tip=tips[panel.id];if(!tip)return;
    const el=document.createElement('aside');el.className='barnaby-tip';el.setAttribute('aria-label','Barnaby guidance');
    el.innerHTML='<div class="barnaby-tip-art">'+owl+'</div><div class="barnaby-tip-copy"><strong>'+tip[1]+' · Barnaby</strong>'+tip[0]+'</div>';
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