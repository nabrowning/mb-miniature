const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),headless:true,args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:1150,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
  await page.goto(url+'#/explore/gardenFrame/guide/37');
  const figure=page.locator('[data-guide-art]'),next=page.locator('[data-arch-step="1"]'),jump=page.locator('[data-arch-jump]');
  await figure.waitFor();
  const read=()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('mb-miniature-v1'));return [s.architectureDone,s.cut,s.remainingPlans,s.cutLayouts]});
  const before=await read();
  const initial=await figure.innerHTML();
  await page.locator('[data-camera="right"]').click();assert.notEqual(await figure.innerHTML(),initial);
  await page.locator('[data-camera="reset"]').click();assert.equal(await figure.innerHTML(),initial);
  const pos=await figure.boundingBox();
  await page.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2);await page.mouse.down();await page.mouse.move(pos.x+pos.width/2+80,pos.y+pos.height/2+25,{steps:4});await page.mouse.up();
  assert.notEqual(await figure.innerHTML(),initial);
  for(const id of [38,39,63,41,40,64,42,43]){
   await next.click();assert.equal(await jump.inputValue(),String(id));
   assert.equal(new URL(page.url()).hash,'#/explore/gardenFrame/guide/'+id);
   assert.equal(await page.locator('[data-arch-done-next]').isDisabled(),true);
   if(process.env.GARDEN_SCREENSHOTS)await figure.screenshot({path:process.env.GARDEN_SCREENSHOTS+'/'+id+'.png'});
  }
  assert.equal((await next.innerText()).trim(),'Checklist →');assert.deepEqual(await read(),before);
  await page.goBack();assert.equal(await jump.inputValue(),'42');
  await page.goForward();assert.equal(await jump.inputValue(),'43');
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.deepEqual(errors,[]);
  console.log('Passed live garden guide: drag and button rotation, reset, step order, holds, back/forward, mobile width and unchanged physical records.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
