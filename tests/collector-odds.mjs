import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {sets}=JSON.parse(readFileSync('data/physical-odds.json'));
assert.equal(Object.keys(sets).length,36);
let count=0;
for(const set of Object.values(sets)){
 const seen=new Set();
 for(const group of Object.values(set.groups)){
  assert.equal(group.count,group.numbers.length);
  assert.ok(group.rate>0&&group.rate<=1&&group.packs>0);
  for(const n of group.numbers){
   assert.ok(!seen.has(n));seen.add(n);count++;
  }
 }
}
assert.equal(count,2036);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 for(const [width,theme] of [[1440,'light'],[390,'dark'],[320,'light'],[900,'dark']]){
  const page=await browser.newPage({viewport:{width,height:960},serviceWorkers:'block',colorScheme:theme});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);
  let requests=0;
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),path=url.pathname;
   if(path==='/data/physical-odds.json'&&++requests===1)return r.abort();
   if(path==='/data/tcg-sets.json')return r.fulfill({json:{sets:[{id:'sv03.5',localized:{fr:{name:'151'}}}]}});
   if(path.endsWith('/199/high.webp')&&process.env.PREVIEW)return r.fulfill({path:resolve(process.env.PREVIEW,'dragon.webp')});
   if(url.origin==='http://localhost'&&/^\/(index\.html|tcg-[\w-]+\.js|data\/physical-odds\.json|assets\/pokespheria-logo\.png)$/.test(path))return r.fulfill({path:resolve('.'+path)});
   return r.abort();
  });
  await page.goto('http://localhost/index.html');
  await page.evaluate(()=>{
   window.LivingDexTCGCatalog={...window.LivingDexTCGCatalog,sets:async()=>[{id:'sv03.5',localized:true,liveEligibility:'candidate'}],
    collectionStats:async()=>({obtained:0,total:207,missing:207,copies:0,sets:1}),
    cards:async()=>({cards:[{id:'sv03.5-199',localId:'199',name:'Dracaufeu-ex',image:'https://assets.tcgdex.net/fr/sv/sv03.5/199/high.webp'},{id:'sv03.5-001',localId:'001',name:'Bulbizarre'}],liveEligibility:'candidate'})};
  });
  await page.locator('#spheriaLanding button').filter({hasText:'Cartes Pokémon'}).click();
  for(const [i,name] of [[2,'live'],[0,'physical']]){
   const album=page.locator('[data-album='+name+']');
   await page.locator('.foil-choice').nth(i).click();
   await album.locator('.era-card').click();
   await album.locator('section.tcg-grid button').last().click();
   const ret=album.locator('.extension-back');
   assert.ok(await ret.evaluate(b=>b.getBoundingClientRect().left<=b.nextElementSibling.getBoundingClientRect().left+2&&b.getBoundingClientRect().bottom<=b.nextElementSibling.getBoundingClientRect().top));
   const tile=album.locator('.tcg-tile').first();
   if(process.env.PREVIEW&&name==='physical'){
    await tile.waitFor();
    await page.screenshot({path:resolve(process.env.PREVIEW,'back-'+width+'.png')});
   }
   await tile.click();
   const pos=await album.evaluate(e=>e.scrollTop);
   assert.ok(await album.locator('.card-popup').evaluate(d=>d.matches(':modal')));

   const detail=album.locator('.tcg-detail'),panel=detail.locator('.collector-odds'),n=panel.locator('[inputmode=numeric]'),result=panel.locator('output strong');
   if(i===2){
    assert.equal(requests,0);
    assert.ok(await detail.locator('label input[type=number]').first().isDisabled());
    assert.match(await panel.innerText(),/hypothétique/);
    const rate=panel.locator('[inputmode=decimal]');
    for(const bad of ['0','101','-1','abc','']){await rate.fill(bad);assert.equal(await result.count(),0)}
    await rate.fill('0,5');assert.match(await result.innerText(),/4,889/);
    await rate.fill('100');assert.match(await result.innerText(),/^100/);
    await rate.fill('0,5');assert.equal(requests,0);
   }else{
    await panel.getByText('Réessayer').click();
    await panel.locator('.collector-rate').waitFor();
    assert.match(await panel.innerText(),/0,4443/);
    assert.match(await panel.innerText(),/3,11/);
    assert.match(await panel.innerText(),/anglais/);
    await n.fill('0');assert.equal(await result.count(),0);
    await n.fill('1');assert.match(await result.innerText(),/0,4443/);
    await n.fill('100');assert.match(await result.innerText(),/35,9/);
   }
   assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.closest('dialog').scrollWidth<=innerWidth+1));
   if(process.env.PREVIEW){
    await detail.locator('img').evaluate(img=>img.decode());
    await detail.evaluate(e=>{document.activeElement?.blur();e.scrollTop=0});
    await page.screenshot({path:resolve(process.env.PREVIEW,'popup-'+name+width+'.png')});
    await page.evaluate(()=>document.activeElement?.blur());
    await detail.screenshot({path:resolve(process.env.PREVIEW,name+width+'.png')});
   }
   if(!i){
    await detail.getByText('Fermer la fiche').click();await album.locator('.tcg-tile').last().click();
    await panel.getByText(/Aucun taux fiable/).waitFor();
    assert.equal(await panel.locator('.collector-rate').count(),0);
    assert.equal(requests,2);
   }
   assert.equal(await page.evaluate(name=>localStorage.getItem('livingdex.tcg.'+name+'.v1'),name),null);
   await detail.evaluate(e=>{e.scrollTop=e.scrollHeight});
   assert.ok(await detail.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().bottom<=innerHeight));
   await page.mouse.click(5,300);
   assert.equal(await album.locator('.card-popup[open]').count(),0);
   assert.equal(await album.evaluate(e=>e.scrollTop),pos);
   await tile.click();
   await page.keyboard.press('Escape');
   await ret.click();
   await album.getByText('‹ Ères').waitFor();
   await album.locator('.collection-return').click();
  }
  assert.deepEqual(errors,[]);await page.close();console.log(width,theme,'OK');
 }
}finally{await browser.close()}
