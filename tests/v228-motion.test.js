// v228 (Beshr 9 Dec): the 3 motion glitches. Keep the short animations, remove the empty frames.
const fs=require("fs"),path=require("path"),assert=require("assert");
const app=fs.readFileSync(path.join(__dirname,"../new/app.js"),"utf8"),css=fs.readFileSync(path.join(__dirname,"../new/style.css"),"utf8");
// 1 close: page content stays visible while the card shrinks (children are not forced to 0 when closing)
assert.ok(/const q=!f\?0:closing\?1:cl\(/.test(app),"close keeps content visible");
assert.ok(/pg\.style\.opacity=!f\?0:closing\?ez\(cl\(\(op-0\.05\)\/0\.45\)\)/.test(app),"close fades the page box with the card");
// 2 open: box and content start together (no stagger delay before the content)
assert.ok(/:cl\(\(since-0\.12\)\/0\.25\);e\.style\.opacity/.test(app),"open: content fades with its box");
assert.ok(!/since-0\.2-0\.07\*n/.test(app),"old delayed stagger gone");
// 3 Forsa sheet dims Home and fades the Home heading
assert.ok(/id="fdim"/.test(app)&&/fd\.classList\.add\("on"\)/.test(app)&&/fd\.classList\.remove\("on"\)/.test(app),"fdim on open/close");
assert.ok(/window\._fwOn\?0:/.test(app),"hd fades while sheet is open");
assert.ok(/#fdim\{[^}]*z-index:39/.test(css)&&/#fdim\.on\{opacity:1\}/.test(css),"fdim css under #fw (z 40)");
assert.ok(/prefers-reduced-motion:reduce\)\{#fdim,\.hd,#fw>\*\{transition:none\}/.test(css),"reduced motion kept");
// durations unchanged
assert.ok(/TL=\{tap:1e9,open:\.4,close:1e9,cd:\.4\}/.test(app),"v229: one 0.4 s duration");
assert.ok(/CACHE = "wallet-v2\d\d"/.test(fs.readFileSync(path.join(__dirname,"../sw.js"),"utf8")),"cache version set");
// Mizan round 2: start() resets _fwOn, so a rebuild (after Today's best deal, or softApply) never leaves .hd at opacity 0
assert.ok(/function start\(m,soft\)\{window\._fwOn=0;/.test(app),"start() resets _fwOn");
console.log("v228 motion: 10/10 ok");
