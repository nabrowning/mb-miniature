import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
import '../packing.js';
// Physical checks on real automatic layouts at 1, 2 and 3 mm gaps, wood and cardstock:
// every cutout is the catalog size (or turned for grain), whole mm, at least 2 mm wide,
// inside the scrap's usable wood, on stock of its own thickness, with grain along the
// sheet's grain, and at least the chosen gap from every other cutout.
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,String(v))};
const stub=()=>({dataset:{},style:{},value:'',innerHTML:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop,getBoundingClientRect:()=>({width:500,height:300})});
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,stub());return nodes.get(id)},createElement:stub,body:{append:noop},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,CSS:{escape:s=>s},innerWidth:1100,innerHeight:850,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','return (async()=>{'+source+`
page='build';
(saved.remainingStock??={}).card=[200,280];
const all=remainingItems(),inside=(q,[x,y,w,h])=>q.x>=x&&q.y>=y&&q.x+q.w<=x+w&&q.y+q.h<=y+h;
const apart=(a,b,g)=>a.x+a.w+g<=b.x||b.x+b.w+g<=a.x||a.y+a.h+g<=b.y||b.y+b.h+g<=a.y;
let checked=0;
for(const gap of [1,2,3]){
 setPreferredGap(gap);
 for(const kind of ['wood','card']){
  const plan=repackRemaining(kind,{manual:true});
  assert.ok(plan.sheets.length,kind+' at '+gap+' mm has sheets');
  for(const s of plan.sheets){
   const [W,H]=s.size,where=kind+' '+gap+' mm '+(s.stock?'scrap '+s.stock.id:'sheet '+W+'×'+H);
   assert.equal(s.gap,gap,where+': sheet keeps the chosen gap');
   if(s.stock){assert.equal(s.material,s.stock.material,where+': thickness');assert.equal(s.axis,s.stock.grain,where+': sheet grain is the scrap grain')}
   for(const q of s.pieces){
    const a=all.find(v=>v.key===q.key),id=where+' '+q.id;
    assert.ok(a,id+' is a current piece');
    assert.equal(a.material,s.material,id+': on stock of its own thickness');
    for(const v of [q.x,q.y,q.w,q.h])assert.ok(Number.isInteger(v),id+': whole mm');
    assert.ok(Math.min(q.w,q.h)>=2,id+': at least 2 mm');
    assert.deepEqual([q.w,q.h],q.rotated?[a.h,a.w]:[a.w,a.h],id+': catalog size, turned only for grain');
    if(kind==='wood'){const grain=q.rotated?(a.grain==='x'?'y':'x'):a.grain;assert.equal(grain,s.axis,id+': grain along the sheet grain')}
    assert.ok(q.x>=0&&q.y>=0&&q.x+q.w<=W&&q.y+q.h<=H,id+': on the sheet');
    if(s.stock)assert.ok(s.stock.zones.some(z=>inside(q,z)),id+': inside usable scrap wood');
    checked++;
   }
   for(let i=0;i<s.pieces.length;i++)for(let j=i+1;j<s.pieces.length;j++)assert.ok(apart(s.pieces[i],s.pieces[j],gap),where+': '+s.pieces[i].id+' and '+s.pieces[j].id+' at least '+gap+' mm apart');
  }
 }
}
assert.ok(checked>300,'checked '+checked+' placements');
console.log('Passed layout geometry: '+checked+' placements at 1/2/3 mm, wood and cardstock: catalog size, whole mm, >=2 mm, thickness, grain, usable scrap, gaps.');
`+'\n})()')(assert);
