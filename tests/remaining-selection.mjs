import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
import '../packing.js';
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
const stub=()=>({dataset:{},style:{},value:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop,getBoundingClientRect:()=>({width:500,height:300})});
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,stub());return nodes.get(id)},createElement:stub,body:{append:noop},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,CSS:{escape:s=>s},innerWidth:1100,innerHeight:850,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','return (async()=>{'+source+`
const shelf=p.units.find(u=>u.name==='Open shelf counter').id,oven=p.units.find(u=>u.name==='Oven').id;
remainingMaterial='wood';
const plan=repackRemaining('wood');
const layoutCoords=()=>JSON.stringify(saved.remainingPlans.wood.sheets.map(s=>s.pieces.map(a=>[a.key,a.x,a.y,a.w,a.h])));
const before=layoutCoords(),stored=()=>JSON.parse(localStorage.getItem('mb-miniature-v1')).remainingPlans.wood;
const ovenSheet=plan.sheets.find(s=>s.pieces.some(a=>a.key.startsWith(oven+':')));
assert.ok(ovenSheet,'fixture: an oven piece is on a sheet');
// The live report: every oven piece is cut and only Open shelf counter is selected.
for(const a of remainingItems().filter(a=>a.uid===oven&&remainingNeedsCut(a)))setRemainingCut(a.key,true);
setRemainingScope('only',shelf);
const html=remainingPage(),all=remainingItems();
const ovenKeys=ovenSheet.pieces.filter(a=>all.find(v=>v.key===a.key)?.uid===oven).map(a=>a.key);
assert.ok(ovenKeys.length&&ovenKeys.every(k=>!remainingNeedsCut(all.find(a=>a.key===k))),'fixture: oven pieces cut');
const sheetsHtml=saved.remainingPlans.wood.sheets.map((s,i)=>remainingSheet(s,i,i,all)).join('');
assert.ok(html.includes(sheetsHtml.slice(0,200)),'page renders the same sheet markup');
for(const k of ovenKeys){
 assert.ok(!sheetsHtml.includes('data-remaining-cut="'+k+'"'),k+' has no table row');
 // A cut piece may only appear as a faint outline (it can share a sheet with a selected piece), never as an active one.
 const detail='data-remaining-detail="{&quot;key&quot;:&quot;'+k+'&quot;',faint='<g class="remaining-piece-faint" aria-hidden="true" '+detail;
 assert.equal(sheetsHtml.split(detail).length,sheetsHtml.split(faint).length,k+' is not drawn as an active piece');
}
// Sheets with nothing selected collapse to one line; others list exactly their selected pieces.
const left=all.filter(a=>a.material!=='card'&&remainingScopedNeedsCut(a));
let onSheets=0;
for(const [i,s] of saved.remainingPlans.wood.sheets.entries()){
 const active=s.pieces.filter(q=>remainingScopedNeedsCut(all.find(a=>a.key===q.key)));onSheets+=active.length;
 const one=remainingSheet(s,i,0,all);
 if(!active.length){assert.match(one,/^<div class="remaining-sheet-empty">/);assert.ok(!one.includes('<table'));continue}
 assert.ok(one.includes(' · '+active.length+' left</summary>'),'header count');
 assert.equal((one.match(/data-remaining-cut=/g)||[]).length,active.length,'table rows = header count');
 assert.equal((one.match(/class="remaining-piece-faint"/g)||[]).length,s.pieces.length-active.length,'others stay as faint outlines');
}
const shownTotal=Number(html.match(/<strong>(\\d+) still to cut/)[1]);
assert.equal(shownTotal,left.length);
const num=(h,re)=>Number(h.match(re)?.[1]||0);
const off=num(html,/<b>(\\d+)<\\/b> not on a sheet/),measure=num(html,/<b>(\\d+)<\\/b> need measuring/),on=num(html,/Saved · <b>(\\d+)<\\/b> on sheets/);
assert.equal(on,onSheets);assert.equal(on+off+measure,shownTotal,'sheet counts and total agree');
assert.ok(!html.includes('remaining-plan-issues'),'no banner when nothing changed');
// A selected, ready piece missing from the layout gets one plain banner line and counts still agree.
const missing=left.find(a=>remainingReady(a));assert.ok(missing,'fixture: a selected ready piece');
const backup=JSON.stringify(saved.remainingPlans.wood);
for(const s of saved.remainingPlans.wood.sheets)s.pieces=s.pieces.filter(a=>a.key!==missing.key);
const html2=remainingPage();
assert.match(html2,/needs a sheet\\. Placing it now\\./);assert.doesNotMatch(html2,/Previous layouts\\./);
assert.equal(num(html2,/<b>(\\d+)<\\/b> not on a sheet/),off+1);
saved.remainingPlans.wood=JSON.parse(backup);
// Nothing above moved a saved coordinate.
assert.equal(layoutCoords(),before);assert.equal(JSON.stringify(stored().sheets),JSON.stringify(saved.remainingPlans.wood.sheets));
console.log('Passed selection view: oven pieces hidden for Open shelf counter, counts agree, coordinates unchanged.');
})()`)(assert);
