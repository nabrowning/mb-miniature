import fs from 'node:fs';
import '../print-batch.js';
import assert from 'node:assert/strict';
const nodes=new Map(),records=new Map();
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
const noop=()=>{};
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},value:'',setAttribute:noop,addEventListener:noop,querySelector:noop,querySelectorAll:()=>[],scrollIntoView:noop,scrollTo:noop});return nodes.get(id)},addEventListener:noop,querySelectorAll:()=>[],querySelector:noop};
Object.assign(globalThis,{window:globalThis,addEventListener:noop,scrollX:0,scrollY:0,scrollTo:noop,fetch:async()=>({ok:true,json:()=>JSON.parse(fs.readFileSync('project.json'))})});
const source=fs.readFileSync('app.js','utf8');
await Function('assert','return (async()=>{'+source+`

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
console.log('Passed unavailable-control helper: reason in title, data-why and aria-describedby; aria-disabled instead of disabled; empty reasons rejected.');
})()`)(assert);
