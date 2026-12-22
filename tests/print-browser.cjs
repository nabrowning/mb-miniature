const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:1100,height:850},acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');
 await page.locator('h2').filter({hasText:'Build your miniature'}).waitFor();
 await page.locator('[data-primary-nav="remaining"]').click();
 // Pieces to cut packs its sheets automatically (CUT-18); let that finish so "prior" is the settled state.
 await page.waitForTimeout(250);await page.waitForFunction(()=>!document.querySelector('.pack-spinner,[data-repack][aria-busy="true"]'));
 const prior=await page.evaluate(()=>JSON.parse(localStorage.getItem('mb-miniature-v1')));
 await page.locator('#printPlannerOpen').click();
 await page.locator('h2').filter({hasText:'Print batch'}).waitFor();
 // The Furniture and Find labels never break mid-word ("Furnitu/re") at desktop or phone widths.
 const labelLines=()=>page.locator('.print-picker-filters label').evaluateAll(ls=>ls.map(l=>{const r=document.createRange();r.selectNodeContents([...l.childNodes].find(n=>n.nodeType===3));return r.getClientRects().length}));
 for(const width of [1100,820,390]){await page.setViewportSize({width,height:850});assert.deepEqual(await labelLines(),[1,1],'filter labels on one line at '+width)}
 await page.setViewportSize({width:1100,height:850});
 await page.locator('#printGroup').selectOption('E');
 await page.locator('.print-picker [data-print-group="E"]').last().click();
 let st=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mb-miniature-print-batch-v1')));
 let state=await st();assert.equal(Object.keys(state.selection).length,9);assert.equal(await page.locator('#printPlannerOpen .print-count').innerText(),'9');assert.equal(await page.locator('.print-queued-group').count(),1);
 await page.locator('#printGroup').selectOption('T');
 await page.locator('[data-print-select="T:TL1"]').check();
 assert.equal(Object.keys((await st()).selection).length,10);assert.equal(await page.locator('.print-queued-group').count(),2);
 assert.equal(await page.locator('[data-print-count]').count(),0);
 await page.locator('.print-extra summary').click();await page.locator('#printShowCounts').check();
 await page.locator('[data-print-count="T:TL1"]').fill('2');
 await page.locator('[data-print-count="T:TL1"]').press('Tab');
 assert.ok(await page.locator('[data-print-sides][value="both"]').isVisible(),'side option must be visible without opening settings');await page.locator('[data-print-sides][value="both"]').check();
 await page.locator('[data-print-optimize]').click();
 state=await st();assert.equal(state.layout.pieces.length,22);assert.equal(state.layout.mirrorVersion,1);assert.ok(state.layout.headers.some(h=>h.label.includes('FRONT')));assert.ok(state.layout.headers.some(h=>h.label.includes('BACK')));assert.ok(await page.locator('.print-assignment').count());
 const layout=state.layout;
 await page.reload();await page.locator('[data-print-download]').waitFor();
 assert.deepEqual((await st()).layout,layout);
 assert.ok(await page.locator('[data-print-download]').isEnabled());
 const downloadPromise=page.waitForEvent('download');await page.locator('[data-print-download]').click();const download=await downloadPromise;
 assert.ok(download.suggestedFilename().includes('front-back-jadens'));await download.saveAs('/tmp/mb-browser-print.pdf');
 assert.ok(fs.readFileSync('/tmp/mb-browser-print.pdf','ascii').includes('X shift -4.5 mm'));
 await page.locator('.print-settings summary').click();await page.locator('#printGap').selectOption('0');
 assert.deepEqual((await st()).layout,layout);assert.ok(await page.locator('[data-print-download]').isDisabled());
 await page.locator('[data-print-optimize]').click();assert.equal((await st()).layout.options.gap,0);
 await page.locator('[data-print-remove="T:TL1"]').click();
 assert.ok(await page.locator('[data-print-download]').isDisabled());assert.equal((await st()).layout.pieces.length,22);
 await page.locator('[data-print-clear]').click();
 if(!await page.locator('#printGroup').isVisible())await page.locator('.print-picker summary').filter({hasText:/^Add pieces$/}).click();
 await page.locator('#printGroup').selectOption('S');
 for(const id of ['SN1','SN2','SN3','SN4','SN5','SN6']){const input=page.locator('[data-print-select="S:'+id+'"]');assert.ok(await input.isEnabled());await input.check()}
 await page.locator('[data-print-sides][value="front"]').check();
 await page.locator('[data-print-optimize]').click();
 assert.equal((await st()).layout.pieces.length,6);
 assert.ok(await page.locator('[data-print-download]').isEnabled());
 const sinkDownload=page.waitForEvent('download');await page.locator('[data-print-download]').click();const sinkPdf=await sinkDownload;await sinkPdf.saveAs('/tmp/mb-sink-print.pdf');
 assert.ok(fs.readFileSync('/tmp/mb-sink-print.pdf','ascii').includes('SN1'));
 const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('mb-miniature-v1')));
 assert.deepEqual(after,prior,'print work leaves all build data intact');
