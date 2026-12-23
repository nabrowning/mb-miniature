import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
import '../packing.js';
// "I cut from <scrap>" gives feedback with Undo and never depends on a popup; "Undo: I need to reprint
// this sheet" puts exactly one sheet back to not printed, not cut from, without moving its layout (CUT-22).
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,String(v))};
const stub=()=>({dataset:{},style:{},value:'',innerHTML:'',hidden:true,setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop,getBoundingClientRect:()=>({width:500,height:300})});
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,stub());return nodes.get(id)},createElement:stub,body:{append:noop},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,CSS:{escape:s=>s},innerWidth:1100,innerHeight:850,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
// A browser may block popups without showing anything, so neither action may use one.
globalThis.confirm=()=>{throw Error('a popup was used')};globalThis.alert=()=>{throw Error('a popup was used')};
const realPlan=Packing.planRemaining;let packCalls=0;
Packing.planRemaining=input=>{packCalls++;return realPlan(input)};
globalThis.packCalls=()=>packCalls;
const source=fs.readFileSync('app.js','utf8');
const boot=body=>Function('assert','return (async()=>{'+source+'\n'+body+'\n})()')(assert);

// 1. The click gives feedback right away, and Undo puts back exactly what was there.
await boot(`
const settle=()=>new Promise(r=>setTimeout(r,500));
page='build';remainingMaterial='wood';
await runRemainingRepack('wood',{manual:true});
const scraps=saved.remainingPlans.wood.sheets.map((s,i)=>[s,i]).filter(([s])=>s.stock);
assert.ok(scraps.length>=2,'fixture uses two scraps');
const [F,iF]=scraps[0],keyF=remainingStockKey(F.stock),where=()=>saved.remainingPlans.wood.sheets.findIndex(s=>s.stock&&remainingStockKey(s.stock)===keyF);
assert.match(remainingSheet(F,iF,0,remainingItems()),/data-retire-sheet="\\d+">I cut from /);
const r=onScrapCutFromClick({printRetire:keyF,retireSheet:String(iF)});
assert.ok(r.ok);
const toast=$('appToast');
assert.equal(toast.hidden,false,'the message is on screen');
assert.ok(toast.innerHTML.includes('Marked: you cut from Scrap '+F.stock.id+'.'),'plain words naming the scrap');
assert.match(toast.innerHTML,/data-toast-action>Undo</,'with an Undo');
await settle();
let i=where(),s=saved.remainingPlans.wood.sheets[i];
assert.equal(s.cutFrom.scrap,true,'the sheet is marked cut from');
assert.ok(scrapUsed()[keyF],'the scrap is used');
const html=remainingSheet(s,i,0,remainingItems());
assert.match(html,/Cut from /);assert.doesNotMatch(html,/I cut from /,'the button is replaced by "Cut from F"');
toastAction.run();await settle();
assert.equal(scrapUsed()[keyF],undefined,'Undo frees the scrap');
i=where();assert.ok(i>=0);assert.equal(saved.remainingPlans.wood.sheets[i].cutFrom,undefined,'Undo clears the cut-from mark');
assert.ok(toast.innerHTML.includes('Undone: Scrap '+F.stock.id+' is available again.'));
assert.match(remainingSheet(saved.remainingPlans.wood.sheets[i],i,0,remainingItems()),/I cut from /,'the button is back');
// A scrap that is not in My scraps says so; there is nothing to undo, so no Undo button.
const bad=onScrapCutFromClick({printRetire:'Z9@1'});
assert.equal(bad.ok,false);assert.ok(toast.innerHTML.includes('Nothing was marked'));assert.doesNotMatch(toast.innerHTML,/data-toast-action/);
// A tick already made in the sheet's own table survives the click and its Undo.
const i2=where(),G=saved.remainingPlans.wood.sheets[i2];
setRemainingCut(G.pieces[0].key,true,{kind:'wood',index:i2});
const before=JSON.stringify(G.cutFrom);
const r2=onScrapCutFromClick({printRetire:keyF,retireSheet:String(i2)});assert.ok(r2.ok);await settle();
assert.deepEqual(saved.remainingPlans.wood.sheets[where()].cutFrom.keys,[G.pieces[0].key]);
toastAction.run();await settle();
assert.equal(JSON.stringify(saved.remainingPlans.wood.sheets[where()].cutFrom),before,'Undo restores the tick-only record exactly');
console.log('Passed I cut from: instant message with Undo, no popup, Undo restores exactly.');
`);

