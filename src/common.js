/* Shared utilities. No remote code or dependencies. */
(() => {
  const S = globalThis.SCO = globalThis.SCO || {};
  S.store = 'https://store.steampowered.com';
  S.defaults = {country:'US',currency:'USD',mode:'steam',extras:true,ggKey:'',itadKey:'',coupons:true,indicative:false,keyFeePct:0,keyFeeFlat:0,maxStates:40000,deep:true,cheapShark:true,superDuper:true};
  S.sourceModes = [
    ['steam','Steam only'],
    ['keyfree','Steam + no-key retailers'],
    ['retail','Steam + authorized retailers'],
    ['all','All sources + keyshops']
  ];
  S.keyFreeRegion = settings => settings.country==='US'&&settings.currency==='USD';
  S.unique = a => [...new Set(a)];
  S.ids = a => S.unique((Array.isArray(a)?a:[]).map(Number).filter(n=>Number.isSafeInteger(n)&&n>0));
  S.ref = (str) => { const t=String(str||'').trim(); const m=t.match(/^(?:(?:https?:\/\/(?:store\.steampowered\.com|steamdb\.info)\/|\/)?(app|sub|bundle)\/(\d+)(?:[/?#].*)?|(\d+))$/i); return m?`${(m[1]||'app').toLowerCase()}/${Number(m[2]||m[3])}`:null; };
  S.refs = text => S.unique(String(text||'').split(/[\s,;]+/).map(S.ref).filter(Boolean));
  S.url = r => S.store+'/'+r+'/';
  S.money = (v,c='USD') => Number.isSafeInteger(v)?new Intl.NumberFormat('en-US',{style:'currency',currency:c}).format(v/100):'—';
  S.cents = v => v!==null&&v!==''&&Number.isFinite(Number(v))&&Number(v)>=0?Math.round(Number(v)*100):null;
  S.int = v => v!==null&&v!==undefined&&v!==''&&Number.isSafeInteger(Number(v))&&Number(v)>=0?Number(v):null;
  S.safeURL = (u) => {try {const a=new URL(u);return a.protocol==='https:'?a.href:null;}catch{return null;}};
  S.load = async () => ({...S.defaults,...(await chrome.storage.local.get('settings')).settings});
  S.save = async settings => chrome.storage.local.set({settings});
  S.local = async (k,f) => (await chrome.storage.local.get(k))[k]??f;
  S.send = async msg => {let r=await chrome.runtime.sendMessage(msg);if(!r?.ok)throw new Error(r?.error||'Extension request failed');return r.data;};
  S.post = (body) => ({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  S.fetch = async (url,opts={}) => {
    const u=new URL(url); if(u.origin===S.store&&location.origin===S.store){const res=await fetch(u,{...opts,credentials:'include',signal:AbortSignal.timeout(15000)});if(!res.ok)throw new Error(`Steam HTTP ${res.status}`);return res.text();}
    return S.send({type:'fetch',url:u.href,options:opts});
  };
  S.json = async (url,opts) => JSON.parse(await S.fetch(url,opts));
  S.limit = async (array,limit,fn) => {const out=[];let next=0;await Promise.all(Array.from({length:Math.min(limit,array.length)},async()=>{while(next<array.length){const i=next++;try{out[i]={value:await fn(array[i],i)};}catch(e){out[i]={error:e.message};}}}));return out;};
  S.parse = t => new DOMParser().parseFromString(t,'text/html');
  S.readJSON = str => {try{return JSON.parse(str||'null');}catch{return null;}};
  S.context = () => {
    if(location.origin!==S.store)return {};
    const e=document.getElementById('application_config'); const cfg=S.readJSON(e?.getAttribute('data-config'))||{};const user=S.readJSON(e?.getAttribute('data-userinfo'))||{};const sc=S.readJSON(e?.getAttribute('data-store_user_config'))||{};
    let token=sc.webapi_token, account=String(user.steamid||''), country=user.country_code||cfg.COUNTRY;
    const ssr=S.readJSON(document.getElementById('valve-ssr-data')?.textContent);
    account=account||String(ssr?.UserConfig?.steamid||'');country=country||ssr?.Config?.COUNTRY;let visited=0;
    function scan(o,depth=0){if(depth>8||!o||visited++>1500)return;if(typeof o==='string'&&o.length<400000&&/^[\[{]/.test(o)){scan(S.readJSON(o),depth+1);return;}if(typeof o!=='object')return;if(typeof o.strWebAPIToken==='string'&&o.steamid){token=o.strWebAPIToken;account=String(o.steamid);country=o.storeBrowseContext?.country||country;}for(const v of Object.values(o))if(typeof v==='object'||typeof v==='string'&&/^[\[{]/.test(v))scan(v,depth+1);}
    if(!token)scan(ssr);
    if(token){try{let mid=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');const claims=JSON.parse(atob(mid.padEnd(Math.ceil(mid.length/4)*4,'=')));if(!account||String(claims.sub)!==account||claims.exp*1000<Date.now())token=null;}catch{token=null;}}
    return {token,account,country:/^[a-z]{2}$/i.test(country||'')?country.toUpperCase():null};
  };
  S.cart = async (method,payload={}) => {const ctx=S.context();if(!ctx.token)throw new Error('Steam account cart session unavailable. Sign in and reload the cart.');return S.send({type:'cart',method,auth:ctx,payload});};
  S.ownership = async () => {
    if(location.origin!==S.store)return {apps:[],packages:[],known:false,wishlist:[]};
    try{const d=await S.json(S.store+'/dynamicstore/userdata/?v='+Date.now());const ctx=S.context();return {apps:S.ids(d.rgOwnedApps),packages:S.ids(d.rgOwnedPackages),wishlist:S.ids(d.rgWishlist),known:/^\d{17}$/.test(ctx.account||'')&&Array.isArray(d.rgOwnedApps)&&Array.isArray(d.rgOwnedPackages)};}catch{return {apps:[],packages:[],known:false,wishlist:[]};}
  };
  S.syncOwnership = async () => {const ctx=S.context(),owned=await S.ownership();if(!owned.known||!ctx.country||!/^\d{17}$/.test(ctx.account||''))throw Error('Sign in to Steam and open the optimizer again. Steam did not expose a verified account and country.');const snapshot={...owned,account:ctx.account,country:ctx.country,time:Date.now()};await chrome.storage.local.set({ownershipSnapshot:snapshot,librarySyncError:null});return snapshot;};
})();
