const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1200,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
  await page.goto(url+'#/pieces');
  const list=page.locator('.catalog-results');
  const getTop=()=>list.evaluate(el=>el.scrollTop);
  const hit=k=>page.locator('[data-catalog-piece="'+k+'"]');
  const highlight=k=>page.locator('#catalogContext [data-catalog-highlight="'+k+'"]');
  await hit('M:GL2').waitFor();
  await hit('M:GL2').evaluate(el=>el.scrollIntoView({block:'center'}));
  const top=await getTop();assert.ok(top>100);
  const saved=await page.evaluate(()=>localStorage.getItem('mb-miniature-v1'));
  await list.evaluate(el=>el.dataset.testIdentity='original');
  await hit('M:GL2').click();
  assert.equal(await getTop(),top);
  assert.equal(await list.getAttribute('data-test-identity'),'original');
  assert.equal(await hit('M:GL2').getAttribute('aria-pressed'),'true');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.catalogPiece),'M:GL2');
  assert.ok(await highlight('M:GL2').count());
  assert.ok((await highlight('M:GL2').evaluateAll(els=>els.map(el=>el.dataset.locationPart))).every(k=>k==='GL2'));
  assert.equal(await page.locator('#catalogContext svg:visible text').first().textContent(),'GL2');
  assert.equal(await page.locator('#catalogContext').getByText('Illustration only',{exact:false}).count(),0);
  await page.locator('#catalogContext').screenshot({path:'/tmp/catalog-gl2.png'});
  const first=await highlight('M:GL2').first().getAttribute('points');
  await page.locator('#catalogContext [data-catalog-rotate="45"]').click();
  assert.notEqual(await highlight('M:GL2').first().getAttribute('points'),first);
  assert.equal(await getTop(),top);
  await hit('M:GL3').focus();const focusTop=await getTop();
  await page.keyboard.press('Enter');
  assert.equal(await getTop(),focusTop);
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.catalogPiece),'M:GL3');
  assert.ok(await highlight('M:GL3').count());
  assert.equal(await highlight('M:GL2').count(),0);
  await page.goBack();await highlight('M:GL2').first().waitFor();assert.equal(await getTop(),focusTop);
  await page.goForward();await highlight('M:GL3').first().waitFor();assert.equal(await getTop(),focusTop);
  // Check all eight frame IDs, six other active architecture pieces, and a furniture part.
  await page.locator('#catalogUnit').selectOption('M');
  for(const k of ['GL1','GL2','GL3','GL4','GB1','GB2','GB3','GB4','M1','M2','M3','BASE1','BASE2','BD1']){
   await hit('M:'+k).click();assert.ok(await highlight('M:'+k).count(),k);
   assert.equal(await page.locator('#catalogContext svg:visible text').first().textContent(),k);
   assert.equal(await page.locator('#catalogContext [data-catalog-highlight]:not([data-catalog-highlight="M:'+k+'"])').count(),0);
  }
  await hit('M:MD1').click();assert.equal(await page.locator('#catalogContext [data-catalog-highlight]').count(),0);
  await page.locator('#catalogUnit').selectOption('all');
  await page.locator('#catalogSearch').fill('B7');
  await hit('B:B7').click();assert.ok(await highlight('B:B7').count());
  assert.equal(await page.evaluate(()=>localStorage.getItem('mb-miniature-v1')),saved,'browsing must not change progress or cuts');
  // Direct URL in a fresh page should bring the selected list row into the visible list.
  const direct=await browser.newPage({viewport:{width:1200,height:900}});
  await direct.goto(url+'#/pieces/M%3AGL2');
  await direct.locator('#catalogContext [data-catalog-highlight="M:GL2"]').first().waitFor();
  assert.ok(await direct.locator('.catalog-results').evaluate(el=>el.scrollTop>100));
  const visible=await direct.locator('[data-catalog-piece="M:GL2"]').evaluate(el=>{const a=el.getBoundingClientRect(),b=el.closest('.catalog-results').getBoundingClientRect();return a.top>=b.top-1&&a.bottom<=b.bottom+1});
  assert.ok(visible);
  await page.setViewportSize({width:390,height:844});await page.locator('#catalogSearch').fill('GL2');await hit('M:GL2').click();assert.ok(await highlight('M:GL2').count());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log('Catalog browser passed: scroll/focus, Back/Forward, direct link, all active architecture IDs, furniture, rotation, mobile, no saved-state changes or JS errors.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
