import '../print-batch.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const nodes=new Map(),records=new Map();
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
const noop=()=>{};
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',innerHTML:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop,focus:noop,select:noop,showModal(){this.open=true},close(){this.open=false}});return nodes.get(id)},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','return (async()=>{'+source+`
const find=q=>{input.value=q;listMatches();return results.innerHTML};

// Search finds pieces, furniture, build steps and tools.
assert.ok(find('B7').includes('data-inspect="B:B7"'),'piece');
assert.ok(find('sink').includes('data-furniture="S"'),'furniture');
assert.ok(find('hinge').includes('data-jump="'),'build step');
// Walls & floors steps are build steps too (QA 2026-12-22: "corner tie", the next step, found nothing).
assert.ok(find('corner tie').includes('data-arch-open-step="62" data-arch-owner="facade"'),'walls & floors step');
assert.ok(find('garden floor').includes('data-arch-open-step="'),'walls & floors step by title words');
assert.ok(!find('B7').includes('data-arch-open-step='),'no walls & floors rows for a furniture piece');
for(const [q,key] of [['J12','J12'],['spacer','J27'],['clamp','clamp'],['square','square'],['shim','J01']])assert.ok(find(q).includes('data-tool="'+key+'"'),'tool '+q);
assert.ok(!find('').includes('data-tool='),'no tool rows before typing');
assert.ok(find('zzzz').includes('No match'));

// Every tool lists only steps that exist, and the tool panel links to them.
const tools=toolList();
assert.ok(tools.length>=20&&tools.every(t=>t.name&&t.steps.every(([uid,i])=>p.buildGuide.guides[uid]?.[Number(i)])));
const j12=tools.find(t=>t.key==='J12');assert.ok(j12.steps.length>0);
showTool('J12');assert.ok(results.innerHTML.includes('data-find-back')&&results.innerHTML.includes('data-jump="'+j12.steps[0].join(':')+'"'));
// A bare open resumes the last query; opening for a piece starts clean.
input.value='J12';openFind();assert.equal(input.value,'J12');openFind('B:B7');assert.equal(input.value,'');

// The nav names the page you are on, including pages inside the More menu.
page='floor';let nav=primaryNav();assert.ok(nav.includes('nav-tools active')&&nav.includes('>Floor plan<'));
page='build';nav=primaryNav();assert.ok(!nav.includes('nav-tools active')&&nav.includes('>More<'));
page='distress';assert.ok(primaryNav().includes('>Distress &amp; sort<'));

// Breadcrumbs show only the trail below the tabs: none on top-level pages.
globalThis.history=undefined;
for(const pg of ['build','full','remaining','print','work','floor','progress']){page=pg;sceneSelection='';assert.equal(breadcrumbs(),'',pg)}
page='cut';board='thinSmall';sheet=2;assert.ok(breadcrumbs().includes('Sheet 3'));
page='full';sceneSelection='D';guideMode='active';saved.assemblySteps.D=7;assert.ok(breadcrumbs().includes('Walkthrough · step 8')&&breadcrumbs().includes('data-crumb="object"'));
page='pieces';catalogKey='B:B7';assert.ok(breadcrumbs().includes('data-crumb="pieces-root"')&&breadcrumbs().includes('B7'));
catalogKey='';assert.equal(breadcrumbs(),'');

// Routes round-trip through the URL hash.
const stack=[],loc={href:'http://test/',hash:''};let hi=-1;
globalThis.location=loc;
globalThis.history={get state(){return stack[hi]?.state},pushState(state,_t,url){stack.splice(hi+1);stack.push({state,url});hi++;loc.hash=url;loc.href='http://test/'+url},replaceState(state,_t,url){if(hi<0){hi=0;stack[0]={state,url}}else stack[hi]={state,url};loc.hash=url.startsWith('#')?url:loc.hash;loc.href='http://test/'+loc.hash}};
for(const hash of ['#/build','#/explore','#/explore/B','#/explore/D/guide/7','#/pieces-to-cut/card','#/cut/thinSmall/sheet-3','#/pieces','#/pieces/B%3AB7','#/print','#/progress','#/floor','#/work']){
 loc.hash=hash;const r=routeFromHash();assert.ok(r,hash);assert.ok(applyRoute(r),hash);assert.equal(routeHash(currentRoute()),hash,'round trip '+hash);
}
// A bad link lands on the nearest real page: unknown page -> Build, unknown object -> the Explore overview, unknown board -> current board.
loc.hash='#/nowhere';assert.deepEqual(routeFromHash(),{mb:{route:{page:'build'}}});
loc.hash='#/explore/ZZZ/guide/2';assert.deepEqual(routeFromHash(),{mb:{route:{page:'full'}}});assert.ok(applyRoute(routeFromHash()));assert.equal(routeHash(currentRoute()),'#/explore');
loc.hash='#/cut/nope';assert.equal(routeFromHash().mb.route.board,undefined);
loc.hash='';assert.equal(routeFromHash(),null,'no hash is not a link');

// Back/forward restore the page and its filters. Navigating never moves saved cutting data.
stack.length=0;hi=-1;page='build';sceneSelection='';guideMode='';remainingMaterial='wood';catalogKey='';catalogQuery='';catalogUnit='all';syncRoute();
const savedCutData=()=>JSON.stringify([saved.cut,saved.cutLayouts,saved.remainingPlans,saved.remainingHistory,saved.work,saved.rework]);
const before=savedCutData();
goPrimary('remaining');remainingMaterial='card';render();
goPrimary('pieces');catalogQuery='drawer';catalogUnit='D';$('catalogSearch').value='drawer';$('catalogUnit').value='D';render();
const piecesState=stack.length-1;
goPrimary('floor');goPrimary('work');
assert.equal(page,'work');assert.equal(stack.length,6,'one history entry per page or material tab');
hi=piecesState;applyRoute(stack[hi].state);assert.equal(page,'pieces','back to pieces');assert.equal(catalogQuery,'drawer','query restored');assert.equal(catalogUnit,'D','furniture filter restored');
hi=2;applyRoute(stack[hi].state);assert.equal(page,'remaining','back to cardstock');assert.equal(remainingMaterial,'card','material restored');
hi=1;applyRoute(stack[hi].state);assert.equal(page,'remaining','back to wood');assert.equal(remainingMaterial,'wood','wood restored');
hi=5;applyRoute(stack[hi].state);assert.equal(page,'work','forward to work');
assert.equal(stack.length,6,'back/forward adds no history');
// Revisiting a tab keeps the selection made there.
remainingMaterial='card';goPrimary('remaining');assert.equal(remainingMaterial,'card');
goPrimary('pieces');assert.equal(catalogQuery,'drawer');assert.equal(catalogUnit,'D');
for(const pg of ['build','full','remaining','pieces','cut','print','work','floor','elev','distress','edit','progress','notes','drawers'])goPrimary(pg);
assert.equal(savedCutData(),before,'navigation must not repack or change cutting progress');
console.log('Passed nav: search finds pieces, furniture, steps and tools; routes round-trip; back/forward restore state; navigation leaves cutting data alone.');
})()`)(assert);
