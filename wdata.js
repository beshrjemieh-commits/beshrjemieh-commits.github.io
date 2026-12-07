/* Smart Wallet v217: the safe data layer for the main app (new/app.js). Same rules as shim.js (old app):
   - rows keep updated_at; a save is conditional on it, and if another device changed the row meanwhile the two edits are merged
     field by field (your changed fields win, the rest comes from the fresh row) with a clear note;
   - expenses + income load a recent window (12 months, or back to the balance starting point if older); older rows on demand;
   - failed saves (no connection) wait in IndexedDB and replay when back online; the last loaded rows are kept for offline reading;
   - changed() tells the app that another device saved something, so it can redraw.
   WData(sb, env): env.uid() -> user id, env.note(en, ar) -> notice, env.conflict() -> called after a merge so the app can redraw. */
(function(root){
  const WINDOWED = ["expenses", "income"], MONTHS = 12;
  const clone = o => o == null ? o : JSON.parse(JSON.stringify(o)), js = JSON.stringify;
  const tnum = t => Date.parse(t) || 0;
  const isNet = e => !!e && !e.code && (/fetch|network|abort|timeout|timed out|load failed|offline/i.test(String(e.message || e)) || (typeof navigator !== "undefined" && navigator.onLine === false));
  const log = (w, e) => { if(root.walletLog) root.walletLog(w, e); else { try{ (root.__errs = root.__errs || []).push(w + ": " + (e && e.message || e)); }catch(_){} } };
  const ymd = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

  function create(sb, env){
    env = env || {}; const note = (en, ar) => { try{ env.note && env.note(en, ar); }catch(e){} };
    const uid = () => (env.uid && env.uid()) || "?";
    const meta = new Map(), base = new Map(), key = (c, id) => c + "/" + id;
    let from = null, all = false, lastSync = null, queue = [], flushing = false, qn = 0, qTimer = 0, snapTimer = 0, lastRows = null, lastFull = 0;

    /* ---- IndexedDB (plain memory if the browser has none) ---- */
    const mem = {snap: new Map(), queue: new Map()}; let dbp = null;
    const idb = () => dbp || (dbp = new Promise(res => { try{ const r = indexedDB.open("wallet-main", 1); r.onupgradeneeded = () => { r.result.createObjectStore("snap"); r.result.createObjectStore("queue"); }; r.onsuccess = () => res(r.result); r.onerror = r.onblocked = () => res(null); }catch(e){ res(null); } }));
    const kv = {
      async get(s, k){ const d = await idb(); if(!d) return mem[s].get(k); return new Promise(r => { try{ const q = d.transaction(s).objectStore(s).get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(undefined); }catch(e){ r(undefined); } }); },
      async put(s, k, v){ const d = await idb(); if(!d){ mem[s].set(k, v); return; } return new Promise(r => { try{ const t = d.transaction(s, "readwrite"); t.objectStore(s).put(v, k); t.oncomplete = t.onerror = t.onabort = () => r(); }catch(e){ r(); } }); },
      async del(s, k){ const d = await idb(); if(!d){ mem[s].delete(k); return; } return new Promise(r => { try{ const t = d.transaction(s, "readwrite"); t.objectStore(s).delete(k); t.oncomplete = t.onerror = t.onabort = () => r(); }catch(e){ r(); } }); },
      async all(s){ const d = await idb(); if(!d) return [...mem[s].entries()]; return new Promise(r => { try{ const o = d.transaction(s).objectStore(s), ks = o.getAllKeys(); ks.onsuccess = () => { const vs = o.getAll(); vs.onsuccess = () => r(ks.result.map((k, i) => [k, vs.result[i]])); vs.onerror = () => r([]); }; ks.onerror = () => r([]); }catch(e){ r([]); } }); },
      async clear(){ mem.snap.clear(); mem.queue.clear(); const d = await idb(); if(!d) return; return new Promise(r => { try{ const t = d.transaction(["snap", "queue"], "readwrite"); t.objectStore("snap").clear(); t.objectStore("queue").clear(); t.oncomplete = t.onerror = t.onabort = () => r(); }catch(e){ r(); } }); }
    };
    const pendingChanged = () => { root.__pendingWrites = queue.length; try{ root.dispatchEvent(new CustomEvent("wallet-sync", {detail: {pending: queue.length}})); }catch(e){} };

    /* ---- reading ---- */
    async function pull(colls, o){ // one coll list, optional date window / "before" / "since" filters
      const out = []; let at = 0;
      for(;;){
        let q = sb.from("app_docs").select("coll,id,data,updated_at").in("coll", colls);
        if(o && o.from) q = q.or("data->>date.gte." + o.from + ",data->>date.is.null");
        if(o && o.before) q = q.lt("data->>date", o.before);
        if(o && o.since) q = q.gte("updated_at", o.since);
        const {data, error} = await q.order("id").range(at, at + 999);
        if(error) throw error;
        out.push(...data); if(data.length < 1000) break; at += 1000;
      }
      return out;
    }
    function windowFrom(rows){ // balance sums since its starting point, so never cut after it; none saved = sum everything
      const b = rows.find(r => r.coll === "settings" && r.id === "balance"); if(!b) return null;
      const t = new Date(); t.setDate(1); t.setMonth(t.getMonth() - MONTHS); const cut = ymd(t), as = String((b.data || {}).asOf || "0000-00-00");
      return as < cut ? as : cut;
    }
    function overlay(rows){ // saves still waiting in the queue stay visible
      queue.forEach(o => { const i = rows.findIndex(r => r.coll === o.coll && r.id === o.id); if(o.kind === "del"){ if(i >= 0) rows.splice(i, 1); } else if(i >= 0) rows[i] = Object.assign({}, rows[i], {data: clone(o.data)}); else rows.push({coll: o.coll, id: o.id, data: clone(o.data), updated_at: null}); });
      return rows;
    }
    function remember(rows){ meta.clear(); base.clear(); rows.forEach(r => { meta.set(key(r.coll, r.id), r.updated_at || null); base.set(key(r.coll, r.id), js(r.data || {})); }); }
    /* rows(colls): every row of the collections, windowed for expenses/income. Returns {rows, stale}. */
    async function rows(colls){
      await qready(); let res, stale = false;
      try{
        const wc = colls.filter(c => WINDOWED.includes(c)), oc = colls.filter(c => !WINDOWED.includes(c));
        const rest = oc.length ? await pull(oc) : [];
        let f = null;
        if(wc.length && !all) f = windowFrom(rest);
        let win = wc.length ? await pull(wc, f ? {from: f} : null) : [];
        if(f && !win.some(r => r.coll === "expenses")){ f = null; win = await pull(wc); } // nothing in the window: dormant account, just load it all
        from = f; res = rest.concat(win);
      }catch(e){
        const snap = isNet(e) ? await kv.get("snap", uid()) : null;
        if(!snap) throw e;
        stale = true; from = snap.from || null; res = snap.rows.map(r => Object.assign({}, r)); root.__stale = 1;
        note("You are offline. Showing what was saved on this phone.", "ما فيه إنترنت. تشوف آخر بيانات انحفظت على الجوال.");
      }
      if(!stale){ lastFull = Date.now(); lastSync = res.reduce((a, r) => tnum(r.updated_at) > tnum(a) ? r.updated_at : a, null); remember(res); lastRows = res; saveSnap(); }
      return {rows: overlay(res.map(r => Object.assign({}, r))), stale};
    }
    function saveSnap(){ clearTimeout(snapTimer); snapTimer = setTimeout(() => { if(lastRows) kv.put("snap", uid(), {from, rows: lastRows}).catch(e => log("snapshot", e)); }, 1500); }
    // older expenses/income on demand: returns the rows before the window and widens it for good
    async function older(){
      if(!from || all) { all = true; return []; }
      const r = await pull(WINDOWED, {before: from}); r.forEach(x => { meta.set(key(x.coll, x.id), x.updated_at || null); base.set(key(x.coll, x.id), js(x.data || {})); });
      all = true; from = null; if(lastRows) lastRows = lastRows.concat(r); saveSnap(); return r;
    }
    // did another device save something since we last looked? (own saves and queued rows do not count)
    async function changed(){
      if(!lastSync || !uid() || uid() === "?") return false;
      if(Date.now() - lastFull > 10 * 60e3) return true; // a long time away: reload everything (also catches deletes)
      const r = (await pull(["debts", "goals", "prices", "products", "deals", "settings", "smsraw", "smscheck"], {since: lastSync})).concat(await pull(WINDOWED, {since: lastSync, from}));
      let any = false;
      r.forEach(x => { const k = key(x.coll, x.id); if(queue.some(o => o.coll === x.coll && o.id === x.id)) return; if(meta.get(k) !== (x.updated_at || null)) any = true; });
      return any;
    }

    /* ---- writing ---- */
    const merge = (mine, was, fresh) => { const m = Object.assign({}, fresh); Object.keys(mine).forEach(k => { if(js(mine[k]) !== js(was[k])) m[k] = mine[k]; }); Object.keys(was).forEach(k => { if(!(k in mine)) delete m[k]; }); return m; };
    async function enqueue(op){
      op.n = Date.now() * 1000 + (qn++ % 1000); op.uid = uid(); queue.push(op); await kv.put("queue", op.n, op).catch(e => log("queue", e));
      pendingChanged(); clearTimeout(qTimer); qTimer = setTimeout(() => flush(), 30000);
      note("Saved on this phone. It will sync when you are back online.", "انحفظ على الجوال. بيتزامن لما يرجع الإنترنت.");
    }
    const netErr = () => { const x = new Error("offline"); x.net = true; return x; };
    async function put(coll, id, data, o){
      o = o || {}; const k = key(coll, id), known = meta.has(k) ? meta.get(k) : undefined, ts = new Date().toISOString(); let res;
      data = clone(data);
      if(known === undefined) res = await sb.from("app_docs").upsert({coll, id, data, updated_at: ts}, {onConflict: "user_id,coll,id"}).select("updated_at");
      else { let q = sb.from("app_docs").update({data, updated_at: ts}).eq("coll", coll).eq("id", id); q = known === null ? q.is("updated_at", null) : q.eq("updated_at", known); res = await q.select("updated_at"); }
      if(res.error){
        if(isNet(res.error)){ if(o.replay) throw netErr(); return enqueue({coll, id, kind: "put", data}); }
        throw res.error;
      }
      if(known !== undefined && !(res.data && res.data.length)) return conflict(coll, id, data, o);
      meta.set(k, res.data && res.data[0] && res.data[0].updated_at || ts); base.set(k, js(data));
      if(lastRows){ const i = lastRows.findIndex(r => r.coll === coll && r.id === id); const row = {coll, id, data, updated_at: meta.get(k)}; if(i >= 0) lastRows[i] = row; else lastRows.push(row); saveSnap(); }
      lastSync = tnum(meta.get(k)) > tnum(lastSync) ? meta.get(k) : lastSync;
    }
    async function conflict(coll, id, mine, o){
      const k = key(coll, id), {data, error} = await sb.from("app_docs").select("id,data,updated_at").eq("coll", coll).eq("id", id);
      if(error){ if(isNet(error) && o.replay) throw netErr(); throw error; }
      const row = data && data[0];
      if(!row){ meta.delete(k); base.delete(k); note("This was deleted on another device.", "انحذف من جهاز ثاني."); env.conflict && env.conflict(); throw Object.assign(new Error("deleted elsewhere"), {code: "conflict"}); }
      meta.set(k, row.updated_at || null); const was = JSON.parse(base.get(k) || "{}"); base.set(k, js(row.data || {}));
      if(o.again){ note("Changed on another device, reloaded. Please try again.", "تغيّر من جهاز ثاني وانعاد تحميله. جرّب مرة ثانية."); env.conflict && env.conflict(); throw Object.assign(new Error("changed on another device"), {code: "conflict"}); }
      note("Changed on another device, reloaded. Your change was kept.", "تغيّر من جهاز ثاني وانعاد تحميله. تعديلك انحفظ.");
      await put(coll, id, merge(mine, was, row.data || {}), Object.assign({}, o, {again: 1})); env.conflict && env.conflict();
    }
    async function del(coll, id, o){
      o = o || {}; const {error} = await sb.from("app_docs").delete().eq("coll", coll).eq("id", id);
      if(error){ if(isNet(error)){ if(o.replay) throw netErr(); return enqueue({coll, id, kind: "del"}); } throw error; }
      meta.delete(key(coll, id)); base.delete(key(coll, id)); if(lastRows){ lastRows = lastRows.filter(r => !(r.coll === coll && r.id === id)); saveSnap(); }
    }
    async function flush(){ // returns how many waiting saves went through
      if(flushing || !queue.length) return 0; flushing = true; clearTimeout(qTimer); let done = 0;
      try{
        while(queue.length){
          const op = queue[0];
          try{
            if(op.uid && op.uid !== uid()){ /* another account's leftovers */ }
            else if(op.kind === "del") await del(op.coll, op.id, {replay: 1});
            else await put(op.coll, op.id, op.data, {replay: 1});
            done++;
          }catch(e){
            if(e && (e.net || isNet(e))) break;
            log("sync " + op.kind + " " + op.coll, e); note("One change could not be saved (" + (e && e.code === "conflict" ? "changed elsewhere" : "rejected") + ").", "تعذّر حفظ تعديل واحد.");
          }
          queue.shift(); await kv.del("queue", op.n).catch(() => {}); pendingChanged();
        }
      } finally { flushing = false; pendingChanged(); if(queue.length){ clearTimeout(qTimer); qTimer = setTimeout(() => flush(), 30000); } }
      return done;
    }
    let qp = null;
    const qready = () => qp || (qp = kv.all("queue").then(a => { queue = a.map(x => x[1]).filter(o => o && o.coll && !(o.uid && o.uid !== uid())).sort((x, y) => x.n - y.n); pendingChanged(); }));
    async function init(){ await qready(); return queue.length ? flush() : 0; } // call after the first load, so the saves replay against fresh rows
    return {snapNow: () => { clearTimeout(snapTimer); return lastRows ? kv.put("snap", uid(), {from, rows: lastRows}) : null; }, rows, older, changed, put, del, flush, init, clear: () => kv.clear(), pending: () => queue.length, partial: () => !!from && !all, windowFrom: () => from};
  }
  root.WData = create; if(typeof module !== "undefined" && module.exports) module.exports = create;
})(typeof window !== "undefined" ? window : globalThis);
