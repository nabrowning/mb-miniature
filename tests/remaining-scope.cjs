const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const app = fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
const html = fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const code = app.slice(app.indexOf('const remainingScopeId='),app.indexOf('function remainingSheetTools('));
assert.ok(code.includes('function remainingFurnitureFilter'));
const all = [
 {key:'D:1',uid:'D',unit:'Drawer counter',material:'thick',include:true},
 {key:'D:2',uid:'D',unit:'Drawer counter',material:'thin',include:true},
 {key:'M:1',uid:'M',unit:'Walls',material:'thick',include:true},
 {key:'C:1',uid:'C',unit:'Walls & openings',material:'card',include:true},
 {key:'D:3',uid:'D',unit:'Drawer counter',material:'thick',include:true,cut:true},
 {key:'M:2',uid:'M',unit:'Walls',material:'thick',include:true,notUsing:{reason:'Replaced'}},
 {key:'C:2',uid:'C',unit:'Walls & openings',material:'card',include:true,cut:true},
 {key:'X:1',uid:'C',custom:true,unit:'Extra pieces',material:'card',include:true},
 {key:'J:1',uid:'J',unit:'Spacers',material:'thick',include:false}
];
let saves=0,refreshes=0,focused='';
const saved={remainingPlans:{wood:{sheets:[{pieces:[{key:'D:1',x:3,y:4},{key:'M:1',x:8,y:9}]}]},card:{sheets:[{pieces:[{key:'C:1',x:2,y:2}]}]}},cut:{'D:3':true},work:{steps:{'D:1':{done:true}}},remainingNotUsing:{'M:2':{reason:'Replaced'}}};
const before=JSON.stringify(saved);
const ctx=vm.createContext({saved,remainingItems:()=>all,remainingNeedsCut:a=>!!a&&a.include&&!a.cut&&!a.notUsing,esc:s=>String(s).replace(/&/g,'&amp;'),save:()=>{saves++;return true},refreshRemaining:()=>refreshes++,CSS:{escape:s=>s},$:()=>({querySelector:sel=>({focus:()=>{focused=sel}})})});
vm.runInContext(code,ctx);
const run=s=>vm.runInContext(s,ctx);
const initial=run('remainingFurnitureFilter(remainingItems())');
assert.match(initial,/4 of 4 selected/);
assert.match(initial,/Drawer counter <small>\(2\)<\/small>/);
assert.match(initial,/aria-label="Show only Walls &amp; openings"/);
assert.equal((initial.match(/data-remaining-scope-only=/g)||[]).length,4);
run("setRemainingScope('only','D')");
assert.deepEqual(Array.from(run('remainingItems().filter(remainingScopedNeedsCut).map(a=>a.key)')),['D:1','D:2']);
assert.match(run('remainingFurnitureFilter(remainingItems())'),/1 of 4 selected/);
assert.match(focused,/scope-only="D"/);
assert.deepEqual(Array.from(run('remainingSheetActive(saved.remainingPlans.wood.sheets[0]).map(a=>a.key)')),['D:1']);
assert.equal(run('remainingSheetActive(saved.remainingPlans.card.sheets[0]).length'),0);
run("setRemainingScope('only','C')");
assert.deepEqual(Array.from(run('remainingItems().filter(remainingScopedNeedsCut).map(a=>a.key)')),['C:1']);
run("setRemainingScope('only','extra')");
assert.deepEqual(Array.from(run('remainingItems().filter(remainingScopedNeedsCut).map(a=>a.key)')),['X:1']);
run("setRemainingScope('none')");
assert.equal(run('remainingItems().filter(remainingScopedNeedsCut).length'),0);
run("setRemainingScope('all')");
assert.equal(run('remainingItems().filter(remainingScopedNeedsCut).length'),5);
assert.equal(saves,5);assert.equal(refreshes,5);
const {remainingFurnitureExcluded,...unchanged}=saved;
assert.equal(JSON.stringify(unchanged),before);
assert.match(app,/if\(d\.remainingScopeOnly\)\{setRemainingScope\('only',d\.remainingScopeOnly\)/);
assert.match(html,/\.remaining-furniture-grid\{display:flex;flex-wrap:wrap/);
assert.match(html,/\.remaining-furniture-name small\{display:inline;white-space:nowrap/);
assert.match(app,/data-print-sheet="'\+i\+'"'\+\(noPdf\?whyOff\(noPdf\):' title="'\+esc\(PrintBatch\.targets\.jadens\.use\)/);
assert.match(app,/data-plain-sheet="'\+i\+'"/);
assert.match(app,/d\.plainSheet!==undefined\?'plain':'jadens'/);
assert.match(app,/'printPlain'in d\?'plain':'jadens'/);
console.log('PASS: remaining scope, filter counts, cross-material sheet filtering, unchanged plan/progress, print labels and offsets.');
