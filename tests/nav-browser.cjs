const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),headless:true,args:['--no-sandbox']});
 const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  const hash=()=>page.evaluate(()=>location.hash);
  const crumbs=()=>page.locator('.breadcrumb-bar').count();
  const stored=()=>page.evaluate(()=>localStorage.getItem('mb-miniature-v1'));
  await page.goto(url+'#/build');await page.locator('h2').filter({hasText:'Build your miniature'}).waitFor();

  // Top-level pages carry no breadcrumb row; the tabs already name them. Drill-downs do.
  for(const h of ['#/build','#/floor','#/pieces','#/pieces-to-cut/wood','#/print']){await page.goto(url+h);await page.reload();await page.locator('#panel h2').first().waitFor();assert.equal(await crumbs(),0,'no crumb row on '+h)}
  await page.goto(url+'#/cut/structure/sheet-1');await page.reload();await page.locator('#cutBoard').waitFor();
  assert.equal(await crumbs(),1);assert.match(await page.locator('.breadcrumbs').innerText(),/Sheet 1/);

  // A link pasted into an already-open tab (no reload) opens that page, and Back returns.
  await page.goto(url+'#/build');await page.reload();await page.locator('.home-grid').waitFor();
  await page.goto(url+'#/pieces-to-cut/card');await page.locator('#panel h2').filter({hasText:'Pieces to cut'}).waitFor();
  assert.match(await page.locator('[data-remaining-material="card"]').getAttribute('class'),/active/);
  await page.goto(url+'#/pieces/M%3AGL2');await page.locator('[data-catalog-piece="M:GL2"][aria-pressed="true"]').waitFor();
  await page.goBack();await page.locator('#panel h2').filter({hasText:'Pieces to cut'}).waitFor();
  await page.goBack();await page.locator('.home-grid').waitFor();assert.equal(await hash(),'#/build');
  await page.goForward();await page.locator('#panel h2').filter({hasText:'Pieces to cut'}).waitFor();
  // A mistyped link (unknown object or page) lands on the nearest real page with a matching URL, pasted or loaded fresh (QA 2026-12-22: the old page stayed under the bad URL).
  await page.goto(url+'#/explore/NOPE');await page.waitForFunction(()=>location.hash==='#/explore');
  assert.match(await page.locator('#nav [data-primary-nav="full"]').first().getAttribute('class'),/active/);assert.equal(await crumbs(),0,'the Explore overview, not the old Pieces to cut page');
  await page.goto(url+'#/nowhere');await page.waitForFunction(()=>location.hash==='#/build');await page.locator('.home-grid').waitFor();
  await page.goto(url+'#/explore/NOPE/guide/3');await page.reload();await page.waitForFunction(()=>location.hash==='#/explore');

  // Search finds a tool, opens its steps, and the step has a real URL.
  await page.goto(url+'#/build');await page.reload();await page.locator('.home-grid').waitFor();
  await page.keyboard.press('Control+k');
  await page.locator('#findInput').fill('J12');
  await page.locator('#matches [data-tool="J12"]').click();
  await page.locator('#matches [data-jump]').first().click();
  await page.locator('.assembly-guide,.animation-stage').first().waitFor();
  assert.match(await hash(),/^#\/explore\/D\/guide\/\d+$/);
  assert.equal(await page.locator('#finder').evaluate(d=>d.open),false);
  await page.goBack();await page.locator('.home-grid').waitFor();assert.equal(await hash(),'#/build');
  await page.keyboard.press('Control+k');
  assert.equal(await page.locator('#findInput').inputValue(),'J12','reopening search keeps the last query');
  await page.keyboard.press('Escape');

  // The More menu closes on Escape and on an outside click.
  const more=page.locator('#nav .nav-tools');
  await more.locator('summary').click();assert.equal(await more.evaluate(d=>d.open),true);
  await page.keyboard.press('Escape');assert.equal(await more.evaluate(d=>d.open),false);
  await more.locator('summary').click();await page.locator('#panel').click({position:{x:5,y:5}});assert.equal(await more.evaluate(d=>d.open),false);

  // Scroll position, filters and selected tab survive Back/Forward.
  await page.goto(url+'#/pieces');await page.reload();await page.locator('#catalogSearch').waitFor();
  await page.locator('#catalogSearch').fill('drawer');await page.locator('#catalogUnit').selectOption('D');
  const count=()=>page.locator('#catalogResults [data-catalog-piece]').count();
  const filtered=await count();assert.ok(filtered>0&&filtered<200);
  const startStore=await stored();
  await page.locator('#nav [data-primary-nav="build"]').click();await page.locator('.home-grid').waitFor();
  await page.goBack();await page.locator('#catalogSearch').waitFor();
  assert.equal(await page.locator('#catalogSearch').inputValue(),'drawer');assert.equal(await page.locator('#catalogUnit').inputValue(),'D');assert.equal(await count(),filtered);

  await page.goto(url+'#/progress');await page.reload();await page.locator('h2').filter({hasText:'progress'}).first().waitFor();
  const y=await page.evaluate(()=>{const y=Math.min(500,document.documentElement.scrollHeight-innerHeight);scrollTo(0,y);return y});
  assert.ok(y>100,'progress page is long enough to scroll');
  await page.evaluate(()=>new Promise(r=>setTimeout(r,150)));
  await page.locator('#nav [data-primary-nav="build"]').click();await page.locator('.home-grid').waitFor();
  await page.goBack();await page.locator('h2').filter({hasText:'progress'}).first().waitFor();
  assert.ok(Math.abs(await page.evaluate(()=>scrollY)-y)<=4,'scroll position restored');

  // Switching tabs never touches saved cutting data.
  await page.goto(url+'#/pieces-to-cut/wood');await page.reload();await page.locator('#panel h2').first().waitFor();
  const before=await stored();
  for(const k of ['build','full','remaining'])await page.locator('#nav .main-tabs [data-primary-nav="'+k+'"]').click();
  for(const k of ['pieces','cut','remaining'])await page.locator('#nav .piece-tabs [data-primary-nav="'+k+'"]').click();
  await page.goBack();await page.goForward();
  assert.equal(await stored(),before,'navigation must not change saved progress or layouts');
  assert.deepEqual(errors,[]);
  console.log('Passed nav browser: tool search to step URL, query kept, crumb rules, More menu close, filters and scroll restored, saved data unchanged.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
