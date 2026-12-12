/* Simple wallet (test page at /simple). Reads the same signed-in data as the full app; the full app is not changed.
   Layers: home cards -> card grows into its page -> rows dig deeper on each tap (row -> parts -> full details). */
// older iPhones (iOS 15.0-15.3) lack Array.at: add it so the app still opens there
if(!Array.prototype.at)Object.defineProperty(Array.prototype,"at",{value:function(i){i=Math.trunc(i)||0;if(i<0)i+=this.length;return this[i]},configurable:true,writable:true});
(function(){
let AR=false;try{let l=localStorage.getItem("w-lang");if(!l&&!Object.keys(localStorage).some(k=>/^sb-.*-auth-token$/.test(k))){l=/^ar/i.test(navigator.language||"")?"ar":"en";localStorage.setItem("w-lang",l)} // v216: new phones follow the phone language
AR=l==="ar"}catch(e){}
const RECOV=/[#&](type=recovery|error_code=|error=)/.test(location.hash||""); // v216: the password-reset email link lands here
document.documentElement.dir=AR?"rtl":"ltr";document.documentElement.lang=AR?"ar":"en";
// QA 2026-11-25: short labels end on a whole word, never mid-word ("Almarai Fresh Mi"); one long word gets "…"
const cutW=(t,n)=>{t=String(t||"").trim();if(t.length<=n)return esc(t);const w=t.slice(0,n+1).replace(/\s+\S*$/,"").replace(/[\s·,\-–]+$/,"");return esc(w&&w.length<t.length&&/\s/.test(t.slice(0,n+1))?w:t.slice(0,n-1)+"…")};
const RS="⃁",tx=(e,a)=>AR?a:e,dys=n=>AR?(n==1?"يوم واحد":n==2?"يومين":n>=3&&n<=10?`${n} أيام`:`${n} يوم`):(n==1?"1 day":`${n} days`),_nf=new Intl.NumberFormat("en-US"),fmt=n=>_nf.format(Math.round(n)),M=v=>`<bdi dir="ltr">${RS}${typeof v=="number"?fmt(v):v}</bdi>`;
const html=window.html;
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const HOME_PHOTOS=1; const LOOK=2; if(LOOK==2)document.documentElement.classList.add("l2"); // Beshr 2026-11-25 look picks: Text 2 + Bg 3 + Tabs 6; set LOOK=1 for the old look
 const M2=v=>{v=Math.round(+v*100)/100;return `<bdi dir="ltr">⃁${v.toLocaleString("en-US",{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2})}</bdi>`}; // Beshr 2026-11-25 video 4: Home Store/Forsa photo + short line; 0 = old rotating charts
const G="#64748B",LN="#E2E8F0",ink="#0F172A",GR="#16A34A",NAVY="#0F2A4A",BLUE="#2563EB",AMB="#F59E0B",ACC={w:NAVY,e:NAVY,s:GR,f:AMB},fl="";
const e3=x=>x<0?0:x>1?1:1-Math.pow(1-x,3),lerp=(a,b,p)=>a+(b-a)*p,cl=x=>x<0?0:x>1?1:x,ez=e3;
const pad=n=>String(n).padStart(2,"0"),ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
// size to show: his own, else the guess as "≈500 g" (Arabic units)
// his size vs the photo pack size, same unit family only (else 1): "1.5 L" vs "500 ml" = 3
const qAmt=t=>{t=AR_D(String(t||"")).toLowerCase().replace(/٫/g,".").replace(/(كيلو(?:جرام|غرام)?|كجم|كغ)/g,"kg").replace(/(غرام|جرام|جم|غم|غ)(?![\u0600-\u06FF])/g,"g").replace(/(ملل|مللي|مل)(?![\u0600-\u06FF])/g,"ml").replace(/(لتر|ل)(?![\u0600-\u06FF])/g,"l").replace(/(حبات|حبة|حبه|قطع|قطعة)/g,"pcs");const m=t.match(/(\d+(?:\.\d+)?)\s*(kg|g|ml|l|pcs|packs?)(?![a-z])/);if(!m)return null;const k=t.match(/(\d+)\s*[×x*]\s*\d/),n=+m[1]*(m[2]=="kg"||m[2]=="l"?1000:1)*(k&&k.index<m.index?+k[1]:1);return {n,f:/^(kg|g)$/.test(m[2])?"w":/^(ml|l)$/.test(m[2])?"v":"c"}},qRatio=(a,b)=>{const x=qAmt(a),y=qAmt(b);return x&&y&&x.f==y.f&&y.n>0?x.n/y.n:1};
const szOf=x=>x.size=="per kg"&&!x.usz?tx("per kg","للكيلو"):x.usz||x.size||(x.sg?"≈"+(AR?x.sg.replace(/(\d\s*)(kg|g|ml|l|pcs|packs?)(?![a-z])/gi,(_,d,u)=>d+({kg:"كغ",g:"غ",ml:"مل",l:"لتر",pcs:"حبات",pack:"عبوة",packs:"عبوات"})[u.toLowerCase()]):x.sg):"");
// v212 shared product names: same match key as the server (private.canon in product-names-v1.sql; mirror of wallet/product-names/canon.js)
const CN_END = `(?![a-z${'\\u0600-\\u06FF'}])`;
function canon(item, size) {
  let s = ((item || '') + ' ' + (size || '')).toLowerCase().replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.');
  s = s.replace(new RegExp(`([0-9]+(\\.[0-9]+)?)\\s*(kgs?|kilos?|kilograms?|كجم|كغ|كيلو(جرام|غرام)?)${CN_END}`, 'g'), '$1kg')
       .replace(new RegExp(`([0-9]+(\\.[0-9]+)?)\\s*(grams?|gms?|gm|gr|g|جم|جرام|غرام|غم|غ)${CN_END}`, 'g'), '$1g')
       .replace(new RegExp(`([0-9]+(\\.[0-9]+)?)\\s*(ml|mls|millilit(er|re)s?|مل|ملل|مللي)${CN_END}`, 'g'), '$1ml')
       .replace(new RegExp(`([0-9]+(\\.[0-9]+)?)\\s*(l|ltrs?|lit(er|re)s?|لتر|ل)${CN_END}`, 'g'), '$1l')
       .replace(new RegExp(`([0-9]+)\\s*(pcs?|pieces?|pack|packs|count|حبة|حبه|حبات|قطع|قطعة)${CN_END}`, 'g'), '$1pcs');
  s = s.replace(/(^|\s)1000g(?=\s|$)/g, '$11kg').replace(/(^|\s)1000ml(?=\s|$)/g, '$11l').replace(/[^a-z0-9.؀-ۿ]+/g, ' ');
  const stop = new Set(['the', 'and', 'with', 'of', 'x', 'و', 'مع']);
  return [...new Set(s.trim().split(/\s+/).filter((w) => w && !stop.has(w)))].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).join(' ');
}
const canonK=k=>{k=String(k||"");const i=k.lastIndexOf("|");return i<0?canon(k,""):canon(k.slice(0,i),k.slice(i+1))};
const norm=s=>String(s||"").trim().replace(/\s+/g," "),keyOf=p=>(norm(p.item)+"|"+norm(p.size)).toLowerCase();
// v230 (Beshr 2026-12-11): an item bought by weight (a loose weight like 4.568 kg, not a 0.5/1/5 kg pack) shows its price per kilo; "per kg" rows already are
const perKg=(size,price)=>{const t=AR_D(size).trim().toLowerCase();if(/^(per\s*kg|\/\s*kg|للكيلو|بالكيلو)$/.test(t))return {size:"per kg",price};const m=t.match(/^(\d+\.\d+)\s*(kg|kgs|كغ|كجم|كيلو)$/),w=m?+m[1]:0;return w>0&&Math.abs(w*4-Math.round(w*4))>1e-6&&price>0?{size:"per kg",price:Math.round(price/w*100)/100}:null};
const wtd=p=>{const k=perKg(p.size,p.price);return k?Object.assign(p,{ok:keyOf(p),paid:p.price},k):p};
const DCOL=["#0F2A4A","#2F5583","#5B82B0","#8FB0D3","#BFD2E6","#F59E0B","#CBD5E1"];
const K={
 line:(a,c,p,o={})=>{const w=o.w||172,h=o.h||46,mx=Math.max(...a),mn=Math.min(...a),n=Math.max(2,Math.ceil(a.length*p)),P=a.slice(0,n).map((v,i)=>[i*(w-6)/(a.length-1)+3,4+(h-8)*(1-(v-mn)/(mx-mn||1))]),d=P.map((q,i)=>(i?"L":"M")+q[0].toFixed(1)+","+q[1].toFixed(1)).join(""),L=P.at(-1);
  return `<svg width="${w}" height="${h}"${fl}>${o.area!==0?`<path d="${d}L${L[0]},${h}L3,${h}Z" fill="${c}" opacity=".12"/>`:""}<path d="${d}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>${o.mark!=null&&n>o.mark?`<circle cx="${P[o.mark][0]}" cy="${P[o.mark][1]}" r="3" fill="#fff" stroke="${G}" stroke-width="1.5"/>`:""}<circle cx="${L[0]}" cy="${L[1]}" r="4" fill="${c}" stroke="#fff" stroke-width="2"/></svg>`},
 bars:(a,c,p,o={})=>{const w=o.w||172,h=o.h||46,mx=Math.max(...a),none=mx<=0.001,gap=o.gap||5,bw=(w-gap*(a.length-1))/a.length;
  return `<svg width="${w}" height="${h+(o.lab?14:0)}"${fl}>${a.map((v,i)=>{const hh=none?3:Math.max(3,h*v/mx*p),hi=!none&&(o.hi==null?i==a.length-1:o.hi.includes(i));return `<rect x="${i*(bw+gap)}" y="${h-hh}" width="${bw}" height="${hh}" rx="${Math.min(3,bw/2)}" fill="${hi?c:(o.mute||LN)}"/>`+(o.lab?`<text x="${i*(bw+gap)+bw/2}" y="${h+12}" font-size="10" fill="${G}" text-anchor="middle">${o.lab[i]}</text>`:"")}).join("")}</svg>`},
 ring:(v,c,p,lab)=>{const s=50,r=20,L=2*Math.PI*r;return `<div style="display:flex;align-items:center;gap:10px"><div style="text-align:end;font-size:12px;color:${G};line-height:1.3">${lab}</div><svg width="${s}" height="${s}"><circle cx="25" cy="25" r="${r}" fill="none" stroke="${c}" stroke-opacity=".18" stroke-width="7"/><circle cx="25" cy="25" r="${r}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${L*v*p} ${L}" transform="rotate(-90 25 25)"/><text x="25" y="29" font-size="12" font-weight="600" text-anchor="middle" fill="${ink}">${Math.round(v*100*p)}%</text></svg></div>`},
 track:(v,c,p,l,r,o={})=>`<div style="width:172px"><div style="display:flex;justify-content:space-between;margin-bottom:6px;color:${G}"><span>${l}</span><span style="color:${o.rc||G};font-weight:${o.rc?600:400}">${r}</span></div><div style="height:8px;border-radius:4px;background:${c}26;position:relative;overflow:hidden"><i style="position:absolute;inset-block:0;left:0;width:${v*p*100}%;background:${c};border-radius:4px"></i></div></div>`,
 rows:(rs,p)=>`<div style="width:172px;display:grid;gap:3px">${rs.map(([n,v,c,f],i)=>`<div style="display:flex;align-items:center;gap:8px;opacity:${e3(p*3-i)}"><span style="flex:0 0 58px;white-space:nowrap;color:${i?G:ink}">${n}</span><span style="flex:1;height:6px;border-radius:3px;background:${LN};position:relative"><i style="position:absolute;inset-block:0;left:0;width:${f*100*p}%;background:${c};border-radius:3px"></i></span><b style="font-weight:600;color:${c==LN?G:ink};min-width:30px;text-align:end">${v}</b></div>`).join("")}</div>`,
 list:(rs,p)=>`<div style="width:172px;display:grid;gap:2px">${rs.map(([n,v,c],i)=>`<div style="display:flex;justify-content:space-between;opacity:${e3(p*3-i)};color:${ink}"><span>${n}</span><b style="font-weight:600;color:${c}">${v}</b></div>`).join("")}</div>`,
 gauge:(v,c,p,lab)=>{const r=34,L=Math.PI*r;return `<div style="display:flex;align-items:flex-end;gap:10px"><div style="font-size:12px;color:${G};text-align:end;line-height:1.3">${lab}</div><svg width="80" height="44"><path d="M6,40 A34,34 0 0 1 74,40" fill="none" stroke="${c}" stroke-opacity=".18" stroke-width="8" stroke-linecap="round"/><path d="M6,40 A34,34 0 0 1 74,40" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${L*v*p} ${L}"/></svg></div>`},
 dots:(n,f,c,p,lab)=>`<div style="width:172px"><div style="display:grid;grid-template-columns:repeat(15,1fr);gap:4px">${Array.from({length:n},(_,i)=>`<i style="aspect-ratio:1;border-radius:50%;background:${i<f*p?c:c+"2e"}"></i>`).join("")}</div><div style="display:flex;justify-content:space-between;margin-top:6px;color:${G}">${lab}</div></div>`,
 strike:(a,b,item,c,p)=>String(a)==String(b)?`<div style="text-align:end"><div style="font-size:12px;color:${G}">${item}</div><div style="margin-top:2px;color:${c};font-size:22px;font-weight:700;opacity:${e3(p*2-1)}">${M(b)}</div></div>`:`<div style="text-align:end"><div style="font-size:12px;color:${G}">${item}</div><div style="display:flex;align-items:baseline;gap:8px;justify-content:flex-end;margin-top:2px"><span style="color:${G};font-size:15px;text-decoration:line-through;opacity:${e3(p*2)}">${M(a)}</span><span style="color:${G};opacity:${e3(p*2-.6)}">${AR?"←":"→"}</span><span style="color:${c};font-size:22px;font-weight:700;opacity:${e3(p*2-1)}">${M(b)}</span></div></div>`,
 donut:(seg,p,leg)=>{const r=19,L=2*Math.PI*r;let acc=0;return `<div style="display:flex;align-items:center;gap:10px"><div style="display:grid;gap:2px;font-size:12px">${leg.map(([n,c])=>`<span style="display:flex;align-items:center;gap:5px;color:${ink}"><i style="width:7px;height:7px;border-radius:50%;background:${c}"></i>${n}</span>`).join("")}</div><svg width="50" height="50">${seg.map(([v,c])=>{const s=`<circle cx="25" cy="25" r="${r}" fill="none" stroke="${c}" stroke-width="9" stroke-dasharray="${Math.max(0,L*v*p-2)} ${L}" stroke-dashoffset="${-L*acc*p}" transform="rotate(-90 25 25)"/>`;acc+=v;return s}).join("")}</svg></div>`},
 heat:(a,c,p)=>`<div style="width:172px"><div style="display:grid;grid-template-columns:repeat(12,1fr);gap:3px">${a.map((v,i)=>`<i style="aspect-ratio:1;border-radius:3px;background:${i<a.length*p?(v==2?ACC.e:v==1?GR+"cc":GR+"40"):LN}"></i>`).join("")}</div></div>`,
 twin:(rs,p)=>`<div style="width:172px;display:grid;gap:6px">${rs.map(([n,v,f,c])=>`<div style="display:flex;align-items:center;gap:8px"><span style="flex:0 0 40px;color:${G}">${n}</span><span style="flex:1;height:10px;border-radius:5px;background:transparent;position:relative"><i style="position:absolute;inset-block:0;left:0;width:${f*p*100}%;background:${c};border-radius:5px"></i></span><b style="font-weight:600;color:${ink};min-width:34px;text-align:end">${v}</b></div>`).join("")}</div>`,
};

// ---------- same categories as the full app ----------
const ITEMS=[["Must pay","rent","Rent"],["Must pay","iqama","Iqama"],["Must pay","car","Car payment"],["Must pay","util","Bills"],["Must pay","phone","Phone"],["Must pay","family","Family"],
 ["Living","food","Eating out"],["Living","coffee","Coffee"],["Living","grocery","Grocery"],["Living","market","Supermarket"],["Living","fuel","Fuel"],["Living","rides","Rides"],["Living","carcare","Car care"],
 ["Personal","smoke","Smoking"],["Personal","fun","Fun"],["Personal","shop","Shopping"],["Personal","flex","Other"],
 ["Saving","ef","Emergency fund"],["Saving","debt","Debt"],["Saving","goals","Goals"]].map(([g,k,s])=>({g,k,s}));
const AR_N={bills:"فواتير",rent:"الإيجار",iqama:"الإقامة",car:"قسط السيارة",util:"الفواتير",phone:"الجوال",family:"العائلة",food:"مطاعم",coffee:"قهوة",grocery:"بقالة",market:"سوبرماركت",fuel:"بنزين",rides:"مشاوير",carcare:"صيانة السيارة",smoke:"تدخين",fun:"ترفيه",shop:"تسوق",flex:"أخرى",ef:"صندوق الطوارئ",debt:"الديون",goals:"الأهداف"};
const LOG_CATS=["coffee","food","grocery","market","smoke","fun","fuel","rides","carcare","shop","flex","util","phone","family","car","rent","iqama","debt"];
let BY={},D={};const nm=k=>(BY[k]&&BY[k].custom)?BY[k].s:(AR?(AR_N[k]||(BY[k]||{}).s||k):((BY[k]||{}).s||(k.charAt(0).toUpperCase()+k.slice(1))));
// clean long names (ads, receipts) into short product names
const clean=t=>{t=norm(String(t||"").replace(/[^\p{L}\p{N}\s.+\-]/gu," "));const L=t.toLowerCase();
 if(/ps\s?5|playstation\s*5|بلايستيشن\s*5|سوني\s*5/.test(L))return "PS5";const ip=L.match(/iphone\s*(\d+)(\s*pro)?(\s*max)?/);if(ip)return ("iPhone "+ip[1]+(ip[2]?" Pro":"")+(ip[3]?" Max":"")).trim();
 if(/airpods?/.test(L))return /pro/.test(L)?"AirPods Pro":"AirPods";const w=t.split(" ");let o="";for(const x of w){if((o+" "+x).trim().length>20)break;o=(o+" "+x).trim()}return o||t.slice(0,20)};
// ---------- item groups (same rule as the full app: the bill's store decides first, item words after) ----------
const PG=[["groc","Groceries","بقالة"],["cafe","Coffee shops","مقاهي"],["food","Restaurants","مطاعم"],["elec","Electronics","إلكترونيات"],["home","Household","المنزل"],["other","Other","أخرى"]];
const PST=[["groc",/panda|danube|tamimi|othaim|lulu|carrefour|nesto|\bfarm\b|bin ?dawood|manuel|spinneys|\bnana\b|hyper|super ?market|mini ?market|grocery|baqala|al ?raya|sadhan|ramez|aswaq|بنده|دانوب|التميمي|تميمي|العثيم|عثيم|لولو|كارفور|نستو|المزرعة|بن داود|مانويل|سبينيس|نانا|هايبر|سوبر ?ماركت|ماركت|بقالة|الراية|السدحان|رامز|أسواق|اسواق/i],
 ["cafe",/barn|starbucks|dunkin|tim horton|costa|half million|\bdose\b|brew ?92|overdose|kyan|caribou|arabica|coffee|cafe|café|بارنز|ستاربكس|دانكن|تيم هورتنز|كوستا|هاف مليون|كيان|كاريبو|قهوة|كافيه|مقهى/i],
 ["food",/mcdonald|kfc|albaik|al baik|kudu|herfy|burger king|hardee|pizza|domino|papa john|shawarma|subway|maestro|five guys|shake shack|texas chicken|popeyes|restaurant|grill|talabat|hungerstation|jahez|مطعم|ماكدونالدز|كنتاكي|البيك|كودو|هرفي|هارديز|بيتزا|دومينوز|شاورما|مايسترو|طلبات|هنقرستيشن|جاهز/i],
 ["elec",/extra|jarir|x-?cite|eros|virgin mega|apple store|electronics|إكسترا|اكسترا|جرير|إلكترونيات|الكترونيات/i],
 ["home",/ikea|home ?cent(re|er)|home ?box|pan ?emirates|abyat|ashley|midas|al ?mutlaq|ace hardware|saco|furniture|ايكيا|إيكيا|هوم سنتر|هوم بوكس|أبيات|ميداس|المطلق|ساكو|أثاث|مفروشات/i]];
const PW=[["cafe",/frapp|latte|cappuccino|espresso|americano|macchiato|mocha|flat white|cortado|cold brew|لاتيه|كابتشينو|اسبريسو|موكا/i],
 ["elec",/phone|charger|cable|headphone|earbud|airpods|laptop|tablet|ipad|\btv\b|monitor|speaker|power ?bank|kettle|blender|air ?fryer|vacuum|microwave|fridge|router|playstation|ps5|جوال|شاحن|سماعة|لابتوب|شاشة|تلفزيون|غلاية|خلاط|قلاية|مكنسة|ميكرويف|ثلاجة/i],
 ["home",/chair|\btables?\b|desk|sofa|couch|\bbed\b|mattress|wardrobe|cabinet|shelf|lamp|curtain|carpet|\brug\b|pillow|blanket|mirror|كرسي|طاولة|كنب|سرير|مرتبة|دولاب|خزانة|ستارة|سجاد|مخدة|بطانية|مرآة/i],
 ["groc",/milk|laban|yog|cheese|butter|egg|labneh|meat|chicken|fish|tuna|bread|toast|apple|banana|tomato|potato|onion|rice|pasta|flour|sugar|salt|oil|sauce|water|juice|soda|pepsi|tea|chip|chocolate|biscuit|nut|frozen|detergent|tide|tissue|shampoo|toothpaste|soap|diaper|pampers|wipes|mushroom|nutella|حليب|لبن|جبن|زبد|بيض|لحم|دجاج|سمك|خبز|طماطم|بطاطس|رز|أرز|سكر|ملح|زيت|ماء|مياه|عصير|شاي|شيبس|شوكولات|بسكويت|منظف|مناديل|شامبو|صابون|حفاض/i]];
const grpOf=(stores,item)=>{const n={},cnt=(s,sh)=>{s=norm(s);if(!s||/\((online|shared)\)/i.test(s)!=sh)return;s=s.replace(/\s*\((online|shared)\)/i,"");const t=(PST.find(x=>x[1].test(s))||["shop"])[0];n[t]=(n[t]||0)+1};stores.forEach(s=>cnt(s,false));
 // v190: an item added from other shoppers only has "(shared)" stores: use them so it stays in the same group
 if(!Object.keys(n).length)stores.forEach(s=>cnt(s,true));
 const st=Object.keys(n).sort((a,b)=>n[b]-n[a])[0],w=(PW.find(x=>x[1].test(item))||["other"])[0];
 if(st&&st!="shop")return st;if(st=="shop")return w=="groc"||w=="cafe"||w=="elec"?w:"home";return w};
const grpName=k=>{const g=PG.find(x=>x[0]==k)||PG.at(-1);return tx(g[1],g[2])};
const byGroup=(list,fn)=>PG.map(([k])=>[k,list.filter(x=>x.grp==k)]).filter(([,a])=>a.length).map(([k,a])=>`<h5 class="gh">${grpName(k)} · ${a.length}</h5>`+a.map(fn).join("")).join("");
// ---------- data ----------
const SB_URL="https://rvqjjbgeossfygaglohe.supabase.co",SB_KEY="sb_publishable_DSFK-TyIwyuAzYjF0mWWNA_vOedk4zz";
const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,lock:async(n,t,fn)=>fn()}});window._sb=sb;
// Delete account (same steps as shim.js walletDeleteAccount): receipt photos, then delete_my_account(), fallback wipes app_docs; then local data + sign out
async function delAccount(){const {data:{user}}=await sb.auth.getUser();if(!user)throw new Error("not signed in");
 const bk=sb.storage.from("receipts");for(let i=0;i<50;i++){const {data,error}=await bk.list(user.id,{limit:1000});if(error||!data||!data.length)break;const {error:e2}=await bk.remove(data.map(f=>user.id+"/"+f.name));if(e2)break}
 const {error}=await sb.rpc("delete_my_account");let partial=false;if(error){const {error:e3}=await sb.from("app_docs").delete().eq("user_id",user.id);if(e3)throw e3;partial=true}
 try{await WD.clear()}catch(e){}
 try{Object.keys(localStorage).filter(k=>/^w-/.test(k)&&k!="w-lang").forEach(k=>localStorage.removeItem(k));sessionStorage.clear()}catch(e){}
 try{await sb.auth.signOut({scope:"local"})}catch(e){}
 return partial}
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
// v217: saves go through the safe data layer (wdata.js): conditional on updated_at with a field-by-field merge on conflict, and an offline queue
const wlog=(w,e)=>{try{window.walletLog?window.walletLog(w,e):console.warn(w,e)}catch(_){}};
const WD=window._WD=window.WData(sb,{uid:()=>CUID,note:(e,a,k)=>{try{window._noteT?window._noteT(e,a,k):window._toast&&window._toast(esc(AR?a:e))}catch(_){}},conflict:()=>{try{window._rebuild&&window._rebuild()}catch(_){}}});
const put=(coll,id,data)=>WD.put(coll,id,data),del=(coll,id)=>WD.del(coll,id);
// ---------- bank SMS reader (same rules as the full app) ----------
const AR_D=t=>String(t||"").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/٫/g,".").replace(/٬/g,",");
const SMS_CAT=[["carcare",/(car wash|مغسلة|tire|tyre|كفرات|زيوت|oil change|ورشة|صيانة|قطع غيار|najm|نجم)/i],["fuel",/(aldrees|petromin|sasco|naft|نفط|الدريس|بترومين|ساسكو|محطة|fuel|petrol|بنزين)/i],["grocery",/(بقالة|baqala|bakala|grocery|تموينات|mini ?market|ميني ماركت)/i],["market",/(panda|بنده|tamimi|التميمي|danube|الدانوب|othaim|العثيم|lulu|لولو|carrefour|كارفور|farm|المزرعة|manuel|nesto|hyper|هايبر|supermarket|سوبرماركت|nana)/i],["rides",/(\bjeeny\b|جيني|\buber\b(?!\s*eats)|أوبر|اوبر|\bcareem\b(?!\s*(food|now|quik|pay))|كريم رايد|كريم للتوصيل|\bbolt\b|بولت|\bkaiian\b|كايان|\btaxi\b|تاكسي)/i],["shop",/(amazon|امازون|noon|نون|namshi|shein|centrepoint|zara|h&m|ikea|ايكيا|jarir|جرير|extra|اكسترا|mall|مول|apple store|nike|adidas|max fashion|redtag)/i],["smoke",/(tobacco|smoke|iqos|vape|دخان|تبغ|معسل|شيشة|سجائر|ايكوس)/i],["coffee",/(starbucks|coffee|caf[eé]|كافيه|قهوة|كوفي|dunkin|tim hortons|half million|هاف مليون|barns|بارنز|dose|brew|roaster|costa)/i],["food",/(jahez|hunger|talabat|mrsool|keeta|toyou|restaurant|مطعم|جاهز|هنقر|مرسول|burger|برجر|pizza|kfc|mcdonald|albaik|البيك|herfy|هرفي|shawarma|شاورما|bakery|مخبز|baskin)/i],["fun",/(cinema|vox|muvi|amc|playstation|psn|steam|xbox|game|سينما|ترفيه|boulevard|webook|bowling)/i],["phone",/(mobily|موبايلي|stc|zain|زين|salam|virgin mobile)/i],["util",/(saudi electricity|الكهرباء|nwc|المياه|internet|انترنت)/i]];
// 2026-11-26 (Beshr): a bank ad ("a million is calling… win SAR 10,000") was logged as money in. Prize/offer ads are never logged,
// unless the text is clearly a purchase (purchase word + masked card digits). Same regex as the server's log_sms v3.
// log-sms v3.8 (server, FROZEN 2026-11-26, Security PASS; wallet/bank-setup/log-sms-v3.sql), mirrored line for line for the offline paste path and the AI pass.
// With an ad word present: (a) labelled amount before the first ad word = real purchase; (b) a purchase alert in the first 20 chars + masked card or "at/لدى shop"
// + amount before the first ad word, and no prize/cashback word = real purchase; else masked card or early purchase word + amount = "check this" (pay); else skip
const noLink=t=>String(t).replace(/https?:\/\/\S+/gi," ");
const SMS_AD=/(\bwin\b|\bwinners?\b|\bprizes?\b|\boffers?\b|\bchance\b|competition|\bdraw\b|lucky|jackpot|\ba million\b|millionaire|giveaway|\bpromo|اربح|إربح|فرصة|فرصه|جائزة|جائزه|جوائز|مسابقة|مسابقه|السحب على|مليون ريال|المليون|هدية مجانية|cash ?back|\bdeals?\b|(white|yellow|black) friday|ts ?& ?cs|t ?& ?c|terms and conditions|valid (from|until|till|to)|استرداد نقدي|كاش ?باك|عروض|الجمعة البيضاء|خصم [0-9]+ ?%|[0-9]+ ?% (off|cashback|discount|خصم))/i;
const SMS_BUY=/(شراء|purchase|\bpos\b|withdraw|مدفوعات|payment|used for|\bspent\b|\bpaid\b|\bcharged\b|\bdebited\b|تم خصم|خصم من|تم استخدام بطاقة)/i,CARD_RE=/(\*+\s?[0-9]{3,4}|[xX]{2,}[0-9]{3,4})/;
const smsAdK=t=>{t=noLink(AR_D(t));const ai=t.search(SMS_AD);if(ai<0)return "";
 const buy=/(شراء|purchase|\bpos\b|سحب|withdraw|مدفوعات|payment|used for|\bspent\b|\bpaid\b|\bcharged\b|\bdebited\b|تم خصم|خصم من|تم استخدام بطاقة)/i.test(t)&&!/(السحب على|\bdraw\b)/i.test(t),pi=t.search(SMS_BUY);
 if(buy){const li=t.search(/(مبلغ|المبلغ|بمبلغ|amount|\bamt\b)\s*[:：]?\s*(SAR|SR|ر\.?\s?س\.?|ريال)?\s*[0-9]/i);if(li>=0&&li<ai)return "";
  const am=t.search(/(SAR|SR|ر\.?\s?س|ريال|مبلغ|amount|\bamt\b)\s*[:：]?\s*[0-9]|[0-9][0-9,]*(\.[0-9]+)?\s*(SAR|SR|ر\.?\s?س|ريال)/i);
  if(!/(\bwin\b|\bwinners?\b|\bprizes?\b|jackpot|giveaway|\bdraw\b|million|اربح|إربح|مليون|السحب|cash ?back|كاش ?باك|استرداد نقدي)/i.test(t)&&pi>=0&&pi<20&&(CARD_RE.test(t)||/(\bat\b|لدى|لـ|merchant|من محل|من متجر)\s*[:：]?\s*\S/i.test(t))&&am>=0&&am<ai)return ""}
 return (CARD_RE.test(t)||(pi>=0&&pi<20))&&/(SAR|SR|ريال|مبلغ|amount)\s*[:：]?\s*[0-9]|[0-9]\s*(SAR|SR|ريال)/i.test(t)?"pay":"skip"};
const smsAd=t=>!!smsAdK(t),smsCard=t=>smsAdK(t)=="pay";
// 2026-11-29 (Beshr): a "car payment is due" reminder was logged as spending. Due/reminder messages (EN + AR: due, reminder, please pay,
// installment due, will be deducted, مستحق, تذكير, يرجى السداد, سيتم خصم...) are never logged unless the text says the money already left (تم خصم/debited/paid).
const SMS_DUE=/(\bdue\b|overdue|reminder|\bremind|kindly pay|please pay|pay (?:before|by)|payment is due|installment|instalment|outstanding|will be (?:deducted|debited|charged)|upcoming|مستحق|استحقاق|تذكير|نذكر|يرجى (?:السداد|سداد|الدفع)|نرجو (?:السداد|سداد)|الرجاء (?:السداد|سداد)|سداد (?:القسط|المبلغ المستحق)|قسط|موعد السداد|قبل تاريخ|متأخر|سيتم (?:خصم|الخصم|سحب))/i;
const SMS_DONE=/((?<!سي)تم خصم|تم سداد|تم الدفع|تمت عملية|تم استخدام بطاقة|\bdebited\b(?! on)|has been paid|was paid|paid successfully|successfully paid|deducted from|شراء|purchase|\bpos\b)/i;
const smsDue=t=>{t=noLink(AR_D(t));return SMS_DUE.test(t)&&!SMS_DONE.test(t)};
// 2026-11-29 (Beshr, mirrors server log_sms v3.11): a "new bill issued" notice (STC 575) is not spending unless it says it was paid/bought. Links are stripped first (an STC link held "payment").
const SMS_BILL=/(صدور فاتور|صدرت فاتور|فاتورة جديدة|فاتوره جديده|فاتورتك الجديدة|فاتورتك الجديده|إصدار فاتور|اصدار فاتور|new bill|bill (has been |was )?issued|your ([a-z]+ )?bill (is|of)|bill (of [^.\n]{0,25})?is (ready|due))/i,SMS_BILLPAID=/(شراء|purchase|\bpos\b|تم خصم|خصم من|\bpaid\b|\bdebited\b|تم سداد|تم الدفع)/i;
const smsBill=t=>{t=noLink(AR_D(t));return SMS_BILL.test(t)&&!SMS_BILLPAID.test(t)};
// 2026-12-04 (mirrors server log_sms v3.12): a card/account statement notice ("e-statement has been issued", كشف حساب) is not money in or spending: a 20,257 SAR statement balance became income
const SMS_STMT=/(e-?statement|statement (has been |was |is )?(issued|ready|generated|available)|statement balance|statement date|كشف حساب|كشف الحساب|كشف حسابك|كشف البطاق|كشف بطاق|الكشف الإلكتروني|الكشف الالكتروني|صدور الكشف|صدور كشف)/i;
const smsStmt=t=>{t=noLink(AR_D(t));return SMS_STMT.test(t)&&!SMS_BILLPAID.test(t)&&!/(راتب|salary|payroll|حوالة واردة|deposit|إيداع|ايداع|\bcredited\b)/i.test(t)};
const smsCat=t=>{for(const [k,re] of SMS_CAT)if(re.test(t))return k;return "flex"};
const smsIn=t=>!smsStmt(t)&&/(حوالة واردة|إيداع|ايداع|استرداد|credit(ed)?\b(?!\s*card)|deposit|refund|incoming|received|راتب|salary)/i.test(t)&&!/(شراء|purchase|\bpos\b|سحب|withdraw|مدفوعات|payment)/i.test(t);
// 2026-11-25 (Beshr): a credit card message gave the "Available Credit Limit" as the cost. Balance/limit figures are dropped first, and the labelled amount wins.
const smsAmt=t=>{t=String(t);const L=t.match(/(?:مبلغ|المبلغ|بمبلغ|amount|amt)\s*[:：]?\s*(?:SAR|SR|ر\.?\s?س\.?|ريال|⃁)?\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i);if(L&&parseFloat(L[1].replace(/,/g,""))>0)return parseFloat(L[1].replace(/,/g,""));t=t.replace(/(available|\bavail\b|\bavl\b|balance|\bbal\b|limit|رصيد|المتاح|متاح|الحد)((?!مبلغ|amount)[^0-9\n]){0,40}[0-9][0-9,]*(\.[0-9]+)?/gi," ");for(const re of [/(?:SAR|SR|ر\.?\s?س\.?|ريال|⃁)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,/([0-9][0-9,]*(?:\.[0-9]+)?)\s*(?:SAR|SR|ر\.?\s?س\.?|ريال)/i]){const m=t.match(re);if(m){const v=parseFloat(m[1].replace(/,/g,""));if(v>0)return v}}return null};
const smsWho=t=>{const m=t.match(/(?:لدى|من عند|من(?=\s*[:：])|في متجر|التاجر|لـ|merchant|\bat\b|\bfrom\b)\s*[:：]?\s*([^\n;:]{2,40})/i);return m?m[1].replace(/[.,]?\s+(في|on|بتاريخ|card|بطاقة|mada|مدى|الرصيد|المتاح|رصيدك|رصيد|balance|available|avail|avl|bal)(?![\p{L}]).*$/iu,"").trim():""};
function readSms(raw){const t=noLink(AR_D(raw)).replace(/\r/g,"").trim();if(!t)return [];let b=t.split(/\n\s*\n+/).map(x=>x.trim()).filter(Boolean);
 if(b.length==1){const p=t.split(/\n(?=(?:شراء|purchase|pos purchase|سحب|مدفوعات|payment|online purchase|عملية شراء|حوالة))/i);if(p.length>1)b=p.map(x=>x.trim()).filter(Boolean)}
 return b.map(x=>{const a=smsAmt(x);if(!a||smsIn(x)||smsAd(x)||smsDue(x)||smsBill(x)||smsStmt(x))return null;const w=smsWho(x);return {amount:Math.round(a*100)/100,note:(w||x.split("\n")[0].replace(/[.,]?\s+(في|on|بتاريخ|card|بطاقة|mada|مدى|الرصيد|المتاح|رصيدك|رصيد|balance|available|avail|avl|bal)(?![\p{L}]).*$/iu,"")).slice(0,60),cat:smsCat(w+" "+x)}}).filter(Boolean)}
// price-hold:start (2026-11-29) the daily data check lists price entries it flags as wrong in settings/review.held; they stay hidden until cleared
const heldOf=(rev,rows)=>{const ids=new Map();(rev&&Array.isArray(rev.held)?rev.held:[]).forEach(x=>{const o=typeof x=="string"?{id:x}:x;if(o&&o.id!=null&&String(o.id))ids.set(String(o.id),o)});return {ids,list:rows.filter(r=>ids.has(String(r.id))).map(r=>Object.assign({},ids.get(String(r.id)),{row:r}))}};
// price-hold:end
// ?sms=<text> from the iPhone Shortcut: kept until the app has its data, then logged automatically (with Undo)
let SMS_LINK=null;try{const u=new URL(location.href),v=u.searchParams.get("sms");if(v!==null){u.searchParams.delete("sms");history.replaceState(null,"",u.pathname+u.search+u.hash);SMS_LINK=v}}catch(e){}
// ---- Push notifications (JC-015, v208): one Allow tap, four switches, deep links. Server: supabase/functions/push ----
const PUSH=(()=>{const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform=="MacIntel"&&navigator.maxTouchPoints>1),inst=()=>navigator.standalone===true||matchMedia("(display-mode: standalone)").matches;
 const supported=()=>"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window,can=()=>supported()&&(!ios||inst());
 const KD={hunt:true,price:true,quiet:true,bank:true},lg=()=>AR?"ar":"en";
 const b64=v=>{v=(v+"=".repeat((4-v.length%4)%4)).replace(/-/g,"+").replace(/_/g,"/");return Uint8Array.from(atob(v),c=>c.charCodeAt(0))};
 const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
 const cur=async()=>{try{return await (await navigator.serviceWorker.ready).pushManager.getSubscription()}catch(e){return null}};
 const save=async(s,kinds,lang)=>{const j=s.toJSON(),{error}=await sb.rpc("push_save",{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_lang:lang||lg(),p_kinds:kinds||KD});if(error)throw error};
 const kinds=async s=>{try{const {data}=await sb.from("push_subs").select("kinds").eq("endpoint",s.endpoint).maybeSingle();return Object.assign({},KD,data&&data.kinds)}catch(e){return Object.assign({},KD)}};
 // must run straight from a tap (iOS asks only then)
 const enable=async()=>{const p=await Notification.requestPermission();if(p!=="granted")return p;
  const {data:key,error}=await sb.rpc("push_public_key");if(error||!key)return "nokey";
  const r=await navigator.serviceWorker.ready;let s=await r.pushManager.getSubscription();
  if(s&&s.options&&s.options.applicationServerKey&&b64u(s.options.applicationServerKey)!==key){await s.unsubscribe();s=null}
  if(!s)s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(key)});
  await save(s,await kinds(s));return "on"};
 const off=async()=>{const s=await cur();if(!s)return;const ep=s.endpoint;try{await s.unsubscribe()}catch(e){}try{await sb.rpc("push_off",{p_endpoint:ep})}catch(e){}};
 // each start: keep the server copy fresh (language, owner after an account switch); keeps the switches as they are
 const sync=async()=>{if(!supported()||Notification.permission!=="granted")return;const s=await cur();if(s)await save(s,await kinds(s))};
 const lang=async l=>{try{if(!supported()||Notification.permission!=="granted")return;const s=await cur();if(s)await save(s,await kinds(s),l)}catch(e){}};
 const chipOk=m=>{try{if(!can()||Notification.permission!=="default"||localStorage.getItem("w-pchip"))return false;return m.G2.some(g=>g.drop)||fTabs(m).slice(1).some(t=>t.list.length)}catch(e){return false}};
 const chipNo=()=>{try{localStorage.setItem("w-pchip","1")}catch(e){}const w=document.querySelector(".pchw");if(w){w.className="d";w.textContent=w.dataset.d}};
 const chipAsk=async()=>{let r;try{r=await enable()}catch(e){r="err"}chipNo();window._toast&&window._toast(r=="on"?tx("Notifications are on","الإشعارات شغّالة"):r=="denied"?tx("Notifications off","الإشعارات مطفية"):tx("Couldn't turn on. Retry in Settings.","ما انفتحت. جرّب من الإعدادات."))};
 // tap on a notification: ?go=hunt&d=<deal>|price&k=<item key>|quiet|bank (+p = push id so we can tell it was opened)
 const parse=h=>{try{const u=new URL(h,location.href),go=u.searchParams.get("go");return go?{go,d:u.searchParams.get("d")||"",k:u.searchParams.get("k")||"",p:u.searchParams.get("p")||""}:null}catch(e){return null}};
 const go=l=>{if(l.p&&/^\d+$/.test(l.p))sb.rpc("push_clicked",{p_id:+l.p}).then(()=>{},()=>{});const t0=Date.now();
  (function w(){if(!(window.__spReady&&window._ACT&&window._pushDeal)){if(Date.now()-t0<9000)setTimeout(w,250);return}
   if(l.go=="quiet")window._ACT[0]();
   else if(l.go=="bank"){window._chk&&window._chk();setTimeout(()=>{const sh=document.getElementById("sheet");if(!sh||!sh.classList.contains("on"))window._toast&&window._toast(tx("No bank messages to check","ما فيه رسائل بنك للتأكيد"))},600)}
   else if(l.go=="hunt"){if(!window._pushDeal(l.d))window._toast&&window._toast(tx("Deal gone. More in Forsa.","الصفقة راحت. غيرها في فرصة."))}
   else if(l.go=="price"){const c=document.querySelector('.card[data-k="s"]');if(c&&!document.getElementById("cw").classList.contains("on")){const r=c.getBoundingClientRect();c.dispatchEvent(new MouseEvent("click",{bubbles:true,clientX:r.left+40,clientY:r.top+20}))}
    setTimeout(()=>{if(!window._openItemK(l.k))window._toast&&window._toast(tx("Item not found","ما لقينا الغرض"))},700)}})()};
 let first=null;try{first=parse(location.href);if(first){const u=new URL(location.href);["go","d","k","p"].forEach(x=>u.searchParams.delete(x));history.replaceState(null,"",u.pathname+u.search+u.hash)}}catch(e){}
 if(first)go(first);
 try{navigator.serviceWorker&&navigator.serviceWorker.addEventListener("message",e=>{const l=e.data&&e.data.push&&parse(e.data.url);if(l)go(l)})}catch(e){}
 return {ios,inst,supported,can,cur,kinds,save,enable,off,sync,lang,chipOk,chipNo,chipAsk}})();
window._pushAsk=()=>PUSH.chipAsk();window._pushNo=()=>PUSH.chipNo();
async function load(peek){
 const C=["expenses","income","debts","goals","prices","products","deals","settings","smsraw","smscheck"];
 const {rows,stale,gen:G0}=await WD.rows(C,{peek}); // v217: expenses + income come as a 12-month window (or back to the balance starting point); older rows on demand
 const by={};C.forEach(c=>by[c]=[]);rows.forEach(r=>by[r.coll].push(Object.assign({id:r.id},r.data||{})));
 const set=Object.fromEntries(by.settings.map(x=>[x.id,x]));
 let shared=[],community=[],cphotos=[];
 if(stale){try{const c=JSON.parse(localStorage.getItem("w-cache")||"null");if(c&&c.R){shared=c.R.shared||[];community=c.R.community||[];cphotos=c.R.cphotos||[]}}catch(e){}return {by,set,shared,community,cphotos}} // offline: keep what the last good load had
 try{const r=await sb.rpc("shared_deals");if(Array.isArray(r.data))shared=r.data.map(x=>Object.assign({id:x.id,shared:true},x.data||{}))}catch(e){}
 try{const r=await sb.rpc("community_prices");if(Array.isArray(r.data))community=r.data}catch(e){}
 // v188: official packshots for everyone (a new friend has no "products" rows of their own)
 try{const r=await sb.rpc("community_photos");if(Array.isArray(r.data))cphotos=r.data}catch(e){}
 const out={by,set,shared,community,cphotos};Object.defineProperty(out,"_g",{value:G0}); /* load number, not saved in the cache */ return out}
function model(R){
 const {by,set}=R,prof=set.profile||{},cards=set.cards||{},plan=(set.plan||{}).items||{};
 const items=ITEMS.map(i=>Object.assign({},i));(cards.added||[]).forEach(a=>{if(a&&a.k&&!items.some(i=>i.k==a.k))items.push({g:a.g||"Personal",k:a.k,s:String(a.s||a.n||"New"),custom:true})});
 Object.entries(cards.names||{}).forEach(([k,v])=>{const it=items.find(i=>i.k==k);if(it&&v&&v.s){it.s=String(v.s);it.custom=true}});
 const hidden=new Set(cards.hidden||[]);BY=Object.fromEntries(items.map(i=>[i.k,i]));
 const now=new Date(),today=ymd(now),mon=today.slice(0,7),payday=+prof.payday>=1&&+prof.payday<=31?+prof.payday:10,income=+prof.income||0;
 let next=new Date(now.getFullYear(),now.getMonth(),payday);if(next<=new Date(now.getFullYear(),now.getMonth(),now.getDate()))next=new Date(now.getFullYear(),now.getMonth()+1,payday);
 const prev=new Date(next.getFullYear(),next.getMonth()-1,payday),cycle=Math.round((next-prev)/864e5),toPay=Math.ceil((next-new Date(now.getFullYear(),now.getMonth(),now.getDate()))/864e5);
 const ex=by.expenses.map(x=>({id:x.id,date:String(x.date||""),amount:+x.amount||0,cat:String(x.cat||"flex"),note:String(x.note||""),createdAt:+x.createdAt||0})).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt);
 const inc=by.income.map(x=>({id:x.id,src:String(x.src||""),amount:+x.amount||0,date:String(x.date||""),type:String(x.type||""),note:String(x.note||""),createdAt:+x.createdAt||0}));
 const bs=set.balance,start=bs?{cash:+bs.cash||0,bank:+bs.bank||0,asOf:String(bs.asOf||"0000-00-00"),at:+bs.at||0}:null,after=x=>!start||x.date>start.asOf||(x.date==start.asOf&&x.createdAt>start.at);
 const balance=start?start.cash+start.bank+inc.filter(after).reduce((a,x)=>a+x.amount,0)-ex.filter(after).reduce((a,x)=>a+x.amount,0):null;
 const monthEx=ex.filter(x=>x.date.startsWith(mon)),spent={};monthEx.forEach(x=>spent[x.cat]=(spent[x.cat]||0)+x.amount);
 const todayEx=ex.filter(x=>x.date==today),todaySum=todayEx.reduce((a,x)=>a+x.amount,0);
 const days7=[...Array(7)].map((_,i)=>{const d=new Date(now);d.setDate(d.getDate()-6+i);const k=ymd(d);return ex.filter(x=>x.date==k).reduce((a,x)=>a+x.amount,0)});
 const last30=[...Array(30)].map((_,i)=>{const d=new Date(now);d.setDate(d.getDate()-30+i);return ymd(d)}),usual=ex.filter(x=>x.date>=last30[0]&&x.date<today&&LOG_CATS.slice(0,11).includes(x.cat)).reduce((a,x)=>a+x.amount,0)/30;
 const todayDaily=todayEx.filter(x=>LOG_CATS.slice(0,11).includes(x.cat)).reduce((a,x)=>a+x.amount,0);
 const planOf=k=>+((plan[k]||{}).plan)||0,vis=items.filter(i=>!hidden.has(i.k));
 // prices
 const hold=heldOf(set.review,by.prices);
 const prices=by.prices.filter(p=>!hold.ids.has(String(p.id))).map(p=>({lk:String(p.lk||""),item:norm(p.item),size:norm(p.size),store:norm(p.store).replace(/\s*\((shared|online)\)/i,m=>m),price:+p.price||0,date:String(p.date||""),createdAt:+p.createdAt||0})).filter(p=>p.item&&p.price>0).map(wtd);
 const groups=new Map();prices.forEach(p=>{const k=keyOf(p);if(!groups.has(k))groups.set(k,{k,item:p.item,size:p.size,recs:[]});groups.get(k).recs.push(p)});
 const photos={};(R.cphotos||[]).forEach(x=>{if(x&&x.key&&/^https:\/\//.test(x.url||""))photos[String(x.key)]=String(x.url)});by.products.forEach(x=>{if(x.key&&x.url)photos[String(x.key)]=String(x.url)});
 // 2026-11-29 (Beshr via Data): a bill line with no size gets a size guessed from its price (sizeGuess) + the photo pack's shelf price (ref, only to sanity-check his price, never shown)
 const phC={};Object.entries(photos).forEach(([k,u])=>{const c=canonK(k);if(c&&!phC[c])phC[c]=u});const phOf=k=>photos[k]||phC[canonK(k)]||"";
 const pinf={};by.products.forEach(x=>{if(x.key)pinf[String(x.key).toLowerCase()]={sg:norm(x.sizeGuess).slice(0,30),ref:+x.ref||0}});
 const G2=[...groups.values()].map(g=>{g.recs.sort((a,b)=>(b.date||"").localeCompare(a.date||"")||b.createdAt-a.createdAt);const st=new Map();g.recs.forEach(r=>{if(!st.has(r.store))st.set(r.store,r)});g.stores=[...st.values()].sort((a,b)=>a.price-b.price);g.best=g.stores[0];g.last=g.recs[0];g.photo=phOf(g.k)||(g.recs.map(r=>r.ok&&phOf(r.ok)).find(Boolean))||(g.recs.find(r=>r.lk&&phC[r.lk])||{lk:"-"}).lk.replace(/.*/,l=>phC[l]||"");g.grp=grpOf(g.recs.map(x=>x.store),g.item);const pi=pinf[g.k]||{};g.usz=norm((set.sizes||{})[g.k]).slice(0,30);g.sg=g.size||g.usz?"":pi.sg||"";const rf=pi.ref*(g.usz&&pi.sg?qRatio(g.usz,pi.sg):1);g.chk=rf>0&&(g.best.price<rf*.4||g.best.price>rf*2.5);
  const hist=g.recs.filter(r=>r.store==g.last.store).slice(0,8).reverse();g.hist=hist.map(r=>r.price);g.drop=hist.length>1&&hist.at(-1).price<hist.at(-2).price?{from:hist.at(-2).price,to:hist.at(-1).price}:null;return g}).sort((a,b)=>(b.last.date||"").localeCompare(a.last.date||""));
 const shopKeys=((set.shopping||{}).keys||[]).map(String),list=shopKeys.map(k=>G2.find(g=>g.k==k)).filter(Boolean);
 // deals
 const own=by.deals,seen=new Set(own.map(d=>d.id)),deals=own.concat(R.shared.filter(d=>!seen.has(d.id))).map(v=>({raw:v,id:v.id,title:String(v.title||"Listing"),name:clean(v.title),source:String(v.source||""),url:/^https:\/\//.test(v.url||"")?v.url:"",price:+v.price||0,market:+v.market||0,pct:+v.price>0&&+v.market>0?Math.max(0,Math.round((1-+v.price/+v.market)*100)):Math.round(+v.pct||0),city:String(v.city||""),offer:String(v.offer||""),code:String(v.code||""),ends:String(v.ends||""),status:String(/^(saved|hidden|dismissed)$/.test(v.status)?v.status:(R.set.forsa&&R.set.forsa.acted||{})[v.id]||v.status||""),foundAt:+v.foundAt||0,category:String(v.category||""),image:/^https:\/\//.test(v.image||"")?v.image:""})).filter(d=>d.status!="hidden"&&d.status!="dismissed").sort((a,b)=>(b.pct-a.pct)||(b.foundAt-a.foundAt));
 const hunt=set.hunt||{};
 const debts=by.debts.map(d=>({id:d.id,name:String(d.name||"Debt"),total:+d.total||0,paid:+d.paid||0})),goals=by.goals.map(g=>({id:g.id,name:String(g.name||"Goal"),target:+g.target||0,saved:+g.saved||0}));
 const mineK=new Set(G2.map(g=>(g.item+"|"+g.size).toLowerCase())),ob=new Map();
 (R.community||[]).forEach(c=>{const it=norm(c.item),st=norm(c.store),w=perKg(norm(c.size),+c.price||0),sz=w?w.size:norm(c.size),pr=w?w.price:+c.price||0;if(!it||!(pr>0)||/\((shared|online)\)/i.test(st))return;const k=(it+"|"+sz).toLowerCase();if(mineK.has(k))return;const o=ob.get(k);if(!o||pr<o.price)ob.set(k,{k,item:it,size:sz,store:st,price:pr,people:+c.people||1,date:String(c.last_date||"")})});
 const others=[...ob.values()].map(o=>Object.assign(o,{grp:grpOf([o.store],o.item)})).sort((a,b)=>a.item.localeCompare(b.item));
 const _raw={};by.expenses.concat(by.goals,by.income).forEach(x=>{if(x&&x.id)_raw[x.id]=Object.fromEntries(Object.entries(x).filter(([k])=>k!="id"&&k!="user_id"))});
 const fset=Object.assign({acted:{}},set.forsa||{});
 return {_R:R,phOf,held:hold.list,fset,today,smsQ:by.expenses.filter(x=>x.src=="sms"&&!x.aiDone),smsRaw:by.smsraw||[],smsChk:(by.smscheck||[]).filter(x=>!smsStmt(x.msg||"")),planRaw:plan,photos,others,prof,name:String(prof.name||"").split(" ")[0],income,payday,toPay,cycle,next,balance,start,ex,inc,monthEx,spent,todayEx,todaySum,todayDaily,usual,days7,items:vis,planOf,G2,list,shopKeys,shopQty:Object.assign({},(set.shopping||{}).qty||{}),deals,hunt,fixes:set.fixes||{},debts,goals,today,mon,community:R.community,_raw}}
// ---------- page pieces ----------
const sec=(h,b)=>`<div class="sec"><h4>${h}</h4>${b}</div>`;
const tiles=a=>`<div class="tiles">${a.map(([l,v,c])=>`<div class="tile"><small>${l}</small><b style="${c?"color:"+c:""}">${v}</b></div>`).join("")}</div>`;
const xrows=(a,lab)=>a.map(x=>html`<div class="r xr" data-xid="${x.id}" role="button"><span>${lab?html.raw(lab(x)):nm(x.cat)}${x.note?html` <small class="ds">${x.note}</small>`:""}</span><b>${html.raw(M(x.amount))}</b><span class="xpen" aria-label="${tx("Edit","تعديل")}">${html.raw(PH("pencil-simple"))}</span></div>`).join("");
const rows=(a)=>a.map(([n,v,c])=>`<div class="r"><span>${n}</span><b style="${c?"color:"+c:""}">${v}</b></div>`).join("");
const dig=(head,l2,l3)=>`<div class="bg dg" data-lv="0"><div class="r dh">${head}<span class="chev">›</span></div><div class="lv l2"><div class="pad">${l2}${l3?`<div class="more">${tx("More","المزيد")}</div>`:""}</div></div><div class="lv l3"><div>${l3||""}</div></div></div>`;
const r2=a=>a.map(([n,v,p,c])=>`<div class="r2"><span>${n}</span>${p!=null?`<span class="bar"><i style="width:${Math.min(1,p)*100}%;${c?"background:"+c:""}"></i></span>`:"<span></span>"}<b>${v}</b></div>`).join("");
const r3=a=>a.map(([n,v])=>`<div class="r3"><b>${n}</b><span>${v}</span></div>`).join("");
const hd=(n,v,c,img)=>`${img!=null?(img?`<img class="pimg" src="${esc(img)}" alt="" loading="lazy">`:`<span class="pimg">${PH("shopping-cart")}</span>`):""}<span class="nm">${n}</span><b style="${c?"color:"+c:""}">${v}</b>`;
const sinceD=d=>new Date(d+"T00:00:00").toLocaleDateString(AR?"ar-SA-u-nu-latn-ca-gregory":"en-GB",{day:"numeric",month:"short"});
const when=d=>{const t=ymd(new Date()),y=new Date();y.setDate(y.getDate()-1);return d==t?tx("Today","اليوم"):d==ymd(y)?tx("Yesterday","أمس"):d.slice(5).replace("-","/")};
// Bill reading: the "ai" Edge Function (Claude) reads a photo or PDF of a receipt
async function fileBlock(f,px){if(f.type=="application/pdf"){const b=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result));r.onerror=no;r.readAsDataURL(f)});return {type:"document",source:{type:"base64",media_type:"application/pdf",data:b.slice(b.indexOf(",")+1)}}}
 const im=await new Promise((ok,no)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=()=>{URL.revokeObjectURL(u);no({code:"image_rejected"})};i.src=u});
 const k=Math.min(1,Math.sqrt((px||1.6e6)/(im.naturalWidth*im.naturalHeight))),c=document.createElement("canvas");c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));c.getContext("2d").drawImage(im,0,0,c.width,c.height);const u=c.toDataURL("image/jpeg",.88);
 return {type:"image",source:{type:"base64",media_type:"image/jpeg",data:u.slice(u.indexOf(",")+1)}}}
// one JSON answer from the "ai" Edge Function (Claude)
async function aiJSON(prompt,tier,effort){const {data:{session}}=await sb.auth.getSession();if(!session)throw {code:"session_expired"};
 const res=await fetch(SB_URL+"/functions/v1/ai",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token,apikey:SB_KEY},body:JSON.stringify({messages:[{role:"user",content:prompt}],tier:tier||"quick",json:true,effort:effort})});
 const j=await res.json().catch(()=>({}));if(!res.ok||j.error)throw {code:(j.error&&j.error.code)||"upstream_error"};
 const t=(j.content||[]).filter(b=>b.type=="text").map(b=>b.text).join("").replace(/^[^{]*/,"").replace(/[^}]*$/,"");return JSON.parse(t||"{}")}
// AI reads bank messages (Beshr 2026-11-24: "autodetected by AI" like the old app): amount, shop and category, learning from his own past costs
let SHOPS=null;const shopsOf=async()=>{if(SHOPS)return SHOPS;try{const r=await sb.rpc("community_shops");SHOPS=Array.isArray(r.data)?r.data:[]}catch(e){SHOPS=[]}return SHOPS};
async function aiReadSms(list,ex){const cm=(await shopsOf()).slice(0,150).map(x=>`${x.shop} -> ${x.cat}, usually ${x.usual} SAR`).join("\n");const cats=LOG_CATS.filter(k=>BY[k]).map(k=>`${k} = ${(BY[k]||{}).s||k}`).join("\n"),seen={};
 ex.forEach(x=>{const n=norm(x.note).toLowerCase();if(n.length>2&&!seen[n]&&x.cat!="flex")seen[n]=x.cat});const hist=Object.entries(seen).slice(0,60).map(([n,c])=>`${n} -> ${c}`).join("\n");
 const o=await aiJSON(`These are bank SMS messages from Saudi Arabia (Arabic or English). For each one, read the payment.
Return ONLY JSON: {"items":[{"i":<index>,"skip":<true if it is not money he spent: money coming in, salary, refund, OTP, ad, a payment reminder, a new bill notice that does not say it was paid, a card or account statement notice, or no amount>,"amount":<number in SAR>,"shop":"<short shop name, as written>","cat":"<one key from the list>"}]}
Categories:
${cats}
His own past costs (shop -> category), follow these when the shop matches:
${hist||"none"}
Other shoppers' shops (shop -> category, usual price), use these when his own list has no match, and if an amount you read is far from the usual price, re-check the message:
${cm||"none"}
Use "flex" only if nothing fits.
Messages:
${list.map((t,i)=>`[${i}] ${String(t).slice(0,500)}`).join("\n\n")}`,"quick");
 return Array.isArray(o.items)?o.items:[]}
// v212 (Beshr 2026-11-29): one shared name per product for everyone. Server returns name/name_size (null = keep what was typed)
async function nameItems(list){const out=new Map();for(let i=0;i<list.length;i+=100){const {data,error}=await sb.rpc("name_items",{p_items:list.slice(i,i+100).map(x=>({item:x.item,size:x.size||""}))});if(error)throw error;(data||[]).forEach(r=>{if(r&&r.item!=null)out.set((norm(r.item)+"|"+norm(r.size)).toLowerCase(),r)})}return out}
const named=(x,mp)=>{const r=mp.get((norm(x.item)+"|"+norm(x.size)).toLowerCase());return r&&r.name?{item:norm(r.name).slice(0,80),size:r.name_size==null?norm(x.size):norm(r.name_size).slice(0,40),lk:String(r.lk||"").slice(0,200)}:null};
async function readBill(f){const {data:{session}}=await sb.auth.getSession();if(!session)throw {code:"session_expired"};
 const prompt=`This is a supermarket or shop receipt from Saudi Arabia (text may be Arabic, English or both). Read it and return ONLY JSON in this shape:
{"store": "shop name in English if possible", "date": "YYYY-MM-DD or empty", "total": number or null, "items": [{"item": "Brand + product in English, e.g. Almarai Fresh Yoghurt (translate Arabic names; no size here)", "size": "pack size like 2 L, 500 g, 12 pcs, or empty", "price": number}]}
Rules: price is the price of ONE unit in SAR (if the line shows quantity 3 and 15.00, price is 5.00). Leave out discounts, VAT lines, bags, totals and payment lines. If you cannot read a value, skip that item.`;
 const res=await fetch(SB_URL+"/functions/v1/ai",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token,apikey:SB_KEY},body:JSON.stringify({messages:[{role:"user",content:[await fileBlock(f),{type:"text",text:prompt}]}],tier:"default",json:true})});
 const j=await res.json().catch(()=>({}));if(!res.ok||j.error)throw {code:(j.error&&j.error.code)||"upstream_error"};
 const t=(j.content||[]).filter(b=>b.type=="text").map(b=>b.text).join("").replace(/^[^{]*/,"").replace(/[^}]*$/,"");const o=JSON.parse(t||"{}");
 return {store:norm(o.store).slice(0,60),date:/^\d{4}-\d{2}-\d{2}$/.test(o.date||"")?o.date:ymd(new Date()),total:parseFloat(o.total)||0,items:(Array.isArray(o.items)?o.items:[]).map(x=>({item:norm(x.item).slice(0,80),size:norm(x.size).slice(0,40),price:Math.round((parseFloat(x.price)||0)*100)/100})).filter(x=>x.item&&x.price>0)}}
// v218 (market review 7 Dec): "cheaper elsewhere" line for a bill, and the month-end statement check. The rules live in wlogic.js (tested).
// fresh prices only: the server gives, per product and store, the lowest price of the last 14 days with that row's own date (supabase/v218-recent-prices.sql). Missing function or any error = no rows = no line.
const recentPrices=async()=>{try{const r=await sb.rpc("community_prices_recent",{days:14});if(r.error||!Array.isArray(r.data))return [];return WL.recentRows(r.data,ymd(new Date()))}catch(e){return []}};
const cheapWho=n=>AR?(n==1?"غرض واحد":n==2?"غرضين":n<=10?`${n} أغراض`:`${n} غرض`):(n==1?"1 item":`${n} items`);
const cheapLine=c=>{const w=c.days<=7?tx("this week","هالأسبوع"):tx("in the last 2 weeks","بآخر أسبوعين");return AR?`${cheapWho(c.count)} أرخص في <bdi>${esc(c.store)}</bdi> ${w}: وفّر ${M2(c.save)}`:`${cheapWho(c.count)} cheaper at <bdi>${esc(c.store)}</bdi> ${w}: save ${M2(c.save)}`};
// the file is read in memory only (base64 to the ai function, quick tier); it is never saved
async function readStatement(f){if(f.size>12e6)throw {code:"too_big"};
 const o=await aiJSON([await fileBlock(f),{type:"text",text:`This is a bank account or card statement from Saudi Arabia (text may be Arabic, English or both). List every line where money LEFT the account: purchases, card payments, withdrawals, transfers out, bill payments, fees. Leave out money coming in (salary, refunds, deposits), balances, totals and opening or closing lines.
Return ONLY JSON: {"lines":[{"date":"YYYY-MM-DD","amount":<positive number in SAR>,"desc":"<short shop or description, as written>"}]}
If a date has no year, use the statement's year. If you cannot read a value, skip that line.`}],"quick");
 return WL.cleanLines(o.lines).slice(0,300)}
// Forsa "Added": grouped by category, then by product (e.g. Electronics → PS5 · 3), price range and the differences side by side (Beshr 2026-11-24)
const DCAT={cars:["Cars","سيارات"],electronics:["Electronics","إلكترونيات"],phones:["Phones","جوالات"],appliances:["Appliances","أجهزة منزلية"],food:["Food offers","عروض الأكل"],clothes:["Clothes","ملابس"],home:["Home","المنزل"],travel:["Travel","سفر"]};
const dCat=d=>{const c=String(d.category||"").toLowerCase();if(DCAT[c])return c;if(/iphone|samsung|galaxy|pixel|جوال|ايفون/i.test(d.title))return "phones";if(/ps5|ps4|playstation|xbox|switch|laptop|macbook|ipad|tv|airpods|camera|بلايستيشن|لابتوب/i.test(d.title))return "electronics";if(/camry|corolla|accord|sonata|elantra|tahoe|land cruiser|كامري|كورولا|سوناتا|النترا|لاندكروزر/i.test(d.title))return "cars";return c||"other"};
const dFam=d=>norm(String(d.name||d.title).replace(/\b(19|20)\d{2}\b|\d+\s?(gb|tb|g)\b|\b(new|used|like new|slim|disc|digital|pro|max|plus)\b/gi," ")).split(" ").slice(0,2).join(" ")||d.name;
const dTags=d=>{const t=d.title,o=[];const y=t.match(/\b(19|20)\d{2}\b/);if(y)o.push(y[0]);const g=t.match(/\d+\s?(GB|TB)\b/i);if(g)o.push(g[0].toUpperCase().replace(/\s/,""));
 if(/like new|كالجديد|شبه جديد/i.test(t))o.push(tx("Like new","كالجديد"));else if(/\bnew\b|جديد/i.test(t))o.push(tx("New","جديد"));else if(/used|مستعمل/i.test(t))o.push(tx("Used","مستعمل"));
 if(/slim/i.test(t))o.push("Slim");if(/digital/i.test(t))o.push("Digital");if(/disc|ديسك/i.test(t))o.push("Disc");if(d.city)o.push(esc(nmS(d.city)));return o.slice(0,4)};
// Added (Beshr 2026-11-24): small, not big blocks. Count + sliding category chips + one short row per product;
// tap a product -> sheet with all its liked offers, lowest to highest, Best value marked.
let AFAM={};
const famOf=list=>{const fams={};list.forEach(d=>{const f=dFam(d).toLowerCase();(fams[f]=fams[f]||[]).push(d)});return Object.values(fams).map(g=>g.sort((a,b)=>(a.price||9e9)-(b.price||9e9)))};
function famSheetHTML(g){const ps=g.map(d=>d.price).filter(Boolean),lo=Math.min(...ps),hi=Math.max(...ps),best=g.length>1?g.slice().sort((a,b)=>(b.pct-a.pct)||(a.price-b.price))[0]:null;
 return `<div class="afam">`+g.map(d=>`<a class="arow${d==best?" best":""}" href="${esc(dLink(d))}" target="_blank" rel="noopener">${d.image?`<img src="${esc(d.image)}" alt="" referrerpolicy="no-referrer">`:`<i class="aph">${PH("fire")}</i>`}<span class="ari"><b>${M(d.price)}${d.pct?` <small>▼${d.pct}%</small>`:""}</b><span class="atags">${dTags(d).map(t=>`<i>${t}</i>`).join("")}${d==best?`<i class="bt">${tx("Best value","أفضل قيمة")}</i>`:""}</span></span><span class="ago">${tx("Open","افتح")}</span></a>`).join("")+
  (ps.length>1&&hi>lo?`<div class="arng"><i style="inset-inline-start:0;width:100%"></i>${g.filter(d=>d.price).map(d=>`<u style="inset-inline-start:${(d.price-lo)/(hi-lo)*100}%"></u>`).join("")}</div><div class="arl"><span>${M(lo)}</span><span>${tx(`${M(hi-lo)} difference`,`فرق ${M(hi-lo)}`)}</span><span>${M(hi)}</span></div>`:"")+`</div>`}
// Beshr 2026-11-24 (later): keep it simple. By category only, one row per item: name, market price, current price. Tap = open the ad.
// Added rows (Beshr 2026-11-24, option 1): one thin line per deal (photo, name, price, % off); swipe left or right to delete, with Undo
// marquee (Beshr 2026-11-25): text too long for its box slides sideways and back so all of it can be read
window._mqOff=el=>{const sp=el.querySelector(":scope>.mq");if(sp){el.innerHTML=sp.innerHTML;el.classList.remove("mqw")}};
window._mq=el=>{window._mqOff(el);if(el.scrollWidth<=el.clientWidth+1)return;el.innerHTML=`<span class="mq">${el.innerHTML}</span>`;el.classList.add("mqw");const sp=el.firstChild,d=sp.scrollWidth-el.clientWidth;if(d<=1){window._mqOff(el);return}
 const rtl=getComputedStyle(el).direction=="rtl";sp.style.setProperty("--mx",(rtl?d:-d)+"px");sp.style.animationDuration=Math.max(5,3+d/25)+"s"};
// Added (Beshr 2026-11-25): iPhone Photos-style grid, 3 square tiles per row with price + % off on the photo; tap opens the ad, press and hold to delete (Undo)
function addedRows(list){return `<div class="agrid">${list.slice().sort(byScore).map(d=>`<div class="asw agt" data-did="${esc(d.id)}"><a class="agl" href="${esc(dLink(d))}" target="_blank" rel="noopener" draggable="false">${d.image?`<img src="${esc(d.image)}" alt="" draggable="false" referrerpolicy="no-referrer" onerror="this.remove()">`:""}<i class="agf">${PH("fire")}</i>${dWarn(d)?`<i class="agw" title="${esc(dWarn(d))}">${PH("warning")}</i>`:""}${d.pct?`<em class="agd">▼${d.pct}%</em>`:""}<span class="agb"><b class="agn" dir="auto">${esc(nmI(d.name))}</b><b class="agp">${d.price?M(d.price):""}</b></span></a></div>`).join("")}</div>`}
// Added (Beshr 2026-11-25): small chips All / Used / New, then category chips, then rows; no count in the header
function addedHTML(all,k){if(!all.length)return "";const nU=all.filter(d=>dKind(d)=="used").length,nN=all.length-nU;k=k||"all";const list=k=="all"?all:all.filter(d=>dKind(d)==k);
 const kc=[["all",tx("All","الكل"),all.length],["used",tx("Used","مستعمل"),nU],["new",tx("New","جديد"),nN]].map(([x,n,c])=>`<button data-ak="${x}" class="${x==k?"on":""}">${n} <i>${c}</i></button>`).join("");
 return `<div class="akw" data-kind="${k=="all"?"":k}">${list.length?addedCats(list,kc):`<div class="achips akind">${kc}</div><div class="empty">${k=="new"?tx("Your new items show here.","أغراضك الجديدة تطلع هنا."):tx("Your used deals show here.","صفقاتك المستعملة تطلع هنا.")}</div>`}</div>`}
function addedCats(list,kc){AFAM={};famOf(list).forEach(g=>AFAM[dFam(g[0]).toLowerCase()]=g);const cats={};list.forEach(d=>{const c=dCat(d);(cats[c]=cats[c]||[]).push(d)});
 const cl=Object.entries(cats).sort((a,b)=>b[1].length-a[1].length),cn=c=>DCAT[c]?tx(DCAT[c][0],DCAT[c][1]):(c=="other"?tx("Other","أخرى"):esc(c.charAt(0).toUpperCase()+c.slice(1)));
 return `<div class="achips akind">${kc||""}<span class="fwsep"></span>${cl.map(([c,ds])=>`<button data-acat="${esc(c)}">${cn(c)} <i>${ds.length}</i></button>`).join("")}</div><div class="arows">${addedRows(list)}</div><div class="ahint">${tx("Swipe a photo to remove","اسحب الصورة للحذف")}</div>`}
// Expenses ring for one month (mon = "YYYY-MM"); left = "left for living" (this month only)
const monName=mon=>{const [y,mm]=mon.split("-").map(Number);return new Date(y,mm-1,15).toLocaleDateString(AR?"ar-SA-u-nu-latn-ca-gregory":"en-GB",{month:"long",year:new Date().getFullYear()==y?undefined:"numeric"})};
const prevMon=mon=>{const [y,mm]=mon.split("-").map(Number),d=new Date(y,mm-2,15);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")};
function monCats(m,mon){const sp={};m.ex.filter(x=>x.date.startsWith(mon)).forEach(x=>sp[x.cat]=(sp[x.cat]||0)+x.amount);return Object.entries(sp).sort((a,b)=>b[1]-a[1])}
function ringFor(m,mon,left){const cur=mon==m.mon,cats=monCats(m,mon),tot=cats.reduce((a,x)=>a+x[1],0),[y,mm]=mon.split("-").map(Number),days=cur?new Date().getDate():new Date(y,mm,0).getDate(),
  first=m.ex.reduce((a,x)=>x.date<a?x.date:a,m.mon+"-99").slice(0,7),pm=prevMon(mon),hasPrev=pm>=first||(window._WD&&_WD.partial());
 const nav=`<div class="mnav"><button data-mnav="${pm}" ${hasPrev?"":"disabled"} aria-label="${tx("Earlier month","الشهر اللي قبل")}">${PH("caret-left")}<span>${hasPrev?monName(pm):""}</span></button><h4>${cur?tx("This month","هالشهر"):monName(mon)}</h4>${cur?`<span class="mnsp"></span>`:`<button data-mnav="${(()=>{const [a,b]=mon.split("-").map(Number),d=new Date(a,b,15);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")})()}" class="mnext"><span>${tx("Next","التالي")}</span>${PH("caret-right")}</button>`}</div>`;
 if(!tot)return nav+`<div class="empty">${tx("No expenses this month","ما فيه مصاريف هالشهر")}</div>`;
 const top=cats.slice(0,6),rest=cats.slice(6),seg=top.map(([k,v])=>({k,n:nm(k),v})).concat(rest.length?[{k:"_other",n:tx("Other","أخرى"),v:rest.reduce((a,x)=>a+x[1],0)}]:[]),R=78,L=2*Math.PI*R;let acc=0;
 const arcs=seg.map((x,i)=>{const len=x.v/tot*L,g=seg.length>1?Math.min(3,len/3):0,o=`<circle data-cat="${x.k}" data-mon="${mon}" r="${R}" cx="100" cy="100" fill="none" stroke="${DCOL[i]}" stroke-width="28" stroke-dasharray="${Math.max(.5,len-g)} ${L}" stroke-dashoffset="${-acc}" style="--l:${L}"/>`;acc+=len;return o}).join("");
 return nav+`<div class="dnut"><svg viewBox="0 0 200 200" width="210" height="210" style="transform:rotate(-90deg)">${arcs}</svg><div class="dctr"><small>${tx("Spent","صرفت")}</small><b>${M(tot)}</b><small>${tx(`${M(tot/days)}/day`,`${M(tot/days)}/يوم`)}</small></div></div>
  <div class="dleg">${seg.map((x,i)=>`<button data-cat="${x.k}" data-mon="${mon}"><i style="background:${DCOL[i]}"></i><span>${x.n}</span><b>${M(x.v)}</b><small>${Math.round(x.v/tot*100)}%</small></button>`).join("")}</div>
  ${cur&&left!=null?`<div class="dleft">${tx("Living left","باقي المعيشة")} <b style="color:${GR}">${M(left)}</b></div>`:""}`}
// Forsa: deal link (listing, or a web search for it), tabs by hunt word, one row per deal
const dLink=d=>/^https?:\/\//i.test(d.url||"")?d.url:"https://www.google.com/search?q="+encodeURIComponent(d.title); // v217: shared deal links must be http(s)
// Beshr 2026-11-24: two kinds of deals. Used = second-hand market (Haraj, OpenSooq...). New = authorized sellers (Extra, Jarir, Noon, Amazon...).
const USED_SRC=/haraj|حراج|opensooq|السوق المفتوح|dubizzle|olx|mstaml|مستعمل|marketplace|cmp-/i;
const dKind=d=>USED_SRC.test(d.source)||/\b(used|like new)\b|مستعمل|كالجديد|شبه جديد/i.test(d.title)?"used":"new";
const BAD=/damaged|broken|cracked|not working|for parts|scratch|مكسور|خربان|عطلان|معطل|شرخ|كسر|خدوش|قطع غيار/i;
// condition read from the ad text (used deals only)
const dCond=d=>{const t=d.title+" "+(d.raw&&d.raw.desc||"");if(BAD.test(t))return [tx("Damaged","فيه عيب"),1];if(dKind(d)=="new")return [tx("New","جديد"),0];
 if(/like new|كالجديد|شبه جديد|نظيف جدا/i.test(t))return [tx("Like new","كالجديد"),0];if(/\bnew\b|جديد|مختوم|sealed/i.test(t))return [tx("New","جديد"),0];return [tx("Used","مستعمل"),0]};
// verdict + confidence, like the old app (comps = similar ads checked)
// v203: a NEW-item deal is not "high" just because a market price exists: stored confidence only, else no label
// High confidence rules v1.2 (Data, Beshr OK 2026-11-27): "high" only when the hunter stored it AND re-checked the ad in the last 24 h AND it is not reserved/ended.
// No comps>=8 fallback any more. "low" only when stored as low; medium or missing = no label.
const dT=v=>typeof v=="number"?v:Date.parse(v||"")||0,dChk=r=>dT(r.checkedAt)||dT((r.proof||{}).checkedAt);
// Data 2026-11-28: used deals ⃁1,000+ priced far under market carry warn {en,ar} (scam check). It outranks the verdict and blocks High confidence.
const dWarn=d=>{const w=(d.raw||{}).warn;return w&&typeof w=="object"?String((AR?w.ar:w.en)||w.en||w.ar||""):""};
const wLine=d=>dWarn(d)?`<p class="dwarn">${PH("warning")}<span>${esc(dWarn(d))}</span></p>`:"";
const dConf=d=>{const r=d.raw||{},c=String(r.confidence||"");return c=="high"&&!dWarn(d)?((a=>a>=-3e5&&a<=864e5)(Date.now()-dChk(r))&&!r.reserved&&!r.ended?"high":""):c=="low"?"low":""};
// the "why" behind High confidence, from raw.proof (tap the badge)
const dWhy=d=>{const r=d.raw||{},P=r.proof||{},t=dChk(r),mn=Math.max(0,Math.round((Date.now()-t)/6e4)),hr=Math.round(mn/60),ago=mn<60?tx(`${mn} min ago`,mn<=1?"قبل دقيقة":mn==2?"قبل دقيقتين":mn<=10?`قبل ${mn} دقائق`:`قبل ${mn} دقيقة`):tx(`${hr} h ago`,hr==1?"قبل ساعة":hr==2?"قبل ساعتين":hr<=10?`قبل ${hr} ساعات`:`قبل ${hr} ساعة`),u=+P.usual||0;
 let L="",url="";const U=dKind(d)=="used";if(!U&&P.usualFrom=="history"&&u)L=tx(`Usual ${M(u)} · ${+P.historyDays||0} days`,`المعتاد ${M(u)} · ${+P.historyDays||0} يوم`);
 else if(!U&&P.usualFrom=="sellers"&&u){const sl=(P.sellers||[]).find(x=>+x.price==u)||(P.sellers||[])[0]||{};url=/^https:\/\//.test(sl.url||"")?sl.url:"";L=tx(`Lowest elsewhere: <bdi>${esc(sl.store||"")}</bdi> ${M(u)}`,`الأقل عند غيرهم: <bdi>${esc(sl.store||"")}</bdi> ${M(u)}`)}
 else if(U&&P.usualFrom=="market"&&+P.medianAd)L=tx(`${+P.similarAds||0} similar ads · mid price ${M(+P.medianAd)}`,`${+P.similarAds||0} إعلان مشابه · السعر الوسطي ${M(+P.medianAd)}`);
 if(!L)return "";return L+(t?` · ${tx("checked","آخر تحقق")} ${ago}`:"")+(url?` <a href="${esc(url)}" target="_blank" rel="noopener">${tx("Open","افتح")} ›</a>`:"")};
const dVerdict=d=>{const conf=dConf(d);
 if(!d.market||!d.price)return null;const bad=dCond(d)[1];
 const v=bad||d.pct<5?[tx("Poor deal","صفقة ضعيفة"),"#DC2626"]:d.pct>=20?[tx("Good deal","صفقة حلوة"),"#16A34A"]:[tx("Fair price","سعر معقول"),"#B45309"];
 return {t:v[0],c:v[1],conf:conf=="high"?tx("High confidence","ثقة عالية"):conf?tx("Low confidence","ثقة منخفضة"):""}};
// best first: good deals, then high confidence, then the biggest drop (Beshr 2026-11-24)
const PICK={hunt:2e5,added:1e5};
const dScore=d=>{const v=dVerdict(d);return (PICK[(d.raw||{}).pick]||0)+(v?(v.c=="#16A34A"?2:v.c=="#B45309"?1:0):.5)*1000+(v&&v.conf==tx("High confidence","ثقة عالية")?500:0)+(d.pct||0)};
const byScore=(a,b)=>dScore(b)-dScore(a);
// Top pick (Beshr 2026-11-25): ONE fixed, very-high-confidence flip on the home Forsa card.
// Seller signal words (urgent, leaving the country, unwanted gift, sealed) raise a deal; damaged, too-good-to-be-true (>75% off), offers and thin checks drop it.
const HOT=[[/urgent|asap|quick sale|must go|need cash|عاجل|مستعجل|ضروري|بيع سريع/i,"Urgent sale","بيع مستعجل"],[/travel|leaving|moving|relocat|final exit|مسافر|سفر|مغادر|خروج نهائي|نقل/i,"Seller leaving","البائع مسافر"],[/\bgift|هدية|اهداء|إهداء/i,"Unwanted gift","جاته هدية"],[/sealed|unopened|in box|brand new|never used|مختوم|بكرتونه|بكرتونته|لم يستخدم|ما استخدم/i,"Sealed","مختوم"]];
const dHot=d=>{const t=d.title+" "+((d.raw||{}).desc||"");const h=HOT.find(([re])=>re.test(t));return h?tx(h[1],h[2]):""};
const dTop=d=>{if(dWarn(d)||!d.price||!d.market||d.offer||dCond(d)[1]||d.pct<20||d.pct>75)return -1;const v=dVerdict(d),hi=v&&v.conf==tx("High confidence","ثقة عالية"),c=+(d.raw||{}).comps||0;
 if(dKind(d)=="used"&&!hi&&c<3)return -1;return d.pct*2+(hi?40:0)+(dHot(d)?40:0)+Math.min(30,(d.market-d.price)/50)};
const topPick=list=>{let best=null,bs=-1;list.forEach(d=>{if(d.status=="hidden")return;const v=dTop(d);if(v>bs){bs=v;best=d}});return best};
const vChip=d=>{const v=dVerdict(d),w=v&&dConf(d)=="high"?dWhy(d):"";return v?`<span class="vchip${w?" vwy":""}" style="--v:${v.c}"${w?` role="button" data-why="${esc(w)}"`:""}>${v.t}${v.conf?`<small> · ${v.conf}${w?" ⓘ":""}</small>`:""}</span>`:""};
// tap "Fix size" on a product page: swap the line for a small size box
document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-psz]");if(!b)return;ev.stopPropagation();const row=b.parentElement,k=b.dataset.psz;
 row.innerHTML=`<input class="pszi" maxlength="30" dir="auto" placeholder="${tx("e.g. 500 g","مثلاً 500 غ")}" aria-label="${tx("Size","الحجم")}"><button class="pszb on">${tx("Save","حفظ")}</button>`;const i=row.querySelector("input");i.focus();
 const go=()=>window._setSize&&window._setSize(k,i.value);row.querySelector("button").onclick=e=>{e.stopPropagation();go()};i.onkeydown=e=>{if(e.key=="Enter")go()}},true);
// tap a High confidence badge: show/hide its why line right under it (does not open the deal)
document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest(".vwy[data-why]");if(!b||ev.target.closest("a"))return;ev.stopPropagation();ev.preventDefault();const n=b.nextElementSibling;if(n&&n.classList.contains("vwhy")){n.remove();return}b.insertAdjacentHTML("afterend",`<span class="vwhy">${b.dataset.why}</span>`)},true);
const FKN=()=>({used:tx("Used · market","مستعمل · السوق"),new:tx("New · authorized sellers","جديد · وكلاء معتمدين")});
// Beshr 2026-11-25: fewer Forsa deals, only sure ones: high confidence, 15%+ below market, no damage; at most 12 (top 5 by score if none pass)
const dSure=d=>{const r=d.raw||{};return d.market>0&&d.price>0&&d.pct>=15&&dConf(d)=="high"&&!dCond(d)[1]&&!(r.ended)&&!(r.reserved)};
const bestDeal=m=>{const L0=m.deals.filter(d=>d.status!="saved"&&d.status!="hidden"&&!dWarn(d)),LS=L0.filter(dSure),L=LS.length?LS:L0;return topPick(L)||L.sort(byScore)[0]};
// hunt words: Arabic letters made plain (أ→ا, ة→ه, ى→ي, no tashkeel) and AR↔EN pairs
const hN=v=>String(v||"").toLowerCase().replace(/[\u064B-\u065F\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/\s+/g," ").trim();
const HP=[["ايفون","iphone"],["ايباد","ipad"],["ماك بوك","macbook"],["ايربودز","airpods"],["ساعه ابل","apple watch"],["سامسونج","samsung"],["جالكسي","galaxy"],["شاومي","xiaomi"],["هواوي","huawei"],["بلايستيشن","playstation"],["سوني","sony"],["اكس بوكس","xbox"],["نينتندو","nintendo"],["سويتش","switch"],["دايسون","dyson"],["لابتوب","laptop"],["شاشه","tv"],["كاميرا","camera"],["درون","drone"],["كامري","camry"],["كورولا","corolla"],["النترا","elantra"],["اكسنت","accent"],["سوناتا","sonata"],["لاندكروزر","land cruiser"],["تاهو","tahoe"],["يوكن","yukon"],["هايلكس","hilux"],["باترول","patrol"],["كنب","sofa"],["ثلاجه","fridge"],["غساله","washing machine"],["مكيف","air conditioner"],["دراجه","bike"]];
const hAlts=t=>{const n=hN(norm(t)),pad=" "+n+" ";let o=pad;HP.forEach(([a,e])=>{if(o.includes(" "+a+" "))o=o.split(" "+a+" ").join(" "+e+" ");else if(o.includes(" "+e+" "))o=o.split(" "+e+" ").join(" "+a+" ")});o=o.trim();return o&&o!=n?[n,o]:[n]};
function fTabs(m,k){const all=m.deals.filter(d=>d.status!="saved"&&(!k||dKind(d)==k)).sort(byScore),sure=all.filter(dSure),und=sure.concat(all.filter(x=>!sure.includes(x))).slice(0,Math.min(12,Math.max(5,sure.length)))/* Quality 2026-11-27: High confidence is a badge, not a filter: sure deals first, never only them */,T=[{n:tx("All","الكل"),list:und}];
 // v191 (Beshr: "my new hunt used to show its deals at the top"): since v171 a hunt only matched the top 12 deals of All, so most hunts showed nothing.
 // Now each hunt searches every deal (sure ones first), newest hunt first, and shows even before its first results arrive
 // v192: an Arabic hunt also matches English deals and the reverse (ايفون = iphone), same word pairs as the hunter (thrift-flip lib/terms.js)
 (m.hunt.terms||[]).slice().reverse().slice(0,12).forEach(t=>{const alts=hAlts(t).map(a=>a.split(" ").filter(x=>x.length>1)).filter(w=>w.length);if(!alts.length)return;const tn=hN(t);
  const l=all.filter(d=>{const h=hN(d.title+" "+d.category);return (d.raw&&d.raw.match&&hN(d.raw.match)==tn)||alts.some(w=>w.every(x=>h.includes(x)))}),ls=l.filter(dSure);T.push({n:esc(clean(t)),t,list:(ls.length?ls:l).slice(0,12)})});return T}
const dealRow=(d,kept)=>`<div class="drow" data-did="${esc(d.id)}">`+dig(hd(`<span>${esc(nmI(d.name))}</span><small class="ds">${d.price?M(d.price):""}${d.market?` <s>${M(d.market)}</s>`:""}${d.pct?` · ▼${d.pct}%`:""}</small>`,`<a class="fopen" href="${esc(dLink(d))}" target="_blank" rel="noopener">${tx("Open","افتح")}</a>`,"",d.image),
 r2([d.market?[tx("Usual price","السعر المعتاد"),`<s style="color:${G}">${M(d.market)}</s>`,null]:null,d.pct?[tx("Below market","أقل من السوق"),d.pct+"%",d.pct/100,AMB]:null,d.offer?[esc(d.offer),"",null]:null,[tx("Where","وين"),esc([nmS(d.source),nmS(d.city)].filter(Boolean).join(" · ")),null]].filter(Boolean)),
 r3([[tx("Full title","العنوان كامل"),esc(d.title)]].concat(d.code?[[tx("Code","الكود"),esc(d.code)]]:[]).concat(d.ends?[[tx("Ends","ينتهي"),esc(d.ends)]]:[])))+`</div>`;
// Supermarket-style subcategories (same word lists as the full app; Claude's answers saved on this phone are reused)
const SUBC=[["dairy","Dairy & eggs","ألبان وبيض",/milk|laban|yog|cheese|butter|cream|egg|labneh|ghee|kiri|حليب|لبن|زبادي|روب|جبن|زبد|قشط|بيض|لبنة|سمن/i],
 ["meat","Meat & fish","لحوم وأسماك",/meat|beef|lamb|mutton|chicken|poultry|fish|tuna|shrimp|salmon|sausage|burger|mince|kebab|لحم|غنم|بقر|دجاج|فراخ|سمك|تونة|روبيان|جمبري|سلمون|نقانق|برجر|مفروم/i],
 ["bakery","Bakery","مخبوزات",/bread|bun|toast|samoon|croissant|tortilla|pita|khubz|cake|muffin|خبز|صامولي|توست|كرواسون|تورتيلا|كيك|مافن|عيش/i],
 ["produce","Fruit & veg","خضار وفواكه",/apple|banana|orange|tomato|potato|onion|cucumber|lettuce|carrot|lemon|grape|mango|\bdates?\b|berry|melon|pepper|garlic|veg|fruit|herb|parsley|mint|peas|تفاح|موز|برتقال|طماطم|بطاطس|بصل|خيار|خس|جزر|ليمون|عنب|مانجو|تمر|بطيخ|فلفل|ثوم|خضار|فواكه|بقدونس|نعناع|بازلاء/i],
 ["frozen","Frozen","مجمّدات",/frozen|nugget|fries|مجمد|ناجتس/i],
 ["care","Personal care","العناية الشخصية",/shampoo|conditioner|toothpaste|toothbrush|colgate|deodorant|soap|lotion|razor|shave|perfume|sanitizer|cotton|شامبو|بلسم|معجون|فرشاة|مزيل|صابون|لوشن|شفرة|حلاقة|عطر|معقم|قطن/i],
 ["pantry","Rice & pantry","رز ومؤونة",/rice|pasta|spaghetti|macaroni|noodle|flour|sugar|salt|oil|spice|sauce|dressing|ketchup|mayo|bean|lentil|chickpea|\bcan\b|canned|honey|jam|cereal|oat|corn|vinegar|paste|hazelnut|nutella|رز|أرز|مكرونة|معكرونة|شعيرية|طحين|دقيق|سكر|ملح|زيت|بهار|صلصة|كاتشب|مايونيز|فول|عدس|حمص|علب|عسل|مربى|شوفان/i],
 ["drinks","Drinks","مشروبات",/water|juice|soda|cola|pepsi|7up|sprite|coffee|tea|nescafe|drink|energy|ماء|مياه|عصير|غازي|بيبسي|كولا|قهوة|شاي|نسكافيه|مشروب/i],
 ["snacks","Snacks & sweets","سناكات وحلويات",/chip|crisp|chocolate|biscuit|cookie|candy|sweet|wafer|\bnuts?\b|popcorn|ice cream|snack|شيبس|شوكولات|بسكويت|حلاو|حلوى|مكسرات|فشار|آيس|ايسكريم|سناك/i],
 ["clean","Cleaning & laundry","تنظيف وغسيل",/detergent|tide|ariel|persil|clorox|bleach|dish|fairy|cleaner|tissue|napkin|kleenex|foil|wrap|trash|garbage|\bbags?\b|sponge|softener|downy|منظف|تايد|آريال|كلوركس|مبيض|صحون|مناديل|كلينكس|قصدير|أكياس|اسفنج|منعم|داوني/i],
 ["baby","Baby","الأطفال",/diaper|pampers|huggies|formula|wipes|baby|حفاض|بامبرز|حليب أطفال|مناديل مبللة|أطفال|رضع/i]];
// v189 (QA row 20): Arabic display names. Only exact generic item names, shop names and places; brand and model names stay as written (Quality)
const IAR={apple:"تفاح",banana:"موز",cucumber:"خيار",onion:"بصل",tomato:"طماطم",potato:"بطاطس",carrot:"جزر",lemon:"ليمون",lettuce:"خس",garlic:"ثوم",grapes:"عنب",mango:"مانجو",dates:"تمر","frozen peas":"بازلاء مجمدة","frozen fries":"بطاطس مقلية مجمدة",sugar:"سكر",flour:"طحين",salt:"ملح",lentils:"عدس",pasta:"مكرونة",rice:"رز","basmati rice":"رز بسمتي","olive oil":"زيت زيتون","lamb chops":"ريش غنم","minced beef":"لحم بقري مفروم","chicken breast":"صدر دجاج","salmon fillet":"فيليه سلمون",shrimp:"روبيان","turkey slices":"شرائح ديك رومي",eggs:"بيض",croissant:"كرواسون",samoli:"صامولي","tortilla wraps":"خبز تورتيلا","orange juice":"عصير برتقال",water:"ماء","water 330ml":"ماء 330 مل","baby wipes":"مناديل أطفال مبللة","ice cream vanilla":"آيس كريم فانيلا"};
const SAR={panda:"بنده","hyper panda":"هايبر بنده",danube:"الدانوب",othaim:"العثيم",tamimi:"التميمي","tamimi markets":"أسواق التميمي",carrefour:"كارفور",lulu:"لولو",bindawood:"بن داود",nesto:"نستو",farm:"المزرعة","al raya":"الراية",nahdi:"النهدي","al dawaa":"الدواء",noon:"نون",almanea:"المنيع",extra:"إكسترا",jarir:"جرير",amazon:"أمازون","amazon.sa":"أمازون",haraj:"حراج",opensooq:"السوق المفتوح",ikea:"ايكيا",jeddah:"جدة",riyadh:"الرياض",dammam:"الدمام",makkah:"مكة",mecca:"مكة",madinah:"المدينة",khobar:"الخبر",barns:"بارنز","al baik":"البيك",albaik:"البيك",starbucks:"ستاربكس","dr. cafe":"د. كيف",kudu:"كودو","hardee's":"هارديز","mcdonald's":"ماكدونالدز"};
const nmI=t=>{t=String(t||"");if(!AR)return t;const k=t.trim().toLowerCase();return IAR[k]||t.replace(/\b(\d+)\s*(?:inch|in)\b/gi,"$1 بوصة").replace(/\bvacuum( cleaner)?\b/gi,"مكنسة").replace(/\bTV\b/g,"تلفزيون").replace(/^(.*\S)\s+(تلفزيون|مكنسة)$/,"$2 $1")}; // Arabic reads noun first: "تلفزيون Samsung 55 بوصة", "مكنسة Dyson V15"
const nmS=t=>{t=String(t||"");if(!AR)return t;const sh=/\s*\((shared|online)\)\s*$/i.exec(t),b=sh?t.slice(0,sh.index):t,n=SAR[b.trim().toLowerCase()]||b;return sh?n+(sh[1].toLowerCase()=="shared"?" (مشترك)":" (أونلاين)"):n};
// v186: Arabic search finds English item names and back (QA 2026-11-25)
const SYN=[["yoghurt","زبادي"],["yogurt","زبادي"],["milk","حليب"],["laban","لبن"],["yog","زبادي"],["cheese","جبن"],["butter","زبد"],["egg","بيض"],["labneh","لبنة"],["cream","قشط"],["chicken","دجاج"],["meat","لحم"],["beef","لحم"],["lamb","لحم"],["mince","لحم"],["mince","مفروم"],["pampers","حفاض"],["pampers","بامبرز"],["tv","تلفزيون"],["tv","تلفاز"],["inch","تلفزيون"],["inch","تلفاز"],["inch","شاشة"],["beef","بقر"],["lamb","غنم"],["fish","سمك"],["tuna","تونة"],["shrimp","روبيان"],["bread","خبز"],["toast","توست"],["rice","رز"],["rice","أرز"],["pasta","مكرونة"],["pasta","معكرونة"],["sugar","سكر"],["salt","ملح"],["oil","زيت"],["flour","طحين"],["flour","دقيق"],["honey","عسل"],["water","ماء"],["water","مياه"],["juice","عصير"],["coffee","قهوة"],["nescafe","نسكافيه"],["tea","شاي"],["apple","تفاح"],["banana","موز"],["orange","برتقال"],["tomato","طماطم"],["potato","بطاطس"],["onion","بصل"],["cucumber","خيار"],["lemon","ليمون"],["date","تمر"],["chips","شيبس"],["chocolate","شوكولات"],["biscuit","بسكويت"],["detergent","منظف"],["tissue","مناديل"],["dish","صحون"],["diaper","حفاض"],["shampoo","شامبو"],["soap","صابون"],["toothpaste","معجون"]];
const sTerms=v=>{const t=new Set([v]);SYN.forEach(([e,a])=>{if(v.includes(a)||(v.length>1&&a.startsWith(v)))t.add(e);if(v.length>2&&(e.startsWith(v)||v.startsWith(e)))t.add(a)});return[...t]};
const SUB_ORDER=["produce","dairy","bakery","meat","frozen","pantry","snacks","drinks","clean","care","baby","gmisc"];
let AICAT={};try{AICAT=JSON.parse(localStorage.getItem("w-pcat")||"{}")||{}}catch(e){}
const subOf=n=>{const ai=AICAT[String(n).toLowerCase()];if(ai&&SUBC.some(c=>c[0]==ai))return ai;if(/baby|diaper|pampers|huggies|حفاض|أطفال/i.test(n))return "baby";for(const c of SUBC)if(c[3].test(n))return c[0];return "gmisc"};
function subsOf(gk,list){if(gk!="groc")return list.length?[{k:"all",n:grpName(gk),list}]:[];const by={};list.forEach(x=>{const k=subOf(x.item);(by[k]=by[k]||[]).push(x)});
 return SUB_ORDER.filter(k=>by[k]).map(k=>{const c=SUBC.find(z=>z[0]==k);return {k,n:c?tx(c[1],c[2]):tx("Other groceries","بقالة أخرى"),list:by[k]}})}
// Store categories: my items and other shoppers' items per group, each with lowest and highest known price
const p2=v=>v.toFixed(v%1?2:0),GIC={groc:"basket",cafe:"coffee",food:"fork-knife",elec:"device-mobile",home:"couch",other:"package"};
// v190: unique items per group (an item added from other shoppers shows on both tabs)
const nU=c=>new Set(c.mine.concat(c.oth).map(x=>x.k)).size;
function catsOf(m){if(m._cats)return m._cats;const cb=new Map();(m.community||[]).forEach(c=>{const w=perKg(norm(c.size),+c.price||0),k=(norm(c.item)+"|"+(w?w.size:norm(c.size))).toLowerCase(),pr=w?w.price:+c.price;if(!norm(c.item))return;if(!k||!(pr>0))return;if(!cb.has(k))cb.set(k,[]);cb.get(k).push({store:norm(c.store).replace(/\s*\((shared|online)\)/i,""),price:pr})});
 // v188 (QA): compare prices only for the same item AND size, never 600g against no size
 const rg=(item,size,own)=>{const seen=new Set(),a=own.concat(cb.get((item+"|"+(size||"")).toLowerCase())||[]).filter(x=>x.price>0).sort((x,y)=>x.price-y.price).filter(x=>{const k=x.store.toLowerCase()+"|"+x.price;if(seen.has(k))return false;seen.add(k);return true});return {lo:a[0],hi:a.at(-1),all:a}};
 const mine=m.G2.map(g=>Object.assign({t:"m",k:g.k,item:g.item,size:g.size,usz:g.usz,sg:g.sg,chk:g.chk,photo:g.photo,grp:g.grp,g},rg(g.item,g.size,g.stores.map(r=>({store:r.store.replace(/\s*\((shared|online)\)/i,""),price:r.price,date:r.date}))))),
  AO=window._addedO||new Set(),oth=m.others.map(o=>Object.assign({t:"o",k:o.k,item:o.item,size:o.size,photo:m.phOf(o.k),grp:o.grp,o},rg(o.item,o.size,[{store:o.store,price:o.price}])))
   // v190 (QA double tap): an item just added from Other shoppers stays in its place there, as a − 1 + stepper
   .concat(mine.filter(x=>AO.has(x.k))).sort((a,b)=>a.item.localeCompare(b.item));
 return m._cats=PG.map(([k])=>({k,mine:mine.filter(x=>x.grp==k),oth:oth.filter(x=>x.grp==k)})).filter(c=>nU(c))}
// Beshr 2026-11-25: everyday spending at a glance: today vs yesterday vs usual, then this week vs last week day by day
function cmpSec(m){const EV=LOG_CATS.slice(0,11),day=n=>{const d=new Date();d.setDate(d.getDate()-n);return ymd(d)},sumD=k=>m.ex.filter(x=>x.date==k&&EV.includes(x.cat)).reduce((a,x)=>a+x.amount,0);
 const t=sumD(day(0)),y=sumD(day(1)),wk=[...Array(7)].map((_,i)=>sumD(day(6-i))),lw=[...Array(7)].map((_,i)=>sumD(day(13-i))),avg=wk.slice(0,6).reduce((a,b)=>a+b,0)/6,W1=wk.reduce((a,b)=>a+b,0),W0=lw.reduce((a,b)=>a+b,0);
 if(!W1&&!W0)return "";const mx=Math.max(1,t,y,avg),bar=(l,v,c)=>`<div class="cmr"><span>${l}</span><span class="bar"><i style="width:${v/mx*100}%;background:${c}"></i></span><b>${M(v)}</b></div>`;
 const MX=Math.max(1,...wk,...lw),dn=n=>new Date(Date.now()-n*864e5).toLocaleDateString(AR?"ar-SA-u-nu-latn":"en-GB",{weekday:"narrow"}),ch=W0?Math.round((W1-W0)/W0*100):null;
 return `<div class="sec cmp"><h4>${tx("Everyday spending","المصروف اليومي")}</h4>${bar(tx("Today","اليوم"),t,NAVY)}${bar(tx("Yesterday","أمس"),y,"#5B82B0")}${bar(tx("Usual day","يومك المعتاد"),avg,"#CBD5E1")}</div>`}
// ---------- tab top tip + stage chart (Beshr 2026-11-25: mix of video 3 + 3b; plan: analysis/small-data-charts.md) ----------
function mixSec(m,tab,dPlan){
 const LC=LOG_CATS.slice(0,11),ex=m.ex.filter(x=>LC.includes(x.cat)),byDay={};ex.forEach(x=>byDay[x.date]=(byDay[x.date]||0)+x.amount);
 const first=m.ex.length?m.ex[m.ex.length-1].date:null,age=first?Math.round((new Date(m.today)-new Date(first))/864e5)+1:0;
 const st=!m.ex.length?0:age<3?1:age<14?2:age<30?3:4,dayK=n=>{const d=new Date(m.today);d.setDate(d.getDate()-n);return ymd(d)};
 const perDay=Math.round((dPlan||0)/Math.max(1,m.cycle)),spD=[...Array(30)].map((_,i)=>byDay[dayK(29-i)]||0),on=spD.filter(v=>v>0).sort((a,b)=>a-b),usual=on.length?on[on.length>>1]:0;
 const bar=(f,over)=>`<div class="mbar"><i style="width:${Math.round(cl(f)*100)}%"></i>${over?`<b style="width:${Math.round(cl(over)*100)}%"></b>`:""}</div>`,unl=t=>t?`<p class="munl">${PH("calendar-blank")}${t}</p>`:"";
 const spendDay=m=>{const left=m.items.filter(i=>i.g=="Must pay"||i.g=="Saving").reduce((a,i)=>a+Math.max(0,m.planOf(i.k)-(m.spent[i.k]||0)),0);return Math.max(0,Math.round((m.balance-left)/Math.max(1,m.toPay)))};
 const U=[tx("First bank message adds itself","أول رسالة بنك تنضاف لحالها"),n=>tx(`Usual day shows in ${n} days`,`يطلع يومك المعتاد بعد ${n} أيام`),n=>tx(`Payday forecast shows in ${n} days`,`توقع الراتب يطلع بعد ${n} يوم`),tx("Month vs plan after 30 days","الشهر مقابل الخطة بعد 30 يوم"),tx("Next month: vs last month","الشهر الجاي: مقارنة بالسابق")];
 let ch="",u="",tips=[];
 if(tab=="e"){
  if(st==0&&!perDay){ch=`<small>${tx("No plan yet","ما فيه خطة للحين")}</small><b>${tx("Set plan in Wallet","حدد الخطة في المحفظة")}</b>`;u=U[0]}
  else if(st==0){ch=`<small>${tx("Plan","الخطة")}</small><b>${M(perDay)} <span>${tx("/day · payday in ","/يوم · الراتب بعد ")+dys(m.toPay)}</span></b>${bar(1)}`;u=U[0]}
  else if(st==1){const t=byDay[m.today]||0;ch=`<small>${tx("Left today","باقي اليوم")}</small><b>${M(Math.max(0,perDay-t))} <span>${tx("of","من")} ${M(perDay)}</span></b>${bar(perDay?(perDay-t)/perDay:0)}`;u=U[1](3-age)}
  else if(st==2){const d7=spD.slice(-7),mx=Math.max(...d7,1);ch=`<small>${tx("Last 7 days","آخر 7 أيام")}</small><div class="mdots">${d7.map(v=>`<i style="--s:${v?Math.round(10+24*v/mx):8}px"${v?"":' class="e"'}></i>`).join("")}</div><b>${tx("Today","اليوم")} ${M(byDay[m.today]||0)} <span>· ${tx("usual","المعتاد")} ${M(usual)}</span></b>`;u=age<7?"":U[3]}
  else if(st==3){const d14=spD.slice(-14),mx=Math.max(...d14,1),lo=on[Math.floor(on.length*.25)]||0,hi=on[Math.floor(on.length*.75)]||0;ch=`<small>${tx("Last 14 days","آخر 14 يوم")}</small><div class="mb14">${d14.map(v=>`<i style="height:${Math.max(2,Math.round(v/mx*100))}%"></i>`).join("")}<span class="mband" style="bottom:${Math.round(lo/mx*100)}%;height:${Math.max(4,Math.round((hi-lo)/mx*100))}%"></span></div><small>${tx("Shaded = usual day","المظلل = المعتاد")}</small>`;u=U[3]}
  else{const sp=Object.entries(m.spent).filter(([k,v])=>v>0&&LC.includes(k)).sort((a,b)=>b[1]-a[1]),tot=sp.reduce((a,x)=>a+x[1],0),mx=sp.length?sp[0][1]:1,dom=new Date(m.today).getDate();
   ch=`<small>${tx("Month vs plan","الشهر مقابل الخطة")}</small><div class="mbar mpl"><span class="mtick" style="inset-inline-start:${Math.round(cl(dom/30)*100)}%"></span><i style="width:${Math.round(cl(dPlan?tot/dPlan:0)*100)}%"></i>${dPlan&&tot>dPlan?`<b style="width:${Math.round((tot-dPlan)/tot*100)}%"></b>`:""}</div><small>${M(tot)} ${tx("of","من")} ${M(dPlan||0)}</small>
   <div class="mtop">${sp.slice(0,4).map(([k,v])=>{const p=m.planOf(k),ov=p&&v>p;return `<div><span>${nm(k)}</span><p><i style="width:${Math.round(v/mx*100)}%"${ov?' class="r"':""}></i></p><b${ov?' class="r"':""}>${M(v)}</b></div>`}).join("")}</div>${sp.length>4?`<small>${tx(`+${sp.length-4} more`,`+${sp.length-4} أخرى`)}</small>`:""}`;u=U[4]}
  const big=Object.entries(m.spent).filter(([k,v])=>LC.includes(k)&&m.monthEx.filter(x=>x.cat==k).length>=3).sort((a,b)=>b[1]-a[1])[0];
   {const tw=spD.slice(-7).reduce((a,v)=>a+v,0),lw=spD.slice(-14,-7).reduce((a,v)=>a+v,0),r=lw?(tw-lw)/lw:0;var wk=age>=14&&lw>=100&&r>=-.9&&r<=2&&Math.round(r*100)?tx(`This week ${r<0?"▼":"▲"}${Math.abs(Math.round(r*100))}% vs last`,`هالأسبوع ${r<0?"أقل":"أكثر"} ${Math.abs(Math.round(r*100))}% عن السابق`):""}
  tips=st==0?[tx("No expenses yet. Tap +.","ما فيه مصاريف للحين. اضغط +")]:st<2?[tx("Tap an expense to edit","اضغط مصروف للتعديل"),tx("Tap + to add another","اضغط + لمصروف ثاني")]
   :[wk,st!=2&&usual?tx(`Today ${M(byDay[m.today]||0)} · usual ${M(usual)}`,`اليوم ${M(byDay[m.today]||0)} · المعتاد ${M(usual)}`):"",big&&st!=4?tx(`${nm(big[0])}: biggest expense`,`${nm(big[0])} أكبر مصروف`):"",tx("Tap an expense to edit","اضغط مصروف للتعديل")]}
 else{
  if(m.balance==null)return "";const due=m.items.filter(i=>i.g=="Must pay").reduce((a,i)=>a+Math.max(0,m.planOf(i.k)-(m.spent[i.k]||0)),0),b=m.balance,day=spendDay(m),avg=spD.slice(-14).reduce((a,v)=>a+v,0)/14,spare=Math.round((b-due-avg*m.toPay)/50)*50;
  if(st<3||age<7){ch=`<small>${tx("Yours to spend","لك تصرفه")}</small><b>${M(day)} <span>${tx("/day · payday in ","/يوم · الراتب بعد ")+dys(m.toPay)}</span></b>${bar(1)}`;
   if(st==2){const d7=spD.slice(-7),n=(()=>{let k=0;for(let i=6;i>=0&&d7[i]<=day;i--)k++;return k})();ch+=`<small class="mst">${tx(`${n}-day streak under ${M(day)}/day`,`${n} أيام متتالية تحت ${M(day)}/يوم`)}</small><div class="mdots">${d7.map(v=>`<i style="--s:20px" class="${v<=day?"g":"e"}"></i>`).join("")}</div>`}
   u=st==0?U[0]:""}
  // 2026-12-04 Beshr: the payday projection line ("short by payday") is removed for good; the daily amount bar stays
  else{ch=`<small>${tx("Yours to spend","لك تصرفه")}</small><b>${M(day)} <span>${tx("/day · payday in ","/يوم · الراتب بعد ")+dys(m.toPay)}</span></b>${bar(1)}`;
   const mo=m.planOf("debt"),rem=m.debts.reduce((a,d)=>a+Math.max(0,d.total-d.paid),0),tot=m.debts.reduce((a,d)=>a+d.total,0);
   if(st==4&&mo>0&&rem>0){const n=Math.ceil(rem/mo),d=new Date(m.next);d.setMonth(d.getMonth()+n-1);const mn=d.toLocaleDateString(AR?"ar-SA-u-nu-latn-ca-gregory":"en-GB",{month:"long",year:"numeric"});
    ch+=`<div class="mdebt"><b>${tx(`Debt-free by ${mn}`,`بلا ديون في ${mn}`)}</b><div class="mbar"><i style="width:${Math.round(cl((tot-rem)/tot)*100)}%;background:${GR}"></i></div><small>${tx(`${M(tot-rem)} of ${M(tot)} paid · ${M(mo)}/mo`,`${M(tot-rem)} من ${M(tot)} مسدد · ${M(mo)}/شهر`)}</small></div>`}
   u=st==3?U[3]:U[4]}
  tips=st<2?[tx("Pencil sets your cash and bank","القلم يضبط الكاش والبنك"),tx("Tap + for a refund or side job","اضغط + لاسترجاع أو دخل إضافي")]
   :(()=>{const lasts=avg?Math.floor((b-due)/avg):0,ov=m.items.map(i=>[i.k,(m.spent[i.k]||0)-m.planOf(i.k)]).filter(([k,v])=>m.planOf(k)>0&&v>=50).sort((a,b)=>b[1]-a[1])[0];return [lasts>=1&&lasts<=90?tx(`Lasts ${lasts} days at this pace`,`يكفيك ${lasts} يوم بهالمعدل`):"",ov?tx(`Pause ${nm(ov[0]).toLowerCase()} this week to get back on plan`,`خفّف ${nm(ov[0])} هالأسبوع وترجع للخطة`):"",tx("Tap + for a refund or side job","اضغط + لاسترجاع أو دخل إضافي")]})()}
 // 2026-12-04 Beshr: "keep them change" / "changing every time I close the app": next chart on each app close+reopen: small, steady charts that take turns, a different one each visit (one pick per visit, like the tip)
 // pool = options 1-6 from analysis/small-data-charts.md, each only when his data can fill it; no projection or pace lines (removed for good)
 if(st>=1){const lim=tab=="w"&&m.balance!=null?spendDay(m):perDay,tdy=byDay[m.today]||0,P=[];
  if(lim>0)P.push(`<small>${tx("Yours to spend","لك تصرفه")}</small><b>${M(lim)} <span>${tx("/day · payday in ","/يوم · الراتب بعد ")+dys(m.toPay)}</span></b>${bar(tdy/lim)}<small>${tx(`Spent today ${M(tdy)}`,`صرفت اليوم ${M(tdy)}`)}</small>`);
  if(lim>0&&age>=3){const d=spD.slice(-Math.min(14,age)),n=(()=>{let k=0;for(let i=d.length-1;i>=0&&d[i]<=lim;i--)k++;return k})();
   P.push(`<small>${tx("Days under daily amount","أيام تحت المبلغ اليومي")}</small><div class="mdots">${d.map(v=>`<i style="--s:14px" class="${v<=lim?"g":"e"}"></i>`).join("")}</div>${n>=2?`<b class="g">${tx(`${n} days in a row`,n==2?"يومين ورا بعض":`${n} ${n>10?"يوم":"أيام"} ورا بعض`)}</b>`:""}`)}
  if(on.length>=5){const lo=on[Math.floor(on.length*.25)],hi=on[Math.floor(on.length*.75)],top=Math.max(hi*1.4,tdy,1),x=v=>Math.round(4+Math.min(1,v/top)*92);
   P.push(`<small>${tx("Usual day","اليوم المعتاد")}</small><div class="mband2"><span style="inset-inline-start:${x(lo)}%;width:${Math.max(4,x(hi)-x(lo))}%"></span><i style="inset-inline-start:calc(${x(tdy)}% - 7px)"></i></div><b${tdy<=hi?' class="g"':""}>${tx(`Today ${M(tdy)}`,`اليوم ${M(tdy)}`)} <span>· ${tx("usual","المعتاد")} ${M(lo)}–${M(hi)}</span></b>`)}
  {const sp=Object.entries(m.spent).filter(([k,v])=>v>0&&LC.includes(k)).sort((a,b)=>b[1]-a[1]);if(sp.length>=2){const mx=sp[0][1];
   P.push(`<small>${tx("Top this month","الأكبر هالشهر")}</small><div class="mtop">${sp.slice(0,4).map(([k,v])=>`<div><span>${nm(k)}</span><p><i style="width:${Math.round(v/mx*100)}%"></i></p><b>${M(v)}</b></div>`).join("")}</div>`)}}
  {const rem=m.debts.reduce((a,d)=>a+Math.max(0,d.total-d.paid),0),tot=m.debts.reduce((a,d)=>a+d.total,0),mo=m.planOf("debt");if(tot>0&&rem>0){let w="";if(mo>0){const d=new Date(m.next);d.setMonth(d.getMonth()+Math.ceil(rem/mo)-1);w=d.toLocaleDateString(AR?"ar-SA-u-nu-latn-ca-gregory":"en-GB",{month:"long",year:"numeric"})}
   P.push(`<small>${tx("Debt countdown","العد التنازلي للدين")}</small><div class="mbar"><i style="width:${Math.round(cl((tot-rem)/tot)*100)}%;background:${GR}"></i></div><b class="g">${w?tx(`Debt-free by ${w}`,`بلا ديون في ${w}`):tx(`${M(tot-rem)} of ${M(tot)} paid`,`${M(tot-rem)} من ${M(tot)} مسدد`)}</b>`)}}
  {const d7=spD.slice(-7);if(d7.filter(v=>v>0).length>=3){const mx=Math.max(...d7,1);
   P.push(`<small>${tx("Last 7 days","آخر 7 أيام")}</small><div class="mdots">${d7.map(v=>`<i style="--s:${v?Math.round(8+20*v/mx):6}px"${v?"":' class="e"'}></i>`).join("")}</div><small>${tx("Bigger dot = more spent","نقطة أكبر = صرف أكثر")}</small>`)}}
  if(P.length){const K="chart-last-"+tab,CP=window._chartPick=window._chartPick||{},cp=CP[tab];let j;
   if(cp&&Date.now()-cp.at<6e5&&cp.j<P.length)j=cp.j;else{let l=-1;try{l=+localStorage.getItem(K);if(isNaN(l))l=-1}catch(e){}j=(l+1)%P.length;try{localStorage.setItem(K,j)}catch(e){}}
   CP[tab]={j,at:Date.now()};ch=P[j];u=""}}
 tips=tips.filter(Boolean);if(!tips.length)return "";
 // QA 2026-11-26: the tip must not change while he reads it (the page re-renders when the chart opens): one pick per visit, a new one only after 10 min away
 const TP=window._tipPick=window._tipPick||{},tp=TP[tab];let i;if(tp&&Date.now()-tp.at<6e5&&tips.includes(tp.t)){i=tips.indexOf(tp.t);tp.at=Date.now()}
 else{let last;try{last=localStorage.getItem("hint-last-"+tab)}catch(e){}i=Math.max(0,tips.indexOf(last)+1)%tips.length;if(tips.length>1&&tips[i]==last)i=(i+1)%tips.length;try{localStorage.setItem("hint-last-"+tab,tips[i])}catch(e){}TP[tab]={t:tips[i],at:Date.now()}}
 return `<div class="sec mix"><button class="mtip" data-tips="${esc(JSON.stringify(tips))}" data-i="${i}">${PH("sparkle")}<span><small>${tx("For you","مختار لك")}</small><b>${tips[i]}</b></span></button>${!ch?"":`<button class="mdet" aria-expanded="false"><b class="mdl">${tx("Show chart","اعرض الرسم")}</b><span class="chev">›</span></button><div class="mch" hidden>${ch}${unl(u)}</div>`}</div>`}
document.addEventListener("click",e=>{const t=e.target.closest(".mtip");if(t){const L=JSON.parse(t.dataset.tips||"[]"),i=(+t.dataset.i+1)%L.length;t.dataset.i=i;t.querySelector("b").innerHTML=L[i];{const k=(t.closest(".card")||{dataset:{}}).dataset.k;if(window._tipPick&&k)window._tipPick[k]={t:L[i],at:Date.now()}}try{localStorage.setItem("hint-last-"+(t.closest(".card")||{dataset:{}}).dataset.k,L[i])}catch(_){}window.track&&window.track("tip_next","mix");return}
 const d=e.target.closest(".mdet");if(d){const c=d.nextElementSibling,o=c.hidden;c.hidden=!o;d.setAttribute("aria-expanded",o);d.classList.toggle("on",o);{const l=d.querySelector(".mdl");if(l)l.textContent=o?tx("Hide chart","أخفِ الرسم"):tx("Show chart","اعرض الرسم")}if(o)window.track&&window.track("chart_open","mix")}});
function build(m){
 const groupSum=(ks)=>ks.reduce((a,k)=>a+m.planOf(k),0),spentOf=ks=>ks.reduce((a,k)=>a+(m.spent[k]||0),0);
 const GR4=[[tx("Must pay","الالتزامات"),m.items.filter(i=>i.g=="Must pay").map(i=>i.k)],[tx("Living","المعيشة"),m.items.filter(i=>i.g=="Living"||i.g=="Personal").map(i=>i.k)],[tx("Saving","الادخار"),m.items.filter(i=>i.g=="Saving"&&i.k!="debt").map(i=>i.k)],[tx("Debt","الديون"),["debt"]]];
 const catEntries=k=>m.monthEx.filter(x=>x.cat==k);
 const noPlan=m.items.reduce((a,i)=>a+m.planOf(i.k),0)==0,budget=GR4.map(([n,ks],gi)=>{const pl=groupSum(ks),sp=spentOf(ks);
  let l2=r2(ks.filter(k=>gi==0||m.planOf(k)>0||(m.spent[k]||0)>0).map(k=>[nm(k),`<span class="pen">${M(m.planOf(k))}<button class="pedit" data-pe="${k}" aria-label="${tx("Edit","تعديل")}">${PH("pencil-simple")}</button></span>`,m.planOf(k)?(m.spent[k]||0)/m.planOf(k):null]));
  let l3=ks.map(k=>{const es=catEntries(k);return es.length?[nm(k),es.slice(0,4).map(x=>`${when(x.date)} · ${M(x.amount)}${x.note?" · "+esc(x.note):""}`).join("<br>")+(es.length>4?`<br>${tx("and","و")} ${es.length-4} ${tx("more","غيرها")}`:"")]:null}).filter(Boolean);
  if(gi==2){l2+=r2(m.goals.map(g=>[esc(g.name),`<span class="pen">${M(g.saved)}<button class="pedit" data-act="goal" data-id="${esc(g.id)}" aria-label="${tx("Edit","تعديل")}">${PH("pencil-simple")}</button></span>`,g.target?g.saved/g.target:null]))+`<button class="addl" data-act="goal">+ ${tx("Add goal","أضف هدف")}</button>`;}if(gi==2&&m.goals.length){l3=l3.concat(m.goals.map(g=>[esc(g.name),tx(`${M(g.saved)} of ${M(g.target)}`,`${M(g.saved)} من ${M(g.target)}`)]))}
  if(gi==3){l2+=r2(m.debts.map(d=>[esc(nmI(d.name)),`<span class="pen">${M(Math.max(0,d.total-d.paid))}<button class="pedit" data-act="debt" data-id="${esc(d.id)}" aria-label="${tx("Edit","تعديل")}">${PH("pencil-simple")}</button></span>`,d.total?d.paid/d.total:null,GR]))+`<button class="addl" data-act="debt">+ ${tx("Add debt","أضف دين")}</button>`;}if(gi==3&&m.debts.length){const T=m.debts.reduce((a,d)=>a+d.total,0),P=m.debts.reduce((a,d)=>a+d.paid,0);l3=l3.concat([[tx("Total debt","مجموع الديون"),M(T)],[tx("Paid","مسدد"),M(P)],[tx("Left","الباقي"),M(T-P)]])}
  const st=m.income?Math.round(pl/m.income*100)+tx("% of salary","% من الراتب"):"";
  return `<div class="bg dg" data-lv="0"><div class="r" style="flex-wrap:wrap;row-gap:6px"><span style="flex:1;font-weight:600">${n}</span><b>${M(pl)}</b><span class="chev">›</span><span style="flex-basis:100%;display:${noPlan&&!sp?"none":"flex"};align-items:center;gap:8px"><span class="bar" style="flex:1;width:auto;${noPlan?"display:none":""}"><i style="width:${pl?Math.min(1,sp/pl)*100:0}%${pl&&sp>pl?";background:linear-gradient(90deg,#0F2A4A "+Math.round(pl/sp*100)+"%,#F59E0B 0)":""}"></i></span><small style="color:${G};font-size:12px;min-width:90px;text-align:end">${tx("spent","صرفت")} ${M(sp)}${pl&&sp>pl?`<br><b style="color:#B45309;font-weight:600">${tx(`${M(sp-pl)} over plan`,`زاد ${M(sp-pl)} عن الخطة`)}</b>`:""}</small></span></div><div class="lv l2"><div class="pad">${l2||`<div class="empty">${tx("No plan","ما فيه خطة")}</div>`}${l3.length?`<div class="more">${tx("More","المزيد")}</div>`:""}</div></div><div class="lv l3"><div>${l3.length?r3(l3):""}</div></div></div>`+(st?"":"")}).join("");
 const monIn=m.inc.filter(x=>x.date.startsWith(m.mon)).reduce((a,x)=>a+x.amount,0),monOut=m.monthEx.reduce((a,x)=>a+x.amount,0),planned=m.items.reduce((a,i)=>a+m.planOf(i.k),0);
 const balSec=m.balance==null?`<div class="sec"><button class="go setbal" data-act="bal">${PH("wallet")} ${tx("Set balance (cash + bank)","حدد الرصيد (كاش + بنك)")}</button><p class="ds" style="margin:6px 2px 0;font-size:13px">${tx("Then it tracks what you have after each expense and money in.","بعدها يحسب لك كم معك بعد كل مصروف ودخل.")}</p></div>`
  :`<div class="sec"><div class="baln" data-act="bal" role="button"><div><b style="font-size:15px">${tx(`Start ${sinceD(m.start.asOf)}`,`البداية ${sinceD(m.start.asOf)}`)}</b><small>${tx(`cash ${M(m.start.cash)} · bank ${M(m.start.bank)}`,`كاش ${M(m.start.cash)} · بنك ${M(m.start.bank)}`)}</small></div><span class="pedit">${PH("pencil-simple")}</span></div></div>`;
 const W=[mixSec(m,"w"),balSec,tiles([[tx("Payday in","الراتب بعد"),dys(m.toPay)],[tx("Unplanned","بدون خطة"),M(Math.max(0,m.income-planned))]]),
  sec(tx("Monthly budget","الميزانية الشهرية"),budget),
  sec(tx("Money in and out","دخل وخرج"),`<div class="tiles"><div class="tile" style="background:${GR}14"><small>${tx("Money in","دخل")}</small><b style="color:${GR}"><bdi dir="ltr">+${RS}${fmt(monIn)}</bdi></b><small>${tx("this month","هالشهر")}</small></div><div class="tile"><small>${tx("Money out","خرج")}</small><b>${M(monOut)}</b><small>${tx("this month","هالشهر")}</small></div></div><button class="addl" data-act="inc">+ ${tx("Add money in","أضف دخل")}</button>`)];
 // expenses page
 const daily=m.items.filter(i=>i.g=="Living"||i.g=="Personal").map(i=>i.k),dPlan=groupSum(daily),dSpent=spentOf(daily),dom=new Date().getDate();
 const cats=Object.entries(m.spent).sort((a,b)=>b[1]-a[1]),totM=monOut||1;
 const E=[mixSec(m,"e",dPlan),sec(tx("Today","اليوم"),m.todayEx.length?xrows(m.todayEx):`<div class="empty">${tx("Nothing yet today","ما فيه شي اليوم")}</div>`),
  // Beshr 2026-11-24: one chart instead of rows: ring of this month's categories, centre = total spent (same number as the parts); tap a slice or name for the details
  // Beshr 2026-11-24: ring for this month, arrows step back to earlier months by name
  cmpSec(m),
  `<div class="sec ringsec">${ringFor(m,m.mon,dPlan?Math.max(0,dPlan-dSpent):null)}</div>`,
  // Beshr 2026-11-24: entries as a chart: last 14 days, one stacked bar per day (category colours as in the ring); tap a day for its costs
  sec(tx("Last 14 days","آخر 14 يوم"),(()=>{const days=[...Array(14)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-13+i);return ymd(d)}),rank=k=>{const i=cats.findIndex(x=>x[0]==k);return i<0||i>5?6:i};
   const per=days.map(d=>{const es=m.ex.filter(x=>x.date==d);return {d,es,t:es.reduce((a,x)=>a+x.amount,0)}}),mx=Math.max(1,...per.map(x=>x.t)),tot=per.reduce((a,x)=>a+x.t,0),big=per.slice().sort((a,b)=>b.t-a.t)[0];
   if(!tot)return `<div class="empty">${tx("No expenses in 14 days","ما فيه مصاريف في 14 يوم")}</div>`;
   return `<div class="ebars" dir="ltr">${per.map((x,i)=>{const by={};x.es.forEach(e=>{const r=rank(e.cat);by[r]=(by[r]||0)+e.amount});return `<button class="eb${i==13?" today":""}" data-day="${x.d}" ${x.t?"":"disabled"}><span class="ebs" style="height:${Math.max(x.t?6:2,x.t/mx*110)}px">${Object.keys(by).sort((p,q)=>p-q).map(r=>`<i style="flex:${by[r]};background:${DCOL[r]}"></i>`).join("")}</span><small>${i%2==1||i==13?+x.d.slice(8):""}</small></button>`}).join("")}</div>
    <div class="eleg"><span>${tx("14 days","14 يوم")} <b>${M(tot)}</b></span><span>${tx("Biggest","الأعلى")} <b>${M(big.t)}</b> · ${when(big.d)}</span></div>`})())];
 // store page
 const itemDig=g=>{const comm=(m.community||[]).filter(c=>String(c.item||"").toLowerCase()==g.item.toLowerCase()&&+c.price>0).sort((a,b)=>a.price-b.price)[0],inList=m.shopKeys.includes(g.k);
  return dig(hd(`<span>${esc(nmI(g.item))}</span><small class="ds">${esc([szOf(g),nmS(g.best.store)].filter(Boolean).join(" · "))}</small>`,M(g.best.price.toFixed(g.best.price%1?2:0)),GR,g.photo),
   r2(g.stores.slice(0,5).map((r,i)=>[esc(nmS(r.store)),M(r.price.toFixed(r.price%1?2:0)),g.best.price/r.price,i?LN:GR]))+(g.last&&g.last.store!=g.best.store?r2([[tx("Last paid","آخر دفع"),M(g.last.price.toFixed(g.last.price%1?2:0)),null]]):""),
   (g.hist.length>2?`<div class="r3"><b>${tx("Price over time","السعر مع الوقت")}</b>${K.line(g.hist,ACC.s,1,{w:300,h:44,area:0,mark:0})}</div>`:"")+r3([[tx("Saved prices","أسعار محفوظة"),tx(`${g.recs.length} prices at ${g.stores.length} stores`,`${g.recs.length} سعر في ${g.stores.length} متجر`)]].concat(comm?[[tx("Other shoppers","متسوقين ثانيين"),tx(`${M(comm.price)} at ${esc(nmS(comm.store))}`,`${M(comm.price)} في ${esc(nmS(comm.store))}`)]]:[]))+`<div class="r3"><button class="tbtn" data-list="${esc(g.k)}">${inList?tx("Remove from list","شيله من القائمة"):tx("Add to list","أضفه للقائمة")}</button></div>`)};
 const storeTot=new Map();m.list.forEach(g=>g.stores.forEach(r=>{const s=storeTot.get(r.store)||{n:0,sum:0};s.n++;s.sum+=r.price;storeTot.set(r.store,s)}));
 const listBest=[...storeTot.entries()].sort((a,b)=>b[1].n-a[1].n||a[1].sum-b[1].sum);
 const cheapCount=new Map();m.G2.forEach(g=>{if(g.best)cheapCount.set(g.best.store,(cheapCount.get(g.best.store)||0)+1)});
 const CATS=catsOf(m);
 // Beshr 2026-11-24: top box = what he saves by buying each item on his shopping list at its cheapest store (all his items when the list is empty)
 const ALLG=CATS.flatMap(c=>c.mine).filter(x=>x.hi&&x.hi.price>x.lo.price);
 // one save after quick taps, always the latest list (two fast + taps could save out of order)
 let shopT=0;window._saveShop=msg=>{window.track&&window.track("list_change","store","");clearTimeout(shopT);shopT=setTimeout(()=>put("settings","shopping",{keys:m.shopKeys.slice(),qty:Object.fromEntries(m.shopKeys.map(k=>[k,m.shopQty[k]||1]))}).then(()=>msg&&window._toast(msg)).catch(e=>window._fail&&window._fail("save",e)),350)};
 window._shopRefresh=()=>{window._ptSync&&window._ptSync();m.list=m.shopKeys.map(k=>m.G2.find(g=>g.k==k)).filter(Boolean);const el=document.getElementById("shoptop");if(el)el.innerHTML=m._shopTop();const sb=document.getElementById("shopbtn");if(sb)sb.innerHTML=m._shopBtn();const ls=document.getElementById("slsheet");if(ls){ls.innerHTML=m._listRows();const h=document.querySelector("#sheet .sln-n");if(h)h.textContent=m.list.length}};
 // top box + shopping list as one block, rebuilt in place when he adds/removes (no page reload: Beshr saw a jump + lag)
 const HI=new Map(ALLG.map(x=>[x.k,x])),QY=k=>Math.max(1,+m.shopQty[k]||1);
 m._shopTop=()=>{const LK=new Set(m.list.map(g=>g.k)),LG=ALLG.filter(x=>LK.has(x.k)),ONL=m.list.length>0,GAPS=ONL?LG:ALLG,GAP=GAPS.reduce((a,x)=>a+(x.hi.price-x.lo.price)*(ONL?QY(x.k):1),0);
  // the price gap is the hook: what choosing the cheapest store saves him
  // Beshr 2026-11-25: no price-gap box. Store opens with the top deal found (his items first, then other shoppers'), then the shopping list with what it saves
  const fresh=x=>!x.lo.date||(Date.now()-new Date(x.lo.date))/864e5<=14,pickN=a=>a.filter(x=>!LK.has(x.k)&&fresh(x)&&x.hi.price-x.lo.price>=Math.max(1,x.hi.price*.05)&&x.lo.price>=x.hi.price*.5).sort((a,b)=>(b.hi.price-b.lo.price)-(a.hi.price-a.lo.price));
  // v180 (QA walkthrough): Store opens with the same "found cheaper" story as Home: up to 4 photo cards, swipe sideways
  const icOf=td=>/\b(tv|television)\b|تلفزيون|شاشة/i.test(td.item)?"television-simple":/phone|iphone|جوال|ايفون/i.test(td.item)?"device-mobile":GIC[td.grp]||"basket";
  const tds=pickN(ALLG).concat(pickN(CATS.flatMap(c=>c.oth).filter(x=>x.hi&&x.lo))).slice(0,4);
  return (tds.length?`<div class="tdh">${PH("sparkle")}${tx("Lowest prices seen","أقل أسعار شفناها")}</div><div class="tdrow">${tds.map(td=>{const ppl=+td.lo.people||0,pc=Math.round((td.hi.price-td.lo.price)/td.hi.price*100);return `<div class="tdk">${td.photo?`<img src="${esc(td.photo)}" alt="" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('i'),{className:'tdi',innerHTML:window.PH('${icOf(td)}')}))">`:`<i class="tdi">${PH(icOf(td))}</i>`}${ALLG.includes(td)?`<button class="tdadd" data-tdadd="${esc(td.k)}" aria-label="${tx("Add to list","أضفه للقائمة")}">+</button>`:""}<b class="tdn" dir="auto">${esc(nmI(td.item))}</b><div class="tdpr"><b class="tdp">${M2(td.lo.price)}</b> <s>${M2(td.hi.price)}</s></div><small class="tds"><bdi>${esc(nmS(td.lo.store))}</bdi> · ${tx(`save ${pc}%`,`توفير ${pc}%`)}</small>${ppl>=3?`<small class="tdu">${PH("users")} ${ppl}</small>`:""}</div>`}).join("")}</div>`:"")};
 // what adding an item saves (cheapest vs dearest store), for the add toast
 window._addBill=()=>window._ACT&&window._ACT[1]();window._addMsg=k=>{const h=HI.get(k);return h&&h.hi.price>h.lo.price?tx(`Added · save ${M(p2(h.hi.price-h.lo.price))} vs ${esc(nmS(h.hi.store))}`,`انضاف · توفير ${M(p2(h.hi.price-h.lo.price))} عن ${esc(nmS(h.hi.store))}`):tx("Added to list","انضاف للقائمة")};
 m._listRows=()=>m.list.length?`<div class="slist">${m.list.map(g=>{const q=QY(g.k),h=HI.get(g.k),sv=h?(h.hi.price-h.lo.price)*q:0;return `<div class="slr">${g.photo?`<img src="${esc(g.photo)}" alt="" referrerpolicy="no-referrer">`:`<i class="slph">${PH("basket")}</i>`}<span class="sln"><b dir="auto">${esc(nmI(g.item))}</b><small>${[szOf(g),nmS(g.best.store)].filter(Boolean).map(x=>`<bdi>${esc(x)}</bdi>`).join(" · ")}</small>${sv?`<small class="slsv"><s>${M(p2(h.hi.price*q))}</s> · ${tx("save","توفير")} ${M(p2(sv))}</small>`:""}</span><span class="slq"><button data-qd="${esc(g.k)}" aria-label="${tx("Less","أقل")}">−</button><b>${q}</b><button data-qu="${esc(g.k)}" aria-label="${tx("More","أكثر")}">+</button></span><b class="slp">${M(p2(g.best.price*q))}</b><button class="slx" data-slx="${esc(g.k)}" aria-label="${tx("Remove","إزالة")}">${PH("x")}</button></div>`}).join("")}</div>${(()=>{const t=m.list.reduce((a,g)=>a+g.best.price*QY(g.k),0),sv=m.list.reduce((a,g)=>{const h=HI.get(g.k);return a+(h?(h.hi.price-h.lo.price)*QY(g.k):0)},0);return `<div class="sltot"><span>${tx("Total at lowest prices","المجموع بأقل الأسعار")}</span><b>${M(p2(t))}</b></div>${sv>0?`<div class="sltot svd"><span>${tx("Savings","التوفير")}</span><b>${M(p2(sv))}</b></div>`:""}${m.list.length>1?`<button class="slsplit" data-slsplit="1">${PH("storefront")}${tx("Split by store","قسّم حسب المتجر")}</button>`:""}<button class="slclr" data-slclear="1">${PH("trash")}${tx("Clear list","امسح القائمة")}</button>`})()}`:`<div class="empty">${tx("List empty. Open a category, tap + on an item.","القائمة فاضية. افتح قسم واضغط + على غرض.")}</div>`;
 // Beshr 2026-11-26: "Lowest prices seen at" bars removed (and no value list in their place); Shopping list row moved to the bottom
 m._shopBtn=()=>{const LK=new Set(m.list.map(g=>g.k)),ONL=m.list.length>0,GAP=ALLG.filter(x=>LK.has(x.k)).reduce((a,x)=>a+(x.hi.price-x.lo.price)*QY(x.k),0);return `<div class="sec"><button class="slopen">${PH("basket")}<span>${tx("Shopping list","قائمة التسوق")}</span><b>${m.list.length}</b>${ONL&&GAP>0?`<small class="slsv2">${tx(`save ${M(p2(GAP))}`,`توفير ${M(p2(GAP))}`)}</small>`:""}<span class="chev">›</span></button></div>`};
 // v222: Store search: type, or tap the camera to search by photo (the photo is read in memory, never saved; nothing here writes data)
 const SBAR=`<div class="sbx"><label class="sbi">${PH("magnifying-glass")}<input id="ssq" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${tx("Search items","دوّر على غرض")}" aria-label="${tx("Search items","دوّر على غرض")}"><button type="button" id="ssx" class="sbc" hidden aria-label="${tx("Clear","امسح")}">${PH("x")}</button></label><button type="button" id="ssp" class="sbp" aria-label="${tx("Search by photo","دوّر بصورة")}">${PH("camera")}</button><input type="file" id="ssf" accept="image/*" hidden></div><div id="ssr"></div>`;
 const S=[SBAR,`<div id="shoptop">${m._shopTop()}</div>`,
  // Beshr 2026-11-24 (grocery-app style): categories first; tapping one opens a full window with item tiles, lowest vs highest price
  CATS.length?sec(tx("Categories","الأقسام"),`<div class="ctiles">${CATS.map(c=>`<button class="ctile" data-cat="${c.k}"><span class="ci">${PH(GIC[c.k])}</span><b>${grpName(c.k)}</b><small>${nU(c)==1?tx("1 item","غرض واحد"):tx(`${nU(c)} items`,`${nU(c)} غرض`)}</small></button>`).join("")}</div>`):`<div class="sempty">${PH("receipt")}<b>${tx("Prices show here","الأسعار تطلع هنا")}</b><small>${tx("Add a bill to see cheaper stores.","أضف فاتورة عشان تعرف وين الأغراض أرخص.")}</small><button class="sebill" onclick="window._addBill&&window._addBill()">${PH("camera")} ${tx("Add bill","أضف فاتورة")}</button></div>`,
  `<div id="shopbtn">${m._shopBtn()}</div>`,
  m.held.length?sec(tx("Prices under check","أسعار تحت المراجعة"),m.held.map(h=>`<div class="r hld"><span><bdi dir="auto">${esc(nmI(norm(h.row.item)))}</bdi>${h.row.size?` <small class="ds">${esc(norm(h.row.size))}</small>`:""} <small class="ds"><bdi>${esc(nmS(norm(h.row.store)))}</bdi> · ${M(p2(+h.row.price||0))}</small></span><button class="hclr" data-hclr="${esc(String(h.row.id))}">${tx("Show","أظهر")}</button></div>`).join("")+`<p class="ds hldn">${tx("Hidden from Store until you tap Show.","مخفية من المتجر لين تضغط أظهر.")}</p>`):"",
  // Beshr 2026-11-24: stores folded into one row; tap shows every store he has prices from
  ""];
 // forsa page
 // forsa page (Beshr 2026-11-24): a calm list first, sorted by his hunt words; a button opens the swipe (Tinder) mode for that tab; kept deals have an Open button
 const FT=fTabs(m),keptL=m.deals.filter(d=>d.status=="saved");
 const F=[sec(tx("Hunts","عمليات البحث"),`<div class="ftabs">${FT.map((t,i)=>`<button data-ft="${i}" class="${i?"":"on"}">${t.n} <span>${t.list.length}</span>${i?`<i class="fx" role="button" aria-label="${tx("Remove hunt","احذف البحث")}">${PH("x")}</i>`:""}</button>`).join("")}<button class="fnew">${PH("plus-circle")}${tx("New hunt","بحث جديد")}</button></div><button class="fgo">${PH("fire")}<span class="fgot"></span></button>`),
  sec(tx("Added","المضافة")+`<span class="keptn" hidden>${keptL.length}</span>`,`<div class="kept">${addedHTML(keptL)}</div>${keptL.length?"":`<div class="empty kempty">${tx("Deals you swipe right show here, with Open.","الصفقات اللي تسحبها يمين تطلع هنا مع زر افتح.")}</div>`}`)];
 if(!m.ex.length)E.splice(0,E.length,`<div class="sec"><button class="go setbal" data-emp="sms">${PH("receipt")} ${tx("Connect bank messages (1 min)","اربط رسائل البنك (دقيقة)")}</button><p class="ds" style="margin:10px 2px 0;font-size:13px">${tx("Or tap Add expense on Home.","أو اضغط «أضف مصروف» في الرئيسية.")}</p></div>`); // less-data rule: one line, not three empty sections
 return {w:W,e:E,s:S,f:F}}
// ---------- first step (v216; tests/first-step.test.js loads this block) ----------
// Until 1 expense exists, Home has ONE main button (Add your first expense); the extra buttons come back after it.
const firstStepOn=ex=>!(Array.isArray(ex)&&ex.length>0);
const abarKeep=first=>first?[0]:[0,1,2]; // indexes into [Add expense, Add bill, New hunt]; always a prefix, so the tap handler's index stays right
// first-step:end
// ---------- home cards ----------
function cards(m){
 const bal=m.balance;
 const w={t:tx("Wallet","المحفظة"),ic:"wallet",sub:bal==null?"":m.start&&m.start.asOf>"0001"?tx(`Money now · since ${sinceD(m.start.asOf)}`,`فلوسك الحين · من ${sinceD(m.start.asOf)}`):tx("Money now","فلوسك الحين"),v:bal==null?`<span class="calm">${tx("Know what you have now","اعرف كم معك الحين")}</span>`:M(bal),line:tx("Payday in ","الراتب بعد ")+dys(m.toPay),chart:(p,o)=>K.dots(30,Math.round((m.cycle-m.toPay)/m.cycle*30),"#FFFFFF",p,`<span style="color:#ffffffa0">${tx("last payday","آخر راتب")}</span><span style="color:#ffffffa0">${tx("next","الجاي")}</span>`),hero:"dots"};
 const diff=Math.round(m.usual-m.todayDaily);
 const noEx=firstStepOn(m.ex),smsPill=()=>`<button type="button" class="hpill q" data-emp="sms">${tx("Connect bank messages (1 min)","اربط رسائل البنك (دقيقة)")}</button>`,balPill=()=>`<button type="button" class="hpill w" data-emp="bal">${tx("Set balance","حدد الرصيد")}</button>`;
 const e={t:tx("Expenses","المصاريف"),ic:"receipt",sub:noEx?"":tx("Spent today","صرفت اليوم"),v:noEx?`<span class="calm">${tx("Expenses show here","المصاريف تطلع هنا")}</span>`:M(m.todaySum),line:noEx?"":m.usual>0&&diff>0?tx(`${RS}${fmt(diff)} under usual`,`أقل ${RS}${fmt(diff)} من المعتاد`):tx("From bank message","من رسالة بنك"),chart:(p,o)=>K.bars(m.days7.map(v=>v||0.0001),ACC.e,p,o),hero:"bars"};
 const drop=m.G2.find(g=>g.drop&&!g.chk),top=m.G2.filter(g=>!g.chk&&g.last&&g.best&&g.last.price-g.best.price>=.5).sort((a,b)=>(b.last.price-b.best.price)-(a.last.price-a.best.price))[0]||m.G2[0];
 // Beshr 2026-11-25: no store name (e.g. "Panda") as the Store card's main text: show the basket (shopping list total at the cheapest prices), else the item count
 const bk=(m.list||[]).filter(g=>g.best),bkT=p2(bk.reduce((a,g)=>a+g.best.price*Math.max(1,+(m.shopQty||{})[g.k]||1),0));
 // Beshr 2026-11-25 (video 4): Home = short line + product photo. Store leads with a "found cheaper" find from his own items, else the basket
 const fnd=top&&top.last&&top.best&&top.last.price-top.best.price>=.5&&top.last.store!=top.best.store?top:null;
 const tile=(src,ic,chip)=>`<span class="hph">${src?`<img src="${esc(src)}" alt="" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('i'),{innerHTML:window.PH('${ic}')}))">`:`<i>${PH(ic)}</i>`}</span>${chip?`<span class="hchip"><bdi>${chip}</bdi></span>`:""}`;
 const s={t:tx("Store","المتجر"),ic:"shopping-cart",sub:bk.length?tx("List total","مجموع القائمة"):tx("With saved prices","بأسعار محفوظة"),v:bk.length?M(bkT):(m.G2.length==1?tx("1 item","غرض واحد"):tx(`${m.G2.length} items`,`${m.G2.length} غرض`)),line:bk.length?(bk.length==1?tx("Basket · 1 item","السلة · غرض واحد"):tx(`Basket · ${bk.length} items`,`السلة · ${bk.length} أغراض`)):drop?tx("Price dropped","السعر نزل"):tx("Items","الأغراض"),
  photo:()=>tile(fnd?fnd.photo:(bk.find(g=>g.photo)||(top&&top.photo?top:null)||m.G2.find(g=>g.photo)||{}).photo,"basket"),chart:(p)=>drop?K.strike(drop.drop.from.toFixed(drop.drop.from%1?2:0),drop.drop.to.toFixed(drop.drop.to%1?2:0),cutW(nmI(drop.item),22),ACC.s,p):top?K.strike(top.last.price.toFixed(top.last.price%1?2:0),top.best.price.toFixed(top.best.price%1?2:0),cutW(nmI(top.item),22),ACC.s,p):""};
 // v188 (QA): a new friend has no items of their own: lead with the best find from other shoppers (same item and size only)
 // v193 (Research: E-Commerce Law Art. 11, no misleading price claims): say "lowest price seen" + shop + date, never "cheapest"
 const sD=d=>{const t=d&&new Date(d);return t&&!isNaN(t)?" · "+t.toLocaleDateString(AR?"ar-SA-u-nu-latn-ca-gregory":"en-GB",{day:"numeric",month:"short"}):""};
 if(!fnd&&!bk.length&&!m.G2.length){const cf=catsOf(m).flatMap(c=>c.oth).filter(x=>x.t=="o"&&x.hi&&x.lo&&x.hi.price-x.lo.price>=Math.max(1,x.hi.price*.05)&&x.lo.price>=x.hi.price*.5).sort((a,b)=>(b.hi.price-b.lo.price)-(a.hi.price-a.lo.price))[0];
  if(cf){s.line=`<span class="hfc">${PH("sparkle")}${tx("Lowest price seen","أقل سعر شفناه")}</span>`;s.v=`<span style="color:${GR}">${M2(cf.lo.price)}</span> <s class="hst">${M2(cf.hi.price)}</s>`;s.sub=`${cutW(nmI(cf.item),16)} · <bdi>${esc(nmS(cf.lo.store))}</bdi>${sD(cf.lo.date)}`;s.photo=()=>tile(cf.photo,"basket");s.chart=p=>K.strike(p2(cf.hi.price),p2(cf.lo.price),cutW(nmI(cf.item),22),ACC.s,p)}
  else{s.v=tx("Add bill","أضف فاتورة");s.sub=tx("Compare store prices","قارن أسعار المتاجر");s.line=tx("Snap a bill to start","صوّر فاتورة للبدء")}}
 if(fnd){s.line=`<span class="hfc">${PH("sparkle")}${tx("Lowest price seen","أقل سعر شفناه")}</span>`;s.v=`<span style="color:${GR}">${M2(fnd.best.price)}</span> <s class="hst">${M2(fnd.last.price)}</s>`;s.sub=`${cutW(nmI(fnd.item),16)} · <bdi>${esc(nmS(fnd.best.store))}</bdi>${sD(fnd.best.date)}`}
 const d=bestDeal(m),tp=d&&topPick([d]),hot=tp?dHot(tp):"";
 const f={t:tx("Forsa","فرصة"),ic:"fire",sub:d?tx("Best deal now","أفضل صفقة الحين"):tx("No deals yet","ما فيه صفقات للحين"),v:d?esc(nmI(d.name)):"—",line:tp?`<span class="tpk">${PH("shield-check")}${tx("Top pick","أفضل فرصة")}</span>`:d&&d.pct?tx(`${d.pct}% below market`,`أقل ${d.pct}% من السوق`):tx(`${m.deals.length} deals`,`${m.deals.length} صفقة`),
  photo:()=>tile(d&&d.image,"fire"),
  chart:p=>d&&d.market?K.strike(fmt(d.market),fmt(d.price),esc(tp?[`▼ ${d.pct}%`,hot||(dKind(d)=="new"?tx("New","جديد"):esc(nmS(d.source||"")))].join(" · "):(d.source||"")),AMB,p):""};
 // ---- chart pools (Beshr 2026-11-24): each card rotates through its charts from the approved chart pool, built from his real numbers ----
 const sm=a=>a.reduce((x,y)=>x+y,0),LV=m.items.filter(i=>i.g=="Living"||i.g=="Personal"),lvPlan=sm(LV.map(i=>m.planOf(i.k))),lvSpent=sm(LV.map(i=>m.spent[i.k]||0)),allPlan=sm(m.items.map(i=>m.planOf(i.k))),monOut=sm(m.monthEx.map(x=>x.amount)),monIn=sm(m.inc.filter(x=>x.date.startsWith(m.mon)).map(x=>x.amount));
 const MIO=tx("This month","هالشهر"),WC="#FFFFFF",ago=n=>{const x=new Date();x.setDate(x.getDate()-n);return ymd(x)},wk=(a,b)=>{const o={};m.ex.filter(x=>x.date>ago(b)&&x.date<=ago(a)).forEach(x=>o[x.cat]=(o[x.cat]||0)+x.amount);return o};
 const W=[{line:w.line,chart:w.chart,hero:"dots"}];
 if(lvPlan>0){const left=Math.max(0,lvPlan-lvSpent),safe=left/Math.max(1,m.toPay);W.push({line:tx("Safe to spend today","تقدر تصرف اليوم"),chart:p=>K.gauge(cl(left/lvPlan),WC,p,`${M(safe)}<br>${tx("/day to payday","/يوم للراتب")}`)})}
 if(allPlan>0)W.push({line:tx("This month's plan","خطة هالشهر"),chart:p=>K.ring(cl(monOut/allPlan),WC,p,`${M(monOut)}<br>${tx("of","من")} ${M(allPlan)}`)});
 if(monIn>0)W.push({line:MIO,chart:p=>K.twin([[tx("In","دخل"),M(monIn),1,"#4ADE80"],[tx("Out","خرج"),M(monOut),cl(monOut/monIn),WC]],p)});
 const dts=m.debts.filter(x=>x.total>0);if(dts.length)W.push({line:tx("Debt paid","سداد الديون"),chart:p=>K.rows(dts.slice(0,3).map(x=>[cutW(x.name,9),Math.round(x.paid/x.total*100)+"%",WC,cl(x.paid/x.total)]),p)});
 const E=[{line:e.line,chart:e.chart,hero:"bars"}];
 if(m.usual>0){const mx=Math.max(m.todayDaily,m.usual)||1;E.push({line:m.todayDaily<=m.usual?tx("Calmer than usual","أهدى من المعتاد"):tx("Today vs usual","اليوم والمعتاد"),chart:p=>K.twin([[tx("Today","اليوم"),fmt(m.todayDaily),m.todayDaily/mx,ACC.e],[tx("Usual","المعتاد"),fmt(m.usual),m.usual/mx,LN]],p)})}
 // walk-through 2026-11-25: the share ring shows everyday spending only (fixed bills like rent or car payment no longer lead it)
 const MP=new Set(m.items.filter(i=>i.g=="Must pay").map(i=>i.k)),mc=Object.entries(m.spent).filter(([k,v])=>!MP.has(k)&&v>0).sort((a,b)=>b[1]-a[1]);{const monOut=sm(mc.map(x=>x[1]));if(monOut>0&&mc.length){const t2=mc.slice(0,2),cs=[ACC.e,"#8FB0D3"],oth=monOut-sm(t2.map(x=>x[1]));
  E.push({line:tx(`Mostly ${nm(mc[0][0])}`,`أغلبها ${nm(mc[0][0])}`),chart:p=>`<div class="mthl">${tx("This month","هالشهر")}</div>`+K.rows(mc.filter(([k,v])=>Math.round(v/monOut*100)>0).slice(0,3).map(([k,v],i)=>[cutW(/^supermarket$/i.test(k)||nm(k)=="Supermarket"?tx("Groceries","بقالة"):nm(k),9),Math.round(v/monOut*100)+"%",i?"#8FB0D3":ACC.e,v/mc[0][1]]),p)})}}
 if(lvPlan>0){const dn=new Date().getDate(),dl=new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate();E.push({line:lvSpent<=lvPlan?tx(`${RS}${fmt(lvPlan-lvSpent)} left`,`باقي ${RS}${fmt(lvPlan-lvSpent)}`):tx("Over plan","فوق الخطة"),chart:p=>K.track(cl(lvSpent/lvPlan),ACC.e,p,(lvSpent/lvPlan>3?tx(`over ${RS}${fmt(lvSpent-lvPlan)}`,`زاد ${RS}${fmt(lvSpent-lvPlan)}`):tx(`used ${Math.round(lvSpent/lvPlan*100)}%`,`صرفت ${Math.round(lvSpent/lvPlan*100)}%`)),tx(`day ${dn} of ${dl}`,`يوم ${dn} من ${dl}`))})}
 const S=[{line:s.line,chart:s.chart}];
 {const gp=m.G2.filter(g=>g.stores.length>1&&g.stores.at(-1).price>g.best.price).map(g=>[g,g.stores.at(-1).price-g.best.price]).sort((a,b)=>b[1]-a[1]).slice(0,3);
  if(gp.length>1)S.push({line:tx("Lowest vs highest seen","أقل وأعلى سعر شفناه"),chart:p=>K.list(gp.map(([g,v])=>[cutW(nmI(g.item),16),"▼"+RS+p2(v),GR]),p)})}
 {const cnt={};m.G2.forEach(g=>{if(g.best)cnt[g.best.store]=(cnt[g.best.store]||0)+1});const cs=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,3);
  if(cs.length>1)S.push({line:tx("Lowest prices at","أقل الأسعار في"),chart:p=>K.rows(cs.map(([n,v],i)=>[cutW(n,9),String(v),i?LN:ACC.s,v/cs[0][1]]),p)})}
 {const h=m.G2.find(g=>g.hist.length>2);if(h)S.push({line:tx(`${cutW(nmI(h.item),18)} price`,`سعر ${cutW(nmI(h.item),18)}`),chart:p=>K.line(h.hist,ACC.s,p,{area:0,mark:0})})}
 const dRed=d&&(dVerdict(d)||{}).c=="#DC2626";
 // Tabs 6: Forsa glows when its best deal is newer than the last time Forsa was opened
 {let seen=0;try{seen=+localStorage.getItem("f-seen")||0}catch(e){}f.isNew=!!(d&&(d.foundAt||+(d.raw&&d.raw.createdAt)||0)>seen&&!(dVerdict(d)&&dVerdict(d).c=="#DC2626"))}
 if(HOME_PHOTOS&&!d){f.v=`<span style="font-size:18px">${tx("No new deals","ما فيه صفقات جديدة")}</span>`;f.sub=tx("The next hunt brings more","البحث الجاي يجيب أكثر");f.line="";f.photo=()=>tile("","fire")}
 else if(HOME_PHOTOS&&dRed){f.v=`<span style="font-size:18px">${tx("No strong deal today","ما فيه صفقة قوية اليوم")}</span>`;f.sub=tx(m.deals.length==1?"1 deal checked":`${m.deals.length} deals checked`,`فحصنا ${m.deals.length} صفقة`);f.line="";f.photo=()=>tile("","fire")}
 else if(d&&d.market>d.price){f.v=`${M(d.price)} <s class="hst">${M(d.market)}</s>`;const pc=d.pct||Math.round((1-d.price/d.market)*100);const nm=cutW(nmI(d.name),24);f.sub=`<bdi>${nm}${nm.length<esc(nmI(d.name)).length&&!nm.endsWith("…")?"…":""}</bdi> · ${tx(`${pc}% below market`,`أقل ${pc}% من السوق`)}`;f.line=`<span class="hchip"><bdi>${[cutW(nmS(d.source||""),14),dKind(d)=="new"?tx("New","جديد"):tx("Used","مستعمل")].filter(Boolean).join(" · ")}</bdi></span>`}
 // Beshr 2026-11-25 (video 8, option A): Store and Forsa flip through their top 3 offers every 3 s, 2 rounds, then rest on the best one; chart on the right
 const pf=v=>{v=Math.round(+v*100)/100;return "⃁"+v.toLocaleString("en-US",{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2})},
  offV=(p,w,col)=>`<span class="flp" dir="ltr"${col?` style="color:${col}"`:""}>${[...pf(p)].map(c=>`<i>${c}</i>`).join("")}</span> <s class="hst">${pf(w)}</s>`,
  svC=(w,p)=>{const pc=Math.round((w-p)/w*100);return `<div class="osv"><div><b style="color:${GR}">${tx("Save","توفير")} <bdi dir="ltr">${pf(p2(w-p))} · ${pc}%</bdi></b><span class="obar"><u style="width:${pc}%;background:${GR}"></u></span></div></div>`},
  hsOf=x=>{const h=(((x.raw||{}).priceHist)||[]).map(v=>+(v&&v.price)).filter(v=>v>0).slice(-6);return h.length&&h.at(-1)!=x.price?h.concat([x.price]):h},
  fC=x=>{const pc=Math.round((1-x.price/x.market)*100),hs=hsOf(x),ph=tile(x.image,"fire");
   if(hs.length<3)return `<div class="osv">${ph}</div>`;
   const mx=Math.max(x.market,...hs)*1.03,mn=Math.min(...hs)*.95,Y=v=>4+(1-(v-mn)/(mx-mn))*34,X=i=>3+i*98/(hs.length-1);
   return `<div class="osv"><svg width="104" height="42" style="direction:ltr;overflow:visible"><rect x="0" y="${Y(x.market)-5}" width="104" height="10" rx="4" fill="#92400E" opacity=".12"/><polyline points="${hs.map((v,i)=>X(i).toFixed(1)+","+Y(v).toFixed(1)).join(" ")}" fill="none" stroke="#78350F" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(hs.length-1)}" cy="${Y(x.price)}" r="4" fill="#F59E0B"/></svg>${ph}</div>`};
 if(HOME_PHOTOS){
  const so=m.G2.filter(g=>!g.chk&&g.last&&g.best&&g.last.price-g.best.price>=.5&&g.last.store!=g.best.store).sort((a,b)=>(b.last.price-b.best.price)-(a.last.price-a.best.price)).slice(0,3);
  if(so.length>1)s.offers=so.map(g=>({pf:pf(g.best.price),wf:pf(g.last.price),v:offV(g.best.price,g.last.price,GR),/* Beshr 2026-11-26: Home Store offer shows the item photo (like Forsa), saving bar moves under the name */n:`${cutW(nmI(g.item),16)} · <bdi>${esc(nmS(g.best.store))}</bdi>`+(g.photo?(()=>{const pc=Math.round((g.last.price-g.best.price)/g.last.price*100);return `<span class="fbw sg"><b>${tx("Save","توفير")} <bdi dir="ltr">${pf(p2(g.last.price-g.best.price))} · ${pc}%</bdi></b></span>`})():""),ch:()=>g.photo?`<div class="osv">${tile(g.photo,"basket")}</div>`:svC(g.last.price,g.best.price)}));
  const fo=d&&!dRed&&d.market>d.price?[d].concat((()=>{const L0=m.deals.filter(x=>x.status!="saved"&&x.status!="hidden"),LS=L0.filter(dSure);return LS.concat(L0.filter(x=>!LS.includes(x)))})().filter(x=>x!==d&&x.market>x.price&&x.price>0&&x.status!="dismissed"&&!((dVerdict(x)||{}).c=="#DC2626")).sort((a,b)=>(!!dWarn(a)-!!dWarn(b))||(dSure(b)-dSure(a))||((1-b.price/b.market)-(1-a.price/a.market))).slice(0,2)):[];
  if(fo.length>1){f.offers=fo.map(x=>({pf:pf(x.price),wf:pf(x.market),v:offV(x.price,x.market),n:`<bdi>${cutW(nmI(x.name),18)}</bdi> · <bdi>${esc(cutW(nmS(x.source||""),12))}</bdi>`+(dWarn(x)?`<span class="fbw fwn">${PH("warning")}<b>${tx("Very low price · check first","سعر أقل بكثير · تأكد أول")}</b></span>`:hsOf(x).length<3?`<span class="fbw"><b>${tx(`${Math.round((1-x.price/x.market)*100)}% below`,`أقل ${Math.round((1-x.price/x.market)*100)}%`)}</b><span class="obar"><u style="width:${Math.round((1-x.price/x.market)*100)}%;background:#B45309"></u></span></span>`:""),ch:()=>fC(x)}));f.line=`<span class="hchip">${tx("Best deals","أفضل العروض")}</span>`}
  [s,f].forEach(c=>{if(c.offers){c.oi=0;c.v=c.offers[0].v;c.sub=c.offers[0].n}})}
 const F=[{line:f.line,chart:f.chart}];if(tp)f.fixed=1;
 if(d&&d.market>d.price&&d.price)F.push({line:tx("Price vs market","السعر والسوق"),chart:p=>K.track(d.price/d.market,AMB,p,M(d.price),tx("market ","السوق ")+M(d.market))});
 {const cnt={};m.deals.forEach(x=>{const c=dCat(x);cnt[c]=(cnt[c]||0)+1});const cs=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,3),cn=c=>({electronics:tx("Tech","تقنية"),appliances:tx("Home","البيت"),food:tx("Food","أكل")})[c]||(DCAT[c]?tx(DCAT[c][0],DCAT[c][1]):tx("Other","أخرى"));
  if(cs.length>1)F.push({line:tx(`${m.deals.length} deals`,`${m.deals.length} صفقة`),chart:p=>K.rows(cs.map(([c,v])=>[cn(c).slice(0,9),String(v),"#E8A400",v/cs[0][1]]),p)})}
 if(d&&d.pct>0){const sc=Math.max(1,Math.min(10,Math.round(d.pct/5)));F.push({line:sc>=6?tx("Great deal","صفقة ممتازة"):tx("Deal score","تقييم الصفقة"),chart:p=>K.gauge(sc/10,"#E8A400",p,`<b style="font-size:20px;color:${ink}">${sc}</b>/10`)})}
 // ---- more charts (Beshr 2026-11-25 picked the 12 ideas sheet; ones without real data yet are skipped) ----
 const RED="#DC2626",sv=(w,h,b)=>`<svg width="${w}" height="${h}" style="overflow:visible;direction:ltr">${b}</svg>`;
 // W1 money runway: battery = days the balance lasts at the usual daily spend, line = payday
 if(bal>0&&m.usual>0&&m.toPay>0){const days=Math.floor(bal/m.usual),span=Math.max(days,m.toPay)*1.15,ok=days>=m.toPay,fw=Math.max(4,Math.min(1,days/span)*150),px=6+Math.min(1,m.toPay/span)*150;
  W.push({line:days>=m.toPay*2?tx("Lasts well past payday","يكفي لما بعد الراتب"):ok?tx("Lasts ","يكفي ")+dys(days):tx(`Lasts ${days} of ${m.toPay} days`,`يكفي ${days} من ${m.toPay} يوم`),chart:p=>sv(172,50,`<rect x="2" y="12" width="158" height="30" rx="7" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/><rect x="162" y="21" width="5" height="12" rx="2" fill="#fff" fill-opacity=".45"/><rect x="6" y="16" width="${fw*p}" height="22" rx="4" fill="${ok?"#4ADE80":"#F87171"}"/><line x1="${px}" y1="6" x2="${px}" y2="48" stroke="#fff" stroke-dasharray="3 2"/><text x="${px+3}" y="9" fill="#ffffffb0" font-size="9">${tx("payday","الراتب")}</text>`)})}
 // E1 spending calendar: each day this month, darker = spent more
 {const dl=new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate(),dn=new Date().getDate(),dd=Array(dl).fill(0);m.monthEx.forEach(x=>{const i=+x.date.slice(8,10)-1;if(i>=0&&i<dl)dd[i]+=x.amount});const mx=Math.max(...dd.slice(0,dn).map(v=>Math.min(v,(m.usual||v)*3)))||1;
  if(m.monthEx.length>2)E.push({line:tx("Month by day","الشهر يوم بيوم"),chart:p=>sv(172,50,dd.map((v,i)=>{const x=(i%11)*15.6,y=Math.floor(i/11)*17,f=i<dn?.1+.9*Math.min(1,Math.min(v,(m.usual||v)*3)/mx):.04;return `<rect x="${x}" y="${y}" width="13" height="14" rx="3" fill="${ACC.e}" fill-opacity="${i<dn*p+1?f:.04}"/>`}).join(""))})}
 // E2 one split bar: the month split by category
 if(monOut>0&&mc.length>1){const top=mc.slice(0,4),cols=["#0F2A4A","#2F5583","#60A5FA","#93C5FD"],oth=monOut-sm(top.map(x=>x[1]));const segs=top.map((x,i)=>[x[1]/monOut,cols[i],nm(x[0])]).concat(oth>0?[[oth/monOut,"#CBD5E1",tx("Other","أخرى")]]:[]);
  E.push({line:tx("This month by category","الشهر حسب الفئة"),chart:p=>{let x0=0;return sv(172,50,segs.map(([f,c],i)=>{const w=Math.max(2,f*170*p-2),r=`<rect x="${x0}" y="6" width="${w}" height="14" rx="3" fill="${c}"/>`;x0+=f*170*p;return r}).join("")+segs.slice(0,3).map(([f,c,n],i)=>`<circle cx="${i*58+4}" cy="36" r="3.5" fill="${c}"/><text x="${i*58+11}" y="40" font-size="10" fill="${G}">${esc(String(n)).slice(0,7)}</text>`).join(""))}})}
 // E3 pace-vs-plan line removed for good (Beshr 2026-12-04: "don't use them anymore")
 // S1 price going crazy: the item whose price jumped or crashed the most
 {const cz=m.G2.filter(g=>g.hist&&g.hist.length>1&&g.hist[0]>0).map(g=>[g,(g.hist.at(-1)-g.hist[0])/g.hist[0]]).filter(x=>Math.abs(x[1])>=.15).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0];
  if(cz){const [g,r]=cz,up=r>0,c=up?RED:GR;S.push({line:`⚡ ${cutW(nmI(g.item),14)} ${up?"▲":"▼"}${Math.abs(Math.round(r*100))}%`,chart:p=>K.line(g.hist,c,p,{area:0,mark:g.hist.length-1})})}}
 // S2 basket: at the cheapest stores vs the dearest
 {const L2=(m.list||[]).filter(g=>g.best&&g.stores&&g.stores.length),q=g=>Math.max(1,+(m.shopQty||{})[g.k]||1),lo=sm(L2.map(g=>g.best.price*q(g))),hi=sm(L2.map(g=>g.stores.at(-1).price*q(g)));
  if(L2.length&&hi>lo)S.push({line:tx(`Basket: save ${RS}${p2(hi-lo)}`,`السلة: توفير ${RS}${p2(hi-lo)}`),chart:p=>K.twin([[tx("Lowest","الأقل"),M(p2(lo)),lo/hi,GR],[tx("Highest","الأعلى"),M(p2(hi)),1,LN]],p)})}
 // S3 price thermometer: where today's price sits between its lowest and highest
 {const g=m.G2.find(g=>g.last&&g.best&&g.stores&&g.stores.length>1&&g.stores.at(-1).price>g.best.price);if(g){const lo=g.best.price,hi=g.stores.at(-1).price,f=cl((g.last.price-lo)/(hi-lo)),x=4+f*164;
  S.push({line:tx(`${cutW(nmI(g.item),16)} today`,`${cutW(nmI(g.item),16)} اليوم`),chart:p=>sv(172,50,`<defs><linearGradient id="thg"><stop offset="0" stop-color="${GR}"/><stop offset=".5" stop-color="${AMB}"/><stop offset="1" stop-color="${RED}"/></linearGradient></defs><rect x="2" y="20" width="168" height="8" rx="4" fill="url(#thg)"/><path d="M${x},${17} l5,-7 h-10z" fill="${ink}" opacity="${e3(p*2-.5)}"/><text x="${Math.max(34,Math.min(138,x))}" y="5" font-size="10" fill="${ink}" text-anchor="middle" opacity="${e3(p*2-.5)}">${tx("you paid","دفعت")} ${RS}${p2(g.last.price)}</text><text x="2" y="44" font-size="10" fill="${G}">${tx("low","أقل")} ${RS}${p2(lo)}</text><text x="170" y="44" font-size="10" fill="${G}" text-anchor="end">${tx("high","أعلى")} ${RS}${p2(hi)}</text>`)})}}
 // F1 deal score ring (replaces the half gauge)
 {const i=F.findIndex(x=>x.score);if(d&&d.pct>0){const sc=Math.max(1,Math.min(10,Math.round(d.pct/5))),r=21,L=2*Math.PI*r;const ch={line:sc>=6?tx("Great deal","صفقة ممتازة"):tx("Deal score","تقييم الصفقة"),chart:p=>sv(172,50,`<g transform="translate(118,25)"><circle r="${r}" fill="none" stroke="#E8A400" stroke-opacity=".2" stroke-width="7"/><circle r="${r}" fill="none" stroke="#E8A400" stroke-width="7" stroke-linecap="round" stroke-dasharray="${L*sc/10*p} ${L}" transform="rotate(-90)" ${sc>=8?'style="filter:drop-shadow(0 0 4px #F59E0B)"':""}/><text y="6" text-anchor="middle" font-size="17" font-weight="600" fill="${ink}">${sc}</text></g><text x="88" y="30" text-anchor="end" font-size="11" fill="${G}">${tx("out of 10","من 10")}</text>`)};
  const gi=F.findIndex(x=>x.line==ch.line);if(gi>0)F[gi]=ch;else F.push(ch)}}
 // Beshr 2026-11-25 (video 4, "let's try it"): Store and Forsa show a product photo instead of rotating charts. Old pools kept: set HOME_PHOTOS=0 to go back
 const wio=W.find(x=>x.line==MIO);w.pool=HOME_PHOTOS&&bal==null?[{line:"",chart:noEx?()=>"":balPill,hero:"photo"}]:HOME_PHOTOS?[wio||Object.assign({},W[0],{line:MIO})]:W;e.pool=noEx?[{line:"",chart:smsPill,hero:"photo"}]:E;s.pool=HOME_PHOTOS?[{line:s.line,chart:s.offers?()=>s.offers[s.oi].ch():s.photo,hero:"photo"}]:S;f.pool=HOME_PHOTOS?[{line:f.line,chart:f.offers?()=>f.offers[f.oi].ch():f.photo,hero:"photo"}]:f.fixed?F.slice(0,1):F;
 const livingLeft=m.items.filter(i=>i.g=="Living"||i.g=="Personal").reduce((a,i)=>a+m.planOf(i.k)-(m.spent[i.k]||0),0),newDeals=m.deals.filter(x=>x.foundAt>Date.now()-864e5).length;
 const H={w:livingLeft>0?tx(`${RS}${fmt(livingLeft)} living left`,`باقي المعيشة ${RS}${fmt(livingLeft)}`):"",e:m.todayEx.length?m.todayEx.length==1?tx("1 expense today","مصروف واحد اليوم"):tx(`${m.todayEx.length} expenses today`,`${m.todayEx.length} مصاريف اليوم`):tx("Nothing spent today","ما صرفت شي اليوم"),s:m.list.length?(m.list.length==1?tx("1 item on list","غرض واحد بقائمتك"):tx(`${m.list.length} items on list`,`${m.list.length} أغراض بقائمتك`)):tx("Start a list","ابدأ قائمة"),f:newDeals?(newDeals==1?tx("1 new deal today","صفقة جديدة اليوم"):tx(`${newDeals} new deals today`,`${newDeals} صفقة جديدة اليوم`)):""};
 return {w,e,s,f,H}}
// ---------- UI ----------
// v229 R1: one 0.4 s curve for the card timeline and the CSS panels (cubic-bezier .3,.6,.2,1, no overshoot)
const bz=(a,b,c,d)=>x=>{if(x<=0)return 0;if(x>=1)return 1;let lo=0,hi=1,t=x;for(let i=0;i<24;i++){t=(lo+hi)/2;const u=1-t;(3*u*u*t*a+3*u*t*t*c+t*t*t)<x?lo=t:hi=t}const u=1-t;return 3*u*u*t*b+3*u*t*t*d+t*t*t},ezc=bz(.3,.6,.2,1),RMF=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
let OK="",TL={tap:1e9,open:.4,close:1e9,cd:.4},T0=performance.now();const now=()=>(performance.now()-T0)/1000;
function start(m,soft){window._fwOn=0; // v228: a rebuild never leaves the Home heading hidden

 // soft restart after a save (Beshr 2026-11-24: no more jumping to the loading screen): one render loop and one set of page-wide listeners at a time
 const GEN=window._gen=(window._gen||0)+1;(window._docL||[]).forEach(([t,f,c])=>document.removeEventListener(t,f,c));window._docL=[];const dAdd=(t,f,c)=>{document.addEventListener(t,f,c);window._docL.push([t,f,c])};OK="";TL.tap=TL.close=1e9;TL.open=TL.cd=RMF()?.01:.4;
 const C=cards(m),P=build(m),app=document.getElementById("app");const order=(()=>{try{const o=JSON.parse(localStorage.getItem("s-order")||"null");if(Array.isArray(o)&&o.length==4&&["w","e","s","f"].every(k=>o.includes(k)))return o}catch(e){}return ["w","e","s","f"]})(),y0=144;
 let vis=0;try{const q=sessionStorage.getItem("w-quick");sessionStorage.removeItem("w-quick");vis=(+localStorage.getItem("s-visit")||0)+(soft||q?0:1);localStorage.setItem("s-visit",vis)}catch(e){}
 const pool=order.filter(k=>C.H[k]),HK=pool.length?pool[vis%pool.length]:"";
 const APPH=window.APPH||770,HH=order.map(k=>k==HK?142:112);
 // v180 (QA walkthrough): share the empty space under Forsa between the cards (gaps up to 20, cards up to +6 each) so Home looks evenly spaced
 let GAP=8;{const free=APPH-112-(y0+HH.reduce((a,b)=>a+b,0)+GAP*3)-16;if(free>0){const g=Math.min(12,free/3*.6);GAP+=g;const r=Math.min(6,(free-g*3)/4);for(let i=0;i<4;i++)HH[i]+=Math.max(0,Math.floor(r))}}
 const TOPS=order.map((k,i)=>y0+HH.slice(0,i).reduce((a,b)=>a+b+GAP,0));
 const hr=new Date().getHours(),greet=hr<5?tx("Good night","مساء الخير"):hr<12?tx("Good morning","صباح الخير"):hr<18?tx("Good afternoon","مساء الخير"):tx("Good evening","مساء الخير");
 const dstr=new Date().toLocaleDateString(AR?"ar-SA-u-nu-latn-ca-gregory":"en-GB",{weekday:"long",day:"numeric",month:"long"});
 const bandH=TOPS[0]+HH[0]-34,wave=`<svg viewBox="0 0 1572 40" preserveAspectRatio="none"><path d="M0,20 C98,0 295,0 393,20 C491,40 688,40 786,20 C884,0 1081,0 1179,20 C1277,40 1474,40 1572,20 L1572,40 L0,40Z" fill="#16365E"/></svg>`;
 app.innerHTML=`<div id="band" style="height:${bandH}px"><div class="wv wv2">${wave}</div><div class="wv">${wave}</div></div><div class="hd">${m.smsChk.length?`<button class="d chkp" onclick="window._chk&&window._chk()">${PH("info")}${m.smsChk.length==1?tx("1 bank message to check","رسالة بنك للتأكيد"):tx(`${m.smsChk.length} bank messages to check`,m.smsChk.length==2?"رسالتين من البنك تحتاج تأكيد":`${m.smsChk.length} ${m.smsChk.length<=10?"رسائل":"رسالة"} من البنك تحتاج تأكيد`)}</button>`:PUSH.chipOk(m)?`<div class="d pchw" data-d="${esc(dstr)}"><button class="pcb" onclick="window._pushAsk()">${PH("bell")}<span>${tx("Get deal and price alerts?","تبي تنبيه بالعروض والأسعار؟")}</span></button><button class="pcx" aria-label="${tx("Not now","مو الحين")}" onclick="window._pushNo()">${PH("x")}</button></div>`:`<div class="d">${dstr}</div>`}<h1>${greet}${m.name?tx(", ","، ")+esc(m.name):""}</h1></div><div class="tg"><button id="gear" aria-label="${tx("Settings","الإعدادات")}">${PH("gear-six")}</button></div><div class="srch">${PH("magnifying-glass")}<span>${tx("Search or ask","ابحث أو اسأل")}</span><b class="askb">${PH("sparkle")} ${tx("Ask","اسأل")}</b></div>`
  +order.map((k,i)=>{const c=C[k];return `<div class="card c-${k}${c.isNew&&LOOK==2?" hnew":""}" data-k="${k}" style="--acc:${ACC[k]};top:${TOPS[i]}px;height:${HH[i]}px;overflow:hidden"><span class="ctab">${PH(c.ic)}</span>${k=="s"||k=="f"?`<span class="cbk" aria-hidden="true">${PH("caret-left")}</span>`:""}<div class="k">${c.t}${c.isNew&&LOOK==2?`<b class="hnewb">${tx("Just found","توه نازل")}</b>`:""}<span class="tm">${c.line}</span></div><div class="big" dir="auto" style="margin-top:14px;max-width:170px;overflow:hidden;text-overflow:ellipsis;unicode-bidi:plaintext;text-align:${AR?"right":"left"}">${c.v}</div><div class="bsub">${c.sub||""}</div><div class="vz2"></div><div class="pg">${P[k].join("")}</div></div>`}).join("")
  +`<div class="abar${firstStepOn(m.ex)?" first":""}" style="background:none;box-shadow:none;height:84px">${[["plus-circle",firstStepOn(m.ex)?tx("Add first expense","أضف أول مصروف"):tx("Add expense","أضف مصروف"),BLUE],["camera",tx("Add bill","أضف فاتورة"),BLUE],["fire",tx("New hunt","بحث جديد"),BLUE]].filter((_,i)=>abarKeep(firstStepOn(m.ex)).includes(i)).map(([i,l,c])=>`<div class="ab" role="button" tabindex="0" style="gap:6px"><span style="width:52px;height:52px;border-radius:26px;background:#fff;display:grid;place-items:center;color:${c};line-height:0;box-shadow:0 8px 20px -8px rgba(0,0,0,.45)">${PH(i)}</span>${l}</div>`).join("")}</div>`
  +(HK?`<div id="chip" style="position:absolute;left:0;right:0;margin:auto;width:max-content;max-width:330px;top:${order.indexOf(HK)==order.length-1?TOPS[order.indexOf(HK)]-15:TOPS[order.indexOf(HK)]+HH[order.indexOf(HK)]-14}px;z-index:15;background:${HK=="f"?"#FEF3C7":"#EEF2F7"};color:${HK=="f"?"#92400E":NAVY};font-size:13px;font-weight:600;padding:6px 12px;border-radius:14px;white-space:nowrap">${PH("sparkle")} ${C.H[HK]}</div>`:"")
  +`<div id="scrim"></div><div id="sheet" role="dialog"></div>`;
 
 const cardEls=[...document.querySelectorAll(".card")];
 // chart rotation (Beshr 2026-11-24): a different chart each time the app opens or he comes back to it; nothing changes on taps or a timer
 const CUR={},CHG={};order.forEach((k,i)=>{const n=C[k].pool.length;CUR[k]=(vis+i)%n;CHG[k]=0});
 const nextCharts=t=>order.forEach(k=>{if(C[k].pool.length<2)return;CUR[k]=(CUR[k]+1)%C[k].pool.length;CHG[k]=t;const tm=document.querySelector(`.card[data-k="${k}"] .tm`);tm.innerHTML=cc(k).line;fitTm(tm);tm.animate([{opacity:0,transform:"translateY(4px)"},{opacity:1,transform:"none"}],{duration:420,easing:"ease-out"})});
 // Beshr 2026-11-25: charts change only when he leaves the app and comes back (not on taps or page close)
 window._nextCharts=()=>{if(OK)return;try{localStorage.setItem("s-visit",(+localStorage.getItem("s-visit")||0)+1)}catch(e){}nextCharts(now());setTimeout(()=>window._fitCards&&window._fitCards(),60)};
 if(!window._visH){window._visH=1;let hid=0;document.addEventListener("visibilitychange",()=>{if(document.hidden){hid=1;window._chartPick={}}else if(hid){hid=0;window._nextCharts&&window._nextCharts();const sh=document.getElementById("sheet");if(window._rebuild&&!(sh&&sh.classList.contains("on")))window._rebuild()}})}
 const cc=k=>C[k].pool[CUR[k]];order.forEach(k=>{document.querySelector(`.card[data-k="${k}"] .tm`).innerHTML=cc(k).line});
 // Beshr 2026-11-25: text fits its box: one line if it fits at 18px+, else two lines (16px+) with the 2nd line's bottom lined up with the chart/price beside it, else it slides sideways (marquee) so it can be read
 const fitBig=b=>{if(!b)return;window._mqOff(b);b.style.transform="";const base=parseFloat(b.dataset.fs||(b.dataset.fs=getComputedStyle(b).fontSize)),vz=b.parentElement.querySelector(".vz2")||b.nextElementSibling,cr=b.parentElement.getBoundingClientRect(),br=b.getBoundingClientRect();let bots=[];
  if(vz&&vz.firstElementChild){let L=1e9,R=-1e9;vz.querySelectorAll("*").forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.width<cr.width*.9&&e.textContent.trim()){L=Math.min(L,r.left);R=Math.max(R,r.right);if(!e.firstElementChild)bots.push(r.bottom)}});
   // room up to the chart beside it; in Arabic the chart is on the left (2026-11-25: names were cut to 120pt and slid in Arabic)
   const ks=cr.width/(b.parentElement.offsetWidth||cr.width)||1,room=(AR?br.right-R:L-br.left)/ks-10;if(L<1e9)b.style.maxWidth=Math.max(120,Math.min((window.AW||393)-223,room))+"px"}
  b.style.textOverflow="clip";const one=f=>{b.style.fontSize=f+"px";b.style.whiteSpace="nowrap";b.style.lineHeight="";return b.scrollWidth<=b.clientWidth+1},
  two=f=>{b.style.fontSize=f+"px";b.style.whiteSpace="normal";b.style.lineHeight="1.15";return b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=f*1.15*2+2};
  for(let f=base;f>=18;f--)if(one(f))return;
  for(let f=Math.min(base,22);f>=16;f--)if(two(f)){const bb=b.getBoundingClientRect().bottom-f*.2;let best=null;bots.forEach(y=>{const d=y-bb;if(d>=-2&&d<=28&&(best==null||d>best))best=d});
   if(best&&b.getBoundingClientRect().bottom+best<=cr.bottom-10)b.style.transform=`translateY(${Math.round(best)}px)`;return}
  one(18);window._mq(b)};
 const fitTm=tm=>{if(!tm)return;const k=tm.parentElement;tm.style.fontSize="";for(let f=13;f>=10&&k.scrollWidth>k.clientWidth+1;f-=.5)tm.style.fontSize=f+"px"};
 window._fitCards=()=>document.querySelectorAll("#app .card").forEach(c=>{fitBig(c.querySelector(".big"));fitTm(c.querySelector(".tm"))});
 window._fitCards();if(document.fonts)document.fonts.ready.then(()=>window._fitCards&&window._fitCards());
 // rotating offers (video 8 A). Beshr 2026-11-25 10:02: not on every tab change; one gentle flip every 5 minutes while Home is on screen; Forsa 0.4 s after Store; still with Reduce Motion
 {const RM=matchMedia("(prefers-reduced-motion: reduce)").matches,show=(el,c,o)=>{const b=el.querySelector(".big"),fl=b.querySelector(".flp"),nx=[...o.pf];
   if(!fl||fl.children.length!=nx.length)b.innerHTML=o.v;else{[...fl.children].forEach((sp,i)=>{if(sp.textContent!=nx[i])setTimeout(()=>{sp.classList.add("go");setTimeout(()=>{sp.textContent=nx[i];sp.classList.remove("go")},180)},i*60)});const st=b.querySelector("s");if(st)st.textContent=o.wf}
   el.querySelector(".bsub").innerHTML=o.n;{const nb=el.querySelector(".hnewb");if(nb){nb.style.display=c.oi?"none":"";el.classList.toggle("hnew",!c.oi)}}const vz=el.querySelector(".vz2");if(vz)vz.innerHTML=o.ch();fitBig(b)};
  window._offNext=()=>{if(RM||GEN!=window._gen)return;["s","f"].filter(k=>C[k].offers).forEach((k,j)=>setTimeout(()=>{const el=document.querySelector(`#app .card[data-k="${k}"]`);if(!el||OK)return;const c=C[k];c.oi=(c.oi+1)%c.offers.length;show(el,c,c.offers[c.oi])},350+j*400))};clearInterval(window._offT);window._offT=setInterval(()=>{if(!document.hidden&&!OK)window._offNext()},300000)}
 try{document.fonts.ready.then(()=>cardEls.forEach(c=>c._al=null));addEventListener("resize",()=>cardEls.forEach(c=>c._al=null))}catch(e){}
 function render(){if(GEN!=window._gen)return;const t=now();
  const op=t<TL.tap?0:t<TL.close?ezc((t-TL.tap)/TL.open):1-ezc((t-TL.close)/TL.cd),closing=t>=TL.close,since=t-TL.tap;
  cardEls.forEach((c,i)=>{const k=c.dataset.k,f=k==OK,ht=TOPS[i],h0=HH[i],FP=k=="f"||k=="s",PT=FP?0:86,PB=FP?APPH:APPH-20,vz=c.querySelector(".vz2"),pg=c.querySelector(".pg");
   if(f){c.style.top=lerp(ht,PT,op)+"px";c.style.height=lerp(h0,PB-PT,op)+"px";c.style.zIndex=20;c.style.borderRadius=lerp(14,FP?0:22,op)+"px";if(FP){const sc=document.getElementById("app").getBoundingClientRect().width/(window.AW||393)||1,off=Math.max(0,(document.documentElement.clientWidth/sc-(window.AW||393))/2);c.style.left=c.style.right=lerp(16,-off-1,op)+"px";const pd=Math.max(0,off-84)*op;c.style.paddingLeft=c.style.paddingRight=pd?14+pd+"px":"";c.style.setProperty("--cp",pd+"px")};c.style.boxShadow=op>0?`0 20px 40px -20px rgba(0,0,0,${.25*op})`:"none"}
   else{c.style.opacity=closing&&OK?1:1-cl(op/0.45)}
   c.style.overflowY=f&&op>=1&&!closing?"auto":"hidden";
   {const fo=f&&FP?1-cl(op/0.4):1,bk=c.querySelector(".cbk");if(bk){bk.style.opacity=f&&FP?cl((op-0.5)/0.4):0;c.querySelector(".ctab").style.opacity=f&&FP?1-cl((op-0.4)/0.3):1}c.querySelector(".big").style.opacity=fo;{const bs=c.querySelector(".bsub");if(bs)bs.style.opacity=fo}c.querySelector(".tm").style.opacity=fo;vz.style.opacity=fo}
   const Q=cc(k),isB=Q.hero=="bars",isD=Q.hero=="dots",XR=(window.AW||393)-220,W=f?lerp(172,isB?(window.AW||393)-64:isD?172*1.85:172*1.35,op):172,H=f&&isB?lerp(46,120,op):46,X=AR?16:f?lerp(XR,16,op):XR,AL=c._al||(c._al=(()=>{const bg=c.querySelector(".big"),bs=c.querySelector(".bsub"),fs=parseFloat(getComputedStyle(bg).fontSize)||30,t=Math.round(bg.offsetTop+.23*fs),bt=bs&&bs.offsetHeight?bs.offsetTop+bs.offsetHeight-2:bg.offsetTop+bg.offsetHeight;const h=Math.max(30,bt-t),ph=Math.max(52,Math.min(56,h)),lim=h0-8,ov=Math.max(0,t+h/2+ph/2-lim);return {t:t-ov,h,ph}})()),Y=f?lerp(AL.t,98,op):AL.t;
   // Beshr 2026-11-26 "align text and icons": a closed card's chart/photo spans exactly from the number's top to the bottom of the line under it
   vz.classList.toggle("vzh",!(f&&op>0));if(!f||op<=0)vz.style.setProperty("--ph",AL.ph+"px");
   Object.assign(vz.style,{left:X+"px",top:Y+"px",width:W+"px",height:(f?lerp(AL.h,H+4,op):AL.h)+"px",alignItems:f&&op>0&&!isB?"flex-start":"flex-end"});
   const p=ez((t-CHG[k])/0.7);if(CHG[k]&&t-CHG[k]<0.35)vz.style.opacity=(+vz.style.opacity||0)*ez((t-CHG[k])/0.35);{const _h=Q.hero=="photo"?Q.chart():isB?Q.chart(p,{w:W,h:H,gap:lerp(5,10,f?op:0)}):`<div style="zoom:${f?lerp(1,isD?1.85:1.35,op):1}">${Q.chart(p)}</div>`;if(vz._h!==_h){vz._h=_h;vz.innerHTML=_h}};
   // video 4: Home shows number + one line only; Wallet/Expenses charts appear as the card opens
   if(HOME_PHOTOS&&(k=="w"||k=="e")&&f)vz.style.opacity=Math.max(0,1-op*2.5); // tab top tip + chart below replace the header chart (2026-11-25 mix)
   pg.style.top=lerp(h0,FP?44:HOME_PHOTOS&&(k=="w"||k=="e")?118:isB?232:isD?200:186,f?op:0)+"px";
   // v228: the page box and its content fade in together (no empty grey box), and on close the content stays and fades with the shrinking card (no empty navy block)
   pg.style.opacity=!f?0:closing?ez(cl((op-0.05)/0.45)):ez(cl((since-0.12)/0.25));pg.querySelectorAll(":scope>*").forEach((e,n)=>{const q=!f?0:closing?1:cl((since-0.12)/0.25);e.style.opacity=ez(q);e.style.transform=`translateY(${(1-ez(q))*10}px)`})});
  const fade=1-cl(op/0.45);document.querySelector(".srch").style.opacity=fade;document.querySelector(".abar").style.opacity=fade;document.querySelector(".hd").style.opacity=window._fwOn?0:OK=="s"||OK=="f"?1-cl(op/0.25):1;
  const ch=document.getElementById("chip");if(ch){const hc=document.querySelector(`.card[data-k="${HK}"]`),A=HK=="f"?AMB:BLUE,u=t-0.5,v=Math.max(0,u-0.4),g=ez(u/0.4)*(0.7+0.3*Math.cos(2*Math.PI*v/1.2)*Math.exp(-v/1.2)),al=n=>Math.round(Math.min(255,Math.max(0,n*g))).toString(16).padStart(2,"0");
   ch.style.opacity=(u<0||op>0.02)?0:1;ch.style.boxShadow=`0 0 0 1px ${A}88,0 0 ${16*g}px ${A}${al(170)}`;if(op==0)hc.style.boxShadow=`0 0 0 ${1.5*g}px ${A}${al(200)},0 10px ${30*g}px -6px ${A}${al(150)}`;else if(HK!=OK)hc.style.boxShadow="none"}
  if(t>TL.close+TL.cd){OK="";TL.tap=TL.close=1e9;cardEls.forEach(c=>{c.style.zIndex="";c.style.boxShadow="none";c.scrollTop=0})}
  requestAnimationFrame(render)}
 requestAnimationFrame(render);
 cardEls.forEach(c=>c.addEventListener("click",ev=>{const t=now();
  const row=ev.target.closest(".bg");if(row&&OK){const lv=(+row.dataset.lv+1)%(row.querySelector(".l3>div").innerHTML.trim()?3:2);row.dataset.lv=lv;return}
  if(ev.target.closest(".mtip,.mdet,.mch,.xadd,.tbtn,a,.swp,.ftabs,.fgo,.dnut,.dleg,.ebars,.mnav,.fkind,.achips,.sbx"))return; // v223: taps in the Store search bar (incl. the camera and its hidden file input) never close the card
  if(!OK){if(c.dataset.k=="f"){try{localStorage.setItem("f-seen",Date.now())}catch(e){}c.classList.remove("hnew");const nb=c.querySelector(".hnewb");if(nb)nb.remove()}if(c.dataset.k=="f"&&window._fDaily&&window._fDaily())return;OK=c.dataset.k;window.track&&window.track("open","home",{w:"wallet",e:"expenses",s:"store",f:"forsa"}[OK]);TL.tap=t;TL.close=1e9;c.scrollTop=0;return}
  if(OK==c.dataset.k&&t>TL.tap+TL.open&&TL.close>1e8){const go=()=>{TL.close=now()};if(c.scrollTop>4){c.scrollTo({top:0,behavior:"smooth"});setTimeout(go,280)}else go()}}));
 // ---- Forsa: list + swipe mode ----
 try{document.documentElement.style.setProperty("--fire",PHurl("fire"))}catch(e){}
 { const fc=document.querySelector('.card[data-k="f"]');let FT=fTabs(m),ti=0,q=[],qAll=[],fk="",fcat="",dMode=0;
  app.insertAdjacentHTML("beforeend",`<div id="fw" aria-hidden="true"><div class="cwh"><button class="cwb" aria-label="${tx("Back","رجوع")}">${PH("caret-left")}</button><b class="cwt"></b><span class="cwn"></span></div><div class="achips fwch"></div><div class="swp"><div class="deck"></div><div class="swb" dir="ltr"><button class="sx" aria-label="${tx("Skip","تخطَّ")}">${PH("x")}</button><button class="sk" aria-label="${tx("Add","أضف")}">${PH("heart")}</button></div><p class="swh">${tx("Right adds, left skips","يمين للإضافة، يسار للتخطي")}</p></div></div>`);
  app.insertAdjacentHTML("beforeend",`<div id="fdim" aria-hidden="true"></div>`);const fd=document.getElementById("fdim"); // v228: dims Home under the Forsa sheet
  const fw=document.getElementById("fw"),deck=fw.querySelector(".deck"),kept=fc.querySelector(".kept"),kn=fc.querySelector(".keptn"),go=fc.querySelector(".fgo");
  const left=()=>{fw.querySelector(".cwn").textContent=dMode==2?"":tx(`${q.length} left`,`باقي ${q.length}`)};
  const tab=i=>{ti=i;const ids=new Set(FT[i].list.filter(d=>d.status!="saved"&&d.status!="hidden").map(d=>d.id));fc.querySelectorAll(".ftabs [data-ft]").forEach(b=>b.classList.toggle("on",+b.dataset.ft==i));
   go.querySelector(".fgot").textContent=ids.size?(ids.size==1?tx("Swipe 1 deal","اسحب صفقة واحدة"):tx(`Swipe ${ids.size} deals`,`اسحب ${ids.size} صفقات`)):i&&!FT[i].list.length?tx("Looking for deals… results soon","ندوّر لك… النتائج قريب"):tx("All caught up","خلصت الصفقات");go.disabled=!ids.size};
  fc.querySelector(".ftabs").addEventListener("click",ev=>{const b=ev.target.closest("[data-ft]");if(!b)return;ev.stopPropagation();
   // v191: tap × on the open hunt tab to stop that hunt (instant, 6 s Undo)
   if(ev.target.closest(".fx")&&b.classList.contains("on")&&OK){const t=FT[+b.dataset.ft].t,old=Object.assign({},m.hunt),h=Object.assign({},m.hunt);h.terms=(h.terms||[]).filter(x=>x.toLowerCase()!=t.toLowerCase());m.hunt=h;
    put("settings","hunt",h).catch(e=>failT("save",e));b.remove();tab(0);const pu=fc.querySelector(".fundo");if(pu)pu.remove();
    fc.querySelector(".ftabs").insertAdjacentHTML("afterend",`<button class="aundo fundo">${tx("Hunt removed · Undo","انحذف البحث · تراجع")}</button>`);const u=fc.querySelector(".fundo");clearTimeout(window._fuT);window._fuT=setTimeout(()=>u.remove(),6000);
    u.onclick=e=>{e.stopPropagation();u.remove();m.hunt=old;put("settings","hunt",old).then(()=>{try{sessionStorage.setItem("f-newhunt",t)}catch(_){}reload()},e=>failT("save",e))};return}
   tab(+b.dataset.ft)});
  fc.querySelector(".fnew").onclick=ev=>{ev.stopPropagation();ACT[2]()};
  // New / Used switch: hunt tabs, swipe deck and Added list all follow it
  const showKept=()=>{const l=m.deals.filter(x=>x.status=="saved");kn.textContent=l.length;const cur=kept.querySelector(".akw");kept.innerHTML=addedHTML(l,cur&&cur.dataset.kind)};
  const face=d=>{const r=d.raw||{},comps=+r.comps||0,save=d.market>d.price?d.market-d.price:0,paid=+r.paid||0,
    base=paid&&d.price<paid?tx(`You paid ${RS}${fmt(paid)}${r.paidStore?" at "+esc(r.paidStore):""}. ${RS}${fmt(paid-d.price)} less here.`,`دفعت ${RS}${fmt(paid)}${r.paidStore?" في "+esc(r.paidStore):""}. هنا أقل بـ ${RS}${fmt(paid-d.price)}.`)
     :d.pct>=25&&dKind(d)=="used"&&!dWarn(d)?tx(`Rare: ${d.pct}% under usual${comps?`, vs ${comps} similar ads`:""}.`,`نادر: أقل ${d.pct}% من المعتاد${comps?`، مقارنة بـ ${comps} إعلان مشابه`:""}.`)
     :d.pct>0&&dKind(d)=="new"&&dConf(d)!="high"?tx(`${esc(nmS(d.source||"Store"))}: ${d.pct}% off old price. New, warranty.`,`${esc(nmS(d.source||"المتجر"))}: أقل ${d.pct}% من سعره السابق. جديد وبضمان.`)
     :d.pct>0&&dKind(d)=="new"?tx(`${esc(nmS(d.source||"Store"))}: ${d.pct}% off usual price${comps>2?`, vs ${comps-1} other stores`:comps==2?", vs 1 other store":""}. New, warranty.`,`${esc(nmS(d.source||"المتجر"))}: أقل ${d.pct}% من المعتاد${comps>2?`، مقارنة بـ ${comps-1} متاجر ثانية`:comps==2?"، مقارنة بمتجر ثاني":""}. جديد وبضمان.`)
     :d.pct>0&&(dVerdict(d)||{}).c=="#DC2626"?tx("Near market price. Compare first.","قريب من سعر السوق. قارن قبل الشراء."):d.pct>0?tx(`Good price${comps?` vs ${comps} similar ads`:""}. Check condition first.`,`سعر حلو${comps?` مقارنة بـ ${comps} إعلان مشابه`:""}. تأكد من الحالة أول.`)
     :d.offer?esc(d.offer):tx("New find from your hunt.","لقطة جديدة من بحثك."),
    // Beshr 2026-11-25: buying advice, one line first, the rest on tap. Only from real data: price history and other live ads for the same item
    hist=(Array.isArray(r.priceHist)?r.priceHist:[]).filter(h=>h&&+h.price>0&&Date.now()-new Date(h.date)<=30*864e5),drops=hist.reduce((a,h,i)=>a+(i&&+h.price<+hist[i-1].price?1:0),0),
    fall=drops>=2&&hist.length&&+hist[hist.length-1].price<+hist[0].price?tx(`<b>Wait: price falling.</b> Down ${drops}× in 30 days.`,`<b>انتظر: السعر ينزل.</b> نزل ${drops==2?"مرتين":drops+" مرات"} في 30 يوم.`):"",
    pk=String(r.pricedAs||"").toLowerCase(),yr=t=>(String(t||"").match(/\b(19|20)\d{2}\b/)||[""])[0],
    // same item = the hunter's own priced-as key (model, storage, condition), same year for cars (Quality: dFam is too loose)
    alt=pk?m.deals.filter(x=>x!==d&&x.status!="hidden"&&x.price>0&&x.price<d.price*.95&&String((x.raw||{}).pricedAs||"").toLowerCase()==pk&&yr(x.title)==yr(d.title)).sort((a,b)=>a.price-b.price)[0]:null,
    same=alt?tx(`<b>Same item cheaper:</b> ${M(alt.price)}${alt.source?" on <bdi>"+esc(alt.source)+"</bdi>":""}.`,`<b>نفس الغرض أرخص:</b> ${M(alt.price)}${alt.source?" في <bdi>"+esc(alt.source)+"</bdi>":""}.`):"",
    tips=[fall,same,base].filter(Boolean).filter((t,i,a)=>!(a.length>1&&t==tx("New find from your hunt.","لقطة جديدة من بحثك."))),hint=tips[0]+(tips.length>1?` <button class="dkmore" data-more="${esc(tips.slice(1).join("<br>"))}">${tx(`+${tips.length-1} more tip${tips.length>2?"s":""}`,`+ ${tips.length-1} ${tips.length>2?"نصائح":"نصيحة"}`)}</button>`:"");
   const pic=d.image?`<div class="dkim" style="--bg:url('${esc(d.image)}')"><img src="${esc(d.image)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('noimg');this.remove()"></div>`:`<div class="dkim noimg"></div>`;
   return `<div class="dk">${pic}<div class="dkb"><div class="dkr"><b class="dkn">${esc(nmI(d.name))}</b>${d.pct?`<span class="dkpc">▼ ${d.pct}%</span>`:""}</div><div class="vrow dkv">${d.source?`<i class="cnd src">${esc(nmS(d.source))}</i>`:""}${dKind(d)=="used"?`<i class="cnd${dCond(d)[1]?" bad":""}">${dCond(d)[0]}</i>`:`<i class="cnd">${tx("New","جديد")}</i>`}${d.city?`<i class="cnd src">${esc(nmS(d.city))}</i>`:""}</div>
    <div class="dkp">${d.price?M(d.price):""}${d.market?` <s>${M(d.market)}</s>`:""}</div>${d.market&&d.price?`<div class="dkbar"><i style="width:${Math.max(8,Math.min(100,d.price/d.market*100))}%"></i></div><div class="dkl"><span>${tx("Price","السعر")}</span>${save?((dVerdict(d)||{}).c=="#DC2626"?`<span>${tx(`Only ${Math.round(save/d.market*100)}% under market`,`أقل من السوق بـ ${Math.round(save/d.market*100)}% بس`)}</span>`:`<b>${tx("Save","توفير")} ${M(save)}</b>`):""}<span>${dKind(d)=="new"&&dConf(d)!="high"?tx("Was","كان"):tx("Market","السوق")}</span></div>`:""}
    ${wLine(d)}${vChip(d)?`<div class="vrow" style="margin-top:8px">${vChip(d)}</div>`:""}<p class="dkh">${PH("sparkle")}<span>${hint}</span></p></div><i class="stamp keep">${tx("ADD","أضف")}</i><i class="stamp drop">${tx("SKIP","تخطَّ")}</i></div>`};
  const draw=()=>{deck.innerHTML=q.length?q.slice(0,3).map(face).reverse().join(""):`<div class="empty dkend">${dMode>=2?"":tx("All caught up. New deals at next hunt.","خلصت. الجديد مع البحث الجاي.")}</div>`;
   [...deck.querySelectorAll(".dk")].reverse().forEach((el,i)=>{el.style.transform=`translateY(${i*12}px) scale(${1-i*.05})`;el.style.zIndex=10-i});fw.querySelector(".swb").style.visibility=fw.querySelector(".swh").style.visibility=q.length?"":"hidden";left();deck.querySelectorAll(".dkn").forEach(n=>{n.style.whiteSpace="normal";const lh=parseFloat(getComputedStyle(n).lineHeight)||26;if(n.scrollHeight>lh*2+2||n.scrollWidth>n.clientWidth+1){n.style.whiteSpace="nowrap";window._mq(n)}})};
  const save=(d,st)=>{const raw=Object.assign({},d.raw);delete raw.id;delete raw.shared;raw.status=st;put("deals",d.id,raw).catch(e=>failT("save",e));fAct(d.id,st)};
  const fling=(dir)=>{const el=[...deck.querySelectorAll(".dk")].pop(),d=q[0];if(!el||!d)return;const w=dir>0?1:-1;
   el.style.transition="transform .32s cubic-bezier(.3,.6,.2,1),opacity .32s";el.style.transform=`translate(${w*460}px,-30px) rotate(${w*22}deg)`;el.style.opacity="0";
   q.shift();qAll=qAll.filter(x=>x!==d);d.status=w>0?"saved":"hidden";save(d,d.status);window.track&&window.track(w>0?"save":"hide","forsa",d.kind||"");
   if(w>0){const ke=fc.querySelector(".kempty");if(ke)ke.remove();showKept()}
   FT.forEach((t,i)=>{const b=fc.querySelector(`.ftabs [data-ft="${i}"] span`);if(b)b.textContent=t.list.filter(x=>x.status!="saved"&&x.status!="hidden").length});
   try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}if(dMode==3){toast(w>0?tx("Kept · next tomorrow","انحفظت · الجاية بكرة"):tx("Skipped · next tomorrow","تخطيتها · الجاية بكرة"));setTimeout(()=>{fwEnd();try{sessionStorage.removeItem("w-ui")}catch(e){}start(model(m._R),1)},420);return}
   if(dMode==2){setTimeout(()=>fw.querySelector(".cwb").click(),380);return}setTimeout(()=>{chips();draw();deck.querySelectorAll(".dk").forEach(x=>{x.style.transition="transform .25s cubic-bezier(.3,.6,.2,1)"})},300)};
  fw.querySelector(".sk").onclick=()=>fling(1);fw.querySelector(".sx").onclick=()=>fling(-1);
  const fch=fw.querySelector(".fwch"),cnm=c=>DCAT[c]?tx(DCAT[c][0],DCAT[c][1]):(c=="other"?tx("Other","أخرى"):esc(c.charAt(0).toUpperCase()+c.slice(1)));
  // Beshr 2026-11-25: filter chips on the swipe view: All / Used / New, then categories
  const chips=()=>{const byK=qAll.filter(d=>!fk||dKind(d)==fk),cats={};byK.forEach(d=>{const c=dCat(d);cats[c]=(cats[c]||0)+1});if(fcat&&!cats[fcat])fcat="";
   fch.innerHTML=[["",tx("All","الكل"),qAll.length],["used",tx("Used","مستعمل"),qAll.filter(d=>dKind(d)=="used").length],["new",tx("New","جديد"),qAll.filter(d=>dKind(d)=="new").length]].map(([x,n,c])=>`<button data-fk="${x}" class="${x==fk?"on":""}">${n} <i>${c}</i></button>`).join("")
    +`<span class="fwsep"></span>`+Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([c,n])=>`<button data-fc="${esc(c)}" class="${c==fcat?"on":""}">${cnm(c)} <i>${n}</i></button>`).join("");
   q=byK.filter(d=>!fcat||dCat(d)==fcat)};
  fch.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;if(b.dataset.fk!=null){fk=b.dataset.fk;fcat=""}else fcat=fcat==b.dataset.fc?"":b.dataset.fc;chips();draw();deck.animate([{opacity:.4},{opacity:1}],{duration:200})});
  // Beshr 2026-11-25: liked/skipped deals never come back. Kept in settings/forsa (+ phone cache) so a hunt rewrite can't undo it
  const fSave=()=>{const F=m.fset,ks=Object.keys(F.acted);ks.slice(0,Math.max(0,ks.length-400)).forEach(k=>delete F.acted[k]);m._R.set.forsa=F;try{saveCache(m._R)}catch(e){}put("settings","forsa",F).catch(()=>{})};
  const fAct=(id,st)=>{m.fset.acted[id]=st;const r=m._R.by.deals.find(x=>x.id==id);if(r)r.status=st;fSave()};
  // v229 R1: the Forsa sheet grows out of its card (clip-path from the card rect, physical left/right so AR works) and shrinks back into it. State lives on #fw (_t timer), nothing global except the v228 _fwOn heading flag, which every close path resets.
  const EZ="cubic-bezier(.3,.6,.2,1)",MS=400,fwSrc=()=>{const a=document.querySelector(".card[data-k=f]"),g=fc.querySelector(".fgo");return OK=="f"&&g?g:a};
  const fwRect=()=>{const el=fwSrc(),a=el&&el.getBoundingClientRect(),c=fw.getBoundingClientRect(),k=c.width/fw.offsetWidth||1;if(!a||!a.width||!a.height)return"inset(60% 50% 40% 50% round 14px)";return `inset(${(a.top-c.top)/k}px ${(c.right-a.right)/k}px ${(c.bottom-a.bottom)/k}px ${(a.left-c.left)/k}px round 14px)`};
  const fwEnd=()=>{clearTimeout(fw._t);fw._t=0;if(fw.isConnected)window._fwOn=0; /* a stale timer of a replaced #fw must not touch the new sheet's flag */fd.classList.remove("on");fw.classList.remove("on","grow","shut");fw.style.clipPath="";fw.style.opacity="";fw.style.transition="";fw.setAttribute("aria-hidden","true")};
  const fwOpen=()=>{clearTimeout(fw._t);fw.style.transition="none";fw.style.opacity="";fw.classList.remove("shut");fw.classList.add("on","grow");fw.setAttribute("aria-hidden","false");if(RMF()){fw.style.clipPath="";fw.classList.remove("grow");return}
   fw.style.clipPath=fwRect();fw.offsetWidth;fw.style.transition=`clip-path ${MS}ms ${EZ}`;fw.style.clipPath="inset(0px 0px 0px 0px round 0px)";requestAnimationFrame(()=>fw.classList.remove("grow"))};
  const fwShut=()=>{fd.classList.remove("on");window._fwOn=0;clearTimeout(fw._t);if(RMF()){fwEnd();return}
   fw.classList.add("shut");fw.style.transition=`clip-path ${MS}ms ${EZ},opacity .26s ease`;fw.style.clipPath=fwRect();fw.style.opacity="0";fw._t=setTimeout(fwEnd,MS+40)}; // content fades out first, the box fades into the real card at the end // timer fallback: no transitionend needed
  const openFw=(list,title,daily)=>{qAll=list.slice();fk=fcat="";chips();dMode=daily;fch.style.display=daily>=2?"none":"";fw.querySelector(".cwt").innerHTML=title;draw();
   const sc=app.getBoundingClientRect().width/(window.AW||393)||1,off=Math.max(0,(document.documentElement.clientWidth/sc-(window.AW||393))/2);fw.style.left=fw.style.right=-off+"px";fd.style.left=fd.style.right=-off+"px";fd.classList.add("on");window._fwOn=1;fwOpen()};
  go.onclick=ev=>{ev.stopPropagation();const l=FT[ti].list.filter(d=>d.status!="saved"&&d.status!="hidden");if(l.length)openFw(l,FT[ti].n,0)};
  // Beshr 2026-11-25: tapping Forsa on Home opens the single best match right now (the next best once that one is swiped); after it, the normal Forsa page
  // Beshr 2026-11-25: once a day the first Forsa tap on Home shows today's best deal to keep or skip; other taps open Forsa
  // JC-015: a tapped push opens this deal on top of the Forsa deck (false if it was already saved/hidden/gone)
  window._pushDeal=id=>{const d=m.deals.find(x=>String(x.id)==String(id));if(!d||d.status=="saved"||d.status=="hidden")return false;openFw([d].concat(FT[0].list.filter(x=>x!==d&&x.status!="saved"&&x.status!="hidden")),FT[0].n,0);return true};
  window._fDaily=()=>{const b=bestDeal(m);if(!b||(dVerdict(b)||{}).c=="#DC2626"||m.fset.daily==m.today)return false;m.fset.daily=m.today;fSave();window.track&&window.track("daily","forsa",b.kind||"");openFw([b],PH("sparkle")+" "+tx("Today's best deal","أفضل صفقة اليوم"),3);return true};
  window._fBest=()=>{const b=bestDeal(m);if(b)openFw([b],tx("Best match now","أفضل لقطة الحين"),2)};
  fw.querySelector(".cwb").onclick=()=>{fwShut();tab(ti)};
  let x0=null,dx=0,top=null;
  deck.addEventListener("pointerdown",e=>{if(e.target.closest(".dkmore"))return;top=[...deck.querySelectorAll(".dk")].pop();if(!top)return;x0=e.clientX;dx=0;top.style.transition="none";deck.setPointerCapture(e.pointerId)});
  deck.addEventListener("pointermove",e=>{if(x0==null)return;dx=e.clientX-x0;top.style.transform=`translateX(${dx}px) rotate(${dx/18}deg)`;top.querySelector(".keep").style.opacity=cl(dx/90);top.querySelector(".drop").style.opacity=cl(-dx/90)});
  const up=()=>{if(x0==null)return;x0=null;if(Math.abs(dx)>90)fling(dx>0?1:-1);else{top.style.transition="transform .25s cubic-bezier(.3,.6,.2,1)";top.style.transform="";top.querySelectorAll(".stamp").forEach(s=>s.style.opacity=0)}};
  deck.addEventListener("pointerup",up);deck.addEventListener("pointercancel",up);setTimeout(()=>{let i0=0;try{const nh=sessionStorage.getItem("f-newhunt");if(nh){sessionStorage.removeItem("f-newhunt");const j=FT.findIndex(t=>t.t&&t.t.toLowerCase()==nh.toLowerCase());if(j>0)i0=j}}catch(e){}tab(i0)}); }
 // ---- writes ----
 const toast=window._toast=(msg,ms,key)=>{ms=ms||1900;if(key)app.querySelectorAll(".toast").forEach(t=>{if(t.dataset.tk==key)t.remove()});app.insertAdjacentHTML("beforeend",`<div class="toast"${key?` data-tk="${esc(key)}"`:""} style="animation-duration:${ms-100}ms">${msg}</div>`);const el=app.querySelector(".toast:last-child");setTimeout(()=>el.remove(),ms)};
 // v221 show the errors: one toast per failure type per minute, with cause + fix (wording and rules in wlogic.js, tested)
 const gate=WL.makeGate(60000);
 const errTx=(kind,e)=>{const t=WL.errText(kind,e,navigator.onLine);return AR?t.ar:t.en};
 const failT=window._fail=(kind,e)=>{try{wlog("fail "+kind,e);if(e&&e.code=="conflict")return false; // wdata already told the user (changed / deleted on another device): one toast per failure
   const gk=WL.gateKey(kind,WL.errCause(e,navigator.onLine));if(gk==null||gate.allow(gk))toast(esc(errTx(kind,e)),3600,"fail")}catch(_){}return false};
 window._noteT=(en,ar,kind)=>{try{if(kind=="offline"&&!gate.allow("offline"))return;toast(esc(AR?ar:en),3200,"note:"+en)}catch(_){}}; // only the repeat-prone offline notices are throttled; a result of a tap (conflict, deleted elsewhere) always shows
 // bank messages saved by the Shortcut get checked by AI once (category, and shop/amount when the quick rules missed them)
 window._smsAI=async()=>{if(window._smsBusy)return;const q=m.smsQ.slice(0,20),r=m.smsRaw.slice(0,20);if(!q.length&&!r.length)return;window._smsBusy=1;
  try{const texts=q.map(x=>x.raw||`${x.note} SAR ${x.amount}`).concat(r.map(x=>x.msg||""));const out=await aiReadSms(texts,m.ex);let changed=0;
   for(const it of out){const i=+it.i;if(!(i>=0&&i<texts.length))continue;const cat=LOG_CATS.includes(it.cat)?it.cat:"flex";
    if(i<q.length){const x=q[i],d=Object.assign({},x);delete d.id;if(it.skip&&x.cat=="flex"&&!(x.amount>0)){continue}d.aiDone=true;d.ai={amount:+it.amount||0,shop:String(it.shop||"").slice(0,60),cat};{const ia=Math.round((+it.amount||0)*100)/100,inMsg=ia>0&&(AR_D(String(x.raw||""))).replace(/,/g,"").split(/[^0-9.]+/).some(n=>+n==ia);if(inMsg&&!x.edited&&ia!=+x.amount){d.read=d.read||{amount:x.amount,cat:x.cat,note:x.note};d.amount=ia}}if(cat!="flex")d.cat=cat;if(it.shop)d.note=String(it.shop).slice(0,60);await put("expenses",x.id,d);changed++}
    else{const x=r[i-q.length];if(smsAd(x.msg||"")&&smsCard(x.msg||""))await put("smscheck","chk-r"+x.id,{msg:String(x.msg||"").slice(0,500),kind:"pay",date:x.date||ymd(new Date())});else if(!it.skip&&+it.amount>0&&!smsAd(x.msg||"")&&!smsDue(x.msg||"")&&!smsBill(x.msg||"")&&!smsStmt(x.msg||""))await put("expenses","sms-ai-"+x.id,{date:x.date||ymd(new Date()),amount:Math.round(+it.amount*100)/100,cat,note:String(it.shop||"Bank SMS").slice(0,60),createdAt:Date.now(),src:"sms",aiDone:true,raw:String(x.msg||"").slice(0,300),ai:{amount:+it.amount||0,shop:String(it.shop||"").slice(0,60),cat}});await del("smsraw",x.id);changed++}}
   q.forEach(x=>{if(!out.some(it=>+it.i==q.indexOf(x))){const d=Object.assign({},x);delete d.id;d.aiDone=true;put("expenses",x.id,d).catch(()=>{})}});
   if(changed)reload()}catch(e){failT("sms",e)}window._smsBusy=0};
 window._smsLog=async raw=>{const its=readSms(raw);if(!its.length){toast(tx("No payment found. Paste the full message.","ما لقيت دفعة. الصق الرسالة كاملة."));return}
  let seen=[];try{seen=JSON.parse(localStorage.getItem("w-smsseen")||"[]")}catch(e){}const key=String(raw).replace(/\s+/g," ").trim().slice(0,200);if(seen.includes(key)){toast(tx("Already logged","مسجّل من قبل"));return}
  const ids=[];try{for(const it of its){const id=newId();ids.push(id);await put("expenses",id,{date:ymd(new Date()),amount:it.amount,cat:it.cat,note:it.note,createdAt:Date.now(),src:"sms",raw:String(raw).slice(0,300),read:{amount:it.amount,cat:it.cat,note:it.note}})}}catch(e){failT("save",e);return}
  try{seen.push(key);localStorage.setItem("w-smsseen",JSON.stringify(seen.slice(-30)))}catch(e){}
  const tot=its.reduce((x,y)=>x+y.amount,0);reload();setTimeout(()=>{const ap=document.getElementById("app");ap.insertAdjacentHTML("beforeend",`<button class="smsbar">${PH("receipt")}<span>${tx(`Added ${RS}${p2(tot)}`,`انضاف ${RS}${p2(tot)}`)} · ${esc(its[0].note).slice(0,22)}</span><b>${tx("Undo","تراجع")}</b></button>`);const bar=ap.querySelector(".smsbar");const kill=setTimeout(()=>bar.remove(),8000);
   bar.onclick=async()=>{clearTimeout(kill);bar.remove();try{for(const id of ids)await del("expenses",id);seen=seen.filter(x=>x!=key);localStorage.setItem("w-smsseen",JSON.stringify(seen))}catch(e){toast(tx("Couldn't undo","ما قدرت أتراجع"));return}toast(tx("Removed","انحذف"));reload()}},1200)};
 const addCost=async(amount,cat,note,date,extra)=>{window.track&&window.track("add_cost","expenses","");const d=/^\d{4}-\d{2}-\d{2}$/.test(date||"")&&date<=ymd(new Date())?date:ymd(new Date());await put("expenses",newId(),{date:d,amount:Math.round(amount*100)/100,cat,note:String(note||"").slice(0,120),createdAt:Date.now(),...(extra||{})})};
 window._rebuild=()=>reload();
 const reload=()=>{try{const c=OK&&document.querySelector(`.card[data-k="${OK}"]`);sessionStorage.setItem("w-ui",JSON.stringify({ok:OK,top:c?c.scrollTop:0,cw:window._cwSt?window._cwSt():null,t:Date.now()}))}catch(e){}
  // fetch fresh data and redraw in place, keeping the same card/window open (no page reload, no loading screen)
  load().then(R=>{saveCache(R);const keep=[...document.querySelectorAll("#app>.toast")];start(model(R),1);const a=document.getElementById("app");keep.forEach(t=>a.appendChild(t))}).catch(()=>setTimeout(()=>location.reload(),300))};
 { const c=document.querySelector('.card[data-k="e"]'),x=c.querySelector(".xadd");if(x){
   x.querySelectorAll(".xc button").forEach(b=>b.onclick=()=>{x.querySelectorAll(".xc button").forEach(y=>y.classList.remove("sel"));b.classList.add("sel")});
   const sm=x.querySelector(".sms"),a=x.querySelector(".xa");sm.addEventListener("input",()=>{const mm=sm.value.replace(/,/g,"").match(/(\d+(?:\.\d+)?)\s*(?:SAR|ر\.س|ريال)?/i);if(mm)a.value=mm[1]});
   x.querySelector(".xb").onclick=async()=>{const v=+a.value;if(!(v>0))return;try{await addCost(v,x.querySelector(".xc .sel").dataset.k,x.querySelector(".xn").value||sm.value.slice(0,60));toast(tx("Added","انضاف"));reload()}catch(e){failT("save",e)}};} }
 // v190 (QA+Quality, friends): one tap on + adds another shopper's item to My items AND the shopping list, with Undo
 window._addOther=async k=>{const o=m.others.find(x=>x.k==k);if(!o)return false;const id=newId(),shop=()=>put("settings","shopping",{keys:m.shopKeys.slice(),qty:Object.fromEntries(m.shopKeys.map(z=>[z,m.shopQty[z]||1]))});
  try{await put("prices",id,{item:o.item.slice(0,80),price:Math.round(o.price*100)/100,store:(o.store||"Store not set").slice(0,50)+" (shared)",size:o.size.slice(0,40),date:o.date||ymd(new Date()),createdAt:Date.now()});
   m.shopKeys=m.shopKeys.filter(z=>z!=k).concat(k);m.shopQty[k]=1;await shop();(window._addedO=window._addedO||new Set()).add(k);window._addT=Date.now();window.track&&window.track("list_change","store","other");reload();
   setTimeout(()=>{const u=document.createElement("button");u.className="smsbar";u.innerHTML=PH("basket")+"<span>"+tx("Added to your shopping list","انضاف لقائمة التسوق")+"</span><b>"+tx("Undo","تراجع")+"</b>";document.getElementById("app").appendChild(u);const kill=setTimeout(()=>u.remove(),6000);
    u.onclick=async()=>{clearTimeout(kill);u.remove();try{await del("prices",id);m.shopKeys=m.shopKeys.filter(z=>z!=k);delete m.shopQty[k];await shop();reload()}catch(e){toast(tx("Couldn't undo","ما قدرت أتراجع"))}}},500);return true}
  catch(e){failT("save",e);return false}};
 const wire=root=>{root.querySelectorAll(".tbtn[data-oadd]").forEach(b=>b.onclick=async()=>{b.disabled=true;if(!(await window._addOther(b.dataset.oadd)))b.disabled=false});
 root.querySelectorAll(".tbtn[data-list]").forEach(b=>b.onclick=async()=>{const k=b.dataset.list,keys=m.shopKeys.includes(k)?m.shopKeys.filter(x=>x!=k):m.shopKeys.concat(k);m.shopKeys=keys;window._shopRefresh&&window._shopRefresh();b.textContent=keys.includes(k)?tx("Remove from list","شيله من القائمة"):tx("Add to list","أضفه للقائمة");window._saveShop(tx("List updated","انحدثت القائمة"))});};wire(document);
 const sh=document.getElementById("sheet"),sc=document.getElementById("scrim"),close=()=>{sh.classList.remove("on");sc.classList.remove("on");if(window._huntDirty){window._huntDirty=0;reload()}};sc.onclick=close;
 // 2026-11-26 (Beshr: a bank ad was logged as 10,000 money in): the server keeps unclear money-in messages in "smscheck"; he decides each one
 window._chk=()=>{const x=m.smsChk[0];if(!x)return;const pay=x.kind=="pay",msg=String(x.msg||""),ad=smsAd(msg),a0=ad?null:smsAmt(AR_D(msg));
  show(GR,`<h3>${PH("info")}${pay?tx("Payment?","عملية دفع؟"):tx("Money in?","دخل؟")}</h3>${ad?`<div class="chkw">${pay?tx("Looks like a bank ad. Add only if you paid.","يبدو إعلان بنك. أضف بس إذا دفعت."):tx("Looks like a bank ad. Add only if you got it.","يبدو إعلان بنك. أضف بس إذا وصلك المبلغ.")}</div>`:""}<div class="chkm" dir="auto">${esc(msg).replace(/\n/g,"<br>")}</div><label class="fl"><small>${tx("Amount","المبلغ")}</small><input id="chka" class="txt" type="number" inputmode="decimal" min="0" value="${a0||""}" placeholder="0"></label><div class="chkb"><button class="chkn">${pay?tx("Not a payment","مو دفع"):tx("Not money in","مو دخل")}</button><button class="go chky${ad?" chkq":""}">${pay?tx("Add expense","أضف مصروف"):tx("Add money in","أضف دخل")}</button></div>`,()=>{
   const done=async(yes)=>{const a=+document.getElementById("chka").value;if(yes&&!(a>0))return toast(tx("Enter amount","اكتب المبلغ"));
    try{const d0={date:x.date||ymd(new Date()),amount:Math.round(a*100)/100,note:msg.split("\n")[0].slice(0,60),src:"sms",createdAt:Date.now()};if(yes)await (pay?put("expenses","sms-chk-"+x.id,Object.assign(d0,{cat:"flex",aiDone:true})):put("income","sms-chk-"+x.id,Object.assign(d0,{type:"other"})));await del("smscheck",x.id);close();toast(yes?(pay?tx("Added to expenses","انضافت للمصاريف"):tx("Added to money in","انضافت للدخل")):tx("Removed","انشالت"));reload()}catch(e){failT("save",e)}};
   sh.querySelector(".chky").onclick=()=>done(true);sh.querySelector(".chkn").onclick=()=>done(false)})};
 const show=(a,html,init)=>{{const k=app.getBoundingClientRect().width/(window.AW||393)||1,o=Math.max(0,(document.documentElement.clientWidth/k-(window.AW||393))/2)+"px";sh.style.left=sh.style.right=sc.style.left=sc.style.right="-"+o}sh.style.setProperty("--a",a);sh.innerHTML=`<div class="grab"></div>`+html;{/* v183: a last Save/Add button becomes a bar under a scrolling body, so it never sits on top of fields */const gs=[...sh.children].filter(e=>e.classList.contains("go")),go=gs[gs.length-1];if(go&&!sh.querySelector(".pscroll")){const ps=document.createElement("div");ps.className="pscroll";[...sh.children].forEach(e=>{if(e!==go&&!e.classList.contains("grab"))ps.appendChild(e)});sh.insertBefore(ps,go)}}sh.classList.add("on");sc.classList.add("on");init()};
 const ACT=window._ACT=[()=>show(ACC.e,`<h3><span style="color:${ACC.e};line-height:0">${PH("plus-circle")}</span>${tx("Add expense","أضف مصروف")}</h3><button class="pmsg">${PH("receipt")}<span>${tx("Paste last bank message","الصق آخر رسالة بنك")}</span></button><div class="amt"><span>${RS}</span><input id="amt" inputmode="decimal" placeholder="0"></div><div class="chips">${LOG_CATS.filter(k=>BY[k]).map((k,i)=>`<button data-k="${k}" class="${i?"":"sel"}">${nm(k)}</button>`).join("")}</div><input class="txt" id="nt" placeholder="${tx("Note (optional)","ملاحظة (اختياري)")}"><label class="dtl">${tx("Date","التاريخ")}<input type="date" id="xdt" value="${ymd(new Date())}" max="${ymd(new Date())}"></label><button class="go" id="sv" disabled>${tx("Save","حفظ")}</button>`,()=>{
   const a=document.getElementById("amt"),b=document.getElementById("sv");setTimeout(()=>a.focus(),350);sh._sms=null;a.oninput=()=>{b.disabled=!(+a.value>0)};
   // Beshr 2026-11-24: one tap reads the bank SMS he copied (a web app can't read SMS itself) and fills amount + note
   // Beshr 2026-11-24: one tap reads the bank SMS he copied (a web app can't read SMS itself) and fills amount + note; if iPhone won't share the clipboard, a box to paste into appears
   const fill=t=>{const ak=smsAdK(t);if(ak=="skip"){toast(tx("Looks like a bank ad, not a payment","يبدو إعلان بنك، مو دفع"));return}
    // v3.7 "check this" on the paste path: he is already looking at the form, so fill it and let him decide before Save (no auto-save, no AI amount)
    if(ak=="pay"){const w=smsWho(AR_D(t)),cg=smsCat(w+" "+AR_D(t));a.value=smsAmt(AR_D(t))||"";b.disabled=!(+a.value>0);document.getElementById("nt").value=(w||"").slice(0,60);sh._sms={raw:String(t).slice(0,300),read:{amount:+a.value||0,cat:cg,note:w}};{const cb=sh.querySelector(`.chips button[data-k="${cg}"]`)||sh.querySelector(`.chips button[data-k="flex"]`)||sh.querySelector(`.chips button[data-k="other"]`);if(cb){sh.querySelectorAll(".chips button").forEach(y=>y.classList.remove("sel"));cb.classList.add("sel")}}toast(tx("Looks like an ad. Check before saving","يبدو إعلان. تأكد قبل ما تحفظ"));return}
    const it=readSms(t)[0]||{amount:"",note:"",cat:"flex"};sh._sms={raw:String(t).slice(0,300),read:{amount:+it.amount||0,cat:it.cat,note:it.note}};if(!it.amount)toast(tx("Reading with AI…","قراءة بالذكاء الاصطناعي…"));
    a.value=it.amount;b.disabled=!(+a.value>0);document.getElementById("nt").value=it.note;const btn=sh.querySelector(`.chips button[data-k="${it.cat}"]`);if(btn){sh.querySelectorAll(".chips button").forEach(y=>y.classList.remove("sel"));btn.classList.add("sel")}if(it.amount)toast(tx("Filled from message","معبّأ من الرسالة"));
    aiReadSms([t],m.ex).then(o=>{const r=o[0];if(!r||r.skip||!sh.classList.contains("on"))return;if(sh._sms)sh._sms.ai={amount:+r.amount||0,shop:String(r.shop||"").slice(0,60),cat:r.cat};if(+r.amount>0&&!a.value){a.value=r.amount;b.disabled=false}if(r.shop)document.getElementById("nt").value=String(r.shop).slice(0,60);const bb=LOG_CATS.includes(r.cat)&&r.cat!="flex"&&sh.querySelector(`.chips button[data-k="${r.cat}"]`);if(bb){sh.querySelectorAll(".chips button").forEach(y=>y.classList.remove("sel"));bb.classList.add("sel")}}).catch(e=>failT("sms",e))};
   sh.querySelector(".pmsg").onclick=async()=>{let t="";try{t=await navigator.clipboard.readText()}catch(e){}t=String(t||"").trim();if(t){fill(t);return}
    const pm=sh.querySelector(".pmsg");if(sh.querySelector("#pbox"))return;pm.insertAdjacentHTML("afterend",`<textarea id="pbox" class="txt pbox" rows="3" placeholder="${tx("Hold here, tap Paste","اضغط مطولاً هنا ثم اختر لصق")}"></textarea>`);const pb=sh.querySelector("#pbox");pb.focus();pb.oninput=()=>{if(pb.value.trim()){fill(pb.value);pb.remove()}}};
   sh.querySelectorAll(".chips button").forEach(x=>x.onclick=()=>{sh.querySelectorAll(".chips button").forEach(y=>y.classList.remove("sel"));x.classList.add("sel")});
   b.onclick=async()=>{b.disabled=true;try{await addCost(+a.value,sh.querySelector(".chips .sel").dataset.k,document.getElementById("nt").value,(document.getElementById("xdt")||{}).value,sh._sms?Object.assign({src:"sms",aiDone:true},sh._sms):null);sh._sms=null;close();toast(tx("Saved","انحفظ"));reload()}catch(e){b.disabled=false;failT("save",e)}}}),
  // Beshr 2026-11-24: Add bill stays in this app: take a photo or upload a file, Claude reads it, he ticks the items to save
  ()=>show(ACC.e,`<h3><span style="color:${ACC.e};line-height:0">${PH("receipt")}</span>${tx("Add bill","أضف فاتورة")}</h3><div class="pick"><label><span>${PH("camera")}</span>${tx("Take photo","صوّر")}<input type="file" accept="image/*" capture="environment" hidden></label><label><span>${PH("file-arrow-up")}</span>${tx("Upload file","ارفع ملف")}<input type="file" accept="image/*,application/pdf" hidden></label></div><div class="bres"></div>`,()=>{
   const out=sh.querySelector(".bres");sh.querySelectorAll(".pick input").forEach(inp=>inp.onchange=async()=>{const f=inp.files&&inp.files[0];inp.value="";if(!f)return;
    sh.querySelector(".pick").style.display="none";out.innerHTML=`<span class="think" style="justify-content:center;margin:18px 0"><i></i>${tx("Reading bill","قراءة الفاتورة")}</span>`;
    try{const r=await readBill(f),items=r.items,rd={store:r.store,total:r.total,items:items.map(x=>[x.item,x.size,x.price])};window.track&&window.track("bill_read","bills","");try{const mp=await nameItems(items);items.forEach(x=>{const n=named(x,mp);if(n)Object.assign(x,n)})}catch(e){}r.store=(m.fixes.stores||{})[r.store.toLowerCase()]||r.store;
     if(!items.length){out.innerHTML=`<div class="empty">${tx("No items found. Try a clearer photo.","ما لقيت أغراض. جرّب صورة أوضح.")}</div>`;sh.querySelector(".pick").style.display="";return}
     out.innerHTML=`<input class="txt bst" value="${esc(r.store)}" placeholder="${tx("Store","المتجر")}"><div class="bmeta">${esc(r.date)}${r.total?` · ${tx("Total","المجموع")} ${M(r.total)}`:""}</div><div class="bcheap" hidden></div><div class="blist">${items.map((x,i)=>`<label class="bit"><input type="checkbox" checked data-i="${i}"><span>${esc(nmI(x.item))}${x.size?` <small class="ds">${esc(x.size)}</small>`:""}</span><b>${M(x.price.toFixed(x.price%1?2:0))}</b></label>`).join("")}</div><button class="go" id="bsv">${tx(`Save ${items.length} prices`,`احفظ ${items.length} سعر`)}</button>`;
     {let recent=[];const bc=out.querySelector(".bcheap"),bs=out.querySelector(".bst"),cs=()=>{if(!bc.isConnected)return;let c=null;try{c=WL.cheaperElsewhere(items,bs.value,recent,m.today)}catch(e){}bc.hidden=!c;bc.innerHTML=c?`${PH("tag")}<span>${cheapLine(c)}</span>`:"";if(c&&!bc.dataset.t){bc.dataset.t=1;window.track&&window.track("cheaper_shown","bills","")}};recentPrices().then(rows=>{recent=rows;cs()});bs.oninput=cs}
     const b=document.getElementById("bsv"),cnt=()=>{const n=out.querySelectorAll(".bit input:checked").length;b.textContent=tx(`Save ${n} prices`,`احفظ ${n} سعر`);b.disabled=!n};out.querySelectorAll(".bit input").forEach(c=>c.onchange=cnt);
     b.onclick=async()=>{b.disabled=true;const store=norm(out.querySelector(".bst").value).slice(0,60),billId=newId(),have=new Set(m.G2.flatMap(g=>g.recs.map(p=>((p.ok||g.k)+"|"+(p.paid||p.price).toFixed(2)+"|"+p.store).toLowerCase())));let ok=0;
      try{await put("bills",billId,{store,date:r.date,total:r.total||0,name:String(f.name||"Bill").slice(0,100),createdAt:Date.now()});
       for(const c of out.querySelectorAll(".bit input:checked")){const x=items[+c.dataset.i],k=keyOf(x);if(have.has((k+"|"+x.price.toFixed(2)+"|"+store).toLowerCase()))continue;await put("prices",newId(),Object.assign({item:x.item,price:x.price,store,size:x.size,date:r.date,billId,createdAt:Date.now()},x.lk?{lk:x.lk}:{}));ok++}
       await put("bills",billId,{store,date:r.date,total:r.total||0,name:String(f.name||"Bill").slice(0,100),added:ok,createdAt:Date.now(),read:rd,skipped:[...out.querySelectorAll(".bit input:not(:checked)")].map(c=>+c.dataset.i)});
       close();toast(tx(`Saved ${ok} prices from ${esc(store||"the bill")}`,`انحفظ ${ok} سعر من ${esc(store||"الفاتورة")}`));reload()}catch(e){b.disabled=false;failT("save",e)}}}
    catch(e){out.innerHTML=`<div class="empty">${esc(errTx("bill",e))}</div>`;sh.querySelector(".pick").style.display=""}})}),
  ()=>show(AMB,`<h3><span style="color:#B45309;line-height:0">${PH("fire")}</span>${tx("New hunt","بحث جديد")}</h3><input class="txt" id="hq" placeholder="${tx("Looking for?","وش تدور؟")}"><div class="chips hch"></div><button class="go" id="hs">${tx("Start hunt","ابدأ البحث")}</button>`,()=>{
   const q=document.getElementById("hq"),b=document.getElementById("hs"),hc=sh.querySelector(".hch");setTimeout(()=>q.focus(),350);
   // past searches, newest first; tap fills the box, ✕ deletes it for good (Beshr 2026-11-24)
   const drawH=()=>{hc.innerHTML=(m.hunt.terms||[]).slice().reverse().slice(0,8).map(t=>`<span class="opt hop"><bdi data-ht="${esc(t)}">${esc(t)}</bdi><button data-hx="${esc(t)}" aria-label="${tx("Delete","احذف")}">${PH("x")}</button></span>`).join("")};drawH();
   hc.onclick=async ev=>{const x=ev.target.closest("[data-hx]"),t=ev.target.closest("[data-ht]");
    if(x){const v=x.dataset.hx,h=Object.assign({},m.hunt);h.terms=(h.terms||[]).filter(y=>y!=v);m.hunt=h;x.parentElement.animate([{opacity:1},{opacity:0,transform:"scale(.9)"}],{duration:160}).onfinish=drawH;
     try{await put("settings","hunt",h);window._huntDirty=1}catch(e){failT("save",e)}return}
    if(t){q.value=t.dataset.ht;q.focus()}};
   b.onclick=async()=>{const v=norm(q.value);if(!v)return;b.disabled=true;const h=Object.assign({},m.hunt);h.terms=(h.terms||[]).filter(x=>x.toLowerCase()!=v.toLowerCase()).concat(v);h.requestedAt=Date.now();try{await put("settings","hunt",h);try{sessionStorage.setItem("f-newhunt",v)}catch(_){}if(m.prof.share_prices!==false)try{sb.rpc("request_hunt",{p_term:v}).then(()=>{},()=>{})}catch(_){};close();toast(tx("Hunt saved. Results at next check.","انحفظ البحث. النتائج في الفحص الجاي."));reload()}catch(e){b.disabled=false;failT("save",e)}}})];
 document.querySelectorAll(".abar .ab").forEach((b,i)=>b.onclick=()=>{if(!OK){window.track&&window.track("tap","home",["add_expense","add_bill","new_hunt"][i]);ACT[i]()}});
 // ---- search or ask (Beshr 2026-11-24): a question about his money goes to the AI with his numbers; item search stays below as a fallback ----
 const askData=()=>{const t=new Date(),d=n=>{const x=new Date(t);x.setDate(x.getDate()-n);return ymd(x)},sum=a=>Math.round(a.reduce((s,x)=>s+x.amount,0)*100)/100;
  const L=[`Today: ${m.today} (${t.toLocaleDateString("en-GB",{weekday:"long"})}). Now ${t.toTimeString().slice(0,5)}.`,
   `Salary: ${m.income} on day ${m.payday} of each month; next salary ${ymd(m.next)} (${m.toPay} days).`,
   m.balance!=null?`Balance now (cash + bank): ${Math.round(m.balance)}.`:"Balance: not set.",
   `Spent today: ${m.todaySum} (${m.todayEx.length} costs). Yesterday: ${sum(m.ex.filter(x=>x.date==d(1)))}. Last 7 days by day (oldest first): ${m.days7.join(", ")}. Usual daily living spend (30-day average): ${Math.round(m.usual)}.`,
   `This month (${m.mon}) spent so far: ${sum(m.monthEx)}.`,
   "This month by category: name | spent | monthly plan | left:",
   ...m.items.map(i=>{const sp=m.spent[i.k]||0,pl=m.planOf(i.k);return sp||pl?`${nm(i.k)} (${i.g}) | ${Math.round(sp)} | ${pl||"-"} | ${pl?Math.round(pl-sp):"-"}`:""}).filter(Boolean),
   `Total monthly plan: ${m.items.reduce((a,i)=>a+m.planOf(i.k),0)}.`,
   m.debts.length?"Debts: "+m.debts.map(x=>`${x.name} total ${x.total}, paid ${x.paid}`).join("; "):"",
   m.goals.length?"Goals: "+m.goals.map(x=>`${x.name} target ${x.target}, saved ${x.saved}`).join("; "):"",
   "Income records (last 90 days): "+(m.inc.filter(x=>x.date>=d(90)).map(x=>`${x.date} ${x.amount} ${x.type||x.note}`).join("; ")||"none"),
   "Costs (last 90 days, newest first): date | amount | category | note:",
   ...m.ex.filter(x=>x.date>=d(90)).slice(0,400).map(x=>`${x.date} | ${x.amount} | ${nm(x.cat)} | ${x.note.slice(0,40)}`),
   "Shopping list: "+(m.list.map(g=>`${g.item} ${g.size} x${m.shopQty[g.k]||1}, cheapest ${g.best.price} at ${g.best.store}`).join("; ")||"empty"),
   "Item prices he saved (item | size | cheapest store price | other stores):",
   ...m.G2.slice(0,150).map(g=>`${g.item} | ${g.size} | ${g.best.store} ${g.best.price} | ${g.stores.slice(1,4).map(x=>x.store+" "+x.price).join(", ")}`),
   "Forsa deals he kept: "+(m.deals.filter(x=>x.status=="saved").slice(0,20).map(x=>`${x.name} ${x.price} (market ${x.market})`).join("; ")||"none")];
  return L.filter(Boolean).join("\n")};
 async function askAI(q){const {data:{session}}=await sb.auth.getSession();if(!session)throw {code:"session_expired"};
  const prompt=`You are the assistant inside Beshr's personal wallet app (Jeddah, Saudi Arabia). All amounts are Saudi riyals. Answer his question using ONLY the data below.
Rules: reply in the same language as the question (Arabic question = simple Saudi-friendly Arabic). Be short: 1 to 3 sentences, the number first. Write amounts like "⃁120" (Western digits). Plain text only, no markdown, no lists unless he asks for a list. Do the maths yourself from the rows. "Left this month" means plan minus spent for the month (and mention the balance if useful). For "tomorrow" or the future, estimate from his usual daily spend and say it is an estimate. If the data can't answer it, say so in one sentence and say what to add.

DATA
${askData()}

QUESTION
${q}`;
  const res=await fetch(SB_URL+"/functions/v1/ai",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token,apikey:SB_KEY},body:JSON.stringify({messages:[{role:"user",content:prompt}],tier:"default"})});
  const j=await res.json().catch(()=>({}));if(!res.ok||j.error)throw {code:(j.error&&j.error.code)||"upstream_error"};
  return (j.content||[]).filter(b=>b.type=="text").map(b=>b.text).join("").trim()}
 const openSearch=ask=>{if(OK)return;const sug=[tx("How much did I spend today?","كم صرفت اليوم؟"),tx("What's left this month?","كم باقي لي هالشهر؟"),tx("What did I spend most on?","على وش صرفت أكثر؟"),tx("How much will I spend tomorrow?","كم بصرف بكرة؟")];
  show(ACC.w,`<h3><span style="color:${BLUE};line-height:0">${PH("sparkle")}</span>${tx("Search or ask","ابحث أو اسأل")}</h3><form id="sqf" class="sqf" action="#"><input class="txt" id="sq" enterkeyhint="send" autocomplete="off" placeholder="${tx("Ask about money or search items","اسأل عن فلوسك أو ابحث عن غرض")}"><button class="sqgo" aria-label="${tx("Ask","اسأل")}">${PH("sparkle")}</button></form><div id="sans"></div><div class="res3" id="sres" style="max-height:46vh;overflow:auto"></div>`,()=>{
  const q=document.getElementById("sq"),out=document.getElementById("sres"),ans=document.getElementById("sans");setTimeout(()=>q.focus(),350);let seq=0;
  const chips=()=>{out.innerHTML=`<div class="chips asug">${sug.map(x=>`<button type="button" data-sug="${esc(x)}">${esc(x)}</button>`).join("")}</div>`};
  const ask=async v=>{v=norm(v);if(!v)return;const my=++seq;q.blur();ans.innerHTML=`<div class="aans"><div class="aq">${esc(v)}</div><span class="think"><i></i>${tx("Thinking","أفكر")}</span></div>`;
   try{const t=await askAI(v);if(my!=seq)return;ans.innerHTML=`<div class="aans"><div class="aq">${esc(v)}</div><p dir="auto">${esc(t).replace(/⃁\s?([\d.,]+)/g,(_,n)=>M(n)).replace(/\n+/g,"<br>")}</p></div>`}
   catch(e){if(my!=seq)return;ans.innerHTML=`<div class="aans"><div class="aq">${esc(v)}</div><p class="ds">${e&&e.code=="rate_limited"?tx("Too many questions. Wait 1 min, retry.","أسئلة كثيرة. انتظر دقيقة وجرّب."):e&&e.code=="session_expired"?tx("Sign in again, then ask.","سجّل دخولك مرة ثانية واسأل."):tx("No answer. Try again.","ما قدرت أجاوب. جرّب مرة ثانية.")}</p></div>`}};
  document.getElementById("sqf").onsubmit=ev=>{ev.preventDefault();ask(q.value)};
  out.onclick=ev=>{const ik=ev.target.closest("[data-ik]");if(ik){q.blur();if(!(window._openItemK&&window._openItemK(ik.dataset.ik)))toast(tx("Item not found","ما لقينا الغرض"));return}const c=ev.target.closest("[data-sug]");if(c){q.value=c.dataset.sug;ask(c.dataset.sug)}};
  q.oninput=()=>{const v=q.value.trim().toLowerCase();if(!v){chips();return}if(v.length<2){out.innerHTML="";return}
   const tm=sTerms(v),sk=v.length>2?SUBC.filter(c=>c[1].toLowerCase().includes(v)||c[2].includes(v)).map(c=>c[0]):[],byN=m.G2.filter(g=>{const n=g.item.toLowerCase();return tm.some(t=>n.includes(t))}),it=(byN.length?byN:m.G2.filter(g=>sk.includes(subOf(g.item)))).slice(0,6),ex=m.ex.filter(x=>x.note.toLowerCase().includes(v)||nm(x.cat).toLowerCase().includes(v)).slice(0,6),dl=m.deals.filter(d=>d.title.toLowerCase().includes(v)).slice(0,6);
   const askRow=`<button type="button" class="askrow" data-sug="${esc(q.value.trim())}">${PH("sparkle")}<span>${tx("Ask","اسأل")}: <b dir="auto">${esc(q.value.trim())}</b></span></button>`;
   const found=(it.length?`<h5>${tx("Items","الأغراض")}</h5>`+it.map(g=>rows([[`${esc(nmI(g.item))} <small class="ds">${esc(nmS(g.best.store))}</small>`,M(g.best.price.toFixed(g.best.price%1?2:0)),GR]]).replace('<div class="r">',`<div class="r rtap" role="button" data-ik="${esc(g.k)}">`)).join(""):"")+(ex.length?`<h5>${tx("Expenses","المصاريف")}</h5>`+rows(ex.map(x=>[`${when(x.date)} · ${nm(x.cat)}${x.note?` <small class="ds">${esc(x.note)}</small>`:""}`,M(x.amount)])):"")+(dl.length?`<h5>${tx("Deals","الصفقات")}</h5>`+rows(dl.map(d=>[esc(nmI(d.name)),d.price?M(d.price):"",AMB])):"");
   out.innerHTML=askRow+found};
  chips()})};
 document.querySelector(".srch").onclick=()=>openSearch();
 // ---- Store category window (Beshr 2026-11-24: like a grocery app: categories, item tiles, small store name, lowest vs highest price) ----
 { const CATS=catsOf(m);app.insertAdjacentHTML("beforeend",`<div id="cw" aria-hidden="true"><div class="cwh"><button class="cwb" aria-label="${tx("Back","رجوع")}">${PH("caret-left")}</button><b class="cwt"></b><span class="cwn"></span></div><div class="cwc"></div><div class="cwsb" style="display:none"><label class="sbi">${PH("magnifying-glass")}<input id="cwq" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${tx("Search groceries","دوّر في البقالة")}" aria-label="${tx("Search groceries","دوّر في البقالة")}"><button type="button" id="cwx" class="sbc" hidden aria-label="${tx("Clear","امسح")}">${PH("x")}</button></label></div><div class="cwseg"></div><div class="cwtabs"></div><div class="cwbody"></div><button class="cwlist" hidden></button></div>`);
  const cw=document.getElementById("cw"),body=cw.querySelector(".cwbody"),tabs=cw.querySelector(".cwtabs"),chips=cw.querySelector(".cwc"),seg=cw.querySelector(".cwseg");let who="m";
  const cq=cw.querySelector("#cwq"),cx=cw.querySelector("#cwx"),csb=cw.querySelector(".cwsb");
  // + on a tile turns into a small − qty + stepper, like grocery apps (Beshr 2026-11-24); − at 1 removes it
  const ptStep=k=>m.shopKeys.includes(k)?`<i class="ptadd on" data-add="${esc(k)}"><b data-tq="-">−</b><span>${Math.max(1,+m.shopQty[k]||1)}</span><b data-tq="+">+</b></i>`:`<i class="ptadd" data-add="${esc(k)}">+</i>`;
  const pill=()=>{const p=cw.querySelector(".cwlist"),n=m.shopKeys.length;p.hidden=!n;p.innerHTML=`${PH("basket")}<span>${tx("View list","عرض القائمة")}</span><b>${n}</b>`};
  cw.querySelector(".cwlist").onclick=ev=>{ev.stopPropagation();const o=document.querySelector(".slopen");if(o)o.click()};
  window._ptSync=()=>{app.querySelectorAll("#cw .ptadd[data-add],#ssr .ptadd[data-add]").forEach(el=>{el.outerHTML=ptStep(el.dataset.add)});pill()};
  const tile=x=>`<button class="pt" data-t="${x.t}" data-pk="${esc(x.k)}"><span class="pti">${x.t=="m"?ptStep(x.k):`<i class="ptadd" data-oadd="${esc(x.k)}" aria-label="${tx("Add to list","أضفه للقائمة")}">+</i>`}${x.photo?`<img src="${esc(x.photo)}" alt="" loading="lazy">`:PH(GIC[x.grp]||"shopping-cart")}</span><span class="ptn">${esc(nmI(x.item))}</span><span class="pts"><bdi>${esc(szOf(x))}</bdi></span><span class="ptp"><b>${M(p2(x.lo.price))}</b>${!x.chk&&x.hi&&x.hi.price>x.lo.price?`<s>${M(p2(x.hi.price))}</s>`:""}</span>${x.chk?`<span class="ptsv pchk">${tx("Check price/size?","تأكد من السعر/الحجم؟")}</span>`:x.hi&&x.hi.price>x.lo.price?`<span class="ptsv">${tx("Save","توفير")} ${M(p2(x.hi.price-x.lo.price))}</span>`:""}<span class="ptst"><bdi>${esc(nmS(x.lo.store))}</bdi>${x.all.length>1?tx(` · ${x.all.length} prices`,` · ${x.all.length} أسعار`):""}</span></button>`;
  let cur=null;
  // ---- v231 Groceries search (Beshr 2026-12-12): same matcher (WL.srchFind) and tiles as the Store search, inside the open category; empty bar = the normal page ----
  const crun=()=>{const v=cq.value.trim();cx.hidden=!v;if(!v){fill(cur.k);return}const seen=new Set(),rows=[];cur.mine.concat(cur.oth).forEach(x=>{if(seen.has(x.k))return;seen.add(x.k);rows.push({id:x,fields:[x.item,nmI(x.item),x.size,szOf(x)].concat(x.all.reduce((a,r)=>a.concat([r.store,nmS(r.store)]),[]))})});
   const hit=WL.srchFind(v,rows,SYN);seg.style.display="none";tabs.style.display="none";body.innerHTML=(hit.length?`<div class="pgrid cwsr">${hit.map(tile).join("")}</div>`:`<div class="ssnone cwsr">${PH("magnifying-glass")}<b>${tx("No match","ما لقينا شي")}</b><small>${tx("Try a shorter word.","جرّب كلمة أقصر.")}</small></div>`)+`<div style="height:40px"></div>`;body.scrollTop=0};
  cq.oninput=crun;cq.onkeydown=ev=>{if(ev.key=="Enter"){ev.preventDefault();cq.blur()}};cx.onclick=()=>{cq.value="";crun();cq.focus()};
  const fill=k=>{pill();if(k!=(cur&&cur.k)){who="m";cq.value="";cx.hidden=true}cur=CATS.find(c=>c.k==k)||CATS[0];if(!cur)return;csb.style.display=cur.k=="groc"?"":"none";cw.querySelector(".cwt").textContent=grpName(cur.k);cw.querySelector(".cwn").textContent=nU(cur)==1?tx("1 item","غرض واحد"):tx(`${nU(cur)} items`,`${nU(cur)} غرض`);
   chips.innerHTML=CATS.map(c=>`<button data-cat="${c.k}" class="${c.k==cur.k?"on":""}">${PH(GIC[c.k])}<span>${grpName(c.k)}</span></button>`).join("");
   // My items / Other shoppers stay apart (toggle); inside, supermarket-style subcategories (Beshr 2026-11-24)
   if(who=="o"&&!cur.oth.length)who="m";if(who=="m"&&!cur.mine.length&&cur.oth.length)who="o";
   seg.innerHTML=cur.oth.length?`<button data-who="m" class="${who=="m"?"on":""}">${tx("My items","أغراضي")} · ${cur.mine.length}</button><button data-who="o" class="${who=="o"?"on":""}">${tx("Other shoppers","متسوقين ثانيين")} · ${cur.oth.length}</button>`:"";seg.style.display=cur.oth.length?"":"none";
   const list=who=="o"?cur.oth:cur.mine,parts=subsOf(cur.k,list);
   tabs.innerHTML=parts.map((x,i)=>`<button data-sec="${x.k}" class="${i?"":"on"}">${x.n} <span>${x.list.length}</span></button>`).join("");tabs.style.display=parts.length>1?"":"none";
   body.innerHTML=parts.map(x=>`<h5 id="cw-${x.k}">${x.n}</h5><div class="pgrid">${x.list.map(tile).join("")}</div>`).join("")+`<div style="height:40px"></div>`;
   body.scrollTop=0;const on=chips.querySelector(".on");if(on)on.scrollIntoView({inline:"center",block:"nearest"});if(cur.k=="groc"&&cq.value.trim())crun()};
  // Beshr 2026-11-24: the window grows out of the tapped category tile and shrinks back into it (no side slide)
   let src=null;const EZ="cubic-bezier(.3,.6,.2,1)";
   const rectIn=el=>{const a=el.getBoundingClientRect(),c=cw.getBoundingClientRect(),k=c.width/cw.offsetWidth||1;return `inset(${(a.top-c.top)/k}px ${(c.right-a.right)/k}px ${(c.bottom-a.bottom)/k}px ${(a.left-c.left)/k}px round 14px)`};
   const open=(k,el)=>{src=el;fill(k);const sc=app.getBoundingClientRect().width/(window.AW||393)||1,off=Math.max(0,(document.documentElement.clientWidth/sc-(window.AW||393))/2);cw.style.left=cw.style.right=-off+"px";
    cw.style.transition="none";cw.classList.add("on","grow");cw.setAttribute("aria-hidden","false");cw.style.clipPath=el?rectIn(el):"inset(0)";cw.offsetWidth;
    cw.style.transition=`clip-path .46s ${EZ}`;cw.style.clipPath="inset(0px 0px 0px 0px round 0px)";requestAnimationFrame(()=>cw.classList.remove("grow"))};
   const shut=()=>{cq.value="";cx.hidden=true;cq.blur();cw.classList.add("grow");cw.style.transition=`clip-path .38s ${EZ}`;cw.style.clipPath=src?rectIn(src):"inset(50% 50% 50% 50%)";
    setTimeout(()=>{cw.classList.remove("on","grow");cw.style.clipPath="";cw.setAttribute("aria-hidden","true")},380)};
   window._cwSt=()=>cw.classList.contains("on")&&cur?{k:cur.k,who}:null;window._cwOpen=(k,w)=>{who=w||"m";fill(k);who=w||"m";fill(k);src=document.querySelector(`.ctile[data-cat="${k}"]`);const sc=app.getBoundingClientRect().width/(window.AW||393)||1,off=Math.max(0,(document.documentElement.clientWidth/sc-(window.AW||393))/2);cw.style.left=cw.style.right=-off+"px";cw.style.transition="none";cw.style.clipPath="";cw.classList.add("on");cw.setAttribute("aria-hidden","false")};
   seg.onclick=ev=>{const b=ev.target.closest("[data-who]");if(b&&b.dataset.who!=who){who=b.dataset.who;fill(cur.k);body.animate([{opacity:0},{opacity:1}],{duration:220})}};
  document.querySelectorAll(".ctile").forEach(b=>b.onclick=ev=>{ev.stopPropagation();open(b.dataset.cat,b)});
  cw.querySelector(".cwb").onclick=shut;
  chips.onclick=ev=>{const b=ev.target.closest("button");if(b){fill(b.dataset.cat);src=document.querySelector(`.ctile[data-cat="${b.dataset.cat}"]`);body.animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:260,easing:EZ})}};
  tabs.onclick=ev=>{const b=ev.target.closest("button");if(!b)return;tabs.querySelectorAll("button").forEach(y=>y.classList.toggle("on",y==b));lockT=Date.now();tabs.scrollTo({left:b.offsetLeft-(tabs.clientWidth-b.offsetWidth)/2,behavior:"smooth"});const h=body.querySelector("#cw-"+b.dataset.sec);body.scrollTo({top:h.offsetTop-body.offsetTop-4,behavior:"smooth"})};
  let lockT=0;body.addEventListener("scroll",()=>{if(Date.now()-lockT<800)return;let id="";const hs=[...body.querySelectorAll("h5")];hs.forEach(h=>{if(h.offsetTop-body.offsetTop-body.scrollTop<60)id=h.id.slice(3)});if(hs.length&&body.scrollTop+body.clientHeight>=body.scrollHeight-4)id=hs.at(-1).id.slice(3);/* Beshr 2026-11-25: the top bar follows the page, also at the very end (Meat) and keeps the active tab in view */let onb=null;tabs.querySelectorAll("button").forEach((b,i)=>{const o=id?b.dataset.sec==id:!i;b.classList.toggle("on",o);if(o)onb=b});if(onb){const L=onb.offsetLeft-(tabs.clientWidth-onb.offsetWidth)/2;if(Math.abs(tabs.scrollLeft-L)>8)tabs.scrollTo({left:L,behavior:"smooth"})}},{passive:true});
  const tclick=ev=>{const oa=ev.target.closest(".ptadd[data-oadd]");if(oa){ev.stopPropagation();if(oa.classList.contains("on"))return;oa.classList.add("on");window._addT=Date.now();window._addOther(oa.dataset.oadd).then(ok=>{if(!ok)oa.classList.remove("on")});return}const ad=ev.target.closest(".ptadd");if(ad){ev.stopPropagation();if(Date.now()-(window._addT||0)<900)return;/* v190: a fast second tap right after adding must not change the new stepper */const k=ad.dataset.add,st=ev.target.closest("[data-tq]");let msg="";
   if(!ad.classList.contains("on")){m.shopKeys=m.shopKeys.concat(k);m.shopQty[k]=1;msg=window._addMsg?window._addMsg(k):tx("Added to list","انضاف للقائمة")}
   else if(st){const n=(+m.shopQty[k]||1)+(st.dataset.tq=="+"?1:-1);if(n<1){m.shopKeys=m.shopKeys.filter(x=>x!=k);delete m.shopQty[k];msg=tx("Removed from list","انشال من القائمة")}else m.shopQty[k]=Math.min(99,n)}
   else return;
   ad.outerHTML=ptStep(k);window._shopRefresh&&window._shopRefresh();window._saveShop(msg);return}const b=ev.target.closest(".pt");if(!b||!cur)return;const t=b.dataset.t,k=b.dataset.pk,x=cur.mine.concat(cur.oth).find(y=>y.t==t&&y.k==k);if(x)openItem(x)};body.onclick=tclick;
  // product page like a grocery app (Beshr's video 2026-11-24): big photo, price, where it's cheapest, similar products, sticky − qty + bar
  const pbar=x=>x.t!="m"?`<button class="go tbtn" data-oadd="${esc(x.k)}">${tx("+ Add to list","+ أضف للقائمة")} · ${M(p2(x.lo.price))}</button>`:m.shopKeys.includes(x.k)?(()=>{const q=Math.max(1,+m.shopQty[x.k]||1);return `<div class="pqbar"><span class="pqs"><button data-pq="-" aria-label="${tx("Less","أقل")}">${q>1?"−":PH("trash")}</button><b>${q}</b><button data-pq="+" aria-label="${tx("More","أكثر")}">+</button></span><b class="pqp">${M(p2(x.lo.price*q))}</b></div>`})():`<button class="go" data-padd="1">${tx("Add to list","أضفه للقائمة")} · ${M(p2(x.lo.price))}</button>`;
  // 2026-11-29 (Beshr via Data): his own size beats the guessed one; kept in settings.sizes so the item keeps its photo and prices
  window._setSize=async(k,v)=>{const S=Object.assign({},(m._R.set||{}).sizes||{});delete S.id;delete S.user_id;v=norm(v).slice(0,30);if(v)S[k]=v;else delete S[k];try{await put("settings","sizes",S);m._R.set.sizes=S;try{saveCache(m._R)}catch(e){}toast(tx("Size saved","انحفظ الحجم"));reload()}catch(e){failT("save",e)}};
  // v212: his older price rows get the shared name once (max once a day, 300 rows a run); list and size settings follow the new key
  window._nameAll=async()=>{try{if(localStorage.getItem("nm-day")==m.today)return;localStorage.setItem("nm-day",m.today)}catch(e){}
   let tr={};try{tr=JSON.parse(localStorage.getItem("nm-tried")||"{}")}catch(e){}const wk=Date.now()-7*864e5;Object.keys(tr).forEach(k=>{if(tr[k]<wk)delete tr[k]});
   const rows=(m._R.by.prices||[]).filter(x=>x&&x.id&&x.item&&!x.lk&&!tr[x.id]).slice(0,300);if(!rows.length)return;let mp;try{mp=await nameItems(rows)}catch(e){return}
   // rows the server could not name wait a week, so rows past the first 300 get their turn
   rows.forEach(x=>{if(!named(x,mp))tr[x.id]=Date.now()});try{localStorage.setItem("nm-tried",JSON.stringify(tr))}catch(e){}
   const mv={},hasSz={};let n=0;for(const x of rows){const nm=named(x,mp);if(!nm)continue;const d=Object.fromEntries(Object.entries(x).filter(([k])=>k!="id"&&k!="user_id"));
    try{await put("prices",x.id,Object.assign(d,nm));n++;const o=keyOf(x),k=keyOf(nm);if(o!=k){mv[o]=k;if(nm.size)hasSz[k]=1}}catch(e){}}
   if(Object.keys(mv).length){const st=m._R.set||{},noId=o=>{const c=Object.assign({},o);delete c.id;delete c.user_id;return c},sh=noId(st.shopping),sz=noId(st.sizes),K=k=>mv[k]||k;
    if((sh.keys||[]).some(k=>mv[k]))try{await put("settings","shopping",Object.assign({},sh,{keys:[...new Set((sh.keys||[]).map(K))],qty:Object.entries(sh.qty||{}).reduce((q,[k,v])=>(q[K(k)]=(+q[K(k)]||0)+(+v||0),q),{})}))}catch(e){}
    if(Object.keys(sz).some(k=>mv[k]))try{await put("settings","sizes",Object.fromEntries(Object.entries(sz).filter(([k])=>!(mv[k]&&hasSz[mv[k]])).map(([k,v])=>[K(k),v])))}catch(e){}}
   // never close a sheet he has open: redraw once it is closed
   const rl=()=>{const sh=document.getElementById("sheet");if(sh&&sh.classList.contains("on"))return setTimeout(rl,1000);reload()};if(n)rl()};
  setTimeout(()=>window._nameAll&&window._nameAll(),4000);
  // v186: Search results open the same product page (QA 2026-11-25)
  window._openItemK=k=>{for(const c of CATS){const x=c.mine.find(y=>y.k==k)||c.oth.find(y=>y.k==k);if(x){cur=c;openItem(x);return true}}return false};
  // ---- v222 Store search: live matches across all categories (mine + other shoppers), same tiles as a category window; the matcher is WL.srchFind (tested) ----
  { const q=document.getElementById("ssq"),res=document.getElementById("ssr"),ph=document.getElementById("ssp"),fi=document.getElementById("ssf"),xb=document.getElementById("ssx"),sd=document.querySelector('.card[data-k="s"]');
   if(q&&res&&ph&&fi){let rows=null,seq=0;
    const build=()=>{const seen=new Set(),o=[];CATS.forEach(c=>c.mine.concat(c.oth).forEach(x=>{if(seen.has(x.k))return;seen.add(x.k);o.push({id:x,fields:[x.item,nmI(x.item),x.size,szOf(x)].concat(x.all.reduce((a,r)=>a.concat([r.store,nmS(r.store)]),[]))})}));rows=o};
    const run=()=>{const v=q.value.trim();sd.classList.toggle("ssact",!!v);xb.hidden=!v;if(!v){res.innerHTML="";return}
     if(!rows)build();const hit=WL.srchFind(v,rows,SYN);
     res.innerHTML=hit.length?`<div class="pgrid">${hit.map(tile).join("")}</div>`:`<div class="ssnone">${PH("magnifying-glass")}<b>${tx("No match","ما لقينا شي")}</b><small>${tx("Try a shorter word or add it from a bill.","جرّب كلمة أقصر أو أضفه من فاتورة.")}</small><button type="button" class="sebill" onclick="window._addBill&&window._addBill()">${PH("camera")} ${tx("Add bill","أضف فاتورة")}</button></div>`};
    q.oninput=run;q.onkeydown=ev=>{if(ev.key=="Enter"){ev.preventDefault();q.blur()}};
    xb.onclick=()=>{q.value="";run();q.focus()};
    res.onclick=ev=>{const b=ev.target.closest(".pt");if(b){const c=CATS.find(c=>c.mine.concat(c.oth).some(y=>y.t==b.dataset.t&&y.k==b.dataset.pk));if(c)cur=c}tclick(ev)};
    // photo: camera or library, read on the quick tier into a short product name, which fills the bar. It never opens the bill flow and never saves anything.
    ph.onclick=()=>{if(ph.disabled)return;fi.value="";fi.click()};
    fi.onchange=async()=>{const f=fi.files&&fi.files[0];if(!f)return;const my=++seq;ph.disabled=true;ph.classList.add("busy");sd.classList.add("ssact");res.innerHTML=`<div class="ssbusy"><span class="think"><i></i>${tx("Reading photo","أقرأ الصورة")}</span></div>`;
     try{if(!/^image\//.test(f.type||""))throw {code:"image_rejected"};
      const o=await aiJSON([await fileBlock(f,5e5),{type:"text",text:`This is a photo of one product, its package or its price tag, from a shop in Saudi Arabia (text may be Arabic, English or both). Name it in 2 to 4 words: brand + product type, like "Almarai milk" or "Tide powder". No size, no price.
Return ONLY JSON: {"name":"<the name>"}. If you cannot see a product, return {"name":""}.`}],"quick","low");
      if(my!=seq)return;const n=WL.photoName(o);
      if(!n){run();toast(esc(tx("No product seen. Try a clearer photo, or type the name.","ما شفت غرض. جرّب صورة أوضح أو اكتب الاسم.")),3600,"fail");return}
      q.value=n;run()}
     catch(e){if(my==seq){run();failT("photo",e)}}
     finally{if(my==seq){ph.disabled=false;ph.classList.remove("busy")}fi.value=""}};
    run()}}
  const openItem=x=>{const sub=subOf(x.item),sim=cur.mine.concat(cur.oth).filter(y=>y!==x&&(cur.k!="groc"||subOf(y.item)==sub)).slice(0,10);
   show(GR,`<div class="pscroll"><div class="pph">${x.photo?`<img src="${esc(x.photo)}" alt="">`:PH(GIC[x.grp]||"shopping-cart")}</div><h3 class="ppn">${esc(nmI(x.item))}</h3>${x.t=="m"&&!x.size&&(x.sg||x.chk||x.usz)?`<div class="pps psz">${szOf(x)?`<bdi>${esc(szOf(x))}</bdi>`:""}${x.sg?` · <small>${tx("est. size","حجم تقديري")}</small>`:""}<button class="pszb" data-psz="${esc(x.k)}">${PH("pencil-simple")}${tx(x.sg||x.usz?"Fix size":"Add size",x.sg||x.usz?"عدّل الحجم":"أضف الحجم")}</button></div>`:szOf(x)?`<div class="pps"><bdi dir="ltr">${esc(szOf(x))}</bdi></div>`:""}<div class="ppp${x.chk?" pck":""}"><b>${M(p2(x.lo.price))}</b>${!x.chk&&x.hi.price>x.lo.price?`<s>${M(p2(x.hi.price))}</s>`:""}<span>${tx("at","في")} <bdi>${esc(nmS(x.lo.store))}</bdi></span></div>${x.t=="o"&&x.o&&+x.o.people>1?`<div class="pps">${PH("users")} ${tx(`${+x.o.people} shoppers`,`${+x.o.people} متسوقين`)}${/^\d{4}-\d{2}$/.test(x.o.date)?` · <bdi>${new Date(x.o.date+"-01T12:00").toLocaleDateString(AR?"ar-SA-u-nu-latn-ca-gregory":"en-GB",{month:"short",year:"numeric"})}</bdi>`:""}</div>`:""}
    ${x.chk?`<div class="gapb pchk">${PH("warning")}<span>${tx("<b>Check price/size?</b> Price looks off for this size. Fix size if wrong.","<b>تأكد من السعر/الحجم؟</b> السعر غريب لهذا الحجم. عدّل الحجم إذا كان غلط.")}</span></div>`:(()=>{const g=x.t=="m"&&m.G2.find(y=>y.k==x.k),l=g&&g.last;const lo=x.lo,age=(Date.now()-new Date(lo.date||0))/864e5,dd=lo.date?String(lo.date).slice(8,10)+"/"+String(lo.date).slice(5,7):"";return l&&l.store!=lo.store&&age<=14&&l.price-lo.price>=Math.max(1,l.price*.05)?`<div class="gapb">${PH("users")}<span>${tx(`<b>Skip <bdi>${esc(nmS(l.store))}</bdi> next time.</b> You paid ${M(p2(l.price))}; ${M(p2(lo.price))} at <bdi>${esc(nmS(lo.store))}</bdi>, ${dd}.`,`<b>لا تشتري من <bdi>${esc(nmS(l.store))}</bdi> المرة الجاية.</b> دفعت ${M(p2(l.price))}، وهو بـ ${M(p2(lo.price))} في <bdi>${esc(nmS(lo.store))}</bdi>، <bdi dir="ltr">${dd}</bdi>.`)}</span></div>`:""})()||(x.hi.price>x.lo.price?`<div class="gapb">${PH("trend-down")}<span>${(x.lo.store==x.hi.store?tx(`Lowest at ${esc(nmS(x.lo.store))}: <b>${M(p2(x.hi.price-x.lo.price))}</b> (${Math.round((1-x.lo.price/x.hi.price)*100)}%) under highest`,`الأقل في ${esc(nmS(x.lo.store))}: أقل بـ <b>${M(p2(x.hi.price-x.lo.price))}</b> (${Math.round((1-x.lo.price/x.hi.price)*100)}%) من الأعلى`):tx(`Buy at ${esc(nmS(x.lo.store))}: save <b>${M(p2(x.hi.price-x.lo.price))}</b> (${Math.round((1-x.lo.price/x.hi.price)*100)}%) vs ${esc(nmS(x.hi.store))}`,`اشترِ من ${esc(nmS(x.lo.store))}: وفّر <b>${M(p2(x.hi.price-x.lo.price))}</b> (${Math.round((1-x.lo.price/x.hi.price)*100)}%) عن ${esc(nmS(x.hi.store))}`))}</span></div>`:"")}${sim.length?`<h4 class="pph4">${tx("Similar products","منتجات مشابهة")}</h4><div class="simr">${sim.map(y=>`<button class="simt" data-sim="${y.t}|${esc(y.k)}"><span class="simi">${y.photo?`<img src="${esc(y.photo)}" alt="" loading="lazy">`:PH(GIC[y.grp]||"shopping-cart")}</span><span class="simn">${esc(nmI(y.item))}</span><b>${M(p2(y.lo.price))}</b></button>`).join("")}</div>`:""}</div><div id="pbar">${pbar(x)}</div>`,()=>{wire(sh);sh.scrollTop=0;{const ps=sh.querySelector(".pscroll");if(ps)ps.scrollTop=0}
    sh.onclick=ev=>{const sm=ev.target.closest("[data-sim]");if(sm){const [tt,...kk]=sm.dataset.sim.split("|"),y=cur.mine.concat(cur.oth).find(z=>z.t==tt&&z.k==kk.join("|"));if(y)openItem(y);return}
     const pa=ev.target.closest("[data-padd]"),pq=ev.target.closest("[data-pq]");if(!pa&&!pq)return;let msg="";
     if(pa){m.shopKeys=m.shopKeys.concat(x.k);m.shopQty[x.k]=1;msg=tx("Added to list","انضاف للقائمة")}
     else{const n=(+m.shopQty[x.k]||1)+(pq.dataset.pq=="+"?1:-1);if(n<1){m.shopKeys=m.shopKeys.filter(z=>z!=x.k);delete m.shopQty[x.k];msg=tx("Removed from list","انشال من القائمة")}else m.shopQty[x.k]=Math.min(99,n)}
     document.getElementById("pbar").innerHTML=pbar(x);window._shopRefresh&&window._shopRefresh();window._saveShop(msg)}})};
 }

 // ---- Expenses: tap a slice or a name -> details sheet ----
 { const ec=document.querySelector('.card[data-k="e"]');
  ec.addEventListener("click",ev=>{const t=ev.target.closest("[data-cat]");if(!t||!OK)return;ev.stopPropagation();const mon=t.dataset.mon||m.mon,cs=monCats(m,mon),tot=cs.reduce((a,x)=>a+x[1],0)||1,k=t.dataset.cat,ks=k=="_other"?cs.slice(6).map(x=>x[0]):[k],es=m.ex.filter(x=>x.date.startsWith(mon)&&ks.includes(x.cat)).sort((a,b)=>b.date.localeCompare(a.date)),v=es.reduce((a,x)=>a+x.amount,0),pl=ks.reduce((a,q)=>a+m.planOf(q),0),i=cs.findIndex(x=>x[0]==k),col=DCOL[k=="_other"?6:i]||NAVY;
   show(col,`<h3><i style="width:14px;height:14px;border-radius:4px;background:${col};display:inline-block"></i>${k=="_other"?tx("Other","أخرى"):nm(k)}</h3>
    <div class="ptr"><div><small>${tx("Spent","صرفت")}</small><b>${M(v)}</b><small>${Math.round(v/tot*100)}% ${tx("of the month","من الشهر")}</small></div>${pl?`<div><small>${tx("Plan","الخطة")}</small><b>${M(pl)}</b><small style="color:${v>pl?"#DC2626":GR}">${v>pl?tx(`${M(v-pl)} over`,`فوق ${M(v-pl)}`):tx(`${M(pl-v)} left`,`باقي ${M(pl-v)}`)}</small></div>`:`<div><small>${tx("Expenses","المصاريف")}</small><b>${es.length}</b><small>${tx(`avg ${M(v/Math.max(1,es.length))} each`,`المتوسط ${M(v/Math.max(1,es.length))} للواحد`)}</small></div>`}</div>
    ${pl?`<div class="dkbar" style="margin:2px 0 12px"><i style="width:${Math.min(100,v/pl*100)}%;background:${v>pl?"#DC2626":col}"></i></div>`:""}
    <div class="res" style="max-height:44vh;overflow-y:auto">${xrows(es,x=>`${when(x.date)}${k=="_other"?" · "+nm(x.cat):""}`)}</div>`,()=>{})},true); }

 // ---- top bar: Edit (arrange Home) and Settings (language, sign out) ----
 const arrange=()=>{if(OK)return;const names={w:tx("Wallet","المحفظة"),e:tx("Expenses","المصاريف"),s:tx("Store","المتجر"),f:tx("Forsa","فرصة")};let o=order.slice();
  const draw=()=>{const l=sh.querySelector(".ord");l.innerHTML=o.map((k,i)=>`<div class="ordr"><span>${names[k]}</span><button data-up="${i}" ${i?"":"disabled"} aria-label="${tx("Up","فوق")}">${PH("caret-up")}</button><button data-dn="${i}" ${i<3?"":"disabled"} aria-label="${tx("Down","تحت")}">${PH("caret-down")}</button></div>`).join("")};
  show(NAVY,`<h3><span style="color:${NAVY};line-height:0">${PH("pencil-simple")}</span>${tx("Arrange Home","ترتيب الرئيسية")}</h3><div class="ord"></div><button class="go" id="osv">${tx("Save","حفظ")}</button>`,()=>{draw();
   sh.querySelector(".ord").onclick=ev=>{const b=ev.target.closest("button");if(!b)return;const i=+(b.dataset.up??b.dataset.dn),j=b.dataset.up!=null?i-1:i+1;[o[i],o[j]]=[o[j],o[i]];draw()};
   document.getElementById("osv").onclick=()=>{try{localStorage.setItem("s-order",JSON.stringify(o))}catch(e){}close();location.reload()}})};
 // ---- Store shopping list: x removes in place ----
 { const sc=document.querySelector('.card[data-k="s"]');sc&&sc.addEventListener("click",ev=>{if(!ev.target.closest(".slopen"))return;ev.stopPropagation();
  show(GR,`<h3><span style="color:${GR};line-height:0">${PH("basket")}</span>${tx("Shopping list","قائمة التسوق")} · <span class="sln-n">${m.list.length}</span></h3><div id="slsheet">${m._listRows()}</div>`,()=>{})},true);
  // Beshr 2026-11-25: split the list into one list per cheapest store, each copied as plain text to paste into a delivery or notes app
  const qy=k=>Math.max(1,+m.shopQty[k]||1),byStore=()=>{const o={};m.list.forEach(g=>(o[g.best.store]=o[g.best.store]||[]).push(g));return Object.entries(o).sort((a,b)=>b[1].length-a[1].length)};
  const listTxt=(st,gs)=>`${st}\n`+gs.map(g=>`- ${g.item}${g.size?" "+g.size:""} ×${qy(g.k)}`).join("\n");
  dAdd("click",async ev=>{const b=ev.target.closest("[data-slsplit],[data-slcopy],[data-slback]");if(!b)return;ev.stopPropagation();const ls=document.getElementById("slsheet");if(!ls)return;
   if(b.dataset.slback)return window._shopRefresh();
   const G=byStore();
   if(b.dataset.slsplit){window.track&&window.track("list_split","store","");ls.innerHTML=`<div class="sgs">${G.map(([st,gs],i)=>`<div class="sgc"><div class="sgh"><span class="sgi">${PH("shopping-cart")}</span><b dir="auto">${esc(st)}</b><small>${gs.length==1?tx("1 item","غرض واحد"):tx(`${gs.length} items`,`${gs.length} أغراض`)} · ${M(p2(gs.reduce((a,g)=>a+g.best.price*qy(g.k),0)))}</small><button class="sgcp" data-slcopy="${i}">${tx("Copy","انسخ")}</button></div>${gs.map(g=>`<div class="sgr"><span dir="auto">${esc(nmI(g.item))}${g.size?` <small><bdi>${esc(g.size)}</bdi></small>`:""}</span><b>×${qy(g.k)}</b></div>`).join("")}</div>`).join("")}</div><button class="slclr sgbk" data-slback="1">${tx("Back to one list","رجوع لقائمة وحدة")}</button>`;return}
   const g=G[+b.dataset.slcopy];if(!g)return;const t=listTxt(g[0],g[1]);
   try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement("textarea");a.value=t;a.setAttribute("readonly","");a.style.cssText="position:fixed;opacity:0";document.body.appendChild(a);a.select();try{document.execCommand("copy")}catch(_){}a.remove()}
   window.track&&window.track("list_copy","store","");b.classList.add("done");b.textContent=tx("Copied","تم النسخ");window._toast(tx("Copied. Paste anywhere","تم النسخ. الصق في أي تطبيق"))},true);
  // Forsa card: "+1 more tip" opens the other tips in place (no swipe)
  dAdd("click",ev=>{const b=ev.target.closest(".dkmore");if(!b)return;ev.stopPropagation();ev.preventDefault();window.track&&window.track("tip_more","forsa","");const sp=document.createElement("span");sp.className="dkm2";sp.innerHTML="<br>"+b.dataset.more;b.replaceWith(sp)},true);
  dAdd("click",ev=>{const b=ev.target.closest("[data-tdadd]");if(!b)return;ev.stopPropagation();const k=b.dataset.tdadd;if(m.shopKeys.includes(k))return;m.shopKeys=m.shopKeys.concat(k);m.shopQty[k]=1;window.track&&window.track("topdeal_add","store","");const msg=window._addMsg(k);window._shopRefresh();window._saveShop(msg)},true);
  // price hold: "Show again" takes the entry off settings/review.held
  dAdd("click",ev=>{const b=ev.target.closest("[data-hclr]");if(!b)return;ev.stopPropagation();b.disabled=true;const id=b.dataset.hclr,rv=m._R.set.review||{},held=(Array.isArray(rv.held)?rv.held:[]).filter(x=>String(typeof x=="string"?x:x&&x.id)!=id),d=Object.assign({},rv,{held});delete d.id;put("settings","review",d).then(()=>reload(),e=>{b.disabled=false;failT("save",e)})},true);
  // clear the whole list: instant, with Undo for 6 s (his delete rule)
  dAdd("click",ev=>{const c=ev.target.closest("[data-slclear],[data-slundo]");if(!c)return;ev.stopPropagation();
   if(c.dataset.slclear){window._slBak={keys:m.shopKeys.slice(),qty:Object.assign({},m.shopQty)};m.shopKeys=[];window._shopRefresh();window._saveShop();
    const ls=document.getElementById("slsheet");if(ls){ls.insertAdjacentHTML("beforeend",`<button class="slclr undo" data-slundo="1">${tx("List cleared · Undo","انمسحت القائمة · تراجع")}</button>`);clearTimeout(window._slT);window._slT=setTimeout(()=>{const u=document.querySelector("[data-slundo]");if(u)u.remove()},6000)}}
   else if(window._slBak){m.shopKeys=window._slBak.keys;m.shopQty=window._slBak.qty;window._slBak=null;window._shopRefresh();window._saveShop(tx("List restored","رجعت القائمة"))}},true);
  dAdd("click",ev=>{const q=ev.target.closest("[data-qu],[data-qd]");if(!q)return;ev.stopPropagation();const k=q.dataset.qu||q.dataset.qd,n=Math.max(1,Math.min(99,(+m.shopQty[k]||1)+(q.dataset.qu?1:-1)));m.shopQty[k]=n;window._shopRefresh();window._saveShop()},true);
  sc&&sc.addEventListener("click",ev=>{if(!ev.target.closest("[data-gapopen]"))return;ev.stopPropagation();sc.querySelector(".slopen").click()},true);
  dAdd("click",ev=>{const b=ev.target.closest("[data-slx]");if(!b)return;ev.stopPropagation();const k=b.dataset.slx;m.shopKeys=m.shopKeys.filter(x=>x!=k);
  const row=b.closest(".slr");row.animate([{opacity:1},{opacity:0,transform:"translateX(-12px)"}],{duration:180}).onfinish=()=>window._shopRefresh();
  document.querySelectorAll(`#cw .ptadd[data-add="${CSS.escape(k)}"]`).forEach(x=>{x.classList.remove("on");x.textContent="+"});
  window._saveShop(tx("Removed from list","انشال من القائمة"))},true); }
 // ---- Forsa Added: slide category chips, tap a product -> its offers lowest to highest ----
 { { const fc=document.querySelector('.card[data-k="f"]');let sx=0,sy=0,row=null,dx=0,on=0,pid=null;
  // grid tile: press and hold to delete (instant, 6 s Undo)
  { let lt=null,lx=0,ly=0;const stop=()=>{clearTimeout(lt);lt=null;document.querySelectorAll(".agt.hold").forEach(x=>x.classList.remove("hold"))};
   fc&&fc.addEventListener("pointerdown",ev=>{const t=ev.target.closest(".agt");if(!t||!OK)return;lx=ev.clientX;ly=ev.clientY;t.classList.add("hold");lt=setTimeout(()=>{lt=null;t.classList.remove("hold");const a=t.querySelector(".agl");a.dataset.swiped="1";setTimeout(()=>delete a.dataset.swiped,600);try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}window._delKept(t)},550)},true);
   fc&&fc.addEventListener("pointermove",ev=>{if(lt&&Math.hypot(ev.clientX-lx,ev.clientY-ly)>8)stop()},true);
   fc&&fc.addEventListener("pointerup",()=>{if(lt)stop()},true);fc&&fc.addEventListener("pointercancel",stop,true);
   fc&&fc.addEventListener("contextmenu",ev=>{if(ev.target.closest(".agt"))ev.preventDefault()},true);
   fc&&fc.addEventListener("click",ev=>{const a=ev.target.closest(".agl[data-swiped]");if(a){ev.preventDefault();ev.stopPropagation()}},true); }
  // swipe a kept deal left or right to delete it (instant, 6 s Undo: his delete rule)
  fc&&fc.addEventListener("pointerdown",ev=>{const r=ev.target.closest(".asw .afr,.agt");if(!r||!OK)return;row=r;sx=ev.clientX;sy=ev.clientY;dx=0;on=0;pid=ev.pointerId},true);
  fc&&fc.addEventListener("pointermove",ev=>{if(!row||ev.pointerId!=pid)return;const x=ev.clientX-sx,y=ev.clientY-sy;if(!on){if(Math.abs(y)>10&&Math.abs(y)>Math.abs(x)){row=null;return}if(Math.abs(x)>10){on=1;row.closest(".asw").classList.add("sw");try{row.setPointerCapture(pid)}catch(e){}}}
   if(on){dx=x;row.style.transition="none";row.style.transform=`translateX(${dx}px)`;if(row.classList.contains("agt"))row.style.opacity=Math.max(.3,1-Math.abs(dx)/(row.offsetWidth*1.5));row.closest(".asw").dataset.side=dx<0?"r":"l"}},true);
  const end=ev=>{if(!row)return;const r=row,w=r.offsetWidth;row=null;if(!on)return;const ga=r.querySelector(".agl")||r;r.dataset.swiped=ga.dataset.swiped="1";setTimeout(()=>{delete r.dataset.swiped;delete ga.dataset.swiped},350);
   if(Math.abs(dx)>Math.min(110,w*.3)){r.style.transition="transform .2s ease-out";r.style.transform=`translateX(${dx<0?-w:w}px)`;r.style.opacity=0;setTimeout(()=>window._delKept(r.closest(".asw")),200)}
   else{r.style.transition="transform .2s ease-out";r.style.transform="";setTimeout(()=>r.closest(".asw").classList.remove("sw"),200)}};
  fc&&fc.addEventListener("pointerup",end,true);fc&&fc.addEventListener("pointercancel",end,true);
  fc&&fc.addEventListener("click",ev=>{const r=ev.target.closest(".afr[data-swiped]");if(r){ev.preventDefault();ev.stopPropagation()}},true);
  window._delKept=box=>{const id=box.dataset.did,d=m.deals.find(x=>x.id==id);if(!d)return;const kept=box.closest(".kept"),kd=(box.closest(".akw")||{dataset:{}}).dataset.kind;
   const h=box.offsetHeight;box.animate([{height:h+"px",opacity:1},{height:"0px",opacity:0}],{duration:180,easing:"ease-out"}).onfinish=()=>{box.remove();const c=(kept.querySelector("[data-acat].on")||{dataset:{}}).dataset.acat||"";kept.innerHTML=addedHTML(m.deals.filter(x=>x.status=="saved"),kd);const b=c&&kept.querySelector(`[data-acat="${CSS.escape(c)}"]`);if(b)b.click()};
   const set=st=>{d.status=st;const raw=Object.assign({},d.raw);delete raw.id;delete raw.shared;raw.status=st;d.raw.status=st;return put("deals",d.id,raw).catch(e=>failT("save",e))};set("hidden");
   const n=m.deals.filter(x=>x.status=="saved").length,kn=fc.querySelector(".keptn");if(kn)kn.textContent=n;
   const old=fc.querySelector(".aundo");if(old)old.remove();kept.insertAdjacentHTML("beforebegin",`<button class="aundo">${tx("Deal deleted · Undo","انحذفت الصفقة · تراجع")}</button>`);const u=fc.querySelector(".aundo");clearTimeout(window._auT);window._auT=setTimeout(()=>u.remove(),6000);
   u.onclick=ev=>{ev.stopPropagation();u.remove();set("saved");kept.innerHTML=addedHTML(m.deals.filter(x=>x.status=="saved"),kd);if(kn)kn.textContent=m.deals.filter(x=>x.status=="saved").length}}; }
 const fc=document.querySelector('.card[data-k="f"]');fc&&fc.addEventListener("click",ev=>{const ak=ev.target.closest("[data-ak]");if(ak&&OK){ev.stopPropagation();const box=ak.closest(".kept");box.innerHTML=addedHTML(m.deals.filter(x=>x.status=="saved"),ak.dataset.ak);box.animate([{opacity:.4},{opacity:1}],{duration:200});return}
  const c=ev.target.closest("[data-acat]"),r=ev.target.closest("[data-fam]");if(!(c||r)||!OK)return;ev.stopPropagation();ev.preventDefault();
  if(c){const box=c.closest(".kept"),k=c.dataset.acat,kd=(c.closest(".akw")||{dataset:{}}).dataset.kind,all=m.deals.filter(x=>x.status=="saved"&&(!kd||dKind(x)==kd));const was=c.classList.contains("on");box.querySelectorAll("[data-acat]").forEach(b=>b.classList.toggle("on",b==c&&!was));const kk=was?"":k;
   c.scrollIntoView({inline:"center",block:"nearest",behavior:"smooth"});const rw=box.querySelector(".arows");rw.innerHTML=addedRows(kk?all.filter(d=>dCat(d)==kk):all);rw.animate([{opacity:.3},{opacity:1}],{duration:220});return}
  const g=AFAM[r.dataset.fam];if(!g)return;show(AMB,`<h3><span style="color:${AMB};line-height:0">${PH("fire")}</span><span dir="auto">${esc(dFam(g[0]))}</span> <small class="ds" style="font-size:13px;font-weight:500">${g.length>1?tx(`${g.length} offers · lowest first`,`${g.length} عروض · الأرخص أول`):""}</small></h3><div class="res">${famSheetHTML(g)}</div>`,()=>{})},true); }
 // ---- Wallet budget rows: pencil beside each item -> change its monthly amount ----
 { const wc=document.querySelector('.card[data-k="w"]');wc&&wc.addEventListener("click",ev=>{const b=ev.target.closest("[data-pe]");if(!b)return;ev.stopPropagation();ev.preventDefault();const k=b.dataset.pe,cur=m.planOf(k);
  show(NAVY,`<h3><span style="color:${NAVY};line-height:0">${PH("pencil-simple")}</span>${nm(k)}</h3><p class="ds" style="margin:0 0 12px">${tx("Monthly amount","المبلغ الشهري")}</p><input id="pev" class="inp" type="number" inputmode="decimal" min="0" value="${cur||""}" placeholder="0" style="width:100%;font-size:22px;padding:12px 14px;border:1px solid #E2E8F0;border-radius:14px;box-sizing:border-box;font-family:inherit"><button class="go" id="pesv">${tx("Save","حفظ")}</button>`,()=>{const i=document.getElementById("pev");setTimeout(()=>i.focus(),250);
   document.getElementById("pesv").onclick=async()=>{const v=Math.max(0,+i.value||0),its=JSON.parse(JSON.stringify(m.planRaw||{}));its[k]=Object.assign({},its[k]||{},{plan:v});
    try{await put("settings","plan",{items:its});close();toast(tx("Saved","تم الحفظ"));setTimeout(reload,500)}catch(e){failT("save",e)}}})},true); }
 // ---- edit anything you can see (Beshr 2026-11-25): a cost (amount, date, category, note, delete), balance, money in, debts, goals ----
 { const num=(id,l,v)=>`<label class="fl"><small>${l}</small><input id="${id}" class="txt" type="number" inputmode="decimal" min="0" value="${v==null||v===""?"":v}" placeholder="0"></label>`,
   txt=(id,l,v)=>`<label class="fl"><small>${l}</small><input id="${id}" class="txt" value="${esc(v||"")}" maxlength="60"></label>`,
   dte=(id,l,v)=>`<label class="fl"><small>${l}</small><input id="${id}" class="txt" type="date" value="${v||ymd(new Date())}" max="${ymd(new Date())}"></label>`,
   V=id=>{const e=document.getElementById(id);return e?e.value:""},N=id=>Math.round((+V(id)||0)*100)/100,
   done=msg=>{close();toast(msg||tx("Saved","انحفظ"));setTimeout(reload,350)},fail=e=>failT("save",e),
   delBtn=`<button class="delx" id="fdel">${PH("trash")} ${tx("Delete","حذف")}</button>`,
   arm=(fn)=>{const b=document.getElementById("fdel");if(!b)return;b.onclick=async()=>{if(!b.dataset.sure){b.dataset.sure=1;b.innerHTML=PH("trash")+" "+tx("Tap again to delete","اضغط مرة ثانية للحذف");return}try{await fn()}catch(e){fail()}}};
  const editCost=id=>{const x=m.ex.find(e=>e.id==id);if(!x)return;const raw=m._raw&&m._raw[id]||{};
   show(NAVY,`<h3>${PH("pencil-simple")}${tx("Edit expense","عدّل المصروف")}</h3>${num("fa",tx("Amount","المبلغ"),x.amount)}${dte("fd",tx("Date","التاريخ"),x.date)}<div class="chips fcat">${LOG_CATS.filter(k=>BY[k]).map(k=>`<button data-k="${k}" class="${k==x.cat?"sel":""}">${nm(k)}</button>`).join("")}</div>${txt("fn",tx("Note","ملاحظة"),x.note)}<button class="go" id="fsv">${tx("Save","حفظ")}</button>${delBtn}`,()=>{
    sh.querySelectorAll(".fcat button").forEach(b=>b.onclick=()=>{sh.querySelectorAll(".fcat button").forEach(y=>y.classList.remove("sel"));b.classList.add("sel")});
    document.getElementById("fsv").onclick=async()=>{const a=N("fa"),d=V("fd");if(!(a>0)||!/^\d{4}-\d{2}-\d{2}$/.test(d))return toast(tx("Check amount and date","تأكد من المبلغ والتاريخ"));const c=(sh.querySelector(".fcat .sel")||{dataset:{k:x.cat}}).dataset.k;
     try{await put("expenses",id,Object.assign({},raw,{date:d,amount:a,cat:c,note:V("fn").slice(0,120),createdAt:x.createdAt||Date.now(),aiDone:true,edited:Date.now()}));done()}catch(e){fail()}};
    arm(async()=>{await del("expenses",id);close();reload();await new Promise(r=>setTimeout(r,500));const u=document.createElement("button");u.className="smsbar";u.innerHTML=PH("trash")+"<span>"+tx("Expense deleted","انحذف المصروف")+"</span><b>"+tx("Undo","تراجع")+"</b>";document.getElementById("app").appendChild(u);const kill=setTimeout(()=>u.remove(),6000);
     u.onclick=async()=>{clearTimeout(kill);u.remove();try{await put("expenses",id,Object.assign({},raw,{date:x.date,amount:x.amount,cat:x.cat,note:x.note,createdAt:x.createdAt}));reload()}catch(e){fail()}}})})};
  const editBal=()=>{const s0=m.start||{};show(NAVY,`<h3>${PH("wallet")}${tx("Money now","فلوسك الحين")}</h3><p class="ds" style="margin:0 0 10px">${tx("What you have now. The app updates it with each expense and money in.","اللي معك الحين. يتغيّر مع كل مصروف ودخل.")}</p>${num("fc",tx("Cash","كاش"),s0.cash)}${num("fb",tx("Bank","البنك"),s0.bank)}<button class="go" id="fsv">${tx("Save","حفظ")}</button>`,()=>{
    document.getElementById("fsv").onclick=async()=>{try{await put("settings","balance",{cash:N("fc"),bank:N("fb"),asOf:ymd(new Date()),at:Date.now()});done()}catch(e){fail()}}})};
  const INC=[["salary",tx("Salary","راتب")],["side",tx("Side job","شغل جانبي")],["refund",tx("Refund","استرجاع")],["gift",tx("Gift","هدية")],["other",tx("Other","أخرى")]];
  // v195 (Beshr): delete a money-in entry from the Money in sheet. Tap a row, tap Delete, tap again to confirm; Undo toast for 6 s.
  const incList=()=>{const L=m.inc.filter(x=>x.id).sort((a,b)=>(b.date>a.date?1:b.date<a.date?-1:b.createdAt-a.createdAt)).slice(0,8);return L.length?`<div class="ds" style="margin:12px 0 4px">${tx("Recent money in","آخر الدخل")}</div><div class="res" style="max-height:26vh;overflow-y:auto">${L.map(x=>`<div class="r xr" data-iid="${esc(x.id)}" role="button"><span>${esc(x.date)}${x.note?` <small class="ds">${esc(x.note.slice(0,40))}</small>`:""}</span><b>${M(x.amount)}</b><span class="xpen" aria-label="${tx("Delete","حذف")}">${PH("trash")}</span></div>`).join("")}</div>`:""};
  const delInc=id=>{const x=m.inc.find(e=>e.id==id);if(!x)return;const raw=(m._raw&&m._raw[id])||x;
   show(GR,`<h3>${PH("trash")}${tx("Delete this money in?","تحذف هذا الدخل؟")}</h3><p class="ds" style="margin:0 0 12px;overflow-wrap:anywhere">${esc(x.date)} · <b>${M(x.amount)}</b>${x.note?" · "+esc(x.note.slice(0,60)):""}</p><button class="delx" id="fdel">${PH("trash")} ${tx("Delete","حذف")}</button>`,()=>{
    arm(async()=>{await del("income",id);close();reload();await new Promise(r=>setTimeout(r,500));const u=document.createElement("button");u.className="smsbar";u.innerHTML=PH("trash")+"<span>"+tx("Money in deleted","انحذف الدخل")+"</span><b>"+tx("Undo","تراجع")+"</b>";document.getElementById("app").appendChild(u);const kill=setTimeout(()=>u.remove(),6000);
     u.onclick=async()=>{clearTimeout(kill);u.remove();try{const d=Object.assign({},raw);delete d.id;await put("income",id,d);reload()}catch(e){fail()}}})})};
  const editInc=()=>show(GR,`<h3>${PH("arrow-down-left")}${tx("Money in","دخل")}</h3>${num("fa",tx("Amount","المبلغ"),"")}<div class="chips fcat">${INC.map(([k,l],i)=>`<button data-k="${k}" class="${i?"":"sel"}">${l}</button>`).join("")}</div>${dte("fd",tx("Date","التاريخ"))}${txt("fn",tx("From (optional)","من (اختياري)"),"")}${incList()}<button class="go" id="fsv">${tx("Save","حفظ")}</button>`,()=>{
    sh.querySelectorAll(".fcat button").forEach(b=>b.onclick=()=>{sh.querySelectorAll(".fcat button").forEach(y=>y.classList.remove("sel"));b.classList.add("sel")});
    document.getElementById("fsv").onclick=async()=>{const a=N("fa");if(!(a>0))return toast(tx("Enter amount","اكتب المبلغ"));try{await put("income",newId(),{amount:a,date:V("fd")||ymd(new Date()),type:sh.querySelector(".fcat .sel").dataset.k,note:V("fn").slice(0,60),createdAt:Date.now()});done()}catch(e){fail()}}});
  const editDebt=id=>{const d=m.debts.find(x=>x.id==id)||{};show(NAVY,`<h3>${PH("credit-card")}${id?esc(nmI(d.name)):tx("Add debt","أضف دين")}</h3>${txt("fn",tx("Who / what","لمين / وش"),d.name)}${num("ft",tx("Total","المجموع"),d.total)}${num("fp",tx("Paid","مسدد"),d.paid||0)}<button class="go" id="fsv">${tx("Save","حفظ")}</button>${id?delBtn:""}`,()=>{
    document.getElementById("fsv").onclick=async()=>{const n=V("fn").trim(),t=N("ft");if(!n||!(t>0))return toast(tx("Enter name and total","اكتب الاسم والمجموع"));try{await put("debts",id||newId(),{name:n.slice(0,60),total:t,paid:Math.min(t,N("fp")),createdAt:d.createdAt||Date.now()});done()}catch(e){fail()}};
    arm(async()=>{await del("debts",id);done(tx("Deleted","انحذف"))})})};
  const editGoal=id=>{const g=m.goals.find(x=>x.id==id)||{};show(NAVY,`<h3>${PH("target")}${id?esc(g.name):tx("Add goal","أضف هدف")}</h3>${txt("fn",tx("Goal","الهدف"),g.name)}${num("ft",tx("Target","المبلغ المطلوب"),g.target)}${num("fs",tx("Saved so far","وفرت لين الحين"),g.saved||0)}<button class="go" id="fsv">${tx("Save","حفظ")}</button>${id?delBtn:""}`,()=>{
    document.getElementById("fsv").onclick=async()=>{const n=V("fn").trim(),t=N("ft");if(!n||!(t>0))return toast(tx("Enter name and target","اكتب الاسم والمبلغ"));const raw=(m._raw&&m._raw[id])||{};try{await put("goals",id||newId(),Object.assign({},raw,{name:n.slice(0,60),target:t,saved:N("fs"),createdAt:g.createdAt||raw.createdAt||Date.now()}));done()}catch(e){fail()}};
    arm(async()=>{await del("goals",id);done(tx("Deleted","انحذف"))})})};
  dAdd("click",ev=>{const x=ev.target.closest("[data-xid]"),a=ev.target.closest("[data-act]");if(!x&&!a&&!ev.target.closest("[data-iid]"))return;if(!sh.contains(ev.target)&&!OK)return;ev.stopPropagation();ev.preventDefault();
   const ii=ev.target.closest("[data-iid]");if(ii)return delInc(ii.dataset.iid);if(x)return editCost(x.dataset.xid);const k=a.dataset.act,id=a.dataset.id||"";if(k=="bal")editBal();else if(k=="inc")editInc();else if(k=="debt")editDebt(id);else if(k=="goal")editGoal(id)},true);
  dAdd("click",ev=>{const b=ev.target.closest("[data-emp]");if(!b)return;ev.stopPropagation();ev.preventDefault();if(b.dataset.emp=="bal")editBal();else smsGuide(0)},true); }
// ---- v218 month-end statement check: pick the statement, see lines with no matching cost, add each with one tap. Nothing is saved unless tapped; the file is not kept ----
 const stmtSheet=()=>show(NAVY,`<h3><span style="color:${NAVY};line-height:0">${PH("receipt")}</span>${tx("Statement check","فحص كشف الحساب")}</h3><p class="ds stp">${tx("Pick a statement (PDF or photo) to find missing expenses. Only lines you Add are saved. File not kept.","اختر الكشف (PDF أو صورة) وشوف المصاريف الناقصة. ينحفظ بس اللي تضيفه. الملف ما ينحفظ.")}</p><div class="pick"><label><span>${PH("camera")}</span>${tx("Take photo","صوّر")}<input type="file" accept="image/*" capture="environment" hidden></label><label><span>${PH("file-arrow-up")}</span>${tx("Pick PDF or photo","اختر PDF أو صورة")}<input type="file" accept="image/*,application/pdf" hidden></label></div><div class="sres"></div>`,()=>{
  const out=sh.querySelector(".sres");
  const draw=(lines,miss)=>{const nm0=lines.length-miss.length;
   out.innerHTML=`<div class="ssum">${miss.length?tx(`${lines.length} lines · ${nm0} match · <b>${miss.length} missing</b>`,`${lines.length} عملية · ${nm0} مطابقة · <b>${miss.length} ناقصة</b>`):tx(`${lines.length} lines · all match`,`${lines.length} عملية · كلها مطابقة`)}</div>`+
    miss.map(l=>{const cat=smsCat(l.desc);return `<div class="srow" data-i="${l.i}"><span class="sd"><b><bdi>${esc(l.desc||tx("No description","بدون وصف"))}</bdi></b><small>${esc(when(l.date))} · ${nm(BY[cat]?cat:"flex")}</small></span><b class="sa">${M2(l.amount)}</b><button class="sadd">${tx("Add","أضف")}</button></div>`}).join("");
   out.querySelectorAll(".srow").forEach(row=>{const l=miss.find(x=>x.i==row.dataset.i),btn=row.querySelector(".sadd");btn.onclick=async()=>{btn.disabled=true;const cat=smsCat(l.desc);
    try{await addCost(l.amount,BY[cat]?cat:"flex",l.desc,l.date);row.classList.add("ok");btn.outerHTML=`<span class="sok" aria-label="${tx("Added","انضاف")}">✓</span>`;window._huntDirty=1}catch(e){btn.disabled=false;failT("save",e)}}})};
  sh.querySelectorAll(".pick input").forEach(inp=>inp.onchange=async()=>{const f=inp.files&&inp.files[0];inp.value="";if(!f)return;
   sh.querySelector(".pick").style.display="none";out.innerHTML=`<span class="think" style="justify-content:center;margin:18px 0"><i></i>${tx("Reading statement","قراءة الكشف")}</span>`;
   try{const lines=await readStatement(f);window.track&&window.track("statement_read","settings","");
    if(!lines.length){out.innerHTML=`<div class="empty">${tx("No lines found. Try a clearer file.","ما لقيت عمليات. جرّب ملف أوضح.")}</div>`;sh.querySelector(".pick").style.display="";return}
    draw(lines,WL.matchStatement(lines,m.ex).missing)}
   catch(e){out.innerHTML=`<div class="empty">${esc(errTx("stmt",e))}</div>`;sh.querySelector(".pick").style.display=""}})});
 // ---- bank messages, fully automatic: the Shortcut (iPhone) or MacroDroid (Android) sends each bank SMS to log_sms with the user's key; guide = WOB.guide (new/onboard.js) ----
 const SMS_URL=SB_URL+"/rest/v1/rpc/log_sms?apikey="+SB_KEY,SHORTCUT_LINK="https://www.icloud.com/shortcuts/c05947a42c94452caf97b23cd288c21c";// iCloud link of the shared "Wallet bank messages" Shortcut (Beshr makes it once)
 const lastSmsT=async()=>{const r=await sb.from("app_docs").select("id,updated_at,data").in("coll",["expenses","income"]).eq("data->>src","sms").like("id","sms-%").order("updated_at",{ascending:false}).limit(10);if(r.error)throw r.error;const x=(r.data||[]).find(d=>WL.isShortcutId(d.id)&&!String((d.data||{}).note||"").startsWith("TEST CHECK")); // only rows the Shortcut wrote (a pasted message does not count)
  return x?new Date(x.updated_at).getTime():0};
 const smsGuide=first=>window.WOB&&WOB.guide({lang:AR?"ar":"en",first,smsUrl:SMS_URL,shortcut:SHORTCUT_LINK,
  getKey:async()=>{const r=await sb.rpc("my_sms_key");if(r.error)throw r.error;return r.data||""},
  lastSms:lastSmsT,
  newKey:async()=>{const r=await sb.rpc("rotate_sms_key");if(r.error)throw r.error;return r.data||""},
  test:async k=>{const r=await fetch(SMS_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({k,msg:"Purchase\nAmount: SAR 1\nAt: TEST CHECK "+Date.now()})});const j=await r.json();
   try{await sb.from("app_docs").delete().eq("coll","expenses").like("data->>note","TEST CHECK%")}catch(e){}return r.ok?String(j):""}});

 // ---- v221 bank-message status (rules in wlogic.js smsStatus/smsLine, tested). Real messages only: the test button does not count. Nothing shows for people who never got a bank message. ----
 let smsSt=null;
 const smsFix=async()=>{try{const r=await sb.rpc("my_sms_key");const k=r.data||"";if(k){await navigator.clipboard.writeText(k);toast(tx("Key copied. Paste it in your Shortcut.","انتسخ المفتاح. الصقه في الاختصار."),3000)}}catch(e){}smsGuide(0)};window._smsFix=smsFix;
 const smsPaint=()=>{try{const hd=document.querySelector(".hd"),d=hd&&hd.querySelector(":scope>div.d");if(!d||d.classList.contains("pchw")||!smsSt||smsSt.state!="warn")return;d.outerHTML=`<button class="d chkp smsw" onclick="window._smsFix()">${PH("warning")}<span>${esc(WL.smsLine(smsSt,AR))}</span></button>`}catch(e){}};
 new MutationObserver(smsPaint).observe(app,{childList:true});
 const smsFetch=async()=>{let st=null;try{const r=await sb.rpc("my_sms_status");if(!r.error&&Array.isArray(r.data)&&r.data[0])st=r.data[0]}catch(e){}
  if(!st){try{const t=await lastSmsT();st=t?{last_at:new Date(t).toISOString()}:{}}catch(e){st={}}} // function not applied yet: own newest real row, same rules
  smsSt=WL.smsStatus(st);smsPaint();return smsSt};
 const smsRow=()=>{const b=document.getElementById("ssms");if(!b)return;const t=smsSt?WL.smsLine(smsSt,AR):"";if(!t){b.innerHTML="";b.className="";return}const w=smsSt.state=="warn";b.className="smss "+(w?"warn":"ok");b.innerHTML=`<span>${PH(w?"warning":"receipt")}${esc(t)}</span>`+(w?`<button id="ssfix">${tx("Fix it","صلّحها")}</button>`:"");const f=document.getElementById("ssfix");if(f)f.onclick=()=>{close();setTimeout(smsFix,350)}};
 setTimeout(()=>smsFetch().catch(()=>{}),1200);
 // ---- v187 Friend activity (Beshr 2026-11-25: see who needs help). Only accounts in private.admins get rows (checked on the server); no amounts, only steps and times ----
 const friendRows=async()=>{try{const {data,error}=await sb.rpc("admin_friend_activity");return error||!Array.isArray(data)?null:data}catch(e){return null}};
 const ago=t=>{if(!t)return "";const d=new Date(t),mn=Math.round((Date.now()-d)/6e4);if(mn<2)return tx("just now","الحين");const ar=(n,one,two,pl)=>"قبل "+(n==2?two:n<=10?n+" "+pl:n+" "+one);if(mn<60)return tx(`${mn} min ago`,ar(mn,"دقيقة","دقيقتين","دقائق"));const h=Math.round(mn/60);if(h<24)return h==1?tx("1 h ago","قبل ساعة"):tx(`${h} h ago`,ar(h,"ساعة","ساعتين","ساعات"));const dd=Math.round(h/24);return dd==1?tx("yesterday","أمس"):dd<8?tx(`${dd} days ago`,ar(dd,"يوم","يومين","أيام")):d.toLocaleDateString(AR?"ar-SA-u-nu-latn-ca-gregory":"en-GB",{day:"numeric",month:"short"})};
 const friendSheet=rows=>{const ST=[["home_screen","device-mobile",tx("Home Screen","الشاشة الرئيسية")],["tutorial","info",tx("Tutorial","الشرح")],["setup_done","flag",tx("Setup questions","أسئلة الإعداد")],["salary_set","wallet",tx("Salary","الراتب")],["bills_set","calendar-check",tx("Must pay","الالتزامات")],["first_bill","receipt",tx("First bill","أول فاتورة")],["first_sms","credit-card",tx("Bank messages","رسائل البنك")]];
  const done=r=>ST.filter(s=>!!r[s[0]]).length,act=rows.filter(r=>r.last_active&&Date.now()-new Date(r.last_active)<864e5).length;
  const card=r=>{const n=done(r),nx=ST.find(s=>!r[s[0]]);return `<div class="fa"><div class="fah"><b dir="auto">${esc(r.name||String(r.email||"").split("@")[0]||"?")}</b><span class="fan">${n}/${ST.length}</span></div><div class="fam"><bdi dir="ltr">${esc(r.email||"")}</bdi></div><div class="fam">${tx("Joined","انضم")} ${ago(r.joined)} · ${tx("Active","آخر نشاط")} ${ago(r.last_active)||"—"}</div><div class="fas">${ST.map(s=>`<span class="${r[s[0]]?"on":""}" title="${s[2]}">${PH(s[1])}</span>`).join("")}</div>${nx?`<div class="fanx">${tx("Next step","الخطوة الجاية")}: <b>${nx[2]}</b></div>`:`<div class="fanx ok">${tx("All set","جاهز بالكامل")}</div>`}</div>`};
  show(NAVY,`<h3>${PH("users")}${tx("Friend activity","نشاط الأصدقاء")}</h3><p class="ds" style="margin:-4px 0 10px">${tx(`${rows.length==1?"1 person":rows.length+" people"} · ${act} active today. Only you see this, no amounts.`,`${rows.length} أشخاص · ${act} نشطين اليوم. لك بس، بدون مبالغ.`)}</p><div class="fakey">${ST.map(s=>`<span>${PH(s[1])}${s[2]}</span>`).join("")}</div>${rows.map(card).join("")||`<p class="ds">${tx("Nobody yet.","ما فيه أحد للحين.")}</p>`}<div id="frej"></div>`,()=>{
   // v221: rejected bank messages (wrong or empty key): time + reason only, never a key. Owner only (admin_sms_rejects checks private.admins on the server; others get nothing)
   sb.rpc("admin_sms_rejects").then(({data,error})=>{const b=sh.querySelector("#frej");if(!b||error)return;const v=WL.rejectView(data);b.innerHTML=`<h4 class="frh">${PH("warning")}${tx("Rejected bank messages","رسائل بنك مرفوضة")}</h4>`+(v.length?`<p class="ds" style="margin:0 0 6px">${tx(`${v.length} in 14 days. A friend's Shortcut may have a wrong key.`,`${v.length} خلال 14 يوم. يمكن اختصار صديق فيه مفتاح غلط.`)}</p>`+v.slice(0,20).map(r=>`<div class="frr"><span>${ago(r.at)}</span><b>${AR?r.ar:r.en}</b></div>`).join(""):`<p class="ds">${tx("None in 14 days.","ما فيه خلال 14 يوم.")}</p>`)}).catch(()=>{});
   // v190: counts from admin_visit_counts (owner only; signed-in devices, nothing before sign-in)
   sb.rpc("admin_visit_counts").then(({data,error})=>{const N0=v=>(+v||0).toLocaleString("en-US");const c=Array.isArray(data)?data[0]:data;const p=sh.querySelector(".ds");if(error||!c||!p)return;p.textContent=tx(`${N0(c.users_total)} joined (${N0(c.users_7d)} this week) · ${N0(c.installs_7d)} active phones this week · ${N0(c.invited_opens)} from invites. Only you see this, no amounts.`,`${N0(c.users_total)} سجلوا (${N0(c.users_7d)} هالأسبوع) · ${N0(c.installs_7d)} جوال نشط هالأسبوع · ${N0(c.invited_opens)} من الدعوات. لك بس، بدون مبالغ.`)}).catch(()=>{})})};
 window._friends=async()=>{const r=await friendRows();if(r)friendSheet(r);else toast(tx("Only you see this","لصاحب التطبيق بس"))};

 // ---- Settings > Notifications (JC-015) ----
 const pushRow=async()=>{const box=document.getElementById("spush");if(!box)return;const note=t=>`<p class="setpv" style="font-size:13px;color:#64748B;margin:0 2px 12px;line-height:1.45">${t}</p>`;
  if(!PUSH.can()){box.innerHTML=note(tx("Add Wallet to Home Screen to get notifications","أضف المحفظة للشاشة الرئيسية عشان توصلك الإشعارات"));return}
  if(Notification.permission=="denied"){box.innerHTML=note(tx("Blocked. Turn on in iPhone Settings > Notifications > Wallet.","الإشعارات مقفلة. شغّلها من إعدادات الآيفون ثم الإشعارات ثم المحفظة."));return}
  const sub=Notification.permission=="granted"?await PUSH.cur():null;if(!box.isConnected)return;
  if(!sub){box.innerHTML=`<button class="setb" id="spon" style="background:#0F2A4A;color:#fff">${PH("bell")}<span>${tx("Allow notifications","اسمح بالإشعارات")}</span></button>`+note(tx("Few pings: hunt deals, price drops, quiet-week check, bank messages to check. Never at night.","إشعارات قليلة: صفقات البحث، نزول الأسعار، تذكير الأسبوع الهادي، رسائل بنك للتأكيد. ولا شي بالليل."));
   const b=document.getElementById("spon");b.onclick=async()=>{if(b.disabled)return;b.disabled=true;let r;try{r=await PUSH.enable()}catch(e){r="err"}b.disabled=false;
    if(r=="on"){window.track&&window.track("push_on","settings","");pushRow()}else if(r=="denied"||r=="default")pushRow();else toast(r=="nokey"?tx("Notifications not ready. Try later.","الإشعارات مو جاهزة. جرّب بعدين."):tx("Couldn't turn on. Try again.","ما انفتحت. جرّب مرة ثانية."))};return}
  const K=await PUSH.kinds(sub);if(!box.isConnected)return;
  const L=[["hunt","fire",tx("Hunt deals","صفقات البحث")],["price","tag",tx("Price drops","نزول الأسعار")],["quiet","calendar-check",tx("Quiet-week check","تذكير الأسبوع الهادي")],["bank","receipt",tx("Bank messages to check","رسائل البنك للتأكيد")]];
  box.innerHTML=L.map(([k,ic,t])=>`<button class="setb pk" role="switch" data-pk="${k}" aria-checked="${K[k]!==false}">${PH(ic)}<span>${t}</span><b class="usw">${K[k]!==false?tx("On","شغّال"):tx("Off","مطفي")}</b></button>`).join("")+`<button class="setb" id="spoff" style="background:#fff;border:1px solid #E2E8F0">${PH("bell")}<span>${tx("Turn off","إيقاف")}</span></button>`;
  box.querySelectorAll(".pk").forEach(b=>b.onclick=async()=>{const k=b.dataset.pk,on=K[k]===false,set=v=>{b.setAttribute("aria-checked",v);b.querySelector(".usw").textContent=v?tx("On","شغّال"):tx("Off","مطفي")};K[k]=on;set(on);
   try{await PUSH.save(sub,K)}catch(e){K[k]=!on;set(!on);failT("save",e)}});
  document.getElementById("spoff").onclick=async()=>{await PUSH.off();pushRow()}};
 document.getElementById("gear").onclick=()=>{if(OK)return;show(NAVY,`<h3><span style="color:${NAVY};line-height:0">${PH("gear-six")}</span>${tx("Settings","الإعدادات")}</h3>
   <div class="setl">${PH("translate")}<span>${tx("Language","اللغة")}</span></div><div class="cwseg" style="margin:0 0 16px"><button data-l="en" class="${AR?"":"on"}">English</button><button data-l="ar" class="${AR?"on":""}">العربية</button></div>
   <button class="setb" id="sfa" hidden>${PH("users")}<span>${tx("Friend activity","نشاط الأصدقاء")}</span></button>
   <button class="setb" id="sstmt">${PH("receipt")}<span>${tx("Check statement","فحص كشف الحساب")}</span></button>
   <button class="setb" id="sguide">${PH("receipt")}<span>${tx("Bank messages · auto","رسائل البنك · تلقائي")}</span></button><div id="ssms"></div>
   <button class="setb" id="susage" role="switch" aria-checked="${window.trackIsOn&&window.trackIsOn()?"true":"false"}">${PH("chart-pie-slice")}<span>${tx("Share usage","مشاركة الاستخدام")}<small style="display:block;font-size:12px;color:#64748B;font-weight:400">${tx("Screens and buttons only. Never amounts, names or messages.","بس الشاشات والأزرار. لا مبالغ ولا أسماء ولا رسائل.")}</small></span><b class="usw">${window.trackIsOn&&window.trackIsOn()?tx("On","شغّال"):tx("Off","مطفي")}</b></button>
   <button class="setb" id="sshp" role="switch" aria-checked="${m.prof.share_prices!==false}">${PH("tag")}<span>${tx("Share prices (no name)","شارك الأسعار (بدون اسم)")}<small style="display:block;font-size:12px;color:#64748B;font-weight:400">${tx("Items, stores, prices and hunt words, grouped with others, help find lower prices. Never your name.","الأغراض والمتاجر والأسعار وكلمات البحث، دايماً مع غيرك، تساعد غيرك يلقى أسعار أقل. بدون اسمك.")}</small></span><b class="usw">${m.prof.share_prices!==false?tx("On","شغّال"):tx("Off","مطفي")}</b></button>
   <div class="setl" style="margin-top:16px">${PH("bell")}<span>${tx("Notifications","الإشعارات")}</span></div><div id="spush" style="margin:0 0 4px"></div>
   <button class="setb" id="sinv">${PH("users")}<span>${tx("Invite a friend","ادعُ صديقًا")}</span></button>
   <button class="setb" id="stour">${PH("info")}<span>${tx("How to use","طريقة الاستخدام")}</span></button>
   <button class="setb" id="sq">${PH("list")}<span>${tx("Setup questions","أسئلة الإعداد")}</span></button>
   <button class="setb" id="sarr">${PH("pencil-simple")}<span>${tx("Arrange Home","ترتيب الرئيسية")}</span></button>
   <button class="setb" id="sout">${PH("sign-out")}<span>${tx("Sign out","تسجيل الخروج")}</span></button>
   <button class="setb" id="sdel" style="color:#DC2626;background:#fff;border:1px solid #FECACA">${PH("trash")}<span>${tx("Delete account","حذف الحساب")}</span></button>
   <div id="sdelc" hidden style="background:#FEF2F2;border-radius:12px;padding:12px;margin:4px 0 12px;color:#0F172A;font-size:14px;line-height:1.45"><b style="display:block;color:#DC2626;margin-bottom:4px">${tx("Delete account?","حذف الحساب؟")}</b><span id="sdelm" style="display:block;font-weight:600;margin-bottom:4px;direction:ltr;text-align:${AR?"right":"left"}"></span>${tx("Deletes all expenses, bills, photos and settings for good. No undo.","يحذف كل المصاريف والفواتير والصور والإعدادات نهائياً. ما تقدر ترجعها.")}
    <div style="display:flex;gap:8px;margin-top:10px"><button id="sdeln" style="flex:1;height:40px;border:0;border-radius:10px;background:#fff;color:#0F172A;font:600 14px inherit;font-family:inherit">${tx("Cancel","إلغاء")}</button><button id="sdely" style="flex:1;height:40px;border:0;border-radius:10px;background:#DC2626;color:#fff;font:600 14px inherit;font-family:inherit">${tx("Delete","احذف")}</button></div></div>
   <p class="setpv" style="font-size:12px;color:#64748B;margin:12px 2px 0;line-height:1.45">${PH("shield-check")} ${tx("The owner sees your email and steps, never amounts.","صاحب التطبيق يشوف إيميلك وخطواتك، وأبداً مو مبالغك.")}</p>
   <a class="seto" id="sold" hidden href="${location.pathname.includes('/new/')?'../':''}old.html">${tx("Open old version","افتح النسخة القديمة")}</a>`,()=>{
   // v216: the old-version link is for the app owner only; the server decides (admin_visit_counts raises an error for everyone else), no email is checked here
   sb.rpc("admin_visit_counts").then(({data,error})=>{const c=Array.isArray(data)?data[0]:data;const a=document.getElementById("sold");if(!error&&c&&c.users_total!=null&&a)a.hidden=false}).catch(()=>{});
   sh.querySelectorAll("[data-l]").forEach(b=>b.onclick=async()=>{try{localStorage.setItem("w-lang",b.dataset.l)}catch(e){}try{await Promise.race([PUSH.lang(b.dataset.l),new Promise(r=>setTimeout(r,1500))])}catch(e){}location.reload()});
   pushRow();
   document.getElementById("sarr").onclick=()=>{close();setTimeout(arrange,350)};
   {const iv=document.getElementById("sinv");if(iv)iv.onclick=async()=>{const url=location.origin+"/?ref="+(window.trackRef?window.trackRef():""),text=tx("Try my money app: see what you can spend today, cheaper stores, good deals. As owner I see your email and steps done, never amounts.","جرّب تطبيق فلوسي: يوريك كم تقدر تصرف اليوم، المتاجر الأرخص، والعروض. كصاحب التطبيق أشوف إيميلك والخطوات اللي سويتها، أبداً مو مبالغك.");
    try{if(navigator.share){await navigator.share({title:tx("Smart wallet","المحفظة الذكية"),text,url});window.track&&window.track("invite_sent","settings","share");return}}catch(e){if(e&&e.name=="AbortError")return}
    try{await navigator.clipboard.writeText(text+" "+url);window.track&&window.track("invite_sent","settings","copy");const sp=iv.querySelector("span");sp.textContent=tx("Link copied","انتسخ الرابط");setTimeout(()=>sp.textContent=tx("Invite a friend","ادعُ صديقًا"),2000)}catch(e){iv.querySelector("span").textContent=url}}}
   {const u=document.getElementById("sshp");if(u)u.onclick=async()=>{const on=m.prof.share_prices===false,set=v=>{u.setAttribute("aria-checked",v);u.querySelector(".usw").textContent=v?tx("On","شغّال"):tx("Off","مطفي")};set(on);
    try{const p=Object.assign({},m.prof,{share_prices:on});await put("settings","profile",p);m.prof=p}catch(e){set(!on);failT("save",e)}}}
   {const u=document.getElementById("susage");if(u)u.onclick=()=>{const on=!(window.trackIsOn&&window.trackIsOn());window.trackOn&&window.trackOn(on);u.setAttribute("aria-checked",on);u.querySelector(".usw").textContent=on?tx("On","شغّال"):tx("Off","مطفي")}}
   smsRow();smsFetch().then(smsRow).catch(()=>{});{const b=document.getElementById("sfa");friendRows().then(r=>{if(r&&b&&b.isConnected){b.hidden=false;b.onclick=()=>friendSheet(r)}})}
   document.getElementById("sstmt").onclick=()=>{close();setTimeout(stmtSheet,350)};
   document.getElementById("sguide").onclick=()=>{close();setTimeout(()=>smsGuide(0),350)};
   document.getElementById("stour").onclick=()=>{close();setTimeout(()=>window.WOB&&WOB.tour({lang:AR?"ar":"en"}),400)};
   document.getElementById("sq").onclick=()=>{close();setTimeout(()=>wobSetup(true),350)};
   {const c=document.getElementById("sdelc");document.getElementById("sdel").onclick=()=>{sb.auth.getSession().then(({data})=>{const e=data&&data.session&&data.session.user&&data.session.user.email;const m=document.getElementById("sdelm");if(m)m.textContent=e||""}).catch(()=>{});c.hidden=false;c.scrollIntoView({block:"nearest",behavior:"smooth"})};document.getElementById("sdeln").onclick=()=>{c.hidden=true};
    const y=document.getElementById("sdely");y.onclick=async()=>{if(y.disabled)return;y.disabled=true;y.textContent=tx("Deleting…","جاري الحذف…");try{try{await Promise.race([PUSH.off(),new Promise(r=>setTimeout(r,1500))])}catch(e){}if(await delAccount()){c.innerHTML=`<b style="display:block;color:#DC2626;margin-bottom:4px">${tx("Login not removed","ما انحذف تسجيل الدخول")}</b>${tx("Data deleted, but login wasn't removed. Try later.","انحذفت البيانات، بس تسجيل الدخول ما انحذف. جرّب بعدين.")}<button id="sdelok" style="display:block;width:100%;height:40px;margin-top:10px;border:0;border-radius:10px;background:#fff;color:#0F172A;font:600 14px inherit;font-family:inherit">${tx("OK","تمام")}</button>`;document.getElementById("sdelok").onclick=()=>location.replace(location.pathname);return}location.replace(location.pathname)}catch(e){y.disabled=false;y.textContent=tx("Couldn't delete. Try again","ما انحذف. جرّب مرة ثانية")}}}
   document.getElementById("sout").onclick=async()=>{try{localStorage.removeItem("w-cache");try{await WD.clear()}catch(e){}try{await Promise.race([PUSH.off(),new Promise(r=>setTimeout(r,1500))])}catch(e){}await sb.auth.signOut()}catch(e){}location.reload()}})};
 // ---- v216 first step: after setup (and the tour), ONE ask: add the first expense, by hand or by bank messages. Only while no expense exists ----
 const afterSetup=()=>{if(!firstStepOn(m.ex))return smsGuide(1);show(ACC.e,`<h3><span style="color:${ACC.e};line-height:0">${PH("plus-circle")}</span>${tx("Add first expense","أضف أول مصروف")}</h3><p class="ds" style="margin:-4px 0 14px">${tx("One expense starts your day and month.","مصروف واحد يبدأ يومك وشهرك.")}</p><button class="go" id="fs1">${tx("Add by hand · 30 sec","أضفه يدوياً · 30 ثانية")}</button><button class="go" id="fs2" style="background:#EEF2F7;color:${NAVY}">${tx("Connect bank messages (1 min)","اربط رسائل البنك (دقيقة)")}</button>`,()=>{
  document.getElementById("fs1").onclick=()=>{close();setTimeout(()=>window._ACT&&window._ACT[0](),350)};document.getElementById("fs2").onclick=()=>{close();setTimeout(()=>smsGuide(1),350)}})};
 // ---- first-time questions, then the tour (new accounts: no salary and no setup saved yet) ----
 const wobSetup=preview=>{if(!window.WOB||document.querySelector(".wob"))return;window._wobShown=1;
  WOB.setup({lang:AR?"ar":"en",preview,salary:m.income,payday:m.payday,pools:wobPools(m),onLang:l=>{try{localStorage.setItem("w-lang",l)}catch(e){}},
   save:a=>wobSave(m,a),skip:async()=>{await put("settings","profile",Object.assign({},m.prof,{setup:{at:Date.now(),skipped:true}}));await wobCache()},
   done:how=>{if(preview)return;if(window.__WOB_DEMO)return window.__WOB_DEMO(how);const ar=(()=>{try{return localStorage.getItem("w-lang")=="ar"}catch(e){return AR}})();if(how=="tour"||how=="home"){try{localStorage.setItem(how=="tour"?"w-tour-next":"w-guide-next","1")}catch(e){}}if(ar!=AR||how!="skip")location.reload()}})};
 if(!soft&&!window._wobShown&&!m.income&&!m.prof.setup)setTimeout(()=>wobSetup(false),250);
 try{if(!soft&&localStorage.getItem("w-guide-next")){localStorage.removeItem("w-guide-next");setTimeout(afterSetup,700)}else if(!soft&&localStorage.getItem("w-tour-next")){localStorage.removeItem("w-tour-next");setTimeout(()=>window.WOB&&WOB.tour({lang:AR?"ar":"en",done:()=>setTimeout(afterSetup,450)}),700)}}catch(e){}
 // ---- after a save, come back to the same place ----
 try{const u=JSON.parse(sessionStorage.getItem("w-ui")||"null");sessionStorage.removeItem("w-ui");
  if(u&&Date.now()-u.t<20000&&u.ok&&document.querySelector(`.card[data-k="${u.ok}"]`)){OK=u.ok;TL.tap=now()-5;TL.close=1e9;setTimeout(()=>{const c=document.querySelector(`.card[data-k="${u.ok}"]`);c.scrollTop=u.top||0;if(u.cw&&window._cwOpen)window._cwOpen(u.cw.k,u.cw.who)},60)}}catch(e){}

 // ---- Expenses: tap a day bar -> that day's costs ----
 { const ec=document.querySelector('.card[data-k="e"]');ec.addEventListener("click",ev=>{const b=ev.target.closest("[data-day]");if(!b||!OK)return;ev.stopPropagation();const d=b.dataset.day,es=m.ex.filter(x=>x.date==d),t=es.reduce((a,x)=>a+x.amount,0);
  show(NAVY,`<h3>${when(d)} <small class="ds" style="font-size:14px;color:${G};font-weight:500">${M(t)}</small></h3><div class="res" style="max-height:50vh;overflow-y:auto">${xrows(es)}</div>`,()=>{})},true); }

 { const ec=document.querySelector('.card[data-k="e"]');ec.addEventListener("click",ev=>{const b=ev.target.closest("[data-mnav]");if(!b||!OK)return;ev.stopPropagation();const box=ec.querySelector(".ringsec"),mon=b.dataset.mnav,
   dPl=m.items.filter(i=>i.g=="Living"||i.g=="Personal").reduce((a,i)=>a+m.planOf(i.k),0),dSp=m.items.filter(i=>i.g=="Living"||i.g=="Personal").reduce((a,i)=>a+(m.spent[i.k]||0),0);
   const go=()=>{box.innerHTML=ringFor(m,mon,dPl?Math.max(0,dPl-dSp):null);box.animate([{opacity:.2},{opacity:1}],{duration:260})};
   const f0=m.ex.reduce((q,x)=>x.date<q?x.date:q,m.mon+"-99").slice(0,7);
   if(WD.partial()&&mon<f0){ // v217: going back past the loaded 12 months: fetch the older rows now and add them to this view
    WD.older().then(rs=>{rs.forEach(r=>{const x=Object.assign({id:r.id},r.data||{});if(m._raw)m._raw[x.id]=Object.fromEntries(Object.entries(x).filter(([q])=>q!="id"&&q!="user_id")); /* v217: keep every saved field so editing an old cost does not drop any */ if(r.coll=="expenses")m.ex.push({id:x.id,date:String(x.date||""),amount:+x.amount||0,cat:String(x.cat||"flex"),note:String(x.note||""),createdAt:+x.createdAt||0});else if(r.coll=="income")m.inc.push({id:x.id,src:String(x.src||""),amount:+x.amount||0,date:String(x.date||""),type:String(x.type||""),note:String(x.note||""),createdAt:+x.createdAt||0})});m.ex.sort((p,q)=>q.date.localeCompare(p.date)||q.createdAt-p.createdAt)}).catch(e=>wlog("older rows",e)).then(go)}else go()},true); }

}
// ---------- first-time questions: real examples to ask about, and saving the answers ----------
// flash sale = the biggest real price gap between two shops (his prices + other shoppers'); Forsa = the best used and best new deal (same product when there is one)
function wobPools(m){const by=new Map();[...m.G2.flatMap(g=>g.stores.map(s=>({item:g.item,size:g.size,store:s.store,price:s.price,photo:g.photo}))),...(m.community||[]).map(c=>({item:norm(c.item),size:norm(c.size),store:norm(c.store),price:+c.price,people:+c.people||1,photo:m.phOf(keyOf(c))}))]
  .forEach(x=>{if(!x.item||!(x.price>0)||/\((online|shared)\)/i.test(x.store))return;const k=keyOf(x);if(!by.has(k))by.set(k,[]);const a=by.get(k);if(!a.some(y=>y.store.toLowerCase()==x.store.toLowerCase()))a.push(x)});
 const flash=[...by.values()].filter(a=>a.length>1).map(a=>{a.sort((x,y)=>x.price-y.price);const lo=a[0],hi=a.at(-1);return {item:lo.item,size:lo.size,store:lo.store,price:lo.price,was:hi.price,hiStore:hi.store,photo:lo.photo||hi.photo,people:lo.people||1,gap:1-lo.price/hi.price}})
  .filter(x=>x.gap>=.08&&x.gap<.8).sort((a,b)=>b.gap-a.gap).slice(0,8);
 const ok=m.deals.filter(d=>d.price>0&&d.market>d.price&&!d.offer),U=ok.filter(d=>dKind(d)=="used").sort(byScore),N=ok.filter(d=>dKind(d)=="new").sort(byScore),forsa=[];
 const side=(d,k)=>({name:d.name,title:d.title.slice(0,60),source:d.source,city:d.city,price:d.price,market:d.market,was:d.market,photo:d.image});
 U.slice(0,6).forEach(u=>{const f=dFam(u).toLowerCase(),n=N.find(x=>dFam(x).toLowerCase()==f);if(n)forsa.push({name:u.name,used:side(u),new:side(n)})});
 if(!forsa.length&&U[0]&&N[0])forsa.push({name:U[0].name,used:side(U[0]),new:side(N[0])});
 return {flash,forsa}}
async function wobSave(m,a){const r=Math.round,now=Date.now();
 const items=JSON.parse(JSON.stringify(m.planRaw||{})),setP=(k,v)=>{const c=items[k]||{now:0,plan:0};items[k]={now:+c.now||0,plan:r(v)}};
 const cards=JSON.parse(JSON.stringify((await (async()=>{try{const {data}=await sb.from("app_docs").select("coll,id,data").eq("coll","settings").eq("id","cards");return data&&data[0]&&data[0].data}catch(e){return null}})())||{}));
 cards.added=cards.added||[];cards.hidden=cards.hidden||[];cards.names=cards.names||{};
 a.bills.forEach((b,i)=>{if(b.k=="custom"){const k="c"+(now+i).toString(36),n=String(b.name||tx("Bill","فاتورة")).slice(0,40);cards.added.push({k,n,s:n,g:"Must pay",daily:false,plan:r(b.amt)});setP(k,b.amt)}else{setP(b.k,b.amt);cards.hidden=cards.hidden.filter(h=>h!=b.k)}});
 const gt=a.goals.reduce((x,g)=>x+g.give,0);if(gt>0)setP("goals",gt);
 const spend=Math.max(0,(+a.salary||0)-a.bills.reduce((x,b)=>x+(+b.amt||0),0)-gt);if(spend>0)setP("flex",spend);
 await put("settings","plan",{items});if(cards.added.length||cards.hidden.length)await put("settings","cards",cards);
 for(const [i,g] of a.goals.entries()){const by=new Date();by.setMonth(by.getMonth()+g.months);await put("goals",newId(),{name:String(g.name).slice(0,60),target:r(g.target),saved:0,months:g.months,by:ymd(by),createdAt:now+i})}
 if(a.flash){const f=a.flash,p={item:f.item,size:f.size||"",store:f.store,price:f.price,date:ymd(new Date()),createdAt:now,src:"setup"};await put("prices",newId(),p);const k=keyOf(p);
  await put("settings","shopping",{keys:m.shopKeys.filter(x=>x!=k).concat(k),qty:Object.assign({},m.shopQty,{[k]:1})})}
 if(a.forsa){const h=Object.assign({},m.hunt),t=String(a.forsa.name).slice(0,60);h.terms=(h.terms||[]).filter(x=>String(x).toLowerCase()!=t.toLowerCase()).concat(t);h.requestedAt=now;h.kind=a.forsa.kind;await put("settings","hunt",h)}
 await put("settings","profile",Object.assign({},m.prof,{income:r(a.salary),payday:a.payday,setup:{at:now,knew:a.knew}}));await wobCache()}
async function wobCache(){try{saveCache(await load())}catch(e){try{localStorage.removeItem("w-cache")}catch(_){}}}
// ---------- data kept on the phone (so the app opens without a loading screen) ----------
let CUID="";
function readCache(uid){try{const c=JSON.parse(localStorage.getItem("w-cache")||"null");if(c&&c.uid==uid&&c.R&&c.R.by){CUID=uid;return c.R}}catch(e){}CUID=uid;return null}
// v217: when the app comes back to the front / gets focus / gets its connection back: send waiting saves, and redraw if another device changed something
let _wr=0;async function wdResume(force){if(!CUID)return;if(!force&&Date.now()-_wr<3000)return;_wr=Date.now();try{const n=await WD.flush();if(n||await WD.changed()){const R=await load(true);softApply(R)}}catch(e){if(!WD.pending()&&(navigator.onLine===false||WL.errCause(e,navigator.onLine)=="offline"))return;(window._fail||wlog)("sync",e)}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState=="visible")wdResume()});window.addEventListener("focus",()=>wdResume());window.addEventListener("online",()=>wdResume(true));
function saveCache(R,uid){uid=uid||CUID;try{const t=JSON.stringify({uid,R,at:Date.now()});if(t.length<3.5e6)localStorage.setItem("w-cache",t);else localStorage.removeItem("w-cache")}catch(e){try{localStorage.removeItem("w-cache")}catch(_){}}}
// fresh data arrived: redraw in place, but never while a sheet is open (he may be typing)
function softApply(R){if(R._g!=null&&WD.isStale(R._g))return; /* v217: an older load must never put an older screen back */const sh=document.getElementById("sheet");if(sh&&sh.classList.contains("on")){setTimeout(()=>softApply(R),1000);return}
 try{const c=OK&&document.querySelector(`.card[data-k="${OK}"]`);sessionStorage.setItem("w-ui",JSON.stringify({ok:OK,top:c?c.scrollTop:0,cw:window._cwSt?window._cwSt():null,t:Date.now()}))}catch(e){}
 if(WD.commit(R._g)===false)return;saveCache(R);start(model(R),1)}
window._wobRefresh=async()=>{const R=await load();saveCache(R);start(model(R),1)};
const smsGo=()=>{if(SMS_LINK!=null&&window._smsLog){const t=SMS_LINK;SMS_LINK=null;setTimeout(()=>window._smsLog(t),300)}setTimeout(()=>window._smsAI&&window._smsAI(),1500)};
// ---------- boot ----------
// Visible height. iPhone Home Screen apps can report the full screen height while the page starts below the status bar,
// which pushed the bottom of the app (quick bar, sheets) off screen (Beshr 2026-11-24). Take the smallest height and remove the status bar in that case.
const visH=()=>{let h=Math.min(document.documentElement.clientHeight||1e4,innerHeight||1e4,(window.visualViewport||{}).height||1e4);
 if(navigator.standalone&&screen.height&&h>=screen.height-1){const p=document.createElement("div");p.style.cssText="position:fixed;top:0;left:0;width:1px;height:0;padding-top:env(safe-area-inset-top)";document.body.appendChild(p);const st=p.offsetHeight;p.remove();
  // the safe-area value can come back 0 on some launches (2026-11-24 screenshot); fall back to the status bar height
  h-=Math.max(st,screen.height>=812?62:20)}return h};
// Bottom safe area (home indicator). On Beshr's iPhone 15 Pro Home Screen app env() can read 0, so fall back to 34pt on Face ID iPhones.
(function sab(){const p=document.createElement("div");p.style.cssText="position:fixed;bottom:0;left:0;width:1px;height:0;padding-bottom:env(safe-area-inset-bottom)";document.body.appendChild(p);let b=p.offsetHeight;p.remove();
 if(!b&&navigator.standalone&&screen.height>=812)b=34;document.documentElement.style.setProperty("--sab",b+"px")})();
(function fit(){const w=document.documentElement.clientWidth,h=visH(),s=Math.min(w/393,h/770,1.25),a=document.getElementById("app");
 // wide screens (Galaxy Fold inner screen, tablets): the app grows wider instead of leaving empty bars at the sides (Beshr 2026-11-25)
 window.AW=Math.round(Math.min(Math.max(393,w/s),720));a.style.width=window.AW+"px";window.APPH=Math.max(770,h/s);a.style.height=window.APPH+"px";a.style.transform=`scale(${s})`;document.documentElement.style.setProperty("--bt",Math.ceil(44/s)+"px");/* v222: 44 real px tap targets under the app scale */a.style.transformOrigin="top left";a.style.left=Math.floor((w-window.AW*s)/2)+"px";/* QA 2026-11-25: whole-pixel left edge, no grey hairline */
 // --off = spare room each side beyond the app (computer, wide tablets): the white top band runs edge to edge; --pad keeps full pages' content in a centred column there (0 on phones)
 const off=Math.max(0,(w/s-window.AW)/2);a.style.setProperty("--off",off+"px");a.style.setProperty("--pad",Math.max(0,off-84)+"px");window._fit=fit})();
// v181: iPhone keyboard. Safari shrinks only the visual viewport, so lift open sheets above the keyboard (--kb, in app pixels) and let them scroll
if(window.visualViewport){const vv=window.visualViewport,kb=()=>{const k=Math.max(0,innerHeight-vv.height-vv.offsetTop),a=document.getElementById("app"),s=a?a.getBoundingClientRect().height/(window.APPH||770):1;document.documentElement.style.setProperty("--kb",(k>60?k/(s||1):0)+"px")};vv.addEventListener("resize",kb);vv.addEventListener("scroll",kb)}
// refit when the screen size changes (Galaxy Fold folded/unfolded, rotation); a new width redraws Home so cards and charts use the new size
{let lw=document.documentElement.clientWidth,rt=0;const rf=()=>{clearTimeout(rt);rt=setTimeout(()=>{const cw=document.documentElement.clientWidth;if(Math.abs(cw-lw)<2)return;lw=cw;const ow=window.AW;window._fit();if(window.AW!=ow)window._refitReload()},250)};addEventListener("resize",rf)}
// fold/unfold reload: come back to the same page, no loading screen, same charts (2026-11-25 Huawei Mate X check)
window._refitReload=()=>{try{const c=OK&&document.querySelector(`.card[data-k="${OK}"]`);sessionStorage.setItem("w-ui",JSON.stringify({ok:OK,top:c?c.scrollTop:0,cw:window._cwSt?window._cwSt():null,t:Date.now()}));sessionStorage.setItem("w-quick","1")}catch(e){}location.reload()};
// Phones turned sideways: the app is made for upright use, so ask to turn back instead of showing a tiny strip.
document.body.insertAdjacentHTML("beforeend",`<div id="rot" dir="${AR?"rtl":"ltr"}">${PH("device-mobile")}<span>${tx("Turn phone upright","لف الجوال عمودياً")}</span></div>`);
const gate=(html)=>{document.getElementById("app").insertAdjacentHTML("beforeend",`<div id="gate"><div>${html}</div></div>`)};
// v216: reset screen (same look as the welcome). The email link opens this page with a one-time session; the user picks a new password.
const resetScreen=ses=>{const P=location.pathname.includes('/new/')?'../':'';
 const top=`<div class="wlt"><img src="${P}icon-180.png" alt="" width="64" height="64"><h1>${tx("Smart Wallet","المحفظة الذكية")}</h1></div><svg class="wlw" viewBox="0 0 786 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0,20 C98,0 295,0 393,20 C491,40 688,40 786,20 L786,40 L0,40Z"/></svg>`;
 gate(`<div class="wl">${top}<div class="wlb">${ses?`<h2>${tx("New password","كلمة سر جديدة")}</h2><form class="wlf" novalidate><label for="rpw">${tx("New password (6+ characters)","كلمة السر الجديدة (6+ خانات)")}</label><input id="rpw" type="password" dir="ltr" autocomplete="new-password"><button class="wlp" type="submit">${tx("Save password","احفظ كلمة السر")}</button><div class="wst" role="status"></div></form>`
  :`<h2>${tx("Link expired","انتهى الرابط")}</h2><p class="wlm">${tx("Used or too old. Request a new link on the sign-in page.","الرابط مستخدم أو قديم. اطلب رابط جديد من صفحة الدخول.")}</p><a class="wlp" href="${P}old.html?signin=new">${tx("Back to sign in","رجوع لتسجيل الدخول")}</a>`}</div></div>`);
 const g=document.getElementById("gate");g.classList.add("wlc");const f=g.querySelector("form");if(!f)return;
 f.onsubmit=async e=>{e.preventDefault();const st=f.querySelector(".wst"),pw=f.querySelector("#rpw").value,b=f.querySelector("button");st.className="wst";
  if(pw.length<6){st.textContent=tx("Password needs 6+ characters.","كلمة السر 6 خانات أو أكثر.");st.className="wst err";return}
  b.disabled=true;st.textContent=tx("Saving…","جاري الحفظ…");
  try{const {error}=await sb.auth.updateUser({password:pw});if(error)throw error;st.textContent=tx("Password saved. Opening wallet…","انحفظت كلمة السر. نفتح محفظتك…");setTimeout(()=>location.replace(location.pathname),700)}
  catch(er){b.disabled=false;st.textContent=/same|different/i.test(String(er&&er.message))?tx("Pick a password you haven't used.","اختر كلمة سر ما استخدمتها قبل."):tx("Couldn't save. Request a new link.","ما انحفظت. اطلب رابط جديد.");st.className="wst err"}}};
(async()=>{try{const {data}=await sb.auth.getSession();if(RECOV){window.__spReady=1;resetScreen(data&&data.session&&!/[#&]error/.test(location.hash||""));return}if(!data||!data.session){window.__spReady=1;{
  // v216: ONE welcome screen (what the app gives, EN/AR switch, Create account first). Was: Home Screen steps, then a bare welcome, then a sign-in form that opened on "Sign in".
  const P=location.pathname.includes('/new/')?'../':'',ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform=="MacIntel"&&navigator.maxTouchPoints>1),inst=navigator.standalone||matchMedia("(display-mode: standalone)").matches;
  const shr=`<svg width="18" height="22" viewBox="0 0 18 22" fill="none" stroke="#2563EB" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-4px"><path d="M9 14V2M5 5.5 9 1.5l4 4M6 9H3.5A1.5 1.5 0 0 0 2 10.5v9A1.5 1.5 0 0 0 3.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 14.5 9H12"/></svg>`;
  const L3=[["wallet",tx("See today's safe spend","اعرف كم تصرف اليوم بأمان")],["receipt",tx("Bank messages add expenses","رسائل البنك تضيف المصاريف لحالها")],["tag",tx("Find lowest prices and deals","اعرف أقل الأسعار والعروض")]];
  gate(`<div class="wl"><div class="wlt"><button class="wlg" type="button">${AR?"English":"العربية"}</button><img src="${P}icon-180.png" alt="" width="64" height="64"><h1>${tx("Smart Wallet","المحفظة الذكية")}</h1></div>
   <svg class="wlw" viewBox="0 0 786 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0,20 C98,0 295,0 393,20 C491,40 688,40 786,20 L786,40 L0,40Z"/></svg>
   <div class="wlb"><ul>${L3.map(([i,t])=>`<li><span>${PH(i)}</span>${t}</li>`).join("")}</ul>
   <a class="wlp" href="${P}old.html?signin=new&amp;join=1">${tx("Create account","أنشئ حساب")}</a><a class="wls" href="${P}old.html?signin=new">${tx("Sign in","ادخل")}</a>
   ${ios&&!inst?`<details class="wld"><summary>${tx("iPhone: add Wallet to Home Screen first","الآيفون: أضف المحفظة للشاشة الرئيسية أول")}</summary><ol><li>${tx(`Safari: tap Share ${shr} (newer iPhones: ••• then Share)`,`في سفاري: اضغط مشاركة ${shr} (في الأحدث: ••• أول، بعدين مشاركة)`)}</li><li>${tx("Choose “Add to Home Screen”","اختر «إضافة إلى الشاشة الرئيسية»")}</li><li>${tx("Open Wallet from the new icon and sign up there: one sign-in only","افتح المحفظة من الأيقونة الجديدة وسجّل منها، كذا تسجّل مرة وحدة بس")}</li></ol></details>`:""}</div></div>`);
  const g=document.getElementById("gate");g.classList.add("wlc");g.querySelector(".wlg").onclick=()=>{try{localStorage.setItem("w-lang",AR?"en":"ar")}catch(e){}location.reload()};return}}
 // v187: setup progress for Friend activity: times only, read only by admin_friend_activity
 const prog=(set,k)=>{try{const p=Object.assign({},window._prog||(set&&set.progress)||{}),now=new Date().toISOString();let ch=false;
  if(k&&!p[k]){p[k]=now;ch=true}if(!p.home_at&&(navigator.standalone||matchMedia("(display-mode: standalone)").matches)){p.home_at=now;ch=true}
  if(String(p.last_at||"").slice(0,10)!=now.slice(0,10)){p.last_at=now;ch=true}delete p.id;window._prog=p;if(ch)put("settings","progress",p).catch(()=>{})}catch(e){}};
 window._tourEnd=()=>prog(null,"tour_at");
 // open straight away from the last data saved on this phone, then refresh quietly (Beshr 2026-11-24: no loading screen)
 const uid=data.session.user&&data.session.user.id,c=readCache(uid);
 if(c){start(model(c));try{const R=await load(true);prog(R.set);if(JSON.stringify(R)!=JSON.stringify(c))softApply(R);else{WD.commit();saveCache(R,uid)}WD.init().then(n=>{if(n)wdResume(true)}).catch(e=>(window._fail||wlog)("queue",e))}catch(e){(window._fail||wlog)("load",e)}window.__spReady=1;smsGo();PUSH.sync().catch(()=>{});if(location.hash=="#friends")setTimeout(()=>window._friends(),600);return}
 gate(`<span class="think" style="justify-content:center"><i></i>${tx("Loading data","تحميل البيانات")}</span>`);
 const R=await load();saveCache(R,uid);WD.init().then(n=>{if(n)wdResume(true)}).catch(e=>(window._fail||wlog)("queue",e));prog(R.set);const m=model(R);document.getElementById("gate").remove();start(m);if(location.hash=="#friends")setTimeout(()=>window._friends(),600);window.__spReady=1;smsGo();PUSH.sync().catch(()=>{})}
 catch(e){window.__spReady=1;gate(`${tx("Couldn't load data. Check connection, reload.","ما قدرت أحمّل البيانات. تأكد من الاتصال وحدّث الصفحة.")}<br><small style="color:${G}">${esc(e&&e.message||e)}</small>`)}})();
})();
