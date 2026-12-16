import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
const sets=process.env.SETS?JSON.parse(readFileSync(process.env.SETS)):{
 A:['A1','A2'],B:['B1'],C:['C1'],Special:['PROMO-A','SP1']
};
if(!process.env.SETS)for(const k in sets)sets[k]=sets[k].map(code=>({code,name:{fr:code},packs:[]}));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 for(const [width,height,theme] of [[1440,920,'light'],[1440,920,'dark'],[390,844,'dark'],[390,844,'light'],[320,600,'light'],[844,390,'dark']]){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,serviceWorkers:'block'});
  page.setDefaultTimeout(4500);
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()),path=u.pathname;
   if(path.endsWith('/sets.json'))return r.fulfill({json:sets});
   if(u.origin==='http://localhost'&&/^\/(index\.html|tcg-[\w-]+\.js|assets\/pokespheria-logo\.png)$/.test(path))return r.fulfill({path:resolve('.'+path)});
   return r.abort();
  });
  await page.goto('http://localhost/index.html#pocket');
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('#pocketList').scrollWidth<=document.querySelector('#pocketList').clientWidth+1));
  const series=page.locator('[data-pocket-series="Série C"]');
  await series.waitFor();await fit();
  if(process.env.SETS)await page.screenshot({path:width+'-'+theme+'.png'});
  await series.click();
  await page.locator('[data-pocket-set="C1"]').waitFor();await fit();
  await page.locator('.pk-back').click();
  await page.locator('[data-pocket-series="Série A"]').click();
  await page.locator('[data-pocket-set="A1"]').waitFor();await fit();
  if(process.env.SETS)await page.screenshot({path:'sets-'+width+'-'+theme+'.png'});
  await page.locator('.pk-tools summary').click();await page.locator('#pocketExport').waitFor();
  assert.deepEqual(errors,[]);await page.close();
 }
}finally{await browser.close()}
