/* Steam-inspired library browser. All provider strings are inserted as text, never HTML. */
(() => {
const S=globalThis.SCO;
const fresh=sn=>sn?.known&&/^\d{17}$/.test(sn.account||'')&&Number.isFinite(sn.time)&&Date.now()-sn.time<3600000;
const n=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==null&&text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const wrap=(cls,...xs)=>{const e=n('div',null,cls);for(const x of xs.flat())if(x)e.append(x);return e;};
const b=(label,fn,cls='')=>{const e=n('button',label,cls);e.type='button';e.addEventListener('click',()=>Promise.resolve().then(fn).catch(err=>console.warn('SCO library action:',err.message)));return e;};
const a=(label,url)=>{const e=n('a',label);if(S.safeURL(url)){e.href=url;e.target='_blank';e.rel='noopener noreferrer';}return e;};
const fmt=n=>n.toLocaleString();
const img=(src,cls,alt='')=>{const e=n('img',null,cls);e.alt=alt;e.loading='lazy';e.decoding='async';e.referrerPolicy='no-referrer';e.src=src;e.addEventListener('error',()=>{e.style.visibility='hidden';},{once:true});return e;};
const input=(placeholder,fn)=>{const e=n('input');e.type='search';e.placeholder=placeholder;e.setAttribute('aria-label',placeholder);e.addEventListener('input',()=>fn(e.value));return e;};
const select=(pairs,fn)=>{const e=n('select');for(const [value,label] of pairs){const o=n('option',label);o.value=value;e.append(o);}e.onchange=()=>fn(e.value);return e;};
const titleTerms=value=>S.unique(value.split(',').map(term=>term.trim().toLowerCase()).filter(Boolean));
const presetKey='dlcFilterPresets';
const presetName=name=>name.trim().toLowerCase();
const validPresets=value=>Array.isArray(value)?value.filter(item=>typeof item?.name==='string'&&presetName(item.name)&&typeof item.include==='string'&&typeof item.exclude==='string'):[];
const css=`
.lib-title-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:8px}.lib-title-field{min-width:0}.lib-presets{margin:0}.lib-presets .lib-toolbar{margin-top:8px}
.library{--lib-accent:#66c0f4;--lib-bg:#171f2b;--lib-panel:#1b2838;--lib-line:#344456;--lib-muted:#9eafc1;color:#dbe6f1;font-size:14px;font-family:Arial,'Motiva Sans',system-ui,sans-serif}.library h1,.library h2,.library h3{margin:0;font-weight:600}.library h1{font-size:30px;letter-spacing:-.7px}.library h2{font-size:19px}.library small,.library .muted{color:var(--lib-muted);font-size:12px}.library button{border-radius:3px;background:linear-gradient(90deg,#29465d,#263a4c);border:1px solid #40566a;font-weight:500;color:#c8e7fb}.library button:hover{background:#365b74;color:white}.library button.primary{background:linear-gradient(100deg,#47bfff,#1a74cf);border:0;color:#fff;font-weight:700;box-shadow:0 5px 15px #0c78c02a}.library button.primary:hover{background:linear-gradient(100deg,#77d0ff,#3b91e5)}.library button:disabled{opacity:.45;cursor:not-allowed}.library input,.library select{background:#111c29;border-color:#314456;border-radius:3px;color:#e1edf6}.lib-top{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:23px 25px;background:linear-gradient(110deg,#253b50,#1c2a3b 65%,#182333);border:1px solid #34475a;border-radius:6px 6px 0 0}.lib-logo{display:flex;align-items:center;gap:15px}.lib-emblem{width:45px;height:45px;display:grid;place-items:center;border-radius:7px;background:linear-gradient(145deg,#63caff,#176cc0);color:white;font-size:25px;font-weight:bold;box-shadow:0 0 25px #3e94d333}.lib-kicker{font-size:10px;letter-spacing:2.5px;color:#66c0f4;font-weight:bold;text-transform:uppercase;margin-bottom:4px}.lib-nav{display:flex;gap:4px;background:#172331;border:1px solid #34475a;border-top:0;padding:0 18px}.lib-nav button{background:transparent;border:0;border-bottom:3px solid transparent;border-radius:0;padding:13px 18px;color:#a4b9ca;font-size:13px}.lib-nav button.active{border-bottom-color:#66c0f4;color:#fff;background:#213347}.lib-workspace{display:grid;grid-template-columns:minmax(225px,270px) minmax(0,1fr) minmax(228px,270px);gap:12px;margin-top:15px;min-height:670px}.lib-pane{border:1px solid #324457;background:linear-gradient(145deg,#1c2b3c,#16212d 80%);border-radius:5px;overflow:hidden;min-width:0}.lib-pane-head{padding:17px 15px;border-bottom:1px solid #334454}.lib-pane-head h2{margin-bottom:7px}.lib-sidebar .lib-pane-head{display:grid;gap:9px}.lib-games{max-height:725px;overflow:auto;padding:7px;scrollbar-color:#3b5266 #16212d;min-height:150px}.lib-game{display:flex;width:100%;gap:10px;text-align:left;align-items:center;margin:2px 0;padding:6px;background:transparent!important;border:1px solid transparent!important;color:#c3d6e5!important;min-height:48px}.lib-game:hover{background:#2b4155!important}.lib-game.active{background:#294d6b!important;border-color:#3c7298!important;color:#fff!important;box-shadow:inset 3px 0 #66c0f4}.lib-game img{width:70px;height:34px;object-fit:cover;background:#213347;border-radius:2px;flex-shrink:0}.lib-game .grow{display:grid;gap:3px}.lib-game small{font-size:10px}.lib-game span{font-size:12px;line-height:1.25;overflow-wrap:anywhere}.lib-main{min-height:650px}.lib-empty{padding:55px 25px;text-align:center;display:grid;gap:14px;place-items:center;color:#b6c8d7}.lib-empty h2{font-size:24px;color:#e4effa}.lib-empty p{max-width:440px;line-height:1.6}.lib-hero{min-height:190px;position:relative;isolation:isolate;display:flex;align-items:flex-end;overflow:hidden;background:radial-gradient(ellipse at top right,#3c617e,#1d344a 50%,#182735)}.lib-hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 42%;z-index:-2}.lib-hero:after{content:'';position:absolute;inset:0;background:linear-gradient(0deg,#101c2a 0%,#142536d9 29%,#13203118 100%);z-index:-1}.lib-hero-body{width:100%;padding:20px}.lib-hero h2{font-size:25px;color:white;line-height:1.15;text-shadow:0 2px 8px #0009;overflow-wrap:anywhere}.lib-hero .lib-kicker{color:#b4dfff;text-shadow:0 1px 4px #000}.lib-completion{padding:15px 18px;background:#17283a;border-bottom:1px solid #33485a}.lib-completion-row{display:flex;align-items:center;justify-content:space-between;gap:10px;color:#c4d9e9;font-size:12px}.lib-meter{height:5px;background:#0e1a27;border-radius:5px;overflow:hidden;margin-top:9px}.lib-meter span{display:block;background:linear-gradient(90deg,#77b84c,#afd95e);height:100%}.lib-tools{padding:14px 16px;display:grid;gap:11px;border-bottom:1px solid #304355}.lib-toolbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.lib-toolbar input{flex:1;min-width:120px;width:auto}.lib-toolbar select{width:auto;max-width:100%}.lib-filters{display:flex;flex-wrap:wrap;gap:4px}.lib-filters button{background:transparent;border:1px solid transparent;padding:5px 9px;font-size:12px;color:#9db4c9}.lib-filters button.active{background:#25465f;border-color:#3e6a88;color:#e0f4ff}.lib-dlcs{padding:6px 10px 14px;max-height:630px;overflow:auto;scrollbar-color:#3b5266 #16212d}.lib-dlc{display:grid;grid-template-columns:23px 90px minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 8px;border-bottom:1px solid #2d4052;min-height:65px}.lib-dlc:hover{background:#22364a}.lib-dlc.selected{background:#203c52;border-left:2px solid #66c0f4;padding-left:6px}.lib-dlc.owned{opacity:.67}.lib-dlc img{width:90px;height:43px;object-fit:cover;background:#223344;border-radius:2px}.lib-dlc input{width:17px;height:17px;accent-color:#66c0f4;margin:0;cursor:pointer}.lib-dlc-name{font-weight:600;font-size:13px;color:#dbe9f6;overflow-wrap:anywhere;display:block}.lib-dlc-name:hover{color:#fff}.lib-dlc-meta{font-size:11px;color:#91a9bd;margin-top:3px;display:flex;gap:7px;flex-wrap:wrap}.lib-dlc-price{font-size:13px;color:#dce9f4;text-align:right;white-space:nowrap}.lib-owned{color:#a4d36a!important;font-size:11px;font-weight:700}.lib-discount{color:#b6e67e;background:#3e5d26;padding:2px 5px;font-size:11px;margin-right:4px}.lib-queue .lib-pane-head{background:linear-gradient(130deg,#263c4e,#1d2b3a)}.lib-queue-count{color:#8acfff;font-size:29px;font-weight:700;letter-spacing:-1px}.lib-queue-list{max-height:380px;overflow:auto;padding:8px}.lib-queue-item{padding:9px 6px;display:flex;align-items:center;gap:8px;border-bottom:1px solid #2c4051}.lib-queue-item img{width:52px;height:26px;object-fit:cover;flex-shrink:0}.lib-queue-item .grow{display:grid;gap:3px}.lib-queue-item a{font-size:12px;color:#cfe4f5;flex:1;min-width:0;overflow-wrap:anywhere}.lib-queue-item button{background:transparent!important;border:0!important;padding:3px 7px;color:#9eb4c6!important;font-size:18px;flex-shrink:0}.lib-queue-actions{padding:16px;border-top:1px solid #334456;display:grid;gap:10px}.lib-queue-actions button.primary{padding:13px 12px;font-size:14px}.lib-queue-actions label{font-size:11px;color:#a2b5c7}.lib-queue-actions p{font-size:11px;line-height:1.5;color:#9db2c4}.lib-providers{border-top:1px solid #334456;padding:15px;display:grid;gap:8px}.lib-providers a{font-size:12px;color:#8eb9d8}.lib-dot{display:inline-block;width:7px;height:7px;background:#83b857;border-radius:50%;margin-right:6px}.lib-dot.wait{background:#b99a57}.lib-note{padding:10px 12px;color:#b6cbdc;font-size:12px;background:#152332;border:1px solid #34475a;border-radius:4px;line-height:1.5}.lib-note.warn{color:#e7c7a5;border-color:#6f5540;background:#312b28}.lib-sync{display:flex;align-items:center;gap:9px;flex-wrap:wrap}.lib-top-note{margin-top:10px}.lib-footer{margin-top:15px;display:flex;justify-content:space-between;gap:10px;color:#8299ad;font-size:11px;flex-wrap:wrap}.lib-loadmore{width:100%;margin:9px 0}.lib-nav-count{margin-left:6px;padding:2px 6px;background:#30485e;border-radius:3px;font-size:10px}.lib-page-hidden{display:none!important}.planner-panel{background:linear-gradient(145deg,#1c2c3e,#16212d 85%);border-color:#324457;border-radius:5px;padding:20px;margin:15px 0 0}.planner-panel>.head{display:none}.planner-panel .status{background:#142332;border:1px solid #30485c;border-radius:3px}.planner-panel button{border-radius:3px}.planner-panel button.primary{background:linear-gradient(100deg,#47bfff,#1a74cf);border:0;color:#fff}.planner-panel .stat{border-radius:4px;background:#17283a}.planner-panel .step{border-radius:4px;background:#182b3e}.planner-panel .big{color:#a4d66f}.planner-panel .section{border-color:#35485b}.planner-panel .cols{grid-template-columns:repeat(auto-fit,minmax(190px,1fr))}.planner-panel details>div{padding-bottom:0}.planner-panel .body>details{border-color:#34485b}.planner-panel .body>.foot{display:none}.lib-source-field{width:100%}.lib-skeleton{min-height:250px;display:grid;place-items:center;color:#a9c4d8}.lib-inline{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.lib-price-note{font-size:11px;color:#8ea7bb;padding:8px 15px}
@media(max-width:1150px){.lib-workspace{grid-template-columns:210px minmax(0,1fr)}.lib-queue{grid-column:1/-1}.lib-queue-list{max-height:230px}.lib-queue-actions{grid-template-columns:1fr 1fr}.lib-providers{display:flex;flex-wrap:wrap}.lib-queue-actions p{grid-column:1/-1}}@media(max-width:700px){.lib-workspace{grid-template-columns:1fr}.lib-games{max-height:260px}.lib-top{padding:15px;align-items:flex-start;flex-direction:column}.lib-nav{overflow:auto;padding:0 4px}.lib-nav button{padding:11px}.lib-dlc{grid-template-columns:20px minmax(0,1fr) auto}.lib-dlc img{display:none}.lib-hero{min-height:150px}.lib-queue-actions{grid-template-columns:1fr}.lib-top h1{font-size:24px}}`;
S.mountLibrary=function(root,panel,bridge){
 root.append(n('style',css));const shell=wrap('library');root.prepend(shell);const top=wrap('lib-top',wrap('lib-logo',n('div','S','lib-emblem'),wrap('',n('div','STEAM SHOPPING INTELLIGENCE','lib-kicker'),n('h1','Steam Cart Optimizer'),n('small','Your library. Your DLC. One smarter purchase.'))));
 const syncBtn=b('↻  Sync Steam library',async()=>{syncState.textContent='Opening Steam to sync your signed-in library…';await S.send({type:'librarySync'});},'primary');
 const syncState=n('span','Not synced','muted');top.append(wrap('lib-sync',syncState,syncBtn));const nav=wrap('lib-nav');const notice=n('div','Connect your signed-in Steam browser session. No Steam password or API key is required.','lib-note lib-top-note');
 const workspace=wrap('lib-workspace'),side=wrap('lib-pane lib-sidebar'),center=wrap('lib-pane lib-main'),queue=wrap('lib-pane lib-queue');workspace.append(side,center,queue);const footer=wrap('lib-footer',n('span','Local-first • No automatic purchases • Independent of Valve'),a('Open Steam cart',S.store+'/cart/'));shell.append(top,nav,notice,workspace,footer);
 let view='library',snapshot=null,metadata=[],games=[],current=null,dlcs=[],filter='missing',gameQuery='',dlcQuery='',excludedTitles='',sort='name',pageLimit=80,generation=0,dlcGen=0,loading=false,dlcBusy=false,dlcReport=null,gameStats=new Map();
 let refreshDlcSelection=()=>{};
 let presets=[],refreshPresetControls=()=>{};
 const gameFilters=new Map();
 async function loadPresets(){
  const stored=await S.local(presetKey,null);
  if(Array.isArray(stored)){presets=validPresets(stored);return;}
  const legacy=await S.local('dlcExcludedTitles','');
  if(typeof legacy==='string'&&titleTerms(legacy).length){
   presets=[{name:'Imported exclusions',include:'',exclude:legacy.trim()}];
   await chrome.storage.local.set({[presetKey]:presets});
  }
 }
 async function updatePresets(update){
  const next=update(validPresets(await S.local(presetKey,presets)));
  await chrome.storage.local.set({[presetKey]:next});
  presets=next;
  refreshPresetControls();
 }
 const libTab=b('MY LIBRARY',()=>switchView('library'),'active'),planTab=b('PURCHASE PLAN',()=>switchView('plan')),prefTab=b('SETTINGS & SOURCES',()=>{switchView('plan');bridge.openSettings();});nav.append(libTab,planTab,prefTab);
 function switchView(v){view=v;workspace.classList.toggle('lib-page-hidden',v!=='library');footer.classList.toggle('lib-page-hidden',v!=='library');panel.classList.toggle('lib-page-hidden',v==='library');libTab.classList.toggle('active',v==='library');planTab.classList.toggle('active',v==='plan');if(v==='library')renderQueue();}
 const gameSearch=input('Search your games…',v=>{gameQuery=v;pageLimit=80;renderGames();});const sideStatus=n('small','Waiting for Steam library sync');const gameList=wrap('lib-games');side.append(wrap('lib-pane-head',n('h2','Your games'),sideStatus,gameSearch),gameList);
 function empty(message,desc,action){center.replaceChildren(wrap('lib-empty',n('div','▦','lib-emblem'),n('h2',message),n('p',desc),action));}
 const accountOwned=()=>new Set(snapshot?.apps||[]);const refs=()=>new Set(bridge.refs());
 function renderGames(){const q=gameQuery.trim().toLowerCase();const matches=games.filter(g=>g.name.toLowerCase().includes(q)||String(g.id)===q);gameList.replaceChildren();if(!games.length){gameList.append(wrap('lib-empty',n('small',loading?'Loading game metadata…':'No game metadata loaded.')));return;}for(const game of matches.slice(0,pageLimit)){const row=b('',()=>openGame(game),'lib-game'+(current?.id===game.id?' active':''));row.append(img(game.image,'',game.name),wrap('grow',n('span',game.name),gameStats.has(game.id)?n('small',gameStats.get(game.id)) :null));gameList.append(row);}if(matches.length>pageLimit)gameList.append(b(`Show ${Math.min(80,matches.length-pageLimit)} more`,()=>{pageLimit+=80;renderGames();},'lib-loadmore'));if(!matches.length)gameList.append(n('p','No matching games.','muted'));sideStatus.textContent=`${fmt(games.length)} games${loading?' · indexing…':''}${q?' · '+fmt(matches.length)+' matches':''}`;}
 function cleanName(d){const name=d.name;const prefix=current?.name||'';if(prefix&&name.toLowerCase().startsWith(prefix.toLowerCase()))return name.slice(prefix.length).replace(/^\s*[-–—:]\s*/,'').trim()||name;return name;}
 function filtered(){
  const owned=accountOwned(),selected=refs(),include=titleTerms(dlcQuery),exclude=titleTerms(excludedTitles);
  const rows=dlcs.filter(d=>{
   const inView=filter==='all'||filter==='owned'&&owned.has(d.id)||filter==='missing'&&!owned.has(d.id)||filter==='selected'&&selected.has('app/'+d.id);
   const title=cleanName(d).toLowerCase();
   return inView&&(!include.length||include.some(term=>title.includes(term)||String(d.id)===term))&&!exclude.some(term=>title.includes(term));
  });
  if(sort==='sale')rows.sort((a,b)=>(b.discount||0)-(a.discount||0)||a.name.localeCompare(b.name));
  return rows;
 }
 async function toggle(ids,on){
  if(bridge.busy()||!ids.length)return;
  const refList=ids.map(id=>'app/'+id);
  const names=Object.fromEntries(dlcs.filter(d=>ids.includes(d.id)).map(d=>['app/'+d.id,d.name]));
  await bridge.change(refList,on,names);
  refreshDlcSelection();
  renderQueue();
 }
 function renderDetail(){refreshDlcSelection=()=>{};refreshPresetControls=()=>{};if(!current)return;const own=accountOwned(),ownedCount=dlcs.filter(d=>own.has(d.id)).length,missing=dlcs.length-ownedCount;center.replaceChildren();const hero=wrap('lib-hero',img(current.hero,'',current.name),wrap('lib-hero-body',n('div','IN YOUR STEAM LIBRARY','lib-kicker'),n('h2',current.name),a('View Steam store ↗',S.url('app/'+current.id))));center.append(hero);if(dlcBusy){center.append(wrap('lib-skeleton',n('p','Finding downloadable content…')));return;}
 const meter=wrap('lib-meter');const fill=n('span');fill.style.width=(dlcs.length?ownedCount/dlcs.length*100:0)+'%';meter.append(fill);center.append(wrap('lib-completion',wrap('lib-completion-row',n('span',`${ownedCount} of ${dlcs.length} discovered DLC owned`),n('strong',`${missing} missing`)),meter));
 const tools=wrap('lib-tools'),filters=wrap('lib-filters'),filterButtons=new Map();
 for(const [key,label,count] of [['missing','Missing',missing],['all','All',dlcs.length],['owned','Owned',ownedCount],['selected','Selected',0]]){
  const button=b(`${label} (${count})`,()=>{
   filter=key;
   for(const [view,item] of filterButtons)item.classList.toggle('active',view===key);
   applyFilters();
  },filter===key?'active':'');
  filterButtons.set(key,button);
  filters.append(button);
 }
 const suggestions=S.unique(dlcs.filter(d=>!d.unavailable).map(cleanName));
 function titleField(label,placeholder,id,value,onInput){
  const list=n('datalist');list.id=id+'-suggestions';
  const field=input(placeholder,text=>{suggest(text);onInput(text);});
  field.id=id;field.setAttribute('list',list.id);field.setAttribute('aria-label',label);field.value=value;
  const caption=n('label',label);caption.htmlFor=id;
  function suggest(text){
   const comma=text.lastIndexOf(',');
   const previous=comma<0?'':text.slice(0,comma+1)+' ';
   const query=text.slice(comma+1).trim().toLowerCase();
   const terms=titleTerms(previous);
   list.replaceChildren(...suggestions.filter(title=>title.toLowerCase().includes(query)&&!terms.includes(title.toLowerCase())).slice(0,12).map(title=>{
    const option=n('option');option.value=previous+title;return option;
   }));
  }
  suggest(value);
  return {field,suggest,group:wrap('lib-title-field',caption,field,list)};
 }
 const include=titleField('Include DLC titles','Type a title or phrase','sco-dlc-include',dlcQuery,value=>useFilters(value,excludedTitles));
 const exclude=titleField('Exclude DLC titles','Type a title or phrase','sco-dlc-exclude',excludedTitles,value=>useFilters(dlcQuery,value));
 const presetSelect=select([],value=>{
  const selected=presets.find(preset=>presetName(preset.name)===value);
  if(selected){nameField.value=selected.name;useFilters(selected.include,selected.exclude);}
  updatePresetButtons();
 });
 presetSelect.id='sco-dlc-filter-preset';
 const presetLabel=n('label','Saved DLC filters');presetLabel.htmlFor=presetSelect.id;
 const nameField=n('input');nameField.id='sco-dlc-filter-name';nameField.type='text';nameField.maxLength=60;
 const nameLabel=n('label','Filter name');nameLabel.htmlFor=nameField.id;
 const presetStatus=n('small');presetStatus.setAttribute('role','status');
 const save=b('Save filter',async()=>{
  const name=nameField.value.trim();
  if(!name||!hasTitleFilters())return;
  const key=presetName(name),preset={name,include:dlcQuery.trim(),exclude:excludedTitles.trim()};
  await updatePresets(current=>[...current.filter(entry=>presetName(entry.name)!==key),preset]);
  presetSelect.value=key;updatePresetButtons();
  presetStatus.textContent=`Saved ${name}.`;
 });
 const remove=b('Delete saved filter',async()=>{
  const key=presetSelect.value;
  const selected=presets.find(preset=>presetName(preset.name)===key);
  if(!selected||!confirm(`Delete the saved filter “${selected.name}”?`))return;
  await updatePresets(current=>current.filter(preset=>presetName(preset.name)!==key));
  nameField.value='';updatePresetButtons();
  presetStatus.textContent=`Deleted ${selected.name}.`;
 });
 const saved=n('details',null,'lib-presets');
 saved.append(n('summary','Saved filters'),wrap('',wrap('lib-title-fields',wrap('lib-title-field',presetLabel,presetSelect),wrap('lib-title-field',nameLabel,nameField)),wrap('lib-toolbar',save,remove),presetStatus));
 function hasTitleFilters(){return titleTerms(dlcQuery).length||titleTerms(excludedTitles).length;}
 function updatePresetButtons(){
  clear.disabled=!hasTitleFilters();
  save.disabled=!hasTitleFilters()||!nameField.value.trim();
  remove.disabled=!presetSelect.value;
 }
 refreshPresetControls=()=>{
  const selected=presetSelect.value;
  const placeholder=n('option','Choose a saved filter');placeholder.value='';
  const options=presets.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(preset=>{
   const option=n('option',preset.name);option.value=presetName(preset.name);return option;
  });
  presetSelect.replaceChildren(placeholder,...options);
  if(options.some(option=>option.value===selected))presetSelect.value=selected;
  updatePresetButtons();
 };
 nameField.addEventListener('input',updatePresetButtons);
 function useFilters(includeValue,excludeValue){
  dlcQuery=includeValue;excludedTitles=excludeValue;
  gameFilters.set(current.id,{include:dlcQuery,exclude:excludedTitles});
  if(include.field.value!==dlcQuery){include.field.value=dlcQuery;include.suggest(dlcQuery);}
  if(exclude.field.value!==excludedTitles){exclude.field.value=excludedTitles;exclude.suggest(excludedTitles);}
  applyFilters();
 }
 const clear=b('Clear title filters',()=>{presetSelect.value='';useFilters('','');});
 const sorting=select([['name','Name A–Z'],['sale','Biggest discount']],value=>{sort=value;applyFilters();});
 sorting.value=sort;sorting.setAttribute('aria-label','Sort DLC');
 const selectable=rows=>rows.filter(d=>!own.has(d.id)&&!d.unavailable&&!d.coming);
 const bulk=b('Select visible missing',()=>toggle(selectable(filtered()).map(d=>d.id),true));
 tools.append(filters,wrap('lib-title-fields',include.group,exclude.group),wrap('lib-toolbar',sorting,bulk,clear),n('small','Separate title phrases with commas. Include matches any phrase. Exclude hides any match.'),saved);
 center.append(tools);
 if(dlcReport?.warning||dlcReport?.unresolved)center.append(wrap('lib-note warn',n('span',[dlcReport.warning,dlcReport.unresolved?`${dlcReport.unresolved} DLC metadata entries unavailable; open Steam to verify them.`:''].filter(Boolean).join(' '))));
 const list=wrap('lib-dlcs');center.append(list,n('p','Steam regional prices shown when available (cached up to 15 minutes); optimize for current bundles and external offers.','lib-price-note'));
 const rowControls=new Map();
 function renderRows(rows){
  rowControls.clear();list.replaceChildren();
  if(!rows.length){list.append(wrap('lib-empty',n('h3',dlcs.length?'No DLC matches this filter.':dlcReport?.catalogOK?'No DLC returned by Steam.':'DLC list could not be loaded.')));return;}
  for(const d of rows){
   const isOwned=own.has(d.id),check=n('input');check.type='checkbox';
   check.setAttribute('aria-label',(isOwned?'Owned: ':'Select ')+d.name);
   check.addEventListener('change',()=>toggle([d.id],check.checked).catch(error=>{refreshDlcSelection();notice.textContent=error.message;notice.className='lib-note lib-top-note warn';}));
   const title=a(cleanName(d),S.url('app/'+d.id));title.className='lib-dlc-name';
   const badge=n('span','IN PURCHASE LIST');
   const meta=wrap('lib-dlc-meta',n('span',d.type===11?'Soundtrack':'DLC'),isOwned?n('span','✓ IN LIBRARY','lib-owned'):badge,d.unavailable?n('span','Metadata unavailable'):null,d.coming?n('span','Coming soon'):null);
   const price=wrap('lib-dlc-price',isOwned?n('span','Owned','lib-owned'):wrap('',d.discount>0?n('span','−'+d.discount+'%','lib-discount'):null,n('span',d.priceText||(d.free?'Free':'See store'))));
   const row=wrap('lib-dlc'+(isOwned?' owned':''),check,img(d.image,'',d.name),wrap('',title,meta),price);
   rowControls.set(d.id,{row,check,badge,isOwned,unavailable:d.unavailable||d.coming});
   list.append(row);
  }
 }
 refreshDlcSelection=()=>{
  const selected=refs(),rows=filtered();
  filterButtons.get('selected').textContent=`Selected (${dlcs.filter(d=>selected.has('app/'+d.id)).length})`;
  if(filter==='selected'&&(rows.length!==rowControls.size||rows.some(d=>!rowControls.has(d.id)))){
   const scroll=list.scrollTop,hadFocus=list.contains(root.activeElement);
   renderRows(rows);list.scrollTop=scroll;
   if(hadFocus)filterButtons.get('selected').focus({preventScroll:true});
  }
  for(const [id,{row,check,badge,isOwned,unavailable}] of rowControls){
   const chosen=selected.has('app/'+id);
   row.classList.toggle('selected',chosen);
   check.checked=isOwned||chosen;check.disabled=isOwned||unavailable||bridge.busy();badge.hidden=!chosen;
  }
  bulk.disabled=bridge.busy()||!selectable(rows).some(d=>!selected.has('app/'+d.id));
 };
 function applyFilters(){
  renderRows(filtered());list.scrollTop=0;
  refreshDlcSelection();
  updatePresetButtons();
 }
 refreshPresetControls();
 applyFilters();
 }
 async function openGame(g){const gen=++dlcGen;current=g;dlcs=[];const draft=gameFilters.get(g.id);dlcQuery=draft?.include||'';excludedTitles=draft?.exclude||'';filter='missing';dlcBusy=true;renderGames();renderDetail();try{const report=await S.Library.getDlc(g,bridge.settings(),metadata,()=>{});if(gen!==dlcGen)return;dlcReport=report;dlcs=report.rows;const own=accountOwned();gameStats.set(g.id,`${dlcs.filter(d=>own.has(d.id)).length}/${dlcs.length} DLC owned`);}catch(e){if(gen!==dlcGen)return;dlcReport={warning:e.message,catalogOK:false};}finally{if(gen===dlcGen){dlcBusy=false;renderDetail();renderGames();}}}
 function renderQueue(){const selected=bridge.refs();queue.replaceChildren(wrap('lib-pane-head',n('div','YOUR PURCHASE LIST','lib-kicker'),n('div',String(selected.length),'lib-queue-count'),n('small',`${selected.length===1?'product':'products'} selected across your games`)));const list=wrap('lib-queue-list');for(const ref of selected){const id=Number(ref.split('/')[1]);const d=metadata.find(m=>m.id===id)||dlcs.find(m=>m.id===id);const title=bridge.name(ref)||d?.name||ref;list.append(wrap('lib-queue-item',ref.startsWith('app/')?img(d?.image||S.Library.artwork(id),'',title):null,wrap('grow',a(title,S.url(ref)),ref.startsWith('app/')&&accountOwned().has(id)?n('small','Already owned','lib-owned'):null),b('×',async()=>{await bridge.change([ref],false);renderQueue();refreshDlcSelection();})));}if(!selected.length)list.append(wrap('lib-empty',n('p','Select missing DLC from any game. Your picks stay here until you remove them.')));queue.append(list);const settings=bridge.settings(),mode=select(S.sourceModes,async v=>{await bridge.setMode(v);renderQueue();});mode.value=settings.mode;mode.className='lib-source-field';mode.setAttribute('aria-label','Purchase sources');const optimize=b('Optimize purchase  →',async()=>{if(!fresh(snapshot)){notice.textContent='Sync your Steam library again to use current ownership in bundle calculations.';notice.className='lib-note lib-top-note warn';return;}switchView('plan');await bridge.optimize();},'primary');optimize.disabled=!selected.length||bridge.busy();queue.append(wrap('lib-queue-actions',wrap('',n('label','PURCHASE SOURCES'),mode),optimize,b('Review purchase list',()=>switchView('plan')),b('Clear list',async()=>{if(selected.length&&confirm('Clear all selected products?')){await bridge.change(selected,false);renderQueue();refreshDlcSelection();}}),n('p','No-key retailers use CheapShark and SuperDuperBundle for US/USD estimates.')));const providers=wrap('lib-providers',n('h3','Price sources'),wrap('lib-inline',n('span',null,'lib-dot'),n('small','Steam Store')),wrap('lib-inline',n('span',null,S.keyFreeRegion(settings)&&settings.cheapShark&&settings.mode!=='steam'?'lib-dot':'lib-dot wait'),a('CheapShark · no key','https://www.cheapshark.com/')),wrap('lib-inline',n('span',null,S.keyFreeRegion(settings)&&settings.superDuper&&settings.mode!=='steam'?'lib-dot':'lib-dot wait'),a('SuperDuperBundle · no key','https://superduperbundle.com/')),a('IsThereAnyDeal · vouchers '+(settings.itadKey?'✓':'(API key)'),'https://isthereanydeal.com/apps/'),a('GG.deals · keyshops '+(settings.ggKey?'✓':'(API key)'),'https://gg.deals/settings/api/'),b('Configure sources',()=>{switchView('plan');bridge.openSettings();}));queue.append(providers);planTab.textContent=`PURCHASE PLAN${selected.length?'  ·  '+selected.length:''}`;}
 async function loadSnapshot(sn){const gen=++generation;dlcGen++;snapshot=sn;current=null;refreshDlcSelection=()=>{};dlcs=[];metadata=[];games=[];gameStats.clear();renderGames();renderQueue();if(!sn?.known||!/^\d{17}$/.test(sn.account||'')||!Array.isArray(sn.apps)){syncState.textContent='Not synced';notice.textContent='Click Sync Steam library to read your own account from a signed-in Steam tab.';notice.className='lib-note lib-top-note';empty('Your games, all in one place','Sync your Steam library to browse games and build a purchase list of the DLC you are missing.',b('Sync library',()=>syncBtn.click(),'primary'));return;}if(sn.country!==bridge.settings().country){notice.textContent=`Your Steam account country (${sn.country}) differs from optimizer settings (${bridge.settings().country}). Update settings and sync again.`;notice.className='lib-note lib-top-note warn';empty('Match your Steam region','Open settings to align country and currency before browsing prices.',b('Open settings',()=>prefTab.click(),'primary'));return;}
 syncState.textContent=fresh(sn)?'✓ Library synced':'Snapshot out of date';notice.textContent=`${fmt(sn.apps.length)} owned app IDs · Synced ${new Date(sn.time).toLocaleString()}${fresh(sn)?'':' · Refresh before optimizing'}. Steam store-visible games are indexed below.`;notice.className='lib-note lib-top-note'+(fresh(sn)?'':' warn');loading=true;empty('Indexing your library','Loading game titles and artwork from Steam in small batches.');
 const update=(items,done,total)=>{if(gen!==generation)return;metadata=[...items.values()];games=metadata.filter(d=>d.type===0||d.type===2).sort((a,b)=>a.name.localeCompare(b.name));renderGames();sideStatus.textContent=`${fmt(games.length)} games · ${fmt(done)} / ${fmt(total)} apps indexed`;};
 try{const result=await S.Library.loadMetadata(sn.apps,bridge.settings(),update);if(gen!==generation)return;metadata=result.items;games=metadata.filter(d=>d.type===0||d.type===2).sort((a,b)=>a.name.localeCompare(b.name));loading=false;renderGames();if(result.unresolved.length){notice.textContent+=` ${fmt(result.unresolved.length)} app IDs could not be classified; they may be delisted, restricted or unavailable. `;const retry=b('Retry metadata',()=>loadSnapshot(snapshot));notice.append(retry);}if(!current)empty(games.length?'Choose a game':'No store-visible games loaded',games.length?'Browse your games on the left. Check the DLC you want, then optimize the entire purchase list.':'Steam metadata may be unavailable. Retry or use the manual purchase planner.',games.length?null:b('Retry metadata',()=>loadSnapshot(snapshot)));}catch(e){if(gen===generation){loading=false;notice.textContent=e.message;notice.className='lib-note lib-top-note warn';}}}
 function syncUpdate(){S.local('ownershipSnapshot',null).then(sn=>loadSnapshot(sn)).catch(e=>{notice.textContent=e.message;});}
 chrome.storage.onChanged?.addListener((changes,area)=>{
  if(area!=='local')return;
  if(changes.ownershipSnapshot)syncUpdate();
  if(changes.librarySyncError?.newValue){notice.textContent=changes.librarySyncError.newValue;notice.className='lib-note lib-top-note warn';}
  if(changes.plannerRefs||changes.settings||changes.productNames){renderQueue();refreshDlcSelection();}
  if(changes[presetKey]){presets=validPresets(changes[presetKey].newValue);refreshPresetControls();}
 });
 switchView('library');renderQueue();loadPresets().catch(()=>{}).then(syncUpdate);return {renderQueue,refreshSelection:()=>{renderQueue();refreshDlcSelection();},refresh:syncUpdate,showPlan:()=>switchView('plan')};
};
})();
