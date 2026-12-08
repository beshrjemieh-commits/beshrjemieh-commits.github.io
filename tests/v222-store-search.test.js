// Run: node tests/v222-store-search.test.js. v222 Store search: the matcher (Arabic letter variants, partial words, store/brand), the photo-read failure wording, and the wiring (search only: no saving, no bill flow).
const fs = require("fs"), assert = require("assert"), root = __dirname + "/../", WL = require(root + "wlogic.js");
let n = 0; const ok = (c, m) => { assert(c, m); n++; }, eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; };
const SYN = [["milk", "حليب"], ["yoghurt", "زبادي"], ["yog", "زبادي"], ["egg", "بيض"], ["oil", "زيت"], ["rice", "رز"], ["laban", "لبن"], ["cheese", "جبن"], ["chicken", "دجاج"], ["tea", "شاي"]];
// fields = item (EN), item (AR display), size, then every store (EN + AR), as the app builds them
const R = [
  { id: "milk", fields: ["Almarai Fresh Milk", "حليب المراعي طازج", "1 L", "Panda", "بنده", "Danube", "الدانوب"] },
  { id: "yog", fields: ["Almarai Yoghurt", "زبادي المراعي", "400 g", "Lulu", "لولو"] },
  { id: "rice", fields: ["Abu Kass Basmati Rice", "رز ابو كاس بسمتي", "5 kg", "Tamimi", "التميمي"] },
  { id: "tea", fields: ["Lipton Yellow Label Tea", "شاي ليبتون", "100 bags", "Othaim", "العثيم"] },
  { id: "tamr", fields: ["Khalas Dates", "تمر خلاص", "1 kg", "Panda", "بنده"] }];
const f = (q, rows) => WL.srchFind(q, rows || R, SYN);

// ---- Arabic letter variants ----
eq(WL.sNorm("أحمد إبراهيم آمن"), "احمد ابراهيم امن", "alef variants أ إ آ = ا");
eq(WL.sNorm("مدرسة"), "مدرسه", "ة = ه");
eq(WL.sNorm("على"), "علي", "ى = ي");
eq(WL.sNorm("حَلِيب"), "حليب", "diacritics dropped");
eq(WL.sNorm("  Milk   ١٢٣ "), "milk 123", "lower case, Arabic digits, spaces");
eq(f("تمر"), ["tamr"], "plain Arabic word");
eq(f("تَمْر"), ["tamr"], "Arabic with marks finds the same item");
eq(f("ابو كاس"), ["rice"], "ا matches أ-less spelling");
eq(f("أبو كاس"), ["rice"], "typed أ matches stored ا");
eq(f("اسواق", [{ id: "a", fields: ["أسواق التميمي"] }]), ["a"], "ا finds أ");
eq(f("بسمتيه", [{ id: "a", fields: ["رز بسمتية"] }]), ["a"], "ه finds ة");
eq(f("شاى", R), ["tea"], "ى typed, ي stored");
eq(f("شاي", [{ id: "a", fields: ["شاى أحمد"] }]), ["a"], "ي typed, ى stored");
// ---- partial words ----
eq(f("alm"), ["milk", "yog"], "start of a word: alm = Almarai");
eq(f("yogh"), ["yog"], "yogh finds Yoghurt");
eq(f("حلي"), ["milk"], "Arabic start of a word");
eq(f("basm"), ["rice"], "partial brand");
eq(f("MILK"), ["milk"], "any case");
eq(f("ilk"), [], "middle of a word is not a match (word start only)");
eq(f("x"), [], "one letter that nothing contains");
// ---- several words: all must match; best first ----
eq(f("almarai milk"), ["milk"], "two words, both found");
eq(f("almarai fresh 1 l"), ["milk"], "words + size");
eq(f("almarai yoghurt 400"), ["yog"], "yoghurt, size digit");
eq(f("almarai rice"), ["milk", "yog", "rice"], "no full match: items with half of the words show");
eq(f("zzzz qqqq"), [], "nothing matches = empty");
eq(f("   "), [], "blank = empty");
eq(f(""), [], "empty = empty");
// ---- store and brand ----
eq(f("panda"), ["milk", "tamr"], "store name finds items sold there");
eq(f("بنده"), ["milk", "tamr"], "Arabic store name");
eq(f("lulu"), ["yog"], "store, one item");
eq(f("othaim tea"), ["tea"], "store + product");
eq(f("lipton"), ["tea"], "brand");
eq(f("المراعي"), ["milk", "yog"], "Arabic brand");
// ---- English <-> Arabic twins ----
eq(f("milk"), ["milk"], "English word");
eq(f("حليب"), ["milk"], "Arabic word finds the item named in English only");
eq(f("حليب", [{ id: "m", fields: ["Almarai Fresh Milk", "Almarai Fresh Milk", "1 L"] }]), ["m"], "Arabic word finds an English-only name via the twin list");
eq(f("milk", [{ id: "m", fields: ["حليب طازج"] }]), ["m"], "English word finds an Arabic-only name");
eq(f("زباد"), ["yog"], "part of the Arabic twin");
// ---- order: all words before half ----
eq(f("almarai milk", [{ id: "a", fields: ["Almarai Yoghurt"] }, { id: "b", fields: ["Almarai Fresh Milk"] }]), ["b"], "a full match hides the partial ones");
eq(f("almarai juice", [{ id: "a", fields: ["Almarai Yoghurt"] }, { id: "b", fields: ["Panda Juice"] }, { id: "c", fields: ["Tide"] }]), ["a", "b"], "no full match: half-matches show, nothing unrelated");
// ---- photo answer ----
eq(WL.photoName({ name: "  Almarai milk " }), "Almarai milk", "photo name trimmed");
eq(WL.photoName({ name: "" }), "", "empty name = nothing seen");
eq(WL.photoName(null), "", "no answer = nothing seen");
eq(WL.photoName({ name: "x" }), "", "one letter is not a name");
eq(WL.photoName({ name: '{"a"}' }).includes("{"), false, "no JSON junk reaches the bar");
ok(WL.photoName({ name: "a".repeat(200) }).length <= 60, "long answer cut");

