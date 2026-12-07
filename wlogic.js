/* Smart Wallet v218: the three rules the new features follow, as plain functions (no screen, no network), so tests can check them.
   WL.cheaperElsewhere(items, store, community, today)  "3 items were cheaper at <store> this week" (shared price book)
   WL.matchStatement(lines, expenses)                   statement lines that have no matching expense
   WL.setupSteps(state)                                 state of the bank-message setup steps
   Browser: window.WL. Node: module.exports. */
(function (root) {
  "use strict";
  const norm = s => String(s == null ? "" : s).trim().replace(/\s+/g, " ");
  const cents = v => Math.round((+v || 0) * 100);
  const dayNo = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "")); if (!m) return NaN; const t = Date.UTC(+m[1], +m[2] - 1, +m[3]); return new Date(t).getUTCDate() === +m[3] ? Math.round(t / 864e5) : NaN; };

  // ---- 1. Cheaper elsewhere ----
  // A pack size as a comparable value: "1 L" = "1000 ml" = "1l"; "500 g" = "0.5 kg"; "12 pcs" = "12 x". Empty or unreadable = null (no match claimed).
  const UNIT = { l: ["v", 1000], ltr: ["v", 1000], liter: ["v", 1000], litre: ["v", 1000], ml: ["v", 1], g: ["m", 1], gm: ["m", 1], gram: ["m", 1], kg: ["m", 1000], pc: ["c", 1], pcs: ["c", 1], piece: ["c", 1], pieces: ["c", 1], x: ["c", 1], bag: ["c", 1], bags: ["c", 1], pack: ["c", 1], packs: ["c", 1], can: ["c", 1], cans: ["c", 1], bottle: ["c", 1], bottles: ["c", 1], roll: ["c", 1], rolls: ["c", 1], "": ["c", 1] };
  function sizeKey(size) {
    const s = norm(size).toLowerCase().replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/,/g, ".");
    const m = /^(\d+(?:\.\d+)?)\s*([a-z]*)$/.exec(s) || /^(\d+)\s*x\s*(\d+(?:\.\d+)?)\s*([a-z]+)$/.exec(s);
    if (!m) return null;
    if (m.length == 4) { const u = UNIT[m[3]]; return u ? u[0] + ":" + Math.round(+m[1] * +m[2] * u[1] * 1000) / 1000 : null; } // "6 x 250 ml"
    const u = UNIT[m[2]]; if (!u) return null;
    const v = +m[1] * u[1]; return v > 0 ? u[0] + ":" + Math.round(v * 1000) / 1000 : null;
  }
  const nameKey = s => norm(s).toLowerCase();
  // same product = same name (case and spaces ignored) AND the same readable size. No size on either side = not the same product.
  const sameProduct = (a, b) => { const ka = sizeKey(a.size), kb = sizeKey(b.size); return !!nameKey(a.item) && nameKey(a.item) == nameKey(b.item) && ka != null && ka == kb; };
  const MAX_AGE = 14; // days
  // The server's recent-price answer hides the date when only one person shares a product (privacy); the row is then known to be inside the window, so it is dated at the window's oldest day (never fresher than it is).
  const windowDate = (today, days) => { const t = dayNo(today); return isNaN(t) ? "" : new Date((t - (days == null ? MAX_AGE : days)) * 864e5).toISOString().slice(0, 10); };
  const recentRows = (rows, today) => (Array.isArray(rows) ? rows : []).map(x => ({ item: x.item, size: x.size, store: x.store, price: x.price, last_date: x.price_date == null ? windowDate(today) : x.price_date }));
  const isOnline = st => /\((shared|online)\)/i.test(st || "");
  /* items: [{item,size,price}] read from the bill; store: the bill's store; community: rows {item,size,store,price,last_date} of the shared price book; today: YYYY-MM-DD.
     Returns null (show nothing) or {store, count, save, lines:[{item,size,price,other,diff}]}. Rules: same product (name + size), another store, the other price is
     at most 14 days old (not in the future), the other price is lower by at least 0.01, and not under 40% of the bill price (a different pack, not a saving).
     One store is named: the one that saves the most across the bill's items; only that store's items count. */
  function cheaperElsewhere(items, store, community, today) {
    const t = dayNo(today); if (isNaN(t) || !nameKey(store)) return null; // no store on the bill = nothing to compare with
    const me = nameKey(store), by = new Map();
    (community || []).forEach(c => {
      const st = norm(c.store), pr = +c.price, d = dayNo(c.last_date);
      if (!st || isOnline(st) || nameKey(st) == me || !(pr > 0) || isNaN(d) || t - d > MAX_AGE || d > t) return;
      (items || []).forEach((x, i) => {
        const bp = +x.price; if (!(bp > 0) || !sameProduct(x, c)) return;
        if (cents(bp) - cents(pr) < 1 || pr < bp * 0.4) return;
        const k = nameKey(st), e = by.get(k) || { store: st, per: new Map() }, old = e.per.get(i);
        if (!old || pr < old.other) e.per.set(i, { item: norm(x.item), size: norm(x.size), price: bp, other: pr, diff: (cents(bp) - cents(pr)) / 100, days: t - d });
        by.set(k, e);
      });
    });
    let best = null;
    by.forEach(e => { const lines = [...e.per.values()], save = lines.reduce((a, l) => a + cents(l.diff), 0) / 100; if (!best || save > best.save || (save == best.save && lines.length > best.count)) best = { store: e.store, count: lines.length, save, days: Math.max(...lines.map(l => l.days)), lines }; });
    return best && best.count ? best : null;
  }

  // ---- 2. Statement check ----
  // lines: [{date,amount,desc}] money out (amount > 0); expenses: [{id,date,amount}].
  // A line is matched when an expense has the same amount (+-0.01) and a date within 2 days. Each expense matches ONE line and each line ONE expense
  // (closest date first), so two equal lines with one expense leave one missing.
  function cleanLines(lines) {
    return (Array.isArray(lines) ? lines : []).map((l, i) => ({ i, date: String((l && l.date) || ""), amount: Math.round((parseFloat(l && l.amount) || 0) * 100) / 100, desc: norm(l && (l.desc || l.description || l.note)).slice(0, 80) }))
      .filter(l => l.amount > 0 && !isNaN(dayNo(l.date)));
  }
  function matchStatement(lines, expenses) {
    const L = cleanLines(lines), E = (expenses || []).map((e, j) => ({ j, e, d: dayNo(e.date), c: cents(e.amount) })).filter(x => !isNaN(x.d));
    const pairs = [];
    L.forEach(l => { const ld = dayNo(l.date), lc = cents(l.amount); E.forEach(x => { const dd = Math.abs(x.d - ld), da = Math.abs(x.c - lc); if (dd <= 2 && da <= 1) pairs.push({ l, x, dd, da }); }); });
    pairs.sort((a, b) => a.dd - b.dd || a.da - b.da || a.l.i - b.l.i || a.x.j - b.x.j);
    const usedL = new Set(), usedE = new Set(), matched = [];
    pairs.forEach(p => { if (usedL.has(p.l.i) || usedE.has(p.x.j)) return; usedL.add(p.l.i); usedE.add(p.x.j); matched.push({ line: p.l, expense: p.x.e }); });
    return { matched, missing: L.filter(l => !usedL.has(l.i)) };
  }

  // ---- 3. Setup steps ----
  /* state: { os: "ios"|"android", done: [step numbers the person ticked], connected: bool (a real bank message has arrived), test: "idle"|"sending"|"ok"|"fail" }
     Steps 1..5 are the phone steps; step 6 is the live check. Returns {steps:[{n,state:"done"|"current"|"todo"}], phase, count, total, test}
     phase: "setup" (phone steps left) | "waiting" (steps done, no bank message yet) | "connected" (a real message arrived: every step counts as done). */
  const STEPS = 5;
  function setupSteps(st) {
    st = st || {};
    const ticked = new Set((Array.isArray(st.done) ? st.done : []).map(Number).filter(n => n >= 1 && n <= STEPS));
    const connected = !!st.connected;
    if (connected) for (let n = 1; n <= STEPS; n++) ticked.add(n);
    let cur = 0; const steps = [];
    for (let n = 1; n <= STEPS; n++) { const s = ticked.has(n) ? "done" : !cur ? (cur = n, "current") : "todo"; steps.push({ n, state: s }); }
    const phase = connected ? "connected" : ticked.size >= STEPS ? "waiting" : "setup";
    steps.push({ n: STEPS + 1, state: connected ? "done" : phase == "waiting" ? "current" : "todo" });
    const test = ["idle", "sending", "ok", "fail"].includes(st.test) ? st.test : "idle";
    return { steps, phase, count: ticked.size, total: STEPS, test, os: st.os == "android" ? "android" : "ios" };
  }

  const WL = { sizeKey, sameProduct, cheaperElsewhere, matchStatement, cleanLines, setupSteps, dayNo, MAX_AGE, windowDate, recentRows };
  root.WL = WL;
  if (typeof module !== "undefined" && module.exports) module.exports = WL;
})(typeof window !== "undefined" ? window : globalThis);
