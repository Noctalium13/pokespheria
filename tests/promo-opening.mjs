import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {packVariants} from '../tcg-game/engine/booster-engine.mjs';
const read=p=>JSON.parse(readFileSync('data/tcg-game/'+p+'.json'));
for(const set of read('pocket/index').sets.filter(s=>s.promo)){
  const def=read('pocket/sets/'+set.id);
  for(const edition of Object.values(def.editions))for(const variant of packVariants(edition))
    assert.equal(variant.slots.reduce((sum,s)=>sum+s.count,0),set.packSize);
}
const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
try {
for(const [width,height] of [[390,844],[1440,940]]){
 for(const [id,count] of [['P-A',1],['P-B',10],['P-C',1],['A1',1],['base1',1]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference',colorScheme:width===390?'dark':'light'});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https:/,r=>r.abort());
  const pocket=id!=='base1';
  await page.goto('http://127.0.0.1:8123/tcg-game/#/'+(pocket?'pocket/':'')+'set/'+id);
  const pack=page.locator('.pk-choice .pk[role=button], .pk-slot .pk[role=button]').first();
  await pack.waitFor();
  if(count>1)await page.getByRole('button',{name:String(count),exact:true}).click();
  await pack.click();
  const live=page.locator('.pk-live');
  await live.waitFor();
  const fan=page.locator('.op-cards .cback');
  const size=await fan.count();
  if(id.startsWith('P-'))assert.equal(size,1);
  else if(pocket)assert.ok([5,6].includes(size));
  else assert.equal(size,11);
  const angles=await fan.evaluateAll(els=>els.map(e=>parseFloat(e.style.getPropertyValue('--fan-angle'))));
  assert.equal(angles[0]+angles.at(-1),0);
  assert.ok(Math.max(...angles)<=20);
  await live.click();
  await page.locator('.rise .op-cards').waitFor();
  if(process.env.SHOTS && id==='P-A'){
   await page.waitForTimeout(590);
   await page.screenshot({path:'shots/promo-'+width+'.png'});
  }
  await page.locator('.rv-top').waitFor();
  assert.equal(await page.locator('.rv-meter').getAttribute('max'),String(size));
  if(size===1)assert.equal(await page.locator('.rv-pile .cback').count(),0);
  if(count>1){
   assert.equal(await page.locator('.rv-pack').innerText(),'1/10');
   await page.locator('.rv-top').click();
   await page.locator('.rv-face').waitFor();
   await page.locator('.rv-top').click();
   await page.locator('.rv-pack').filter({hasText:'2/10'}).waitFor();
   assert.equal(await page.locator('.rv-meter').getAttribute('max'),'1');
  }
  assert.deepEqual(errors,[]);
  console.log(width,id,count,size,'OK');
  await page.close();
 }
}
}finally{await browser.close()}
