/* Penny — BasePay's consistent brand mascot and learning guide. */
(() => {
  'use strict';
  const art = {
    presenting: '/assets/penny.webp',
    analysing: '/assets/penny-analysing.webp',
    encouraging: '/assets/penny-encouraging.webp',
    curious: '/assets/penny-curious.webp'
  };
  const lessons = {
    'tab-home': {pose:'curious', title:'Your money guide is here', text:'I’m Penny. Explore BasePay at your own pace, learn how everyday money decisions work and ask questions whenever you need a hand.'},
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
    .penny-tip-art img,.penny-lesson-guide img,.penny-chat-intro img,.penny-home-intro img{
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
    .penny-tip-kicker{display:block;margin-bottom:4px;color:var(--accent);font-size:10px;font-weight:700;letter-spacing:.07em;text-transform:uppercase}
    .penny-tip-copy strong{display:block;color:var(--text);font-size:13px;line-height:1.4;margin-bottom:4px}
    .penny-tip-copy p{margin:0}
    .penny-tip-actions{margin-top:8px}
    .penny-tip-actions button{font-size:11px;padding:6px 10px;min-height:30px}
    .penny-lesson-guide{display:grid;grid-template-columns:76px minmax(0,1fr);align-items:center;gap:12px;padding:10px 12px;margin:14px 0;border:1px solid var(--border-soft);border-radius:12px;background:var(--surface);overflow:visible}
    .penny-lesson-guide img{width:76px;height:auto;max-height:none}
    .penny-lesson-guide strong{display:block;font-size:11px;color:var(--text);margin-bottom:3px}
    .penny-lesson-guide p{font-size:11px;line-height:1.55;color:var(--text-dim);margin:0}
    .penny-landing-card{display:flex;align-items:center;gap:16px;max-width:680px;margin:0 auto 30px;padding:14px 20px;border:1px solid var(--border-soft);border-radius:14px;background:var(--surface)}
    .penny-landing-card img{width:82px;height:auto;flex:0 0 82px}
    .penny-landing-card strong{display:block;color:var(--text);font-size:14px;margin-bottom:3px}
    .penny-landing-card p{margin:0;color:var(--text-dim);font-size:12px;line-height:1.55}
    @media(max-width:520px){
      .penny-tip{grid-template-columns:78px minmax(0,1fr);gap:9px;padding:10px}
      .penny-tip-art{width:78px;min-height:88px}
      .penny-lesson-guide{grid-template-columns:64px minmax(0,1fr);gap:9px}
      .penny-lesson-guide img{width:64px}
      .penny-landing-card{margin:0 20px 24px;padding:12px;gap:10px}
      .penny-landing-card img{width:66px;flex-basis:66px}
    }`;

  function addStyle(){
    if(document.getElementById('penny-styles'))return;
    const style=document.createElement('style');style.id='penny-styles';style.textContent=css;document.head.appendChild(style);
  }
  function askPenny(question){
    if(typeof window.openPennyWithQuestion==='function')window.openPennyWithQuestion(question);
    else if(typeof window.switchTab==='function')window.switchTab('penny');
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
    const actions=document.createElement('div');actions.className='penny-tip-actions';
    const ask=document.createElement('button');ask.type='button';ask.className='btn ghost sm';ask.textContent='Ask Penny about this';ask.addEventListener('click',()=>askPenny(tip.title+' '+tip.text+' Explain this in the context of the BasePay simulator.'));
    actions.appendChild(ask);copy.append(kicker,title,p,actions);card.append(artEl,copy);
    const heading=panel.querySelector('.page-heading');
    if(heading)heading.insertAdjacentElement('afterend',card);else panel.insertBefore(card,panel.firstChild);
  }
  function refresh(){
    document.querySelectorAll('.tabpanel.active').forEach(panel=>{
      addTip(panel);
    });
  }
  function init(){
    addStyle();refresh();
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
