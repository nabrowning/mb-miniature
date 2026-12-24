// Millimetre-native roll templates. Layout, SVG and art are physical millimetres;
// the JADENS correction is applied once, only when a PDF is written.
globalThis.PrintBatch=(()=>{
 const width=215.9, pt=72/25.4, minLength=31.75, maxLength=1000;
 // Snapshot of provisional_corrections in the precision-thermal-printing printer
 // profile. The driver's ImageOffsetX stays 0, so this is the only correction.
 // page_x = (physical_x + xShift) / xScale ; page_y = physical_y / yScale.
 const printer=Object.freeze({model:'JADENS PD-A4',profile:'2026-12-22',xShift:-4.5,xScale:1,yScale:1});
 const targets=Object.freeze({
  jadens:{...printer,label:'JADENS PDF',use:'Ready for the JADENS PD-A4: its offset is already applied. Print at 100%, printer offset 0.'},
  plain:{model:'none',profile:null,xShift:0,xScale:1,yScale:1,label:'Other printer PDF',use:'True positions, no printer offset. For other printers or a tool that applies the JADENS offset itself.'}
 });
 const num=n=>+n.toFixed(4), ascii=s=>String(s).normalize('NFKD').replace(/[×]/g,'x').replace(/[–—]/g,'-').replace(/[^\x20-\x7e]/g,'');
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 // Helvetica standard PDF font advances for ASCII 32–126, in thousandths of an em.
 const advances=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
 const textWidth=(s,size)=>[...ascii(s)].reduce((n,c)=>n+(advances[c.charCodeAt(0)-32]??556),0)*size/1000;
 const valid=a=>Number.isInteger(a.w)&&Number.isInteger(a.h)&&Math.min(a.w,a.h)>=2;
 const material=a=>a.material==='card'?'card':(a.t??(a.material==='thick'?3:1.5))+'mm';
 const config=s=>({gap:[0,1,2,3].includes(+s.gap)?+s.gap:1,margin:Math.max(5,Math.min(12,Number.isFinite(+s.margin)?+s.margin:5)),both:!!s.both});
 const pieceSignature=(items,s)=>JSON.stringify([config(s),items.map(a=>[a.key,a.name,a.unit,a.w,a.h,a.material,a.t,a.grain,a.shape,a.count]).sort((a,b)=>a[0].localeCompare(b[0]))]);
 // Photo-catalogued safe rectangles are inset from doubtful edges; outside them is never stock.
 const stockKey=s=>s.id+'@'+s.revision;
 const stockGap=n=>[1,2,3].includes(+n)?+n:1;
 const stockSignature=(inventory,used,gap)=>JSON.stringify([stockGap(gap),inventory.map(s=>[stockKey(s),s.material,s.grain,s.size,s.zones,!!used[stockKey(s)]])]);
 const less=(a,b)=>!b||a.some((v,i)=>v<b[i]&&a.slice(0,i).every((x,j)=>x===b[j]));
 const separated=(a,b,g)=>a.x+a.w+g<=b.x||b.x+b.w+g<=a.x||a.y+a.h+g<=b.y||b.y+b.h+g<=a.y;
 const inside=(a,z)=>a.x>=z[0]&&a.y>=z[1]&&a.x+a.w<=z[0]+z[2]&&a.y+a.h<=z[1]+z[3];
 function stockArea(zones){
  const xs=[...new Set(zones.flatMap(z=>[z[0],z[0]+z[2]]))].sort((a,b)=>a-b);
  let area=0;for(let i=1;i<xs.length;i++){
   const spans=zones.filter(z=>z[0]<=xs[i-1]&&z[0]+z[2]>=xs[i]).map(z=>[z[1],z[1]+z[3]]).sort((a,b)=>a[0]-b[0]);
   let end=-Infinity,h=0;for(const [a,b] of spans){h+=Math.max(0,b-Math.max(a,end));end=Math.max(end,b)}
   area+=(xs[i]-xs[i-1])*h;
  }return area;
 }
 // Compact safe-zone placements, not just shared ruler marks.
 const bounds=ps=>ps.length?[Math.min(...ps.map(a=>a.x)),Math.min(...ps.map(a=>a.y)),Math.max(...ps.map(a=>a.x+a.w)),Math.max(...ps.map(a=>a.y+a.h))]:null;
 const boxArea=b=>b?(b[2]-b[0])*(b[3]-b[1]):0;
 const extend=(b,x,y,w,h)=>b?[Math.min(x,b[0]),Math.min(y,b[1]),Math.max(x+w,b[2]),Math.max(y+h,b[3])]:[x,y,x+w,y+h];
 // Conservative largest undisturbed straight-edge rectangle in any safe zone.
 // Using the occupied bounding box leaves the whole cut group removable.
 function clearStrip(zones,b){
  let best=0;
  for(const [x,y,w,h] of zones){
   if(!b||b[2]<=x||b[0]>=x+w||b[3]<=y||b[1]>=y+h)best=Math.max(best,w*h);
   else best=Math.max(best,Math.max(0,b[0]-x)*h,Math.max(0,x+w-b[2])*h,Math.max(0,b[1]-y)*w,Math.max(0,y+h-b[3])*w);
  }
  return best;
 }
 // Approximate hand-cut effort: separate straight-line runs, combining collinear
 // boundaries across the selected gap. A line at the actual stock edge needs no cut.
 function cutRuns(pieces,stock,gap){
  const lines=new Map(),add=(axis,line,lo,hi)=>{
   if(line===0||line===stock.size[axis==='x'?0:1])return;
   const key=axis+':'+line;if(!lines.has(key))lines.set(key,[]);lines.get(key).push([lo,hi]);
  };
  for(const a of pieces){add('x',a.x,a.y,a.y+a.h);add('x',a.x+a.w,a.y,a.y+a.h);add('y',a.y,a.x,a.x+a.w);add('y',a.y+a.h,a.x,a.x+a.w)}
  let runs=0;
  for(const spans of lines.values()){let end=-Infinity;for(const [lo,hi] of spans.sort((a,b)=>a[0]-b[0])){if(lo>end+gap)runs++;end=Math.max(end,hi)}}
  return runs;
 }
 function stockScore(groups,unassigned,gap){
  let area=0,footprint=0,offcut=0,runs=0;
  for(const g of groups){const box=bounds(g.pieces);area+=g.stock.area;footprint+=boxArea(box);offcut+=clearStrip(g.stock.zones,box);runs+=cutRuns(g.pieces,g.stock,gap)}
  // Fit is a hard priority. Then balance smaller stock, compact placement,
  // handling (500 mm² per scrap) and effort (20 mm² per straight run).
  return [unassigned.length,unassigned.reduce((n,a)=>n+a.w*a.h,0),area+500*groups.length+footprint+20*runs,area,groups.length,footprint,-offcut,runs];
 }
 // The cache is derived geometry only, never a physical-progress or saved-layout record.
 const stockCacheKey='mb-miniature-stock-layout-cache-v1',stockCacheLimit=16,stockCacheChars=500000,searchRevision=2;
 let memoryStockCache=[];
 function readStockCache(){
  try{const raw=globalThis.localStorage?.getItem(stockCacheKey);if(raw){const data=JSON.parse(raw);if(Array.isArray(data))memoryStockCache=data.slice(0,stockCacheLimit)}}catch{}
  return memoryStockCache;
 }
 function cacheStock(key,plan){
  const entry={key,groups:plan.groups.map(g=>({stock:stockKey(g.stock),pieces:g.pieces.map(({token,x,y,w,h,rotated})=>({token,x,y,w,h,rotated}))})),unassigned:plan.unassigned.map(a=>a.token),search:plan.search?{...plan.search}:null};
  memoryStockCache=[entry,...readStockCache().filter(v=>v?.key!==key)].slice(0,stockCacheLimit);
  let encoded=JSON.stringify(memoryStockCache);
  while(encoded.length>stockCacheChars&&memoryStockCache.length>1){memoryStockCache.pop();encoded=JSON.stringify(memoryStockCache)}
  try{if(encoded.length<=stockCacheChars)globalThis.localStorage?.setItem(stockCacheKey,encoded)}catch{}
 }
 function cachedStock(key,wood,active,gap){
  const entry=readStockCache().find(v=>v?.key===key);
  if(!entry||!Array.isArray(entry.groups)||!Array.isArray(entry.unassigned))return null;
  const byToken=new Map(wood.map(a=>[a.token,a])),seen=new Set(),groups=[],stocks=new Set();
  for(const g of entry.groups){
   if(!g||!Array.isArray(g.pieces)||!g.pieces.length||stocks.has(g.stock))return null;
   const s=active.find(v=>stockKey(v)===g.stock);if(!s)return null;stocks.add(g.stock);
   const pieces=[];
   for(const q of g.pieces){
    const a=byToken.get(q?.token);if(!a||seen.has(q.token)||a.material!==s.material||!['x','y'].includes(a.grain))return null;
    const rotated=a.grain!==s.grain,w=rotated?a.h:a.w,h=rotated?a.w:a.h;
    if(q.w!==w||q.h!==h||q.rotated!==rotated||![q.x,q.y].every(Number.isInteger)||!s.zones.some(z=>inside(q,z))||pieces.some(b=>!separated(q,b,gap)))return null;
    seen.add(q.token);pieces.push({...a,x:q.x,y:q.y,w,h,rotated,originalW:a.w,originalH:a.h});
   }
   groups.push({stock:s,pieces});
  }
  const unassigned=[];
  for(const token of entry.unassigned){const a=byToken.get(token);if(!a||seen.has(token))return null;seen.add(token);unassigned.push(a)}
  if(seen.size!==wood.length)return null;
  return {groups,unassigned,score:stockScore(groups,unassigned,gap),search:entry.search};
 }
 // Count candidate evaluations rather than using wall-clock time, so the same
 // input gets the same result across machines. The quick pass always accounts
 // for every piece; an interrupted deeper pass never replaces an incumbent.
 const workBudget=limit=>({limit,used:0,take(){if(this.used>=this.limit)return false;this.used++;return true}});
 function greedyStock(wood,active,gap,order,mode,budget,quick=false){
  const groups=active.map(s=>({stock:s,pieces:[]})),unassigned=[];
  for(const a of [...wood].sort(order)){
   let choice;
   for(const group of groups){
    const {stock:s,pieces:ps}=group;
    if(a.material!==s.material||!['x','y'].includes(a.grain))continue;
    const rotated=a.grain!==s.grain,w=rotated?a.h:a.w,h=rotated?a.w:a.h;
    const zones=s.zones.filter(z=>w<=z[2]&&h<=z[3]);if(!zones.length)continue;
    const previous=bounds(ps),previousArea=boxArea(previous);
    const corners=zones.flatMap(z=>[[z[0],z[1]],[z[0]+z[2]-w,z[1]],[z[0],z[1]+z[3]-h],[z[0]+z[2]-w,z[1]+z[3]-h]]);
    // Linear number of contact candidates in the guaranteed-complete quick pass.
    // Full passes also try mixed x/y edge combinations.
    const contacts=wood.length>200&&ps.length>40?[...ps.slice(0,12),...ps.filter((_,i)=>i%Math.ceil(ps.length/12)===0),...ps.slice(-16)]:ps;
    const quickPoints=()=>[...corners,...contacts.flatMap(b=>{
     const xs=[b.x,b.x+b.w-w,b.x+b.w+gap,b.x-w-gap],ys=[b.y,b.y+b.h-h,b.y+b.h+gap,b.y-h-gap];
     return [...xs.slice(2).flatMap(x=>ys.slice(0,2).map(y=>[x,y])),...ys.slice(2).flatMap(y=>xs.slice(0,2).map(x=>[x,y])),
      ...zones.flatMap(z=>[[xs[2],z[1]],[xs[3],z[1]],[z[0],ys[2]],[z[0],ys[3]]])];
    })];
    function* allPoints(){
     const xs=[...new Set([...zones.flatMap(z=>[z[0],z[0]+z[2]-w]),...ps.flatMap(b=>[b.x,b.x+b.w-w,b.x+b.w+gap,b.x-w-gap])])];
     const ys=[...new Set([...zones.flatMap(z=>[z[1],z[1]+z[3]-h]),...ps.flatMap(b=>[b.y,b.y+b.h-h,b.y+b.h+gap,b.y-h-gap])])];
     for(const x of xs)for(const y of ys)yield [x,y];
    }
    for(const [x,y] of quick?quickPoints():allPoints()){
     if(budget&&!budget.take())return null;
     const q={...a,x,y,w,h,rotated,originalW:a.w,originalH:a.h};
     if(!zones.some(z=>inside(q,z))||ps.some(b=>!separated(q,b,gap)))continue;
     const shared=ps.reduce((n,b)=>n+Number(x===b.x||x+w===b.x+b.w)+Number(y===b.y||y+h===b.y+b.h),0);
     const box=extend(previous,x,y,w,h),footprint=boxArea(box),clear=clearStrip(s.zones,box),prefix=[ps.length?0:1,ps.length?0:s.area];
     const score=mode==='aligned'?[...prefix,-shared,footprint,y,x]:mode==='offcut'?[...prefix,-clear,footprint-previousArea,-shared,y,x]:[...prefix,footprint-previousArea,-clear,-shared,footprint,y,x];
     if(!choice||less(score,choice.score))choice={group,q,score};
    }
   }
   if(choice)choice.group.pieces.push(choice.q);else unassigned.push(a);
  }
  const usedGroups=groups.filter(g=>g.pieces.length);
  return {groups:usedGroups,unassigned,score:stockScore(usedGroups,unassigned,gap)};
 }
 // Enumerate all binary straight-cut partitions for at most four pieces,
 // with both cut axes and aligned start/end edges. A subset can occupy one
 // safe rectangle on a scrap; a DP then compares every feasible division of
 // the small selection among stock pieces. This is exact over this finite
 // straight-cut model if the budget completes, not arbitrary 2D nesting.
 function smallStraightStock(wood,active,gap,budget){
  const n=wood.length;if(!n||n>4)return null;
  const full=(1<<n)-1,memo=new Map();
  const eligible=(s,mask)=>wood.every((a,i)=>!(mask&(1<<i))||a.material===s.material&&['x','y'].includes(a.grain));
  function layouts(mask,axis){
   const key=axis+':'+mask;if(memo.has(key))return memo.get(key);
   const unique=new Map();
   function add(w,h,pieces){
    if(!budget.take())return;
    // Prune any rectangle that cannot fit an eligible safe zone; it cannot
    // become smaller when joined with another non-overlapping rectangle.
    if(!active.some(s=>s.grain===axis&&eligible(s,mask)&&s.zones.some(z=>w<=z[2]&&h<=z[3])))return;
    const id=pieces.slice().sort((a,b)=>a.token.localeCompare(b.token)).map(a=>a.token+':'+a.x+':'+a.y).join('|');
    if(!unique.has(id))unique.set(id,{w,h,pieces});
   }
   if((mask&(mask-1))===0){
    const a=wood[Math.log2(mask)],rotated=a.grain!==axis,w=rotated?a.h:a.w,h=rotated?a.w:a.h;
    add(w,h,[{...a,x:0,y:0,w,h,rotated,originalW:a.w,originalH:a.h}]);
   }else for(let m=(mask-1)&mask;m;m=(m-1)&mask){
    if(budget.used>=budget.limit)break;
    const left=layouts(m,axis),right=layouts(mask^m,axis);
    outer:for(const a of left)for(const b of right)for(const dir of ['x','y'])for(const end of [false,true]){
     if(budget.used>=budget.limit)break outer;
     const w=dir==='x'?a.w+b.w+gap:Math.max(a.w,b.w),h=dir==='y'?a.h+b.h+gap:Math.max(a.h,b.h);
     const ax=dir==='y'&&end?w-a.w:0,ay=dir==='x'&&end?h-a.h:0,bx=dir==='x'?a.w+gap:end?w-b.w:0,by=dir==='y'?a.h+gap:end?h-b.h:0;
     add(w,h,[...a.pieces.map(q=>({...q,x:q.x+ax,y:q.y+ay})),...b.pieces.map(q=>({...q,x:q.x+bx,y:q.y+by}))]);
    }
   }
   const result=[...unique.values()];memo.set(key,result);return result;
  }
  let states=new Map([[0,{groups:[],score:stockScore([],[],gap)}]]);
  for(const s of active){
   const choices=[];
   for(let mask=1;mask<=full;mask++){
    if(!eligible(s,mask))continue;
    let best=null;
    for(const layout of layouts(mask,s.grain)){
     for(const z of s.zones){
      if(layout.w>z[2]||layout.h>z[3])continue;
      // All four corners of a feasible safe rectangle preserve an edge datum.
      for(const [x,y] of [[z[0],z[1]],[z[0]+z[2]-layout.w,z[1]],[z[0],z[1]+z[3]-layout.h],[z[0]+z[2]-layout.w,z[1]+z[3]-layout.h]]){
       if(!budget.take())return null;
       const g={stock:s,pieces:layout.pieces.map(a=>({...a,x:a.x+x,y:a.y+y}))},score=stockScore([g],[],gap);
       if(!best||less(score,best.score))best={mask,g,score};
      }
     }
    }
    if(best)choices.push(best);
   }
   if(budget.used>=budget.limit)return null;
   const next=new Map(states);
   for(const [assigned,prev] of states)for(const choice of choices){
    if(assigned&choice.mask)continue;
    if(!budget.take())return null;
    const mask=assigned|choice.mask,groups=[...prev.groups,choice.g],score=stockScore(groups,[],gap);
    if(!next.has(mask)||less(score,next.get(mask).score))next.set(mask,{groups,score});
   }
   states=next;
  }
  let best=null;
  for(const [mask,state] of states){
   const unassigned=wood.filter((a,i)=>!(mask&(1<<i))),score=stockScore(state.groups,unassigned,gap);
   if(!best||less(score,best.score))best={groups:state.groups,unassigned,score};
  }
  return best;
 }
 function needsRefinement(plan,active,gap){
  // Extra work only for substantial spread, or when the fast plan missed a
  // part that individually fits some available matching scrap.
  if(plan.unassigned.some(a=>active.some(s=>s.material===a.material&&['x','y'].includes(a.grain)&&s.zones.some(z=>(s.grain===a.grain?a.w:a.h)<=z[2]&&(s.grain===a.grain?a.h:a.w)<=z[3]))))return true;
  // Two similarly sized scraps of the same material might consolidate without
  // consuming a much larger blank; try a few more orders in that case too.
  if(plan.groups.some(g=>plan.groups.some(h=>g!==h&&g.stock.material===h.stock.material&&Math.max(g.stock.area,h.stock.area)>=g.pieces.concat(h.pieces).reduce((n,a)=>n+a.w*a.h,0))))return true;
  return plan.groups.some(g=>{
   const pieceArea=g.pieces.reduce((n,a)=>n+a.w*a.h,0),empty=boxArea(bounds(g.pieces))-pieceArea;
   return g.pieces.length>1&&empty>Math.max(100,pieceArea*.20,gap*gap*g.pieces.length);
  });
 }
 function planStock(items,inventory,used={},gap=1){
  gap=stockGap(gap);
  const instances=items.flatMap(a=>Array.from({length:Math.max(1,Math.min(20,Math.floor(a.count||1)))},(_,i)=>({...a,copy:i+1,token:a.key+'#'+(i+1)})));
  const wood=instances.filter(a=>a.material!=='card').sort((a,b)=>a.token.localeCompare(b.token)),cards=instances.filter(a=>a.material==='card');
  if(instances.length>600)throw Error('Too many pieces. Split into smaller batches.');
  if(instances.some(a=>!valid(a)))throw Error('One or more pieces need whole-mm dimensions.');
  const active=inventory.filter(s=>!used[stockKey(s)]&&['x','y'].includes(s.grain)).map(s=>({...s,area:stockArea(s.zones)}));
  const signature=stockSignature(inventory,used,gap),key=JSON.stringify([signature,wood.map(a=>[a.token,a.w,a.h,a.material,a.grain])]);
  const cached=cachedStock(key,wood,active,gap);
  if(cached?.search?.revision===searchRevision&&cached.search.done){cacheStock(key,cached);return {...cached,cards,gap,signature,cacheHit:true}}
  // Older valid cached results remain incumbents after a scoring/search upgrade.
  // Only a strictly better score may replace their physical placement.
  let best=cached;
  const consider=plan=>{if(plan&&(!best||less(plan.score,best.score)))best=plan};
  const big=(a,b)=>Math.max(b.w,b.h)-Math.max(a.w,a.h)||b.w*b.h-a.w*a.h,area=(a,b)=>b.w*b.h-a.w*a.h,short=(a,b)=>Math.min(b.w,b.h)-Math.min(a.w,a.h);
  const small=wood.length<=4,medium=wood.length<=24,huge=wood.length>200;
  // Quick complete accounting plus six bounded contact-point packing strategies.
  consider(greedyStock(wood,active,gap,big,'compact',null,true));
  const base=workBudget(small?18000:medium?75000:Math.min(300000,Math.max(100000,wood.length*3000)));
  let passes=0,quickPasses=1,extraPasses=0,straightComplete=false,extra=workBudget(0);
  if(!small&&!medium)for(const mode of ['compact','aligned'])for(const order of [big,area,short]){
   if(mode==='compact'&&order===big||huge&&mode==='aligned'&&order!==big)continue;consider(greedyStock(wood,active,gap,order,mode,null,true));quickPasses++;
  }
  for(const mode of ['compact','aligned'])for(const order of [big,area,short]){
   if(base.used>=base.limit)break;
   const plan=greedyStock(wood,active,gap,order,mode,base);if(plan){consider(plan);passes++}
  }
  if(small&&wood.length){
   extra=workBudget(110000);
   const plan=smallStraightStock(wood,active,gap,extra);if(plan){consider(plan);straightComplete=true;extraPasses++}
  }else if(needsRefinement(best,active,gap)){
   extra=workBudget(medium?50000:Math.min(150000,Math.max(35000,wood.length*1000)));
   // Explore strip-width, reverse and offcut-first orders only for messy results.
   const across=(a,b)=>b.h-a.h||b.w-a.w,along=(a,b)=>b.w-a.w||b.h-a.h;
   for(const [order,mode] of [[across,'compact'],[along,'compact'],[short,'offcut'],[big,'offcut'],[(a,b)=>-area(a,b),'compact'],[across,'aligned']]){
    if(!medium&&(!huge||quickPasses<6)){consider(greedyStock(wood,active,gap,order,mode,null,true));quickPasses++;}
    if(extra.used<extra.limit){const plan=greedyStock(wood,active,gap,order,mode,extra);if(plan){consider(plan);extraPasses++}}
   }
  }
  // This means the adaptive budget was used, not that global optimality was proved.
  const search={revision:searchRevision,done:true,mode:small?'small-straight':medium?'medium':'large',passes,quickPasses,extraPasses,straightComplete,retainedIncumbent:!!cached&&best===cached,candidates:base.used+extra.used,budget:base.limit+extra.limit};
  best={...best,search};
  cacheStock(key,best);
  return {...best,cards,gap,signature,cacheHit:false};
 }
 // The one reflection for paired templates: a front x is W-x-w on the back.
 // Pieces and alignment dots (w=0) both go through it, so they cannot disagree.
 const mirrorX=(W,x,w=0)=>num(W-x-w);
 // Where a stock group sits on its wood, and whether its template turns 90 deg to fit the roll.
 function groupFrame(g,avail){
  const minX=Math.min(...g.pieces.map(a=>a.x)),minY=Math.min(...g.pieces.map(a=>a.y));
  const W=Math.max(...g.pieces.map(a=>a.x+a.w))-minX,H=Math.max(...g.pieces.map(a=>a.y+a.h))-minY;
  return {minX,minY,W,H,rotate:W>avail&&H<=avail};
 }
 // Alignment dots for Front + mirrored back: drill through the front template's
 // dots, flip the wood, line the back template's dots up with the holes.
 // Worked out from the sheet at draw time, so saved layouts are never changed.
 const dotR=1,dotClear=4,dotEdge=4,dotCache=new WeakMap();
// Closer to the pieces: every end of a long piece (the middle of a short one) gets a dot of its own within dotNear mm when a free spot
// within dotReach mm exists, dots stay dotApart mm apart, at most dotMax per wood group. New wood gets thin dot lanes (see openDotLanes).
const dotLong=60,dotNear=22,dotReach=40,dotApart=6,dotMax=16;
 function spreadDots(pts){
  if(pts.length<2)return [];
  // Opposite corners: the farthest pair among the extremes in 16 directions.
  const ext=[...new Set(Array.from({length:16},(_,i)=>{
   const c=Math.cos(i*Math.PI/8),s=Math.sin(i*Math.PI/8);
   return pts.reduce((b,p)=>p[0]*c+p[1]*s>b[0]*c+b[1]*s+1e-9?p:b,pts[0]);
  }))];
  let a,b,d=-1;
  for(const p of ext)for(const q of ext){const k=Math.hypot(p[0]-q[0],p[1]-q[1]);if(k>d){d=k;a=p;b=q}}
  if(d<10)return [];
  // A third dot well off the line between them, so the pattern only matches one way round.
  let c=null,best=6;
  for(const p of pts){const h=Math.abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/d;if(h>=best){best=h;c=p}}
  return c?[a,b,c]:[a,b];
 }
 function alignmentDots(sheet){
  if(dotCache.has(sheet))return dotCache.get(sheet);
  const out={dots:[],misses:[]};
  dotCache.set(sheet,out);
  if(!sheet.options?.both||!sheet.headers)return out;
  const {margin}=sheet.options,avail=width-2*margin,woodGap=sheet.stockPlan?.gap??sheet.options.gap,r=dotR+.5;
  // Each piece belongs to the nearest template block header above it.
  const members=new Map(sheet.headers.map(h=>[h,[]]));
  for(const a of sheet.pieces){
   let owner=null;
   for(const h of sheet.headers)if(a.x>=h.x-h.w/2-1e-6&&a.x+a.w<=h.x+h.w/2+1e-6&&a.y>=h.y&&(!owner||h.y>owner.y))owner=h;
   if(owner)members.get(owner).push(a);
  }
  // Paper a dot may use: the roll's printable width, no extra length, no header,
  // and reachable from its own template without the trimmed paper (own block
  // plus dot) covering any other block.
  const contentEnd=Math.max(...sheet.pieces.map(a=>a.y+a.h));
  const area=h=>({x:h.x-h.w/2,y:h.y-1.8,X:h.x+h.w/2,Y:Math.max(h.y+(h.datum?3.4:1.8),...members.get(h).map(a=>a.y+a.h))});
  const overlap=(a,b)=>a.x<b.X&&b.x<a.X&&a.y<b.Y&&b.y<a.Y;
  const onPaper=(own,x,y)=>{
   if(x<margin+r||x>width-margin-r||y<2+r||y>contentEnd-r)return false;
   const o=area(own),dot={x:x-r,y:y-r,X:x+r,Y:y+r},trim={x:Math.min(o.x,dot.x),y:Math.min(o.y,dot.y),X:Math.max(o.X,dot.X),Y:Math.max(o.Y,dot.Y)};
   return !overlap(dot,{...o,Y:own.y+(own.datum?3.4:1.8)})&&sheet.headers.every(h=>h===own||!overlap(trim,area(h)));
  };
  // Trimming a template together with all its dots must still stay clear of every other template's paper.
  const trimFits=(own,set)=>{const o=area(own),t=set.reduce((m,[x,y])=>({x:Math.min(m.x,x-r),y:Math.min(m.y,y-r),X:Math.max(m.X,x+r),Y:Math.max(m.Y,y+r)}),o);return sheet.headers.every(h=>h===own||!overlap(t,area(h)))};
  // Distance from a dot centre to the nearest piece edge, over every piece on the paper.
  const clear=(x,y,min)=>sheet.pieces.every(a=>Math.hypot(Math.max(a.x-x,0,x-a.x-a.w),Math.max(a.y-y,0,y-a.y-a.h))>=min-1e-9);
  const paired=sheet.headers.filter(h=>h.datum&&members.get(h).length);
  for(const h of paired.filter(h=>h.face==='F')){
   const parts=members.get(h),label=parts[0].stockLabel,name=h.label.split(' | ')[0];
   const back=paired.find(b=>b.face==='B'&&members.get(b)[0].stockLabel===label);
   if(!back)continue;
   const [x0,y0,W]=h.datum,[bx,by]=back.datum,H=Math.max(...parts.map(a=>a.y+a.h))-y0,e=dotR+dotEdge;
   const g=sheet.stockPlan?.groups.find(g=>g.stock.id===label);
   let onWood,box;
   if(g){
    // Scrap: inside a catalogued safe zone, back from its edge. u/v map to the scrap exactly as pack() placed the pieces.
    const f=groupFrame(g,avail),[bw,bh]=g.stock.size,zones=g.stock.zones?.length?g.stock.zones:[[0,0,bw,bh]];
    const toStock=(u,v)=>f.rotate?[v+f.minX,f.H-u+f.minY]:[u+f.minX,v+f.minY];
    onWood=(u,v)=>{const [sx,sy]=toStock(u,v);return zones.some(([zx,zy,zw,zh])=>sx-zx>=e&&zx+zw-sx>=e&&sy-zy>=e&&zy+zh-sy>=e)};
    box=f.rotate?[f.H+f.minY-bh,f.H+f.minY,-f.minX,bw-f.minX]:[-f.minX,bw-f.minX,-f.minY,bh-f.minY];
   }else{onWood=(u,v)=>u>=e&&W-u>=e&&v>=e&&H-v>=e;box=[0,W,0,H]} // New stock: only the template's own area is known wood.
   const tight=dotR+Math.max(1,woodGap)+.5;
   const pointsAt=min=>{
    const pts=[];
    for(let u=Math.ceil(box[0]);u<=box[1];u++)for(let v=Math.ceil(box[2]);v<=box[3];v++){
     const fx=x0+u,fy=y0+v,bxx=bx+mirrorX(W,u),byy=by+v;
     if(onWood(u,v)&&onPaper(h,fx,fy)&&onPaper(back,bxx,byy)&&clear(fx,fy,min)&&clear(bxx,byy,min))pts.push([u,v]);
    }
    return pts;
   };
   let picked=[];
   // First choice keeps 4 mm of wood around the dot; otherwise a gap clear of every piece and its cut gap.
   for(const min of [dotR+dotClear,tight]){picked=spreadDots(pointsAt(min));if(picked.length)break}
   if(!picked.length){out.misses.push(name);continue}
   const cands=pointsAt(tight);
   const baseN=picked.length;
   // The three spread dots keep the whole group lined up; the extra ones sit next to the pieces, longest first.
   const fits=set=>trimFits(h,set.map(([u,v])=>[x0+u,y0+v]))&&trimFits(back,set.map(([u,v])=>[bx+mirrorX(W,u),by+v]));
   for(const a of [...parts].sort((p,q)=>Math.max(q.w,q.h)-Math.max(p.w,p.h))){
    const ends=Math.max(a.w,a.h)<dotLong?[[a.x+a.w/2,a.y+a.h/2]]:a.w>=a.h?[[a.x,a.y+a.h/2],[a.x+a.w,a.y+a.h/2]]:[[a.x+a.w/2,a.y],[a.x+a.w/2,a.y+a.h]];
    for(const [ex,ey] of ends){
     const d=c=>Math.hypot(x0+c[0]-ex,y0+c[1]-ey);
     if(picked.length>=dotMax||picked.some(c=>d(c)<=dotNear))continue;
     const best=cands.filter(c=>d(c)<=dotReach&&picked.every(q=>Math.hypot(q[0]-c[0],q[1]-c[1])>=dotApart)).sort((c1,c2)=>d(c1)-d(c2)).find(c=>fits([...picked,c]));
     if(best)picked.push(best);
    }
   }
   picked.forEach(([u,v],i)=>out.dots.push({x:num(x0+u),y:num(y0+v),face:'F',block:name,base:i<baseN},{x:num(bx+mirrorX(W,u)),y:num(by+v),face:'B',block:name,base:i<baseN}));
  }
  return out;
 }
// New wood only: a thin free lane after every second row that holds long pieces, so each long piece has a dot spot right beside its ends.
// Pieces below a lane move down by its height; nothing overlaps, and the back template is the mirror of this front.
function openDotLanes(parts,lane){
 const long=parts.filter(a=>Math.max(a.w,a.h)>=dotLong),rows=[...new Set(long.map(a=>a.y))].sort((p,q)=>p-q),cuts=[];
 for(let i=1;i<rows.length-1;i+=2)cuts.push(Math.max(...long.filter(a=>a.y===rows[i]).map(a=>a.y+a.h)));
 return cuts.length?parts.map(a=>({...a,y:num(a.y+lane*cuts.filter(c=>a.y>=c-1e-6).length)})):parts;
}
 function pack(items,settings,stockPlan=null){
  const options=config(settings),{gap,margin,both}=options,avail=width-2*margin;
  if(!items.length)throw Error('Choose at least one piece.');
  const templates=[];
  for(const a of items){
   if(!valid(a)||Math.min(a.w,a.h)>avail)throw Error(a.key+' cannot fit this roll or needs a measured size.');
   const count=Math.max(1,Math.min(20,Math.floor(a.count||1)));
   for(let i=1;i<=count;i++){
    const tag=(a.id&&a.id.length>1?a.id:a.key)+(count>1?' #'+i:'');
    const pair=templates.length+1;
    for(const face of both&&a.material!=='card'?['F','B']:[''])templates.push({...a,tag,pair,face,copy:i,token:a.key+'#'+i,serial:templates.length+1});
   }
  }
  if(templates.length>600)throw Error('Too many templates for one batch. Split into smaller batches.');
  let pieces,headers=[];
  if(stockPlan){
   const assigned=new Map(stockPlan.groups.flatMap(g=>g.pieces.map(a=>[a.token,{stock:g.stock,a}])));
   const blocks=[];
   // Pack each front once, then reflect the whole occupied rectangle left/right.
   // Both sides have the same dimensions, rotations, grain axes and top-edge datum.
   const addBlock=(label,front,paired)=>{
    const W=Math.max(...front.map(a=>a.x+a.w)),H=Math.max(...front.map(a=>a.y+a.h));
    const blockW=Math.max(paired?54:36,W);
    const add=(face,parts)=>blocks.push({label:label+(face==='F'?' | FRONT':face==='B'?' | BACK':''),w:blockW,h:H+5,parts,fixedOrientation:true,...(paired?{datumWidth:W,face}:{})});
    add(paired?'F':'',front);
    if(paired){
     const back=front.map(a=>{
      const b=templates.find(t=>t.token===a.token&&t.face==='B');
      return {...a,face:'B',serial:b.serial,x:mirrorX(W,a.x,a.w),mirrorInPaper:true};
     });
     add('B',back);
    }
   };
   for(const g of stockPlan.groups){
    const {minX,minY,W,H,rotate}=groupFrame(g,avail);
    if(Math.min(W,H)>avail)throw Error('Scrap '+g.stock.id+' group exceeds roll width; split the batch.');
    const members=templates.filter(a=>a.face===(both?'F':'')&&assigned.get(a.token)?.stock.id===g.stock.id);
    if(!members.length)continue;
    const parts=members.map(a=>{
     const q=assigned.get(a.token).a, x=q.x-minX,y=q.y-minY;
     return {...a,stockLabel:g.stock.id,tag:a.tag+' ['+g.stock.id+']',
      x:rotate?H-y-q.h:x,y:rotate?x:y,w:rotate?q.h:q.w,h:rotate?q.w:q.h,
      originalW:a.w,originalH:a.h,rotated:rotate?!q.rotated:q.rotated};
    });
    addBlock('Scrap '+g.stock.id+' | '+g.stock.material,parts,both);
   }
   // Unmatched stock is clearly labelled. Cards are never put on balsa.
   for(const m of ['thick','thin','card']){
    const members=templates.filter(a=>a.material===m&&a.face!=='B'&&!assigned.has(a.token));
    if(!members.length)continue;
    const label=m==='card'?'Cardstock':'New / unlisted '+m+' stock';
    const lane=Math.ceil(2*(dotR+Math.max(1,stockPlan.gap??gap)+.5)),packed0=placePaper(members,avail,gap).map(a=>({...a,stockLabel:m==='card'?'CARD':'NEW '+m.toUpperCase(),tag:a.tag+(m==='card'?' [CARD]':' [NEW]')})),packed=both&&m!=='card'?openDotLanes(packed0,lane):packed0;
    addBlock(label,packed,both&&m!=='card');
   }
   // A whole scrap's template block keeps its relative wood positions; blocks nest independently on the roll.
   const arranged=placePaper(blocks,avail,Math.max(2,gap));
   pieces=arranged.flatMap(b=>b.parts.map(a=>({...a,x:num(a.x+b.x+margin),y:num(a.y+b.y+7)})));
   headers=arranged.map(b=>({x:b.x+margin+b.w/2,y:b.y+4,w:b.w,label:b.label,...(b.datumWidth?{datum:[b.x+margin,b.y+7,b.datumWidth],face:b.face}:{})}));
  }else pieces=placePaper(templates,avail,gap).map(a=>({...a,x:num(a.x+margin),y:num(a.y+2)}));
  const sheet={width,options,pieces,signature:pieceSignature(items,settings),...(stockPlan?{stockPlan,headers}:{}),...(both&&stockPlan?{mirrorVersion:1}:{})};
  const drawing=art(sheet);
  sheet.length=Math.max(minLength,num(drawing.end+2));
  if(sheet.length>maxLength)throw Error('This batch needs '+Math.ceil(sheet.length)+' mm. Split it into smaller batches (limit '+maxLength+' mm).');
  return sheet;
 }
 function placePaper(templates,avail,gap){
  // Bottom-left candidates with both rotations; choose shortest of several deterministic orders.
  let best=null;
  for(const sort of [
   (a,b)=>Math.max(b.w,b.h)-Math.max(a.w,a.h),
   (a,b)=>b.w*b.h-a.w*a.h,
   (a,b)=>Math.min(b.w,b.h)-Math.min(a.w,a.h),
   (a,b)=>b.h-a.h,
   (a,b)=>b.w-a.w
  ]){
   const placed=[];let bottom=0;
   for(const a of [...templates].sort(sort)){
    let choice=null;
    for(const rotated of a.fixedOrientation||a.w===a.h?[false]:[false,true]){
     const w=rotated?a.h:a.w,h=rotated?a.w:a.h;
     if(w>avail+1e-7)continue;
     const xs=[0,avail-w,...placed.flatMap(r=>[r.x+r.w+gap,r.x-w-gap])].filter(x=>x>=-1e-7&&x+w<=avail+1e-7);
     for(const x0 of new Set(xs.map(num))){
      const x=Math.max(0,x0);
      // Find first gap between the explicitly intersecting horizontal intervals.
      const cross=placed.filter(r=>x<r.x+r.w+gap-1e-6&&x+w+gap>r.x+1e-6).sort((a,b)=>a.y-b.y);
      let y=0;for(const r of cross){if(y+h+gap<=r.y+1e-6)break;y=Math.max(y,r.y+r.h+gap)}
      const score=[Math.max(bottom,y+h),y,x,rotated?1:0];
      if(!choice||score.some((v,i)=>v<choice.score[i]-1e-6&&score.slice(0,i).every((u,j)=>Math.abs(u-choice.score[j])<1e-6)))choice={...a,x,y,w,h,originalW:a.w,originalH:a.h,rotated,score};
     }
    }
    if(!choice)throw Error('Cannot fit '+a.key);
    delete choice.score;placed.push(choice);bottom=Math.max(bottom,choice.y+choice.h);
   }
   if(!best||bottom<best.bottom)best={placed,bottom};
  }
  return best.placed;

 }
 // Exact saved wood coordinates; crop only unused trailing space, never rearrange.
 function fixedSheet(items,stock,settings={}){
  const options=config({...settings,gap:stock.gap,both:false}),{margin}=options,avail=width-2*margin;
  if(!items.length)throw Error('No remaining pieces to print.');
  const [bw,bh]=stock.size;
  if(!items.every(a=>valid(a)&&[a.x,a.y].every(Number.isInteger)&&a.x>=0&&a.y>=0&&a.x+a.w<=bw&&a.y+a.h<=bh))throw Error('Saved marks do not fit the recorded stock.');
  if(items.some((a,i)=>items.slice(i+1).some(b=>!separated(a,b,options.gap))))throw Error('Saved marks overlap or do not preserve the saved gap.');
  const W=Math.max(...items.map(a=>a.x+a.w)),H=Math.max(...items.map(a=>a.y+a.h));
  if(Math.min(W,H)>avail)throw Error('This exact layout is wider than the roll. Add its pieces to Print planner to optimize separate templates.');
  // Choose shortest feed length while keeping the original orientation if tied.
  const turn=H<=avail&&(W>avail||W<H);
  const pieces=items.map((a,i)=>({...a,tag:a.id||a.key,pair:i+1,serial:i+1,face:'',
   originalW:a.rotated?a.h:a.w,originalH:a.rotated?a.w:a.h,
   x:num(margin+(turn?H-a.y-a.h:a.x)),y:num(10+(turn?a.x:a.y)),
   w:turn?a.h:a.w,h:turn?a.w:a.h,rotated:turn?!a.rotated:!!a.rotated}));
  const sheet={width,options,pieces,fixed:{label:stock.label,turn,origin:[margin+(turn?H:0),10],footprint:[W,H],axis:stock.axis}};
  sheet.length=Math.max(minLength,num(art(sheet).end+2));
  if(sheet.length>maxLength)throw Error('This exact layout exceeds the roll length. Add pieces to Print planner instead.');
  return sheet;
 }
 // A label block is constrained to its interior region, with measured Helvetica
 // advances shared by PDF and SVG. Try both orientations and several line breaks.
 function wrapText(value,limit,size){
  const rows=[];let row='';
  for(const word of ascii(value).trim().split(/\s+/).filter(Boolean)){
   if(textWidth(word,size)>limit+1e-6)return null;
   if(row&&textWidth(row+' '+word,size)>limit+1e-6){rows.push(row);row=word}
   else row+=(row?' ':'')+word;
  }
  if(row)rows.push(row);
  return rows;
 }
 function fitLabel(fields,region,min=.8,max=2.5){
  const variants=[fields.filter(Boolean),[fields.slice(0,2).filter(Boolean).join(' '),...fields.slice(2)].filter(Boolean),[fields.filter(Boolean).join(' ')]];
  const order=region.h>region.w?[true,false]:[false,true];
  let best=null;
  for(let n=Math.round(max*10);n>=Math.round(min*10);n--){
   const size=n/10;
   for(const vertical of order){
    const long=vertical?region.h:region.w,short=vertical?region.w:region.h;
    for(const fields of variants){
     let rows=[],ok=true;
     for(const f of fields){const r=wrapText(f,long,size);if(!r){ok=false;break}rows.push(...r)}
     if(!ok||!rows.length||size*(1+(rows.length-1)*1.13)>short+1e-6)continue;
     const choice={rows,size,vertical,region};
     if(!best||rows.length<best.rows.length)best=choice;
    }
   }
   if(best)return best;
  }
  return null;
 }
 function insetRegion(r,pad){return {x:r.x+pad,y:r.y+pad,w:Math.max(.05,r.w-pad*2),h:Math.max(.05,r.h-pad*2)}}
 function subtractSpace(free,block){
  const out=[];
  for(const r of free){
   const x=Math.max(r.x,block.x),y=Math.max(r.y,block.y),X=Math.min(r.x+r.w,block.x+block.w),Y=Math.min(r.y+r.h,block.y+block.h);
   if(X<=x||Y<=y){out.push(r);continue}
   for(const q of [{x:r.x,y:r.y,w:r.w,h:y-r.y},{x:r.x,y:Y,w:r.w,h:r.y+r.h-Y},{x:r.x,y,w:x-r.x,h:Y-y},{x:X,y,w:r.x+r.w-X,h:Y-y}]){
    if(q.w>=1&&q.h>=1)out.push(q)
   }
  }
  return out;
 }
 function art(sheet,view={}){
  const paths=[],texts=[],outer=[],extras=[];
  let end=2, {margin}=sheet.options;
  const line=(x,y,X,Y,weight=.2)=>paths.push({points:[[x,y],[X,Y]],weight});
  const text=(x,y,s,size,vertical=false,extra={})=>texts.push({x,y,s:ascii(s),size,vertical,...extra});
  const drawLabel=(fit,extra={})=>{
   const {rows,size,vertical,region}=fit;
   rows.forEach((s,i)=>{
    const offset=(i-(rows.length-1)/2)*size*1.13;
    text(region.x+region.w/2+(vertical?-offset:0),region.y+region.h/2+(vertical?0:offset),s,size,vertical,extra)
   });
  };
  for(const h of sheet.headers||[]){
   text(h.x,h.y,h.label,Math.min(2.1,(h.w-1)/textWidth(h.label,1)),false,{role:'header'});
   if(h.datum){const [x,y,W]=h.datum;for(const u of [0,W/2,W])line(x+u,y-1.3,x+u,y,.25);}
  }
  if(sheet.fixed){const f=sheet.fixed,[x,y]=f.origin;const g=f.axis==='none'?'cardstock':'grain '+((f.axis==='x')!==f.turn?'horizontal':'vertical');text(width/2,3.6,f.label+' | '+g+(f.turn?' | rotated 90 deg':''),2.25);line(x,y-3,x,y,.25);line(x,y-3,x+(f.turn?-3:3),y-3,.25);text(Math.max(17,Math.min(width-17,x+(f.turn?-10:10))),y-1.5,'0 / datum',1.8);}
  for(const a of sheet.pieces){
   const {x,y,w,h,rotated,originalW:W,originalH:H}=a;
   const map=([u,v])=>{
    if(a.face==='B'&&!a.mirrorInPaper)u=W-u;
    const [dx,dy]=rotated?[H-v,u]:[u,v];
    return [x+(a.mirrorInPaper?w-dx:dx),y+dy];
   };
   const outline=[[0,0],[W,0],[W,H],[0,H],[0,0]];
   const edges=outline.map(map);
   for(let i=1;i<edges.length;i++)outer.push([edges[i-1],edges[i]]);
   if(a.shape==='diagonal')paths.push({points:[[0,0],[W,H]].map(map),weight:.18});
   if(a.shape==='notch'){
    for(const [u,v,s,t] of [[0,0,1,1],[W,0,-1,1],[0,H,1,-1],[W,H,-1,-1]])paths.push({points:[[u+3*s,v],[u+3*s,v+3*t],[u,v+3*t]].map(map),weight:.18});
   }
   // One stable ID, one descriptive name and compact dimensions/material.
   // A stock-group header already identifies its scrap, so don't repeat [A] etc.
   const id=(a.tag||a.id||a.key).replace(/ \[[^\]]+\]$/,'')+(a.face?' '+a.face:'');
   const desc=a.shape==='diagonal'?'Triangular bracket':a.shape==='notch'?'Shelf panel':a.name.replace(/\s*\([^)]*\)\s*/g,' ').trim();
   const details=W+'x'+H+' '+material(a);
   const grain=a.material==='card'?'none':a.grain,axis=rotated?(grain==='x'?'y':'x'):grain;
   const hasGrain=grain==='x'||grain==='y',horizontal=axis==='x';
   const arrow=hasGrain&&a.shape!=='diagonal'&&a.shape!=='notch'&&Math.min(w,h)>=9;
   const grainCode=hasGrain&&!arrow?'g'+(horizontal?'H':'V'):'';
   const meta=[details,grainCode].filter(Boolean).join(' ');
   // Reserve the actual trim / arrow / top-alignment marks, and don't mirror letters.
   let region=insetRegion({x,y,w,h},.45);
   if(a.shape==='diagonal'){
    const corners=[[W*.52,0],[W,0],[W,H*.48],[W*.52,H*.48]].map(map);
    const l=Math.min(...corners.map(q=>q[0])),t=Math.min(...corners.map(q=>q[1]));
    region=insetRegion({x:l,y:t,w:Math.max(...corners.map(q=>q[0]))-l,h:Math.max(...corners.map(q=>q[1]))-t},.25);
   }else{
    if(a.shape==='notch'){
     if(w>=h&&w>7){region.x+=2.85;region.w-=5.7}
     else if(h>w&&h>7){region.y+=2.85;region.h-=5.7}
    }
    if(arrow){if(horizontal){region.y+=1.7;region.h-=1.7}else{if(!a.mirrorInPaper)region.x+=1.7;region.w-=1.7}}
    if(a.face){if(rotated){if(a.mirrorInPaper)region.x+=.65;region.w=Math.max(.1,region.w-.65)}else{region.y+=.65;region.h=Math.max(.1,region.h-.65)}}
   }
   const shorter=desc.replace(/\bcabinet divider\b/gi,'divider').replace(/\bopening door\b/gi,'door').replace(/\bleft\b/gi,'L').replace(/\bright\b/gi,'R').replace(/\breplacement\b/gi,'').replace(/\s+/g,' ').trim();
   // Prefer retaining words on the piece even at tiny type. Only omit secondary
   // dimensions if necessary, then use a compact description before a bare ID.
   // A back template repeats only its ID: the front already carries the name.
   const candidates=a.face==='B'?[
    {fields:[id,grainCode],named:true,grain:true},
    {fields:[id],named:true,grain:!grainCode}
   ]:[
    {fields:[id,desc,meta],named:true,grain:true},
    {fields:[id,shorter,meta],named:true,grain:true},
    {fields:[id,desc,grainCode],named:true,grain:true},
    {fields:[id,shorter,grainCode],named:true,grain:true},
    {fields:[id,meta],named:false,grain:true},
    {fields:[id,grainCode],named:false,grain:true},
    {fields:[id],named:false,grain:!grainCode}
   ];
   let selected=null,fit=null;
   for(const c of candidates){
    fit=fitLabel(c.fields,region);
    if(fit){selected=c;break}
   }
   if(!fit){
    // For very small blanks retain the literal ID rather than an orphan number
    // that requires a separate key. Descriptive text can be added in waste space.
    const vertical=region.h>region.w, long=vertical?region.h:region.w,short=vertical?region.w:region.h;
    const line=[id,grainCode].filter(Boolean).join(' ');
    fit={rows:[line],size:Math.min(.8,short,long/Math.max(.1,textWidth(line,1))),vertical,region};
    selected={named:a.face==='B',grain:true};
   }
   drawLabel(fit,{role:'piece-label',piece:a.serial});
   if(!selected.named||!selected.grain){
    // Cross-reference ONLY omitted information; no separate key or extra roll length.
    extras.push({x:x+w/2,y:y+h/2,id,desc:!selected.named?desc:'',grain:!selected.grain?grainCode:'',piece:a.serial});
   }
   if(arrow){
    const cx=horizontal?x+w/2:a.mirrorInPaper?x+w-1.25:x+1.25,cy=horizontal?y+1.25:y+h/2,d=Math.min(4,(horizontal?w:h)/3);
    if(horizontal){line(cx-d,cy,cx+d,cy,.15);line(cx+d,cy,cx+d-.8,cy-.55,.15);line(cx+d,cy,cx+d-.8,cy+.55,.15)}
    else{line(cx,cy-d,cx,cy+d,.15);line(cx,cy+d,cx-.55,cy+d-.8,.15);line(cx,cy+d,cx+.55,cy+d-.8,.15)}
   }
   if(a.face){
    const marks=[[W/2,0],[W/2,Math.min(1,H/3)]].map(map);paths.push({points:marks,weight:.3});
   }
   end=Math.max(end,y+h);
  }
  // Union touching collinear outlines (especially zero gap) so shared edges print once.
  const grouped=new Map();
  for(const [a,b] of outer){
   const horizontal=Math.abs(a[1]-b[1])<1e-6,k=(horizontal?'h':'v')+':'+num(horizontal?a[1]:a[0]);
   const t=horizontal?0:1,[lo,hi]=[a[t],b[t]].sort((x,y)=>x-y);
   if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push([lo,hi]);
  }
  for(const [k,spans] of grouped){
   const [axis,c]=k.split(':'),v=+c;
   const merged=[];for(const [a,b] of spans.sort((a,b)=>a[0]-b[0])){
    if(merged.length&&a<=merged.at(-1)[1]+1e-6)merged.at(-1)[1]=Math.max(b,merged.at(-1)[1]);else merged.push([a,b]);
   }
   for(const [a,b] of merged)axis==='h'?line(a,v,b,v,.22):line(v,a,v,b,.22);
  }
  // Only existing blank paper is available for supplemental text and optional
  // references. Subtract all cutouts and stock headers; allocate nonoverlapping
  // rectangles. Do not reserve another strip of paper for a piece key.
  const contentEnd=end;
  let free=[{x:margin,y:2,w:width-2*margin,h:Math.max(0,contentEnd-2)}];
  for(const a of sheet.pieces)free=subtractSpace(free,{x:a.x-.65,y:a.y-.65,w:a.w+1.3,h:a.h+1.3});
  for(const h of sheet.headers||[])free=subtractSpace(free,{x:h.x-h.w/2,y:h.y-1.8,w:h.w,h:h.datum?5.2:3.6});
  if(sheet.fixed)free=subtractSpace(free,{x:margin,y:0,w:width-2*margin,h:10});
  // Alignment dots: 2 mm circle with a centre cross. Nothing else may be placed on them.
  const marks=view.dots===false?{dots:[],misses:[]}:alignmentDots(sheet);
  for(const d of marks.dots){
   paths.push({points:Array.from({length:25},(_,i)=>[num(d.x+dotR*Math.cos(i*Math.PI/12)),num(d.y+dotR*Math.sin(i*Math.PI/12))]),weight:.15,role:'dot'});
   paths.push({points:[[d.x-.6,d.y],[d.x+.6,d.y]],weight:.1,role:'dot'},{points:[[d.x,d.y-.6],[d.x,d.y+.6]],weight:.1,role:'dot'});
   free=subtractSpace(free,{x:d.x-dotR-.6,y:d.y-dotR-.6,w:2*dotR+1.2,h:2*dotR+1.2});
  }
  function claim(w,h,near=null){
   const candidates=free.filter(r=>r.w+1e-6>=w&&r.h+1e-6>=h).map(r=>{
    const x=near?Math.max(r.x,Math.min(r.x+r.w-w,near.x-w/2)):r.x;
    const y=near?Math.max(r.y,Math.min(r.y+r.h-h,near.y-h/2)):r.y;
    return {x,y,w,h,score:near?Math.hypot(x+w/2-near.x,y+h/2-near.y):y};
   }).sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);
   if(!candidates.length)return null;
   const r=candidates[0];free=subtractSpace(free,r);return r;
  }
  // A calibration reference, in blank paper inside the layout when possible:
  // 100 mm, else 50 mm. Only if neither fits is a 100 mm strip added.
  let refLength=100,reference=claim(103,5.6);
  if(!reference){refLength=50;reference=claim(53,5.6)}
  if(!reference){refLength=100;reference={x:margin,y:end+1,w:103,h:5.6};end=reference.y+reference.h}
  const rx=Math.ceil(reference.x+.5),ry=reference.y+1.2;
  line(rx,ry,rx+refLength,ry,.17);line(rx,ry-1,rx,ry+1);line(rx+refLength,ry-1,rx+refLength,ry+1);
  text(rx+refLength/2,reference.y+3.9,refLength+' mm',1.9,false,{role:'calibration'});
  // A wood group with no safe spot for dots says so in blank paper, else in a short strip.
  for(const m of marks.misses){
   const s='No alignment dots: '+m+' needs a bigger scrap',w=textWidth(s,1.6)+1.5;
   const r=claim(w,3)||{x:margin,y:end+1,w,h:3};
   if(r.y>=end)end=r.y+r.h;
   text(r.x+r.w/2,r.y+r.h/2,s,1.6,false,{role:'dots-missing'});
  }
  // No explanatory notes on paper; guidance lives in the app.
  // Optional 20 mm feed reference never increases length.
  const v=claim(9,23);let verticalRef=false;
  if(v){
   const x=v.x,y=v.y;
   line(x+2,y+1.5,x+2,y+21.5,.17);line(x+1,y+1.5,x+3,y+1.5);line(x+1,y+21.5,x+3,y+21.5);
   text(x+5,y+11.5,'20 mm',1.6,true,{role:'calibration'});verticalRef=true;
  }
  // Rare tiny pieces may need a small callout. It contains just the ID and
  // missing words/grain once, occupies existing whitespace, and is optional.
  for(const a of extras){
   const label=[a.id,a.desc,a.grain].filter(Boolean).join(' ');
   for(const size of [1.5,1.25,1.05,.9]){
    const w=textWidth(label,size)+1.5,h=size+1.25,r=claim(w,h,a);
    if(!r)continue;
    text(r.x+r.w/2,r.y+r.h/2,label,size,false,{role:'supplement',piece:a.piece});break;
   }
  }
  return {paths,texts,end,verticalRef,contentEnd,refLength,dots:marks.dots,dotMisses:marks.misses};
 }
 const printLength=(sheet,drawing=art(sheet))=>Math.max(minLength,num(drawing.end+2));
 function svg(sheet,view={}){
  const drawing=art(sheet,view),{paths,texts}=drawing,H=printLength(sheet,drawing);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+H+'" role="img" aria-label="Optimized print roll preview" style="background:white;width:100%;height:auto;display:block"><g fill="none" stroke="black">'+paths.map(p=>'<polyline points="'+p.points.map(x=>x.join(',')).join(' ')+'" stroke-width="'+p.weight+'"/>').join('')+'</g>'+texts.map(t=>'<text x="'+t.x+'" y="'+t.y+'" dominant-baseline="central" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="'+t.size+'" fill="black"'+(t.vertical?' transform="rotate(90 '+t.x+' '+t.y+')"':'')+'>'+escape(t.s)+'</text>').join('')+'</svg>';
 }
 function pdf(sheet,options={}){
  if('shift'in options)throw Error('pdf() takes {target:"jadens"|"plain"}, not a raw shift');
  const target=options.target??'jadens',t=targets[target];
  if(!t)throw Error('Unknown PDF target '+target);
  // Inputs are always physical mm; a sheet never carries a correction, so the
  // transform below cannot stack with an earlier one.
  const drawing=art(sheet,{dots:options.dots}),{paths,texts}=drawing, L=printLength(sheet,drawing), H=L/t.yScale;
  const f=v=>num(v*pt), X=x=>(x+t.xShift)/t.xScale, Y=y=>H-y/t.yScale, p=([x,y])=>f(X(x))+' '+f(Y(y));
  const quote=s=>ascii(s).replace(/[\\()]/g,'\\$&');
  let stream='0 G 0 g\n'+paths.map(a=>f(a.weight)+' w '+a.points.map((v,i)=>p(v)+(i?' l':' m')).join(' ')+' S').join('\n')+'\n';
  // Helvetica width estimate is intentionally conservative. PDF text stays searchable.
  for(const s of texts){
   const size=f(s.size),offset=f(textWidth(s.s,s.size)/2);
   const baseline=-size*.32;
   const x=f(X(s.x)),y=f(Y(s.y));
   stream+='BT /F1 '+size+' Tf '+(s.vertical?'0 -1 1 0 '+num(x+baseline)+' '+num(y+offset):'1 0 0 1 '+num(x-offset)+' '+num(y+baseline))+' Tm ('+quote(s.s)+') Tj ET\n';
  }
  const subject=target==='jadens'?'JADENS PD-A4 profile '+t.profile+': X shift '+t.xShift+' mm, X/Y scale '+t.xScale+'/'+t.yScale+' applied once. Driver offset 0; do not correct again.':'No printer correction. Physical layout '+width+' x '+L+' mm.';
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+f(width)+' '+f(H)+'] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream','<< /Title (MB Miniature templates) /Subject ('+quote(subject)+') /Keywords (mb-print-target:'+target+') >>'];
  let result='%PDF-1.4\n',offsets=[0];
  objects.forEach((o,i)=>{offsets.push(result.length);result+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});
  const start=result.length;
  result+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R /Info 6 0 R >>\nstartxref\n'+start+'\n%%EOF\n';
  return new TextEncoder().encode(result);
 }
 return {width,printer,targets,valid,material,config,pieceSignature,stockSignature,stockKey,planStock,pack,fixedSheet,art,svg,pdf,printLength,textWidth,mirrorX,alignmentDots};
})();
