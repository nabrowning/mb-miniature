import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const src=fs.readFileSync('print-batch.js','utf8'),p=JSON.parse(fs.readFileSync('project.json','utf8')),stock=p.scrapInventory.scraps;
const storage=new Map(),localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
const boot=()=>{const context=vm.createContext({localStorage});vm.runInContext(src,context);return context.PrintBatch};
let B=boot();
const K=stock.find(s=>s.id==='K'),inv=[K],mk=(key,w,h)=>({key,id:key,w,h,material:'thick',grain:'x',count:1});
const pieces=[mk('SN3',45,3),mk('SN5',24,3),mk('SN6',24,3)];
const bounds=ps=>[Math.max(...ps.map(a=>a.x+a.w))-Math.min(...ps.map(a=>a.x)),Math.max(...ps.map(a=>a.y+a.h))-Math.min(...ps.map(a=>a.y))];
const json=v=>JSON.parse(JSON.stringify(v));
const check=(plan,items,gap)=>{
 const all=[...plan.groups.flatMap(g=>g.pieces),...plan.unassigned,...plan.cards];
 assert.equal(all.length,items.reduce((n,a)=>n+(a.count||1),0));
 assert.equal(new Set(all.map(a=>a.token)).size,all.length);
 assert.ok(plan.search.candidates<=plan.search.budget);
 for(const g of plan.groups)for(const a of g.pieces){
  assert.ok([a.x,a.y,a.w,a.h].every(Number.isInteger));assert.equal(a.material,g.stock.material);
  assert.equal(a.rotated?(a.grain==='x'?'y':'x'):a.grain,g.stock.grain);
  assert.ok(g.stock.zones.some(z=>a.x>=z[0]&&a.y>=z[1]&&a.x+a.w<=z[0]+z[2]&&a.y+a.h<=z[1]+z[3]));
  for(const b of g.pieces)if(a!==b)assert.ok(a.x+a.w+gap<=b.x||b.x+b.w+gap<=a.x||a.y+a.h+gap<=b.y||b.y+b.h+gap<=a.y);
 }
};
const small=B.planStock(pieces,inv,{},2);
check(small,pieces,2);assert.equal(small.search.mode,'small-straight');assert.equal(small.search.straightComplete,true);
assert.equal(small.search.extraPasses,1);assert.deepEqual(bounds(small.groups[0].pieces),[97,3]);
// Existing cached geometry is a starting incumbent even after search upgrade.
const cacheKey='mb-miniature-stock-layout-cache-v1',entry=()=>JSON.parse(storage.get(cacheKey));
let entries=entry(),old=entries[0];old.search={revision:1,done:true};
for(const q of old.groups[0].pieces){q.x=q.token.startsWith('SN6')?2:40;q.y=q.token.startsWith('SN3')?2:q.token.startsWith('SN5')?48:8}
const previousGeometry=json(old.groups);
storage.set(cacheKey,JSON.stringify(entries));B=boot();
const upgraded=B.planStock(pieces,inv,{},2);check(upgraded,pieces,2);
assert.equal(upgraded.cacheHit,false);assert.deepEqual(bounds(upgraded.groups[0].pieces),[97,3]);assert.notDeepEqual(json(entry()[0].groups),previousGeometry);
// Equal-quality older cached geometry is not replaced (stable coordinates).
entries=entry();old=entries[0];old.search={revision:1,done:true};
for(const q of old.groups[0].pieces)q.y=K.zones[0][1]+K.zones[0][3]-q.h;
const equalGeometry=json(old.groups);storage.set(cacheKey,JSON.stringify(entries));B=boot();
const retained=B.planStock(pieces,inv,{},2);assert.equal(retained.search.retainedIncumbent,true);
assert.deepEqual(json(entry()[0].groups),equalGeometry);
B=boot();const reused=B.planStock([...pieces].reverse(),inv,{},2);assert.equal(reused.cacheHit,true);assert.deepEqual(json(entry()[0].groups),equalGeometry);
// A small, adequate scrap is preferred over consuming a much bigger sheet.
const giant={id:'GIANT',revision:1,material:'thick',grain:'x',size:[300,300],zones:[[0,0,300,300]]};
const economical=B.planStock(pieces,[giant,K],{},2);assert.deepEqual(Array.from(economical.groups,g=>g.stock.id),['K']);
// No refinement for a clean row; do refine a more complex medium packing.
const row=Array.from({length:7},(_,i)=>mk('row'+i,12,3));
const easy=B.planStock(row,inv,{},2);check(easy,row,2);assert.equal(easy.search.mode,'medium');assert.equal(easy.search.extraPasses,0);
const mixed=[[44,5],[10,3],[5,5],[4,3],[42,5],[52,3],[16,5]].map(([w,h],i)=>mk('mixed'+i,w,h));
const hard=B.planStock(mixed,inv,{},2);check(hard,mixed,2);assert.ok(hard.search.extraPasses>0);
assert.equal(hard.unassigned.length,0);
// Real larger selection: preserve completeness without exhaustive search.
const real=p.units.flatMap(u=>u.parts.filter(v=>Number.isInteger(v[2])&&Number.isInteger(v[3])&&Math.min(v[2],v[3])>=2&&!v[1].includes('superseded')&&p.grain[u.id+':'+v[0]]).map(v=>({key:u.id+':'+v[0],id:v[0],w:v[2],h:v[3],grain:p.grain[u.id+':'+v[0]].axis,material:v[4]===3?'thick':'thin',count:1})));
const batch=real.slice(0,90),large=B.planStock(batch,stock,{},2);check(large,batch,2);
assert.equal(large.search.mode,'large');assert.equal(large.search.straightComplete,false);assert.equal(large.unassigned.length,0);
const full=B.planStock(real,stock,{},2);check(full,real,2);assert.ok(full.unassigned.length<=32);
assert.equal(B.planStock(real,stock,{},2).cacheHit,true);
console.log('Passed adaptive straight-cut small search, fast compact medium, refinement, bounded large catalogue, cached upgrades and strict incumbent retention.');
