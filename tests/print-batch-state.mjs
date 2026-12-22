// Print batch state: dedupe, set add/remove, deferred furniture (Foundation scope)
// never marking pieces cut or unused, printed records, undo, and old-save migration.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
const records=new Map(),nodes=new Map(),noop=()=>{};
// An existing browser from before the printed record existed.
records.set('mb-miniature-print-batch-v1',JSON.stringify({selection:{'T:TL1':1},settings:{gap:1,margin:5,both:false},woodGap:1,layout:null}));
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
globalThis.document={getElementById(id){
 if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',attributes:{},setAttribute(k,v){this.attributes[k]=v},addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop});
 return nodes.get(id);
},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,CSS:{escape:s=>s},
 fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','return (async()=>{'+source+`
const st=printState();
assert.deepEqual(st.selection,{'T:TL1':1},'old selection kept');
assert.deepEqual(st.printed,{},'old save migrates with nothing printed');
const pieceState=()=>JSON.stringify(remainingItems().map(a=>[a.key,!!a.cut,!!a.notUsing,!!a.include]));
const physical=pieceState(),{remainingFurnitureExcluded:_x,...savedBefore}=saved,savedJson=JSON.stringify(savedBefore);

// Dedupe: a stable key is in the batch once, however it is added.
assert.ok(printAdd('S:SN1'));assert.ok(printAdd('S:SN1'));
assert.equal(printState().selection['S:SN1'],1);
assert.equal(printAddGroup('S'),0);
const sink=printableItems().filter(a=>a.scope==='S'&&a.include&&printRemaining(a)).map(a=>a.key);
assert.ok(sink.includes('S:SN1')&&sink.length>=6);
assert.deepEqual(Object.keys(st.selection).sort(),['T:TL1',...sink].sort());
assert.equal(selectedPrintItems().filter(a=>a.key==='S:SN1').length,1);
const packed=PrintBatch.pack(selectedPrintItems(),st.settings);
assert.equal(new Set(packed.pieces.map(a=>a.token)).size,packed.pieces.length,'no duplicate templates');

// Remove a whole set in one action; other sets stay.
assert.equal(printRemoveGroup('S'),sink.length);
assert.deepEqual(Object.keys(st.selection),['T:TL1']);

// Defer a set: kept in the batch, left out of the layout, never cut or unused.
printAddGroup('S');
assert.ok(setRemainingInScope('S',false));
assert.ok(!selectedPrintItems().some(a=>a.uid==='S'),'deferred set is not printed');
assert.deepEqual(deferredPrintItems().map(a=>a.key).sort(),[...sink].sort());
assert.ok(sink.every(k=>st.selection[k]),'deferral does not drop batch pieces');
assert.equal(unavailablePrintKeys().length,0,'deferred pieces are not reported as unavailable');
const deferredLayout=PrintBatch.pack(selectedPrintItems(),st.settings,PrintBatch.planStock(selectedPrintItems(),scrapInventory(),scrapUsed(),currentStockGap(st)));
assert.ok(deferredLayout.pieces.every(a=>!a.key.startsWith('S:')));
assert.equal(pieceState(),physical,'deferral changes no cut, Not using or include record');
{const {remainingFurnitureExcluded,...rest}=saved;assert.equal(JSON.stringify(rest),savedJson,'deferral only writes furniture scope');assert.equal(remainingFurnitureExcluded.S,true)}
assert.ok(!remainingItems().filter(a=>a.uid==='S').some(remainingScopedNeedsCut),'Pieces to cut sees the same deferral');
page='print';render();
let html=$('panel').innerHTML;
assert.match(html,/data-print-scope="S"(?![^>]*checked)/,'set checkbox unchecked when deferred');
assert.match(html,/Deferred · skipped/);
assert.match(html,/data-print-remove-set="S"/);
assert.ok(setRemainingInScope('S',true));
assert.deepEqual(selectedPrintItems().filter(a=>a.uid==='S').map(a=>a.key).sort(),[...sink].sort(),'re-including restores the set');

// Printed: explicit record, removes them from the batch, keeps cutting progress, undoable.
st.layout=PrintBatch.pack(selectedPrintItems(),st.settings,PrintBatch.planStock(selectedPrintItems(),scrapInventory(),scrapUsed(),currentStockGap(st)));
assert.ok(!printLayoutStale(st,selectedPrintItems()));
render();html=$('panel').innerHTML;
assert.ok(html.includes('>Mark '+(sink.length+1)+' printed<'));
assert.equal(printMarkPrinted(),sink.length+1);
assert.deepEqual(st.selection,{});
assert.ok(sink.every(k=>st.printed[k]?.at));
assert.equal(st.layout,null);
assert.equal(pieceState(),physical,'printing never marks a piece cut');
assert.equal(queuedPartLabel('S:SN1'),'Printed · add reprint');
assert.equal(printAddGroup('S'),0);assert.deepEqual(st.selection,{},'remaining skips printed templates');
printAddGroup('S',true);assert.ok(sink.every(k=>st.selection[k]),'Add all includes printed for a reprint');
st.selection={};
assert.ok(printUndoMark());
assert.equal(Object.keys(st.selection).length,sink.length+1);assert.deepEqual(st.printed,{});assert.ok(st.layout);
// Persisted across reload.
printMarkPrinted();printBatchData=undefined;
assert.ok(sink.every(k=>printState().printed[k]));
render();html=$('panel').innerHTML;
assert.match(html,/class="print-chip is-printed"/);
assert.equal(pieceState(),physical);
console.log('Passed print batch state: dedupe, set add/remove, deferred set kept but skipped without cut/unused changes, printed record and undo, reload, old-save migration.');
})()`)(assert);
