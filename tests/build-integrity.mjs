// Build-content integrity: numbered components, guide piece references and
// sink geometry. Loads app.js with a minimal DOM, like structure.mjs.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const nodes=new Map(),records=new Map();
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
const noop=()=>{};
globalThis.document={
 getElementById(id){
  if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',setAttribute:noop,
   events:{},addEventListener(type,fn){(this.events[type]??=[]).push(fn)},querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop});
  return nodes.get(id);
 },
 addEventListener:noop,querySelectorAll:()=>[],querySelector:noop
};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,
 fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','fs','return (async()=>{'+source+`

const originalProgress=JSON.stringify(saved);
page='full';sceneSelection='';guideMode='';structureView=false;

// Regression: build number 10 (then the kitchen right wall) had no label in the
// default cutaway scene. Every numbered component needs a scene label in the
// cutaway and full-wall views; the no-walls view intentionally hides walls.
const order=p.buildGuide.projectOrder.map(v=>v.id);
for(const m of ['cutaway','full']){
 mode=m;
 const svg=scene(),shown=new Set([...svg.matchAll(/data-scene-object="([^"]+)" data-build-number="(\\d+)"/g)].map(v=>Number(v[2])));
 const missing=order.filter((id,i)=>!shown.has(i+1)).map((id,i)=>buildNumber(id)+' '+id);
 assert.deepEqual(missing,[],m+' view is missing numbered labels');
}
mode='cutaway';
assert.equal(new Set(order).size,order.length,'build order ids are unique');
for(const id of order)assert.notEqual(sceneObject(id).name,'Object',id+' has a scene name');

// Every furniture guide step names real pieces: cut parts, hardware or modeled shapes.
for(const [uid,steps] of Object.entries(p.buildGuide.guides)){
 const u=by(uid),cut=new Map(u.parts.map(v=>[v[0],v])),hw=new Set((p.hardware[uid]||[]).map(v=>v.id)),shapes=new Set(assemblyShapes(uid).map(q=>q.key));
 const known=k=>cut.has(k)||hw.has(k)||shapes.has(k),retired=k=>/superseded/i.test(cut.get(k)?.[1]||'');
 const used=new Set();
 steps.forEach((s,i)=>{
  for(const k of s.parts||[]){assert.ok(known(k),uid+' step '+(i+1)+' names unknown piece '+k);assert.ok(!retired(k),uid+' step '+(i+1)+' uses retired '+k);used.add(k)}
  for(const g of s.glue||[])if(g.piece)assert.ok(known(g.piece),uid+' step '+(i+1)+' glues unknown piece '+g.piece);
 });
 const unused=u.parts.filter(v=>!retired(v[0])&&!used.has(v[0])).map(v=>v[0]);
 assert.deepEqual(unused,[],uid+' has active pieces no step installs');
}

// Architecture: valid step order, prerequisites always earlier in that order.
const steps=p.architecture.steps,arch=p.architecture.stepOrder;
assert.equal(new Set(arch).size,arch.length);
for(const i of arch)assert.ok(steps[i],'architecture step '+i+' exists');
for(const [i,pre] of Object.entries(p.architecture.prerequisites))for(const j of pre){
 if(!arch.includes(Number(i))||!arch.includes(j))continue;
 assert.ok(arch.indexOf(j)<arch.indexOf(Number(i)),'architecture step '+i+' comes after its prerequisite '+j);
}

assert.equal(JSON.stringify(saved),originalProgress,'rendering never changes saved progress');
console.log('Passed build integrity: all '+order.length+' build numbers labelled in cutaway and full views, guide pieces resolve and are all installed, architecture prerequisites ordered');
})()`)(assert,fs);
