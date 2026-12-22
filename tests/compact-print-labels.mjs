import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
const p=JSON.parse(fs.readFileSync('project.json')),B=PrintBatch;
const ids=['SN1','SN2','SN3','SN4','SN5','SN6','AC-SR1','AC-BU1','AC-A1','AC-A2','AC-F1','AC-F2','AC-R1','AC-R2'];
const real=p.units.flatMap(u=>u.parts.filter(v=>ids.includes(v[0])).map(v=>({key:u.id+':'+v[0],id:v[0],name:v[1],unit:u.name,w:v[2],h:v[3],t:v[4],material:v[4]===3?'thick':'thin',grain:p.grain[u.id+':'+v[0]]?.axis||'x',shape:'rect',count:1})));
const stock=p.scrapInventory.scraps.filter(s=>s.id==='A');
const plan=B.planStock(real,stock,{},2),sheet=B.pack(real,{gap:2,margin:5},plan);
const eps=1e-5;
function bounds(t){
 const length=B.textWidth(t.s,t.size),h=t.vertical?length:t.size,w=t.vertical?t.size:length;
 return {x:t.x-w/2,y:t.y-h/2,w,h};
}
function overlaps(a,b){return a.x<b.x+b.w-eps&&a.x+a.w>b.x+eps&&a.y<b.y+b.h-eps&&a.y+a.h>b.y+eps}
function inspect(sheet){
 const art=B.art(sheet),L=B.printLength(sheet);
 assert.ok(!art.texts.some(t=>/Piece key|grain along|\b(SN\d+)\s*:\s*\1/.test(t.s)),'no separate legend or repeated ID');
 for(const a of sheet.pieces){
  const labels=art.texts.filter(t=>t.role==='piece-label'&&t.piece===a.serial);
  assert.ok(labels.length,'part has label');
  const id=(a.tag||a.id||a.key).replace(/ \[[^\]]+\]$/,'');
  assert.ok(labels[0].s.startsWith(id),'actual ID, not numbered key: '+a.key);
  for(const t of labels){
   const b=bounds(t);
   assert.ok(b.x>=a.x-eps&&b.y>=a.y-eps&&b.x+b.w<=a.x+a.w+eps&&b.y+b.h<=a.y+a.h+eps,'inline label overflow: '+t.s);
  }
 }
 const extras=art.texts.filter(t=>t.role==='supplement');
 for(const a of extras){
  const b=bounds(a);
  assert.ok(b.y+b.h<=art.contentEnd+eps,'supplement added paper length');
  assert.ok(sheet.pieces.every(q=>!overlaps(b,q)),'supplement overlaps a cutout');
  assert.ok(extras.filter(t=>t!==a).every(t=>!overlaps(b,bounds(t))),'supplements overlap');
 }
 for(const t of art.texts){
  const b=bounds(t);
  assert.ok(b.x>=sheet.options.margin-eps&&b.x+b.w<=sheet.width-sheet.options.margin+eps&&b.y>=-eps&&b.y+b.h<=L+eps,'text outside printable extent: '+t.s);
 }
 assert.ok([50,100].includes(art.refLength)&&art.paths.some(path=>Math.abs(path.points[1][0]-path.points[0][0]-art.refLength)<eps),'calibration reference survives');
 return art;
}
assert.equal(real.length,14);
assert.equal(plan.unassigned.length,0);
const art=inspect(sheet);
assert.equal(art.texts.filter(t=>t.role==='supplement').length,0);
for(const a of sheet.pieces){
 const actual=art.texts.filter(t=>t.role==='piece-label'&&t.piece===a.serial).map(t=>t.s).join(' ');
 assert.ok(actual.includes(a.name),a.id+' full descriptive name fits inside actual piece');
 assert.equal(actual.split(a.id).length,2,a.id+' printed exactly once');
}
assert.equal(sheet.length,art.contentEnd+2,'both references fit in already-used paper');
// A saved old layout is trimmed at render/export without moving any geometry.
const old={...sheet,length:sheet.length+100};
assert.equal(B.printLength(old),sheet.length);
assert.deepEqual(B.pdf(old),B.pdf(sheet));
assert.equal(B.svg(old),B.svg(sheet));
// Front/back, notched, diagonal, narrow and very small square labels.
const extra=[
 {key:'W:WB5',id:'WB5',name:'Triangular bracket',unit:'Wall shelves',w:9,h:9,t:3,grain:'x',material:'thick',shape:'diagonal',count:1},
 {key:'E:ES1',id:'ES1',name:'Shelf panel',unit:'Outdoor shelves',w:51,h:16,t:3,grain:'y',material:'thick',shape:'notch',count:1},
 {key:'X:LONG-ID-1',id:'LONG-ID-1',name:'Small very long descriptive name',unit:'Test',w:2,h:2,t:3,grain:'x',material:'thick',shape:'rect',count:1}
];
for(const both of [false,true])for(const gap of [0,1,2,3])inspect(B.pack([...real,...extra],{both,gap,margin:5}));
// Saved fixed wood arrangement uses the exact same no-key rendering.
const items=plan.groups[0].pieces;
const fixed=B.fixedSheet(items,{size:stock[0].size,axis:stock[0].grain,gap:2,label:'Scrap A'},{gap:2,margin:5});
inspect(fixed);
console.log('Passed compact print labels: all 14 screenshot parts named on-piece, IDs once, no key, calibration in free space, fixed/paired/trimmed/tiny labels, bounds and legacy length.');
