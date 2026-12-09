// v229 R1: one 0.4 s curve (TL + CSS) and the Forsa sheet (#fw) grows out of its card, with the dim layer.
const fs=require("fs"),path=require("path"),assert=require("assert");
const rd=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const app=rd("new/app.js"),css=rd("new/style.css"),sw=rd("sw.js"),idx=rd("index.html");
// 1 shared curve: JS bezier equals the CSS curve, 0.4 s everywhere
const m=app.match(/const bz=[^\n]*?,ezc=bz\(\.3,\.6,\.2,1\)/);assert.ok(m,"ezc = bezier(.3,.6,.2,1)");
const ezc=new Function(m[0].replace(/^const /,"var ")+";return ezc")();
assert.strictEqual(ezc(0),0);assert.strictEqual(ezc(1),1);
let prev=0;for(let i=1;i<=100;i++){const v=ezc(i/100);assert.ok(v>=prev&&v<=1,"monotonic, no overshoot");prev=v}
assert.ok(ezc(.5)>.8&&ezc(.1)>.1,"ease-out shape");
assert.ok(/TL=\{tap:1e9,open:\.4,close:1e9,cd:\.4\}/.test(app),"TL 0.4/0.4");
assert.ok(/const op=t<TL\.tap\?0:t<TL\.close\?ezc\(/.test(app)&&/1-ezc\(\(t-TL\.close\)\/TL\.cd\)/.test(app),"card timeline uses ezc");
assert.ok(/#fdim\{[^}]*transition:opacity \.4s cubic-bezier\(\.3,\.6,\.2,1\)/.test(css),"dim on the shared curve");
// 2 Forsa grows from its card
assert.ok(/MS=400/.test(app)&&/clip-path \$\{MS\}ms \$\{EZ\}/.test(app),"clip-path 400 ms");
assert.ok(/const fwRect=/.test(app)&&/a\.top-c\.top\)\/k.*c\.right-a\.right\)\/k.*c\.bottom-a\.bottom\)\/k.*a\.left-c\.left\)\/k/.test(app),"rect math from physical rects (RTL safe) divided by app scale");
assert.ok(!/#fw\{[^}]*translateY/.test(css),"old slide-up removed from #fw");
assert.ok(/#fw\.grow>\*\{opacity:0\}/.test(css),"content fades in after the box starts");
// 3 reduced motion
assert.ok(/RMF=\(\)=>matchMedia\("\(prefers-reduced-motion: reduce\)"\)/.test(app)&&/TL\.open=TL\.cd=RMF\(\)\?\.01:\.4/.test(app),"cards: RM = no travel");
assert.ok(/const fwOpen=[^\n]*\n?[^\n]*if\(RMF\(\)\)\{fw\.style\.clipPath="";fw\.classList\.remove\("grow"\);return\}/.test(app),"fw open: RM = just appears");
assert.ok(/const fwShut=[^\n]*if\(RMF\(\)\)\{fwEnd\(\);return\}/.test(app),"fw close: RM = immediate");
assert.ok(/prefers-reduced-motion:reduce\)\{#fdim,\.hd,#fw>\*\{transition:none\}/.test(css),"css RM");
// 4 the v228 _fwOn trap on EVERY close path (user close, programmatic close, timer fallback, rebuild, re-open)
const shut=app.match(/const fwShut=[^\n]*\n[^\n]*/)[0],end=app.match(/const fwEnd=[^\n]*/)[0];
assert.ok(/window\._fwOn=0/.test(shut),"close click path resets _fwOn");
assert.ok(/window\._fwOn=0/.test(end),"timer-fallback / end path resets _fwOn");
assert.ok(/fw\._t=setTimeout\(fwEnd,MS\+40\)/.test(shut),"close has a timer fallback (no transitionend needed)");
assert.ok(/\.cwb"\)\.onclick=\(\)=>\{fwShut\(\);tab\(ti\)\}/.test(app),"the only user close goes through fwShut");
assert.ok(/setTimeout\(\(\)=>fw\.querySelector\("\.cwb"\)\.click\(\),380\)/.test(app),"programmatic close (swipe done) clicks .cwb = same path");
assert.strictEqual((app.match(/fw\.classList\.remove\("on"/g)||[]).length,1,"one place removes .on (fwEnd)");
assert.ok(/setTimeout\(\(\)=>\{fwEnd\(\);try\{sessionStorage.removeItem\("w-ui"\)\}catch\(e\)\{\}start\(model/.test(app),"daily-deal close (dMode 3) calls fwEnd (no timer left on the old #fw), then rebuilds");
assert.ok(/function start\(m,soft\)\{window\._fwOn=0;/.test(app),"rebuild path resets _fwOn");
assert.ok(/const fwOpen=\(\)=>\{clearTimeout\(fw\._t\)/.test(app),"re-open cancels a pending close timer (rapid tap)");
assert.ok(!/window\._fwOn=1[^;]*;[^\n]*window\._fwOn=1/.test(app),"_fwOn set once");
// 5 state on the element: a rebuild replaces #app, so #fw, #fdim and its timer state are new
assert.ok(/app\.innerHTML=`<div id="band"/.test(app)&&/app\.insertAdjacentHTML\("beforeend",`<div id="fw"/.test(app),"#fw is created per build");
// 6 versions
assert.ok(/CACHE = "wallet-v229"/.test(sw),"sw v229");
assert.ok(/new\/app\.js\?v=115/.test(idx)&&/new\/style\.css\?v=89/.test(idx),"?v bumped");
// round 2 (Mizan): stale-timer trap + close finish
assert.ok(/if\(fw\.isConnected\)window\._fwOn=0/.test(app),"fwEnd resets _fwOn only for a connected #fw (stale timer of a replaced sheet is harmless)");
assert.ok(!/fwShut\(\);try\{sessionStorage/.test(app),"dMode 3 never arms a close timer on the sheet that start() replaces");
assert.ok(/fw\.classList\.add\("shut"\)/.test(app)&&/#fw\.shut>\*\{opacity:0/.test(css),"close: sheet content fades out first");
assert.ok(/opacity \.26s ease \.12s`/.test(app)&&/fw\.style\.opacity="0"/.test(app)&&/fw\.style\.opacity=""/.test(end),"close: box fades into the card at the end, fwEnd restores it");
console.log("v229 motion R1: all ok");
