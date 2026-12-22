import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop});return nodes.get(id)},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','fs','return (async()=>{'+source+`
{const stages=[37,38,39,63,41,40,64,42,43];
assert.deepEqual(architectureIndices('gardenFrame'),stages);
assert.equal(p.version,11);
assert.deepEqual(p.architecture.prerequisites[37],[36]);
assert.deepEqual(p.architecture.prerequisites[63],[38,39]);
assert.deepEqual(p.architecture.prerequisites[41],[63]);
assert.deepEqual(p.architecture.prerequisites[40],[36,41]);
assert.deepEqual(p.architecture.prerequisites[64],[40]);
for(const i of [42,43])assert.deepEqual(p.architecture.prerequisites[i],[64]);
assert.equal(p.architecture.buildSnapshot.completedSteps.includes(63),false);
assert.equal(p.architecture.buildSnapshot.completedSteps.includes(64),false);
const wood=gardenInstalledFrames(false),installed=gardenInstalledFrames(true),cards=installed.filter(q=>q.kind==='frameReinforcement');
assert.equal(wood.length,8);assert.equal(cards.length,8);
const part=k=>wood.find(q=>q.key===k);
const nom=p.architecture.finishToday.nominal;
for(const [prefix,L] of [['GL',nom.leftSpan],['GB',nom.backSpan]]){
 for(const k of [1,2]){const q=part(prefix+k);assert.ok(q.size.includes(L));}
 for(const k of [3,4])assert.equal(part(prefix+k).size[2],nom.stile);
}
assert.equal(part('GL1').x+3,part('GB1').x);
assert.equal(part('GB1').x+part('GB1').size[0],bg.backWallX);
assert.equal(part('GL1').z,0);assert.equal(part('GB1').z,0);
for(const c of cards){
 assert.equal(c.profile.length,3);
 if(c.owner==='gardenLeft'){assert.equal(c.x,bg.gardenX);assert.ok(c.y>=0,'GL3 card cannot block GB contact');}
 else assert.equal(c.y,0);
}
assert.deepEqual(gardenTriangles(true).filter(v=>v.clip).map(v=>v.side),[15,15]);
const braces=gardenInstalledBraces(),flat=braces[2],foot=braces[3];
assert.equal(braces.length,4);
assert.equal(flat.x+flat.size[0]/2,bg.dividerX);
const panel=finishShell(22).find(q=>q.key==='Back plastic');
assert.ok(panel.x+panel.size[0]<flat.x,'flat rear splice does not overlap plastic');
assert.ok(foot.x>=bg.x&&foot.y+foot.size[1]<=bg.y+baseD&&foot.z===0);
assert.equal(foot.y,part('GL1').y+part('GL1').size[1]);
assert.equal(gardenFrameScene(37).patches.length,0);
for(const i of [38,39])assert.equal(gardenFrameScene(i).patches.length,4);
assert.equal(gardenFrameScene(63).patches.length,8);
assert.equal(gardenFrameScene(41).patches.length,0);
assert.equal(gardenFrameScene(40).patches.length,8);
assert.equal(gardenFrameScene(64).patches.length,5);
assert.equal(gardenFrameScene(42).objects.filter(q=>q.kind==='glass').length,1);
assert.equal(gardenFrameScene(43).objects.filter(q=>q.kind==='glass').length,2);
for(const i of [42,43])assert.ok(gardenFrameScene(i).objects.some(q=>q.kind==='tape'));
const prior=JSON.stringify([saved.architectureDone,saved.cut,saved.remainingPlans,saved.cutLayouts]);
for(const stage of stages){
 for(const angle of [-160,-28,40,145]){
  const art=gardenFrameDrawing(stage,{angle,tilt:42});
  assert.ok(art.includes('<svg')&&!/NaN|Infinity/.test(art),stage);
  if(process.env.GARDEN_SVG_DIR&&angle===-28)fs.writeFileSync(process.env.GARDEN_SVG_DIR+'/'+stage+'.svg',art);
 }
 sceneSelection='gardenFrame';guideMode='architecture';(saved.architectureStep??={}).gardenFrame=stage;
 const markup=architectureGuide('gardenFrame');
 assert.ok(markup.includes('data-camera="left"')&&markup.includes('data-guide-art'));
 assert.ok(markup.includes(esc(p.guideCoaching.architecture[stage].why)));
}
assert.equal(JSON.stringify([saved.architectureDone,saved.cut,saved.remainingPlans,saved.cutLayouts]),prior);
const remaining=remainingItems(),squares=remaining.filter(a=>/^C:GARDEN-.*-TRI/.test(a.key));
assert.equal(squares.length,4);assert.ok(squares.every(a=>a.w===18&&a.h===18&&a.shape==='diagonal'&&remainingReady(a)));
for(const id of ['GARDEN-BRACE1','GARDEN-BRACE2'])assert.ok(remainingReady(remaining.find(a=>a.key==='C:'+id)),id+' is a final size, ready to cut');
assert.ok(gardenGather('gardenFrame').includes('HARDWARE:garden-foot'));
assert.ok(architecturePartList(63,p.architecture.steps[63]).includes('C:GARDEN-LEFT-TRI1'));
assert.ok(architecturePartList(64,p.architecture.steps[64]).includes('Existing wooden cube'));
assert.ok(gardenRearCardDetail().includes('GB contact strip'));
console.log('Passed garden-frame order, wood contacts, eight triangles, rear join clearance, braces, supported foot, tape order, rotatable illustrations, card-cut sizes and unchanged physical records.');
}
})()`)(assert,fs);
