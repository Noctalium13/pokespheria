import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {albumIndex} from '../tcg-game/album.mjs';
import {emptySave,STORAGE_KEY} from '../tcg-game/engine/collection-store.mjs';

const read = p => JSON.parse(readFileSync('data/tcg-game/boosters/'+p+'.json'));
const {images} = read('edition-scans');
const first = 'base1-9|holo~shadowless+1st-edition', unlimited = 'base1-9|holo~unlimited';
const paths = new Set();
for (const [k,v] of Object.entries(images)) {
  const id = k.split('-')[0];
  assert.ok(albumIndex(read('sets/'+id)).owners.has(k), k);
  assert.match(v.sha256,/^[a-f0-9]{64}$/);
  assert.ok(v.priv.endsWith(v.sha256.slice(0,12)));
  if (v.inset) {
    assert.equal(v.inset.length,4);
    assert.ok(v.inset.every(n=>Number.isFinite(n) && n>=0 && n<30));
    if (v.legacy) assert.notEqual(v.legacy.priv,v.priv);
  }
  assert.ok(!paths.has(v.priv));
  paths.add(v.priv);
}
const browser = await chromium.launch(process.env.CHROME ? {executablePath:process.env.CHROME} : {});
const origin='https://oracle.fixture.ts.net', base='http://127.0.0.1:8123/tcg-game/#/';
const url = (k,crop) => origin+'/images/tcg/'+(images[k].inset && !crop ? images[k].legacy : images[k]).priv+'.webp';
try {
for (const [width,height,colorScheme] of [[1440,940,'light'],[390,844,'dark']]) {
  const ctx=await browser.newContext({viewport:{width,height},colorScheme});
  const page=await ctx.newPage(), errors=[];
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  const save=emptySave();
  save.collection[first]={qty:1,setId:'base1'};
  await page.addInitScript(([origin,key,save])=>{
    localStorage.setItem('pokespheria.regionalServer.v1',origin);
    localStorage.setItem(key,JSON.stringify(save));
  },[origin,STORAGE_KEY,save]);
  let offline=false;
  await page.route(/^https:/,r=>{
    const src=r.request().url();
    if (!src.startsWith(origin+'/') || offline) return r.abort();
    return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="140"/>'});
  });
  const def=read('sets/base1');
  for(const slot of def.editions['1st-edition'].slots)
    for(const outcome of slot.outcomes) outcome.pool=[first];
  await page.route('**/boosters/sets/base1.json',r=>r.fulfill({json:def}));
  const check=async (selector,key)=>{
    const img=page.locator(selector).first();
    await img.waitFor();
    const crop=await img.evaluate(()=>CSS.supports('object-view-box','inset(5%)'));
    assert.equal(await img.getAttribute('src'),url(key,crop));
    assert.equal(await img.evaluate(i=>i.style.getPropertyValue('object-view-box')!==''),Boolean(crop && images[key].inset));
    await img.evaluate(i=>i.decode());
  };
  await page.goto(base+'collection/base1');
  await page.locator('[data-mode="1st-edition"]').click();
  const tile='[data-card="base1-9"]';
  await check(tile+' img',first);
  await page.locator(tile).click();
  await check('.zoom-btn img',first);
  await page.locator('.print-picker small').filter({hasText:'Scan vérifié'}).waitFor();
  assert.ok(await page.locator('#cardDialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await page.locator('.zoom-btn').click();
  await check('.zoom-img',first);
  await page.keyboard.press('Escape');
  await page.locator('.print-picker .not-owned').click();
  await check('.zoom-btn img',unlimited);
  offline=true;
  await page.locator('.print-picker button').first().click();
  await page.getByText(/Visuel générique/).waitFor();
  await page.getByText('Fermer',{exact:true}).click();
  offline=false;
  await page.goto(base+'set/base1');
  await page.getByRole('button',{name:'1re édition',exact:true}).click();
  await page.getByRole('button',{name:'10',exact:true}).click();
  // « Passer » de la révélation n'apparaît qu'après une ouverture sans nouvelle carte : état simulé (19/12/2026).
  await page.evaluate(()=>localStorage.setItem('pokespheria.tcgGame.revealSkip.v1',JSON.stringify({jcc:{1:true,10:true,36:true},pocket:{1:true,10:true}})));
  await page.locator('.jcc-row .pk-choice [role=button]').first().click();
  await page.locator('.op-ov.in .pk-live').waitFor();
  assert.equal(await page.locator('.op-ov .op-skip').count(),0);
  await page.locator('.pk-live').click();
  await page.locator('.rv-top').click();
  await check('.rv-face img',first);
  await page.locator('.rv-skip').click();
  await page.locator('.dock').waitFor();
  await check('.cards .card img',first);
  assert.deepEqual(errors,[]);
  console.log(width,'album, détail, zoom, repli, révélation, bilan OK');
  await ctx.close();
}
}finally{await browser.close()}
