const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
// Saved progress written by older app versions still loads in the current app, once and safely:
// cut marks, Not using reasons, build progress and the print batch stay; the old layout moves to
// Previous layouts; every scrap is available again and no sheet is frozen or tagged (CUT-20).
const fixtures=['old-state-acf36bf.json','old-state-e9092c1.json'];
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),headless:true,args:['--no-sandbox']});
 const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
 try{
  for(const file of fixtures){
   const {storage}=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',file),'utf8'));
   const old=storage['mb-miniature-v1'];
   const ctx=await browser.newContext({viewport:{width:1280,height:900}});
   // Seed once per tab, before the app's first script runs; reloads keep what the app saved.
   await ctx.addInitScript(storage=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');localStorage.clear();for(const [k,v] of Object.entries(storage))localStorage.setItem(k,JSON.stringify(v))},storage);
   const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mb-miniature-v1')));
   const settle=async()=>{await page.waitForTimeout(250);await page.waitForFunction(()=>!document.querySelector('.pack-spinner,[data-repack][aria-busy="true"]'))};
   await page.goto(url+'#/pieces-to-cut/wood');await page.locator('[data-repack="wood"]').waitFor();await settle();
   const now=await saved();
   const oldCut=Object.keys(old.cut).filter(k=>old.cut[k]);
   assert.ok(oldCut.some(k=>/^O:K\d+$/.test(k)),file+': fixture has the Oven pieces checked off');
   for(const k of oldCut)assert.equal(now.cut[k],true,file+': cut mark kept for '+k);
   assert.deepEqual(now.remainingNotUsing,old.remainingNotUsing,file+': Not using reasons kept');
   for(const k of ['work','architectureDone','architectureSkip','done','collected','cutLayouts'])assert.deepEqual(now[k],old[k],file+': '+k+' kept');
   assert.ok(JSON.parse(await page.evaluate(()=>localStorage.getItem('mb-miniature-print-batch-v1'))).selection['S:SN1'],file+': print batch kept');
   // The old layout is kept, exactly, under Previous layouts.
   const geometry=plan=>JSON.stringify(plan.sheets.map(s=>[s.stock?.id,s.size,s.pieces.map(q=>[q.key,q.x,q.y,q.w,q.h])]));
   assert.ok(now.remainingHistory.wood.some(p=>geometry(p)===geometry(old.remainingPlans.wood)),file+': old layout under Previous layouts');
   assert.match(await page.locator('#panel').innerText(),/Previous layouts \(\d+\)/);
   // Every scrap is free again and nothing is frozen or tagged.
   assert.equal(now.scrapUsage,undefined,file+': every scrap available');
   assert.ok(now.remainingPlans.wood.sheets.every(s=>!s.cutFrom&&!s.printedAt),file+': no sheet frozen');
   const sheetText=(await page.locator('.remaining-sheet > summary, .remaining-sheet-empty').allInnerTexts()).join('\n');
   assert.doesNotMatch(sheetText,/Cutting started|all cut|Printed/,file+': no sheet tags');
   assert.equal(await page.locator('.sheet-tag').count(),0);
   // The cut Oven pieces are not planned again.
   assert.ok(!now.remainingPlans.wood.sheets.flatMap(s=>s.pieces).some(q=>oldCut.includes(q.key)),file+': cut pieces are off the new layout');
   // One-way and once: a reload neither migrates again nor changes progress.
   const history=now.remainingHistory.wood.length;
   await page.reload();await page.locator('[data-repack="wood"]').waitFor();await settle();
   const again=await saved();
   assert.ok(now.remainingFreezeRevision>=2,file+': freeze migration recorded');assert.equal(again.remainingFreezeRevision,now.remainingFreezeRevision);assert.equal(again.remainingHistory.wood.length,history,file+': migration runs once');
   for(const k of ['cut','remainingNotUsing','work','architectureDone'])assert.deepEqual(again[k],now[k],file+': '+k+' after reload');
   assert.deepEqual(errors,[],file);
   await ctx.close();
  }
  console.log('Passed old saved state ('+fixtures.length+' fixtures): progress, reasons, print batch kept; old layout under Previous layouts; scraps free, no frozen sheets or tags; migration runs once.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
