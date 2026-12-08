// Run: node tests/v221-errors.test.js. v221 "show the errors": status-line rules (2 h ago / 3 days), owner RPC returns nothing for non-owners and never a key,
// toast throttle (1 per failure type per minute), error wording (cause + fix, EN + AR), and the wiring in the app.
// The SQL part runs against a throw-away local Postgres when PGHOST/PGPORT are set (the fixture is tests/v221-sql-fixture.sql); the file checks always run.
const fs = require("fs"), assert = require("assert"), cp = require("child_process"), root = __dirname + "/../", WL = require(root + "wlogic.js");
let n = 0; const ok = (c, m) => { assert(c, m); n++; }, eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; };
const NOW = Date.parse("2026-12-08T12:00:00Z"), ago = ms => new Date(NOW - ms).toISOString(), H = 3600e3, D = 24 * H;

// ---- 1. status line ----
let s = WL.smsStatus({ last_at: ago(2 * H) }, NOW);
ok(s.state == "ok" && s.mins == 120, "2 h old = ok");
eq(WL.smsLine(s, false), "Last bank message: 2 h ago", "EN line: 2 h ago");
eq(WL.smsLine(s, true), "آخر رسالة بنك: قبل ساعتين", "AR line: 2 h ago (dual)");
eq(WL.smsLine(WL.smsStatus({ last_at: ago(30e3) }, NOW), false), "Last bank message: just now", "under 2 min = just now");
eq(WL.smsLine(WL.smsStatus({ last_at: ago(45 * 6e4) }, NOW), false), "Last bank message: 45 min ago", "minutes");
eq(WL.smsLine(WL.smsStatus({ last_at: ago(1 * D + H) }, NOW), true), "آخر رسالة بنك: أمس", "AR yesterday");
eq(WL.smsLine(WL.smsStatus({ last_at: ago(2 * D + 23 * H) }, NOW), false), "Last bank message: 2 days ago", "2 days 23 h is still ok");
s = WL.smsStatus({ last_at: ago(3 * D) }, NOW);
ok(s.state == "warn" && s.days == 3, "exactly 3 days = warning");
eq(WL.smsLine(s, false), "No bank message in 3 days: check your Shortcut", "EN warning");
eq(WL.smsLine(s, true), "ما وصلت رسالة بنك من 3 أيام: افحص الاختصار", "AR warning");
eq(WL.smsLine(WL.smsStatus({ last_at: ago(12 * D) }, NOW), true), "ما وصلت رسالة بنك من 12 يوم: افحص الاختصار", "AR: 12 يوم (singular after 10)");
ok(WL.smsStatus({ last_at: ago(3 * D - 6e4) }, NOW).state == "ok", "3 days minus 1 minute = still ok");
// never set up: no alarm, no line
for (const st of [null, undefined, {}, { last_at: null }, { last_at: "garbage" }, { last_at: null, key_day: "2026-12-08", key_n: 3 }]) { ok(WL.smsStatus(st, NOW).state == "none" && WL.smsLine(WL.smsStatus(st, NOW), false) == "", "no real message = no alarm: " + JSON.stringify(st)); }
// the app's own test uses the right key: key_day/key_n today must NOT turn an old last message into ok
ok(WL.smsStatus({ last_at: ago(5 * D), key_day: "2026-12-08", key_n: 9 }, NOW).state == "warn", "test traffic on the key does not hide a dead Shortcut");
ok(WL.smsStatus({ last_at: new Date(NOW + 9e5).toISOString() }, NOW).state == "ok", "a clock a bit in the future is ok, never negative");

