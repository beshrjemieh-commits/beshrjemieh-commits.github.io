// Run: node tests/v231-groc-search.test.js. v231 (Beshr 2026-12-12): a search bar inside the Groceries page, same matcher (WL.srchFind) and tiles as the Store search.
const fs = require("fs"), assert = require("assert"), root = __dirname + "/../";
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const app = fs.readFileSync(root + "new/app.js", "utf8"), css = fs.readFileSync(root + "new/style.css", "utf8"), sw = fs.readFileSync(root + "sw.js", "utf8"), idx = fs.readFileSync(root + "index.html", "utf8");
const win = app.slice(app.indexOf('app.insertAdjacentHTML("beforeend",`<div id="cw"'), app.indexOf("// ---- v222 Store search: live matches"));
ok(win.length > 1000, "category window block found");
ok(/<div class="cwc"><\/div><div class="cwsb" style="display:none"><label class="sbi">/.test(win), "bar sits under the category chips, hidden until a category is filled");
ok(/id="cwq" type="search"/.test(win) && /id="cwx" class="sbc" hidden/.test(win), "input + clear button");
ok(/Search groceries/.test(win) && /دوّر في البقالة/.test(win), "placeholder EN + AR");
ok(/csb\.style\.display=cur\.k=="groc"\?"":"none"/.test(win), "bar shows on Groceries only");
const run = win.slice(win.indexOf("const crun="), win.indexOf("cq.oninput=crun"));
ok(/WL\.srchFind\(v,rows,SYN\)/.test(run), "same matcher as the Store search");
ok(/cur\.mine\.concat\(cur\.oth\)/.test(run), "searches my items + other shoppers in Groceries");
ok(/hit\.map\(tile\)/.test(run), "same tiles as the page");
ok(/if\(!v\)\{fill\(cur\.k\);return\}/.test(run), "empty bar = normal page back");
ok(/seg\.style\.display="none";tabs\.style\.display="none"/.test(run), "tabs and My items toggle hide while searching");
ok(/No match/.test(run) && /ما لقينا شي/.test(run), "empty result EN + AR");
ok(!/readBill|\bput\(|saveShop|sb\.from|\.insert\(|\.upsert\(|localStorage|sessionStorage/.test(run), "search never saves anything");
ok(/if\(k!=\(cur&&cur\.k\)\)\{who="m";cq\.value="";cx\.hidden=true\}/.test(win), "switching category clears the bar");
ok(/const shut=\(\)=>\{cq\.value="";cx\.hidden=true;cq\.blur\(\);/.test(win), "closing the page clears the bar");
ok(/if\(cur\.k=="groc"&&cq\.value\.trim\(\)\)crun\(\)\};/.test(win), "a redraw keeps the results while a word is typed");
ok(/\.cwsb\{[^}]*flex:none/.test(css) && /\.sbi input\{[^}]*font-size:16px/.test(css), "bar styled; 16px input (no iOS zoom)");
// a tile tapped in the results still opens its product page: body.onclick=tclick finds it in cur
ok(/body\.onclick=tclick/.test(win) && /x=cur\.mine\.concat\(cur\.oth\)\.find\(y=>y\.t==t&&y\.k==k\)/.test(win), "result tiles open the product page");
ok(/CACHE = "wallet-v231"/.test(sw), "sw v231");
ok(/new\/app\.js\?v=117/.test(idx) && /new\/style\.css\?v=90/.test(idx), "?v bumped");
console.log("v231 groceries search: " + n + " checks passed");
