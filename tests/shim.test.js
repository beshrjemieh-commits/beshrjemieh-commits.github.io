// Run: node tests/shim.test.js  (all data below is made up). Runs shim.js against a fake Supabase client: no network, no real account.
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const src = fs.readFileSync(__dirname + "/../shim.js", "utf8");
const safeSrc = fs.readFileSync(__dirname + "/../safe.js", "utf8");

function makeServer(){
  const srv = {rows: [], offline: false, calls: [], n: 0};
  const get = (r, k) => k === "coll" ? r.coll : k === "id" ? r.id : k === "updated_at" ? r.updated_at : k.startsWith("data->>") ? (r.data[k.slice(7)] == null ? null : String(r.data[k.slice(7)])) : undefined;
  const cond = (r, e) => { const m = /^(.+?)\.(gte|lt|is)\.(.*)$/.exec(e); const v = get(r, m[1]); return m[2] === "gte" ? v != null && v >= m[3] : m[2] === "lt" ? v != null && v < m[3] : v == null; };
  srv.set = (coll, id, data, ts) => { const i = srv.rows.findIndex(r => r.coll === coll && r.id === id); const row = {coll, id, data: JSON.parse(JSON.stringify(data)), updated_at: ts || new Date(Date.now() + 1000 * ++srv.n).toISOString()}; if(i < 0) srv.rows.push(row); else srv.rows[i] = row; };
  srv.get = (coll, id) => srv.rows.find(r => r.coll === coll && r.id === id);
  srv.from = table => {
    const st = {op: "select", f: [], payload: null, sel: false, rng: null, desc: []};
    const b = {
      select(){ st.sel = true; return b; }, update(p){ st.op = "update"; st.payload = p; return b; }, upsert(p){ st.op = "upsert"; st.payload = p; return b; }, delete(){ st.op = "delete"; return b; },
      eq(k, v){ st.f.push(r => get(r, k) === v); return b; }, is(k, v){ st.f.push(r => get(r, k) == null); return b; }, gte(k, v){ st.desc.push(k + ">=" + v); st.f.push(r => get(r, k) != null && new Date(get(r, k)) >= new Date(v)); return b; },
      lt(k, v){ st.desc.push(k + "<" + v); st.f.push(r => get(r, k) != null && get(r, k) < v); return b; },
      or(e){ st.desc.push("or:" + e); const parts = e.split(","); st.f.push(r => parts.some(p => cond(r, p))); return b; },
      order(){ return b; }, range(a, z){ st.rng = [a, z]; return b; },
      then(res, rej){ return run().then(res, rej); }
    };
    async function run(){
      srv.calls.push({op: st.op, desc: st.desc.slice()});
      if(srv.reject && st.op !== "select") return {data: null, error: {message: "permission denied", code: "42501"}};
      if(srv.offline) return {data: null, error: {message: "TypeError: Failed to fetch", code: ""}};
      const hit = srv.rows.filter(r => st.f.every(f => f(r)));
      if(st.op === "select"){ let d = hit.map(r => JSON.parse(JSON.stringify(r))); if(st.rng) d = d.slice(st.rng[0], st.rng[1] + 1); return {data: d, error: null}; }
      if(st.op === "update"){ hit.forEach(r => { r.data = JSON.parse(JSON.stringify(st.payload.data)); r.updated_at = st.payload.updated_at; }); return {data: st.sel ? hit.map(r => ({updated_at: r.updated_at})) : null, error: null}; }
      if(st.op === "upsert"){ srv.set(st.payload.coll, st.payload.id, st.payload.data, st.payload.updated_at); return {data: st.sel ? [{updated_at: st.payload.updated_at}] : null, error: null}; }
      if(st.op === "delete"){ srv.rows = srv.rows.filter(r => !hit.includes(r)); return {data: null, error: null}; }
    }
    return b;
  };
  return srv;
}

