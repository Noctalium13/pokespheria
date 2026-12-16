import {chromium} from 'playwright';
import fs from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const names=JSON.parse(fs.readFileSync('data/species-names.json'));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 for(const [w,h,theme] of [[390,844,'dark'],[1440,940,'light'],[390,844,'light'],[1440,940,'dark'],[320,600,'light'],[820,900,'dark']]){
  const page=await browser.newPage({viewport:{width:w,height:h},colorScheme:theme,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  page.setDefaultTimeout(5000);
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()),path=u.pathname;
   if(u.hostname==='localhost'&&/^\/(index.html|tcg-[\w-]+.js|data\/species-names.json|assets\/[\w./-]+)$/.test(path)&&!path.includes('..'))return r.fulfill({path:resolve('.'+path)}).catch(()=>r.abort());
   const id=path.match(/official-artwork\/(\d+.png)$/)?.[1];
   if(id&&process.env.ART&&fs.existsSync(resolve(process.env.ART,id)))return r.fulfill({path:resolve(process.env.ART,id)});
   return r.abort();
  });
  await page.addInitScript(names=>localStorage.setItem('livingDex.names.v1',JSON.stringify(names)),Object.fromEntries(Object.entries(names).map(([k,v])=>[k,v.fr])));
  const view=async name=>{
   if(process.env.PREVIEW){await page.waitForTimeout(300);await page.screenshot({path:name+'-'+(w===390?'Mobile':w===1440?'PC':w)+'-'+(theme==='dark'?'Sombre':'Clair')+'.png'})}
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+w);
  };
  await page.goto('http://localhost/index.html#dex');
  const first=page.locator('#list .entry').first();await first.waitFor();
  await view('LivingDex');
  assert.ok((await page.locator('#search').boundingBox()).width>110);
  await page.click('.dex-tools .panel > summary');
  assert.ok(await page.locator('#collectionSelect').isVisible());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.click('.dex-tools .panel > summary');
  await page.click('#dex-gen summary');
  await view('GenerationsDex');
  await page.click('#dex-gen [data-value="2"]');
  assert.equal(await first.getAttribute('data-number'),'152');
  assert.equal(await page.locator('#dex-gen').evaluate(e=>e.open),false);
  await page.click('#dex-gen summary');await page.click('#dex-gen [data-value="all"]');
  await page.click('#dex-status summary');await page.click('#dex-status [data-value=partial]');
  assert.equal(await page.locator('#list .entry').count(),0);
  await page.click('#dex-status summary');await page.click('#dex-status [data-value=all]');
  await page.fill('#search','pikachu');
  assert.equal(await first.getAttribute('data-number'),'25');
  await page.click('#globalShiny');assert.match(await first.locator('img').getAttribute('src'),/shiny\/25.png/);
  await page.click('#globalShiny');await first.click();await page.click('#personalTab');
  await page.fill('#level','42');await page.locator('#level').blur();await page.locator('#editor').evaluate(el=>el.scrollTop=0);
  await view('FichePikachu');
  if(await page.locator('#dexExit').count()){
   await page.mouse.click(3,180);
   await page.locator('#editor').waitFor({state:'hidden'});
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('livingDex.v1'))[25].level),'42');
  }
  const counts=await page.evaluate(()=>{
   data[412]={obt:'captured',formIds:[0,1,2],optionalFormIds:[2],forms:{1:{obt:'not'}}};
   const first=collectionState(412);
   data[412].forms[1].obt='captured';
   const second=collectionState(412);
   return [first.total,first.obtained,second.obtained];
  });
  assert.deepEqual(counts,[2,1,2]);
  assert.deepEqual(errors,[]);console.log(w,theme,'OK');await page.close();
 }
}finally{await browser.close()}
