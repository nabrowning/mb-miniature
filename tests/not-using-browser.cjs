const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:1100,height:850}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto((process.env.TEST_URL||'http://127.0.0.1:8765/')+'#/pieces-to-cut/wood');
 // Sheets pack automatically (CUT-18); wait for the worker before reading saved plans.
 const settle=async()=>{await page.waitForTimeout(250);await page.waitForFunction(()=>!document.querySelector('.pack-spinner,[data-repack][aria-busy="true"]'))};
 await page.locator('[data-repack="wood"]').waitFor();await settle();
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mb-miniature-v1')));
 // Where every piece sits on which stock; a sheet-table check adds only its cut record (CUT-20).
 const geometry=plan=>plan.sheets.map(s=>JSON.stringify({stock:s.stock?.id||null,size:s.size,pieces:s.pieces.map(({key,x,y,w,h})=>({key,x,y,w,h}))})).sort();
 const original=(await saved()).remainingPlans.wood;
 // A scrap sheet with at least three pieces, so it is still drawn after one is cut and one is Not using.
 const si=original.sheets.findIndex(s=>s.stock&&s.pieces.length>=3),stockId=original.sheets[si].stock.id;
 const sheet=page.locator('.remaining-sheet').filter({has:page.locator('summary',{hasText:new RegExp('· Scrap '+stockId+'\\b')})});
 const sheetPlan=async()=>(await saved()).remainingPlans.wood.sheets.find(s=>s.stock?.id===stockId);
 const [cut,unused]=original.sheets[si].pieces.slice(0,2).map(a=>a.key);
 await sheet.evaluate(d=>d.open=true);
 // The checked row leaves the to-cut list at once, so click rather than check() (which waits for it to stay checked).
 await sheet.locator('[data-remaining-cut="'+cut+'"]').click();
 assert.equal(await sheet.locator('[data-remaining-cut="'+cut+'"]').count(),0);
 assert.equal(await page.locator('#remainingList [data-remaining-id="'+cut+'"]').count(),0);
 assert.match(await page.locator('.remaining-save-status').innerText(),/Saved automatically/);
 assert.deepEqual((await sheetPlan()).cutFrom.keys,[cut],'a check in the sheet table records that it was cut from this sheet');
 assert.ok(await sheet.evaluate(d=>d.open),'the sheet stays open when its new "Cutting started" tag appears');
 await sheet.locator('[data-remaining-not-using="'+unused+'"]').click();
 await page.locator('#remainingDecision').waitFor({state:'visible'});
 await page.locator('#remainingDecisionReason').fill('Using scrap instead');
 await page.locator('#remainingDecision button[type=submit]').click();
 await page.locator('#remainingDecision').waitFor({state:'hidden'});
 assert.equal(await sheet.locator('[data-remaining-cut="'+unused+'"]').count(),0);
 assert.equal(await page.locator('#remainingList [data-remaining-id="'+unused+'"]').count(),0);
 // Cut and not-using pieces stay on the drawing as faint outlines at the same spot (CUT-17).
 assert.equal(await sheet.locator('svg .remaining-piece-faint').count(),2);
 assert.equal(await sheet.locator('svg .remaining-piece, svg .remaining-piece-faint').count(),original.sheets[si].pieces.length);
 assert.equal((await saved()).remainingNotUsing[unused].reason,'Using scrap instead');
 assert.deepEqual(geometry((await saved()).remainingPlans.wood),geometry(original));
 await page.reload();await page.locator('[data-repack="wood"]').waitFor();
 assert.equal(await sheet.locator('[data-remaining-cut="'+cut+'"]').count(),0);
 assert.equal(await sheet.locator('[data-remaining-cut="'+unused+'"]').count(),0);
 assert.deepEqual(geometry((await saved()).remainingPlans.wood),geometry(original));
 const decisions=page.locator('[data-remaining-decisions]');
 await decisions.locator('summary').first().click();
 assert.match(await decisions.innerText(),/Using scrap instead/);
 await decisions.locator('summary').filter({hasText:'Share all not-using notes'}).click();
 assert.match(await page.locator('#remainingNotes').inputValue(),/Using scrap instead/);
 await decisions.locator('[data-remaining-not-using="'+unused+'"]').click();
 await page.locator('#remainingDecisionReason').fill('Revised reason');
 await page.locator('#remainingDecision button[type=submit]').click();
 assert.equal((await saved()).remainingNotUsing[unused].reason,'Revised reason');
 await decisions.locator('[data-remaining-restore="'+unused+'"]').click();
 assert.equal(await sheet.locator('[data-remaining-cut="'+unused+'"]').count(),1);
 assert.deepEqual(geometry((await saved()).remainingPlans.wood),geometry(original));
 await page.locator('summary').filter({hasText:'Already cut ('}).click();
 await page.locator('.remaining-row[data-remaining-id="'+cut+'"] [data-remaining-cut="'+cut+'"]').click();
 assert.equal(await sheet.locator('[data-remaining-cut="'+cut+'"]').count(),1);
 await settle();assert.deepEqual(geometry((await saved()).remainingPlans.wood),geometry(original));
 assert.equal((await sheetPlan()).cutFrom,undefined,'unchecking the only piece cut from the sheet unfreezes it');
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);
 console.log('Browser passed: auto-hide both rows, saved status, exact geometry, reason save/reload/edit/restore and undo cut, mobile width, no JS errors.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});