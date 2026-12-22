import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
const p=JSON.parse(fs.readFileSync('project.json')),B=PrintBatch,stock=p.scrapInventory.scraps;
assert.equal(stock.length,11);
assert.deepEqual(stock.filter(s=>s.material==='thin').map(s=>s.id).sort(),['E','H','I','J']);
for(const s of stock){
 assert.ok(s.revision>0 && s.zones.length && ['x','y'].includes(s.grain));
 assert.ok(s.zones.every(([x,y,w,h])=>[x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&w>=2&&h>=2&&x+w<=s.size[0]&&y+h<=s.size[1]),s.id);
}
const mk=(key,w,h,material='thick',grain='x',count=1)=>({key,id:key,name:'Test '+key,unit:'Test',w,h,material,grain,count});
const items=[mk('TK',45,14,'thick','x',3),mk('TU',110,4,'thick','y',2),mk('TH',28,26,'thin','x',3),mk('TL',36,5,'thin','y',2),mk('C',30,40,'card','x'),mk('NOFIT',210,210,'thin','x')];
const separated=(a,b,g)=>a.x+a.w+g<=b.x+1e-6||b.x+b.w+g<=a.x+1e-6||a.y+a.h+g<=b.y+1e-6||b.y+b.h+g<=a.y+1e-6;
function validate(batch,all,used,gap,settings){
 const plan=B.planStock(batch,all,used,gap);
 const instances=[...plan.groups.flatMap(g=>g.pieces),...plan.unassigned,...plan.cards];
 assert.equal(instances.length,batch.reduce((n,a)=>n+a.count,0),'every requested copy accounted for');
 assert.equal(new Set(instances.map(a=>a.token)).size,instances.length,'no duplicates');
 for(const g of plan.groups){
  assert.ok(!used[B.stockKey(g.stock)],'retired scrap resurfaces');
  for(const a of g.pieces){
   assert.equal(a.material,g.stock.material,'wrong thickness');
   assert.equal(a.rotated?(a.grain==='x'?'y':'x'):a.grain,g.stock.grain,'bad grain');
   const src=batch.find(b=>b.key===a.key);
   assert.deepEqual([a.originalW,a.originalH],[src.w,src.h]);
   assert.ok(g.stock.zones.some(([x,y,w,h])=>a.x>=x&&a.y>=y&&a.x+a.w<=x+w&&a.y+a.h<=y+h),'allocated missing corner');
   for(const b of g.pieces)if(a!==b)assert.ok(separated(a,b,gap),'wood overlap');
  }
 }
 const sheet=B.pack(batch,settings,plan),expected=batch.reduce((n,a)=>n+a.count*(settings.both&&a.material!=='card'?2:1),0);
 assert.equal(sheet.pieces.length,expected,'paper copy count');
 for(const a of sheet.pieces){
  assert.ok(a.x>=settings.margin-1e-6&&a.x+a.w<=sheet.width-settings.margin+1e-6&&a.y>=2&&a.y+a.h<=sheet.length-2+1e-6,'paper bounds');
  for(const b of sheet.pieces)if(a!==b)assert.ok(separated(a,b,settings.gap),'paper overlap');
  const group=plan.groups.find(g=>g.pieces.some(v=>v.token===a.token));
  assert.equal(a.stockLabel,group?.stock.id||(a.material==='card'?'CARD':'NEW '+a.material.toUpperCase()));
  assert.ok(a.tag.includes('['),'printed stock label');
 }
 const art=B.art(sheet);
 assert.ok([50,100].includes(art.refLength)&&art.paths.some(path=>path.points[1][0]-path.points[0][0]===art.refLength),'calibration reference');
 assert.ok(sheet.headers.every(h=>h.y>=2&&h.y<sheet.length));
 assert.ok(Buffer.from(B.pdf(sheet)).toString('ascii').includes('X shift -4.5 mm'));
 // Compare pairwise relative placement of every front/back group with physical plan.
 for(const g of plan.groups){
  for(const face of settings.both?['F','B']:['']){
   const paper=sheet.pieces.filter(a=>a.stockLabel===g.stock.id&&a.face===face);
   assert.equal(paper.length,g.pieces.length);
   const first=paper[0],q0=g.pieces.find(v=>v.token===first.token);
   for(const a of paper){const q=g.pieces.find(v=>v.token===a.token);
    const [dx,dy]=first.rotated===q0.rotated?[q.x-q0.x,q.y-q0.y]:[q0.y+q0.h-q.y-q.h,q.x-q0.x];
    assert.deepEqual([a.x-first.x,a.y-first.y].map(v=>Math.round(v)),[face==='B'?-dx+first.w-a.w:dx,dy]);
    if(face==='B')assert.equal(a.mirrorInPaper,true);

   }
  }
 }
 if(settings.both){
  assert.equal(sheet.mirrorVersion,1);
  // Each whole board (including new-stock paper groups) is a reflection about its own centre.
  for(const front of sheet.headers.filter(h=>h.face==='F')){
   const back=sheet.headers.find(h=>h.label===front.label.replace('FRONT','BACK'));
   assert.ok(back);assert.equal(front.datum[2],back.datum[2]);
   const [fx,fy,w]=front.datum,[bx,by]=back.datum;
   const frontParts=sheet.pieces.filter(a=>a.face==='F'&&(front.label.startsWith('Scrap '+a.stockLabel+' |')||front.label.startsWith('New / unlisted '+a.material+' stock')));
   assert.ok(frontParts.length);
   for(const a of frontParts){
    const b=sheet.pieces.find(q=>q.pair===a.pair&&q.face==='B');
    assert.deepEqual([b.w,b.h,b.rotated],[a.w,a.h,a.rotated]);
    assert.ok(Math.abs((a.x-fx)+(b.x-bx)+a.w-w)<1e-5,'whole-board mirror x');
    assert.ok(Math.abs((a.y-fy)-(b.y-by))<1e-5,'whole-board mirror y');
    assert.ok(art.paths.some(p=>p.points[0][0]===fx&&p.points[1][1]===fy),'front datum');
    assert.ok(art.paths.some(p=>p.points[0][0]===bx&&p.points[1][1]===by),'back datum');
   }
  }
  assert.ok(sheet.pieces.filter(a=>a.material==='card').every(a=>!a.face));
 }
 return plan;
}
const fitting=items.filter(a=>a.key!=='NOFIT');
for(const gap of [1,2,3])for(const paperGap of [0,1,2,3])for(const both of [false,true]){
 const effective=Math.max(gap,paperGap);
 const plan=validate(fitting,stock,{},effective,{gap:paperGap,margin:5,both});
 assert.equal(plan.unassigned.length,0);
}
const base=validate(fitting,stock,{},1,{gap:1,margin:5,both:false});
const retired=base.groups[0].stock,used={[B.stockKey(retired)]:true};
const next=validate(fitting,stock,used,1,{gap:1,margin:5,both:false});
assert.ok(!next.groups.some(g=>g.stock.id===retired.id));
assert.notEqual(base.signature,next.signature);
const renewed={...retired,revision:retired.revision+1};
assert.ok(B.planStock([mk('SMALL',3,3,renewed.material,renewed.grain)],[renewed],used,1).groups.length);
assert.equal(B.planStock([mk('SMALL',3,3,retired.material,retired.grain)],[retired],used,1).groups.length,0);
const narrow=[{id:'L',revision:1,material:'thick',grain:'x',size:[100,100],zones:[[0,0,20,100],[0,0,100,20]]}];
assert.equal(B.planStock([mk('HOLE',40,40)],narrow,{},1).unassigned.length,1);
const allRetired=Object.fromEntries(stock.map(s=>[B.stockKey(s),true]));
assert.equal(B.planStock(fitting,stock,allRetired).groups.length,0);
validate(fitting,stock,allRetired,1,{gap:1,margin:5,both:true});
const real=p.units.filter(u=>['E','T','W','S'].includes(u.id)).flatMap(u=>u.parts.filter(v=>!v[1].includes('superseded')&&!['W1','W2','S4'].includes(v[0])&&!/^SB[1-5]$/.test(v[0])).filter(v=>Number.isInteger(v[2])&&Number.isInteger(v[3])&&Math.min(v[2],v[3])>=2).map(v=>({...mk(u.id+':'+v[0],v[2],v[3],v[4]===3?'thick':'thin',p.grain[u.id+':'+v[0]]?.axis||'x'),name:v[1]})));
validate(real,stock,{},2,{gap:2,margin:5,both:false});
console.log('Passed 24 mixed-thickness/wood-gap/paper-gap/front-back scenarios, real cabinet/table/shelf batches, exact copy counts, missing-corner rejection, physical & paper non-overlap, stock group placement, grain, retirement, re-catalog activation and calibration.');

// A long scrap rotated as an entire block to fit the roll. The diagonal
// and asymmetric placement must mirror in printed coordinates, not local part axes.
{
 const batch=[{...mk('BRACKET',20,12),shape:'diagonal'},{...mk('RAIL',12,3),shape:'rect'}];
 const stock={id:'ROT',material:'thick',grain:'x',size:[245,20],revision:1,zones:[[0,0,245,20]]};
 const parts=batch.map((a,i)=>({...a,x:i?225:0,y:i?5:0,rotated:false,originalW:a.w,originalH:a.h,token:a.key+'#1'}));
 const plan={groups:[{stock,pieces:parts}],unassigned:[],cards:[],gap:1,signature:'test'};
 const sheet=B.pack(batch,{gap:1,both:true},plan);
 const f=sheet.pieces.find(a=>a.key==='BRACKET'&&a.face==='F'),b=sheet.pieces.find(a=>a.key==='BRACKET'&&a.face==='B');
 assert.ok(f.rotated&&b.rotated,'whole group must turn to fit');
 const [fx,fy,W]=sheet.headers.find(h=>h.face==='F').datum,[bx,by]=sheet.headers.find(h=>h.face==='B').datum;
 const art=B.art(sheet);
 const toBack=([x,y])=>[Math.round((bx+W-(x-fx))*10000)/10000,Math.round((by+y-fy)*10000)/10000];
 const diagonal=art.paths.find(p=>p.weight===.18&&p.points[0][0]===f.x+f.w&&p.points[0][1]===f.y);
 assert.ok(diagonal);
 const reflected=diagonal.points.map(toBack);
 assert.ok(art.paths.some(p=>p.weight===.18&&p.points.every((v,i)=>Math.abs(v[0]-reflected[i][0])<1e-5&&Math.abs(v[1]-reflected[i][1])<1e-5)),'rotated trim line mirrors with whole board');
 assert.ok(art.texts.some(t=>t.s.includes('FRONT'))&&art.texts.some(t=>t.s.includes('BACK')));
}
