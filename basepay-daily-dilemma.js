/* BasePay Daily Dilemma — shared daily decision, guest-first, no public rankings.
   Aggregate voting requires the companion Supabase migration. Without it, the feature
   remains playable locally and clearly labels the split as unavailable. */
(() => {
  'use strict';
  const dilemmas = [
    {q:'You get £200 birthday money. Save it or upgrade your phone?',a:'Save',b:'Upgrade',penny:'Future you has entered the chat.'},
    {q:'Trainers drop today. Buy now, pay later — or wait until payday?',a:'Buy now, pay later',b:'Wait',penny:'The trainers will still exist. So will the bill.'},
    {q:'Your mate swears a crypto coin will double by Friday. £20 in?',a:'Put £20 in',b:'Pass',penny:'A tip is not a plan.'},
    {q:'Extra Saturday shift or revision before mocks?',a:'Take the shift',b:'Revise',penny:'Time is the first budget.'},
    {q:'£50 Christmas money: driving lessons fund or January sales?',a:'Driving lessons',b:'January sales',penny:'January you is watching.'},
    {q:'Group chat wants a £35 meal. You have £40 for the week.',a:'Go',b:'Suggest somewhere cheaper',penny:'Saying the plan out loud is a money skill.'},
    {q:'Your first payslip is £86 less than expected. What next?',a:'Check deductions',b:'Assume it is right',penny:'Payslips reward the nosy.'},
    {q:'£15 game skin today or £15 towards concert tickets?',a:'Game skin',b:'Concert tickets',penny:'One lasts a match. One lasts a memory.'},
    {q:'Your savings hit £100. Keep going or celebrate with £20?',a:'Keep saving',b:'Celebrate with £20',penny:'Milestones can have cake. Small cake.'},
    {q:'Student finance lands. Big night out or spread it across term?',a:'Big night out',b:'Spread it across term',penny:'Week nine sends its regards.'},
    {q:'Your phone screen cracks. Repair for £90 or replace on contract?',a:'Repair',b:'Replace on contract',penny:'Monthly payments love a cracked screen.'},
    {q:'Everyone is buying festival tickets. Emergency fund or FOMO?',a:'Build the fund',b:'Buy the ticket',penny:'FOMO is expensive. So is missing out.'},
    {q:'You receive an unexpected £100. What is your first move?',a:'Check upcoming costs',b:'Spend it straight away',penny:'A pause is a money move.'},
    {q:'A subscription you barely use renews tomorrow. What do you do?',a:'Cancel or review it',b:'Leave it running',penny:'Small payments still count.'}
  ];
  const dayKey = () => {
    const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
    const get=type=>parts.find(part=>part.type===type)?.value;
    const year=Number(get('year')),month=Number(get('month')),day=Number(get('day')),hour=Number(get('hour'));
    const date=new Date(Date.UTC(year,month-1,day));
    if(hour<7)date.setUTCDate(date.getUTCDate()-1);
    return date.toISOString().slice(0,10);
  };
  const dayIndex = key => Math.floor(Date.parse(key+'T00:00:00Z')/86400000);
  const requestedDate=new URLSearchParams(location.search).get('dilemma');
  const dateCandidate=/^\d{4}-\d{2}-\d{2}$/.test(requestedDate||'')?new Date(requestedDate+'T00:00:00Z'):null;
  const activeDate=dayKey();
  const validRequestedDate=dateCandidate && !Number.isNaN(dateCandidate.getTime()) && dateCandidate.toISOString().slice(0,10)===requestedDate;
  // Shared links may open today's or an archived dilemma, but can never redefine today.
  const today=validRequestedDate && requestedDate<=activeDate ? requestedDate : activeDate;
  const isCurrentDilemma=today===activeDate;
  const item = dilemmas[((dayIndex(today)%dilemmas.length)+dilemmas.length)%dilemmas.length];
  const pickedByFriend=new URLSearchParams(location.search).get('picked');
  const previousDilemma=new Date(Date.parse(today+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  const yesterday=new Date(Date.parse(activeDate+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  const deepLink = () => location.origin + location.pathname + '?dilemma=' + today + (voteState?.choice!==undefined?'&picked='+voteState.choice:'');
  let client = null;
  let voteState = null;
  let viewTracked=false;
  function getClient(){
    if(client) return client;
    const lib=window.supabase;
    if(!lib?.createClient || !window.BASEPAY_SUPABASE_URL || !window.BASEPAY_SUPABASE_PUBLISHABLE_KEY) return null;
    client=lib.createClient(window.BASEPAY_SUPABASE_URL,window.BASEPAY_SUPABASE_PUBLISHABLE_KEY,{
      auth:{storageKey:'basepay-dilemma-auth:v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}
    });
    return client;
  }
  async function voterId(db){
    const {data:{session},error:sessionError}=await db.auth.getSession();
    if(sessionError) throw sessionError;
    if(session?.user?.is_anonymous) return session.user.id;
    const {data,error}=await db.auth.signInAnonymously();
    if(error) throw error;
    return data.user?.is_anonymous ? data.user.id : null;
  }
  function resultsMarkup(){
    const counts=voteState?.counts;
    const total=counts?counts[0]+counts[1]:0;
    if(voteState?.resultsUnavailable) return `<p class="faint">The shared results haven't loaded yet. Your choice remains on this device. Try again shortly.</p><button class="btn ghost" type="button" id="bp-dilemma-retry">Retry results</button>`;
    if(total<30) return !isCurrentDilemma
      ? `<p class="faint">Fewer than 30 votes were recorded, so percentages are hidden rather than overstate a small sample.</p>`
      : `<p class="faint">Early votes are coming in — you're one of the first. Challenge a friend to grow the split.</p>`;
    const split=counts.map(n=>Math.round(n/total*100));
    return `<p class="faint">Community split · ${total.toLocaleString('en-GB')} votes</p>
      <div class="bp-split-row"><span>${item.a}</span><strong>${split[0]}%</strong></div><div class="bp-split"><i style="width:${split[0]}%"></i></div>
      <div class="bp-split-row"><span>${item.b}</span><strong>${split[1]}%</strong></div><div class="bp-split"><i style="width:${split[1]}%"></i></div>`;
  }
  function cardMarkup(){
    const selected=voteState?.choice;
    const hasChoice=selected===0||selected===1;
    const readOnly=!isCurrentDilemma;
    const dateText=readOnly?(today===yesterday?'Yesterday on BasePay':'Dilemma archive'):'Today on BasePay';
    const resultView=readOnly||hasChoice;
    return `<section class="card bp-dilemma" id="bp-daily-dilemma" aria-labelledby="bp-dilemma-title">
      <div class="card-row"><span class="section-kicker">${dateText}</span><span class="badge cyan">${today}</span></div>
      <h3 id="bp-dilemma-title" style="font-size:18px;margin:9px 0 7px;">The Daily Dilemma</h3>
      <p class="muted" style="font-size:13px;line-height:1.55;">${item.q}</p>${isCurrentDilemma&&pickedByFriend!==null&&[0,1].includes(Number(pickedByFriend))?`<p class="faint">Your friend picked ${Number(pickedByFriend)===0?item.a:item.b} — your turn.</p>`:""}
      ${!resultView?`<div class="bp-dilemma-choices"><button class="btn" type="button" data-choice="0">${item.a}</button><button class="btn" type="button" data-choice="1">${item.b}</button></div>`:`
        <div class="bp-dilemma-result" role="status">
          ${hasChoice?`<div class="card-row"><strong>You picked ${selected===0?item.a:item.b}</strong><span class="badge ${voteState?.synced===true?'green':'amber'}">${voteState?.synced===true?'Vote counted':'Saved on this device'}</span></div>`:''}
          ${readOnly?'<p class="faint">Voting has closed for this dilemma.</p>':''}
          ${resultsMarkup()}
          ${hasChoice?`<p style="font-size:12px;margin:10px 0 0;">Penny: “${item.penny}”</p>
          <div class="btn-row" style="margin-top:12px;"><button class="btn primary" type="button" id="bp-dilemma-share">Share your pick</button><button class="btn ghost" type="button" id="bp-dilemma-copy">Copy link</button></div>`:''}
        </div>`}
      <p class="faint" style="font-size:10px;margin:12px 0 0;">${readOnly?'This archived dilemma is read-only.':'Tomorrow’s dilemma drops at 7am. No right-answer shaming. This is a discussion prompt, not a test. Your choice is saved on this browser.'}</p>
    <p class="faint" style="font-size:10px;margin:6px 2px 0;"><a href="?dilemma=${readOnly?activeDate:yesterday}">${readOnly?'Play today’s dilemma':'Yesterday’s dilemma'}</a></p></section>`;
  }
  async function loadResults(){
    const db=getClient();
    if(!db) throw new Error('Shared results are unavailable.');
    const {data,error}=await db.rpc('basepay_dilemma_results',{p_dilemma_date:today});
    if(error||!data) throw error||new Error('No shared results returned.');
    voteState=voteState||{choice:undefined,counts:null};
    voteState.counts=[Number(data.save_votes)||0,Number(data.other_votes)||0];
    voteState.resultsUnavailable=false;
  }
  async function loadVote(){
    try{
      const saved=JSON.parse(localStorage.getItem('basepay-dilemma-'+today)||'null');
      voteState={choice:saved&&[0,1].includes(saved.choice)?saved.choice:undefined,synced:saved?.synced===true,counts:null,resultsUnavailable:false};
    }catch(_){voteState={choice:undefined,counts:null,resultsUnavailable:false};}
    if(isCurrentDilemma&&voteState.choice===undefined)return;
    try{
      if(isCurrentDilemma&&voteState.choice!==undefined&&!voteState.synced) await submitVote();
      else await loadResults();
    }catch(_){voteState.resultsUnavailable=true;}
  }
  async function submitVote(){
    const db=getClient();
    if(!db) throw new Error('Guest voting is unavailable right now.');
    const id=await voterId(db);
    if(!id) throw new Error('A guest session could not be created.');
    const {data,error}=await db.rpc('basepay_dilemma_vote',{p_dilemma_date:today,p_choice:voteState.choice,p_voter_id:id});
    if(error||!data) throw error||new Error('The vote was not confirmed.');
    voteState.counts=[Number(data.save_votes)||0,Number(data.other_votes)||0];
    voteState.synced=true;
    voteState.resultsUnavailable=false;
    try{localStorage.setItem('basepay-dilemma-'+today,JSON.stringify({choice:voteState.choice,synced:true}));}catch(_){}
  }
  async function vote(choice){
    if(!isCurrentDilemma||![0,1].includes(choice)||voteState?.choice!==undefined)return;
    voteState={choice,synced:false,counts:null,resultsUnavailable:false};
    try{localStorage.setItem('basepay-dilemma-'+today,JSON.stringify({choice,synced:false}));}catch(_){}
    window.basepayTrack?.('dilemma_vote',{dilemma_date:today,choice:choice===0?'first':'second'});
    try{await submitVote();}catch(_){voteState.resultsUnavailable=true;}
    render();
  }
  async function retryResults(){
    try{
      if(isCurrentDilemma&&voteState?.choice!==undefined) await submitVote();
      else await loadResults();
    }catch(_){voteState=voteState||{choice:undefined,counts:null};voteState.resultsUnavailable=true;}
    render();
  }
  async function share(){
    const url=deepLink(),text='I picked '+(voteState?.choice===0?item.a:item.b)+" on BasePay's Daily Dilemma: "+item.q;
    window.basepayTrack?.('dilemma_share',{dilemma_date:today});
    const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
    const ctx=canvas.getContext('2d');
    if(ctx){
      ctx.fillStyle='#101820';ctx.fillRect(0,0,1080,1350);
      ctx.fillStyle='#8ed9b5';ctx.font='600 34px Arial';ctx.fillText('BASEPAY  ·  DAILY DILEMMA',76,112);
      ctx.fillStyle='#ffffff';ctx.font='700 66px Arial';ctx.fillText('I picked',76,270);
      ctx.font='700 82px Arial';ctx.fillText((voteState?.choice===0?item.a:item.b).slice(0,34),76,410);
      ctx.fillStyle='#b9c7d0';ctx.font='42px Arial';ctx.fillText(item.q.slice(0,70),76,650);
      if(voteState?.counts){const total=voteState.counts[0]+voteState.counts[1];if(total>=30){const pct=Math.round(voteState.counts[voteState.choice]/total*100);ctx.fillStyle='#8ed9b5';ctx.font='600 42px Arial';ctx.fillText(pct+'% picked the same',76,1000);}else if(total>0){ctx.fillStyle='#d8e1e7';ctx.font='34px Arial';ctx.fillText(total+(total===1?' person has':' people have')+' voted so far',76,1000);}}
      ctx.fillStyle='#d8e1e7';ctx.font='34px Arial';ctx.fillText(item.penny.slice(0,65),76,1160);
      ctx.fillStyle='#8ed9b5';ctx.font='30px Arial';ctx.fillText('basepay.org.uk',76,1290);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(blob){
        const file=new File([blob],'basepay-daily-dilemma.png',{type:'image/png'});
        if(navigator.canShare?.({files:[file]})&&navigator.share){try{await navigator.share({title:'BasePay Daily Dilemma',text,url,files:[file]});window.toast?.('Dilemma shared.','success');return;}catch(e){if(e?.name==='AbortError')return;}}
        const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='basepay-daily-dilemma.png';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      }
    }
    try{await navigator.clipboard.writeText(text+' '+url);window.toast?.('Share card saved and link copied.','success');}catch(_){window.toast?.('Share card saved. Copy this link to share: '+url,'info');}
  }
  function bind(){
    document.querySelectorAll('#bp-daily-dilemma [data-choice]').forEach(b=>b.addEventListener('click',()=>vote(Number(b.dataset.choice))));
    document.getElementById('bp-dilemma-share')?.addEventListener('click',share);
    document.getElementById('bp-dilemma-copy')?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(deepLink());window.toast?.('Link copied.','success');}catch(_){window.toast?.('Share link: '+deepLink(),'info');}});
    document.getElementById('bp-dilemma-retry')?.addEventListener('click',retryResults);
  }
  function render(){
    const root=document.getElementById('bp-daily-dilemma');
    if(!viewTracked){viewTracked=true;window.basepayTrack?.('dilemma_view',{dilemma_date:today});}
    if(!root)return;
    const wrapper=document.createElement('div');wrapper.innerHTML=cardMarkup();
    root.replaceWith(wrapper.firstElementChild);
    bind();
  }
  const style=document.createElement('style');
  style.textContent='.bp-dilemma-choices{display:grid;grid-template-columns:1fr 1fr;gap:8px}.bp-dilemma-choices .btn{white-space:normal;min-height:46px}.bp-dilemma-result{padding:12px;border:1px solid var(--border-soft);border-radius:12px;background:var(--bg-elevated)}.bp-split-row{display:flex;justify-content:space-between;font-size:11px;margin-top:8px}.bp-split{height:7px;border-radius:99px;background:var(--surface-2);overflow:hidden}.bp-split i{display:block;height:100%;background:var(--green);border-radius:99px}@media(max-width:380px){.bp-dilemma-choices{grid-template-columns:1fr}}';
  document.head.appendChild(style);
  const oldRenderHome=window.renderHome;
  if(typeof oldRenderHome==='function'){
    window.renderHome=function(){oldRenderHome();const home=document.getElementById('tab-home');if(!home||home.querySelector('#bp-daily-dilemma'))return;const overview=home.querySelector('.money-overview');if(overview)overview.insertAdjacentHTML('afterend','<div id="bp-daily-dilemma"></div>');else home.insertAdjacentHTML('afterbegin','<div id="bp-daily-dilemma"></div>');loadVote().then(()=>{const host=document.getElementById('bp-daily-dilemma');if(host){if(!viewTracked){viewTracked=true;window.basepayTrack?.('dilemma_view',{dilemma_date:today});}host.innerHTML=cardMarkup();bind();}});};
  }
  window.BasePayDailyDilemma={getLink:deepLink};
  function openStandaloneDilemma(){
    const params=new URLSearchParams(location.search);
    if(!params.has('dilemma')||document.getElementById('bp-dilemma-standalone'))return;
    document.getElementById('landing')?.classList.add('hide');
    document.getElementById('app')?.classList.add('hide');
    const page=document.createElement('main');page.id='bp-dilemma-standalone';
    page.innerHTML='<header><a href="/" aria-label="BasePay home">BASEPAY</a><span>DAILY MONEY DILEMMA</span></header><section class="bp-dilemma-intro"><p class="section-kicker">A small decision. A useful conversation.</p><h1>What would you do?</h1><p>Vote as a guest. No account, real money or public ranking.</p></section><div id="bp-daily-dilemma"></div><p class="bp-dilemma-back"><a href="/">Explore the BasePay simulator</a></p>';
    const style=document.createElement('style');style.textContent='#bp-dilemma-standalone{max-width:760px;margin:0 auto;padding:24px 18px 48px;min-height:100vh;color:var(--text,#18231f)}#bp-dilemma-standalone header{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:8px 0 30px;border-bottom:1px solid var(--border,#dce3df);font-size:11px;letter-spacing:.12em}#bp-dilemma-standalone header a{font-weight:800;color:inherit;text-decoration:none}#bp-dilemma-standalone header span{color:var(--text-dim,#65716b)}.bp-dilemma-intro{padding:34px 0 14px}.bp-dilemma-intro h1{font-size:clamp(30px,7vw,48px);letter-spacing:-.04em;margin:8px 0}.bp-dilemma-intro p:last-child{color:var(--text-dim,#65716b)}.bp-dilemma-back{margin-top:20px;font-size:13px}#bp-dilemma-standalone .bp-dilemma{margin:0}';document.head.append(style);document.querySelector('.wrap')?.prepend(page);
    document.title='Daily Money Dilemma | BasePay';
    const description=document.querySelector('meta[name="description"]');if(description)description.content='Vote on a real-life money decision with BasePay. Free financial learning for ages 13–20, using simulated money.';
    window.basepayTrack?.('dilemma_link_open',{dilemma_date:today});
    loadVote().then(()=>{const host=document.getElementById('bp-daily-dilemma');if(host){host.outerHTML=cardMarkup();bind();}});
  }
  window.addEventListener('DOMContentLoaded',openStandaloneDilemma);
})();
