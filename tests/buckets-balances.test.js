// Salary buckets (salary x percent), per-bank balances from payments, planned vs actual per line.
const assert = require("assert");
const WL = require("../wlogic.js"), WBK = require("../new/buckets.js");
let n = 0; const t = (name, f) => { f(); n++; console.log("ok -", name); };

t("bucket planned = salary x percent", () => {
  const v = WBK.bucketsView({ items: [{ id: "b0", name: "Needs", pct: 50, g: "Must pay" }, { id: "b1", name: "Save", pct: 20, g: "Saving" }] }, 8500, { "Must pay": 4000, Saving: 2000 });
  assert.strictEqual(v.rows[0].planned, 4250); assert.strictEqual(v.rows[0].left, 250); assert.strictEqual(v.rows[0].over, false);
  assert.strictEqual(v.rows[1].planned, 1700); assert.strictEqual(v.rows[1].over, true); assert.strictEqual(v.rows[1].left, -300);
  assert.strictEqual(v.total, 70); assert.strictEqual(v.ok, false); assert.strictEqual(v.diff, 30);
});
t("buckets total 100 is ok; none saved is ok; bad input safe", () => {
  assert.strictEqual(WBK.bucketsView({ items: [{ name: "a", pct: 60 }, { name: "b", pct: 40 }] }, 1000, {}).ok, true);
  assert.strictEqual(WBK.bucketsView(null, 1000, {}).ok, true);
  const v = WBK.bucketsView({ items: [{ name: "a", pct: -5 }] }, "x", null); assert.strictEqual(v.rows[0].planned, 0);
});
t("old single bank balance still works", () => {
  const bs = { cash: 100, bank: 1000, asOf: "2026-12-01", at: 1 };
  const r = WL.bankBalances(bs, [{ date: "2026-12-02", amount: 200, from: "bank" }, { date: "2026-12-02", amount: 30, from: "cash" }, { date: "2026-12-02", amount: 5, from: "" }, { date: "2026-11-30", amount: 999, from: "bank" }]);
  assert.strictEqual(r.banks[0].left, 800); assert.strictEqual(r.cash.left, 70); assert.strictEqual(r.unsorted, 5);
});
t("two named banks subtract only their own payments", () => {
  const bs = { cash: 0, bank: 3000, banks: [{ id: "bank", name: "Alrajhi", start: 2000 }, { id: "a1", name: "Albilad", start: 1000 }], asOf: "2026-12-01", at: 1 };
  const r = WL.bankBalances(bs, [{ date: "2026-12-03", amount: 250, from: "b:bank" }, { date: "2026-12-03", amount: 100, from: "b:a1" }, { date: "2026-12-03", amount: 7, from: "b:zzz" }]);
  assert.deepStrictEqual(r.banks.map(b => b.left), [1750, 900]); assert.strictEqual(r.unsorted, 7);
});
t("same-day payment before the balance was set is ignored", () => {
  const r = WL.bankBalances({ cash: 50, banks: [], asOf: "2026-12-01", at: 500 }, [{ date: "2026-12-01", amount: 10, from: "cash", createdAt: 100 }, { date: "2026-12-01", amount: 20, from: "cash", createdAt: 900 }]);
  assert.strictEqual(r.cash.left, 30);
});
t("planned vs actual per line", () => {
  assert.deepStrictEqual(WL.lineView(500, 650), { planned: 500, spent: 650, left: -150, over: true });
  assert.strictEqual(WL.lineView(500, 100).left, 400); assert.strictEqual(WL.lineView(0, 0).over, false); assert.strictEqual(WL.lineView(undefined, "x").left, 0);
});
console.log(n + " passed");
