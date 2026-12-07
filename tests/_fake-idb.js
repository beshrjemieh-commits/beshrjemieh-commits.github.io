// minimal fake IndexedDB shared by every WData instance in this process = "one phone"
const dbs={};const later=f=>setTimeout(f,0);
function req(fn){const r={};later(()=>{try{r.result=fn();r.onsuccess&&r.onsuccess()}catch(e){r.onerror&&r.onerror()}});return r}
global.indexedDB={open(name){const r={};later(()=>{const isNew=!dbs[name];const stores=dbs[name]=dbs[name]||{};
 r.result={createObjectStore:s=>{stores[s]=new Map()},transaction(names,mode){const t={};const os=s=>({get:k=>req(()=>stores[s].get(k)),put:(v,k)=>{stores[s].set(k,JSON.parse(JSON.stringify(v)));later(()=>t.oncomplete&&t.oncomplete())},delete:k=>{stores[s].delete(k);later(()=>t.oncomplete&&t.oncomplete())},clear:()=>{stores[s].clear();later(()=>t.oncomplete&&t.oncomplete())},getAll:()=>req(()=>[...stores[s].values()]),getAllKeys:()=>req(()=>[...stores[s].keys()])});t.objectStore=os;return t}};
 if(isNew)r.onupgradeneeded&&r.onupgradeneeded();r.onsuccess&&r.onsuccess()});return r},deleteDatabase(name){const r={};later(()=>{delete dbs[name];r.onsuccess&&r.onsuccess()});return r},_dbs:dbs};
