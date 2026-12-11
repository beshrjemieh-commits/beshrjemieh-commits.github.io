// v223 (Beshr 8 Dec, screen recording): tapping the Store camera button closed the Store card.
// The card-close tap must ignore the whole search bar (.sbx), which holds the camera button and its hidden file input.
const fs=require("fs"),path=require("path"),assert=require("assert");
const app=fs.readFileSync(path.join(__dirname,"../new/app.js"),"utf8");
const m=app.match(/if\(ev\.target\.closest\("([^"]+)"\)\)return;[^\n]*\n\s*if\(!OK\)/);
assert.ok(m,"card tap guard found");
assert.ok(m[1].split(",").includes(".sbx"),"Store search bar is excluded from the card-close tap");
assert.ok(/<div class="sbx">[^`]*id="ssp"[^`]*id="ssf"/.test(app),"camera button and file input sit inside .sbx");
console.log("v223 photo tap: 2/2 ok");
