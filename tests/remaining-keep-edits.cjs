const {chromium}=require('playwright');
const assert=require('node:assert/strict');
// An automatic pack that finishes while the builder is typing must not take focus or the
// half-typed value away (QA 2026-12-22: the page re-rendered and dropped both).
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1100,height:850}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.TEST_URL||'http://127.0.0.1:8765/')+'#/pieces-to-cut/wood');
  const settle=async()=>{await page.waitForTimeout(250);await page.waitForFunction(()=>!document.querySelector('.pack-spinner,[data-repack][aria-busy="true"]'))};
  await page.locator('[data-repack="wood"]').waitFor();await settle();
  await page.locator('.scrap-inventory').evaluate(d=>d.open=true);
  const w=page.locator('[data-scrap-add] [name=w]');
  // Start a pack, then type while it runs: the 120 ms debounce plus the worker outlast the typing.
  await page.getByRole('button',{name:'Show only Sink',exact:true}).click();
  await w.focus();await page.keyboard.type('12');
  assert.ok(await page.locator('.pack-spinner').count(),'the pack is still running after typing');
  await settle();
  assert.equal(await w.inputValue(),'12','typed value kept');
  assert.equal(await page.evaluate(()=>document.activeElement?.closest('[data-scrap-add]')&&document.activeElement.name),'w','focus kept');
  await page.keyboard.type('0');
  assert.equal(await w.inputValue(),'120','typing continues where it was');
  // Adding a scrap changes "My scraps · N/M available": the panel stays open, and the
  // repacked sheets keep their open/closed state (QA 2026-12-22: the count change closed it).
  const sheet=page.locator('details.remaining-sheet').first();await sheet.evaluate(d=>d.open=true);
  await page.locator('[data-scrap-add] [name=h]').fill('100');await page.locator('[data-scrap-add] button[type=submit]').click();await settle();
  assert.equal(await page.locator('.scrap-inventory').evaluate(d=>d.open),true,'My scraps stays open after adding a scrap');
  assert.match(await page.locator('.scrap-inventory > summary').innerText(),/12\/12 available/);
  assert.equal(await page.locator('details.remaining-sheet').first().evaluate(d=>d.open),true,'the open sheet stays open');
  assert.deepEqual(errors,[]);
  console.log('Passed: an automatic pack keeps focus, half-typed values and open panels.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
