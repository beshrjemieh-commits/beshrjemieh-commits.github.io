// Salary buckets (planned vs actual). Plain functions, no page access, so they can be tested alone.
(function(root){
 const n=v=>+v||0;
 // bucket = {id,name,pct,g} ; g = budget group the bucket is measured against: "Must pay"|"Living"|"Saving"|"Debt"
 function bucketsView(raw,salary,spentByGroup){
  const list=((raw&&raw.items)||[]).map(b=>({id:String(b.id||""),name:String(b.name||""),pct:Math.max(0,n(b.pct)),g:String(b.g||"Living")}));
  const rows=list.map(b=>{const planned=Math.round(n(salary)*b.pct/100),actual=Math.round(n((spentByGroup||{})[b.g]));return Object.assign({},b,{planned,actual,left:planned-actual,over:actual>planned&&planned>0})});
  const total=list.reduce((a,b)=>a+b.pct,0);
  const round=Math.round(total*100)/100;
  return {rows,total:round,ok:list.length==0||round===100,diff:Math.round((100-round)*100)/100};
 }
 const api={bucketsView};
 if(typeof module!="undefined"&&module.exports)module.exports=api;else root.WBK=api;
})(typeof window!="undefined"?window:globalThis);
