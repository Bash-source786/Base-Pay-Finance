(function(root){
 'use strict';
 let nextErrorId=0;

 function defaultsForId(id){
  const key=String(id||'').toLowerCase();
  if(/(?:year|term)/.test(key))return {min:1,max:100,step:1};
  if(/(?:pct|percent|deposit)/.test(key))return {min:0,max:100,step:0.01};
  if(/(?:apr|rate)/.test(key))return {min:0,max:1000,step:0.01};
  return {min:0,max:10000000,step:0.01};
 }

 function validateValue(raw,options){
  options=options||{};
  const required=options.required!==false&&options.optional!==true;
  const text=String(raw===undefined||raw===null?'':raw).trim();
  const invalid=error=>({valid:false,value:null,error});
  if(options.badInput)return invalid('Enter a number using digits and a decimal point only. Do not include commas or a £ sign.');
  if(!text)return required?invalid('Enter a value.'):({valid:true,value:null,error:''});
  if(!/^\d+(?:\.\d{1,2})?$/.test(text))return invalid('Enter a number using digits and a decimal point only. Do not include commas or a £ sign.');
  const value=Number(text);
  if(!Number.isFinite(value))return invalid('Enter a finite number.');
  const min=options.min===undefined||options.min===null?undefined:Number(options.min);
  const max=options.max===undefined||options.max===null?undefined:Number(options.max);
  if(min!==undefined&&Number.isFinite(min)&&value<min)return invalid('Enter a value of at least '+min+'.');
  if(max!==undefined&&Number.isFinite(max)&&value>max)return invalid('Enter a value no greater than '+max+'.');
  const step=options.step===undefined||options.step===null||options.step==='any'?null:Number(options.step);
  if(step&&Number.isFinite(step)&&step>0){
   const base=Number.isFinite(min)?min:0;
   const units=(value-base)/step;
   if(Math.abs(units-Math.round(units))>1e-8)return invalid('Use increments of '+step+'.');
  }
  return {valid:true,value,error:''};
 }

 function extractReferencedIds(onclick){
  const ids=[];
  const expression=/getElementById\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  let match;
  while((match=expression.exec(String(onclick||'')))!==null)if(!ids.includes(match[1]))ids.push(match[1]);
  return ids;
 }

 const api=Object.freeze({defaultsForId,validateValue,extractReferencedIds});
 if(root)root.BasePayInputValidation=api;
 if(typeof document==='undefined')return;

 function errorFor(input){
  if(input._bpValidationError)return input._bpValidationError;
  const error=document.createElement('span');
  error.className='bp-number-error';
  error.id=input.id+'-bp-error';
  error.setAttribute('role','alert');
  error.hidden=true;
  const label=input.closest('label');
  (label||input).insertAdjacentElement('afterend',error);
  input._bpValidationError=error;
  const described=(input.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);
  if(!described.includes(error.id))described.push(error.id);
  input.setAttribute('aria-describedby',described.join(' '));
  return error;
 }

 function clearValidation(input){
  input.removeAttribute('aria-invalid');
  const error=input._bpValidationError;
  if(error){error.hidden=true;error.textContent='';}
 }

 function bindInput(input){
  if(input.dataset.bpValidationBound==='true')return;
  if(!input.id){nextErrorId+=1;input.id='bp-number-field-'+nextErrorId;}
  const defaults=defaultsForId(input.id);
  if(!input.hasAttribute('min'))input.min=String(defaults.min);
  if(!input.hasAttribute('max'))input.max=String(defaults.max);
  if(!input.hasAttribute('step'))input.step=String(defaults.step);
  input.inputMode='decimal';
  const optional=/^(?:loan-extra|dt-stop-|dt-target-)/.test(input.id)||input.hasAttribute('data-bp-optional');
  if(optional)input.dataset.bpOptional='true';
  else input.dataset.bpRequired='true';
  errorFor(input);
  input.dataset.bpValidationBound='true';
  input.addEventListener('blur',()=>validateInput(input,true));
  input.addEventListener('change',()=>validateInput(input,true));
 }

 function validateInput(input,showError){
  if(input.disabled)return {valid:true,value:null,error:''};
  const result=validateValue(input.value,{
   required:(input.required||input.dataset.bpRequired==='true')&&!input.dataset.bpOptional,
   optional:!!input.dataset.bpOptional,
   badInput:!!(input.validity&&input.validity.badInput),
   min:input.min===''?undefined:input.min,
   max:input.max===''?undefined:input.max,
   step:input.step||'any'
  });
  const error=errorFor(input);
  if(result.valid){
   clearValidation(input);
  }else{
   input.setAttribute('aria-invalid','true');
   if(showError){error.textContent=result.error;error.hidden=false;}
  }
  return result;
 }

 function clearScope(scope){
  if(!scope)return;
  scope.querySelectorAll('input[type="number"]').forEach(clearValidation);
 }

 function setup(rootNode){
  if(!rootNode)return;
  if(rootNode.matches&&rootNode.matches('input[type="number"]'))bindInput(rootNode);
  if(rootNode.querySelectorAll){
   rootNode.querySelectorAll('input[type="number"]').forEach(bindInput);
   rootNode.querySelectorAll('form').forEach(form=>{form.noValidate=true;});
  }
  if(rootNode.matches&&rootNode.matches('form'))rootNode.noValidate=true;
 }

 function init(){
  const app=document.getElementById('app');
  if(!app)return;
  setup(app);
  const observer=new MutationObserver(records=>{
   records.forEach(record=>record.addedNodes.forEach(node=>{
    if(node.nodeType===1)setup(node);
   }));
  });
  observer.observe(app,{childList:true,subtree:true});

  document.addEventListener('input',event=>{
   const input=event.target;
   if(!input||!input.matches||!input.matches('#app input[type="number"]'))return;
   const result=validateInput(input,false);
   if(!result.valid)event.stopImmediatePropagation();
  },true);

  document.addEventListener('click',event=>{
   const button=event.target&&event.target.closest?event.target.closest('#app button'):null;
   if(!button)return;
   const label=(button.textContent||'').trim();
   const scope=button.closest('.card,.panel,.calculator-card')||button.parentElement||app;
   if(button.type==='reset'||/\b(reset|clear|start over|cancel|close|back|dismiss|delete|remove|skip)\b/i.test(label)){
    window.setTimeout(()=>clearScope(scope),0);
    return;
   }
   const ids=extractReferencedIds(button.getAttribute('onclick')||'');
   let inputs=ids.map(id=>document.getElementById(id)).filter(input=>input&&input.matches('input[type="number"]'));
   if(!inputs.length)inputs=Array.from(scope.querySelectorAll('input[type="number"]'));
   inputs=inputs.filter((input,index)=>!input.disabled&&inputs.indexOf(input)===index);
   const invalid=inputs.filter(input=>!validateInput(input,true));
   if(invalid.length){
    event.preventDefault();
    event.stopImmediatePropagation();
    invalid[0].focus();
   }
  },true);

  document.addEventListener('submit',event=>{
   if(!event.target||!event.target.closest||!event.target.closest('#app'))return;
   const invalid=Array.from(event.target.querySelectorAll('input[type="number"]')).filter(input=>!validateInput(input,true));
   if(invalid.length){
    event.preventDefault();
    event.stopImmediatePropagation();
    invalid[0].focus();
   }
  },true);
 }

 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
 else init();
})(typeof window!=='undefined'?window:globalThis);
