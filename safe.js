/* Smart Wallet v217: one escape-by-default helper for text that comes from outside (SMS, receipts, shared deals).
   html`<b>${text}</b>` escapes every ${} value; html.raw(s) marks trusted markup; nested html`` and arrays of them pass through.
   html.url(u) only lets http(s), relative and blob/image links through (a "javascript:" link becomes "").
   walletLog(where, err) replaces silent catches on the data path: it keeps the error where debugging can see it. */
(function(root){
  const MAP = {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => MAP[c]);
  function Safe(s){ this.s = s; }
  Safe.prototype.toString = function(){ return this.s; };
  const val = v => v instanceof Safe ? v.s : Array.isArray(v) ? v.map(val).join("") : esc(v);
  function html(strs){
    let out = strs[0];
    for(let i = 1; i < strs.length; i++) out += val(arguments[i]) + strs[i];
    return new Safe(out);
  }
  html.raw = s => new Safe(String(s == null ? "" : s));
  html.esc = esc;
  html.url = u => { u = String(u == null ? "" : u).trim(); return /^(https?:\/\/|\/(?!\/)|\.{1,2}\/|blob:|data:image\/(png|jpe?g|gif|webp);)/i.test(u) || /^[\w.%-]+(\/[^:]*)?$/.test(u) ? u : ""; };
  const log = (where, e) => { try{ (root.__errs = root.__errs || []).push(where + ": " + (e && e.message || e)); if(root.__errs.length > 50) root.__errs.shift(); console.warn("[wallet] " + where, e); }catch(_){} };
  root.html = html; root.walletLog = log;
  if(typeof module !== "undefined" && module.exports) module.exports = {html, log};
})(typeof window !== "undefined" ? window : globalThis);
