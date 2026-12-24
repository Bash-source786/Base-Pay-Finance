/* Penny AI chat — short-lived in-memory conversation; no local persistence. */
(() => {
  'use strict';
  let history = [];
  let historyUserId = null;
  let busy = false;
  let pendingQuestion = '';
  let chatRoot = null;

  const css = `
    .penny-chat-shell{max-width:820px;margin:0 auto}
    .penny-chat-intro{display:flex;align-items:center;gap:16px;padding:16px 18px;border:1px solid var(--border);border-radius:15px;background:var(--surface);margin-bottom:12px;overflow:visible}
    .penny-chat-intro img{display:block;width:94px;height:auto;max-height:none;object-fit:contain;object-position:center center;flex:0 0 94px;transform:none;filter:none;border:0;box-shadow:none}
    .penny-chat-intro h2{font-size:18px;margin:0 0 4px}.penny-chat-intro p{font-size:12px;line-height:1.55;color:var(--text-dim);margin:0}
    .penny-chat-disclaimer{font-size:11px;color:var(--text-dim);line-height:1.5;margin:8px 2px 12px}
    .penny-chat-box{border:1px solid var(--border);border-radius:15px;background:var(--surface);overflow:hidden}
    .penny-chat-log{min-height:250px;max-height:52vh;overflow:auto;padding:16px;display:flex;flex-direction:column;gap:12px}
    .penny-chat-msg{max-width:min(88%,620px);padding:11px 13px;border-radius:13px;font-size:13px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
    .penny-chat-msg.assistant{align-self:flex-start;background:var(--surface-2);color:var(--text);border-bottom-left-radius:4px}
    .penny-chat-msg.user{align-self:flex-end;background:var(--accent);color:white;border-bottom-right-radius:4px}
    .penny-chat-msg.system{align-self:center;max-width:100%;background:transparent;color:var(--text-dim);font-size:11px;text-align:center}
    .penny-chat-composer{display:flex;gap:8px;padding:12px;border-top:1px solid var(--border-soft);align-items:flex-end}
    .penny-chat-composer textarea{flex:1;min-width:0;min-height:44px;max-height:120px;resize:vertical;background:var(--bg-elevated);color:var(--text);border:1px solid var(--border);border-radius:10px;padding:10px 12px;font:inherit;font-size:13px}
    .penny-chat-composer button{min-height:44px}
    .penny-chat-prompts{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 12px}
    .penny-chat-prompts button{font-size:11px}
    .penny-chat-meta{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:8px 12px;color:var(--text-faint);font-size:10px}
    .penny-chat-signin{padding:20px;border:1px solid var(--border);border-radius:14px;background:var(--surface)}
    .penny-chat-signin h2{font-size:17px;margin:0 0 6px}.penny-chat-signin p{font-size:12px;line-height:1.6;color:var(--text-dim)}
    @media(max-width:520px){.penny-chat-intro{gap:10px;padding:12px}.penny-chat-intro img{width:72px;flex-basis:72px;max-height:none}.penny-chat-log{min-height:220px;padding:11px}.penny-chat-composer{padding:9px}}
  `;
  function addStyle(){
    if(document.getElementById('penny-chat-styles'))return;
    const style=document.createElement('style');style.id='penny-chat-styles';style.textContent=css;document.head.appendChild(style);
  }
  function appendMessage(container,role,text){
    const node=document.createElement('div');
    node.className='penny-chat-msg '+role;
    node.textContent=text;
    container.appendChild(node);
    return node;
  }
  function renderMessages(log){
    log.replaceChildren();
    if(!history.length){
      appendMessage(log,'assistant',"Hello, I'm Penny. I can help you understand BasePay, work through the simulations and make sense of financial concepts. What would you like to explore?");
    }else{
      history.forEach(message=>appendMessage(log,message.role==='assistant'?'assistant':'user',message.content));
    }
    log.scrollTop=log.scrollHeight;
  }
  function signedIn(){
    const auth=window.BasePayAuth;
    return !!(auth?.getUser?.() && auth?.getClient?.());
  }
  function requestHistoryForApi(){
    const messages=history.slice(-12);
    if(messages[0]?.role==='assistant')messages.shift();
    return messages;
  }
  function renderPennyChat(){
    addStyle();
    const currentUserId=window.BasePayAuth?.getUser?.()?.id||null;
    if(historyUserId!==currentUserId){history=[];pendingQuestion='';historyUserId=currentUserId;}
    const panel=document.getElementById('tab-penny');
    if(!panel)return;
    panel.innerHTML='';
    const shell=document.createElement('section');shell.className='penny-chat-shell';
    const intro=document.createElement('div');intro.className='penny-chat-intro';
    const mode=document.documentElement.dataset.basepayMode||'guest';
    const month=new Date().getMonth();
    const season=month===11?'Christmas money week':month===0?'January money reset':(month>=4&&month<=5)?'Exam season':(month>=6&&month<=7)?'First-job season':'';
    const pennyArt=document.createElement('img');pennyArt.src='/assets/penny.svg';pennyArt.alt='Penny, your BasePay money guide';pennyArt.loading='eager';
    const introCopy=document.createElement('div');
    const h=document.createElement('h2');h.textContent='Talk to Penny';
    const p=document.createElement('p');p.textContent=mode==='youth'?'Your money guide. Ask questions, test ideas and make sense of everyday decisions — without the lecture.':'Your practical money guide for the simulator, UK financial concepts and the decisions behind them.';
    if(season){const seasonal=document.createElement('p');seasonal.className='penny-chat-disclaimer';seasonal.textContent=season+' · '+(mode==='youth'?'Small choices add up.':'A fresh prompt for this time of year.');introCopy.append(h,p,seasonal);}else introCopy.append(h,p);
    intro.append(pennyArt,introCopy);shell.append(intro);
    const disclaimer=document.createElement('p');disclaimer.className='penny-chat-disclaimer';
    disclaimer.textContent='Penny provides educational explanations, not personal financial advice. He may not have the latest rates or rules. Do not share passwords, bank details or other private information. This chat is kept in this page only and is not saved to your BasePay account.';
    shell.append(disclaimer);

    const guestNote=document.createElement('p');guestNote.className='penny-chat-disclaimer';guestNote.textContent=signedIn()?'Signed-in chat is rate-limited.':'Penny chat is available when you sign in. You can still explore BasePay without an account.';shell.append(guestNote);
    if(!signedIn()){
      const signIn=document.createElement('section');signIn.className='penny-chat-signin';
      signIn.innerHTML='<h2>Sign in to chat with Penny</h2><p>Guest access to the chat is paused. You can continue using the simulator, lessons and Daily Dilemma without signing in.</p><button type="button" class="btn primary">Sign in</button>';
      signIn.querySelector('button').addEventListener('click',()=>window.openBasePayAuth?.());shell.append(signIn);panel.append(shell);return;
    }

    const prompts=document.createElement('div');prompts.className='penny-chat-prompts';
    [['Explain APR','What does APR mean, and why does it matter when borrowing?'],['Understand ISAs','Explain the difference between a Cash ISA and a Stocks & Shares ISA.'],['Help with a simulation','How should I think through a decision in the BasePay simulator?']].forEach(([label,value])=>{
      const btn=document.createElement('button');btn.type='button';btn.className='btn ghost sm';btn.textContent=label;
      btn.addEventListener('click',()=>{const input=shell.querySelector('#penny-chat-input');if(input){input.value=value;input.focus();}});
      prompts.append(btn);
    });
    shell.append(prompts);
    const box=document.createElement('div');box.className='penny-chat-box';
    const log=document.createElement('div');log.className='penny-chat-log';log.id='penny-chat-log';log.setAttribute('role','log');log.setAttribute('aria-live','polite');log.setAttribute('aria-relevant','additions text');
    renderMessages(log);box.append(log);
    const form=document.createElement('form');form.className='penny-chat-composer';
    const input=document.createElement('textarea');input.id='penny-chat-input';input.maxLength=1200;input.rows=2;input.placeholder='Ask Penny a question…';input.setAttribute('aria-label','Message Penny');input.required=true;
    const send=document.createElement('button');send.type='submit';send.className='btn primary';send.textContent='Send';
    form.append(input,send);
    form.addEventListener('submit',event=>sendMessage(event,input,send,log));
    box.append(form);
    const meta=document.createElement('div');meta.className='penny-chat-meta';
    const status=document.createElement('span');status.id='penny-chat-status';status.textContent='Conversation stays in this page only.';
    const clear=document.createElement('button');clear.type='button';clear.className='btn ghost sm';clear.textContent='Clear chat';clear.addEventListener('click',()=>{history=[];renderMessages(log);status.textContent='Conversation cleared.';});
    meta.append(status,clear);box.append(meta);shell.append(box);panel.append(shell);
    if(pendingQuestion){input.value=pendingQuestion;pendingQuestion='';input.focus();}
    chatRoot={log,status,input,send};
  }
  async function sendMessage(event,input,send,log){
    event.preventDefault();
    if(!signedIn()){history=[];pendingQuestion='';renderPennyChat();return;}
    if(busy)return;
    const text=input.value.trim();if(!text)return;
    const auth=window.BasePayAuth;
    const client=auth?.getClient?.() || window.supabase?.createClient?.(window.BASEPAY_SUPABASE_URL,window.BASEPAY_SUPABASE_PUBLISHABLE_KEY);
    if(!client){appendMessage(log,'system','Penny cannot connect to BasePay right now. Please refresh the page and try again.');return;}
    history.push({role:'user',content:text});
    appendMessage(log,'user',text);input.value='';busy=true;send.disabled=true;send.textContent='Thinking…';
    const status=document.getElementById('penny-chat-status');if(status)status.textContent='Penny is thinking…';
    const typing=appendMessage(log,'assistant','Penny is thinking…');log.scrollTop=log.scrollHeight;
    try{
      const {data,error}=await client.functions.invoke('penny-chat',{body:{messages:requestHistoryForApi(),mode:document.documentElement.dataset.basepayMode||'guest'}});
      if(error){
        let detail=null;try{if(error.context?.json)detail=await error.context.json();}catch{}
        const failure=new Error(detail?.error||error.message||'Penny could not reply just now.');
        failure.code=detail?.code||'REQUEST_FAILED';throw failure;
      }
      const reply=typeof data?.reply==='string'?data.reply.trim():'';
      if(!reply)throw new Error(data?.error||'Penny did not return an answer. Please try again.');
      history.push({role:'assistant',content:reply});typing.textContent=reply;
      if(status)status.textContent='Conversation stays in this page only.';
    }catch(error){
      history.pop();
      typing.textContent=error?.code==='PENNY_CONFIGURATION_MISSING'
        ?'Penny is unavailable right now. Please try again later.'
        :(error?.message||'Penny is unavailable at the moment. Please try again shortly.');
      typing.classList.add('system');
      if(status)status.textContent='Penny could not reply just now. Please try again later.';
      input.value=text;
    }finally{
      busy=false;send.disabled=false;send.textContent='Send';log.scrollTop=log.scrollHeight;input.focus();
    }
  }
  window.renderPennyChat=renderPennyChat;
  window.openPennyWithQuestion=(question)=>{
    pendingQuestion=String(question||'');
    if(typeof window.switchTab==='function')window.switchTab('penny');
  };
})();