// 2. Undo: I need to reprint this sheet.
records.clear();
await boot(`
const settle=()=>new Promise(r=>setTimeout(r,500));
const snap=v=>JSON.stringify(v);
page='build';remainingMaterial='wood';
await runRemainingRepack('wood',{manual:true});
let plan=saved.remainingPlans.wood;
const withStock=plan.sheets.map((s,i)=>[s,i]).filter(([s])=>s.stock);
const [J,iJ]=withStock.find(([s])=>s.pieces.length>=4),[H,iH]=withStock.find(([s,i])=>i!==iJ),keyJ=remainingStockKey(J.stock),keyH=remainingStockKey(H.stock);
const iN=plan.sheets.findIndex((s,i)=>i!==iJ&&i!==iH),N=plan.sheets[iN];
assert.ok(iN>=0,'fixture has a third sheet');
// J: two pieces ticked in its own table, then "I cut from". H: PDF downloaded. N: untouched.
const [t1,t2,t3]=J.pieces.map(q=>q.key),sizeBefore=[t1,t2].map(k=>{const a=remainingItems().find(v=>v.key===k);return [a.w,a.h]});
setRemainingCut(t1,true,{kind:'wood',index:iJ});setRemainingCut(t2,true,{kind:'wood',index:iJ});
assert.ok(cutFromScrap(keyJ,{kind:'wood',index:iJ}).ok);
assert.ok(markRemainingSheetPrinted('wood',iH));
// Other pieces: one cut from the list (already cut elsewhere), one Not using, one measured size.
const listKey=N.pieces[0].key;setRemainingCut(listKey,true);
assert.ok(setRemainingNotUsing(t3,'Using other wood'));
saved.remainingSizes={'X:test':[11,22]};save();
plan=saved.remainingPlans.wood;
const sheetsBefore=plan.sheets.map(snap),piecesJ=snap(J.pieces),cutBefore=snap(saved.cut),notUsingBefore=snap(saved.remainingNotUsing),sizesBefore=snap(saved.remainingSizes);
const all=remainingItems();
// The More menu offers the undo only for a printed or cut-from sheet, and asks in one plain sentence first.
assert.match(remainingSheet(J,iJ,0,all),/Undo: I need to reprint this sheet/);
assert.match(remainingSheet(H,iH,0,all),/Undo: I need to reprint this sheet/);
assert.doesNotMatch(remainingSheet(N,iN,0,all),/Undo: I need to reprint this sheet/);
assert.deepEqual({...reprintRemainingSheet('wood',iN)},{ok:false,text:'Nothing to undo: this sheet is not printed or cut from.'});
assert.equal(snap(saved.remainingPlans.wood.sheets[iN]),sheetsBefore[iN],'an untouched sheet stays as it is');
remainingReprintAsk={kind:'wood',index:iJ,id:remainingSheetId(J)};
const ask=remainingReprintPrompt(J,iJ,'wood'),sentence=ask.replace(/<[^>]+>/g,' ');
assert.ok(sentence.includes('2 pieces you ticked in its table back on Still to cut'),sentence);
assert.ok(sentence.includes('makes Scrap '+J.stock.id+' available again'));assert.ok(sentence.includes('keeps the layout exactly where it is'));
assert.match(ask,/data-reprint-yes="wood:\\d+"/);assert.match(ask,/data-reprint-no/);
remainingReprintAsk={kind:'wood',index:iH,id:remainingSheetId(H)};
assert.doesNotMatch(remainingReprintPrompt(H,iH,'wood').replace(/<[^>]+>/g,' '),/ticked/,'a printed-only sheet has no ticked pieces to put back');
remainingReprintAsk=null;
// Undo on the cut-from sheet J.
const calls=packCalls();
const res=reprintRemainingSheet('wood',iJ);assert.ok(res.ok,res.text);
assert.equal(packCalls(),calls,'no repack');
plan=saved.remainingPlans.wood;const J2=plan.sheets[iJ];
assert.equal(J2.printedAt,undefined);assert.equal(J2.cutFrom,undefined);assert.deepEqual(J2.reprint.keys,[t1,t2]);
assert.equal(snap(J2.pieces),piecesJ,'the layout has not moved');
for(const [k,[w,h]] of [[t1,sizeBefore[0]],[t2,sizeBefore[1]]]){const a=remainingItems().find(v=>v.key===k);assert.equal(a.cut,false);assert.ok(remainingNeedsCut(a),k+' is back on Still to cut');assert.deepEqual([a.w,a.h],[w,h],'old size kept')}
assert.equal(saved.cut[listKey],true,'a list tick elsewhere keeps its cut mark');
assert.equal(snap(saved.remainingNotUsing),notUsingBefore,'Not using kept');assert.equal(snap(saved.remainingSizes),sizesBefore,'measured sizes kept');
const otherCut=JSON.parse(cutBefore);delete otherCut[t1];delete otherCut[t2];const nowCut={...saved.cut};delete nowCut[t1];delete nowCut[t2];assert.equal(snap(nowCut),snap(otherCut),'no other cut mark changed');
plan.sheets.forEach((s,i)=>{if(i!==iJ)assert.equal(snap(s),sheetsBefore[i],'sheet '+i+' unchanged')});
assert.equal(scrapUsed()[keyJ],undefined,'the scrap is available again');
assert.match(scrapInventoryPanel(),new RegExp(scrapInventory().length+'/'+scrapInventory().length+' available'));
// The sheet says so, shows the normal JADENS PDF button, and stays frozen so nothing repacks it.
assert.equal(remainingSheetFrozen(J2),'reprint');
const html=remainingSheet(J2,iJ,0,remainingItems());
assert.match(html,/Unlocked for reprint/);assert.match(html,new RegExp('data-print-sheet="'+iJ+'" title='),'JADENS PDF button is enabled');assert.match(html,/I cut from /);
await runRemainingRepack('wood');scheduleRemainingRepack();await settle();
const J3=saved.remainingPlans.wood.sheets.find(s=>s.stock&&remainingStockKey(s.stock)===keyJ);
assert.equal(snap(J3.pieces),piecesJ,'a repack leaves the sheet where it is');assert.deepEqual(J3.reprint.keys,[t1,t2]);assert.equal(J3.printedAt,undefined);
// Saved in the state: an older copy of the state from another tab cannot mark the scrap used again.
const stored=JSON.parse(localStorage.getItem('mb-miniature-v1'));assert.ok(stored.scrapFreed[keyJ]);
stored.scrapUsage={...stored.scrapUsage,[keyJ]:{used:true,confirmedAt:'2026-12-22T10:00:00.000Z'}};localStorage.setItem('mb-miniature-v1',JSON.stringify(stored));
assert.equal(scrapUsed()[keyJ],undefined);save();assert.equal(scrapUsed()[keyJ],undefined);
// Cutting from it again later works, and PDF download freezes it as printed again.
assert.ok(retireScrap(keyJ));assert.ok(scrapUsed()[keyJ]);
// Undo on the printed-only sheet H.
const resH=reprintRemainingSheet('wood',iH);assert.ok(resH.ok);
const H2=saved.remainingPlans.wood.sheets.find(s=>s.stock&&remainingStockKey(s.stock)===keyH);
assert.equal(H2.printedAt,undefined);assert.deepEqual(H2.reprint.keys,[]);assert.equal(snap(H2.pieces),snap(H.pieces));
assert.ok(markRemainingSheetPrinted('wood',saved.remainingPlans.wood.sheets.indexOf(H2)),'a new PDF download prints it again');
assert.match(remainingSheet(H2,saved.remainingPlans.wood.sheets.indexOf(H2),0,remainingItems()),/Printed/);
console.log('Passed reprint undo: one sheet only, ticked pieces back, other pieces and sheets unchanged, scrap free, layout kept, no repack.');
`);

