import {existsSync} from 'node:fs';
// Run from the repository root with Node and Playwright installed.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
 for(const width of [320,390,768,999,1000,1440]){
  const page=await browser.newPage({viewport:{width,height:844},colorScheme:'light',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(4000);
  // Real application, no remote APIs or user data.
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(existsSync('.'+url.pathname) && url.origin==='http://localhost' && /^\/(index\.html|tcg-[\w-]+\.js|assets\/[\w./-]+)$/.test(url.pathname))
    return route.fulfill({path:resolve('.'+url.pathname)});
   return route.abort();
  });
  await page.goto('http://localhost/index.html#lieux');
  const visible=selector=>page.locator(selector).isVisible();
  const gen='#exploreGenChoices',games='#exploreGameChoices',mobile=width<1000;
  assert.equal(await visible(games),!mobile);
  assert.equal(await page.locator(gen+' button').count(),10);
  const check=async theme=>{
   assert.equal(await page.locator('html').getAttribute('data-spheria-theme'),theme);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
   if(!mobile)assert.ok(await page.locator(gen).evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  };
  const change=async theme=>{
   await page.click('#explorerAppearance');
   await page.check('#spheriaAppearance input[value="'+theme+'"]');
   await page.click('#spheriaAppearance button');
   await check(theme);
  };
  for(const theme of ['light','dark']){
   await change(theme);
   if(process.env.PREVIEW && [390,1440].includes(width))
    await page.screenshot({path:width+'-'+theme+'.png'});
  }
  await page.click(gen+' button[data-region=kanto]');
  assert.equal(await visible(gen),false);
  assert.equal(await page.inputValue('#exploreGame'),mobile?'':'red');
  assert.ok(await visible(games));
  await change('light');
  assert.equal(await page.inputValue('#exploreGen'),'0');
  await change('dark');
  await page.click(games+' button:first-child');
  if(process.env.PREVIEW && width===1440){
   await page.waitForSelector('#exploreRegionMaps img');
   await page.locator('#exploreRegionMaps img').first().evaluate(img=>img.decode());
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.setViewportSize({width,height:1360});
   await page.screenshot({path:'PC-dark.png'});
  }
  await change('light');
  if(process.env.PREVIEW && width===1440){await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'PC-light.png'});}
  assert.equal(await page.inputValue('#exploreGame'),'red');
  assert.equal(await visible(games),false);
  if(!mobile){
   await page.click('#exploreGameToggle');
   assert.ok(await visible(games));
   await page.click(games+' button:nth-child(2)');
   assert.equal(await page.inputValue('#exploreGame'),'blue');
   await page.click('#exploreGenToggle');
   assert.ok(await visible(gen));
   await page.click('#exploreGenToggle');
   assert.equal(await visible(gen),false);
   assert.equal(await page.inputValue('#exploreGame'),'blue');
   await page.click('#exploreGenToggle');
   await page.click(gen+' button[data-region=johto]');
   assert.equal(await page.inputValue('#exploreGame'),'gold');
   assert.ok(await visible(games));
  }
  if(mobile){
   await page.click('#exploreSteps [data-step=game]');
   assert.ok(await visible(games));
   await page.click('#exploreSteps [data-step=generation]');
   assert.ok(await visible(gen));
  }
  await change('dark');
  await page.reload();
  await check('dark');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width,'OK');
 }
} finally {await browser.close()}
