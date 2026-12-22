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
  const before=await state();
  await page.getByRole('button',{name:'Show only Sink',exact:true}).click();
  assert.equal(await page.locator('.remaining-furniture input:checked').count(),1);
  await page.locator('[data-remaining-material="card"]').click();
  assert.equal(await groupTotal(),initialCard);
  assert.equal(await groups.locator('[data-remaining-scope="S"]').count(),0);
  assert.equal(await page.locator('.remaining-furniture input:checked').count(),0);
  assert.match(await page.locator('.cut-summary strong').innerText(),new RegExp('0 selected to cut · '+initialCard+' cardstock remaining'));
  assert.equal(await page.locator('[data-repack="card"]').count(),0);
  assert.equal(await page.locator('[data-remaining-stock="card"]').isVisible(),false);
  assert.equal(await page.locator('#remainingList').isVisible(),false);
  assert.equal(await tabCount('card'),initialCard);
  await page.locator('[data-remaining-scope-all="yes"]').click();
  assert.match(await page.locator('.cut-summary strong').innerText(),new RegExp('^'+initialCard+' still to cut$'));
  assert.equal(await page.locator('#remainingList').isVisible(),true);
  assert.equal(await page.locator('[data-repack="card"]').isVisible(),true);
  const restored=await state();
  for(const k of ['cut','rework','remainingPlans','remainingHistory','cutLayouts','work','printBatch'])assert.deepEqual(restored[k],before[k],k);
  // Checking the last piece removes its group and does not create a plan.
  let count=0;
  while(await page.locator('#remainingList [data-remaining-cut]').count()){
   await page.locator('#remainingList [data-remaining-cut]').first().check();
   assert.ok(++count<=initialCard);
  }
  assert.equal(count,initialCard);
  assert.equal(await tabCount('card'),0);
  assert.equal(await tabCount('wood'),initialWood);
  assert.equal(await page.locator('.cut-summary strong').innerText(),'No cardstock pieces left to cut');
  assert.equal(await page.locator('.remaining-furniture').isVisible(),false);
  assert.equal(await page.locator('[data-repack="card"]').count(),0);
  assert.equal(await page.locator('[data-remaining-stock="card"]').isVisible(),false);
  assert.deepEqual((await state()).remainingPlans,before.remainingPlans);
  // Other material still works.
  await page.locator('[data-remaining-material="wood"]').click();
  assert.equal(await groupTotal(),initialWood);
  assert.equal(await page.locator('.remaining-furniture').isVisible(),true);
  await page.setViewportSize({width:390,height:844});
  await page.locator('[data-remaining-material="card"]').click();
  assert.equal(await page.locator('.remaining-furniture').isVisible(),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  console.log('PASS: material-specific group/tab counts, shared scope, filtered vs finished states, no empty controls, unchanged saved layouts, mobile view.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
