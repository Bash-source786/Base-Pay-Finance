/* Barnaby — BasePay's learning companion */
(() => {
  const owl = `<svg viewBox="0 0 180 190" role="img" aria-label="Barnaby the owl wearing round spectacles and a cream waistcoat">
    <path d="M36 61 18 17 58 38Q90 18 122 38L162 17 144 63Q157 84 151 119 145 161 90 171 35 161 29 119 23 84 36 61Z" fill="#a9957b" stroke="#292b28" stroke-width="4" stroke-linejoin="round"/>
    <path d="M35 57 24 27 58 48Q90 29 122 48L156 27 145 62Q126 46 90 49 54 46 35 62Z" fill="#c9b99e" stroke="#292b28" stroke-width="3"/>
    <path d="M42 78Q47 54 69 59 82 63 88 83 94 62 111 59 135 55 139 80L131 117Q115 141 90 146 65 141 49 117Z" fill="#f0e9d9" stroke="#292b28" stroke-width="3"/>
    <ellipse cx="67" cy="82" rx="21" ry="22" fill="#f7f2e7" stroke="#292b28" stroke-width="3"/>
    <ellipse cx="113" cy="82" rx="21" ry="22" fill="#f7f2e7" stroke="#292b28" stroke-width="3"/>
    <circle cx="69" cy="82" r="11" fill="#333a34"/><circle cx="111" cy="82" r="11" fill="#333a34"/>
    <circle cx="72" cy="78" r="3.5" fill="#fff"/><circle cx="114" cy="78" r="3.5" fill="#fff"/>
    <path d="M87 91 93 91 90 101Z" fill="#b88742" stroke="#292b28" stroke-width="2"/>
    <g fill="none" stroke="#343a34" stroke-width="3"><circle cx="67" cy="82" r="23"/><circle cx="113" cy="82" r="23"/><path d="M90 80Q90 75 90 80M44 80 36 77M136 80 144 77"/></g>
    <path d="M54 121Q90 139 126 121L132 166Q90 181 48 166Z" fill="#f6f0e4" stroke="#292b28" stroke-width="3"/>
    <path d="M90 132V171M54 137Q90 148 126 137M52 151Q90 163 128 151" fill="none" stroke="#c8c1b2" stroke-width="2"/>
    <path d="M79 126 90 137 101 126" fill="#d8cfbd" stroke="#292b28" stroke-width="2"/>
    <circle cx="99" cy="147" r="3.5" fill="#3c765d"/><circle cx="99" cy="161" r="3.5" fill="#3c765d"/>
    <path d="M42 100Q20 109 17 143L37 151 53 126M138 100Q160 109 163 143L143 151 127 126" fill="#a9957b" stroke="#292b28" stroke-width="3" stroke-linejoin="round"/>
    <path d="M72 171 68 183M108 171 112 183M57 184H79M101 184H123" stroke="#292b28" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
  const tips = {
    'tab-home': ['A good money decision starts with knowing what is coming in and going out.', 'Your next step'],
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
    .barnaby-intro-art svg{display:block;width:100%;height:auto}
    .barnaby-intro-copy{min-width:0}.barnaby-eyebrow{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);font-weight:700;margin-bottom:3px}
    .barnaby-intro-copy p{font-size:12px;color:var(--text-dim);line-height:1.5;margin:0}
    .barnaby-intro-copy strong{display:block;color:var(--text);font-size:13px;margin-bottom:2px}
    .barnaby-tip{display:flex;align-items:center;gap:11px;padding:11px 13px;margin:0 0 14px;border:1px solid var(--border-soft);border-left:3px solid var(--accent);border-radius:11px;background:var(--surface)}
    .barnaby-tip-art{width:48px;flex:0 0 48px}.barnaby-tip-art svg{width:100%;height:auto;display:block}
    .barnaby-tip-copy{font-size:12px;color:var(--text-dim);line-height:1.5}.barnaby-tip-copy strong{display:block;color:var(--text);font-size:11px;text-transform:uppercase;letter-spacing:.06em;margin-bottom:2px}
    .barnaby-home{display:flex;align-items:center;gap:14px;margin:14px 0 18px;padding:14px 16px;border:1px solid var(--border);border-radius:14px;background:var(--bg-elevated)}
    .barnaby-home-art{width:96px;flex:0 0 96px}.barnaby-home-art svg{width:100%;height:auto;display:block}
    .barnaby-home-copy{font-size:12px;color:var(--text-dim);line-height:1.55}.barnaby-home-copy strong{display:block;color:var(--text);font-size:14px;margin-bottom:3px}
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