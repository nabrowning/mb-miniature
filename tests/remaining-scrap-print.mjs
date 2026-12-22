import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
import '../packing.js';
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
const stub=()=>({dataset:{},style:{},value:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop,getBoundingClientRect:()=>({width:500,height:300})});
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,stub());return nodes.get(id)},createElement:stub,body:{append:noop},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,innerWidth:1100,innerHeight:850,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','fs','return (async()=>{'+source+`
const validate=(plan,kind)=>{
 const all=remainingItems(),frozen=new Set(plan.sheets.filter(s=>remainingSheetFrozen(s,all))),fixed=new Set([...frozen].flatMap(s=>s.pieces.map(a=>a.key)));
 const want=all.filter(a=>(a.material==='card')===(kind==='card')&&remainingReady(a)&&remainingInScope(a)&&!fixed.has(a.key)).map(a=>a.key).sort();
 const keys=plan.sheets.filter(s=>!frozen.has(s)).flatMap(s=>s.pieces.map(a=>a.key)).concat(plan.unfit);
 assert.deepEqual(keys.sort(),want);assert.equal(new Set([...keys,...fixed]).size,keys.length+fixed.size);
 let fallback=false;
 for(const sh of plan.sheets){
  if(sh.stock){
   assert.ok(!fallback,'scraps must precede fallback sheets');
   assert.equal(sh.material,sh.stock.material);assert.equal(sh.axis,sh.stock.grain);
   if(!frozen.has(sh))assert.ok(!stockUnavailable(sh));
  }else fallback=true;
  if(sh.unlisted)assert.deepEqual(sh.size,[Math.max(...sh.pieces.map(a=>a.x+a.w)),Math.max(...sh.pieces.map(a=>a.y+a.h))]);
  for(const q of sh.pieces){
   const a=all.find(v=>v.key===q.key);
   assert.equal(a.material,sh.material);
   assert.deepEqual([q.w,q.h],q.rotated?[a.h,a.w]:[a.w,a.h]);
   if(sh.material!=='card')assert.equal(q.rotated?(a.grain==='x'?'y':'x'):a.grain,sh.axis);
   assert.ok([q.w,q.h,q.x,q.y].every(Number.isInteger));
   assert.ok(q.x>=0&&q.y>=0&&q.x+q.w<=sh.size[0]&&q.y+q.h<=sh.size[1]);
   if(sh.stock)assert.ok(sh.stock.zones.some(([x,y,w,h])=>q.x>=x&&q.y>=y&&q.x+q.w<=x+w&&q.y+q.h<=y+h),q.key+' not in wood');
   for(const b of sh.pieces)if(b!==q)assert.ok(q.x+q.w+plan.gap<=b.x||b.x+b.w+plan.gap<=q.x||q.y+q.h+plan.gap<=b.y||b.y+b.h+plan.gap<=q.y,q.key+' overlaps '+b.key);
  }
 }
};
let plan;
for(const gap of [1,2,3]){setPreferredGap(gap);plan=repackRemaining('wood');validate(plan,'wood');assert.ok(plan.sheets.some(s=>s.stock));}
const old=JSON.stringify(plan),state=JSON.stringify([saved.cut,saved.rework,saved.work,saved.remainingNotUsing]);
saved.remainingFurnitureExcluded={AC:true};save();
assert.equal(JSON.stringify(saved.remainingPlans.wood),old);
assert.equal(JSON.stringify([saved.cut,saved.rework,saved.work,saved.remainingNotUsing]),state);
assert.equal(JSON.parse(localStorage.getItem('mb-miniature-v1')).remainingFurnitureExcluded.AC,true);
assert.ok(remainingPage().includes('Choose furniture'));
assert.ok(remainingPage().includes('New wood sizes (optional)'));
assert.ok(remainingPage().includes('Not selected ('));
const sh=plan.sheets.find(s=>s.stock&&remainingSheetActive(s).length>2);
assert.ok(sh);
const q=remainingSheetActive(sh)[0],other=remainingSheetActive(sh)[1];
setRemainingCut(q.key,true,{kind:'wood',index:plan.sheets.indexOf(sh)});setRemainingNotUsing(other.key,'actual replacement');
const active=remainingSheetActive(sh);
assert.ok(active.length);
assert.ok(active.every(a=>!a.key.startsWith('AC:')&&a.key!==q.key&&a.key!==other.key));
const info=remainingSheet(sh,0,0,remainingItems());
assert.ok(info.includes('JADENS PDF'));assert.ok(info.includes('grain left to right')||info.includes('grain top to bottom'));
assert.ok(!info.includes('Grain must run'));
assert.ok(!info.includes('data-remaining-cut="'+q.key+'"'));
assert.ok(!info.includes('data-remaining-cut="'+other.key+'"'));
assert.ok(!info.includes('data-remaining-cut="AC:'));
const pdf=remainingSheetPdf(sh,0);
assert.equal(pdf.pieces.length,active.length);
assert.deepEqual(pdf.pieces.map(p=>p.key).sort(),active.map(a=>a.key).sort());
for(const a of pdf.pieces){
 const v=active.find(q=>q.key===a.key),f=pdf.fixed;
 assert.deepEqual([a.x,a.y,a.w,a.h],f.turn?[pdf.options.margin+f.footprint[1]-v.y-v.h,10+v.x,v.h,v.w]:[pdf.options.margin+v.x,10+v.y,v.w,v.h]);
}
const art=PrintBatch.art(pdf);assert.ok(art.paths.some(p=>p.points[1][0]-p.points[0][0]===art.refLength));
assert.ok(PrintBatch.pdf(pdf).length>100);
if(process.env.FIXED_PDF)fs.writeFileSync(process.env.FIXED_PDF,PrintBatch.pdf(pdf));
printState().selection={};addRemainingSheetToBatch(sh);
assert.deepEqual(Object.keys(printState().selection).sort(),active.map(a=>a.key).sort());
assert.equal(JSON.stringify(saved.remainingPlans.wood.sheets.map(s=>s.pieces)),JSON.stringify(JSON.parse(old).sheets.map(s=>s.pieces)),'checks and batch adds move no piece');
assert.ok(retireScrap(PrintBatch.stockKey(sh.stock)));
assert.throws(()=>remainingSheetPdf(sh,0),/used or re-cataloged/);
// The cut-started sheet on the retired scrap stays exactly as drawn; fresh sheets avoid that scrap.
const kept=JSON.stringify(sh);
plan=repackRemaining('wood');validate(plan,'wood');
const onRetired=plan.sheets.filter(s=>s.stock?.id===sh.stock.id);
assert.equal(onRetired.length,1);assert.equal(JSON.stringify(onRetired[0]),kept);
assert.ok(!plan.sheets.filter(s=>s!==onRetired[0]).flatMap(s=>s.pieces).some(a=>a.key.startsWith('AC:')));
saved.remainingFurnitureExcluded={};save();
assert.ok(remainingItems().some(a=>a.uid==='AC'&&remainingScopedNeedsCut(a)));
saved.remainingStock={card:[200,280,'none']};
const card=repackRemaining('card');validate(card,'card');
const k=printableItems().find(a=>a.key==='O:K1');
const picker=printPickerInfo(k),loc=remainingLocation(picker);
assert.ok(loc.svg.includes('data-catalog-highlight="O:K1"'));assert.ok(!remainingInfoMarkup(picker).includes('From left:'));
assert.ok(printRows([k]).includes('data-remaining-detail'));
showRemainingHover({dataset:{remainingDetail:JSON.stringify(picker)}},10,10);
assert.ok(remainingHover.innerHTML.includes('data-catalog-highlight="O:K1"'));
assert.ok(!remainingHover.innerHTML.includes('undefined'));
const tiny={key:'MIN',id:'MIN',name:'Test',unit:'Test',w:2,h:3,x:0,y:0,grain:'y',material:'thin'};
assert.ok(PrintBatch.fixedSheet([tiny],{size:[10,10],gap:2,axis:'y',label:'test'},{margin:5}).length>0);
assert.throws(()=>PrintBatch.fixedSheet([{...tiny,w:210,h:210}],{size:[220,220],gap:2,axis:'y'},{}),/wider than the roll/);
console.log('Passed real remaining-stock allocation at 1/2/3 mm, every piece exactly once, scope/filter, retained marks, direct PDF coordinates/calibration, add-to-batch, retirement, both materials and exact oven tooltip.');
})()`)(assert,fs);
