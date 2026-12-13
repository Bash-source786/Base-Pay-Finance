/* Barnaby — a contextual teaching mascot, not a repeated decorative image. */
(() => {
  'use strict';
  const art = {
    presenting: '/assets/barnaby.webp',
    analysing: '/assets/barnaby-focused.webp',
    encouraging: '/assets/barnaby-encouraging.webp',
    curious: '/assets/barnaby-curious.webp'
  };
  const lessons = {
    'tab-learn': {pose:'curious', title:'Learn it, then put it into practice', text:'Take one idea at a time. Try the scenario, notice what changes and explain the reason behind your choice.'},
    'tab-missions': {pose:'encouraging', title:'Treat each mission as practice', text:'There is more to learn from a decision than whether it was right or wrong. Look at the outcome, then try a different approach.'},
    'tab-bank': {pose:'presenting', title:'Compare the details, not just the headline rate', text:'Check access, fees, protection and the purpose of the account. The highest rate is not automatically the most suitable option.'},
    'tab-invest': {pose:'analysing', title:'Read the chart with risk in mind', text:'A rising line is not a promise. Consider volatility, diversification and how much the value could fall as well as rise.'},
    'tab-property': {pose:'presenting', title:'Look beyond the deposit', text:'A home purchase also brings mortgage payments, fees and ongoing costs. Explore the full commitment before progressing the simulation.'},
    'tab-credit': {pose:'curious', title:'Understand the full cost of borrowing', text:'Compare APR, the total amount repayable and the term. A lower monthly payment can cost more overall when repayment takes longer.'},
    'tab-tools': {pose:'presenting', title:'Build a budget that can survive real life', text:'Plan essentials first, then flexible spending and savings. Leave room for irregular costs so your plan is realistic.'}
  };
  const css = `
    .barnaby-tip{display:grid;grid-template-columns:112px minmax(0,1fr);align-items:center;gap:16px;padding:14px 18px;margin:0 0 18px;border:1px solid var(--border-soft);border-radius:14px;background:var(--surface);overflow:visible}
    .barnaby-tip-art{width:112px;height:126px;display:flex;align-items:flex-end;justify-content:center;overflow:visible}
    .barnaby-tip-art img{display:block;width:100%;height:100%;max-height:126px;object-fit:contain;object-position:center bottom;transform:none;filter:none}
    .barnaby-tip-copy{min-width:0;color:var(--text-dim);font-size:12px;line-height:1.6}
    .barnaby-tip-kicker{display:block;margin-bottom:4px;color:var(--accent);font-size:10px;font-weight:700;letter-spacing:.07em;text-transform:uppercase}
    .barnaby-tip-copy strong{display:block;color:var(--text);font-size:13px;line-height:1.4;margin-bottom:4px}
    .barnaby-tip-copy p{margin:0}
    .barnaby-tip-actions{margin-top:9px}
    .barnaby-tip-actions button{font-size:11px;padding:6px 10px;min-height:30px}
    @media(max-width:520px){.barnaby-tip{grid-template-columns:82px minmax(0,1fr);gap:10px;padding:11px 12px}.barnaby-tip-art{width:82px;height:104px}.barnaby-tip-art img{max-height:104px}.barnaby-tip-copy{font-size:11px}}
  `;
  function addStyle(){
    if(document.getElementById('barnaby-styles'))return;
    const style=document.createElement('style');style.id='barnaby-styles';style.textContent=css;document.head.appendChild(style);
  }
  function addTip(panel){
    if(!panel||panel.querySelector('.barnaby-tip'))return;
    const tip=lessons[panel.id];if(!tip)return;
    const card=document.createElement('aside');card.className='barnaby-tip';card.setAttribute('aria-label','A teaching note from Barnaby');
    const artEl=document.createElement('div');artEl.className='barnaby-tip-art';
    const img=document.createElement('img');img.src=art[tip.pose];img.alt='Barnaby the Owl '+({presenting:'presenting an idea',analysing:'studying a chart',encouraging:'celebrating progress',curious:'thinking through a question'}[tip.pose]||'helping you learn');img.loading='lazy';img.decoding='async';artEl.appendChild(img);
    const copy=document.createElement('div');copy.className='barnaby-tip-copy';
    const kicker=document.createElement('span');kicker.className='barnaby-tip-kicker';kicker.textContent='Barnaby · Learning guide';
    const title=document.createElement('strong');title.textContent=tip.title;
    const p=document.createElement('p');p.textContent=tip.text;
    const actions=document.createElement('div');actions.className='barnaby-tip-actions';
    const ask=document.createElement('button');ask.type='button';ask.className='btn ghost sm';ask.textContent='Ask Barnaby about this';ask.addEventListener('click',()=>window.openBarnabyWithQuestion?.(tip.title+' '+tip.text+' Explain this in the context of the BasePay simulation.'));
    actions.appendChild(ask);copy.append(kicker,title,p,actions);card.append(artEl,copy);
    const heading=panel.querySelector('.page-heading');
    if(heading)heading.insertAdjacentElement('afterend',card);else panel.insertBefore(card,panel.firstChild);
  }
  function refresh(){
    document.querySelectorAll('.tabpanel.active').forEach(addTip);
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
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();