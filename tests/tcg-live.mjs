import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
const rows=JSON.parse(readFileSync('data/tcg-cards/index.json')).sets;
const {entries}=JSON.parse(readFileSync('data/tcg-collection-classification.json'));
const available=rows.filter(s=>s.languages.fr&&['candidate','verified'].includes(entries[s.id]?.liveEligibility));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 for(const [width,height,theme] of [[1440,920,'light'],[1440,920,'dark'],[390,844,'dark'],[390,844,'light'],[320,600,'light'],[844,390,'dark']]){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,serviceWorkers:'block'});
  page.setDefaultTimeout(5000);
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()),path=u.pathname;
   if(process.env.LIVE_PREVIEW){
    const mark=path.match(/^\/fr\/(bw|xy|sm|swsh|sv|me)\/[^/]+\/logo.webp$/);
    if(mark)return r.fulfill({path:resolve(process.env.LIVE_PREVIEW,'cards/logos',mark[1]+'.webp')});
    if(path.endsWith('/official-artwork/151.png'))return r.fulfill({path:resolve(process.env.LIVE_PREVIEW,'fixture/151.png')});
   }
   if(u.origin==='http://localhost'&&/^\/(index.html|tcg-[\w-]+\.js|assets\/pokespheria-logo.png|data\/(tcg-sets|tcg-cards\/index|tcg-collection-classification)\.json)$/.test(path))return r.fulfill({path:resolve('.'+path)});
   return r.abort();
  });
  await page.goto('http://localhost/index.html#tcg-live');
  const album=page.locator('#tcg-live'),find=album.locator('.live-search');
  await album.locator('.era-card').first().waitFor();
  assert.match(await album.locator('.live-heading span').innerText(),new RegExp(available.length+' extensions'));
  if(!available.some(x=>entries[x.id].liveEligibility==='verified'))await album.getByText(/Seules les extensions confirmées/).waitFor();
  const fit=async()=>assert.ok(await album.evaluate(el=>[el,el.querySelector('.tcg-body'),el.querySelector('.live-nav'),document.documentElement].every(x=>x.scrollWidth<=x.clientWidth+1)));
  const shot=async label=>{
   await fit();
   if(process.env.LIVE_PREVIEW){
    await album.evaluate(el=>Promise.all([...el.querySelectorAll('img')].map(img=>img.decode().catch(()=>{}))));
    await page.screenshot({path:label+'-'+width+'-'+theme+'.png'});
   }
  };
  await shot('live');
  await find.fill('SV03.5');assert.equal(await album.locator('.live-set').count(),1);
  await find.fill('rien-ici');await album.getByText('Aucune extension trouvée').waitFor();
  await find.fill('');await album.locator('.era-card').filter({hasText:'Écarlate'}).click();
  await album.locator('.live-set').first().waitFor();await shot('sets');
  await album.locator('.live-back').click();await album.locator('.era-card').first().waitFor();
  assert.deepEqual(errors,[]);await page.close();console.log(width,theme,'OK');
 }
}finally{await browser.close()}