// 3. Unlock and repack asks in the page and works with popups blocked (confirm throws in this test).
records.clear();
await boot(`
page='build';remainingMaterial='wood';
await runRemainingRepack('wood',{manual:true});
const plan0=saved.remainingPlans.wood,scraps=plan0.sheets.map((s,i)=>[s,i]).filter(([s])=>s.stock);
const [F,iF]=scraps.find(([s])=>s.pieces.length>=4),keyF=remainingStockKey(F.stock),pieceKeys=F.pieces.map(q=>q.key);
assert.ok(cutFromScrap(keyF,{kind:'wood',index:iF}).ok);
const curSheet=()=>saved.remainingPlans.wood.sheets[iF];
assert.match(remainingSheet(curSheet(),iF,0,remainingItems()),/Unlock and repack/);
const askedOk=askUnlockSheet('wood:'+iF);assert.ok(askedOk.ok);
const askHtml=remainingSheet(curSheet(),iF,0,remainingItems());
assert.match(askHtml,/data-unlock-yes="wood:\\d+">Yes, unlock and repack/);assert.match(askHtml,/data-unlock-no/);
assert.ok(askHtml.replace(/<[^>]+>/g,' ').includes('moves the pieces not cut yet onto other wood; pieces already cut stay checked off, and Scrap '+F.stock.id+' is not offered again.'));
assert.equal(saved.remainingPlans.wood.sheets.length,plan0.sheets.length,'asking changes nothing');
const unlockRes=await unlockSheetNow('wood:'+iF);
assert.equal(unlockRes.ok,true,unlockRes.text);assert.ok(unlockRes.text.includes('are on new sheets below'),unlockRes.text);
const planAfter=saved.remainingPlans.wood;
assert.ok(!planAfter.sheets.some(s=>s.stock&&remainingStockKey(s.stock)===keyF),'the used scrap is not offered again');
assert.ok(planAfter.retiredStock.includes(keyF));
const nowPlaced=new Set(planAfter.sheets.flatMap(s=>s.pieces.map(q=>q.key)).concat(planAfter.unfit));
assert.ok(pieceKeys.every(k=>nowPlaced.has(k)),'every piece from the unlocked sheet has a place again');
// A stale answer (the sheet moved or changed) changes nothing.
const staleRes=await unlockSheetNow('wood:0');assert.equal(staleRes.ok,false);assert.match(staleRes.text,/Nothing was changed/);
console.log('Passed Unlock and repack: asks in the page, no popup, pieces move to other wood, the used scrap is not offered again.');
`);
