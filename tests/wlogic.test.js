// Run: node tests/wlogic.test.js. v218 rules: price match (name + size, 14 days, no false saving), statement matching (+-0.01, +-2 days, no double match), setup steps state.
const assert = require("assert"), WL = require("../wlogic.js");
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const today = "2026-12-07";
const bill = [{ item: "Almarai Fresh Milk", size: "1 L", price: 7.5 }, { item: "Lipton Yellow Label Tea", size: "100 bags", price: 18 }, { item: "Nadec Eggs", size: "12 pcs", price: 14 }];
const row = (item, size, store, price, last_date) => ({ item, size, store, price, last_date });

// ---- 1. price match ----
ok(WL.sizeKey("1 L") === WL.sizeKey("1000 ml") && WL.sizeKey("1L") === WL.sizeKey("1 ltr"), "1 L = 1000 ml = 1L");
ok(WL.sizeKey("500 g") === WL.sizeKey("0.5 kg") && WL.sizeKey("500 g") !== WL.sizeKey("500 ml"), "g/kg match, g vs ml never");
ok(WL.sizeKey("6 x 250 ml") === WL.sizeKey("1500 ml"), "multipack = total volume");
ok(WL.sizeKey("") === null && WL.sizeKey("family pack") === null && WL.sizeKey(null) === null, "no readable size = null");
ok(WL.sizeKey("12 pcs") === WL.sizeKey("12 x"), "12 pcs = 12 x");
let r = WL.cheaperElsewhere(bill, "Panda", [row("almarai fresh milk", "1000 ml", "Danube", 6.5, "2026-12-05")], today);
ok(r && r.count === 1 && r.store === "Danube" && r.save === 1, "same name (case) + same size (1 L = 1000 ml), 2 days old: saves 1");
ok(!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "2 L", "Danube", 5, "2026-12-05")], today), "different size: nothing");
ok(!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "", "Danube", 5, "2026-12-05")], today), "other size empty: nothing");
ok(!WL.cheaperElsewhere([{ item: "Almarai Fresh Milk", size: "", price: 7.5 }], "Panda", [row("Almarai Fresh Milk", "", "Danube", 5, "2026-12-05")], today), "both sizes empty: nothing");
ok(!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Long Life Milk", "1 L", "Danube", 5, "2026-12-05")], today), "different product name: nothing");
ok(!!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", 6, "2026-11-23")], today), "exactly 14 days old: counts");
ok(!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", 6, "2026-11-22")], today), "15 days old: nothing");
ok(!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", 6, "2026-12-09")], today), "date in the future: nothing");
ok(!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", 6, "")], today), "no date: nothing");
ok(!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", 7.5, "2026-12-05")], today), "same price: nothing");
ok(!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", 7.6, "2026-12-05")], today), "dearer elsewhere: nothing");
ok(!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", 7.495, "2026-12-05")], today), "less than 0.01 cheaper: nothing");
ok(!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Panda", 5, "2026-12-05")], today), "same store as the bill: nothing");
ok(!WL.cheaperElsewhere(bill, " panda ", [row("Almarai Fresh Milk", "1 L", "PANDA", 5, "2026-12-05")], today), "same store, other case/spaces: nothing");
ok(!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube (online)", 5, "2026-12-05")], today), "online price: nothing");
ok(!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", 2, "2026-12-05")], today), "under 40% of the price (other pack): nothing");
ok(!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", 0, "2026-12-05")], today) && !WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", -3, "2026-12-05")], today), "zero or negative price: nothing");
ok(!WL.cheaperElsewhere([], "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", 6, "2026-12-05")], today) && !WL.cheaperElsewhere(bill, "Panda", [], today) && !WL.cheaperElsewhere(bill, "Panda", null, today) && !WL.cheaperElsewhere(bill, "Panda", [row("a", "1 L", "X", 1, "2026-12-05")], "bad"), "empty inputs / bad today: nothing");
ok(!WL.cheaperElsewhere(bill, "", [row("Almarai Fresh Milk", "1 L", "Danube", 6, "2026-12-05")], today) && !WL.cheaperElsewhere(bill, "  ", [row("Almarai Fresh Milk", "1 L", "Danube", 6, "2026-12-05")], today), "bill with no store name: nothing (cannot say elsewhere)");
ok(WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", 6, "2026-12-05")], today).days === 2, "age in days is reported (for the this-week wording)");
// several items, one store named: the store that saves the most; only its items count
const com = [row("Almarai Fresh Milk", "1 L", "Danube", 6.5, "2026-12-05"), row("Lipton Yellow Label Tea", "100 bags", "Danube", 15, "2026-12-04"), row("Nadec Eggs", "12 pcs", "Danube", 13, "2026-12-03"),
  row("Almarai Fresh Milk", "1 L", "Tamimi", 5, "2026-12-06"), row("Nadec Eggs", "12 pcs", "Tamimi", 20, "2026-12-06")];
r = WL.cheaperElsewhere(bill, "Panda", com, today);
ok(r.store === "Danube" && r.count === 3 && r.save === 5, "3 items at Danube save 1 + 3 + 1 = 5 (Tamimi saves only 2.5; its dear eggs do not count)");
ok(r.lines.length === 3 && r.lines.every(l => l.diff > 0), "every counted line is really cheaper");
r = WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", 6.5, "2026-12-05"), row("Almarai Fresh Milk", "1 L", "Danube", 6.9, "2026-12-05")], today);
ok(r.count === 1 && r.save === 1, "two rows for one item at one store count once (the lowest)");
r = WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", 6.5, "2026-12-05"), row("Almarai Fresh Milk", "1 L", "Danube", 6.5, "2026-10-01")], today);
ok(r.count === 1 && r.save === 1, "an old row beside a fresh one changes nothing");
ok(Math.abs(WL.cheaperElsewhere([{ item: "A", size: "1 L", price: 0.3 }, { item: "B", size: "1 L", price: 0.6 }], "X", [row("A", "1 L", "Y", 0.1 + 0.1, "2026-12-05"), row("B", "1 L", "Y", 0.5, "2026-12-05")], today).save - 0.2) < 1e-9, "money adds in cents (0.1 + 0.1 style sums are exact)");

// old low price + fresh other price: the server (14-day window) never returns the old low row, only the fresh one; and if an old row did slip in, it must not count
const oldLow = row("Almarai Fresh Milk", "1 L", "Danube", 4, "2026-08-10"), freshHigh = row("Almarai Fresh Milk", "1 L", "Danube", 7.9, "2026-12-05");
ok(!WL.cheaperElsewhere(bill, "Panda", [oldLow], today), "old low price alone: no saving claimed");
ok(!WL.cheaperElsewhere(bill, "Panda", [oldLow, freshHigh], today), "old low price + fresh dearer price: no saving claimed");
r = WL.cheaperElsewhere(bill, "Panda", [oldLow, row("Almarai Fresh Milk", "1 L", "Danube", 6.5, "2026-12-05")], today);
ok(r && r.save === 1 && r.days === 2, "old low price + fresh cheaper price: only the fresh price counts (saves 1, not 3.5)");
ok(!WL.cheaperElsewhere(bill, "Panda", [row("Almarai Fresh Milk", "1 L", "Danube", 6, "2026-12")], today), "month-only date (YYYY-MM, as community_prices gives) is never accepted");

// null date from the server (one sharer, date hidden): inside the window by construction -> counts, dated at the window's oldest day
ok(WL.windowDate(today, 14) === "2026-11-23", "window start = 14 days back");
const nr = WL.recentRows([{ item: "Almarai Fresh Milk", size: "1 L", store: "Danube", price: 6, price_date: null, people: 1 }, { item: "Nadec Eggs", size: "12 pcs", store: "Danube", price: 13, price_date: "2026-12-05", people: 2 }], today);
ok(nr[0].last_date === "2026-11-23" && nr[1].last_date === "2026-12-05", "null date -> window start; real date kept");
r = WL.cheaperElsewhere(bill, "Panda", nr, today);
ok(r && r.count === 2 && r.save === 2.5 && r.days === 14, "null-date row counts (it is inside the window) and the wording falls back to 'last 2 weeks'");
ok(WL.recentRows(null, today).length === 0 && WL.recentRows([{ item: "a", size: "1 L", store: "X", price: 1, price_date: undefined }], today)[0].last_date === "2026-11-23", "no rows / undefined date are safe");
ok(!WL.cheaperElsewhere(bill, "Panda", WL.recentRows([{ item: "Almarai Fresh Milk", size: "1 L", store: "Danube", price: 6, price_date: "2026-08-01" }], today), today), "a real old date is still refused (only null gets the window date)");

// ---- 2. statement matching ----
const ex = [{ id: "a", date: "2026-11-10", amount: 45.5 }, { id: "b", date: "2026-11-12", amount: 20 }, { id: "c", date: "2026-11-20", amount: 99.99 }];
const m1 = WL.matchStatement([{ date: "2026-11-10", amount: 45.5, desc: "Panda" }, { date: "2026-11-15", amount: 12, desc: "Cafe" }], ex);
ok(m1.matched.length === 1 && m1.missing.length === 1 && m1.missing[0].desc === "Cafe", "one matched, one missing");
ok(WL.matchStatement([{ date: "2026-11-10", amount: 45.51 }], ex).missing.length === 0, "amount +0.01 matches");
ok(WL.matchStatement([{ date: "2026-11-10", amount: 45.49 }], ex).missing.length === 0, "amount -0.01 matches");
ok(WL.matchStatement([{ date: "2026-11-10", amount: 45.52 }], ex).missing.length === 1, "amount +0.02 does not match");
ok(WL.matchStatement([{ date: "2026-11-12", amount: 45.5 }], ex).missing.length === 0 && WL.matchStatement([{ date: "2026-11-08", amount: 45.5 }], ex).missing.length === 0, "date +-2 days matches");
ok(WL.matchStatement([{ date: "2026-11-13", amount: 45.5 }], ex).missing.length === 1 && WL.matchStatement([{ date: "2026-11-07", amount: 45.5 }], ex).missing.length === 1, "date +-3 days does not match");
ok(WL.matchStatement([{ date: "2026-12-01", amount: 20 }], [{ date: "2026-11-30", amount: 20 }]).missing.length === 0, "+-2 days works across a month end");
const dbl = WL.matchStatement([{ date: "2026-11-12", amount: 20, desc: "one" }, { date: "2026-11-12", amount: 20, desc: "two" }], [ex[1]]);
ok(dbl.matched.length === 1 && dbl.missing.length === 1, "two equal lines, one expense: only one matched, one missing (no double match)");
const dbl2 = WL.matchStatement([{ date: "2026-11-12", amount: 20 }], [{ id: "p", date: "2026-11-12", amount: 20 }, { id: "q", date: "2026-11-12", amount: 20 }]);
ok(dbl2.matched.length === 1 && dbl2.missing.length === 0, "one line, two expenses: one match, the other expense stays free");
const near = WL.matchStatement([{ date: "2026-11-11", amount: 20, desc: "far" }, { date: "2026-11-13", amount: 20, desc: "near" }], [{ id: "x", date: "2026-11-13", amount: 20 }]);
ok(near.matched[0].line.desc === "near" && near.missing[0].desc === "far", "the closest date gets the expense");
const bad = WL.matchStatement([{ date: "", amount: 5 }, { date: "2026-02-31", amount: 5 }, { date: "2026-11-10", amount: 0 }, { date: "2026-11-10", amount: -4 }, { date: "2026-11-10", amount: "x" }, null, { date: "2026-11-10", amount: "7.50", desc: "ok" }], []);
ok(bad.missing.length === 1 && bad.missing[0].amount === 7.5, "bad lines (no date, impossible date, zero, negative, not a number) are dropped; text amounts are read");
ok(WL.matchStatement(null, null).missing.length === 0 && WL.matchStatement([], ex).matched.length === 0, "empty / null inputs are safe");
ok(WL.matchStatement([{ date: "2026-11-10", amount: 45.5 }], [{ date: "2026-11-10", amount: 45.5 }]).missing.length === 0, "expense with no id still matches");
const orig = JSON.stringify(ex); WL.matchStatement([{ date: "2026-11-10", amount: 45.5 }], ex); ok(JSON.stringify(ex) === orig, "expenses are not changed");

// ---- 3. setup steps state ----
let s = WL.setupSteps({});
ok(s.phase === "setup" && s.count === 0 && s.steps.length === 6 && s.steps[0].state === "current" && s.steps[1].state === "todo" && s.steps[5].state === "todo", "start: step 1 current, the live check waits");
s = WL.setupSteps({ done: [1, 2] });
ok(s.count === 2 && s.steps.map(x => x.state).join() === "done,done,current,todo,todo,todo", "two ticked: step 3 is current");
s = WL.setupSteps({ done: [2] });
ok(s.steps.map(x => x.state).join() === "current,done,todo,todo,todo,todo", "ticking out of order: first untick stays current");
s = WL.setupSteps({ done: [1, 2, 3, 4, 5] });
ok(s.phase === "waiting" && s.steps[5].state === "current" && s.steps.slice(0, 5).every(x => x.state === "done"), "all 5 ticked, no message yet: waiting");
s = WL.setupSteps({ done: [1], connected: true });
ok(s.phase === "connected" && s.count === 5 && s.steps.every(x => x.state === "done"), "a real message arrived: connected, everything done");
s = WL.setupSteps({ done: [1, 2, 3, 4, 5], connected: false, test: "ok" });
ok(s.phase === "waiting" && s.test === "ok", "a good test does not count as connected");
ok(WL.setupSteps({ test: "weird" }).test === "idle" && WL.setupSteps({ test: "sending" }).test === "sending" && WL.setupSteps({ test: "fail" }).test === "fail", "test state: known values only");
ok(WL.setupSteps({ done: [0, 9, "x", null, 3, 3] }).count === 1, "junk and repeated step numbers are ignored");
ok(WL.setupSteps({ os: "android" }).os === "android" && WL.setupSteps({}).os === "ios" && WL.setupSteps().phase === "setup", "os default iOS; no state is safe");
console.log("ok - wlogic: price match, statement match, setup steps (" + n + " checks)");
