// Run: node tests/first-step.test.js  (made-up data). v216: until 1 expense exists, Home has ONE main button; the rest come back after it.
const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname+"/../new/app.js","utf8");
const a=src.indexOf("const firstStepOn="),b=src.indexOf("// first-step:end");
assert(a>0&&b>a,"first-step block found");
const {firstStepOn,abarKeep}=new Function(src.slice(a,b)+"\nreturn {firstStepOn,abarKeep}")();
assert.strictEqual(firstStepOn([]),true,"no expenses: first step is on");
assert.strictEqual(firstStepOn(undefined),true,"unknown list: first step is on");
assert.strictEqual(firstStepOn(null),true,"null list: first step is on");
assert.strictEqual(firstStepOn([{amount:12}]),false,"1 expense: first step is off");
assert.strictEqual(firstStepOn([{amount:1},{amount:2}]),false,"2 expenses: first step is off");
assert.deepStrictEqual(abarKeep(true),[0],"first step: only Add expense stays");
assert.deepStrictEqual(abarKeep(false),[0,1,2],"after the first expense: all three buttons");
// wiring: Home, the wallet balance pill and the setup tail all use the gate
assert(/noEx=firstStepOn\(m\.ex\)/.test(src),"cards use the gate");
assert(/abarKeep\(firstStepOn\(m\.ex\)\)/.test(src),"bottom bar uses the gate");
assert(/chart:noEx\?\(\)=>"":balPill/.test(src),"balance pill hidden while first step is open");
assert(/done:\(\)=>setTimeout\(afterSetup,450\)/.test(src)&&/setTimeout\(afterSetup,700\)/.test(src),"tour end and skip-tour both go to the first-step sheet");
assert(/const afterSetup=\(\)=>\{if\(!firstStepOn\(m\.ex\)\)return smsGuide\(1\)/.test(src),"sheet only while no expense exists");
console.log("ok - first-step gate (12 checks)");
