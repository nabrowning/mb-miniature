import fs from 'node:fs';
import assert from 'node:assert/strict';
const nodes=new Map(),records=new Map();
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
const noop=()=>{};
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop});return nodes.get(id)},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
globalThis.alert=msg=>{throw new Error(msg)};globalThis.confirm=()=>true;
await Function('assert','return (async()=>{'+source+`
page='cut';board='sinkUpgrade';sheet=0;row='all';unit='all';
const coordinates=()=>JSON.stringify(parts().out.map(({key,x,y,w,h})=>[key,x,y,w,h]));
const checkScrap=(gap,expected)=>{
 const g=parts(),sh=g.sheets[0],size=sheetSize(sh);
 assert.equal(sh.gap,gap);
 assert.deepEqual(size,expected);
 assert.deepEqual(footprint(g.out),size);
 assert.equal(g.out.length,6);
 assert.deepEqual(g.out.map(a=>a.key).sort(),p.sink.upgradeBoard.parts.map(k=>'S:'+k).sort());
 for(const a of g.out){
  assert.equal(a.grain.axis,'x');assert.equal(a.w,a.originalW);assert.equal(a.h,a.originalH);
  assert.ok([a.x,a.y,a.w,a.h].every(Number.isInteger));
  assert.ok(a.x>=0&&a.y>=0&&a.x+a.w<=size[0]&&a.y+a.h<=size[1]);
  for(const b of g.out)if(a!==b)assert.ok(a.x+a.w+gap<=b.x||b.x+b.w+gap<=a.x||a.y+a.h+gap<=b.y||b.y+b.h+gap<=a.y);
 }
 assert.ok(cutting().includes('Find a scrap at least '+scrapSizeText(size)));
 assert.deepEqual(objectBoards('S').find(g=>g.board==='sinkUpgrade').size,size);
 assert.deepEqual(catalogBoards(findItem('S:SN1')).find(g=>g.b==='sinkUpgrade').size,size);
};
checkScrap(1,[91,37]);
const initial=coordinates(),otherRecords=Object.fromEntries(Object.entries(saved.cutLayouts).filter(([k])=>k!=='sinkUpgrade:0'));
setPreferredGap(2);assert.equal(coordinates(),initial);
assert.ok(repackOriginalSheet());checkScrap(2,[92,39]);
const two=coordinates();
setPreferredGap(3);assert.equal(coordinates(),two);
assert.ok(repackOriginalSheet());checkScrap(3,[93,41]);
const three=coordinates();
restoreLayoutHistory('undo');checkScrap(2,[92,39]);assert.equal(coordinates(),two);
restoreLayoutHistory('redo');checkScrap(3,[93,41]);assert.equal(coordinates(),three);
assert.deepEqual(Object.fromEntries(Object.entries(saved.cutLayouts).filter(([k])=>k!=='sinkUpgrade:0')),otherRecords);
const record=JSON.stringify(saved.cutLayouts[layoutKey()]);
saved.cut['S:SN1']=true;save();
assert.equal(repackOriginalSheet(1),false);
layoutPreview=true;layoutPreviewGap=2;
const preview=parts();assert.equal(preview.sheets[0].gap,2);
assert.deepEqual(footprint(preview.out),sheetSize(preview.sheets[0]));
assert.ok(layoutToolbar().includes('Reference only'));
layoutPreview=false;
assert.equal(coordinates(),three);assert.equal(JSON.stringify(saved.cutLayouts[layoutKey()]),record);
assert.ok(saved.cut['S:SN1']);
globalThis.expectedSink=three;
for(const [id] of boardTypes){
 board=id;if(!scrapBoard())continue;
 const raw=rawParts();
 for(const [i] of raw.sheets.entries()){
  const items=raw.out.filter(a=>a.sheet===i);if(!items.length)continue;
  for(const gap of [1,2,3]){
   const plan=planScrap(items,gap,stock());assert.ok(plan,id+' '+gap);
   assert.deepEqual(plan.out.map(a=>a.key).sort(),items.map(a=>a.key).sort());
   for(const a of plan.out){
    const original=items.find(b=>b.key===a.key);
    assert.deepEqual([a.w,a.h,a.grainRotated],[original.w,original.h,original.grainRotated]);
    assert.ok(a.x>=0&&a.y>=0&&a.x+a.w<=plan.size[0]&&a.y+a.h<=plan.size[1]);
    for(const b of plan.out)if(a!==b)assert.ok(a.x+a.w+gap<=b.x||b.x+b.w+gap<=a.x||a.y+a.h+gap<=b.y||b.y+b.h+gap<=a.y,id+' overlap');
   }
  }
 }
}
console.log('Passed all active scrap boards at all three gaps.');
console.log('Passed sink: 91×37 → 92×39 → 93×41, complete grain-safe parts, matching board diagrams, undo/redo, protected preview, no other sheet changes.');
})()`)(assert);
await Function('assert','return (async()=>{'+source+`
page='cut';board='sinkUpgrade';sheet=0;
assert.equal(parts().sheets[0].gap,3);
assert.deepEqual(sheetSize(parts().sheets[0]),[93,41]);
assert.equal(JSON.stringify(parts().out.map(({key,x,y,w,h})=>[key,x,y,w,h])),globalThis.expectedSink);
assert.ok(saved.cut['S:SN1']);
console.log('Passed reload of resized scrap with cut progress.');
})()`)(assert);
