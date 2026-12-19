import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const browser=await chromium.launch();
const url='http://127.0.0.1:8123/tcg-game/#/set/base1';
const shots=process.argv.includes('--shots');
if(shots) mkdirSync('shots',{recursive:true});
try {
  for(const [width,height,colorScheme] of [[1440,940,'light'],[390,844,'dark']]){
    for(const n of [10,36]){
      const mobile=width<500;
      const ctx=await browser.newContext({viewport:{width,height},colorScheme,hasTouch:mobile,isMobile:mobile});
      const page=await ctx.newPage();
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(12000);
      const press=async locator=>mobile?locator.tap():locator.click();
      const snap=async label=>{
        if(!shots)return;
        await page.waitForTimeout(800);
        await page.screenshot({path:'shots/'+width+'-'+n+'-'+label+'.png'});
      };
      const save=()=>page.evaluate(()=>{
        const s=JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1'));
        return [s.stats.packs,s.stats.cards,new Set(s.openings.map(o=>o.opId)).size];
      });
      await page.goto(url);
      await press(page.getByRole('button',{name:n===10?'10':'36 (boîte)',exact:true}));
      const finish=mobile? n===36 : n===10;
      // « Passer » de la révélation : seulement si l'ouverture précédente du même nombre n'a donné aucune nouvelle carte (19/12/2026).
      // Sans historique, il est absent ; l'état « ouverture précédente sans nouvelle carte » est simulé pour tester le saut.
      if(!finish) await page.evaluate(()=>localStorage.setItem('pokespheria.tcgGame.revealSkip.v1',JSON.stringify({jcc:{1:true,10:true,36:true},pocket:{1:true,10:true}})));
      await press(page.locator('.pk-slot>.pk[role=button]').first());
      await page.locator('.op-ov.in .op-count').waitFor();
      assert.equal(await page.locator('.op-count').innerText(),'×'+n);
      assert.equal(await page.locator('.op-ov .op-skip').count(),0,'pas de Passer sur la scène');
      await press(page.locator('.pk-live'));
      const top=page.locator('.rv-top');
      const pack=page.locator('.rv-pack');
      await top.locator('.rv-back').waitFor();
      assert.equal(await page.locator('.rv-skip').count(),finish?0:1,'Passer selon la dernière ouverture');
      await snap('dos');
      assert.equal(await pack.textContent(),'1/'+n);
      assert.deepEqual(await save(),[n,n*11,n]);
      await press(top);
      await top.locator('.rv-face').waitFor();
      await snap('carte');
      await press(top);
      await page.getByRole('button',{name:'Retourner la carte 2 sur 11',exact:true}).waitFor();
      // Accélérer les transitions restantes sans désactiver les gestes.
      await page.emulateMedia({reducedMotion:'reduce'});
      const end=finish?n:1;
      await page.evaluate(async ({end,n})=>{
        for(let i=1;i<=end;i++){
          for(let j=i===1?2:1;j<=11;j++){
            for(const verb of ['Retourner','Ranger']){
              const label=verb+' la carte '+j+' sur 11';
              let el;
              for(let tries=0;tries<160;tries++){
                el=document.querySelector('.rv-top');
                if(el?.getAttribute('aria-label')===label)break;
                await new Promise(r=>setTimeout(r,10));
              }
              if(el?.getAttribute('aria-label')!==label || document.querySelector('.rv-pack')?.textContent!==i+'/'+n)throw Error(i+' '+label);
              el.click();
              await Promise.resolve();
            }
          }
        }
      },{end,n});
      if(!finish){
        await page.getByRole('status',{name:'Booster 2 sur '+n,exact:true}).waitFor();
        await snap('suite');
        await press(page.locator('.rv-skip'));
      }
      await page.locator('.dock.done').waitFor();
      assert.equal(await page.locator('.cards .card').count(),n*11);
      assert.deepEqual(await save(),[n,n*11,n]);
      // « Ouvrir encore » en haut du résumé : relance directement l'ouverture, même nombre de boosters (19/12/2026).
      const again=page.locator('.again-row a',{hasText:'Ouvrir encore'});
      assert.ok(await again.evaluate(a=>!!(a.compareDocumentPosition(document.querySelector('.dock'))&Node.DOCUMENT_POSITION_FOLLOWING)),'Ouvrir encore au-dessus du résumé');
      await press(again);
      // Scène d'ouverture, ou révélation directe quand les animations sont réduites (comme ici).
      await page.waitForFunction(()=>document.querySelector('.op-ov.in .op-count') || location.hash.endsWith('/reveal'));
      if(await page.locator('.op-ov.in .op-count').count()) assert.equal(await page.locator('.op-count').innerText(),'×'+n);
      else assert.equal(await page.locator('.rv-pack').textContent(),'1/'+n);
      // L'ouverture précédente a donné de nouvelles cartes : pas de « Passer » à la révélation.
      await page.locator('.rv-top').waitFor();
      assert.equal(await page.locator('.rv-skip').count(),0,'Passer masqué après de nouvelles cartes');
      assert.deepEqual(await save(),[2*n,2*n*11,2*n]);
      assert.deepEqual(errors,[]);
      console.log('OK',width,n,finish?'intégral':'Passer au deuxième booster','· Ouvrir encore');
      await ctx.close();
    }
  }
} finally {await browser.close()}
