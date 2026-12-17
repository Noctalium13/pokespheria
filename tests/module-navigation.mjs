import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 for(const [width,height,theme] of [[390,844,'dark'],[1440,920,'light'],[390,844,'light'],[1440,920,'dark'],[320,600,'light'],[844,390,'dark']]){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,serviceWorkers:'block'});
  page.setDefaultTimeout(4500);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),path=url.pathname;
   if(url.href==='http://localhost/')return r.fulfill({path:resolve('index.html')});
   if(url.href==='http://localhost/tcg-game/')return r.fulfill({path:resolve('tcg-game/index.html')});
   if(url.origin==='http://localhost'&&/^\/(index.html|data\/species-names.json|tcg-[\w-]+.js|(?:assets|tcg-game|data\/tcg-game)\/[\w./-]+)$/.test(path)&&!path.includes('..'))return r.fulfill({path:resolve('.'+path)}).catch(()=>r.abort());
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
     const bar=document.querySelector('#settingsOpen').closest('.app-bar').getBoundingClientRect();
     const root=document.querySelector('#settingsOpen').closest('.app-bar');
     const aligned=[root.querySelector('h1,h2'),root.querySelector('.theme-switch'),root.querySelector('#cloudStatus')].filter(Boolean).every(el=>{
      const r=el.getBoundingClientRect();
      return r.top>=bar.top-1&&r.bottom<=bar.bottom+1&&r.right<=bar.right+1&&(el.matches('button')||el.scrollHeight<=el.clientHeight+1);
     });
     const top=rect('#moduleBrand'),menu=rect('#settingsOpen'),bottom=rect('#explorerBottomNav');
     return [bar.top,aligned&&bar.height<=72&&menu.top>=0&&top.height>0&&top.left>=menu.right&&top.top<menu.bottom&&top.bottom<=bar.bottom+1&&menu.bottom<=bar.bottom+1,bottom.bottom===innerHeight,document.documentElement.scrollWidth<=innerWidth+1,document.querySelectorAll('#explorerBottomNav [aria-current]').length];
    },y);
    assert.deepEqual(state,[0,true,true,true,1],route+' '+width+' '+JSON.stringify(state));
   }
  };
  await check('cartes');
  for(const path of ['tcg-physical','tcg-live','pocket','cartes']){
   await page.evaluate(path=>{location.hash=path},path);
   await page.waitForFunction(path=>document.querySelector('#settingsOpen').closest('section')?.id===(path==='pocket'?'pocketDialog':path),path);
   await check(path);
   await click('#settingsOpen');
   assert.equal(await page.locator('#prefsModule').inputValue(),({'tcg-live':'live','tcg-physical':'physical',pocket:'pocket'})[path]||'dex');
   await click('#prefsClose');
  }
  assert.equal(await page.locator('dialog.tcg-view,.album-close').count(),0);
  for(const [target,route] of [['itemsOpen','objets'],['physicalOpen','physical'],['exploreOpen','lieux'],['home',''],['dex','dex']]){
   await click(dock+'[data-target='+target+']');await check(route);
   if(!route){
    await page.locator('.spheria-official-logo').evaluate(img=>img.decode());
    assert.equal(await page.locator('.dash-card svg').count(),4);
    assert.equal(await page.locator('#homeMenu summary').count(),0);
   }
   await shot(route||'home');
  }
  await click('#settingsOpen');await page.locator('#settingsCenter').waitFor();await shot('settings');await click('#prefsClose');await click(dock+'[data-target=cardsOpen]');await check('cartes');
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
  await click(dock+'[data-target=home]');await check('');
  await page.getByRole('link',{name:/Booster Club/}).click();
  await page.waitForURL('http://localhost/tcg-game/');
  await page.locator('#view a').first().waitFor();
  assert.equal(await page.locator('#back').count(),0);await click('#home');await page.waitForSelector('#spheriaLanding a');
  await click(dock+'[data-target=virtual]');await page.waitForURL('http://localhost/tcg-game/');
  assert.deepEqual(errors,[]);await page.close();console.log(width,theme,'OK');
 }
}finally{await browser.close()}
