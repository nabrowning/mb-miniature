// Print output: mirrored front/back geometry, calibration applied exactly once,
// physical PDF dimensions, and compact on-piece labels.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import '../print-batch.js';
const p=JSON.parse(fs.readFileSync('project.json')),B=PrintBatch,pt=72/25.4,eps=1e-4;
const stock=p.scrapInventory.scraps;
const real=p.units.filter(u=>['E','T','W','S'].includes(u.id)).flatMap(u=>u.parts
 .filter(v=>!v[1].includes('superseded')&&!['W1','W2','S4'].includes(v[0])&&!/^SB[1-5]$/.test(v[0])&&Number.isInteger(v[2])&&Number.isInteger(v[3])&&Math.min(v[2],v[3])>=2)
 .map(v=>({key:u.id+':'+v[0],id:v[0],name:v[1],unit:u.name,w:v[2],h:v[3],t:v[4],material:v[4]===3?'thick':'thin',grain:p.grain[u.id+':'+v[0]]?.axis||'x',
  shape:/^WB[5-8]$/.test(v[0])?'diagonal':/^ES[1-3]$/.test(v[0])?'notch':'rect',count:1})));
assert.ok(real.length>20);
const round=v=>Math.round(v*1000)/1000;
const segKey=s=>s.map(q=>q.map(round).join(',')).sort().join('|');

// ---- Mirrored back: every board is a left/right reflection of its front ----
for(const gap of [0,1,3]){
 const sheet=B.pack(real,{gap,margin:5,both:true},B.planStock(real,stock,{},Math.max(1,gap)));
 const art=B.art(sheet);
 assert.equal(sheet.mirrorVersion,1);
 const fronts=sheet.headers.filter(h=>h.face==='F');
 assert.ok(fronts.length);
 // Cut lines (.22), trim guides (.18), top ticks (.3), datum ticks (.25) and grain shafts (.15, axis-aligned).
 // Calibration references (.17, .2) live in free paper and are not part of a board.
 const geometric=art.paths.filter(q=>[.22,.18,.3,.25].includes(q.weight)||q.weight===.15&&(Math.abs(q.points[0][0]-q.points[1][0])<eps||Math.abs(q.points[0][1]-q.points[1][1])<eps));
 const segments=geometric.flatMap(q=>q.points.slice(1).map((v,i)=>[q.points[i],v]));
 for(const front of fronts){
  const back=sheet.headers.find(h=>h.face==='B'&&h.label===front.label.replace('FRONT','BACK'));
  assert.ok(back,'back block for '+front.label);
  const [fx,fy,W]=front.datum,[bx,by,BW]=back.datum;
  assert.equal(W,BW,'same board width');
  const member=a=>front.label.startsWith('Scrap '+a.stockLabel+' |')||front.label.startsWith('New / unlisted '+a.material+' stock');
  const fParts=sheet.pieces.filter(a=>a.face==='F'&&member(a));
  const bParts=sheet.pieces.filter(a=>a.face==='B'&&fParts.some(f=>f.pair===a.pair));
  assert.equal(fParts.length,bParts.length);
  const H=Math.max(...fParts.map(a=>a.y+a.h))-fy;
  for(const a of fParts){
   const b=bParts.find(q=>q.pair===a.pair);
   assert.deepEqual([b.w,b.h,b.rotated,b.key],[a.w,a.h,a.rotated,a.key],'same template size and orientation');
   assert.ok(Math.abs((b.x-bx)-(W-(a.x-fx)-a.w))<eps,'x mirrored about the board centre');
   assert.ok(Math.abs((b.y-by)-(a.y-fy))<eps,'same distance from the top datum');
  }
  const inBox=(x0,y0)=>s=>s.every(([x,y])=>x>=x0-eps&&x<=x0+W+eps&&y>=y0-1.4&&y<=y0+H+eps);
  const reflect=([x,y])=>[bx+W-(x-fx),by+(y-fy)];
  const fSegs=segments.filter(inBox(fx,fy)).map(s=>segKey(s.map(reflect))).sort();
  const bSegs=segments.filter(inBox(bx,by)).map(segKey).sort();
  assert.deepEqual(fSegs,bSegs,'every cut line, trim guide, tick and grain axis on '+front.label+' mirrors onto the back');
 }
 // Lettering is never mirrored: every text matrix keeps a positive determinant.
 const stream=Buffer.from(B.pdf(sheet)).toString('latin1');
 const matrices=[...stream.matchAll(/(-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) -?[\d.]+ -?[\d.]+ Tm/g)].map(m=>m.slice(1,5).map(Number));
 assert.ok(matrices.length>real.length);
 assert.ok(matrices.every(([a,b,c,d])=>a*d-b*c>0),'no mirrored text');
 // Back templates carry only the ID (name printed once, on the front).
 for(const b of sheet.pieces.filter(a=>a.face==='B')){
  const text=art.texts.filter(t=>t.role==='piece-label'&&t.piece===b.serial).map(t=>t.s).join(' ');
  assert.ok(text.startsWith(b.id+' B'),text);
  assert.ok(!text.includes(b.name.split(' ')[0]+' ')||b.id.includes(b.name.split(' ')[0]),'back repeats the name: '+text);
 }
 assert.ok(!art.texts.some(t=>t.role==='instruction'),'no explanatory notes on paper');
}

