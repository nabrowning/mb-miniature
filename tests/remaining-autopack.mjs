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
// Freeze sheet 0 by checking a piece off in its own table, and sheet 1 by downloading its PDF.
setRemainingCut(plan.sheets[0].pieces[0].key,true,{kind:'wood',index:0});
assert.ok(markRemainingSheetPrinted('wood',1));
plan=saved.remainingPlans.wood;const cutSheet=snap(plan.sheets[0]),printedSheet=snap(plan.sheets[1]);
assert.equal(remainingSheetFrozen(plan.sheets[0]),'cutting');assert.equal(remainingSheetFrozen(plan.sheets[1]),'printed');assert.equal(remainingSheetFrozen(plan.sheets[2]),'');
assert.match(remainingSheet(plan.sheets[0],0,0,remainingItems()),/Cutting started/);assert.match(remainingSheet(plan.sheets[1],1,0,remainingItems()),/Printed/);
assert.doesNotMatch(remainingSheet(plan.sheets[2],2,0,remainingItems()),/sheet-tag/,'no tag on a sheet never printed or cut from');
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
// Checking pieces off in a frozen sheet's table, opening pages and redrawing never pack.
const frozenNow=plan.sheets.findIndex(s=>remainingSheetFrozen(s)==='cutting');
setRemainingCut(plan.sheets[frozenNow].pieces.at(-1).key,true,{kind:'wood',index:frozenNow});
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
console.log('Passed auto-pack: frozen on sheet-table cut/print, unfrozen regenerate on selection with feedback, cache toggles, failure keeps layout, latest submission wins, unlock, no packing on check/navigate/reload.');
`);
// Natalie's bug (CUT-20): pieces planned on scraps H and J were checked off from the lists
// because they were cut days ago from other wood. That freezes nothing and uses up no scrap;
// the pieces leave the sheets by themselves and no "all cut" ghost remains.
records.clear();
await boot(`
const settle=()=>new Promise(r=>setTimeout(r,500));
page='build';remainingMaterial='wood';
await runRemainingRepack('wood',{manual:true});
let plan=saved.remainingPlans.wood;const scraps=plan.sheets.filter(s=>s.stock);assert.ok(scraps.length>=2,'fixture uses two scraps');
const ids=scraps.slice(0,2).map(s=>s.stock),cutKeys=scraps.slice(0,2).flatMap(s=>s.pieces.map(q=>q.key));
for(const k of cutKeys)setRemainingCut(k,true);
assert.deepEqual(scrapUsed(),{},'checking pieces off uses up no scrap');
assert.ok(saved.remainingPlans.wood.sheets.every(s=>!remainingSheetFrozen(s)),'checking pieces off freezes no sheet');
let html=remainingPage();
assert.doesNotMatch(html,/Cutting started|Printed|all cut/);
const nextInput=remainingRepackInput('wood').input;
for(const s of ids)assert.ok(!nextInput.used[remainingStockKey(s)],'scrap '+s.id+' stays available for new pieces');
const calls=packCalls();page='remaining';try{render()}catch{}
await settle();
assert.ok(packCalls()>calls,'the out-of-date sheets repacked without a Repack click');
plan=saved.remainingPlans.wood;
assert.ok(!plan.sheets.some(s=>s.pieces.some(q=>cutKeys.includes(q.key))),'cut pieces left every sheet');
const want=remainingItems().filter(a=>a.material!=='card'&&remainingReady(a)&&remainingInScope(a));
const placed=new Set(plan.sheets.flatMap(s=>s.pieces.map(q=>q.key)).concat(plan.unfit));
assert.ok(want.length&&want.every(a=>placed.has(a.key)),'every selected piece has a sheet');
html=remainingPage();
assert.doesNotMatch(html,/Cutting started|Printed|all cut|not on a sheet|Placing/);
assert.ok(cutKeys.every(k=>remainingItems().find(a=>a.key===k).cut),'cut marks stay');
console.log('Passed list check-offs: no sheet freezes, every scrap stays available, cut pieces leave the layout, no ghost sheet.');
`);
// "I cut from H" on H's sheet uses up only H; a PDF download freezes only its own sheet.
records.clear();
await boot(`
page='build';remainingMaterial='wood';
await runRemainingRepack('wood',{manual:true});
const tSheets=saved.remainingPlans.wood.sheets,iH=tSheets.findIndex(s=>s.stock),iJ=tSheets.findIndex((s,i)=>i!==iH&&s.stock),H=tSheets[iH],J=tSheets[iJ];
assert.ok(iH>=0&&iJ>=0,'fixture uses two scraps');
assert.ok(retireScrap(remainingStockKey(H.stock)));assert.ok(markRemainingSheetCutFrom('wood',iH));
assert.deepEqual(Object.keys(scrapUsed()),[remainingStockKey(H.stock)],'only H is used');
assert.ok(markRemainingSheetPrinted('wood',iJ));
const tAll=remainingItems();
tSheets.forEach((s,i)=>assert.equal(remainingSheetFrozen(s),i===iH?'cutting':i===iJ?'printed':'',remainingSheetName(s,i)));
// "I cut from H" freezes H and records the scrap, but no piece was cut from H yet: no "Cutting started".
assert.match(remainingSheet(H,iH,0,tAll),/Cut from /);assert.doesNotMatch(remainingSheet(H,iH,0,tAll),/sheet-tag/);
assert.match(remainingSheet(J,iJ,0,tAll),/Printed/);assert.doesNotMatch(remainingSheet(J,iJ,0,tAll),/Cutting started/);
// One piece ticked in H's own table: "Cutting started" (some, not all, cut from H).
setRemainingCut(H.pieces[0].key,true,{kind:'wood',index:iH});
assert.ok(H.pieces.length>1,'H holds more than one piece');assert.match(remainingSheet(H,iH,0,remainingItems()),/Cutting started/);
// J printed, then one piece ticked in J's table: "Cutting started" replaces "Printed".
setRemainingCut(J.pieces[0].key,true,{kind:'wood',index:iJ});
assert.match(remainingSheet(J,iJ,0,remainingItems()),/Cutting started/);assert.doesNotMatch(remainingSheet(J,iJ,0,remainingItems()),/>Printed</);
setRemainingCut(J.pieces[0].key,false,{kind:'wood',index:iJ});
// Every piece on H checked off in H's own table: one line "all cut", no tag.
for(const q of H.pieces)setRemainingCut(q.key,true,{kind:'wood',index:iH});
const hLine=remainingSheet(H,iH,0,remainingItems());
assert.match(hLine,/all cut/);assert.doesNotMatch(hLine,/sheet-tag/);
// A frozen sheet whose pieces are only deselected says so, never "all cut".
saved.remainingFurnitureExcluded=Object.fromEntries(J.pieces.map(q=>[remainingScopeId(remainingItems().find(a=>a.key===q.key)),true]));
assert.match(remainingSheet(J,iJ,0,remainingItems()),/nothing to cut for the selected furniture/);
console.log('Passed sheet freeze: I cut from H uses only H, a PDF freezes only its sheet, all cut only when cut from that sheet.');
`);
// Migration: a state saved under the old rule shows every scrap available and no tag;
// the old layout is kept under Previous layouts and cut marks stay.
records.clear();
await boot(`
page='build';remainingMaterial='wood';
await runRemainingRepack('wood',{manual:true});
const tSheets=saved.remainingPlans.wood.sheets,tScrap=tSheets.find(s=>s.stock);
for(const q of tSheets[0].pieces)saved.cut[q.key]=true;
tSheets[1].printedAt='2026-12-20T10:00:00Z';tSheets[0].cutFrom={at:'2026-12-20T10:00:00Z',keys:[tSheets[0].pieces[0].key]};
saved.scrapUsage={[remainingStockKey(tScrap.stock)]:{used:true}};saved.remainingPlans.wood.retiredStock=[remainingStockKey(tScrap.stock)];
delete saved.remainingFreezeRevision;localStorage.setItem('mb-miniature-v1',JSON.stringify(saved));
globalThis.oldPlan=JSON.stringify(saved.remainingPlans.wood);globalThis.oldCut=JSON.stringify(saved.cut);globalThis.oldHistory=(saved.remainingHistory?.wood||[]).length;
`);
await boot(`
assert.deepEqual(scrapUsed(),{},'every scrap is available');
assert.ok(saved.remainingPlans.wood.sheets.every(s=>!remainingSheetFrozen(s)),'no sheet is frozen');
assert.equal(saved.remainingPlans.wood.retiredStock,undefined);
assert.equal(JSON.stringify(saved.remainingHistory.wood[0]),globalThis.oldPlan,'old layout kept under Previous layouts');
assert.equal(saved.remainingHistory.wood.length,globalThis.oldHistory+1);
assert.equal(JSON.stringify(saved.cut),globalThis.oldCut,'cut marks untouched');
remainingMaterial='wood';const html=remainingPage(),current=html.slice(0,html.indexOf('Previous layouts'));
assert.doesNotMatch(current,/Cutting started|Printed|all cut/);
assert.match(scrapInventoryPanel(),new RegExp(scrapInventory().length+'/'+scrapInventory().length+' available'));
console.log('Passed migration: every scrap available, no frozen sheet or tag, old layout kept, cut marks unchanged.');
`);