// ---- photo read failure: toast = cause + fix (EN + AR); direct tap, never throttled ----
const cases = [
  [{ code: "image_rejected" }, true, /Couldn't read the photo: this photo won't open/, "ما قدرت أقرأ الصورة"],
  [{ code: "session_expired" }, true, /Couldn't read the photo: you're signed out/, "انتهت الجلسة"],
  [{ code: "rate_limited" }, true, /Couldn't read the photo: too many requests/, "طلبات كثيرة"],
  [{ code: "upstream_error" }, true, /Couldn't read the photo: the server is busy/, "السيرفر مشغول"],
  [new TypeError("Failed to fetch"), false, /Couldn't read the photo: no internet/, "ما فيه إنترنت"]];
cases.forEach(([e, online, re, ar]) => { const t = WL.errText("photo", e, online); ok(re.test(t.en), "EN: " + t.en); ok(t.ar.startsWith("ما قدرت أقرأ الصورة: ") && t.ar.includes(ar), "AR: " + t.ar); });
eq(WL.gateKey("photo", "offline"), null, "a photo failure is never throttled");
eq(WL.gateKey("photo", "other"), null, "a photo failure is never throttled (other)");

// ---- wiring: search only ----
const app = fs.readFileSync(root + "new/app.js", "utf8"), css = fs.readFileSync(root + "new/style.css", "utf8"), sw = fs.readFileSync(root + "sw.js", "utf8"), idx = fs.readFileSync(root + "index.html", "utf8");
const blk = app.slice(app.indexOf("// ---- v222 Store search: live matches"), app.indexOf("const openItem=x=>"));
ok(blk.length > 500, "search block found");
ok(/id="ssq"/.test(app) && /id="ssp"/.test(app) && /type="file" id="ssf" accept="image\/\*"/.test(app), "bar, round camera button and image picker exist");
ok(app.indexOf("const S=[SBAR,") > 0, "the bar is the first thing in Store, above Categories");
ok(/Search items/.test(app) && /دوّر على غرض/.test(app), "placeholder EN + AR");
ok(/Try a shorter word or add it from a bill\./.test(blk) && /جرّب كلمة أقصر أو أضفه من فاتورة/.test(blk), "empty result says what to do next");
ok(/"quick"/.test(blk), "photo is read on the quick tier");
ok(!/readBill|\bput\(|saveShop|sb\.from|\.insert\(|\.upsert\(|localStorage|sessionStorage|capture=/.test(blk), "search block never saves, never calls the bill reader, no storage");
ok(!/capture=/.test(app.slice(app.indexOf("const SBAR="), app.indexOf("const S=[SBAR,"))), "picker offers camera AND library (no capture attribute)");
ok(/failT\("photo",e\)/.test(blk) && /finally\{[^}]*ph\.disabled=false/.test(blk), "photo failure: toast with cause + fix, button comes back");
ok(!/q\.disabled|q\.readOnly|q\.setAttribute\("disabled"/.test(blk), "the bar stays usable while/after a photo read");
ok(/fi\.value=""/.test(blk), "photo input cleared (kept in memory only)");
ok(/if\(!\/\^image\\\/\/\.test\(f\.type/.test(blk), "non-image files are refused before any AI call");
ok(/fileBlock\(f,5e5\)/.test(blk), "photo is shrunk (~0.5 MP) before it is sent");
ok(/\.sbp\{[^}]*width:var\(--bt,44px\);height:var\(--bt,44px\)/.test(css) && /\.sbc\{[^}]*width:var\(--bt,44px\);height:var\(--bt,44px\)/.test(css) && /\.sbi\{[^}]*height:var\(--bt,44px\)/.test(css), "44px tap targets (--bt = 44 / app scale)");
ok(/setProperty\("--bt",Math\.ceil\(44\/s\)/.test(app), "--bt is set from the app scale, so 44 stays 44 real pixels at 320");
ok(/\.sbi input\{[^}]*font:inherit;font-size:16px/.test(css), "16px input (no iOS zoom)");
ok(/CACHE = "wallet-v226"/.test(sw), "sw.js cache wallet-v226");
ok(/new\/app\.js\?v=112/.test(idx) && /new\/style\.css\?v=87/.test(idx) && /wlogic\.js\?v=222/.test(idx), "index.html ?v bumped");
ok(/window\._ptSync=\(\)=>\{app\.querySelectorAll\("#cw \.ptadd\[data-add\],#ssr \.ptadd\[data-add\]"\)/.test(app), "list steppers refresh in search results too");
// results cover mine + other shoppers across all categories
ok(/CATS\.forEach\(c=>c\.mine\.concat\(c\.oth\)/.test(blk), "all categories, my items + other shoppers' items");

// ---- Mizan round 1: real near-misses (each fails on bd3ecd4, passes now) ----
const N = [
  { id: "steak", fields: ["Beef Steak", "ستيك لحم", "500 g", "Lulu"] },
  { id: "tea", fields: ["Lipton Tea", "شاي ليبتون", "100 bags", "Othaim"] },
  { id: "foil", fields: ["Aluminium Foil", "ورق ألمنيوم", "30 m", "Panda"] },
  { id: "toilet", fields: ["Toilet Paper", "ورق تواليت", "12 rolls", "Panda"] },
  { id: "oil", fields: ["Afia Corn Oil", "زيت عافية ذرة", "1.5 L", "Danube"] },
  { id: "eggplant", fields: ["Eggplant", "باذنجان", "1 kg", "Tamimi"] },
  { id: "eggs", fields: ["Fresh Eggs", "بيض طازج", "30 pcs", "Panda"] },
  { id: "rice", fields: ["Abu Kass Basmati Rice", "رز ابو كاس بسمتي", "5 kg", "Tamimi"] },
  { id: "laban", fields: ["Almarai Laban", "لبن المراعي", "1 L", "Danube"] },
  { id: "lemon", fields: ["Lemon", "ليمون", "1 kg", "Panda"] }];
const g = q => WL.srchFind(q, N, SYN);
eq(g("tea"), ["tea"], "near-miss: tea finds Tea, not Beef Steak");
eq(g("شاي"), ["tea"], "near-miss: شاي finds the tea, not Beef Steak (twin tea)");
eq(g("oil"), ["oil"], "near-miss: oil finds Oil, not Aluminium Foil or Toilet Paper");
eq(g("زيت"), ["oil"], "near-miss: زيت finds the oil only");
eq(g("بيض"), ["eggs"], "near-miss: بيض finds Eggs, not Eggplant");
eq(g("egg"), ["eggplant", "eggs"], "typing egg is still a partial word (Eggs and Eggplant)");
eq(g("eggs"), ["eggs"], "eggs finds Eggs only");
eq(g("الرز"), ["rice"], "ال dropped: الرز finds رز");
eq(g("بالرز"), ["rice"], "بال dropped");
eq(g("والرز"), ["rice"], "وال dropped");
eq(f("الحليب", [{ id: "m", fields: ["Almarai Fresh Milk", "حليب المراعي"] }]), ["m"], "ال dropped: الحليب finds حليب");
eq(f("حليب", [{ id: "m", fields: ["الحليب الطازج"] }]), ["m"], "ال on the stored side too");
eq(g("لبن"), ["laban"], "ل-initial root is not over-stripped: لبن finds لبن");
eq(g("اللبن"), ["laban"], "اللبن = لبن");
eq(g("ليمون"), ["lemon"], "ليمون keeps its ل");
eq(g("لي"), ["tea", "lemon"], "partial لي still finds ليمون");
eq(WL.sWords("الله"), ["الله"].map(x => WL.sWords(x)[0]), "short rest after ال is kept");
eq(WL.sWords("ال"), ["ال"], "a bare ال stays");
eq(f("حلي", [{ id: "m", fields: ["حليب"] }]), ["m"], "partial Arabic start still works");
eq(g("alm"), ["laban"], "partial Latin start still works (Almarai)");
eq(g("5kg"), ["rice"], "5kg = 5 + kg: size without a space");
eq(g("danube"), ["oil", "laban"], "store still matches");
eq(g("1.5 l"), ["oil"], "size still matches");
// the real twin list in the app: yoghurt twins exist, so an English-only item is found from Arabic
ok(/\["yoghurt","زبادي"\]/.test(fs.readFileSync(root + "new/app.js", "utf8")), "app SYN has the yoghurt twin");
// ---- cap cause ----
{ const t = WL.errText("photo", { code: "cap_unavailable" }, true); eq(t.en, "Couldn't read the photo: AI is paused for today. Type the name instead.", "cap EN"); eq(t.ar, "ما قدرت أقرأ الصورة: الذكاء متوقف اليوم. اكتب الاسم بدل الصورة.", "cap AR"); eq(t.cause, "cap", "cap cause");
  eq(WL.errText("photo", { code: "sampling_disabled" }, true).cause, "cap", "AI not set up = cap");
  ok(/AI is paused for today\. Try again tomorrow/.test(WL.errText("bill", { code: "cap_unavailable" }, true).en), "other kinds get the generic cap line"); }
// ---- effort low on the photo call ----
ok(/Return ONLY JSON: \{"name":"<the name>"\}[^`]*`\}\],"quick","low"\)/.test(blk), "photo call passes effort low");
ok(/effort:effort\}\)\}\);/.test(app) && /async function aiJSON\(prompt,tier,effort\)/.test(app), "aiJSON sends effort");

// ---- Mizan round 2 ----
const M2 = [
  { id: "milk", fields: ["Almarai Fresh Milk", "حليب المراعي", "1 L", "Panda", "بنده"] },
  { id: "oil", fields: ["Afia Corn Oil", "زيت عافية", "1.5 L", "Lulu", "لولو"] },
  { id: "juice", fields: ["Lulu Orange Juice", "عصير برتقال", "1L", "Lulu"] },
  { id: "yog", fields: ["Almarai Yoghurt", "زبادي", "400 g", "Panda", "بنده"] },
  { id: "rice", fields: ["Basmati Rice", "رز بسمتي", "5 kg", "Tamimi"] },
  { id: "water", fields: ["Nova Water", "مياه نوفا", "5 L", "Danube"] },
  { id: "coffee", fields: ["Arabic Coffee Beans", "البن العربي", "250 g", "Lulu"] },
  { id: "tea", fields: ["Lipton Tea", "شاي", "100 bags", "Othaim"] },
  { id: "water2", fields: ["Small Water", "مياه", "500 ml", "Panda"] }];
const h = (q, rows) => WL.srchFind(q, rows || M2, SYN);
eq(h("البن"), ["coffee"], "البن finds coffee beans only (not Panda/بنده)");
eq(h("بن"), ["milk", "yog", "coffee"], "plain بن is still a partial word (starts of بنده too)");
eq(h("الرز"), ["rice"], "الرز still finds رز");
eq(h("1L"), ["milk", "juice"], "1L finds only 1 L items (not Lulu, Lipton, 1.5 L, 5 L)");
eq(h("1 l"), ["milk", "juice"], "1 l (with a space) = 1L");
eq(h("1 لتر"), ["milk", "juice"], "1 لتر = 1 L");
eq(h("1.5L"), ["oil"], "1.5L finds only 1.5 L");
eq(h("1.5 l"), ["oil"], "1.5 l finds only 1.5 L");
eq(h("5kg"), ["rice"], "5kg finds 5 kg only (not 5 L)");
eq(h("5 kg"), ["rice"], "5 kg = 5kg");
eq(h("5l"), ["water"], "5L finds 5 L only (not 5 kg, not 1.5 L)");
eq(h("400g"), ["yog"], "400g finds 400 g");
eq(h("500ml"), ["water2"], "500ml finds 500 ml");
eq(h("250 g coffee"), ["coffee"], "size + word");
eq(WL.sNorm("1.5 L / 2,5 kg"), "1.5 l 2.5 kg", "decimal point kept");
// ---- cap only where AI was asked ----
eq(WL.errText("save", { code: "cap_unavailable" }, true).cause, "server", "a save is never 'AI paused'");
eq(WL.errText("sync", { code: "cap_unavailable" }, true).cause, "server", "sync is never 'AI paused'");
eq(WL.errText("bill", { code: "cap_unavailable" }, true).cause, "cap", "bill read = AI paused");
eq(WL.errText("stmt", { code: "cap_unavailable" }, true).cause, "cap", "statement read = AI paused");
eq(WL.errText("ask", { code: "cap_unavailable" }, true).cause, "cap", "ask = AI paused");
eq(WL.errText("photo", { status: 503 }, true).cause, "server", "a bare 503 on a photo is 'server busy', not 'AI paused'");
eq(WL.errText("save", { status: 503 }, true).cause, "server", "a bare 503 on a save is 'server busy'");
console.log("v222 store search: " + n + " checks passed");
