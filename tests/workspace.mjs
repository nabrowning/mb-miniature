// Render and state smoke test. No layout engine or browser events.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const nodes=new Map(),records=new Map();
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
const noop=()=>{};
globalThis.document={
 getElementById(id){
  if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',setAttribute:noop,
   addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop});
  return nodes.get(id);
 },
 addEventListener:noop,querySelectorAll:()=>[],querySelector:noop
};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,
 fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','return (async()=>{'+source+`
listMatches();
for(const a of catalogItems()){
 inspect(a);
 assert.ok(results.innerHTML.includes('<h3>'+esc(a.id+' · '+a.name)));
}
input.value='B7';listMatches();
assert.ok(results.innerHTML.startsWith('<button class="hit" data-inspect="B:B7"'));
inspect(findItem('B:B7'));
for(const link of ['data-jump="B:12"','data-board="thinSmall"','B:B12','B:B13','B:B15'])assert.ok(results.innerHTML.includes(link));
workOpen('B:12');
saved.visualPhase.B={step:12,phase:1};
rememberView();workOpen('B:15');returnView();
assert.equal(guideIndex('B'),12);
assert.equal(visualIndex('B',12),1);
page='cut';board='thinSmall';cutFit=false;cutZoom=7;render();
rememberView();workOpen('B:12');returnView();
assert.equal(page,'cut');assert.equal(cutZoom,7);
for(const track of ['paint','cut','sorted']){
 results.onchange({target:{matches:()=>false,dataset:{track},checked:true,closest:()=>({dataset:{record:'B:B7'}})}});
}
assert.equal(summaryFor(findItem('B:B7')),'Cut · Sorted · Painted');
for(const track of ['sand','collect']){
 results.onchange({target:{matches:()=>false,dataset:{track},checked:true,closest:()=>({dataset:{record:'B:B7'}})}});
}
assert.equal(saved.sanded['B:B7'],true);
assert.equal(saved.collected['B:B7'],true);
assert.equal(workDone('B:12'),false);
unit='B';selectedPart='';render();
assert.ok(cutting().includes('data-part="B:B7"'));
assert.ok(!cutting().includes('data-cut="B:B7"'));
saved.showFinishedCuts=true;
assert.ok(cutting().includes('data-cut="B:B7"'));
rememberPlace();page='notes';resumePoint=readPoint();resume();
assert.equal(board,'thinSmall');assert.equal(cutZoom,7);assert.equal(unit,'B');
workOpen('B:12');saved.visualPhase.B={step:12,phase:1};rememberPlace();
page='notes';sceneSelection='';resumePoint=readPoint();resume();
assert.equal(sceneSelection,'B');assert.equal(visualIndex('B',12),1);
const suggestion=workNext('home:-1');
workDefer(suggestion,'cure');
assert.notEqual(workNext('home:-1'),suggestion);
assert.ok(blockers(workStatus(suggestion)).includes('Waiting for glue'));
assert.ok(furnitureDesk('AC',objectBoards('AC')).includes('data-gather'));
for(const id of Object.keys(p.architecture.groups)){
 assert.ok(architectureIndices(id).length,id);
 assert.ok(architectureGuide(id).includes('data-arch-done'),id);
 assert.ok(sceneProgress(id).total>0,id);
}
assert.equal(architectureObject('GF1'),'gardenFloor');
assert.ok(architectureDrawing('kitchenFloor').includes('<svg'));
assert.ok(scene().includes('data-scene-object="kitchenFloor"'));
assert.ok(progressPage().includes('Architecture & floors'));
assert.ok(catalogBoards(findItem('M:BASE1')).length);
assert.ok(p.architecture.status.includes('BASE-FIRST'));
assert.equal(bg.gardenX+bg.gardenW,bg.dividerX);
assert.equal(bg.dividerX+3,bg.kitchenX);
assert.equal(bg.kitchenX+bg.kitchenW,bg.rightWallX);
assert.equal(bg.backWallX+bg.backWallW,bg.rightWallX+3);
assert.equal(architectureObject('BASE2'),'mainBase');
assert.ok(catalogBoards(findItem('M:BASE2')).length);
assert.ok(architectureDrawing('mainBase','',false,19).includes('<svg'));
assert.ok(architectureDrawing('facade').includes('<svg'));
assert.ok(floor().includes('17 × 6½ in BASE'));
board='baseBoard';const baseCuts=rawParts();assert.equal(baseCuts.out.length,2);assert.equal(baseCuts.unfit.length,0);assert.equal(baseCuts.sheets.length,2);
board='walls';assert.equal(rawParts().unfit.length,0);
assert.equal(p.architecture.openings.M1[1].y+p.architecture.openings.M1[1].h,p.wallParts.find(v=>v[0]==='M1')[3]);
assert.equal(architectureIndices('facade')[0],12);
assert.equal(architectureIndices('facade').at(-1),16);
assert.equal(new Set(p.architecture.stepOrder).size,p.architecture.steps.length);
for(const [i,pre] of Object.entries(p.architecture.prerequisites))for(const n of pre)assert.ok(architectureOrderNumber(n)<architectureOrderNumber(+i));
assert.ok(buildNumber('M:M1')>buildNumber('kitchenFloor'));
assert.ok(buildNumber('W')>buildNumber('facade'));
assert.equal(buildNumber('mainBase'),1);
assert.ok(architectureIndices('mainBase').includes(20));
assert.ok(architectureOrderNumber(11)<architectureOrderNumber(5));
assert.ok(architectureOrderNumber(20)<architectureOrderNumber(11));
assert.ok(projectBuildOrder().includes('data-order-object="gardenDoor"'));
assert.ok(architectureOrderWarning(2).includes('Mark shared wall'));
assert.equal(buildNumber('R'),10);
assert.ok(objectPicker().includes('10 · Open shelf counter'));
assert.ok(projectBuildOrder().includes('#10 · Open shelf counter'));
for(const m of ['cutaway','full','none']){mode=m;assert.ok(scene().includes('data-scene-object="R" data-build-number="10"'));}
mode='cutaway';
let frames=0,locations=0;
for(const [uid,steps] of Object.entries(p.buildGuide.guides)){
 for(const [i,step] of steps.entries()){
  saved.assemblySteps[uid]=i;
  for(const phase of visualFrames(uid,i).keys()){
   saved.visualPhase[uid]={step:i,phase};
   const html=assemblyGuide(uid);
   assert.ok(html.includes('data-visual-step="1"'));
   assert.ok(html.includes('data-browse="'+uid+'"'));
   frames++;
  }
 }
}
for(const a of catalogItems()){
 for(const location of catalogBoards(a)){
  board=location.b;sheet=location.hit.sheet;unit=selectedPart=a.key;
  assert.ok(cutting().includes('data-part="'+a.key+'"'),a.key);
  locations++;
 }
}
for(const [key] of tabs){page=key;render()}
console.log(frames,'frames and',locations,'board links');
console.log('Passed workspace checks for',catalogItems().length,'pieces');
})()`)(assert);
