// Render and state smoke test. No layout engine or browser events.
import fs from 'node:fs';
import '../print-batch.js';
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
assert.equal(sceneSelection,'B');assert.equal(visualIndex('B',12),0);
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

assert.equal(bg.gardenX+bg.gardenW,bg.dividerX);
assert.equal(bg.dividerX+3,bg.kitchenX);
assert.equal(bg.kitchenX+bg.kitchenW,bg.rightWallX);
assert.equal(bg.backWallX+bg.backWallW,bg.rightWallX+3);
assert.ok(bg.rightWallX+3<=bg.x+baseW);
assert.equal(architectureObject('BASE2'),'mainBase');
assert.equal(architectureObject('BD1'),'gardenDoor');
assert.ok(catalogBoards(findItem('M:BASE2')).length);
assert.ok(catalogBoards(findItem('M:BD1')).length);
assert.ok(architectureDrawing('facade').includes('<svg'));
assert.ok(floor().includes('17 × 6½ in BASE'));
board='baseBoard';assert.equal(rawParts().unfit.length,0);
board='walls';assert.equal(rawParts().unfit.length,0);assert.ok(rawParts().out.every(isCut));
board='wallTrim';assert.equal(rawParts().unfit.length,0);assert.equal(rawParts().out.length,1);assert.equal(rawParts().out[0].key,'M:BD1');assert.equal(isCut(rawParts().out[0]),true);
assert.equal(architectureIndices('facade')[0],22);
assert.equal(architectureIndices('facade').at(-1),45);
assert.equal(new Set(p.architecture.stepOrder).size,p.architecture.stepOrder.length);
for(const [i,pre] of Object.entries(p.architecture.prerequisites))for(const n of pre)assert.ok(architectureOrderNumber(n)<architectureOrderNumber(+i));
assert.equal(p.architecture.stepOrder.find(i=>!p.architecture.steps[i].optional&&!saved.architectureDone?.[i]&&!architecturePrerequisites(i).length),62);
for(const i of p.architecture.buildSnapshot.completedSteps)assert.equal(saved.architectureDone[i],true);
for(const i of [48,49,52,53,54,36,62])assert.ok(!saved.architectureDone[i]);
assert.ok(architectureOrderWarning(36).includes('Check the rear corner tie'));
assert.equal(sceneProgress('kitchenFloor').done,true);assert.equal(sceneProgress('gardenFloor').done,false);
assert.ok(projectBuildOrder().includes('data-order-object="gardenDoor"'));
assert.ok(referenceGallery('facade').includes('cardstock-layout.jpg'));assert.ok(referenceGallery('facade').includes('cardstock-m1-trimmed.jpg'));
assert.ok(referenceGallery('gardenDoor').includes('Actual build photos'));
assert.equal(p.referencePhotos.length,20);
assert.ok(cardstockGuide('facade').includes('edge-to-edge'));
const lining=linerShapes('full',0,3);
const c1=lining.find(v=>v.key.startsWith('C1')),c2=lining.find(v=>v.key.startsWith('C2'));
assert.equal(c1.x+c1.size[0],c2.x);
assert.equal(c1.z,c2.z);assert.equal(c1.size[2],c2.size[2]);

