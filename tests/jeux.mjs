import {chromium} from 'playwright';
import fs from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const data=JSON.parse(fs.readFileSync('data/physical-collection.json'));
const boxes=JSON.parse(fs.readFileSync('index.html','utf8').split('const frenchExplorerBoxes=')[1].split(';')[0]);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 for(const [w,h,theme] of [[390,844,'dark'],[1440,940,'light'],[390,844,'light'],[1440,940,'dark'],[320,600,'dark'],[820,900,'light']]){
 const page=await browser.newPage({viewport:{width:w,height:h},colorScheme:theme,serviceWorkers:'block'});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 page.setDefaultTimeout(4500);
 await page.route('**/*',r=>{
 const u=new URL(r.request().url()),path=u.pathname;
 if(u.hostname==='localhost'&&/^\/(index.html|tcg-[\w-]+.js|data\/physical-collection.json|assets\/[\w./-]+)$/.test(path)&&!path.includes('..'))return r.fulfill({path:resolve('.'+path)}).catch(()=>r.abort());
 const game=Object.keys(boxes).find(g=>boxes[g]===u.href);
 if(game&&process.env.ART&&fs.existsSync(resolve(process.env.ART,game+'.png')))return r.fulfill({path:resolve(process.env.ART,game+'.png')});
 return r.abort();
 });
 const list=page.locator('#physicalList article'),card=list.first();
 const view=async name=>{
 if(process.env.PREVIEW){await page.waitForTimeout(300);await page.screenshot({path:name+'-'+(w===390?'Mobile':w===1440?'PC':w)+'-'+(theme==='dark'?'Sombre':'Clair')+'.png'})}
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+w);
 };
 await page.goto('http://localhost/index.html#physical');await card.waitFor();
 assert.equal(await list.count(),data.games.length);
 await view('JeuxVideo');
 await card.locator('[data-field=owned]').check();
 assert.ok(await card.locator('details').evaluate(d=>d.open));
 await card.locator('[data-field=box]').check();
 await card.locator('[data-field=manual]').check();
 assert.equal(await card.locator('.arc-status').innerText(),'Complet');
 await card.locator('[data-field=quantity]').fill('2');
 await card.locator('[data-field=quantity]').press('Tab');
 await page.click('#arcBackup summary');
 const file=page.waitForEvent('download');await page.click('#physicalExport');
 const backup=JSON.parse(fs.readFileSync(await (await file).path()));
 assert.equal(backup.collection[data.games[0].id].quantity,2);
 await card.locator('[data-field=owned]').uncheck();
 page.once('dialog',d=>d.accept());
 await page.setInputFiles('#physicalFile',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await page.waitForFunction(()=>document.querySelector('#physicalList [data-field=owned]').checked);
 await page.reload();await card.waitFor();
 assert.ok(await card.locator('[data-field=owned]').isChecked());
 await page.fill('#physicalSearch','Rouge');assert.ok(await list.count()<data.games.length);
 await page.fill('#physicalSearch','');
 await page.click('#physicalConsoles');assert.equal(await list.count(),data.consoles.length);
 await view('Consoles');
 await card.locator('[data-field=owned]').check();
 await card.locator('[data-field=condition]').selectOption('good');
 for(const field of ['box','manual','accessories'])await card.locator('[data-field='+field+']').check();
 assert.equal(await card.locator('.arc-status').innerText(),'Complet');
 assert.equal(await card.locator('[data-field=condition]').inputValue(),'good');
 await card.locator('[data-field=owned]').uncheck();
 if(w<=900)await page.selectOption('#physicalRegion','JPN');
 else await page.getByRole('button',{name:'Japon',exact:true}).click();
 assert.ok(await list.count()>0&&await list.count()<data.consoles.length);
 await page.click('#arcFilters summary');await page.locator('#physicalFilterButtons button').nth(1).click();
 assert.equal(await list.count(),0);
 await page.click('#physicalStats summary');assert.ok(await page.locator('#physicalStatsContent progress').count());
 assert.deepEqual(errors,[]);console.log(w,theme,'OK');await page.close();
 }
}finally{await browser.close()}
