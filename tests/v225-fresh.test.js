// v225: a versioned file (?v=) is matched exactly; the any-version saved copy is only used when the network fails.
const fs=require("fs"),path=require("path"),assert=require("assert");
const sw=fs.readFileSync(path.join(__dirname,"../sw.js"),"utf8");
assert.ok(/const exact = await cache\.match\(req\);/.test(sw),"exact match first");
assert.ok(/u\.search \? null :/.test(sw),"no any-version copy for ?v= files before the network");
assert.ok(/net\.catch\(async \(\) => \(await cache\.match\(req, \{ignoreSearch: true\}\)\)/.test(sw),"offline still falls back to the saved copy");
console.log("v225 fresh: 3/3 ok");
