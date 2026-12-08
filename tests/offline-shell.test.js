// Run: node tests/offline-shell.test.js. Every local script the pages load must be in the service worker SHELL, so first offline use works.
const fs = require("fs"), assert = require("assert"), root = __dirname + "/../";
const sw = fs.readFileSync(root + "sw.js", "utf8");
const shell = JSON.parse(/const SHELL = (\[.*?\]);/s.exec(sw)[1]);
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
["fx.js", "setup.js", "tour.js", "shim.js", "safe.js", "wlogic.js"].forEach(f => ok(shell.includes(f), f + " is in SHELL"));
shell.filter(f => f !== "./").forEach(f => ok(fs.existsSync(root + f), "SHELL file exists: " + f));
const tags = (file, base) => [...fs.readFileSync(root + file, "utf8").matchAll(/<script[^>]+src="([^"?]+)/g)].map(m => base + m[1]).filter(p => !/^https?:/.test(p));
[["index.html", ""], ["old.html", ""], ["new/index.html", "new/"]].forEach(([f, b]) => tags(f, b).map(p => p.replace(/^new\/\.\.\//, "")).forEach(p => ok(shell.includes(p), f + " loads " + p + " (in SHELL)")));
ok(/const CACHE = "wallet-v224"/.test(sw), "cache name is v221");
const old = fs.readFileSync(root + "old.html", "utf8");
ok(/shim\.js\?v=217/.test(old) && /safe\.js\?v=217/.test(old), "shim.js and safe.js carry the ?v bump");
console.log("ok - offline shell (" + n + " checks)");
