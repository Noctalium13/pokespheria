import {readFileSync} from 'node:fs';
const boxes=JSON.parse(readFileSync('index.html','utf8').split('const frenchExplorerBoxes=')[1].split(';')[0]);
import {existsSync} from 'node:fs';
// Run from the repository root with Node and Playwright installed.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
 for(const width of [390,1440,320,768,999,1000]){
  const page=await browser.newPage({viewport:{width,height:width>=1000?1180:880},colorScheme:'light',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(8500);
  // Real application, no remote APIs or user data.
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(existsSync('.'+url.pathname) && url.origin==='http://localhost' && /^\/(index\.html|tcg-[\w-]+\.js|assets\/[\w./-]+)$/.test(url.pathname))
    return route.fulfill({path:resolve('.'+url.pathname)});
   return route.abort();
  });
  // Optional local mirrors for screenshot parity. Never contact an image host from this test.
  if(process.env.MASCOTS)await page.route('**/official-artwork/*.png',r=>{
   const name=new URL(r.request().url()).pathname.split('/').pop();
   return existsSync(resolve(process.env.MASCOTS,name)) && /^\d+\.png$/.test(name)?r.fulfill({path:resolve(process.env.MASCOTS,name)}):r.abort();
  });
  if(process.env.MASCOTS)await page.route('**/libretro-thumbnails/**',async r=>{
   const game=Object.keys(boxes).find(k=>boxes[k]===r.request().url());
   const path=resolve(process.env.MASCOTS,game+'.png');
   return game&&existsSync(path)?r.fulfill({path}):r.abort();
  });
  const shot=async label=>{
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.waitForTimeout(100);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+' overflow at '+width);
   if(process.env.PREVIEW && [390,1440].includes(width))
    await page.screenshot({path:width+'-'+theme+'-'+label+'.png'});
  };
  let theme;
  for(theme of ['dark','light']){
   await page.emulateMedia({colorScheme:theme});
   await page.goto('about:blank');
   await page.goto('http://localhost/index.html#lieux');
   await page.locator('#exploreGenChoices button').first().waitFor();
   await shot('generations');
   await page.click('#exploreGenChoices [data-region=kanto]');
   if(process.env.MASCOTS)await page.waitForFunction(()=>document.querySelectorAll('#exploreGameChoices img:not([hidden])').length===3);
   await shot('games');
   await page.click('#exploreGameChoices button:first-child');
   const route='#explorePlaceChoices button[data-place="kanto-route-3"]';
   await page.waitForSelector(route);
   await page.locator('#exploreRegionMaps img').first().evaluate(img=>img.decode());
   assert.equal(await page.locator('#explorePlaceChoices button').count(),49);
   await shot('map');
   if(process.env.PREVIEW&&width===1440)await page.screenshot({path:'desktop-'+theme+'.png',fullPage:true});
   if(width>=1000){
    await page.click('#exploreCategoryChoices [data-category-art="2"]');
    assert.equal(await page.locator('.explorer-toggle[aria-expanded=false]').count(),3);
    assert.match(await page.locator('#exploreCategoryToggle').innerText(),/Routes/);
    await shot('folded');
    await page.click('#explorerReset');
    assert.equal(await page.locator('#explorePlaceChoices button').count(),49);
   }
   await page.locator('#exploreRegionMaps img').first().click();
   await page.click('.map-toolbar [aria-label="Agrandir"]');
   assert.equal(await page.locator('.map-viewport img').evaluate(i=>i.style.width),'200%');
   await page.keyboard.press('Escape');
   await page.waitForSelector('.explorer-map-zoom',{state:'detached'});
   await page.fill('#exploreSearch','route 3');
   await page.click(route);
   await page.waitForSelector('.explorer-facts');
   await page.waitForFunction(()=>document.querySelector('#exploreStatus').textContent.includes('Résumé local'));
   assert.equal(await page.locator('#exploreDetailTitle').innerText(),'Route 3');
   assert.equal(await page.locator('#exploreTabs button').count(),6);
   await shot('place');
   for(const tab of await page.locator('#exploreTabs button').all()){
    await tab.click();
    assert.equal(await tab.getAttribute('aria-selected'),'true');
    assert.equal(await page.locator('#exploreResult article:visible').count(),1);
   }
   await page.click('#exploreBack');
   assert.equal(await page.inputValue('#exploreSearch'),'route 3');
   await page.click('#explorerReset');
   await page.waitForFunction(()=>document.querySelectorAll('#explorePlaceChoices button').length===49);
   await page.click('#explorerBottomNav [data-target=dex]');
   await page.waitForURL('**#dex').catch(()=>assert.ok(page.url().endsWith('#dex')));
   assert.deepEqual(errors,[]);
  }
  if(width===1440){
   const report=await page.evaluate(async()=>{
    const index=await locationIndex;
    const gen=document.getElementById('exploreGen'),game=document.getElementById('exploreGame');
    const rows=[];
    for(const [i,group] of exploreGroups.entries()){
     gen.value=String(i);gen.dispatchEvent(new Event('change'));
     for(const key of group){
      game.value=key;
      await game.onchange();
      await new Promise(resolve=>requestAnimationFrame(resolve));
      const ids=[...document.querySelectorAll('#explorePlaceChoices button')].map(b=>b.dataset.place);
      const counts=[...document.querySelectorAll('#exploreCategoryChoices .category-count')].map(c=>Number(c.textContent));
      const expected=Object.keys(index.games[key]||{}).map(id=>index.locations[id][0]).sort();
      const names=[...document.querySelectorAll('#explorePlaceChoices button')].map(b=>b.textContent);
      rows.push({key,expected:expected.length,actual:ids.length,match:JSON.stringify(ids.sort())===JSON.stringify(expected),
       unique:new Set(ids).size===ids.length,duplicates:names.filter((n,i)=>names.indexOf(n)!==i),
       total:counts.slice(1).reduce((a,b)=>a+b,0),status:document.getElementById('exploreStatus').textContent});
     }
    }
    return rows;
   });
   assert.equal(report.length,38);
   for(const row of report){
    assert.ok(row.match&&row.unique&&row.total===row.expected,JSON.stringify(row));
    assert.doesNotMatch(row.status,/Chargement/);
    assert.deepEqual(row.duplicates,[],row.key);
   }
   console.log('Versions',report.length,'indexed',report.filter(r=>r.actual).length);
  }
  console.log(width,'OK');
  await page.close();
 }
} finally {await browser.close()}
