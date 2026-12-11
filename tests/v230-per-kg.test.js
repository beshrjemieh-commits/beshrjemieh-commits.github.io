// v230: an item bought by weight shows its price per kilo (Beshr 2026-12-11); packs stay as they are.
const fs=require("fs"),path=require("path"),assert=require("assert");
const app=fs.readFileSync(path.join(__dirname,"..","new/app.js"),"utf8");
const pick=re=>{const m=app.match(re);assert.ok(m,"found "+re);return m[0]};
const src=["const AR_D="+pick(/const AR_D=[^\n]*?;\n/).slice(11),pick(/const norm=[^\n]*\n/),pick(/const perKg=[^\n]*\n/),pick(/const wtd=[^\n]*\n/)].join("");
const {perKg,wtd,keyOf}=new Function(src.replace(/^const /gm,"var ")+";return {perKg,wtd,keyOf}")();
assert.deepStrictEqual(perKg("4.568 kg",136.99),{size:"per kg",price:29.99},"sea bass 4.568 kg -> 29.99 per kg");
assert.deepStrictEqual(perKg("0.475 kg",16.63),{size:"per kg",price:35.01});
assert.deepStrictEqual(perKg("٢٫٠٩ كغ",140.01),{size:"per kg",price:66.99},"Arabic digits and unit");
assert.deepStrictEqual(perKg("per kg",10.9),{size:"per kg",price:10.9},"already per kg stays");
for(const s of ["5 kg","2 kg","0.5 kg","1.5 kg","0.25 kg","700 g","1000 g","3 x 300 g","","2 L"])assert.strictEqual(perKg(s,10),null,"pack stays: "+s);
const a=wtd({item:"Large Sea Bass",size:"4.568 kg",price:136.99,store:"Panda"}),b=wtd({item:"Large Sea Bass",size:"2.1 kg",price:60.9,store:"Danube"});
assert.strictEqual(keyOf(a),keyOf(b),"same item at two weights = one row");
assert.strictEqual(a.ok,"large sea bass|4.568 kg");assert.strictEqual(a.paid,136.99);
assert.ok(/have=new Set\(m\.G2\.flatMap\(g=>g\.recs\.map\(p=>\(\(p\.ok\|\|g\.k\)\+"\|"\+\(p\.paid\|\|p\.price\)/.test(app),"bill re-read de-dupe uses the raw key and price");
assert.ok(/\.filter\(p=>p\.item&&p\.price>0\)\.map\(wtd\)/.test(app),"his prices go through the rule");
assert.ok(/const szOf=x=>x\.size=="per kg"&&!x\.usz\?tx\("per kg","للكيلو"\)/.test(app),"label per kg / للكيلو");
console.log("v230 per-kg: ok");
