// Shared fake Supabase for tests (made-up data, no network). makeServer() -> {rows, offline, reject, calls, set, get, from}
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
      eq(k, v){ st.f.push(r => get(r, k) === v); return b; }, in(k, vs){ st.f.push(r => vs.includes(get(r, k))); return b; }, is(k, v){ st.f.push(r => get(r, k) == null); return b; }, gte(k, v){ st.desc.push(k + ">=" + v); st.f.push(r => get(r, k) != null && new Date(get(r, k)) >= new Date(v)); return b; },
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

module.exports = makeServer;
