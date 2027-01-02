import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {albumIndex} from '../tcg-game/album.mjs';
import {applyOpening,emptySave,STORAGE_KEY,POCKET_STORAGE_KEY} from '../tcg-game/engine/collection-store.mjs';
const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
try {
 for(const [width,height] of [[390,844],[1440,940],[320,640]]){
  const page=await browser.newPage({viewport:{width,height},colorScheme:width===390?'dark':'light',hasTouch:width<500,reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await page.route(/^https:/,r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="630" height="880"><rect width="630" height="880" fill="#ecaf4e"/><rect x="28" y="28" width="574" height="824" rx="26" fill="#264268"/><circle cx="315" cy="370" r="220" fill="#50b5ba"/><path d="M75 635L340 187L550 635Z" fill="#eee7cc"/></svg>'}));
  for(const [game,id,setId,key] of [['jcc','basep-1','base2',STORAGE_KEY],['pocket','P-A-001','A1',POCKET_STORAGE_KEY]]){
    const base='http://127.0.0.1:8123/tcg-game/#/'+(game==='pocket'?'pocket/':'')+'puzzles';
    const shot=async label=>{if(process.env.SHOTS&&game==='pocket')await page.screenshot({path:process.env.SHOTS+'/'+width+label+'.png'})};
    await page.goto('about:blank');await page.goto(base);
    await page.locator('.pz-entry').first().waitFor();
    assert.equal(await page.locator('.pz-entry').count(),game==='jcc'?54:93);
    await page.locator('.pz-entry').first().click();
    await page.getByText('Réunis toutes',{exact:false}).waitFor();
    const save=emptySave(game);
    const def=JSON.parse(readFileSync('data/tcg-game/'+(game==='pocket'?'pocket':'boosters')+'/sets/'+setId+'.json'));
    applyOpening(save,{opId:'fixture',setId,openedAt:new Date().toISOString(),mode:'authentic',cards:[...albumIndex(def).all.values()].map(v=>({key:[...v][0]}))});
    const seed=async s=>{await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,s]);await page.reload()};
    const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    await seed(save);
    await page.locator('.pz-box canvas').waitFor();
    const place=async()=>{
      const piece=page.locator('.pz-tray button').first();
      const i=Number((await piece.getAttribute('aria-label')).split(' ')[1])-1;
      const rect=await page.locator('.pz-box canvas').boundingBox();
      const pos=[rect.x+rect.width*(i%5+.5)/5,rect.y+rect.height*(Math.floor(i/5)+.5)/10];
      if(width<500){await piece.tap();await page.touchscreen.tap(...pos)}
      else{const b=await piece.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(...pos);await page.mouse.up()}
    };
    await place();
    await page.reload();
    await page.getByText('1 / 50',{exact:true}).waitFor();
    await shot('board');
    for(let n=1;n<=2;n++){
      if(n===1 && width===390 && game==='pocket'){
        for(let i=1;i<50;i++)await place();
      }else{
      const s=await read();
      s.puzzles={[id]:{round:n,placed:Array.from({length:49},(_,i)=>i),shuffle:.4,loose:{},ms:4000}};
      await seed(s);await page.locator('.pz-tray button').first().waitFor();
      await place();}
      await page.locator('.pz-win').waitFor();
      const after=await read();
      assert.equal(after.collection[id+'|normal'].qty,n);
      assert.equal(after.stats.packs,1);
      await page.getByText('Rejouer · +1 carte').click();
    }
    await page.goto(base);await page.locator('.pz-entry').first().waitFor();await shot('list');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(game==='pocket' && width===390){
      const large=emptySave(game);
      const full=JSON.parse(readFileSync('data/tcg-game/pocket/sets/B4b.json'));
      applyOpening(large,{opId:'large',setId:'B4b',mode:'authentic',openedAt:new Date().toISOString(),
        cards:[...albumIndex(full).all.values()].map(v=>({key:[...v][0]}))});
      await page.evaluate(()=>localStorage.setItem('pokespheria.regionalServer.v1','https://fixture.private.ts.net'));
      await seed(large);
      await page.locator('[href="#/pocket/puzzles/P-B-103"]').click();
      await page.getByText('0 / 1000',{exact:true}).waitFor();
      await page.getByText('+',{exact:true}).click();
      await page.getByText('Modèle',{exact:true}).click();
      await page.getByText('Retour',{exact:true}).click();
      large.puzzles={'P-B-103':{round:1,placed:Array.from({length:999},(_,i)=>i),shuffle:.4,loose:{},ms:60000}};
      await seed(large);
      await page.locator('.pz-tray button').first().tap();
      const r=await page.locator('.pz-box canvas').boundingBox();
      await page.touchscreen.tap(r.x+r.width*.98,r.y+r.height*.9875);
      await page.locator('.pz-win').waitFor();
      assert.equal((await read()).collection['P-B-103|normal'].qty,1);
    }
    console.log(game,width,'OK');
  }
  assert.deepEqual(errors,[]);await page.close();
 }
}finally{await browser.close()}