function boot(srv){
  const listeners = {}, docL = {}, notes = [];
  const sb = {from: srv.from, rpc: async () => ({}), storage: {from: () => ({})},
    auth: {getSession: async () => ({data: {session: {user: {id: "u1", email: "t@example.test"}}}}), onAuthStateChange(){}, signOut: async () => ({})}};
  const sandbox = {console: {log(){}, warn(){}, error(){}}, setTimeout: (f, ms) => { const t = setTimeout(f, ms >= 30000 ? 60000 : 0); t.unref && t.unref(); return t; }, clearTimeout,
    navigator: {onLine: true, language: "en"}, location: {search: "", pathname: "/", origin: "https://x.test", reload(){}}, localStorage: {getItem: () => null, setItem(){}, removeItem(){}}, sessionStorage: {clear(){}},
    Date, JSON, Promise, Map, Set, Object, Array, String, Number, Error, Math, URL, Blob: function(){}, AbortController, fetch: async () => ({}),
    CustomEvent: function(n, o){ this.type = n; this.detail = o && o.detail; },
    document: {visibilityState: "visible", body: {appendChild: el => notes.push(el.textContent)}, documentElement: {}, getElementById: () => null,
      createElement: () => ({style: {}, setAttribute(){}, remove(){}}), addEventListener: (n, f) => { (docL[n] = docL[n] || []).push(f); }},
    addEventListener: (n, f) => { (listeners[n] = listeners[n] || []).push(f); }, dispatchEvent(e){ (listeners[e.type] || []).forEach(f => f(e)); },
    supabase: {createClient: () => sb}};
  sandbox.window = sandbox; vm.createContext(sandbox);
  vm.runInContext(safeSrc, sandbox); vm.runInContext(src, sandbox);
  return {w: sandbox, notes, fire: (n) => (listeners[n] || []).forEach(f => f({type: n})), fireDoc: n => (docL[n] || []).forEach(f => f({type: n}))};
}
const tick = () => new Promise(r => setTimeout(r, 5));
const ids = snap => snap.docs.map(d => d.id).sort();

