import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import fs from 'node:fs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const boxes=JSON.parse(fs.readFileSync('index.html','utf8').split('const frenchExplorerBoxes=')[1].split(';')[0]);
try{
 for(const [width,height,theme] of [[390,844,'dark'],[1440,940,'light'],[390,844,'light'],[1440,940,'dark'],[320,600,'light']]){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,serviceWorkers:'block'});
  page.setDefaultTimeout(3500);
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),path=url.pathname;
   if(url.origin==='http://localhost'&&/^\/(index.html|tcg-[\w-]+.js|assets\/[\w./-]+)$/.test(path)&&!path.includes('..'))return r.fulfill({path:resolve('.'+path)}).catch(()=>r.abort());
   if(path.endsWith('/version/red'))return r.fulfill({json:{version_group:{name:'red-blue'}}});
   if(process.env.ART){
    const game=Object.keys(boxes).find(g=>boxes[g]===url.href);
    const asset=resolve(process.env.ART,game?game+'.png':path.split('/').pop());
    if((game||path.includes('official-artwork'))&&fs.existsSync(asset))return r.fulfill({path:asset});
   }
   return r.abort();
  });
  const shot=async label=>{if(process.env.PREVIEW){await page.waitForTimeout(280);await page.screenshot({path:label+'-'+(width===390?'Mobile':width===1440?'PC':width)+'-'+(theme==='dark'?'Sombre':'Clair')+'.png'})}};
  await page.goto('http://localhost/index.html#objets');
  await shot('Encyclopedie');
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await fit();
  await page.locator('#itemsGenChoices [data-region=Kanto]').click();
  await page.locator('#itemsGameChoices button').first().waitFor();
  assert.equal(await page.locator('#itemsGameChoices button').count(),3);
  await shot('Jeux');await fit();
  await page.locator('#itemsGameChoices button').first().click();
  await page.locator('#itemsList button').first().waitFor();
  await page.fill('#itemsSearch','ultimapoing');
  await shot('Liste');await fit();
  await page.locator('#itemsList button').first().click();
  await page.locator('#itemDetail h2').waitFor();
  await shot('Objet');await fit();
  await page.click('#itemDetail button');
  assert.equal(await page.inputValue('#itemsSearch'),'ultimapoing');
  await page.locator('.bag-catalog summary').click();
  await page.locator('#itemsCategories button').last().click();
  assert.equal(await page.locator('#itemsList button').count(),1);
  await page.locator('#itemsSelection summary').first().click();
  await page.locator('#itemsGenChoices [data-region=Hoenn]').click();
  await page.waitForFunction(()=>document.querySelectorAll('#itemsGameChoices button').length===5);
  await page.locator('#itemsSelection summary').first().click();
  await page.locator('#itemsGenChoices button').first().click();
  await page.waitForFunction(()=>document.querySelectorAll('#itemsGameChoices button').length>30);
  await fit();
  assert.deepEqual(errors,[]);
  console.log(width,theme,'OK');await page.close();
 }
}finally{await browser.close()}
