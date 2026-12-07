// Run: node tests/v218-wiring.test.js. v218 wiring: the three features use wlogic.js, go through wdata.js for saves, keep no file, and load in the right order.
const fs = require("fs"), assert = require("assert"), root = __dirname + "/../";
const app = fs.readFileSync(root + "new/app.js", "utf8"), ob = fs.readFileSync(root + "new/onboard.js", "utf8"), idx = fs.readFileSync(root + "index.html", "utf8"), sw = fs.readFileSync(root + "sw.js", "utf8");
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(/wlogic\.js\?v=218"><\/script><script src="new\/onboard\.js\?v=16"><\/script><script src="new\/app\.js\?v=106"/.test(idx), "index.html loads wlogic.js before onboard.js and app.js; ?v bumped");
ok(/"wlogic\.js"/.test(sw) && /CACHE = "wallet-v218"/.test(sw), "wlogic.js in SHELL; cache v218");
// 1. cheaper elsewhere
ok(/WL\.cheaperElsewhere\(items,bs\.value,recent,m\.today\)/.test(app) && !/cheaperElsewhere\([^)]*m\.community/.test(app), "bill line uses only the 14-day RPC rows, never the 120-day community list");
ok(/sb\.rpc\("community_prices_recent",\{days:14\}\)/.test(app) && /if\(r\.error\|\|!Array\.isArray\(r\.data\)\)return \[\];/.test(app) && /catch\(e\)\{return \[\]\}/.test(app), "missing RPC / error / odd answer = no rows = no line (fails closed)");
ok(/WL\.recentRows\(r\.data,ymd\(new Date\(\)\)\)/.test(app), "RPC rows go through WL.recentRows (null date = window start)");
const sql = fs.readFileSync(root + "supabase/v218-recent-prices.sql", "utf8");
ok(/create or replace function public\.community_prices_recent\(days int default 14\)/.test(sql) && /security definer/.test(sql) && /\bstable\b/.test(sql), "SQL: new stable security definer function, days default 14");
ok(!/\b(insert|update|delete|drop|alter|truncate)\b/i.test(sql.replace(/--.*$/gm, "")) && !/function public\.community_prices\(/.test(sql), "SQL: read-only, community_prices() untouched");
ok(/revoke all on function public\.community_prices_recent\(int\) from public, anon;\s*grant execute on function public\.community_prices_recent\(int\) to authenticated;/.test(sql), "SQL: authenticated only");
ok(/price_sharers\(\)/.test(sql) && /\(online\)/.test(sql) && /price_sensitive/.test(sql) && /d\.user_id <> auth\.uid\(\)/.test(sql), "SQL: same sharer, online, sensitivity, other-user filters");
ok(/greatest\(1, least\(coalesce\(days, 14\), 120\)\)/.test(sql) && /order by lk, lower\(trim\(coalesce\(store, ''\)\)\), price asc, date desc/.test(sql), "SQL: window filter on the row date; price and date come from the same (lowest) row");
ok(/class="bcheap" hidden/.test(app) && /bs\.oninput=cs/.test(app), "line is hidden unless there is a saving; recomputed when the store is edited");
ok(/cheaper at <bdi>/.test(app) && /أرخص في <bdi>/.test(app), "line has EN and AR text");
// 2. setup steps
ok(/WL\.setupSteps\(/.test(ob) && /class="gsteps"/.test(ob) && /role="checkbox"/.test(ob), "guide draws numbered steps from WL.setupSteps");
ok(/ctx\.lastSms\(\)/.test(ob) && /Connected ✓/.test(ob) && /Waiting for your first bank message/.test(ob), "live waiting -> connected check kept");
ok(/data-a="test"/.test(ob) && /tst=good\?"ok":"fail"/.test(ob), "send a test button drives the test state");
ok(!/WOB\.guide.*(billing|premium|paid)/i.test(ob + app), "no paywall words on the guide");
// 3. statement check
ok(/async function readStatement\(f\)/.test(app) && /"quick"\);\n return WL\.cleanLines/.test(app), "statement is read on the quick tier, lines cleaned by wlogic");
ok(/WL\.matchStatement\(lines,m\.ex\)\.missing/.test(app), "missing lines come from matchStatement against the app's own costs");
ok(/await addCost\(l\.amount,/.test(app) && /put\("expenses",newId\(\)/.test(app), "one tap adds through addCost -> put -> wdata.js");
const sheet = app.slice(app.indexOf("const stmtSheet="), app.indexOf("// ---- bank messages, fully automatic"));
ok(sheet.length > 500 && !/\bput\(|sb\.from|\.upsert|\.insert|localStorage|sessionStorage|indexedDB/.test(sheet), "the sheet itself saves nothing and stores nothing (only the Add tap, via addCost)");
ok((sheet.match(/addCost\(/g) || []).length === 1, "addCost is called in exactly one place: the Add button");
const rs = app.slice(app.indexOf("async function readStatement"), app.indexOf('// Forsa "Added"'));
ok(!/localStorage|sessionStorage|indexedDB|\.upsert|put\(/.test(rs), "readStatement keeps nothing");
ok(/id="sstmt"/.test(app) && /getElementById\("sstmt"\)\.onclick/.test(app), "Settings has the entry");
ok(/فحص كشف الحساب/.test(app) && /Statement check/.test(app), "EN and AR title");
ok(/case when g\.people >= 2 then b\.date else null end/.test(sql), "SQL: date only when 2+ people, else null");
console.log("ok - v218 wiring (" + n + " checks)");
