// Run: node tests/wdata-safety.test.js. Mizan's v217 check (5 ranked fixes) as tests: each fails on c86007c and passes now. Made-up data, fake Supabase.
const assert = require("assert"), makeServer = require("./_fake-supabase.js");
global.navigator = {onLine: true}; global.CustomEvent = function(n, o){ this.type = n; this.detail = o && o.detail; }; global.dispatchEvent = () => {};
require("./_fake-idb.js");                       // one fake phone storage shared by every WData instance here
const WData = require("../wdata.js");
const ymd = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const dev = (srv, u) => { const notes = []; const W = WData({from: srv.from}, {uid: () => u || "u1", note: e => notes.push(e), conflict() {}}); return {W, notes}; };
const C = ["settings", "expenses", "income"];
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const J = x => JSON.parse(JSON.stringify(x));

(async () => {
  // 1. a save from a stale screen copy (background reload while a sheet is open) must not erase the other phone's change
  { const srv = makeServer(); srv.set("settings", "profile", {name: "A", income: 9000, payday: 27});
    const A = dev(srv), B = dev(srv); const r0 = await A.W.rows(C); const ui = J(r0.rows.find(x => x.id === "profile").data);
    await B.W.rows(C); await B.W.put("settings", "profile", {name: "A", income: 9000, payday: 25});
    await A.W.rows(C, {peek: true});                                   // resume: background load, screen not redrawn
    await A.W.put("settings", "profile", Object.assign({}, ui, {income: 9500}));
    const p = srv.get("settings", "profile").data; assert.deepStrictEqual(J(p), {name: "A", income: 9500, payday: 25}); n++;
    // once the screen really redraws (commit), the new copy is the base
    await A.W.rows(C, {peek: true}); A.W.commit(); const ui2 = J((await A.W.rows(C, {peek: true})).rows.find(x => x.id === "profile").data);
    await B.W.put("settings", "profile", {name: "A", income: 9500, payday: 20}); await A.W.put("settings", "profile", Object.assign({}, ui2, {name: "Z"}));
    assert.deepStrictEqual(J(srv.get("settings", "profile").data), {name: "Z", income: 9500, payday: 20}); n++; }
  // 1b. cold start from the phone cache: versions come from the last copy that was shown (IndexedDB snapshot)
  { const srv = makeServer(); srv.set("settings", "profile", {name: "A", payday: 27});
    const A = dev(srv, "cold"); await A.W.rows(C); await A.W.snapNow();
    srv.set("settings", "profile", {name: "A", payday: 25});            // other phone, meanwhile
    const A2 = dev(srv, "cold");                                        // app restarted: starts from its cache copy {payday:27}, WD has not loaded yet
    await A2.W.put("settings", "profile", {name: "B", payday: 27});
    assert.deepStrictEqual(J(srv.get("settings", "profile").data), {name: "B", payday: 25}); n++; }
  // 2. a queued offline save replayed after a restart goes through the same merge (its own versions travel with it)
  { const srv = makeServer(); srv.set("expenses", "x1", {date: "2026-12-05", amount: 50, cat: "food", note: ""});
    const A = dev(srv, "q"), B = dev(srv, "qb"); await A.W.rows(C); srv.offline = true; await A.W.put("expenses", "x1", {date: "2026-12-05", amount: 55, cat: "food", note: ""}); srv.offline = false;
    await B.W.rows(C); await B.W.put("expenses", "x1", {date: "2026-12-05", amount: 50, cat: "fuel", note: "moved"});
    await A.W.rows(C); await A.W.init();                                 // same session: load first, replay after
    assert.deepStrictEqual(J(srv.get("expenses", "x1").data), {date: "2026-12-05", amount: 55, cat: "fuel", note: "moved"}); n++;
    // real restart: new instance reads the queue from storage
    const s2 = makeServer(); s2.set("expenses", "x2", {date: "2026-12-05", amount: 50, cat: "food", note: ""});
    const P = dev(s2, "q2"); await P.W.rows(C); s2.offline = true; await P.W.put("expenses", "x2", {date: "2026-12-05", amount: 55, cat: "food", note: ""}); s2.offline = false;
    const Q = dev(s2, "q2b"); await Q.W.rows(C); await Q.W.put("expenses", "x2", {date: "2026-12-05", amount: 50, cat: "fuel", note: "moved"});
    const P2 = dev(s2, "q2"); await P2.W.rows(C); ok(P2.W.pending() === 1, "queue survived the restart"); await P2.W.init();
    assert.deepStrictEqual(J(s2.get("expenses", "x2").data), {date: "2026-12-05", amount: 55, cat: "fuel", note: "moved"}); n++;
    // two offline edits of one row become one waiting save
    const s3 = makeServer(); s3.set("goals", "g", {name: "T", saved: 1}); const R = dev(s3, "q3"); await R.W.rows(["goals"]); s3.offline = true;
    await R.W.put("goals", "g", {name: "T", saved: 2}); await R.W.put("goals", "g", {name: "T", saved: 3}); ok(R.W.pending() === 1, "same row: one waiting save"); s3.offline = false; await R.W.flush(); ok(s3.get("goals", "g").data.saved === 3, "last one wins"); }
  // 3. the whole month of the balance starting point is loaded (month total equals the full load)
  { const t = new Date(), seed = asOf => { const srv = makeServer(); let s = 7; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
      for(let i = 0; i < 30 * 30; i++){ const d = new Date(t); d.setDate(d.getDate() - i); srv.set("expenses", "e" + i, {date: ymd(d), amount: Math.round(rnd() * 20000) / 100, cat: "food", createdAt: d.getTime()}); }
      srv.set("settings", "balance", {cash: 1000, bank: 5000, asOf, at: new Date(asOf).getTime() + 43200000}); return srv; };
    const month = (rows, m) => Math.round(rows.filter(x => x.coll === "expenses" && x.data.date.startsWith(m)).reduce((a, x) => a + x.data.amount, 0) * 100) / 100;
    for(const asOf of ["2024-09-15", "2025-11-30", "2025-12-20"]){
      const srv = seed(asOf), {W} = dev(srv, "w" + asOf), r = await W.rows(C), m = asOf.slice(0, 7);
      ok(W.windowFrom() <= m + "-01", "window starts on or before the 1st of the start month (" + asOf + ")");
      ok(month(r.rows, m) === month(srv.rows.map(x => J(x)), m), "start month " + m + " total equals the full load");
    } }
  // 4. nested merge: different items of one plan, list keys of the shopping list, same-field conflict names the loss
  { const C2 = ["settings"], srv = makeServer(); srv.set("settings", "plan", {items: {food: {plan: 1000}, fuel: {plan: 400}}}); srv.set("settings", "shopping", {keys: ["a", "b"], qty: {a: 1}});
    const A = dev(srv, "m1"), B = dev(srv, "m2"); await A.W.rows(C2); await B.W.rows(C2);
    await B.W.put("settings", "plan", {items: {food: {plan: 1000}, fuel: {plan: 600}}}); await A.W.put("settings", "plan", {items: {food: {plan: 1500}, fuel: {plan: 400}}});
    const it = srv.get("settings", "plan").data.items; ok(it.food.plan === 1500 && it.fuel.plan === 600, "both phones' edits to different plan items survive");
    await B.W.put("settings", "shopping", {keys: ["a", "b", "c"], qty: {a: 1, c: 2}}); await A.W.put("settings", "shopping", {keys: ["a", "b", "d"], qty: {a: 3}});
    const sh = srv.get("settings", "shopping").data; ok(["a", "b", "c", "d"].every(k => sh.keys.includes(k)) && sh.qty.c === 2 && sh.qty.a === 3, "shopping keys merge as a set, qty per key");
    srv.set("settings", "balance", {cash: 100, bank: 200}); const A2 = dev(srv, "m3"), B2 = dev(srv, "m4"); await A2.W.rows(C2); await B2.W.rows(C2);
    await B2.W.put("settings", "balance", {cash: 150, bank: 200}); await A2.W.put("settings", "balance", {cash: 90, bank: 200});
    ok(A2.notes.some(x => /cash/.test(x) && /Yours was kept/.test(x)), "same field on both phones: note names the field"); ok(srv.get("settings", "balance").data.cash === 90, "mine wins that field"); }
  // 5. a cost older than the window keeps all its fields when edited (static: older rows fill m._raw) + window paging returns full rows
  { const fs = require("fs"), app = fs.readFileSync(__dirname + "/../new/app.js", "utf8");
    ok(/m\._raw\)m\._raw\[x\.id\]=Object\.fromEntries/.test(app), "paged-in rows are added to m._raw");
    const srv = makeServer(); srv.set("settings", "balance", {cash: 0, bank: 0, asOf: ymd(new Date()), at: 1}); srv.set("expenses", "new", {date: ymd(new Date()), amount: 1});
    srv.set("expenses", "old", {date: "2020-03-03", amount: 9, src: "sms", raw: "SMS text", lk: "k", aiDone: true});
    const {W} = dev(srv, "o"); await W.rows(C); const o = await W.older(); assert.deepStrictEqual(J(o.find(x => x.id === "old").data), {date: "2020-03-03", amount: 9, src: "sms", raw: "SMS text", lk: "k", aiDone: true}); n++; }
  // 6. e.js: sign-out wipe is not undone by a pending snapshot timer
  { const srv = makeServer(); srv.set("goals", "g", {name: "T"}); const A = dev(srv, "e"); await A.W.rows(["goals"]); await A.W.clear(); await new Promise(r => setTimeout(r, 1700));
    const B = dev(srv, "e"); srv.offline = true; let thrown = false; try{ await B.W.rows(["goals"]); }catch(e){ thrown = true; } srv.offline = false; ok(thrown, "after sign-out nothing is left to read offline"); }
  // 7. shared phone: sign-out in the main app also empties the old app's offline stores (queue + cache), and the old app's sign-out does the reverse
  { const put = (db, st, k, v) => new Promise(r => { const q = indexedDB.open(db, 1); q.onupgradeneeded = () => { q.result.createObjectStore("snap"); q.result.createObjectStore("queue"); }; q.onsuccess = () => { const tx = q.result.transaction(st, "readwrite"); tx.objectStore(st).put(v, k); tx.oncomplete = () => r(); }; });
    await put("wallet-data", "queue", 1, {coll: "expenses", id: "x", kind: "set", data: {amount: 1}, uid: "first"}); await put("wallet-data", "snap", "first/expenses", {rows: [["x", {amount: 1}, null]]}); await put("wallet-main", "snap", "first", {rows: []});
    ok(indexedDB._dbs["wallet-data"] && indexedDB._dbs["wallet-main"], "both stores exist before sign-out");
    await dev(makeServer(), "first").W.clear();
    ok(!indexedDB._dbs["wallet-data"] && !(indexedDB._dbs["wallet-main"] && indexedDB._dbs["wallet-main"].snap.size), "main-app sign-out leaves nothing of the first user in either store");
    const fs = require("fs"), shim = fs.readFileSync(__dirname + "/../shim.js", "utf8"); ok(/deleteDatabase\("wallet-main"\)/.test(shim), "old-app sign-out also clears the main app's store"); }
  console.log("ok - wdata safety fixes (" + n + " checks)");
})().catch(e => { console.error(e); process.exit(1); });
