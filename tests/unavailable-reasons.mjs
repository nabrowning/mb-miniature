import fs from 'node:fs';
import '../print-batch.js';
import '../packing.js';
import assert from 'node:assert/strict';
const nodes=new Map(),records=new Map();
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
const noop=()=>{};
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop});return nodes.get(id)},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','source','return (async()=>{'+source+`

// The shared helper: reason text for hover, focus, touch and screen readers; never the bare disabled attribute.
const a=whyOff('Pick a piece first.');
assert.ok(a.includes('aria-disabled="true"'));
assert.ok(a.includes('data-why="Pick a piece first."'));
assert.ok(a.includes('title="Pick a piece first."'));
assert.ok(/aria-describedby="why\\d+"/.test(a));
assert.ok(!/\\sdisabled[\\s>=]/.test(a+' '));
assert.equal(whyOff('Pick a piece first.'),a,'one reason, one description id');
assert.ok(document.getElementById('whyReasons').innerHTML.includes('Pick a piece first.'));
assert.throws(()=>whyOff(''));
assert.throws(()=>whyOff('   '));
assert.throws(()=>whyOff(undefined));
assert.equal(whyIf(false,'Unused.'),'');
assert.equal(whyIf(true,'Pick a piece first.'),a);

// Source lint: the bare disabled attribute is only allowed on a titled <option>, which cannot be focused.
const code=source.split('\\n').filter(l=>!/^\\s*\\/\\//.test(l)).join('\\n');
for(const m of code.matchAll(/(?<![-\\w])disabled(?![-\\w])/g)){
 const around=code.slice(Math.max(0,m.index-40),m.index+80);
 assert.ok(/<option|' disabled title="/.test(around)&&around.includes('title="'),'raw disabled attribute without a reason near: '+around);
}

// Render every page that can show an unavailable control, then check each one carries its reason.
const pages=[];
const grab=()=>pages.push($('panel').innerHTML);
const showPage=name=>{page=name;guideMode='';sceneSelection='';render();grab()};
for(const name of ['build','full','remaining','print','cut','edit','progress','work','pieces','drawers','floor','elev','distress'])showPage(name);
remainingMaterial='card';showPage('remaining');remainingMaterial='wood';
const woodKey=remainingItems().find(a=>a.material!=='card'&&!a.cut&&!a.notUsing).key;
assert.ok(setRemainingNotUsing(woodKey,'test reason'));showPage('remaining');restoreRemainingUse(woodKey);
// A saved wood layout whose scrap has since been marked used: its sheet buttons say so.
repackRemaining('wood');remainingMaterial='wood';showPage('remaining');
assert.ok(pages.at(-1).includes('>JADENS PDF<'),'saved layout shows its sheet buttons');
const scrapSheet=saved.remainingPlans.wood.sheets.findIndex(s=>s.stock&&remainingSheetActive(s).length);
assert.ok(scrapSheet>=0,'the layout uses a labeled scrap');
const priorUsage=saved.scrapUsage;
saved.scrapUsage={...(priorUsage||{}),[PrintBatch.stockKey(saved.remainingPlans.wood.sheets[scrapSheet].stock)]:{used:true}};
showPage('remaining');
for(const attr of ['data-print-sheet','data-plain-sheet']){
 const at=pages.at(-1).indexOf(attr+'="'+scrapSheet+'"');
 assert.ok(at>=0&&pages.at(-1).slice(at,at+400).includes('data-why="This scrap is used or re-cataloged. Repack on available stock to print it."'),attr+' explains the used scrap');
}
saved.scrapUsage=priorUsage;
assert.ok(printAdd('T:TL1'));showPage('print');
printState().selection={};persistPrint();
for(const id of Object.keys(p.buildGuide.guides)){workOpen(id+':0');grab();pages.push(hingeGuide(id,true));pages.push(magnetGuide(id,true))}
for(const id of Object.keys(p.architecture.groups)){
 const ids=architectureIndices(id);if(!ids.length)continue;
 page='full';sceneSelection=id;guideMode='architecture';(saved.architectureStep??={})[id]=ids[0];render();grab();
 guideMode='';render();grab();
}
const html=pages.join('\\n');
const tags=[...html.matchAll(/<(?:button|input|select|textarea)\\b[^>]*>/g)].map(m=>m[0]);
const off=tags.filter(t=>t.includes('aria-disabled="true"'));
assert.ok(off.length>=12,'expected the pages above to show many unavailable controls, found '+off.length);
for(const t of tags)assert.ok(!/\\sdisabled(\\s|=|>|\\/)/.test(t),'raw disabled attribute on '+t.slice(0,120));
for(const t of off){
 assert.ok(/data-why="[^"]{8,}"/.test(t),'no reason on '+t.slice(0,120));
 assert.ok(/title="[^"]{8,}"/.test(t),'no title on '+t.slice(0,120));
 const id=/aria-describedby="(why\\d+)"/.exec(t)?.[1];
 assert.ok(id&&document.getElementById('whyReasons').innerHTML.includes('id="'+id+'"'),'no description element for '+t.slice(0,120));
}
for(const m of html.matchAll(/<option\\b[^>]*>/g))if(/\\sdisabled(\\s|>|=)/.test(m[0]))assert.ok(/title="[^"]{8,}"/.test(m[0]),'disabled option without reason: '+m[0]);
const kinds=new Set(off.map(t=>/data-[a-z-]+/.exec(t.replace(/data-why/,''))?.[0]));
assert.ok(kinds.size>=6,'expected several kinds of unavailable control, found '+[...kinds].join(', '));
console.log('Passed unavailable controls: '+off.length+' controls across '+kinds.size+' kinds all carry a reason, no raw disabled attribute remains in source or rendered pages.');
console.log('Passed unavailable-control helper: reason in title, data-why and aria-describedby; aria-disabled instead of disabled; empty reasons rejected.');
})()`)(assert,source);
