import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 for(const [width,theme] of [[390,'dark'],[1440,'light'],[390,'light'],[1440,'dark'],[320,'light'],[760,'dark']]){
  const page=await browser.newPage({viewport:{width,height:width<700?844:920},colorScheme:theme,serviceWorkers:'block'});
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const sets=['base1','ex1','dp1','pl1','hgss1','bw1','xy1','sm1','swsh1','sv1','me1','other'].map(id=>({id,localized:{fr:{name:id==='base1'?'Set de Base':id}}}));
  await page.route('**/*',r=>{
   const url=new URL(r.request().url());
   if((url.pathname.includes('/official-artwork/')||['assets.tcgdex.net','shop.loufoque.fr','tcgpocket.pokemon.com','www.pokepedia.fr'].includes(url.hostname))&&theme==='light')
    return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"/>'});
   if(url.pathname==='/data/tcg-sets.json')return r.fulfill({json:{sets}});
   if(url.pathname.endsWith('/sets.json'))return r.fulfill({json:{A:[{code:'A1',name:{fr:'Test'},packs:['Test'],count:1}]}});
   if(url.origin==='http://localhost'&&/^\/(index.html|tcg-[\w-]+\.js|assets\/pokespheria-logo.png)$/.test(url.pathname))return r.fulfill({path:resolve('.'+url.pathname)});
   return r.abort();
  });
  await page.goto('http://localhost/index.html');
  await page.evaluate(rows=>{
   window.LivingDexTCGCatalog={...window.LivingDexTCGCatalog,sets:async()=>rows,
    collectionStats:async()=>({obtained:45,total:120,missing:75,copies:55,sets:12}),
    cards:async()=>({cards:[{id:'base1-1',localId:'1',name:'Bulbizarre'}],liveEligibility:'verified'})};
  },sets);
  const shot=async(label,selector)=>{
   const el=page.locator(selector);
   await el.waitFor();
   assert.ok(await el.evaluate(e=>e.scrollWidth<=e.clientWidth+1),label+' overflow '+width);
   if(process.env.PREVIEW&&[390,1440].includes(width))await page.screenshot({path:label+'-'+width+'-'+theme+'.png'});
  };
  await page.locator('#spheriaLanding button').filter({hasText:'Cartes Pokémon'}).click();
  await shot('Cartes','.lobby');
  assert.equal(await page.locator('.foil-choice').count(),3);
  const palette=async selector=>{
   const panel=await page.locator(selector).evaluate(e=>getComputedStyle(e).getPropertyValue('--panel').trim());
   assert.equal(panel,theme==='light'?'#fff':'#070c14');
  };
  await palette('.lobby');
  const naturalColors=async selector=>{
   const filters=await page.locator(selector+' :is(.album-mascot,.album-mark)').evaluateAll(nodes=>nodes.map(img=>getComputedStyle(img).filter));
   if(theme==='light')assert.ok(filters.length);
   for(const filter of filters)assert.doesNotMatch(filter,/grayscale|sepia|hue-rotate|saturate/);
  };
  await naturalColors('.lobby');
  assert.equal(await page.locator('.foil-choice svg').count(),3);
  await page.waitForFunction(count=>document.querySelectorAll('.foil-choice .album-mark').length===count,theme==='light'?3:0);
  for(const [i,name] of [[0,'physical'],[2,'live']]){
   const album=page.locator('[data-album='+name+']');
   await page.locator('.foil-choice').nth(i).click();
   await album.locator('.era-card').first().waitFor();
   await page.waitForFunction(count=>document.querySelectorAll('section.tcg-view:not([hidden]) .era-card .album-mark').length===count,theme==='light'?9:0);
   assert.equal(await album.locator('.era-card').count(),12);
   await palette('[data-album='+name+']');
   await naturalColors('[data-album='+name+']');
   await shot(name,'[data-album='+name+']');
   await album.locator('.era-card').first().click();
   await album.getByText('Set de Base',{exact:true}).filter({visible:true}).first().click();
   await album.locator('.tcg-tile').click();
   const quantity=album.locator('.tcg-detail label input[type=number]').first();
   await quantity.fill('-1');
   await page.mouse.click(4,240);
   await album.getByText(/Quantité invalide/).waitFor();
   await quantity.fill('2');
   await page.mouse.click(4,240);
   assert.equal(await album.locator('.tcg-tile').getAttribute('data-owned'),'true');
   await album.locator('.tcg-tile').click();
   assert.equal(await quantity.inputValue(),'2');
   await page.keyboard.press('Escape');
   await album.locator('input[type=search]').fill('inexistant');
   assert.equal(await album.locator('.tcg-tile').count(),0);
   await album.locator('.collection-return').click();
  }
  await page.locator('.foil-choice').nth(1).click();
  await page.waitForSelector('[data-pocket-series]');
  await palette('#pocketDialog');
  await shot('Pocket','#pocketDialog');
  await page.locator('#pocketDialog .collection-return').click();
  await page.locator('.lobby').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.deepEqual(errors,[]);
  console.log(width,theme,'OK');
  await page.close();
 }
}finally{await browser.close()}
