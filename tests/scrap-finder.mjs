import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
import '../packing.js';
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,String(v))};
const stub=()=>({dataset:{},style:{},value:'',innerHTML:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop,getBoundingClientRect:()=>({width:500,height:300})});
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,stub());return nodes.get(id)},createElement:stub,body:{append:noop},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,CSS:{escape:s=>s},innerWidth:1100,innerHeight:850,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
await Function('assert','return (async()=>{'+fs.readFileSync('app.js','utf8')+`
page='build';remainingMaterial='wood';
// Your own scrap: any whole-mm size, used before new stock and validated.
assert.equal(nextScrapLabel(),'L');
assert.match(addCustomScrap('A',50,50,'thin','x'),/label/);assert.match(addCustomScrap('Q',1,50,'thin','x'),/whole-mm/);
assert.equal(addCustomScrap('L',150,120,'thin','y'),'');
assert.ok(scrapInventory().some(s=>s.id==='L'&&s.custom&&s.zones[0][2]===150));
assert.match(scrapInventoryPanel(),/Scrap L<\\/b>/);assert.match(scrapInventoryPanel(),/data-scrap-add/);
const plan=repackRemaining('wood'),onL=plan.sheets.find(s=>s.stock?.id==='L');
assert.ok(onL,'the new scrap is used before new stock');
assert.equal(onL.axis,'y');for(const q of onL.pieces){const a=remainingItems().find(v=>v.key===q.key);assert.equal(a.material,'thin');assert.equal(q.rotated?(a.grain==='x'?'y':'x'):a.grain,'y','grain follows the scrap')}
assert.ok(Packing.fits(onL.pieces,150,120,plan.gap));
// Fit a few pieces: a preview rectangle, never a saved layout.
const before=JSON.stringify([saved.remainingPlans,saved.remainingHistory,saved.cut]);
const picks=remainingItems().filter(a=>a.material==='thin'&&remainingReady(a)&&remainingInScope(a)).slice(0,5);
saved.fitFinder={keys:picks.map(a=>a.key),gap:2};
const {groups,gap}=fitFinderGroups();assert.equal(gap,2);assert.equal(groups.length,1);
const g=groups[0];assert.ok(Packing.fits(g.pieces,...g.size,2),'no overlap, 2 mm spacing, inside the rectangle');
for(const q of g.pieces){const a=picks.find(v=>v.key===q.key);assert.deepEqual([q.w,q.h],a.grain==='x'?[a.w,a.h]:[a.h,a.w],'grain runs along the rectangle width')}
const area=picks.reduce((n,a)=>n+a.w*a.h,0);assert.ok(g.size[0]*g.size[1]>=area);
const html=remainingPage();assert.match(html,/Fit a few pieces<\\/b> · 5 picked/);assert.match(html,new RegExp(g.size[0]+' × '+g.size[1]+' mm'));
assert.ok(g.fits.every(id=>{const s=scrapInventory().find(v=>v.id===id);return s.material==='thin'&&s.zones.some(z=>s.grain==='x'?g.size[0]<=z[2]&&g.size[1]<=z[3]:g.size[1]<=z[2]&&g.size[0]<=z[3])}),'listed scraps really fit');
assert.equal(JSON.stringify([saved.remainingPlans,saved.remainingHistory,saved.cut]),before,'the finder saved nothing');
console.log('Passed scraps: custom sizes used first with grain, fit finder gives a compact preview rectangle and saves no layout.');
})()`)(assert);
