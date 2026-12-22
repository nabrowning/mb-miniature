import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
import '../packing.js';
// Counts agree with the current material and furniture filter everywhere they are shown
// (Foundation open item): tab totals, "N still to cut", the to-cut list, each furniture
// group's count and the Build home number. Cut and Not using pieces never count.
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,String(v))};
const stub=()=>({dataset:{},style:{},value:'',innerHTML:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop,getBoundingClientRect:()=>({width:500,height:300})});
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,stub());return nodes.get(id)},createElement:stub,body:{append:noop},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,CSS:{escape:s=>s},innerWidth:1100,innerHeight:850,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','return (async()=>{'+source+`
page='remaining';
const num=(h,re)=>Number(h.match(re)?.[1]??NaN);
const isCard=a=>a.material==='card';
// One cut and one Not using piece in the Sink, so both states are exercised.
const sink=remainingItems().filter(a=>a.uid==='S'&&remainingNeedsCut(a)&&!isCard(a));
setRemainingCut(sink[0].key,true);setRemainingNotUsing(sink[1].key,'Test reason');
const scopes=[...new Set(remainingItems().filter(remainingNeedsCut).map(remainingScopeId))];
assert.ok(scopes.length>=10,'fixture: many furniture groups');
let checked=0,groupChecks=0;
for(const only of ['all',...scopes]){
 if(only==='all')setRemainingScope('all');else setRemainingScope('only',only);
 const all=remainingItems(),want={wood:all.filter(a=>!isCard(a)&&remainingScopedNeedsCut(a)),card:all.filter(a=>isCard(a)&&remainingScopedNeedsCut(a))};
 for(const a of [...want.wood,...want.card]){assert.ok(!a.cut&&!a.notUsing&&a.include,a.key+' counted only while it needs cutting');assert.ok(only==='all'||remainingScopeId(a)===only,a.key+' in the selected furniture')}
 for(const kind of ['wood','card']){
  remainingMaterial=kind;const html=remainingPage();
  assert.equal(num(html,/>Wood \\((\\d+)\\)</),want.wood.length,only+': wood tab');
  assert.equal(num(html,/>Cardstock \\((\\d+)\\)</),want.card.length,only+': cardstock tab');
  if(want[kind].length){
   assert.equal(num(html,/<strong>(\\d+) still to cut</),want[kind].length,only+' '+kind+': still to cut');
   assert.equal(num(html,/Still to cut \\((\\d+)\\)/),want[kind].length,only+' '+kind+': list heading');
   const start=html.indexOf('id="remainingList"'),list=html.slice(start,html.indexOf('<details class="cut-fold"',start));
   const listed=[...list.matchAll(/class="remaining-row[^"]*" data-remaining-id="([^"]+)"/g)].map(m=>m[1]);
   assert.deepEqual(listed.sort(),want[kind].map(a=>a.key).sort(),only+' '+kind+': the to-cut list is exactly the pieces that need cutting');
  }
  // Each group's count is that group's pieces of this material that still need cutting.
  const groups=remainingMaterialItems(all,kind).filter(remainingNeedsCut);
  for(const m of html.matchAll(/data-remaining-scope="([^"]+)"[^>]*>[\\s\\S]*?<small>\\((\\d+)\\)<\\/small>/g)){
   assert.equal(Number(m[2]),groups.filter(a=>remainingScopeId(a)===m[1]).length,only+' '+kind+': group '+m[1]);groupChecks++}
 }
 assert.equal(num(buildHome(),/large-number">(\\d+)</),want.wood.length+want.card.length,only+': Build home total');
 checked++;
}
assert.ok(groupChecks>=scopes.length*2,'group counts were read ('+groupChecks+')');
setRemainingScope('all');
assert.ok(!remainingItems().filter(remainingScopedNeedsCut).some(a=>a.key===sink[0].key||a.key===sink[1].key),'cut and Not using never count');
console.log('Passed counts: '+checked+' furniture filters x 2 materials, tabs, totals, list, group counts and Build home agree; cut and Not using excluded.');
`+'\n})()')(assert);
