import fs from 'node:fs';
import assert from 'node:assert/strict';
const nodes=new Map(),records=new Map();
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
const noop=()=>{};
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop});return nodes.get(id)},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','return (async()=>{'+source+`
const all=remainingItems(),keys=all.map(v=>v.key);
assert.equal(new Set(keys).size,keys.length,'stable unique cut IDs');
assert.ok(all.some(a=>a.key==='M:BASE1'&&a.cut));
for(const k of p.architecture.buildSnapshot.confirmedCutKeys)assert.ok(all.some(a=>a.key===k&&a.cut),k);
assert.ok(all.some(a=>a.key==='M:BD1'&&a.cut&&!remainingReady(a)&&a.w===58&&a.h===108&&a.grain==='y'));
assert.ok(!all.some(a=>/^C:(TRIM|KEEP)-/.test(a.key)));
assert.equal(all.filter(a=>a.key.startsWith('C:BIRD-FRAME')).length,2);
assert.equal(all.filter(a=>a.key.startsWith('C:WIN-')&&a.material==='thin').length,8);
assert.ok(all.some(a=>a.key==='M:GL1'&&!a.cut&&!remainingReady(a)));
assert.ok(!all.some(a=>a.key==='S:S4'||a.key.startsWith('G:')||a.key==='M:MD1'));
assert.equal(all.filter(a=>a.key.startsWith('C:CARD-FOOT')).length,0);
assert.equal(all.filter(a=>a.key.startsWith('C:CARD-CORNER')).length,0);
for(const id of ['C1','C2','C3'])assert.ok(all.some(v=>v.key==='C:'+id&&v.cut&&!remainingReady(v)));
for(const id of ['C4','C-INFILL'])assert.ok(all.some(v=>v.key==='C:'+id&&!v.cut&&!remainingReady(v)));
const originalBoard=board;const beforeJSON=JSON.stringify(saved.cutLayouts);
assert.ok(remainingPage().includes('Repack remaining pieces'));
assert.equal(board,originalBoard);
assert.equal(saved.remainingPlans,undefined);
const checkPlan=(plan,kind)=>{
 const current=remainingItems(),items=new Map(current.map(a=>[a.key,a])),found=new Set();
 for(const sh of plan.sheets){
  const [w,h]=sh.size;
  for(const a of sh.pieces){
   assert.ok(!found.has(a.key),a.key);found.add(a.key);
   assert.ok(a.x>=0&&a.y>=0&&a.x+a.w<=w&&a.y+a.h<=h,a.key);
   assert.ok([a.x,a.y,a.w,a.h].every(Number.isInteger),a.key);
   const item=items.get(a.key);
   assert.ok(remainingReady(item),a.key);
   assert.equal(item.material,sh.material);
   if(sh.material!=='card'){
    assert.equal(a.rotated?(item.grain==='x'?'y':'x'):item.grain,sh.axis,a.key);
    assert.deepEqual([a.w,a.h],a.rotated?[item.h,item.w]:[item.w,item.h]);
   }
   for(const b of sh.pieces)if(a!==b)assert.ok(a.x+a.w+1<=b.x||b.x+b.w+1<=a.x||a.y+a.h+1<=b.y||b.y+b.h+1<=a.y,a.key+' overlaps '+b.key);
  }
 }
 const want=current.filter(a=>(kind==='card')===(a.material==='card')&&remainingReady(a)).map(a=>a.key).sort();
 assert.deepEqual([...found,...plan.unfit].sort(),want,'all eligible items accounted for');
};
let plan=repackRemaining('wood');checkPlan(plan,'wood');
assert.ok(plan.sheets.length>0);
const key=plan.sheets[0].pieces[0].key,old=JSON.stringify(plan);
setRemainingCut(key,true);
assert.equal(JSON.stringify(saved.remainingPlans.wood),old);
assert.equal(JSON.stringify(JSON.parse(localStorage.getItem('mb-miniature-v1')).remainingPlans.wood),old);
assert.ok(remainingItems().find(a=>a.key===key).cut);
remainingPage();remainingPage();assert.equal(JSON.stringify(saved.remainingPlans.wood),old);
let next=repackRemaining('wood');checkPlan(next,'wood');
assert.ok(!next.sheets.flatMap(s=>s.pieces).some(a=>a.key===key));
assert.equal(JSON.stringify(saved.remainingHistory.wood[0]),old);
assert.equal(JSON.stringify(saved.cutLayouts),beforeJSON);
setRemainingCut(key,false);assert.ok(remainingItems().find(a=>a.key===key&&!a.cut));
saved.remainingStock={...saved.remainingStock,card:[200,280,'none'],thick:[304,304,'y']};
saved.remainingSizes={...saved.remainingSizes,'C:C1':[151,260],'C:C2':[151,260],'C:C3':[151,260],'C:C4':[20,130],'M:M1':[151,140],'M:GL1':[153,10]};
plan=repackRemaining('card');checkPlan(plan,'card');
assert.equal(plan.sheets.flatMap(s=>s.pieces).length,1);assert.ok(!plan.sheets.flatMap(s=>s.pieces).some(a=>['C:C1','C:C2','C:C3'].includes(a.key)));
next=repackRemaining('wood');checkPlan(next,'wood');
assert.ok(!next.sheets.flatMap(s=>s.pieces).some(a=>a.key==='M:M1'));
assert.ok(!next.sheets.flatMap(s=>s.pieces).some(a=>a.key==='M:BD1'));
assert.ok(next.sheets.flatMap(s=>s.pieces).some(a=>a.key==='M:GL1'));
saved.remainingSizes['C:BIRD-FRAME1']=[58,108];saved.remainingSizes['C:WIN-KITCHEN-LEFT']=[6,75];
let cardFrames=repackRemaining('card');checkPlan(cardFrames,'card');assert.ok(cardFrames.sheets.flatMap(s=>s.pieces).some(a=>a.key==='C:BIRD-FRAME1'&&a.shape==='arched-frame'));
let woodTrim=repackRemaining('wood');checkPlan(woodTrim,'wood');assert.ok(woodTrim.sheets.flatMap(s=>s.pieces).some(a=>a.key==='C:WIN-KITCHEN-LEFT'));
assert.ok(!woodTrim.sheets.flatMap(s=>s.pieces).some(a=>p.architecture.buildSnapshot.confirmedCutKeys.includes(a.key)));
const tooSmall=packRemainingGroup(remainingItems().filter(a=>a.key==='M:M1'),'thick',[50,50,'x']);
assert.equal(tooSmall.unfit.length,1);
assert.equal(tooSmall.sheets.length,0);
let task=suggestedTask();assert.equal(task.key,'58');assert.ok(nextTask().includes('Mark completed'));
assert.ok(actOnSuggestion('arch','58','skip'));assert.equal(saved.architectureSkip[58],true);assert.ok(!saved.architectureDone[58]);
assert.notEqual(suggestedTask().key,'33');assert.ok(skippedTasks().includes('Dry-fit walls and mark the main base'));
assert.equal(actOnSuggestion('arch','33','done'),false);
const w=workNext('home:-1');assert.ok(actOnSuggestion('work',w,'skip'));assert.ok(!workDone(w));assert.notEqual(workNext('home:-1'),w);
page='remaining';remainingMaterial='wood';assert.equal(routeHash(currentRoute()),'#/pieces-to-cut/wood');
page='cut';board='thinSmall';sheet=2;unit='B';selectedPart='B:B7';assert.ok(breadcrumbs().includes('Sheet 3'));assert.ok(routeHash(currentRoute()).includes('thinSmall/sheet-3/'));
const state={mb:routeSnapshot()};page='full';sceneSelection='B';guideMode='';assert.ok(applyRoute(state));assert.equal(page,'cut');assert.equal(board,'thinSmall');assert.equal(sheet,2);
// Exercise the same history API boundary used by the live browser.
const stack=[],loc={href:'http://test/',hash:''};let hi=-1;
globalThis.location=loc;
globalThis.history={get state(){return stack[hi]?.state},pushState(state,_t,url){stack.splice(hi+1);stack.push({state,url});hi++;loc.hash=url;loc.href='http://test/'+url},replaceState(state,_t,url){if(hi<0){hi=0;stack[0]={state,url}}else stack[hi]={state,url};loc.hash=url.startsWith('#')?url:loc.hash;loc.href='http://test/'+loc.hash}};
page='build';syncRoute();assert.equal(stack.length,1);
goPrimary('remaining');assert.equal(stack.length,2);const fixed=JSON.stringify(saved.remainingPlans.wood);render();assert.equal(stack.length,2);assert.equal(JSON.stringify(saved.remainingPlans.wood),fixed);
page='cut';board='thinSmall';sheet=1;unit='B';selectedPart='B:B7';render();assert.equal(stack.length,3);
hi=1;applyRoute(stack[hi].state);assert.equal(page,'remaining');assert.equal(stack.length,3);
hi=2;applyRoute(stack[hi].state);assert.equal(page,'cut');assert.equal(sheet,1);assert.equal(selectedPart,'B:B7');assert.equal(stack.length,3);
loc.hash='#/pieces-to-cut/card';assert.equal(routeFromHash().mb.route.material,'card');
loc.hash='#/explore/B/guide/2';assert.equal(routeFromHash().mb.route.step,2);
console.log('Passed immutable remaining-cut plans, bounds, 1 mm gaps, both grain axes, completeness, fit guards, card checklist, completion/skip, and route restoration.');
})()`)(assert);