// The physical confirmation alone consumes the current scrap revision. Preview/download do not.
 const stockLayout=(await st()).layout;
 assert.ok(stockLayout.stockPlan.groups.length);
 const target=stockLayout.stockPlan.groups[0].stock,consume=target.id+'@'+target.revision;
 const retire=page.locator('.scrap-plan [data-print-retire="'+consume+'"]');
 assert.equal(await retire.count(),1);
 page.once('dialog',dialog=>dialog.dismiss());await retire.click();
 assert.deepEqual((await st()).layout,stockLayout);
 assert.ok(await page.locator('[data-print-download]').isEnabled());
 page.once('dialog',dialog=>dialog.accept());await retire.click();
 assert.deepEqual((await st()).layout,stockLayout,'confirmation does not rearrange layout');
 assert.ok(await page.locator('[data-print-download]').isDisabled(),'stale stock layout cannot download');
 assert.ok(await page.locator('.scrap-plan .scrap-status').first().isVisible());
 await page.reload();await page.locator('[data-print-optimize]').waitFor();
 assert.ok(await page.locator('[data-print-download]').isDisabled());
 await page.locator('[data-print-optimize]').click();
 const newLayout=(await st()).layout;
 assert.ok(!newLayout.stockPlan.groups.some(g=>g.stock.id===target.id),'retired scrap never suggested');
 assert.ok(await page.locator('[data-print-download]').isEnabled());
 const consumed=await page.evaluate(()=>JSON.parse(localStorage.getItem('mb-miniature-v1')));
 assert.ok(consumed.scrapUsage[consume].used);delete consumed.scrapUsage;
 assert.deepEqual(consumed,prior,'consumption changes only scrap history, not construction checkmarks');

 await page.goBack();await page.locator('h2').filter({hasText:'Pieces to cut'}).waitFor();await page.goForward();await page.locator('h2').filter({hasText:'Print batch'}).waitFor();
 // Adding a single part through the global catalog must not navigate or duplicate it.
 const another=await browser.newPage({viewport:{width:390,height:844}});
 await another.goto((process.env.TEST_URL||'http://127.0.0.1:8765/')+'#/pieces/S%3ASN1');
 await another.locator('[data-print-add="S:SN1"]').click();
 assert.ok(another.url().includes('#/pieces'));
 assert.equal(await another.locator('#printPlannerOpen .print-count').innerText(),'1');
 await another.locator('#printPlannerOpen').click();
 assert.equal(await another.locator('.print-queued-group').count(),1);
 assert.ok(await another.locator('[data-print-remove="S:SN1"]').isVisible());
 await another.reload();assert.equal(await another.locator('#printPlannerOpen .print-count').innerText(),'1');
 assert.ok(await another.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'compact mobile header');
 await another.close();
 assert.deepEqual(errors,[]);
 console.log('Passed browser group/individual choices, quantity, pairs, reload, actual PDF download, zero gap, stale layout guard, progress preservation, Back/Forward.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
