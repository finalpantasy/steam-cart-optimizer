/* Steam library discovery and DLC workspace. Only the selected purchase app IDs leave Steam for deal lookup. */
(() => {
const S=globalThis.SCO;
const MAX_BATCH=40, DAY=86400000;
const cdn='https://shared.fastly.steamstatic.com/store_item_assets/';
const cache=new Map();let hydrated=false,hydratePromise=null;
async function hydrate(){if(hydrated)return;if(!hydratePromise)hydratePromise=(async()=>{try{if(globalThis.chrome?.storage?.local){const stored=await S.local('libraryMetadataCache',[]);for(const entry of Array.isArray(stored)?stored:[]){if(Array.isArray(entry)&&typeof entry[0]==='string'&&Number.isFinite(entry[1]?.time)&&Date.now()-entry[1].time<DAY&&entry[1]?.value?.id)cache.set(entry[0],entry[1]);}}}catch{}hydrated=true;})();return hydratePromise;}
async function persist(){try{if(globalThis.chrome?.storage?.local){const rows=[...cache.entries()].filter(([,v])=>Date.now()-v.time<DAY).sort((a,b)=>b[1].time-a[1].time).slice(0,5000);await chrome.storage.local.set({libraryMetadataCache:rows});}}catch{/* local storage quota or unavailable; live catalog still works */}}

const chunk=(a,n)=>Array.from({length:Math.ceil(a.length/n)},(_,i)=>a.slice(i*n,(i+1)*n));
const num=x=>Number.isSafeInteger(Number(x))&&Number(x)>0?Number(x):null;
function artwork(id,assets,field='header'){
 const filename=assets?.[field],format=assets?.asset_url_format;
 if(typeof filename==='string'&&typeof format==='string'&&format.startsWith(`steam/apps/${id}/`)&&format.includes('${FILENAME}')){
   const path=format.replace('${FILENAME}',filename);
   if(/^steam\/apps\/\d+\/[a-zA-Z0-9_./-]+$/.test(path)&&!path.includes('..'))return cdn+path;
 }
 return `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/${field==='library_hero'?'library_hero.jpg':'header.jpg'}`;
}
function normalize(item,currency){
 const id=num(item?.appid??item?.id);if(!id||Number(item.success)!==1||typeof item.name!=='string'||!item.name.trim())return null;
 // Steam's protobuf default is 0 (Game); missing type is not evidence of DLC.
 const type=Number(item.type??0);if(!Number.isInteger(type))return null;
 const p=item.best_purchase_option;const formatted=typeof p?.formatted_final_price==='string'?p.formatted_final_price:null;
 // Format comes from Steam's region; preserve text instead of assuming currency.
 return {id,name:item.name,type,parent:num(item.related_items?.parent_appid),image:artwork(id,item.assets),hero:artwork(id,item.assets,'library_hero'),priceText:formatted,discount:Number(p?.discount_pct)||0,coming:!!item.release?.is_coming_soon,free:!!item.is_free};
}
async function browse(ids,settings){
 const unique=S.ids(ids);if(!unique.length)return [];
 if(unique.length>MAX_BATCH)throw Error('Steam metadata batch exceeds limit');
 const payload={ids:unique.map(appid=>({appid})),context:{language:'english',country_code:settings.country,steam_realm:1},data_request:{include_assets:true,include_release:true}};
 const url='https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json='+encodeURIComponent(JSON.stringify(payload));
 const d=await S.json(url);if(!Array.isArray(d.response?.store_items))throw Error('Unexpected Steam metadata response');
 const requested=new Set(unique);return d.response.store_items.map(x=>normalize(x,settings.currency)).filter(x=>x&&requested.has(x.id));
}
async function loadMetadata(ids,settings,progress=()=>{}){
 await hydrate();const all=S.ids(ids),result=new Map(),missing=[];let processed=0,failures=0;
 for(const id of all){const key=settings.country+':'+id;const c=cache.get(key);if(c&&Date.now()-c.time<(c.value.type===4||c.value.type===11?900000:DAY))result.set(id,c.value);else missing.push(id);}
 // Small bounded batches; stop on widespread failure rather than hitting Steam hundreds of times.
 const batches=chunk(missing,MAX_BATCH);let next=0;
 const worker=async()=>{while(next<batches.length){if(failures>=3)break;const b=batches[next++];try{const rows=await browse(b,settings);for(const row of rows){result.set(row.id,row);cache.set(settings.country+':'+row.id,{value:row,time:Date.now()});}}catch{failures++;}processed+=b.length;progress(result,Math.min(all.length,all.length-missing.length+processed),all.length);}};
 await Promise.all(Array.from({length:Math.min(3,batches.length)},worker));
 // Fallback is deliberately limited: appdetails is a per-app endpoint with rate limits.
 const unresolved=all.filter(id=>!result.has(id));const fallback=unresolved.slice(0,24);await S.limit(fallback,3,async id=>{try{const j=await S.json(`${S.store}/api/appdetails?appids=${id}&cc=${settings.country}&l=english`);const d=j[id]?.data;if(!j[id]?.success||!d?.name||Number(d.steam_appid)!==id)return;const type={game:0,demo:1,mod:2,dlc:4,software:6,music:11,tool:13}[String(d.type).toLowerCase()];if(type===undefined)return;const row={id,name:d.name,type,parent:num(d.fullgame?.appid),image:artwork(id),hero:artwork(id,null,'library_hero'),priceText:d.price_overview?.currency===settings.currency?d.price_overview.final_formatted||null:null,discount:Number(d.price_overview?.discount_percent)||0,coming:!!d.release_date?.coming_soon,free:!!d.is_free};result.set(id,row);cache.set(settings.country+':'+id,{value:row,time:Date.now()});}catch{}});await persist();return {items:[...result.values()],unresolved:all.filter(id=>!result.has(id)),failures};
}
async function getDlc(game,settings,ownedMetadata,progress){
 const ids=new Set(ownedMetadata.filter(x=>x.parent===game.id&&(x.type===4||x.type===11)).map(x=>x.id));let catalogOK=false,warning='';
 try{const j=await S.json(`${S.store}/api/appdetails?appids=${game.id}&cc=${settings.country}&l=english`);const d=j[game.id]?.data;if(!j[game.id]?.success||!d)throw Error('Game detail unavailable');for(const id of S.ids(d.dlc))ids.add(id);catalogOK=true;}catch(e){warning='Steam could not return the game’s DLC catalog. Only previously identified owned DLC can be shown.';}
 const {items,unresolved,failures}=await loadMetadata([...ids],settings,progress);const byId=new Map(items.map(x=>[x.id,x]));
 const rows=[...ids].map(id=>byId.get(id)||{id,name:`DLC #${id}`,type:4,image:artwork(id),unavailable:true}).filter(x=>x.type===4||x.type===11||x.unavailable);
 rows.sort((a,b)=>a.name.localeCompare(b.name));return {rows,catalogOK,warning,unresolved:unresolved.length,failures};
}
S.Library={browse,loadMetadata,getDlc,normalize,artwork};
if(typeof module!=='undefined')module.exports=S.Library;
})();
