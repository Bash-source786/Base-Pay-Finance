/* BasePay Daily Dilemma — shared daily decision, guest-first, no public rankings. */
import { getActiveBasePayDilemmaDate, normalizeBasePayDilemmaDate, getBasePayDilemmaForDate } from './basepay-dilemma-data.mjs';
(() => {
  'use strict';
  const requestedDate=new URLSearchParams(location.search).get('dilemma');
  const activeDate=getActiveBasePayDilemmaDate();
  const today=normalizeBasePayDilemmaDate(requestedDate,activeDate);
  const isCurrentDilemma=today===activeDate;
  const item=getBasePayDilemmaForDate(today);
  const pickedByFriend=new URLSearchParams(location.search).get('picked');
  const yesterday=new Date(Date.parse(activeDate+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  const deepLink = () => location.origin + location.pathname + '?dilemma=' + today + (voteState?.choice!==undefined?'&picked='+voteState.choice:'');
  let client = null;
  let voteState = null;
  let voteInProgress=false;
  let retryInProgress=false;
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
    if(voteState?.resultsUnavailable) return `<p class="faint">${voteState?.choice===0||voteState?.choice===1?'Your choice is saved on this browser. ':''}The shared results haven't loaded yet. Try again shortly.</p><button class="btn ghost" type="button" id="bp-dilemma-retry" ${voteState?.submitting||voteState?.retrying?'disabled':''}>Retry results</button>`;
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
    const reset=voteState?.reset===true;
    const dateText=readOnly?(today===yesterday?'Yesterday on BasePay':'Dilemma archive'):'Today on BasePay';
    const resultView=readOnly||hasChoice||reset;
    return `<section class="card bp-dilemma" aria-labelledby="bp-dilemma-title">
      <div class="card-row"><span class="section-kicker">${dateText}</span><span class="badge cyan">${today}</span></div>
      <h3 id="bp-dilemma-title" tabindex="-1" style="font-size:18px;margin:9px 0 7px;">The Daily Dilemma</h3>
      <p class="muted" style="font-size:13px;line-height:1.55;">${item.q}</p>${isCurrentDilemma&&pickedByFriend!==null&&[0,1].includes(Number(pickedByFriend))?`<p class="faint">Your friend picked ${Number(pickedByFriend)===0?item.a:item.b} — your turn.</p>`:""}
      ${!resultView?`<div class="bp-dilemma-choices"><button class="btn" type="button" data-choice="0">${item.a}</button><button class="btn" type="button" data-choice="1">${item.b}</button></div>`:`
        <div class="bp-dilemma-result" role="status">
          ${hasChoice?`<div class="card-row"><strong>You picked ${selected===0?item.a:item.b}</strong><span class="badge ${voteState?.synced===true?'green':'amber'}">${voteState?.synced===true?'Vote counted':'Saved on this device'}</span></div>`:''}
          ${readOnly?'<p class="faint">Voting has closed for this dilemma.</p>':''}${reset?'<p class="faint">Today's vote is removed from the shared split and locked for this browser until tomorrow.</p>':''}
          ${resultsMarkup()}
          ${hasChoice?`<p style="font-size:12px;margin:10px 0 0;">Penny: “${item.penny}”</p>
          <div class="btn-row" style="margin-top:12px;"><button class="btn primary" type="button" id="bp-dilemma-share">Share your pick</button><button class="btn ghost" type="button" id="bp-dilemma-copy">Copy link</button></div>`:''}
        </div>`}
      <p class="faint" style="font-size:10px;margin:12px 0 0;">${readOnly?'This archived dilemma is read-only.':reset?'Your vote was cleared by Reset. You can vote again tomorrow.':'One vote per browser each day. Tomorrow’s dilemma drops at 7am. No right-answer shaming. This is a discussion prompt, not a test. Your choice is saved on this browser. When you are online, your choice and the dilemma date are sent to BasePay’s Supabase service to calculate the overall split; your email and bank details are not included.'}</p>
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
      voteState={choice:saved&&[0,1].includes(saved.choice)?saved.choice:undefined,synced:saved?.synced===true,reset:saved?.reset===true,voterId:saved?.voterId,counts:null,resultsUnavailable:true};
    }catch(_){voteState={choice:undefined,counts:null,resultsUnavailable:true};}
    if(isCurrentDilemma&&voteState.choice===undefined&&!voteState.reset){
      const db=getClient();
      if(db){
        try{
          const {data:sessionData}=await db.auth.getSession();
          if(voteInProgress)return;
          const session=sessionData?.session;
          const id=session?.user?.is_anonymous?session.user.id:null;
          if(id){
            const {data,error}=await db.from('basepay_dilemma_votes').select('choice').eq('dilemma_date',today).eq('voter_id',id).maybeSingle();
            if(error)throw error;
            if(data&&[0,1].includes(Number(data.choice))){
              voteState={choice:Number(data.choice),synced:true,reset:false,voterId:id,counts:null,resultsUnavailable:false};
              try{localStorage.setItem('basepay-dilemma-'+today,JSON.stringify({choice:voteState.choice,synced:true,voterId:id}));}catch(_){}
            }
          }
        }catch(_){}
      }
      if(voteState.choice===undefined)return;
    }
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
    const requestedChoice=voteState.choice;
    const {data:existing,error:existingError}=await db.from('basepay_dilemma_votes').select('choice').eq('dilemma_date',today).eq('voter_id',id).maybeSingle();
    if(existingError)throw existingError;
    if(existing&&[0,1].includes(Number(existing.choice))){
      voteState.choice=Number(existing.choice);
      voteState.voterId=id;
      voteState.synced=true;
      voteState.resultsUnavailable=false;
      try{localStorage.setItem('basepay-dilemma-'+today,JSON.stringify({choice:voteState.choice,synced:true,voterId:id}));}catch(_){}
      if(voteState.choice!==requestedChoice)window.toast?.('You already voted today. Your saved choice is unchanged.','info');
      await loadResults();
      return;
    }
    const {data,error}=await db.rpc('basepay_dilemma_vote',{p_dilemma_date:today,p_choice:requestedChoice,p_voter_id:id});
    if(error||!data) throw error||new Error('The vote was not confirmed.');
    voteState.counts=[Number(data.save_votes)||0,Number(data.other_votes)||0];
    voteState.synced=true;
    voteState.voterId=id;
    voteState.resultsUnavailable=false;
    try{localStorage.setItem('basepay-dilemma-'+today,JSON.stringify({choice:requestedChoice,synced:true,voterId:id}));}catch(_){}
  }
  async function vote(choice){
    if(voteInProgress||retryInProgress||!isCurrentDilemma||voteState?.reset||![0,1].includes(choice)||voteState?.choice!==undefined)return;
    voteInProgress=true;
    voteState={choice,synced:false,reset:false,counts:null,resultsUnavailable:true,submitting:true};
    try{localStorage.setItem('basepay-dilemma-'+today,JSON.stringify({choice,synced:false}));}catch(_){}
    window.basepayTrack?.('dilemma_vote',{dilemma_date:today,choice:choice===0?'first':'second'});
    render();
    try{await submitVote();}catch(_){voteState.resultsUnavailable=true;}
    finally{voteInProgress=false;voteState.submitting=false;render();}
  }
  async function retryResults(){
    if(retryInProgress||voteInProgress)return;
    retryInProgress=true;
    voteState=voteState||{choice:undefined,counts:null,resultsUnavailable:true};
    voteState.retrying=true;
    voteState.resultsUnavailable=true;
    render();
    try{
      if(isCurrentDilemma&&voteState?.choice!==undefined&&!voteState?.reset) await submitVote();
      else await loadResults();
    }catch(_){voteState.resultsUnavailable=true;}
    finally{retryInProgress=false;voteState.retrying=false;render();}
  }
  async function resetTodayVote(){
    const resetDate=getActiveBasePayDilemmaDate();
    let saved=null;
    try{saved=JSON.parse(localStorage.getItem('basepay-dilemma-'+resetDate)||'null');}catch(_){}
    const db=getClient();
    if(db){
      let id=null;
      try{id=await voterId(db);}catch(error){if(saved?.choice!==undefined||saved?.synced)throw new Error('Connect to the internet to clear your shared vote before resetting.');}
      if(id){
        if(saved?.voterId&&saved.voterId!==id)throw new Error('Your guest session changed. Reload BasePay before resetting so the correct vote can be cleared.');
        const {error:lockError}=await db.from('basepay_dilemma_vote_locks').insert({dilemma_date:resetDate,voter_id:id});
        if(lockError&&lockError.code!=='23505')throw lockError;
        const {error:deleteError}=await db.from('basepay_dilemma_votes').delete().eq('dilemma_date',resetDate).eq('voter_id',id);
        if(deleteError)throw deleteError;
      }else if(saved?.choice!==undefined||saved?.synced)throw new Error('Your shared vote could not be cleared. Connect and try again.');
    }else if(saved?.choice!==undefined||saved?.synced)throw new Error('Your shared vote could not be cleared while offline. Connect and try again.');
    try{localStorage.setItem('basepay-dilemma-'+resetDate,JSON.stringify({reset:true}));}
    catch(_){throw new Error('Your browser could not save the reset. Check available storage and try again.');}
    if(today===resetDate){voteState={choice:undefined,synced:false,reset:true,counts:null,resultsUnavailable:false};try{await loadResults();}catch(_){voteState.resultsUnavailable=true;}render();}
    return true;
  }
  async function share(){
    const button=document.getElementById('bp-dilemma-share');
    if(button){button.disabled=true;button.textContent='Preparing share…';}
    window.toast?.('Preparing your dilemma card…','info');
    const url=deepLink(),shareText='I picked '+(voteState?.choice===0?item.a:item.b)+" on BasePay's Daily Dilemma: "+item.q;
    window.basepayTrack?.('dilemma_share',{dilemma_date:today});
    try{
      const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
      const ctx=canvas.getContext('2d');
      if(ctx){
        ctx.fillStyle='#101820';ctx.fillRect(0,0,1080,1350);
        ctx.fillStyle='#8ed9b5';ctx.font='600 34px Arial';ctx.fillText('BASEPAY  ·  DAILY DILEMMA',76,112);
        ctx.fillStyle='#ffffff';ctx.font='700 66px Arial';ctx.fillText('I picked',76,270);
        ctx.font='700 82px Arial';ctx.fillText((voteState?.choice===0?item.a:item.b).slice(0,34),76,410);
        ctx.fillStyle='#b9c7d0';ctx.font='42px Arial';ctx.fillText(item.q.slice(0,70),76,650);
        if(voteState?.counts){
          const total=voteState.counts[0]+voteState.counts[1];
          if(total>=30){const pct=Math.round(voteState.counts[voteState.choice]/total*100);ctx.fillStyle='#8ed9b5';ctx.font='600 42px Arial';ctx.fillText(pct+'% picked the same',76,1000);}
          else{ctx.fillStyle='#d8e1e7';ctx.font='34px Arial';ctx.fillText('Early votes are coming in',76,1000);}
        }else if(voteState?.resultsUnavailable){ctx.fillStyle='#d8e1e7';ctx.font='32px Arial';ctx.fillText('Shared split still loading',76,1000);}
        ctx.fillStyle='#d8e1e7';ctx.font='34px Arial';ctx.fillText(item.penny.slice(0,65),76,1160);
        ctx.fillStyle='#8ed9b5';ctx.font='30px Arial';ctx.fillText('basepay.org.uk',76,1290);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
        if(blob){
          let file=null;try{if(typeof File==='function')file=new File([blob],'basepay-daily-dilemma.png',{type:'image/png'});}catch(_){}
          if(navigator.share){
            try{
              if(file&&navigator.canShare?.({files:[file]}))await navigator.share({title:'BasePay Daily Dilemma',text:shareText,url,files:[file]});
              else await navigator.share({title:'BasePay Daily Dilemma',text:shareText,url});
              window.toast?.('Dilemma shared.','success');return;
            }catch(error){if(error?.name==='AbortError'){window.toast?.('Sharing cancelled.','info');return;}}
          }
          const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='basepay-daily-dilemma.png';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
        }
      }
      try{await navigator.clipboard.writeText(shareText+' '+url);window.toast?.('Share card saved and link copied.','success');}
      catch(_){window.toast?.('Share card saved. Copy this link to share: '+url,'info');}
    }catch(_){window.toast?.('Could not prepare the share card. Copy the link instead: '+url,'error');}
    finally{if(button?.isConnected){button.disabled=false;button.textContent='Share your pick';}}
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
    const active=document.activeElement;
    const hadFocus=!!active&&root.contains(active);
    const activeId=active?.id||'';
    const activeChoice=active?.getAttribute?.('data-choice');
    root.innerHTML=cardMarkup();
    bind();
    if(window.basepayPendingFirstActivityFocus)window.basepayFocusFirstActivity?.();
    else if(hadFocus){
      const target=activeChoice!==null?root.querySelector('[data-choice="'+activeChoice+'"]'):activeId?root.querySelector('#'+activeId):null;
      (target||root.querySelector('#bp-dilemma-title'))?.focus({preventScroll:true});
    }
  }
  const style=document.createElement('style');
  style.textContent='.bp-dilemma-choices{display:grid;grid-template-columns:1fr 1fr;gap:8px}.bp-dilemma-choices .btn{white-space:normal;min-height:46px}.bp-dilemma-result{padding:12px;border:1px solid var(--border-soft);border-radius:12px;background:var(--bg-elevated)}.bp-split-row{display:flex;justify-content:space-between;font-size:11px;margin-top:8px}.bp-split{height:7px;border-radius:99px;background:var(--surface-2);overflow:hidden}.bp-split i{display:block;height:100%;background:var(--green);border-radius:99px}@media(max-width:380px){.bp-dilemma-choices{grid-template-columns:1fr}}';
  document.head.appendChild(style);
  // Home is rendered by the main app and may be replaced after this module loads.
  // Observe the actual DOM instead of wrapping a global function: this keeps the
  // dilemma attached across guest startup, tab switches and later Home re-renders.
  let homeLoadInFlight=false;
  function ensureHomeDilemma(){
    if(new URLSearchParams(location.search).has('dilemma'))return;
    const home=document.getElementById('tab-home');
    if(!home)return;
    let host=home.querySelector('#bp-daily-dilemma');
    if(!host){
      host=document.createElement('div');
      host.id='bp-daily-dilemma';
      const overview=home.querySelector('.money-overview');
      if(overview)overview.insertAdjacentElement('afterend',host);
      else home.insertAdjacentElement('afterbegin',host);
    }
    if(host.dataset.loaded==='true'||homeLoadInFlight)return;
    host.dataset.loaded='true';
    homeLoadInFlight=true;
    const loading=loadVote();
    render();
    loading.then(()=>{
      if(host.isConnected)render();
    }).catch(()=>{
      if(host.isConnected){voteState=voteState||{choice:undefined,counts:null};voteState.resultsUnavailable=true;render();}
    }).finally(()=>{homeLoadInFlight=false;});
  }
  const homeObserver=new MutationObserver(ensureHomeDilemma);
  homeObserver.observe(document.documentElement,{childList:true,subtree:true});
  window.addEventListener('DOMContentLoaded',ensureHomeDilemma);
  ensureHomeDilemma();
  window.BasePayDailyDilemma={getLink:deepLink,resetTodayVote};
  function openStandaloneDilemma(){
    const params=new URLSearchParams(location.search);
    if(!params.has('dilemma')||document.getElementById('bp-dilemma-standalone'))return;
    document.getElementById('landing')?.classList.add('hide');
    document.getElementById('app')?.classList.add('hide');
    const page=document.createElement('main');page.id='bp-dilemma-standalone';
    page.innerHTML='<header><a href="/" aria-label="BasePay home">BASEPAY</a><span>DAILY MONEY DILEMMA</span></header><section class="bp-dilemma-intro"><p class="section-kicker">A small decision. A useful conversation.</p><h1>What would you do?</h1><p>For ages 13 and over. Vote as a guest. No account, real money or public ranking.</p></section><div id="bp-daily-dilemma"></div><p class="bp-dilemma-back"><a href="/">Explore the BasePay simulator</a></p><footer class="basepay-global-footer" aria-label="BasePay site links"><nav aria-label="Site links"><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a><a href="/accessibility.html">Accessibility</a><a href="/parents.html">Parents</a><a href="/teachers.html">Teachers</a><a href="/contact.html">Contact</a></nav></footer>';
    const style=document.createElement('style');style.textContent='#bp-dilemma-standalone{max-width:760px;margin:0 auto;padding:24px 18px 48px;min-height:100vh;color:var(--text,#18231f)}#bp-dilemma-standalone header{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:8px 0 30px;border-bottom:1px solid var(--border,#dce3df);font-size:11px;letter-spacing:.12em}#bp-dilemma-standalone header a{font-weight:800;color:inherit;text-decoration:none}#bp-dilemma-standalone header span{color:var(--text-dim,#65716b)}.bp-dilemma-intro{padding:34px 0 14px}.bp-dilemma-intro h1{font-size:clamp(30px,7vw,48px);letter-spacing:-.04em;margin:8px 0}.bp-dilemma-intro p:last-child{color:var(--text-dim,#65716b)}.bp-dilemma-back{margin-top:20px;font-size:13px}.basepay-global-footer{margin-top:28px;padding:16px 0;border-top:1px solid var(--border,#dce3df);font-size:13px}.basepay-global-footer nav{display:flex;flex-wrap:wrap;gap:8px 14px}.basepay-global-footer a{color:inherit;text-underline-offset:3px}#bp-dilemma-standalone .bp-dilemma{margin:0}';document.head.append(style);document.querySelector('.wrap')?.prepend(page);
    document.title='Daily Money Dilemma | BasePay';
    const description=document.querySelector('meta[name="description"]');if(description)description.content='Vote on a real-life money decision with BasePay. Free financial learning for ages 13 and over, using simulated money.';
    window.basepayTrack?.('dilemma_link_open',{dilemma_date:today});
    const loading=loadVote();
    render();
    loading.then(()=>render()).catch(()=>{voteState=voteState||{choice:undefined,counts:null};voteState.resultsUnavailable=true;render();});
  }
  window.addEventListener('DOMContentLoaded',openStandaloneDilemma);
})();
