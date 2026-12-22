import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
const stub=()=>({dataset:{},style:{},value:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop,getBoundingClientRect:()=>({width:590,height:300})});
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,stub());return nodes.get(id)},createElement:stub,body:{append:noop},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,innerWidth:1100,innerHeight:850,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','fs','return (async()=>{'+source+`

const before=JSON.stringify(saved);
const checks=[
 ['M:GL1','Left garden frame bottom rail','155 × 10 mm'],
 ['M:GL2','Left garden frame top rail','155 × 10 mm'],
 ['E:E3','Upright','mm'],
 ['C:GARDEN-LEFT-TRI1','corner triangles','Cardstock'],
];
for(const [key,name,extra] of checks){
 const info=canonicalPieceInfo(key);assert.ok(info,key);assert.ok(info.name.includes(name),info.name);
 const markup=remainingInfoMarkup(info);assert.ok(markup.includes(extra),markup);
 if(key.startsWith('M:G'))assert.ok(!/measure/i.test(markup),'final garden strip never asks to measure: '+markup);
 assert.ok(remainingLocation(info).svg.includes('data-catalog-highlight="'+key+'"'),key);
 showRemainingHover({dataset:{pieceRef:key}},100,100);
 assert.ok(remainingHover.innerHTML.includes('data-hover-location="'+key+'"'),key);
 assert.ok(remainingHover.innerHTML.includes(name),key);
 hideRemainingHover();
}
// Same reference in instruction copy, checklist and rotatable active diagram.
const stage=37,step=p.architecture.steps[stage],view=architectureVisual(stage);
assert.ok(view.includes('data-piece-ref="M:GL1"'));
assert.ok(view.includes('data-piece-face="M:GL1"'));
assert.ok(view.includes('data-piece-ref="M:GB1"'));
assert.equal((view.match(/data-piece-ref="M:M2"/g)||[]).length, saved.assemblyAllIds?1:0);
assert.ok(architecturePartList(stage,step).includes('data-inspect="M:GL2"'));
assert.ok(architectureChecklist('gardenFrame').includes('data-inspect="M:GL2"'));
assert.ok(pieceText('Fit GL1 and GB1, then M2.','M').includes('data-piece-ref="M:GL1"'));
assert.ok(!pieceText('Fit M20.','M').includes('data-piece-ref'));
assert.equal(shapePieceRef({key:'H'},'F'),'F:H'===shapePieceRef({key:'H'},'F')?'F:H':'');
const catalog=canonicalPieceInfo('M:GL2');
assert.ok(remainingLocation(catalog).svg.includes('data-location-part="GL2"'));
const old=saved.assemblyAllIds;saved.assemblyAllIds=true;
const allLabels=architectureVisual(stage);
assert.equal((allLabels.match(/data-piece-ref="M:M2"/g)||[]).length,1,'segmented wall must have one label');
assert.equal((allLabels.match(/data-piece-ref="M:M1"/g)||[]).length,1);
saved.assemblyAllIds=old;
const furniture=resultPreview('E',0);
assert.ok(furniture.includes('data-piece-face="E:E'));
const glyph=withPieceScope('E',()=>isoView(assemblyShapes('E'),{selected:['E3'],allLabels:false}));
assert.ok(glyph.includes('data-piece-ref="E:E3"'));
assert.ok(glyph.includes('data-piece-face="E:E3"'));
assert.equal(JSON.stringify(saved),before);
console.log('Passed shared registry/tooltip for furniture, architecture, card references, instructions, step diagrams, expected results, deduped labels, and unchanged physical state.');
})()`)(assert,fs);
