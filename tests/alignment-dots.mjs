// Alignment dots on Front + mirrored back prints: exact mirror positions, never on
// a piece, its cut gap or any label, at least 2 per wood group, none on front-only
// prints, no extra paper, the JADENS correction applied once, saved layouts untouched.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../print-batch.js';
const p=JSON.parse(fs.readFileSync('project.json')),B=PrintBatch,pt=72/25.4,stock=p.scrapInventory.scraps;
const items=units=>p.units.filter(u=>units.includes(u.id)).flatMap(u=>u.parts
 .filter(v=>!String(v[1]).includes('superseded')&&Number.isInteger(v[2])&&Number.isInteger(v[3])&&Math.min(v[2],v[3])>=2&&Math.max(v[2],v[3])<=200)
 .map(v=>({key:u.id+':'+v[0],id:v[0],name:v[1],unit:u.name,w:v[2],h:v[3],t:v[4],material:v[4]===3?'thick':'thin',grain:p.grain[u.id+':'+v[0]]?.axis||'x',
  shape:/^WB[5-8]$/.test(v[0])?'diagonal':/^ES[1-3]$/.test(v[0])?'notch':'rect',count:1})));
const batches=[['E','T','W','S'],['AC'],['S'],['T'],['L','O','B']];
const dist=(a,x,y)=>Math.hypot(Math.max(a.x-x,0,x-a.x-a.w),Math.max(a.y-y,0,y-a.y-a.h));
let sheets=0,groups=0,dotted=0,threes=0,misses=0;
for(const units of batches)for(const gap of [1,2,3]){
 const real=items(units);
 const sheet=B.pack(real,{gap:1,margin:5,both:true},B.planStock(real,stock,{},gap));
 const before=JSON.stringify(sheet);
 const art=B.art(sheet),{dots,dotMisses}=art;sheets++;
 const fronts=sheet.headers.filter(h=>h.face==='F'&&h.datum);
 groups+=fronts.length;misses+=dotMisses.length;
 // Every paired wood group gets dots or is named as missing; never both.
 const byBlock=new Map();for(const d of dots){if(!byBlock.has(d.block))byBlock.set(d.block,[]);byBlock.get(d.block).push(d)}
 for(const h of fronts){
  const name=h.label.split(' | ')[0],mine=byBlock.get(name)||[];
  assert.ok(mine.length?!dotMisses.includes(name):dotMisses.includes(name),name+' has dots or a missing note');
  if(!mine.length)continue;
  dotted++;
  const F=mine.filter(d=>d.face==='F'),Bk=mine.filter(d=>d.face==='B');
  assert.ok(F.length>=2&&F.length<=16,'2 to 16 dots on '+name);
  assert.equal(F.length,Bk.length);
  const base=F.filter(d=>d.base);
  if(base.length===3){
   threes++;
   const [a,b,c]=base;assert.ok(Math.abs((b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y))/2>20,'third dot well off the line: one way round only');
  }
  // Exact mirror: front x from the board datum = W - back x from its datum, same y, to 0.01 mm.
  const back=sheet.headers.find(b=>b.face==='B'&&b.label===h.label.replace('FRONT','BACK'));
  const [fx,fy,W]=h.datum,[bx,by]=back.datum;
  F.forEach((d,i)=>{
   assert.ok(Math.abs((Bk[i].x-bx)-(W-(d.x-fx)))<.01,'back dot x mirrors front on '+name);
   assert.ok(Math.abs((Bk[i].y-by)-(d.y-fy))<.01,'back dot y equals front on '+name);
   assert.ok(Math.abs(Bk[i].x-(bx+B.mirrorX(W,d.x-fx)))<.01,'same mirror function as the pieces');
  });
  const pairs=F.flatMap((a,i)=>F.slice(i+1).map(b=>Math.hypot(a.x-b.x,a.y-b.y)));
  assert.ok(Math.max(...pairs)>=10,'dots spread apart on '+name);
  // Trimming a template together with its dots never takes in another template's paper.
  const blockArea=hd=>{const own=sheet.pieces.filter(a=>a.y>=hd.y&&a.x>=hd.x-hd.w/2-1e-6&&a.x+a.w<=hd.x+hd.w/2+1e-6&&!sheet.headers.some(o=>o!==hd&&o.y>hd.y&&o.y<=a.y&&a.x>=o.x-o.w/2-1e-6&&a.x+a.w<=o.x+o.w/2+1e-6));
   return [hd.x-hd.w/2,hd.y-1.8,hd.x+hd.w/2,Math.max(hd.y+3.4,...own.map(a=>a.y+a.h))]};
  for(const [hd,set] of [[h,F],[back,Bk]]){
   const [x,y,X,Y]=blockArea(hd),t=[Math.min(x,...set.map(d=>d.x-1.5)),Math.min(y,...set.map(d=>d.y-1.5)),Math.max(X,...set.map(d=>d.x+1.5)),Math.max(Y,...set.map(d=>d.y+1.5))];
   for(const o of sheet.headers.filter(o=>o!==hd)){const [ox,oy,OX,OY]=blockArea(o);assert.ok(!(t[0]<OX&&ox<t[2]&&t[1]<OY&&oy<t[3]),hd.label+' dots reach into '+o.label)}
  }
 }
 // The back pieces use the same mirror.
 for(const h of fronts){
  const back=sheet.headers.find(b=>b.face==='B'&&b.label===h.label.replace('FRONT','BACK')),[fx,,W]=h.datum,[bx]=back.datum;
  const member=a=>h.label.startsWith('Scrap '+a.stockLabel+' |')||h.label.startsWith('New / unlisted '+a.material+' stock');
  for(const a of sheet.pieces.filter(a=>a.face==='F'&&member(a))){
   const b=sheet.pieces.find(q=>q.face==='B'&&q.pair===a.pair);
   assert.ok(Math.abs(b.x-(bx+B.mirrorX(W,a.x-fx,a.w)))<1e-6,'back piece uses the same mirror');
  }
 }
 // No dot on any piece, its cut gap, or any text on the paper.
 const woodGap=sheet.stockPlan.gap;
 for(const d of dots){
  for(const a of sheet.pieces)assert.ok(dist(a,d.x,d.y)>=1+woodGap,'dot at '+d.x+','+d.y+' touches '+a.key+' or its gap');
  for(const t of art.texts){
   const w=B.textWidth(t.s,t.size)/2,h=t.size/2,[hw,hh]=t.vertical?[h,w]:[w,h];
   assert.ok(Math.abs(d.x-t.x)>=hw+1||Math.abs(d.y-t.y)>=hh+1,'dot covers text "'+t.s+'"');
  }
  assert.ok(d.x>=5+1&&d.x<=B.width-5-1,'dot inside the printable width');
 }
 // No extra paper for dots; a missing note may add a short strip only when it needs one.
 const plain=B.art(sheet,{dots:false});
 assert.equal(plain.dots.length,0);
 if(!dotMisses.length)assert.equal(B.printLength(sheet,art),B.printLength(sheet,plain),'dots use no paper length');
 for(const m of dotMisses)assert.ok(art.texts.some(t=>t.role==='dots-missing'&&t.s.includes(m)),'paper says '+m+' needs a bigger scrap');
 assert.ok(art.paths.filter(q=>q.role==='dot').length===dots.length*3,'circle and centre cross per dot');
 // Drawing never changes the layout; a saved (JSON) layout gets the same dots.
 assert.equal(JSON.stringify(sheet),before,'drawing dots does not change the layout');
 assert.deepEqual(B.art(JSON.parse(before)).dots,dots,'saved layouts draw the same dots');
}
assert.ok(dotted>=groups/2,'most wood groups get dots ('+dotted+'/'+groups+')');
assert.ok(threes>0,'some groups get 3 dots');

