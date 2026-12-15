import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync('data/pocket-odds.json'));
assert.equal(data.packs.length,58);
const keys=new Set();
for(const pack of data.packs)for(const [id,p] of Object.entries(pack.cards)){
 assert.ok(p>0&&p<=1);keys.add(pack.set+':'+id);
}
assert.equal(keys.size,4450);
const p=data.packs.find(row=>row.set==='A1'&&row.name==='Pikachu').cards[96];
assert.ok(Math.abs(p-.9995*(1-(1-833/250000)*(1-833/62500)))<1e-12);
const cards=[{number:96,name:'Pikachu-ex',rarity:'RR',packs:['Pikachu']},{number:284,name:'Dracaufeu-ex',rarity:'UR',packs:['Charizard','Mewtwo','Pikachu']},{number:283,name:'Mew',rarity:'IM',packs:[]}].map(row=>({...row,set:'A1'}));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 for(const [width,theme] of [[1440,'light'],[390,'dark'],[320,'light'],[800,'dark']]){
  const page=await browser.newPage({viewport:{width,height:width<800?940:990},colorScheme:theme,serviceWorkers:'block'});
  page.setDefaultTimeout(4500);
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  let attempts=0;
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),path=url.pathname;
   if(path==='/data/pocket-odds.json'&&++attempts===1)return r.abort();
   if(path.endsWith('/sets.json'))return r.fulfill({json:{A:[{code:'A1',name:{fr:'Puissance Génétique'},packs:['Pikachu','Charizard','Mewtwo'],count:286}]}});
   if(path.endsWith('/cards.fr.min.json'))return r.fulfill({json:cards});
   if(process.env.PREVIEW){
    const meta=path.match(/cards\/A1-(096|284)$/);
    if(meta)return r.fulfill({path:resolve(process.env.PREVIEW,meta[1]+'.json')});
    if(path.endsWith('/cards.extra.json'))return r.fulfill({path:resolve(process.env.PREVIEW,'extra.json')});
   }
   if(path.endsWith('/cards.extra.json'))return r.fulfill({json:[]});
   const image=path.match(/\/tcgp\/A1\/(096|284)(?:\.png|\/low\.webp)/);
   if(image&&process.env.PREVIEW)return r.fulfill({path:resolve(process.env.PREVIEW,image[1]+'.webp'),contentType:'image/webp'});
   if(url.origin==='http://localhost'&&/^\/(index\.html|tcg-[\w-]+\.js|data\/pocket-odds\.json|assets\/pokespheria-logo\.png)$/.test(path))return r.fulfill({path:resolve('.'+path)});
   return r.abort();
  });
  await page.goto('http://localhost/index.html#pocket');
  await page.locator('[data-pocket-series]').first().click();
  await page.locator('[data-pocket-set]').first().click();
  const open=async i=>page.locator('#pocketList').getByRole('button',{name:'Fiche',exact:true}).nth(i).click();
  const panel=page.locator('.pocket-odds'),n=panel.locator('input[type=number]'),pct=panel.locator('output strong');
  const back=()=>page.locator('.pocket-sheet>.sheet-back').first().click();
  const shot=async label=>{
   await panel.locator('output').waitFor();
   if(process.env.PREVIEW){
    await page.waitForFunction(()=>document.querySelector('.pocket-sheet>img')?.naturalWidth>0);await page.locator('.pocket-sheet>img').evaluate(img=>img.decode());
    await page.locator('.pocket-sheet>.generalCard').getByText(/PV/).first().waitFor();
    await page.locator('.pocket-sheet>h3').evaluate(h=>h.scrollIntoView({block:'start'}));
    await page.screenshot({path:resolve(process.env.PREVIEW,label+width+'.png')});
   }
   assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1));
  };
  await open(0);
  await panel.getByText('Réessayer').click();
  await shot('Pikachu');
  assert.match(await panel.locator('b').innerText(),/1,6607/);
  const expected=await page.evaluate(p=>pocketPercent(1-(1-p)**10),p);
  assert.equal(await pct.innerText(),expected);
  for(const x of ['','0','1.5','10001']){
   await n.fill(x);assert.equal(await n.getAttribute('aria-invalid'),'true');
  }
  await n.fill('1');assert.equal(await pct.innerText(),await panel.locator('b').innerText());
  await n.fill('10000');assert.match(await pct.innerText(),/^>/);
  await back();await open(1);await n.fill('100');await shot('Dracaufeu');
  assert.equal(await panel.locator(':checked').getAttribute('value'),'Charizard');
  const before=await pct.innerText();
  await panel.locator('input[value=Mewtwo]').check();
  assert.notEqual(await pct.innerText(),before);
  assert.ok((await panel.locator('a').getAttribute('href')).endsWith('/A1/mewtwo.json'));
  await page.evaluate(()=>{if(pocketChance(1,1)!==1||pocketChance(0,20)!==0)throw Error('Boundary probability')});
  await page.mouse.click(4,240);await open(2);await panel.getByText(/Aucun taux/).waitFor();
  assert.equal(await n.count(),0);assert.equal(attempts,2);
  assert.equal(await page.evaluate(()=>localStorage.getItem('livingDex.pocket.v1')),null);
  const qty=page.locator('.pocket-sheet .generalCard label input[type=number]');
  await qty.fill('4');await page.mouse.click(3,180);
  await open(2);assert.equal(await qty.inputValue(),'4');await back();
  assert.deepEqual(errors,[]);await page.close();console.log(width,theme,'OK');
 }
}finally{await browser.close()}
