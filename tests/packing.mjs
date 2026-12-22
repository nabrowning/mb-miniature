import assert from 'node:assert/strict';
import fs from 'node:fs';
const store=new Map();
globalThis.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v))};
await import('../print-batch.js');
await import('../packing.js');
const P=globalThis.Packing,proj=JSON.parse(fs.readFileSync('project.json','utf8'));
let seed=7;const rand=n=>{seed=(seed*1103515245+12345)%2147483648;return seed%n};
const pieces=(n,max=60)=>Array.from({length:n},(_,i)=>({key:'T:'+String(i).padStart(3,'0'),id:'P'+i,w:2+rand(max),h:2+rand(max)}));
const check=(sheets,bw,bh,gap,label)=>{for(const ps of sheets){assert.ok(ps.length,label+' empty sheet');assert.ok(P.fits(ps,bw,bh,gap),label+' overlap, spacing or bounds')}};
// 1. No overlaps, inside the board, spacing respected, for 1/2/3 mm and several boards.
for(const gap of [1,2,3])for(const [bw,bh] of [[304,304],[150,100],[80,165],[60,40]])for(const rotate of [false,true]){
 const items=pieces(40),r=P.pack(items,{width:bw,height:bh,gap,rotate,objective:'wood'});
 check(r.sheets,bw,bh,gap,[gap,bw,bh,rotate].join('/'));
 assert.equal(r.sheets.flat().length+r.unfit.length,items.length,'every piece accounted for');
 for(const a of r.unfit)assert.ok(rotate?Math.min(a.w,a.h)>Math.min(bw,bh)||Math.max(a.w,a.h)>Math.max(bw,bh)||a.w>bw&&a.h>bw||a.w>bh&&a.h>bh:a.w>bw||a.h>bh,'unfit only when it cannot fit');
 // 2. Wood never turns on its own; only rotate:true (cardstock) may.
 if(!rotate)for(const a of r.sheets.flat()){const o=items.find(v=>v.key===a.key);assert.deepEqual([a.w,a.h],[o.w,o.h]);assert.equal(a.rotated,false)}
}
// 3. Grain: wood pieces are turned only to follow the stock grain.
const thin=[{key:'G:1',id:'G1',w:40,h:5,grain:'x',material:'thin'},{key:'G:2',id:'G2',w:40,h:5,grain:'y',material:'thin'}];
const g=P.packGroup(thin,'thin',[100,100,'x'],1).sheets[0].pieces;
assert.deepEqual(g.map(a=>[a.key,a.w,a.h,a.rotated]),[['G:1',40,5,false],['G:2',5,40,true]].sort((a,b)=>g.findIndex(v=>v.key===a[0])-g.findIndex(v=>v.key===b[0])));
// 4. Thickness separation: thick and thin never share a sheet, on scraps or new stock.
const mixed=[...pieces(12,30).map(a=>({...a,key:'K'+a.key,material:'thick',grain:'x'})),...pieces(12,30).map(a=>({...a,key:'N'+a.key,material:'thin',grain:'y'}))];
const plan=P.planRemaining({kind:'wood',gap:1,items:mixed,inventory:proj.scrapInventory.scraps,used:{},stocks:{thick:[304,304,'x'],thin:[148,98,'x']}});
for(const s of plan.sheets){const mats=new Set(s.pieces.map(a=>mixed.find(v=>v.key===a.key).material));assert.equal(mats.size,1);assert.equal([...mats][0],s.material);if(s.stock)assert.equal(s.stock.material,s.material)}
assert.equal(plan.sheets.flatMap(s=>s.pieces).length+plan.unfit.length,mixed.length);
// 5. Cache: same inputs hit; any change to pieces, board, gap or rotation misses.
const base=pieces(15),opts={width:150,height:100,gap:1,rotate:false,objective:'wood',material:'thin'};
const first=P.pack(base,opts),hits=P.stats.hits;
const again=P.pack([...base].reverse(),opts);assert.equal(again.cached,true);assert.equal(P.stats.hits,hits+1);
assert.deepEqual(again.sheets.map(ps=>ps.map(a=>[a.key,a.x,a.y])),first.sheets.map(ps=>ps.map(a=>[a.key,a.x,a.y])),'input order does not change the layout');
for(const change of [{gap:2},{width:151},{height:99},{rotate:true},{material:'thick'}])assert.equal(P.pack(base,{...opts,...change}).cached,false,JSON.stringify(change));
assert.equal(P.pack(base.map((a,i)=>i?a:{...a,w:a.w+1}),opts).cached,false,'piece size change');
// A corrupted cache entry is rejected, never trusted.
const raw=JSON.parse(store.get('mb-miniature-pack-cache-v1'));raw.forEach(e=>{if(e.value.sheets[0]?.[0])e.value.sheets[0][0][1]=-5});store.set('mb-miniature-pack-cache-v1',JSON.stringify(raw));
Function(fs.readFileSync('packing.js','utf8'))();const Q=globalThis.Packing;
assert.notEqual(Q,P,'fresh module instance reads the stored cache');
const recheck=Q.pack(base,opts);assert.equal(recheck.cached,false);check(recheck.sheets,150,100,1,'after corrupt cache');
// 6. Compact layout: one tight rectangle, never larger than the obvious row or column.
const group=pieces(8,30),c=Q.compact(group,{gap:2});
check([c.pieces],...c.size,2,'compact');
const row=[group.reduce((n,a)=>n+a.w+2,0)-2,Math.max(...group.map(a=>a.h))],col=[Math.max(...group.map(a=>a.w)),group.reduce((n,a)=>n+a.h+2,0)-2];
assert.ok(c.size[0]*c.size[1]<=Math.min(row[0]*row[1],col[0]*col[1]),'beats a single row/column');
assert.deepEqual(Q.compact([{key:'one',w:12,h:7}],{gap:1}).size,[12,7]);
assert.equal(Q.compact(group,{gap:2}).cached,true);
// 7. Guard rails.
assert.throws(()=>Q.pack([{key:'x',w:1,h:9}],opts),/at least 2 mm/);
assert.throws(()=>Q.pack(base,{...opts,gap:4}),/1, 2 or 3/);
console.log('Passed packing: bounds/gaps 1–3 mm, grain-only turning, thickness separation, cache hit/invalidation/corruption, order independence, compact groups.');
