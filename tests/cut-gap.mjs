import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../packing.js';
const nodes=new Map(),records=new Map();
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
const noop=()=>{};
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop});return nodes.get(id)},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
globalThis.alert=noop;globalThis.confirm=()=>true;
await Function('assert','return (async()=>{'+source+`
assert.equal(preferredGap(),1);
assert.deepEqual(cutGaps,[1,2,3]);
const gapTestCoords=()=>JSON.stringify(parts().out.map(({key,sheet,x,y,w,h})=>[key,sheet,x,y,w,h]));
const gapTestCheck=(pieces,w,h,gap)=>{
 for(const a of pieces){
  assert.ok([a.x,a.y,a.w,a.h].every(Number.isInteger));
  assert.ok(a.x>=0&&a.y>=0&&a.x+a.w<=w&&a.y+a.h<=h,a.key);
  for(const b of pieces)if(a!==b)assert.ok(a.x+a.w+gap<=b.x||b.x+b.w+gap<=a.x||a.y+a.h+gap<=b.y||b.y+b.h+gap<=a.y,a.key+' / '+b.key);
 }
};
const all=remainingItems();
saved.remainingStock={...saved.remainingStock,card:[200,280,'none'],thick:[304,304,'y']};
saved.remainingSizes={...saved.remainingSizes,'C:C4':[20,130],'C:BIRD-FRAME1':[58,108],'C:BIRD-FRAME2':[58,108],'M:GL1':[153,10]};
const originalRecords=JSON.stringify(saved.cutLayouts);
for(const kind of ['wood','card']){
 remainingMaterial=kind;page='remaining';
 let prior;
 for(const gap of [1,2,3]){
  setPreferredGap(gap);
  if(prior)assert.equal(JSON.stringify(saved.remainingPlans[kind]),prior);
  assert.ok(remainingPage().includes('value="'+gap+'" selected'));
  const plan=repackRemaining(kind);
  assert.equal(plan.gap,gap);
  if(prior)assert.equal(JSON.stringify(saved.remainingHistory[kind][0]),prior);
  assert.ok(plan.sheets.length>0);
  const found=[],current=remainingItems();
  for(const sh of plan.sheets){
   assert.equal(sh.gap,gap);gapTestCheck(sh.pieces,...sh.size,gap);
   for(const a of sh.pieces){
    const item=current.find(v=>v.key===a.key);found.push(a.key);
    assert.equal(item.material,sh.material);
    assert.deepEqual([a.w,a.h],a.rotated?[item.h,item.w]:[item.w,item.h]);
    if(sh.material!=='card')assert.equal(a.rotated?(item.grain==='x'?'y':'x'):item.grain,sh.axis);
   }
  }
  assert.deepEqual([...found,...plan.unfit].sort(),current.filter(a=>(kind==='card')===(a.material==='card')&&remainingReady(a)).map(a=>a.key).sort());
  assert.ok(remainingPage().includes(' · '+gap+' mm gaps · checks never move pieces'));
  const k=found[0];prior=JSON.stringify(plan);setRemainingCut(k,true);
  assert.equal(JSON.stringify(saved.remainingPlans[kind]),prior);setRemainingCut(k,false);
 }
}
assert.equal(JSON.stringify(saved.cutLayouts),originalRecords);
page='cut';unit='all';row='all';
let candidate;
for(const [id] of boardTypes){
 board=id;if(!layoutEligible()||board==='sinkFrame')continue;
 const g=parts();
 for(const [i,sh] of g.sheets.entries()){
  const items=g.out.filter(a=>a.sheet===i);
  if(items.length>1&&sh.optimized&&!layoutFrozen(items,i)&&packCutRows(items,...stock(),3)){candidate=[id,i];break}
 }
 if(candidate)break;
}
assert.ok(candidate,'at least one eligible sheet can fit 3 mm gaps');
[board,sheet]=candidate;
const initial=gapTestCoords(),prev=JSON.stringify(saved.cutLayouts);
setPreferredGap(3);
assert.equal(gapTestCoords(),initial);
assert.equal(JSON.stringify(saved.cutLayouts),prev);
assert.ok(layoutToolbar().includes('at 3 mm'));
assert.ok(repackOriginalSheet());
assert.equal(parts().sheets[sheet].gap,3);gapTestCheck(parts().out.filter(a=>a.sheet===sheet),...sheetSize(parts().sheets[sheet]),3);
const three=gapTestCoords();
assert.equal(JSON.parse(localStorage.getItem('mb-miniature-v1')).cutLayouts[layoutKey()].gap,3);
setPreferredGap(2);assert.equal(gapTestCoords(),three);
assert.ok(repackOriginalSheet());
assert.equal(parts().sheets[sheet].gap,2);gapTestCheck(parts().out.filter(a=>a.sheet===sheet),...sheetSize(parts().sheets[sheet]),2);
restoreLayoutHistory('undo');assert.equal(parts().sheets[sheet].gap,3);assert.equal(gapTestCoords(),three);
restoreLayoutHistory('redo');assert.equal(parts().sheets[sheet].gap,2);
const fixed=gapTestCoords();saved.cutLayoutLocks??={};saved.cutLayoutLocks[layoutKey()]=true;
assert.equal(repackOriginalSheet(3),false);assert.equal(gapTestCoords(),fixed);
delete saved.cutLayoutLocks[layoutKey()];
saved.protocol??={};saved.protocol[layoutKey()]={0:true};
assert.equal(repackOriginalSheet(3),false);assert.equal(gapTestCoords(),fixed);
delete saved.protocol[layoutKey()];
const k=parts().out.find(a=>a.sheet===sheet).key;saved.cut[k]=true;
assert.equal(repackOriginalSheet(3),false);assert.equal(gapTestCoords(),fixed);
const old=JSON.stringify(saved.cutLayouts);
layoutPreview=true;layoutPreviewGap=3;
assert.equal(parts().sheets[sheet].gap,3);gapTestCheck(parts().out.filter(a=>a.sheet===sheet),...sheetSize(parts().sheets[sheet]),3);
assert.ok(layoutToolbar().includes('Reference only'));
assert.equal(repackOriginalSheet(),false);
layoutPreview=false;assert.equal(gapTestCoords(),fixed);assert.equal(JSON.stringify(saved.cutLayouts),old);
assert.equal(saved.cut[k],true);
assert.equal(packCutRows([{key:'a',w:10,h:10},{key:'b',w:10,h:10}],22,10,3),null);
assert.equal(normalizeGap(4),1);
globalThis.gapReloadBoard=board;globalThis.gapReloadSheet=sheet;globalThis.gapReloadCoords=fixed;
console.log('Passed all three spacings on wood/card, complete pieces and grain, gap preference immutability, explicit repack, undo/redo, failure, lock/cut/mark protection, and preview.');
})()`)(assert);

await Function('assert','return (async()=>{'+source+`
page='cut';board=globalThis.gapReloadBoard;sheet=globalThis.gapReloadSheet;
assert.equal(preferredGap(),2);assert.equal(parts().sheets[sheet].gap,2);
assert.equal(JSON.stringify(parts().out.map(({key,sheet,x,y,w,h})=>[key,sheet,x,y,w,h])),globalThis.gapReloadCoords);
assert.equal(saved.remainingPlans.wood.gap,3);
assert.equal(saved.remainingPlans.card.gap,3);
console.log('Passed reload: 2 mm saved original sheet, 3 mm remaining layouts and preference preserved.');
})()`)(assert);
