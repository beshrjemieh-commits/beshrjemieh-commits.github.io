// Run: node tests/ai-policy.test.js  (needs Node 22+). Tests the AI cost rules in supabase/functions/ai/policy.ts and checks index.ts uses them.
const fs=require("fs"),assert=require("assert");
(async()=>{
 const {clampTier,capDecision,MODELS}=await import("../supabase/functions/ai/policy.ts");
 // tier clamp: the page can never pick the top (most expensive) tier
 assert.strictEqual(clampTier("complex"),"default","complex is clamped to default");
 for(const t of ["opus","claude-opus-5-5","__proto__","constructor","toString","",null,undefined,5,{},["complex"]])assert.strictEqual(clampTier(t),"default","junk tier "+String(t)+" -> default");
 assert.strictEqual(clampTier("quick"),"quick","quick allowed");assert.strictEqual(clampTier("default"),"default","default allowed");
 assert(!Object.keys(MODELS).includes("complex"),"no complex tier exists");
 assert(!Object.values(MODELS).some(m=>/opus/.test(m)),"no opus model reachable");
 console.log("ok - tier clamp (14 checks)");
 // cap fails closed: only an explicit true passes
 assert.strictEqual(capDecision(true,null).ok,true,"true passes");
 assert.strictEqual(capDecision(false,null).status,429,"false = limit reached");
 const err=capDecision(null,{message:"function ai_tick does not exist"});assert.strictEqual(err.ok,false,"tick error blocks");assert.strictEqual(err.status,503,"tick error = 503");
 assert.strictEqual(capDecision(true,{message:"boom"}).ok,false,"error beats a true value");
 for(const v of [null,undefined,"true",1,0,{}])assert.strictEqual(capDecision(v,null).ok,false,"non-true "+String(v)+" blocks");
 console.log("ok - ai cap fails closed (10 checks)");
 // index.ts really uses them (no old fail-open line, no complex)
 const src=fs.readFileSync(__dirname+"/../supabase/functions/ai/index.ts","utf8");
 assert(/capDecision\(okToday,\s*tickErr\)/.test(src),"index.ts calls capDecision");
 assert(!/!tickErr\s*&&\s*okToday/.test(src),"old fail-open check is gone");
 assert(/MODELS\[clampTier\(/.test(src),"index.ts clamps the tier");
 assert(!/complex/.test(src),"index.ts has no complex tier");
 console.log("ok - index.ts wired to policy (4 checks)");
})().catch(e=>{console.error("FAIL",e.message);process.exit(1)});
