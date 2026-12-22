// The eight window trim pieces are final sizes from the M2 hole (read from the ruler
// photos): never measure-first, always ready to cut and print. Fails if one drifts.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop});return nodes.get(id)},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','fs','return (async()=>{'+source+`
{const hole=p.architecture.finishToday.preview.window,trimW=p.architecture.finishToday.nominal.windowTrim;
const sides=hole.height+trimW,rails=hole.width-trimW;
for(const v of [hole.width,hole.height,sides,rails])assert.ok(Number.isInteger(v)&&v>0,'whole mm');
const want={LEFT:sides,RIGHT:sides,TOP:rails,BOTTOM:rails};
const items=remainingItems(),printable=printableItems(),ids=[];
for(const face of ['KITCHEN','OUTSIDE'])for(const [edge,L] of Object.entries(want)){
 const key='C:WIN-'+face+'-'+edge;ids.push(key);
 const a=items.find(v=>v.key===key);assert.ok(a,key+' is in the cut list');
 assert.equal(a.measure,false,key+' is not measure-first');
 assert.deepEqual([a.w,a.h],[trimW,L],key+' is '+trimW+' x '+L+' mm from the hole');
 assert.equal(a.grain,'y',key+' grain along its length');
 assert.equal(a.material,'thin',key+' is thin wood');
 assert.ok(remainingReady(a),key+' counts as a normal piece to cut, not under need measurements');
 assert.ok(remainingMeasured(a),key+' needs no measure-size box');
 assert.ok(printable.find(v=>v.key===key).ready,key+' can go in the print batch');
 assert.ok(!/measure first|nominal|fit to actual|measure the actual/i.test(a.name+' '+(a.note||'')),key+' text says final');
 assert.ok(printAdd(key),key+' is accepted by the print batch');
}
// Kitchen and outside faces use the same lengths, edge for edge.
for(const edge of Object.keys(want))assert.equal(items.find(v=>v.key==='C:WIN-KITCHEN-'+edge).h,items.find(v=>v.key==='C:WIN-OUTSIDE-'+edge).h,edge+' same on both faces');
// Butt corners are what the 3D model draws: side strips run the full height, rails fit between them.
// The 3D model draws the same sizes, so the piece highlight matches the cut list.
const shell=finishShell(14,false).filter(q=>q.owner==='kitchenWindow'&&q.kind==='trim');
for(const q of shell){const edge=q.key==='Window side trim'?'LEFT':'TOP',L=want[edge];assert.deepEqual([...q.size].sort((x,y)=>x-y),[.8,trimW,L].sort((x,y)=>x-y),q.key+' 3D size matches the cut list')}
assert.equal(shell.length,8,'eight trim strips in the model');
assert.ok(!items.some(v=>/WIN-/.test(v.key)&&v.measure),'no window trim piece is measure-first');
console.log('Passed window trim: hole '+hole.width+' x '+hole.height+' mm; sides 6 x '+sides+', rails 6 x '+rails+', same on both faces; none measure-first');
}
})()`)(assert,fs);
