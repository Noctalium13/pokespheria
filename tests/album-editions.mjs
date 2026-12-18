import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {albumIndex,albumRows} from '../tcg-game/album.mjs';
import {emptySave,STORAGE_KEY} from '../tcg-game/engine/collection-store.mjs';

const read=path=>JSON.parse(readFileSync('data/tcg-game/'+path+'.json','utf8'));
const model=id=>albumIndex(read('boosters/sets/'+id));
const index=model('base1');
const cards=read('catalog/sets/intl/base1').cards;
const save=emptySave();
for(const [ed,byId] of index.editions) for(const [id,keys] of byId) {
  const num=Number(id.split('-')[1]);
  if(num%(ed==='unlimited'?4:3)===0)continue;
  save.collection[[...keys][0]]={qty:num===4?2:num===5 && ed==='unlimited'?3:1,setId:'base1'};
}
const rows=mode=>albumRows(cards,index,mode,save.collection);
assert.equal(rows('complete').length,204);
assert.equal(rows('all').length,102);
assert.equal(rows('all')[0].duplicate,false);
assert.equal(rows('all')[0].copies,2);
assert.equal(rows('all')[4].copies,4);
const modern=model('sv01');
const modernRows=albumRows(read('catalog/sets/intl/sv01').cards,modern,'complete',{});
assert.equal(modernRows.length,444);
assert.ok(modernRows.some(r=>r.selected.endsWith('|reverse')));
const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
const base='http://127.0.0.1:8123/tcg-game/#/';
try {
for(const [width,height,colorScheme] of [[390,844,'dark'],[1440,940,'light'],[320,700,'light'],[1440,940,'dark'],[390,844,'light']]){
 const ctx=await browser.newContext({viewport:{width,height},colorScheme,reducedMotion:'reduce'});
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.setDefaultTimeout(9000);
 await page.addInitScript(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[STORAGE_KEY,save]);
 if(process.env.OFFLINE)await page.route('https://**',route=>route.abort());
 const snap=async name=>{
   if(!process.env.OFFLINE) await page.evaluate(async name=>{
     const images=Array.from(document.querySelectorAll(name==='detail'?'dialog img':'main img')).filter(i=>i.getBoundingClientRect().top<innerHeight);
     if(name==='packs')for(const el of document.querySelectorAll('.pk-art')){
       const i=new Image();
       i.src=el.style.backgroundImage.split('"')[1];
       images.push(i);
     }
     await Promise.race([Promise.allSettled(images.map(i=>i.decode())),new Promise(r=>setTimeout(r,5000))]);
   },name);
   await page.waitForTimeout(750);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
   await page.screenshot({path:'shots/'+width+'-'+colorScheme+'-'+name+'.png'});
 };
 const mode=value=>page.locator('[data-mode="'+value+'"]');
 const filter=page.getByLabel('Filtrer',{exact:true});
 await page.goto(base+'collection/base1');
 await mode('complete').waitFor();
 assert.equal(await mode('complete').locator('b').textContent(),'145 / 204');
 await snap('general');
 await filter.selectOption('dupes');
 assert.equal(await page.locator('.album-tile').count(),2);
 await mode('unlimited').click();
 assert.equal(await page.locator('.album-tile').count(),1);
 await filter.selectOption('all');
 await mode('1st-edition').click();
 assert.equal(await page.locator('.album-tile .card').first().locator('.qty').textContent(),'×1');
 await snap('first');
 await mode('complete').click();
 await snap('complete');
 await page.locator('[data-card="base1-4"]').first().click();
 await page.locator('.print-picker button').first().waitFor();
 assert.equal(await page.locator('.print-picker .not-owned').count(),1);
 await snap('detail');
 assert.ok(await page.locator('#cardDialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'dialog overflow '+width);
 await page.locator('.print-picker .not-owned').click();
 await page.locator('.print-picker .not-owned[aria-pressed=true]').waitFor();
 await page.locator('#cardDialog').getByText('Fermer',{exact:true}).click();
 await page.goto(base+'collection/sv01');
 await page.getByRole('heading',{name:/Écarlate|Scarlet/}).first().waitFor();
 await mode('complete').click();
 assert.equal(await mode('complete').locator('b').textContent(),'0 / 444');
 await page.goto(base+'set/base1');
 await page.locator('.edition-control button').first().click();
 assert.deepEqual(await page.locator('.pk-slot>.pk>.pack-edition').allTextContents(),Array(3).fill('1re édition'));
 await snap('packs');
 assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).collection,STORAGE_KEY),save.collection);
 assert.deepEqual(errors,[]);
 console.log('OK',width,colorScheme);
 await ctx.close();
}
// Simulate verified mappings without connecting to a private server.
const context=await browser.newContext();
const page=await context.newPage();
const origin='https://oracle.fixture.ts.net';
await page.addInitScript(url=>localStorage.setItem('pokespheria.regionalServer.v1',url),origin);
await page.route(origin+'/**',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="160"></svg>'}));
await page.route('**/boosters/pokepedia-visuals.json',r=>{
  const vis=read('boosters/pokepedia-visuals');
  vis.sets.base1.packs[0].byEdition={'1st-edition':'boosters/base1/first'};
  return r.fulfill({json:vis});
});
await page.route('**/catalog/sets/intl/base1.json',r=>{
  const cat=read('catalog/sets/intl/base1');
  cat.cards[0].variantImages={'holo~shadowless+1st-edition':{priv:'cards/base1/first'}};
  return r.fulfill({json:cat});
});
await page.goto(base+'set/base1');
const src=()=>page.locator('.pk-slot .pk-official').first().getAttribute('src');
assert.ok((await src()).endsWith('/base1/1.webp'));
await page.locator('.edition-control button').first().click();
assert.ok((await src()).endsWith('/base1/first.webp'));
await page.goto(base+'collection/base1');
await page.locator('[data-mode="1st-edition"]').click();
const first=page.locator('[data-card="base1-1"]');
assert.ok((await first.locator('img').getAttribute('src')).endsWith('/cards/base1/first.webp'));
await first.click();
assert.ok((await page.locator('.zoom-btn img').getAttribute('src')).endsWith('/cards/base1/first.webp'));
await context.close();
}finally{await browser.close()}
