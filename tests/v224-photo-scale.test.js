// v224 (Beshr 8 Dec "out of scale"): tall photos must not stretch a Store tile, and edge-to-edge panda.sa packshots get the same white margin as Tamimi's.
const fs=require("fs"),path=require("path"),assert=require("assert");
const css=fs.readFileSync(path.join(__dirname,"../new/style.css"),"utf8");
assert.ok(/\.pti>img\{position:absolute;inset:0/.test(css),"tile photo is taken out of the size flow");
assert.ok(/\.pti img\[src\*="todoorstep\.com"\]\{padding:11%\}/.test(css),"panda.sa photos get a margin in tiles");
assert.ok(/\.hph img\[src\*="todoorstep\.com"\]\{object-fit:contain/.test(css),"Home card does not crop panda.sa photos");
console.log("v224 photo scale: 3/3 ok");