(async () => {
  let checks = 0; const ok = (c, m) => { assert(c, m); checks++; };
  const J = x => JSON.parse(JSON.stringify(x)), eq = (a, b, m) => { assert.deepStrictEqual(J(a), J(b), m); checks++; };

  /* ---- 3: window ---- */
  {
    const srv = makeServer(), t = new Date(), cut = new Date(t.getFullYear(), t.getMonth() - 12, 1), pad = n => String(n).padStart(2, "0"), cutS = cut.getFullYear() + "-" + pad(cut.getMonth() + 1) + "-01";
    srv.set("settings", "balance", {cash: 100, bank: 50, asOf: new Date().toISOString().slice(0, 10), at: 1});
    srv.set("expenses", "old", {date: "2020-01-05", amount: 9}); srv.set("expenses", "new", {date: new Date().toISOString().slice(0, 10), amount: 4}); srv.set("expenses", "nodate", {amount: 1});
    const {w} = boot(srv); const db = await w.claude.use("db");
    let s = await db.collection("expenses").get();
    eq(ids(s), ["new", "nodate"], "window: old row not loaded, undated row kept");
    eq(w.walletPartial("expenses"), cutS, "window starts 12 months back");
    ok(srv.calls.some(c => c.desc.some(d => d === "or:data->>date.gte." + cutS + ",data->>date.is.null")), "window filter sent to the server");
    ok(await w.walletLoadOlder("expenses"), "older rows load on demand");
    s = await db.collection("expenses").get(); eq(ids(s), ["new", "nodate", "old"], "after paging, all rows present"); eq(w.walletPartial("expenses"), null, "no longer partial");
    eq(s.docs.reduce((a, d) => a + (d.data().amount || 0), 0), 14, "total over all rows is right after paging");
    // balance starting point older than 12 months widens the window so the balance sums stay right
    const srv2 = makeServer(); srv2.set("settings", "balance", {cash: 0, bank: 0, asOf: "2020-01-01", at: 1}); srv2.set("expenses", "old", {date: "2020-01-05", amount: 9});
    const b2 = boot(srv2); const db2 = await b2.w.claude.use("db"); eq(ids(await db2.collection("expenses").get()), ["old"], "window reaches back to an old starting point");
    // no starting point: balance sums everything, so load everything
    const srv3 = makeServer(); srv3.set("expenses", "old", {date: "2020-01-05", amount: 9});
    const b3 = boot(srv3); const db3 = await b3.w.claude.use("db"); eq(ids(await db3.collection("expenses").get()), ["old"], "no balance doc: everything loads");
    eq(b3.w.walletPartial("expenses"), null, "not partial without a starting point");
    // other collections are never windowed
    const srv4 = makeServer(); srv4.set("settings", "balance", {cash: 0, bank: 0, asOf: new Date().toISOString().slice(0, 10), at: 1}); srv4.set("prices", "p", {item: "x", date: "2019-01-01"});
    const b4 = boot(srv4); eq(ids(await (await b4.w.claude.use("db")).collection("prices").get()), ["p"], "prices load in full");
  }

  /* ---- 1: refresh, conditional writes, conflict ---- */
  {
    const srv = makeServer(); srv.set("settings", "profile", {a: 1, b: 1}); srv.set("goals", "g1", {name: "Trip", saved: 0});
    const {w, notes, fireDoc} = boot(srv); const db = await w.claude.use("db");
    let seen = null; db.doc("settings/profile").onSnapshot(d => { seen = d.data(); }); await tick();
    eq(seen, {a: 1, b: 1}, "load");
    await db.doc("settings/profile").update({a: 2}); eq(srv.get("settings", "profile").data, {a: 2, b: 1}, "update merges one field");
    // another device changes b; this phone comes back to the front
    srv.set("settings", "profile", {a: 2, b: 9}); w.document.visibilityState = "visible"; fireDoc("visibilitychange"); await tick(); await tick();
    eq(seen, {a: 2, b: 9}, "resume pulls the change made on another device");
    // another device changes b again, no refresh yet: this phone patches a -> conflict, patch re-applied on the fresh row, note shown
    srv.set("settings", "profile", {a: 2, b: 10}); await db.doc("settings/profile").update({a: 3});
    eq(srv.get("settings", "profile").data, {a: 3, b: 10}, "conflict: other device's field kept, my field applied");
    ok(notes.some(n => /another device/i.test(n)), "conflict note shown");
    // whole-document set on a stale copy is refused, not silently written
    srv.set("settings", "profile", {a: 3, b: 11, c: 1}); let e = null;
    try{ await db.doc("settings/profile").set({a: 0}); }catch(x){ e = x; }
    ok(e && e.code === "conflict", "stale set throws conflict"); eq(srv.get("settings", "profile").data, {a: 3, b: 11, c: 1}, "stale set did not overwrite");
    eq((await db.doc("settings/profile").get()).data(), {a: 3, b: 11, c: 1}, "cache reloaded after conflict");
    // deleted on another device
    await db.collection("goals").get(); srv.rows = srv.rows.filter(r => r.id !== "g1"); e = null;
    try{ await db.doc("goals/g1").update({saved: 5}); }catch(x){ e = x; } ok(e && e.code === "conflict", "update of a row deleted elsewhere is a conflict");
    // new rows still work and refresh sees rows added elsewhere
    const ref = await db.collection("goals").add({name: "New"}); ok(srv.get("goals", ref.id), "add writes a new row");
    srv.set("goals", "g2", {name: "Phone-added"}); await w.walletSync.resume(); eq(ids(await db.collection("goals").get()), [ref.id, "g2"].sort(), "refresh adds rows from other devices");
  }

  /* ---- 4: offline queue + cached read ---- */
  {
    const srv = makeServer(); srv.set("goals", "g1", {name: "Trip", saved: 1}); srv.set("goals", "g2", {name: "Car", saved: 2});
    const {w, notes, fire} = boot(srv); const db = await w.claude.use("db");
    await db.collection("goals").get(); await tick(); await tick();
    srv.offline = true;
    const ref = await db.collection("goals").add({name: "Offline add", saved: 0});            // does not throw
    await db.doc("goals/g1").update({saved: 10}); await db.doc("goals/g2").delete();
    eq(w.walletSync.pending(), 3, "three writes waiting"); eq(w.__pendingWrites, 3, "pending count is visible to the page");
    eq(ids(await db.collection("goals").get()), ["g1", ref.id].sort(), "offline changes show in the app at once");
    ok(!srv.get("goals", ref.id), "nothing reached the server yet"); ok(notes.some(n => /sync when/i.test(n)), "offline note shown");
    // meanwhile another device touched g1 (a different field)
    srv.offline = false; srv.set("goals", "g1", {name: "Trip renamed", saved: 1});
    fire("online"); await tick(); await tick(); await tick();
    eq(w.walletSync.pending(), 0, "queue empties when back online");
    eq(srv.get("goals", ref.id).data, {name: "Offline add", saved: 0}, "queued add replayed");
    eq(srv.get("goals", "g1").data, {name: "Trip renamed", saved: 10}, "queued patch re-applied on the fresh row");
    ok(!srv.get("goals", "g2"), "queued delete replayed");
    // a rejected change (not a network failure) is dropped with a note, not retried forever
    srv.offline = true; await db.doc("goals/g1").update({saved: 11}); srv.offline = false;
    srv.reject = true; await w.walletSync.flush(); eq(w.walletSync.pending(), 0, "a rejected change is dropped, not retried forever"); ok(notes.some(n => /could not be saved/i.test(n)), "note for the dropped change"); srv.reject = false;
    // read cache: with no connection a reload falls back to what was last loaded
    await tick(); await tick(); srv.offline = true; await w.walletSync.reload("goals");
    eq(w.__stale, 1, "stale flag set when showing the saved copy"); eq(ids(await db.collection("goals").get()), ["g1", ref.id].sort(), "cached rows shown offline");
  }

  /* ---- sign-out wipes the offline copy ---- */
  { const srv = makeServer(); const {w} = boot(srv); ok(typeof w.walletSignOut === "function", "sign-out exists"); }

  console.log("ok - shim.js data layer (" + checks + " checks)");
})().catch(e => { console.error(e); process.exit(1); });
