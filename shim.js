/* Smart Wallet: sign-in + a small saving layer on Supabase.
   It gives the app the same calls it used inside Claude (doc/collection, get/set/update/delete/add, onSnapshot),
   so the app code stays the same. Every row belongs to the signed-in user (row level security). */
(function(){
  const SUPABASE_URL = "https://rvqjjbgeossfygaglohe.supabase.co";
  const SUPABASE_KEY = "sb_publishable_DSFK-TyIwyuAzYjF0mWWNA_vOedk4zz"; // publishable key: safe in the browser
  // Never let a request hang forever (iPhone can stall requests on weak 4G or after the app sleeps).
  const timedFetch = (url, opts = {}) => {
    const ac = new AbortController(), ms = /\/storage\/v1\//.test(String(url)) ? 120000 : 20000;
    const t = setTimeout(() => ac.abort(), ms);
    if(opts.signal){ if(opts.signal.aborted) ac.abort(); else opts.signal.addEventListener("abort", () => ac.abort()); }
    return fetch(url, Object.assign({}, opts, {signal: ac.signal})).finally(() => clearTimeout(t));
  };
  // One app window only, so skip the browser lock that can freeze sign-in on iPhone after the app sleeps.
  const noLock = async (name, timeout, fn) => fn();
  window.__stage="client";
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {auth:{persistSession:true, autoRefreshToken:true, lock:noLock}, global:{fetch:timedFetch}});
  window.__sb = sb;
  let user = null, readyResolve; const ready = new Promise(r => readyResolve = r);

  /* ---------- data layer ---------- */
  /* v217: rows carry updated_at; writes are conditional on it (no silent overwrite across devices); collections refresh on
     resume/focus/online; expenses+income load a recent window; failed writes queue in IndexedDB and replay when online. */
  const cache = {};            // coll -> Map(id -> data)
  const meta = {};             // coll -> Map(id -> updated_at as the server has it)
  const win = {};              // coll -> {from: "YYYY-MM-DD" | null (everything loaded), older: Promise|null}
  const lastSync = {}, lastFull = {};
  const loaded = {};           // coll -> Promise
  const collSubs = {};         // coll -> Set(fn)
  const docSubs = {};          // "coll/id" -> Set(fn)
  const WINDOWED = {expenses: 1, income: 1}, WINDOW_MONTHS = 12;
  const log = (w, e) => { if(window.walletLog) window.walletLog(w, e); else (window.__errs = window.__errs || []).push(w + ": " + (e && e.message || e)); };
  const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
  const split = p => { const a = String(p).split("/"); return [a[0], a.slice(1).join("/")]; };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const tnum = t => Date.parse(t) || 0;
  function err(e){ const x = new Error(e && e.message || "error"); x.code = e && e.code === "conflict" ? "conflict" : /permission|denied|rls/i.test(x.message) ? "permission_denied" : "error"; return x; }
  // a network failure (no answer at all), not a rejection from the server
  const isNet = e => !!e && !e.code && (/fetch|network|abort|timeout|timed out|load failed|offline/i.test(String(e.message || e)) || (typeof navigator !== "undefined" && navigator.onLine === false));
  const applyPatch = (cur, patch) => { const o = clone(cur) || {}; Object.entries(patch || {}).forEach(([k, v]) => { if(v && v.__delete__) delete o[k]; else o[k] = clone(v); }); return o; };

  /* small notice on screen (bilingual, text only) */
  function note(en, ar){
    try{
      let AR = false; try{ AR = localStorage.getItem("w-lang") === "ar"; }catch(e){}
      const el = document.createElement("div"); el.setAttribute("role", "status"); el.textContent = AR ? ar : en;
      el.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:2000;max-width:420px;margin:0 auto;background:#0F2A4A;color:#fff;border-radius:12px;padding:12px 14px;font:500 14px/1.4 system-ui,sans-serif;box-shadow:0 8px 24px -8px rgba(0,0,0,.4)";
      if(AR) el.dir = "rtl"; (document.body || document.documentElement).appendChild(el); setTimeout(() => el.remove(), 6000);
    }catch(e){}
  }
  window.walletNote = note;

  /* ---------- offline storage (IndexedDB; plain memory if the browser has none) ---------- */
  const mem = {snap: new Map(), queue: new Map()};
  let dbp = null;
  const idb = () => dbp || (dbp = new Promise(res => { try{ const r = indexedDB.open("wallet-data", 1); r.onupgradeneeded = () => { r.result.createObjectStore("snap"); r.result.createObjectStore("queue"); }; r.onsuccess = () => res(r.result); r.onerror = r.onblocked = () => res(null); }catch(e){ res(null); } }));
  const kv = {
    async get(s, k){ const d = await idb(); if(!d) return mem[s].get(k); return new Promise(r => { try{ const q = d.transaction(s).objectStore(s).get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(undefined); }catch(e){ r(undefined); } }); },
    async put(s, k, v){ const d = await idb(); if(!d){ mem[s].set(k, v); return; } return new Promise(r => { try{ const t = d.transaction(s, "readwrite"); t.objectStore(s).put(v, k); t.oncomplete = t.onerror = t.onabort = () => r(); }catch(e){ r(); } }); },
    async del(s, k){ const d = await idb(); if(!d){ mem[s].delete(k); return; } return new Promise(r => { try{ const t = d.transaction(s, "readwrite"); t.objectStore(s).delete(k); t.oncomplete = t.onerror = t.onabort = () => r(); }catch(e){ r(); } }); },
    async all(s){ const d = await idb(); if(!d) return [...mem[s].entries()]; return new Promise(r => { try{ const o = d.transaction(s).objectStore(s), ks = o.getAllKeys(); ks.onsuccess = () => { const vs = o.getAll(); vs.onsuccess = () => r(ks.result.map((k, i) => [k, vs.result[i]])); vs.onerror = () => r([]); }; ks.onerror = () => r([]); }catch(e){ r([]); } }); },
    async clear(){ mem.snap.clear(); mem.queue.clear(); await new Promise(r => { try{ const q = indexedDB.deleteDatabase("wallet-main"); q.onsuccess = q.onerror = q.onblocked = () => r(); }catch(e){ r(); } }); const d = await idb(); if(!d) return; return new Promise(r => { try{ const t = d.transaction(["snap", "queue"], "readwrite"); t.objectStore("snap").clear(); t.objectStore("queue").clear(); t.oncomplete = t.onerror = t.onabort = () => r(); }catch(e){ r(); } }); }
  };
  const snapKey = c => (user ? user.id : "?") + "/" + c, snapTimer = {};
  function saveSnap(c){ clearTimeout(snapTimer[c]); snapTimer[c] = setTimeout(() => { if(!cache[c] || !user) return;
    kv.put("snap", snapKey(c), {from: win[c] && win[c].from || null, sync: lastSync[c] || null, rows: [...cache[c].entries()].map(([id, d]) => [id, d, meta[c].get(id) || null])}).catch(e => log("snapshot " + c, e)); }, 1500); }

  /* ---------- reading ---------- */
  const ymd = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  // Window start for a collection: 12 months back, or the balance starting point if that is older (the balance sums since then).
  // No starting point saved = the balance sums everything, so load everything.
  async function windowStart(c){
    if(!WINDOWED[c]) return null;
    await load("settings"); const bal = cache.settings && cache.settings.get("balance"); if(!bal) return null;
    const t = new Date(); t.setDate(1); t.setMonth(t.getMonth() - WINDOW_MONTHS); const cut = ymd(t), as = String(bal.asOf || "0000-00-00");
    const asM = as.slice(0, 7) + "-01"; // the whole month of the starting point
    return asM < cut ? asM : cut;
  }
  async function fetchRows(c, o){
    const out = []; let from = 0;
    for(;;){
      let q = sb.from("app_docs").select("id,data,updated_at").eq("coll", c);
      if(o.from) q = q.or("data->>date.gte." + o.from + ",data->>date.is.null");
      if(o.before) q = q.lt("data->>date", o.before);
      if(o.since) q = q.gte("updated_at", o.since);
      const {data, error} = await q.order("id").range(from, from + 999);
      if(error) throw error;
      out.push(...data); if(data.length < 1000) break; from += 1000;
    }
    return out;
  }
  const maxTs = (rows, prev) => rows.reduce((a, r) => tnum(r.updated_at) > tnum(a) ? r.updated_at : a, prev || null);
  function overlayQueue(c){ // changes made offline that have not reached the server yet stay visible
    queue.filter(o => o.coll === c && cache[c]).forEach(o => { if(o.kind === "del") cache[c].delete(o.id); else cache[c].set(o.id, clone(o.kind === "patch" ? applyPatch(cache[c].get(o.id), o.patch) : o.data)); });
  }
  async function load(c, force){
    if(loaded[c] && !force) return loaded[c];
    window.__stage = "loading"; (window.__pend = window.__pend || {})[c] = 1;
    const prev = loaded[c];
    loaded[c] = (async () => {
      const from = win[c] && win[c].from === null && cache[c] ? null : await windowStart(c); // a reload keeps older rows already fetched
      let rows, snap = null;
      try{ rows = await fetchRows(c, {from}); }
      catch(e){
        snap = isNet(e) ? await kv.get("snap", snapKey(c)) : null;
        if(!snap){ if(prev) loaded[c] = prev; else delete loaded[c]; delete window.__pend[c]; (window.__errs = window.__errs || []).push(c + ": " + (e && e.message)); throw err(e); }
        rows = snap.rows.map(r => ({id: r[0], data: r[1], updated_at: r[2]})); window.__stale = 1; note("You are offline. Showing what was saved on this phone.", "ما فيه إنترنت. تشوف آخر بيانات انحفظت على الجوال.");
      }
      const m = new Map(), t = new Map(); rows.forEach(r => { m.set(r.id, r.data); t.set(r.id, r.updated_at || null); });
      cache[c] = m; meta[c] = t; win[c] = {from: snap ? snap.from : from, older: null}; lastSync[c] = maxTs(rows, null); lastFull[c] = Date.now();
      overlayQueue(c); if(!snap) saveSnap(c); delete window.__pend[c]; return m;
    })();
    return loaded[c];
  }
  // pick up what other devices changed: only rows updated since the last sync (a full reload if away a long time, which also catches deletes)
  async function refresh(c){
    if(!loaded[c]) return; await loaded[c];
    if(Date.now() - (lastFull[c] || 0) > 10 * 60e3){ await load(c, true); emit(c); return; }
    const rows = await fetchRows(c, {from: win[c] && win[c].from, since: lastSync[c]});
    let changed = false;
    rows.forEach(r => { if(queue.some(o => o.coll === c && o.id === r.id)) return; if(meta[c].get(r.id) !== r.updated_at){ cache[c].set(r.id, r.data); meta[c].set(r.id, r.updated_at || null); changed = true; } });
    lastSync[c] = maxTs(rows, lastSync[c]); if(changed){ emit(c); saveSnap(c); }
  }
  // older rows on demand (month navigation, streaks)
  async function loadOlder(c){
    await load(c); const w = win[c]; if(!w || !w.from) return false; if(w.older) return w.older;
    w.older = (async () => {
      const rows = await fetchRows(c, {before: w.from});
      rows.forEach(r => { if(!cache[c].has(r.id)){ cache[c].set(r.id, r.data); meta[c].set(r.id, r.updated_at || null); } });
      w.from = null; emit(c); saveSnap(c); return true;
    })().catch(e => { w.older = null; throw e; });
    return w.older;
  }
  window.walletLoadOlder = c => loadOlder(c);
  window.walletPartial = c => (win[c] && win[c].from) || null;

  const docSnap = (c, id) => { const m = cache[c]; const has = !!(m && m.has(id)); const d = has ? m.get(id) : undefined; return {id, exists: has, data: () => clone(d)}; };
  const collSnap = c => { const docs = [...(cache[c] || new Map()).entries()].map(([id, d]) => ({id, exists: true, data: () => clone(d)})); return {docs, size: docs.length, empty: !docs.length, forEach: f => docs.forEach(f)}; };
  function emit(c, id){
    (collSubs[c] || []).forEach(f => { try{ f(collSnap(c)); }catch(e){ console.error(e); } });
    if(id != null) (docSubs[c + "/" + id] || []).forEach(f => { try{ f(docSnap(c, id)); }catch(e){ console.error(e); } });
    else Object.keys(docSubs).filter(k => k.startsWith(c + "/")).forEach(k => docSubs[k].forEach(f => { try{ f(docSnap(c, k.slice(c.length + 1))); }catch(e){ log("snapshot", e); } }));
  }

  /* ---------- writing: conditional on updated_at; offline writes wait in a queue ---------- */
  let queue = [], flushing = false, qn = 0, qTimer = 0;
  const pendingChanged = () => { window.__pendingWrites = queue.length; try{ window.dispatchEvent(new CustomEvent("wallet-sync", {detail: {pending: queue.length}})); }catch(e){} };
  async function enqueue(op){
    op.n = Date.now() * 1000 + (qn++ % 1000); op.uid = user && user.id; queue.push(op);
    await kv.put("queue", op.n, op).catch(e => log("queue", e));
    const c = op.coll; if(cache[c]){ if(op.kind === "del") cache[c].delete(op.id); else cache[c].set(op.id, clone(op.kind === "patch" ? applyPatch(cache[c].get(op.id), op.patch) : op.data)); emit(c, op.id); }
    pendingChanged(); clearTimeout(qTimer); qTimer = setTimeout(() => flush(), 30000);
    note("Saved on this phone. It will sync when you are back online.", "انحفظ على الجوال. بيتزامن لما يرجع الإنترنت.");
  }
  async function commit(c, id, data, patch, known, o){
    o = o || {}; const ts = new Date().toISOString(); let res;
    if(known === undefined) res = await sb.from("app_docs").upsert({coll: c, id, data, updated_at: ts}, {onConflict: "user_id,coll,id"}).select("updated_at");
    else { let q = sb.from("app_docs").update({data, updated_at: ts}).eq("coll", c).eq("id", id); q = known === null ? q.is("updated_at", null) : q.eq("updated_at", known); res = await q.select("updated_at"); }
    if(res.error){
      if(isNet(res.error)){ if(o.replay){ const x = new Error("offline"); x.net = true; throw x; } return enqueue({coll: c, id, kind: patch ? "patch" : "set", data: patch ? undefined : data, patch, known}); }
      throw err(res.error);
    }
    if(known !== undefined && !(res.data && res.data.length)) return conflict(c, id, patch, o);
    meta[c].set(id, res.data && res.data[0] && res.data[0].updated_at || ts); cache[c].set(id, clone(data)); emit(c, id); saveSnap(c);
  }
  // someone else changed this row since we read it: reload it, keep a field patch on top of the fresh copy, tell the person
  async function conflict(c, id, patch, o){
    const {data, error} = await sb.from("app_docs").select("id,data,updated_at").eq("coll", c).eq("id", id);
    if(error){ if(isNet(error) && o.replay){ const x = new Error("offline"); x.net = true; throw x; } throw err(error); }
    const row = data && data[0];
    if(!row){ cache[c].delete(id); meta[c].delete(id); emit(c, id); note("This was deleted on another device.", "انحذف من جهاز ثاني."); throw Object.assign(new Error("deleted elsewhere"), {code: "conflict"}); }
    cache[c].set(id, row.data); meta[c].set(id, row.updated_at || null); emit(c, id);
    if(patch && !o.again){
      note("Changed on another device, reloaded. Your change was kept.", "تغيّر من جهاز ثاني وانعاد تحميله. تعديلك انحفظ.");
      return commit(c, id, applyPatch(row.data, patch), patch, row.updated_at || null, Object.assign({}, o, {again: 1}));
    }
    note("Changed on another device, reloaded. Please try again.", "تغيّر من جهاز ثاني وانعاد تحميله. جرّب مرة ثانية.");
    throw Object.assign(new Error("changed on another device"), {code: "conflict"});
  }
  async function write(c, id, data, patch){
    await load(c);
    return commit(c, id, data, patch, meta[c].has(id) ? meta[c].get(id) : undefined);
  }
  async function remove(c, id){
    await load(c);
    const {error} = await sb.from("app_docs").delete().eq("coll", c).eq("id", id);
    if(error){ if(isNet(error)) return enqueue({coll: c, id, kind: "del"}); throw err(error); }
    cache[c].delete(id); meta[c].delete(id); emit(c, id); saveSnap(c);
  }
  async function flush(){
    if(flushing || !user || !queue.length) return; flushing = true; clearTimeout(qTimer);
    try{
      while(queue.length){
        const op = queue[0], c = op.coll;
        try{
          if(op.uid && user && op.uid !== user.id){ /* another account's leftovers: drop */ }
          else {
            await load(c);
            if(op.kind === "del"){ const {error} = await sb.from("app_docs").delete().eq("coll", c).eq("id", op.id); if(error) throw error; cache[c].delete(op.id); meta[c].delete(op.id); }
            else if(op.kind === "patch"){
              const {data, error} = await sb.from("app_docs").select("id,data,updated_at").eq("coll", c).eq("id", op.id); if(error) throw error;
              const row = data && data[0]; if(!row){ const x = new Error("row is gone"); x.code = "gone"; throw x; }
              await commit(c, op.id, applyPatch(row.data, op.patch), op.patch, row.updated_at || null, {replay: 1});
            } else { /* replay against the version the save was made from, even after a restart */ await commit(c, op.id, op.data, null, "known" in op ? op.known : (meta[c].has(op.id) ? meta[c].get(op.id) : undefined), {replay: 1}); }
          }
        }catch(e){
          if(e && (e.net || isNet(e))){ break; }                     // still offline: keep the rest for next time
          log("sync " + op.kind + " " + c, e); note("One change could not be saved (" + (e && e.code === "conflict" ? "changed elsewhere" : "rejected") + ").", "تعذّر حفظ تعديل واحد.");
        }
        queue.shift(); await kv.del("queue", op.n).catch(() => {}); pendingChanged();
      }
    } finally { flushing = false; pendingChanged(); if(queue.length){ clearTimeout(qTimer); qTimer = setTimeout(() => flush(), 30000); } }
  }
  async function initQueue(){
    const all = await kv.all("queue"); queue = all.map(x => x[1]).filter(o => o && o.coll && !(o.uid && user && o.uid !== user.id)).sort((a, b) => a.n - b.n);
    pendingChanged(); if(queue.length) flush();
  }
  // coming back to the app, getting focus or getting the connection back: send waiting changes, then pick up other devices' changes
  let lastResume = 0;
  async function resume(force){
    if(!user || (!force && Date.now() - lastResume < 3000)) return; lastResume = Date.now();
    await flush();
    await Promise.all(Object.keys(loaded).map(c => refresh(c).catch(e => log("refresh " + c, e))));
  }
  document.addEventListener("visibilitychange", () => { if(document.visibilityState === "visible") resume(); });
  window.addEventListener("focus", () => resume());
  window.addEventListener("online", () => resume(true));
  window.walletSync = {pending: () => queue.length, flush, resume: () => resume(true), reload: c => load(c, true).then(() => emit(c))};

  function docRef(path){
    const [c, id] = split(path);
    return {
      id, path,
      async get(){ await load(c); return docSnap(c, id); },
      async set(data){ return write(c, id, clone(data) || {}); },
      async update(patch){ await load(c); if(!cache[c].has(id)) throw Object.assign(new Error("not found"), {code: "not_found"});
        patch = clone(patch) || {}; return write(c, id, applyPatch(cache[c].get(id), patch), patch); },
      async delete(){ return remove(c, id); },
      onSnapshot(fn, onErr){ const k = c + "/" + id; (docSubs[k] = docSubs[k] || new Set()).add(fn);
        load(c).then(() => fn(docSnap(c, id))).catch(e => onErr && onErr(e)); return () => docSubs[k].delete(fn); }
    };
  }
  function collRef(c){
    return {
      doc: id => docRef(c + "/" + (id || newId())),
      async add(data){ const id = newId(); await write(c, id, clone(data) || {}); return docRef(c + "/" + id); },
      async get(){ await load(c); return collSnap(c); },
      onSnapshot(fn, onErr){ (collSubs[c] = collSubs[c] || new Set()).add(fn);
        load(c).then(() => fn(collSnap(c))).catch(e => onErr && onErr(e)); return () => collSubs[c].delete(fn); }
    };
  }
  const db = {doc: docRef, collection: collRef};

  /* ---------- receipt and product photos: private storage, one folder per user ---------- */
  const assets = {
    async upload(blob){
      const byExt = {png:"image/png", jpg:"image/jpeg", jpeg:"image/jpeg", webp:"image/webp", gif:"image/gif", heic:"image/heic", heif:"image/heif", pdf:"application/pdf"};
      const type = blob.type || byExt[String(blob.name || "").split(".").pop().toLowerCase()] || "application/octet-stream", ext = (type.split("/")[1] || "bin").replace(/[^a-z0-9]/gi, "").slice(0, 5);
      const path = user.id + "/" + newId() + "." + ext;
      const {error} = await sb.storage.from("receipts").upload(path, blob, {contentType: type});
      if(error) throw err(error);
      const {data, error: e2} = await sb.storage.from("receipts").createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
      if(e2) throw err(e2);
      return {id: path, url: data.signedUrl, contentType: type, sizeBytes: blob.size};
    },
    async delete(id){ await sb.storage.from("receipts").remove([id]); },
    async list(){ return {assets: [], usage: {}}; }
  };

  /* ---------- claude.use("sample"): Claude through the "ai" Edge Function ---------- */
  function makeSample(sb, fnUrl){
    const err = (code, message, text) => { const e = {code, message}; if (text) e.text = text; if (code === "cancelled") e.name = "AbortError"; return e; };
    const IMG_TYPES = ["image/jpeg","image/png","image/webp","image/gif"];

    // Downsize to ~1.2 MP JPEG, like the claude.ai runtime does
    async function toImageBlock(blob){
      if (!(blob instanceof Blob)) throw err("invalid_request","images must be Blobs");
      if (blob.size > 20e6) throw err("image_rejected","Image over 20 MB");
      let bmp;
      try { bmp = await createImageBitmap(blob, {imageOrientation:"from-image"}); }
      catch {
        // Fallback (e.g. HEIC or a file with no type): let the browser decode it as an <img>
        bmp = await new Promise((ok, no) => { const u = URL.createObjectURL(blob), im = new Image();
          im.onload = () => { URL.revokeObjectURL(u); ok({width: im.naturalWidth, height: im.naturalHeight, img: im}); };
          im.onerror = () => { URL.revokeObjectURL(u); no(err("image_rejected","Could not open that image")); }; im.src = u; });
      }
      const k = Math.min(1, Math.sqrt(1.2e6 / (bmp.width * bmp.height)));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      c.getContext("2d").drawImage(bmp.img || bmp, 0, 0, c.width, c.height);
      const url = c.toDataURL("image/jpeg", 0.85);
      return {type:"image", source:{type:"base64", media_type:"image/jpeg", data:url.slice(url.indexOf(",")+1)}};
    }

    function toTurns(input){
      if (typeof input === "string") { if (!input.trim()) throw err("invalid_request","input is empty"); return [{role:"user", content:input}]; }
      if (!Array.isArray(input) || !input.length) throw err("invalid_request","input must be a string or a list of turns");
      const out = [];
      for (const t of input) {
        if (!t || (t.role !== "user" && t.role !== "assistant") || typeof t.content !== "string" || !t.content.trim()) throw err("invalid_request","each turn needs role user|assistant and text content");
        const last = out[out.length-1];
        if (last && last.role === t.role) last.content += "\n\n" + t.content; else out.push({role:t.role, content:t.content});
      }
      if (out[0].role !== "user" || out[out.length-1].role !== "user") throw err("invalid_request","turns must start and end with a user turn");
      return out;
    }

    async function round(body, signal){
      const {data:{session}} = await sb.auth.getSession();
      if (!session) throw err("session_expired","Sign in again.");
      let res;
      try {
        res = await fetch(fnUrl, {method:"POST", signal, headers:{"Content-Type":"application/json", Authorization:"Bearer "+session.access_token, apikey:SUPABASE_KEY}, body:JSON.stringify(body)});
      } catch (e) { throw signal?.aborted ? err("cancelled","Stopped") : err("upstream_error","No connection"); }
      let data = null; try { data = await res.json(); } catch {}
      if (!res.ok || !data || data.error) {
        const e = data?.error || {};
        if (res.status === 401) throw err("session_expired", e.message || "Sign in again.");
        throw err(e.code || "upstream_error", e.message || ("AI error " + res.status));
      }
      return data;
    }

    async function run(input, opts, asJson){
      opts = opts || {};
      if (Object.prototype.toString.call(opts) !== "[object Object]") throw err("invalid_request","options must be a plain object");
      const signal = opts.signal;
      if (signal && !(signal instanceof AbortSignal)) throw err("invalid_request","signal must be an AbortSignal (pass ctl.signal)");
      if (signal?.aborted) throw err("cancelled","Stopped");
      const turns = toTurns(input);
      const msgs = turns.map(t => ({role:t.role, content:[{type:"text", text:t.content}]}));
      let imgs = opts.images ? (opts.images instanceof Blob ? [opts.images] : Array.from(opts.images)) : [];
      if (imgs.length > 5) throw err("image_rejected","At most 5 images");
      if (imgs.length) { const blocks = await Promise.all(imgs.map(toImageBlock)); msgs[msgs.length-1].content.unshift(...blocks); }
      const tools = Array.isArray(opts.tools) ? opts.tools : [];
      const byName = Object.fromEntries(tools.map(t => [t.name, t]));
      const toolDefs = tools.map(t => ({name:t.name, description:t.description, input_schema:t.inputSchema || {type:"object", properties:{}}}));
      const tier = ({quick:1, default:1})[opts.modelTier] ? opts.modelTier : "default"; // v216: no "complex" (top tier) from the page
      let all = "", last = "", truncated = false;
      for (let r = 0; r < 6; r++) {
        const data = await round({messages:msgs, tools: toolDefs, tier, effort:opts.effort, json:asJson}, signal);
        if (signal?.aborted) throw err("cancelled","Stopped", all || undefined);
        if (data.stop_reason === "refusal") throw err("refused","Claude declined this request.");
        last = data.content.filter(b => b.type === "text").map(b => b.text).join("").trim();
        if (last) { all = all ? all + "\n\n" + last : last; try { opts.onText?.({text:all, delta: all === last ? last : "\n\n"+last}); } catch(e){ console.error(e); } }
        truncated = data.stop_reason === "max_tokens";
        const uses = data.content.filter(b => b.type === "tool_use");
        if (data.stop_reason !== "tool_use" || !uses.length) break;
        msgs.push({role:"assistant", content:data.content});
        const results = await Promise.all(uses.map(async u => {
          const t = byName[u.name];
          try {
            if (!t) throw new Error("Unknown tool " + u.name);
            const out = await t.execute(u.input || {}, {signal: signal || new AbortController().signal});
            return {type:"tool_result", tool_use_id:u.id, content: (typeof out === "string" ? out : JSON.stringify(out ?? null)).slice(0, 32000)};
          } catch (e) { return {type:"tool_result", tool_use_id:u.id, is_error:true, content:"Error: " + (e?.message || e)}; }
        }));
        msgs.push({role:"user", content:results});
      }
      if (!all) throw err("empty_completion","Claude wrote no text.");
      if (!asJson) return {text:all, truncated, modelTierApplied:tier};
      const src = last || all;
      const tryParse = s => { try { return {ok:true, v:JSON.parse(s)}; } catch { return {ok:false}; } };
      let p = tryParse(src.trim());
      if (!p.ok) { const m = src.match(/```(?:json)?\s*([\s\S]*?)```/); if (m) p = tryParse(m[1].trim()); }
      if (!p.ok) { const i = src.search(/[\[{]/), j = Math.max(src.lastIndexOf("}"), src.lastIndexOf("]")); if (i >= 0 && j > i) p = tryParse(src.slice(i, j+1)); }
      if (!p.ok || truncated) throw err("invalid_json", truncated ? "Answer was cut short" : "No JSON in the answer", all);
      return p.v;
    }

    const sample = (input, opts) => run(input, opts, false);
    sample.json = (input, opts) => run(input, opts, true);
    sample.limits = async () => ({maxPromptBytes:262144, images:{maxCount:5, maxInputBytes:20e6, mediaTypes:IMG_TYPES}, tools:{maxCount:20}, modelTiers:["default","quick"]});
    return Object.freeze(sample);
  }
  const sampleNS = makeSample(sb, SUPABASE_URL + "/functions/v1/ai");

  window.claude = { use: async name => { if(name === "db"){ await ready; return db; } if(name === "assets"){ await ready; return assets; } if(name === "sample"){ await ready; return sampleNS; } return null; } };

  /* ---------- sign-in screen ---------- */
  /* v216: sign-in uses the app look (IBM Plex, navy top with a wave, blue button), same as the welcome screen */
  const css = `#authGate{position:fixed;inset:0;z-index:1000;background:#F1F5F9;color:#0F172A;display:block;overflow:auto;-webkit-overflow-scrolling:touch;font-family:"IBM Plex Sans","IBM Plex Sans Arabic",-apple-system,BlinkMacSystemFont,system-ui,sans-serif}
#authGate .agw{max-width:440px;margin:0 auto;min-height:100%;display:flex;flex-direction:column}
#authGate .agt{position:relative;background:#0F2A4A;color:#fff;text-align:center;padding:calc(max(22px,env(safe-area-inset-top)) + 14px) 24px 18px}
#authGate .agt img{width:64px;height:64px;border-radius:16px;display:block;margin:6px auto 10px;box-shadow:0 8px 20px -10px rgba(0,0,0,.6)}
#authGate h1{font-size:26px;font-weight:600;margin:0;letter-spacing:-.01em}
#authGate .agv{display:block;width:100%;height:26px;margin-top:-1px;background:linear-gradient(#0F2A4A 50%,#F1F5F9 50%);fill:#F1F5F9}
#authGate .agb{flex:1;display:flex;flex-direction:column;gap:12px;padding:8px 20px calc(24px + env(safe-area-inset-bottom))}
#authGate.kb .agb{padding-bottom:12px}#authGate.kb .agt{padding-top:12px;padding-bottom:8px}#authGate.kb .agt img,#authGate.kb p{display:none}#authGate.kb h1{font-size:22px}
#authGate p{margin:0;color:#64748B;font-size:15px;line-height:1.45}
#authGate form{background:#fff;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px}
#authGate label{font-size:13px;font-weight:600;color:#64748B}
#authGate input{height:48px;border-radius:12px;border:1px solid #E2E8F0;background:#F8FAFC;color:#0F172A;padding:0 12px;font:16px inherit;font-family:inherit;width:100%;box-sizing:border-box}
#authGate button{height:48px;border:none;border-radius:14px;font:600 16px inherit;font-family:inherit;cursor:pointer}
#authGate .go{background:#2563EB;color:#fff;min-height:50px}#authGate .go:disabled{opacity:.6}
#authGate .sw,#authGate .fg,#authGate .lg{background:none;color:#2563EB;min-height:44px;height:44px}
#authGate .fg{font-size:14px;font-weight:500;height:36px;min-height:36px;align-self:flex-start;padding:0}
#authGate .st{min-height:1.3em;font-size:14px;text-align:center;color:#64748B}
#authGate .st.err{color:#DC2626}`;
  function gate(){
    if(document.getElementById("authGate")) return;
    const st = document.createElement("style"); st.textContent = css + `
#authGate[dir=rtl] .agb{text-align:right}#authGate[dir=rtl] input{text-align:left}#authGate .agt .lg{position:absolute;top:max(14px,env(safe-area-inset-top));inset-inline-end:14px;color:#fff;background:rgba(255,255,255,.14);border-radius:22px;padding:0 14px;font-size:14px;height:44px}#authGate.kb .agt .lg{top:6px}`; document.head.appendChild(st);
    const g = document.createElement("div"); g.id = "authGate";
    let AR = false; try{ let l = localStorage.getItem("w-lang"); if(!l){ l = /^ar/i.test(navigator.language || "") ? "ar" : "en"; localStorage.setItem("w-lang", l); } AR = l === "ar"; }catch(e){} // v216: phone language by default
    const T = (en, ar) => AR ? ar : en;
    let signup = /[?&]join=1\b/.test(location.search), forgot = false, msg = "", bad = false; // v216: ?join=1 (from the welcome screen) opens on Create account
    const errTx = m => /invalid login|invalid credentials/i.test(m) ? T("Email or password is not correct.","البريد أو كلمة السر غير صحيحة.") : /already registered|already exists/i.test(m) ? T("This email is already registered. Try signing in.","هذا البريد مسجل من قبل. جرب تسجيل الدخول.") : /rate limit|too many|seconds/i.test(m) ? T("Too many tries. Wait a moment and try again.","محاولات كثيرة. انتظر شوي وجرب مرة ثانية.") : /network|fetch/i.test(m) ? T("No connection. Check your internet and try again.","ما فيه اتصال. تأكد من الإنترنت وجرب مرة ثانية.") : /password/i.test(m) ? T("Password must be at least 6 characters.","كلمة السر لازم تكون 6 خانات على الأقل.") : /email/i.test(m) ? T("Check your email address and try again.","تأكد من البريد الإلكتروني وجرب مرة ثانية.") : T("Something went wrong. Try again.","صار خطأ. جرب مرة ثانية.");
    function draw(){
      const em = (g.querySelector("#gEmail") || {}).value || "", pw = (g.querySelector("#gPass") || {}).value || "";
      g.dir = AR ? "rtl" : "ltr"; g.lang = AR ? "ar" : "en";
      const top = `<div class="agt"><button class="lg" type="button">${AR ? "English" : "العربية"}</button><img src="icon-192.png" alt=""><h1>${T("Smart Wallet","المحفظة الذكية")}</h1></div><svg class="agv" viewBox="0 0 786 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0,20 C98,0 295,0 393,20 C491,40 688,40 786,20 L786,40 L0,40Z"/></svg>`;
      g.innerHTML = forgot
      ? `<div class="agw">${top}<div class="agb"><p>${T("Enter your email and we will send you a link to choose a new password.","اكتب بريدك الإلكتروني وبنرسل لك رابط تختار منه كلمة سر جديدة.")}</p>
      <form novalidate><label for="gEmail">${T("Email","البريد الإلكتروني")}</label><input id="gEmail" type="email" dir="ltr" autocomplete="email" inputmode="email">
      <button class="go" type="submit">${T("Send reset link","أرسل رابط التغيير")}</button><div class="st${bad ? " err" : ""}" role="status">${msg}</div></form>
      <button class="sw" type="button">${T("Back to sign in","رجوع لتسجيل الدخول")}</button></div></div>`
      : `<div class="agw">${top}<div class="agb"><p>${T("Your balance, spending, prices and deals in one place.","رصيدك ومصاريفك والأسعار والصفقات في مكان واحد.")}</p>
      <form novalidate><label for="gEmail">${T("Email","البريد الإلكتروني")}</label><input id="gEmail" type="email" dir="ltr" autocomplete="email" inputmode="email">
      <label for="gPass">${T("Password","كلمة السر")}</label><input id="gPass" type="password" dir="ltr" autocomplete="${signup ? "new-password" : "current-password"}">
      ${signup ? "" : `<button class="fg" type="button">${T("Forgot password?","نسيت كلمة السر؟")}</button>`}
      <button class="go" type="submit">${signup ? T("Create account","إنشاء حساب") : T("Sign in","تسجيل الدخول")}</button><div class="st${bad ? " err" : ""}" role="status">${msg}</div></form>
      <button class="sw" type="button">${signup ? T("Have an account? Sign in","عندك حساب؟ سجل دخولك") : T("New here? Create an account","جديد هنا؟ سوّ حساب")}</button></div></div>`;
      const pwEl = g.querySelector("#gPass"); g.querySelector("#gEmail").value = em; if(pwEl) pwEl.value = pw;
      const go = g.querySelector(".go"), sw = g.querySelector(".sw"), fg = g.querySelector(".fg");
      g.querySelector(".lg").onclick = () => { AR = !AR; try{ localStorage.setItem("w-lang", AR ? "ar" : "en"); }catch(e){} msg = ""; bad = false; draw(); };
      sw.onclick = () => { if(forgot) forgot = false; else signup = !signup; msg = ""; bad = false; draw(); };
      if(fg) fg.onclick = () => { forgot = true; msg = ""; bad = false; draw(); };
      g.querySelector("form").onsubmit = async e => {
        e.preventDefault(); const s = g.querySelector(".st"), email = g.querySelector("#gEmail").value.trim();
        if(forgot){
          if(!/^\S+@\S+\.\S+$/.test(email)){ msg = T("Check your email address and try again.","تأكد من البريد الإلكتروني وجرب مرة ثانية."); bad = true; s.textContent = msg; s.className = "st err"; return; }
          go.disabled = true; s.className = "st"; s.textContent = T("Sending…","جاري الإرسال…");
          const {error} = await sb.auth.resetPasswordForEmail(email, {redirectTo: location.origin + "/"});
          go.disabled = false;
          // same answer whether or not the email has an account (nobody can probe who is registered)
          if(error && /rate limit|too many|seconds|network|fetch/i.test(error.message)){ msg = errTx(error.message); bad = true; s.textContent = msg; s.className = "st err"; return; }
          msg = T("If this email has an account, a link is on its way (check spam too). Choose your new password there, then sign in here.","إذا هذا البريد له حساب، الرابط في الطريق (شيك على الرسائل غير المرغوبة كمان). اختر كلمة السر الجديدة منه، وبعدها سجل دخولك هنا."); bad = false; s.textContent = msg; s.className = "st"; return;
        }
        const password = g.querySelector("#gPass").value;
        s.className = "st"; if(!email || password.length < 6){ msg = T("Enter your email and a password of at least 6 characters.","اكتب بريدك الإلكتروني وكلمة سر من 6 خانات على الأقل."); bad = true; s.textContent = msg; s.className = "st err"; return; }
        go.disabled = true; s.textContent = signup ? T("Creating your account…","جاري إنشاء حسابك…") : T("Signing in…","جاري تسجيل الدخول…");
        const {data, error} = signup ? await sb.auth.signUp({email, password}) : await sb.auth.signInWithPassword({email, password});
        go.disabled = false;
        if(error){ s.textContent = /confirm/i.test(error.message) ? T("Please tap the confirm link in your email first, then sign in.","اضغط رابط التأكيد في بريدك أولًا، بعدها سجل دخولك.") : errTx(error.message); s.className = "st err"; msg = s.textContent; bad = true; return; }
        if(signup && !data.session){ signup = false; msg = T("Check your email and tap the confirm link, then sign in here.","شيك على بريدك واضغط رابط التأكيد، بعدها سجل دخولك هنا."); bad = false; draw(); }
      };
    }
    /* v205: keep the button above the iPhone keyboard (same visualViewport pattern as the app's sheets) */
    const vv = window.visualViewport;
    const fit = () => {
      if(!vv) return; const kb = innerHeight - vv.height - vv.offsetTop > 100 || vv.height < innerHeight - 100;
      g.style.height = vv.height + "px"; g.style.top = vv.offsetTop + "px"; g.style.bottom = "auto"; g.classList.toggle("kb", kb);
      const f = document.activeElement; if(kb && f && g.contains(f)) setTimeout(() => { const b = g.querySelector(".go"); if(b) b.scrollIntoView({block:"end"}); }, 50);
    };
    if(vv){ vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
    g.addEventListener("focusin", () => setTimeout(fit, 300));
    document.body.appendChild(g); draw();
  }
  function start(u){
    // signed in from the new app's welcome screen: go straight back there (its own first-time questions run, not the old setup)
    if(u && /[?&]signin=new\b/.test(location.search)){ location.replace(location.pathname.replace(/old\.html$/, "")); return; }
    if(user) { if(!u || u.id !== user.id) location.reload(); return; }
    if(!u){ if(document.body) gate(); else document.addEventListener("DOMContentLoaded", gate); return; }
    user = u; window.__stage="signed in"; const g = document.getElementById("authGate"); if(g) g.remove(); readyResolve(); initQueue();
  }
  window.walletEmail = () => (user && user.email) || "";
  window.walletSignOut = async () => {
    // stop pushes for this account on this phone (Security JC-015)
    try { await Promise.race([(async () => { const r = await navigator.serviceWorker.ready, x = await r.pushManager.getSubscription(); if (x) { const ep = x.endpoint; await x.unsubscribe(); await sb.rpc("push_off", { p_endpoint: ep }); } })(), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
    await kv.clear(); await sb.auth.signOut(); location.reload(); };
  /* Delete account: photos, all saved data, then the login itself (SQL function delete_my_account() in Supabase). */
  window.walletDeleteAccount = async () => {
    if(!user) throw new Error("not signed in");
    const bucket = sb.storage.from("receipts");
    for(let i = 0; i < 50; i++){
      const {data, error} = await bucket.list(user.id, {limit: 1000});
      if(error || !data || !data.length) break;
      const {error: e2} = await bucket.remove(data.map(f => user.id + "/" + f.name));
      if(e2) break;
    }
    const {error} = await sb.rpc("delete_my_account");
    if(error){ // function not installed yet: still wipe the data this user can delete
      const {error: e3} = await sb.from("app_docs").delete().eq("user_id", user.id);
      if(e3) throw err(e3);
    }
    try{ await kv.clear(); }catch(e){}
    try{ Object.keys(localStorage).filter(k => /^w-/.test(k) && k !== "w-lang").forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); }catch(e){}
    try{ await sb.auth.signOut({scope: "local"}); }catch(e){}
  };
  window.__stage="checking sign-in";
  sb.auth.getSession().then(({data, error}) => { if(error) (window.__errs||[]).push("session: "+error.message); start(data && data.session && data.session.user); })
    .catch(e => { (window.__errs||[]).push("session: "+(e && e.message || e)); start(null); });
  sb.auth.onAuthStateChange((ev, session) => { if(ev === "SIGNED_OUT") kv.clear().catch(() => {}); if(ev === "SIGNED_IN" || ev === "SIGNED_OUT") start(session && session.user); });
  if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
