// Cut-layout packing. Pure: no DOM and no app state, so it runs in packing-worker.js
// and on the main thread. Dimensions are whole millimetres. Wood pieces arrive already
// oriented to the stock grain and are never turned; only cardstock may rotate.
globalThis.Packing=(()=>{
 const revision=1;
 const valid=a=>Number.isInteger(a.w)&&Number.isInteger(a.h)&&Math.min(a.w,a.h)>=2;
 const separated=(a,b,g)=>a.x+a.w+g<=b.x||b.x+b.w+g<=a.x||a.y+a.h+g<=b.y||b.y+b.h+g<=a.y;
 const less=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]<b[i];return false};
 const byKey=(a,b)=>a.key<b.key?-1:a.key>b.key?1:0;
 const orders={
  height:(a,b)=>b.h-a.h||b.w-a.w,
  width:(a,b)=>b.w-a.w||b.h-a.h,
  area:(a,b)=>b.w*b.h-a.w*a.h||b.h-a.h,
  long:(a,b)=>Math.max(b.w,b.h)-Math.max(a.w,a.h)||Math.min(b.w,b.h)-Math.min(a.w,a.h),
  short:(a,b)=>Math.min(b.w,b.h)-Math.min(a.w,a.h)||Math.max(b.w,b.h)-Math.max(a.w,a.h),
  perimeter:(a,b)=>b.w+b.h-a.w-a.h||b.h-a.h
 };
 // Wood keeps its grain: rotate the layout rectangle only when the piece grain
 // differs from the stock grain. Card has no grain and stays as given here.
 function orient(a,material,axis){
  const rotate=material!=='card'&&a.grain!==axis;
  return {...a,w:rotate?a.h:a.w,h:rotate?a.w:a.h,rotated:rotate};
 }

 // Guillotine free-rectangle packing: every placement splits its free rectangle
 // with one straight through-cut, so each layout can be sawn edge to edge.
 // Each piece reserves w+gap x h+gap inside a board enlarged by gap: pieces keep
 // the gap between each other and may sit on the stock edge.
 function guillotine(items,bw,bh,gap,choose,split,rotate){
  const sheets=[],unfit=[],min=2+gap;
  for(const a of items){
   const turns=rotate&&a.w!==a.h?[[a.w,a.h,false],[a.h,a.w,true]]:[[a.w,a.h,false]];
   let best=null;
   const consider=(s,si)=>{
    for(let fi=0;fi<s.free.length;fi++){const f=s.free[fi];for(const [w,h,turned] of turns){
     const W=w+gap,H=h+gap;if(W>f.w||H>f.h)continue;
     const dw=f.w-W,dh=f.h-H;
     const score=choose==='bottom'?[si,f.y+H,f.x]:choose==='short'?[si,Math.min(dw,dh),Math.max(dw,dh)]:[si,f.w*f.h-W*H,Math.min(dw,dh)];
     if(!best||less(score,best.score))best={s,fi,w,h,turned,score};
    }}
   };
   sheets.forEach(consider);
   if(!best&&turns.some(([w,h])=>w<=bw&&h<=bh)){const s={free:[{x:0,y:0,w:bw+gap,h:bh+gap}],pieces:[]};sheets.push(s);consider(s,sheets.length-1)}
   if(!best){unfit.push(a);continue}
   const {s,fi,w,h,turned}=best,f=s.free[fi],W=w+gap,H=h+gap,dw=f.w-W,dh=f.h-H;
   s.pieces.push({...a,x:f.x,y:f.y,w,h,rotated:!!a.rotated!==turned});
   const across=split==='across'||split==='shorter'&&dw<dh||split==='longer'&&dw>=dh;
   const parts=across?[{x:f.x+W,y:f.y,w:dw,h:H},{x:f.x,y:f.y+H,w:f.w,h:dh}]:[{x:f.x+W,y:f.y,w:dw,h:f.h},{x:f.x,y:f.y+H,w:W,h:dh}];
   s.free.splice(fi,1,...parts.filter(r=>r.w>=min&&r.h>=min));
  }
  return {sheets:sheets.map(s=>s.pieces),unfit};
 }
 // Straight rows: each row shares its top and bottom cut lines.
 function shelf(items,bw,bh,gap,rotate,tall){
  const sheets=[],unfit=[];
  for(const a0 of items){
   const a=rotate&&a0.w!==a0.h&&(tall?a0.h<a0.w:a0.h>a0.w)&&a0.w<=bh&&a0.h<=bw?{...a0,w:a0.h,h:a0.w,rotated:!a0.rotated}:{...a0,rotated:!!a0.rotated};
   if(a.w>bw||a.h>bh){unfit.push(a0);continue}
   let row=null,waste=Infinity;
   for(const s of sheets)for(const r of s.rows)if(r.width+gap+a.w<=bw&&a.h<=r.h){const v=(r.h-a.h)*a.w;if(v<waste){waste=v;row=r}}
   if(row){row.pieces.push({...a,x:row.width+gap,y:row.y});row.width+=gap+a.w;continue}
   let s=sheets.find(s=>s.height+(s.rows.length?gap:0)+a.h<=bh);
   if(!s){s={rows:[],height:0};sheets.push(s)}
   const y=s.height+(s.rows.length?gap:0);s.height=y+a.h;s.rows.push({y,h:a.h,width:a.w,pieces:[{...a,x:0,y}]});
  }
  return {sheets:sheets.map(s=>s.rows.flatMap(r=>r.pieces)),unfit};
 }
 // Approximate hand-cut effort: distinct straight runs, merging collinear edges
 // across the gap. The stock's own edges need no cut.
 function cutRuns(pieces,bw,bh,gap){
  const lines=new Map(),add=(k,line,lo,hi,edge)=>{if(line===0||line===edge)return;const key=k+line;let v=lines.get(key);if(!v)lines.set(key,v=[]);v.push([lo,hi])};
  for(const a of pieces){add('x',a.x,a.y,a.y+a.h,bw);add('x',a.x+a.w,a.y,a.y+a.h,bw);add('y',a.y,a.x,a.x+a.w,bh);add('y',a.y+a.h,a.x,a.x+a.w,bh)}
  let runs=0;for(const spans of lines.values()){let end=-Infinity;for(const [lo,hi] of spans.sort((a,b)=>a[0]-b[0])){if(lo>end+gap)runs++;end=Math.max(end,hi)}}
  return runs;
 }
 const extent=ps=>[Math.max(0,...ps.map(a=>a.x+a.w)),Math.max(0,...ps.map(a=>a.y+a.h))];
 // wood: fewest sheets, then the least wood consumed when the used part is cut off
 //   as one straight strip (leaving the largest clean offcut), plus 20 mm2 per cut.
 // length: fewest sheets, then shortest used length down the sheet (thermal paper feed).
 // compact: smallest enclosing rectangle, then the squarer one.
 function score(result,bw,bh,gap,objective){
  const runs=result.sheets.reduce((n,ps)=>n+cutRuns(ps,bw,bh,gap),0),missing=result.unfit.reduce((n,a)=>n+a.w*a.h,0);
  if(objective==='compact'){const [W,H]=extent(result.sheets[0]||[]);return [result.unfit.length,missing,W*H+20*runs,Math.max(W,H),runs]}
  let used=0;for(const ps of result.sheets){const [W,H]=extent(ps);used+=objective==='length'?H*bw:Math.min(W*bh,H*bw)}
  return [result.unfit.length,missing,result.sheets.length,used+20*runs,runs];
 }
 function candidates(items,bw,bh,gap,rotate,objective){
  const sorted=Object.values(orders).map(o=>[...items].sort((a,b)=>o(a,b)||byKey(a,b)));
  const runs=[];
  for(const list of sorted){
   for(const choose of objective==='wood'?['area','short','bottom']:['bottom','area'])for(const split of ['across','down','shorter','longer'])runs.push(()=>guillotine(list,bw,bh,gap,choose,split,rotate));
   runs.push(()=>shelf(list,bw,bh,gap,rotate,false));if(rotate)runs.push(()=>shelf(list,bw,bh,gap,rotate,true));
  }
  return runs;
 }
 function best(items,bw,bh,gap,rotate,objective){
  let top=null;
  for(const run of candidates(items,bw,bh,gap,rotate,objective)){const r=run(),s=score(r,bw,bh,gap,objective);if(!top||less(s,top.score))top={...r,score:s}}
  return top;
 }

 // Every input that changes validity is in the key: pieces (key, oriented size,
 // rotation allowance), board, gap, objective, material and the algorithm revision.
 const cacheKey='mb-miniature-pack-cache-v1',cacheLimit=40,stats={hits:0,misses:0};
 let memory=null;
 function readCache(){
  if(memory)return memory;
  try{const v=JSON.parse(globalThis.localStorage?.getItem(cacheKey)||'[]');memory=Array.isArray(v)?v:[]}catch{memory=[]}
  return memory;
 }
 function writeCache(key,value){
  memory=[{key,value},...readCache().filter(e=>e.key!==key)].slice(0,cacheLimit);
  try{globalThis.localStorage?.setItem(cacheKey,JSON.stringify(memory))}catch{}
 }
 // A cached placement is reused only if it is still a valid layout of exactly these pieces.
 function restore(value,items,bw,bh,gap,rotate){
  if(!value||!Array.isArray(value.sheets)||!Array.isArray(value.unfit))return null;
  const map=new Map(items.map(a=>[a.key,a])),seen=new Set();
  const sheets=value.sheets.map(ps=>ps.map(([key,x,y,turned])=>{
   const a=map.get(key);if(!a||seen.has(key)||(turned&&!rotate))return null;seen.add(key);
   return {...a,x,y,w:turned?a.h:a.w,h:turned?a.w:a.h,rotated:!!a.rotated!==!!turned};
  }));
  const unfit=value.unfit.map(k=>{const a=map.get(k);if(!a||seen.has(k))return null;seen.add(k);return a});
  if(seen.size!==items.length||unfit.includes(null)||sheets.some(ps=>!ps.length||ps.includes(null)||!fits(ps,bw,bh,gap)))return null;
  return {sheets,unfit};
 }
 function fits(ps,bw,bh,gap){
  return ps.every((a,i)=>[a.x,a.y].every(Number.isInteger)&&a.x>=0&&a.y>=0&&a.x+a.w<=bw&&a.y+a.h<=bh&&ps.slice(i+1).every(b=>separated(a,b,gap)));
 }
 function prepare(items,gap){
  if(![1,2,3].includes(gap))throw Error('Spacing must be 1, 2 or 3 mm.');
  const bad=items.find(a=>!valid(a));if(bad)throw Error((bad.id||bad.key)+' needs whole-mm sides of at least 2 mm.');
  const list=[...items].sort(byKey);
  if(new Set(list.map(a=>a.key)).size!==list.length)throw Error('Duplicate piece IDs.');
  return list;
 }
 const remember=(list,sheets,unfit)=>{const w=new Map(list.map(a=>[a.key,a.w]));return {sheets:sheets.map(ps=>ps.map(a=>[a.key,a.x,a.y,a.w!==w.get(a.key)?1:0])),unfit:unfit.map(a=>a.key)}};
 // items: [{key,w,h,...}] already oriented. Returns {sheets:[[piece]],unfit:[item],cached}.
 function pack(items,{width,height,gap=1,rotate=false,objective='wood',material=''}){
  if(!Number.isInteger(width)||!Number.isInteger(height))throw Error('Board size must be whole millimetres.');
  const list=prepare(items,gap);
  const key=JSON.stringify([revision,objective,material,width,height,gap,!!rotate,list.map(a=>[a.key,a.w,a.h])]);
  const hit=readCache().find(e=>e.key===key),restored=hit&&restore(hit.value,list,width,height,gap,rotate);
  if(restored){stats.hits++;return {...restored,cached:true}}
  stats.misses++;
  const r=best(list,width,height,gap,rotate,objective);
  writeCache(key,remember(list,r.sheets,r.unfit));
  return {sheets:r.sheets,unfit:r.unfit,cached:false};
 }
 // Smallest rectangle holding a small group, for finding a scrap by eye. Tries a
 // bounded set of strip widths with an open height.
 function compact(items,{gap=1,rotate=false,material=''}={}){
  if(!items.length)return null;
  if(items.length>60)throw Error('Pick 60 pieces or fewer.');
  const list=prepare(items,gap),open=100000;
  const key=JSON.stringify([revision,'compact',material,gap,!!rotate,list.map(a=>[a.key,a.w,a.h])]);
  const hit=readCache().find(e=>e.key===key),restored=hit&&restore(hit.value,list,open,open,gap,rotate);
  if(restored&&restored.sheets.length===1&&!restored.unfit.length){stats.hits++;return {pieces:restored.sheets[0],size:extent(restored.sheets[0]),cached:true}}
  stats.misses++;
  const area=list.reduce((n,a)=>n+(a.w+gap)*(a.h+gap),0);
  const widest=Math.max(...list.map(a=>rotate?Math.min(a.w,a.h):a.w)),total=Math.max(widest,list.reduce((n,a)=>n+a.w+gap,0)-gap);
  const widths=new Set([widest,total]);
  for(const k of [.7,.85,1,1.15,1.3,1.5,1.8,2.2,3])widths.add(Math.round(Math.sqrt(area)*k));
  for(const a of list)widths.add(widest+a.w+gap);
  let top=null;
  for(const W of [...widths].filter(w=>w>=widest&&w<=total)){
   const r=best(list,W,open,gap,rotate,'compact');
   if(r.unfit.length||r.sheets.length!==1)continue;
   const ps=r.sheets[0],[w,h]=extent(ps),s=[w*h,Math.max(w,h),cutRuns(ps,w,h,gap)];
   if(!top||less(s,top.score))top={pieces:ps,size:[w,h],score:s};
  }
  if(!top)return null;
  writeCache(key,remember(list,[top.pieces],[]));
  return {pieces:top.pieces,size:top.size,cached:false};
 }
 // Remaining-cuts plan: labelled scraps first (Print batch allocator), then fresh
 // stock per material. Thick and thin never share a sheet.
 function planRemaining({kind,gap,items,inventory=[],used={},stocks}){
  const materials=kind==='card'?['card']:['thick','thin'],sheets=[],unfit=[];
  const catalogued=kind==='wood'&&!!globalThis.PrintBatch&&inventory.length>0;
  const stockPlan=catalogued?PrintBatch.planStock(items,inventory,used,gap):null;
  const pieceOut=a=>({key:a.key,id:a.id,name:a.name,w:a.w,h:a.h,x:a.x,y:a.y,rotated:!!a.rotated,shape:a.shape||null,fitNote:a.shape?a.note:null});
  if(stockPlan)for(const g of stockPlan.groups)sheets.push({size:g.stock.size.slice(),axis:g.stock.grain,material:g.stock.material,gap,stock:g.stock,pieces:g.pieces.map(pieceOut)});
  const rest=stockPlan?stockPlan.unassigned:items;
  for(const m of materials){
   const group=packGroup(rest.filter(a=>a.material===m),m,stocks[m],gap);
   // A fresh, unlisted wood rectangle is the minimum footprint needed, not a whole sheet.
   sheets.push(...group.sheets.map(sh=>catalogued?{...sh,stockSize:sh.size.slice(),unlisted:true,size:extent(sh.pieces)}:sh));
   unfit.push(...group.unfit.map(a=>a.key));
  }
  return {gap,sheets,unfit,...(stockPlan?{scrapSignature:stockPlan.signature}:{})};
 }
 function packGroup(items,material,[bw,bh,axis],gap){
  if(!items.length)return {sheets:[],unfit:[]};
  if(!Number.isInteger(bw)||!Number.isInteger(bh)||bw<2||bh<2)return {sheets:[],unfit:items};
  const oriented=items.map(a=>orient(a,material,axis));
  const r=pack(oriented,{width:bw,height:bh,gap,rotate:material==='card',objective:'wood',material});
  const rows=ps=>[...new Set(ps.map(a=>a.y))].sort((a,b)=>a-b);
  return {
   sheets:r.sheets.map(ps=>{const ys=rows(ps);return {size:[bw,bh],axis,material,gap,pieces:ps.map(a=>({key:a.key,id:a.id,name:a.name,w:a.w,h:a.h,x:a.x,y:a.y,r:ys.indexOf(a.y),rotated:!!a.rotated,shape:a.shape||null,fitNote:a.shape?a.note:null}))}}),
   unfit:r.unfit.map(a=>items.find(b=>b.key===a.key))
  };
 }
 return {revision,orient,pack,compact,packGroup,planRemaining,fits,cutRuns,extent,stats};
})();
