import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mysteries,mission} from '../tcg-game/mysteries.mjs';
const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
try {
 for(const [width,height] of [[390,844],[1440,940],[320,640]]){
  const page=await browser.newPage({viewport:{width,height},colorScheme:width===390?'dark':'light',hasTouch:width<500,reducedMotion:'reduce'});
  page.setDefaultTimeout(3600);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await page.route(/^https:/,r=>r.abort());
  const shot=async label=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+width+label+'.png'})};
  const hit=async l=>width<500?l.tap():l.click();
  const base='http://127.0.0.1:8123/tcg-game/#/';
  for(const game of ['pocket','jcc']){
    const url=base+(game==='pocket'?'pocket/':'');
    await page.goto(url+'mysteries');
    await page.waitForSelector('.my-tile');
    await shot(game);
    for(const [id] of mysteries[game]){
      const m=mission(game,id);
      await page.goto(url+'mysteries/'+id);
      await page.waitForSelector('.my-stage');
      await shot(id);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await hit(page.locator('.my-help button'));await hit(page.locator('.my-help button'));
      for(const [i,n] of m.steps.entries()){
        if(['light','glyph'].includes(m.type)){
          await page.locator('.my-controls input').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'))},(n-1)*35);
          await hit(page.locator('.hot'));
        }else{
          const buttons=page.locator('.my-controls button');
          if(!i && m.type==='coin')await hit(buttons.first());
          await hit(buttons.nth(n+Number(['pulse','wave'].includes(m.type))));
        }
        if(!i){await page.reload();await page.waitForSelector('.my-lit')}
      }
      await hit(page.locator('.my-back'));
      await page.waitForSelector('.my-face');
      await hit(page.locator('.my-controls a'));
      await page.waitForSelector('[data-card="'+id+'"] .qty');
      console.log(width,id,'OK');
      await page.goto(url+'mysteries');
      await page.waitForSelector('.my-tile');
    }
    await page.goto(url+'collection');
    await page.waitForSelector('.tile');
    const save=await page.evaluate(game=>JSON.parse(localStorage.getItem('pokespheria.tcgGame.'+(game==='jcc'?'':'pocket.')+'v1')),game);
    assert.equal(save.stats.packs,0);assert.equal(save.stats.cards,3);
  }
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close()}
