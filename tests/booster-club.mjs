import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
const url='http://127.0.0.1:8123/tcg-game/';
try{
// Aucun accès au réseau privé en CI. Les vignettes de test ne sortent pas de ce profil.
{
 const ctx=await browser.newContext({viewport:{width:390,height:844}});
 const page=await ctx.newPage();
 const origin='https://oracle.fixture.ts.net';
 await page.addInitScript(base=>localStorage.setItem('pokespheria.regionalServer.v1',base),origin);
 await page.route(origin+'/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   if(path.endsWith('/mewtwo.webp'))await new Promise(r=>setTimeout(r,1900));
   if(path.endsWith('/pikachu.webp'))return route.abort();
   await route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="160" height="280"><rect width="160" height="280" fill="pink"/></svg>'});
 });
 const shown=async(selector,suffix)=>{
   await page.waitForFunction(([s,end])=>Array.from(document.querySelectorAll(s+' .pk-official')).some(img=>img.naturalWidth===160&&img.src.endsWith(end)),[selector,suffix],{timeout:10000});
 };
 await page.goto(url);
 assert.equal(await page.locator('#back').count(),0);
 await shown('.club-fan','/boosters/me06/1.webp');
 await page.goto(url+'#/set/base1');
 await shown('.pk-slot','/boosters/base1/1.webp');
 assert.deepEqual(await page.locator('.jcc-row strong').allTextContents(),['Dracaufeu','Florizarre','Tortank']);
 await page.getByRole('button',{name:'1re édition',exact:true}).click();
 await page.getByRole('button',{name:'10',exact:true}).click();
 await page.locator('.jcc-row .pk-choice:nth-child(2) [role=button]').click();
 await shown('.op-stage .pk-live','/boosters/base1/2.webp');
 assert.equal(await page.locator('.op-count').innerText(),'×10');
 // « Retour » sur la scène : retour au choix du booster et du nombre, rien n'est ouvert ni enregistré (19/12/2026).
 const opened=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1')||'{}').openings||[]);
 assert.equal((await opened()).length,0);
 await page.locator('.op-back').click();
 await page.locator('.op-ov').waitFor({state:'detached'});
 assert.equal((await opened()).length,0);
 assert.equal(await page.locator('.count-control .seg [aria-pressed=true]').innerText(),'10');
 await page.locator('.jcc-row .pk-choice:nth-child(2) [role=button]').click();
 await page.locator('.op-stage .pk-live').click();
 await page.locator('.rv-top').waitFor();
 const ops=await opened();
 assert.equal(ops.length,10);
 assert.ok(ops.every(o=>o.edition==='1st-edition'));
 await page.goto(url+'index.html#/pocket');
 await shown('.club-fan','/pocket-boosters/A1/charizard.webp');
 await shown('.club-fan','/pocket-boosters/A1/mewtwo.webp');
 await page.goto(url+'#/pocket/set/A1');
 await shown('.pk-choice','/pocket-boosters/A1/charizard.webp');
 await page.locator('.pk[data-set="A1/pikachu"] .pk-recon').first().waitFor({state:'attached'});
 await page.waitForFunction(()=>!document.querySelector('.pk[data-set="A1/pikachu"] .pk-official'));
 await page.getByRole('button',{name:'10',exact:true}).click();
 await page.locator('.pk[data-set="A1/charizard"][role=button]').click();
 await shown('.op-stage .pk-live','/pocket-boosters/A1/charizard.webp');
 assert.equal(await page.locator('.op-ov .op-skip').count(),0);
 await page.locator('.op-stage .pk-live').click();
 await page.locator('.real-back .rv-top').waitFor();
 console.log('Oracle simulé OK • JCC, Pocket, lenteur, image absente, ouverture et dos');
 await ctx.close();
}
for(const [width,height,colorScheme] of [[390,844,'dark'],[1440,940,'light'],[390,844,'light'],[1440,940,'dark'],[320,660,'light'],[844,390,'dark']]){
 const record=width===390&&colorScheme==='dark';
 const context=await browser.newContext({viewport:{width,height},colorScheme, ...(record?{recordVideo:{dir:'shots',size:{width,height}}}:{})});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.setDefaultTimeout(11000);
 const loc=s=>page.locator(s).first();
 const click=s=>loc(s).click();
 const snap=async name=>{
   await page.waitForTimeout(600);
   await page.screenshot({path:'shots/'+width+'-'+colorScheme+'-'+name+'.png'});
   const over=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   console.log(width,colorScheme,name,over);
   assert.ok(over<=1);
 };
 try{
 await page.goto(url);
 await loc('.club-set').waitFor();
 await page.waitForLoadState('load');
 const checkSky=async()=>assert.equal(await loc('nav.tabs a[aria-current=page]').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(118, 214, 255)');
 await snap('jcc');await checkSky();
 for(const [id,n] of [['base1',3],['me06',4],['sv03.5',1]]){
  await page.goto(url+'#/set/'+id);
  await page.waitForSelector('.pk[data-set="'+id+'"][role=button]');
  const fronts=page.locator('.pk-slot>.pk[role=button]');
  assert.equal(await fronts.count(),n);
  if(id==='base1'){
    await page.getByRole('button',{name:'36 (boîte)',exact:true}).click();
    assert.equal(await page.locator('.pk-back').count(),15);
    await page.getByRole('button',{name:'1',exact:true}).click();
  }
  await page.mouse.move(1,1);
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.waitForTimeout(800);
  await snap(id);
  const rows=await page.locator('.pk-slot').evaluateAll(els=>new Set(els.map(e=>Math.round(e.getBoundingClientRect().top))).size);
  assert.equal(rows,width<=720&&n===4?2:1);
 }
 await click('[data-game=pocket]');
 await loc('html.game-pocket .club-set').waitFor();
 await page.waitForFunction(()=>document.querySelector('.club-set')?.href.includes('pocket'));
 await snap('pocket');await checkSky();
 await page.goto(url+'#/pocket/set/A1');
 await loc('.pk-choice .pk[role=button]').waitFor();
 await page.getByRole('button',{name:'10',exact:true}).click();
 await page.evaluate(()=>window.scrollTo(0,0));await snap('packs');
 const pack=loc('.pk-choice .pk[role=button]');
 // « Passer » de la révélation : seulement après une ouverture sans nouvelle carte (état simulé).
 await page.evaluate(()=>localStorage.setItem('pokespheria.tcgGame.revealSkip.v1',JSON.stringify({jcc:{1:true,10:true,36:true},pocket:{1:true,10:true}})));
 await pack.click();
 await loc('.op-ov.in').waitFor();
 await snap('open');
 const box=await loc('.pk-live').boundingBox();
 assert.ok(box.y>=0&&box.y+box.height<=height);
 await click('.pk-live');
 await loc('.rv-top').waitFor();
 await snap('back');
 assert.equal(await loc('.rv-pack').innerText(),'1/10');
 assert.ok(await loc('.rv-top').evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));
 await click('.rv-top');await loc('.rv-face').waitFor();await snap('card');
 assert.ok(await loc('.rv-top').evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('nav.tabs').getBoundingClientRect().top));
 await click('.rv-top');await loc('.rv-mini .card').waitFor();await snap('stash');
 await click('.rv-skip');await loc('.dock').waitFor();await snap('results');
 if(record){
   await loc('.place-bar').waitFor({timeout:20000});
   await page.waitForTimeout(2000);await snap('album');
 }
 const counts=()=>page.evaluate(()=>['pokespheria.tcgGame.v1','pokespheria.tcgGame.pocket.v1'].map(k=>JSON.parse(localStorage.getItem(k))?.stats.packs||0));
 assert.deepEqual(await counts(),[0,10]);
 await page.goto(url+'#/collection');await loc('main h2').waitFor();await snap('collection');
 await page.goto(url+'#/eras');await loc('.tile-era').waitFor();await page.waitForTimeout(1200);await snap('eras');
 if(width===320 || width===1440){
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(url+'#/set/base1');
  await click('.pk-slot .pk[role=button]');
  await loc('.rv-top').waitFor();
  assert.equal(await page.locator('.op-ov').count(),0);
  await click('.rv-top');await loc('.rv-face').waitFor();
  await click('.rv-head button');await loc('.dock').waitFor();
  await page.reload();await page.goto(url);await loc('.club-set').waitFor();
  assert.deepEqual(await counts(),[1,10]);
  assert.match(await loc('.club-copy').innerText(),/Reprendre/);
 }
 assert.deepEqual(errors,[]);
 }catch(e){console.error(page.url(),(await page.locator('body').innerText()).slice(0,400));await page.screenshot({path:'shots/error.png'});throw e}
 finally{await context.close()}
}
}finally{await browser.close()}
