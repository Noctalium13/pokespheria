import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
const origin='https://oracle.fixture.ts.net';
try{
for(const [width,height,colorScheme] of [[1440,940,'light'],[390,844,'dark']]){
const page=await browser.newPage({viewport:{width,height},colorScheme,serviceWorkers:'block'});
page.setDefaultTimeout(7500);
page.on('pageerror',e=>console.log(e.message.slice(0,100)));
await page.addInitScript(o=>localStorage.setItem('pokespheria.regionalServer.v1',o),origin);
await page.route(/^https:/,r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="825"/>'}));
await page.route(/\/data\/tcg-(multilingual-image-overlay|enrichment-consolidated|private-image-overlay|french-image-candidates|french-image-overlay|reprint-origin)\.json/,r=>r.fulfill({json:{sets:{},languages:{},images:{sets:{}}}}));
await page.goto('http://127.0.0.1:8144/#tcg-physical');
const root=page.locator('#tcg-physical');
await root.waitFor({state:'attached'});

await root.getByText('Wizards Era',{exact:true}).click();
await root.locator('button').getByText('Set de Base',{exact:true}).first().click();
const scan=root.locator('.tcg-scan-bar');
const pick=(parent,v)=>parent.locator('[data-print="'+v+'"]').click();
const tile=root.locator('.tcg-tile').filter({hasText:'Magnéton'});
const {images,physicalOnly}=JSON.parse(readFileSync('data/tcg-game/boosters/edition-scans.json'));
const crop=await page.evaluate(()=>CSS.supports('object-view-box','inset(5%)'));
const expected=key=>{
 const v=images['base1-9|holo~'+key];
 return origin+'/images/tcg/'+(v.inset&&!crop?v.legacy:v).priv+'.webp';
};
const first=expected('shadowless+1st-edition'),second=expected('unlimited');
await pick(scan,'first');
const check=async (img,src)=>{
 await img.waitFor();
 await img.scrollIntoViewIfNeeded();
 await page.waitForFunction(url=>Array.from(document.images).some(i=>i.src===url && i.complete && i.naturalWidth>0),src);
 await img.evaluate(i=>i.decode());
 assert.equal(await img.getAttribute('src'),src);
};
await check(tile.locator('img'),first);
if(crop)await check(root.locator('.tcg-tile').filter({hasText:'Dracaufeu'}).locator('img'),origin+'/images/tcg/'+images['base1-4|holo~shadowless+1st-edition'].priv+'.webp');
const pika=physicalOnly['base1-58|normal~yellow-cheek+1st-edition'];
assert.equal(pika.language,'fr');
assert.ok(!images['base1-58|normal~shadowless-red-cheek+1st-edition']);
const pikaImg=root.locator('.tcg-tile').filter({hasText:'Pikachu'}).locator('img');
await pikaImg.scrollIntoViewIfNeeded();
await check(pikaImg,origin+'/images/tcg/'+pika.priv+'.webp');
assert.equal(await root.locator('.tcg-tile').count(),102);
await tile.click();
const sheet=page.locator('.tcg-detail:visible');
await check(sheet.locator('.tcg-print-frame img'),first);
const quantity=sheet.locator('input[type=number]').first();
await quantity.fill('2');
await pick(sheet,'unlimited');
await check(sheet.locator('.tcg-print-frame img'),second);
assert.equal(await quantity.inputValue(),'2');
await pick(sheet,'first');
await check(sheet.locator('.tcg-print-frame img'),first);
assert.ok(await sheet.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
await sheet.locator('.tcg-print-frame img').click();
await check(page.locator('.tcg-zoom img'),first);
await page.locator('.tcg-zoom img').click();
await page.getByRole('button',{name:'Fermer la fiche'}).click();
assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('livingdex.tcg.physical.v1'))[JSON.stringify(['fr','base1','base1-9'])]),2);
await page.route(origin+'/images/tcg/editions/**',r=>r.abort());
await pick(scan,'unlimited');
await tile.getByText(/Visuel générique/).waitFor();
await pick(scan,'catalog');
assert.ok(!(await tile.locator('img').getAttribute('src')).includes('/editions/'));
console.log(width,'OK');
await page.close();
}
}finally{await browser.close()}