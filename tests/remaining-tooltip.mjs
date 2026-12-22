import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
import '../packing.js';
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
const stub=()=>({dataset:{},style:{},value:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop,getBoundingClientRect:()=>({width:590,height:300})});
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,stub());return nodes.get(id)},createElement:stub,body:{append:noop},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,innerWidth:1100,innerHeight:850,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','fs','return (async()=>{'+source+`
repackRemaining('wood');
const all=remainingItems(),before=JSON.stringify(saved),recordsBefore=JSON.stringify([...localStorage.getItem('mb-miniature-v1')]);
const infoFor=key=>{const a=all.find(q=>q.key===key);assert.ok(a,key);return {key,id:a.id,name:a.name,unit:a.unit,w:a.w||10,h:a.h||10,x:0,y:0,grain:'Left to right',material:a.material,gap:2,sheet:1,cut:a.cut,retired:false};};
let checked=0;
for(const a of all.filter(a=>p.buildGuide.guides[a.uid])){
 const info=infoFor(a.key),m=remainingLocation(info);
 assert.ok(m.svg,a.key+' missing preview');
 assert.ok(m.svg.includes('data-catalog-highlight="'+a.key+'"'),a.key);
 const matches=[...m.svg.matchAll(/data-location-part="([^"]+)"/g)].map(v=>v[1]);
 assert.ok(matches.length&&matches.every(k=>k===a.id),a.key+' wrong geometry');
 assert.ok(!/NaN|Infinity/.test(m.svg),a.key);
 checked++;
}
for(const key of ['M:M1','M:M2','M:M3','M:BASE1','M:BASE2','M:BD1','M:GL1','M:GL2','M:GL3','M:GL4','M:GB1','M:GB2','M:GB3','M:GB4','C:C1','C:C2','C:C3','C:C4','C:CARD-BASE','C:BIRD-FRAME1','C:BIRD-FRAME2','C:GARDEN-LEFT-TRI1','C:GARDEN-LEFT-TRI2','C:GARDEN-BACK-TRI1','C:GARDEN-BACK-TRI2','C:GARDEN-BRACE1','C:GARDEN-BRACE2','C:ROOF-CARD',...all.filter(a=>a.key.startsWith('C:WIN-')).map(a=>a.key)]){
 const m=remainingLocation(infoFor(key));assert.ok(m.svg,key);assert.ok(m.svg.includes('data-catalog-highlight="'+key+'"'),key);assert.ok(!/NaN|Infinity/.test(m.svg),key);
}
// The full catalog/detail/finder uses the exact resolver too, not a generic box.
const walls=catalogItems().filter(a=>a.uid==='M'&&!a.retired);
assert.equal(walls.length,14);
for(const a of walls){
 const markup=catalogContext(a);
 assert.ok(markup.includes('data-catalog-highlight="'+a.key+'"'),a.key+' catalog missing highlight');
 assert.ok(!/NaN|Infinity/.test(markup),a.key);
 if(/^(GL|GB)[1-4]$/.test(a.id)){
  const labels=[...markup.matchAll(/data-location-part="([^"]+)"/g)].map(m=>m[1]);
  assert.ok(labels.length&&labels.every(k=>k===a.id),a.key+' highlighted incorrect frame member');
  assert.equal((markup.match(/<svg /g)||[]).length,2,a.key+' lacks focused and full-box views');
  assert.ok(markup.includes('See '+a.id+' in the full box'));
 }
}
const gl2=catalogItems().find(a=>a.key==='M:GL2');
const top=gardenInstalledFrames(false).find(v=>v.key==='GL2'),bottom=gardenInstalledFrames(false).find(v=>v.key==='GL1');
assert.ok(top.z>bottom.z);
assert.equal(top.owner,'gardenLeft');
assert.equal(top.z+top.size[2],p.architecture.finishToday.nominal.H);
assert.ok(catalogContext(gl2).includes('Left garden frame top rail'));
assert.ok(!catalogContext(gl2).includes('Schematic; check the actual fit.'));
assert.ok(!catalogContext(gl2).includes('Illustration only'));
assert.ok(!catalogContext(gl2).includes('Amber =')); 
const panel=$('catalogResults'),hit1={dataset:{catalogPiece:'M:GL1'},classList:{toggle:(_k,on)=>{hit1.active=on}},setAttribute:(_k,v)=>{hit1.pressed=v}},hit2={dataset:{catalogPiece:'M:GL2'},classList:{toggle:(_k,on)=>{hit2.active=on}},setAttribute:(_k,v)=>{hit2.pressed=v}};
let writes=0;
Object.defineProperty(panel,'innerHTML',{get:()=>'',set:()=>{writes++}});
panel.querySelectorAll=()=>[hit1,hit2];panel.scrollTop=580;
selectCatalogPiece('M:GL2');
assert.equal(writes,0,'selection must not rebuild the scrolled catalog');
assert.equal(panel.scrollTop,580);
assert.ok(hit2.active&&!hit1.active);
assert.equal(hit2.pressed,'true');
assert.ok($('catalogDetail').innerHTML.includes('data-catalog-highlight="M:GL2"'));
if(process.env.GL2_SVG){
 const svgs=catalogContext(gl2).match(/<svg[\\s\\S]*?<\\/svg>/g);
 svgs.forEach((svg,i)=>fs.writeFileSync(process.env.GL2_SVG+'-'+i+'.svg',svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')));
}
const e3=infoFor('E:E3'),e4=infoFor('E:E4');
const actual=remainingLocation(e3).svg;
assert.notEqual(actual,remainingLocation(e4).svg);
assert.ok(remainingLocation({key:'C:EX99',id:'EX99',unit:'Extra pieces'}).note.includes('No exact installed location'));
assert.ok(!remainingLocation({...e3,retired:true}).svg);
const target={dataset:{remainingDetail:JSON.stringify(e3)}};
showRemainingHover(target,1080,830);
assert.ok(remainingHover.innerHTML.includes('data-catalog-highlight="E:E3"'));
assert.ok(remainingHover.innerHTML.includes('Upright'));
assert.equal(remainingHover.hidden,false);
assert.equal(remainingHover.style.left,'502px');assert.equal(remainingHover.style.top,'542px');
hideRemainingHover();assert.equal(remainingHover.hidden,true);
showRemainingHover({dataset:{remainingDetail:JSON.stringify(e4)}},10,10);
assert.ok(remainingHover.innerHTML.includes('data-catalog-highlight="E:E4"'));
assert.ok(!remainingHover.innerHTML.includes('data-catalog-highlight="E:E3"'));
assert.equal(JSON.stringify(saved),before);assert.equal(JSON.stringify([...localStorage.getItem('mb-miniature-v1')]),recordsBefore);
if(process.env.HOVER_SVG)fs.writeFileSync(process.env.HOVER_SVG,actual.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));
console.log('Passed exact installed geometry across '+checked+' active furniture parts, architecture previews, unmodeled/retired fallbacks, tooltip switching/dismissal/position exact catalog highlights for every active wall part, preserved catalog scroll and immutable records.');
})()`)(assert,fs);
