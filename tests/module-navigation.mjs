import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 for(const [width,height,theme] of [[390,844,'dark'],[1440,920,'light'],[320,600,'light'],[844,390,'dark']]){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,serviceWorkers:'block'});
  page.setDefaultTimeout(4500);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),path=url.pathname;
   if(url.origin==='http://localhost'&&/^\/(index.html|tcg-[\w-]+.js|assets\/[\w./-]+)$/.test(path)&&!path.includes('..'))return r.fulfill({path:resolve('.'+path)}).catch(()=>r.abort());
   return r.abort();
  });
  const click=selector=>page.locator(selector).click();
  const shot=async label=>{if(process.env.PREVIEW)await page.screenshot({path:label+'-'+width+'-'+theme+'.png'})};
  await page.goto('http://localhost/index.html#cartes');
  assert.equal(await page.locator('#editor #save').count(),0);
  const dock='#explorerBottomNav ';
  const check=async route=>{
   await page.waitForFunction(route=>location.hash===(route?'#'+route:''),route);
   for(const y of [10000,0]){
    const state=await page.evaluate(y=>{
     window.scrollTo(0,y);
     const rect=s=>document.querySelector(s).getBoundingClientRect();
     const top=rect('#moduleBrand'),menu=rect('#homeMenu summary'),bottom=rect('#explorerBottomNav');
     return [top.top,menu.top>=top.bottom-1&&menu.bottom<=bottom.top,bottom.bottom===innerHeight,document.documentElement.scrollWidth<=innerWidth+1,document.querySelectorAll('#explorerBottomNav [aria-current]').length];
    },y);
    assert.deepEqual(state,[0,true,true,true,1],route+' '+width+' '+JSON.stringify(state));
   }
  };
  await check('cartes');
  assert.equal(await page.locator('dialog.tcg-view,.album-close').count(),0);
  for(const [target,route] of [['itemsOpen','objets'],['physicalOpen','physical'],['exploreOpen','lieux'],['home',''],['dex','dex']]){
   await click(dock+'[data-target='+target+']');await check(route);
   await shot(route||'home');
  }
  await click('#homeMenu summary');await shot('menu');await click('#cardsOpen');await check('cartes');
  await click(dock+'[data-target=dex]');await check('dex');
  const open=()=>page.evaluate(()=>edit(1));
  const outside=()=>page.mouse.click(3,180);
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('livingDex.v1')||'{}')[1]);
  await open();await outside();assert.equal(await stored(),undefined);
  await open();await click('#personalTab');await page.locator('#level').fill('101');
  await outside();assert.ok(await page.locator('#editor').isVisible());
  await page.locator('#level').fill('42');await shot('fiche');await outside();
  assert.ok(await page.locator('#editor').isHidden());assert.equal((await stored()).level,'42');
  await open();await click('#personalTab');await page.locator('#level').fill('55');
  await page.evaluate(()=>{window.originalSet=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('quota')}});
  await outside();assert.ok(await page.locator('#editor').isVisible());assert.equal((await stored()).level,'42');
  await page.evaluate(()=>{Storage.prototype.setItem=window.originalSet});
  await click('#close');assert.equal((await stored()).level,'55');
  await click(dock+'[data-target=cardsOpen]');await check('cartes');
  await page.goBack();await check('dex');
  assert.deepEqual(errors,[]);await page.close();console.log(width,theme,'OK');
 }
}finally{await browser.close()}
