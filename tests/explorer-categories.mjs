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
   if(url.pathname.endsWith('/places.json'))return route.abort();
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
  // Local API fixture, including one location exclusive to Blue.
  const places={'pallet-town':'Bourg Palette','pewter-city':'Argenta','route-1':'Route 1','route-4':'Route 4','rock-tunnel':'Grotte','viridian-forest':'Forêt de Jade','seafoam-islands':'Îles Écume','pokemon-tower':'Tour Pokémon','safari-zone':'Parc Safari','test-lake':'Lac Bleu'};
  const api='https://pokeapi.co/api/v2/';
  await page.route(api+'**',route=>{
   const path=route.request().url().slice(api.length);
   const name=path.split('/')[1];
   const response={
    version:{version_group:{url:api+'version-group/classic'}},
    'version-group':{regions:[{url:api+'region/kanto'}],generation:{name:'generation-i'}},
    region:{locations:Object.keys(places).map(name=>({name,url:api+'location/'+name}))},
    location:{names:[{language:{name:'fr'},name:places[name]}],areas:name==='test-lake'?[{url:api+'location-area/lake'}]:[]},
    'location-area':{pokemon_encounters:[{version_details:[{version:{name:'blue'}}]}]}
   }[path.split('/')[0]];
   return response?route.fulfill({json:response}):route.abort();
  });
  const tile=i=>page.locator('#exploreCategoryChoices [data-category-art="'+i+'"]');
  await page.click('#exploreGenChoices [data-region=kanto]');
  await page.click('#exploreGameChoices button:first-child');
  await tile(1).waitFor();
  assert.equal(await tile(7).count(),0);
  assert.equal(await tile(0).locator('.category-count').textContent(),'9');
  await tile(2).focus();
  await page.keyboard.press('Enter');
  if(mobile)assert.equal(await page.locator('#exploreCategoryChoices :focus').getAttribute('aria-pressed'),'true');
  else{
   assert.equal(await visible('#exploreCategoryChoices'),false);
   assert.ok(await visible('#exploreCategoryToggle:focus'));
   await page.click('#exploreCategoryToggle');
   assert.equal(await tile(2).getAttribute('aria-pressed'),'true');
  }
  assert.equal(await page.locator('#explorePlaceChoices button').count(),2);
  assert.equal(await visible('#explorerPopular'),false);
  await page.fill('#exploreSearch','route 4');
  assert.equal(await page.locator('#explorePlaceChoices button').innerText(),'Route 4');
  await page.fill('#exploreSearch','');
  await tile(0).click();
  assert.equal(await page.locator('#explorerPopular').count(),0);
  if(mobile)await page.click('#exploreSteps [data-step=game]');
  else await page.click('#exploreGameToggle');
  await page.click('#exploreGameChoices button:nth-child(2)');
  await tile(7).waitFor();
  for(const theme of ['light','dark']){
   await change(theme);
   await page.evaluate(()=>new Promise((resolve,reject)=>{const img=new Image();img.onload=resolve;img.onerror=reject;img.src='assets/explorer/scenes.webp'}));
   if(process.env.PREVIEW && [390,1440].includes(width)){
    await page.locator('#exploreCategoryChoices').screenshot({path:'categories-'+width+'-'+theme+'.png'});
    if(width===390){
     const map=page.locator('#exploreRegionMaps img').first();
     await map.evaluate(img=>img.decode());
     await page.locator('#exploreRegionPreview').evaluate(el=>el.scrollIntoView({block:'start'}));
     await page.screenshot({path:'region-'+theme+'.png'});
    }
   }
  }
  for(const [i,key] of ['pallet-town','route-1','rock-tunnel','viridian-forest','seafoam-islands','pokemon-tower','test-lake','safari-zone'].entries()){
   if(!mobile&&i>0)await page.click('#exploreCategoryToggle');
   await tile(i+1).click();
   assert.ok((await page.locator('#explorePlaceChoices button').allInnerTexts()).includes(places[key]),key);
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width,'OK');
 }
} finally {await browser.close()}
