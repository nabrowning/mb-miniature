import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
import '../packing.js';
// "Pieces in this step" lists every active piece the step uses or names, even when nothing
// is glued (QA 2026-12-22: Sink step 4 "Fit SN1 and SN2" and the magnet-catch steps said 0).
const nodes=new Map(),records=new Map(),noop=()=>{};
globalThis.localStorage={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,String(v))};
const stub=()=>({dataset:{},style:{},value:'',innerHTML:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop,getBoundingClientRect:()=>({width:500,height:300})});
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,stub());return nodes.get(id)},createElement:stub,body:{append:noop},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,CSS:{escape:s=>s},innerWidth:1100,innerHeight:850,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','return (async()=>{'+source+`
const listed=html=>[...html.matchAll(/data-inspect="([^"]+)"/g)].map(m=>m[1]);
const sinkSteps=p.buildGuide.guides.S,looseFit=sinkSteps.findIndex(s=>/divider and front wall/.test(s.title)),catches=sinkSteps.findIndex(s=>/magnetic door catches/i.test(s.title));
assert.deepEqual(listed(pieceLinks('S',sinkSteps[looseFit])).sort(),['S:SN1','S:SN2'],'loose fit lists SN1 and SN2, not retired SB/S4');
assert.deepEqual(listed(pieceLinks('S',sinkSteps[catches])).sort(),['S:S6','S:S7','S:S8','S:S9'],'catch step lists both doors and both catch blocks');
let steps=0;
for(const [id,guide] of Object.entries(p.buildGuide.guides))guide.forEach((s,i)=>{
 const got=new Set(listed(pieceLinks(id,s)));steps++;
 for(const k of [...s.parts,...(String(s.text||'').match(/\\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*\\b/g)||[])]){const a=findItem(id+':'+k);if(a&&!a.retired)assert.ok(got.has(a.key),id+' step '+(i+1)+' lists '+k)}
 for(const k of got)assert.ok(!findItem(k)?.retired,id+' step '+(i+1)+' lists no retired piece '+k);
});
console.log('Passed guide piece lists: '+steps+' steps list every active piece they use or name, none retired.');
`+'\n})()')(assert);