// Front-only prints have no dots.
for(const units of batches){
 const real=items(units),sheet=B.pack(real,{gap:1,margin:5,both:false},B.planStock(real,stock,{},1));
 const art=B.art(sheet);
 assert.equal(art.dots.length+art.dotMisses.length,0,'front only: no dots');
 assert.ok(!art.paths.some(q=>q.role==='dot'));
}

// One real PDF: page size, dot centres at the physical positions, JADENS shift applied once.
const real=items(['L','O','B']),sheet=B.pack(real,{gap:1,margin:5,both:true},B.planStock(real,stock,{},1));
const art=B.art(sheet),L=B.printLength(sheet,art);
assert.ok(art.dots.length>=4);
const crosses=bytes=>{
 const s=Buffer.from(bytes).toString('latin1'),box=s.match(/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/).slice(1).map(Number);
 const w=+(.1*pt).toFixed(4),out=[];
 for(const m of s.matchAll(/([\d.]+) w (-?[\d.]+) (-?[\d.]+) m (-?[\d.]+) (-?[\d.]+) l S/g)){
  const [lw,x1,y1,x2,y2]=m.slice(1).map(Number);
  if(lw===w&&Math.abs(y1-y2)<1e-6)out.push([(x1+x2)/2,y1]);
 }
 return {box,out};
};
const jadens=crosses(B.pdf(sheet)),plainPdf=crosses(B.pdf(sheet,{target:'plain'}));
for(const pdf of [jadens,plainPdf]){
 assert.equal(pdf.box[0],612,'215.9 mm roll width');
 assert.ok(Math.abs(pdf.box[1]-L*pt)<1e-3,'page length = layout length');
 assert.equal(pdf.out.length,art.dots.length,'one centre cross per dot');
}
const shift=B.printer.xShift;
art.dots.forEach((d,i)=>{
 const [px,py]=plainPdf.out[i],[jx,jy]=jadens.out[i];
 assert.ok(Math.abs(px/pt-d.x)<.01&&Math.abs(L-py/pt-d.y)<.01,'plain PDF dot at the physical position');
 assert.ok(Math.abs(jx/pt-(d.x+shift))<.01&&Math.abs(jy-py)<1e-6,'JADENS dot shifted once by '+shift+' mm');
});
assert.equal(crosses(B.pdf(sheet,{dots:false})).out.length,0,'dots off: none in the PDF');
console.log('Passed alignment dots: '+dotted+'/'+groups+' wood groups across '+sheets+' real sheets get 2-3 exactly mirrored dots ('+threes+' with 3), '+misses+' named as needing a bigger scrap; clear of pieces, gaps and text; no extra paper; none on front-only; PDF size and positions; JADENS shift once.');

