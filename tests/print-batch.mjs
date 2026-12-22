import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
const p=JSON.parse(fs.readFileSync('project.json','utf8')), B=PrintBatch;
const items=p.units.filter(u=>['E','T','W'].includes(u.id)).flatMap(u=>u.parts.filter(v=>!v[1].includes('superseded')&&!['W1','W2'].includes(v[0])).map(v=>({key:u.id+':'+v[0],id:v[0],name:v[1],unit:u.name,w:v[2],h:v[3],t:v[4],material:v[4]===3?'thick':'thin',grain:p.grain[u.id+':'+v[0]].axis,shape:/^WB/.test(v[0])?'diagonal':/^ES/.test(v[0])?'notch':'rect',count:1})));
assert.equal(items.length,22);
for(const gap of [0,1,2,3])for(const both of [false,true]){
 const sheet=B.pack(items,{gap,both,margin:5}),ps=sheet.pieces;
 assert.equal(ps.length,both?44:22);
 assert.equal(sheet.width,215.9);
 assert.equal(sheet.signature,B.pieceSignature(items,{gap,both,margin:5}));
 for(const a of ps){
  assert.ok(a.x>=5-1e-6&&a.x+a.w<=210.9+1e-6&&a.y>=2&&a.y+a.h<=sheet.length-2+1e-6,a.key);
  assert.deepEqual([a.originalW,a.originalH],[items.find(v=>v.key===a.key).w,items.find(v=>v.key===a.key).h]);
  assert.equal(a.rotated?a.h:a.w,a.originalW);assert.equal(a.rotated?a.w:a.h,a.originalH);
  for(const b of ps.filter(v=>v.serial!==a.serial))assert.ok(a.x+a.w+gap<=b.x+1e-5||b.x+b.w+gap<=a.x+1e-5||a.y+a.h+gap<=b.y+1e-5||b.y+b.h+gap<=a.y+1e-5,'overlap '+a.key+' '+b.key);
  if(both)assert.equal(ps.filter(v=>v.pair===a.pair).map(v=>v.face).sort().join(''),'BF');
 }
 const art=B.art(sheet);assert.ok([50,100].includes(art.refLength)&&art.paths.some(v=>Math.abs(v.points[1][0]-v.points[0][0]-art.refLength)<1e-6));
 assert.ok(art.texts.some(v=>v.s.includes('Upright')));
 assert.ok(art.texts.some(v=>v.s.includes('WB5')));
 for(const path of art.paths)for(const [x,y] of path.points)assert.ok(x>=5-1e-5&&x<=210.9+1e-5&&y>=0&&y<=sheet.length+1e-5,'ink outside nominal bounds');
 const pdf=Buffer.from(B.pdf(sheet)).toString('ascii'),nominal=Buffer.from(B.pdf(sheet,{target:'plain'})).toString('ascii');
 assert.ok(pdf.includes('/MediaBox [0 0 612 '));assert.ok(pdf.includes('X shift -4.5 mm'));assert.ok(nominal.includes('No printer correction'));assert.notEqual(pdf,nominal);
 if(gap===1&&both)fs.writeFileSync('/tmp/jadens-print-batch-test.pdf',B.pdf(sheet));
}
assert.throws(()=>B.pack([{...items[0],w:1}],{}));
const two=B.pack([{...items[0],count:2},{...items[1],material:'card',count:1}],{both:true});assert.equal(two.pieces.length,5);
console.log('Passed 22 real pieces, four gaps, mirrored pairs, counts, bounds, non-overlap, labels, grain references, nominal/calibrated PDF geometry.');
