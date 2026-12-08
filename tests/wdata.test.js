// Run: node tests/wdata.test.js (made-up data). The safe data layer of the main app (wdata.js) against a fake Supabase:
// recent window, conditional saves with field merge, resume check, offline queue + replay, cached read.
const assert = require("assert"), makeServer = require("./_fake-supabase.js");
global.navigator = {onLine: true}; global.CustomEvent = function(n, o){ this.type = n; this.detail = o && o.detail; }; global.dispatchEvent = () => {};
const WData = require("../wdata.js");
const today = new Date().toISOString().slice(0, 10), J = x => JSON.parse(JSON.stringify(x));
let n = 0; const ok = (c, m) => { assert(c, m); n++; }, eq = (a, b, m) => { assert.deepStrictEqual(J(a), J(b), m); n++; };
const C = ["expenses", "income", "settings", "prices"];
const mk = srv => { const notes = []; let conflicts = 0; const sb = {from: srv.from}; const W = WData(sb, {uid: () => "u1", note: (e) => notes.push(e), conflict: () => conflicts++}); return {W, notes, conflicts: () => conflicts}; };
const ids = r => r.rows.map(x => x.coll + "/" + x.id).sort();
const tick = () => new Promise(r => setTimeout(r, 5));

(async () => {
  // window
  { const srv = makeServer(); srv.set("settings", "balance", {cash: 1, bank: 1, asOf: today, at: 1});
    srv.set("expenses", "old", {date: "2020-01-05", amount: 9}); srv.set("expenses", "new", {date: today, amount: 4}); srv.set("income", "oldin", {date: "2020-02-01", amount: 5}); srv.set("prices", "p", {item: "x", date: "2019-01-01"});
    const {W} = mk(srv); let r = await W.rows(C);
    eq(ids(r), ["expenses/new", "prices/p", "settings/balance"], "window: old expenses+income cut, prices full"); ok(W.partial(), "partial");
    const o = await W.older(); eq(o.map(x => x.id).sort(), ["old", "oldin"], "older rows on demand"); ok(!W.partial(), "no longer partial");
    r = await W.rows(C); eq(ids(r).length, 5, "after paging a reload keeps everything");
    // balance start older than the window: window reaches it
    const s2 = makeServer(); s2.set("settings", "balance", {cash: 0, bank: 0, asOf: "2020-01-01", at: 1}); s2.set("expenses", "old", {date: "2020-01-05", amount: 9});
    eq(ids(await mk(s2).W.rows(C)), ["expenses/old", "settings/balance"], "old starting point widens window");
    const s3 = makeServer(); s3.set("expenses", "old", {date: "2020-01-05", amount: 9}); const m3 = mk(s3); eq(ids(await m3.W.rows(C)), ["expenses/old"], "no balance: all rows"); ok(!m3.W.partial(), "not partial");
    // balance set but nothing recent: load everything (dormant account must not look empty)
    const s4 = makeServer(); s4.set("settings", "balance", {cash: 0, bank: 0, asOf: today, at: 1}); s4.set("expenses", "old", {date: "2020-01-05", amount: 9}); eq(ids(await mk(s4).W.rows(C)), ["expenses/old", "settings/balance"], "empty window falls back to all");
  }
  // conditional save + merge
  { const srv = makeServer(); srv.set("settings", "profile", {name: "A", income: 100, payday: 10});
    const {W, notes, conflicts} = mk(srv); await W.rows(C);
    await W.put("settings", "profile", {name: "A", income: 200, payday: 10}); eq(srv.get("settings", "profile").data, {name: "A", income: 200, payday: 10}, "plain save");
    srv.set("settings", "profile", {name: "A", income: 200, payday: 25});           // other device changed payday
    await W.put("settings", "profile", {name: "B", income: 200, payday: 10});       // this phone changed the name from a stale copy
    eq(srv.get("settings", "profile").data, {name: "B", income: 200, payday: 25}, "field merge: my change kept, their change kept");
    ok(notes.some(x => /another device/.test(x)), "note shown"); ok(conflicts() >= 1, "app told to redraw");
    srv.rows = srv.rows.filter(r => r.id !== "profile"); let e = null;
    try{ await W.put("settings", "profile", {name: "C"}); }catch(x){ e = x; } ok(e && e.code === "conflict", "save of a row deleted elsewhere is refused");
    await W.put("expenses", "e1", {date: today, amount: 3}); ok(srv.get("expenses", "e1"), "new rows save");
    await W.del("expenses", "e1"); ok(!srv.get("expenses", "e1"), "delete"); await W.put("expenses", "e1", {date: today, amount: 3}); ok(srv.get("expenses", "e1"), "undo (re-save after delete) works");
  }
  // resume check
  { const srv = makeServer(); srv.set("goals", "g", {name: "Trip"}); const {W} = mk(srv); await W.rows(["goals"]);
    ok(!(await W.changed()), "nothing changed");
    await W.put("goals", "g", {name: "Mine"}); ok(!(await W.changed()), "own save is not a change");
    srv.set("goals", "g", {name: "Theirs"}); ok(await W.changed(), "another device's save is noticed");
  }
  // offline
  { const srv = makeServer(); srv.set("goals", "g1", {name: "Trip"}); srv.set("goals", "g2", {name: "Car"}); const {W, notes} = mk(srv); await W.rows(["goals"]); await W.snapNow();
    srv.offline = true;
    await W.put("goals", "g3", {name: "Offline"}); await W.put("goals", "g1", {name: "Trip2"}); await W.del("goals", "g2");   // none of these throw
    eq(W.pending(), 3, "three saves waiting"); eq(global.__pendingWrites, 3, "page can see the count"); ok(notes.some(x => /sync when/i.test(x)), "offline note");
    const r = await W.rows(["goals"]); eq(r.rows.map(x => x.id).sort(), ["g1", "g3"], "offline read: saved copy + waiting changes"); ok(r.stale, "stale flag");
    eq(r.rows.find(x => x.id === "g1").data, {name: "Trip2"}, "waiting edit shown");
    srv.offline = false; eq(await W.flush(), 3, "replayed on reconnect"); eq(W.pending(), 0, "queue empty");
    eq(srv.get("goals", "g3").data, {name: "Offline"}, "add replayed"); eq(srv.get("goals", "g1").data, {name: "Trip2"}, "edit replayed"); ok(!srv.get("goals", "g2"), "delete replayed");
    srv.offline = true; await W.put("goals", "g1", {name: "Trip3"}); srv.offline = false; srv.reject = true; await W.flush(); srv.reject = false;
    eq(W.pending(), 0, "a rejected save is dropped"); ok(notes.some(x => /refused by the server|dropped/i.test(x)), "note for it");
    await W.clear(); await W.init();
  }
  console.log("ok - main app data layer wdata.js (" + n + " checks)");
})().catch(e => { console.error(e); process.exit(1); });
