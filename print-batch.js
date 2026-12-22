// Millimetre-native roll templates; no printer-driver scale or offset correction.
globalThis.PrintBatch=(()=>{
 const width=215.9, pt=72/25.4, minLength=31.75, maxLength=1000;
 const num=n=>+n.toFixed(4), ascii=s=>String(s).normalize('NFKD').replace(/[×]/g,'x').replace(/[–—]/g,'-').replace(/[^\x20-\x7e]/g,'');
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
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
 function stockScore(groups,unassigned){
  return [unassigned.length,unassigned.reduce((n,a)=>n+a.w*a.h,0),groups.length,groups.reduce((n,g)=>n+g.stock.area,0),
   groups.reduce((n,g)=>n+boxArea(bounds(g.pieces)),0),-groups.reduce((n,g)=>n+clearStrip(g.stock.zones,bounds(g.pieces)),0),
   groups.reduce((n,g)=>n+new Set(g.pieces.flatMap(a=>[a.x,a.x+a.w])).size+new Set(g.pieces.flatMap(a=>[a.y,a.y+a.h])).size,0)];
 }
 // The cache is derived geometry only, never a physical-progress or saved-layout record.
 const stockCacheKey='mb-miniature-stock-layout-cache-v1',stockCacheLimit=16;
 let memoryStockCache=[];
 function readStockCache(){
  try{const raw=globalThis.localStorage?.getItem(stockCacheKey);if(raw){const data=JSON.parse(raw);if(Array.isArray(data))memoryStockCache=data.slice(0,stockCacheLimit)}}catch{}
  return memoryStockCache;
 }
 function cacheStock(key,plan){
  const entry={key,groups:plan.groups.map(g=>({stock:stockKey(g.stock),pieces:g.pieces.map(({token,x,y,w,h,rotated})=>({token,x,y,w,h,rotated}))})),unassigned:plan.unassigned.map(a=>a.token)};
  memoryStockCache=[entry,...readStockCache().filter(v=>v?.key!==key)].slice(0,stockCacheLimit);
  try{globalThis.localStorage?.setItem(stockCacheKey,JSON.stringify(memoryStockCache))}catch{}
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
  return {groups,unassigned,score:stockScore(groups,unassigned)};
 }
 function planStock(items,inventory,used={},gap=1){
  gap=stockGap(gap);
  const instances=items.flatMap(a=>Array.from({length:Math.max(1,Math.min(20,Math.floor(a.count||1)))},(_,i)=>({...a,copy:i+1,token:a.key+'#'+(i+1)})));
  const wood=instances.filter(a=>a.material!=='card').sort((a,b)=>a.token.localeCompare(b.token)),cards=instances.filter(a=>a.material==='card');
  if(instances.length>600)throw Error('Too many pieces. Split into smaller batches.');
  if(instances.some(a=>!valid(a)))throw Error('One or more pieces need whole-mm dimensions.');
  const active=inventory.filter(s=>!used[stockKey(s)]&&['x','y'].includes(s.grain)).map(s=>({...s,area:stockArea(s.zones)}));
  const signature=stockSignature(inventory,used,gap);
  // Exact same selection/geometry, available stock revisions, grain and gap; display metadata is rehydrated.
  const key=JSON.stringify([signature,wood.map(a=>[a.token,a.w,a.h,a.material,a.grain])]);
  const cached=cachedStock(key,wood,active,gap);
  if(cached){cacheStock(key,cached);return {...cached,cards,gap,signature,cacheHit:true}}
  let best;
  const orderings=[(a,b)=>Math.max(b.w,b.h)-Math.max(a.w,a.h)||b.w*b.h-a.w*a.h,(a,b)=>b.w*b.h-a.w*a.h,(a,b)=>Math.min(b.w,b.h)-Math.min(a.w,a.h)];
  for(const compact of [true,false])for(const order of orderings){
   const groups=active.map(s=>({stock:s,pieces:[]})),unassigned=[];
   for(const a of [...wood].sort(order)){
    let choice;
    for(const group of groups){
     const {stock:s,pieces:ps}=group;
     if(a.material!==s.material||!['x','y'].includes(a.grain))continue;
     // Rotation is determined by grain, including square blanks with a named axis.
     const rotated=a.grain!==s.grain,w=rotated?a.h:a.w,h=rotated?a.w:a.h;
     const zones=s.zones.filter(z=>w<=z[2]&&h<=z[3]);
     if(!zones.length)continue;
     const xs=[...new Set([...zones.flatMap(z=>[z[0],z[0]+z[2]-w]),...ps.flatMap(b=>[b.x,b.x+b.w-w,b.x+b.w+gap,b.x-w-gap])])];
     const ys=[...new Set([...zones.flatMap(z=>[z[1],z[1]+z[3]-h]),...ps.flatMap(b=>[b.y,b.y+b.h-h,b.y+b.h+gap,b.y-h-gap])])];
     const previous=bounds(ps),previousArea=boxArea(previous);
     for(const x of xs)for(const y of ys){
      const q={...a,x,y,w,h,rotated,originalW:a.w,originalH:a.h};
      if(!zones.some(z=>inside(q,z))||ps.some(b=>!separated(q,b,gap)))continue;
      const shared=ps.reduce((n,b)=>n+Number(x===b.x||x+w===b.x+b.w)+Number(y===b.y||y+h===b.y+b.h),0);
      const box=extend(previous,x,y,w,h),footprint=boxArea(box);
      // Never reward a distant shared edge ahead of actual compactness.
      const score=compact?[ps.length?0:1,ps.length?0:s.area,footprint-previousArea,-clearStrip(s.zones,box),-shared,footprint,y,x]:[ps.length?0:1,ps.length?0:s.area,-shared,footprint,y,x];
      if(!choice||less(score,choice.score))choice={group,q,score};
     }
    }
    if(choice)choice.group.pieces.push(choice.q);else unassigned.push(a);
   }
   const usedGroups=groups.filter(g=>g.pieces.length);
   const score=stockScore(usedGroups,unassigned);
   if(!best||less(score,best.score))best={groups:usedGroups,unassigned,score};
  }
  cacheStock(key,best);
  return {...best,cards,gap,signature,cacheHit:false};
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
   for(const g of stockPlan.groups){
    const minX=Math.min(...g.pieces.map(a=>a.x)),minY=Math.min(...g.pieces.map(a=>a.y));
    const W=Math.max(...g.pieces.map(a=>a.x+a.w))-minX,H=Math.max(...g.pieces.map(a=>a.y+a.h))-minY;
    for(const face of both?['F','B']:['']){
     const members=templates.filter(a=>a.face===face&&assigned.get(a.token)?.stock.id===g.stock.id);
     if(!members.length)continue;
     const rotate=W>avail&&H<=avail;
     if(Math.min(W,H)>avail)throw Error('Scrap '+g.stock.id+' group exceeds roll width; split the batch.');
     const label='Scrap '+g.stock.id+' | '+g.stock.material+(face?' | '+face:'');
     const parts=members.map(a=>{
      const q=assigned.get(a.token).a, x=q.x-minX,y=q.y-minY;
      return {...a,stockLabel:g.stock.id,tag:a.tag+' ['+g.stock.id+']',
       x:rotate?H-y-q.h:x,y:rotate?x:y,w:rotate?q.h:q.w,h:rotate?q.w:q.h,
       originalW:a.w,originalH:a.h,rotated:rotate?!q.rotated:q.rotated};
     });
     blocks.push({label,w:Math.max(36,rotate?H:W),h:(rotate?W:H)+5,parts,fixedOrientation:true});
    }
   }
   // Unmatched stock is clearly labelled. Cards are never put on balsa.
   for(const m of ['thick','thin','card']){
    const members=templates.filter(a=>a.material===m&&!assigned.has(a.token));
    if(!members.length)continue;
    const label=m==='card'?'Cardstock':'New / unlisted '+m+' stock';
    const packed=placePaper(members,avail,gap).map(a=>({...a,stockLabel:m==='card'?'CARD':'NEW '+m.toUpperCase(),tag:a.tag+(m==='card'?' [CARD]':' [NEW]')}));
    blocks.push({label,w:Math.max(36,...packed.map(a=>a.x+a.w)),h:5+Math.max(...packed.map(a=>a.y+a.h)),parts:packed,fixedOrientation:true});
   }
   // A whole scrap's template block keeps its relative wood positions; blocks nest independently on the roll.
   const arranged=placePaper(blocks,avail,Math.max(2,gap));
   pieces=arranged.flatMap(b=>b.parts.map(a=>({...a,x:num(a.x+b.x+margin),y:num(a.y+b.y+7)})));
   headers=arranged.map(b=>({x:b.x+margin+b.w/2,y:b.y+4,w:b.w,label:b.label}));
  }else pieces=placePaper(templates,avail,gap).map(a=>({...a,x:num(a.x+margin),y:num(a.y+2)}));
  const sheet={width,options,pieces,signature:pieceSignature(items,settings),...(stockPlan?{stockPlan,headers}:{})};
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
  if(Math.min(W,H)>avail)throw Error('This exact layout is wider than the roll. Add its pieces to Print batch to optimize separate templates.');
  // Choose shortest feed length while keeping the original orientation if tied.
  const turn=H<=avail&&(W>avail||W<H);
  const pieces=items.map((a,i)=>({...a,tag:a.id||a.key,pair:i+1,serial:i+1,face:'',
   originalW:a.rotated?a.h:a.w,originalH:a.rotated?a.w:a.h,
   x:num(margin+(turn?H-a.y-a.h:a.x)),y:num(10+(turn?a.x:a.y)),
   w:turn?a.h:a.w,h:turn?a.w:a.h,rotated:turn?!a.rotated:!!a.rotated}));
  const sheet={width,options,pieces,fixed:{label:stock.label,turn,origin:[margin+(turn?H:0),10],footprint:[W,H],axis:stock.axis}};
  sheet.length=Math.max(minLength,num(art(sheet).end+2));
  if(sheet.length>maxLength)throw Error('This exact layout exceeds the roll length. Add pieces to Print batch instead.');
  return sheet;
 }
 function art(sheet){
  const paths=[],texts=[],legend=[],outer=[];
  let end=2, {margin,both}=sheet.options;
  const line=(x,y,X,Y,weight=.2)=>paths.push({points:[[x,y],[X,Y]],weight});
  const text=(x,y,s,size,vertical=false)=>texts.push({x,y,s:ascii(s),size,vertical});
  const fits=(s,len,size)=>ascii(s).length*size*.64<=len;
  for(const h of sheet.headers||[])text(h.x,h.y,h.label,2.1);
  if(sheet.fixed){const f=sheet.fixed,[x,y]=f.origin;const g=f.axis==='none'?'cardstock':'grain '+((f.axis==='x')!==f.turn?'horizontal':'vertical');text(width/2,3.6,f.label+' | '+g+(f.turn?' | rotated 90 deg':''),2.25);line(x,y-3,x,y,.25);line(x,y-3,x+(f.turn?-3:3),y-3,.25);text(Math.max(17,Math.min(width-17,x+(f.turn?-10:10))),y-1.5,'0 / datum',1.8);}
  for(const a of sheet.pieces){
   const {x,y,w,h,rotated,originalW:W,originalH:H}=a;
   const map=([u,v])=>{if(a.face==='B')u=W-u;return rotated?[x+H-v,y+u]:[x+u,y+v]};
   const outline=[[0,0],[W,0],[W,H],[0,H],[0,0]];
   const edges=outline.map(map);
   for(let i=1;i<edges.length;i++)outer.push([edges[i-1],edges[i]]);
   if(a.shape==='diagonal')paths.push({points:[[0,0],[W,H]].map(map),weight:.18});
   if(a.shape==='notch'){
    for(const [u,v,s,t] of [[0,0,1,1],[W,0,-1,1],[0,H,1,-1],[W,H,-1,-1]])paths.push({points:[[u+3*s,v],[u+3*s,v+3*t],[u,v+3*t]].map(map),weight:.18});
   }
   // Readable upright text; only the geometry and alignment marks are mirrored.
   const vertical=h>w, long=vertical?h:w, short=vertical?w:h;
   const id=a.tag+(a.face?' '+a.face:''), desc=a.shape==='diagonal'?'Triangular bracket':a.shape==='notch'?'Shelf panel':a.name.replace(/\s*\([^)]*\)\s*/g,' ').trim(), details=a.originalW+'x'+a.originalH+' '+material(a);
   const grain=a.material==='card'?'none':a.grain, axis=rotated?(grain==='x'?'y':'x'):grain;
   const grainText=grain==='x'||grain==='y'?' g'+(axis==='x'?'H':'V'):'';
   const full=[id+' '+details+grainText,desc], labelSize=Math.min(2.4,(short-1.2)/2.5);
   let label=full, size=labelSize;
   if(size<1.5||!label.every(s=>fits(s,long-2,size))){
    size=Math.min(1.9,(short-.55)/1.2);
    const choices=[id+' '+desc+' '+details+grainText,id+' '+desc+' '+material(a)+grainText,id+' '+desc+grainText,id+' '+material(a)+grainText,id+grainText,id];
    label=[choices.find(s=>fits(s,long-.7,size))||('#'+a.pair+a.face)];
    if(!fits(label[0],long-.5,size))size=Math.max(.8,(long-.5)/(ascii(label[0]).length*.64));
    if(!label[0].includes(desc)||!label[0].includes(material(a))||!label[0].includes(grainText))legend.push({tag:label[0]===id?id:label[0].startsWith('#')?label[0]:id,description:id+' | '+a.unit+' - '+desc+' | '+details+grainText});
   }
   let labelCenter=[x+w/2,y+h/2];
   if(a.shape==='diagonal'){
    label=[a.tag+(a.face?a.face:'')];size=Math.min(1.55,(W-1)*.48/(ascii(label[0]).length*.64));
    if(size<1.2){label=['#'+a.pair+a.face];size=Math.min(1.35,(W-1)*.48/(ascii(label[0]).length*.64))}
    labelCenter=map([W*.73,H*.23]); // Keep text on one triangle, not on the diagonal.
    if(!legend.some(l=>l.description.startsWith(id+' | ')))legend.push({tag:label[0],description:id+' | '+a.unit+' - '+desc+' | '+details+grainText});
   }
   label.forEach((s,i)=>{
    const offset=(i-(label.length-1)/2)*size*1.15;
    text(labelCenter[0]+(vertical?offset:0),labelCenter[1]+(vertical?0:offset),s,size,vertical);
   });
   // Grain along original first or second side (rotated with paper geometry).
   // Place arrow at an interior edge, or encode grain in legend for tiny parts.
   if(grain==='x'||grain==='y'){
    const horizontal=axis==='x';
    if(a.shape!=='diagonal'&&(horizontal?h:w)>=7 && (horizontal?w:h)>=7){
     const cx=horizontal?x+w/2:x+1.25,cy=horizontal?y+1.25:y+h/2,d=Math.min(4,(horizontal?w:h)/3);
     if(horizontal){line(cx-d,cy,cx+d,cy,.15);line(cx+d,cy,cx+d-.8,cy-.55,.15);line(cx+d,cy,cx+d-.8,cy+.55,.15)}
     else{line(cx,cy-d,cx,cy+d,.15);line(cx,cy+d,cx-.55,cy+d-.8,.15);line(cx,cy+d,cx+.55,cy+d-.8,.15)}
    }else{
     const msg='grain along '+(grain==='x'?W:H)+' mm'+(W===H?' ('+grain+' axis of original blank)':'');
     let l=legend.find(v=>v.description.startsWith(id+' | '));
     if(l)l.description+=' | '+msg;else if(!label.some(v=>v.includes(grainText)))legend.push({tag:id,description:id+' | '+desc+' | '+details+' | '+msg});
    }
   }
   if(a.face){
    // Same top datum survives left-right flip, even when the packed template rotates 90°.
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
  // Fit a vertical 20 mm check in an existing 9×23 mm space if possible.
  let verticalRef=false;
  const xs=[margin,...sheet.pieces.map(a=>a.x+a.w+1)],ys=[sheet.fixed?10:2,...sheet.pieces.map(a=>a.y+a.h+1)];
  for(const x of xs){
   for(const y of ys){
    if(x+9>width-margin||y+23>end||sheet.pieces.some(a=>x<a.x+a.w+0.5&&x+9>a.x-.5&&y<a.y+a.h+.5&&y+23>a.y-.5)||(sheet.headers||[]).some(h=>x<h.x+h.w/2&&x+9>h.x-h.w/2&&y<h.y+2&&y+23>h.y-2))continue;
    line(x+2,y+1.5,x+2,y+21.5,.17);line(x+1,y+1.5,x+3,y+1.5);line(x+1,y+21.5,x+3,y+21.5);
    text(x+5,y+11.5,'20 mm check',1.8,true);verticalRef=true;break;
   }
   if(verticalRef)break;
  }
  // Compact, conditional key for narrow pieces. Never print an extra full-size page.
  end+=3;
  if(both){text(width/2,end+1.3,'F = FRONT / B = BACK. Flip wood left-right; align top ticks and edges.',2.2);end+=4;}
  const blanks=sheet.pieces.some(a=>['blank','notch','diagonal'].includes(a.shape));
  if(blanks){text(width/2,end+1.1,'BLANKS: check final trim in build guide. Cut WB diagonals before freeing blanks.',2);end+=3.5;}
  if(both){
   // A pair has one piece description; combine identical entries when its
   // paper orientation is also the same. Keep separate if grain differs.
   for(let i=0;i<legend.length;i++){
    const a=sheet.pieces.find(p=>p.face&&legend[i].description.startsWith(p.tag+' '+p.face+' | '));
    if(!a)continue;
    const other=a.face==='F'?'B':'F';
    const normalized=legend[i].description.replace(a.tag+' '+a.face+' | ',a.tag+' F/B | ');
    const j=legend.findIndex((v,k)=>k>i&&v.description.startsWith(a.tag+' '+other+' | ')&&v.description.replace(a.tag+' '+other+' | ',a.tag+' F/B | ')===normalized);
    if(j>=0){legend[i]={tag:legend[i].tag.startsWith('#')?'#'+a.pair+' F/B':a.tag+' F/B',description:normalized};legend.splice(j,1)}
   }
  }
  if(legend.length){
   text(width/2,end+1.1,'Piece key - dimensions in mm; arrows show grain.',2.2);end+=3.5;
   const cell=(width-2*margin)/2,cap=Math.floor((cell-2)/(1.8*.64));
   const wrap=s=>{let out=[],row='';for(const word of ascii(s).split(/\s+/)){if(row.length+word.length+1>cap&&row){out.push(row);row=''}row+=(row?' ':'')+word}if(row)out.push(row);return out};
   for(let i=0;i<legend.length;i+=2){
    const a=[legend[i],legend[i+1]].filter(Boolean).map(l=>wrap(l.tag+' : '+l.description));
    a.forEach((rows,j)=>rows.forEach((s,k)=>text(margin+cell*(j+.5),end+1.3+k*2.3,s,1.8)));
    end+=Math.max(...a.map(r=>r.length))*2.3+1;
   }
  }
  // A short independent across-roll reference verifies file/driver scale on each batch.
  end+=2;line(margin,end,margin+100,end,.17);line(margin,end-1,margin,end+1);line(margin+100,end-1,margin+100,end+1);
  text(margin+142,end,'100 mm check | actual size',2);end+=1.5;
  return {paths,texts,end,verticalRef};
 }
 function svg(sheet){
  const {paths,texts}=art(sheet);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+sheet.length+'" role="img" aria-label="Optimized print roll preview" style="background:white;width:100%;height:auto;display:block"><g fill="none" stroke="black">'+paths.map(p=>'<polyline points="'+p.points.map(x=>x.join(',')).join(' ')+'" stroke-width="'+p.weight+'"/>').join('')+'</g>'+texts.map(t=>'<text x="'+t.x+'" y="'+t.y+'" dominant-baseline="central" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="'+t.size+'" fill="black"'+(t.vertical?' transform="rotate(90 '+t.x+' '+t.y+')"':'')+'>'+escape(t.s)+'</text>').join('')+'</svg>';
 }
 function pdf(sheet,{shift=-4.5}={}){
  if(![0,-4.5].includes(shift))throw Error('Unsupported printer correction');
  const {paths,texts}=art(sheet), H=sheet.length, f=v=>num(v*pt), p=([x,y])=>f(x+shift)+' '+f(H-y);
  const quote=s=>ascii(s).replace(/[\\()]/g,'\\$&');
  let stream='0 G 0 g\n'+paths.map(a=>f(a.weight)+' w '+a.points.map((v,i)=>p(v)+(i?' l':' m')).join(' ')+' S').join('\n')+'\n';
  // Helvetica width estimate is intentionally conservative. PDF text stays searchable.
  for(const t of texts){
   const size=f(t.size),offset=t.s.length*size*.27;
   const baseline=-size*.32;
   const x=f(t.x+shift),y=f(H-t.y);
   stream+='BT /F1 '+size+' Tf '+(t.vertical?'0 -1 1 0 '+num(x+baseline)+' '+num(y+offset):'1 0 0 1 '+num(x-offset)+' '+num(y+baseline))+' Tm ('+quote(t.s)+') Tj ET\n';
  }
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+f(width)+' '+f(H)+'] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream','<< /Title (JADENS PD-A4 miniature templates) /Subject ('+(shift?'Printer-ready; X translation -4.5 mm once; X/Y scale 1.0; do not apply correction again':'Nominal; no correction; apply current local printer profile once')+') >>'];
  let result='%PDF-1.4\n',offsets=[0];
  objects.forEach((o,i)=>{offsets.push(result.length);result+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});
  const start=result.length;
  result+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R /Info 6 0 R >>\nstartxref\n'+start+'\n%%EOF\n';
  return new TextEncoder().encode(result);
 }
 return {width,valid,material,config,pieceSignature,stockSignature,stockKey,planStock,pack,fixedSheet,art,svg,pdf};
})();
