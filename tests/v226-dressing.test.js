// v226 (Beshr 8 Dec): salad dressings sort with sauces under Rice & pantry.
const fs=require("fs"),path=require("path"),assert=require("assert");
const app=fs.readFileSync(path.join(__dirname,"../new/app.js"),"utf8");
const m=app.match(/\["pantry","Rice & pantry","رز ومؤونة",(\/[^\n]*?\/i)\]/);assert.ok(m,"pantry list found");
const re=eval(m[1]);
assert.ok(re.test("Delicio French Dressing"),"dressing → pantry");
const fz=eval(app.match(/\["frozen","Frozen","مجمّدات",(\/[^\n]*?\/i)\]/)[1]);
assert.ok(fz.test("Delicio French Fries")&&!fz.test("Delicio French Dressing"),"fries stay frozen, dressing does not");
console.log("v226 dressing: 2/2 ok");
