import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source=readFileSync('basepay-input-validation.js','utf8');
const context={window:{}};
vm.runInNewContext(source,context);
const api=context.window.BasePayInputValidation;
assert.ok(api,'The simulator input validator must expose its pure validation helpers.');

const check=(raw,options)=>api.validateValue(raw,options);
assert.equal(check('',{required:true}).valid,false,'Required empty values must fail.');
assert.equal(check('   ',{required:true}).valid,false,'Whitespace-only values must fail.');
assert.equal(check('',{required:false}).valid,true,'Explicitly optional fields may be empty.');
assert.equal(check('   ',{required:false}).valid,true,'Whitespace-only optional fields are treated as empty.');
assert.equal(check('£100',{required:true}).valid,false,'Currency symbols must be rejected with guidance.');
assert.equal(check('1,000',{required:true}).valid,false,'Commas must be rejected with guidance.');
assert.equal(check('-1',{required:true}).valid,false,'Negative amounts must be rejected.');
assert.equal(check('Infinity',{required:true}).valid,false,'Infinity must be rejected.');
assert.equal(check('1e9',{required:true}).valid,false,'Scientific notation must be rejected.');
assert.equal(check('0.25',{required:true,min:0,max:100,step:0.01}).valid,true,'Valid decimal values must be accepted.');
assert.equal(check('0.001',{required:true,min:0,max:100,step:0.01}).valid,false,'Excess decimal precision must be rejected.');
assert.equal(check('1.5',{required:true,min:1,max:100,step:1}).valid,false,'Step mismatches must be rejected.');
assert.equal(check('5',{required:true,min:5,max:40,step:1}).valid,true,'The lower boundary must be accepted.');
assert.equal(check('40',{required:true,min:5,max:40,step:1}).valid,true,'The upper boundary must be accepted.');
assert.equal(check('4.99',{required:true,min:5,max:40,step:1}).valid,false,'Values below the lower boundary must fail.');
assert.equal(check('40.01',{required:true,min:5,max:40,step:1}).valid,false,'Values above the upper boundary must fail.');
assert.equal(check('10000000',{required:true,min:0,max:10000000,step:0.01}).valid,true,'The maximum money value must be accepted.');
assert.equal(check('10000000.01',{required:true,min:0,max:10000000,step:0.01}).valid,false,'Extreme money values must be rejected.');
assert.equal(check('',{required:true,badInput:true}).valid,false,'Browser-sanitised invalid text must still be rejected.');

assert.deepEqual({...api.defaultsForId('gc-years')},{min:1,max:100,step:1});
assert.deepEqual({...api.defaultsForId('pc-apr')},{min:0,max:1000,step:0.01});
assert.deepEqual({...api.defaultsForId('mc-deposit')},{min:0,max:100,step:0.01});
assert.deepEqual({...api.defaultsForId('sav-amt')},{min:0,max:10000000,step:0.01});
assert.deepEqual([...api.extractReferencedIds("deposit(document.getElementById('sav-amt').value, document.getElementById(\"sav-term\").value)")],['sav-amt','sav-term']);

assert.ok(source.includes("aria-invalid")&&source.includes("aria-describedby")&&source.includes("role','alert"),'Inline errors must be associated and announced.');
assert.ok(readFileSync('index.html','utf8').includes('/basepay-input-validation.js')&&readFileSync('scripts/build.mjs','utf8').includes("'basepay-input-validation.js'")&&readFileSync('service-worker.js','utf8').includes("'/basepay-input-validation.js'"),'The validator must be loaded, built and cached offline.');
assert.ok(source.includes("stopImmediatePropagation")&&source.includes("MutationObserver"),'Invalid values must not reach simulator actions, including dynamically rendered controls.');
console.log('Simulator numeric input validation tests passed.');
