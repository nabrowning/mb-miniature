import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
import '../packing.js';
// CUT-21: Natalie's Oven pieces K1-K11 were planned on Scrap H, then checked off in the
// Still to cut list because they were cut earlier from other wood. Scrap H must never read
// "all cut" (or carry any tag) unless every piece on it was cut from H.
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,String(v))};
const stub=()=>({dataset:{},style:{},value:'',innerHTML:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop,getBoundingClientRect:()=>({width:500,height:300})});
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,stub());return nodes.get(id)},createElement:stub,body:{append:noop},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,CSS:{escape:s=>s},innerWidth:1100,innerHeight:850,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
const boot=body=>Function('assert','return (async()=>{'+source+'\n'+body+'\n})()')(assert);
// Shared setup: only the Oven selected, K1-K11 uncut, a saved layout that puts them on Scrap H.
const setup=`
const settle=()=>new Promise(r=>setTimeout(r,500));
page='build';remainingMaterial='wood';
const oven=remainingItems().filter(a=>a.uid==='O'&&/^K\\d+$/.test(a.id)),ovenScope=remainingScopeId(oven[0]),kKeys=oven.map(a=>a.key);
const only=scope=>{saved.remainingFurnitureExcluded=Object.fromEntries(remainingItems().map(a=>[remainingScopeId(a),remainingScopeId(a)!==scope]));save()};
only(ovenScope);for(const k of kKeys)saved.cut[k]=false;save();
await runRemainingRepack('wood',{manual:true});
const iH=saved.remainingPlans.wood.sheets.findIndex(s=>s.stock?.id==='H');
assert.ok(iH>=0&&kKeys.every(k=>saved.remainingPlans.wood.sheets[iH].pieces.some(q=>q.key===k)),'fixture: the saved layout puts K1-K11 on Scrap H');
const hText=()=>{const html=remainingPage(),now=html.slice(0,html.indexOf('Previous layouts')>=0?html.indexOf('Previous layouts'):html.length);
 return (now.match(/<summary>[^<]*Scrap H[^]*?<\\/summary>|<div class="remaining-sheet-empty">Scrap H[^]*?<\\/div>/)||[''])[0].replace(/<[^>]+>/g,'')};
`;
// 1. Every K piece checked off in the list, then only Walls selected.
await boot(setup+`
for(const k of kKeys)setRemainingCut(k,true);
assert.ok(saved.remainingPlans.wood.sheets.every(s=>!s.cutFrom&&!s.printedAt),'list check-offs freeze no sheet');
assert.deepEqual(scrapUsed(),{},'list check-offs use up no scrap');
assert.doesNotMatch(hText(),/all cut|Cutting started|Printed/,'Scrap H right after the list ticks: '+hText());
only('W');scheduleRemainingRepack();await settle();
const h=hText();
assert.doesNotMatch(h,/all cut|Cutting started|Printed/,'Scrap H with only Walls selected: '+h);
assert.ok(!h||/^Scrap H · nothing to cut for the selected furniture$/.test(h)||/Scrap H · 150 × 100 mm · \\d+ left/.test(h),'Scrap H is gone, empty, or holds new pieces: '+h);
assert.ok(kKeys.every(k=>remainingItems().find(a=>a.key===k).cut),'cut marks stay');
console.log('Passed list ticks: K1-K11 checked off in the list never make Scrap H "all cut" or tagged; H shows: '+(h||'(not shown)'));
`);
// 2. One tick in H's own table starts cutting from H; the rest ticked in the list do not count.
records.clear();
await boot(setup+`
setRemainingCut(kKeys[0],true,{kind:'wood',index:iH});
const H=saved.remainingPlans.wood.sheets[iH],rest=H.pieces.map(q=>q.key).filter(k=>k!==kKeys[0]);
assert.match(hText(),/Cutting started/);
for(const k of rest)setRemainingCut(k,true);
assert.deepEqual(H.cutFrom.keys,[kKeys[0]],'only the table tick counts as cut from H');
const h=hText();
assert.doesNotMatch(h,/all cut/,'list ticks never finish a sheet: '+h);
assert.match(h,/^Scrap H · nothing to cut for the selected furniture Cutting started$/);
// Every piece on H ticked in H's own table: then, and only then, "all cut".
for(const k of rest)setRemainingCut(k,true,{kind:'wood',index:iH});
assert.match(hText(),/^Scrap H · all cut$/);
console.log('Passed table vs list: one table tick plus list ticks reads "nothing to cut", all table ticks read "all cut".');
`);
// 3. Migration of a state saved under CUT-20: H holds K1-K11 with a cut-from record made by
// ticks, all K pieces cut, only Walls selected. The tick-made record goes, the layout is kept.
records.clear();
await boot(setup+`
const H=saved.remainingPlans.wood.sheets[iH];
for(const k of kKeys)saved.cut[k]=true;
H.cutFrom={at:'2026-12-22T23:12:27.517Z',keys:H.pieces.map(q=>q.key)};
saved.remainingFreezeRevision=2;only('W');
localStorage.setItem('mb-miniature-v1',JSON.stringify(saved));
globalThis.oldPlan=JSON.stringify(saved.remainingPlans.wood);globalThis.oldCut=JSON.stringify(saved.cut);globalThis.oldHistory=(saved.remainingHistory?.wood||[]).length;
`);
await boot(`
const settle=()=>new Promise(r=>setTimeout(r,500));
assert.equal(saved.remainingFreezeRevision,3);
assert.equal(JSON.stringify(saved.remainingHistory.wood[0]),globalThis.oldPlan,'the old layout is kept under Previous layouts');
assert.equal(saved.remainingHistory.wood.length,globalThis.oldHistory+1);
assert.equal(JSON.stringify(saved.cut),globalThis.oldCut,'cut marks untouched');
assert.ok(saved.remainingPlans.wood.sheets.every(s=>!s.cutFrom),'no tick-made cut-from record remains');
page='remaining';remainingMaterial='wood';try{render()}catch{}await settle();
const html=remainingPage(),now=html.slice(0,html.indexOf('Previous layouts'));
assert.doesNotMatch(now,/Scrap H · all cut|Cutting started|Printed/);
assert.match(scrapInventoryPanel(),new RegExp(scrapInventory().length+'/'+scrapInventory().length+' available'));
console.log('Passed migration: Scrap H loses its tick-made "all cut", old layout under Previous layouts, cut marks unchanged.');
`);
