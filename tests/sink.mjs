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
records.set('mb-miniature-v1',JSON.stringify({layoutVersion:11,sinkRevision:2,work:{steps:{'S:0':{done:true},'S:4':{done:true},'S:6':{done:true},'B:0':{done:true}},availability:{}},cut:{'S:SB1':true,'S:S4a':true},cutLayouts:{},buildGuideRevision:3,joineryRevision:1,backCounterDoorRevision:2,done:{},edits:{}}));
const source=fs.readFileSync('app.js','utf8');
await Function('assert','return (async()=>{'+source+`

assert.equal(p.sink.revision,3);
assert.ok(saved.cut['S:SB1']&&saved.cut['S:S4a']);
assert.ok(saved.historicalSinkProgress.steps['S:4'].done);
assert.ok(workDone('S:0'));assert.ok(!workDone('S:4')&&!workDone('S:6'));
assert.ok(!unitBuilt('S'));
const old=p.sink.historical.retired;
for(const k of old){assert.ok(findItem('S:'+k).retired);assert.ok(!remainingItems().some(a=>a.key==='S:'+k));}
const all=remainingItems();
for(const k of p.sink.upgradeBoard.parts){const a=all.find(a=>a.key==='S:'+k);assert.ok(a&&!a.cut&&!a.measure&&remainingReady(a),k);}
board='sinkUpgrade';const pack=rawParts(),[w,h]=stock();assert.equal(pack.out.length,6);
for(const a of pack.out){assert.ok(Math.min(a.w,a.h)>=2&&[a.w,a.h,a.x,a.y].every(Number.isInteger));assert.ok(a.x+a.w<=w&&a.y+a.h<=h);assert.equal(a.grain.axis,'x');for(const b of pack.out)if(a!==b)assert.ok(a.x+a.w+1<=b.x||b.x+b.w+1<=a.x||a.y+a.h+1<=b.y||b.y+b.h+1<=a.y);}
const sh=assemblyShapes('S'),q=k=>sh.find(v=>v.key===k),zTop=k=>q(k).z+q(k).size[2];
assert.deepEqual(q('SN1').size,[39,27,3]);assert.equal(zTop('SN1'),q('SN2').z);
assert.equal(zTop('SN2'),45);assert.equal(zTop('SN3'),48);assert.equal(zTop('SN5'),48);assert.equal(q('SN2').y+q('SN2').size[1],q('S6').y);
assert.equal(q('SN6').x-q('SN5').size[0],39);
assert.equal(q('SN4').y-q('SN3').size[1],24);
assert.equal(zTop('S8'),q('SN1').z);assert.equal(zTop('S9'),q('SN1').z);
assert.ok(q('SP1').y+q('SP1').size[1]<q('S8').y);
assert.ok(q('SC1').shape==='clayBowl');assert.ok(!sh.some(a=>/^SB[1-5]$/.test(a.key)));
for(const i of [4,5,6,13]){const step=p.buildGuide.guides.S[i];for(const f of step.glue){const ctx=glueContext('S',step,q(f.piece),f,sh);assert.ok(ctx.mates.length&&ctx.regions.length,i+' '+f.piece+' '+f.face);}}
for(const [i,step] of p.buildGuide.guides.S.entries()){
 assert.ok(resultPreview('S',i).includes('<svg'),step.title);
 for(const frame of visualFrames('S',i))assert.ok(visualBody('S',p.buildGuide.guides.S,i,frame).includes('<svg'),step.title+' '+frame.title);
}
assert.ok(prepGuide('S',true).includes('Air-dry clay'));assert.ok(prepGuide('S',true).includes('Decorative drainpipe'));
assert.ok(!objectBoards('S').flatMap(g=>g.hit).some(v=>old.includes(v.id)));
console.log('Passed big sink geometry, edge glue contacts, relocation, isolated cuts, retired plans, progress migration and all visual steps');
})()`)(assert);
