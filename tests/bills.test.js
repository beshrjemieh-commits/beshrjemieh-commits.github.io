// Run: node tests/bills.test.js  (made-up numbers only). v216: setup bill examples are grey placeholders that count as 0 until typed.
const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname+"/../new/onboard.js","utf8");
const a=src.indexOf("// bills:start"),b=src.indexOf("// bills:end");
assert(a>0&&b>a,"bills block found");
const nf=new Intl.NumberFormat("en-US");
const L=new Function("fm",src.slice(a,b)+"\nreturn {BILL,newBills,billPh,billsToSave}")(n=>nf.format(Math.round(+n||0)));
const sum=x=>x.reduce((p,c)=>p+(+c.amt||0),0);
const rows=L.newBills();
assert.strictEqual(rows.length,4,"four setup rows");
assert.strictEqual(sum(rows),0,"untouched bills count as 0");
assert(rows.every(r=>r.amt===0),"every amount starts at 0");
assert.deepStrictEqual(L.billsToSave(rows),[],"nothing untouched is saved as a plan");
assert.strictEqual(L.billPh("rent"),"2,500","rent shows 2,500 as a grey example");
assert.strictEqual(L.billPh("custom"),"0","custom has no example");
rows[0].amt=1800;
assert.deepStrictEqual(L.billsToSave(rows),[{k:"rent",amt:1800,name:""}],"only the typed bill is saved");
assert.strictEqual(sum(rows),1800,"total counts typed bills only");
// the screen uses the helpers and never puts example amounts into state or the input value
assert(/bills:newBills\(\)/.test(src),"setup state starts from newBills()");
assert(/placeholder="\$\{billPh\(b\.k\)\}"/.test(src),"input shows the example as placeholder");
assert(/S\.bills\.push\(\{k:d\.pb,amt:0,name:""\}\)/.test(src),"added bills start at 0");
assert(!/amt:BILL\[/.test(src),"no code copies an example into amt");
console.log("ok - bill placeholders count 0 (12 checks)");
