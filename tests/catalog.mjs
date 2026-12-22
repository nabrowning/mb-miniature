// Geometry and DOM-identity regression; run with node tests/catalog.mjs.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
const nodes=new Map(),records=new Map();
const noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop});return nodes.get(id)},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','fs','return (async()=>{'+source+`
const before=JSON.stringify(saved);
const ids=['GL1','GL2','GL3','GL4','GB1','GB2','GB3','GB4','M1','M2','M3','BASE1','BASE2','BD1'];
const drawings=new Set();
for(const id of ids){
 const a=findItem('M:'+id),view=catalogContext(a);
 assert.ok(view.includes('data-catalog-highlight="M:'+id+'"'),id);
 const highlights=[...view.matchAll(/data-catalog-highlight="([^"]+)"/g)].map(m=>m[1]);
 assert.ok(highlights.length&&highlights.every(k=>k==='M:'+id),id);
 assert.ok(!view.includes('Illustration only'));
 const rotated=catalogContext(a);catalogAngle+=45;
 assert.notEqual(catalogContext(a),rotated,id+' rotates');catalogAngle-=45;
 drawings.add(view);
}
assert.equal(drawings.size,ids.length);
assert.ok(!catalogContext(findItem('M:MD1')).includes('data-catalog-highlight'));
assert.ok(catalogContext(findItem('B:B7')).includes('data-catalog-highlight="B:B7"'));
assert.ok(!catalogContext(findItem('M:GL2'),false).includes('data-catalog-rotate'));
const gl= gardenInstalledFrames().find(q=>q.key==='GL2'),gb=gardenInstalledFrames().find(q=>q.key==='GB2');
assert.equal(gl.owner,'gardenLeft');assert.equal(gb.owner,'gardenBack');
assert.equal(gl.z,gb.z);assert.ok(gl.size[1]>gl.size[0]);assert.ok(gb.size[0]>gb.size[1]);
const hits=['M:GL2','M:GL3'].map(key=>({dataset:{catalogPiece:key},classList:{toggle(k,v){this.active=v}},setAttribute(k,v){this[k]=v}}));
const list={scrollTop:400,querySelector:()=>null},root=$('catalogResults');
root.querySelectorAll=()=>hits;root.querySelector=()=>list;
Object.defineProperty(root,'innerHTML',{set(){throw Error('selection replaced list')}});
$('catalogSearch').value='GL';$('catalogUnit').value='M';page='pieces';catalogQuery='GL';catalogUnit='M';
selectCatalogPiece('M:GL2');assert.equal(list.scrollTop,400);assert.ok(hits[0].classList.active);assert.equal(hits[0]['aria-pressed'],'true');assert.ok($('catalogDetail').innerHTML.includes('data-catalog-highlight="M:GL2"'));
selectCatalogPiece('M:GL3');assert.equal(list.scrollTop,400);assert.equal(hits[0]['aria-pressed'],'false');assert.equal(hits[1]['aria-pressed'],'true');
assert.deepEqual(catalogListView(),{query:'GL',unit:'M',top:400});
restoreCatalogList({top:200});assert.equal(list.scrollTop,200);
assert.equal(JSON.stringify(saved),before);
assert.ok(!catalogPage().includes('Search by ID, part name or furniture'));
assert.ok(!finishArchitectureDrawing('facade',-1).includes('Illustration only'));
console.log('Catalog passed: all 14 active wall IDs, exact placement geometry, rotation, retirement, furniture, DOM identity, unchanged scroll and progress, no generic caption.');
`+'})()')(assert,fs);
