// Run: node tests/v221-errors.test.js. v221 "show the errors": status-line rules (2 h ago / 3 days), owner RPC returns nothing for non-owners and never a key,
// toast throttle (1 per failure type per minute), error wording (cause + fix, EN + AR), and the wiring in the app.
// The SQL part runs against a throw-away local Postgres when PGHOST/PGPORT are set (the fixture is tests/v221-sql-fixture.sql); the file checks always run.
const fs = require("fs"), assert = require("assert"), cp = require("child_process"), root = __dirname + "/../", WL0 = require(root + "wlogic.js"), WL = process.env.V221_ALL ? new Proxy(WL0, { get: (t, k) => k in t ? t[k] : () => undefined }) : WL0;
// V221_ALL=1 lists every failing check instead of stopping at the first (used to show which checks fail on the old commit)
let n = 0; const bad = [], soft = !!process.env.V221_ALL, run1 = f => { if (!soft) return f(); try { f(); } catch (e) { bad.push(e.message.split("\n")[0]); } };
const ok = (c, m) => { run1(() => assert(c, m)); n++; }, eq = (a, b, m) => { run1(() => assert.deepStrictEqual(a, b, m)); n++; };
(async () => {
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
ok((code.match(/security definer set search_path = public, private, pg_temp/g) || []).length == 2, "both functions: security definer + fixed search_path with pg_temp last");
ok(/revoke all on function public\.my_sms_status\(\) from public, anon;\s*grant execute on function public\.my_sms_status\(\) to authenticated;/.test(code) && /revoke all on function public\.admin_sms_rejects\(\) from public, anon;\s*grant execute on function public\.admin_sms_rejects\(\) to authenticated;/.test(code), "revoke from public/anon, grant to authenticated only");
ok(/user_id = auth\.uid\(\)/.test(code) && !/\bkey\b/.test(code.replace(/sms_keys|key_day|key_n|the key/g, "")), "my_sms_status filters by the caller and never selects the key");
ok(/from public\.app_docs d/.test(code) && /left join public\.sms_keys k/.test(code) && !/\b(from|join) (app_docs|sms_keys)\b/.test(code), "tables are schema-qualified");
ok(/d\.id ~ '\^sms-\(\[0-9a-f\]\{16\}\$\|ai-\|chk-\)'/.test(code) && /case when k\.day is null then null/.test(code), "only rows log_sms wrote count; key never used = nothing");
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
  ok(st1[0] == "3" && st1[1] == "4", "user 1: last REAL message ~3 h ago (the TEST CHECK row from 1 min ago is ignored), key_n 4");
  eq(psql("select last_at is null from my_sms_status()", U2), ["t"], "user 2: only a test row = no real message");
  eq(psql("select last_at is null from my_sms_status()", "00000000-0000-0000-0000-000000000004"), ["t"], "user 4: key never used + a pasted message = nothing to warn about (pasting does not create a status)");
  eq(psql("select (extract(epoch from (now() - last_at))/86400)::int from my_sms_status()", "00000000-0000-0000-0000-000000000005"), ["5"], "user 5: a paste 10 minutes ago does NOT hide the 5-day-old Shortcut silence");
  eq(psql("select (extract(epoch from (now() - last_at))/3600)::int from my_sms_status()", U1), ["3"], "user 1: the AI-read Shortcut row (sms-ai-...) counts and is the newest");
  eq(psql("select count(*) from my_sms_status()", ""), ["0"], "signed-out caller gets nothing from my_sms_status");
  let denied = false; try { psql("select * from public.admin_sms_rejects()", undefined); const r = cp.spawnSync("psql", ["-U", "postgres", "-At", "-c", "set role anon; select * from public.admin_sms_rejects()"], { encoding: "utf8" }); denied = r.status != 0 && /permission denied/.test(r.stderr); } catch (e) { denied = true; }
  ok(denied, "anon cannot even call the owner RPC");
} else console.log("(SQL run skipped: set PGHOST/PGPORT for a local Postgres)");

// ---- 2b. which rows count ----
["sms-0123456789abcdef", "sms-ai-raw-9", "sms-chk-chk-ab"].forEach(i => ok(WL.isShortcutId(i), "Shortcut/AI/check row counts: " + i));
["m4x9k2abcdefgh", "sms-0123456789abcdeg", "sms-0123456789abcdef0", "xsms-0123456789abcdef", "", null, undefined].forEach(i => ok(!WL.isShortcutId(i), "pasted / odd row does not count: " + i));
{ const lines = require("fs").readFileSync(root + "new/app.js", "utf8"); ok(/like\("id","sms-%"\)/.test(lines) && /WL\.isShortcutId\(d\.id\)/.test(lines), "client fallback (lastSmsT, also the guide's 'Connected' check) counts Shortcut rows only"); }

// ---- 3. toast throttle ----
let clock = 1e6; const g = WL.makeGate(60000, () => clock);
ok(g.allow("save") && !g.allow("save"), "second save-error toast in the same minute is dropped");
ok(g.allow("sync"), "another failure type is shown at once");
clock += 59999; ok(!g.allow("save"), "59.999 s later: still dropped");
clock += 1; ok(g.allow("save") && !g.allow("save"), "after 60 s: shown again, then throttled again");
const g2 = WL.makeGate(); ok(g2.allow("a") && !g2.allow("a"), "default window works");

ok(WL.gateKey("save", "offline") === null && WL.gateKey("save", "other") === null && WL.gateKey("bill", "rate") === null && WL.gateKey("stmt", "big") === null && WL.gateKey("ask", "other") === null, "a direct tap (save, bill, statement, ask) is never throttled");
ok(WL.gateKey("sync", "offline") === "offline" && WL.gateKey("load", "offline") === "offline" && WL.gateKey("queue", "offline") === "offline", "background offline failures share ONE gate");
ok(WL.gateKey("sms", "other") === "sms" && WL.gateKey("sync", "server") === "sync", "other background failures: one gate per kind");

// ---- 3b. the real toast/failT/_noteT code from app.js, run against a fake screen ----
{ const src = fs.readFileSync(root + "new/app.js", "utf8"), a = src.indexOf("const toast=window._toast="), b = src.indexOf("\n", src.indexOf("window._noteT=", a));
  ok(a > 0 && b > a, "toast block found");
  const mkEnv = (online = true) => { const shown = [], app = { insertAdjacentHTML(_, h) { const m = /data-tk="([^"]*)"/.exec(h); shown.push({ tk: m && m[1], h, gone: false, dataset: { tk: m && m[1] }, remove() { this.gone = true; } }); }, querySelectorAll() { return shown.filter(x => !x.gone); }, querySelector() { const v = shown.filter(x => !x.gone); return v[v.length - 1]; } };
    let t = 1e6; const gateClock = () => t; const WLx = Object.assign({}, WL, { makeGate: ms => WL.makeGate(ms, gateClock) });
    const f = new Function("app", "WL", "AR", "wlog", "esc", "navigator", "setTimeout", "window", src.slice(a, b) + "; return {failT, toast};"), win = {};
    const r = f(app, WLx, false, () => {}, x => String(x), { onLine: online }, () => 0, win);
    return { r, win, shown, live: () => shown.filter(x => !x.gone), tick: ms => { t += ms; } }; };
  // 2. a second failed Save tap is shown (never throttled); the old failure toast is replaced, not stacked
  let E = mkEnv(); E.win._fail("save", new Error("x")); E.win._fail("save", new Error("y")); ok(E.shown.length == 2 && E.live().length == 1, "2nd failed Save tap shows a toast (and replaces the first)");
  E = mkEnv(); for (let i = 0; i < 5; i++) E.win._fail("save", { net: true }); ok(E.shown.length == 5, "5 failed taps in a row: 5 toasts, none swallowed");
  // background kinds are throttled once per minute
  E = mkEnv(); E.win._fail("sms", new Error("x")); E.win._fail("sms", new Error("x")); ok(E.shown.length == 1, "background AI-read failure: one toast per minute"); E.tick(60000); E.win._fail("sms", new Error("x")); ok(E.shown.length == 2, "...and again after a minute");
  // 4. conflict: wdata's note is the one toast; the failT that follows adds nothing; notes are never merged by a shared prefix
  E = mkEnv(); E.win._noteT("Changed on another device, reloaded. Please try again.", "x"); E.win._fail("save", { code: "conflict" }); ok(E.shown.length == 1, "note + failT for one conflict = ONE toast");
  E = mkEnv(); E.win._noteT("Changed on another device, reloaded. Please try again.", "a"); E.win._noteT("Changed on another device, reloaded. Both changes were kept.", "b"); ok(E.shown.length == 2, "two different notes with the same first 24 characters both show");
  E = mkEnv(); E.win._noteT("Changed on another device, reloaded. Please try again.", "a"); E.win._noteT("Changed on another device, reloaded. Please try again.", "a"); ok(E.shown.length == 2 && E.live().length == 1, "a repeated conflict note still shows (replacing the first)");
  // 3. offline noise: one shared offline gate for wdata's offline notes and sync/load failures
  E = mkEnv(false); E.win._noteT("Saved on this phone. It will sync when you are back online.", "x", "offline"); E.win._fail("sync", { net: true }); E.win._fail("load", { net: true }); E.win._noteT("You are offline. Showing what was saved on this phone.", "y", "offline"); ok(E.shown.length == 1, "offline note + sync + load + second note within a minute = ONE toast");
  E.tick(60000); E.win._fail("sync", { net: true }); ok(E.shown.length == 2, "offline is said again after a minute");
  // 3b. wdResume: offline with nothing waiting = silent; offline with a queue = told (once); online failure = told
  const rs = src.indexOf("let _wr=0;async function wdResume"), re = src.indexOf("\n", rs), rcode = src.slice(rs, re);
  const run = async (online, pending, err) => { const calls = []; const f = new Function("CUID", "WD", "load", "softApply", "WL", "navigator", "window", "wlog", rcode + "; return wdResume;");
    const w = f("u", { flush: async () => 0, changed: async () => { throw err; }, pending: () => pending }, async () => ({}), () => {}, WL, { onLine: online }, { _fail: (k, e) => calls.push(k) }, () => {}); await w(true); return calls; };
  eq(await run(false, 0, new TypeError("Failed to fetch")), [], "focus while offline, nothing queued: no toast");
  eq(await run(false, 2, new TypeError("Failed to fetch")), ["sync"], "offline with saves waiting: told");
  eq(await run(true, 0, { code: "upstream_error" }), ["sync"], "online sync failure: told"); }

// ---- 3c. wdata: a save is always stamped later than the version it replaces ----
{ const makeServer = require("./_fake-supabase.js"); global.navigator = { onLine: true }; global.CustomEvent = function (n, o) { this.type = n; this.detail = o && o.detail; }; global.dispatchEvent = () => {}; require("./_fake-idb.js");
  const WData = require(root + "wdata.js"), srv = makeServer(); srv.set("settings", "profile", { payday: 27 });
  const W = WData({ from: srv.from }, { uid: () => "stampuser", note() {}, conflict() {} }); await W.rows(["settings"]);
  const real = Date.now; Date.now = () => 1.8e12; try { await W.put("settings", "profile", { payday: 25 }); const t1 = srv.get("settings", "profile").updated_at; await W.put("settings", "profile", { payday: 20 }); const t2 = srv.get("settings", "profile").updated_at; ok(Date.parse(t2) > Date.parse(t1), "two saves in the same millisecond get different, increasing stamps"); } finally { Date.now = real; } }
{ const src = fs.readFileSync(root + "wdata.js", "utf8"); ok(/env\.note\(en, ar, kind\)/.test(src) && (src.match(/, "offline"\);/g) || []).length == 3, "wdata marks only its 3 offline notices as throttle-able"); }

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
ok(/const failT=window\._fail=\(kind,e\)=>\{try\{wlog\("fail "\+kind,e\);if\(e&&e\.code=="conflict"\)return false;/.test(app) && /WL\.gateKey\(kind,WL\.errCause\(e,navigator\.onLine\)\)/.test(app), "failT: logs, skips what wdata already said, throttles only background kinds");
ok(/window\._noteT=\(en,ar,kind\)=>/.test(app) && /note:\(e,a,k\)=>\{try\{window\._noteT\?window\._noteT\(e,a,k\)/.test(app), "wdata notes go through _noteT with their kind");
ok(/failT\("sms",e\)/.test(app) && /\("sync",e\)/.test(app) && /\("queue",e\)/.test(app) && /\("load",e\)/.test(app), "AI read, sync, offline queue and load failures are shown");
ok(/errTx\("bill",e\)/.test(app) && /errTx\("stmt",e\)/.test(app), "bill + statement panels use the same wording");
ok(/sb\.rpc\("my_sms_status"\)/.test(app) && /WL\.smsStatus\(st\)/.test(app) && /lastSms:lastSmsT/.test(app), "status from my_sms_status, falls back to the own newest real row");
ok(/sb\.rpc\("admin_sms_rejects"\)/.test(app) && /WL\.rejectView\(data\)/.test(app), "owner list goes through rejectView");
ok(/smsSt\.state!="warn"/.test(app) && /id="ssms"/.test(app), "Home shows the warning only; Settings shows ok + warning");
ok(/wlogic\.js\?v=222/.test(idx) && /wdata\.js\?v=221/.test(idx) && /new\/app\.js\?v=111/.test(idx) && /new\/style\.css\?v=87/.test(idx), "index.html ?v bumped");
ok(/could not be saved|refused by the server/.test(wd) && !/rejected"\) \+ "\)\."/.test(wd), "queue-failure note says cause + fix");
})().then(() => { if (bad.length) { console.log("FAILING CHECKS (" + bad.length + "):\n- " + bad.join("\n- ")); process.exit(1); } console.log("ok - v221 show the errors (" + n + " checks)"); });