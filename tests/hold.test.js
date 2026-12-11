// Run: node tests/hold.test.js  (all data below is made up). Loads heldOf straight from new/app.js.
const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname+"/../new/app.js","utf8");
const a=src.indexOf("const heldOf="),b=src.indexOf("// price-hold:end");
assert(a>0&&b>a,"heldOf block found");
const heldOf=new Function(src.slice(a,b)+"\nreturn heldOf")();
const rows=[{id:"p1",item:"Test Yoghurt",price:4},{id:"p2",item:"Test Rice",price:12},{id:"p3",item:"Test Milk",price:6}];
const R=r=>heldOf(r,rows).list.map(x=>x.id);
assert.deepStrictEqual(R(undefined),[],"no review doc: nothing held");
assert.deepStrictEqual(R({lastAt:1,flags:[]}),[],"review doc without held: nothing held");
assert.deepStrictEqual(R({held:[{id:"p1",reason:"4 SAR for 2 kg",guess:"18-25"}]}),["p1"],"object entry held");
assert.deepStrictEqual(R({held:["p2","p3"]}),["p2","p3"],"plain id entries held");
assert.deepStrictEqual(R({held:[{id:"zzz"}]}),[],"unknown id ignored");
assert.deepStrictEqual(R({held:"p1"}),[],"bad shape ignored");
assert.deepStrictEqual(R({held:[null,{},{id:""},{id:"p1"}]}),["p1"],"junk entries ignored");
assert.strictEqual(heldOf({held:[{id:"p1"}]},rows).ids.has("p1"),true,"ids set used to filter prices");
assert.strictEqual(heldOf({held:[{id:7}]},[{id:"7"}]).list.length,1,"number id matches string id");
assert.strictEqual(heldOf({held:[{id:"p1",reason:"why",guess:"18"}]},rows).list[0].reason,"why","reason kept");
console.log("ok - price hold (10 checks)");
