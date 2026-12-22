// Render and state smoke test. No layout engine or browser events.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const nodes=new Map(),records=new Map();
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
const noop=()=>{};
globalThis.document={
 getElementById(id){
  if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',setAttribute:noop,
   events:{},addEventListener(type,fn){(this.events[type]??=[]).push(fn)},querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop});
  return nodes.get(id);
 },
 addEventListener:noop,querySelectorAll:()=>[],querySelector:noop
};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,
 fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','fs','return (async()=>{'+source+`

const originalProgress=JSON.stringify(saved);
page='full';sceneSelection='';guideMode='';
assert.ok(scene().includes('data-scene-object="F"'));
assert.ok($('panel').innerHTML.includes('Walls &amp; floors'));
const click=(key,value)=>{
 const button={dataset:{key,value},closest:s=>s==='[data-key]'||s==='button'?button:null,hasAttribute:()=>false,matches:()=>false};
 for (const handler of $('panel').events.click) handler({target:button});
};
click('structureView','structure');
assert.equal(structureView,true);
assert.ok($('panel').innerHTML.includes('aria-pressed="true" class="active">Walls &amp; floors'));
click('structureFloors','hidden');assert.equal(structureFloors,'hidden');
click('structureWalls','open');assert.equal(structureWalls,'open');
click('structureFloors','lifted');click('structureWalls','full');
const lifted=structureShapes(), fitted=structureShapes('fitted'), hidden=structureShapes('hidden'), open=structureShapes('hidden','open');
assert.equal(lifted.filter(q=>q.kind==='floor').length,3);
assert.ok(lifted.some(q=>q.key==='Craft-stick floor extension'&&q.size[0]===bg.extensionW));
assert.equal(hidden.filter(q=>q.kind==='floor').length,0);
assert.equal(fitted.filter(q=>q.kind==='card').length,12);
assert.equal(fitted.filter(q=>q.kind==='corner').length,4);
assert.equal(fitted.filter(q=>q.kind==='base').length,2);
assert.equal(fitted.filter(q=>q.kind==='backing').length,1);
assert.equal(fitted.find(q=>q.kind==='backing').z+1.5,fitted.find(q=>q.kind==='base').z);
assert.equal(fitted.find(q=>q.key.startsWith('C1')).z+.5,fitted.find(q=>q.kind==='floor').z);
assert.ok(lifted.find(q=>q.kind==='floor').z>fitted.find(q=>q.kind==='floor').z);
assert.ok(lifted.find(q=>q.kind==='backing').z<fitted.find(q=>q.kind==='backing').z);
assert.ok(lifted.every(q=>q.size.every(n=>n>0)));
assert.ok(lifted.some(q=>q.owner==='M:M1')&&lifted.some(q=>q.owner==='M:M2')&&lifted.some(q=>q.owner==='M:M3'));
assert.ok(!open.some(q=>['M:M3','gardenLeft'].includes(q.owner)));
for(const position of ['lifted','hidden','fitted']){
 structureFloors=position;
 for(const m of ['full','open']){
  structureWalls=m;
  const s=scene();
  assert.ok(s.includes('data-structure-layer="card"'));
  assert.ok(s.includes('data-structure-layer="corner"'));
  assert.ok(s.includes('data-structure-layer="backing"'));
  assert.equal(s.includes('data-structure-layer="floor"'),position!=='hidden');
  assert.ok(!s.includes('data-scene-object="F"'));
  assert.ok(!s.includes('data-scene-object="O"'));
  assert.ok(!s.includes('data-scene-object="roof"'));
  if(process.env.STRUCTURE_SVG_DIR)fs.writeFileSync(process.env.STRUCTURE_SVG_DIR+'/'+position+'-'+m+'.svg',s);
 }
}
assert.ok(scene('F').includes('data-install-moving="F"'));
assert.ok(!scene('F').includes('data-structure-layer='));
click('structureView','furnished');assert.equal(structureView,false);
assert.ok(scene().includes('data-scene-object="F"'));assert.ok(!scene().includes('data-structure-layer='));
assert.equal(JSON.stringify(saved),originalProgress);
console.log('Passed structure view: all six floor/wall states, backing/liner/brace geometry, furniture return, installation and saved progress');
})()`)(assert,fs);
