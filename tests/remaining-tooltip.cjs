const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1100,height:850}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');
  await page.locator('[data-primary-nav="remaining"]').click();
  // Sheets pack automatically (CUT-18); hover only after the worker is done so the rows are not re-rendered under the mouse.
  const settle=async()=>{await page.waitForTimeout(250);await page.waitForFunction(()=>!document.querySelector('.pack-spinner,[data-repack][aria-busy="true"]'))};
  await settle();await page.locator('[data-repack="wood"]').click();await settle();
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mb-miniature-v1')));
  const baseline=await read();
  const target=(key,tag='button')=>page.locator(tag+'[data-remaining-detail]').filter({has:page.locator('b',{hasText:new RegExp('^'+key.split(':')[1]+'$')})});
  // Scrolling hides the tooltip, so bring the element into view before the pointer arrives (as a person would).
  const hover=async el=>{await el.scrollIntoViewIfNeeded();await page.waitForTimeout(120);await el.hover()};
  // Repacked wood includes the documented replacement uprights.
  const link=page.locator('button[data-remaining-detail]').filter({has:page.locator('b',{hasText:/^E3$/})}).first();
  await link.locator('xpath=ancestor::details[1]').evaluate(el=>el.open=true);await hover(link);
  const tip=page.locator('#remainingHover');await tip.waitFor();
  assert.ok(await tip.locator('[data-catalog-highlight="E:E3"][data-location-part="E3"]').count()>0);
  assert.equal(await tip.locator('[data-catalog-highlight]:not([data-location-part="E3"])').count(),0);
  assert.ok((await tip.innerText()).includes('Outdoor standing shelves'));
  // Placed size (UI-25): the tooltip shows E3 exactly as the saved sheet places it (58 × 3, or turned 3 × 58 to follow that sheet's grain).
  const e3=baseline.remainingPlans.wood.sheets.flatMap(s=>s.pieces).find(p=>p.key==='E:E3');
  assert.ok(e3&&[e3.w,e3.h].sort((a,b)=>a-b).join()==='3,58','E3 is placed as a 58 × 3 mm piece');
  assert.ok((await tip.innerText()).includes(e3.w+' × '+e3.h+' mm'),'tooltip shows the saved placed size '+e3.w+' × '+e3.h);
  const desktopBounds=await tip.boundingBox();
  assert.ok(desktopBounds.x>=0&&desktopBounds.y>=0&&desktopBounds.x+desktopBounds.width<=1100&&desktopBounds.y+desktopBounds.height<=850);
  if(process.env.TIP_SCREENSHOT)await tip.screenshot({path:process.env.TIP_SCREENSHOT});
  const firstArt=await tip.locator('svg').innerHTML();
  await page.mouse.move(3,3);await tip.waitFor({state:'hidden'});
  const next=page.locator('button[data-remaining-detail]').filter({has:page.locator('b',{hasText:/^E4$/})}).first();
  await next.locator('xpath=ancestor::details[1]').evaluate(el=>el.open=true);await next.focus();await tip.waitFor();
  assert.ok(await tip.locator('[data-catalog-highlight="E:E4"][data-location-part="E4"]').count()>0);
  assert.notEqual(await tip.locator('svg').innerHTML(),firstArt);
  // Keyboard focus keeps the tooltip when the pointer leaves the same element (or the page reflows under it; flaky at 390 px before).
  await next.hover();await page.mouse.move(3,3);await page.waitForTimeout(100);
  assert.equal(await tip.isVisible(),true,'focused tooltip stays when the pointer leaves');
  await next.press('Escape');await tip.waitFor({state:'hidden'});
  // The same stable key on the board is keyboard-accessible.
  const rect=page.locator('g[data-remaining-detail]').filter({has:page.locator('text',{hasText:/^E3$/})}).first();
  await rect.focus();await tip.waitFor();
  assert.ok(await tip.locator('[data-catalog-highlight="E:E3"]').count()>0);
  await rect.press('Enter');await page.locator('#finder').waitFor();
  assert.ok((await page.locator('#finder').innerText()).includes('E3 · Upright'));
  await page.locator('#dismiss').click();
  const after=await read();
  for(const k of ['remainingPlans','remainingHistory','cut','rework','work','cutLayouts'])assert.deepEqual(after[k],baseline[k],k);
  // The saved layout remains exact after a piece is checked off; its faint outline still explains itself.
  const row=link.locator('xpath=ancestor::tr[1]');await row.locator('input[type=checkbox]').click();
  const faint=page.locator('g.remaining-piece-faint[data-remaining-detail*=\'"key":"E:E3"\']').first();
  await faint.locator('xpath=ancestor::details[1]').evaluate(el=>el.open=true);await hover(faint);await tip.waitFor();
  assert.ok((await tip.innerText()).includes('Already cut'));
  assert.ok(await tip.locator('[data-catalog-highlight="E:E3"]').count()>0);
  // Only the cut record is new (CUT-20); every piece keeps its place.
  const geometry=plans=>JSON.stringify(Object.values(plans).map(p=>p.sheets.map(s=>[s.stock?.id,s.size,s.pieces.map(({key,x,y,w,h})=>[key,x,y,w,h])])));
  const now=(await read()).remainingPlans;assert.equal(geometry(now),geometry(baseline.remainingPlans));
  assert.ok(now.wood.sheets.some(s=>s.cutFrom?.keys.includes('E:E3')),'the check in the sheet table records the cut on that sheet');
  await page.mouse.move(3,3);
  // Cardstock with installed geometry and an unmodeled custom piece.
  await page.locator('[data-remaining-material="card"]').click();
  const stock=page.locator('[data-remaining-stock="card"]');
  await stock.locator('[name=w]').fill('200');await stock.locator('[name=h]').fill('280');await stock.locator('button').click();
  const form=page.locator('[data-remaining-add]');await form.locator('xpath=ancestor::details[1]').evaluate(el=>el.open=true);
  await form.locator('[name=name]').fill('Loose extra');await form.locator('[name=w]').fill('20');await form.locator('[name=h]').fill('25');await form.locator('button').click();
  // Wait for the card pack: its re-render would otherwise hide a tooltip mid-check (flaky under load).
  await page.locator('[data-repack="card"]').click();await settle();
  const tri=target('C:GARDEN-LEFT-TRI1').first();await tri.locator('xpath=ancestor::details[1]').evaluate(el=>el.open=true);await hover(tri);
  assert.ok(await tip.locator('[data-catalog-highlight="C:GARDEN-LEFT-TRI1"]').count()>0);
  assert.ok((await tip.innerText()).includes('interchangeable'));
  const custom=target('C:EX1').first();await custom.locator('xpath=ancestor::details[1]').evaluate(el=>el.open=true);await hover(custom);
  assert.equal(await tip.locator('svg').count(),0);assert.ok((await tip.innerText()).includes('No exact installed location'));
  await page.setViewportSize({width:390,height:844});await custom.focus();await tip.waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.deepEqual(errors,[]);
  console.log('Passed hover preview: E3/E4 exact model targets, rectangle and row, click/keyboard details, checked status, card preview, custom fallback, responsive bounds, unchanged layouts and build records.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
