import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 for(const [width,height,theme] of [[1440,920,'light'],[390,844,'dark'],[390,844,'light'],[1440,920,'dark'],[320,600,'light'],[844,390,'dark']]){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,serviceWorkers:'block'});
  page.setDefaultTimeout(4000);
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()),path=u.pathname;
   if(u.origin==='http://localhost'&&/^\/(index.html|tcg-[\w-]+\.js|assets\/pokespheria-logo.png|data\/physical-collection.json)$/.test(path))return r.fulfill({path:resolve('.'+path)});
   return r.abort();
  });
  await page.goto('http://localhost/index.html');
  const el=id=>page.locator('#'+id);
  await el('settingsHome').click();
  const shot=async id=>{
   await el(id).waitFor();
   assert.ok(await el(id).evaluate(x=>x.scrollWidth<=x.clientWidth+1&&x.getBoundingClientRect().right<=innerWidth+1));
   if(process.env.PREVIEW)await page.screenshot({path:id+'-'+width+'-'+theme+'.png'});
  };
  await shot('settingsCenter');
  for(const [id,dialog] of [['Cloud','cloudDialog'],['Theme','spheriaAppearance'],['Lang','languageDialog'],['Trainer','trainerDialog'],['Rules','rulesDialog']]){
   await el('prefs'+id).click();await shot(dialog);await page.keyboard.press('Escape');
   await el(dialog).waitFor({state:'hidden'});assert.ok(await el('settingsCenter').isVisible());
  }
  for(const [name,type] of Object.entries({dex:2,pocket:'tcg-pocket',games:'living-dex-physical',physical:'tcg-physical',live:'tcg-live'})){
   await el('prefsModule').selectOption(name);
   const download=page.waitForEvent('download');await el('prefsExport').click();
   const data=JSON.parse(readFileSync(await (await download).path()));
   assert.equal(data.module||data.format||data.version,type);
   const chooser=page.waitForEvent('filechooser');await el('prefsImport').click();
   const choice=await chooser;
   const prompt=page.waitForEvent('dialog').then(async d=>{const kind=d.type();await d.dismiss();return kind});
   await choice.setFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
   assert.equal(await prompt,'confirm',name);
   if(width===390&&theme==='dark'){
    const field=name==='dex'?'data':'collection';
    data[field]=({dex:{25:{obtained:true}},games:{'gb-1':{owned:true,quantity:2}},pocket:{'A1:1':2}})[name]||{[JSON.stringify(['fr','sv01','sv01-1'])]:2};
    const next=page.waitForEvent('filechooser');await el('prefsImport').click();
    const accept=async d=>d.accept();
    page.on('dialog',accept);
    await (await next).setFiles({name:'restore.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
    const key=({dex:'livingDex.v1',games:'livingDex.physical.v1',pocket:'livingDex.pocket.v1'})[name]||'livingdex.tcg.'+name+'.v1';
    await page.waitForFunction(k=>Object.keys(JSON.parse(localStorage.getItem(k)||'{}')).length>0,key);
    page.off('dialog',accept);
    const saved=page.waitForEvent('download');await el('prefsExport').click();
    assert.deepEqual(JSON.parse(readFileSync(await (await saved).path()))[field],data[field]);
   }
  }
  await el('prefsClose').click();
  await page.locator('#homeMenu summary').first().click();await el('settingsOpen').click();
  await el('settingsCenter').waitFor();
  assert.deepEqual(errors,[]);await page.close();console.log(width,theme,'OK');
 }
}finally{await browser.close()}
