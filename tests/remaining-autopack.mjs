import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
import '../packing.js';
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,String(v))};
const stub=()=>({dataset:{},style:{},value:'',innerHTML:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop,getBoundingClientRect:()=>({width:500,height:300})});
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,stub());return nodes.get(id)},createElement:stub,body:{append:noop},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,CSS:{escape:s=>s},innerWidth:1100,innerHeight:850,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
// Count every packing computation so tests can prove nothing packs implicitly.
const realPlan=Packing.planRemaining;let packCalls=0,failNext=false;
Packing.planRemaining=input=>{packCalls++;if(failNext)throw Error('Simulated failure.');return realPlan(input)};
globalThis.packCalls=()=>packCalls;globalThis.setFail=v=>{failNext=v};
const source=fs.readFileSync('app.js','utf8');
const boot=body=>Function('assert','return (async()=>{'+source+'\n'+body+'\n})()')(assert);
await boot(`
const settle=()=>new Promise(r=>setTimeout(r,400));
const snap=s=>JSON.stringify(s);
const valid=plan=>{const all=remainingItems();for(const s of plan.sheets){const [w,h]=s.size;assert.ok(Packing.fits(s.pieces,w,h,s.gap),'bounds and gap');for(const q of s.pieces){const a=all.find(v=>v.key===q.key);if(a)assert.equal(a.material,s.material)}}};
page='build';remainingMaterial='wood';
assert.equal(await runRemainingRepack('wood',{manual:true}),'new');
let plan=saved.remainingPlans.wood;valid(plan);assert.ok(plan.sheets.length>=3,'fixture needs three sheets');
// A repeat Repack with nothing changed says so instead of looking frozen.
const before=packCalls();assert.equal(await runRemainingRepack('wood',{manual:true}),'same');assert.equal(packCalls(),before,'served from the layout cache');
assert.match(remainingPackStatus('wood'),/Same layout/);
// Freeze sheet 0 by checking a piece off, and sheet 1 by downloading its PDF.
setRemainingCut(plan.sheets[0].pieces[0].key,true);
assert.ok(markRemainingSheetPrinted('wood',1));
plan=saved.remainingPlans.wood;const cutSheet=snap(plan.sheets[0]),printedSheet=snap(plan.sheets[1]);
assert.equal(remainingSheetFrozen(plan.sheets[0]),'cutting');assert.equal(remainingSheetFrozen(plan.sheets[1]),'printed');assert.equal(remainingSheetFrozen(plan.sheets[2]),'');
assert.match(remainingSheet(plan.sheets[0],0,0,remainingItems()),/Cutting started/);assert.match(remainingSheet(plan.sheets[1],1,0,remainingItems()),/Printed/);
// Marking cut and downloading did not pack anything.
assert.equal(packCalls(),before);
// Deselecting furniture regenerates only the unfrozen sheets, with immediate feedback.
const all=remainingItems(),fixedKeys=new Set([...plan.sheets[0].pieces,...plan.sheets[1].pieces].map(q=>q.key));
const target=plan.sheets.slice(2).flatMap(s=>s.pieces).map(q=>all.find(a=>a.key===q.key)).find(a=>a&&remainingScopedNeedsCut(a));
const scope=remainingScopeId(target);
saved.remainingFurnitureExcluded={[scope]:true};save();
scheduleRemainingRepack();
assert.match(remainingPage(),/Packing…/);assert.match(remainingPage(),/aria-busy="true"/);
await settle();assert.ok(!remainingJobs.wood.busy);assert.doesNotMatch(remainingPage(),/Packing…/);
plan=saved.remainingPlans.wood;valid(plan);
assert.equal(snap(plan.sheets[0]),cutSheet,'cut-started sheet untouched');assert.equal(snap(plan.sheets[1]),printedSheet,'printed sheet untouched');
const fresh=plan.sheets.slice(2).flatMap(s=>s.pieces);
assert.ok(!fresh.some(q=>remainingScopeId(remainingItems().find(a=>a.key===q.key))===scope),'deselected furniture left the regenerated sheets');
const want=remainingItems().filter(a=>a.material!=='card'&&remainingReady(a)&&remainingInScope(a)&&!fixedKeys.has(a.key)).map(a=>a.key).sort();
assert.deepEqual([...fresh.map(q=>q.key),...plan.unfit].sort(),want,'every selected piece placed once around the frozen sheets');
// Toggling back and forth is served from the cache.
delete saved.remainingFurnitureExcluded[scope];save();scheduleRemainingRepack();await settle();
const selectedAgain=snap(saved.remainingPlans.wood),calls=packCalls();
saved.remainingFurnitureExcluded={[scope]:true};save();scheduleRemainingRepack();await settle();
delete saved.remainingFurnitureExcluded[scope];save();scheduleRemainingRepack();await settle();
assert.equal(packCalls(),calls,'toggle uses cached layouts');
assert.equal(snap(saved.remainingPlans.wood.sheets.map(s=>s.pieces)),snap(JSON.parse(selectedAgain).sheets.map(s=>s.pieces)));
// A failed pack keeps the previous layout and says so.
const kept=snap(saved.remainingPlans.wood);setFail(true);setPreferredGap(3);scheduleRemainingRepack();await settle();setFail(false);
assert.equal(snap(saved.remainingPlans.wood),kept);assert.ok(remainingJobs.wood.status.error);assert.match(remainingPackStatus('wood'),/Your layout is unchanged/);
// Two quick submissions of an uncached layout: only the latest result lands.
setPreferredGap(2);
const [a,b]=await Promise.all([runRemainingRepack('wood',{manual:true}),runRemainingRepack('wood',{manual:true})]);
assert.equal(a,'superseded');assert.equal(b,'new');valid(saved.remainingPlans.wood);assert.equal(saved.remainingPlans.wood.gap,2);
setPreferredGap(1);await runRemainingRepack('wood',{manual:true});
// Unlock and repack moves the printed sheet only; the cut-started sheet stays.
const history=(saved.remainingHistory?.wood||[]).length;
assert.ok(['new','same'].includes(await runRemainingRepack('wood',{unlock:1})));
plan=saved.remainingPlans.wood;valid(plan);
assert.equal(snap(plan.sheets[0]),cutSheet);assert.ok(!plan.sheets.some(s=>s.printedAt),'printed lock cleared');
assert.equal(saved.remainingHistory.wood.length,history+1,'unlocking keeps the old layout for reference');
globalThis.finalPlan=snap(saved.remainingPlans.wood);globalThis.finalCalls=packCalls();
// Checking pieces off, opening pages and redrawing never pack.
setRemainingCut(plan.sheets.at(-1).pieces[0].key,true);
for(const pg of ['build','remaining','print','cut','build'])try{page=pg;render()}catch{}
remainingPage();remainingPage();await settle();
assert.equal(packCalls(),globalThis.finalCalls,'a healthy layout is never repacked by viewing it');
globalThis.finalPlan=snap(saved.remainingPlans.wood);
`);
// Reload: a fresh boot from the same storage shows the same layout and packs nothing.
await boot(`
await new Promise(r=>setTimeout(r,300));
assert.equal(JSON.stringify(saved.remainingPlans.wood),globalThis.finalPlan);
remainingMaterial='wood';remainingPage();
assert.equal(packCalls(),globalThis.finalCalls,'reload never packs');
assert.ok(saved.remainingPlans.wood.sheets.some(s=>remainingSheetFrozen(s)==='cutting'));
console.log('Passed auto-pack: frozen on cut/print, unfrozen regenerate on selection with feedback, cache toggles, failure keeps layout, latest submission wins, unlock, no packing on check/navigate/reload.');
`);
// Natalie's state: the only sheet is a fully cut scrap and other pieces have no sheet.
// Opening the page places them on free scraps by itself; the cut sheet never moves.
records.clear();
await boot(`
const settle=()=>new Promise(r=>setTimeout(r,500)),snap=s=>JSON.stringify(s);
page='build';remainingMaterial='wood';
await runRemainingRepack('wood',{manual:true});
let plan=saved.remainingPlans.wood;const first=plan.sheets.find(s=>s.stock);
for(const q of first.pieces)setRemainingCut(q.key,true);
saved.remainingPlans.wood={...plan,sheets:[first]};save();
const lone=snap(first),calls=packCalls();
let html=remainingPage();
assert.match(html,/needs? a sheet|need sheets/);assert.match(html,/Placing (it|them) now\\./);assert.match(html,/Saved · <b>0<\\/b> on sheets/);
page='remaining';try{render()}catch{}
await settle();
assert.ok(packCalls()>calls,'packed without a Repack click');
plan=saved.remainingPlans.wood;
assert.equal(snap(plan.sheets[0]),lone,'the cut scrap stays exactly as it was');
assert.ok(plan.sheets.slice(1).some(s=>s.stock),'pieces landed on a free scrap');
assert.ok(plan.sheets.slice(1).every(s=>s.stock?.id!==first.stock.id),'the cut scrap is not reused');
const placed=new Set(plan.sheets.slice(1).flatMap(s=>s.pieces.map(q=>q.key)).concat(plan.unfit));
const want=remainingItems().filter(a=>a.material!=='card'&&remainingReady(a)&&remainingInScope(a));
assert.ok(want.length&&want.every(a=>placed.has(a.key)),'every selected piece has a sheet');
html=remainingPage();
assert.doesNotMatch(html,/not on a sheet|needs? a sheet|Placing/);
console.log('Passed self-placing: unplaced pieces land on free scraps around a fully cut sheet without Repack.');
`);