// ---- 2. rejected-message view + SQL ----
const rows = [{ at: ago(H), reason: "wrong key", k: "ab12", key: "SECRETKEY" }, { at: ago(2 * D), reason: "empty key", k: "" }, { at: "bad", reason: "x" }, { at: ago(D), reason: "something new", user_id: "u" }];
const v = WL.rejectView(rows);
eq(v.map(x => Object.keys(x).sort().join()), ["ar,at,en", "ar,at,en", "ar,at,en"], "only time + reason survive (bad date dropped)");
ok(!JSON.stringify(v).includes("ab12") && !JSON.stringify(v).includes("SECRETKEY"), "no key, not even 4 characters, reaches the view");
ok(v[0].en == "Wrong key" && v[1].ar == "ما انرسل مفتاح" && v[2].en == "Rejected", "reason wording");
eq(WL.rejectView(null), [], "bad input = nothing");
const sql = fs.readFileSync(root + "supabase/v221-sms-status.sql", "utf8"), code = sql.replace(/--.*$/gm, "");
ok(/create or replace function public\.admin_sms_rejects\(\)/.test(code) && /returns table\(at timestamptz, reason text\)/.test(code), "owner RPC returns only at + reason");
ok(/exists \(select 1 from private\.admins a where a\.user_id = auth\.uid\(\)\)/.test(code) && /auth\.uid\(\) is not null/.test(code), "owner RPC checks private.admins and a signed-in caller");
ok(!/\br\.k\b|\bk\b\s*(,|from)|select \*|r\.\*/.test(code.split("create or replace function public.admin_sms_rejects")[1]), "owner RPC never selects the key column");
ok((code.match(/security definer set search_path = public, private/g) || []).length == 2, "both functions: security definer + fixed search_path");
ok(/revoke all on function public\.my_sms_status\(\) from public, anon;\s*grant execute on function public\.my_sms_status\(\) to authenticated;/.test(code) && /revoke all on function public\.admin_sms_rejects\(\) from public, anon;\s*grant execute on function public\.admin_sms_rejects\(\) to authenticated;/.test(code), "revoke from public/anon, grant to authenticated only");
ok(/user_id = auth\.uid\(\)/.test(code) && !/\bkey\b/.test(code.replace(/sms_keys|key_day|key_n|the key/g, "")), "my_sms_status filters by the caller and never selects the key");
ok(!/\b(insert|update|delete|drop|alter|truncate)\b/i.test(code), "read-only");
if (process.env.PGHOST && process.env.PGPORT) {
  const psql = (q, who) => { const r = cp.spawnSync("psql", ["-U", "postgres", "-v", "ON_ERROR_STOP=1", "-At", "-F", "|", "-c", (who === undefined ? "" : "set role authenticated; select set_config('request.jwt.sub','" + who + "',false);") + q], { encoding: "utf8" }); if (r.status) throw new Error(r.stderr); return r.stdout.trim().split("\n").filter(x => x && !x.startsWith("SET") && !/^[0-9a-f-]{36}$/.test(x) && x != "").filter(x => x != who); };
  const file = f => { const r = cp.spawnSync("psql", ["-U", "postgres", "-v", "ON_ERROR_STOP=1", "-q", "-f", f], { encoding: "utf8" }); if (r.status) throw new Error(r.stderr); };
  file(root + "tests/v221-sql-fixture.sql"); file(root + "supabase/v221-sms-status.sql"); file(root + "supabase/v221-sms-status.sql"); // twice = safe to re-run
  const OWNER = "00000000-0000-0000-0000-0000000000aa", U1 = "00000000-0000-0000-0000-000000000001", U2 = "00000000-0000-0000-0000-000000000002", U3 = "00000000-0000-0000-0000-000000000003";
  eq(psql("select reason from admin_sms_rejects() order by at desc", OWNER), ["wrong key", "empty key"], "owner sees the 2 rejects inside 14 days (the 20-day one is hidden), reason only");
  eq(psql("select count(*) from admin_sms_rejects()", U1), ["0"], "non-owner gets NOTHING");
  eq(psql("select count(*) from admin_sms_rejects()", ""), ["0"], "signed-out caller gets NOTHING");
  eq(psql("select * from admin_sms_rejects()", OWNER).join("\n").match(/ab12|zz99/), null, "owner rows contain no key characters");
  eq(psql("select count(*) from public.my_sms_status()", U3), ["1"], "a user with no rows still gets one status row");
  const st1 = psql("select extract(epoch from (now() - last_at))::int / 3600, key_n from my_sms_status()", U1)[0].split("|");
  ok(st1[0] == "5" && st1[1] == "4", "user 1: last REAL message ~5 h ago (the TEST CHECK row from 1 min ago is ignored), key_n 4");
  eq(psql("select last_at is null from my_sms_status()", U2), ["t"], "user 2: only a test row = no real message");
  eq(psql("select count(*) from my_sms_status()", ""), ["0"], "signed-out caller gets nothing from my_sms_status");
  let denied = false; try { psql("select * from public.admin_sms_rejects()", undefined); const r = cp.spawnSync("psql", ["-U", "postgres", "-At", "-c", "set role anon; select * from public.admin_sms_rejects()"], { encoding: "utf8" }); denied = r.status != 0 && /permission denied/.test(r.stderr); } catch (e) { denied = true; }
  ok(denied, "anon cannot even call the owner RPC");
} else console.log("(SQL run skipped: set PGHOST/PGPORT for a local Postgres)");

