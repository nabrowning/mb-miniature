// Every garden wall, frame strip and plastic panel size follows the one garden
// floor size (p.floor.garden), and the real floor read from a photo stays
// within 1 mm of it. Fails if a strip, panel, render or step text drifts.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop});return nodes.get(id)},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','fs','return (async()=>{'+source+`
{const [W,D]=p.floor.garden,measured=p.architecture.floorFit.gardenMeasured.mm;
// Real floor vs model: the one place to change if a remeasure moves more than 1 mm.
assert.ok(Math.abs(measured[0]-W)<=1&&Math.abs(measured[1]-D)<=1,'measured garden floor '+measured+' within 1 mm of '+W+' x '+D);
assert.deepEqual([bg.gardenW,bg.depth],[W,D],'base geometry uses the garden floor size');
const wall=k=>p.wallParts.find(v=>v[0]===k),M1=wall('M1');
assert.equal(M1[2],D,'M1 runs the full garden depth');
const n=p.architecture.finishToday.nominal,strip=n.stripWidth,inset=p.architecture.gardenFramePlan.panelInsetExample;
assert.equal(n.H,M1[3],'frames match the fixed wall height');
assert.equal(n.leftSpan,D+3,'left frame spans the floor depth plus the rear frame');
assert.equal(n.backSpan,W,'back frame spans the floor width');
assert.equal(n.stile,n.H-2*strip,'uprights fit between the rails');
const want={GL1:n.leftSpan,GL2:n.leftSpan,GB1:n.backSpan,GB2:n.backSpan,GL3:n.stile,GL4:n.stile,GB3:n.stile,GB4:n.stile};
const wood=gardenInstalledFrames(false);
for(const [k,L] of Object.entries(want)){
 const part=wall(k);assert.deepEqual(part.slice(2,5),[L,strip,3],k+' inventory');
 for(const v of part.slice(2,5))assert.ok(Number.isInteger(v),k+' whole mm');
 assert.ok(strip>=p.material.minimumHandCutWidth,k+' not narrower than the hand-cut minimum');
 assert.equal(p.grain['M:'+k].axis,'x',k+' grain along the strip');
 assert.deepEqual([...wood.find(q=>q.key===k).size].sort((a,b)=>a-b),[3,strip,L].sort((a,b)=>a-b),k+' 3D size matches inventory');
}
const shell=finishShell(22),get=k=>shell.find(q=>q.key===k);
assert.deepEqual(get('Garden floor').size.slice(0,2),[W,D],'3D garden floor');
assert.deepEqual([get('Left plastic').size[1],get('Left plastic').size[2]],[n.leftSpan-2*inset,n.H-2*inset],'left plastic covers its frame opening');
assert.deepEqual([get('Back plastic').size[0],get('Back plastic').size[2]],[n.backSpan-2*inset,n.H-2*inset],'back plastic covers its frame opening');
assert.ok(inset<strip,'plastic edge lands on the wood strip, not in the opening');
const text=JSON.stringify(p.architecture.steps[37]);
for(const s of ['GL '+n.leftSpan+' mm','GB '+n.backSpan+' mm',n.stile+' mm','H='+n.H+' mm'])assert.ok(text.includes(s),'step 37 says '+s);
console.log('Passed garden floor: measured '+measured.join(' x ')+' mm within 1 mm of '+W+' x '+D+'; 8 strips, plastic panels, 3D floor and step text follow it');
}
})()`)(assert,fs);
