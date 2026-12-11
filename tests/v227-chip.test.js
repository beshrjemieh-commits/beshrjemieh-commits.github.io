// v227 (Beshr 9 Dec): the hint chip must not sit over the action buttons; on the last card it goes on the card's top edge.
const fs=require("fs"),path=require("path"),assert=require("assert");
const app=fs.readFileSync(path.join(__dirname,"../new/app.js"),"utf8");
assert.ok(/id="chip"[^>]*top:\$\{order\.indexOf\(HK\)==order\.length-1\?TOPS\[order\.indexOf\(HK\)\]-15:/.test(app),"last card: chip on top edge");
console.log("v227 chip: 1/1 ok");
