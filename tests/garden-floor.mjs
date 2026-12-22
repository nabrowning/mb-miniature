// Every garden frame strip, brace and plastic panel size follows the one garden
// floor size (p.floor.garden, the recorded real floor). Those pieces are final:
// never measure-first, always ready to cut and print. Fails if any drifts.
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
// The model's garden floor is the recorded real floor.
assert.deepEqual(measured,[W,D],'garden floor is the recorded '+measured.join(' x ')+' mm floor');
assert.deepEqual([bg.gardenW,bg.gardenDepth],[W,D],'base geometry uses the garden floor size');
assert.equal(bg.gardenX+bg.gardenW,bg.dividerX,'garden floor butts M1');
const wall=k=>p.wallParts.find(v=>v[0]===k),M1=wall('M1');
assert.equal(M1[2],bg.depth,'M1 keeps the kitchen depth');
assert.ok(Math.abs(D-bg.depth)<=1,'garden floor depth within 1 mm of the fixed M1');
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
// Pieces derived from the garden floor are final: never measure-first, always ready.
const braces=gardenInstalledBraces(),items=remainingItems(),printable=printableItems();
const derived=[...Object.keys(want).map(k=>'M:'+k),'C:GARDEN-BRACE1','C:GARDEN-BRACE2'];
for(const key of derived){
 const a=items.find(v=>v.key===key);assert.ok(a,key+' is in the cut list');
 assert.equal(a.measure,false,key+' is not measure-first');
 assert.ok(remainingReady(a),key+' counts as a normal piece to cut');
 assert.ok(printable.find(v=>v.key===key).ready,key+' can go in the print batch');
 assert.ok(!/nominal|fit to actual|measure first|transfer actual|trace height/i.test(a.name+' '+(a.note||'')),key+' text says final');
}
assert.equal(items.find(v=>v.key==='C:GARDEN-BRACE1').h,braces[0].size[2],'folded brace matches the 3D brace height');
assert.equal(items.find(v=>v.key==='C:GARDEN-BRACE2').h,braces[2].size[2],'flat brace matches the 3D brace height');
assert.ok(printAdd('M:GL1')&&printAdd('C:GARDEN-BRACE1'),'print batch accepts the final pieces');
console.log('Passed garden floor: '+W+' x '+D+' mm floor; 8 final strips, 2 braces, plastic panels, 3D floor and step text follow it; none measure-first');
}
})()`)(assert,fs);