// ---- Calibration applied exactly once ----
const one=[{key:'X:R1',id:'R1',name:'Test rectangle',unit:'Test',w:40,h:20,t:3,material:'thick',grain:'x',shape:'rect',count:1}];
const sheet=B.pack(one,{gap:1,margin:5});
const before=JSON.stringify(sheet);
const coords=bytes=>{
 const s=Buffer.from(bytes).toString('latin1');
 return {box:s.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/).slice(1).map(Number),pts:[...s.matchAll(/(-?[\d.]+) (-?[\d.]+) [ml]\b/g)].map(m=>[+m[1],+m[2]]),text:s};
};
const jadens=coords(B.pdf(sheet)),plain=coords(B.pdf(sheet,{target:'plain'}));
assert.equal(JSON.stringify(sheet),before,'writing a PDF never changes the layout');
assert.deepEqual(B.pdf(sheet),B.pdf(sheet),'repeat exports are identical, never cumulative');
assert.equal(jadens.pts.length,plain.pts.length);
const {xShift,xScale,yScale}=B.printer;
assert.equal(xScale,1);assert.equal(yScale,1);
for(let i=0;i<plain.pts.length;i++){
 assert.ok(Math.abs(jadens.pts[i][0]-(plain.pts[i][0]+xShift*pt))<2e-3,'JADENS x = physical x + shift, once');
 assert.ok(Math.abs(jadens.pts[i][1]-plain.pts[i][1])<2e-3,'y unchanged');
}
// Plain PDF = physical layout; the screen preview uses the same physical coordinates.
const art=B.art(sheet),L=B.printLength(sheet);
const physical=art.paths.flatMap(q=>q.points).map(([x,y])=>[x*pt,(L-y)*pt]);
assert.equal(plain.pts.length,physical.length);
plain.pts.forEach(([x,y],i)=>assert.ok(Math.abs(x-physical[i][0])<2e-3&&Math.abs(y-physical[i][1])<2e-3,'plain PDF point '+i+' is the physical layout point'));
assert.ok(B.svg(sheet).includes('viewBox="0 0 215.9 '+L+'"'));
assert.throws(()=>B.pdf(sheet,{shift:-4.5}),/not a raw shift/,'raw shifts cannot be passed in, so a caller cannot add a second correction');
assert.throws(()=>B.pdf(sheet,{target:'nope'}));
assert.match(jadens.text,/mb-print-target:jadens/);assert.match(plain.text,/mb-print-target:plain/);
// The app snapshot equals the local printer profile, when the profile is on this machine.
const profile=path.join(os.homedir(),'.romp/agent/managed-skills/precision-thermal-printing/printer-profile.json');
if(fs.existsSync(profile)){
 const pr=JSON.parse(fs.readFileSync(profile,'utf8'));
 assert.deepEqual([xShift,xScale,yScale],[pr.provisional_corrections.x_shift_mm,pr.provisional_corrections.x_scale,pr.provisional_corrections.y_scale],'app printer snapshot is stale: update PrintBatch.printer from the profile');
 assert.equal(pr.verified_working_settings.options.ImageOffsetX,0,'driver offset must stay 0 or the shift is applied twice');
}else console.log('(printer profile not on this machine; snapshot comparison skipped)');

// ---- Exact physical dimensions ----
assert.equal(plain.box[0],612,'roll width 215.9 mm = 612 pt');
assert.ok(Math.abs(plain.box[1]-L*pt)<1e-3,'page length = layout length');
assert.deepEqual(jadens.box,plain.box,'correction never changes page size');
const piece=sheet.pieces[0],outline=art.paths.filter(q=>q.weight===.22).flatMap(q=>q.points);
const xs=outline.map(v=>v[0]),ys=outline.map(v=>v[1]);
assert.equal(round(Math.max(...xs)-Math.min(...xs)),piece.rotated?20:40);
assert.equal(round(Math.max(...ys)-Math.min(...ys)),piece.rotated?40:20);
assert.ok(piece.x>=5&&piece.x+piece.w<=215.9-5,'inside the 5 mm margins');
// Page x of the leftmost ink stays on the paper after the JADENS shift (margin 5 + shift -4.5).
assert.ok(Math.min(...jadens.pts.map(v=>v[0]))>=0,'no ink clipped off the left edge');
console.log('Passed print output: mirrored front/back boards (cut, trim, ticks, grain), unmirrored text, ID-only backs, no paper notes, single JADENS correction, profile snapshot, PDF size and exact piece dimensions.');