assert.equal(buildNumber('R'),10);
assert.ok(objectPicker().includes('10 · Open shelf counter'));
assert.ok(projectBuildOrder().includes('#10 · Open shelf counter'));
for(const i of p.architecture.stepOrder){const markup=architectureDrawing(p.architecture.steps[i].object,'',false,i);assert.ok(markup.includes('<svg'),i);assert.ok(!/NaN|Infinity/.test(markup),i);const c=p.guideCoaching.architecture[i];assert.ok(c.why&&c.doNow&&c.align&&c.precision&&c.done,i);const a=withGuideCamera(()=>architectureVisual(i));guideCameraAngle=45;const b=withGuideCamera(()=>architectureVisual(i));resetGuideCamera();assert.notEqual(a,b,'Architecture rotation '+i);assert.ok(!/NaN|Infinity/.test(b),i);}
for(const open of [false,true]){const sh=finishShell(22,open);assert.ok(sh.some(q=>q.key==='Bird artwork'&&q.profile));assert.ok(sh.some(q=>q.key==='Window art inset'&&q.y>-3&&q.y+q.size[1]<0));assert.ok(sh.some(q=>q.key==='Craft-stick extension'));assert.ok(sh.every(q=>q.size.every(v=>v>0)));}
for(const m of ['cutaway','full','none']){mode=m;assert.ok(scene().includes('data-scene-object="R" data-build-number="10"'));}
mode='cutaway';
for(const floorState of ['lifted','hidden','fitted']){structureView=true;structureFloors=floorState;const markup=scene();assert.ok(markup.includes('data-structure-layer="backing"'));assert.ok(!/NaN|Infinity/.test(markup));if(floorState==='hidden')assert.ok(!markup.includes('data-structure-layer="floor"'));}structureView=false;
let frames=0,locations=0;
for(const [uid,steps] of Object.entries(p.buildGuide.guides)){
 for(const [i,step] of steps.entries()){
  saved.assemblySteps[uid]=i;
  for(const phase of visualFrames(uid,i).keys()){
   saved.visualPhase[uid]={step:i,phase};
   const html=assemblyGuide(uid);
   assert.ok(html.includes('data-visual-step="1"'));
   assert.ok(html.includes('data-browse="'+uid+'"'));
   assert.ok(html.includes('data-guide-art'),uid+':'+i+':'+phase);
   assert.ok(html.includes('data-camera="left"'));
   assert.ok(!/NaN|Infinity/.test(html),uid+':'+i+':'+phase);
   assert.ok(stepCoach(uid,i).why&&stepCoach(uid,i).align&&stepCoach(uid,i).precision,uid+':'+i);
   const frame=visualFrames(uid,i)[phase];const a=withGuideCamera(()=>visualBodyGeometry(uid,steps,i,frame));guideCameraAngle=45;const b=withGuideCamera(()=>visualBodyGeometry(uid,steps,i,frame));resetGuideCamera();assert.notEqual(a,b,'Furniture rotation '+uid+':'+i+':'+phase+' '+frame.kind);assert.ok(!/NaN|Infinity/.test(b),uid+':'+i+':'+phase);frames++;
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
// The instruction sequence is independent of physical status across every furniture guide.
for(const [uid,steps] of Object.entries(p.buildGuide.guides)){
 for(const i of steps.keys()){
  assert.equal(adjacentGuideStep(uid,i,-1),i>0?i-1:undefined,uid+':'+i);
  assert.equal(adjacentGuideStep(uid,i,1),i+1<steps.length?i+1:undefined,uid+':'+i);
  assert.ok(guideStepSelect(uid,i).includes('<option value="'+i+'" selected>'));
 }
}
workOpen('E:0');
const guideNode=$('assemblyGuide');guideNode.contains=()=>false;
const physicalSnapshot=()=>JSON.stringify([saved.work,saved.cut,saved.remainingPlans]);
let physical=physicalSnapshot();
advanceVisual('E',1);
assert.equal(guideIndex('E'),1);
assert.equal(workStatus('E:1').base,'blocked');
assert.equal(physicalSnapshot(),physical);
advanceVisual('E',-1);assert.equal(guideIndex('E'),0);
assert.ok(recordChecklistStep('E:0','done'));
workOpen('E:1');
physical=physicalSnapshot();
advanceVisual('E',-1);
assert.equal(guideIndex('E'),0);
assert.equal(guideMode,'reference');
assert.ok(!assemblyGuide('E').includes('data-visual-step="1" disabled'));
advanceVisual('E',1);assert.equal(guideIndex('E'),1);assert.equal(guideMode,'active');
assert.equal(physicalSnapshot(),physical);
workDefer('E:3','later');physical=physicalSnapshot();
goGuideStep('E',3,0);assert.equal(guideIndex('E'),3);assert.equal(workStatus('E:3').status,'deferred');
goGuideStep('E',5,visualFrames('E',5).length-1);
assert.ok(assemblyGuide('E').includes('Checklist →'));
advanceVisual('E',1);assert.equal(guideMode,'');assert.equal(physicalSnapshot(),physical);
const sample=remainingItems().find(a=>a.key==='E:E1');const fixture={size:[304,304],axis:'x',material:'thick',gap:2,pieces:[{key:sample.key,id:sample.id,name:sample.name,w:58,h:3,x:17,y:9}]};const snapshot=JSON.stringify(saved.remainingPlans);const tip=remainingLayoutInfo(fixture.pieces[0],sample,fixture,0,false);assert.equal(tip.w,58);assert.equal(tip.x,17);assert.ok(remainingInfoMarkup(tip).includes('17–75 mm'));assert.ok(remainingSheet(fixture,0,0,[sample]).includes('data-remaining-detail'));assert.equal(JSON.stringify(saved.remainingPlans),snapshot);console.log(frames,'frames and',locations,'board links');
console.log('Passed workspace checks for',catalogItems().length,'pieces');
})()`)(assert);
