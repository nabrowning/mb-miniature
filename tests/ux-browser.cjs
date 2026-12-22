const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1100,height:850}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');await page.locator('h2').filter({hasText:'Build your miniature'}).waitFor();
 assert.equal(await page.locator('[data-suggestion-action="skip"]').count(),1);
 // The kitchen shell is glued (ARCH-10), so the next physical step is the C4 rear corner tie check (step 62).
 assert.ok((await page.locator('.next-card').innerText()).includes('Check the rear corner tie'));
 await page.locator('[data-suggestion-action="skip"]').click();
 assert.ok(!(await page.locator('.next-card').innerText()).includes('Check the rear corner tie'));
 await page.locator('[data-primary-nav="remaining"]').click();
 // Sheets pack automatically (CUT-18); wait for the worker before reading saved plans.
 const settle=async()=>{await page.waitForTimeout(250);await page.waitForFunction(()=>!document.querySelector('.pack-spinner,[data-repack][aria-busy="true"]'))};
 await settle();
 let saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mb-miniature-v1')));
 let state=await saved(),plan=state.remainingPlans.wood;
 // Where every piece sits on which stock; a sheet-table check adds only its cut record (CUT-20).
 const geometry=plan=>plan.sheets.map(s=>({stock:s.stock?.id||null,size:s.size,pieces:s.pieces.map(({key,x,y,w,h})=>({key,x,y,w,h}))}));
 assert.ok(plan.sheets.length>1);const key=plan.sheets[0].pieces[0].key;
 // Checking a piece off in the to-cut list (cut from other wood) freezes no sheet and uses no scrap.
 const listKey=plan.sheets[1].pieces[0].key;
 await page.locator('#remainingList [data-remaining-cut="'+listKey+'"]').click();await settle();state=await saved();
 assert.ok(!state.remainingPlans.wood.sheets.some(s=>s.cutFrom),'a list check-off freezes nothing');
 assert.ok(!state.remainingPlans.wood.sheets.flatMap(s=>s.pieces).some(q=>q.key===listKey),'the piece leaves the unfrozen layout');
 assert.doesNotMatch(await page.locator('.remaining-sheet,.remaining-sheet-empty').allInnerTexts().then(t=>t.join('\n')),/Cutting started|all cut/);
 plan=state.remainingPlans.wood;
 // A checked row leaves the list at once, so click rather than check().
 await page.locator('.remaining-sheet [data-remaining-cut="'+key+'"]').first().click();state=await saved();
 assert.deepEqual(geometry(state.remainingPlans.wood),geometry(plan));assert.deepEqual(state.remainingPlans.wood.sheets[0].cutFrom.keys,[key]);
 assert.match(await page.locator('.remaining-sheet').first().innerText(),/Cutting started/);
 const frozen=state.remainingPlans.wood.sheets[0];
 await page.reload();await page.locator('[data-repack="wood"]').waitFor();await settle();
 assert.deepEqual((await saved()).remainingPlans.wood.sheets[0],frozen);
 // A forced repack never moves the sheet that cutting started on.
 await page.locator('[data-repack="wood"]').click();await settle();state=await saved();
 assert.deepEqual(state.remainingPlans.wood.sheets[0],frozen);
 await page.locator('[data-remaining-material="card"]').click();
 const stock=page.locator('[data-remaining-stock="card"]');
 await stock.locator('[name=w]').fill('200');await stock.locator('[name=h]').fill('280');await stock.locator('button').click();
 const foot=page.locator('[data-remaining-measure="C:C4"]');
 await foot.locator('[name=w]').fill('20');await foot.locator('[name=h]').fill('130');await foot.locator('button[type=submit]').click();
 await settle();
 state=await saved();assert.ok(state.remainingPlans.card.sheets.flatMap(s=>s.pieces).some(q=>q.key==='C:C4'),'measured C4 places itself');
 const cardPlan=state.remainingPlans.card;
 await page.locator('.remaining-sheet [data-remaining-cut="C:C4"]').click();
 assert.deepEqual(geometry((await saved()).remainingPlans.card),geometry(cardPlan));
 await page.locator('[data-primary-nav="full"]').click();await page.locator('#scene').waitFor();
 await page.locator('#scenePicker').selectOption('B');
 await page.locator('[data-board-fold]').evaluateAll(els=>els.forEach(e=>e.open=true));await page.locator('[data-object-board]').first().click();await page.locator('#cutBoard').waitFor();
 assert.ok((await page.locator('.breadcrumbs').innerText()).includes('Sheet'));
 await page.goBack();await page.locator('.desk').waitFor();
 assert.ok((await page.locator('.breadcrumbs').innerText()).includes('Back counter'));
 await page.goForward();await page.locator('#cutBoard').waitFor();
 await page.setViewportSize({width:390,height:844});await page.locator('#nav .main-tabs [data-primary-nav="remaining"]').click();await page.locator('h2').filter({hasText:'Pieces to cut'}).waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);

 console.log('Passed browser workflow: next action, wood/card checks, frozen sheet survives reload and forced repack, browser history, mobile width.');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
