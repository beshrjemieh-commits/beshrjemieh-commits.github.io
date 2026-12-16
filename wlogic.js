/* Smart Wallet v218 + v221 (section 4) + v222 (section 5): the three rules the new features follow, as plain functions (no screen, no network), so tests can check them.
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

  // ---- 4. v221 "show the errors" ----
  // 4a. Bank-message status line. st = {last_at, key_day, key_n} from my_sms_status(): last_at = newest REAL bank message (not a "Send a test" row).
  // key_day / key_n (last day the key was used, calls that day) are NOT used for the rule: the app's own test uses the right key and would bump them, so they cannot prove the Shortcut works.
  const WARN_DAYS = 3;
  function smsStatus(st, now) {
    now = now == null ? Date.now() : +now;
    const t = st && st.last_at ? Date.parse(st.last_at) : NaN;
    if (!isFinite(t)) return { state: "none", mins: 0, days: 0 }; // never set up (or no real message yet): no alarm
    const mins = Math.max(0, Math.floor((now - t) / 6e4)), days = Math.floor(mins / 1440);
    return { state: days >= WARN_DAYS ? "warn" : "ok", mins, days };
  }
  const arN = (n, one, two, pl) => "قبل " + (n == 2 ? two : n <= 10 ? n + " " + pl : n + " " + one);
  function agoWords(mins, ar) {
    if (mins < 2) return ar ? "الحين" : "just now";
    if (mins < 60) return ar ? arN(mins, "دقيقة", "دقيقتين", "دقائق") : mins + " min ago";
    const h = Math.floor(mins / 60);
    if (h < 24) return ar ? (h == 1 ? "قبل ساعة" : arN(h, "ساعة", "ساعتين", "ساعات")) : h + " h ago";
    const d = Math.floor(h / 24);
    return ar ? (d == 1 ? "أمس" : arN(d, "يوم", "يومين", "أيام")) : (d == 1 ? "yesterday" : d + " days ago");
  }
  // the line shown in Settings (ok + warn) and on Home (warn only). "" = show nothing.
  function smsLine(s, ar) {
    if (!s || s.state == "none") return "";
    if (s.state == "ok") return ar ? "آخر رسالة بنك: " + agoWords(s.mins, true) : "Last bank message: " + agoWords(s.mins, false);
    const n = s.days;
    return ar ? "ما وصلت رسالة بنك من " + n + " " + (n <= 10 ? "أيام" : "يوم") + ": افحص الاختصار" : "No bank message in " + n + " days: check your Shortcut";
  }

  // Which rows prove the Shortcut works: only rows log_sms wrote (or that came from its held messages): "sms-<16 hex>" (direct), "sms-ai-..." (AI-read), "sms-chk-..." (confirmed check).
  // Pasted messages get a random base-36 id (newId), never "sms-...", so a paste can neither start nor hide the warning. Rows written before v221 keep working: no marker is needed.
  const isShortcutId = id => /^sms-([0-9a-f]{16}$|ai-|chk-)/.test(String(id == null ? "" : id));

  // 4b. Toast throttle: one toast per failure type per window (default 1 minute).
  function makeGate(ms, clock) {
    const last = new Map(), now = clock || Date.now, win = ms == null ? 60000 : ms;
    return { allow(key) { const t = now(), p = last.get(key); if (p != null && t - p < win) return false; last.set(key, t); return true; } };
  }

  // Which failures may be throttled: only background ones. A failure from a direct tap (save, read a bill/statement, ask) always shows.
  // Offline causes of the background kinds share ONE gate so "offline" is said once a minute, not once per source.
  const DIRECT = ["save", "bill", "stmt", "ask", "photo"];
  const gateKey = (kind, cause) => DIRECT.includes(kind) ? null : cause == "offline" ? "offline" : kind;

  // 4c. Error wording: cause + fix, no blame. kind = what failed; e = the error (any shape); online = navigator.onLine.
  const LABEL = { save: ["Couldn't save", "ما انحفظ"], bill: ["Couldn't read the bill", "ما قدرت أقرأ الفاتورة"], stmt: ["Couldn't read the statement", "ما قدرت أقرأ الكشف"], photo: ["Couldn't read the photo", "ما قدرت أقرأ الصورة"], sms: ["Couldn't read the bank message", "ما قدرت أقرأ رسالة البنك"],
    ask: ["No answer", "ما قدرت أجاوب"], sync: ["Couldn't sync", "ما تزامن"], queue: ["Couldn't send saved changes", "ما انرسلت التعديلات المحفوظة"], load: ["Couldn't refresh", "ما تحدّثت البيانات"] };
  function errCause(e, online) {
    const code = String((e && (e.code || e.status)) || ""), msg = String((e && (e.message || e)) || "");
    if (e && e.net) return "offline";
    if (code == "session_expired" || code == "401" || code == "403" || /jwt|not authenticated|invalid.*(token|session)/i.test(msg)) return "signin";
    if (code == "rate_limited" || code == "429") return "rate";
    if (code == "image_rejected") return "photo";
    if (code == "cap_unavailable" || code == "sampling_disabled") return "cap";
    if (code == "too_big" || code == "413") return "big";
    if (code == "conflict") return "conflict";
    if (online === false || (!code && /fetch|network|abort|timeout|timed out|load failed|offline/i.test(msg))) return "offline";
    if (code == "upstream_error" || /^5\d\d$/.test(code)) return "server";
    return "other";
  }
  const FIX = {
    offline: { en: "no internet. Try again when you're back online.", ar: "ما فيه إنترنت. جرّب لما يرجع." },
    signin: { en: "you're signed out. Open the app again and sign in.", ar: "انتهت الجلسة. افتح التطبيق وسجّل دخول." },
    rate: { en: "too many requests. Wait 1 min, then retry.", ar: "طلبات كثيرة. انتظر دقيقة وجرّب." },
    cap: { en: "AI is paused for today. Try again tomorrow.", ar: "الذكاء متوقف اليوم. جرّب بكرة." },
    photo: { en: "this photo won't open. Pick another, or type the name.", ar: "الصورة ما تنفتح. اختر غيرها أو اكتب الاسم." },
    big: { en: "file too big. Pick a smaller one.", ar: "الملف كبير. اختر أصغر." },
    conflict: { en: "changed on another device. Reopen it and retry.", ar: "تغيّر من جهاز ثاني. افتحه مرة ثانية وجرّب." },
    server: { en: "the server is busy. Try again in a minute.", ar: "السيرفر مشغول. جرّب بعد دقيقة." },
    other: { en: "something went wrong. Try again.", ar: "صار خطأ. جرّب مرة ثانية." } };
  const KEEP = { offline: { en: "no internet. It will send when you're back online.", ar: "ما فيه إنترنت. بيرسل لما يرجع الإنترنت." } }; // sync / queue: the change is safe on the phone
  function errText(kind, e, online) {
    const L = LABEL[kind] || LABEL.save; let c = errCause(e, online);
    if (c == "cap" && !["photo", "bill", "stmt", "ask", "sms"].includes(kind)) c = "server"; // "AI paused" only where AI was asked
    const f = (kind == "sync" || kind == "queue") && KEEP[c] ? KEEP[c] : kind == "load" && c == "offline" ? { en: "no internet. Showing what was saved on this phone.", ar: "ما فيه إنترنت. تشوف آخر بيانات انحفظت على الجوال." } : FIX[c];
    if (kind == "photo" && c == "cap") return { en: L[0] + ": AI is paused for today. Type the name instead.", ar: L[1] + ": الذكاء متوقف اليوم. اكتب الاسم بدل الصورة.", cause: c };
    return { en: L[0] + ": " + f.en, ar: L[1] + ": " + f.ar, cause: c };
  }

  // 4d. Owner view of rejected bank messages. Whatever the server sends, only {at, reason} survive: no key (not even a fragment) can reach a screen.
  const REASON = { "wrong key": ["Wrong key", "مفتاح غلط"], "empty key": ["No key sent", "ما انرسل مفتاح"] };
  function rejectView(rows) {
    return (Array.isArray(rows) ? rows : []).filter(r => r && isFinite(Date.parse(r.at))).slice(0, 50).map(r => {
      const q = REASON[String(r.reason || "").toLowerCase()] || ["Rejected", "انرفضت"];
      return { at: new Date(Date.parse(r.at)).toISOString(), en: q[0], ar: q[1] };
    });
  }


  // ---- 5. v222 Store search (typed or from a photo) ----
  // Same text rules for both: lower case, no Arabic marks, ة=ه ى=ي أإآ=ا ؤ=و ئ=ي, Arabic digits = 0-9. Every typed word must be found (part of a word is enough) in the item name, size or any store; only if no item has all words, items with at least half of them show (best first).
  const sNorm = s => String(s == null ? "" : s).toLowerCase()
    .replace(/[ؐ-ًؚ-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776)
    .replace(/(\d)[.,](?=\d)/g, "$1\u0002") // keep the point of 1.5
    .replace(/[^a-z0-9؀-ۿÀ-ɏ\u0002 ]+/g, " ").replace(/\s+/g, " ").trim().replace(/\u0002/g, ".");
  // Words, not letters inside words: a typed word must match from the START of a word ("tea" does not find Steak, "oil" does not find Foil or Toilet). Leading ال / بال / وال is dropped on both sides ("الحليب" finds حليب); لبن, ليمون, لحم keep their ل. If 2 letters or fewer are left after the ال ("البن" = بن), the word must match a WHOLE word, so it does not find "بنده".
  const stripAl = w => { const m = /^(وال|بال|ال)(.{2,})$/.exec(w); return m ? m[2] : w; };
  const toks = t => sNorm(t).replace(/(\d)([a-z؀-ۿ])/g, "$1 $2").replace(/([a-z؀-ۿ])(\d)/g, "$1 $2").split(" ").filter(Boolean).map(stripAl);
  // A number + unit is ONE thing: "1L" / "1 l" finds items sized 1 L (stored "1 L", "1L"), never "l" words or 1.5 L. Units: kg g ml l pcs oz lb (+ Arabic).
  const UN = { kg: "kg", كغ: "kg", كجم: "kg", كيلو: "kg", g: "g", gm: "g", غ: "g", جم: "g", غرام: "g", ml: "ml", مل: "ml", l: "l", ltr: "l", liter: "l", litre: "l", لتر: "l", pcs: "pcs", pc: "pcs", oz: "oz", lb: "lb" };
  const SZ = /(?<![\d.])(\d+(?:\.\d+)?)\s*(kg|ml|ltr|liter|litre|pcs|gm|pc|oz|lb|g|l|كغ|كجم|كيلو|غرام|لتر|مل|جم|غ)(?![a-z؀-ۿ])/g;
  const sizesIn = n => { const o = []; n.replace(SZ, (m, d, u) => { o.push(String(+d) + UN[u]); return m; }); return o; };
  // the typed text as terms: sizes ({size}) and words ({w, whole})
  function sParse(q) {
    const n = sNorm(q), terms = [];
    const rest = n.replace(SZ, (m, d, u) => { terms.push({ size: String(+d) + UN[u] }); return " "; });
    toks(rest).forEach(w => terms.push({ w, whole: false }));
    // whole-word rule: re-read the raw words to see which lost an ال and are now 2 letters or fewer
    sNorm(rest).split(" ").filter(Boolean).forEach(raw => { const w = stripAl(raw); if (w != raw && w.length <= 2) { const t = terms.find(x => x.w === w && !x.whole); if (t) t.whole = true; } });
    return terms;
  }
  const sWords = q => sParse(q).filter(t => t.w != null).map(t => t.w);
  // syn = [[english, arabic], ...]. A twin must be a WHOLE word (English: also its plural s/es; Arabic: the word with an ending), so "بيض" finds Eggs but not Eggplant.
  function sAlts(w, syn, whole) {
    const a = [{ t: w, m: whole ? "exact" : "start" }];
    (syn || []).forEach(([e, r]) => { e = sNorm(e); r = stripAl(sNorm(r));
      if (w.length > 1 && (whole ? r == w : r.startsWith(w))) a.push({ t: e, m: "whole" });
      if (w.length > 2 && (e.startsWith(w) || w.startsWith(e))) a.push({ t: r, m: "arab" }); });
    return a;
  }
  const hit = (k, x) => x.m == "start" || x.m == "arab" ? k.startsWith(x.t) : x.m == "exact" ? k == x.t : (k == x.t || k == x.t + "s" || k == x.t + "es");
  // terms: from sParse (plain words are accepted too). fields: item names EN/AR, size, stores. Returns how many terms were found.
  function srchScore(terms, fields, syn) {
    const all = (fields || []).join(" | "), hay = toks(all), sz = sizesIn(sNorm(all));
    return terms.reduce((a, t) => { if (typeof t == "string") t = { w: t };
      return a + (t.size ? (sz.includes(t.size) ? 1 : 0) : sAlts(t.w, syn, t.whole).some(x => x.t && hay.some(k => hit(k, x))) ? 1 : 0); }, 0);
  }
  // rows: [{id, fields}] -> ids, best first (all terms, then at least half)
  function srchFind(q, rows, syn) {
    const words = sParse(q); if (!words.length) return [];
    const sc = (rows || []).map((r, i) => ({ id: r.id, i, n: srchScore(words, r.fields, syn) }));
    const need = sc.some(x => x.n == words.length) ? words.length : Math.max(1, Math.ceil(words.length / 2));
    return sc.filter(x => x.n >= need)
      .sort((a, b) => b.n - a.n || a.i - b.i).map(x => x.id);
  }
  // the photo answer: one short product name, or "" when it is not usable
  function photoName(o) { const n = norm(o && (o.name != null ? o.name : o.item)).replace(/[{}\[\]"]/g, "").slice(0, 60); return n.length >= 2 ? n : ""; }

  // 2026-12 (Omar, items 6+7): each bank's balance = its start amount minus the payments logged from it; each budget line = planned, spent, left.
  // from: "cash" | "bank" (old single bank) | "b:<id>" (a named bank). A payment counts only if it came after the start (same rule as the total balance).
  const BANK_ID = /^b:[a-z0-9]{1,12}$/;
  function banksOf(bs) { // bank list from the saved balance; an old single "bank" amount becomes one bank called Bank
    if (!bs) return [];
    if (Array.isArray(bs.banks)) return bs.banks.filter(b => b && /^[a-z0-9]{1,12}$/.test(String(b.id))).map(b => ({ id: String(b.id), name: String(b.name || "Bank").slice(0, 30), start: +b.start || 0 }));
    return [{ id: "", name: "Bank", start: +bs.bank || 0 }];
  }
  function bankBalances(bs, ex) {
    if (!bs) return null;
    const asOf = String(bs.asOf || "0000-00-00"), at = +bs.at || 0;
    const after = x => x.date > asOf || (x.date == asOf && (+x.createdAt || 0) > at);
    const out = banksOf(bs).map(b => ({ id: b.id, name: b.name, start: b.start, paid: 0 }));
    let cashPaid = 0, cashIn = 0, loose = 0;
    (ex || []).forEach(x => { if (!after(x)) return; const a = +x.amount || 0, f = x.from || "";
      if (x.xfer) { // a move between my own accounts: leaves one, enters the other, never counted as spending
        const t = x.to || "";
        if (f == "cash") cashPaid += a; else if (f == "bank") { const o = out.find(b => b.id == "" || b.id == "bank"); if (o) o.paid += a; } else if (BANK_ID.test(f)) { const o = out.find(b => "b:" + b.id == f); if (o) o.paid += a; }
        if (t == "cash") cashIn += a; else if (t == "bank") { const o = out.find(b => b.id == "" || b.id == "bank"); if (o) o.paid -= a; } else if (BANK_ID.test(t)) { const o = out.find(b => "b:" + b.id == t); if (o) o.paid -= a; }
        return; }
      if (f == "cash") cashPaid += a;
      else if (f == "bank") { const o = out.find(b => b.id == "" || b.id == "bank"); if (o) o.paid += a; else loose += a; }
      else if (BANK_ID.test(f)) { const o = out.find(b => "b:" + b.id == f); if (o) o.paid += a; else loose += a; }
      else loose += a; });
    const c = +bs.cash || 0;
    return { cash: { start: c, paid: cashPaid, left: c - cashPaid + cashIn }, banks: out.map(b => Object.assign(b, { left: b.start - b.paid })), unsorted: loose };
  }
  function lineView(planned, spent) { const p = Math.max(0, +planned || 0), s = Math.max(0, +spent || 0); return { planned: p, spent: s, left: p - s, over: s > p && p > 0 }; }

  const WL = { banksOf, bankBalances, lineView, sNorm, sWords, srchScore, srchFind, photoName, sizeKey, sameProduct, cheaperElsewhere, matchStatement, cleanLines, setupSteps, dayNo, MAX_AGE, windowDate, recentRows, smsStatus, smsLine, agoWords, makeGate, errCause, errText, WARN_DAYS, rejectView, isShortcutId, gateKey };
  root.WL = WL;
  if (typeof module !== "undefined" && module.exports) module.exports = WL;
})(typeof window !== "undefined" ? window : globalThis);
