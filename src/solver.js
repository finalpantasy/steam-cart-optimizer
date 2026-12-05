/* Ownership-aware A* search. All arithmetic in integer minor units. Exact on modeled data when queue finishes; otherwise return a labeled incumbent. */
(() => {
const S=globalThis.SCO=globalThis.SCO||{};
class Heap{constructor(){this.a=[];}push(v){const a=this.a;let i=a.length;a.push(v);while(i){let p=(i-1)>>1;if(a[p].f<=v.f)break;a[i]=a[p];i=p;}a[i]=v;}pop(){const a=this.a;if(!a.length)return;const top=a[0],v=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let j=i*2+1;if(j+1<a.length&&a[j+1].f<a[j].f)j++;if(a[j].f>=v.f)break;a[i]=a[j];i=j;}a[i]=v;}return top;}get length(){return this.a.length;}}
const uniq=a=>[...new Set(a)];
function solve({targets,owned=[],offers,allowExtras=true,mode='steam',indicative=false,maxStates=40000,maxMs=1800}){
 const target=uniq(targets).filter(x=>!owned.includes(x));if(!target.length)return {cost:0,steps:[],missing:[],exact:true,states:0};
 const targetSet=new Set(target),ownedSet=new Set(owned);
 const relevant=offers.filter(o=>o.apps?.length&&Number.isSafeInteger(o.price)&&o.price>=0&&(o.source==='steam'||mode!=='steam'&&o.source==='retail'||mode==='all'&&o.source==='keyshop')&&(!o.indicative||indicative)&&(!o.parts||o.parts.every(p=>p.apps?.length&&Number.isSafeInteger(p.price)&&p.price>=0))&&(allowExtras||!o.unknownExtras&&o.apps.every(a=>ownedSet.has(a)||targetSet.has(a)))&&!(o.mode==='must'&&o.apps.some(a=>ownedSet.has(a))));
 const universe=uniq([...target,...relevant.flatMap(o=>o.apps)]).filter(a=>!ownedSet.has(a));const bits=new Map(universe.map((a,i)=>[a,1n<<BigInt(i)]));const mask=arr=>arr.reduce((n,a)=>n|(bits.get(a)||0n),0n);const goal=mask(target);
 const O=relevant.map(o=>({...o,b:mask(o.apps),parts:o.parts?.map(p=>({...p,b:mask(p.apps)}))})).filter(o=>o.b!==0n);
 const possible=O.reduce((n,o)=>n|o.b,0n);const missing=target.filter(a=>!(possible&bits.get(a)));if(missing.length)return {cost:null,steps:[],missing,exact:false,states:0};
 // Per-app lower bound. Divide cost by all potentially delivered apps; zero is safe for unknowns.
 const lower=target.map(a=>{let best=Infinity;for(const o of O){if(!o.apps.includes(a))continue;if(o.mode==='dynamic'){for(const p of o.parts||[])if(p.apps.includes(a))best=Math.min(best,Math.floor(p.price/p.apps.length));}else best=Math.min(best,Math.floor(o.price/o.apps.length));}return [bits.get(a),Number.isFinite(best)?best:0];});
 const h=m=>lower.reduce((sum,[b,n])=>sum+((m&b)?0:n),0);
 const popcount=m=>{let c=0;while(m){m&=m-1n;c++;}return c;};
 function action(o,m){const gain=o.b&~m;if(!gain)return null;if(o.mode==='must'&&(o.b&m))return null;if(o.mode==='unknown'&&(o.b&m))return null;let cost=o.price;if(o.mode==='dynamic')cost=o.parts.reduce((n,p)=>n+((p.b&~m)?p.price:0),0);return {m:m|o.b,cost,gain,step:{id:o.id,title:o.title,source:o.source,kind:o.kind,mode:o.mode,price:cost,listedPrice:o.price,apps:o.apps.filter(a=>!ownedSet.has(a)&&!(m&(bits.get(a)||0n))),allApps:o.apps,url:o.url,voucher:o.voucher,shop:o.shop,indicative:!!o.indicative,estimated:!!o.estimated||cost!==o.price,notes:o.notes||'',provider:o.provider}};}
 // Greedy incumbent ensures a usable plan even under a state/time cap.
 let gmask=0n,gcost=0,gsteps=[];while((gmask&goal)!==goal){let best;for(const o of O){const a=action(o,gmask);if(!a)continue;const n=popcount(a.gain&goal);if(!n)continue;const score=a.cost/n;if(!best||score<best.score||score===best.score&&n>best.n)best={...a,score,n};}if(!best){gcost=Infinity;break;}gmask=best.m;gcost+=best.cost;gsteps.push(best.step);}
 let bestCost=gcost,bestSteps=gsteps,exact=false,states=0;const heap=new Heap(),dist=new Map([[0n,0]]);heap.push({m:0n,g:0,f:h(0n),steps:[]});const start=Date.now();
 while(heap.length){if(states>=maxStates||Date.now()-start>maxMs)break;const node=heap.pop();if(node.g!==dist.get(node.m))continue;if(node.f>=bestCost){exact=true;break;}if((node.m&goal)===goal){bestCost=node.g;bestSteps=node.steps;exact=true;break;}states++;
  for(const o of O){const a=action(o,node.m);if(!a)continue;const g=node.g+a.cost;if(g>=bestCost||g>=(dist.get(a.m)??Infinity))continue;const f=g+h(a.m);if(f>=bestCost)continue;const steps=[...node.steps,a.step];if((a.m&goal)===goal){bestCost=g;bestSteps=steps;continue;}dist.set(a.m,g);heap.push({m:a.m,g,f,steps});}
 }
 if(!heap.length)exact=true;
 if(!Number.isFinite(bestCost))return {cost:null,steps:[],missing:target,exact:false,states};
 return {cost:bestCost,steps:bestSteps,missing:[],exact,states};
}
S.solve=solve;
if(typeof module!=='undefined')module.exports={solve};
})();