// ---- 3. toast throttle ----
let clock = 1e6; const g = WL.makeGate(60000, () => clock);
ok(g.allow("save") && !g.allow("save"), "second save-error toast in the same minute is dropped");
ok(g.allow("sync"), "another failure type is shown at once");
clock += 59999; ok(!g.allow("save"), "59.999 s later: still dropped");
clock += 1; ok(g.allow("save") && !g.allow("save"), "after 60 s: shown again, then throttled again");
const g2 = WL.makeGate(); ok(g2.allow("a") && !g2.allow("a"), "default window works");

// ---- 4. wording ----
let t = WL.errText("save", { net: true }, true);
ok(t.cause == "offline" && /^Couldn't save: no internet/.test(t.en) && /^ما انحفظ: ما فيه إنترنت/.test(t.ar), "save offline: cause + fix, EN + AR");
t = WL.errText("sync", new TypeError("Failed to fetch"), true);
eq(t.en, "Couldn't sync: no internet. It will send when you're back online.", "sync offline keeps the user's own text");
ok(WL.errText("queue", null, false).cause == "offline", "navigator offline");
ok(WL.errCause({ code: "session_expired" }) == "signin" && WL.errCause({ code: "rate_limited" }) == "rate" && WL.errCause({ code: "too_big" }) == "big" && WL.errCause({ code: "upstream_error" }) == "server" && WL.errCause({ code: "conflict" }) == "conflict" && WL.errCause(new Error("boom"), true) == "other", "causes");
ok(WL.errCause({ message: "JWT expired", code: "PGRST301" }) == "signin", "expired token = signed out");
eq(WL.errText("bill", { code: "rate_limited" }, true).en, "Couldn't read the bill: too many requests. Wait 1 min, then retry.", "bill rate limit");
ok(/^Couldn't read the statement: file too big/.test(WL.errText("stmt", { code: "too_big" }, true).en), "statement too big");
["save", "bill", "stmt", "sms", "ask", "sync", "queue", "load"].forEach(k => ["offline", "signin", "rate", "big", "server", "conflict", "other"].forEach(c => { const e = c == "offline" ? { net: 1 } : c == "signin" ? { code: "session_expired" } : c == "rate" ? { code: "rate_limited" } : c == "big" ? { code: "too_big" } : c == "server" ? { code: "upstream_error" } : c == "conflict" ? { code: "conflict" } : {}; const x = WL.errText(k, e, true); ok(x.en.includes(": ") && x.ar.includes(": ") && !/undefined|\[object/.test(x.en + x.ar) && x.en.split(" ").length < 22, k + "/" + c + ": complete, short, no blame"); }));

// ---- 5. wiring ----
const app = fs.readFileSync(root + "new/app.js", "utf8"), idx = fs.readFileSync(root + "index.html", "utf8"), wd = fs.readFileSync(root + "wdata.js", "utf8");
ok(!/toast\(tx\("Couldn't save/.test(app) && !/Expense not saved/.test(app), "no generic 'Couldn't save' toast is left: every save failure goes through failT (cause + fix)");
ok(/const failT=window\._fail=\(kind,e\)=>\{try\{wlog\("fail "\+kind,e\);if\(gate\.allow\(kind\)\)toast\(esc\(errTx\(kind,e\)\),3600\)/.test(app), "failT: logs, throttled per kind, longer toast");
ok(/window\._noteT=/.test(app) && /note:\(e,a\)=>\{try\{window\._noteT\?/.test(app), "wdata notes (offline, conflict, queue) are throttled too");
ok(/failT\("sms",e\)/.test(app) && /\("sync",e\)/.test(app) && /\("queue",e\)/.test(app) && /\("load",e\)/.test(app), "AI read, sync, offline queue and load failures are shown");
ok(/errTx\("bill",e\)/.test(app) && /errTx\("stmt",e\)/.test(app), "bill + statement panels use the same wording");
ok(/sb\.rpc\("my_sms_status"\)/.test(app) && /WL\.smsStatus\(st\)/.test(app) && /lastSms:lastSmsT/.test(app), "status from my_sms_status, falls back to the own newest real row");
ok(/sb\.rpc\("admin_sms_rejects"\)/.test(app) && /WL\.rejectView\(data\)/.test(app), "owner list goes through rejectView");
ok(/smsSt\.state!="warn"/.test(app) && /id="ssms"/.test(app), "Home shows the warning only; Settings shows ok + warning");
ok(/wlogic\.js\?v=221/.test(idx) && /wdata\.js\?v=221/.test(idx) && /new\/app\.js\?v=109/.test(idx) && /new\/style\.css\?v=85/.test(idx), "index.html ?v bumped");
ok(/could not be saved|refused by the server/.test(wd) && !/rejected"\) \+ "\)\."/.test(wd), "queue-failure note says cause + fix");
console.log("ok - v221 show the errors (" + n + " checks)");
