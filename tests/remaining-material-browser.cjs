const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');
  await page.locator('[data-primary-nav="remaining"]').click();
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mb-miniature-v1'))||{});
  const groups=page.locator('.remaining-furniture-option');
  const groupTotal=async()=> (await groups.locator('.remaining-furniture-name small').allTextContents()).reduce((n,x)=>n+Number(x.match(/\d+/)[0]),0);
  const tabCount=async(kind)=>Number((await page.locator('[data-remaining-material="'+kind+'"]').innerText()).match(/\((\d+)\)/)[1]);
  const initialWood=await tabCount('wood'),initialCard=await tabCount('card');
  assert.ok(initialWood>0&&initialCard>0);
  assert.equal(await groupTotal(),initialWood);
  // Sheets pack automatically (CUT-18); wait for the worker before reading saved plans.
  const settle=async()=>{await page.waitForTimeout(250);await page.waitForFunction(()=>!document.querySelector('.pack-spinner,[data-repack][aria-busy="true"]'))};
  await settle();
  const before=await state();
  assert.ok(before.remainingPlans?.wood?.sheets.length,'wood packs itself on first visit');
  await page.getByRole('button',{name:'Show only Sink',exact:true}).click();
  assert.equal(await page.locator('.remaining-furniture input:checked').count(),1);
  // Let the Sink-only layout land first, so toggling back really has to restore the cached one (QA 2026-12-22: its time stamp changed).
  await settle();assert.notDeepEqual((await state()).remainingPlans.wood.sheets,before.remainingPlans.wood.sheets,'Sink-only selection packs its own sheets');
  await page.locator('[data-remaining-material="card"]').click();
  assert.equal(await groupTotal(),initialCard);
  assert.equal(await groups.locator('[data-remaining-scope="S"]').count(),0);
  assert.equal(await page.locator('.remaining-furniture input:checked').count(),0);
  assert.match(await page.locator('.cut-summary strong').innerText(),new RegExp('0 selected to cut · '+initialCard+' cardstock remaining'));
  assert.equal(await page.locator('[data-repack="card"]').count(),0);
  assert.equal(await page.locator('[data-remaining-stock="card"]').isVisible(),false);
  assert.equal(await page.locator('#remainingList').isVisible(),false);
  // Tab totals count only the selected furniture (Natalie, 2026-12-22; replaces UI-32's unscoped tab count).
  assert.equal(await tabCount('card'),0);
  await page.locator('[data-remaining-material="wood"]').click();
  assert.equal(await tabCount('wood'),Number((await groups.filter({hasText:/^Sink/}).locator('small').innerText()).match(/\d+/)[0]));
  await page.locator('[data-remaining-material="card"]').click();
  await page.locator('[data-remaining-scope-all="yes"]').click();
  assert.match(await page.locator('.cut-summary strong').innerText(),new RegExp('^'+initialCard+' still to cut$'));
  assert.equal(await page.locator('#remainingList').isVisible(),true);
  assert.equal(await page.locator('[data-repack="card"]').isVisible(),true);
  await settle();
  // Toggling back to the same selection reuses the cached layout exactly.
  const restored=await state();
  for(const k of ['cut','rework','remainingPlans','remainingHistory','cutLayouts','work','printBatch'])assert.deepEqual(restored[k],before[k],k);
  // Checking the last piece removes its group and does not create a plan.
  let count=0;
  while(await page.locator('#remainingList [data-remaining-cut]').count()){
   await page.locator('#remainingList [data-remaining-cut]').first().click();
   assert.ok(++count<=initialCard);
  }
  assert.equal(count,initialCard);
  assert.equal(await tabCount('card'),0);
  assert.equal(await tabCount('wood'),initialWood);
  assert.equal(await page.locator('.cut-summary strong').innerText(),'No cardstock pieces left to cut');
  assert.equal(await page.locator('.remaining-furniture').isVisible(),false);
  assert.equal(await page.locator('[data-repack="card"]').count(),0);
  assert.equal(await page.locator('[data-remaining-stock="card"]').isVisible(),false);
  await settle();
  assert.deepEqual((await state()).remainingPlans,restored.remainingPlans,'checking pieces off never moves a saved sheet');
  // Other material still works.
  await page.locator('[data-remaining-material="wood"]').click();
  assert.equal(await groupTotal(),initialWood);
  assert.equal(await page.locator('.remaining-furniture').isVisible(),true);
  // Each sheet drawing's box hugs the drawing, so a tall scrap has no wide empty band beside it (UI-08).
  await page.evaluate(()=>document.querySelectorAll('.remaining-sheet').forEach(d=>d.open=true));
  for(const [w,h,vw,vh] of await page.locator('.remaining-sheet .remaining-svg svg').evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect(),v=e.viewBox.baseVal;return [r.width,r.height,v.width,v.height]})))
   assert.ok(Math.abs(w/h-vw/vh)<.03,'sheet drawing box matches its aspect: '+[w,h,vw,vh]);
  await page.setViewportSize({width:390,height:844});
  await page.locator('[data-remaining-material="card"]').click();
  assert.equal(await page.locator('.remaining-furniture').isVisible(),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  console.log('PASS: material-specific group/tab counts, shared scope, filtered vs finished states, no empty controls, unchanged saved layouts, mobile view.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
