/* PIP AI chat — short-lived in-memory conversation; no local persistence. */
(() => {
  'use strict';
  let history = [];
  let busy = false;
  let pendingQuestion = '';
  let chatRoot = null;

  const css = `
    .barnaby-chat-shell{max-width:820px;margin:0 auto}
    .barnaby-chat-intro{display:flex;align-items:center;gap:16px;padding:16px 18px;border:1px solid var(--border);border-radius:15px;background:var(--surface);margin-bottom:12px;overflow:visible}
    .barnaby-chat-intro img{display:block;width:94px;height:auto;max-height:none;object-fit:contain;object-position:center center;flex:0 0 94px;transform:none;filter:none;border:0;box-shadow:none}
    .barnaby-chat-intro h2{font-size:18px;margin:0 0 4px}.barnaby-chat-intro p{font-size:12px;line-height:1.55;color:var(--text-dim);margin:0}
    .barnaby-chat-disclaimer{font-size:11px;color:var(--text-dim);line-height:1.5;margin:8px 2px 12px}
    .barnaby-chat-box{border:1px solid var(--border);border-radius:15px;background:var(--surface);overflow:hidden}
    .barnaby-chat-log{min-height:250px;max-height:52vh;overflow:auto;padding:16px;display:flex;flex-direction:column;gap:12px}
    .barnaby-chat-msg{max-width:min(88%,620px);padding:11px 13px;border-radius:13px;font-size:13px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
    .barnaby-chat-msg.assistant{align-self:flex-start;background:var(--surface-2);color:var(--text);border-bottom-left-radius:4px}
    .barnaby-chat-msg.user{align-self:flex-end;background:var(--accent);color:white;border-bottom-right-radius:4px}
    .barnaby-chat-msg.system{align-self:center;max-width:100%;background:transparent;color:var(--text-dim);font-size:11px;text-align:center}
    .barnaby-chat-composer{display:flex;gap:8px;padding:12px;border-top:1px solid var(--border-soft);align-items:flex-end}
    .barnaby-chat-composer textarea{flex:1;min-width:0;min-height:44px;max-height:120px;resize:vertical;background:var(--bg-elevated);color:var(--text);border:1px solid var(--border);border-radius:10px;padding:10px 12px;font:inherit;font-size:13px}
    .barnaby-chat-composer button{min-height:44px}
    .barnaby-chat-prompts{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 12px}
    .barnaby-chat-prompts button{font-size:11px}
    .barnaby-chat-meta{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:8px 12px;color:var(--text-faint);font-size:10px}
    .barnaby-chat-signin{padding:20px;border:1px solid var(--border);border-radius:14px;background:var(--surface)}
    .barnaby-chat-signin h2{font-size:17px;margin:0 0 6px}.barnaby-chat-signin p{font-size:12px;line-height:1.6;color:var(--text-dim)}
    @media(max-width:520px){.barnaby-chat-intro{gap:10px;padding:12px}.barnaby-chat-intro img{width:72px;flex-basis:72px;max-height:none}.barnaby-chat-log{min-height:220px;padding:11px}.barnaby-chat-composer{padding:9px}}
  `;
  function addStyle(){
    if(document.getElementById('barnaby-chat-styles'))return;
    const style=document.createElement('style');style.id='barnaby-chat-styles';style.textContent=css;document.head.appendChild(style);
  }
  function appendMessage(container,role,text){
    const node=document.createElement('div');
    node.className='barnaby-chat-msg '+role;
    node.textContent=text;
    container.appendChild(node);
    return node;
  }
  function renderMessages(log){
    log.replaceChildren();
    if(!history.length){
      appendMessage(log,'assistant',"Hello, I'm PIP. I can help you understand BasePay, work through the simulations and make sense of financial concepts. What would you like to explore?");
    }else{
      history.forEach(message=>appendMessage(log,message.role==='assistant'?'assistant':'user',message.content));
    }
    log.scrollTop=log.scrollHeight;
  }
  function signedIn(){
    const auth=window.BasePayAuth;
    return !!(auth?.getUser?.() && auth?.getClient?.());
  }
  function renderBarnabyChat(){
    addStyle();
    const panel=document.getElementById('tab-barnaby');
    if(!panel)return;
    panel.innerHTML='';
    const shell=document.createElement('section');shell.className='barnaby-chat-shell';
    const intro=document.createElement('div');intro.className='barnaby-chat-intro';
    const mode=document.documentElement.dataset.basepayMode||'guest';
    const month=new Date().getMonth();
    const season=month===11?'Christmas money week':month===0?'January money reset':(month>=4&&month<=5)?'Exam season':(month>=6&&month<=7)?'First-job season':'';
    const pipArt=document.createElement('img');pipArt.src=season==='Exam season'?'/assets/pip-analysing.webp':season==='First-job season'?'/assets/pip-curious.webp':season===''?'/assets/pip.webp':'/assets/pip-encouraging.webp';pipArt.alt='PIP, your BasePay money guide';pipArt.loading='eager';
    const introCopy=document.createElement('div');
    const h=document.createElement('h2');h.textContent='Talk to PIP';
    const p=document.createElement('p');p.textContent=mode==='youth'?'Your money guide. Ask questions, test ideas and make sense of everyday decisions — without the lecture.':'Your practical money guide for the simulator, UK financial concepts and the decisions behind them.';
    if(season){const seasonal=document.createElement('p');seasonal.className='barnaby-chat-disclaimer';seasonal.textContent=season+' · '+(mode==='youth'?'Small choices add up.':'A fresh prompt for this time of year.');introCopy.append(h,p,seasonal);}else introCopy.append(h,p);
    intro.append(pipArt,introCopy);shell.append(intro);
    const disclaimer=document.createElement('p');disclaimer.className='barnaby-chat-disclaimer';
    disclaimer.textContent='PIP provides educational explanations, not personal financial advice. He may not have the latest rates or rules. Do not share passwords, bank details or other private information. This chat is kept in this page only and is not saved to your BasePay account.';
    shell.append(disclaimer);

    const guestNote=document.createElement('p');guestNote.className='barnaby-chat-disclaimer';guestNote.textContent=signedIn()?'Signed-in chat is rate-limited.':'PIP chat is available when you sign in. You can still explore BasePay without an account.';shell.append(guestNote);
    if(!signedIn()){
      const signIn=document.createElement('section');signIn.className='barnaby-chat-signin';
      signIn.innerHTML='<h2>Sign in to chat with PIP</h2><p>Guest access to the chat is paused. You can continue using the simulator, lessons and Daily Dilemma without signing in.</p><button type="button" class="btn primary">Sign in</button>';
      signIn.querySelector('button').addEventListener('click',()=>window.openBasePayAuth?.());shell.append(signIn);panel.append(shell);return;
    }

    const prompts=document.createElement('div');prompts.className='barnaby-chat-prompts';
    [['Explain APR','What does APR mean, and why does it matter when borrowing?'],['Understand ISAs','Explain the difference between a Cash ISA and a Stocks & Shares ISA.'],['Help with a simulation','How should I think through a decision in the BasePay simulator?']].forEach(([label,value])=>{
      const btn=document.createElement('button');btn.type='button';btn.className='btn ghost sm';btn.textContent=label;
      btn.addEventListener('click',()=>{const input=shell.querySelector('#barnaby-chat-input');if(input){input.value=value;input.focus();}});
      prompts.append(btn);
    });
    shell.append(prompts);
    const box=document.createElement('div');box.className='barnaby-chat-box';
    const log=document.createElement('div');log.className='barnaby-chat-log';log.id='barnaby-chat-log';log.setAttribute('role','log');log.setAttribute('aria-live','polite');log.setAttribute('aria-relevant','additions text');
    renderMessages(log);box.append(log);
    const form=document.createElement('form');form.className='barnaby-chat-composer';
    const input=document.createElement('textarea');input.id='barnaby-chat-input';input.maxLength=1200;input.rows=2;input.placeholder='Ask PIP a question…';input.setAttribute('aria-label','Message PIP');input.required=true;
    const send=document.createElement('button');send.type='submit';send.className='btn primary';send.textContent='Send';
    form.append(input,send);
    form.addEventListener('submit',event=>sendMessage(event,input,send,log));
    box.append(form);
    const meta=document.createElement('div');meta.className='barnaby-chat-meta';
    const status=document.createElement('span');status.id='barnaby-chat-status';status.textContent='Conversation stays in this page only.';
    const clear=document.createElement('button');clear.type='button';clear.className='btn ghost sm';clear.textContent='Clear chat';clear.addEventListener('click',()=>{history=[];renderMessages(log);status.textContent='Conversation cleared.';});
    meta.append(status,clear);box.append(meta);shell.append(box);panel.append(shell);
    if(pendingQuestion){input.value=pendingQuestion;pendingQuestion='';input.focus();}
    chatRoot={log,status,input,send};
  }
  async function sendMessage(event,input,send,log){
    event.preventDefault();
    if(busy)return;
    const text=input.value.trim();if(!text)return;
    const auth=window.BasePayAuth;
    const client=auth?.getClient?.() || window.supabase?.createClient?.(window.BASEPAY_SUPABASE_URL,window.BASEPAY_SUPABASE_PUBLISHABLE_KEY);
    if(!client){appendMessage(log,'system','PIP cannot connect to BasePay right now. Please refresh the page and try again.');return;}
    history.push({role:'user',content:text});
    appendMessage(log,'user',text);input.value='';busy=true;send.disabled=true;send.textContent='Thinking…';
    const status=document.getElementById('barnaby-chat-status');if(status)status.textContent='PIP is thinking…';
    const typing=appendMessage(log,'assistant','PIP is thinking…');log.scrollTop=log.scrollHeight;
    try{
      const {data,error}=await client.functions.invoke('barnaby-chat',{body:{messages:history.slice(-12),mode:document.documentElement.dataset.basepayMode||'guest'}});
      if(error){
        let detail=null;try{if(error.context?.json)detail=await error.context.json();}catch{}
        const failure=new Error(detail?.error||error.message||'PIP could not reply just now.');
        failure.code=detail?.code||'REQUEST_FAILED';throw failure;
      }
      const reply=typeof data?.reply==='string'?data.reply.trim():'';
      if(!reply)throw new Error(data?.error||'PIP did not return an answer. Please try again.');
      history.push({role:'assistant',content:reply});typing.textContent=reply;
      if(status)status.textContent='Conversation stays in this page only.';
    }catch(error){
      history.pop();
      typing.textContent=error?.code==='PIP_CONFIGURATION_MISSING'
        ?'PIP is unavailable right now. Please try again later.'
        :(error?.message||'PIP is unavailable at the moment. Please try again shortly.');
      typing.classList.add('system');
      if(status)status.textContent='PIP could not reply just now. Please try again later.';
      input.value=text;
    }finally{
      busy=false;send.disabled=false;send.textContent='Send';log.scrollTop=log.scrollHeight;input.focus();
    }
  }
  window.renderBarnabyChat=renderBarnabyChat;
  window.openBarnabyWithQuestion=(question)=>{
    pendingQuestion=String(question||'');
    if(typeof window.switchTab==='function')window.switchTab('barnaby');
  };
})();
