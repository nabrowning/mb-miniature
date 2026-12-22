import fs from 'node:fs';
import assert from 'node:assert/strict';
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
globalThis.document={
 getElementById(id){
  if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',setAttribute:noop,events:{},addEventListener(type,fn){(this.events[type]??=[]).push(fn)},querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop});
  return nodes.get(id);
 },addEventListener:noop,querySelectorAll:()=>[],querySelector:noop
};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
const run=body=>Function('assert','return (async()=>{'+source+'\n'+body+'\n})()')(assert);
await run('');
const key='mb-miniature-v1', prior=JSON.parse(records.get(key));
delete prior.kitchenShellSnapshot;
for(const n of [58,33,34,35,61]){prior.architectureDone[n]=false;prior.architectureSkip[n]=true;}
prior.architectureDone[54]=true;prior.architectureDone[36]=false;prior.architectureSkip[36]=true;
prior.cut['B:B7']=true;prior.work.steps['B:0']={done:true};prior.remainingPlans={wood:{sheets:[],gap:3}};prior.remainingGap=3;
records.set(key,JSON.stringify(prior));
await run(`
 for(const n of [58,33,34,35,61]){assert.equal(saved.architectureDone[n],true);assert.equal(saved.architectureSkip[n],false)}
 assert.equal(saved.architectureDone[54],true);assert.equal(saved.architectureDone[36],false);assert.equal(saved.architectureSkip[36],true);
 assert.ok(!saved.architectureDone[62]);assert.ok(saved.cut['B:B7']);assert.ok(saved.work.steps['B:0'].done);assert.equal(saved.remainingPlans.wood.gap,3);
 assert.equal(sceneProgress('kitchenFloor').done,true);assert.equal(sceneProgress('gardenFloor').done,false);
 assert.equal(suggestedTask().key,'62');
 saved.architectureDone[61]=false;save();
`);
await run("assert.equal(saved.architectureDone[61],false);assert.equal(saved.architectureDone[54],true);assert.equal(saved.remainingPlans.wood.gap,3);");
console.log('Passed kitchen shell snapshot on existing device, isolated progress, layout preservation and editable completion on reload.');