// New wood (no scrap) gets thin dot lanes: every long piece has a dot close to each end, nothing overlaps, front-only prints are unchanged.
{
 const names=['GL1','GL2','GL3','GL4','GB1','GB2','GB3','GB4'];
 const rows=[...p.wallParts.filter(v=>names.includes(v[0])).map(v=>['M',v]),...p.units.find(u=>u.id==='S').parts.filter(v=>/^SN[1-6]$/.test(v[0])).map(v=>['S',v])];
 const real=rows.map(([u,v])=>({key:u+':'+v[0],id:v[0],name:v[1],unit:u,w:v[2],h:v[3],t:v[4],material:'thick',grain:'x',shape:'rect',count:1}));
 const sheet=B.pack(real,{gap:1,margin:5,both:true},B.planStock(real,[],{},2)),art=B.art(sheet);
 assert.deepEqual(art.dotMisses,[]);
 const fronts=sheet.pieces.filter(a=>a.face==='F'),F=art.dots.filter(d=>d.face==='F');
 assert.equal(fronts.length,14);assert.ok(F.length>=3&&F.length<=16,F.length+' dots');
 for(const a of fronts){
  if(Math.max(a.w,a.h)<60)continue;
  const ends=a.w>=a.h?[[a.x,a.y+a.h/2],[a.x+a.w,a.y+a.h/2]]:[[a.x+a.w/2,a.y],[a.x+a.w/2,a.y+a.h]];
  for(const [x,y] of ends)assert.ok(Math.min(...F.map(d=>Math.hypot(d.x-x,d.y-y)))<=25,a.id+' has a dot within 25 mm of each end');
 }
 for(const a of fronts)for(const b of fronts)if(a!==b)assert.ok(a.x+a.w<=b.x+1e-6||b.x+b.w<=a.x+1e-6||a.y+a.h<=b.y+1e-6||b.y+b.h<=a.y+1e-6,a.id+' overlaps '+b.id);
 const plain=B.pack(real,{gap:1,margin:5,both:false},B.planStock(real,[],{},2));assert.equal(B.art(plain).dots.length,0);
 console.log('Passed new-wood dot lanes: every long piece has a dot within 25 mm of each end ('+F.length+' dots, '+Math.round(B.printLength(sheet,art))+' mm of paper).');
}
