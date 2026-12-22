const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    headless: true, args: ['--no-sandbox']
  });
  try {
    const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
    for (const [width, height, maxBar] of [[1440,900,48],[1024,768,90],[820,820,90],[390,844,90],[320,640,165]]) {
      const page = await browser.newPage({ viewport: {width, height} });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(url + '#/pieces');
      await page.getByRole('heading', {name:'All pieces', exact:true}).waitFor();
      const metrics = () => page.evaluate(() => {
        const nav = document.querySelector('#topbar');
        return {
          height: nav.getBoundingClientRect().height,
          pageWidth: document.documentElement.scrollWidth,
          outside: [...nav.querySelectorAll('button,summary')].filter(el => {
            const r = el.getBoundingClientRect();
            return r.width && r.height && (r.left < -1 || r.right > innerWidth + 1);
          }).map(el => el.textContent)
        };
      });
      const before = await metrics();
      assert.ok(before.height <= maxBar, JSON.stringify({width, before}));
      assert.ok(before.pageWidth <= width+1, 'page overflow at '+width);
      assert.deepEqual(before.outside, []);
      const more = page.locator('#nav .nav-tools summary');
      await more.click();
      await page.locator('#nav [data-value="progress"]').waitFor({state:'visible'});
      const expanded = await metrics();
      assert.equal(expanded.height,before.height,'tools must not push down the workspace');
      assert.deepEqual(expanded.outside,[]);
      await page.locator('#nav [data-value="progress"]').click();
      await page.getByRole('heading',{name:'Furniture & architecture progress'}).waitFor();
      assert.match(await page.locator('#nav .nav-tools.active summary').innerText(), /Progress/, 'the open tool page is named in the bar');
      await page.getByRole('button',{name:'Search pieces, furniture, steps and tools'}).click();
      await page.locator('#findInput').fill('GL3');
      assert.ok(await page.locator('#finder').isVisible());
      await page.locator('#dismiss').click();
      await page.locator('#nav .main-tabs [data-primary-nav="remaining"]').click();
      await page.locator('#nav [data-primary-nav="pieces"]').click();
      await page.getByRole('heading',{name:'All pieces',exact:true}).waitFor();
      await page.goBack();
      await page.waitForURL('**/#/pieces-to-cut/**');
      await page.goForward();
      await page.getByRole('heading',{name:'All pieces',exact:true}).waitFor();
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('Passed compact navigation across desktop, tablet and phone widths, tools overlay, search, and history.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
